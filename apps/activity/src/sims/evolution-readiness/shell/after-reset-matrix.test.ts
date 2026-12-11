// Plan 027, unit AR4: incarnations.json's `replayAfterReset` is held to the measured matrix of runs that begin at a
// Reset (fixtures/evolution-readiness/after-reset-matrix.json, written by apps/activity/e2e/er-replay-after-reset.spec.ts
// with HAZBOT_ER_AR_WRITE=1: 20 runs per model at seed 7). A model is "exact" only at 20 of 20; anything less is "none"
// and its `replayEvidence` names the count. Reads only: no test writes either file.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, "..", "..", "..", "..", "..", "..");

interface Incarnation {
  readonly id: string;
  readonly replayAfterReset?: "exact" | "none";
  readonly replayEvidence?: string;
}
interface Failure {
  readonly run: number;
  readonly resetTick: number;
  readonly wasRunning: boolean;
  readonly difference: unknown;
}
interface Row {
  readonly exact: number;
  readonly runs: number;
  readonly failures: readonly Failure[];
}
const MANIFEST: readonly Incarnation[] = JSON.parse(readFileSync(join(HERE, "..", "incarnations.json"), "utf8")).incarnations;
const MATRIX: { format: string; seed: number; runs: number; incarnations: Record<string, Row> } = JSON.parse(
  readFileSync(join(ROOT, "fixtures", "evolution-readiness", "after-reset-matrix.json"), "utf8"),
);
const REQUIRED = 20;

describe("incarnations.json `replayAfterReset` (plan 027, AR4)", () => {
  it("the matrix lists exactly the 24 incarnations, in the manifest's order, 20 runs each at seed 7", () => {
    expect(MATRIX.format).toBe("er-after-reset-matrix/1");
    expect(MATRIX.seed).toBe(7);
    expect(MATRIX.runs).toBe(REQUIRED);
    expect(Object.keys(MATRIX.incarnations)).toEqual(MANIFEST.map((m) => m.id));
    expect(MANIFEST.length).toBe(24);
  });

  it("each row counts its runs: exact is 0 to 20 and every run that was not exact is a failure with run, resetTick, wasRunning and difference", () => {
    for (const m of MANIFEST) {
      const row = MATRIX.incarnations[m.id]!;
      expect(row.runs, m.id).toBe(REQUIRED);
      expect(Number.isInteger(row.exact) && row.exact >= 0 && row.exact <= REQUIRED, m.id).toBe(true);
      expect(row.failures.length, m.id).toBe(row.runs - row.exact);
      for (const f of row.failures) {
        expect(Number.isInteger(f.run), m.id).toBe(true);
        expect(Number.isInteger(f.resetTick), m.id).toBe(true);
        expect(typeof f.wasRunning, m.id).toBe("boolean");
        expect(f.difference === null || f.difference === undefined, m.id).toBe(false);
      }
    }
  });

  it("`replayAfterReset` is exact only at 20 of 20; below that it is none and `replayEvidence` gives the count", () => {
    for (const m of MANIFEST) {
      const row = MATRIX.incarnations[m.id]!;
      if (row.exact < REQUIRED) {
        expect(m.replayAfterReset, m.id).toBe("none");
        expect(m.replayEvidence, m.id).toContain(`${row.exact} of ${REQUIRED}`);
      }
      if (m.replayAfterReset === "exact") expect(row.exact, m.id).toBe(REQUIRED);
    }
  });
});
