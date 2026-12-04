// Plan 012, unit G11: the claims part of both snapshots.
//  - the schemas: each regenerates to identical bytes on two builds, and the
//    checked-in files are those bytes (the files' own tests pin them too);
//  - every snapshot of every fixture, taken with the claim table (with and
//    without interest), validates against its simulation's schema;
//  - exact: an unknown key at any depth of the part fails, and so does text
//    put where an id or a closed word belongs ("no words");
//  - no words: every string of the part is an id, a page id, a closed word or a
//    setting's value as the simulation labels it; no statement wording; no
//    key named like text;
//  - no score: every number of the part sits at a listed path;
//  - it is the folds: the reach and the menus equal G8's and G10's outputs, the
//    states and experiences are G6's and G7's with sentences dropped;
//  - plan 012, G12 (the owner's decision on G11's size question): menus only
//    for the claims the caller names (`menusFor`); none named, none carried;
//  - interest is echoed as supplied, never derived, and ids only;
//  - two fixtures' parts are pinned whole (fixtures/claims-map/snapshots/
//    <name>.claims.json; HAZBOT_WRITE_FIXTURES=1 rewrites them).
import { readFileSync, writeFileSync } from "node:fs";
import {
  FLOOD_CLAIM_MAP,
  FLOOD_CLAIM_PATHS,
  FLOOD_STATEMENTS,
  MOVES,
  WILDFIRE_CLAIM_MAP,
  WILDFIRE_CLAIM_PATHS,
  WILDFIRE_STATEMENTS,
  type ClaimsSnapshot,
  type ClaimMapSim,
} from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { checkSchema } from "../engine/external/schema-check";
import { buildSnapshotSchema } from "../engine/external/snapshot-schema";
import wildfireSchema from "../engine/external/snapshot.schema.json";
import { buildFloodSnapshotSchema } from "../sims/flooding-model/facts/snapshot-schema";
import floodSchema from "../sims/flooding-model/facts/snapshot.schema.json";
import { deriveAffordanceUse } from "./affordances";
import { deriveExperiences } from "./experiences";
import { ROOT } from "./load.testkit";
import { menusOf, reachOf } from "./reach-fixtures.testkit";
import { SNAPSHOTS_DIR_NAME, snapshotCases, snapshotText, type SnapshotCase } from "./snapshot-cases.testkit";
import { MOVE_CHANNELS, PAGE_SWITCHES, buildClaimsPart, claimsPartSchema } from "./snapshot-part";
import { deriveClaimStates } from "./state";

const text = (x: unknown) => JSON.stringify(x, null, 2) + "\n";
const schemaOf = (sim: ClaimMapSim) => (sim === "wildfire-model" ? wildfireSchema : floodSchema) as Record<string, unknown>;
const mapOf = (sim: ClaimMapSim) => (sim === "wildfire-model" ? WILDFIRE_CLAIM_MAP : FLOOD_CLAIM_MAP);
const pathsOf = (sim: ClaimMapSim) => (sim === "wildfire-model" ? WILDFIRE_CLAIM_PATHS : FLOOD_CLAIM_PATHS);
const partOf = (c: SnapshotCase, interest?: { settings?: string[]; statements?: string[] }, menusFor?: readonly string[] | "all"): ClaimsSnapshot =>
  (c.snapshot({ ...(interest ? { interest } : {}), ...(menusFor ? { menusFor } : {}) }) as { claims?: ClaimsSnapshot }).claims!;
// One interest per simulation, ids its triads name (the owner's example on flood: storm length).
const INTEREST: Record<ClaimMapSim, { settings: string[]; statements: string[] }> = {
  "wildfire-model": { settings: ["wind-speed"], statements: ["ST-W-037"] },
  "flooding-model": { settings: ["storm-length"], statements: ["ST-F-008"] },
};

