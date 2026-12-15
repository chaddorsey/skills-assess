// Unit E6: the support ladder, end to end over the REAL evidence record (its
// assist hook and subscription) with a fake clock and a fake dispatcher.
import { describe, expect, it } from "vitest";
import {
  ENGINE_BUDGET,
  LADDER_RUNGS,
  LADDER_TIMING,
  LADDER_WAIT_MS,
  TEXT_MAX_LENGTH,
  type Action,
  type ActionRequest,
  type EvidenceEntry,
  type Intent,
  type StudentEventEntry,
  type SupportEntry,
  type UptakeEntry,
} from "@hazbot/contracts";
import { createRecord, type EvidenceRecord } from "../../evidence/record";
import { createMemoryStore } from "../../evidence/store";
import { createLadder, type Ladder, type LadderDispatchHandle, type LadderDispatchOutcome, type LadderOptions } from "./index";

// ---- harness ---------------------------------------------------------------

const flush = () => new Promise<void>((r) => setImmediate(r));

function fakeClock(start = 1_000_000) {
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
    pending: () => timers.length,
  };
}

interface Harness {
  record: EvidenceRecord;
  ladder: Ladder;
  clock: ReturnType<typeof fakeClock>;
  requests: ActionRequest[];
  actions(): Action[];
  // Refuse every action this says to (code unknown-target).
  refuse: { fn: (a: Action) => boolean };
  student(name: string, data?: unknown): StudentEventEntry;
  think(): EvidenceEntry;
  supports(): SupportEntry[];
  uptakes(): UptakeEntry[];
}

function harness(extra: Partial<LadderOptions> = {}, initial: readonly EvidenceEntry[] = []): Harness {
  const clock = fakeClock();
  const requests: ActionRequest[] = [];
  const refuse = { fn: (_a: Action) => false };
  let ladder: Ladder | null = null;
  const record = createRecord({
    store: createMemoryStore(initial),
    now: clock.now,
    sessionId: "test",
    assist: (s) => ladder!.assist(s),
  });
  if (initial.length === 0) record.setRung("plainsTwoZone");

  // The dispatcher's contract, faked: validate nothing, write one record entry
  // per request at once, settle both promises at once. An accepted openGraph
  // registers the echo exactly as realisers/graph.ts does; so does an accepted
  // setGraphRange (Unit E11) — only when it would press, i.e. the graph does
  // not already show that range.
  let range: "all" | "recent" = "recent";
  const dispatch = (request: ActionRequest): LadderDispatchHandle => {
    requests.push(request);
    let outcome: LadderDispatchOutcome;
    if (refuse.fn(request.action)) {
      const e = record.append({
        kind: "action-rejected",
        source: request.source,
        action: request.action,
        code: "unknown-target",
        reason: "does not currently exist",
      });
      outcome = { ok: false, code: "unknown-target", reason: "does not currently exist", seq: e.seq };
    } else {
      const e = record.append({ kind: "action-dispatched", source: request.source, action: request.action });
      if (request.action.type === "openGraph") record.expectEcho("ChartTabShown", e.seq, 3000);
      if (request.action.type === "setGraphRange" && request.action.range !== range) {
        range = request.action.range;
        record.expectEcho("GraphDataRangeToggled", e.seq, 3000);
      }
      outcome = { ok: true, seq: e.seq };
    }
    const p = Promise.resolve(outcome);
    return { accepted: p, completed: p };
  };

  ladder = createLadder({
    dispatch,
    append: (d) => record.append(d),
    subscribe: (l) => record.subscribe(l),
    now: clock.now,
    schedule: clock.schedule,
    history: record.entries().slice(),
    ...extra,
  });
  const ofKind = <K extends EvidenceEntry["kind"]>(k: K) =>
    record.entries().filter((e): e is Extract<EvidenceEntry, { kind: K }> => e.kind === k);
  return {
    record,
    ladder,
    clock,
    requests,
    actions: () => requests.map((r) => r.action),
    refuse,
    student: (name, data) => record.appendStreamEvent({ name, data, at: clock.now() }) as StudentEventEntry,
    think: () =>
      record.append({
        kind: "thinking",
        box: "think",
        version: 1,
        previousSeq: null,
        text: "If I increase drought, then spread will increase",
        because: "",
        frame: null,
        evidence: [],
        ideaSource: "student",
      }),
    supports: () => ofKind("support"),
    uptakes: () => ofKind("uptake"),
  };
}

const GRAPH_TAB: Intent = { name: "notice", target: "graph-tab", rung: 1, series: "zone2" };
const TAB = { kind: "anchor", id: "right-panel-tab" } as const;

// Ends any open episode and lets the quiet interval pass.
async function quiet(h: Harness) {
  h.ladder.cancel("test");
  await h.clock.advance(ENGINE_BUDGET.minQuietIntervalMs);
}

// ---- the plan's "Complete when" ---------------------------------------------

describe("graph-tab: the exact action sequence at rungs 1–5", () => {
  // Unit E11 changed rungs 4 and 5: was `openGraph` and `highlightGraph,
  // pointAt graph`. All the data is shown at the reveal, and again (a no-op if
  // it already is) before the line is lit.
  it("lookAt; moveTo+pointAt; pulse; openGraph+setGraphRange all; setGraphRange all+highlightGraph+pointAt graph — then the highlight is cleared", async () => {
    const h = harness();
    expect(h.ladder.start(GRAPH_TAB, { ceiling: 5 })).toEqual({ ok: true, episode: 1, rung: 1 });
    await h.clock.advance(0);
    const rungs: Action[][] = [h.actions()];
    let seen = h.actions().length;
    for (const r of [1, 2, 3, 4] as const) {
      await h.clock.advance(LADDER_WAIT_MS[r]);
      rungs.push(h.actions().slice(seen));
      seen = h.actions().length;
    }
    expect(rungs).toEqual([
      [{ type: "lookAt", target: TAB }],
      // Plan 031 iteration 3, I3-T5 (named edit): rung 2's point at a control comes with its ring. Was moveTo and pointAt only.
      [
        { type: "moveTo", target: TAB },
        { type: "pointAt", target: TAB },
        { type: "pulse", anchor: "right-panel-tab" },
      ],
      [{ type: "pulse", anchor: "right-panel-tab" }],
      [{ type: "openGraph" }, { type: "moveTo", target: TAB }, { type: "setGraphRange", range: "all" }],
      // DEVIATION (docs/completion/E6.md): the plan names rung 5 "pointAt
      // graph"; the line is also lit in the graph's own drawing first.
      [
        { type: "setGraphRange", range: "all" },
        { type: "moveTo", target: { kind: "graph", series: "zone2", stretch: "steepest" } },
        { type: "highlightGraph", series: "zone2", stretch: "whole" },
        { type: "pointAt", target: { kind: "graph", series: "zone2", stretch: "steepest" } },
      ],
    ]);
    expect(h.supports().map((s) => s.ladderRung)).toEqual([1, 2, 3, 4, 5]);
    expect(h.supports().every((s) => s.intent === "notice" && s.target === "graph-tab" && s.source === "rules")).toBe(true);
    expect(h.requests.every((r) => r.source === "rules")).toBe(true);

    // Wait out rung 5: ceiling reached, the episode ends timed-out, and the
    // graph highlight it put up is cleared (plan amendment 31).
    await h.clock.advance(LADDER_WAIT_MS[5]);
    // The rung-3 pulse ring and the highlight are undone: the graph stays open
    // and showing all the data (Unit E11: the range is not set back to recent).
    expect(h.actions().slice(seen)).toEqual(expect.arrayContaining([{ type: "clearPulse" }, { type: "clearGraphHighlight" }]));
    expect(h.actions().slice(seen)).toHaveLength(2);
    expect(h.uptakes().map((u) => [u.supportSeq, u.outcome])).toEqual(
      h.supports().map((s) => [s.seq, "timed-out"]),
    );
    expect(h.ladder.state().open).toBeNull();
    expect(h.ladder.state().last).toMatchObject({ outcome: "timed-out", endReason: "exhausted", highestRealised: 5 });
    expect(h.actions().some((a) => a.type === "operate")).toBe(false);
  });

  it("every support entry carries the presenter its rung has in LADDER_RUNGS", async () => {
    const h = harness();
    h.ladder.start(GRAPH_TAB, { ceiling: 7 });
    for (let r = 1; r <= 7; r++) await h.clock.advance(LADDER_WAIT_MS[r as 1]);
    const seen = h.supports().map((s) => [s.ladderRung, s.presenter]);
    expect(seen.length).toBeGreaterThan(0);
    for (const [rung, presenter] of seen) expect(presenter).toBe((rung as number) >= 1 && (rung as number) <= 5 ? "hazbot" : "activity");
  });

  it("each support entry precedes its rung's actions in the record", async () => {
    const h = harness();
    h.ladder.start(GRAPH_TAB, { ceiling: 2 });
    await h.clock.advance(LADDER_WAIT_MS[1]);
    const kinds = h.record
      .entries()
      .filter((e) => e.kind === "support" || e.kind === "uptake" || e.kind === "action-dispatched")
      .map((e) => (e.kind === "action-dispatched" ? e.action.type : e.kind === "support" ? `support@${e.ladderRung}` : `uptake:${e.outcome}`));
    // Plan 031 iteration 3, I3-T5 (named edit; was ending "pointAt"): rung 2's ring follows its point.
    expect(kinds).toEqual(["support@1", "lookAt", "uptake:timed-out", "support@2", "moveTo", "pointAt", "pulse"]);
  });
});

