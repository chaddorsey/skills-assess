// Plan 033, unit G5 (docs/completion/033-G5.md): what the page learns from its server before guidance is mounted
// (features/guidance.ts prepareGuidance), with a fake server. Only the pilot, with the server's permission, a reviewer
// code, a kept journal, the pilot's page and no other helper, and the arm `glance`, comes back able to deliver; every
// other case, and every failure, comes back unable to, with the reason as a code.
import { describe, expect, it } from "vitest";
import type { JournalRow } from "@hazbot/contracts";
import { REVIEW_CODE_STORAGE_KEY, createGuidanceClient, createJournalUploader, readReviewCode, writeReviewCode, type FetchLike, type StorageLike } from "./client";
import { prepareGuidance } from "../features/guidance";
import { resolveGuidance } from "./mode";

const CODE = "reviewer-code-1234";
const MERGED = "?page=a2p3&defaults=off&engine=causal&guidance=pilot&guidance-goal=causal:drought";
const storageOf = (code: string | null): StorageLike & { map: Map<string, string> } => {
  const map = new Map<string, string>(code === null ? [] : [[REVIEW_CODE_STORAGE_KEY, code]]);
  return { map, getItem: (k) => map.get(k) ?? null, setItem: (k, v) => void map.set(k, v), removeItem: (k) => void map.delete(k) };
};
function server(o: { delivery?: boolean; arm?: "wait" | "glance"; rows?: JournalRow[] | "fail"; down?: boolean; configStatus?: number } = {}) {
  const calls: { url: string; method: string; code: string | null; body: unknown }[] = [];
  const fetchFn: FetchLike = async (url, init) => {
    const code = init?.headers?.["X-Guidance-Review-Code"] ?? null;
    calls.push({ url, method: init?.method ?? "GET", code, body: init?.body ? JSON.parse(init.body) : null });
    if (o.down) throw new Error("offline");
    const json = (status: number, body: unknown) => ({ status, json: async () => body });
    if (url === "/api/guidance/config") return json(o.configStatus ?? 200, { api: "hazbot-guidance", version: 1, delivery: o.delivery ?? true, reviewCode: "required", live: { learn: false }, budget: null });
    if (code !== CODE) return json(401, { error: "review-code" });
    if (url.startsWith("/api/guidance/journal?")) return o.rows === "fail" ? json(500, { error: "server" }) : json(200, { ok: true, rows: o.rows ?? [] });
    if (url === "/api/guidance/assignment") return json(200, { ok: true, arm: o.arm ?? "glance" });
    if (url === "/api/guidance/journal") return json(200, { ok: true, length: 0 });
    return json(404, {});
  };
  return { fetchFn, calls };
}
const prepare = (s: ReturnType<typeof server> | null, over: Partial<Parameters<typeof prepareGuidance>[0]> = {}) =>
  prepareGuidance({ resolved: resolveGuidance("?guidance=pilot"), entries: [], sessionId: "s-1", sim: "wildfire-model", page: "a2p3", merged: MERGED, hasBoundedStart: true, fetchFn: s?.fetchFn ?? null, storage: storageOf(CODE), ...over });

