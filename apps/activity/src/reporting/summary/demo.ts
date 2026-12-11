// A SAMPLE evidence record for the dashboard's summary view: one invented student on the flood simulation, four visits
// on four days, each on a different curriculum page. Synthetic: nobody did this, and every word of "student" text
// below was written for this file.
//
// It is built through the app's own evidence record (`createRecord` over a memory store, with flood's run lifecycle),
// exactly as the page builds one: every entry takes its seq, rung and assistance stamp from the record, every
// `session` and `abandoned` entry is the record's own, and every statement, saved run, attachment, claim, question and
// time-course draft passes the record's runtime checks or the build throws. The statement versions, the attach to the
// question and the sub-question are planned by evidence/claims.ts, as the claim cards plan them.
//
// Pure and deterministic: the clock is a variable moved forward by hand, the session ids are fixed, nothing is read
// from disk or storage and nothing is random, so every call returns the same bytes. Runs in the browser bundle.
//
// The story (so a timeline has something to show):
//  1. 2026-11-30, a1p7: three runs that change the rain and the storm length together, one run cut short; no words.
//  2. 2026-12-02, a2p1: runs that differ in one setting at a time, the graph and the time slider, then an answer to a
//     posed statement citing a run, with a reason.
//  3. 2026-12-04, a2p6: the starting water level changed alone, two gauges, two runs saved, a statement of their own
//     citing a run with both saved runs attached as support, then the same set-up run again.
//  4. 2026-12-07, a4p5: an idea marked still investigating, a levee tried under heavy and under extreme rain, the idea
//     made a claim on two saved runs and attached to the question, a sub-question, a third saved run attached against,
//     the claim reworded and attached to the sub-question, and a counterclaim disagreed with, citing two runs.
import { FLOOD_STATEMENTS, type EvidenceDraft, type EvidenceEntry, type StreamEvent } from "@hazbot/contracts";
import { planClaimAttach, planClaimEdit, planMakeClaim, planNewClaim, planStillInvestigating, planSubQuestion, QUESTION_TARGET } from "../../evidence/claims";
import { createRecord, type EvidenceRecord } from "../../evidence/record";
import { attachmentsOf, itemOf } from "../../evidence/saved";
import { createMemoryStore } from "../../evidence/store";
import { timeCourseDraft, type TimeCourseSeries } from "../../evidence/time-course";
import { floodRunLifecycle } from "../../sims/flooding-model/run-lifecycle";

export const DEMO_SIM = "flooding-model";

// ---- The set-ups and what the invented model "shows" for each ------------------------------------------------------

type Rain = "light" | "medium" | "heavy" | "extreme";
type Water = "low" | "medium" | "high";
type Period = "past" | "present";
interface Levee {
  readonly segmentIndex: number;
  readonly x: number;
  readonly y: number;
}
interface Setup {
  readonly rain: Rain;
  // Storm length in days, as the simulation logs it (1 short, 2 medium, 3 long, 4 very long).
  readonly storm: 1 | 2 | 3 | 4;
  readonly water: Water;
  readonly period: Period;
  readonly levees?: readonly Levee[];
}

const HOURS = 336; // a 14-day run; the page stores one point per hour and hour 0: 337 points.
const RAIN_ACRES: Readonly<Record<Rain, number>> = { light: 30, medium: 80, heavy: 160, extreme: 260 };
const STORM_FACTOR: Readonly<Record<number, number>> = { 1: 0.5, 2: 0.8, 3: 1, 4: 1.15 };
const WATER_FACTOR: Readonly<Record<Water, number>> = { low: 0.55, medium: 1, high: 1.5 };
const PERIOD_FACTOR: Readonly<Record<Period, number>> = { past: 1, present: 1.25 };
// The three gauges' depth before any rain, in metres (the captured streams' baselineGaugeReadings).
const GAUGE_BASE_M = [1.6667, 1.6667, 3] as const;
const FEET_PER_METRE = 3.281;
const round = (v: number, places: number): number => {
  const k = 10 ** places;
  const r = Math.round(v * k) / k;
  return r === 0 ? 0 : r;
};

