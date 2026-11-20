import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { deriveFacts } from "./index";
import { replayEntries, type ReplayRun } from "./replay";

// Parity of the TypeScript run coding (coding.ts) with the researchers' own
// Python port, rules.py, on the same students (plan Unit E3, KE11).
//
// Gated: runs only when HAZBOT_ISLAND_REPLAY names the replay file
//   /Users/chaddorsey/Dropbox/dev/ISLAND-intro-analysis/data/replay/drought-runs.json
// Otherwise it reports itself skipped.
//
// PRIVACY: the file is pseudonymous student data. It is read in place. No
// row of it is written anywhere; the test prints aggregate counts and at
// most three pseudonymous keys of mismatching students, never their runs.
//
// Python is run with -I (isolated). -I ignores PYTHONPATH, so the driver
// puts the project's src/ on sys.path itself; PYTHONPATH is also set in the
// subprocess env for anyone reading the command. rules.py needs only the
// standard library. If Python cannot run it, that is reported and the
// comparison is not attempted. Nothing is installed.

const REPLAY = process.env.HAZBOT_ISLAND_REPLAY;
const ISLAND_SRC = "/Users/chaddorsey/Dropbox/dev/ISLAND-intro-analysis/src";

interface Student {
  readonly id: string;
  readonly runs: readonly ReplayRun[];
  readonly sim_group: number;
  readonly has_C: boolean;
}

interface PyCode {
  level_2: string;
  level_3: string;
  sim_group: number;
  EC_group: number;
  num_C: number;
  num_c: number;
  num_E: number;
}

// The replay keeps spark COUNTS per zone and wind as [speed, compass]; rules.py
// wants spark LISTS per zone and a wind dict. The adapter gives it lists of
// the right lengths and the wind as given — the same information the
// TypeScript side gets (replay.ts).
const DRIVER = `
import json, sys
sys.path.insert(0, ${JSON.stringify(ISLAND_SRC)})
from island import rules
d = json.load(open(sys.argv[1]))
out = {}
for s in d["students"]:
    runs = [{"t": r["t"], "zones": list(r["zones"]),
             "sparks": [[{"k": k} for k in range(n)] for n in r["sparks"]],
             "wind": {"speed": r["wind"][0], "direction": r["wind"][1]}} for r in s["runs"]]
    out[s["id"]] = rules.code(runs)
json.dump(out, sys.stdout)
`;

function python(file: string): { ok: true; codes: Record<string, PyCode> } | { ok: false; why: string } {
  const venv = ["/Users/chaddorsey/Dropbox/dev/ISLAND-intro-analysis/.venv/bin/python", "/Users/chaddorsey/Dropbox/dev/ISLAND-intro-analysis/venv/bin/python"];
  const candidates = ["python3", ...venv.filter((p) => existsSync(p))];
  const failures: string[] = [];
  for (const exe of candidates) {
    const r = spawnSync(exe, ["-I", "-c", DRIVER, file], {
      encoding: "utf8",
      maxBuffer: 64 * 1024 * 1024,
      env: { ...process.env, PYTHONPATH: ISLAND_SRC },
    });
    if (r.status === 0) return { ok: true, codes: JSON.parse(r.stdout) as Record<string, PyCode> };
    failures.push(`${exe}: ${r.error?.message ?? (r.stderr || "").trim().split("\n").at(-1)}`);
  }
  return { ok: false, why: failures.join("; ") };
}

describe.skipIf(!REPLAY)("parity with rules.py on the replay file (HAZBOT_ISLAND_REPLAY)", () => {
  it("TypeScript run coding equals rules.py for every student", () => {
    const file = path.resolve(REPLAY!);
    const students = (JSON.parse(readFileSync(file, "utf8")) as { students: Student[] }).students;
    const py = python(file);
    if (!py.ok) {
      console.log(`[parity] Python could not run rules.py; comparison not attempted: ${py.why}`);
      return;
    }

    // An empty or partial answer from Python must not pass as agreement.
    expect(Object.keys(py.codes).length).toBe(students.length);
    const fields = ["level_2", "level_3", "sim_group", "EC_group", "num_C", "num_c", "num_E"] as const;
    const byField: Record<string, number> = Object.fromEntries(fields.map((f) => [f, 0]));
    const mismatched: string[] = [];
    let humanSimGroup = 0;
    let humanHasC = 0;
    let runs = 0;
    for (const s of students) {
      runs += s.runs.length;
      const facts = deriveFacts(replayEntries(s.runs, "a2p3"), "a2p3");
      const c = facts.codes;
      const ts = {
        level_2: c.level2,
        level_3: c.level3,
        sim_group: c.simGroup,
        EC_group: c.ecGroup,
        num_C: [...c.level3].filter((x) => x === "C").length,
        num_c: [...c.level3].filter((x) => x === "c").length,
        num_E: [...c.level3].filter((x) => x === "E").length,
      };
      const p = py.codes[s.id];
      let bad = !p;
      for (const f of fields) {
        if (!p || p[f] !== ts[f]) {
          byField[f]!++;
          bad = true;
        }
      }
      if (bad) mismatched.push(s.id);
      // Secondary: against the human-derived columns the export carries.
      if (c.simGroup === s.sim_group) humanSimGroup++;
      if (c.level3.includes("C") === s.has_C) humanHasC++;
    }
    const report = {
      studentsCompared: students.length,
      runsCompared: runs,
      studentsMismatched: mismatched.length,
      mismatchesByField: byField,
      exampleKeys: mismatched.slice(0, 3),
      agreeWithFileSimGroup: humanSimGroup,
      agreeWithFileHasC: humanHasC,
    };
    console.log(`[parity] ${JSON.stringify(report)}`);
    expect(report.studentsMismatched).toBe(0);
  }, 120_000);
});

describe.skipIf(!!REPLAY)("parity with rules.py", () => {
  it("is skipped: HAZBOT_ISLAND_REPLAY is not set", () => {
    console.log("[parity] skipped: set HAZBOT_ISLAND_REPLAY to the replay file to run it");
  });
});
