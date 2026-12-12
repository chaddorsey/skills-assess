// Plan 030, unit WR: wildfire's claim readers (./claims.ts) on SYNTHETIC records, rule by rule, each shown settled and
// not settled. Each case names the condition it pins; the mutation check of docs/completion/030-WR.md removed each
// rule's key condition in turn and saw at least one case here fail. Also: the readers' list against
// reader-status.json, G1's truth and G3's reveal (a sync check, so the three files cannot drift apart).
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { EvidenceEntry } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import {
  WILDFIRE_CLAIM_READER_IDS,
  WILDFIRE_CLAIM_RULES,
  deriveWildfireClaimReadings,
  wildfireClaimReadings,
  wildfireClaimsIntroReader,
  wildfireRunView,
} from "./claims";
import { WILDFIRE_WIND_READER_IDS } from "./wind";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../../../..");
const json = (f: string) => JSON.parse(readFileSync(path.join(ROOT, f), "utf8"));

// ---- A tiny record builder (entries as the record writes them).
interface Z { terrainType: string; vegetation: string; droughtLevel: string }
interface S { x: number; y: number; zoneIdx?: number; tpi?: number[] }
const BOTTOM = [-900, -700, -500];
const TOP = [900, 700, 500];
const FLAT = [-3, 1, 2];
const MS: Z = { terrainType: "Mountains", vegetation: "Shrub", droughtLevel: "Mild Drought" };
const PS = (vegetation = "Shrub", droughtLevel = "Mild Drought"): Z => ({ terrainType: "Plains", vegetation, droughtLevel });
const started = (zones: Z[], sparks: S[], windSpeed = 0) => ({
  zones,
  zonesCount: zones.length,
  sparks,
  heightmapMaxElevation: 20000,
  tpiMarginFraction: 0.02,
  windSpeed,
  windDirection: 0,
  wind: { speed: windSpeed, direction: 0, scaleFactor: 0.2 },
});
const zone = (zoneIndex: number, maxBurnRate: number, burnedAcres = 1000, burnRates = [maxBurnRate / 2, maxBurnRate]) => ({ zoneIndex, burnPercentage: 1, burnedAcres, burnRates, maxBurnRate, timeOfMaxBurnRate: 2 });
const outcome = (...zones: ReturnType<typeof zone>[]) => ({ outcome: { durationMinutes: 600, durationHours: 10, zones, towns: [] } });

class Rec {
  entries: EvidenceEntry[] = [];
  seq = 0;
  constructor(public page = "a2p5") {}
  ev(name: string, data: unknown = null): number {
    this.seq += 1;
    this.entries.push({ seq: this.seq, at: 1000 + this.seq, rung: this.page, kind: "student-event", name, data, actor: "student", causeSeq: null, assistance: "unaided", supportSeq: null } as unknown as EvidenceEntry);
    return this.seq;
  }
  start(zones: Z[], sparks: S[], wind = 0): number {
    return this.ev("SimulationStarted", started(zones, sparks, wind));
  }
  end(o: unknown): number {
    return this.ev("SimulationEnded", { reason: "ByItself", ...(o as object) });
  }
  pause(o: unknown): number {
    return this.ev("SimulationStopped", o);
  }
}
const claims = (r: Rec, s: number, bound: number | null = null) => wildfireClaimReadings(r.entries, s, bound).map((x) => `${x.claim}:${x.verdict}`);
const SPARK_FALSE = ["ST-W-003", "ST-W-008", "ST-W-012", "ST-W-013", "ST-W-014", "ST-W-015", "ST-W-020"];

// ---- SPARK (ST-W-011 and the statements read through it; ST-W-008 with the wind at 0).
const a2p5 = (bottomRate: number, topRate: number, opts: { wind?: number; zones?: Z[]; sparks?: S[] } = {}) => {
  const r = new Rec("a2p5");
  const s = r.start(opts.zones ?? [MS, MS], opts.sparks ?? [{ x: 0.25, y: 0.5, zoneIdx: 0, tpi: BOTTOM }, { x: 0.75, y: 0.5, zoneIdx: 1, tpi: TOP }], opts.wind ?? 0);
  r.end(outcome(zone(0, bottomRate), zone(1, topRate)));
  return { r, s };
};

