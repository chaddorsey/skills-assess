// Plan 033, unit C1 (docs/completion/033-C1.md): the chooser slot on the page, and the scripted stand-in.
//  - `checkAnswer`: one option of THIS menu or wait, a reason from the closed list; anything else is invalid;
//  - `scriptedChoice`: the fixed table, on real packets and menus;
//  - live, with the real record, coordinator and deliverer and a FAKE server client: `guidance=chooser` gives the
//    chooser every boundary's decision; the request is `{ state, menu }`; the chosen move is staged by the existing
//    deliverer after the settle time and a recheck; the journal has the menu's intended acts, the choice, the chooser
//    code and the reason code, with source `advisor`, and never the source `partner`; wait, an invalid answer, a
//    failed route and a late answer present nothing, and nothing takes their place.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { EvidenceEntry, GuidanceSession, JournalRow } from "@hazbot/contracts";
import { DEFAULT_ZONE, RESULTS, SPARK_A, SPARK_B, endPayload, startPayload } from "../../../../fixtures/wildfire-model/engine/generate";
import { createRecord } from "../evidence/record";
import { createMemoryStore } from "../evidence/store";
import { mountGuidance, prepareGuidance, type ServerPart } from "../features/guidance";
import { readingFor } from "./adapters/index";
import { CHOOSER_REASONS, SCRIPTED_TABLE, checkAnswer, scriptedChoice, type ChooseRequest } from "./chooser";
import type { GuidanceClient } from "./client";
import { CHOOSER_DEADLINE_MS, SETTLE_MS } from "./delivery";
import type { FamilySign } from "./family-moves";
import { foldHistory } from "./history";
import { menuFor } from "./menu";
import { resolveGuidance } from "./mode";
import { ownerOf } from "./ownership";
import { readInvestigation, type Investigation } from "./read";
import { STATE_VERSION, investigationState } from "./state";
import { cut } from "./testkit";

const FAMILY = ["chick", "crocodile", "rabbit"];
const MEDIUM_ZONE: readonly [string, string, string] = ["Plains", "Shrub", "Medium Drought"];
const CONTRAST = { zones: [DEFAULT_ZONE, MEDIUM_ZONE], sparks: [SPARK_A, SPARK_B] };
const flush = () => new Promise<void>((r) => setImmediate(r));
const ALL_THERE = { anchor: () => true, element: () => true, graphLine: () => true };

const fixture = (name: string): { sim: string; page: string; entries: EvidenceEntry[] } => JSON.parse(readFileSync(new URL(`../../../../fixtures/guidance/${name}.json`, import.meta.url), "utf8"));
function requestAt(name: string, n: number, o: { family?: readonly string[]; owl?: boolean; goal?: boolean } = {}): ChooseRequest & { inv: Investigation } {
  const fx = fixture(name);
  const r = readingFor(fx.sim)!;
  const prefix = fx.entries.slice(0, n);
  const inv = readInvestigation(prefix, { page: fx.page, adapter: r.adapter, capabilities: { ...r.capabilities, owl: o.owl === true, ...(o.family ? { family: o.family } : {}) }, ...(o.goal ? { goal: { status: "confirmed" as const, kind: "causal" as const, focal: "drought", revision: "goal-1" } } : {}) });
  const history = foldHistory([], prefix, cut(inv.throughSeq, 0));
  return { inv, state: investigationState(inv, history), menu: menuFor(inv, history, { allowancePerVisit: 3, mode: "chooser" }, { request: `req-${name}`, nowElapsedMs: 60_000, targets: ALL_THERE, drafts: true }).menu };
}
const moveOf = (r: ChooseRequest, id: string): string => r.menu.options.find((o) => o.id === id)!.move;

