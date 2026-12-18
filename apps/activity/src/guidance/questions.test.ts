// Plan 033, unit Q1 (docs/completion/033-Q1.md): library questions through the owl.
//  - the allowlist: at least four drafts (two Wildfire, one on a2p3; two Flood), each with a known picture or none;
//  - `questionFor`: a question only on its page, at its boundary, with everything it needs readable; nothing without
//    the owl or without leave to ask drafts;
//  - the selector: a practice rule's wordless move always comes before a question;
//  - live, with the real record and a fake owl: asked once after the settle time; never two at once; a response is
//    journalled as that it arrived (never its words: a canary string typed as the answer is absent from the journal);
//    "Not now" is journalled as declined and the question is not asked again; a new run before the settle time cancels; the second question waits for the first to have been asked.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { EvidenceEntry, GuidanceSession, JournalRow } from "@hazbot/contracts";
import { DEFAULT_ZONE, RESULTS, SPARK_A, SPARK_B, endPayload, startPayload } from "../../../../fixtures/wildfire-model/engine/generate";
import { createRecord } from "../evidence/record";
import { createMemoryStore } from "../evidence/store";
import { mountGuidance } from "../features/guidance";
import { PICTURES } from "../pictures/allowlist";
import { readingFor } from "./adapters/index";
import { SETTLE_MS } from "./delivery";
import { resolveGuidance } from "./mode";
import { detect } from "./opportunities";
import { ASK_OWL_PREFIX, DRAFT_QUESTIONS, askOwlMove, missingNeeds, questionById, questionFor, questionOfMove } from "./questions";
import { readInvestigation, type Investigation } from "./read";
import { selectLocal } from "./selection";

const CANARY = "CANARY-LEARNER-TEXT-7f3a the drier zone burned much more";
const MEDIUM_ZONE: readonly [string, string, string] = ["Plains", "Shrub", "Medium Drought"];
const CONTRAST = { zones: [DEFAULT_ZONE, MEDIUM_ZONE], sparks: [SPARK_A, SPARK_B] };
const SAME = { zones: [DEFAULT_ZONE, DEFAULT_ZONE], sparks: [SPARK_A, SPARK_B] };
const flush = () => new Promise<void>((r) => setImmediate(r));

const fixture = (name: string): { sim: string; page: string; entries: EvidenceEntry[] } => JSON.parse(readFileSync(new URL(`../../../../fixtures/guidance/${name}.json`, import.meta.url), "utf8"));
function floodAt(name: string, n: number, owl = true): Investigation {
  const fx = fixture(name);
  const r = readingFor(fx.sim)!;
  return readInvestigation(fx.entries.slice(0, n), { page: fx.page, adapter: r.adapter, capabilities: { ...r.capabilities, owl } });
}
const PASS = () => ({ eligible: true, exclusions: [], wait: null, budgetLeft: 3 });

describe("the allowlist of draft questions", () => {
  it("has at least four: two Wildfire (one on a2p3) and two Flood; every one a draft with a library entry, a boundary and needs", () => {
    expect(DRAFT_QUESTIONS.length).toBeGreaterThanOrEqual(4);
    expect(DRAFT_QUESTIONS.filter((q) => q.sim === "wildfire-model").length).toBeGreaterThanOrEqual(2);
    expect(DRAFT_QUESTIONS.some((q) => q.sim === "wildfire-model" && q.page === "a2p3")).toBe(true);
    expect(DRAFT_QUESTIONS.filter((q) => q.sim === "flooding-model").length).toBeGreaterThanOrEqual(2);
    expect(DRAFT_QUESTIONS.filter((q) => q.sim === "flooding-model").every((q) => q.boundary === "claim-commit" || q.boundary === "story-review")).toBe(true);
    for (const q of DRAFT_QUESTIONS) {
      expect(q.review, q.id).toBe("draft");
      expect(q.library, q.id).toMatch(/^[WF]-A\dP\d-Q\d\d$/);
      expect(q.text.length, q.id).toBeGreaterThan(10);
      expect(q.text.length, q.id).toBeLessThanOrEqual(280);
      expect(q.needs.length, q.id).toBeGreaterThan(0);
      if (q.picture !== null) expect(PICTURES.some((p) => p.id === q.picture), q.id).toBe(true);
      expect(questionOfMove(askOwlMove(q.id))).toBe(q);
      expect(`pick:${askOwlMove(q.id)}`).toMatch(/^pick:[a-z0-9-]+$/);
    }
    expect(DRAFT_QUESTIONS.some((q) => q.picture !== null)).toBe(true);
    expect(questionById("no-such")).toBeNull();
    expect(questionOfMove("glance-graph-tab")).toBeNull();
  });
});