describe("the schemas", () => {
  it("each regenerates to identical bytes on two builds, and the checked-in files are those bytes", () => {
    for (const [build, file] of [
      [buildSnapshotSchema, "../engine/external/snapshot.schema.json"],
      [buildFloodSnapshotSchema, "../sims/flooding-model/facts/snapshot.schema.json"],
    ] as const) {
      const first = text(build());
      const second = text(build());
      expect(second).toBe(first);
      expect(readFileSync(new URL(file, import.meta.url), "utf8")).toBe(first);
    }
    for (const sim of ["wildfire-model", "flooding-model"] as const) {
      expect(text(claimsPartSchema({ map: mapOf(sim), paths: pathsOf(sim) }))).toBe(text(claimsPartSchema({ map: mapOf(sim), paths: pathsOf(sim) })));
    }
  });

  it("`claims` is an optional key of both, defined by the claims-* definitions, and never required", () => {
    for (const s of [wildfireSchema, floodSchema] as Record<string, any>[]) {
      expect(s.properties.claims).toEqual({ $ref: "#/$defs/claims-snapshot" });
      expect(s.required).not.toContain("claims");
      expect(Object.keys(s.$defs).filter((k) => k.startsWith("claims-")).length).toBeGreaterThan(20);
    }
  });

  it("names every channel and switch the moves table uses", () => {
    expect([...new Set(MOVES.flatMap((m) => m.channels))].filter((c) => !MOVE_CHANNELS.includes(c))).toEqual([]);
    expect([...new Set(MOVES.flatMap((m) => m.switches))].filter((s) => !PAGE_SWITCHES.includes(s))).toEqual([]);
  });
});

describe("every snapshot of every fixture, taken with the claim table", () => {
  for (const c of snapshotCases()) {
    it(`${c.name}: validates with and without interest and named menus, is plain JSON, the same twice, and is the folds' output`, () => {
      const map = mapOf(c.sim);
      for (const interest of [undefined, INTEREST[c.sim]]) {
        for (const menusFor of [undefined, "all" as const]) {
          const supplied = { ...(interest ? { interest } : {}), ...(menusFor ? { menusFor } : {}) };
          const s = c.snapshot(supplied);
          expect(checkSchema(schemaOf(c.sim), s)).toEqual([]);
          expect(JSON.parse(JSON.stringify(s))).toEqual(s);
          expect(JSON.stringify(c.snapshot(supplied))).toBe(JSON.stringify(s));
        }
      }
      // G12: none named, none carried; the reach is the same either way.
      const bare = partOf(c);
      expect(bare.menusFor).toEqual([]);
      expect(bare.menus).toEqual([]);
      const part = partOf(c, undefined, "all");
      expect({ ...part, menusFor: [], menus: [] }).toEqual(bare);
      const entries = c.entries();
      const reach = reachOf(c.sim, entries, c.page);
      // G8 and G10, unchanged.
      expect(part.sim).toBe(c.sim);
      expect(part.page).toBe(c.page);
      expect(part.reach.withinReach).toEqual(reach.withinReach);
      expect(part.reach.claims).toEqual(reach.claims.map((x) => ({ id: x.id, inReach: x.inReach, evidence: x.evidence, reveals: x.page.reveals, outOfReachBecause: x.outOfReachBecause })));
      expect(part.menusFor).toEqual(reach.withinReach);
      // Plan 012, G14: the menus are derived with the affordance facts, which the part also carries; plan 012 R1:
      // and with G7's experience facts, so each triad's experience names are evaluated (the approved mapping).
      const affordanceUse = deriveAffordanceUse(entries, c.sim);
      expect(part.affordances).toEqual(affordanceUse.affordances);
      expect(part.menus).toEqual(Object.values(menusOf(c.sim, reach, { affordanceUse, experiences: deriveExperiences(entries, map)! })));
      expect(part.menus.map((m) => m.claim)).toEqual(reach.withinReach);
      // G6 with sentences dropped: the same pieces, `limited` for any limit.
      const states = deriveClaimStates(entries, map)!;
      expect(part.states.map((x) => x.id)).toEqual(map.claims.map((x) => x.id));
      states.claims.forEach((st, i) => {
        for (const h of ["predicted", "produced", "consulted", "stated"] as const) {
          const full = st[h];
          expect(part.states[i]![h]).toEqual(full.derivable ? { derivable: true, limited: full.limits.length > 0, pieces: JSON.parse(JSON.stringify(full.pieces)) } : { derivable: false });
        }
      });
      // G7 with sentences and details dropped.
      const ex = deriveExperiences(entries, map)!;
      expect(part.experiences.map((x) => x.id)).toEqual([...ex.experiences, ...ex.skills].map((x) => x.id));
      expect(part.experiences.map((x) => (x.observable ? x.pieces.flatMap((p) => p.seqs) : null))).toEqual(
        [...ex.experiences, ...ex.skills].map((x) => (x.observable ? x.pieces.flatMap((p) => p.seqs) : null)),
      );
      // Interest: not supplied, so null and nothing matched.
      expect(part.interest).toBeNull();
      expect(part.menus.every((m) => !m.interestSupplied && m.triads.every((t) => t.interestSettings.length === 0 && t.interestStatements.length === 0))).toBe(true);
    });
  }
});

