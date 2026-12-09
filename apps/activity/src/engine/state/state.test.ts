import type { EvidenceEntry, LearnerState, SupportFact } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import {
  DEFAULT_ZONE,
  MOUNTAIN_ZONE,
  RESULTS,
  RUNG_1,
  RUNG_3,
  SPARK_A,
  SPARK_B,
  Session,
  startPayload,
} from "../../../../../fixtures/wildfire-model/engine/generate";
import { deriveFacts } from "../facts/index";
import { claimState, isPrediction } from "./claim";
import { evidenceIndex, deriveState, mergeAcrossPages } from "./index";
import { targetLadder } from "./noticing";
import { inquiryOf } from "./pages";
import { loadFixture } from "../../../../../fixtures/wildfire-model/engine/load";

// Focused tests, one block per function of engine/state. Records are built
// with the fixture generator's Session, which drives the real record.

const { FLAT_1, FLAT_2, MEDIUM } = RESULTS;
const MEDIUM_ZONE = ["Plains", "Shrub", "Medium Drought"] as const;
const UP = { variable: "drought", outcome: "spread", direction: "increase" } as const;
const fairRun = (s: Session) =>
  s.run({ zones: [DEFAULT_ZONE, MEDIUM_ZONE], sparks: [SPARK_A, SPARK_B] }, [FLAT_1, MEDIUM]);

function stateOf(entries: readonly EvidenceEntry[], rung: string | null = RUNG_1): LearnerState {
  return deriveState(entries, deriveFacts(entries, rung), rung);
}
const facts = (s: LearnerState, phase: "generating" | "transforming" | "arguing") =>
  s.process.phases[phase].map((o) => o.fact);
const gaps = (s: LearnerState) => s.process.investigation?.gaps.map((g) => g.gap);

describe("deriveState", () => {
  it("refuses facts derived for another page", () => {
    const s = new Session("t", RUNG_1);
    expect(() => deriveState(s.entries(), deriveFacts(s.entries(), RUNG_3), RUNG_1)).toThrow(/rung a2p5, not a2p3/);
  });

  it("reads only the page's entries", () => {
    const s = new Session("t", RUNG_1);
    s.think("think", 1, null, "drought matters", UP);
    s.record.setRung(RUNG_3);
    const st = stateOf(s.entries(), RUNG_3);
    expect(st.claim).toBeNull();
    expect(st.noticing["thinking-box"].status).toBe("not-observed");
  });

  it("an empty page: nothing observed, and absence is never written as a low value", () => {
    const st = stateOf(new Session("t", RUNG_1).entries());
    expect(st.process.phases).toEqual({ generating: [], transforming: [], arguing: [] });
    expect(gaps(st)).toEqual(["not-run", "claim-not-stated"]);
    expect(st.claim).toBeNull();
    for (const d of ["materials", "space", "time"] as const) expect(st.reasoning.dimensions[d]).toEqual({ status: "not-observed", by: [] });
    expect(st.noticing["graph-tab"]).toEqual({ status: "not-observed", highestRungReached: null, lastRungReached: null });
    expect(st.evidence).toEqual([]);
  });
});

describe("inquiryOf", () => {
  // Plan 020, WF1: the wind page (a2p4) joined the causal pages; a3p2 is a wildfire page with no inquiry type.
  it("knows the three causal pages and nothing else", () => {
    expect([inquiryOf("a2p3"), inquiryOf("a2p5"), inquiryOf("a2p4"), inquiryOf("a3p2"), inquiryOf(null)]).toEqual(["causal", "causal", "causal", null, null]);
  });
  it("a page with no inquiry type has no investigation", () => {
    const s = new Session("t", "a3p2");
    expect(stateOf(s.entries(), "a3p2").process.investigation).toBeNull();
  });
});

