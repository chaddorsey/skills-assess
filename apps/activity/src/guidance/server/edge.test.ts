// Plan 033, unit D1 (docs/completion/033-D1.md): the guidance endpoints against Cloudflare's LOCAL emulation of D1
// (Miniflare; no network, no account), with the tables made by both migrations as the owner applies them.
//  - config: what the server allows, and nothing secret, whatever the variables hold;
//  - the reviewer gate: every POST is 401 without the code, with a wrong one, and on a server with no code set;
//  - journal: rows in order, an identical resend idempotent, a different row at a held index 409, a gap 409, free
//    text refused (a canary string never reaches the table);
//  - assignment: one arm per learner, the same ever after, forced by GUIDANCE_ARM for new learners only;
//  - the router: `/api/guidance/...` before the user store; an unknown guidance path 404; `/api/users` as before.
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Miniflare, convertV4MiniflareOptions } from "miniflare";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { JournalRow } from "@hazbot/contracts";
import { createMemorySink } from "../journal";
import { boundary, decision, detected, header } from "../testkit";
import { createApiRouter, type ApiEnv } from "../../server/route";
import { DEFAULT_BUDGET_MICRO_USD, GUIDANCE_API, REVIEW_CODE_HEADER, TURN_PRICE_MICRO_USD, createEdgeGuidanceApi, liveLearnProblem, type GuidanceEnv } from "./edge";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const MIGRATIONS = path.resolve(HERE, "../../../migrations");
const CODE = "reviewer-code-1234";
const KEY = "fl_live_0123456789abcdefghijklmnopqrstuvwxyz";
const CANARY = "CANARY-LEARNER-TEXT-7f3a what I typed";

let mf: Miniflare;
let base: ApiEnv;
const draws = [0.9, 0.1, 0.9, 0.1];
const router = createApiRouter({ guidance: { now: () => 7000, random: () => draws.shift() ?? 0.9 } });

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

const env = (over: Partial<GuidanceEnv> = {}): ApiEnv => ({ ...base, GUIDANCE_REVIEW_CODE: CODE, ...over });
async function call(method: string, p: string, body?: unknown, o: { code?: string | null; env?: ApiEnv } = {}): Promise<{ status: number; body: any; text: string }> {
  const headers: Record<string, string> = body === undefined ? {} : { "Content-Type": "application/json" };
  const code = o.code === undefined ? CODE : o.code;
  if (code !== null) headers[REVIEW_CODE_HEADER] = code;
  const init: RequestInit = { method, headers };
  if (body !== undefined) init.body = typeof body === "string" ? body : JSON.stringify(body);
  const res = await router(new Request(`http://skills-assess.test${p}`, init), o.env ?? env());
  const text = await res.text();
  return { status: res.status, body: text ? JSON.parse(text) : null, text };
}

// A small real journal: the rows a sink accepts, for one generation.
function journalOf(generation: string, n = 3): JournalRow[] {
  const sink = createMemorySink(header({ generation }));
  sink.append(boundary(4, 0));
  sink.append(detected(4, [3, 4]));
  if (n >= 3) sink.append(decision(4, 2, "wait:goal-uncertain"));
  return [...sink.rows()];
}

