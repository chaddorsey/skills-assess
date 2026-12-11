// Plan 018, unit F3: no field of the evidence tiers (./tiers.ts,
// `deriveClaimTiers`) is a score, level, rank, weight or verdict, and no word in
// them says right or wrong, asserted over what the fold produces, on the
// pattern of ./no-score.test.ts and ./reach-no-score.test.ts (both unedited; the
// plan's F3 asks for the check to be extended to the new module in a new test).
// NUMERIC_FIELDS is maintained BY HAND: every numeric path of the output, with
// what the number is. The walk covers every flood record of ./load.testkit.ts,
// unit F2's two fixtures, unit F3's tiers fixture, and two records changed to
// reach the paths no fixture reaches (every stamp a support's; a cut run with a
// display opened before the cut), and (plan 029 R3) a record with a mismatch.
import { readFileSync } from "node:fs";
import { type EvidenceEntry } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { HEAVY_LONG, HEAVY_MEDIUM, LiveRecord, curveSeries, prefixOf } from "../sims/flooding-model/seen-enough.testkit";
import { CLAIMS_DIR, ROOT, loadedFixtures } from "./load.testkit";
import { ATTENTION_SIGNALS, MISMATCH_WORDS, deriveClaimTiers } from "./tiers";
import { cited } from "./tiers.testkit";

const RUN = (p: string): [string, string][] => [
  [`${p}.run`, "run number (1-based, completed runs on the page)"],
  [`${p}.startedSeq`, "seq of the run's SimulationStarted"],
  [`${p}.endedSeq`, "seq of the run's natural end"],
  [`${p}.supportSeq`, "seq of the support entry that stamped the run's start"],
];
const EXPOSED = (p: string): [string, string][] => [
  ...RUN(`${p}.piece.run`),
  ...RUN(`${p}.piece.runs[]`),
  [`${p}.startedSeq`, "seq of the moment's run's SimulationStarted"],
  [`${p}.run`, "run number of the moment's run (completed runs on the page), when it completed"],
  [`${p}.seq`, "seq of the student-event whose series met the condition (natural end, pause or cut)"],
  [`${p}.courseSeq`, "seq of the time-course entry read"],
  [`${p}.hour`, "hour of the simulation at which the condition first held in that series"],
  [`${p}.staleHours`, "hours of the run after the kept series' last hour, at a cut"],
  [`${p}.with[]`, "seq of the SimulationStarted of another run in the revealing piece"],
  [`${p}.supportSeq`, "seq of the support entry that stamped the moment's run's start"],
];
const ANSWER = (p: string): [string, string][] => [
  [`${p}.seq`, "seq of the answer"],
  [`${p}.posedSeq`, "seq of the posing it answers"],
  [`${p}.supportSeq`, "seq of the support entry that stamped the answer"],
];

export const NUMERIC_FIELDS: ReadonlyMap<string, string> = new Map<string, string>([
  ...EXPOSED("claims[].exposed[]"),
  ...EXPOSED("claims[].attended[].exposed"),
  ["claims[].attended[].signals[].seq", "seq of the student's event"],
  ["claims[].attended[].signals[].startedSeq", "seq of the SimulationStarted of the run whose window it fell in"],
  ["claims[].attended[].signals[].hour", "hour of the simulation the pause recorded"],
  ["claims[].attended[].signals[].supportSeq", "seq of the support entry that stamped the event"],
  ...ANSWER("claims[].attested[]"),
  ["claims[].attested[].citedRun", "run number cited by the answer"],
  ["claims[].attested[].citedStartedSeq", "seq of the cited run's SimulationStarted"],
  ...EXPOSED("claims[].attested[].exposed[]"),
  ...ANSWER("claims[].mismatches[]"),
  ["claims[].mismatches[].citedRun", "run number cited by the answer"],
  ["claims[].mismatches[].citedStartedSeq", "seq of the cited run's SimulationStarted"],
  ...ANSWER("claims[].statedNothingBehind[]"),
]);

function numericPaths(value: unknown, path = "", out = new Set<string>()): Set<string> {
  if (typeof value === "number") out.add(path);
  else if (Array.isArray(value)) for (const v of value) numericPaths(v, `${path}[]`, out);
  else if (value !== null && typeof value === "object") for (const [k, v] of Object.entries(value)) numericPaths(v, path === "" ? k : `${path}.${k}`, out);
  return out;
}

const readEntries = (u: URL): EvidenceEntry[] => JSON.parse(readFileSync(u, "utf8")) as EvidenceEntry[];

// Every student-event and statement answer stamped by a support (seq 1 stands for one).
const supported = (entries: readonly EvidenceEntry[]): EvidenceEntry[] =>
  entries.map((e) => ((e.kind === "student-event" || (e.kind === "statement" && e.response !== null)) ? ({ ...e, assistance: "cued", supportSeq: 1 } as EvidenceEntry) : e));

// Run 1 (2 days) to its natural end; run 2 (3 days) with the graph tab opened
// before it is cut (an attended cut moment, ST-F-005's pair `with` run 1); then
// ST-F-005 disagreed citing run 1 (an attested piece that is a cut moment).
function cutAttended(): EvidenceEntry[] {
  const r = new LiveRecord("a2p1", "no-score-cut-attended");
  r.start({ storm: 2 }).end(curveSeries(HEAVY_MEDIUM, 337)).restart();
  r.start({ storm: 3 }).tab("gauge1").tab("graph").cut("restart", 120, prefixOf(curveSeries(HEAVY_LONG, 337), 111));
  cited(r, "ST-F-005", "disagree", [1]);
  return r.entries();
}