describe("uptake", () => {
  it("at rung 2 stops the climb; the student's act and a following one are stamped cued with rung 2's support", async () => {
    const h = harness();
    h.ladder.start(GRAPH_TAB);
    await h.clock.advance(LADDER_WAIT_MS[1]);
    const rung2 = h.supports().at(-1)!;
    expect(rung2.ladderRung).toBe(2);

    await h.clock.advance(2_000);
    const opened = h.student("ChartTabShown");
    expect(opened).toMatchObject({ actor: "student", assistance: "cued", supportSeq: rung2.seq });
    expect(h.uptakes().at(-1)).toMatchObject({ supportSeq: rung2.seq, outcome: "taken" });
    expect(h.ladder.state().open).toBeNull();

    // Within the grace window, the next matching act is still the support's.
    h.student("ChartTabHidden");
    await h.clock.advance(LADDER_TIMING.uptakeGraceMs - 2_000);
    expect(h.student("ChartTabShown")).toMatchObject({ assistance: "cued", supportSeq: rung2.seq });

    // The climb has stopped: nothing more is dispatched however long we wait.
    const n = h.requests.length;
    await h.clock.advance(120_000);
    expect(h.requests.length).toBe(n);
    // Plan 031 iteration 3, I3-T5 (named edit): rung 2's point at a control comes with its ring. Was: no pulse at all; now rung 2's one ring only (no rung 3).
    expect(h.actions().some((a) => a.type === "openGraph")).toBe(false);
    expect(h.actions().filter((a) => a.type === "pulse")).toHaveLength(1);
    expect(h.supports().map((s) => s.ladderRung)).toEqual([1, 2]);
  });

  it("the next episode on the same target starts one rung lower (fade)", async () => {
    const h = harness();
    h.ladder.start(GRAPH_TAB);
    await h.clock.advance(LADDER_WAIT_MS[1] + 1_000);
    h.student("ChartTabShown"); // taken at rung 2
    await h.clock.advance(ENGINE_BUDGET.minQuietIntervalMs);
    expect(h.ladder.state().targets["graph-tab"]).toMatchObject({ lastRung: 2, fadeStart: 1 });

    const r = h.ladder.start({ ...GRAPH_TAB, rung: 3 }, { fade: true });
    expect(r).toMatchObject({ ok: true, rung: 1 });
    expect(h.supports().at(-1)!.ladderRung).toBe(1);
    await h.clock.advance(0);
    expect(h.actions().at(-1)).toEqual({ type: "lookAt", target: TAB });
  });

  it("fade from rung 1 reaches rung 0: wait and watch, and doing it then is unaided-after-support", async () => {
    const h = harness();
    h.ladder.start(GRAPH_TAB);
    await h.clock.advance(1_000);
    h.student("ChartTabShown"); // taken at rung 1
    const needed = h.supports().at(-1)!;
    await h.clock.advance(ENGINE_BUDGET.minQuietIntervalMs);

    const n = h.requests.length;
    expect(h.ladder.start(GRAPH_TAB, { fade: true })).toMatchObject({ ok: true, rung: 0 });
    const rung0 = h.supports().at(-1)!;
    expect(rung0.ladderRung).toBe(0);
    await h.clock.advance(5_000);
    expect(h.requests.length).toBe(n); // rung 0 shows nothing
    const e = h.student("ChartTabShown");
    expect(e).toMatchObject({ assistance: "unaided-after-support", supportSeq: rung0.seq });
    expect(rung0.seq).toBeGreaterThan(needed.seq);
    expect(h.uptakes().at(-1)).toMatchObject({ supportSeq: rung0.seq, outcome: "taken" });
  });

  it("rung 0 that is not taken up climbs to rung 1 after its watching period", async () => {
    const h = harness();
    h.ladder.start({ ...GRAPH_TAB, rung: 0 });
    await h.clock.advance(LADDER_WAIT_MS[0] - 1);
    expect(h.requests).toEqual([]);
    await h.clock.advance(1);
    expect(h.actions()).toEqual([{ type: "lookAt", target: TAB }]);
    // Never needed support before: a rung-0 act would have been plain unaided.
  });

  it("a student doing it unprompted after support (no open episode, past the grace window) is unaided-after-support", async () => {
    const h = harness();
    expect(h.student("ChartTabShown")).toMatchObject({ assistance: "unaided", supportSeq: null });
    h.student("ChartTabHidden");

    h.ladder.start(GRAPH_TAB, { ceiling: 2 });
    await h.clock.advance(LADDER_WAIT_MS[1] + LADDER_WAIT_MS[2]); // times out at rung 2
    expect(h.ladder.state().open).toBeNull();
    const last = h.supports().at(-1)!;
    await h.clock.advance(LADDER_TIMING.uptakeGraceMs + 1);
    expect(h.student("ChartTabShown")).toMatchObject({
      actor: "student",
      assistance: "unaided-after-support",
      supportSeq: last.seq,
    });
    // An unrelated event is unaided whatever happened before.
    expect(h.student("SparkButtonClicked")).toMatchObject({ assistance: "unaided", supportSeq: null });
  });

  it("inside the grace window after a timed-out episode the act carries that episode's stamp", async () => {
    const h = harness();
    h.ladder.start(GRAPH_TAB, { ceiling: 3 });
    await h.clock.advance(LADDER_WAIT_MS[1] + LADDER_WAIT_MS[2] + LADDER_WAIT_MS[3]);
    expect(h.ladder.state().last).toMatchObject({ outcome: "timed-out", highestRealised: 3 });
    await h.clock.advance(LADDER_TIMING.uptakeGraceMs);
    expect(h.student("ChartTabShown")).toMatchObject({ assistance: "cued", supportSeq: h.supports().at(-1)!.seq });
  });
});