// Every string of a value with its path, and every key.
function strings(x: unknown, at = "$", out: [string, string][] = []): [string, string][] {
  if (typeof x === "string") out.push([at, x]);
  else if (Array.isArray(x)) x.forEach((v, i) => strings(v, `${at}[${i}]`, out));
  else if (x !== null && typeof x === "object") for (const [k, v] of Object.entries(x)) strings(v, `${at}.${k}`, out);
  return out;
}
function keys(x: unknown, out = new Set<string>()): Set<string> {
  if (Array.isArray(x)) x.forEach((v) => keys(v, out));
  else if (x !== null && typeof x === "object") for (const [k, v] of Object.entries(x)) (out.add(k), keys(v, out));
  return out;
}

describe("no words in the part", () => {
  const wordings = [...WILDFIRE_STATEMENTS, ...FLOOD_STATEMENTS].map((s) => s.words);
  // Setting values as the simulation labels them (G3's groups): the only strings that may hold a space.
  const values = (sim: ClaimMapSim) =>
    new Set(
      mapOf(sim).claims.flatMap((c) =>
        c.reveal.kind === "conditions" ? [...c.reveal.vary.flatMap((v) => v.compare.flat()), ...c.reveal.hold.flatMap((h) => ("values" in h ? h.values : []))].map(String) : [],
      ),
    );

  it("every string is an id, a page, a closed word or a setting's label; no statement wording; no key named like text", () => {
    for (const c of snapshotCases()) {
      const part = partOf(c, INTEREST[c.sim], "all");
      const vs = values(c.sim);
      for (const [at, s] of strings(part)) {
        expect(wordings, `${c.name} ${at}`).not.toContain(s);
        if (/\s/.test(s)) expect(vs.has(s), `${c.name} ${at}: ${JSON.stringify(s)}`).toBe(true);
        expect(s.length, `${c.name} ${at}`).toBeLessThanOrEqual(40);
      }
      const named = [...keys(part)].filter((k) => /^(text|words|because|reason|reasons|what|detail|note|notes|cue|cues|quote|prediction|answer|label)$/i.test(k));
      expect(named, c.name).toEqual([]);
    }
  });

  it("the schema is exact: an unknown key at any depth, or text where an id belongs, fails", () => {
    for (const c of snapshotCases().filter((x) => x.name === "claims-wildfire-synthetic" || x.name === "claims-flood-synthetic")) {
      const s = c.snapshot({ interest: INTEREST[c.sim], menusFor: "all" }) as unknown as Record<string, any>;
      const schema = schemaOf(c.sim);
      expect(checkSchema(schema, s)).toEqual([]);
      const cl = s.claims;
      const fail = (claims: unknown, needle: string) => expect(checkSchema(schema, { ...s, claims }).join(" | "), needle).toContain(needle);
      const typed = "I think the fire went faster up the hill";
      fail({ ...cl, text: typed }, "unknown key text");
      fail({ ...cl, interest: { ...cl.interest, text: typed } }, "unknown key text");
      fail({ ...cl, interest: { ...cl.interest, statements: [typed] } }, "$.claims.interest.statements[0]: not one of the allowed values");
      const st = cl.states.findIndex((x: any) => x.produced.derivable && x.produced.pieces.length > 0);
      const states = (patch: (x: any) => any) => cl.states.map((x: any, i: number) => (i === st ? patch(x) : x));
      fail({ ...cl, states: states((x) => ({ ...x, words: typed })) }, "unknown key words");
      fail({ ...cl, states: states((x) => ({ ...x, produced: { ...x.produced, reasons: [typed] } })) }, "claims.states");
      fail({ ...cl, states: states((x) => ({ ...x, produced: { ...x.produced, pieces: [{ ...x.produced.pieces[0], note: typed }] } })) }, "claims.states");
      fail({ ...cl, experiences: [{ ...cl.experiences[0], detail: [typed] }, ...cl.experiences.slice(1)] }, "claims.experiences[0]");
      fail({ ...cl, reach: { ...cl.reach, withinReach: [typed] } }, "$.claims.reach.withinReach[0]: not one of the allowed values");
      fail({ ...cl, menusFor: [typed] }, "$.claims.menusFor[0]: not one of the allowed values");
      fail({ ...cl, reach: { ...cl.reach, claims: [{ ...cl.reach.claims[0], reason: typed }, ...cl.reach.claims.slice(1)] } }, "unknown key reason");
      const m0 = cl.menus[0];
      fail({ ...cl, menus: [{ ...m0, items: [{ ...m0.items[0], words: typed }, ...m0.items.slice(1)] }, ...cl.menus.slice(1)] }, "unknown key words");
      fail({ ...cl, menus: [{ ...m0, items: [{ ...m0.items[0], about: [typed] }, ...m0.items.slice(1)] }, ...cl.menus.slice(1)] }, "about[0]: not one of the allowed values");
      fail({ ...cl, menus: [{ ...m0, choice: m0.items[0].move }, ...cl.menus.slice(1)] }, "unknown key choice");
      if (m0.triads.length > 0) fail({ ...cl, menus: [{ ...m0, triads: [{ ...m0.triads[0], cue: typed }] }, ...cl.menus.slice(1)] }, "unknown key cue");
      fail({ ...cl, menus: [{ ...m0, items: [{ ...m0.items[0], move: "action:hold-the-student" }, ...m0.items.slice(1)] }, ...cl.menus.slice(1)] }, "move: not one of the allowed values");
    }
  });
});