// A smooth rise to a peak half a day after the storm ends, then a slow fall: plausible shapes, not the model's numbers.
function seriesOf(s: Setup): TimeCourseSeries {
  const leveed = (s.levees ?? []).length > 0;
  const raw = RAIN_ACRES[s.rain] * STORM_FACTOR[s.storm]! * WATER_FACTOR[s.water] * PERIOD_FACTOR[s.period];
  // A levee holds back part of a heavy storm's flood and almost none of an extreme one's.
  const peak = Math.max(0, raw - 20) * (leveed ? (s.rain === "extreme" ? 0.95 : 0.6) : 1);
  const top = s.storm * 24 + 12;
  const shape = (h: number, fall: number): number => {
    if (h <= top) {
      const x = h / top;
      return x * x * (3 - 2 * x);
    }
    return Math.exp(-(h - top) / fall);
  };
  const area: number[] = [];
  const gauges: number[][] = [[], [], []];
  const rise = Math.min(9, 1.2 + raw / 40);
  // With a levee the water that stays in the channel shows at the gauge downstream of it.
  const reach = [0.8, 1, leveed ? 1.5 : 1.3];
  for (let h = 0; h <= HOURS; h++) {
    area.push(peak * shape(h, 60));
    for (let g = 0; g < 3; g++) gauges[g]!.push(GAUGE_BASE_M[g]! * FEET_PER_METRE + rise * reach[g]! * shape(h, 40));
  }
  return { points: HOURS + 1, holes: 0, nonFinite: 0, area, gauges };
}

const startData = (s: Setup): unknown => ({
  rainIntensity: s.rain,
  stormDuration: s.storm,
  startingWaterLevel: s.water,
  simulationLength: 14,
  presetName: s.period,
  activeTimePeriod: s.period,
  levees: (s.levees ?? []).map((l) => ({ segmentIndex: l.segmentIndex, x: l.x, y: l.y, leveeHeight: 1 })),
});

const endData = (s: Setup, series: TimeCourseSeries): unknown => ({
  reason: "ByItself",
  outcome: {
    presetName: s.period,
    activeTimePeriod: s.period,
    timeInDays: 14,
    timeInHours: HOURS,
    floodAreaAcres: round(series.area[HOURS]!, 2),
    baselineGaugeReadings: GAUGE_BASE_M.map((riverDepth, gaugeIndex) => ({ gaugeIndex, riverDepth })),
    finalGaugeReadings: series.gauges.map((g, gaugeIndex) => ({ gaugeIndex, riverDepth: round(g[HOURS]! / FEET_PER_METRE, 4) })),
    leveeWaterLevels: (s.levees ?? []).map((l) => ({ segmentIndex: l.segmentIndex, x: l.x, y: l.y, baselineWaterDepth: 0, finalWaterDepth: s.rain === "extreme" ? 0.42 : 0 })),
  },
});

// A run restarted after `hours`: the simulation logs an end with the reason, then the restart.
const cutData = (s: Setup, hours: number): unknown => ({
  reason: "SimulationRestarted",
  outcome: { presetName: s.period, activeTimePeriod: s.period, timeInDays: hours / 24, timeInHours: hours, floodAreaAcres: 0 },
});

// ---- The builder ---------------------------------------------------------------------------------------------------

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const DAY = 24 * 60 * MINUTE;
// 2026-11-30, 15:12 UTC: the first visit.
const FIRST_VISIT = Date.UTC(2026, 10, 30, 15, 12, 0);

interface Run {
  // The run's number in the record (1-based, in order of completion), as citations number it.
  readonly run: number;
  readonly startedSeq: number;
  readonly endedSeq: number;
}

const wordsOf = (statementId: string): string => {
  const row = FLOOD_STATEMENTS.find((s) => s.id === statementId);
  if (row === undefined) throw new Error(`demo record: no flood statement ${statementId}`);
  return row.words;
};

