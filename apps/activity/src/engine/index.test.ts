// Plan Unit E7: the engine assembled — the REAL record, facts, state, policy
// and ladder, with a fake dispatcher, a fake page card and a fake clock —
// walking the M2 story at the level of the record.
import { describe, expect, it } from "vitest";
import {
  ENGINE_BUDGET,
  ENGINE_TIMING,
  LADDER_WAIT_MS,
  type Action,
  type ActionRequest,
  type EvidenceEntry,
  type StudentEventEntry,
  type SupportEntry,
} from "@hazbot/contracts";
import { DEFAULT_ZONE, RESULTS, SPARK_A, SPARK_B, endPayload, startPayload, type ZoneResult } from "../../../../fixtures/wildfire-model/engine/generate";
import { createRecord, type AssistHook, type EvidenceRecord } from "../evidence/record";
import { createMemoryStore } from "../evidence/store";
import type { EvidenceStore } from "../evidence/store";
import { createEngine, type Engine, type EngineOptions } from "./index";
import type { LadderDispatchHandle, LadderDispatchOutcome } from "./ladder/index";
import { WORDS } from "./policy/words";

const { FLAT_1, FLAT_2, MEDIUM } = RESULTS;
const MEDIUM_ZONE: readonly [string, string, string] = ["Plains", "Shrub", "Medium Drought"];
const TAB = { kind: "anchor", id: "right-panel-tab" };
const BOX = { kind: "surface", id: "thinking" } as const;
const QUIET = ENGINE_BUDGET.minQuietIntervalMs;
const DEBOUNCE = ENGINE_TIMING.debounceMs;

const flush = () => new Promise<void>((r) => setImmediate(r));

function fakeClock(start = 1_795_154_100_000) {
  let t = start;
  let nextId = 0;
  const timers: { id: number; at: number; fn: () => void }[] = [];
  return {
    now: () => t,
    schedule(fn: () => void, ms: number) {
      const id = nextId++;
      timers.push({ id, at: t + ms, fn });
      return () => {
        const i = timers.findIndex((x) => x.id === id);
        if (i >= 0) timers.splice(i, 1);
      };
    },
    async advance(ms: number) {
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
    },
  };
}

interface World {
  store: EvidenceStore;
  record: EvidenceRecord;
  engine: Engine;
  clock: ReturnType<typeof fakeClock>;
  requests: ActionRequest[];
  actions(): Action[];
  // What the page's card showed, in order; null = cleared.
  card: ({ question: string; options: string[] } | { sentence: string } | null)[];
  ev(name: string, data?: unknown): StudentEventEntry;
  of<K extends EvidenceEntry["kind"]>(k: K): Extract<EvidenceEntry, { kind: K }>[];
  supports(target?: string): SupportEntry[];
  // Whether the simulation's graph is open (the fake's own state).
  graphOpen(): boolean;
}

// A page load: a record over `store` (new or reloaded), the page entered, the
// engine created and bound — the order features/actions.ts and features/engine.ts use.
function load(
  page = "a2p3",
  shared?: { store: EvidenceStore; clock: ReturnType<typeof fakeClock> },
  extra: Partial<EngineOptions> = {},
): World {
  const clock = shared?.clock ?? fakeClock();
  const store = shared?.store ?? createMemoryStore();
  let assist: AssistHook | null = null;
  const record = createRecord({
    store,
    now: clock.now,
    sessionId: "test",
    assist: (s) => assist?.(s) ?? { assistance: "unaided", supportSeq: null },
  });
  record.setRung(page);

  const requests: ActionRequest[] = [];
  const card: World["card"] = [];
  let graphOpen = false;
  const ev = (name: string, data?: unknown) => {
    if (name === "ChartTabShown") graphOpen = true;
    if (name === "ChartTabHidden") graphOpen = false;
    return record.appendStreamEvent({ name, data, at: clock.now() }) as StudentEventEntry;
  };
  // The dispatcher's contract, faked: one record entry per request, at once.
  // `openGraph` behaves as realisers/graph.ts and the simulation do: the echo
  // is expected, and ChartTabShown arrives a moment later — unless the graph
  // is already open, in which case nothing is pressed. The panel itself is
  // open from the press on (upstream flips `ui.showChart` at once).
  // `setGraphRange` (Unit E11) likewise: refused while the panel is closed,
  // nothing pressed when the range is already shown, else the echo is
  // expected and GraphDataRangeToggled arrives a moment later.
  let range: "all" | "recent" = "recent";
  const dispatch = (request: ActionRequest): LadderDispatchHandle => {
    requests.push(request);
    const a = request.action;
    if (a.type === "setGraphRange" && !graphOpen) {
      const reason = "the graph is closed: its Show All Data control is not on screen";
      const r = record.append({ kind: "action-rejected", source: request.source, action: a, code: "refused", reason });
      const p = Promise.resolve<LadderDispatchOutcome>({ ok: false, code: "refused", reason, seq: r.seq });
      return { accepted: p, completed: p };
    }
    const e = record.append({ kind: "action-dispatched", source: request.source, action: a });
    if (a.type === "openGraph" && !graphOpen) {
      graphOpen = true;
      record.expectEcho("ChartTabShown", e.seq, 3000);
      clock.schedule(() => void ev("ChartTabShown"), 50);
    }
    if (a.type === "setGraphRange" && a.range !== range) {
      range = a.range;
      record.expectEcho("GraphDataRangeToggled", e.seq, 3000);
      clock.schedule(() => void ev("GraphDataRangeToggled", { showAll: a.range === "all" }), 50);
    }
    const p = Promise.resolve<LadderDispatchOutcome>({ ok: true, seq: e.seq });
    return { accepted: p, completed: p };
  };

  const engine = createEngine({
    record,
    dispatch,
    now: clock.now,
    schedule: clock.schedule,
    ui: {
      showQuestion: (q) => card.push({ question: q.text, options: q.options.map((o) => o.id) }),
      hideQuestion: () => card.push(null),
      showSentence: (sentence) => card.push({ sentence }),
      hideSentence: () => card.push(null),
    },
    places: { thinkingBox: BOX },
    ...extra,
  });
  assist = (s) => engine.assist(s);

  const of = <K extends EvidenceEntry["kind"]>(k: K) =>
    record.entries().filter((e): e is Extract<EvidenceEntry, { kind: K }> => e.kind === k);
  return {
    store,
    record,
    engine,
    clock,
    requests,
    actions: () => requests.map((r) => r.action),
    card,
    ev,
    of,
    supports: (target) => of("support").filter((s) => target === undefined || s.target === target),
    graphOpen: () => graphOpen,
  };
}