describe("a Hazbot-opened graph", () => {
  it("at rung 4 the echo is actor hazbot, assistance revealed, and is NOT the student's uptake", async () => {
    const h = harness();
    h.ladder.start({ ...GRAPH_TAB, rung: 4 });
    await h.clock.advance(0);
    expect(h.actions()).toEqual([{ type: "openGraph" }, { type: "moveTo", target: TAB }, { type: "setGraphRange", range: "all" }]);
    const rung4 = h.supports().at(-1)!;
    const dispatched = h.record.entries().find((e) => e.kind === "action-dispatched")!;

    await h.clock.advance(50);
    const echo = h.student("ChartTabShown");
    expect(echo).toMatchObject({
      actor: "hazbot",
      causeSeq: dispatched.seq,
      assistance: "revealed",
      supportSeq: rung4.seq,
    });
    // Still open, still waiting on rung 4; no uptake written.
    expect(h.ladder.state().open).toMatchObject({ rung: 4, phase: "waiting" });
    expect(h.uptakes()).toEqual([]);
    // It goes on to rung 5.
    await h.clock.advance(LADDER_WAIT_MS[4]);
    expect(h.supports().at(-1)!.ladderRung).toBe(5);
  });

  // Changed by Unit E7 (plan amendment 38): was `unaided`.
  it("a Hazbot echo with no episode is revealed with a null support seq (the ladder has no support to name)", () => {
    const h = harness();
    const d = h.record.append({ kind: "action-dispatched", source: "script", action: { type: "openGraph" } });
    h.record.expectEcho("ChartTabShown", d.seq, 3000);
    expect(h.student("ChartTabShown")).toMatchObject({ actor: "hazbot", assistance: "revealed", supportSeq: null });
    // A Hazbot-caused event that no target shows stays unaided.
    h.record.expectEcho("ChartTabHidden", d.seq, 3000);
    expect(h.student("ChartTabHidden")).toMatchObject({ actor: "hazbot", assistance: "unaided", supportSeq: null });
  });
});

describe("budget (KE9)", () => {
  it("a seventh intervention on one page is refused with reason budget, and writes nothing", async () => {
    const h = harness();
    for (let i = 0; i < ENGINE_BUDGET.maxInterventionsPerPageVisit; i++) {
      expect(h.ladder.start(GRAPH_TAB)).toMatchObject({ ok: true });
      await h.clock.advance(LADDER_WAIT_MS[1] * 2); // climbs: still ONE intervention
      await quiet(h);
    }
    expect(h.ladder.state().budget).toMatchObject({ started: 6, remaining: 0 });
    const before = h.record.entries().length;
    const r = h.ladder.start(GRAPH_TAB);
    expect(r).toMatchObject({ ok: false, reason: "budget" });
    expect(h.record.entries().length).toBe(before);
    // Nor on another target.
    expect(h.ladder.start({ name: "notice", target: "setup-button", rung: 1 })).toMatchObject({ reason: "budget" });

    // A new page visit starts a new budget.
    h.record.setRung("mountainTwoZoneFixedTerrain");
    expect(h.ladder.start(GRAPH_TAB)).toMatchObject({ ok: true });
  });

  it("the quiet interval: 20 s from the end of one episode to the start of the next", async () => {
    const h = harness();
    h.ladder.start(GRAPH_TAB);
    await h.clock.advance(1_000);
    h.student("ChartTabShown");
    await h.clock.advance(ENGINE_BUDGET.minQuietIntervalMs - 1);
    expect(h.ladder.start({ name: "notice", target: "setup-button", rung: 1 })).toMatchObject({
      ok: false,
      reason: "quiet-interval",
    });
    await h.clock.advance(1);
    expect(h.ladder.start({ name: "notice", target: "setup-button", rung: 1 })).toMatchObject({ ok: true });
  });

  it("during a run only rungs ≤ 2: a higher start is refused, and a climb stops at 2", async () => {
    const h = harness();
    h.student("SimulationStarted", {});
    expect(h.ladder.state().runInProgress).toBe(true);
    expect(h.ladder.start({ ...GRAPH_TAB, rung: 3 })).toMatchObject({ ok: false, reason: "run-in-progress" });

    expect(h.ladder.start(GRAPH_TAB)).toMatchObject({ ok: true, rung: 1 });
    await h.clock.advance(LADDER_WAIT_MS[1] + LADDER_WAIT_MS[2]);
    expect(h.supports().map((s) => s.ladderRung)).toEqual([1, 2]);
    expect(h.ladder.state().last).toMatchObject({ endReason: "exhausted", outcome: "timed-out" });
    // Plan 031 iteration 3, I3-T5 (named edit): rung 2's point at a control comes with its ring. Was: no pulse at all; now rung 2's one ring only (no rung 3).
    expect(h.actions().filter((a) => a.type === "pulse")).toHaveLength(1);

    // The run ends: rung 3 may start again (after the quiet interval).
    h.student("SimulationEnded", { reason: "ByItself" });
    await h.clock.advance(ENGINE_BUDGET.minQuietIntervalMs);
    expect(h.ladder.start({ ...GRAPH_TAB, rung: 3 })).toMatchObject({ ok: true, rung: 3 });
  });

  it("a run that starts mid-episode caps the next climb", async () => {
    const h = harness();
    h.ladder.start({ ...GRAPH_TAB, rung: 2 });
    await h.clock.advance(1_000);
    h.student("SimulationStarted", {});
    await h.clock.advance(LADDER_WAIT_MS[2]);
    expect(h.supports().map((s) => s.ladderRung)).toEqual([2]);
    expect(h.ladder.state().last).toMatchObject({ endReason: "exhausted" });
  });
});

describe("a dispatcher refusal", () => {
  it("of every action at a rung: recorded, the support is superseded, and the next rung follows at once", async () => {
    const h = harness();
    h.refuse.fn = (a) => a.type === "pulse";
    h.ladder.start({ ...GRAPH_TAB, rung: 3 });
    await h.clock.advance(0);
    const rejected = h.record.entries().filter((e) => e.kind === "action-rejected");
    expect(rejected).toHaveLength(1);
    expect(h.supports().map((s) => s.ladderRung)).toEqual([3, 4]);
    expect(h.uptakes()).toEqual([expect.objectContaining({ supportSeq: h.supports()[0]!.seq, outcome: "superseded" })]);
    expect(h.actions()).toEqual([
      { type: "pulse", anchor: "right-panel-tab" },
      { type: "openGraph" },
      { type: "moveTo", target: TAB },
      { type: "setGraphRange", range: "all" },
    ]);
    // The refused rung lends no assistance: the highest REALISED rung is 4.
    expect(h.ladder.state().open).toMatchObject({ rung: 4, highestRealised: 4 });
  });

  it("of every action at the last rung: the episode ends timed-out", async () => {
    const h = harness();
    h.refuse.fn = (a) => a.type === "lookAt";
    h.ladder.start(GRAPH_TAB, { ceiling: 1 });
    await h.clock.advance(0);
    expect(h.ladder.state().last).toMatchObject({ outcome: "timed-out", endReason: "exhausted", highestRealised: null });
    expect(h.uptakes().map((u) => u.outcome)).toEqual(["timed-out"]);
  });

  it("of some actions at a rung: the rung is realised and the wait runs as usual", async () => {
    const h = harness();
    h.refuse.fn = (a) => a.type === "pointAt";
    h.ladder.start({ ...GRAPH_TAB, rung: 2 }, { ceiling: 3 });
    await h.clock.advance(LADDER_WAIT_MS[2] - 1);
    expect(h.supports().map((s) => s.ladderRung)).toEqual([2]);
    expect(h.ladder.state().open).toMatchObject({ phase: "waiting", highestRealised: 2 });
    await h.clock.advance(1);
    expect(h.supports().map((s) => s.ladderRung)).toEqual([2, 3]);
  });

  it("of the graph point at rung 5 (line not drawn): the highlight is still cleared at the end", async () => {
    const h = harness();
    h.refuse.fn = (a) => a.type === "pointAt";
    h.ladder.start({ ...GRAPH_TAB, rung: 5 });
    await h.clock.advance(LADDER_WAIT_MS[5]);
    expect(h.actions()).toEqual([
      { type: "setGraphRange", range: "all" },
      { type: "moveTo", target: { kind: "graph", series: "zone2", stretch: "steepest" } },
      { type: "highlightGraph", series: "zone2", stretch: "whole" },
      { type: "pointAt", target: { kind: "graph", series: "zone2", stretch: "steepest" } },
      { type: "clearGraphHighlight" },
    ]);
  });
});

