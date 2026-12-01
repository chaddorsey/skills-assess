import { readFileSync, writeFileSync } from "node:fs";
import type { EvidenceEntry } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import {
  FIXTURE_NAMES,
  RESULTS,
  RUNG_3,
  SPARK_A,
  SPARK_B,
  STATE_FIXTURE_NAMES,
  Session,
} from "../../../../fixtures/wildfire-model/engine/generate";
import { deriveRuns } from "../sims/wildfire-model/run-data";
import { exportJsonl, parseJsonl } from "./export";

// Plan 007, unit T2: fixtures/wildfire-model/evidence-statement.jsonl, one
// statement posed once and answered three ways, written by the REAL record
// through the engine fixtures' Session driver (fixtures/wildfire-model/engine/
// generate.ts, imported, not edited) with its fixed clock.
//
// The statement id and wording are test-only (plan 007 amendment 8): they may
// appear only in *.test.ts files and in the fixture, so this builder lives in
// a test file rather than in generate.ts.
//
// Regenerate: cd apps/activity && HAZBOT_WRITE_FIXTURES=1 npx vitest run src/evidence/statement-fixture.test.ts
// Without the variable the test checks the file on disk equals what this
// builder writes, byte for byte.

const FIX = new URL("../../../../fixtures/wildfire-model/", import.meta.url);
const FILE = new URL("evidence-statement.jsonl", FIX);
const WRITE = process.env.HAZBOT_WRITE_FIXTURES === "1";

const ID = "ST-TEST-1";
const WORDS = "Test wording, never shown to a student.";

// Posed on A2P5 by the page; answered wonder (with a prediction, before any
// run); then a spark in each zone and one completed run; then agree citing
// run 1; then disagree citing run 1 (a student may change their answer).
function buildStatementFixture(): readonly EvidenceEntry[] {
  const s = new Session("evidence-statement", RUNG_3);
  const posed = s.record.append({ kind: "statement", statementId: ID, presenter: "activity", words: WORDS, response: null, supportSeq: null });
  s.record.append({
    kind: "statement",
    statementId: ID,
    posedSeq: posed.seq,
    response: "wonder",
    evidence: [],
    prediction: {
      text: "If I put a spark at the bottom of the hill, then the fire will spread up the hill faster",
      frame: { variable: "terrain", outcome: "spread", direction: "increase" },
    },
    assistance: "prompted-content",
    supportSeq: null,
  });
  s.sparks([SPARK_A, SPARK_B]);
  s.run({ sparks: [SPARK_A, SPARK_B] }, [RESULTS.FLAT_1, RESULTS.FLAT_2]);
  for (const response of ["agree", "disagree"] as const) {
    s.record.append({
      kind: "statement",
      statementId: ID,
      posedSeq: posed.seq,
      response,
      evidence: [{ kind: "run", run: 1 }],
      prediction: null,
      assistance: "prompted-content",
      supportSeq: null,
    });
  }
  return s.entries();
}

describe("evidence-statement.jsonl (plan 007, T2)", () => {
  it("the file on disk is exactly what the builder writes", () => {
    const built = exportJsonl(buildStatementFixture());
    if (WRITE) writeFileSync(FILE, built);
    expect(readFileSync(FILE, "utf8")).toBe(built);
  });

  it("replays to identical record bytes on two runs", () => {
    const first = exportJsonl(buildStatementFixture());
    const second = exportJsonl(buildStatementFixture());
    expect(second).toBe(first);
    // Read back through the reader and written again: unchanged.
    const disk = readFileSync(FILE, "utf8");
    expect(exportJsonl(parseJsonl(disk))).toBe(disk);
    expect(exportJsonl(parseJsonl(exportJsonl(parseJsonl(disk))))).toBe(disk);
  });

  it("holds one posing and three answers to it, in order, the two cited answers after a completed run 1", () => {
    const entries = parseJsonl(readFileSync(FILE, "utf8"));
    const st = entries.filter((e) => e.kind === "statement");
    expect(st.map((e) => e.response)).toEqual([null, "wonder", "agree", "disagree"]);
    const posing = st[0]!;
    expect(posing).toMatchObject({ statementId: ID, words: WORDS, presenter: "activity", rung: RUNG_3 });
    for (const a of st.slice(1)) expect(a).toMatchObject({ statementId: ID, posedSeq: posing.seq });
    const runs = deriveRuns(entries);
    expect(runs.map((r) => r.run)).toEqual([1]);
    expect(st[1]!.seq).toBeLessThan(runs[0]!.startedSeq);
    for (const a of st.slice(2)) {
      expect(a.seq).toBeGreaterThan(runs[0]!.endedSeq);
      expect(a).toMatchObject({ evidence: [{ kind: "run", run: 1 }], prediction: null });
    }
  });
});

// Plan 007 amendment 8: the nine existing record fixtures still read.
describe("the nine existing record fixtures read through the reader with no error", () => {
  const NINE = ["evidence-two-runs.jsonl", ...[...FIXTURE_NAMES, ...STATE_FIXTURE_NAMES].map((n) => `engine/${n}.jsonl`)];

  it("are the nine amendment 8 lists", () => {
    expect([...NINE].sort()).toEqual(
      [
        "evidence-two-runs.jsonl",
        "engine/confounded.jsonl",
        "engine/explore-then-control.jsonl",
        "engine/fair-test-drought.jsonl",
        "engine/never-ran.jsonl",
        "engine/predicted-then-ran.jsonl",
        "engine/ran-defaults.jsonl",
        "engine/repeat-x3.jsonl",
        "engine/revised-after-run.jsonl",
      ].sort(),
    );
  });

  for (const name of NINE) {
    it(name, () => {
      const text = readFileSync(new URL(name, FIX), "utf8");
      const entries = parseJsonl(text);
      expect(entries.length).toBeGreaterThan(0);
      expect(entries.some((e) => e.kind === "statement")).toBe(false);
    });
  }
});