describe("questionFor", () => {
  it("nothing without the owl, and nothing unless drafts may be asked", () => {
    expect(questionFor(floodAt("flood-storyboard-no-claim", 12), [], true)?.id).toBe("q-f-a2p1-combinations");
    expect(questionFor(floodAt("flood-storyboard-no-claim", 12, false), [], true)).toBeNull();
    expect(questionFor(floodAt("flood-storyboard-no-claim", 12), [], false)).toBeNull();
  });

  it("Flood: each question only at its own boundary with what it needs; withheld when the evidence is missing", () => {
    // A committed claim and two runs, at a claim commit.
    expect(questionFor(floodAt("flood-storyboard-claim-revised", 17), [], true)?.id).toBe("q-f-a2p1-together");
    // A story with a frame and two runs, at a story review.
    expect(questionFor(floodAt("flood-storyboard-no-claim", 12), [], true)?.id).toBe("q-f-a2p1-combinations");
    // The story has no frame yet (everything is in the drawer): withheld, and it says what is missing.
    const drawer = floodAt("flood-storyboard-drawer-only", 15);
    expect(drawer.boundary.kind).toBe("story-review");
    expect(questionFor(drawer, [], true)).toBeNull();
    expect(missingNeeds(questionById("q-f-a2p1-combinations")!, drawer, [])).toEqual(["story-frame"]);
    // A run's end is neither question's boundary on Flood.
    const runEnd = floodAt("flood-storyboard-cite", 8);
    expect(runEnd.boundary.kind).toBe("run-end");
    expect(questionFor(runEnd, [], true)).toBeNull();
    // Already asked in this visit: not again.
    expect(questionFor(floodAt("flood-storyboard-no-claim", 12), ["q-f-a2p1-combinations"], true)).toBeNull();
    // Another page: never.
    expect(questionFor({ ...floodAt("flood-storyboard-no-claim", 12), page: "a2p2" }, [], true)).toBeNull();
  });

  it("a practice rule's move comes before a question: where `cite` finds something, the selector picks its move", () => {
    const inv = floodAt("flood-storyboard-cite", 11);
    expect(questionFor(inv, [], true)?.id).toBe("q-f-a2p1-together");
    const d = selectLocal(inv, detect(inv), PASS, { asked: [], drafts: true });
    expect(d.code).toBe("pick:indicate-evidence-shelf");
    expect(d.question ?? null).toBeNull();
    // With nothing for a rule to do, the question is the pick; without leave to ask drafts, silence as before.
    const free = floodAt("flood-storyboard-claim-revised", 17);
    expect(selectLocal(free, detect(free), PASS, { asked: [], drafts: true }).code).toBe("pick:ask-owl-q-f-a2p1-together");
    expect(selectLocal(free, detect(free), PASS).code).toMatch(/^wait:/);
    // The hard checks apply to a question as to any move.
    expect(selectLocal(free, detect(free), () => ({ eligible: false, exclusions: ["quiet-interval"], wait: "busy", budgetLeft: 3 }), { asked: [], drafts: true }).code).toBe("wait:busy");
  });
});

// ---- Live: the real record and coordinator, a fake owl ----------------------------------------------------------------

function world(o: { delivery?: boolean; search?: string } = {}) {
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
  const record = createRecord({ store: createMemoryStore(), now: () => t, sessionId: "q1-test" });
  record.setRung("a2p3");
  const ev = (name: string, data?: unknown) => record.appendStreamEvent({ name, data, at: t })!;
  const asks: { text: string; picture: string | null; seq: number }[] = [];
  let dismiss: ((askedSeq: number) => void) | null = null;
  const search = o.search ?? "?page=a2p3&owl=1&guidance=local&guidance-goal=causal:drought";
  const resolved = resolveGuidance(search);
  const session: GuidanceSession = { ...resolved.session, delivery: o.delivery ?? true };
  const debug: Record<string, unknown> = {};
  const handle = mountGuidance({
    record,
    sim: "wildfire-model",
    page: "a2p3",
    resolved: { ...resolved, session },
    debug,
    search,
    owl: true,
    onOwlDismissed: (l) => {
      dismiss = l;
      return () => (dismiss = null);
    },
    delivery: {
      startBounded: () => ({ ok: false, reason: "invalid-request", detail: "no engine in this test" }),
      cancelBounded: () => false,
      schedule,
      now: () => t,
      askOwl: async (q) => {
        // As the page's gate does: the dispatch is recorded, and its seq is the question's.
        const e = record.append({ kind: "action-dispatched", source: "rules", action: q.picture === null ? { type: "owlAsk", presenter: "sibling", text: q.text } : { type: "owlAskPicture", presenter: "sibling", text: q.text, picture: q.picture } });
        asks.push({ ...q, seq: e.seq });
        return { ok: true, seq: e.seq };
      },
    },
  });
  const run = async (start = CONTRAST) => {
    ev("SimulationStarted", startPayload(start));
    await advance(30_000);
    ev("SimulationEnded", endPayload([RESULTS.FLAT_1, RESULTS.MEDIUM]));
    await flush();
  };
  const rows = (): readonly JournalRow[] => handle.sink.rows();
  const codes = () => rows().flatMap((r) => (r.payload.type === "decision" ? [r.payload.code] : r.payload.type === "withdrawal" ? [`withdrawn ${r.payload.code}`] : []));
  const answer = (seq: number, text: string) => record.append({ kind: "owl-response", actor: "student", askedSeq: seq, question: asks.find((a) => a.seq === seq)!.text, text });
  const notNow = async (seq: number) => {
    dismiss?.(seq);
    record.append({ kind: "action-dispatched", source: "rules", action: { type: "owlLeave" } });
    await flush();
  };
  return { record, ev, advance, run, asks, rows, codes, answer, notNow, handle, status: () => (debug.guidance as { status(): Record<string, unknown> }).status() };
}
const FIRST = questionById("q-w-a2p3-difference")!;
const SECOND = questionById("q-w-a2p3-moisture")!;

