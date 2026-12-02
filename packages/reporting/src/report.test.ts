// A report from records of two simulations (plan 010 unit C3; goal two's
// metric "a test builds one report from a wildfire and a flood record and lists
// both under one learner in time order").
//
// The wildfire record is the fixture fixtures/wildfire-model/evidence-statement.jsonl,
// read with this package's own JSONL reader. Flood's fixtures are simulation
// LOG STREAMS, not records, so the flood record is built here from
// fixtures/flooding-model/runs-start-end.jsonl the way the record appends a
// stream (apps/activity/src/evidence/record.ts, settleStreamEvent): a session
// entry naming `sim: "flooding-model"`, a rung entry for page a2p1, then each
// stream event as a `student-event` (actor student, causeSeq null, unaided),
// seqs from 1 with no gap, `at` = the event's own arrival stamp. That stream
// yields no `abandoned` entry (apps/activity/src/sims/flooding-model/run-lifecycle.test.ts,
// "start, natural end"), so none is added.
//
// No extractor exists yet (unit C4) and no rule (C5): the items and ratings
// below are made by hand and say nothing about what C4 or C5 will produce.
import { readFileSync } from "node:fs";
import type { EvidenceEntry, StreamEvent } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import {
  MixedRuleSetsError,
  assembleReport,
  groupIntoPackets,
  indicatorsOf,
  learnerSection,
  oneRuleSet,
  parseRecordJsonl,
  profileOf,
  readRecord,
  traceRating,
  type EvidenceItem,
  type Rating,
  type RecordRead,
  type SessionMap,
} from "./index";

const FIX = new URL("../../../fixtures/", import.meta.url);
const text = (path: string): string => readFileSync(new URL(path, FIX), "utf8");

const WILDFIRE_SESSION = "fixture-evidence-statement";
const FLOOD_SESSION = "fixture-flood-runs-start-end";
const SESSIONS: SessionMap = { [WILDFIRE_SESSION]: "learner-1", [FLOOD_SESSION]: "learner-1" };

function floodRecordFromStream(stream: readonly StreamEvent[], sessionId: string, page: string): EvidenceEntry[] {
  const first = stream[0]!.at;
  const entries: EvidenceEntry[] = [
    { seq: 1, at: first - 2, rung: null, kind: "session", sessionId, persisted: false, sim: "flooding-model" },
    { seq: 2, at: first - 1, rung: page, kind: "rung", enteredRung: page },
  ];
  for (const e of stream) {
    entries.push({
      seq: entries.length + 1,
      at: e.at,
      rung: page,
      kind: "student-event",
      name: e.name,
      data: e.data,
      actor: "student",
      causeSeq: null,
      assistance: "unaided",
      supportSeq: null,
    });
  }
  return entries;
}

const wildfireEntries = parseRecordJsonl(text("wildfire-model/evidence-statement.jsonl"));
const floodStream = text("flooding-model/runs-start-end.jsonl")
  .split("\n")
  .filter((l) => l.trim() !== "")
  .map((l) => JSON.parse(l) as StreamEvent);
const floodEntries = floodRecordFromStream(floodStream, FLOOD_SESSION, "a2p1");

const WILDFIRE = { sim: "wildfire-model", page: "a2p5" } as const;
const FLOOD = { sim: "flooding-model", page: "a2p1" } as const;

// Passed in flood-then-wildfire order on purpose: the report orders by time.
const records: RecordRead[] = [
  readRecord(floodEntries, FLOOD_SESSION, FLOOD, SESSIONS),
  readRecord(wildfireEntries, WILDFIRE_SESSION, WILDFIRE, SESSIONS),
];

const seqOf = (entries: readonly EvidenceEntry[], pred: (e: EvidenceEntry) => boolean): number => entries.find(pred)!.seq;
const atOf = (entries: readonly EvidenceEntry[], seq: number): number => entries[seq - 1]!.at;

const wfWonder = seqOf(wildfireEntries, (e) => e.kind === "statement" && e.response === "wonder");
const wfEnded = seqOf(wildfireEntries, (e) => e.kind === "student-event" && e.name === "SimulationEnded");
const wfStarted = seqOf(wildfireEntries, (e) => e.kind === "student-event" && e.name === "SimulationStarted");
const wfAgree = seqOf(wildfireEntries, (e) => e.kind === "statement" && e.response === "agree");
const flStarted = seqOf(floodEntries, (e) => e.kind === "student-event" && e.name === "SimulationStarted");
const flEnded = seqOf(floodEntries, (e) => e.kind === "student-event" && e.name === "SimulationEnded");
const flRain = seqOf(floodEntries, (e) => e.kind === "student-event" && e.name === "RainIntensityUpdated");