describe("GET /api/guidance/config", () => {
  it("says what the server allows, closed by default, and holds nothing secret", async () => {
    const r = await call("GET", "/api/guidance/config", undefined, { code: null, env: env({ FL_API_KEY: KEY, FL_BASE_URL: "https://developers-api.foreverlearning.ai" }) });
    expect(r.status).toBe(200);
    expect(r.body).toMatchObject({ api: GUIDANCE_API, version: 1, delivery: false, reviewCode: "required", arms: ["wait", "glance"], live: { learn: false }, turnPriceMicroUsd: TURN_PRICE_MICRO_USD });
    expect(r.body.budget).toEqual({ limitMicroUsd: DEFAULT_BUDGET_MICRO_USD, spentMicroUsd: 0, remainingMicroUsd: DEFAULT_BUDGET_MICRO_USD });
    for (const secret of [KEY, CODE, "foreverlearning", "FL_API_KEY", "GUIDANCE_REVIEW_CODE"]) expect(r.text).not.toContain(secret);
  });

  it("delivery is on only for exactly `true`; the review code is `unset` without one; live needs flag, key and origin", async () => {
    for (const v of ["TRUE", "1", "yes", " true", ""]) expect((await call("GET", "/api/guidance/config", undefined, { env: env({ GUIDANCE_DELIVERY: v }) })).body.delivery).toBe(false);
    expect((await call("GET", "/api/guidance/config", undefined, { env: env({ GUIDANCE_DELIVERY: "true" }) })).body.delivery).toBe(true);
    expect((await call("GET", "/api/guidance/config", undefined, { env: { ...base } })).body.reviewCode).toBe("unset");
    expect((await call("GET", "/api/guidance/config", undefined, { env: env({ GUIDANCE_REVIEW_CODE: "short" }) })).body.reviewCode).toBe("unset");
    const live = { FL_LIVE_ENABLED: "true", FL_API_KEY: KEY, FL_BASE_URL: "https://developers-api.foreverlearning.ai" };
    expect(liveLearnProblem(live as GuidanceEnv)).toBeNull();
    expect((await call("GET", "/api/guidance/config", undefined, { env: env(live) })).body.live).toEqual({ learn: true });
    expect(liveLearnProblem({ ...live, FL_LIVE_ENABLED: "TRUE" } as GuidanceEnv)).toBe("flag");
    expect(liveLearnProblem({ ...live, FL_API_KEY: "your-api-key-goes-here-please" } as GuidanceEnv)).toBe("key");
    expect(liveLearnProblem({ ...live, FL_API_KEY: "" } as GuidanceEnv)).toBe("key");
    expect(liveLearnProblem({ ...live, FL_BASE_URL: "https://developers-api.foreverlearning.ai.evil.test" } as GuidanceEnv)).toBe("origin");
    expect(liveLearnProblem({ ...live, FL_BASE_URL: "http://developers-api.foreverlearning.ai" } as GuidanceEnv)).toBe("origin");
  });

  it("a budget variable sets the limit; config is GET only", async () => {
    expect((await call("GET", "/api/guidance/config", undefined, { env: env({ FL_BUDGET_MICRO_USD: "250000" }) })).body.budget.limitMicroUsd).toBe(250000);
    expect((await call("GET", "/api/guidance/config", undefined, { env: env({ FL_BUDGET_MICRO_USD: "lots" }) })).body.budget.limitMicroUsd).toBe(DEFAULT_BUDGET_MICRO_USD);
    expect((await call("POST", "/api/guidance/config", {})).status).toBe(405);
  });
});

describe("the reviewer gate", () => {
  it("every POST is 401 without the code, with a wrong one, and when the server has none; nothing is written", async () => {
    const rows = journalOf("gen-gate");
    for (const p of ["/api/guidance/journal", "/api/guidance/assignment"]) {
      const body = p.endsWith("journal") ? { rows } : { learner: "learner-gate" };
      expect((await call("POST", p, body, { code: null })).status).toBe(401);
      expect((await call("POST", p, body, { code: "reviewer-code-12345" })).status).toBe(401);
      expect((await call("POST", p, body, { code: "" })).status).toBe(401);
      expect((await call("POST", p, body, { env: { ...base } })).status).toBe(401);
      expect((await call("POST", p, body, { code: "", env: { ...base, GUIDANCE_REVIEW_CODE: "" } })).status).toBe(401);
    }
    const r = await call("POST", "/api/guidance/journal", { rows }, { code: null });
    expect(r.body).toMatchObject({ error: "review-code" });
    expect(r.text).not.toContain(CODE);
    expect(await base.DB.prepare("SELECT COUNT(*) AS n FROM guidance_journal WHERE generation = 'gen-gate'").first()).toEqual({ n: 0 });
    expect(await base.DB.prepare("SELECT COUNT(*) AS n FROM guidance_assignments WHERE learner = 'learner-gate'").first()).toEqual({ n: 0 });
  });
});

