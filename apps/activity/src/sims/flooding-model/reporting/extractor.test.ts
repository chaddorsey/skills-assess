// Flood's extractor (plan 010, C4): every descriptor only flood emits has a
// record where it fires and one where it does not. Records are built by
// replaying a stream of flood log events through the app's evidence record
// (fixtures.testkit.ts), as the page does.
import { describe, expect, it } from "vitest";
import type { EvidenceEntry, StreamEvent } from "@hazbot/contracts";
import { DESCRIPTORS, itemProblem, type EvidenceItem } from "@hazbot/reporting";
import { createFloodExtractor, floodExtractor, type LinkedSource, type RevisitSource } from "./extractor";
import { floodEntries, floodRecord } from "./fixtures.testkit";
import { stanceRecord } from "./stances.testkit";
import { LINKED, both, labOnly } from "./linked.testkit";
import { createRecord, type EvidenceRecord } from "../../../evidence/record";
import { createMemoryStore } from "../../../evidence/store";
import { planClaimAttach, planClaimDetach, planClaimEdit, planMakeClaim, planNewClaim, planStillInvestigating, planSubQuestion } from "../../../evidence/claims";
import { floodRunLifecycle } from "../run-lifecycle";

interface Setup {
  rain?: string;
  storm?: number;
  water?: string;
  period?: string;
}
const ev = (name: string, data: unknown = null): StreamEvent => ({ name, data, at: 0 });
const started = (s: Setup = {}): StreamEvent =>
  ev("SimulationStarted", {
    rainIntensity: s.rain ?? "medium",
    stormDuration: s.storm ?? 3,
    startingWaterLevel: s.water ?? "medium",
    simulationLength: 14,
    presetName: s.period ?? "present",
    activeTimePeriod: s.period ?? "present",
    levees: [],
  });
const ended = ev("SimulationEnded", { reason: "ByItself", outcome: { timeInDays: 14, floodAreaAcres: 0, baselineGaugeReadings: [], finalGaugeReadings: [] } });
// A run to its natural end, then Restart (after a natural end only a Restart lets Start open a new run).
const run = (s: Setup = {}): StreamEvent[] => [started(s), ended, ev("SimulationRestarted")];

const extract = (stream: readonly StreamEvent[]): readonly EvidenceItem[] => floodExtractor.extract(floodRecord(floodEntries(stream, "synthetic-flood"), "synthetic-flood"));
const fired = (stream: readonly StreamEvent[], d: string) => extract(stream).filter((i) => i.descriptor === d);
const tab = (value: string) => ev("SidePanelTabChanged", { value });

const CASES: Record<string, { yes: StreamEvent[]; no: StreamEvent[] }> = {
  "touched-time-by-varying-a-setting": { yes: [...run(), ...run({ storm: 1 })], no: [...run(), ...run()] },
  "varied-rain-ground-water-and-land-across-runs": {
    yes: [...run(), ...run({ rain: "heavy" }), ...run({ water: "high" }), ...run({ period: "future" })],
    no: [...run(), ...run({ rain: "heavy" }), ...run({ water: "high" })],
  },
  "opened-a-gauge": { yes: [tab("gauge1")], no: [tab("maps")] },
  "opened-a-second-gauge": { yes: [tab("gauge1"), tab("gauge2")], no: [tab("gauge1"), tab("maps"), tab("gauge1")] },
  "moved-the-time-slider": { yes: [...run(), ev("TimeSliderChanged", { day: 4 })], no: [...run()] },
  "paused-a-run-midway": { yes: [started(), ev("SimulationStopped", { outcome: {} })], no: [ev("SimulationStopped", { outcome: {} })] },
  "placed-or-removed-a-levee": { yes: [ev("LeveeAdded", { x: 0.4, y: 0.5 })], no: [ev("AddRemoveLeveeModeEnabled")] },
  "clicked-a-place-on-the-map": { yes: [ev("SimulationClicked", { percentX: 3 })], no: [ev("SimulationMouseEnter", { percentX: 3 })] },
  "opened-the-permeability-layer": { yes: [ev("MapLayerChanged", { value: "permeability" })], no: [ev("MapLayerChanged", { value: "topo" })] },
  "opened-a-map-layer": { yes: [ev("MapLayerChanged", { value: "topo" })], no: [ev("MapLayerChanged", { value: "permeability" })] },
};