describe("plan 030 WR: the spark comparison (ST-W-011's reveal)", () => {
  it("bottom faster: supports ST-W-011 and discounts every false statement read through it (and ST-W-008 at 0 mph)", () => {
    const { r, s } = a2p5(1.2, 0.8);
    expect(claims(r, s).sort()).toEqual(["ST-W-011:supports", ...SPARK_FALSE.map((c) => `${c}:discounts`)].sort());
  });
  it("top faster: discounts ST-W-011 and settles no false statement", () => {
    const { r, s } = a2p5(0.8, 1.2);
    expect(claims(r, s)).toEqual(["ST-W-011:discounts"]);
  });
  it("equal steepest hours: nothing", () => {
    const { r, s } = a2p5(1, 1);
    expect(claims(r, s)).toEqual([]);
  });
  it("the wind not at 0: ST-W-008 (its own reveal holds 0 mph) is not read; the others are", () => {
    const { r, s } = a2p5(1.2, 0.8, { wind: 2 });
    expect(claims(r, s)).not.toContain("ST-W-008:discounts");
    expect(claims(r, s)).toContain("ST-W-011:supports");
    expect(claims(r, s)).toContain("ST-W-003:discounts");
  });
  it("not Mountains (the reveal holds terrain at Mountains): nothing", () => {
    const { r, s } = a2p5(1.2, 0.8, { zones: [{ ...MS, terrainType: "Foothills" }, { ...MS, terrainType: "Foothills" }] });
    expect(claims(r, s)).toEqual([]);
  });
  it("the zones also differ in drought: nothing", () => {
    const { r, s } = a2p5(1.2, 0.8, { zones: [MS, { ...MS, droughtLevel: "Medium Drought" }] });
    expect(claims(r, s)).toEqual([]);
  });
  it("both sparks at the bottom, or one with no tpi: nothing", () => {
    expect(claims(...Object.values(a2p5(1.2, 0.8, { sparks: [{ x: 0.25, y: 0.5, zoneIdx: 0, tpi: BOTTOM }, { x: 0.75, y: 0.5, zoneIdx: 1, tpi: BOTTOM }] })) as [Rec, number])).toEqual([]);
    expect(claims(...Object.values(a2p5(1.2, 0.8, { sparks: [{ x: 0.25, y: 0.5, zoneIdx: 0 }, { x: 0.75, y: 0.5, zoneIdx: 1, tpi: TOP }] })) as [Rec, number])).toEqual([]);
  });
  it("two sparks in one zone: nothing", () => {
    const { r, s } = a2p5(1.2, 0.8, { sparks: [{ x: 0.25, y: 0.5, zoneIdx: 0, tpi: BOTTOM }, { x: 0.3, y: 0.5, zoneIdx: 0, tpi: TOP }] });
    expect(claims(r, s)).toEqual([]);
  });
  it("a tool during the run (the reveal holds the tools; one run's zones pair only with no tool): nothing", () => {
    for (const tool of ["FireLineAdded", "Helitack", "FireLineUpdated"]) {
      const r = new Rec();
      const s = r.start([MS, MS], [{ x: 0.25, y: 0.5, zoneIdx: 0, tpi: BOTTOM }, { x: 0.75, y: 0.5, zoneIdx: 1, tpi: TOP }]);
      r.ev(tool, { x: 0.3, y: 0.3 });
      r.end(outcome(zone(0, 1.2), zone(1, 0.8)));
      expect(claims(r, s), tool).toEqual([]);
    }
  });
  it("a setting changed during the run, or a resume that logged other sparks: nothing", () => {
    for (const name of ["ZoneUpdated", "WindUpdated", "SparkPlaced", "ZonesCountChanged"]) {
      const r = new Rec();
      const s = r.start([MS, MS], [{ x: 0.25, y: 0.5, zoneIdx: 0, tpi: BOTTOM }, { x: 0.75, y: 0.5, zoneIdx: 1, tpi: TOP }]);
      r.pause(outcome(zone(0, 0.5), zone(1, 0.4)));
      r.ev(name, {});
      r.end(outcome(zone(0, 1.2), zone(1, 0.8)));
      expect(claims(r, s), name).toEqual([]);
    }
    const r = new Rec();
    const s = r.start([MS, MS], [{ x: 0.25, y: 0.5, zoneIdx: 0, tpi: BOTTOM }, { x: 0.75, y: 0.5, zoneIdx: 1, tpi: TOP }]);
    r.pause(outcome(zone(0, 0.5), zone(1, 0.4)));
    r.start([MS, MS], [{ x: 0.25, y: 0.5, zoneIdx: 0, tpi: BOTTOM }, { x: 0.7, y: 0.5, zoneIdx: 1, tpi: TOP }]);
    r.end(outcome(zone(0, 1.2), zone(1, 0.8)));
    expect(claims(r, s)).toEqual([]);
    expect(wildfireRunView(r.entries, s)!.unfair[0]).toMatch(/resume/);
  });
  it("a resume with the same setup continues the run; a saved moment reads only up to its pause", () => {
    const r = new Rec();
    const s = r.start([MS, MS], [{ x: 0.25, y: 0.5, zoneIdx: 0, tpi: BOTTOM }, { x: 0.75, y: 0.5, zoneIdx: 1, tpi: TOP }]);
    const p = r.pause(outcome(zone(0, 0.3), zone(1, 0.4)));
    r.start([MS, MS], [{ x: 0.25, y: 0.5, zoneIdx: 0, tpi: BOTTOM }, { x: 0.75, y: 0.5, zoneIdx: 1, tpi: TOP }]);
    const e = r.end(outcome(zone(0, 1.2), zone(1, 0.8)));
    expect(claims(r, s)).toContain("ST-W-011:supports");
    expect(wildfireClaimReadings(r.entries, s)[0]).toMatchObject({ how: "natural end", seq: e, run: 1 });
    expect(claims(r, s, p)).toEqual(["ST-W-011:discounts"]);
    expect(wildfireClaimReadings(r.entries, s, p)[0]).toMatchObject({ how: "pause", seq: p, run: 1 });
    // A bound before any outcome: nothing.
    expect(claims(r, s, s)).toEqual([]);
  });
  it("a run cut by Restart is read at its cut (a slope read); a run that is not the given one is not read", () => {
    const r = new Rec();
    const s = r.start([MS, MS], [{ x: 0.25, y: 0.5, zoneIdx: 0, tpi: BOTTOM }, { x: 0.75, y: 0.5, zoneIdx: 1, tpi: TOP }]);
    r.ev("SimulationEnded", { reason: "SimulationRestarted", ...outcome(zone(0, 1.2), zone(1, 0.8)) });
    const s2 = r.start([MS, MS], [{ x: 0.25, y: 0.5, zoneIdx: 0, tpi: TOP }, { x: 0.75, y: 0.5, zoneIdx: 1, tpi: BOTTOM }]);
    r.end(outcome(zone(0, 1.2), zone(1, 0.8)));
    const cut = wildfireClaimReadings(r.entries, s);
    expect(cut.map((x) => [x.claim, x.verdict, x.how, x.run]).find((x) => x[0] === "ST-W-011")).toEqual(["ST-W-011", "supports", "cut", null]);
    expect(claims(r, s2)).toEqual(["ST-W-011:discounts"]);
    expect(wildfireClaimReadings(r.entries, s2)[0]).toMatchObject({ run: 1, how: "natural end" });
  });
});