// Unit E11 (plan amendment 58): Hazbot shows all the graph's data.
describe("a Hazbot-shown range", () => {
  it("at rung 4 the GraphDataRangeToggled echo is actor hazbot, revealed with rung 4's support, and ends nothing", async () => {
    const h = harness();
    h.ladder.start({ ...GRAPH_TAB, rung: 4 });
    await h.clock.advance(0);
    const rung4 = h.supports().at(-1)!;
    const pressed = h.record.entries().find((e) => e.kind === "action-dispatched" && e.action.type === "setGraphRange")!;
    h.student("ChartTabShown");
    const echo = h.student("GraphDataRangeToggled", { showAll: true });
    expect(echo).toMatchObject({ actor: "hazbot", causeSeq: pressed.seq, assistance: "revealed", supportSeq: rung4.seq });
    expect(h.uptakes()).toEqual([]);
    expect(h.ladder.state().open).toMatchObject({ rung: 4, phase: "waiting" });
  });

  it("a student who opened the graph themselves still gets all the data shown at rung 5, before the line is lit", async () => {
    const h = harness();
    h.student("ChartTabShown"); // the student's own, no episode: unaided
    h.ladder.start({ ...GRAPH_TAB, rung: 5 });
    await h.clock.advance(0);
    expect(h.actions()).toEqual([
      { type: "setGraphRange", range: "all" },
      { type: "moveTo", target: { kind: "graph", series: "zone2", stretch: "steepest" } },
      { type: "highlightGraph", series: "zone2", stretch: "whole" },
      { type: "pointAt", target: { kind: "graph", series: "zone2", stretch: "steepest" } },
    ]);
    const rung5 = h.supports().at(-1)!;
    expect(h.student("GraphDataRangeToggled", { showAll: true })).toMatchObject({
      actor: "hazbot", assistance: "revealed", supportSeq: rung5.seq,
    });
  });

  it("outside any episode a Hazbot-shown range is revealed with a null support; the student's own press is unaided", () => {
    const h = harness();
    const d = h.record.append({ kind: "action-dispatched", source: "script", action: { type: "setGraphRange", range: "all" } });
    h.record.expectEcho("GraphDataRangeToggled", d.seq, 3000);
    expect(h.student("GraphDataRangeToggled", { showAll: true })).toMatchObject({ actor: "hazbot", assistance: "revealed", supportSeq: null });
    // Hazbot showing only the recent data again hides, like a closed graph: unaided.
    const back = h.record.append({ kind: "action-dispatched", source: "script", action: { type: "setGraphRange", range: "recent" } });
    h.record.expectEcho("GraphDataRangeToggled", back.seq, 3000);
    expect(h.student("GraphDataRangeToggled", { showAll: false })).toMatchObject({ actor: "hazbot", assistance: "unaided", supportSeq: null });
    expect(h.student("GraphDataRangeToggled", { showAll: true })).toMatchObject({ actor: "student", assistance: "unaided", supportSeq: null });
  });
});

describe("ending: highlight cleared, supersede, cancel, page change", () => {
  it("uptake at rung 5 clears the graph highlight", async () => {
    const h = harness();
    h.ladder.start({ ...GRAPH_TAB, rung: 5 });
    await h.clock.advance(1_000);
    h.student("ChartTabHidden");
    h.student("ChartTabShown"); // the student reopens it themselves
    expect(h.uptakes().at(-1)).toMatchObject({ outcome: "taken" });
    expect(h.actions().at(-1)).toEqual({ type: "clearGraphHighlight" });
  });

  it("a start while an episode is open is refused episode-open; with supersede the old one ends superseded", async () => {
    const h = harness();
    h.ladder.start({ ...GRAPH_TAB, rung: 5 });
    await h.clock.advance(1_000);
    expect(h.ladder.start({ name: "notice", target: "setup-button", rung: 1 })).toMatchObject({
      ok: false,
      reason: "episode-open",
    });
    const old = h.supports().at(-1)!;
    const r = h.ladder.start({ name: "notice", target: "setup-button", rung: 1 }, { supersede: true });
    expect(r).toMatchObject({ ok: true, episode: 2, rung: 1 });
    expect(h.uptakes()).toEqual([expect.objectContaining({ supportSeq: old.seq, outcome: "superseded" })]);
    // The old episode's highlight cleared before the new episode's first action.
    await h.clock.advance(0);
    expect(h.actions().slice(-2)).toEqual([
      { type: "clearGraphHighlight" },
      { type: "lookAt", target: { kind: "anchor", id: "terrain-button" } },
    ]);
    expect(h.ladder.state().budget.started).toBe(2);
  });

  it("cancel ends the open episode superseded, with its reason kept in state; a second cancel is false", async () => {
    const h = harness();
    h.ladder.start(GRAPH_TAB);
    await h.clock.advance(0);
    expect(h.ladder.cancel("policy changed its mind")).toBe(true);
    expect(h.ladder.cancel("again")).toBe(false);
    expect(h.uptakes().map((u) => u.outcome)).toEqual(["superseded"]);
    expect(h.ladder.state().last).toMatchObject({ endReason: "cancelled", cancelReason: "policy changed its mind" });
    const n = h.requests.length;
    await h.clock.advance(60_000);
    expect(h.requests.length).toBe(n);
  });

  it("a new page (a rung entry) ends the open episode superseded", async () => {
    const h = harness();
    h.ladder.start(GRAPH_TAB);
    await h.clock.advance(0);
    h.record.setRung("mountainTwoZoneFixedTerrain");
    expect(h.ladder.state().open).toBeNull();
    expect(h.ladder.state().last).toMatchObject({ endReason: "page-changed", outcome: "superseded" });
  });
});

