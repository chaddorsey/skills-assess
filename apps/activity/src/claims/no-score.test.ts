// Plan 012, units G6 and G7: no field of ClaimEvidenceStates or ExperienceFacts
// is a score, level, rank, weight or verdict, asserted over what the folds
// actually produce, on the pattern of sims/flooding-model/facts/no-score.test.ts.
// NUMERIC_FIELDS is maintained BY HAND: every numeric path of the two outputs,
// with what the number is. The test walks the outputs of every fixture of
// ./load.testkit.ts plus one record changed to reach the paths no fixture
// reaches, and fails if a number sits at a path the table does not list, or a
// listed path is never reached. Paths: keys joined by ".", an array element "[]".
import { WILDFIRE_CLAIM_MAP, FLOOD_CLAIM_MAP, type ClaimMapSim, type EvidenceEntry } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { deriveExperiences } from "./experiences";
import { wildfireSynthetic } from "./fixtures.testkit";
import { loadedFixtures } from "./load.testkit";
import { deriveClaimStates } from "./state";

const RUN = (p: string): [string, string][] => [
  [`${p}.run`, "run number (1-based, completed runs on the page)"],
  [`${p}.startedSeq`, "seq of the run's SimulationStarted"],
  [`${p}.endedSeq`, "seq of the run's natural end"],
  [`${p}.supportSeq`, "seq of the support entry that stamped the run's start"],
];

export const NUMERIC_FIELDS: ReadonlyMap<string, string> = new Map<string, string>([
  ["claims.claims[].predicted.pieces[].seq", "seq of the thinking version or the Wonder answer"],
  ["claims.claims[].predicted.pieces[].posedSeq", "seq of the posing the Wonder answers"],
  ["claims.claims[].predicted.limits[].seqs[]", "seq of a free-text thinking version not read for a claim"],
  ...RUN("claims.claims[].produced.pieces[].run"),
  ...RUN("claims.claims[].produced.pieces[].runs[]"),
  ["claims.claims[].produced.pieces[].zones[]", "zone index (0-based, as the run records it)"],
  ["claims.claims[].produced.pieces[].differsOn[].from", "wind speed in miles per hour as the run recorded it (the earlier side)"],
  ["claims.claims[].produced.pieces[].differsOn[].to", "wind speed in miles per hour as the run recorded it (the later side)"],
  ["claims.claims[].produced.limits[].seqs[]", "seq of the SimulationStarted of a run lacking a value a condition names"],
  ["claims.claims[].consulted.pieces[].seq", "seq of the student's event that consulted the display"],
  ["claims.claims[].consulted.pieces[].followsRun", "run number of the last completed run on the page before it"],
  ["claims.claims[].consulted.pieces[].supportSeq", "seq of the support entry that stamped the event"],
  ["claims.claims[].stated.pieces[].seq", "seq of the answer"],
  ["claims.claims[].stated.pieces[].posedSeq", "seq of the posing it answers"],
  ["claims.claims[].stated.pieces[].citedRuns[]", "run number cited by the answer"],
  ["experiences.experiences[].pieces[].seqs[]", "seq of an entry the observation rests on"],
  ["experiences.experiences[].pieces[].run", "run number the observation is about"],
  ["experiences.experiences[].pieces[].supportSeq", "seq of the support entry that stamped the entry"],
]);

function numericPaths(value: unknown, path = "", out = new Set<string>()): Set<string> {
  if (typeof value === "number") out.add(path);
  else if (Array.isArray(value)) for (const v of value) numericPaths(v, `${path}[]`, out);
  else if (value !== null && typeof value === "object") {
    for (const [k, v] of Object.entries(value)) numericPaths(v, path === "" ? k : `${path}.${k}`, out);
  }
  return out;
}

const mapOf = (sim: ClaimMapSim) => (sim === "wildfire-model" ? WILDFIRE_CLAIM_MAP : FLOOD_CLAIM_MAP);

// The synthetic wildfire record with its first run's wind scale factor removed
// (so its wind has no miles per hour) and the starts of its last two runs (a4p4) stamped by a support.
function changed(): EvidenceEntry[] {
  let starts = 0;
  return wildfireSynthetic().map((e) => {
    if (e.kind !== "student-event" || e.name !== "SimulationStarted") return e;
    starts++;
    if (starts === 1) {
      const d = { ...(e.data as Record<string, unknown>) };
      d.wind = { ...(d.wind as Record<string, unknown>), scaleFactor: undefined };
      delete d.windScaleFactor;
      return { ...e, data: d };
    }
    return starts === 7 || starts === 8 ? { ...e, assistance: "cued", supportSeq: 1 } : e;
  });
}

function outputs(): { name: string; out: unknown }[] {
  const all = loadedFixtures().map((f) => {
    const entries = f.entries();
    return { name: f.name, out: { claims: deriveClaimStates(entries, mapOf(f.sim)), experiences: deriveExperiences(entries, mapOf(f.sim)) } };
  });
  const c = changed();
  all.push({ name: "changed", out: { claims: deriveClaimStates(c, WILDFIRE_CLAIM_MAP), experiences: deriveExperiences(c, WILDFIRE_CLAIM_MAP) } });
  return all;
}

describe("no field of ClaimEvidenceStates or ExperienceFacts is a score, level, rank, weight or verdict", () => {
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

  it("every meaning is a seq, a run number, a zone index or a wind speed as recorded, and names no score", () => {
    for (const meaning of NUMERIC_FIELDS.values()) {
      expect(meaning).toMatch(/^(seq|run number|zone index|wind speed)/);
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
    const bad = [...keys].filter((k) => /^(score|level|percent|percentage|average|grade|rank|ranking|priority|weight|strength|count|total|correct|incorrect|good|bad|should|next|nextMove|recommended|verdict|mastery|met|threshold)$/i.test(k));
    expect(bad).toEqual([]);
  });

  it("the check bites: an added score is caught", () => {
    const o = all[0]!.out as { claims: { claims: object[] } };
    const bad = { ...o, claims: { ...o.claims, claims: [{ ...o.claims.claims[0], score: 3 }] } };
    expect([...numericPaths(bad)].filter((p) => !NUMERIC_FIELDS.has(p))).toEqual(["claims.claims[].score"]);
  });
});