describe("no score in the part: every number sits at a listed path", () => {
  const NUMERIC = new Map<string, string>([
    ["states[].predicted.pieces[].seq", "seq of the thinking version or the Wonder answer"],
    ["states[].predicted.pieces[].posedSeq", "seq of the posing the Wonder answers"],
    ["states[].predicted.pieces[].supportSeq", "seq of a support entry that stamped it"],
    ...["run", "runs[]"].flatMap((r): [string, string][] => [
      [`states[].produced.pieces[].${r}.run`, "run number (1-based, completed runs on the page)"],
      [`states[].produced.pieces[].${r}.startedSeq`, "seq of the run's SimulationStarted"],
      [`states[].produced.pieces[].${r}.endedSeq`, "seq of the run's natural end"],
      [`states[].produced.pieces[].${r}.supportSeq`, "seq of the support entry that stamped the run's start"],
    ]),
    ["states[].produced.pieces[].zones[]", "zone index (0-based)"],
    ["states[].produced.pieces[].differsOn[].from", "wind speed in miles per hour as the run recorded it"],
    ["states[].produced.pieces[].differsOn[].to", "wind speed in miles per hour as the run recorded it"],
    ["states[].produced.pieces[].values[].value", "a setting's value as the run recorded it"],
    ["states[].consulted.pieces[].seq", "seq of the student's event"],
    ["states[].consulted.pieces[].followsRun", "run number of the last completed run before it"],
    ["states[].consulted.pieces[].supportSeq", "seq of the support entry that stamped the event"],
    ["states[].stated.pieces[].seq", "seq of the answer"],
    ["states[].stated.pieces[].posedSeq", "seq of the posing it answers"],
    ["states[].stated.pieces[].supportSeq", "seq of the support entry that stamped the answer"],
    ["states[].stated.pieces[].citedRuns[]", "run number cited by the answer"],
    ["experiences[].pieces[].seqs[]", "seq of an entry the observation rests on"],
    ["experiences[].pieces[].run", "run number the observation is about"],
    ["experiences[].pieces[].supportSeq", "seq of the support entry that stamped the entry"],
    ["menus[].items[].rung", "ladder rung: the least help the move gives, a property of the move"],
    // Plan 012, G14.
    ["affordances[].pieces[].seq", "seq of the student's entry that shows the affordance used or consulted"],
  ]);
  const numeric = (x: unknown, path = "", out = new Set<string>()): Set<string> => {
    if (typeof x === "number") out.add(path);
    else if (Array.isArray(x)) x.forEach((v) => numeric(v, `${path}[]`, out));
    else if (x !== null && typeof x === "object") for (const [k, v] of Object.entries(x)) numeric(v, path === "" ? k : `${path}.${k}`, out);
    return out;
  };
  it("over every fixture's part", () => {
    const unlisted = new Set<string>();
    for (const c of snapshotCases()) for (const p of numeric(partOf(c, INTEREST[c.sim], "all"))) if (!NUMERIC.has(p)) unlisted.add(p);
    expect([...unlisted]).toEqual([]);
    for (const k of NUMERIC.keys()) expect(k).not.toMatch(/score|level|rank|weight|percent|average|count|total/i);
  });
});