describe("checkAnswer", () => {
  const r = requestAt("wildfire-a2p3-base", 99, { goal: true, owl: true });
  const [, a, b] = r.menu.options;
  it("accepts exactly one option of this menu, or wait, with a reason from the closed list", () => {
    expect(checkAnswer({ choice: a!.id, reason: "direct-attention-to-evidence" }, r.menu)).toEqual({ ok: true, answer: { choice: a!.id, reason: "direct-attention-to-evidence" } });
    expect(checkAnswer(JSON.stringify({ choice: "wait", reason: "leave-the-learner-to-it" }), r.menu)).toEqual({ ok: true, answer: { choice: "wait", reason: "leave-the-learner-to-it" } });
    expect(CHOOSER_REASONS.every((x) => /^[a-z-]+$/.test(x))).toBe(true);
  });
  it("refuses an unknown option, an id of another request, a move id, two options, prose, extra keys, an unknown reason", () => {
    const other = requestAt("wildfire-a2p3-inspected", 99, { goal: true, owl: true });
    const why = (x: unknown) => { const c = checkAnswer(x, r.menu); return c.ok ? "ok" : c.why; };
    expect(why({ choice: "o999", reason: "other" })).toBe("option-not-on-the-menu");
    expect(other.menu.options[1]!.id).not.toBe(a!.id);
    expect(why({ choice: other.menu.options[1]!.id, reason: "other" })).toBe("option-not-on-the-menu");
    expect(why({ choice: "glance-graph-tab", reason: "other" })).toBe("option-not-on-the-menu");
    expect(why({ choice: [a!.id, b!.id], reason: "other" })).toBe("choice-is-not-one-option");
    expect(why({ choice: `${a!.id} ${b!.id}`, reason: "other" })).toBe("option-not-on-the-menu");
    expect(why("Point at the graph.")).toBe("not-json");
    expect(why(null)).toBe("not-an-object");
    expect(why([{ choice: a!.id, reason: "other" }])).toBe("not-an-object");
    expect(why({ choice: a!.id, reason: "other", second: b!.id })).toBe("not-exactly-choice-and-reason");
    expect(why({ choice: a!.id })).toBe("not-exactly-choice-and-reason");
    expect(why({ choice: a!.id, reason: "PROMPTING_NEXT_STEP" })).toBe("reason-not-in-the-closed-list");
  });
});

describe("the scripted stand-in: a fixed table from situation to choice", () => {
  const pick = (r: ChooseRequest) => { const c = scriptedChoice(r); return [c.row, c.choice === "wait" ? "wait" : moveOf(r, c.choice), c.reason]; };
  it("Wildfire: not looked at, the gesture toward the Graph tab; looked at, the question; with no question on the menu, the sign", () => {
    expect(pick(requestAt("wildfire-a2p3-base", 99, { goal: true, owl: true, family: FAMILY }))).toEqual(["run-end/not-looked", "glance-graph-tab", "direct-attention-to-evidence"]);
    expect(pick(requestAt("wildfire-a2p3-inspected", 99, { goal: true, owl: true, family: FAMILY }))).toEqual(["run-end/looked", "ask-owl-q-w-a2p3-difference", "elicit-an-observation"]);
    expect(pick(requestAt("wildfire-a2p3-inspected", 99, { goal: true, family: FAMILY }))).toEqual(["run-end/looked", "show-sign-w-a2p3-two-factors", "elicit-an-observation"]);
    // Looked at, and nothing worded on the menu: it waits rather than point at a graph already open (where our menu offers that).
    expect(pick(requestAt("wildfire-a2p3-inspected", 99, { goal: true }))).toEqual(["run-end/looked", "wait", "nothing-suitable-on-the-menu"]);
  });
  it("Flood: before a claim, the triad; an uncited claim, the shelf; a story with frames, the frames", () => {
    expect(pick(requestAt("flood-storyboard-cite", 8, { family: FAMILY }))).toEqual(["run-end/no-graph/no-claim", "show-triad-f-a2p1-tr03", "offer-a-rival-idea"]);
    expect(pick(requestAt("flood-storyboard-cite", 8))).toEqual(["run-end/no-graph/no-claim", "wait", "nothing-suitable-on-the-menu"]);
    expect(pick(requestAt("flood-storyboard-cite", 11, { owl: true, family: FAMILY }))).toEqual(["claim-commit/uncited", "indicate-evidence-shelf", "direct-attention-to-evidence"]);
    expect(pick(requestAt("flood-storyboard-synthesize", 99, { owl: true }))).toEqual(["story-review/frames", "invite-frame-comparison", "prompt-a-comparison"]);
    expect(pick(requestAt("flood-storyboard-cite", 99, { owl: true }))).toEqual(["story-review/uncited", "indicate-evidence-shelf", "direct-attention-to-evidence"]);
  });
  it("help still open, or just put away: wait. No row: wait. The same request always gives the same answer", () => {
    const r = requestAt("wildfire-a2p3-base", 99, { goal: true, owl: true });
    expect(pick({ ...r, state: { ...r.state, priorHelp: [{ shown: "glance-graph-tab", by: "hazbot", ended: "still-open" }] } })).toEqual(["help-open-or-declined", "wait", "help-was-just-given"]);
    expect(pick({ ...r, state: { ...r.state, priorHelp: [{ shown: "ask-owl-q-w-a2p3-difference", by: "owl", ended: "declined" }] } })).toEqual(["help-open-or-declined", "wait", "help-was-just-given"]);
    expect(pick({ ...r, state: { ...r.state, moment: "none" } })).toEqual(["no-row", "wait", "leave-the-learner-to-it"]);
    expect(JSON.stringify(scriptedChoice(r))).toBe(JSON.stringify(scriptedChoice(r)));
    expect(SCRIPTED_TABLE.map((x) => x.name)).toHaveLength(new Set(SCRIPTED_TABLE.map((x) => x.name)).size);
  });
});