describe("POST /api/guidance/journal", () => {
  it("appends rows in order; an identical resend is idempotent; a batch may overlap what is held", async () => {
    const rows = journalOf("gen-a");
    expect((await call("POST", "/api/guidance/journal", { rows: rows.slice(0, 2) })).body).toEqual({ ok: true, appended: 2, already: 0, length: 2 });
    expect((await call("POST", "/api/guidance/journal", { rows: rows.slice(0, 2) })).body).toEqual({ ok: true, appended: 0, already: 2, length: 2 });
    expect((await call("POST", "/api/guidance/journal", { rows })).body).toEqual({ ok: true, appended: 1, already: 2, length: 3 });
    const stored = await base.DB.prepare("SELECT j, line, at FROM guidance_journal WHERE generation = 'gen-a' ORDER BY j").all<{ j: number; line: string; at: number }>();
    expect(stored.results.map((r) => JSON.parse(r.line))).toEqual(rows);
    expect(stored.results.every((r) => r.at === 7000)).toBe(true);
  });

  it("a different row at a held index is 409 with the stored length, and the stored row is unchanged", async () => {
    const rows = journalOf("gen-b");
    await call("POST", "/api/guidance/journal", { rows });
    const other = { ...rows[1]!, atSeq: rows[1]!.atSeq + 1 };
    const r = await call("POST", "/api/guidance/journal", { rows: [other] });
    expect(r.status).toBe(409);
    expect(r.body).toMatchObject({ error: "diverged", length: 3 });
    const line = await base.DB.prepare("SELECT line FROM guidance_journal WHERE generation = 'gen-b' AND j = 1").first<{ line: string }>();
    expect(JSON.parse(line!.line)).toEqual(rows[1]);
  });

  it("a gap is 409; a row the journal's own rule refuses is 400; neither is stored", async () => {
    const rows = journalOf("gen-c");
    expect((await call("POST", "/api/guidance/journal", { rows: [rows[1]] })).status).toBe(409);
    // An orphan decision (no boundary before it) at index 0.
    const orphan = { ...rows[2]!, j: 0 };
    const r = await call("POST", "/api/guidance/journal", { rows: [orphan] });
    expect(r.status).toBe(400);
    expect(r.body.error).toBe("bad-row");
    expect(await base.DB.prepare("SELECT COUNT(*) AS n FROM guidance_journal WHERE generation = 'gen-c'").first()).toEqual({ n: 0 });
  });

  it("free text is refused: a canary string in any field never reaches the table", async () => {
    const rows = journalOf("gen-d");
    const withText = [rows[0]!, { ...rows[1]!, payload: { ...rows[1]!.payload, note: CANARY } }];
    const r = await call("POST", "/api/guidance/journal", { rows: withText });
    expect(r.status).toBe(400);
    expect(r.text).not.toContain("CANARY");
    expect((await call("POST", "/api/guidance/journal", { rows: [{ ...rows[0]!, eventId: CANARY }] })).status).toBe(400);
    expect((await call("POST", "/api/guidance/journal", { rows: [{ ...rows[0]!, generation: CANARY }] })).status).toBe(400);
    const all = await base.DB.prepare("SELECT line FROM guidance_journal").all<{ line: string }>();
    expect(all.results.some((x) => x.line.includes("CANARY"))).toBe(false);
  });

  it("refuses a body that is not rows of one journal, an empty batch, and a body over the cap", async () => {
    const rows = journalOf("gen-e");
    expect((await call("POST", "/api/guidance/journal", "not json")).status).toBe(400);
    expect((await call("POST", "/api/guidance/journal", { rows: [] })).status).toBe(400);
    expect((await call("POST", "/api/guidance/journal", { rows: "x" })).status).toBe(400);
    expect((await call("POST", "/api/guidance/journal", { rows: [rows[0], { ...rows[1]!, generation: "gen-other" }] })).status).toBe(400);
    expect((await call("POST", "/api/guidance/journal", { rows: [{ ...rows[0]!, schema: "interaction.v0" }] })).status).toBe(400);
    expect((await call("POST", "/api/guidance/journal", { rows, pad: "x".repeat(300 * 1024) })).status).toBe(413);
    expect((await call("PUT", "/api/guidance/journal", { rows })).status).toBe(405);
  });

  it("GET gives one journal's rows back in order, behind the gate (unit G5: a reloaded page restores its journal)", async () => {
    const rows = journalOf("gen-read");
    await call("POST", "/api/guidance/journal", { rows });
    const r = await call("GET", `/api/guidance/journal?generation=gen-read&visit=${rows[0]!.visit}`);
    expect(r.status).toBe(200);
    expect(r.body).toEqual({ ok: true, rows });
    expect((await call("GET", "/api/guidance/journal?generation=gen-none&visit=visit-0")).body).toEqual({ ok: true, rows: [] });
    expect((await call("GET", `/api/guidance/journal?generation=gen-read&visit=${rows[0]!.visit}`, undefined, { code: null })).status).toBe(401);
    expect((await call("GET", "/api/guidance/journal")).status).toBe(400);
    expect((await call("GET", "/api/guidance/journal?generation=a%20b&visit=v")).status).toBe(400);
  });
});

