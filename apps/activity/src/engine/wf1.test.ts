// Plan 020, unit WF1 (docs/completion/020-WF1.md): the wildfire fixes, on synthetic records.
//  1. a2p4 (the wind page) is a causal page: its target, wind speed, is compared between runs.
//  2. a2p5's row 2 does not fire on the page's intended first run (one spark in each zone, zones as the page set them).
//  3. the statement row's posing at a page's entry has a trace (describeStatementDecision; the engine's `trace()` is
//     tested in wf1.engine.test.ts).
import { describe, expect, it } from "vitest";
import type { EvidenceEntry } from "@hazbot/contracts";
import { fairTestAcrossRuns } from "./facts/compare";
import { deriveFacts } from "./facts/index";
import { readSetup } from "./facts/setup";
import { statementSignals } from "./facts/statements";
import { candidates, decideStatement, describeStatementDecision, policySignals, whyNot, WILDFIRE_STATEMENT_POLICY, type Decision } from "./policy/causal";
import { deriveState } from "./state/index";
import { inquiryOf } from "./state/pages";
import { DEFAULT_ZONE, MOUNTAIN_ZONE, RESULTS, Session, SPARK_A, SPARK_B, startPayload, type Zone } from "../../../../fixtures/wildfire-model/engine/generate";

const { FLAT_1, FLAT_2, MEDIUM, WINDY } = RESULTS;
const MEDIUM_ZONE_FOR_TESTS: Zone = ["Plains", "Shrub", "Medium Drought"];
const WIND = "a2p4";
const TERRAIN = "a2p5";
const top = { x: 0.3, y: 0.62, zoneIdx: 0, tpi: [800, 700, 650] };
const bottom = { x: 0.7, y: 0.21, zoneIdx: 1, tpi: [-700, -650, -500] };
const preset = "mountainTwoZoneFixedTerrain";

const ctxOf = (entries: readonly EvidenceEntry[], rung: string, later = 1_000) => {
  const facts = deriveFacts(entries, rung);
  const state = deriveState(entries, facts, rung);
  return { facts, state, ctx: { now: entries.at(-1)!.at + later, signals: policySignals(entries, rung) } };
};
const rowsOn = (entries: readonly EvidenceEntry[], rung: string): Decision[] => {
  const { facts, state, ctx } = ctxOf(entries, rung);
  return candidates(facts, state, ctx);
};