// ---- Live: the real record, coordinator and deliverer; a fake server client ---------------------------------------------

type Reply = { chooser?: string; outcome: "choice"; choice: string; reason: string } | { chooser?: string | null; outcome: "invalid" | "failed" };
function world(o: { search?: string; delivery?: boolean; client?: boolean; latencyMs?: number; answer?: (request: ChooseRequest, n: number) => Reply; family?: readonly string[] } = {}) {
  let t = 1_795_154_100_000;
  const timers: { id: number; at: number; fn: () => void }[] = [];
  let nextId = 0;
  const schedule = (fn: () => void, ms: number) => {
    const id = nextId++;
    timers.push({ id, at: t + ms, fn });
    return () => {
      const i = timers.findIndex((x) => x.id === id);
      if (i >= 0) timers.splice(i, 1);
    };
  };
  const advance = async (ms: number) => {
    const end = t + ms;
    await flush();
    for (;;) {
      timers.sort((a, b) => a.at - b.at || a.id - b.id);
      const next = timers[0];
      if (!next || next.at > end) break;
      timers.shift();
      t = next.at;
      next.fn();
      await flush();
    }
    t = end;
    await flush();
  };
  const record = createRecord({ store: createMemoryStore(), now: () => t, sessionId: "c1-test" });
  record.setRung("a2p3");
  const ev = (name: string, data?: unknown) => record.appendStreamEvent({ name, data, at: t })!;
  const requests: ChooseRequest[] = [];
  let stored = 0;
  const bounded: { target: string; rung: number; ceiling: number }[] = [];
  const asks: string[] = [];
  const shows: (readonly FamilySign[])[] = [];
  const search = o.search ?? "?page=a2p3&guidance=chooser&guidance-goal=causal:drought";
  const resolved = resolveGuidance(search);
  const session: GuidanceSession = { ...resolved.session, delivery: o.delivery ?? true };
  const debug: Record<string, unknown> = {};
  const answer = o.answer ?? ((r) => ({ ...scriptedChoice(r), outcome: "choice" as const, chooser: "scripted" }));
  const client = {
    choose: (_learner: string, request: ChooseRequest) =>
      new Promise((resolve) => {
        requests.push(JSON.parse(JSON.stringify(request)) as ChooseRequest);
        const a = answer(request, requests.length);
        const reply = a.outcome === "choice" ? { outcome: "choice", choice: a.choice, reason: a.reason, chooser: a.chooser ?? "scripted", requestId: `req_fake_${requests.length}` } : { outcome: a.outcome, chooser: a.chooser ?? null, requestId: null };
        if (o.latencyMs) schedule(() => resolve(reply), o.latencyMs);
        else resolve(reply);
      }),
    // As the server answers: the length of the journal it now holds.
    append: async (rows: readonly JournalRow[]) => ({ ok: true as const, length: (stored += rows.length) }),
  } as unknown as GuidanceClient;
  const server: ServerPart = { client: o.client === false ? null : client, restored: null, setReviewCode: () => true, status: { reached: true, reviewCode: "set", serverDelivery: true, arm: null, why: null, journal: "kept", live: false, chooser: "scripted" } };
  const handle = mountGuidance({
    record,
    sim: "wildfire-model",
    page: "a2p3",
    resolved: { ...resolved, session },
    debug,
    search,
    server,
    owl: search.includes("owl=1"),
    ...(o.family ? { family: o.family } : {}),
    targets: ALL_THERE,
    hazbotGestures: true,
    delivery: {
      startBounded: (intent, x) => {
        bounded.push({ target: intent.target, rung: intent.rung, ceiling: x.ceiling });
        return { ok: true, episode: bounded.length, rung: intent.rung };
      },
      cancelBounded: () => false,
      schedule,
      now: () => t,
      askOwl: async (q) => {
        const e = record.append({ kind: "action-dispatched", source: "rules", action: { type: "owlAsk", presenter: "sibling", text: q.text } });
        asks.push(q.text);
        return { ok: true, seq: e.seq };
      },
      showSigns: async (signs) => {
        const e = record.append({ kind: "action-dispatched", source: "rules", action: { type: "showSigns", presenter: "sibling", signs: signs as never, layout: "stagger" } });
        shows.push(signs);
        return { ok: true, seq: e.seq };
      },
      dismissSigns: () => {},
    },
  });
  const run = async (start = CONTRAST) => {
    ev("SimulationStarted", startPayload(start));
    await advance(30_000);
    ev("SimulationEnded", endPayload([RESULTS.FLAT_1, RESULTS.MEDIUM]));
    await flush();
  };
  const all = (): readonly JournalRow[] => handle.sink.rows();
  // The rows of real boundaries (a run's end, a claim, the story). While a run is going there is no boundary: the
  // chooser is not asked and a `wait:busy` is journalled, as for every owner; those rows are left out of these checks.
  const rows = (): readonly JournalRow[] => {
    const idle = new Set(all().filter((r) => r.payload.type === "boundary" && r.payload.trigger === "none").map((r) => r.opportunityId));
    return all().filter((r) => !idle.has(r.opportunityId));
  };
  const decisions = () => rows().flatMap((r) => (r.payload.type === "decision" ? [{ source: r.payload.source, code: r.payload.code, passive: r.payload.passive, chooser: r.payload.chooser, reason: r.payload.reason, offered: r.payload.offered, offeredNto: r.payload.offeredNto, nto: r.payload.nto }] : []));
  const codes = () => rows().flatMap((r) => (r.payload.type === "decision" ? [`${r.payload.source}${r.payload.passive ? "(passive)" : ""} ${r.payload.code}`] : r.payload.type === "withdrawal" ? [`withdrawn ${r.payload.code}`] : []));
  return { record, ev, advance, run, requests, bounded, asks, shows, rows, all, decisions, codes, handle, status: () => (debug.guidance as { status(): Record<string, any> }).status() };
}