function build(): EvidenceEntry[] {
  const store = createMemoryStore([], DEMO_SIM);
  let clock = FIRST_VISIT;
  let record!: EvidenceRecord;
  let completed = 0;

  const wait = (ms: number): void => {
    clock += ms;
  };
  // One page load: a new record over the same store (so a new `session` entry, as a reload writes), then the page.
  const visit = (n: number, at: number, page: string, activity: string): void => {
    clock = at;
    record = createRecord({ store, now: () => clock, sessionId: `sample-visit-${n}`, runLifecycle: floodRunLifecycle });
    wait(2 * SECOND);
    record.setRung(page);
    wait(SECOND);
    // The page shows its activity's question.
    record.append({ kind: "question-set", source: "activity", activity, text: null });
  };
  const event = (after: number, name: string, data?: unknown): EvidenceEntry => {
    wait(after);
    const e = record.appendStreamEvent({ name, data, at: clock } as StreamEvent);
    if (e === null) throw new Error(`demo record: ${name} was held`);
    return e;
  };
  const append = (after: number, draft: EvidenceDraft): EvidenceEntry => {
    wait(after);
    return record.append(draft);
  };
  const must = <T>(x: T | null, what: string): T => {
    if (x === null) throw new Error(`demo record: ${what} could not be planned`);
    return x;
  };

  // A run to its natural end, with the series the page reads at the end, then Restart.
  const run = (after: number, s: Setup, during?: (started: EvidenceEntry) => void): Run => {
    const started = event(after, "SimulationStarted", startData(s));
    during?.(started);
    const series = seriesOf(s);
    const ended = event(75 * SECOND, "SimulationEnded", endData(s, series));
    record.append(timeCourseDraft(ended.seq, series));
    completed++;
    return { run: completed, startedSeq: started.seq, endedSeq: ended.seq };
  };
  const restart = (after: number): void => void event(after, "SimulationRestarted");
  const save = (after: number, r: Run): string => {
    const id = must(itemOf(record.entries(), r.startedSeq), `the saved item of run ${r.run}`);
    append(after, { kind: "saved", item: id.item, itemKind: "run", sessionId: id.sessionId, startedSeq: id.startedSeq, pausedSeq: null, page: id.page, pieces: ["picture", "state", "replay"], reproducible: true, reason: null });
    return id.item;
  };
  const latestVersion = (claim: string): number => {
    let seq = 0;
    for (const e of record.entries()) if (e.kind === "thinking" && e.claim === claim) seq = e.seq;
    return seq;
  };
  const attach = (after: number, claim: string, item: string, stance: "supports" | "against"): void => {
    append(after, { kind: "attachment", op: "attach", item, stance, thinkingSeq: latestVersion(claim) });
  };
  // A statement put to the student by the activity: the support, then the posing that names it.
  const pose = (after: number, statementId: string, intent: "compare" | "rival", decisionKey: string): Extract<EvidenceEntry, { kind: "statement" }> => {
    const support = append(after, { kind: "support", intent, target: statementId as never, ladderRung: 6, source: "rules", presenter: "activity", decisionKey });
    return record.append({ kind: "statement", statementId, presenter: "activity", words: wordsOf(statementId), response: null, supportSeq: support.seq }) as Extract<EvidenceEntry, { kind: "statement" }>;
  };
  const answer = (after: number, posing: EvidenceEntry & { statementId: string; supportSeq: number | null }, response: "agree" | "disagree", runs: readonly [Run, ...Run[]]): EvidenceEntry => {
    const [first, ...rest] = runs;
    return append(after, {
      kind: "statement",
      statementId: posing.statementId,
      posedSeq: posing.seq,
      response,
      evidence: [{ kind: "run", run: first.run }, ...rest.map((r) => ({ kind: "run" as const, run: r.run }))],
      prediction: null,
      assistance: "prompted-content",
      supportSeq: posing.supportSeq,
    });
  };
  const reason = (after: number, stance: EvidenceEntry, question: string, text: string): void => {
    append(after, { kind: "rationale", stanceSeq: stance.seq, question, text, version: 1, previousSeq: null, assistance: "prompted-neutral", supportSeq: null });
  };
  const lastSeqOf = (kind: EvidenceEntry["kind"]): number => {
    let seq = 0;
    for (const e of record.entries()) if (e.kind === kind) seq = e.seq;
    return seq;
  };

  // ---- Visit 1: a1p7. Several things changed at once; no words. ----------------------------------------------------
  visit(1, FIRST_VISIT, "a1p7", "a1");
  event(14 * SECOND, "MapLayerChanged", { value: "topo" });
  event(9 * SECOND, "RainIntensityUpdated", { value: "Med" });
  event(4 * SECOND, "StormDurationUpdated", { value: "Medium" });
  run(6 * SECOND, { rain: "medium", storm: 2, water: "medium", period: "past" });
  restart(11 * SECOND);
  event(5 * SECOND, "RainIntensityUpdated", { value: "Heavy" });
  event(3 * SECOND, "StormDurationUpdated", { value: "Long" });
  run(5 * SECOND, { rain: "heavy", storm: 3, water: "medium", period: "past" });
  restart(8 * SECOND);
  event(6 * SECOND, "RainIntensityUpdated", { value: "Light" });
  event(3 * SECOND, "StormDurationUpdated", { value: "Short" });
  // Started, then restarted two days in: the record's own `abandoned` entry follows.
  const light: Setup = { rain: "light", storm: 1, water: "medium", period: "past" };
  event(4 * SECOND, "SimulationStarted", startData(light));
  event(12 * SECOND, "SimulationEnded", cutData(light, 48));
  restart(0);
  run(7 * SECOND, light);
  restart(15 * SECOND);

  // ---- Visit 2: a2p1. One setting at a time; the graph; a statement answered after running. -----------------------
  visit(2, FIRST_VISIT + 2 * DAY + 9 * MINUTE, "a2p1", "a2");
  event(12 * SECOND, "RainIntensityUpdated", { value: "Light" });
  event(4 * SECOND, "StormDurationUpdated", { value: "Medium" });
  run(5 * SECOND, { rain: "light", storm: 2, water: "medium", period: "past" });
  restart(9 * SECOND);
  // Only the rain changes.
  event(6 * SECOND, "RainIntensityUpdated", { value: "Heavy" });
  run(5 * SECOND, { rain: "heavy", storm: 2, water: "medium", period: "past" }, () => {
    event(20 * SECOND, "SidePanelTabChanged", { value: "graph" });
  });
  event(8 * SECOND, "TimeSliderChanged", { day: 3 });
  event(5 * SECOND, "TimeSliderChanged", { day: 8 });
  restart(10 * SECOND);
  // Only the storm length changes.
  event(5 * SECOND, "StormDurationUpdated", { value: "Long" });
  const longStorm = run(5 * SECOND, { rain: "heavy", storm: 3, water: "medium", period: "past" });
  event(9 * SECOND, "TimeSliderChanged", { day: 6 });
  const keepsGoing = pose(20 * SECOND, "ST-F-032", "compare", `R-card:${lastSeqOf("time-course")}`);
  const agreed = answer(48 * SECOND, keepsGoing, "agree", [longStorm]);
  reason(35 * SECOND, agreed, "Why?", "The rain was over on day 3 but the blue flood part of the graph stayed up until about day 8.");
  restart(20 * SECOND);

  // ---- Visit 3: a2p6. Saved runs, a statement of their own with evidence, a set-up repeated. -----------------------
  visit(3, FIRST_VISIT + 4 * DAY - 21 * MINUTE, "a2p6", "a2");
  event(10 * SECOND, "RainIntensityUpdated", { value: "Heavy" });
  event(4 * SECOND, "StormDurationUpdated", { value: "Medium" });
  event(5 * SECOND, "StartingWaterLevelUpdated", { value: "Low" });
  const dryGround = run(6 * SECOND, { rain: "heavy", storm: 2, water: "low", period: "past" }, () => {
    event(25 * SECOND, "SidePanelTabChanged", { value: "gauge1" });
  });
  const savedDry = save(12 * SECOND, dryGround);
  restart(8 * SECOND);
  // Only the starting water level changes.
  event(6 * SECOND, "StartingWaterLevelUpdated", { value: "High" });
  const wetGround = run(5 * SECOND, { rain: "heavy", storm: 2, water: "high", period: "past" }, () => {
    event(30 * SECOND, "SidePanelTabChanged", { value: "gauge2" });
  });
  const savedWet = save(10 * SECOND, wetGround);
  wait(70 * SECOND);
  record.append(
    must(
      planNewClaim(record.entries(), {
        text: "I think the flood gets a lot bigger when the ground is already full of water before the storm starts.",
        evidence: [{ kind: "run", run: wetGround.run }],
      }),
      "the first statement",
    ),
  );
  attach(15 * SECOND, "claim-1", savedDry, "supports");
  attach(6 * SECOND, "claim-1", savedWet, "supports");
  restart(18 * SECOND);
  // The same set-up again, to see whether it comes out the same.
  run(7 * SECOND, { rain: "heavy", storm: 2, water: "high", period: "past" });
  restart(14 * SECOND);

  // ---- Visit 4: a4p5. The same change under two circumstances; a claim built, attached, tested and reworded. -------
  visit(4, FIRST_VISIT + 7 * DAY + 3 * MINUTE, "a4p5", "a4");
  const levee: Levee = { segmentIndex: 24, x: 0.39, y: 0.45 };
  wait(40 * SECOND);
  record.append(must(planNewClaim(record.entries(), { text: "I think a levee will keep the river water away from the houses next to it.", evidence: [] }), "the second statement"));
  // No evidence yet: marked "Still investigating".
  append(9 * SECOND, must(planStillInvestigating(record.entries(), "claim-2"), "still investigating"));
  event(10 * SECOND, "RainIntensityUpdated", { value: "Heavy" });
  event(4 * SECOND, "StormDurationUpdated", { value: "Long" });
  const heavyOpen = run(6 * SECOND, { rain: "heavy", storm: 3, water: "medium", period: "present" }, () => {
    event(22 * SECOND, "SidePanelTabChanged", { value: "graph" });
  });
  const savedHeavyOpen = save(9 * SECOND, heavyOpen);
  restart(7 * SECOND);
  event(5 * SECOND, "AddRemoveLeveeModeEnabled");
  event(6 * SECOND, "LeveeAdded", { x: levee.x, y: levee.y });
  event(3 * SECOND, "AddRemoveLeveeModeDisabled");
  const heavyLevee = run(5 * SECOND, { rain: "heavy", storm: 3, water: "medium", period: "present", levees: [levee] }, () => {
    event(28 * SECOND, "SidePanelTabChanged", { value: "gauge3" });
  });
  const savedHeavyLevee = save(8 * SECOND, heavyLevee);
  attach(20 * SECOND, "claim-2", savedHeavyOpen, "supports");
  attach(5 * SECOND, "claim-2", savedHeavyLevee, "supports");
  // "Make this a Claim", then onto the question.
  append(12 * SECOND, must(planMakeClaim(record.entries(), "claim-2"), "make a claim"));
  append(8 * SECOND, must(planClaimAttach(record.entries(), "claim-2", QUESTION_TARGET), "attach to the question"));
  append(45 * SECOND, must(planSubQuestion(record.entries(), "Does the levee still work when the rain is extreme?"), "the sub-question"));
  restart(9 * SECOND);
  // The same levee change again, under extreme rain.
  event(4 * SECOND, "AddRemoveLeveeModeEnabled");
  event(5 * SECOND, "LeveeRemoved", { x: levee.x, y: levee.y });
  event(3 * SECOND, "AddRemoveLeveeModeDisabled");
  event(5 * SECOND, "RainIntensityUpdated", { value: "Extreme" });
  run(5 * SECOND, { rain: "extreme", storm: 3, water: "medium", period: "present" });
  restart(8 * SECOND);
  event(4 * SECOND, "AddRemoveLeveeModeEnabled");
  event(5 * SECOND, "LeveeAdded", { x: levee.x, y: levee.y });
  event(3 * SECOND, "AddRemoveLeveeModeDisabled");
  const extremeLevee = run(5 * SECOND, { rain: "extreme", storm: 3, water: "medium", period: "present", levees: [levee] }, () => {
    event(31 * SECOND, "SidePanelTabChanged", { value: "gauge1" });
  });
  const savedExtremeLevee = save(10 * SECOND, extremeLevee);
  attach(25 * SECOND, "claim-2", savedExtremeLevee, "against");
  // The claim reworded after the new runs; its three attachments are kept with the new wording.
  const before = latestVersion("claim-2");
  const reworded = append(
    80 * SECOND,
    must(
      planClaimEdit(record.entries(), "claim-2", {
        text: "A levee keeps the water off the houses in heavy rain, but in extreme rain the river still goes over the top of it.",
        evidence: [],
      }),
      "the reworded claim",
    ),
  );
  for (const a of attachmentsOf(record.entries(), before)) record.append({ kind: "attachment", op: "keep", item: a.item, stance: a.stance, thinkingSeq: reworded.seq });
  append(14 * SECOND, must(planClaimAttach(record.entries(), "claim-2", "subq-1"), "attach to the sub-question"));
  // The counterclaim card: a disagree citing two runs, with a reason, and the support taken up.
  const onlyHelps = pose(50 * SECOND, "ST-F-020", "rival", `R-prove:${lastSeqOf("time-course")}:ST-F-020`);
  const disagreed = answer(65 * SECOND, onlyHelps, "disagree", [heavyOpen, heavyLevee]);
  reason(0, disagreed, "Your reason", "With the levee the gauge farther down the river went higher than without it, so the water just went somewhere else.");
  record.append({ kind: "uptake", supportSeq: onlyHelps.supportSeq!, outcome: "taken" });
  restart(30 * SECOND);

  return [...record.entries()];
}

// The sample record: the entries exactly as storage would hold them (plain JSON values; a fresh copy on every call).
export function demoRecord(): EvidenceEntry[] {
  return JSON.parse(JSON.stringify(build())) as EvidenceEntry[];
}