const sparks = (w: World) => {
  for (const s of [SPARK_A, SPARK_B]) {
    w.ev("SparkButtonClicked");
    w.ev("SparkPlaced", { x: s.x, y: s.y, elevation: 600 });
  }
};
// A run from Start to burn-out, `ms` of clock time long.
async function runFor(w: World, start: Parameters<typeof startPayload>[0], result: readonly ZoneResult[], ms = 60_000) {
  w.ev("SimulationStarted", startPayload(start));
  await w.clock.advance(ms);
  w.ev("SimulationEnded", endPayload(result));
}
const DEFAULTS = { sparks: [SPARK_A, SPARK_B] };
const FAIR = { zones: [DEFAULT_ZONE, MEDIUM_ZONE], sparks: [SPARK_A, SPARK_B] };

// The story up to the end of the fair test: defaults run, the question, the
// answer "find-out", the gap named, Setup changed, sparks, a large fair fire.
async function toFairTest(w: World) {
  sparks(w);
  await w.clock.advance(1_000);
  await runFor(w, DEFAULTS, [FLAT_1, FLAT_2]);
  await w.clock.advance(DEBOUNCE);
  const q = w.of("elicitation").at(-1)!;
  await w.clock.advance(5_000);
  w.engine.answer(q.questionId, { choice: "find-out", text: null });
  await w.clock.advance(DEBOUNCE + 2_000);
  w.ev("TerrainPanelButtonClicked");
  w.ev("ZoneUpdated", { zone: 1, moisture: "Medium Drought" });
  w.ev("TerrainPanelSettingsSaved");
  await w.clock.advance(QUIET + 5_000);
  w.ev("SimulationRestarted");
  sparks(w);
  await w.clock.advance(1_000);
  await runFor(w, FAIR, [FLAT_1, MEDIUM]);
  await w.clock.advance(DEBOUNCE);
}