// Plan 018, unit R1: descriptors made from statement and rationale entries,
// which a stream cannot carry, so each case is a record (stances.testkit.ts).
// The literal items are in extractor-stances.test.ts.
// E6's linked pair comes from unit I4's `deriveRevisits`, passed in (extractor.ts,
// `RevisitSource`); here a synthetic source links the two answers to ST-F-005
// across run 2, as I4's rows do (earlier answer, posing, reply, run start, moment read).
const synthetic: RevisitSource = (entries) => {
  const answers = entries.filter((e) => e.kind === "statement" && e.statementId === "ST-F-005" && e.response !== null) as Extract<EvidenceEntry, { kind: "statement" }>[];
  const ends = entries.filter((e) => e.kind === "student-event" && e.name === "SimulationEnded");
  const starts = entries.filter((e) => e.kind === "student-event" && e.name === "SimulationStarted");
  if (answers.length < 2 || ends.length < 2) return [];
  const [a, z] = [answers[0]!, answers[1]!];
  return [{ claim: "ST-F-005", earlierSeq: a.seq, seq: z.seq, posedSeq: (z as { posedSeq: number }).posedSeq, startedSeq: starts[1]!.seq, momentSeq: ends[1]!.seq }];
};
const ENTRY_CASES: Record<string, { page: string; yes: () => EvidenceEntry[]; no: () => EvidenceEntry[]; revisits?: RevisitSource; linked?: LinkedSource; sid?: string }> = {
  "gave-a-reason-for-a-stance": {
    page: "a2p1",
    yes: () => { const b = stanceRecord("a2p1"); b.why(b.answer(b.pose("ST-F-001"), "wonder"), "invented"); return b.entries(); },
    no: () => { const b = stanceRecord("a2p1"); b.answer(b.pose("ST-F-001"), "wonder"); return b.entries(); },
  },
  "ran-after-saying-not-seen-yet": {
    page: "a2p1",
    yes: () => { const b = stanceRecord("a2p1"); b.answer(b.pose("ST-F-009"), "disagree", { noEvidence: "not-seen-yet" }); b.run(); return b.entries(); },
    no: () => { const b = stanceRecord("a2p1"); b.run(); b.answer(b.pose("ST-F-009"), "disagree", { noEvidence: "not-seen-yet" }); return b.entries(); },
  },
  "revised-a-stance-after-a-run": {
    page: "a2p1",
    revisits: synthetic,
    yes: () => { const b = stanceRecord("a2p1"); b.run(); b.answer(b.pose("ST-F-005"), "agree", { runs: [1] }); b.run({ rain: "heavy" }); b.answer(b.pose("ST-F-005"), "disagree", { runs: [2] }); return b.entries(); },
    no: () => { const b = stanceRecord("a2p1"); b.run(); b.answer(b.pose("ST-F-005"), "agree", { runs: [1] }); b.run({ rain: "heavy" }); return b.entries(); },
  },
  "said-not-seen-yet-on-a-claim-no-run-can-show": {
    page: "a4p5",
    yes: () => { const b = stanceRecord("a4p5"); b.answer(b.pose("ST-F-036"), "agree", { noEvidence: "not-seen-yet" }); return b.entries(); },
    no: () => { const b = stanceRecord("a4p5"); b.answer(b.pose("ST-F-036"), "agree", { noEvidence: "cannot-show" }); return b.entries(); },
  },
  // Plan 019, unit G2c: an idea on the open page carrying a Lab item and a flood run; the source is plan 016's fold
  // (linked.testkit.ts). Literal items and the other cases are in extractor-linked.test.ts.
  "linked-mechanism-and-effect-with-evidence": { page: "open", sid: "companion-synthetic-1", linked: LINKED, yes: both, no: labOnly },
};
// Plan 020, unit RS3: the approved descriptors of plan 020's evidence (reporting's notebook.ts), each on a record the
// app's own plans wrote (evidence/claims.ts; the question entry as features/question.ts writes it), and the counterclaim
// card's support, posing and answer in PW1's shapes (evidence/prove.ts's key). Literal items: extractor-notebook.test.ts.
function nb(build: (r: EvidenceRecord, run: () => void) => void): () => EvidenceEntry[] {
  return () => {
    let t = 1796300000000;
    const r = createRecord({ store: createMemoryStore([], "flooding-model"), now: () => ++t, sessionId: "synthetic-flood-r1", runLifecycle: floodRunLifecycle });
    r.setRung("a2p1");
    const runOnce = (): void => {
      for (const e of run()) r.appendStreamEvent(e);
    };
    build(r, runOnce);
    return [...r.entries()];
  };
}
const put = (r: EvidenceRecord, d: unknown): number => {
  if (d === null) throw new Error("a plan gave nothing");
  const e = r.append(d as never);
  if (e === null) throw new Error("the record refused an entry");
  return e.seq;
};
const claimWithRuns = (r: EvidenceRecord, runs: number[]) => put(r, planNewClaim(r.entries(), { text: "Rain floods.", evidence: runs.map((n) => ({ kind: "run" as const, run: n })) }));
const counterclaim = (key: string) =>
  nb((r, runOnce) => {
    runOnce();
    const sup = put(r, { kind: "support", intent: "rival", target: "ST-F-005", ladderRung: 6, source: "rules", presenter: "activity", decisionKey: `${key}1:ST-F-005` });
    const posed = put(r, { kind: "statement", statementId: "ST-F-005", presenter: "activity", words: "w", response: null, supportSeq: sup });
    put(r, { kind: "statement", statementId: "ST-F-005", posedSeq: posed, response: "disagree", evidence: [{ kind: "run", run: 1 }], prediction: null, assistance: "prompted-content", supportSeq: sup });
  });