describe("interest is an input: echoed as supplied, never derived, ids only", () => {
  const wf = snapshotCases().find((c) => c.name === "claims-wildfire-synthetic")!;
  const fl = snapshotCases().find((c) => c.name === "claims-flood-synthetic")!;

  it("not supplied: null, though the record shows settings varied and statements answered", () => {
    expect(partOf(wf).interest).toBeNull();
    expect(partOf(fl).interest).toBeNull();
  });

  it("supplied: echoed, and the menus' triads report what matched (flood: storm length, the owner's example)", () => {
    const p = partOf(fl, { settings: ["storm-length"] }, ["ST-F-008"]);
    expect(p.interest).toEqual({ settings: ["storm-length"], statements: [] });
    const m = p.menus.find((x) => x.claim === "ST-F-008")!;
    expect(m.interestSupplied).toBe(true);
    expect(m.triads.map((t) => [t.triad, t.interestSettings])).toEqual([
      ["TR-F-03", ["storm-length"]],
      ["TR-F-04", ["storm-length"]],
    ]);
  });

  it("anything but ids is refused, never carried", () => {
    const entries = wf.entries();
    const input = { map: WILDFIRE_CLAIM_MAP, paths: WILDFIRE_CLAIM_PATHS };
    expect(() => buildClaimsPart(entries, wf.page, { ...input, interest: { statements: ["I wonder about wind"] } })).toThrow(/interest names no setting or statement/);
    expect(() => buildClaimsPart(entries, wf.page, { ...input, interest: { settings: ["rain-amount"] } })).toThrow(/interest names no setting/);
  });
});

describe("plan 012, G12: menus only for the claims the caller names", () => {
  const wf = snapshotCases().find((c) => c.name === "claims-wildfire-synthetic")!;
  const input = { map: WILDFIRE_CLAIM_MAP, paths: WILDFIRE_CLAIM_PATHS };

  it("a named subset carries exactly those menus, in withinReach order; a named claim not within reach carries none and is still echoed", () => {
    const all = buildClaimsPart(wf.entries(), wf.page, { ...input, menusFor: partOf(wf).reach.withinReach });
    // a4p4: ST-W-050 and ST-W-016 within reach (named out of order); ST-W-021 is not within reach.
    const p = buildClaimsPart(wf.entries(), wf.page, { ...input, menusFor: ["ST-W-050", "ST-W-021", "ST-W-016"] });
    expect(p.reach.withinReach).toEqual(["ST-W-016", "ST-W-018", "ST-W-022", "ST-W-036", "ST-W-049", "ST-W-050"]);
    expect(p.menusFor).toEqual(["ST-W-050", "ST-W-021", "ST-W-016"]);
    expect(p.menus.map((m) => m.claim)).toEqual(["ST-W-016", "ST-W-050"]);
    expect(p.menus).toEqual(all.menus.filter((m) => m.claim === "ST-W-016" || m.claim === "ST-W-050"));
    expect(p.reach).toEqual(all.reach);
    expect(p.states).toEqual(all.states);
  });

  it("anything but a claim id of the map is refused, never carried", () => {
    expect(() => buildClaimsPart(wf.entries(), wf.page, { ...input, menusFor: ["ST-F-008"] })).toThrow(/menusFor names no claim of the wildfire-model map/);
    expect(() => buildClaimsPart(wf.entries(), wf.page, { ...input, menusFor: ["show me everything"] })).toThrow(/menusFor names no claim/);
  });
});

describe("two parts pinned whole, no menus named (HAZBOT_WRITE_FIXTURES=1 rewrites them)", () => {
  for (const name of ["claims-wildfire-synthetic", "claims-flood-synthetic"]) {
    it(name, () => {
      const c = snapshotCases().find((x) => x.name === name)!;
      const file = new URL(`${SNAPSHOTS_DIR_NAME}${name}.claims.json`, ROOT);
      const got = snapshotText(partOf(c));
      if (process.env.HAZBOT_WRITE_FIXTURES === "1") writeFileSync(file, got);
      expect(got).toBe(readFileSync(file, "utf8"));
    });
  }
});