describe("the M2 story at the level of the record", () => {
  it("a spark with the thinking box empty: Hazbot glances at the box (row 1), then goes to it; capped at rung 2 during the run; then home", async () => {
    const w = load();
    expect(w.engine.status()).toMatchObject({ page: "a2p3", active: true });
    sparks(w);
    await w.clock.advance(DEBOUNCE);
    expect(w.supports()).toMatchObject([{ intent: "predict", target: "thinking-box", ladderRung: 1, source: "rules" }]);
    expect(w.actions()).toEqual([{ type: "lookAt", target: BOX }]);
    w.ev("SimulationStarted", startPayload(DEFAULTS));
    await w.clock.advance(LADDER_WAIT_MS[1] + LADDER_WAIT_MS[2] + DEBOUNCE);
    expect(w.supports().map((s) => s.ladderRung)).toEqual([1, 2]);
    // No words during a run, and afterwards Hazbot floats home.
    expect(w.card).toEqual([]);
    expect(w.actions()).toEqual([
      { type: "lookAt", target: BOX },
      { type: "moveTo", target: BOX },
      { type: "pointAt", target: BOX },
      { type: "goHome" },
    ]);
    expect(w.requests.every((r) => r.source === "rules")).toBe(true);
  });

  // Plan 031, unit W4 (added; docs/completion/031-W.md): with predict: false (the live page without predict=1) the same
  // spark brings no invitation: no `support`, no action, nothing on the card, as if row 1 had been spent.
  it("plan 031 W4: predict false -> a spark with the box empty brings no invitation (row 1 off)", async () => {
    const w = load("a2p3", undefined, { predict: false });
    sparks(w);
    await w.clock.advance(DEBOUNCE + LADDER_WAIT_MS[1]);
    expect(w.supports()).toEqual([]);
    expect(w.actions()).toEqual([]);
    expect(w.card).toEqual([]);
  });

  it("defaults run -> the question is asked before any nameGap; the answer 'find-out' -> nameGap, asked by the page", async () => {
    const w = load();
    sparks(w);
    await w.clock.advance(1_000);
    await runFor(w, DEFAULTS, [FLAT_1, FLAT_2]);
    await w.clock.advance(DEBOUNCE);

    const asked = w.of("elicitation");
    expect(asked).toHaveLength(1);
    expect(asked[0]).toMatchObject({
      format: "statements",
      question: "What were you trying to find out?",
      response: null,
      assistance: "prompted-neutral",
      supportSeq: null,
    });
    expect(w.card.at(-1)).toEqual({ question: "What were you trying to find out?", options: ["explore", "try", "find-out", "else"] });
    expect(w.supports().some((s) => s.intent === "nameGap")).toBe(false);
    expect(w.engine.status()).toMatchObject({ openQuestion: asked[0]!.questionId, questionsAsked: 1 });
    // While the card is open the engine starts nothing else.
    await w.clock.advance(10_000);
    expect(w.supports().every((s) => s.intent === "predict")).toBe(true);

    expect(w.engine.answer(asked[0]!.questionId, { choice: "find-out", text: null })).toBe(true);
    expect(w.card.at(-1)).toBeNull();
    await w.clock.advance(DEBOUNCE);
    const both = w.of("elicitation");
    expect(both).toHaveLength(2);
    expect(both[1]).toMatchObject({ questionId: asked[0]!.questionId, response: { choice: "find-out", text: null }, assistance: "prompted-neutral" });

    const gap = w.supports().filter((s) => s.intent === "nameGap");
    expect(gap).toMatchObject([{ target: "setup-button", ladderRung: 6, words: WORDS.row2.nameGapAsk }]);
    // In the record: asked, answered, then the gap.
    expect(both[0]!.seq).toBeLessThan(both[1]!.seq);
    expect(both[1]!.seq).toBeLessThan(gap[0]!.seq);
    // The PAGE asked: the sentence is in the card; nothing was said by Hazbot, nothing put in the prompt area.
    expect(w.card.at(-1)).toEqual({ sentence: WORDS.row2.nameGapAsk });
    expect(w.actions().some((a) => a.type === "say" || a.type === "setPrompt")).toBe(false);

    // No uptake: the page then says it (rung 7).
    await w.clock.advance(LADDER_WAIT_MS[6]);
    expect(w.supports().at(-1)).toMatchObject({ intent: "nameGap", ladderRung: 7, words: WORDS.row2.nameGapTell.a2p3 });
    // The student opens Setup: taken, stamped `told`, the card cleared.
    const click = w.ev("TerrainPanelButtonClicked");
    expect(click).toMatchObject({ assistance: "told", supportSeq: w.supports().at(-1)!.seq });
    expect(w.card.at(-1)).toBeNull();
    expect(w.of("uptake").at(-1)).toMatchObject({ supportSeq: w.supports().at(-1)!.seq, outcome: "taken" });
  });

  // Unit E11 added setGraphRange at rungs 4 and 5 (the second presses nothing).
  it("a fair test with a large fire and no student graph use: graph-tab rungs 1, 2, 3, then openGraph and all the data, then highlightGraph", async () => {
    const w = load();
    await toFairTest(w);
    // The episode's first action (the glance at the tab) has just been dispatched.
    const from = w.requests.length - 1;
    expect(w.actions()[from]).toEqual({ type: "lookAt", target: TAB });
    const rung = () => w.supports("graph-tab").map((s) => s.ladderRung);
    expect(rung()).toEqual([1]);
    expect(w.supports("graph-tab")[0]).toMatchObject({ intent: "notice", source: "rules" });
    await w.clock.advance(LADDER_WAIT_MS[1]);
    expect(rung()).toEqual([1, 2]);
    await w.clock.advance(LADDER_WAIT_MS[2]);
    expect(rung()).toEqual([1, 2, 3]);
    // Plan 031 iteration 3, I3-T5 (named edit; was one "pulse"): rung 2's point at the Graph tab comes with its ring, then rung 3's pulse.
    expect(w.actions().slice(from).map((a) => a.type)).toEqual(["lookAt", "moveTo", "pointAt", "pulse", "pulse"]);
    expect(w.of("student-event").some((e) => e.name === "ChartTabShown")).toBe(false);

    await w.clock.advance(LADDER_WAIT_MS[3]);
    expect(rung()).toEqual([1, 2, 3, 4]);
    expect(w.actions().slice(-3)).toEqual([{ type: "openGraph" }, { type: "moveTo", target: TAB }, { type: "setGraphRange", range: "all" }]);
    await w.clock.advance(100);
    const shown = w.of("student-event").filter((e) => e.name === "ChartTabShown");
    expect(shown).toHaveLength(1);
    const opened = w.of("action-dispatched").find((e) => e.action.type === "openGraph")!;
    expect(shown[0]).toMatchObject({
      actor: "hazbot",
      causeSeq: opened.seq,
      assistance: "revealed",
      supportSeq: w.supports("graph-tab")[3]!.seq,
    });
    // Unit E11: all the data shown, by Hazbot, revealed with rung 4's support.
    const ranged = w.of("action-dispatched").find((e) => e.action.type === "setGraphRange")!;
    expect(w.of("student-event").filter((e) => e.name === "GraphDataRangeToggled")).toEqual([
      expect.objectContaining({ actor: "hazbot", causeSeq: ranged.seq, assistance: "revealed", supportSeq: w.supports("graph-tab")[3]!.seq }),
    ]);
    // Hazbot's own opening is not the student's uptake: the same episode goes on (plan amendment 34).
    expect(w.engine.ladder().open).toMatchObject({ target: "graph-tab", rung: 4 });

    await w.clock.advance(LADDER_WAIT_MS[4]);
    expect(rung()).toEqual([1, 2, 3, 4, 5]);
    // The line of the zone that burned more: zone 2 (plan amendment 35).
    expect(w.actions().slice(from)).toEqual([
      { type: "lookAt", target: TAB },
      { type: "moveTo", target: TAB },
      { type: "pointAt", target: TAB },
      // Plan 031 iteration 3, I3-T5 (named edit; was one pulse): rung 2's ring, then rung 3's.
      { type: "pulse", anchor: "right-panel-tab" },
      { type: "pulse", anchor: "right-panel-tab" },
      { type: "openGraph" },
      { type: "moveTo", target: TAB },
      { type: "setGraphRange", range: "all" },
      { type: "setGraphRange", range: "all" },
      { type: "moveTo", target: { kind: "graph", series: "zone2", stretch: "steepest" } },
      { type: "highlightGraph", series: "zone2", stretch: "whole" },
      { type: "pointAt", target: { kind: "graph", series: "zone2", stretch: "steepest" } },
    ]);
    // The second asked for what was already shown: nothing more was toggled.
    expect(w.of("student-event").filter((e) => e.name === "GraphDataRangeToggled")).toHaveLength(1);
    // In the record: the three cues, then the opening, then the highlight.
    const seqOf = (type: string) => w.of("action-dispatched").find((e) => e.seq > w.supports("graph-tab")[0]!.seq && e.action.type === type)!.seq;
    expect(w.supports("graph-tab")[2]!.seq).toBeLessThan(seqOf("openGraph"));
    expect(seqOf("openGraph")).toBeLessThan(shown[0]!.seq);
    expect(shown[0]!.seq).toBeLessThan(seqOf("highlightGraph"));

    // Then the page asks about the lines (rung 6); then the episode ends:
    // highlight cleared, card cleared, Hazbot home. One intervention in all.
    await w.clock.advance(LADDER_WAIT_MS[5]);
    expect(w.supports("graph-tab").at(-1)).toMatchObject({ ladderRung: 6, words: WORDS.row4.ask });
    expect(w.card.at(-1)).toEqual({ sentence: WORDS.row4.ask });
    await w.clock.advance(LADDER_WAIT_MS[6] + DEBOUNCE);
    expect(w.engine.ladder().open).toBeNull();
    expect(w.card.at(-1)).toBeNull();
    expect(w.actions().slice(-2)).toEqual([{ type: "clearGraphHighlight" }, { type: "goHome" }]);
    expect(w.supports("graph-tab")).toHaveLength(6);
    expect(w.of("uptake").at(-1)).toMatchObject({ supportSeq: w.supports("graph-tab").at(-1)!.seq, outcome: "timed-out" });
    expect(w.of("intent-refused")).toEqual([]);
    // Hazbot never spoke, the prompt area was never used, and nothing pressed a
    // control but the graph tab and (Unit E11, amendment 58) its range control.
    expect(w.actions().some((a) => a.type === "say" || a.type === "setPrompt")).toBe(false);
    expect(new Set(w.actions().map((a) => a.type))).toEqual(
      new Set(["lookAt", "moveTo", "pointAt", "pulse", "clearPulse", "openGraph", "setGraphRange", "highlightGraph", "clearGraphHighlight", "goHome"]),
    );
    // Nothing further is decided: the same evidence does not fire the row again.
    await w.clock.advance(5 * 60_000);
    expect(w.supports("graph-tab")).toHaveLength(6);
    expect(w.engine.decisions()).toEqual([]);
  });

  it("the same story with the student opening the graph after rung 2: no openGraph, and their ChartTabShown is stamped cued", async () => {
    const w = load();
    await toFairTest(w);
    await w.clock.advance(LADDER_WAIT_MS[1] + 2_000);
    expect(w.supports("graph-tab").map((s) => s.ladderRung)).toEqual([1, 2]);
    const shown = w.ev("ChartTabShown");
    expect(shown).toMatchObject({ actor: "student", causeSeq: null, assistance: "cued", supportSeq: w.supports("graph-tab")[1]!.seq });
    expect(w.of("uptake").at(-1)).toMatchObject({ supportSeq: w.supports("graph-tab")[1]!.seq, outcome: "taken" });
    await w.clock.advance(5 * 60_000);
    expect(w.supports("graph-tab").map((s) => s.ladderRung)).toEqual([1, 2]);
    expect(w.actions().some((a) => a.type === "openGraph")).toBe(false);
    expect(w.of("student-event").filter((e) => e.name === "ChartTabShown")).toHaveLength(1);
    // Hazbot went to the tab, so it goes home once the episode is over.
    expect(w.actions().at(-1)).toEqual({ type: "goHome" });
  });
});

