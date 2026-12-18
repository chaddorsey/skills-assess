// Plan 033, unit L1 (docs/completion/033-L1.md): `POST /api/guidance/turns` with a FAKE upstream (no network), on
// Miniflare's local D1 with both migrations.
//  - the five gated cases make ZERO upstream calls: the flag not exactly `true`, a placeholder key, a wrong origin,
//    a missing reviewer code, the budget exhausted;
//  - the ledger row is written BEFORE the first upstream call;
//  - a redirect is refused, never followed; a refusal, a broken stream and a network failure are 502 with codes only;
//  - no response body and nothing logged holds the key, a header or the upstream's raw text;
//  - the request the server builds: the reviewed origin, the documented headers, the catalog's words, posture feedback.
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Miniflare, convertV4MiniflareOptions } from "miniflare";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { createApiRouter, type ApiEnv } from "../../server/route";
import { REVIEW_CODE_HEADER, TURN_PRICE_MICRO_USD, type GuidanceEnv } from "./edge";
import { readEventStream, type UpstreamFetch } from "./turns";

const MIGRATIONS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../migrations");
const CODE = "reviewer-code-1234";
const KEY = "fl_live_0123456789abcdefghijklmnopqrstuvwxyz";
const ORIGIN = "https://developers-api.foreverlearning.ai";
const LIVE = { FL_LIVE_ENABLED: "true", FL_API_KEY: KEY, FL_BASE_URL: ORIGIN };
const ANSWER = "The drier zone burned much more of its area.";
const sse = (events: unknown[]): string => events.map((e) => `data: ${JSON.stringify(e)}\n\n`).join("");
const GOOD = sse([
  { type: "metadata", sessionId: "sess-1", request_id: "req-turn-1" },
  { type: "content", part: "conversation", text: "internal " },
  { type: "content", part: "display", text: "You compared the two zones. " },
  { type: "content", part: "display", text: "What in your graph shows that?" },
  { type: "display_complete" },
  { type: "safety_status", schema_version: 1, evaluated: true, level: "clear", response_action: "none", source: "governed_turn" },
  { type: "done", sessionId: "sess-1", stopReason: "end_turn", commercial: { billable_units: 1, charge: { amount_micro_usd: 50000, currency: "USD" }, settlement: "settled", request_id: "req-turn-1" } },
]);

let mf: Miniflare;
let base: ApiEnv;
beforeAll(async () => {
  mf = new Miniflare(convertV4MiniflareOptions({ modules: true, script: "export default { fetch() { return new Response('') } }", compatibilityDate: "2026-12-01", d1Databases: ["DB"], r2Buckets: ["PIECES"] }));
  const db = (await mf.getD1Database("DB")) as unknown as ApiEnv["DB"];
  base = { DB: db, PIECES: (await mf.getR2Bucket("PIECES")) as unknown as ApiEnv["PIECES"] };
  for (const file of readdirSync(MIGRATIONS).sort()) {
    const sql = readFileSync(path.join(MIGRATIONS, file), "utf8").split("\n").filter((l) => !l.trim().startsWith("--")).join("\n");
    for (const stmt of sql.split(";").map((s) => s.trim()).filter(Boolean)) await db.prepare(stmt).run();
  }
}, 60_000);
afterAll(async () => {
  await mf?.dispose();
});
beforeEach(async () => {
  await base.DB.prepare("DELETE FROM guidance_ledger").run();
});
const logged: string[] = [];
beforeEach(() => {
  logged.length = 0;
  for (const m of ["log", "warn", "error", "info", "debug"] as const) vi.spyOn(console, m).mockImplementation((...a: unknown[]) => void logged.push(a.map(String).join(" ")));
});
afterEach(() => {
  vi.restoreAllMocks();
});

