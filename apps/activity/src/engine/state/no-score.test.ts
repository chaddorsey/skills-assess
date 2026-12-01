import { readFileSync } from "node:fs";
import type { EvidenceEntry, LearnerState, StatementRow } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import {
  DEFAULT_ZONE,
  FIXTURE_NAMES,
  RESULTS,
  RUNG_1,
  RUNG_3,
  SPARK_A,
  SPARK_B,
  STATE_FIXTURE_NAMES,
  Session,
  startPayload,
} from "../../../../../fixtures/wildfire-model/engine/generate";
import { loadFixture } from "../../../../../fixtures/wildfire-model/engine/load";
import { parseJsonl } from "../../evidence/export";
import { deriveFacts } from "../facts/index";
import { deriveState, mergeAcrossPages } from "./index";

// "No field of the state is a score or an average" (plan Unit E5), asserted
// over what the fold actually produces. NUMERIC_FIELDS is maintained BY HAND:
// every numeric field path of a LearnerState, with its meaning. The test walks
// the state of all eight engine fixtures, plus three synthetic records that
// reach fields no fixture reaches, and fails
//  - if any numeric value sits at a path the table does not list (a new
//    number must be added here, with its meaning, by a person who has decided
//    it is not a score, level, percentage or average), and
//  - if a listed path is never reached (the table must not go stale).
// Paths: object keys joined by ".", an array element as "[]"; "*" in the
// table matches one key (a phase, a dimension, a warrant kind, a target).
// The same is asserted for a CarriedState (mergeAcrossPages), whose numeric
// fields are LearnerState fields under other prefixes.

const VERSION_FIELDS = (p: string): [string, string][] => [
  [`${p}.seq`, "seq of the thinking entry holding this version"],
  [`${p}.version`, "the thinking box's version number (counts saves of the box, 1-based)"],
  [`${p}.previousSeq`, "seq of the entry holding the box's previous version"],
  [`${p}.supportSeq`, "seq of the support entry that set the version's assistance stamp"],
  [`${p}.citedRuns[]`, "run number in a filled `run` evidence slot"],
  [`${p}.savedAfterRun`, "run number of the last run completed before the save"],
  [`${p}.between.runsCompleted[]`, "run number of a run completed since the previous version"],
  [`${p}.between.runsAbandoned[]`, "seq of the start of a run cut short since the previous version"],
  [`${p}.between.supports[]`, "seq of a support entry since the previous version"],
  [`${p}.between.elicitationsAnswered[]`, "seq of an answering elicitation entry since the previous version"],
  [`${p}.previousTestedBy.run`, "run number of the run that bore on the previous version"],
  [`${p}.previousTestedBy.endedSeq`, "seq of that run's SimulationEnded"],
];
const BETWEEN_FIELDS = (p: string): [string, string][] => [
  [`${p}.runsCompleted[]`, "run number of a run completed since the current version"],
  [`${p}.runsAbandoned[]`, "seq of the start of a run cut short since the current version"],
  [`${p}.supports[]`, "seq of a support entry since the current version"],
  [`${p}.elicitationsAnswered[]`, "seq of an answering elicitation entry since the current version"],
];
const OBSERVATION_FIELDS = (p: string): [string, string][] => [
  [`${p}.seq`, "seq of the entry that shows the target found or used"],
  [`${p}.supportSeq`, "seq of the support entry that set that entry's assistance stamp"],
];

export const NUMERIC_FIELDS: ReadonlyMap<string, string> = new Map<string, string>([
  ["process.phases.*[].seqs[]", "seq of an entry that shows the observed process fact"],
  ["process.abandonedRuns[]", "seq of the SimulationStarted of a run cut short (not evidence)"],
  ["process.investigation.fairTestRuns[]", "run number of a completed fair test"],
  ["process.investigation.gaps[].seqs[]", "seq of an entry that shows the gap"],
  ["reasoning.dimensions.*.by[].seqs[]", "seq of a thinking entry (frame-*) or a run's SimulationStarted (varied)"],
  ["reasoning.links[].seq", "seq of the thinking entry whose frame links two dimensions"],
  ["reasoning.links[].version", "that box's version number"],
  ["reasoning.warrants.*.seqs[]", "seq of an entry that supplies the warrant"],
  ["reasoning.warrants.converging-evidence.sources[].seqs[]", "seq of an entry that is one converging source"],
  ...VERSION_FIELDS("claim.current"),
  ["claim.latestRelevantRun.run", "run number of the latest run bearing on the current frame"],
  ["claim.latestRelevantRun.endedSeq", "seq of that run's SimulationEnded"],
  ...BETWEEN_FIELDS("claim.sinceCurrent"),
  ...VERSION_FIELDS("claim.history[]"),
  ...OBSERVATION_FIELDS("noticing.*.first"),
  ...OBSERVATION_FIELDS("noticing.*.firstByStudent"),
  ...OBSERVATION_FIELDS("noticing.*.latest"),
  ["noticing.*.highestRungReached", "the highest LADDER rung (0–7) of support given on the target: help given, not a reading of the student"],
  ["noticing.*.lastRungReached", "the LADDER rung (0–7) the latest episode on the target reached"],
  ["help.supports[].supportSeq", "seq of the support entry"],
  ["help.supports[].ladderRung", "the LADDER rung (0–7) the support was realised at"],
  ["help.supports[].uptakeSeq", "seq of the uptake entry that closed it"],
  ["help.elicitations[].askedSeq", "seq of the asking elicitation entry"],
  ["help.elicitations[].answeredSeq", "seq of the answering elicitation entry"],
  ["help.elicitations[].supportSeq", "seq of the support entry that asked"],
  ["evidence[].seq", "seq of the entry described"],
  ["evidence[].supportSeq", "seq of the support entry that set its assistance stamp"],
  ["ideas.*.items[].seq", "seq of the answering statement entry that makes the item"],
]);