describe("processState and causalInvestigation", () => {
  it("abandoned runs are not evidence generated (amendment 16)", () => {
    const s = new Session("t", RUNG_1);
    const started = s.ev("SimulationStarted", startPayload({ sparks: [SPARK_A, SPARK_B] }));
    s.ev("SimulationRestarted");
    const st = stateOf(s.entries());
    expect(facts(st, "generating")).toEqual([]);
    expect(st.process.abandonedRuns).toEqual([started.seq]);
    expect(st.process.investigation!.gaps[0]).toEqual({ gap: "not-run", phase: "generating", seqs: [started.seq] });
  });

  it("a prediction saved after an abandoned run, before the first completed one, is still a prediction", () => {
    const s = new Session("t", RUNG_1);
    s.ev("SimulationStarted", startPayload({ sparks: [SPARK_A, SPARK_B] }));
    s.ev("SimulationRestarted");
    const v = s.think("think", 1, null, "drier burns faster", UP);
    fairRun(s);
    const st = stateOf(s.entries());
    expect(st.claim!.current.prediction).toBe(true);
    expect(facts(st, "generating")).toContain("predicted-before-run");
    expect(gaps(st)).not.toContain("prediction-not-made");
    expect(st.claim!.history[0]!.between.runsAbandoned).toHaveLength(1);
    expect(st.process.phases.generating.find((o) => o.fact === "predicted-before-run")!.seqs).toEqual([v.seq]);
  });

  it("sparks-missing: only the target varied, but one spark in one zone", () => {
    const s = new Session("t", RUNG_1);
    s.think("think", 1, null, "", UP);
    s.run({ zones: [DEFAULT_ZONE, MEDIUM_ZONE], sparks: [SPARK_A] }, [FLAT_1, MEDIUM]);
    const st = stateOf(s.entries());
    expect(gaps(st)).toEqual(["sparks-missing"]);
    expect(st.process.investigation!.wellFormed).toBe(false);
    expect(facts(st, "generating")).toEqual(["ran", "predicted-before-run", "varied-target"]);
  });

  it("varied between runs only: target-not-varied (no within-run contrast) but not single-condition", () => {
    const s = new Session("t", RUNG_1);
    s.think("think", 1, null, "", UP);
    s.run({ sparks: [SPARK_A, SPARK_B] }, [FLAT_1, FLAT_2]);
    s.run({ zones: [MEDIUM_ZONE, MEDIUM_ZONE], sparks: [SPARK_A, SPARK_B] }, [MEDIUM, MEDIUM]);
    const st = stateOf(s.entries());
    expect(gaps(st)).toEqual(["at-starting-state", "target-not-varied"]);
    expect(facts(st, "generating")).toContain("varied-target-between-runs");
    expect(st.process.investigation!.gaps.find((g) => g.gap === "at-starting-state")!.seqs).toHaveLength(2);
  });

  it("graph-not-seen after a fair run; then seen by the student, gone", () => {
    const s = new Session("t", RUNG_1);
    s.think("think", 1, null, "", UP);
    fairRun(s);
    expect(gaps(stateOf(s.entries()))).toEqual(["graph-not-seen", "claim-not-revisited"]);
    s.ev("ChartTabShown");
    s.think("think", 2, null, "still think so", UP, "zone 2 rose faster");
    const st = stateOf(s.entries());
    expect(gaps(st)).toEqual([]);
    expect(st.process.investigation!.wellFormed).toBe(true);
    expect(facts(st, "arguing")).toEqual(["claim-stated", "claim-revised-after-run"]);
  });

  it("a fairness that cannot be determined (rung 3, no TPI) gives wellFormed null, not false", () => {
    const s = new Session("t", RUNG_3);
    s.think("think", 1, null, "uphill is faster", { variable: "spark-position", outcome: "spread", direction: "increase" });
    s.run(
      { zones: [MOUNTAIN_ZONE, MOUNTAIN_ZONE], sparks: [{ x: 0.25, y: 0.5, zoneIdx: 0 }, { x: 0.75, y: 0.5, zoneIdx: 1 }], preset: "mountainTwoZoneFixedTerrain" },
      [FLAT_1, FLAT_2],
    );
    const inv = stateOf(s.entries(), RUNG_3).process.investigation!;
    expect(inv.gaps).toEqual([]);
    expect(inv.wellFormed).toBeNull();
    expect(inv.undetermined).toBe("whether run 1 was a fair test could not be determined");
  });

  it("rung 3: identical zones at the starting state with sparks top and bottom are a fair test, not a gap", () => {
    const s = new Session("t", RUNG_3);
    s.think("think", 1, null, "", { variable: "spark-position", outcome: "spread", direction: "increase" });
    const top = { x: 0.25, y: 0.5, zoneIdx: 0, tpi: [900, 800, 700] };
    const bottom = { x: 0.75, y: 0.5, zoneIdx: 1, tpi: [-900, -800, -700] };
    s.run({ zones: [MOUNTAIN_ZONE, MOUNTAIN_ZONE], sparks: [top, bottom], preset: "mountainTwoZoneFixedTerrain" }, [MEDIUM, FLAT_1]);
    const st = stateOf(s.entries(), RUNG_3);
    const f = deriveFacts(s.entries(), RUNG_3);
    // Only meaningful if facts read this as fair (TPI values invented; amendment 17).
    expect(f.runs[0]!.fairTest.fair).toBe(true);
    expect(gaps(st)).toEqual(["graph-not-seen", "claim-not-revisited"]);
    expect(st.reasoning.dimensions.space.by.map((b) => b.source)).toEqual(["frame-variable"]);
  });
});