describe("the question card", () => {
  const afterDefaults = async () => {
    const w = load();
    sparks(w);
    await w.clock.advance(1_000);
    await runFor(w, DEFAULTS, [FLAT_1, FLAT_2]);
    await w.clock.advance(DEBOUNCE);
    return { w, id: w.of("elicitation")[0]!.questionId };
  };

  it("'explore': the page affirms (rung 7), then a hold-back is recorded; nothing more for that run", async () => {
    const { w, id } = await afterDefaults();
    w.engine.answer(id, { choice: "explore", text: null });
    await w.clock.advance(DEBOUNCE);
    expect(w.supports().at(-1)).toMatchObject({ intent: "affirm", target: "burned-region", ladderRung: 7, words: WORDS.row2.affirm });
    await w.clock.advance(LADDER_WAIT_MS[7] + DEBOUNCE);
    expect(w.supports().at(-1)).toMatchObject({ intent: "holdBack", target: "burned-region", ladderRung: 0, source: "rules" });
    const n = w.record.entries().length;
    await w.clock.advance(5 * 60_000);
    expect(w.record.entries().length).toBe(n);
    expect(w.supports().some((s) => s.intent === "nameGap")).toBe(false);
  });

  it("'Something else' with text: stored, not read; Hazbot glances at Setup (notice, wordless)", async () => {
    const { w, id } = await afterDefaults();
    w.engine.answer(id, { choice: null, text: "  I wanted to see how big it gets  " });
    await w.clock.advance(DEBOUNCE);
    expect(w.of("elicitation")[1]!.response).toEqual({ choice: null, text: "I wanted to see how big it gets" });
    expect(w.supports().at(-1)).toMatchObject({ intent: "notice", target: "setup-button", ladderRung: 1 });
    expect(w.actions().at(-1)).toEqual({ type: "lookAt", target: { kind: "anchor", id: "terrain-button" } });
    // Ceiling 3: glance, indicate, pulse — never words.
    await w.clock.advance(LADDER_WAIT_MS[1] + LADDER_WAIT_MS[2] + LADDER_WAIT_MS[3] + DEBOUNCE);
    expect(w.supports("setup-button").map((s) => s.ladderRung)).toEqual([1, 2, 3]);
    expect(w.card.filter((c) => c !== null && "sentence" in c)).toEqual([]);
  });

  it("an answer that is not one of the statements, or the 'else' button itself, is stored as no choice", async () => {
    const { w, id } = await afterDefaults();
    expect(w.engine.answer("some-other-question", { choice: "explore", text: null })).toBe(false);
    expect(w.engine.answer(id, { choice: "else", text: null })).toBe(true);
    expect(w.of("elicitation")[1]!.response).toEqual({ choice: null, text: null });
    expect(w.engine.answer(id, { choice: "explore", text: null })).toBe(false); // closed
  });

  it("no answer in 45 s: the card lapses, only the asking entry remains, and Hazbot glances at Setup", async () => {
    const { w } = await afterDefaults();
    await w.clock.advance(ENGINE_TIMING.elicitTimeoutMs - DEBOUNCE - 1);
    expect(w.card.at(-1)).toMatchObject({ question: "What were you trying to find out?" });
    expect(w.supports("setup-button")).toEqual([]);
    await w.clock.advance(1 + DEBOUNCE);
    expect(w.card.at(-1)).toBeNull();
    expect(w.of("elicitation")).toHaveLength(1);
    expect(w.supports("setup-button")).toMatchObject([{ intent: "notice", ladderRung: 1 }]);
    expect(w.engine.status().openQuestion).toBeNull();
  });
});