// CarriedState prefixes, rewritten to the LearnerState path they repeat.
const CARRIED_AS: [RegExp, string][] = [
  [/^reasoning\.pages\[\]\.reasoning\./, "reasoning."],
  [/^reasoning\.pages\[\]\.claims\[\]\./, "claim.history[]."],
];

function numericPaths(value: unknown, path = "", out = new Set<string>()): Set<string> {
  if (typeof value === "number") out.add(path);
  else if (Array.isArray(value)) for (const v of value) numericPaths(v, `${path}[]`, out);
  else if (value !== null && typeof value === "object") {
    for (const [k, v] of Object.entries(value)) numericPaths(v, path === "" ? k : `${path}.${k}`, out);
  }
  return out;
}

const matches = (pattern: string, path: string) => {
  const p = pattern.split(".");
  const q = path.split(".");
  return p.length === q.length && p.every((seg, i) => seg === q[i] || (seg.startsWith("*") && seg.slice(1) === q[i]!.replace(/^[^[]*/, "")));
};
const rowFor = (path: string) => [...NUMERIC_FIELDS.keys()].find((k) => matches(k, path));

// Records that reach fields the fixtures do not: an abandoned run; an asked
// elicitation tied to a support; a thinking version stamped by a support.
function synthetic(): readonly EvidenceEntry[] {
  const { FLAT_1, MEDIUM } = RESULTS;
  const s = new Session("no-score", RUNG_1);
  s.ev("SimulationStarted", startPayload({ sparks: [SPARK_A, SPARK_B] }));
  s.ev("SimulationRestarted");
  const v1 = s.think("think", 1, null, "", { variable: "drought", outcome: "spread", direction: "increase" });
  s.run({ zones: [DEFAULT_ZONE, ["Plains", "Shrub", "Medium Drought"]], sparks: [SPARK_A, SPARK_B] }, [FLAT_1, MEDIUM]);
  s.ev("SimulationStarted", startPayload({ sparks: [SPARK_A, SPARK_B] }));
  s.ev("SimulationRestarted");
  const ask = s.support("elicit", "thinking-box", 6);
  const q = { kind: "elicitation", questionId: "q1", format: "short-question", question: "Does this change what you think?" } as const;
  s.record.append({ ...q, response: null, assistance: "prompted-neutral", supportSeq: ask.seq });
  s.record.append({ ...q, response: { choice: null, text: "yes" }, assistance: "prompted-neutral", supportSeq: ask.seq });
  s.uptake(ask.seq, "taken");
  s.record.append({
    kind: "thinking",
    box: "think",
    version: 2,
    previousSeq: v1.seq,
    text: "",
    because: "",
    frame: null,
    evidence: [],
    ideaSource: "student",
    assistance: "prompted-content",
    supportSeq: ask.seq,
  });
  // On rung 3: a claim, then a run cut short and a question answered after it.
  s.record.setRung(RUNG_3);
  s.think("think", 1, null, "", null);
  s.ev("SimulationStarted", startPayload({ sparks: [SPARK_A, SPARK_B] }));
  s.ev("SimulationRestarted");
  const q2 = { ...q, questionId: "q2" };
  s.record.append({ ...q2, response: null, assistance: "prompted-neutral", supportSeq: null });
  s.record.append({ ...q2, response: { choice: "a", text: null }, assistance: "prompted-neutral", supportSeq: null });
  return s.entries();
}

// Plan 007: a state derived WITH a statement table has `ideas`. This is T2's
// fixture, read with a one-row test table (the test id stays in test files).
const TEST_TABLE: readonly StatementRow[] = [
  { id: "ST-TEST-1", words: "Test wording.", nodeId: "TEST-NODE-A", nodeKind: "misconception", pages: [RUNG_3], responses: ["agree", "disagree", "wonder"] },
  { id: "ST-TEST-2", words: "Test wording.", nodeId: "TEST-NODE-B", nodeKind: "knowledge", pages: [RUNG_3], responses: ["agree"] },
];
function withIdeas(): LearnerState {
  const entries = parseJsonl(readFileSync(new URL("../../../../../fixtures/wildfire-model/evidence-statement.jsonl", import.meta.url), "utf8"));
  return deriveState(entries, deriveFacts(entries, RUNG_3), RUNG_3, TEST_TABLE);
}

function outputs(): { name: string; state: LearnerState }[] {
  const out = [...FIXTURE_NAMES, ...STATE_FIXTURE_NAMES].map((name) => ({ name, state: loadFixture(name).state }));
  const entries = synthetic();
  out.push({ name: "synthetic", state: deriveState(entries, deriveFacts(entries, RUNG_1), RUNG_1) });
  out.push({ name: "synthetic rung 3", state: deriveState(entries, deriveFacts(entries, RUNG_3), RUNG_3) });
  out.push({ name: "with ideas", state: withIdeas() });
  return out;
}

describe("no field of the learner state is a score, level, percentage or average", () => {
  const all = outputs();

  it("every numeric field of every state is listed, with its meaning", () => {
    const unlisted: string[] = [];
    for (const { name, state } of all) {
      for (const p of numericPaths(state)) if (rowFor(p) === undefined) unlisted.push(`${name}: ${p}`);
    }
    expect(unlisted).toEqual([]);
  });

  it("every listed field is reached by some state (the table is not stale)", () => {
    const reached = new Set(all.flatMap(({ state }) => [...numericPaths(state)].map((p) => rowFor(p))));
    expect([...NUMERIC_FIELDS.keys()].filter((k) => !reached.has(k))).toEqual([]);
  });

  it("no meaning in the table names a score, level, percentage, mean or average", () => {
    for (const meaning of NUMERIC_FIELDS.values()) {
      expect(meaning).toMatch(/^(seq|run number|the thinking box's version|that box's version|the highest LADDER rung|the LADDER rung)/);
      expect(meaning).not.toMatch(/score|percent|average|\bmean\b|proficien|competen/i);
    }
  });

  it("a CarriedState's numeric fields are the same fields", () => {
    const pages = ["never-ran", "fair-test-drought"].map((n) => loadFixture(n).state);
    const entries = synthetic();
    const carried = mergeAcrossPages([
      { ...pages[1]!, rung: "fixture-page-a" },
      { ...pages[0]!, rung: "fixture-page-b" },
      deriveState(entries, deriveFacts(entries, RUNG_3), RUNG_3),
      { ...withIdeas(), rung: "fixture-page-c" },
    ]);
    expect(carried.ideas).toBeDefined();
    const unlisted = [...numericPaths(carried)]
      .map((p) => CARRIED_AS.reduce((x, [re, to]) => x.replace(re, to), p))
      .filter((p) => rowFor(p) === undefined);
    expect(unlisted).toEqual([]);
  });

  it("ideas: the only numbers under `ideas` are seqs, and the state has items to show it", () => {
    const ideas = withIdeas().ideas!;
    expect(Object.keys(ideas)).toEqual(["TEST-NODE-A", "TEST-NODE-B"]);
    const paths = [...numericPaths(ideas)];
    expect(paths.length).toBeGreaterThan(0);
    for (const p of paths) expect(p).toMatch(/^[^.]+\.items\[\]\.seq$/);
  });

  it("the check bites: an added score under `ideas` is caught", () => {
    const st = withIdeas() as unknown as { ideas: Record<string, { items: object[] }> };
    const bad = { ...st, ideas: { ...st.ideas, "TEST-NODE-A": { ...st.ideas["TEST-NODE-A"]!, items: [{ ...st.ideas["TEST-NODE-A"]!.items[0]!, score: 1 }] } } };
    expect([...numericPaths(bad)].filter((p) => rowFor(p) === undefined)).toEqual(["ideas.TEST-NODE-A.items[].score"]);
  });

  it("the check bites: an added score is caught", () => {
    const st = all[0]!.state as unknown as Record<string, unknown>;
    const bad = { ...st, process: { ...(st.process as object), score: 3 } };
    expect([...numericPaths(bad)].filter((p) => rowFor(p) === undefined)).toEqual(["process.score"]);
  });
});