describe("finding 1: the wind page (a2p4) is causal, its target compared between runs", () => {
  it("is a causal page with target wind-speed and the plainsTwoZone start", () => {
    expect(inquiryOf(WIND)).toBe("causal");
    const s = new Session("wind", WIND).run({ sparks: [SPARK_A, SPARK_B] }, [FLAT_1, FLAT_2]);
    const f = deriveFacts(s.entries(), WIND);
    expect(f.targetVariable).toBe("wind-speed");
    expect(f.runs[0]).toMatchObject({ atStartingState: true, fairTest: { target: "wind-speed", targetVaried: null, fair: null, alsoVaried: [] } });
  });

  it("the intended path (wind 0, then 20 mph, the sparks in the same place): run 2 is a fair test; coverage 0 and 20", () => {
    const s = new Session("wind-path", WIND).run({ sparks: [SPARK_A, SPARK_B] }, [FLAT_1, FLAT_2]).run({ sparks: [SPARK_A, SPARK_B], mph: 20 }, [WINDY, WINDY]);
    const f = deriveFacts(s.entries(), WIND);
    expect(f.runs[1]).toMatchObject({ atStartingState: false, differsFromPreviousOn: ["wind-speed"], fairTest: { targetVaried: true, alsoVaried: [], fair: true, undetermined: null } });
    expect(f.coverage).toMatchObject({ target: "wind-speed", targetValuesUsed: ["0", "20"], targetValuesAvailable: ["0", "20"], allTargetValuesUsed: true, fairTestRuns: [2] });
  });

  it("fairTestAcrossRuns: the exact rule", () => {
    const set = (o: Parameters<typeof startPayload>[0]) => readSetup(startPayload(o));
    const calm = set({ sparks: [SPARK_A, SPARK_B] });
    // A direction set together with the first wind is not a confound (at 0 mph a direction means nothing).
    expect(fairTestAcrossRuns(calm, set({ sparks: [SPARK_A, SPARK_B], mph: 20, direction: 90 }), "wind-speed")).toMatchObject({ fair: true, targetVaried: true });
    // Both windy, the direction changed too: a confound.
    expect(fairTestAcrossRuns(set({ sparks: [SPARK_A, SPARK_B], mph: 10 }), set({ sparks: [SPARK_A, SPARK_B], mph: 20, direction: 90 }), "wind-speed")).toMatchObject({ fair: false, targetVaried: true, alsoVaried: [] });
    // The spark moved (ST-W-009: keep the spark in the same spot): a confound.
    expect(fairTestAcrossRuns(calm, set({ sparks: [SPARK_A, { ...SPARK_B, x: 0.8 }], mph: 20 }), "wind-speed")).toMatchObject({ fair: false, targetVaried: true });
    // A zone changed too: a confound, named.
    expect(fairTestAcrossRuns(calm, set({ zones: [DEFAULT_ZONE, MEDIUM_ZONE_FOR_TESTS], sparks: [SPARK_A, SPARK_B], mph: 20 }), "wind-speed")).toMatchObject({ fair: false, alsoVaried: ["drought"] });
    // Wind unchanged: not varied.
    expect(fairTestAcrossRuns(calm, set({ sparks: [SPARK_A, SPARK_B] }), "wind-speed")).toMatchObject({ fair: false, targetVaried: false });
    // One spark only is allowed, so long as it is the same one.
    expect(fairTestAcrossRuns(set({ sparks: [SPARK_A] }), set({ sparks: [SPARK_A], mph: 20 }), "wind-speed")).toMatchObject({ fair: true });
    expect(fairTestAcrossRuns(null, calm, "wind-speed")).toMatchObject({ fair: null, targetVaried: null });
  });

  it("the rows on the intended path: after run 2 (fair, a large fire, graph never opened) row 4, wordless to rung 5", () => {
    const s = new Session("wind-rows", WIND).run({ sparks: [SPARK_A, SPARK_B] }, [FLAT_1, FLAT_2]);
    expect(rowsOn(s.entries(), WIND)).toEqual([]);
    s.run({ sparks: [SPARK_A, SPARK_B], mph: 20 }, [WINDY, WINDY]);
    const ds = rowsOn(s.entries(), WIND);
    expect(ds.map((d) => [d.row, d.intent, d.target, d.startRung, d.ceiling])).toEqual([[4, "notice", "graph-tab", 1, 5]]);
    expect(ds[0]!.words).toBeUndefined();
  });

  it("rows 2 and 3 are silent on the wind page (their words are about zones), and say why", () => {
    // Back at the start (wind 0) with the sparks moved: on a zone page row 2 would ask.
    const s = new Session("wind-2", WIND)
      .run({ sparks: [SPARK_A, SPARK_B], mph: 20 }, [WINDY, WINDY])
      .run({ sparks: [SPARK_A, { ...SPARK_B, x: 0.8 }] }, [FLAT_1, FLAT_2]);
    const { facts, state, ctx } = ctxOf(s.entries(), WIND);
    expect(facts.runs[1]).toMatchObject({ atStartingState: true, fairTest: { fair: false } });
    expect(candidates(facts, state, ctx).some((d) => d.row === 2)).toBe(false);
    expect(whyNot(2, facts, state, ctx)).toMatch(/compared between runs/);
    // Wind and drought changed together: on a zone page row 3 would ask "your two zones differ".
    const t = new Session("wind-3", WIND).run({ sparks: [SPARK_A, SPARK_B] }, [FLAT_1, FLAT_2]).run({ zones: [DEFAULT_ZONE, MEDIUM_ZONE_FOR_TESTS], sparks: [SPARK_A, SPARK_B], mph: 20 }, [WINDY, MEDIUM]);
    const c = ctxOf(t.entries(), WIND);
    expect(c.facts.runs[1]!.fairTest).toMatchObject({ targetVaried: true, alsoVaried: ["drought"], fair: false });
    expect(candidates(c.facts, c.state, c.ctx).some((d) => d.row === 3)).toBe(false);
    expect(whyNot(3, c.facts, c.state, c.ctx)).toMatch(/compared between runs/);
  });

  // Plan 020, WF2: ST-W-010 first now (the page's order, STATEMENT_PAGE_ORDER); was ST-W-008 (lowest id).
  it("the statement row poses on a2p4 after a completed run: ST-W-010 first (a paired rival, the page's order before the id)", () => {
    const s = new Session("wind-st", WIND).run({ sparks: [SPARK_A, SPARK_B] }, [FLAT_1, FLAT_2]);
    const { facts, state } = ctxOf(s.entries(), WIND);
    const d = decideStatement(facts, state, { table: WILDFIRE_STATEMENT_POLICY, signals: statementSignals(s.entries(), WIND) });
    expect([d?.statementId, d?.intent]).toEqual(["ST-W-010", "rival"]);
    // ST-W-007 (its node's test is `needs`: cannot be shown) is never poseable here.
    const posedAll = new Session("wind-st2", WIND).run({ sparks: [SPARK_A, SPARK_B] }, [FLAT_1, FLAT_2]);
    const sig = { ...statementSignals(posedAll.entries(), WIND), posed: ["ST-W-008", "ST-W-010", "ST-W-006"] };
    const f2 = ctxOf(posedAll.entries(), WIND);
    expect(decideStatement(f2.facts, f2.state, { table: WILDFIRE_STATEMENT_POLICY, signals: sig })).toBeNull();
    // With a wish to test (amendment 18), ST-W-009 (procedure) comes beside ST-W-010.
    const wish = { ...sig, wishToTestSeq: 1 };
    expect(decideStatement(f2.facts, f2.state, { table: WILDFIRE_STATEMENT_POLICY, signals: wish })).toMatchObject({ statementId: "ST-W-009", intent: "compare", beside: "ST-W-010" });
  });
});