describe("rungs 6–7: words from the caller; rung 8 unreachable", () => {
  const ask = { presenter: "hazbot", text: "Which line climbs faster?" } as const;
  const tell = { presenter: "activity", text: "The zone with more drought burned faster." } as const;

  it("climbs 5 → 6 (say) → 7 (setPrompt) and stops: nothing beyond rung 7, the prompt is cleared", async () => {
    const h = harness();
    h.ladder.start({ ...GRAPH_TAB, rung: 5 }, { ask, tell });
    await h.clock.advance(LADDER_WAIT_MS[5]);
    await h.clock.advance(LADDER_WAIT_MS[6]);
    await h.clock.advance(LADDER_WAIT_MS[7]);
    await h.clock.advance(600_000);
    expect(h.supports().map((s) => s.ladderRung)).toEqual([5, 6, 7]);
    expect(h.actions()).toEqual([
      { type: "setGraphRange", range: "all" },
      { type: "moveTo", target: { kind: "graph", series: "zone2", stretch: "steepest" } },
      { type: "highlightGraph", series: "zone2", stretch: "whole" },
      { type: "pointAt", target: { kind: "graph", series: "zone2", stretch: "steepest" } },
      { type: "say", presenter: "hazbot", text: ask.text },
      { type: "setPrompt", presenter: "activity", text: tell.text },
      { type: "clearGraphHighlight" },
      { type: "clearPrompt" },
    ]);
    expect(h.ladder.state().last).toMatchObject({ endReason: "exhausted", highestRealised: 7 });
  });

  it("the student's act after rung 6 is prompted-content, after rung 7 told", async () => {
    const h = harness();
    h.ladder.start({ ...GRAPH_TAB, rung: 6 }, { ask, tell });
    await h.clock.advance(1);
    expect(h.student("ChartTabShown")).toMatchObject({ assistance: "prompted-content" });
    await quiet(h);
    h.student("ChartTabHidden");
    h.ladder.start({ ...GRAPH_TAB, rung: 7 }, { tell });
    await h.clock.advance(1);
    expect(h.student("ChartTabShown")).toMatchObject({ assistance: "told", supportSeq: h.supports().at(-1)!.seq });
  });

  it("without words rungs 6–7 do not exist: the climb ends at the last wordless rung", async () => {
    const h = harness();
    h.ladder.start({ ...GRAPH_TAB, rung: 5 });
    await h.clock.advance(LADDER_WAIT_MS[5]);
    expect(h.supports().map((s) => s.ladderRung)).toEqual([5]);
    expect(h.ladder.state().last).toMatchObject({ endReason: "exhausted" });
  });

  it("rung 8, a ceiling of 8, and bad words are refused invalid-request", () => {
    const h = harness();
    expect(h.ladder.start({ ...GRAPH_TAB, rung: 8 as never })).toMatchObject({ reason: "invalid-request" });
    expect(h.ladder.start(GRAPH_TAB, { ceiling: 8 as never })).toMatchObject({ reason: "invalid-request" });
    expect(h.ladder.start(GRAPH_TAB, { ask: { presenter: "hazbot", text: "x".repeat(TEXT_MAX_LENGTH + 1) } })).toMatchObject({
      reason: "invalid-request",
    });
    expect(h.ladder.start(GRAPH_TAB, { tell: { presenter: "hazbot", text: "  " } })).toMatchObject({
      reason: "invalid-request",
    });
    expect(h.ladder.start({ name: "elicit", target: "graph-tab", rung: 1 })).toMatchObject({ reason: "invalid-request" });
    expect(h.ladder.start({ name: "notice", target: "instructions", rung: 1 })).toMatchObject({ reason: "invalid-request" });
    expect(h.supports()).toEqual([]);
    expect(LADDER_RUNGS.map((r) => r.rung)).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
  });

  it("text exactly at the limit is accepted", () => {
    const h = harness();
    expect(
      h.ladder.start({ ...GRAPH_TAB, rung: 7 }, { tell: { presenter: "hazbot", text: "x".repeat(TEXT_MAX_LENGTH) } }),
    ).toMatchObject({ ok: true, rung: 7 });
  });
});

describe("the other targets", () => {
  it("setup-button: lookAt, moveTo+pointAt, pulse; uptake TerrainPanelButtonClicked", async () => {
    const h = harness();
    h.ladder.start({ name: "notice", target: "setup-button", rung: 1 });
    await h.clock.advance(LADDER_WAIT_MS[1] + LADDER_WAIT_MS[2]);
    const setup = { kind: "anchor", id: "terrain-button" } as const;
    expect(h.actions()).toEqual([
      { type: "lookAt", target: setup },
      { type: "moveTo", target: setup },
      { type: "pointAt", target: setup },
      // Plan 031 iteration 3, I3-T5 (named edit): rung 2's point at a control comes with its ring. Was one pulse (rung 3's); now rung 2's, then rung 3's.
      { type: "pulse", anchor: "terrain-button" },
      { type: "pulse", anchor: "terrain-button" },
    ]);
    expect(h.student("TerrainPanelButtonClicked")).toMatchObject({ assistance: "cued" });
    expect(h.uptakes().at(-1)).toMatchObject({ outcome: "taken" });
  });

  it("thinking-box: with no place for it, only rungs 6–7 exist; a thinking entry is the uptake", async () => {
    const h = harness();
    expect(h.ladder.start({ name: "predict", target: "thinking-box", rung: 1 })).toMatchObject({
      reason: "invalid-request",
    });
    const ask = { presenter: "hazbot", text: "What do you think will happen?" } as const;
    expect(h.ladder.start({ name: "predict", target: "thinking-box", rung: 1 }, { ask })).toMatchObject({ ok: true, rung: 6 });
    await h.clock.advance(1);
    expect(h.think()).toMatchObject({ assistance: "prompted-content", supportSeq: h.supports().at(-1)!.seq });
    expect(h.uptakes().at(-1)).toMatchObject({ outcome: "taken" });
  });

  it("thinking-box: given a place, rungs 1–2 attend to it", async () => {
    const place = { kind: "surface", id: "prompt" } as const; // stands in for E4's region
    const h = harness({ places: { thinkingBox: place } });
    h.ladder.start({ name: "predict", target: "thinking-box", rung: 1 });
    await h.clock.advance(LADDER_WAIT_MS[1] + LADDER_WAIT_MS[2]);
    expect(h.actions()).toEqual([
      { type: "lookAt", target: place },
      { type: "moveTo", target: place },
      { type: "pointAt", target: place },
    ]);
    expect(h.ladder.state().last).toMatchObject({ endReason: "exhausted", highestRealised: 2 });
  });

  it("graph-line (unobservable): never taken; ends timed-out on the student's next relevant act", async () => {
    const h = harness();
    h.ladder.start({ name: "notice", target: "graph-line", rung: 3, series: "zone1" });
    await h.clock.advance(1_000);
    expect(h.actions()).toEqual([{ type: "highlightGraph", series: "zone1", stretch: "whole" }]);
    h.student("ChartTabShown"); // not an uptake for the line
    expect(h.ladder.state().open).not.toBeNull();
    h.student("GraphDataRangeToggled", {});
    expect(h.uptakes().map((u) => u.outcome)).toEqual(["timed-out"]);
    expect(h.ladder.state().last).toMatchObject({ endReason: "moved-on" });
    // The uptake entry directly follows the act that ended it.
    const toggled = h.record.entries().find((e) => e.kind === "student-event" && e.name === "GraphDataRangeToggled")!;
    expect(h.uptakes()[0]!.seq).toBe(toggled.seq + 1);
    expect(h.actions().at(-1)).toEqual({ type: "clearGraphHighlight" });
  });

  it("graph-line without a series is refused", () => {
    const h = harness();
    expect(h.ladder.start({ name: "notice", target: "graph-line", rung: 1 })).toMatchObject({ reason: "invalid-request" });
  });

  it("burned-region (unobservable): highlight, view; ends when a run starts; the map highlight is cleared", async () => {
    const h = harness();
    h.ladder.start({ name: "notice", target: "burned-region", rung: 3 });
    await h.clock.advance(LADDER_WAIT_MS[3]);
    expect(h.actions()).toEqual([
      { type: "highlight", region: { name: "burned" }, style: "outline" },
      { type: "view", region: { name: "burned" } },
    ]);
    h.student("SimulationStarted", {});
    expect(h.ladder.state().last).toMatchObject({ endReason: "moved-on", outcome: "timed-out" });
    expect(h.actions().at(-1)).toEqual({ type: "clearHighlight" });
  });
});