describe("reasoningState", () => {
  it("maps frame variable and outcome to dimensions; a link needs two different dimensions", () => {
    const s = new Session("t", RUNG_1);
    s.think("think", 1, null, "", { variable: "terrain", outcome: "burned-area", direction: "increase" });
    s.think("think", 2, null, "", { variable: "wind-speed", outcome: "spread", direction: "increase" });
    s.think("maybe", 1, null, "", { variable: "vegetation", outcome: "intensity", direction: "increase" });
    const st = stateOf(s.entries());
    // terrain → space and burned-area → space: one dimension, no link.
    // wind-speed → none; spread → time. vegetation → materials; intensity → none.
    expect(st.reasoning.links).toEqual([]);
    expect(st.reasoning.dimensions.space.by).toEqual([
      { source: "frame-variable", seqs: [3] },
      { source: "frame-outcome", seqs: [3] },
    ]);
    expect(st.reasoning.dimensions.time.by).toEqual([{ source: "frame-outcome", seqs: [4] }]);
    expect(st.reasoning.dimensions.materials.by).toEqual([{ source: "frame-variable", seqs: [5] }]);
  });

  it("a free-text claim with no frame engages no dimension (text is not read)", () => {
    const s = new Session("t", RUNG_1);
    s.think("think", 1, null, "dry fuel and steep slopes make it spread faster over time", null, "because of materials");
    const st = stateOf(s.entries());
    expect(st.reasoning.dimensions.materials.status).toBe("not-observed");
    expect(st.claim!.current.textPresent).toBe(true);
    expect(st.claim!.current.becausePresent).toBe(true);
  });

  it("warrants: a confounded run supplies neither; back-from-outcome and analogy are not observable", () => {
    const st = loadFixture("confounded").state;
    expect(st.reasoning.warrants["controlled-comparison"]).toEqual({ status: "not-available", seqs: [] });
    expect(st.reasoning.warrants["converging-evidence"]).toEqual({ status: "not-available", seqs: [], sources: [] });
    expect(st.reasoning.warrants["back-from-outcome"].status).toBe("not-observable");
    expect(st.reasoning.warrants["analogy-and-limits"].status).toBe("not-observable");
  });

  it("converging evidence from two fair runs without the graph", () => {
    const s = new Session("t", RUNG_1);
    fairRun(s);
    fairRun(s);
    const w = stateOf(s.entries()).reasoning.warrants["converging-evidence"];
    expect(w.status).toBe("available");
    expect(w.sources.map((x) => x.source)).toEqual(["fair-run-on-map", "another-fair-run"]);
  });

  it("one fair run alone: controlled comparison yes, converging no", () => {
    const s = new Session("t", RUNG_1);
    fairRun(s);
    const w = stateOf(s.entries()).reasoning.warrants;
    expect(w["controlled-comparison"].status).toBe("available");
    expect(w["converging-evidence"].status).toBe("not-available");
  });
});