const learner = { id: "learner-1" };
const items: EvidenceItem[] = [
  {
    id: "wf-1",
    learner,
    activity: WILDFIRE,
    sessionId: WILDFIRE_SESSION,
    seqs: [wfWonder, wfEnded, wfAgree],
    kind: "E9",
    descriptor: "tested-statement-before-answering",
    assistance: "prompted-content",
    at: atOf(wildfireEntries, wfAgree),
    bearsOn: [{ framework: "critical-thinking", indicator: "1.3" }],
    claim: { statementId: "ST-TEST-1", claimKind: "effect", bearsOnClaim: true },
  },
  {
    id: "wf-2",
    learner,
    activity: WILDFIRE,
    sessionId: WILDFIRE_SESSION,
    seqs: [wfStarted, wfEnded],
    kind: "E1",
    descriptor: "ran-sparks-in-two-zones",
    assistance: "unaided",
    at: atOf(wildfireEntries, wfEnded),
    bearsOn: [
      { framework: "critical-thinking", indicator: "1.2" },
      { framework: "systems-reasoning", indicator: "S1" },
    ],
  },
  {
    id: "fl-1",
    learner,
    activity: FLOOD,
    sessionId: FLOOD_SESSION,
    seqs: [flRain, flStarted, flEnded],
    kind: "E1",
    descriptor: "ran-a-storm-to-its-end",
    assistance: "unaided",
    at: atOf(floodEntries, flEnded),
    bearsOn: [
      { framework: "critical-thinking", indicator: "1.2" },
      { framework: "systems-reasoning", indicator: "S1" },
    ],
  },
];

const RS1 = { id: "test-rules", version: 1 } as const;
const ratings: Rating[] = [
  { learner, scope: { kind: "activity", activity: WILDFIRE }, framework: "critical-thinking", indicator: "1.3", state: "level", level: "Analyzing", basis: ["wf-1"], rule: "test-1.3", ruleSet: RS1 },
  { learner, scope: { kind: "activity", activity: WILDFIRE }, framework: "critical-thinking", indicator: "1.2", state: "level", level: "Exploring", basis: ["wf-2"], rule: "test-1.2", ruleSet: RS1 },
  { learner, scope: { kind: "activity", activity: FLOOD }, framework: "critical-thinking", indicator: "1.2", state: "not-enough-evidence", basis: ["fl-1"], rule: "test-1.2-few", ruleSet: RS1 },
  { learner, scope: { kind: "activity", activity: FLOOD }, framework: "critical-thinking", indicator: "3.1", state: "no-opportunity", basis: [], rule: "test-3.1-none", ruleSet: RS1 },
  { learner, scope: { kind: "activity", activity: FLOOD }, framework: "systems-reasoning", indicator: "S6", state: "no-opportunity", basis: [], rule: "test-s6-none", ruleSet: RS1 },
  { learner, scope: { kind: "simulation", sim: "wildfire-model" }, framework: "critical-thinking", indicator: "1.2", state: "level", level: "Exploring", basis: ["wf-2"], rule: "test-1.2", ruleSet: RS1 },
];

describe("reading the two records", () => {
  it("the wildfire fixture and the flood record are read, each with its simulation and the one learner", () => {
    expect(records.map((r) => [r.sessionId, r.activity.sim, r.learner.id])).toEqual([
      [FLOOD_SESSION, "flooding-model", "learner-1"],
      [WILDFIRE_SESSION, "wildfire-model", "learner-1"],
    ]);
    // The wildfire record is earlier than the flood one.
    expect(records[1]!.to).toBeLessThan(records[0]!.from);
  });

  it("a record is refused for a session the map does not name, a different simulation, or a page it never visits", () => {
    expect(() => readRecord(floodEntries, FLOOD_SESSION, FLOOD, {})).toThrow(/no learner/);
    expect(() => readRecord(floodEntries, FLOOD_SESSION, { sim: "wildfire-model", page: "a2p1" }, SESSIONS)).toThrow(/simulation "flooding-model"/);
    expect(() => readRecord(wildfireEntries, WILDFIRE_SESSION, { sim: "wildfire-model", page: "a2p4" }, SESSIONS)).toThrow(/no entry on page/);
    expect(() => readRecord(wildfireEntries, "another-session", WILDFIRE, SESSIONS)).toThrow(/no session entry/);
  });
});