// ---- DROUGHT (ST-W-001).
const a2p3 = (zones: Z[], rates: number[], sparks?: S[]) => {
  const r = new Rec("a2p3");
  const s = r.start(zones, sparks ?? zones.map((_, i) => ({ x: (i + 0.5) / zones.length, y: 0.5, zoneIdx: i, tpi: FLAT })));
  r.end(outcome(...rates.map((x, i) => zone(i, x))));
  return { r, s };
};

describe("plan 030 WR: the drought comparison (ST-W-001's reveal)", () => {
  it("the drier zone's line steeper: supports ST-W-001; the moister's: discounts it", () => {
    let t = a2p3([PS(), PS("Shrub", "Medium Drought")], [0.5, 0.9]);
    expect(claims(t.r, t.s)).toEqual(["ST-W-001:supports"]);
    t = a2p3([PS("Shrub", "Medium Drought"), PS()], [0.5, 0.9]);
    expect(claims(t.r, t.s)).toEqual(["ST-W-001:discounts"]);
    t = a2p3([PS(), PS("Shrub", "Medium Drought")], [0.9, 0.9]);
    expect(claims(t.r, t.s)).toEqual([]);
  });
  it("the zones also differ in vegetation, or in nothing: nothing", () => {
    let t = a2p3([PS(), PS("Grass", "Medium Drought")], [0.5, 0.9]);
    expect(claims(t.r, t.s)).toEqual([]);
    t = a2p3([PS(), PS()], [0.5, 0.9]);
    expect(claims(t.r, t.s)).toEqual([]);
  });
  it("the sparks stand differently on the land, or not one per zone: nothing", () => {
    let t = a2p3([PS(), PS("Shrub", "Medium Drought")], [0.5, 0.9], [{ x: 0.25, y: 0.5, zoneIdx: 0, tpi: FLAT }, { x: 0.75, y: 0.5, zoneIdx: 1, tpi: TOP }]);
    expect(claims(t.r, t.s)).toEqual([]);
    t = a2p3([PS(), PS("Shrub", "Medium Drought")], [0.5, 0.9], [{ x: 0.25, y: 0.5, zoneIdx: 0, tpi: FLAT }, { x: 0.3, y: 0.5, zoneIdx: 0, tpi: FLAT }]);
    expect(claims(t.r, t.s)).toEqual([]);
  });
  it("three zones: every pair at different levels must agree", () => {
    let t = a2p3([PS("Shrub", "No Drought"), PS(), PS("Shrub", "Medium Drought")], [0.2, 0.5, 0.9]);
    expect(claims(t.r, t.s)).toEqual(["ST-W-001:supports"]);
    t = a2p3([PS("Shrub", "No Drought"), PS(), PS("Shrub", "Medium Drought")], [0.2, 0.95, 0.9]);
    expect(claims(t.r, t.s)).toEqual([]);
    // A pair of twins beside a third is a replicate, not a confound: Mild, Mild, Medium.
    t = a2p3([PS(), PS(), PS("Shrub", "Medium Drought")], [0.2, 0.3, 0.9]);
    expect(claims(t.r, t.s)).toEqual(["ST-W-001:supports"]);
  });
  it("read at a pause too (a slope read)", () => {
    const r = new Rec("a2p3");
    const s = r.start([PS(), PS("Shrub", "Medium Drought")], [{ x: 0.25, y: 0.5, zoneIdx: 0, tpi: FLAT }, { x: 0.75, y: 0.5, zoneIdx: 1, tpi: FLAT }]);
    r.pause(outcome(zone(0, 0.2), zone(1, 0.4)));
    expect(claims(r, s)).toEqual(["ST-W-001:supports"]);
  });
});