// Plan 029 R3 (the owner's R2-Q1: ST-F-009/032's short-storm hold lifted): the tiers fixture's only mismatch (ST-F-032
// agreed citing run 1, a medium storm) is now attested, since run 1 floods after its rain stops. This record keeps a
// genuine mismatch for the walk: run 1 (2 days) to its natural end, then ST-F-001 agreed citing run 1, which exposes
// nothing of ST-F-001 (its pieces come only from the long run 2 of the tiers fixture).
function mismatched(): EvidenceEntry[] {
  const r = new LiveRecord("a2p1", "no-score-mismatch");
  r.start({ storm: 2 }).end(curveSeries(HEAVY_MEDIUM, 337)).restart();
  cited(r, "ST-F-001", "agree", [1]);
  return r.entries();
}

function outputs(): { name: string; out: unknown }[] {
  const all = loadedFixtures()
    .filter((f) => f.sim === "flooding-model")
    .map((f) => ({ name: f.name, out: deriveClaimTiers(f.entries()) }));
  const tiers = readEntries(new URL("tiers-a2p1.entries.json", CLAIMS_DIR));
  all.push({ name: "tiers-a2p1", out: deriveClaimTiers(tiers) });
  for (const n of ["facts-synthetic-a2p1-cut-past-peak", "facts-synthetic-a2p6-water-table"]) {
    all.push({ name: n, out: deriveClaimTiers(readEntries(new URL(`fixtures/flooding-model/${n}.entries.json`, ROOT))) });
  }
  all.push({ name: "tiers-a2p1 supported", out: deriveClaimTiers(supported(tiers)) });
  all.push({ name: "cut attended", out: deriveClaimTiers(cutAttended()) });
  // Plan 029 R3 (the owner's R2-Q1: ST-F-009/032's short-storm hold lifted): the mismatch the tiers fixture no longer
  // has, plain and with every stamp a support's (reaching claims[].mismatches[].supportSeq).
  all.push({ name: "mismatch", out: deriveClaimTiers(mismatched()) });
  all.push({ name: "mismatch supported", out: deriveClaimTiers(supported(mismatched())) });
  return all;
}

describe("no field of the evidence tiers is a score, level, rank, weight or verdict", () => {
  const all = outputs();

  it("every numeric field is listed, with its meaning", () => {
    const unlisted: string[] = [];
    for (const { name, out } of all) for (const p of numericPaths(out)) if (!NUMERIC_FIELDS.has(p)) unlisted.push(`${name}: ${p}`);
    expect(unlisted).toEqual([]);
  });

  it("every listed field is reached (the table is not stale)", () => {
    const reached = new Set(all.flatMap(({ out }) => [...numericPaths(out)]));
    expect([...NUMERIC_FIELDS.keys()].filter((k) => !reached.has(k))).toEqual([]);
  });

  it("every meaning is a seq, a run number or an hour of the simulation, and names no score", () => {
    for (const meaning of NUMERIC_FIELDS.values()) {
      expect(meaning).toMatch(/^(seq|run number|hour|hours)/);
      expect(meaning).not.toMatch(/score|percent|average|\bmean\b|level|proficien|competen|verdict|rating|rank|weight|strength/i);
    }
  });

  it("no key is a score, level, rank, weight, count or verdict word, and nothing names a next move", () => {
    const keys = new Set<string>();
    const walk = (v: unknown) => {
      if (Array.isArray(v)) v.forEach(walk);
      else if (v !== null && typeof v === "object") for (const [k, x] of Object.entries(v)) (keys.add(k), walk(x));
    };
    for (const { out } of all) walk(out);
    const bad = [...keys].filter((k) => /^(score|level|percent|percentage|average|grade|rank|ranking|priority|weight|strength|count|total|correct|incorrect|right|wrong|error|mistake|good|bad|should|next|nextMove|recommended|verdict|mastery|met|threshold|tier|confidence|certainty)$/i.test(k));
    expect(bad).toEqual([]);
  });

  it("no string says right or wrong: a mismatch records only \"cited does not match exposed\"", () => {
    const strings = new Set<string>();
    const walk = (v: unknown) => {
      if (typeof v === "string") strings.add(v);
      else if (Array.isArray(v)) v.forEach(walk);
      else if (v !== null && typeof v === "object") Object.values(v).forEach(walk);
    };
    for (const { out } of all) walk(out);
    expect([...strings].filter((s) => /\b(right|wrong|correct|incorrect|error|mistake|misconception|fail|failed|pass|passed|score|grade|bad|good)\b/i.test(s))).toEqual([]);
    expect(strings.has(MISMATCH_WORDS)).toBe(true);
    expect(MISMATCH_WORDS).toBe("cited does not match exposed");
    expect([...ATTENTION_SIGNALS]).toEqual(["display-opened", "time-slider", "pause-at-state"]);
  });

  it("the check bites: an added score is caught", () => {
    const o = all.find((x) => x.name === "tiers-a2p1")!.out as { claims: object[] };
    const bad = { ...o, claims: [{ ...o.claims[0], score: 3 }] };
    expect([...numericPaths(bad)].filter((p) => !NUMERIC_FIELDS.has(p))).toEqual(["claims[].score"]);
  });
});