describe("refusals, re-firing and reload", () => {
  it("a start the ladder refuses is recorded as intent-refused, once, and is not tried again for the same evidence", async () => {
    // A budget of one: the prediction cue spends it.
    const w = load("a2p3", undefined, { ladder: { budget: { maxInterventionsPerPageVisit: 1 } } });
    sparks(w);
    await w.clock.advance(1_000);
    await runFor(w, FAIR, [FLAT_1, MEDIUM]);
    await w.clock.advance(DEBOUNCE);
    expect(w.supports().every((s) => s.intent === "predict")).toBe(true);
    expect(w.of("intent-refused")).toMatchObject([{ intent: "notice", target: "graph-tab", reason: "budget", rung: "a2p3" }]);
    expect(w.engine.fired()).toContain(`4:${w.of("student-event").find((e) => e.name === "SimulationEnded")!.seq}`);
    await w.clock.advance(10 * 60_000);
    w.ev("SpeedChanged", { multiplier: 2 });
    w.ev("ChartTabHidden");
    await w.clock.advance(60_000);
    expect(w.of("intent-refused")).toHaveLength(1);
    expect(w.supports("graph-tab")).toEqual([]);
  });

  it("a question counts toward the page's interventions: with the budget spent it is refused and recorded", async () => {
    const w = load("a2p3", undefined, { ladder: { budget: { maxInterventionsPerPageVisit: 1 } } });
    sparks(w);
    await w.clock.advance(1_000);
    await runFor(w, DEFAULTS, [FLAT_1, FLAT_2]);
    await w.clock.advance(DEBOUNCE);
    expect(w.of("elicitation")).toEqual([]);
    expect(w.of("intent-refused")).toMatchObject([{ intent: "elicit", target: "thinking-box", reason: "budget" }]);
  });

  it("the engine waits out the quiet interval instead of being refused", async () => {
    const w = load();
    sparks(w);
    await w.clock.advance(DEBOUNCE);
    // The run is short: the prediction episode is ended by... nothing; it climbs to 2 and times out during the run.
    w.ev("SimulationStarted", startPayload(FAIR));
    await w.clock.advance(LADDER_WAIT_MS[1] + LADDER_WAIT_MS[2]);
    const endedAt = w.engine.ladder().budget.lastEndedAt!;
    await w.clock.advance(2_000);
    w.ev("SimulationEnded", endPayload([FLAT_1, MEDIUM]));
    await w.clock.advance(DEBOUNCE);
    expect(w.supports("graph-tab")).toEqual([]);
    expect(w.engine.decisions().map((d) => d.row)).toEqual([4]);
    await w.clock.advance(endedAt + QUIET - w.clock.now() - 1);
    expect(w.supports("graph-tab")).toEqual([]);
    await w.clock.advance(1);
    expect(w.supports("graph-tab").map((s) => s.ladderRung)).toEqual([1]);
    expect(w.of("intent-refused")).toEqual([]);
  });

  it("after a reload nothing already acted on is repeated; the next episode on the target fades", async () => {
    const a = load();
    await toFairTest(a);
    await a.clock.advance(LADDER_WAIT_MS[1] + 2_000);
    a.ev("ChartTabShown"); // taken at rung 2
    await a.clock.advance(60_000);
    const before = a.record.entries().length;
    const supports = a.supports().length;
    a.engine.dispose();

    // The page is loaded again over the same stored record.
    const b = load("a2p3", { store: a.store, clock: a.clock });
    expect(b.record.entries().length).toBe(before + 2); // a session entry and the page entered
    await b.clock.advance(10 * 60_000);
    expect(b.supports().length).toBe(supports);
    expect(b.of("elicitation")).toHaveLength(2);
    expect(b.of("intent-refused")).toEqual([]);
    expect(b.requests).toEqual([]);
    expect(b.engine.decisions()).toEqual([]);
    expect(b.engine.ladder().targets["graph-tab"]).toMatchObject({ lastRung: 2, fadeStart: 1 });
  });

  it("a reload before the engine acted: the pending decision is acted on once", async () => {
    const a = load();
    sparks(a);
    a.engine.dispose(); // before the debounce ran
    const b = load("a2p3", { store: a.store, clock: a.clock });
    await b.clock.advance(DEBOUNCE);
    expect(b.supports()).toMatchObject([{ intent: "predict", target: "thinking-box", ladderRung: 1 }]);
    await b.clock.advance(60_000);
    b.engine.dispose();
    const c = load("a2p3", { store: a.store, clock: a.clock });
    await c.clock.advance(5 * 60_000);
    expect(c.supports().filter((s) => s.intent === "predict").map((s) => s.ladderRung)).toEqual([1, 2, 6]);
  });
});