describe("claimState", () => {
  it("is null with no think version; the maybe box is not the claim", () => {
    const s = new Session("t", RUNG_1);
    s.think("maybe", 1, null, "wind?", null);
    const f = deriveFacts(s.entries(), RUNG_1);
    expect(claimState(f, s.entries().filter((e) => e.kind === "thinking") as never)).toBeNull();
    expect(facts(stateOf(s.entries()), "arguing")).toEqual(["alternative-held"]);
  });

  it("revised-after-run: v1 predicted 'decrease', run 1 disagreed with it, v2 cites run 1 and agrees", () => {
    const c = loadFixture("revised-after-run").state.claim!;
    expect(c.history.map((v) => [v.version, v.prediction, v.frame?.direction, v.frameChanged])).toEqual([
      [1, true, "decrease", null],
      [2, false, "increase", true],
    ]);
    expect(c.current.previousTestedBy).toMatchObject({ run: 1, endedAfterSave: true, controlled: true, agrees: false });
    expect(c.current.citedRuns).toEqual([1]);
    expect(c.current.between.runsCompleted).toEqual([1]);
    expect(c.current.between.supports).toHaveLength(1);
    expect(c.latestRelevantRun).toMatchObject({ run: 1, endedAfterSave: false, agrees: true });
  });

  it("predicted-then-ran: the prediction stands, the run after it agrees, nothing saved since", () => {
    const c = loadFixture("predicted-then-ran").state.claim!;
    expect(c.history).toHaveLength(1);
    expect(c.current.prediction).toBe(true);
    expect(c.latestRelevantRun).toMatchObject({ run: 1, endedAfterSave: true, comparison: "within", controlled: true, agrees: true });
    expect(c.sinceCurrent.runsCompleted).toEqual([1]);
  });

  it("isPrediction: with no run at all every version is a prediction; a run in progress ends that", () => {
    const s = new Session("t", RUNG_1);
    const a = s.think("think", 1, null, "", UP);
    s.ev("SimulationStarted", startPayload({ sparks: [SPARK_A, SPARK_B] }));
    const b = s.think("think", 2, a.seq, "mid-run", UP);
    const f = deriveFacts(s.entries(), RUNG_1);
    expect([isPrediction(f, a.seq), isPrediction(f, b.seq)]).toEqual([true, false]);
  });

  it("the latest RELEVANT run is not simply the last run", () => {
    const s = new Session("t", RUNG_1);
    s.think("think", 1, null, "", UP);
    fairRun(s);
    // A second run identical to the first: it varies drought within the run too.
    s.run({ zones: [DEFAULT_ZONE, DEFAULT_ZONE], sparks: [SPARK_A, SPARK_B] }, [FLAT_1, FLAT_2]);
    // Run 2 differs from run 1 on drought (zone 2 went back to mild), so it bears from-previous.
    const c = stateOf(s.entries()).claim!;
    expect(c.latestRelevantRun).toMatchObject({ run: 2, comparison: "from-previous" });
    // A third run, unchanged from run 2: does not vary drought at all.
    s.run({ zones: [DEFAULT_ZONE, DEFAULT_ZONE], sparks: [SPARK_A, SPARK_B] }, [FLAT_1, FLAT_2]);
    expect(stateOf(s.entries()).claim!.latestRelevantRun).toMatchObject({ run: 2 });
  });
});

