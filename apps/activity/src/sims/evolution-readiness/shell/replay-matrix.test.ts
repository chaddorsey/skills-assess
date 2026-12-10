// Plan 025 (K11), unit RP4: incarnations.json's `replay` fields are the determinism gate's measured matrix
// (fixtures/evolution-readiness/replay-matrix.json, written by apps/activity/e2e/er-replay.spec.ts). Unit RP5: its
// `replayCheckpoints` is the matrix's `checkpoints` (apps/activity/e2e/er-replay-checkpoints.spec.ts), and the shell's
// shell/replay-checkpoints.js lists exactly the models where it is true. Reads only: no test writes any of them.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { runInNewContext } from "node:vm";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, "..", "..", "..", "..", "..", "..");

type Verdict = "exact" | "none";
interface Incarnation {
  readonly id: string;
  readonly replay?: Verdict;
  readonly replayRewind?: Verdict;
  readonly replayAfterReset?: Verdict;
  readonly replayEvidence?: string;
  readonly replayCheckpoints?: boolean;
  readonly replayCheckpointsEvidence?: string;
}
const MANIFEST: readonly Incarnation[] = JSON.parse(readFileSync(join(HERE, "..", "incarnations.json"), "utf8")).incarnations;
const MATRIX: { format: string; seed: number; incarnations: Record<string, { replay: Verdict; rewind: Verdict; afterReset: Verdict; checkpoints?: boolean }> } = JSON.parse(
  readFileSync(join(ROOT, "fixtures", "evolution-readiness", "replay-matrix.json"), "utf8"),
);

describe("incarnations.json `replay` (plan 025, RP4)", () => {
  it("the matrix lists exactly the 24 incarnations, in the manifest's order, measured at seed 7", () => {
    expect(MATRIX.format).toBe("er-replay-matrix/1");
    expect(MATRIX.seed).toBe(7);
    expect(Object.keys(MATRIX.incarnations)).toEqual(MANIFEST.map((m) => m.id));
  });

  // `rewind` and `afterReset` depend on what the recorded run left behind, so incarnations.json holds them
  // conservatively: "none" when any measured run was "none" (the matrix holds one run); never "exact" where the matrix
  // says "none".
  it("each incarnation's `replay` is the matrix's; `replayRewind` and `replayAfterReset` are no better than the matrix's", () => {
    for (const m of MANIFEST) {
      const row = MATRIX.incarnations[m.id]!;
      expect(m.replay, m.id).toBe(row.replay);
      for (const [mine, theirs] of [[m.replayRewind, row.rewind], [m.replayAfterReset, row.afterReset]] as const) {
        expect(["exact", "none"], m.id).toContain(mine);
        if (theirs === "none") expect(mine, m.id).toBe("none");
      }
    }
  });

  it("a `none` (first episode, rewind or after a Reset) carries a one-line `replayEvidence`; an exact pair carries none", () => {
    for (const m of MANIFEST) {
      const none = m.replay === "none" || m.replayRewind === "none" || m.replayAfterReset === "none";
      if (none) {
        expect(typeof m.replayEvidence, m.id).toBe("string");
        expect(m.replayEvidence!.length, m.id).toBeGreaterThan(0);
        expect(m.replayEvidence, m.id).not.toMatch(/\n/);
      } else {
        expect(m.replayEvidence, m.id).toBeUndefined();
      }
    }
  });

  it("RP5: `replayCheckpoints` is the matrix's `checkpoints`; a false one carries a one-line `replayCheckpointsEvidence`", () => {
    for (const m of MANIFEST) {
      const row = MATRIX.incarnations[m.id]!;
      expect(typeof row.checkpoints, m.id).toBe("boolean");
      expect(m.replayCheckpoints, m.id).toBe(row.checkpoints);
      if (m.replayCheckpoints) expect(m.replayCheckpointsEvidence, m.id).toBeUndefined();
      else {
        expect(typeof m.replayCheckpointsEvidence, m.id).toBe("string");
        expect(m.replayCheckpointsEvidence!.length, m.id).toBeGreaterThan(0);
        expect(m.replayCheckpointsEvidence, m.id).not.toMatch(/\n/);
      }
    }
  });

  it("RP5: shell/replay-checkpoints.js offers the pair on exactly the models whose `replayCheckpoints` is true", () => {
    const win: { ErReplayCheckpoints?: Record<string, unknown> } = {};
    runInNewContext(readFileSync(join(HERE, "replay-checkpoints.js"), "utf8"), { window: win });
    const listed = Object.keys(win.ErReplayCheckpoints ?? {}).filter((id) => win.ErReplayCheckpoints![id] === true);
    expect(Object.values(win.ErReplayCheckpoints ?? {}).every((v) => v === true)).toBe(true);
    expect(listed).toEqual(MANIFEST.filter((m) => m.replayCheckpoints === true).map((m) => m.id));
  });
});