describe("fade is the default from a target's second episode on (plan amendment 36)", () => {
  it("row 5 a second time starts one rung below where the first episode ended", async () => {
    const w = load();
    // The student opens and closes the graph first, so row 4 never applies, and states a claim.
    w.ev("ChartTabShown");
    w.ev("ChartTabHidden");
    w.record.append({ kind: "thinking", box: "think", version: 1, previousSeq: null, text: "more drought, more fire", because: "", frame: null, evidence: [], ideaSource: "student" });
    await runFor(w, FAIR, [FLAT_1, MEDIUM]);
    await w.clock.advance(DEBOUNCE + LADDER_WAIT_MS[1] + LADDER_WAIT_MS[2] + LADDER_WAIT_MS[6] + QUIET);
    // First episode: from the row's rung 1; the box has rungs 1, 2 and 6.
    expect(w.supports("thinking-box").map((s) => [s.intent, s.ladderRung])).toEqual([["notice", 1], ["notice", 2], ["notice", 6]]);
    expect(w.supports("thinking-box").at(-1)!.words).toBe(WORDS.row5.ask);
    w.ev("SimulationRestarted");
    await runFor(w, FAIR, [FLAT_1, MEDIUM]);
    await w.clock.advance(DEBOUNCE);
    // Second episode: faded to rung 5, which the box does not have, so the next one up: 6.
    expect(w.supports("thinking-box").map((s) => s.ladderRung)).toEqual([1, 2, 6, 6]);
    // The student keeps the claim: taken, stamped prompted-content, and the row falls silent.
    const kept = w.record.append({ kind: "thinking", box: "think", version: 2, previousSeq: 5, text: "more drought, more fire", because: "", frame: null, evidence: [], ideaSource: "student", kept: true });
    expect(kept).toMatchObject({ kept: true, assistance: "prompted-content", supportSeq: w.supports("thinking-box").at(-1)!.seq });
    expect(w.of("uptake").at(-1)).toMatchObject({ outcome: "taken" });
    await w.clock.advance(5 * 60_000);
    expect(w.supports("thinking-box")).toHaveLength(4);
    // The graph was never in view after this run, so there is nothing to affirm.
    expect(w.engine.decisions()).toEqual([]);
  });
});