describe("carried across a reload, and deterministic", () => {
  it("fade and 'has needed support' are read from the record's history", async () => {
    const h = harness();
    h.ladder.start(GRAPH_TAB);
    await h.clock.advance(LADDER_WAIT_MS[1] + LADDER_WAIT_MS[2] + 1_000);
    h.student("ChartTabShown"); // taken at rung 3
    const entries = h.record.entries().slice();
    const needed = h.supports().at(-1)!;

    // "Reload": a new record over the same entries, a new ladder.
    const h2 = harness({}, entries);
    h2.record.setRung("plainsTwoZone");
    expect(h2.ladder.state().targets["graph-tab"]).toMatchObject({ lastRung: 3, lastNeededSeq: needed.seq, fadeStart: 2 });
    expect(h2.student("ChartTabShown")).toMatchObject({ assistance: "unaided-after-support", supportSeq: needed.seq });
    expect(h2.ladder.start(GRAPH_TAB, { fade: true })).toMatchObject({ ok: true, rung: 2 });
  });

  it("a faded start above the caller's ceiling starts at the ceiling", async () => {
    const h = harness();
    h.ladder.start({ ...GRAPH_TAB, rung: 5 });
    await h.clock.advance(1_000);
    h.student("ChartTabHidden");
    h.student("ChartTabShown"); // taken at rung 5
    await h.clock.advance(ENGINE_BUDGET.minQuietIntervalMs);
    expect(h.ladder.state().targets["graph-tab"].fadeStart).toBe(4);
    expect(h.ladder.start(GRAPH_TAB, { fade: true, ceiling: 2 })).toMatchObject({ ok: true, rung: 2 });
  });

  it("a run in progress is read from the history", () => {
    const h = harness();
    h.student("SimulationStarted", {});
    const h2 = harness({}, h.record.entries().slice());
    expect(h2.ladder.state().runInProgress).toBe(true);
  });

  it("the same script twice gives byte-identical records", async () => {
    const script = async () => {
      const h = harness();
      h.ladder.start(GRAPH_TAB);
      await h.clock.advance(LADDER_WAIT_MS[1] + LADDER_WAIT_MS[2] + LADDER_WAIT_MS[3]);
      await h.clock.advance(100);
      h.student("ChartTabShown");
      await h.clock.advance(LADDER_WAIT_MS[4] + LADDER_WAIT_MS[5] + 30_000);
      h.student("ChartTabHidden");
      h.ladder.start(GRAPH_TAB, { fade: true });
      await h.clock.advance(60_000);
      return JSON.stringify(h.record.entries());
    };
    expect(await script()).toBe(await script());
  });
});

describe("timing constants", () => {
  it("every wordless rung waits less than every worded rung", () => {
    const wordless = LADDER_RUNGS.filter((r) => r.wordless && r.rung > 0).map((r) => LADDER_WAIT_MS[r.rung]);
    const worded = LADDER_RUNGS.filter((r) => !r.wordless).map((r) => LADDER_WAIT_MS[r.rung]);
    expect(Math.max(...wordless)).toBeLessThan(Math.min(...worded));
  });
});

// ---- Unit E7: plan amendments 37, 42, 46 and the hold-back record ------------------

describe("rung-0 episodes and the budget (plan amendment 37)", () => {
  it("a rung-0 episode that only watches costs no intervention and starts no quiet interval", async () => {
    const h = harness();
    expect(h.ladder.start({ ...GRAPH_TAB, rung: 0 }, { ceiling: 0 })).toMatchObject({ ok: true, rung: 0 });
    expect(h.ladder.state().budget).toMatchObject({ started: 0, remaining: ENGINE_BUDGET.maxInterventionsPerPageVisit });
    await h.clock.advance(LADDER_WAIT_MS[0]);
    expect(h.ladder.state().open).toBeNull();
    expect(h.ladder.state().budget).toMatchObject({ started: 0, lastEndedAt: null });
    // No quiet interval to wait out: a counted start is accepted at once.
    expect(h.ladder.start(GRAPH_TAB)).toMatchObject({ ok: true, rung: 1 });
    expect(h.ladder.state().budget.started).toBe(1);
  });

  it("a rung-0 episode is counted when it climbs to rung 1", async () => {
    const h = harness();
    h.ladder.start({ ...GRAPH_TAB, rung: 0 }, { ceiling: 1 });
    expect(h.ladder.state().budget.started).toBe(0);
    await h.clock.advance(LADDER_WAIT_MS[0]);
    expect(h.supports().map((s) => s.ladderRung)).toEqual([0, 1]);
    expect(h.ladder.state().budget.started).toBe(1);
    await h.clock.advance(LADDER_WAIT_MS[1]);
    expect(h.ladder.state().budget.lastEndedAt).not.toBeNull();
  });

  it("with the budget spent a rung-0 start is still accepted, shows nothing, and cannot climb", async () => {
    const h = harness();
    for (let i = 0; i < ENGINE_BUDGET.maxInterventionsPerPageVisit; i++) {
      expect(h.ladder.start(GRAPH_TAB, { ceiling: 1 }).ok).toBe(true);
      await h.clock.advance(LADDER_WAIT_MS[1] + ENGINE_BUDGET.minQuietIntervalMs);
    }
    expect(h.ladder.start(GRAPH_TAB)).toMatchObject({ ok: false, reason: "budget" });
    const n = h.requests.length;
    expect(h.ladder.start({ ...GRAPH_TAB, rung: 0 })).toMatchObject({ ok: true, rung: 0 });
    await h.clock.advance(LADDER_WAIT_MS[0]);
    expect(h.requests.length).toBe(n);
    expect(h.ladder.state().open).toBeNull();
    expect(h.supports().at(-1)!.ladderRung).toBe(0);
    expect(h.uptakes().at(-1)).toMatchObject({ supportSeq: h.supports().at(-1)!.seq, outcome: "timed-out" });
    expect(h.ladder.state().budget.started).toBe(ENGINE_BUDGET.maxInterventionsPerPageVisit);
  });

  it("a rung-0 start inside the quiet interval is accepted, and does not climb while the interval lasts", async () => {
    const h = harness({ waits: { 0: 5_000 } });
    h.ladder.start(GRAPH_TAB, { ceiling: 1 });
    await h.clock.advance(LADDER_WAIT_MS[1]);
    expect(h.ladder.start(GRAPH_TAB)).toMatchObject({ ok: false, reason: "quiet-interval" });
    expect(h.ladder.start({ ...GRAPH_TAB, rung: 0 })).toMatchObject({ ok: true, rung: 0 });
    await h.clock.advance(5_000);
    expect(h.ladder.state().open).toBeNull();
    expect(h.supports().at(-1)!.ladderRung).toBe(0);
  });
});

