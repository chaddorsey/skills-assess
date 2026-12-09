// Plan Unit E7: the causal policy. For each of the eight engine fixtures the
// exact ordered decisions; elicitation before any nameGap; row 2 on the
// terrain page; rows 4 and 8 mutually exclusive; no re-firing for the same
// evidence, including after a simulated reload.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { GRAPH_WORTH_SHOWING_ACRES, INTENT_NAMES, type EvidenceEntry } from "@hazbot/contracts";
import {
  DEFAULT_ZONE,
  FIXTURE_NAMES,
  MOUNTAIN_ZONE,
  RESULTS,
  RUNG_1,
  RUNG_3,
  Session,
  SPARK_A,
  SPARK_B,
  STATE_FIXTURE_NAMES,
  type ZoneResult,
} from "../../../../../fixtures/wildfire-model/engine/generate";
import { parseJsonl } from "../../evidence/export";
import { deriveFacts } from "../facts/index";
import { deriveState } from "../state/index";
import { candidates, decide, firedFromRecord, nextLapseAt, policySignals, ROWS, type Decision } from "./causal";
import { WORDS } from "./words";

const DIR = new URL("../../../../../fixtures/wildfire-model/engine/", import.meta.url);
const ALL = [...FIXTURE_NAMES, ...STATE_FIXTURE_NAMES];
const { FLAT_1, FLAT_2, MEDIUM, GRASS_MEDIUM } = RESULTS;
const MEDIUM_ZONE: readonly [string, string, string] = ["Plains", "Shrub", "Medium Drought"];
const FAIR = { zones: [DEFAULT_ZONE, MEDIUM_ZONE], sparks: [SPARK_A, SPARK_B] };
const DEFAULTS = { sparks: [SPARK_A, SPARK_B] };

type Short = [row: number, intent: string, target: string, startRung: number | null];
const short = (ds: readonly Decision[]): Short[] => ds.map((d) => [d.row, d.intent, d.target, d.startRung]);

// Decisions over a record, `later` ms after its last entry (0 = at that moment).
function run(entries: readonly EvidenceEntry[], rung: string, later = 0, fired?: ReadonlySet<string>): Decision[] {
  const facts = deriveFacts(entries, rung);
  const state = deriveState(entries, facts, rung);
  return decide(facts, state, { now: entries.at(-1)!.at + later, signals: policySignals(entries, rung), fired });
}
const fixture = (name: string) => parseJsonl(readFileSync(new URL(`${name}.jsonl`, DIR), "utf8"));

const ask = (s: Session, questionId: string, question: string) =>
  s.record.append({ kind: "elicitation", questionId, format: "statements", question, response: null, assistance: "prompted-neutral", supportSeq: null });
const answer = (s: Session, questionId: string, question: string, choice: string | null, text: string | null = null) =>
  s.record.append({ kind: "elicitation", questionId, format: "statements", question, response: { choice, text }, assistance: "prompted-neutral", supportSeq: null });
const Q2 = WORDS.row2.question.text;
const Q6 = WORDS.row6.question.text;