describe("pages", () => {
  // Plan 020, WF1: a2p4 is supported now; a3p2 is a wildfire page that is not.
  it("on a page this pass does not support the engine does nothing and says so", async () => {
    const w = load("a3p2");
    expect(w.engine.status()).toMatchObject({ page: "a3p2", active: false });
    expect(w.engine.status().note).toMatch(/inactive on this page/);
    sparks(w);
    await w.clock.advance(1_000);
    await runFor(w, DEFAULTS, [FLAT_1, FLAT_2]);
    await w.clock.advance(10 * 60_000);
    expect(w.record.entries().filter((e) => ["support", "uptake", "elicitation", "intent-refused", "action-dispatched"].includes(e.kind))).toEqual([]);
    expect(w.engine.decisions()).toEqual([]);
    expect(w.engine.facts()).toBeNull();
    expect(w.card).toEqual([]);
  });

  it("the terrain page is active", () => {
    expect(load("a2p5").engine.status()).toMatchObject({ page: "a2p5", active: true });
  });

  it("the debug data is plain", async () => {
    const w = load();
    await toFairTest(w);
    for (const x of [w.engine.status(), w.engine.facts(), w.engine.state(), w.engine.ladder(), w.engine.decisions(), w.engine.fired()]) {
      expect(JSON.parse(JSON.stringify(x))).toEqual(x);
    }
    expect(w.engine.state()!.process.investigation!.fairTestRuns).toEqual([2]);
  });
});

// ---- Follow-up after review: plan amendments 48, 49, 50 ---------------------------------

describe("follow-up after review (plan amendments 48–50)", () => {
  it("the M2 walk spends at most four of six interventions; the reply to the answer costs none and does not wait", async () => {
    const w = load();
    await toFairTest(w);
    await w.clock.advance(LADDER_WAIT_MS[1] + LADDER_WAIT_MS[2] + LADDER_WAIT_MS[3] + LADDER_WAIT_MS[4] + LADDER_WAIT_MS[5] + LADDER_WAIT_MS[6] + DEBOUNCE);
    // The invitation to predict (1), the question with its reply (2), the graph (3).
    expect(w.supports().map((s) => s.intent).filter((x, i, a) => a.indexOf(x) === i)).toEqual(["predict", "nameGap", "notice"]);
    const spent = w.engine.ladder().budget.started + w.engine.status().questionsAsked;
    expect(w.engine.ladder().budget.started).toBe(2);
    expect(w.engine.status().questionsAsked).toBe(1);
    expect(spent).toBe(3);
    expect(spent).toBeLessThanOrEqual(4);
    expect(w.of("intent-refused")).toEqual([]);
    // Amendment 49: sparks were placed twice, the box stayed empty, and the invitation came once.
    expect(w.of("student-event").filter((e) => e.name === "SparkPlaced")).toHaveLength(4);
    expect(w.supports("thinking-box").map((s) => s.ladderRung)).toEqual([1, 2]);
    // Amendment 50: every support carries the key of the decision that started its episode.
    const ended = w.of("student-event").filter((e) => e.name === "SimulationEnded").map((e) => e.seq);
    expect(new Set(w.supports("graph-tab").map((s) => s.decisionKey))).toEqual(new Set([`4:${ended[1]}`]));
    expect(w.supports().every((s) => typeof s.decisionKey === "string" && w.engine.fired().includes(s.decisionKey))).toBe(true);
  });

  it("the reply starts at once even inside the quiet interval of an episode that has just ended", async () => {
    const w = load();
    sparks(w);
    await w.clock.advance(DEBOUNCE);
    // A short run: the prediction episode times out at rung 2 during it; the run ends 15 s later.
    w.ev("SimulationStarted", startPayload(DEFAULTS));
    await w.clock.advance(LADDER_WAIT_MS[1] + LADDER_WAIT_MS[2]);
    const episodeEnded = w.engine.ladder().budget.lastEndedAt!;
    w.ev("SimulationEnded", endPayload([FLAT_1, FLAT_2]));
    // The question itself is a new exchange: it waits out the quiet interval.
    await w.clock.advance(DEBOUNCE);
    expect(w.of("elicitation")).toEqual([]);
    await w.clock.advance(episodeEnded + QUIET - w.clock.now());
    const q = w.of("elicitation")[0]!;
    // Answered at once; a second episode ended meanwhile would not hold the reply either.
    w.engine.answer(q.questionId, { choice: "find-out", text: null });
    await w.clock.advance(DEBOUNCE);
    expect(w.supports().at(-1)).toMatchObject({ intent: "nameGap", ladderRung: 6 });
    expect(w.engine.ladder().budget.started).toBe(1);
    expect(w.engine.status().questionsAsked).toBe(1);
  });

  it("a seventh independent intervention is still refused and recorded", async () => {
    const w = load();
    // Six fair runs of one setup with large fires, the graph never opened by the student.
    // Interventions: the invitation to predict (1); the graph after runs 1–4 (2–5); and after
    // the third identical run, once the graph episode is over, the repeat question (6).
    sparks(w);
    await w.clock.advance(1_000);
    for (let i = 0; i < 6; i++) {
      if (i > 0) w.ev("SimulationRestarted");
      await runFor(w, FAIR, [FLAT_1, MEDIUM], 30_000);
      // Let the whole graph episode play out, the quiet interval pass, and any question lapse.
      await w.clock.advance(DEBOUNCE + 8_000 + 10_000 + 10_000 + 12_000 + 12_000 + 30_000 + QUIET + ENGINE_TIMING.elicitTimeoutMs + QUIET + 1_000);
    }
    expect(w.of("elicitation").map((e) => e.question)).toEqual([WORDS.row6.question.text]);
    expect(w.engine.status().questionsAsked).toBe(1);
    expect(w.engine.ladder().budget.started).toBe(5);
    expect(w.supports().filter((s) => s.intent === "holdBack")).toHaveLength(1); // the lapsed question's reply: free
    // Runs 5 and 6 each brought a graph decision the budget refused: recorded, one per refusal.
    expect(w.of("intent-refused")).toMatchObject([
      { intent: "notice", target: "graph-tab", reason: "budget" },
      { intent: "notice", target: "graph-tab", reason: "budget" },
    ]);
    expect(new Set(w.supports("graph-tab").map((s) => s.decisionKey)).size).toBe(4);
  });

  it("across a reload: a new trigger whose turn had not come, while the old episode was still climbing, is acted on afterwards", async () => {
    const a = load();
    // No spark event, so no invitation to predict is in the way.
    await runFor(a, FAIR, [FLAT_1, MEDIUM]);
    await a.clock.advance(DEBOUNCE);
    expect(a.supports("graph-tab").map((s) => s.ladderRung)).toEqual([1]);
    const oldKey = a.supports("graph-tab")[0]!.decisionKey!;
    // A second fair run is started and ends while the first episode is still open… (rung cap 2 during the run)
    a.ev("SimulationRestarted");
    a.ev("SimulationStarted", startPayload(FAIR));
    await a.clock.advance(LADDER_WAIT_MS[1] - 1_000);
    const end2 = a.ev("SimulationEnded", endPayload([FLAT_1, MEDIUM]));
    await a.clock.advance(1_000 + DEBOUNCE);
    // …and the old episode climbs on AFTER the new trigger.
    expect(a.supports("graph-tab").map((s) => [s.ladderRung, s.decisionKey])).toEqual([[1, oldKey], [2, oldKey]]);
    expect(a.supports("graph-tab")[1]!.seq).toBeGreaterThan(end2.seq);
    expect(a.engine.decisions().map((d) => d.key)).toEqual([`4:${end2.seq}`]);
    a.engine.dispose(); // the page is reloaded now

    const b = load("a2p3", { store: a.store, clock: a.clock });
    expect(b.engine.fired()).toEqual([]);
    expect(b.engine.decisions().map((d) => d.key)).toEqual([`4:${end2.seq}`]);
    await b.clock.advance(DEBOUNCE);
    // Acted on once, faded from the rung the old episode reached (2 -> 1).
    expect(b.supports("graph-tab").at(-1)).toMatchObject({ ladderRung: 1, decisionKey: `4:${end2.seq}` });
    expect(b.engine.fired()).toEqual([`4:${end2.seq}`]);
  });
});