describe("thinking-box uptake is the think box only (plan amendment 42)", () => {
  const maybe = (h: Harness) =>
    h.record.append({ kind: "thinking", box: "maybe", version: 1, previousSeq: null, text: "maybe wind", because: "", frame: null, evidence: [], ideaSource: "student" });

  it("a maybe version is stamped with the episode's help and does not end it; a think version does", async () => {
    const h = harness({ places: { thinkingBox: { kind: "surface", id: "thinking" } } });
    h.ladder.start({ name: "predict", target: "thinking-box", rung: 1 });
    await h.clock.advance(1_000);
    const s = h.supports().at(-1)!;
    expect(maybe(h)).toMatchObject({ assistance: "cued", supportSeq: s.seq });
    expect(h.ladder.state().open).not.toBeNull();
    expect(h.think()).toMatchObject({ assistance: "cued", supportSeq: s.seq, kept: false });
    expect(h.ladder.state().open).toBeNull();
    expect(h.uptakes().at(-1)).toMatchObject({ supportSeq: s.seq, outcome: "taken" });
  });

  it("a kept version is uptake", async () => {
    const h = harness({ places: { thinkingBox: { kind: "surface", id: "thinking" } } });
    h.ladder.start({ name: "notice", target: "thinking-box", rung: 1 });
    await h.clock.advance(1_000);
    h.record.append({ kind: "thinking", box: "think", version: 2, previousSeq: 3, text: "x", because: "", frame: null, evidence: [], ideaSource: "student", kept: true });
    expect(h.uptakes().at(-1)!.outcome).toBe("taken");
  });
});

describe("the page's card (plan amendment 46)", () => {
  function withCard() {
    const shown: (string | null)[] = [];
    const h = harness({ card: { show: (t) => shown.push(t), clear: () => shown.push(null) } });
    return { h, shown };
  }
  const ASK = { presenter: "activity", text: "Which line climbs faster?" } as const;
  const TELL = { presenter: "activity", text: "Look at both lines." } as const;

  it("activity words at rungs 6 and 7 go to the card, into the support entry, through no action, and are cleared at the end", async () => {
    const { h, shown } = withCard();
    expect(h.ladder.start({ ...GRAPH_TAB, rung: 6 }, { ask: ASK, tell: TELL })).toMatchObject({ ok: true, rung: 6 });
    expect(shown).toEqual([ASK.text]);
    expect(h.supports().at(-1)).toMatchObject({ ladderRung: 6, words: ASK.text });
    await h.clock.advance(LADDER_WAIT_MS[6]);
    expect(shown).toEqual([ASK.text, TELL.text]);
    expect(h.supports().at(-1)).toMatchObject({ ladderRung: 7, words: TELL.text });
    expect(h.requests).toEqual([]);
    // The student's act now is stamped `told`.
    expect(h.student("ChartTabShown")).toMatchObject({ assistance: "told", supportSeq: h.supports().at(-1)!.seq });
    expect(shown).toEqual([ASK.text, TELL.text, null]);
    expect(h.record.entries().some((e) => e.kind === "action-dispatched")).toBe(false);
  });

  it("a wordless support carries no words; hazbot words still go through `say` even with a card", async () => {
    const { h, shown } = withCard();
    h.ladder.start({ ...GRAPH_TAB, rung: 5, series: "zone1" }, { ask: { presenter: "hazbot", text: "Hm?" }, ceiling: 6 });
    await h.clock.advance(LADDER_WAIT_MS[5]);
    expect(h.supports().every((s) => !("words" in s))).toBe(true);
    expect(h.actions().at(-1)).toEqual({ type: "say", presenter: "hazbot", text: "Hm?" });
    expect(shown).toEqual([]);
  });

  it("without a card, activity words go to the prompt area as before", () => {
    const h = harness();
    h.ladder.start({ ...GRAPH_TAB, rung: 6 }, { ask: ASK });
    expect(h.actions()).toEqual([{ type: "setPrompt", presenter: "activity", text: ASK.text }]);
    expect("words" in h.supports().at(-1)!).toBe(false);
  });
});

describe("a holdBack support in the history (Unit E7 records one itself)", () => {
  it("does not lower the next faded start", async () => {
    const a = harness();
    a.ladder.start(GRAPH_TAB, { ceiling: 3 });
    await a.clock.advance(LADDER_WAIT_MS[1] + LADDER_WAIT_MS[2] + LADDER_WAIT_MS[3]);
    a.record.append({ kind: "support", intent: "holdBack", target: "graph-tab", ladderRung: 0, source: "rules" });
    const b = harness({}, a.record.entries().slice());
    expect(b.ladder.state().targets["graph-tab"]).toMatchObject({ lastRung: 3, fadeStart: 2 });
  });
});

// ---- Follow-up after review: plan amendments 48 and 50 ---------------------------------

describe("the reply to a question is the same intervention (plan amendment 48)", () => {
  const SETUP_NOTICE: Intent = { name: "notice", target: "setup-button", rung: 1 };
  const asked = (h: Harness, questionId = "q1") =>
    h.record.append({ kind: "elicitation", questionId, format: "statements", question: "What were you trying to find out?", response: null, assistance: "prompted-neutral", supportSeq: null });
  const answered = (h: Harness, questionId = "q1") =>
    h.record.append({ kind: "elicitation", questionId, format: "statements", question: "What were you trying to find out?", response: { choice: "find-out", text: null }, assistance: "prompted-neutral", supportSeq: null });

  it("is not counted against the budget and is not held by the quiet interval; its end starts one", async () => {
    const h = harness();
    h.ladder.start(GRAPH_TAB, { ceiling: 1 });
    await h.clock.advance(LADDER_WAIT_MS[1]); // ended just now: the quiet interval is running
    expect(h.ladder.start(SETUP_NOTICE)).toMatchObject({ ok: false, reason: "quiet-interval" });
    asked(h);
    const a = answered(h);
    expect(h.ladder.start(SETUP_NOTICE, { continues: a.seq, ceiling: 1 })).toMatchObject({ ok: true, rung: 1 });
    expect(h.ladder.state().budget.started).toBe(1);
    await h.clock.advance(LADDER_WAIT_MS[1]);
    expect(h.ladder.state().budget).toMatchObject({ started: 1, lastEndedAt: h.clock.now() });
    expect(h.ladder.start(GRAPH_TAB)).toMatchObject({ ok: false, reason: "quiet-interval" });
  });

  it("is accepted even with the budget spent; an independent start is still refused", async () => {
    const h = harness();
    for (let i = 0; i < ENGINE_BUDGET.maxInterventionsPerPageVisit; i++) {
      expect(h.ladder.start(GRAPH_TAB, { ceiling: 1 }).ok).toBe(true);
      await h.clock.advance(LADDER_WAIT_MS[1] + ENGINE_BUDGET.minQuietIntervalMs);
    }
    asked(h);
    const a = answered(h);
    expect(h.ladder.start(SETUP_NOTICE)).toMatchObject({ ok: false, reason: "budget" });
    expect(h.ladder.start(SETUP_NOTICE, { continues: a.seq })).toMatchObject({ ok: true });
    expect(h.ladder.state().budget.started).toBe(ENGINE_BUDGET.maxInterventionsPerPageVisit);
  });

  it("one reply per question; an unknown seq, a stale answer, or a question from before the page was entered is an ordinary start", async () => {
    const h = harness();
    const q = asked(h);
    const a = answered(h);
    expect(h.ladder.start(SETUP_NOTICE, { continues: a.seq, ceiling: 1 }).ok).toBe(true);
    await h.clock.advance(LADDER_WAIT_MS[1]);
    // The same question again (by its asking entry): counted, so held by the quiet interval.
    expect(h.ladder.start(SETUP_NOTICE, { continues: q.seq })).toMatchObject({ ok: false, reason: "quiet-interval" });
    // Not an elicitation entry at all.
    expect(h.ladder.start(SETUP_NOTICE, { continues: 1 })).toMatchObject({ ok: false, reason: "quiet-interval" });
    await h.clock.advance(ENGINE_BUDGET.minQuietIntervalMs);

    // Stale: older than the window.
    asked(h, "q2");
    const late = answered(h, "q2");
    await h.clock.advance(LADDER_TIMING.continuationWindowMs + 1);
    const before = h.ladder.state().budget.started;
    expect(h.ladder.start(SETUP_NOTICE, { continues: late.seq, ceiling: 1 }).ok).toBe(true);
    expect(h.ladder.state().budget.started).toBe(before + 1);
    await h.clock.advance(LADDER_WAIT_MS[1] + ENGINE_BUDGET.minQuietIntervalMs);

    // A new page forgets the page's questions.
    asked(h, "q3");
    const old = answered(h, "q3");
    h.record.setRung("mountainTwoZone");
    expect(h.ladder.start(SETUP_NOTICE, { continues: old.seq, ceiling: 1 }).ok).toBe(true);
    expect(h.ladder.state().budget.started).toBe(1);
  });

  it("a lapsed question is continued by its asking entry, 45 s later; the rung cap during a run still applies", async () => {
    const h = harness();
    const q = asked(h);
    await h.clock.advance(45_000);
    expect(LADDER_TIMING.continuationWindowMs).toBeGreaterThan(45_000);
    h.student("SimulationStarted");
    expect(h.ladder.start({ ...SETUP_NOTICE, rung: 3 }, { continues: q.seq })).toMatchObject({ ok: false, reason: "run-in-progress" });
    // The refused start did not use the question up.
    expect(h.ladder.start(SETUP_NOTICE, { continues: q.seq })).toMatchObject({ ok: true, rung: 1 });
    expect(h.ladder.state().budget.started).toBe(0);
  });
});