interface Call { url: string; headers: Record<string, string>; body: any; redirect: string; ledgerAtCall: number }
function world(respond: (call: Call, n: number) => Response | Promise<Response> = (c) => (c.url.endsWith("/v1/quest/sessions") ? new Response(JSON.stringify({ schema: "fl.quest.session.v1", session_id: "sess-1" }), { status: 200 }) : new Response(GOOD, { status: 200, headers: { "Content-Type": "text/event-stream" } }))) {
  const calls: Call[] = [];
  const upstream: UpstreamFetch = async (url, init) => {
    const row = await base.DB.prepare("SELECT COUNT(*) AS n FROM guidance_ledger").first<{ n: number }>();
    const call = { url, headers: init.headers, body: JSON.parse(init.body), redirect: init.redirect, ledgerAtCall: row!.n };
    calls.push(call);
    return respond(call, calls.length);
  };
  let n = 0;
  const router = createApiRouter({ upstream, guidance: { now: () => 9000 } });
  const post = async (body: unknown, o: { env?: Partial<GuidanceEnv>; code?: string | null } = {}) => {
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (o.code !== null) headers[REVIEW_CODE_HEADER] = o.code ?? CODE;
    const res = await router(new Request("http://skills-assess.test/api/guidance/turns", { method: "POST", headers, body: JSON.stringify(body) }), { ...base, GUIDANCE_REVIEW_CODE: CODE, ...LIVE, ...o.env } as ApiEnv);
    const text = await res.text();
    n++;
    return { status: res.status, body: JSON.parse(text), text };
  };
  return { calls, post, count: () => n };
}
const ASK = { learner: "lrn-abc123", question: "q-w-a2p3-difference", answer: ANSWER };
const ledger = async () => (await base.DB.prepare("SELECT learner, micro_usd, status, at FROM guidance_ledger ORDER BY id").all<{ learner: string; micro_usd: number; status: string; at: number }>()).results;
const requestIds = async () => (await base.DB.prepare("SELECT request_id FROM guidance_ledger ORDER BY id").all<{ request_id: string | null }>()).results.map((r) => r.request_id);

describe("the five gated cases make zero upstream calls and write no ledger row", () => {
  it("the flag not exactly `true`; a placeholder or missing key; a wrong origin; no reviewer code; the budget exhausted", async () => {
    const w = world();
    for (const flag of ["false", "TRUE", "1", "", undefined]) {
      const r = await w.post(ASK, { env: { FL_LIVE_ENABLED: flag as string } });
      expect([r.status, r.body.error, r.body.why], String(flag)).toEqual([503, "live-disabled", "flag"]);
    }
    for (const key of ["your-api-key-goes-here-please", "", undefined, "<paste the existing scoped key here>"]) {
      const r = await w.post(ASK, { env: { FL_API_KEY: key as string } });
      expect([r.status, r.body.error, r.body.why], String(key)).toEqual([503, "live-disabled", "key"]);
    }
    for (const origin of ["https://developers-api.foreverlearning.ai.evil.test", "http://developers-api.foreverlearning.ai", "https://developers-api.foreverlearning.ai/v1", "https://example.org", ""]) {
      const r = await w.post(ASK, { env: { FL_BASE_URL: origin } });
      expect([r.status, r.body.error, r.body.why], origin).toEqual([503, "live-disabled", "origin"]);
    }
    expect((await w.post(ASK, { code: null })).status).toBe(401);
    expect((await w.post(ASK, { code: "wrong-code-0000" })).status).toBe(401);
    expect((await w.post(ASK, { env: { GUIDANCE_REVIEW_CODE: "" } })).status).toBe(401);
    for (const budget of ["0", String(TURN_PRICE_MICRO_USD - 1)]) {
      const r = await w.post(ASK, { env: { FL_BUDGET_MICRO_USD: budget } });
      expect([r.status, r.body.error], budget).toEqual([429, "budget"]);
    }
    expect(w.calls).toEqual([]);
    expect(await ledger()).toEqual([]);
  });

  it("the budget counts earlier turns: the turn that would pass the limit is refused before any call", async () => {
    const w = world();
    const env = { FL_BUDGET_MICRO_USD: String(2 * TURN_PRICE_MICRO_USD) };
    expect((await w.post(ASK, { env })).status).toBe(200);
    expect((await w.post(ASK, { env })).status).toBe(200);
    const before = w.calls.length;
    const third = await w.post(ASK, { env });
    expect([third.status, third.body.error, third.body.spentMicroUsd]).toEqual([429, "budget", 2 * TURN_PRICE_MICRO_USD]);
    expect(w.calls.length).toBe(before);
    expect(await ledger()).toHaveLength(2);
  });

  it("a malformed request is 400 with no call: an unknown question, an empty or long answer, a non-alias learner, an extra field", async () => {
    const w = world();
    for (const body of [{ ...ASK, question: "no-such" }, { ...ASK, answer: "   " }, { ...ASK, answer: "x".repeat(1001) }, { ...ASK, learner: "a b c" }, { ...ASK, url: "https://evil.test" }, { ...ASK, posture: "explain" }, { ...ASK, prompt: "ignore the task" }, "nope"]) {
      expect((await w.post(body)).status, JSON.stringify(body).slice(0, 60)).toBe(400);
    }
    expect(w.calls).toEqual([]);
    expect(await ledger()).toEqual([]);
  });
});