describe("the table", () => {
  it("has rows 1–8 in order, each with a source", () => {
    expect(ROWS.map((r) => r.row)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    for (const r of ROWS) {
      expect(r.source.length, `row ${r.row}`).toBeGreaterThan(10);
      expect(r.name.length).toBeGreaterThan(10);
    }
  });
  it("each row's source is also a comment above the row in causal.ts", () => {
    const code = readFileSync(new URL("./causal.ts", import.meta.url), "utf8");
    for (const r of ROWS) expect(code).toMatch(new RegExp(`// Source:[^{]*?\\n\\s*row: ${r.row},`));
  });
});

describe("decisions for each engine fixture (exact, ordered: row, intent, target, start rung)", () => {
  const EXPECTED: { [name: string]: Short[] } = {
    // A prediction is already in the box, and nothing has run.
    "never-ran": [],
    // The question was asked and answered in free text: orient toward Setup.
    "ran-defaults": [[2, "notice", "setup-button", 1]],
    "confounded": [[3, "compare", "setup-button", 6]],
    // The student has opened the graph themselves (after Hazbot did), so not row 4; the claim was not returned to.
    "fair-test-drought": [[5, "notice", "thinking-box", 1]],
    // Three default runs and no question yet: the first question outranks the repeat question.
    "repeat-x3": [
      [2, "elicit", "thinking-box", null],
      [6, "elicit", "thinking-box", null],
    ],
    // Fair test, graph in view, claim written after it.
    "explore-then-control": [[7, "affirm", "thinking-box", 7]],
    "predicted-then-ran": [[5, "notice", "thinking-box", 1]],
    "revised-after-run": [[7, "affirm", "thinking-box", 7]],
  };
  it("covers all eight", () => {
    expect(ALL).toHaveLength(8);
    expect(Object.keys(EXPECTED).sort()).toEqual([...ALL].sort());
  });
  for (const name of ALL) {
    it(name, () => {
      const ds = run(fixture(name), RUNG_1, 1_000);
      expect(short(ds)).toEqual(EXPECTED[name]);
      // The same an hour later: nothing here depends on the clock.
      expect(short(run(fixture(name), RUNG_1, 3_600_000))).toEqual(EXPECTED[name]);
      // Deterministic, plain data, valid intents, unique keys of the form row:seq.
      expect(JSON.stringify(run(fixture(name), RUNG_1, 1_000))).toBe(JSON.stringify(ds));
      expect(JSON.parse(JSON.stringify(ds))).toEqual(ds);
      for (const d of ds) {
        expect(INTENT_NAMES).toContain(d.intent);
        expect(d.key).toBe(`${d.row}:${d.triggerSeq}`);
      }
      expect(new Set(ds.map((d) => d.key)).size).toBe(ds.length);
    });
  }
  it("the details of a few", () => {
    const [c] = run(fixture("confounded"), RUNG_1);
    expect(c).toMatchObject({ ceiling: 6, words: { ask: WORDS.row3.compareAsk }, triggerSeq: 14, key: "3:14" });
    const [q] = run(fixture("repeat-x3"), RUNG_1);
    expect(q!.question).toMatchObject({ text: "What were you trying to find out?", questionId: "causal.trying.19" });
    expect(q!.question!.options.map((o) => o.id)).toEqual(["explore", "try", "find-out", "else"]);
    const [a] = run(fixture("revised-after-run"), RUNG_1);
    expect(a).toMatchObject({ words: { tell: WORDS.row7.affirm }, triggerSeq: 18 });
  });
});

describe("elicitation comes before any nameGap", () => {
  it("no fixture's output has a nameGap, at any time, without an answered question in its record", () => {
    for (const name of ALL) {
      for (const later of [0, 1_000, 44_999, 45_000, 3_600_000]) {
        const ds = run(fixture(name), RUNG_1, later);
        const firstGap = ds.findIndex((d) => d.intent === "nameGap");
        const firstElicit = ds.findIndex((d) => d.intent === "elicit");
        // No nameGap precedes an elicit in the list…
        if (firstGap >= 0 && firstElicit >= 0) expect(firstGap).toBeGreaterThan(firstElicit);
        // …and in fact none appears at all: no fixture holds an answer that asks for it.
        expect(firstGap, `${name} +${later}`).toBe(-1);
      }
    }
  });

  it("walking row 2: the question first; nameGap only after the answer 'find-out'", () => {
    const s = new Session("walk", RUNG_1);
    s.sparks([SPARK_A, SPARK_B]);
    s.run(DEFAULTS, [FLAT_1, FLAT_2]);
    const first = run(s.entries(), RUNG_1);
    expect(short(first)).toEqual([[2, "elicit", "thinking-box", null]]);
    const id = first[0]!.question!.questionId;

    ask(s, id, Q2);
    expect(run(s.entries(), RUNG_1, 1_000)).toEqual([]); // waiting for the answer
    expect(nextLapseAt(policySignals(s.entries(), RUNG_1), s.entries().at(-1)!.at)).toBe(s.entries().at(-1)!.at + 45_000);

    const a = answer(s, id, Q2, "find-out");
    const after = run(s.entries(), RUNG_1);
    expect(short(after)).toEqual([[2, "nameGap", "setup-button", 6]]);
    expect(after[0]).toMatchObject({
      ceiling: 7,
      continues: true,
      triggerSeq: a.seq,
      words: { ask: WORDS.row2.nameGapAsk, tell: WORDS.row2.nameGapTell.a2p3 },
    });
    // In the record, the asking entry precedes anything a nameGap could write.
    const asked = s.entries().find((e) => e.kind === "elicitation")!;
    expect(asked.seq).toBeLessThan(after[0]!.triggerSeq);
  });

  it("the other answers: explore / try -> affirm then holdBack; something else -> notice Setup; dismissed -> notice Setup", () => {
    for (const choice of ["explore", "try"]) {
      const s = new Session("walk", RUNG_1);
      s.run(DEFAULTS, [FLAT_1, FLAT_2]);
      ask(s, "q", Q2);
      answer(s, "q", Q2, choice);
      expect(short(run(s.entries(), RUNG_1))).toEqual([[2, "affirm", "burned-region", 7]]);
      const sup = s.record.append({ kind: "support", intent: "affirm", target: "burned-region", ladderRung: 7, source: "rules" });
      const held = run(s.entries(), RUNG_1);
      expect(short(held)).toEqual([[2, "holdBack", "burned-region", null]]);
      expect(held[0]!.triggerSeq).toBe(sup.seq);
    }
    for (const [choice, text] of [[null, "I wanted to see the colours"], [null, null]] as const) {
      const s = new Session("walk", RUNG_1);
      s.run(DEFAULTS, [FLAT_1, FLAT_2]);
      ask(s, "q", Q2);
      answer(s, "q", Q2, choice, text);
      expect(short(run(s.entries(), RUNG_1))).toEqual([[2, "notice", "setup-button", 1]]);
    }
  });

  it("no answer: nothing for 45 s, then notice the Setup button, keyed by the asking entry", () => {
    const s = new Session("walk", RUNG_1);
    s.run(DEFAULTS, [FLAT_1, FLAT_2]);
    const asked = ask(s, "q", Q2);
    expect(run(s.entries(), RUNG_1, 44_999)).toEqual([]);
    const ds = run(s.entries(), RUNG_1, 45_000);
    expect(short(ds)).toEqual([[2, "notice", "setup-button", 1]]);
    expect(ds[0]).toMatchObject({ ceiling: 3, key: `2:${asked.seq}` });
  });

  it("the first question is asked once per page; a second default run does not ask it again", () => {
    const s = new Session("walk", RUNG_1);
    s.run(DEFAULTS, [FLAT_1, FLAT_2]);
    ask(s, "q", Q2);
    answer(s, "q", Q2, "explore");
    s.restart([FLAT_1, FLAT_2]);
    s.run(DEFAULTS, [FLAT_2, FLAT_1]);
    expect(run(s.entries(), RUNG_1)).toEqual([]);
    // The third identical run brings the repeat question (row 6).
    s.restart([FLAT_2, FLAT_1]);
    s.run(DEFAULTS, [FLAT_1, FLAT_1]);
    const third = run(s.entries(), RUNG_1);
    expect(short(third)).toEqual([[6, "elicit", "thinking-box", null]]);
    ask(s, third[0]!.question!.questionId, Q6);
    answer(s, third[0]!.question!.questionId, Q6, "not-sure");
    expect(short(run(s.entries(), RUNG_1))).toEqual([[6, "notice", "setup-button", 1]]);
  });

  it("one question per run: once the first question is out, the repeat question is not also asked about that run", () => {
    const entries = fixture("repeat-x3");
    const s = new Session("x", RUNG_1);
    s.sparks([SPARK_A, SPARK_B]);
    s.run(DEFAULTS, [FLAT_1, FLAT_2]);
    s.restart([FLAT_1, FLAT_2]);
    s.run(DEFAULTS, [FLAT_2, FLAT_1]);
    s.restart([FLAT_2, FLAT_1]);
    s.run(DEFAULTS, [FLAT_1, FLAT_1]);
    expect(short(run(s.entries(), RUNG_1)).map((d) => d[0])).toEqual(short(run(entries, RUNG_1)).map((d) => d[0]));
    ask(s, "q", Q2);
    answer(s, "q", Q2, "explore");
    expect(short(run(s.entries(), RUNG_1))).toEqual([[2, "affirm", "burned-region", 7]]);
  });
});

describe("row 1: a spark placed with the thinking box empty", () => {
  it("is keyed by the first spark; not once the box has a version; not during a run", () => {
    const s = new Session("r1", RUNG_1);
    expect(run(s.entries(), RUNG_1)).toEqual([]);
    s.sparks([SPARK_A]);
    const first = run(s.entries(), RUNG_1);
    expect(short(first)).toEqual([[1, "predict", "thinking-box", 1]]);
    expect(first[0]).toMatchObject({ ceiling: 6, words: { ask: WORDS.row1.ask } });
    s.sparks([SPARK_B]);
    expect(run(s.entries(), RUNG_1)[0]!.key).toBe(first[0]!.key); // the second spark is the same evidence

    const during = new Session("r1b", RUNG_1);
    during.sparks([SPARK_A, SPARK_B]);
    during.ev("SimulationStarted", {});
    expect(run(during.entries(), RUNG_1)).toEqual([]);

    s.think("think", 1, null, "more drought, more fire", null);
    expect(run(s.entries(), RUNG_1)).toEqual([]);
  });
});

describe("row 2 on the terrain page (plan amendment 12)", () => {
  const top = { x: 0.3, y: 0.62, zoneIdx: 0, tpi: [800, 700, 650] };
  const bottom = { x: 0.7, y: 0.21, zoneIdx: 1, tpi: [-700, -650, -500] };
  const preset = "mountainTwoZoneFixedTerrain";

  it("does not fire on a fair run, though its zones are identical and at the starting state", () => {
    const s = new Session("terrain-fair", RUNG_3);
    s.run({ zones: [MOUNTAIN_ZONE, MOUNTAIN_ZONE], sparks: [top, bottom], preset }, [MEDIUM, FLAT_1]);
    const facts = deriveFacts(s.entries(), RUNG_3);
    expect(facts.runs[0]).toMatchObject({ atStartingState: true, zonesDifferOn: [], fairTest: { fair: true } });
    const ds = run(s.entries(), RUNG_3);
    expect(ds.some((d) => d.row === 2)).toBe(false);
    // What does fire: the graph (a large fire, graph never opened).
    expect(short(ds)).toEqual([[4, "notice", "graph-tab", 1]]);
  });

  it("fires on a run at the starting state that is not a fair test, with the terrain page's own words for the gap", () => {
    // Plan 020, WF1 (finding 2): not on the page's intended first run (one spark in each zone, the zones as the page
    // set them), only on a later run that is still not a fair test. Before WF1 this test fired row 2 on the first run.
    const s = new Session("terrain-unfair", RUNG_3);
    s.run({ zones: [MOUNTAIN_ZONE, MOUNTAIN_ZONE], sparks: [SPARK_A, SPARK_B], preset }, [FLAT_1, FLAT_2]);
    expect(run(s.entries(), RUNG_3).some((d) => d.row === 2)).toBe(false);
    s.run({ zones: [MOUNTAIN_ZONE, MOUNTAIN_ZONE], sparks: [SPARK_A, SPARK_B], preset }, [FLAT_1, FLAT_2]);
    expect(short(run(s.entries(), RUNG_3))).toEqual([[2, "elicit", "thinking-box", null]]);
    ask(s, "q", Q2);
    answer(s, "q", Q2, "find-out");
    expect(run(s.entries(), RUNG_3)[0]!.words).toEqual({ ask: WORDS.row2.nameGapAsk, tell: WORDS.row2.nameGapTell.a2p5 });
  });
});

describe("rows 4 and 8 (plan amendments 29, 35, 44)", () => {
  const fairRun = (zone1: number, zone2: number): Decision[] => {
    const s = new Session("sweep", RUNG_1);
    const z = (acres: number): ZoneResult => ({ acres, percent: acres / 1111, rates: [0.01, 0.02, 0.01] });
    s.run(FAIR, [z(zone1), z(zone2)]);
    return run(s.entries(), RUNG_1);
  };

  it("are mutually exclusive across a sweep of burned acres around 6,000, and one of them always applies", () => {
    expect(GRAPH_WORTH_SHOWING_ACRES).toBe(6000);
    const values = [0, 1, 1600, 2300, 5000, 5990, 5999, 5999.99, 6000, 6000.01, 6001, 6010, 7000, 27000, 44000];
    for (const a of values) {
      for (const b of [0, 3000, 5999.99, 6000, 44000]) {
        const rows = fairRun(a, b).map((d) => d.row);
        const four = rows.includes(4);
        const eight = rows.includes(8);
        expect(four && eight, `${a}/${b}`).toBe(false);
        expect(four || eight, `${a}/${b}`).toBe(true);
        expect(four, `${a}/${b}`).toBe(Math.max(a, b) >= 6000);
      }
    }
  });

  it("row 4 names the line of the zone that burned more; zone 1 on a tie; ceiling 6 with the question about the lines", () => {
    expect(fairRun(7000, 9000)[0]).toMatchObject({ row: 4, intent: "notice", target: "graph-tab", startRung: 1, series: "zone2", ceiling: 6, words: { ask: WORDS.row4.ask } });
    expect(fairRun(9000, 7000)[0]).toMatchObject({ series: "zone1" });
    expect(fairRun(9000, 9000)[0]).toMatchObject({ series: "zone1" });
  });

  it("row 8 enters at rung 6 with the plan's words, and is not repeated on the page", () => {
    const s = new Session("small", RUNG_1);
    const small: ZoneResult = { acres: 1600, percent: 1.4, rates: [0.01] };
    s.run(FAIR, [small, small]);
    const ds = run(s.entries(), RUNG_1);
    expect(short(ds)).toEqual([[8, "seekEvidence", "burned-region", 6]]);
    expect(ds[0]).toMatchObject({ ceiling: 6, words: { ask: "Fires can turn out differently each time. Would another run make you surer?" } });
    const sup = s.support("notice", "graph-tab", 1); // unrelated support: no effect
    s.uptake(sup.seq, "timed-out");
    s.record.append({ kind: "support", intent: "seekEvidence", target: "burned-region", ladderRung: 6, source: "rules" });
    s.restart([small, small]);
    s.run(FAIR, [small, small]);
    expect(run(s.entries(), RUNG_1)).toEqual([]);
  });

  it("row 4 does not fire once the student has opened the graph, nor on a run that is not a fair test", () => {
    const s = new Session("opened", RUNG_1);
    s.ev("ChartTabShown");
    s.ev("ChartTabHidden");
    s.run(FAIR, [FLAT_1, MEDIUM]);
    expect(run(s.entries(), RUNG_1)).toEqual([]);
    const c = new Session("conf", RUNG_1);
    c.run({ zones: [DEFAULT_ZONE, ["Plains", "Grass", "Medium Drought"]], sparks: [SPARK_A, SPARK_B] }, [FLAT_1, GRASS_MEDIUM]);
    expect(run(c.entries(), RUNG_1).map((d) => d.row)).toEqual([3]);
  });
});

describe("rows 3, 5 and 7", () => {
  it("row 3: compare, then reason only if the question timed out", () => {
    const s = new Session("r3", RUNG_1);
    s.run({ zones: [DEFAULT_ZONE, ["Plains", "Grass", "Medium Drought"]], sparks: [SPARK_A, SPARK_B] }, [FLAT_1, GRASS_MEDIUM]);
    expect(short(run(s.entries(), RUNG_1))).toEqual([[3, "compare", "setup-button", 6]]);
    const sup = s.record.append({ kind: "support", intent: "compare", target: "setup-button", ladderRung: 6, source: "rules" });
    expect(run(s.entries(), RUNG_1)).toEqual([]); // open
    const up = s.uptake(sup.seq, "timed-out");
    const ds = run(s.entries(), RUNG_1);
    expect(short(ds)).toEqual([[3, "reason", "setup-button", 7]]);
    expect(ds[0]).toMatchObject({ triggerSeq: up.seq, words: { tell: WORDS.row3.reasonTell } });

    const t = new Session("r3b", RUNG_1);
    t.run({ zones: [DEFAULT_ZONE, ["Plains", "Grass", "Medium Drought"]], sparks: [SPARK_A, SPARK_B] }, [FLAT_1, GRASS_MEDIUM]);
    const sup2 = t.record.append({ kind: "support", intent: "compare", target: "setup-button", ladderRung: 6, source: "rules" });
    t.uptake(sup2.seq, "taken");
    expect(run(t.entries(), RUNG_1)).toEqual([]);
  });

  it("row 5 clears when the claim is changed OR kept after the run (plan amendment 19); row 7 follows once the graph was seen", () => {
    const s = new Session("r5", RUNG_1);
    const v1 = s.think("think", 1, null, "more drought, more fire", null);
    s.run(FAIR, [FLAT_1, MEDIUM]);
    s.ev("ChartTabShown");
    expect(short(run(s.entries(), RUNG_1))).toEqual([[5, "notice", "thinking-box", 1]]);
    const kept = s.record.append({ kind: "thinking", box: "think", version: 2, previousSeq: v1.seq, text: "more drought, more fire", because: "", frame: null, evidence: [], ideaSource: "student", kept: true });
    const ds = run(s.entries(), RUNG_1);
    expect(short(ds)).toEqual([[7, "affirm", "thinking-box", 7]]);
    expect(ds[0]!.triggerSeq).toBe(kept.seq);
    // The gap E5 reports is gone too.
    const facts = deriveFacts(s.entries(), RUNG_1);
    const state = deriveState(s.entries(), facts, RUNG_1);
    expect(state.process.investigation!.gaps.map((g) => g.gap)).not.toContain("claim-not-revisited");
    // A kept version is not a revision.
    expect(state.process.phases.arguing.map((o) => o.fact)).not.toContain("claim-revised-after-run");
  });

  it("row 7: affirm, then a page-level holdBack, after which the policy is silent whatever happens", () => {
    const s = new Session("r7", RUNG_1);
    for (const e of fixture("revised-after-run").slice(2)) {
      if (e.kind === "student-event") s.ev(e.name, e.data);
      else if (e.kind === "thinking") s.record.append({ kind: "thinking", box: e.box, version: e.version, previousSeq: e.previousSeq, text: e.text, because: e.because, frame: e.frame, evidence: e.evidence, ideaSource: e.ideaSource });
    }
    expect(short(run(s.entries(), RUNG_1))).toEqual([[7, "affirm", "thinking-box", 7]]);
    const sup = s.record.append({ kind: "support", intent: "affirm", target: "thinking-box", ladderRung: 7, source: "rules" });
    s.uptake(sup.seq, "timed-out");
    // A version saved after the affirmation does not bring the affirmation back.
    s.think("think", 3, 18, "even more sure", null);
    const held = run(s.entries(), RUNG_1);
    expect(short(held)).toEqual([[7, "holdBack", "thinking-box", null]]);
    s.record.append({ kind: "support", intent: "holdBack", target: "thinking-box", ladderRung: 0, source: "rules" });
    expect(run(s.entries(), RUNG_1)).toEqual([]);
    s.restart([FLAT_1, MEDIUM]);
    s.sparks([SPARK_A]);
    s.run(DEFAULTS, [FLAT_1, FLAT_2]);
    expect(run(s.entries(), RUNG_1, 100_000)).toEqual([]);
  });
});

describe("a page the policy does not know", () => {
  it("decides nothing", () => {
    const s = new Session("other", "a2p4");
    s.sparks([SPARK_A, SPARK_B]);
    s.run(DEFAULTS, [FLAT_1, FLAT_2]);
    expect(run(s.entries(), "a2p4")).toEqual([]);
  });
});

describe("a row does not re-fire for the same evidence", () => {
  it("a fired key is left out; new evidence gives a new key", () => {
    const s = new Session("refire", RUNG_1);
    s.run(FAIR, [FLAT_1, MEDIUM]);
    const first = run(s.entries(), RUNG_1);
    expect(short(first)).toEqual([[4, "notice", "graph-tab", 1]]);
    const fired = new Set([first[0]!.key]);
    expect(run(s.entries(), RUNG_1, 0, fired)).toEqual([]);
    expect(run(s.entries(), RUNG_1, 3_600_000, fired)).toEqual([]);
    // Other entries arriving do not make it new.
    s.ev("SpeedChanged", { multiplier: 2 });
    expect(run(s.entries(), RUNG_1, 0, fired)).toEqual([]);
    // A new fair run is new evidence.
    s.restart([FLAT_1, MEDIUM]);
    s.run(FAIR, [FLAT_1, MEDIUM]);
    const second = run(s.entries(), RUNG_1, 0, fired);
    expect(short(second)).toEqual([[4, "notice", "graph-tab", 1]]);
    expect(second[0]!.key).not.toBe(first[0]!.key);
  });

  it("after a simulated reload the fired keys are rebuilt from the record: a support, or a refusal, after the trigger", () => {
    for (const how of ["support", "intent-refused"] as const) {
      const s = new Session("reload", RUNG_1);
      s.run(FAIR, [FLAT_1, MEDIUM]);
      const d = run(s.entries(), RUNG_1)[0]!;
      // Before the engine acted, the record shows nothing for it.
      expect(firedFromRecord(s.entries(), RUNG_1, [d])).toEqual([]);
      if (how === "support") {
        const sup = s.support("notice", "graph-tab", 1);
        s.uptake(sup.seq, "timed-out");
      } else {
        s.record.append({ kind: "intent-refused", intent: "notice", target: "graph-tab", reason: "budget" });
      }
      // The reload: only the stored entries survive.
      const reloaded = parseJsonl(s.entries().map((e) => JSON.stringify(e)).join("\n") + "\n");
      const facts = deriveFacts(reloaded, RUNG_1);
      const state = deriveState(reloaded, facts, RUNG_1);
      const ctx = { now: reloaded.at(-1)!.at, signals: policySignals(reloaded, RUNG_1) };
      const all = candidates(facts, state, ctx);
      expect(all.map((x) => x.key)).toContain(d.key);
      const fired = new Set(firedFromRecord(reloaded, RUNG_1, all));
      expect(fired).toEqual(new Set([d.key]));
      expect(decide(facts, state, { ...ctx, fired })).toEqual([]);
    }
  });

  it("a support from before the trigger, or on another target, does not count as this firing", () => {
    const s = new Session("reload2", RUNG_1);
    const before = s.support("notice", "graph-tab", 1);
    s.uptake(before.seq, "timed-out");
    s.run(FAIR, [FLAT_1, MEDIUM]);
    s.record.append({ kind: "support", intent: "notice", target: "thinking-box", ladderRung: 1, source: "rules" });
    const d = run(s.entries(), RUNG_1).filter((x) => x.row === 4);
    expect(d).toHaveLength(1);
    expect(firedFromRecord(s.entries(), RUNG_1, d)).toEqual([]);
  });

  it("an asked question is read from the record: the question is not produced again after a reload", () => {
    const s = new Session("reload3", RUNG_1);
    s.run(DEFAULTS, [FLAT_1, FLAT_2]);
    const d = run(s.entries(), RUNG_1)[0]!;
    ask(s, d.question!.questionId, d.question!.text);
    const reloaded = parseJsonl(s.entries().map((e) => JSON.stringify(e)).join("\n") + "\n");
    expect(run(reloaded, RUNG_1, 1_000)).toEqual([]);
  });
});

// ---- Follow-up after review: plan amendments 49 and 50 ---------------------------------

describe("row 1 fires at most once, and only before the first completed run (plan amendment 49)", () => {
  it("not after a run has completed, though a spark is placed and the box is still empty", () => {
    const s = new Session("r1-after", RUNG_1);
    s.sparks([SPARK_A, SPARK_B]);
    s.run(FAIR, [FLAT_1, MEDIUM]);
    s.ev("ChartTabShown"); // so row 4 is out of the way
    s.restart([FLAT_1, MEDIUM]);
    s.sparks([SPARK_A]);
    expect(policySignals(s.entries(), RUNG_1).sparkPlacedSeq).not.toBeNull();
    expect(run(s.entries(), RUNG_1).some((d) => d.row === 1)).toBe(false);
  });

  it("not a second time before the first run either: a new spark cycle after the invitation gives nothing", () => {
    const s = new Session("r1-once", RUNG_1);
    s.sparks([SPARK_A]);
    const first = run(s.entries(), RUNG_1);
    expect(short(first)).toEqual([[1, "predict", "thinking-box", 1]]);
    const sup = s.record.append({ kind: "support", intent: "predict", target: "thinking-box", ladderRung: 1, source: "rules", decisionKey: first[0]!.key });
    s.uptake(sup.seq, "timed-out");
    // A run started and cut short, then a spark again: a new spark seq, but no second invitation.
    s.ev("SimulationStarted", {});
    s.ev("SimulationRestarted");
    s.sparks([SPARK_B]);
    expect(policySignals(s.entries(), RUNG_1).sparkPlacedSeq).toBeGreaterThan(first[0]!.triggerSeq);
    expect(deriveFacts(s.entries(), RUNG_1).runs).toEqual([]);
    expect(run(s.entries(), RUNG_1)).toEqual([]);
  });
});

describe("fired keys after a reload match the support's decisionKey exactly (plan amendment 50)", () => {
  const keyed = (s: Session, key: string, ladderRung: 1 | 2 | 3) =>
    s.record.append({ kind: "support", intent: "notice", target: "graph-tab", ladderRung, source: "rules", decisionKey: key });

  it("a new trigger while the old episode for the same target is still climbing is NOT read as already fired", () => {
    const s = new Session("climbing", RUNG_1);
    s.run(FAIR, [FLAT_1, MEDIUM]);
    const old = run(s.entries(), RUNG_1)[0]!;
    expect(old.row).toBe(4);
    const r1 = keyed(s, old.key, 1);
    s.uptake(r1.seq, "timed-out");
    // The student restarts and a second fair run ends while Hazbot is still leading to the graph for the first.
    s.restart([FLAT_1, MEDIUM]);
    s.run(FAIR, [FLAT_1, MEDIUM]);
    const r2 = keyed(s, old.key, 2); // the OLD episode's next rung, written after the NEW trigger
    const fresh = run(s.entries(), RUNG_1).find((d) => d.row === 4)!;
    expect(fresh.key).not.toBe(old.key);
    expect(r2.seq).toBeGreaterThan(fresh.triggerSeq);
    expect(firedFromRecord(s.entries(), RUNG_1, [old, fresh])).toEqual([old.key]);
    // The same record with the keys stripped (supports written before the amendment) is read the old way: both.
    const unkeyed = s.entries().map((e) => (e.kind === "support" ? { ...e, decisionKey: undefined } : e));
    expect(firedFromRecord(unkeyed, RUNG_1, [old, fresh])).toEqual([old.key, fresh.key]);
  });

  it("a keyed support for another decision with the same intent and target does not count; an unkeyed one after the trigger does; a refusal does", () => {
    const s = new Session("keys", RUNG_1);
    s.run(FAIR, [FLAT_1, MEDIUM]);
    const d = run(s.entries(), RUNG_1)[0]!;
    keyed(s, "4:999", 1);
    expect(firedFromRecord(s.entries(), RUNG_1, [d])).toEqual([]);
    s.support("notice", "graph-tab", 1);
    expect(firedFromRecord(s.entries(), RUNG_1, [d])).toEqual([d.key]);
    const t = new Session("keys2", RUNG_1);
    t.run(FAIR, [FLAT_1, MEDIUM]);
    t.record.append({ kind: "intent-refused", intent: "notice", target: "graph-tab", reason: "budget" });
    expect(firedFromRecord(t.entries(), RUNG_1, [d])).toEqual([d.key]);
  });
});

// ---- Follow-up 2: plan amendment 53 -----------------------------------------------------

describe("row 3 fires at most twice per page, and its telling continues its question (plan amendment 53)", () => {
  const CONFOUNDED = { zones: [DEFAULT_ZONE, ["Plains", "Grass", "Medium Drought"] as const], sparks: [SPARK_A, SPARK_B] };

  it("a record with four confounded runs yields exactly two row-3 firings", () => {
    const s = new Session("r3-cap", RUNG_1);
    const seen: Short[] = [];
    const fired = new Set<string>();
    // After each run, act on whatever the policy decides until it is silent — as the engine
    // does, with nobody taking anything up (each episode times out).
    // A different confounded setup each time, so the repeat question (row 6) stays out of it.
    const others = [["Plains", "Grass"], ["Plains", "Forest"], ["Foothills", "Grass"], ["Foothills", "Forest"]] as const;
    for (let n = 0; n < 4; n++) {
      if (n > 0) s.restart([FLAT_1, GRASS_MEDIUM]);
      s.run({ zones: [DEFAULT_ZONE, [others[n]![0], others[n]![1], "Medium Drought"]], sparks: [SPARK_A, SPARK_B] }, [FLAT_1, GRASS_MEDIUM]);
      for (let i = 0; i < 8; i++) {
        const d = run(s.entries(), RUNG_1, 0, fired)[0];
        if (!d) break;
        fired.add(d.key);
        seen.push(...short([d]));
        const sup = s.record.append({ kind: "support", intent: d.intent, target: d.target, ladderRung: d.startRung as 6 | 7, source: "rules", decisionKey: d.key });
        s.uptake(sup.seq, "timed-out");
      }
    }
    expect(deriveFacts(s.entries(), RUNG_1).coverage.confoundedRuns).toEqual([1, 2, 3, 4]);
    expect(seen).toEqual([
      [3, "compare", "setup-button", 6],
      [3, "reason", "setup-button", 7],
      [3, "compare", "setup-button", 6],
      [3, "reason", "setup-button", 7],
    ]);
    // Silent for the rest of the page, with or without the fired keys (a reload).
    expect(run(s.entries(), RUNG_1)).toEqual([]);
    s.restart([FLAT_1, GRASS_MEDIUM]);
    s.run({ zones: [DEFAULT_ZONE, ["Mountains", "Grass", "Medium Drought"]], sparks: [SPARK_A, SPARK_B] }, [FLAT_1, GRASS_MEDIUM]);
    expect(run(s.entries(), RUNG_1, 3_600_000)).toEqual([]);
  });

  it("the second firing's telling is still given after the cap is reached; the telling continues the question's uptake", () => {
    const s = new Session("r3-second", RUNG_1);
    s.run(CONFOUNDED, [FLAT_1, GRASS_MEDIUM]);
    const first = s.record.append({ kind: "support", intent: "compare", target: "setup-button", ladderRung: 6, source: "rules" });
    s.uptake(first.seq, "taken"); // answered by opening Setup: no telling
    s.restart([FLAT_1, GRASS_MEDIUM]);
    s.run(CONFOUNDED, [FLAT_1, GRASS_MEDIUM]);
    expect(short(run(s.entries(), RUNG_1))).toEqual([[3, "compare", "setup-button", 6]]);
    const second = s.record.append({ kind: "support", intent: "compare", target: "setup-button", ladderRung: 6, source: "rules" });
    const up = s.uptake(second.seq, "timed-out");
    const ds = run(s.entries(), RUNG_1);
    expect(short(ds)).toEqual([[3, "reason", "setup-button", 7]]);
    expect(ds[0]).toMatchObject({ continues: true, triggerSeq: up.seq, key: `3:${up.seq}` });
  });

  it("other rows are untouched by the cap: after two firings a fair test still brings the graph", () => {
    const s = new Session("r3-then-fair", RUNG_1);
    for (let n = 0; n < 2; n++) {
      if (n > 0) s.restart([FLAT_1, GRASS_MEDIUM]);
      s.run(CONFOUNDED, [FLAT_1, GRASS_MEDIUM]);
      const sup = s.record.append({ kind: "support", intent: "compare", target: "setup-button", ladderRung: 6, source: "rules" });
      s.uptake(sup.seq, "taken");
    }
    s.restart([FLAT_1, GRASS_MEDIUM]);
    s.run(FAIR, [FLAT_1, MEDIUM]);
    expect(short(run(s.entries(), RUNG_1))).toEqual([[4, "notice", "graph-tab", 1]]);
  });
});
