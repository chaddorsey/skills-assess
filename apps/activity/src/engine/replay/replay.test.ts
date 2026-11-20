import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { aggregate, privacyViolations } from "./aggregate";
import { simulate, type Scenario, type StudentResult } from "./simulate";
import type { ReplayRun } from "../facts/replay";

// Offline replay of the causal policy over the researchers' drought-page runs
// (plan Unit E9, KE11). What it does and every assumption: simulate.ts and
// docs/completion/E9.md.
//
// Gated: runs only when HAZBOT_ISLAND_REPLAY names the replay file
//   /Users/chaddorsey/Dropbox/dev/ISLAND-intro-analysis/data/replay/drought-runs.json
// Otherwise it reports itself skipped.
//
// PRIVACY: the file is pseudonymous student data. It is read in place. Nothing
// from it is printed per student or written anywhere but counts, with any
// count of 1 to 4 written "<5". The test never logs a student key.

const REPLAY = process.env.HAZBOT_ISLAND_REPLAY;
const OUT = new URL("../../../../../docs/completion/E9-replay.json", import.meta.url);

interface Student {
  readonly runs: readonly ReplayRun[];
}

describe.skipIf(!REPLAY)("offline replay of the causal policy (HAZBOT_ISLAND_REPLAY)", () => {
  it("replays every student, writes aggregates only, and leaks no key", () => {
    const file = path.resolve(REPLAY!);
    const students = (JSON.parse(readFileSync(file, "utf8")) as { students: Student[] }).students;

    const runKeys = new Set<string>();
    let runsTotal = 0;
    for (const s of students) {
      for (const r of s.runs) {
        runsTotal++;
        for (const k of Object.keys(r)) runKeys.add(k);
      }
    }
    // The statement of what the file holds is checked, not assumed.
    expect([...runKeys].sort()).toEqual(["sparks", "t", "wind", "zones"]);

    const results = {} as Record<Scenario, StudentResult[]>;
    for (const scenario of ["unanswered", "third-option"] as const) {
      results[scenario] = students.map((s) => simulate(s.runs, scenario));
    }

    const out = aggregate({
      dataFile: path.basename(file),
      results,
      runKeys: "t (start time, seconds), zones (setting code per zone), sparks (a count per zone), wind (speed, compass point)",
      runsTotal,
      studentsWithNoRuns: students.filter((s) => s.runs.length === 0).length,
    });
    expect(out.studentsRead).toBe(students.length);
    expect(students.length).toBeGreaterThan(0);

    // Self-check on the object and on exactly what is written.
    const text = `${JSON.stringify(out, null, 2)}\n`;
    expect(privacyViolations(out)).toEqual([]);
    expect(privacyViolations(JSON.parse(text))).toEqual([]);
    expect(text).not.toMatch(/R\d{4}/);

    // The engine's own rule: no student is charged for more than six interventions.
    for (const scenario of ["unanswered", "third-option"] as const) {
      for (const r of results[scenario]) expect(r.interventions).toBeLessThanOrEqual(6);
    }

    mkdirSync(path.dirname(OUT.pathname), { recursive: true });
    writeFileSync(OUT, text);
    console.log(`[replay] students read: ${students.length}; runs: ${runsTotal}; wrote docs/completion/E9-replay.json`);
  }, 300_000);
});

describe.skipIf(!!REPLAY)("offline replay of the causal policy", () => {
  it("is skipped: HAZBOT_ISLAND_REPLAY is not set", () => {
    console.log("[replay] skipped: set HAZBOT_ISLAND_REPLAY to the replay file to run it");
  });
});