describe("finding 2: a2p5's row 2 and the page's intended first run", () => {
  const mountains = (sparks: readonly object[]) => ({ zones: [MOUNTAIN_ZONE, MOUNTAIN_ZONE], sparks: sparks as never, preset });

  it("does not fire on the first run when it has one spark in each zone, even when the sparks are not top and bottom", () => {
    const s = new Session("t1", TERRAIN).run(mountains([SPARK_A, SPARK_B]), [FLAT_1, FLAT_2]);
    const { facts, state, ctx } = ctxOf(s.entries(), TERRAIN);
    expect(facts.runs[0]).toMatchObject({ atStartingState: true, fairTest: { fair: false } });
    expect(candidates(facts, state, ctx).some((d) => d.row === 2)).toBe(false);
    expect(whyNot(2, facts, state, ctx)).toMatch(/intended first run/);
  });

  it("does not fire on the intended first run done right (bottom vs top: a fair test, as before)", () => {
    const s = new Session("t2", TERRAIN).run(mountains([top, bottom]), [MEDIUM, FLAT_1]);
    expect(rowsOn(s.entries(), TERRAIN).some((d) => d.row === 2)).toBe(false);
  });

  it("still fires on a later run at the starting state that is not a fair test", () => {
    const s = new Session("t3", TERRAIN).run(mountains([SPARK_A, SPARK_B]), [FLAT_1, FLAT_2]).run(mountains([SPARK_A, SPARK_B]), [FLAT_1, FLAT_2]);
    expect(rowsOn(s.entries(), TERRAIN).filter((d) => d.row === 2).map((d) => d.intent)).toEqual(["elicit"]);
  });

  it("still fires on a first run that is not one spark per zone (both sparks in zone 1)", () => {
    const s = new Session("t4", TERRAIN).run(mountains([SPARK_A, { ...SPARK_A, x: 0.2 }]), [FLAT_1, FLAT_2]);
    expect(rowsOn(s.entries(), TERRAIN).filter((d) => d.row === 2).map((d) => d.intent)).toEqual(["elicit"]);
  });

  it("the drought page (a2p3) is unchanged: row 2 still fires on its first run at the starting state", () => {
    const s = new Session("t5", "a2p3").run({ sparks: [SPARK_A, SPARK_B] }, [FLAT_1, FLAT_2]);
    expect(rowsOn(s.entries(), "a2p3").filter((d) => d.row === 2).map((d) => d.intent)).toEqual(["elicit"]);
  });
});

describe("finding 3: the statement posed at a2p5's entry for a continuing student has a reason", () => {
  // Plan 020, WF2: changed. Was: "poses at the entry because a run was completed on an earlier page (amendment 11)". The
  // row now waits for a run completed on the page during this visit, so nothing is posed at the entry.
  it("waits at the entry though a run was completed on an earlier page (amendment 11 met); poses after a run on this visit, keyed by the visit's rung entry (plan 020 WF2)", () => {
    const s = new Session("cont", "a2p3").run({ zones: [DEFAULT_ZONE, MEDIUM_ZONE_FOR_TESTS], sparks: [SPARK_A, SPARK_B] }, [FLAT_1, MEDIUM]);
    const firstEnd = s.entries().filter((e) => e.kind === "student-event" && e.name === "SimulationEnded")[0]!;
    s.record.setRung(TERRAIN);
    const entry = s.entries().at(-1)!;
    expect(entry.kind).toBe("rung");
    const atEntry = ctxOf(s.entries(), TERRAIN);
    expect(decideStatement(atEntry.facts, atEntry.state, { table: WILDFIRE_STATEMENT_POLICY, signals: statementSignals(s.entries(), TERRAIN) })).toBeNull();
    expect(statementSignals(s.entries(), TERRAIN)).toMatchObject({ firstCompletedRunSeq: firstEnd.seq, visitSeq: entry.seq, completedThisVisitSeq: null });
    s.run({ zones: [MOUNTAIN_ZONE, MOUNTAIN_ZONE], sparks: [SPARK_A, SPARK_B] }, [FLAT_1, FLAT_2]);
    const runEnd = s.entries().filter((e) => e.kind === "student-event" && e.name === "SimulationEnded").at(-1)!;
    const { facts, state } = ctxOf(s.entries(), TERRAIN);
    const signals = statementSignals(s.entries(), TERRAIN);
    expect(signals.completedThisVisitSeq).toBe(runEnd.seq);
    const d = decideStatement(facts, state, { table: WILDFIRE_STATEMENT_POLICY, signals })!;
    expect([d.statementId, d.key]).toEqual(["ST-W-012", `statement:${entry.seq}`]);
    const why = describeStatementDecision(d, signals, "a2p3", TERRAIN);
    expect(why).toContain(`first completed run ended at seq ${firstEnd.seq} on a2p3`);
    expect(why).toContain(`a run was completed on this page during this visit (seq ${runEnd.seq}`);
    expect(why).toContain(`rung entry, seq ${entry.seq}`);
  });
});