describe("a report from a wildfire and a flood record", () => {
  const report = assembleReport({ records, items, ratings });

  it("lists both activities under one learner, in time order", () => {
    expect(report.learners.map((l) => l.learner.id)).toEqual(["learner-1"]);
    const l = learnerSection(report, "learner-1")!;
    expect(l.activities.map((a) => a.activity)).toEqual([WILDFIRE, FLOOD]);
    expect(l.activities[0]!.to).toBeLessThan(l.activities[1]!.from);
    expect(l.activities.map((a) => a.sessionIds)).toEqual([[WILDFIRE_SESSION], [FLOOD_SESSION]]);
  });

  it("is read per activity: every indicator of both frameworks, with items and ratings", () => {
    const [wf, fl] = learnerSection(report, "learner-1")!.activities;
    expect(wf!.indicators).toHaveLength(15);
    expect(indicatorsOf(wf!, "critical-thinking")).toHaveLength(9);
    const at = (s: typeof wf, f: string, i: string) => s!.indicators.find((x) => x.indicator.framework === f && x.indicator.indicator === i)!;
    expect(at(wf, "critical-thinking", "1.3")).toMatchObject({ itemIds: ["wf-1"], rating: { state: "level", level: "Analyzing" } });
    expect(at(wf, "critical-thinking", "1.2")).toMatchObject({ itemIds: ["wf-2"], rating: { level: "Exploring" } });
    expect(at(fl, "critical-thinking", "1.2")).toMatchObject({ itemIds: ["fl-1"], rating: { state: "not-enough-evidence" } });
    expect(at(fl, "critical-thinking", "3.1")).toMatchObject({ itemIds: [], rating: { state: "no-opportunity" } });
    expect(at(fl, "critical-thinking", "4.1")).toEqual({ indicator: { framework: "critical-thinking", indicator: "4.1" }, itemIds: [], rating: null });
  });

  it("shows the systems profile beside the levels, never with a level", () => {
    const [wf, fl] = learnerSection(report, "learner-1")!.activities;
    const p = profileOf(fl!);
    expect(p.map((x) => x.indicator.indicator)).toEqual(["S1", "S2", "S3", "S4", "S5", "S6"]);
    expect(p.find((x) => x.indicator.indicator === "S1")!.itemIds).toEqual(["fl-1"]);
    expect(p.find((x) => x.indicator.indicator === "S6")!.rating).toMatchObject({ state: "no-opportunity" });
    expect(profileOf(wf!).find((x) => x.indicator.indicator === "S1")!.itemIds).toEqual(["wf-2"]);
    for (const x of [...p, ...profileOf(wf!)]) expect(x.rating === null || !("level" in x.rating)).toBe(true);
  });

  it("is read per simulation: one section each, in time order, with simulation-wide ratings", () => {
    const l = learnerSection(report, "learner-1")!;
    expect(l.simulations.map((s) => [s.sim, s.activities])).toEqual([
      ["wildfire-model", [WILDFIRE]],
      ["flooding-model", [FLOOD]],
    ]);
    const wfSim = l.simulations[0]!;
    const ct12 = wfSim.indicators.find((x) => x.indicator.indicator === "1.2")!;
    expect(ct12.itemIds).toEqual(["wf-2"]);
    expect(ct12.rating).toMatchObject({ scope: { kind: "simulation", sim: "wildfire-model" }, level: "Exploring" });
    // A per-activity rating is not shown as a simulation's, nor the other way round.
    expect(wfSim.indicators.find((x) => x.indicator.indicator === "1.3")!.rating).toBeNull();
    expect(l.simulations[1]!.indicators.find((x) => x.indicator.indicator === "3.1")!.rating).toBeNull();
  });

  it("traces every rating to items and every item to sequence numbers its record holds", () => {
    const bySession = new Map(records.map((r) => [r.sessionId, r.entries]));
    for (const r of ratings) {
      for (const t of traceRating(report, r)) {
        const entries = bySession.get(t.sessionId)!;
        for (const s of t.seqs) expect(entries[s - 1]!.seq).toBe(s);
      }
    }
    expect(traceRating(report, ratings[0]!)).toEqual([{ itemId: "wf-1", sessionId: WILDFIRE_SESSION, seqs: [4, 10, 11] }]);
    expect(report.ruleSet).toEqual(RS1);
    expect(report.frameworks).toEqual(["critical-thinking", "systems-reasoning"]);
  });

  it("is the same whatever order records, items and ratings are given in", () => {
    const again = assembleReport({ records: [...records].reverse(), items: [...items].reverse(), ratings: [...ratings].reverse() });
    expect(JSON.stringify(again)).toBe(JSON.stringify(report));
  });
});