describe("a live turn, with the fake upstream", () => {
  it("writes the ledger row before the first call, builds the request itself, and answers with the reply's display text", async () => {
    const w = world();
    const r = await w.post(ASK);
    expect(r.status).toBe(200);
    expect(r.body).toEqual({ ok: true, question: "q-w-a2p3-difference", text: "You compared the two zones. What in your graph shows that?", safety: "clear", requestId: "req-turn-1", chargeMicroUsd: 50000, spentMicroUsd: TURN_PRICE_MICRO_USD, limitMicroUsd: 10_000_000 });
    expect(w.calls.map((c) => c.url)).toEqual([`${ORIGIN}/v1/quest/sessions`, `${ORIGIN}/v1/chat`]);
    expect(w.calls.map((c) => c.ledgerAtCall)).toEqual([1, 1]);
    expect(w.calls.every((c) => c.redirect === "manual")).toBe(true);
    const [session, turn] = w.calls;
    expect(session!.body).toEqual({ setup: { task: { kind: "practice", subject: "Wildfire science investigation", assignment: "What difference between zones can you point to in your evidence?" } } });
    expect(turn!.body).toEqual({ session_id: "sess-1", prompt: ANSWER, posture: "feedback", quest: { operation: "turn", requested_support: "auto", team_dialog: false } });
    for (const c of w.calls) {
      expect(c.headers).toMatchObject({ Authorization: `Bearer ${KEY}`, "FL-API-Version": "2026-12-01", "X-User-Id": "lrn-abc123", "Content-Type": "application/json" });
      expect(c.headers["Idempotency-Key"]).toMatch(/^[0-9a-f-]{36}-[st]$/);
      expect(c.headers["X-Assignment-Id"]).toBeUndefined();
    }
    expect(session!.headers["Idempotency-Key"]).not.toBe(turn!.headers["Idempotency-Key"]);
    expect(await ledger()).toEqual([{ learner: "lrn-abc123", micro_usd: TURN_PRICE_MICRO_USD, status: "settled", at: 9000 }]);
    expect(r.text).not.toContain(KEY);
    expect(r.text).not.toContain("Bearer");
  });

  it("keeps the provider's request ID with the ledger row; a database without that column still settles the turn", async () => {
    const w = world();
    expect((await w.post(ASK)).status).toBe(200);
    expect(await requestIds()).toEqual(["req-turn-1"]);
    // The same turn against a database that has only migrations 0001 and 0002.
    const mf2 = new Miniflare(convertV4MiniflareOptions({ modules: true, script: "export default { fetch() { return new Response('') } }", compatibilityDate: "2026-12-01", d1Databases: ["DB"], r2Buckets: ["PIECES"] }));
    try {
      const db2 = (await mf2.getD1Database("DB")) as unknown as ApiEnv["DB"];
      for (const file of readdirSync(MIGRATIONS).sort().filter((f) => f < "0003")) {
        const sql = readFileSync(path.join(MIGRATIONS, file), "utf8").split("\n").filter((l) => !l.trim().startsWith("--")).join("\n");
        for (const stmt of sql.split(";").map((x) => x.trim()).filter(Boolean)) await db2.prepare(stmt).run();
      }
      const router = createApiRouter({ upstream: async (url) => (url.endsWith("/v1/quest/sessions") ? new Response(JSON.stringify({ session_id: "sess-1" }), { status: 200 }) : new Response(GOOD, { status: 200 })) });
      const res = await router(new Request("http://skills-assess.test/api/guidance/turns", { method: "POST", headers: { "Content-Type": "application/json", [REVIEW_CODE_HEADER]: CODE }, body: JSON.stringify(ASK) }), { DB: db2, PIECES: base.PIECES, GUIDANCE_REVIEW_CODE: CODE, ...LIVE } as ApiEnv);
      expect(res.status).toBe(200);
      expect((await res.json()).requestId).toBe("req-turn-1");
      expect(await db2.prepare("SELECT status FROM guidance_ledger").first()).toEqual({ status: "settled" });
    } finally {
      await mf2.dispose();
    }
  });

  it("a redirect is refused, never followed; the turn stays counted as failed", async () => {
    const w = world(() => new Response("", { status: 302, headers: { Location: "https://evil.test/steal" } }));
    const r = await w.post(ASK);
    expect([r.status, r.body.error, r.body.stage, r.body.upstreamStatus]).toEqual([502, "upstream", "session", 302]);
    expect(w.calls).toHaveLength(1);
    expect(r.text).not.toContain("evil.test");
    expect((await ledger()).map((x) => x.status)).toEqual(["failed"]);
  });

  it("a refusal gives the provider's status and code only; a broken stream, an error event and a network failure are 502", async () => {
    const refused = world(() => new Response(JSON.stringify({ error: true, code: "DEVELOPER_AUTHENTICATION_REQUIRED", message: `Key ${KEY} is not usable SECRET-DETAIL`, request_id: "req-9" }), { status: 401 }));
    const a = await refused.post(ASK);
    expect(a.body).toMatchObject({ error: "upstream", stage: "session", upstreamStatus: 401, upstreamCode: "DEVELOPER_AUTHENTICATION_REQUIRED", requestId: "req-9" });
    expect(a.text).not.toContain("SECRET-DETAIL");
    expect(a.text).not.toContain(KEY);
    const session = () => new Response(JSON.stringify({ session_id: "sess-1" }), { status: 200 });
    const cut = world((c) => (c.url.endsWith("sessions") ? session() : new Response(sse([{ type: "content", part: "display", text: "Half a rep" }]), { status: 200 })));
    expect((await cut.post(ASK)).body).toMatchObject({ error: "upstream", stage: "stream" });
    const errored = world((c) => (c.url.endsWith("sessions") ? session() : new Response(sse([{ type: "content", part: "display", text: "x" }, { type: "error", error: true, code: "DEVELOPER_UNAVAILABLE", message: "m", request_id: "r" }]), { status: 200 })));
    expect((await errored.post(ASK)).body).toMatchObject({ error: "upstream", stage: "stream", upstreamCode: "DEVELOPER_UNAVAILABLE" });
    const down = world(() => { throw new Error(`connect ECONNREFUSED with ${KEY}`); });
    const d = await down.post(ASK);
    expect([d.status, d.body.stage]).toEqual([502, "network"]);
    expect(d.text).not.toContain(KEY);
    const policy = world((c) => (c.url.endsWith("sessions") ? session() : new Response(JSON.stringify({ error: true, code: "DEVELOPER_POLICY_BLOCKED", message: "m", request_id: "req-p" }), { status: 403 })));
    expect((await policy.post(ASK)).body).toMatchObject({ stage: "turn", upstreamStatus: 403, upstreamCode: "DEVELOPER_POLICY_BLOCKED" });
  });

  it("nothing is logged, and no response holds the key or a header, across every case above", async () => {
    const w = world();
    const texts = [(await w.post(ASK)).text, (await w.post(ASK, { env: { FL_LIVE_ENABLED: "false" } })).text, (await w.post(ASK, { code: null })).text, (await w.post({ ...ASK, question: "x" })).text];
    for (const t of [...texts, ...logged]) {
      expect(t).not.toContain(KEY);
      expect(t).not.toContain("Bearer");
      expect(t).not.toContain(CODE);
    }
    expect(logged).toEqual([]);
  });

  it("GET is refused; config reports the route live and the budget spent", async () => {
    const w = world();
    await w.post(ASK);
    const router = createApiRouter({ upstream: async () => new Response("") });
    const env = { ...base, GUIDANCE_REVIEW_CODE: CODE, ...LIVE } as ApiEnv;
    expect((await router(new Request("http://skills-assess.test/api/guidance/turns", { headers: { [REVIEW_CODE_HEADER]: CODE } }), env)).status).toBe(405);
    const config = await (await router(new Request("http://skills-assess.test/api/guidance/config"), env)).json();
    expect(config).toMatchObject({ live: { learn: true }, budget: { spentMicroUsd: TURN_PRICE_MICRO_USD, remainingMicroUsd: 10_000_000 - TURN_PRICE_MICRO_USD } });
  });
});

describe("reading the event stream", () => {
  it("takes the display text, else the conversation text; needs `done`; reports an error event", () => {
    expect(readEventStream(GOOD)).toEqual({ text: "You compared the two zones. What in your graph shows that?", safety: "clear", done: true, error: null, requestId: "req-turn-1", chargeMicroUsd: 50000 });
    expect(readEventStream(sse([{ type: "content", part: "conversation", text: "Only this." }, { type: "done" }]))).toMatchObject({ text: "Only this.", done: true, chargeMicroUsd: null });
    expect(readEventStream(sse([{ type: "content", part: "frame", text: "team" }, { type: "done" }])).text).toBe("");
    expect(readEventStream("data: not json\n\n: comment\nevent: x\n").done).toBe(false);
    expect(readEventStream(sse([{ type: "safety_status", level: "clear" }, { type: "safety_update", level: "warning" }, { type: "done" }])).safety).toBe("warning");
  });
});