describe("guidance=chooser", () => {
  it("is its own mode: the chooser owns every boundary, the local selector is a passive comparator, and nothing in it is the partner", () => {
    const r = resolveGuidance("?guidance=chooser");
    expect(r).toMatchObject({ mounted: true, problem: null, session: { mode: "chooser", owner: "advisor", transport: "none", delivery: false, allowancePerVisit: 3 } });
    for (const b of ["run-end", "claim-commit", "story-review", "none"] as const) expect(ownerOf(r.session, b)).toEqual({ owner: "advisor", comparators: ["local"], reason: "chooser-owns-every-boundary" });
  });

  it("after a drought contrast: the request is { state, menu }; the scripted stand-in's gesture is staged after the settle time, through the ladder; the journal says who chose, what, and why", async () => {
    const w = world({ search: "?page=a2p3&owl=1&guidance=chooser&guidance-goal=causal:drought" });
    await w.run();
    // Asked at once; nothing staged and nothing reserved while the answer and the settle time are awaited.
    expect(w.requests).toHaveLength(1);
    expect(Object.keys(w.requests[0]!).sort()).toEqual(["menu", "state"]);
    expect(w.requests[0]!.state.version).toBe(STATE_VERSION);
    expect(w.requests[0]!.state.runs).toHaveLength(1);
    expect(w.requests[0]!.menu.options.map((o) => o.move)).toEqual(["wait", "glance-graph-tab", "ask-owl-q-w-a2p3-difference"]);
    expect(w.bounded).toEqual([]);
    expect(w.rows().some((r) => r.payload.type === "reservation")).toBe(false);
    await w.advance(SETTLE_MS + 100);
    expect(w.bounded).toEqual([{ target: "graph-tab", rung: 2, ceiling: 2 }]);
    expect(w.asks).toEqual([]);
    expect(w.codes()).toEqual(["advisor route:advisor", "local(passive) pick:glance-graph-tab", "advisor pick:glance-graph-tab"]);
    const [routed, local, answered] = w.decisions();
    // The menu's intended acts are journalled beside what was offered; the chooser never saw them.
    expect(routed).toMatchObject({ source: "advisor", passive: false, offered: ["wait", "glance-graph-tab", "ask-owl-q-w-a2p3-difference"], offeredNto: [null, null, "PROMPTING_NEXT_STEP"] });
    expect(local).toMatchObject({ source: "local", passive: true });
    expect(answered).toMatchObject({ source: "advisor", passive: false, code: "pick:glance-graph-tab", chooser: "scripted", reason: "direct-attention-to-evidence", nto: null });
    expect(JSON.stringify(w.requests[0])).not.toMatch(/PROMPTING_|"nto"/);
    const ownership = w.rows().find((r) => r.payload.type === "ownership")!.payload;
    expect(ownership).toMatchObject({ mode: "chooser", owner: "advisor", displayOwner: "advisor" });
    expect(w.rows().filter((r) => r.payload.type === "reservation").map((r) => (r.payload.type === "reservation" ? r.payload.held : null))).toEqual([true]);
    // The stand-in is never the partner: no row has that source, and the word is nowhere in the journal or its header.
    expect(w.rows().some((r) => r.payload.type === "decision" && r.payload.source === "partner")).toBe(false);
    expect(JSON.stringify([w.handle.sink.header, w.all()])).not.toMatch(/partner|foreverlearning/i);
    // While the run was going nobody was asked: the host's own reason, journalled.
    expect(w.all().flatMap((r) => (r.payload.type === "decision" && r.payload.source === "advisor" ? [r.payload.code] : []))[0]).toBe("wait:busy");
    expect(w.status().chooser).toEqual({ asked: 1, requestIds: ["req_fake_1"] });
    // Deciding again on the same state asks nobody again.
    w.ev("SimulationMouseEnter");
    await w.advance(60_000);
    expect(w.requests).toHaveLength(1);
    expect(w.bounded).toHaveLength(1);
  });

  it("the chooser may pick what our rules would not: the question at a run's end (asked through the owl), a sign (shown through the family)", async () => {
    const question = world({ search: "?page=a2p3&owl=1&guidance=chooser&guidance-goal=causal:drought", answer: (r) => ({ outcome: "choice", choice: r.menu.options.find((o) => o.form === "question")!.id, reason: "elicit-an-observation", chooser: "scripted" }) });
    await question.run();
    await question.advance(SETTLE_MS + 100);
    expect(question.asks).toEqual(["What difference between zones can you point to in your evidence?"]);
    expect(question.bounded).toEqual([]);
    expect(question.decisions().at(-1)).toMatchObject({ source: "advisor", code: "pick:ask-owl-q-w-a2p3-difference", nto: "PROMPTING_NEXT_STEP", reason: "elicit-an-observation" });
    expect(question.codes()).toContain("local(passive) pick:glance-graph-tab");

    const sign = world({ search: "?page=a2p3&family=1&guidance=chooser&guidance-goal=causal:drought", family: FAMILY, answer: (r) => { const o = r.menu.options.find((x) => x.form === "sign"); return o ? { outcome: "choice", choice: o.id, reason: "offer-a-rival-idea" } : { outcome: "choice", choice: "wait", reason: "leave-the-learner-to-it" }; } });
    await sign.run();
    await sign.advance(SETTLE_MS + 100);
    // At the run's end the sign's evidence is not there yet (nobody has looked): not on the menu, so the chooser waits.
    expect(sign.decisions().at(-1)).toMatchObject({ code: "wait:advisor", reason: "leave-the-learner-to-it" });
    expect(sign.shows).toEqual([]);
  });

  it("wait is a decision: journalled `wait:advisor` with the chooser's reason, nothing staged, no reservation", async () => {
    const w = world({ answer: () => ({ outcome: "choice", choice: "wait", reason: "leave-the-learner-to-it", chooser: "scripted" }) });
    await w.run();
    await w.advance(60_000);
    expect(w.codes()).toEqual(["advisor route:advisor", "local(passive) pick:glance-graph-tab", "advisor wait:advisor"]);
    expect(w.decisions().at(-1)).toMatchObject({ chooser: "scripted", reason: "leave-the-learner-to-it" });
    expect(w.bounded).toEqual([]);
    expect(w.rows().some((r) => r.payload.type === "reservation" || r.payload.type === "delivery")).toBe(false);
  });

  it("an unknown option, an option id of another request, two options or prose present nothing, and nothing takes their place", async () => {
    const stale = requestAt("wildfire-a2p3-base", 99, { goal: true }).menu.options[1]!.id;
    const bad: ((r: ChooseRequest) => Reply)[] = [
      () => ({ outcome: "choice", choice: "o0000", reason: "other" }),
      () => ({ outcome: "choice", choice: stale, reason: "other" }),
      (r) => ({ outcome: "choice", choice: `${r.menu.options[1]!.id},wait`, reason: "other" }),
      () => ({ outcome: "choice", choice: "glance-graph-tab", reason: "other" }),
      (r) => ({ outcome: "choice", choice: r.menu.options[1]!.id, reason: "I think this is best" }),
      () => ({ outcome: "invalid", chooser: "openai-gpt-5.4-mini-2026-03-17" }),
    ];
    for (const [i, answer] of bad.entries()) {
      const w = world({ answer });
      await w.run();
      await w.advance(60_000);
      expect(w.codes().at(-1), `case ${i}`).toBe("advisor advisor:invalid");
      expect(w.bounded, `case ${i}`).toEqual([]);
      expect(w.asks, `case ${i}`).toEqual([]);
      expect(w.rows().some((r) => r.payload.type === "reservation" || r.payload.type === "delivery"), `case ${i}`).toBe(false);
      // The local selector had a move of its own on this very reading; it is NOT used as a fallback.
      expect(w.codes()).toContain("local(passive) pick:glance-graph-tab");
    }
  });

  it("a failed route, a missing client and a session that may not deliver: `advisor:failed`, nothing shown", async () => {
    const failed = world({ answer: () => ({ outcome: "failed" }) });
    await failed.run();
    await failed.advance(60_000);
    expect(failed.codes().at(-1)).toBe("advisor advisor:failed");
    expect(failed.bounded).toEqual([]);
    const noClient = world({ client: false });
    await noClient.run();
    await noClient.advance(60_000);
    expect(noClient.codes().at(-1)).toBe("advisor advisor:failed");
    expect(noClient.requests).toEqual([]);
    const observing = world({ delivery: false });
    await observing.run();
    await observing.advance(60_000);
    expect(observing.codes()).toEqual(["advisor route:advisor", "local(passive) pick:glance-graph-tab", "advisor advisor:failed"]);
    expect(observing.requests).toEqual([]);
    expect(observing.bounded).toEqual([]);
  });

  it("a late answer is dropped: the learner started another run (withdrawn, never staged); or the deadline passed (failed)", async () => {
    const w = world({ latencyMs: 5_000 });
    await w.run();
    expect(w.requests).toHaveLength(1);
    w.ev("SimulationRestarted");
    w.ev("SimulationStarted", startPayload(CONTRAST));
    await w.advance(10_000);
    expect(w.codes()).toEqual(["advisor route:advisor", "local(passive) pick:glance-graph-tab", "withdrawn cancel:new-run"]);
    expect(w.bounded).toEqual([]);
    expect(w.rows().some((r) => r.payload.type === "reservation")).toBe(false);
    const slow = world({ latencyMs: CHOOSER_DEADLINE_MS + 5_000 });
    await slow.run();
    await slow.advance(CHOOSER_DEADLINE_MS + 60_000);
    expect(slow.codes().at(-1)).toBe("advisor advisor:failed");
    expect(slow.bounded).toEqual([]);
  });

  it("hard checks come before the request: with a question still open and help just given, the next run's end asks nobody", async () => {
    const w = world({ search: "?page=a2p3&owl=1&guidance=chooser&guidance-goal=causal:drought", answer: (r) => ({ outcome: "choice", choice: r.menu.options.find((o) => o.form === "question")!.id, reason: "elicit-an-observation" }) });
    await w.run();
    await w.advance(SETTLE_MS + 100);
    expect(w.asks).toHaveLength(1);
    expect(w.requests).toHaveLength(1);
    // A second run ends a few seconds after the question went up: the question is still open (the page is busy) and
    // the 20 s quiet interval has not passed. The menu is `wait` alone, so nobody is asked.
    w.ev("SimulationRestarted");
    w.ev("SimulationStarted", startPayload(CONTRAST));
    await w.advance(2_000);
    w.ev("SimulationEnded", endPayload([RESULTS.FLAT_1, RESULTS.MEDIUM]));
    await w.advance(1_000);
    expect(w.requests).toHaveLength(1);
    expect(w.codes().at(-2)).toBe("advisor wait:busy");
    const exclusions = w.rows().flatMap((r) => (r.payload.type === "eligibility" ? [r.payload.exclusions] : [])).at(-1)!;
    expect(exclusions).toEqual(expect.arrayContaining(["busy-owl-question", "quiet-interval"]));
    expect(w.asks).toHaveLength(1);
    // The visit's allowance holds for the chooser as for anyone: 3 in this mode.
    expect(w.handle.sink.header.session.allowancePerVisit).toBe(3);
  });
});