const NOTEBOOK_CASES: Record<string, { yes: () => EvidenceEntry[]; no: () => EvidenceEntry[] }> = {
  "wrote-own-question": {
    yes: nb((r) => put(r, { kind: "question-set", source: "written", activity: null, text: "Why?" })),
    no: nb((r) => put(r, { kind: "question-set", source: "activity", activity: "a2", text: null })),
  },
  "wrote-a-sub-question": {
    yes: nb((r) => put(r, planSubQuestion(r.entries(), "Does the ground matter?"))),
    no: nb((r) => put(r, { kind: "question-set", source: "activity", activity: "a2", text: null })),
  },
  "attached-a-claim-with-evidence": {
    yes: nb((r, runOnce) => { runOnce(); claimWithRuns(r, [1]); put(r, planClaimAttach(r.entries(), "claim-1", "question")); }),
    no: nb((r, runOnce) => { runOnce(); claimWithRuns(r, [1]); }),
  },
  "attached-a-claim-resting-on-two-or-more-pieces": {
    yes: nb((r, runOnce) => { runOnce(); runOnce(); claimWithRuns(r, [1, 2]); put(r, planClaimAttach(r.entries(), "claim-1", "question")); }),
    no: nb((r, runOnce) => { runOnce(); runOnce(); claimWithRuns(r, [1]); put(r, planClaimAttach(r.entries(), "claim-1", "question")); }),
  },
  "detached-a-claim-after-new-evidence": {
    yes: nb((r, runOnce) => { runOnce(); claimWithRuns(r, [1]); put(r, planClaimAttach(r.entries(), "claim-1", "question")); runOnce(); put(r, planClaimDetach(r.entries(), "claim-1", "question")); }),
    no: nb((r, runOnce) => { runOnce(); claimWithRuns(r, [1]); put(r, planClaimAttach(r.entries(), "claim-1", "question")); put(r, planClaimDetach(r.entries(), "claim-1", "question")); }),
  },
  "made-a-claim-after-investigating": {
    yes: nb((r, runOnce) => { put(r, planNewClaim(r.entries(), { text: "Rain floods.", evidence: [] })); put(r, planStillInvestigating(r.entries(), "claim-1")); runOnce(); put(r, planClaimEdit(r.entries(), "claim-1", { text: "Rain floods.", evidence: [{ kind: "run", run: 1 }] })); put(r, planMakeClaim(r.entries(), "claim-1")); }),
    no: nb((r, runOnce) => { runOnce(); claimWithRuns(r, [1]); }),
  },
  "marked-a-claim-still-investigating": {
    yes: nb((r) => { put(r, planNewClaim(r.entries(), { text: "Rain floods.", evidence: [] })); put(r, planStillInvestigating(r.entries(), "claim-1")); }),
    no: nb((r) => { put(r, planNewClaim(r.entries(), { text: "Rain floods.", evidence: [] })); }),
  },
  "revised-a-claim-after-new-evidence": {
    yes: nb((r, runOnce) => { runOnce(); claimWithRuns(r, [1]); runOnce(); put(r, planClaimEdit(r.entries(), "claim-1", { text: "Rain floods more.", evidence: [{ kind: "run", run: 2 }] })); }),
    no: nb((r, runOnce) => { runOnce(); claimWithRuns(r, [1]); put(r, planClaimEdit(r.entries(), "claim-1", { text: "Rain floods more.", evidence: [{ kind: "run", run: 1 }] })); }),
  },
  "disagreed-with-a-counterclaim-citing-a-run": { yes: counterclaim("R-prove:"), no: counterclaim("R-card:") },
};
for (const [id, c] of Object.entries(NOTEBOOK_CASES)) ENTRY_CASES[id] = { page: "a2p1", ...c };