describe("prepareGuidance", () => {
  it("the pilot with everything in place: the arm glance delivers; the arm wait does not", async () => {
    const glance = await prepare(server());
    expect(glance.resolved.session).toMatchObject({ delivery: true, condition: "g5-glance", allowancePerVisit: 1 });
    expect(glance.server.status).toEqual({ reached: true, reviewCode: "set", serverDelivery: true, arm: "glance", why: null, journal: "kept", live: false });
    const wait = await prepare(server({ arm: "wait" }));
    expect(wait.resolved.session).toMatchObject({ delivery: false, condition: "g5-wait" });
    expect(wait.server.status.why).toBe("arm-wait");
  });

  it("a reviewer identity on the address (user, users) does not stop the pilot", async () => {
    const r = await prepare(server(), { merged: `${MERGED}&user=quiet-otter-lamp-42&users=local` });
    expect(r.resolved.session.delivery).toBe(true);
    expect(r.server.status.why).toBeNull();
  });

  it("each missing condition leaves delivery off, with its reason, and asks for no arm it does not need", async () => {
    const cases: [string, ReturnType<typeof server> | null, Partial<Parameters<typeof prepareGuidance>[0]>][] = [
      ["no-server", null, {}],
      ["server-unreachable", server({ down: true }), {}],
      ["server-unreachable", server({ configStatus: 404 }), {}],
      ["server-delivery-off", server({ delivery: false }), {}],
      ["no-reviewer-code", server(), { storage: storageOf(null) }],
      // Named edit (2026-12-18, after the first hosted review): the reason says what the server answered.
      ["journal-unavailable:500", server({ rows: "fail" }), {}],
      ["outside-the-pilot-page", server(), { page: "a2p4" }],
      ["outside-the-pilot-page", server(), { sim: "flooding-model" }],
      ["no-engine", server(), { hasBoundedStart: false }],
      // Named edit (2026-12-18, after the first hosted review): the reason now names the parameters in the way.
      ["other-switches-on:situations,tour", server(), { merged: `${MERGED}&tour=1&situations=1` }],
      ["mode-does-not-deliver", server(), { resolved: resolveGuidance("?guidance=shadow") }],
      // Unit Q1 (this test is G5's own; was one `guidance=local` case expecting "mode-does-not-deliver"): the reviewer
      // experiment may deliver questions, and needs the owl, the server's permission, a code and a kept journal.
      ["no-owl", server(), { resolved: resolveGuidance("?guidance=local") }],
      ["server-delivery-off", server({ delivery: false }), { resolved: resolveGuidance("?guidance=local"), hasOwl: true }],
      ["no-reviewer-code", server(), { resolved: resolveGuidance("?guidance=local"), hasOwl: true, storage: storageOf(null) }],
      ["journal-unavailable:500", server({ rows: "fail" }), { resolved: resolveGuidance("?guidance=local"), hasOwl: true }],
    ];
    for (const [why, s, over] of cases) {
      const r = await prepare(s, over);
      expect(r.resolved.session.delivery, why).toBe(false);
      expect(r.server.status.why, why).toBe(why);
      if (why !== "arm-wait") expect(s?.calls.some((c) => c.url === "/api/guidance/assignment") ?? false, why).toBe(false);
    }
  });

  it("the reviewer experiment with the owl, the server's permission, a code and a kept journal delivers (questions only); it asks for no arm", async () => {
    const s = server();
    const r = await prepare(s, { resolved: resolveGuidance("?guidance=local"), hasOwl: true, page: "a2p1", sim: "flooding-model", merged: "?sim=flooding-model&page=a2p1&owl=1&guidance=local&tour=1" });
    expect(r.resolved.session).toMatchObject({ mode: "local", condition: "reviewed-experiment", delivery: true, allowancePerVisit: 3 });
    expect(r.server.status).toMatchObject({ why: null, arm: null, journal: "kept" });
    expect(s.calls.some((c) => c.url === "/api/guidance/assignment")).toBe(false);
  });

  it("a wrong code is 401 at the journal: unavailable, no delivery; the code is never put in a URL or a body", async () => {
    const s = server();
    const r = await prepare(s, { storage: storageOf("another-code-9999") });
    expect(r.server.status).toMatchObject({ why: "reviewer-code-refused", journal: "unavailable" });
    const ok = server();
    await prepare(ok);
    for (const c of ok.calls) {
      expect(c.url).not.toContain(CODE);
      expect(JSON.stringify(c.body)).not.toContain(CODE);
    }
    expect(ok.calls.find((c) => c.url === "/api/guidance/assignment")!.body).toEqual({ learner: expect.stringMatching(/^lrn-[a-z0-9]+$/) });
  });

  it("a mode that cannot deliver still keeps its journal on the server when a code is set", async () => {
    const r = await prepare(server(), { resolved: resolveGuidance("?guidance=shadow") });
    expect(r.server.client).not.toBeNull();
    expect(r.server.status).toMatchObject({ journal: "kept", why: "mode-does-not-deliver" });
    expect(r.resolved.session.delivery).toBe(false);
  });
});

describe("the reviewer code and the uploader", () => {
  it("the code is kept only when long enough, and forgotten on request", () => {
    const st = storageOf(null);
    expect(readReviewCode(st)).toBeNull();
    writeReviewCode(st, "  reviewer-code-1234  ");
    expect(readReviewCode(st)).toBe("reviewer-code-1234");
    writeReviewCode(st, "short");
    expect(readReviewCode(st)).toBeNull();
    writeReviewCode(st, null);
    expect(st.map.size).toBe(0);
    expect(readReviewCode(null)).toBeNull();
  });

  it("the uploader sends rows in order and stays unhealthy after one failure", async () => {
    const sent: number[][] = [];
    let fail = false;
    const rows: JournalRow[] = [];
    const up = createJournalUploader({ append: async (batch) => { sent.push(batch.map((r) => r.j)); return fail ? { ok: false, status: 409 } : { ok: true, length: batch.at(-1)!.j + 1 }; } }, () => rows);
    rows.push({ j: 0 } as JournalRow, { j: 1 } as JournalRow);
    await up.settled();
    expect(sent).toEqual([[0, 1]]);
    expect(up.healthy()).toBe(true);
    rows.push({ j: 2 } as JournalRow);
    fail = true;
    await up.settled();
    expect(up.healthy()).toBe(false);
    expect(up.failure()).toBe(409);
    rows.push({ j: 3 } as JournalRow);
    await up.settled();
    expect(sent).toEqual([[0, 1], [2]]);
    expect(createGuidanceClient(async () => ({ status: 200, json: async () => ({}) }), null).hasCode).toBe(false);
  });
});