describe("POST /api/guidance/assignment", () => {
  it("draws an arm once per learner and gives the same arm ever after", async () => {
    const a1 = await call("POST", "/api/guidance/assignment", { learner: "learner-1" });
    expect(a1.body).toEqual({ ok: true, learner: "learner-1", arm: "glance", at: 7000 });
    const b1 = await call("POST", "/api/guidance/assignment", { learner: "learner-2" });
    expect(b1.body.arm).toBe("wait");
    for (let i = 0; i < 3; i++) {
      expect((await call("POST", "/api/guidance/assignment", { learner: "learner-1" })).body.arm).toBe("glance");
      expect((await call("POST", "/api/guidance/assignment", { learner: "learner-2" })).body.arm).toBe("wait");
    }
    expect(await base.DB.prepare("SELECT COUNT(*) AS n FROM guidance_assignments WHERE learner IN ('learner-1','learner-2')").first()).toEqual({ n: 2 });
  });

  it("GUIDANCE_ARM forces the arm of a NEW learner and never changes one already assigned", async () => {
    expect((await call("POST", "/api/guidance/assignment", { learner: "learner-3" }, { env: env({ GUIDANCE_ARM: "glance" }) })).body.arm).toBe("glance");
    expect((await call("POST", "/api/guidance/assignment", { learner: "learner-3" }, { env: env({ GUIDANCE_ARM: "wait" }) })).body.arm).toBe("glance");
    expect((await call("POST", "/api/guidance/assignment", { learner: "learner-2" }, { env: env({ GUIDANCE_ARM: "glance" }) })).body.arm).toBe("wait");
  });

  it("refuses a learner that is not an alias (no free text rides in an ID)", async () => {
    for (const learner of [CANARY, "", "a b", "x".repeat(81), 7, null]) expect((await call("POST", "/api/guidance/assignment", { learner })).status, String(learner)).toBe(400);
    expect((await call("POST", "/api/guidance/assignment", {})).status).toBe(400);
  });
});

describe("the router", () => {
  it("an unknown guidance path is 404, also with the code, and the namespace root is 404", async () => {
    for (const p of ["/api/guidance/x", "/api/guidance/config/extra", "/api/guidance/", "/api/guidance", "/api/guidance/turnsx"]) {
      expect((await call("GET", p)).status, p).toBe(404);
      expect((await call("POST", p, {})).status, p).toBe(404);
    }
  });

  it("the user store answers /api/users as before, and its 404 for other paths", async () => {
    const r = await call("GET", "/api/users", undefined, { code: null });
    expect(r.status).toBe(200);
    expect(r.body).toEqual({ api: "hazbot-demo-users", version: 1 });
    expect((await call("GET", "/api/nothing", undefined, { code: null })).status).toBe(404);
    expect((await call("GET", "/api/guidancex", undefined, { code: null })).status).toBe(404);
  });

  it("a failure inside never answers with the error's own text", async () => {
    const broken = createEdgeGuidanceApi();
    const res = await broken(new Request("http://skills-assess.test/api/guidance/assignment", { method: "POST", headers: { [REVIEW_CODE_HEADER]: CODE, "Content-Type": "application/json" }, body: JSON.stringify({ learner: "learner-x" }) }), {
      GUIDANCE_REVIEW_CODE: CODE,
      DB: { prepare: () => { throw new Error("no such table: guidance_assignments SECRET-DETAIL"); }, batch: () => Promise.reject(new Error("x")) },
    } as unknown as GuidanceEnv);
    expect(res.status).toBe(500);
    expect(await res.text()).toBe('{"error":"server"}');
  });
});