describe("one rule set per timeline", () => {
  const v2 = { id: "test-rules", version: 2 } as const;
  const mixed: Rating[] = [...ratings, { ...ratings[3]!, scope: { kind: "activity", activity: WILDFIRE }, ruleSet: v2 } as Rating];

  it("two versions of a rule set are refused on one timeline", () => {
    expect(oneRuleSet(mixed)).toEqual({ ok: false, found: [RS1, v2] });
    expect(() => assembleReport({ records, items, ratings: mixed })).toThrow(MixedRuleSetsError);
    expect(() => assembleReport({ records, items, ratings: mixed })).toThrow(/test-rules@1, test-rules@2/);
  });

  it("two different rule sets at the same version are refused too; one rule set, or none, is accepted", () => {
    const other = [...ratings.slice(0, 1), { ...ratings[1]!, ruleSet: { id: "other-rules", version: 1 } } as Rating];
    expect(oneRuleSet(other).ok).toBe(false);
    expect(oneRuleSet(ratings)).toEqual({ ok: true, ruleSet: RS1 });
    expect(oneRuleSet([])).toEqual({ ok: true, ruleSet: null });
    expect(assembleReport({ records, items, ratings: [] }).ruleSet).toBeNull();
  });
});

describe("what assembly refuses (traceability)", () => {
  it("an item resting on a sequence number its record does not hold", () => {
    const bad = { ...items[2]!, seqs: [floodEntries.length + 1] } as EvidenceItem;
    expect(() => assembleReport({ records, items: [bad], ratings: [] })).toThrow(/holds no entry with seq/);
  });

  it("an item whose record was not given, or whose activity differs from its record's", () => {
    expect(() => assembleReport({ records: records.slice(0, 1), items, ratings: [] })).toThrow(/no record "fixture-evidence-statement"/);
    const moved = { ...items[2]!, activity: WILDFIRE } as EvidenceItem;
    expect(() => assembleReport({ records, items: [moved], ratings: [] })).toThrow(/activity differs/);
  });

  it("a rating resting on an item it cannot trace, outside its scope, or not bearing on its indicator", () => {
    const r0 = ratings[0]!;
    expect(() => assembleReport({ records, items, ratings: [{ ...r0, basis: ["nope"] } as Rating] })).toThrow(/not given/);
    expect(() => assembleReport({ records, items, ratings: [{ ...r0, basis: ["fl-1"] } as Rating] })).toThrow(/outside its scope/);
    expect(() => assembleReport({ records, items, ratings: [{ ...r0, basis: ["wf-2"] } as Rating] })).toThrow(/does not bear on that indicator/);
    expect(() => assembleReport({ records, items, ratings: [r0, r0] })).toThrow(/rated twice/);
  });
});

describe("packets", () => {
  it("group items per learner, activity and indicator, and per simulation", () => {
    const byActivity = groupIntoPackets([...items].reverse(), "activity");
    expect(byActivity.map((p) => [p.scope.kind === "activity" ? p.scope.activity.sim : "", `${p.indicator.framework}/${p.indicator.indicator}`, p.items.map((i) => i.id)])).toEqual([
      ["wildfire-model", "critical-thinking/1.2", ["wf-2"]],
      ["wildfire-model", "critical-thinking/1.3", ["wf-1"]],
      ["wildfire-model", "systems-reasoning/S1", ["wf-2"]],
      ["flooding-model", "critical-thinking/1.2", ["fl-1"]],
      ["flooding-model", "systems-reasoning/S1", ["fl-1"]],
    ]);
    const bySim = groupIntoPackets(items, "simulation");
    expect(bySim.map((p) => p.scope)).toEqual([
      { kind: "simulation", sim: "wildfire-model" },
      { kind: "simulation", sim: "wildfire-model" },
      { kind: "simulation", sim: "wildfire-model" },
      { kind: "simulation", sim: "flooding-model" },
      { kind: "simulation", sim: "flooding-model" },
    ]);
  });
});