describe("noticingState", () => {
  it("a Hazbot-opened graph is recorded as revealed, and not as the student's own noticing", () => {
    const s = new Session("t", RUNG_1);
    fairRun(s);
    const r4 = s.support("notice", "graph-tab", 4);
    const shown = s.hazbotOpensGraph({ assistance: "revealed", supportSeq: r4.seq });
    s.uptake(r4.seq, "taken");
    const n = stateOf(s.entries()).noticing["graph-tab"];
    expect(n).toEqual({
      status: "done",
      first: { seq: shown.seq, actor: "hazbot", assistance: "revealed", supportSeq: r4.seq },
      firstByStudent: null,
      latest: { seq: shown.seq, actor: "hazbot", assistance: "revealed", supportSeq: r4.seq },
      highestRungReached: 4,
      lastRungReached: 4,
    });
  });

  it("unaided-after-support: the student opens it alone after an earlier episode needed support", () => {
    const s = new Session("t", RUNG_1);
    fairRun(s);
    const r1 = s.support("notice", "graph-tab", 1);
    s.uptake(r1.seq, "timed-out");
    const r2 = s.support("notice", "graph-tab", 2);
    const cued = s.ev("ChartTabShown", undefined, { assistance: "cued", supportSeq: r2.seq });
    s.uptake(r2.seq, "taken");
    s.ev("ChartTabHidden");
    fairRun(s);
    const alone = s.ev("ChartTabShown", undefined, { assistance: "unaided-after-support", supportSeq: null });
    const n = stateOf(s.entries()).noticing["graph-tab"];
    if (n.status !== "done") throw new Error("expected done");
    expect(n.firstByStudent).toEqual({ seq: cued.seq, actor: "student", assistance: "cued", supportSeq: r2.seq });
    expect(n.latest).toEqual({ seq: alone.seq, actor: "student", assistance: "unaided-after-support", supportSeq: null });
    expect([n.highestRungReached, n.lastRungReached]).toEqual([2, 2]);
  });

  it("targets with no logged event are not-observable, with a reason, never not-observed", () => {
    const st = loadFixture("fair-test-drought").state;
    for (const t of ["graph-line", "burned-region", "instructions"] as const) {
      expect(st.noticing[t].status).toBe("not-observable");
    }
    expect(st.noticing["vegetation-key"].status).toBe("not-observed");
  });

  it("first is read from the entry facts point to (amendment 16)", () => {
    const { facts: f, state } = loadFixture("fair-test-drought");
    const n = state.noticing["graph-tab"];
    if (n.status !== "done") throw new Error("expected done");
    expect(n.first.seq).toBe(f.view.graph.first.firstSeq);
    expect(n.firstByStudent!.seq).toBe(f.view.graph.firstByStudentSeq);
  });
});

describe("targetLadder", () => {
  const sup = (supportSeq: number, ladderRung: SupportFact["ladderRung"], outcome: SupportFact["outcome"]): SupportFact => ({
    supportSeq,
    intent: "notice",
    target: "graph-tab",
    ladderRung,
    source: "rules",
    outcome,
    uptakeSeq: null,
  });
  it("no support: both null", () => {
    expect(targetLadder([])).toEqual({ highestRungReached: null, lastRungReached: null });
  });
  it("a climb 1–3 then a faded episode starting at 2 and taken: highest 3, last 2", () => {
    expect(
      targetLadder([sup(1, 1, "timed-out"), sup(2, 2, "timed-out"), sup(3, 3, "timed-out"), sup(4, 2, "taken")]),
    ).toEqual({ highestRungReached: 3, lastRungReached: 2 });
  });
  it("order of the input does not matter", () => {
    expect(targetLadder([sup(4, 2, "taken"), sup(1, 5, "timed-out")])).toEqual({ highestRungReached: 5, lastRungReached: 2 });
  });
});

describe("evidenceIndex", () => {
  it("names every element with evidence, in a fixed order, with the seqs behind it", () => {
    const { evidence: _e, ...st } = loadFixture("fair-test-drought").state;
    const rows = evidenceIndex(st);
    expect(rows.map((r) => r.element)).toEqual([
      "process.generating.ran",
      "process.generating.changed-setup",
      "process.generating.predicted-before-run",
      "process.generating.varied-target",
      "process.generating.fair-test",
      "process.transforming.graph-seen-after-run",
      "process.arguing.claim-stated",
      "process.gap.claim-not-revisited",
      "reasoning.dimension.materials.frame-variable",
      "reasoning.dimension.materials.varied",
      "reasoning.dimension.time.frame-outcome",
      "reasoning.link.3",
      "reasoning.warrant.controlled-comparison",
      "reasoning.warrant.converging-evidence",
      "reasoning.warrant.converging-evidence.fair-run-on-map",
      "reasoning.warrant.converging-evidence.graph-after-fair-run",
      "claim.version.3",
      "claim.latestRelevantRun",
      "noticing.graph-tab.first",
      "noticing.graph-tab.firstByStudent",
      "noticing.graph-tab.latest",
      "noticing.thinking-box.first",
      "noticing.thinking-box.firstByStudent",
      "noticing.thinking-box.latest",
      "noticing.setup-button.first",
      "noticing.setup-button.firstByStudent",
      "noticing.setup-button.latest",
      "help.support.15",
      "help.support.17",
      "help.support.19",
      "help.support.21",
    ]);
    expect(rows.find((r) => r.element === "noticing.graph-tab.first")!.seqs).toEqual([21, 23]);
    expect(rows.find((r) => r.element === "help.support.21")!.seqs).toEqual([21, 24]);
  });

  it("the evidence items carry who and what help, so the index needs no record", () => {
    const st = loadFixture("fair-test-drought").state;
    expect(st.evidence.find((e) => e.seq === 23)).toEqual({
      seq: 23,
      kind: "student-event",
      name: "ChartTabShown",
      actor: "hazbot",
      assistance: "revealed",
      supportSeq: 21,
    });
    // ran-defaults: the asking elicitation is the engine's; the answer is the student's.
    const q = loadFixture("ran-defaults").state.evidence.filter((e) => e.kind === "elicitation");
    expect(q.map((e) => [e.actor, e.assistance])).toEqual([
      [null, null],
      ["student", "prompted-neutral"],
    ]);
  });
});