describe("prepareGuidance for the chooser", () => {
  const CONFIG = { api: "hazbot-guidance", delivery: true, reviewCode: "required", live: { learn: false }, budget: null, chooser: { standin: "scripted", available: true, chooser: "scripted" } };
  const prepare = (config: Record<string, unknown> | null, code: string | null = "reviewer-code-1234", journalStatus = 200) =>
    prepareGuidance({
      resolved: resolveGuidance("?guidance=chooser"),
      entries: [],
      sessionId: "s-1",
      sim: "wildfire-model",
      page: "a2p3",
      merged: "?guidance=chooser",
      hasBoundedStart: true,
      fetchFn: async (url) => (url.endsWith("/config") ? { status: config === null ? 500 : 200, json: async () => config } : { status: journalStatus, json: async () => ({ ok: true, rows: [] }) }),
      storage: { getItem: () => code, setItem: () => {}, removeItem: () => {} },
    });
  it("delivers only with the server's permission, a reviewer code, a kept journal and a chooser that can answer; says why not, as a code", async () => {
    const ok = await prepare(CONFIG);
    expect(ok.resolved.session).toMatchObject({ mode: "chooser", owner: "advisor", delivery: true });
    expect(ok.server.status).toMatchObject({ why: null, chooser: "scripted", journal: "kept" });
    expect((await prepare({ ...CONFIG, delivery: false })).server.status.why).toBe("server-delivery-off");
    expect((await prepare(CONFIG, null)).server.status.why).toBe("no-reviewer-code");
    expect((await prepare(CONFIG, "reviewer-code-1234", 401)).server.status.why).toBe("reviewer-code-refused");
    expect((await prepare({ ...CONFIG, chooser: undefined })).server.status.why).toBe("no-chooser-route");
    expect((await prepare({ ...CONFIG, chooser: { standin: "openai", available: false, chooser: "openai-x" } })).server.status.why).toBe("chooser-unavailable");
    for (const p of [await prepare({ ...CONFIG, delivery: false }), await prepare(CONFIG, null), await prepare(null)]) expect(p.resolved.session.delivery).toBe(false);
  });
});