describe("Wildfire a2p3, live", () => {
  it("after a drought contrast the wordless glance is the pick; once the student has opened the graph, the first question is asked, once", async () => {
    const w = world();
    await w.run();
    expect(w.codes()).toContain("pick:glance-graph-tab");
    await w.advance(SETTLE_MS + 100);
    // This session delivers questions only: the gesture is planned, released, and nothing is asked yet.
    expect(w.asks).toEqual([]);
    w.ev("ChartTabShown");
    await flush();
    expect(w.codes()).toContain(`pick:${ASK_OWL_PREFIX}${FIRST.id}`);
    expect(w.asks).toEqual([]);
    await w.advance(25_000);
    expect(w.asks).toEqual([{ text: FIRST.text, picture: null, seq: w.asks[0]!.seq }]);
    await w.advance(180_000);
    expect(w.asks).toHaveLength(1);
    const delivery = w.rows().filter((r) => r.payload.type === "delivery" && r.payload.realization === askOwlMove(FIRST.id));
    expect(delivery).toHaveLength(1);
    expect(delivery[0]!.payload).toMatchObject({ presenter: "sibling", target: "owl-card", render: "unknown", nativeSeq: w.asks[0]!.seq });
  });

  it("the pointer crossing the simulation after the run (as it does in real use) loses neither the gesture's moment nor the question's", async () => {
    const w = world();
    await w.run();
    w.ev("SimulationMouseEnter");
    w.ev("SimulationMouseLeave");
    await flush();
    expect(w.codes()).toContain("pick:glance-graph-tab");
    expect(w.codes().some((c) => c.startsWith("withdrawn"))).toBe(false);
    w.ev("SimulationMouseEnter");
    w.ev("ChartTabShown");
    w.ev("GraphDataRangeToggled", { showAll: true });
    w.ev("SimulationMouseLeave");
    await w.advance(25_000);
    expect(w.asks.map((a) => a.text)).toEqual([FIRST.text]);
    // A real new step (opening Setup) does move on.
    w.ev("TerrainPanelButtonClicked");
    await flush();
    expect(w.codes().at(-1)).toBe("wait:no-opportunity");
  });

  it("a page load is not the moment after the run: on a reloaded page nothing is asked about the run from before", async () => {
    const w = world();
    await w.run();
    w.ev("ChartTabShown");
    // The page is entered again (a reload appends a `rung` entry for the same page) before anything was asked.
    w.record.setRung("a2p3");
    w.ev("SimulationMouseEnter");
    await w.advance(60_000);
    expect(w.asks).toEqual([]);
    // A new run on the reloaded page, the graph still open: its moment is a moment again.
    await w.run();
    await w.advance(25_000);
    expect(w.asks.map((a) => a.text)).toEqual([FIRST.text]);
  });

  it("the journal records the intended act of what was offered and of what was chosen, and observes nothing by itself", async () => {
    const w = world();
    await w.run();
    w.ev("ChartTabShown");
    await w.advance(25_000);
    const pick = w.rows().find((r) => r.payload.type === "decision" && r.payload.code === `pick:${askOwlMove(FIRST.id)}`)!;
    expect(pick.payload).toMatchObject({ source: "local", nto: "PROMPTING_NEXT_STEP", offered: ["wait", askOwlMove(FIRST.id)], offeredNto: [null, "PROMPTING_NEXT_STEP"] });
    // The wordless gesture's decision carries no act and no offered acts (its menu had no worded move).
    const glance = w.rows().find((r) => r.payload.type === "decision" && r.payload.code === "pick:glance-graph-tab")!;
    expect(glance.payload).toMatchObject({ nto: null });
    expect("offeredNto" in glance.payload).toBe(false);
    // Nothing in the application writes an observed act: that is a coder's row, later.
    expect(w.rows().some((r) => r.payload.type === "interpretation")).toBe(false);
  });

  it("the question is withheld when the run does not contrast what the student is studying, and without the graph having been looked at", async () => {
    const w = world();
    await w.run(SAME);
    w.ev("ChartTabShown");
    await w.advance(60_000);
    expect(w.asks).toEqual([]);
    expect(w.codes().some((c) => c.startsWith("pick:ask-owl"))).toBe(false);
    const v = world();
    await v.run();
    await v.advance(60_000);
    expect(v.asks).toEqual([]);
  });

  it("a response is journalled as having arrived, never its words (the canary is in the native record only); the second question then needs the first", async () => {
    const w = world();
    await w.run();
    w.ev("ChartTabShown");
    await w.advance(25_000);
    expect(w.asks).toHaveLength(1);
    const response = w.answer(w.asks[0]!.seq, CANARY);
    await flush();
    const journal = JSON.stringify(w.rows());
    expect(journal).not.toContain("CANARY");
    expect(journal).not.toContain(FIRST.text);
    expect(JSON.stringify(w.record.entries())).toContain("CANARY");
    const learner = w.rows().filter((r) => r.payload.type === "learner");
    expect(learner.map((r) => r.payload)).toEqual([{ type: "learner", actor: "student", relation: "on-target", seq: response.seq, what: "owl-response" }]);
    expect(w.rows().filter((r) => r.payload.type === "closure").map((r) => (r.payload as { cause: string }).cause)).toEqual(["student-acted"]);
    // The next eligible boundary: the same question is not asked again; the second, which needed the first, is.
    await w.advance(30_000);
    await w.run();
    w.ev("ChartTabHidden");
    w.ev("ChartTabShown");
    await w.advance(25_000);
    expect(w.asks.map((a) => a.text)).toEqual([FIRST.text, SECOND.text]);
    expect(w.asks[1]!.picture).toBe("wildfire-drought-and-normal");
  });

  it("never two at once: while a question is open nothing else is asked, however many boundaries pass", async () => {
    const w = world();
    await w.run();
    w.ev("ChartTabShown");
    await w.advance(25_000);
    expect(w.asks).toHaveLength(1);
    for (let i = 0; i < 3; i++) {
      await w.run();
      w.ev("ChartTabHidden");
      w.ev("ChartTabShown");
      await w.advance(40_000);
    }
    expect(w.asks).toHaveLength(1);
    expect(w.status().reservations).toBe(1);
  });

  it("Not now is journalled as declined, the question is not asked again, and nothing is required to go on", async () => {
    const w = world();
    await w.run();
    w.ev("ChartTabShown");
    await w.advance(25_000);
    await w.notNow(w.asks[0]!.seq);
    expect(w.rows().filter((r) => r.payload.type === "closure").map((r) => (r.payload as { cause: string }).cause)).toEqual(["declined"]);
    expect(w.record.entries().some((e) => e.kind === "owl-response")).toBe(false);
    await w.advance(30_000);
    await w.run();
    w.ev("ChartTabHidden");
    w.ev("ChartTabShown");
    await w.advance(40_000);
    expect(w.asks.filter((a) => a.text === FIRST.text)).toHaveLength(1);
  });

  it("a new run before the question's settle time is up cancels it: nothing is asked", async () => {
    const w = world();
    await w.run();
    w.ev("ChartTabShown");
    // The glance planned at the run's end is withdrawn at its settle time (the student looked for themselves); the
    // page then decides again, and the question is the pick, with its own settle time ahead.
    await w.advance(SETTLE_MS + 50);
    expect(w.codes().at(-1)).toBe(`pick:${askOwlMove(FIRST.id)}`);
    expect(w.asks).toEqual([]);
    w.ev("SimulationStarted", startPayload(CONTRAST));
    await w.advance(SETTLE_MS + 30_000);
    expect(w.asks).toEqual([]);
    expect(w.codes()).toContain("withdrawn cancel:new-run");
    expect(w.rows().some((r) => r.payload.type === "delivery")).toBe(false);
  });

  it("a session that may not deliver plans the question and asks nothing", async () => {
    const w = world({ delivery: false });
    await w.run();
    w.ev("ChartTabShown");
    await w.advance(60_000);
    expect(w.codes()).toContain(`pick:${askOwlMove(FIRST.id)}`);
    expect(w.asks).toEqual([]);
  });
});