// ---- Follow-up 2: plan amendment 53 -----------------------------------------------------

describe("row 3 (plan amendment 53)", () => {
  const { GRASS_MEDIUM } = RESULTS;

  it("the question and the telling that follows spend one unit, with no quiet interval between; twice per page, then silence", async () => {
    const w = load();
    // A different confounded setup each time, so the repeat question (row 6) stays out of it.
    const others = [["Plains", "Grass"], ["Plains", "Forest"], ["Foothills", "Grass"], ["Foothills", "Forest"]] as const;
    for (let i = 0; i < 4; i++) {
      if (i > 0) w.ev("SimulationRestarted");
      await runFor(w, { zones: [DEFAULT_ZONE, [others[i]![0], others[i]![1], "Medium Drought"]], sparks: [SPARK_A, SPARK_B] }, [FLAT_1, GRASS_MEDIUM], 30_000);
      await w.clock.advance(DEBOUNCE);
      if (i < 2) {
        // The page asks (rung 6)…
        expect(w.supports().at(-1)).toMatchObject({ intent: "compare", target: "setup-button", ladderRung: 6, words: WORDS.row3.compareAsk });
        expect(w.engine.ladder().budget.started).toBe(i + 1);
        // …nobody answers, and the telling follows at once: the same intervention.
        await w.clock.advance(LADDER_WAIT_MS[6] + DEBOUNCE);
        expect(w.supports().at(-1)).toMatchObject({ intent: "reason", target: "setup-button", ladderRung: 7, words: WORDS.row3.reasonTell });
        expect(w.engine.ladder().budget.started).toBe(i + 1);
      }
      await w.clock.advance(LADDER_WAIT_MS[7] + QUIET + 1_000);
    }
    expect(w.supports().map((s) => s.intent)).toEqual(["compare", "reason", "compare", "reason"]);
    expect(w.engine.ladder().budget).toMatchObject({ started: 2, remaining: 4 });
    expect(w.of("intent-refused")).toEqual([]);
    expect(w.engine.decisions()).toEqual([]);
    // After a reload the row stays silent.
    w.engine.dispose();
    const b = load("a2p3", { store: w.store, clock: w.clock });
    await b.clock.advance(5 * 60_000);
    expect(b.supports()).toHaveLength(4);
  });
});