describe("decisionKey (plan amendment 50)", () => {
  it("is written on every support of the episode, and on none without it", async () => {
    const h = harness();
    h.ladder.start(GRAPH_TAB, { ceiling: 2, decisionKey: "4:17" });
    await h.clock.advance(LADDER_WAIT_MS[1] + LADDER_WAIT_MS[2] + ENGINE_BUDGET.minQuietIntervalMs);
    expect(h.supports().map((s) => [s.ladderRung, s.decisionKey])).toEqual([[1, "4:17"], [2, "4:17"]]);
    h.ladder.start(GRAPH_TAB, { ceiling: 1 });
    expect("decisionKey" in h.supports().at(-1)!).toBe(false);
  });
});

// ---- Follow-up 2: plan amendment 53 -----------------------------------------------------

describe("a telling that continues its own unanswered question (plan amendment 53)", () => {
  const COMPARE: Intent = { name: "compare", target: "setup-button", rung: 6 };
  const REASON: Intent = { name: "reason", target: "setup-button", rung: 7 };
  const ASK = { presenter: "activity", text: "Which difference changed the fire?" } as const;
  const TELL = { presenter: "activity", text: "When only one thing differs you can tell." } as const;

  it("is one intervention with it: not counted, not held by the quiet interval; once only", async () => {
    const h = harness();
    expect(h.ladder.start(COMPARE, { ask: ASK, ceiling: 6 })).toMatchObject({ ok: true, rung: 6 });
    await h.clock.advance(LADDER_WAIT_MS[6]);
    const closed = h.uptakes().at(-1)!;
    expect(closed.outcome).toBe("timed-out");
    expect(h.ladder.start(REASON, { tell: TELL })).toMatchObject({ ok: false, reason: "quiet-interval" });
    expect(h.ladder.start(REASON, { tell: TELL, ceiling: 7, continues: closed.seq })).toMatchObject({ ok: true, rung: 7 });
    expect(h.ladder.state().budget.started).toBe(1);
    await h.clock.advance(LADDER_WAIT_MS[7]);
    // The same uptake cannot be continued twice.
    expect(h.ladder.start(REASON, { tell: TELL, continues: closed.seq })).toMatchObject({ ok: false, reason: "quiet-interval" });
  });

  it("an episode that was taken up, or one that ended too long ago, cannot be continued", async () => {
    const h = harness();
    h.ladder.start(COMPARE, { ask: ASK, ceiling: 6 });
    await h.clock.advance(1_000);
    h.student("TerrainPanelButtonClicked");
    const taken = h.uptakes().at(-1)!;
    expect(taken.outcome).toBe("taken");
    expect(h.ladder.start(REASON, { tell: TELL, continues: taken.seq })).toMatchObject({ ok: false, reason: "quiet-interval" });
    await h.clock.advance(ENGINE_BUDGET.minQuietIntervalMs);

    h.ladder.start(COMPARE, { ask: ASK, ceiling: 6 });
    await h.clock.advance(LADDER_WAIT_MS[6]);
    const old = h.uptakes().at(-1)!;
    await h.clock.advance(LADDER_TIMING.continuationWindowMs + 1);
    const before = h.ladder.state().budget.started;
    expect(h.ladder.start(REASON, { tell: TELL, ceiling: 7, continues: old.seq }).ok).toBe(true);
    expect(h.ladder.state().budget.started).toBe(before + 1);
  });
});

// Plan 019, unit F4d: the open episode's latest end (Ladder.openEndsBy, episode.ts latestEnd), which engine.startStatement
// puts on an `episode-open` refusal as `until` (plus the quiet interval). Here every action completes at once, so the
// bound is exact from the start.
describe("openEndsBy (F4d)", () => {
  it("null with nothing open; while open, the time the climb times out with no uptake; that is when it ends", async () => {
    const h = harness();
    expect(h.ladder.openEndsBy()).toBeNull();
    const t0 = h.clock.now();
    h.ladder.start(GRAPH_TAB, { ceiling: 5 });
    await h.clock.advance(0);
    const end = t0 + LADDER_WAIT_MS[1] + LADDER_WAIT_MS[2] + LADDER_WAIT_MS[3] + LADDER_WAIT_MS[4] + LADDER_WAIT_MS[5];
    expect(h.ladder.openEndsBy()).toBe(end);
    await h.clock.advance(LADDER_WAIT_MS[1] + LADDER_WAIT_MS[2] + 1_000);
    expect(h.ladder.state().open?.rung).toBe(3);
    expect(h.ladder.openEndsBy()).toBe(end);
    await h.clock.advance(end - 1 - h.clock.now());
    expect(h.ladder.state().open).not.toBeNull();
    await h.clock.advance(1);
    expect(h.ladder.state().last).toMatchObject({ endReason: "exhausted", endedAt: end });
    expect(h.ladder.openEndsBy()).toBeNull();
  });

  it("an uptake ends it sooner: the bound is the latest end, not a promise", async () => {
    const h = harness();
    h.ladder.start(GRAPH_TAB, { ceiling: 2 });
    await h.clock.advance(1_000);
    expect(h.ladder.openEndsBy()).toBe(h.clock.now() - 1_000 + LADDER_WAIT_MS[1] + LADDER_WAIT_MS[2]);
    h.student("ChartTabShown");
    expect(h.ladder.openEndsBy()).toBeNull();
  });
});