describe("mergeAcrossPages", () => {
  // Rung 1, then rung 3, in one record.
  function twoPages() {
    const s = new Session("t", RUNG_1);
    s.think("think", 1, null, "", UP);
    fairRun(s);
    const r1 = s.support("notice", "graph-tab", 1);
    s.uptake(r1.seq, "timed-out");
    const r2 = s.support("notice", "graph-tab", 2);
    const cued = s.ev("ChartTabShown", undefined, { assistance: "cued", supportSeq: r2.seq });
    s.uptake(r2.seq, "taken");
    s.record.setRung(RUNG_3);
    const r3 = s.support("notice", "graph-tab", 1);
    const alone = s.ev("ChartTabShown", undefined, { assistance: "cued", supportSeq: r3.seq });
    s.uptake(r3.seq, "taken");
    return { entries: s.entries(), cued, alone };
  }

  it("noticing carries (earliest first, latest latest, ladder over every page); process does not", () => {
    const { entries, cued, alone } = twoPages();
    const a = stateOf(entries, RUNG_1);
    const b = stateOf(entries, RUNG_3);
    const m = mergeAcrossPages([a, b]);
    expect(m.pages).toEqual([RUNG_1, RUNG_3]);
    const n = m.noticing["graph-tab"];
    if (n.status !== "done") throw new Error("expected done");
    expect(n.first.seq).toBe(cued.seq);
    expect(n.latest.seq).toBe(alone.seq);
    expect([n.highestRungReached, n.lastRungReached]).toEqual([2, 1]);
    expect("process" in m).toBe(false);
    expect(m.help.supports.map((x) => [x.rung, x.ladderRung])).toEqual([
      [RUNG_1, 1],
      [RUNG_1, 2],
      [RUNG_3, 1],
    ]);
    // The reasoning record accumulates page by page.
    expect(m.reasoning.pages.map((p) => [p.rung, p.claims.length])).toEqual([
      [RUNG_1, 1],
      [RUNG_3, 0],
    ]);
    expect(m.reasoning.dimensionsObserved).toEqual(["materials", "time"]);
    expect(JSON.parse(JSON.stringify(m))).toStrictEqual(m);
    // Every page's evidence, once each, in seq order.
    const seqs = m.evidence.map((e) => e.seq);
    expect(seqs).toEqual([...new Set([...a.evidence, ...b.evidence].map((e) => e.seq))].sort((x, y) => x - y));
  });

  it("refuses a page given twice", () => {
    const { entries } = twoPages();
    const a = stateOf(entries, RUNG_1);
    expect(() => mergeAcrossPages([a, a])).toThrow(/given twice/);
  });

  it("the order of pages does not change what carries", () => {
    const { entries } = twoPages();
    const a = stateOf(entries, RUNG_1);
    const b = stateOf(entries, RUNG_3);
    const ab = mergeAcrossPages([a, b]);
    const ba = mergeAcrossPages([b, a]);
    expect(ba.noticing).toEqual(ab.noticing);
    expect(ba.help).toEqual(ab.help);
  });
});