// ---- VEGETATION (ST-W-016 spread; ST-W-018 burns).
const a3p2 = (zones: Z[], z: ReturnType<typeof zone>[], end: "end" | "pause" = "end") => {
  const r = new Rec("a3p2");
  const s = r.start(zones, zones.map((_, i) => ({ x: (i + 0.5) / zones.length, y: 0.5, zoneIdx: i, tpi: FLAT })));
  if (end === "end") r.end(outcome(...z));
  else r.pause(outcome(...z));
  return { r, s };
};
const GSF = [PS("Grass"), PS("Shrub"), PS("Forest")];

describe("plan 030 WR: the vegetation comparisons (ST-W-016, ST-W-018)", () => {
  it("Grass above Forest in slope AND acres, every zone burned: supports ST-W-016, discounts ST-W-018", () => {
    const t = a3p2(GSF, [zone(0, 2, 30000), zone(1, 1, 20000), zone(2, 0.5, 9000)]);
    expect(claims(t.r, t.s).sort()).toEqual(["ST-W-016:supports", "ST-W-018:discounts"]);
  });
  it("slope and acres disagree: ST-W-016 not read (ST-W-018 still is)", () => {
    const t = a3p2(GSF, [zone(0, 2, 8000), zone(1, 1, 20000), zone(2, 0.5, 9000)]);
    expect(claims(t.r, t.s)).toEqual(["ST-W-018:discounts"]);
  });
  it("Forest above Grass in both: discounts ST-W-016", () => {
    const t = a3p2(GSF, [zone(0, 0.4, 8000), zone(1, 1, 20000), zone(2, 0.5, 9000)]);
    expect(claims(t.r, t.s)).toContain("ST-W-016:discounts");
  });
  it("at a pause (both reads need the fire burned out): nothing", () => {
    const t = a3p2(GSF, [zone(0, 2, 30000), zone(1, 1, 20000), zone(2, 0.5, 9000)], "pause");
    expect(claims(t.r, t.s)).toEqual([]);
  });
  it("a zone burned nothing: ST-W-018 not read", () => {
    const t = a3p2(GSF, [zone(0, 2, 30000), zone(1, 1, 20000), zone(2, 0, 0)]);
    expect(claims(t.r, t.s)).toEqual(["ST-W-016:supports"]);
  });
  it("two zones Grass and Forest: ST-W-016 only; three zones without Grass: neither", () => {
    let t = a3p2([PS("Grass"), PS("Forest")], [zone(0, 2, 30000), zone(1, 0.5, 9000)]);
    expect(claims(t.r, t.s)).toEqual(["ST-W-016:supports"]);
    t = a3p2([PS("Shrub"), PS("Shrub"), PS("Forest")], [zone(0, 2, 30000), zone(1, 1, 20000), zone(2, 0.5, 9000)]);
    expect(claims(t.r, t.s)).toEqual([]);
  });
  it("the zones also differ in drought: neither", () => {
    const t = a3p2([PS("Grass"), PS("Shrub"), PS("Forest", "Medium Drought")], [zone(0, 2, 30000), zone(1, 1, 20000), zone(2, 0.5, 9000)]);
    expect(claims(t.r, t.s)).toEqual([]);
  });
});