const firedIn = (entries: readonly EvidenceEntry[], page: string, d: string, revisits?: RevisitSource, linked?: LinkedSource, sid = "synthetic-flood-r1") =>
  createFloodExtractor({ revisits, linked }).extract(floodRecord(entries, sid, page)).filter((i) => i.descriptor === d);

describe("flood: each descriptor only flood emits fires on one record and not on another", () => {
  it("every flood-only descriptor has a case", () => {
    // Plan 028, unit AP2 (named edit; was `d.sims.length === 1 && d.sims[0] === "flooding-model"`): two flood-only
    // descriptors (paused-a-run-midway, gave-a-reason-for-a-stance) now also name Evolution Readiness (the owner's DB-2);
    // flood-only still means "flood's and not wildfire's", so their cases stay. Flood's extractor is unchanged.
    const own = DESCRIPTORS.filter((d) => (d.sims as readonly string[]).includes("flooding-model") && !(d.sims as readonly string[]).includes("wildfire-model")).map((d) => d.id);
    expect([...Object.keys(CASES), ...Object.keys(ENTRY_CASES)].sort()).toEqual([...own].sort());
  });
  for (const [id, c] of Object.entries(ENTRY_CASES)) {
    it(id, () => {
      const yes = firedIn(c.yes(), c.page, id, c.revisits, c.linked, c.sid);
      expect(yes.length).toBeGreaterThan(0);
      for (const i of yes) expect(itemProblem(i)).toBeNull();
      expect(firedIn(c.no(), c.page, id, c.revisits, c.linked, c.sid)).toEqual([]);
    });
  }
  for (const [id, c] of Object.entries(CASES)) {
    it(id, () => {
      const yes = fired(c.yes, id);
      expect(yes.length).toBeGreaterThan(0);
      for (const i of yes) expect(itemProblem(i)).toBeNull();
      expect(fired(c.no, id)).toEqual([]);
    });
  }
});

describe("flood: shared descriptors on flood's record", () => {
  it("runs and sets of runs are described by what differs between them", () => {
    const items = extract([...run(), ...run({ rain: "heavy" }), ...run({ rain: "heavy", storm: 1 }), ...run({ rain: "heavy", storm: 1 })]);
    const by = (d: string) => items.filter((i) => i.descriptor === d);
    expect(by("ran-a-set-up")).toHaveLength(4);
    expect(by("ran-pair-differing-in-one-variable").map((i) => i.facets)).toContainEqual({ differsIn: ["rain-amount"] });
    expect(by("ran-pair-differing-in-two-variables").map((i) => i.facets)).toContainEqual({ differsIn: ["rain-amount", "storm-length"] });
    expect(by("repeated-a-set-up")).toHaveLength(1);
    expect(items.every((i) => i.assistance === "unaided")).toBe(true);
  });

  it("the graph tab counts as opened-the-graph", () => {
    expect(fired([tab("graph")], "opened-the-graph")).toHaveLength(1);
    expect(fired([tab("maps")], "opened-the-graph")).toEqual([]);
  });

  it("a run restarted before its end is not a run", () => {
    expect(fired([started(), ev("SimulationEnded", { reason: "SimulationRestarted" }), ev("SimulationRestarted")], "ran-a-set-up")).toEqual([]);
  });
});