describe("plan 030 WR: the intro port's shape and the whole-record fold", () => {
  it("shown = supports a true statement or discounts a false one; only on the run's own page", () => {
    const { r, s } = a2p5(1.2, 0.8);
    expect(wildfireClaimsIntroReader(r.entries, "a2p5", s, null).sort()).toEqual(["ST-W-011", ...SPARK_FALSE].sort());
    expect(wildfireClaimsIntroReader(r.entries, "a2p3", s, null)).toEqual([]);
    const t = a2p5(0.8, 1.2);
    expect(wildfireClaimsIntroReader(t.r.entries, "a2p5", t.s, null)).toEqual([]);
  });
  it("deriveWildfireClaimReadings reads every run of the record", () => {
    const r = new Rec();
    r.start([MS, MS], [{ x: 0.25, y: 0.5, zoneIdx: 0, tpi: BOTTOM }, { x: 0.75, y: 0.5, zoneIdx: 1, tpi: TOP }]);
    r.end(outcome(zone(0, 1.2), zone(1, 0.8)));
    r.start([MS, MS], [{ x: 0.25, y: 0.5, zoneIdx: 0, tpi: BOTTOM }, { x: 0.75, y: 0.5, zoneIdx: 1, tpi: TOP }]);
    r.end(outcome(zone(0, 0.8), zone(1, 1.2)));
    expect(deriveWildfireClaimReadings(r.entries).filter((x) => x.claim === "ST-W-011").map((x) => [x.run, x.verdict])).toEqual([
      [1, "supports"],
      [2, "discounts"],
    ]);
  });
  it("the repo's plains fixture (two twin zones, sparks on the flat) settles nothing", () => {
    const es = readFileSync(path.join(ROOT, "fixtures/wildfire-model/evidence-statement.jsonl"), "utf8").trim().split("\n").map((l) => JSON.parse(l) as EvidenceEntry);
    expect(deriveWildfireClaimReadings(es)).toEqual([]);
  });
});

describe("plan 030 WR: the readers agree with reader-status.json, G1 and G3", () => {
  const status = json("docs/pedagogy/store/authored/reader-status.json").sims["wildfire-model"];
  const g1 = new Map<string, unknown>(json("docs/pedagogy/store/authored/claims-wildfire.json").claims.map((c: { id: string; trueInModel: unknown }) => [c.id, c.trueInModel]));
  const g3 = new Map<string, { seeCounterpart?: string }>(json("docs/pedagogy/store/authored/reveal-wildfire.json").entries.map((e: { id: string }) => [e.id, e]));
  it("reader-status.json lists exactly the statements a rule reads, as computable", () => {
    // Plan 030 WR2 (named edit; was WILDFIRE_CLAIM_READER_IDS alone): plus the two-run wind reader's ST-W-006 (./wind.ts).
    expect([...status.computable].sort()).toEqual([...WILDFIRE_CLAIM_READER_IDS, ...WILDFIRE_WIND_READER_IDS].sort());
    expect(status.approximate).toEqual([]);
  });
  it("each rule's truth is G1's and its reveal is the G3 entry the statement points to", () => {
    for (const r of WILDFIRE_CLAIM_RULES) {
      expect(g1.get(r.claim), r.claim).toBe(r.trueInModel);
      expect(g3.get(r.claim)?.seeCounterpart ?? r.claim, r.claim).toBe(r.reveal);
    }
  });
});
