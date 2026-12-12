// Plan 030, unit WR2: the two-run wind reader (./wind.ts, ST-W-006) on SYNTHETIC records, each condition shown settled
// and not settled. The mutation check of docs/completion/030-WR2.md removed each key condition in turn and saw at least
// one case here fail. Also: the rule against G1 (truth) and G3 (ST-W-006's reveal: two runs, wind 0 against 20 mph).
// Plan 030 WP (the owner's round-9 WR2-wind-speeds = any-two): any two DIFFERENT speeds, the faster run burning more
// (named edits: the "speeds other than 0 and 20" case now expects readings; new cases for two windy runs, the
// direction, the same speed, an unknown speed; the G3 case keeps G3's 0 and 20 as one pair the reader takes). The
// mutation check of docs/completion/030-WP.md (030-WP-data/mutations.py) ran over this file.
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { EvidenceEntry } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { WIND_HIGH_MPH, WIND_LOW_MPH, WILDFIRE_WIND_READER_IDS, deriveWildfireWindReadings, wildfireWindReader, wildfireWindReading } from "./wind";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../../../..");
const json = (f: string) => JSON.parse(readFileSync(path.join(ROOT, f), "utf8"));

interface Z { terrainType: string; vegetation: string; droughtLevel: string }
const PS = (droughtLevel = "Mild Drought", vegetation = "Shrub"): Z => ({ terrainType: "Plains", vegetation, droughtLevel });
const FLAT = [-3, 1, 2];
const TOP = [900, 700, 500];
const started = (mph: number, o: { zones?: Z[]; tpi?: number[][]; sparks?: number; direction?: number } = {}) => {
  const zones = o.zones ?? [PS(), PS()];
  const n = o.sparks ?? zones.length;
  return {
    zones,
    zonesCount: zones.length,
    sparks: Array.from({ length: n }, (_, i) => ({ x: (i + 0.5) / zones.length, y: 0.5, zoneIdx: i, tpi: o.tpi?.[i] ?? FLAT })),
    heightmapMaxElevation: 20000,
    tpiMarginFraction: 0.02,
    windSpeed: mph / 5,
    windDirection: o.direction ?? 0,
    wind: { speed: mph / 5, direction: o.direction ?? 0, scaleFactor: 0.2 },
  };
};
const zone = (zoneIndex: number, burnRates: number[]) => ({ zoneIndex, burnPercentage: 1, burnedAcres: 1000, burnRates, maxBurnRate: Math.max(...burnRates), timeOfMaxBurnRate: 1 });
const out = (...zones: ReturnType<typeof zone>[]) => ({ outcome: { durationMinutes: 600, durationHours: 10, zones, towns: [] } });
const CALM = out(zone(0, [0.1, 0.2, 0.1]), zone(1, [0.1, 0.2, 0.1]));
const WINDY = out(zone(0, [0.3, 0.6, 0.4, 0.2]), zone(1, [0.2, 0.5, 0.4]));

class Rec {
  entries: EvidenceEntry[] = [];
  seq = 0;
  page = "a2p4";
  ev(name: string, data: unknown = null): number {
    this.seq += 1;
    this.entries.push({ seq: this.seq, at: 1000 + this.seq, rung: this.page, kind: "student-event", name, data, actor: "student", causeSeq: null, assistance: "unaided", supportSeq: null } as unknown as EvidenceEntry);
    return this.seq;
  }
  run(start: ReturnType<typeof started>, o: ReturnType<typeof out>, close: "end" | "pause" | "cut" = "end", between?: string): number {
    if (this.seq > 0) this.ev("SimulationRestarted");
    const s = this.ev("SimulationStarted", start);
    if (between) this.ev(between, { x: 0.3, y: 0.3 });
    if (close === "end") this.ev("SimulationEnded", { reason: "ByItself", ...o });
    else if (close === "pause") this.ev("SimulationStopped", o);
    else this.ev("SimulationEnded", { reason: "SimulationRestarted", ...o });
    return s;
  }
}
const pair = (a: ReturnType<typeof started>, oa: ReturnType<typeof out>, b: ReturnType<typeof started>, ob: ReturnType<typeof out>, opts: { closeB?: "end" | "pause" | "cut"; between?: string; pageB?: string } = {}) => {
  const r = new Rec();
  const s1 = r.run(a, oa);
  if (opts.pageB) r.page = opts.pageB;
  const s2 = r.run(b, ob, opts.closeB ?? "end", opts.between);
  return { r, s1, s2, reading: wildfireWindReading(r.entries, s1, s2) };
};

describe("plan 030 WR2: the two-run wind reader (ST-W-006)", () => {
  it("0 mph then 20 mph, the windy run ahead in every zone by the last common hour: supports ST-W-006", () => {
    const { reading } = pair(started(0), CALM, started(20), WINDY);
    expect(reading).toMatchObject({ claim: "ST-W-006", verdict: "supports", result: "windier-more" });
    // Zone 1's lines share three hours (the calm run reports three, the windy four): 1.3 against 0.4 thousand acres.
    expect(reading!.detail[0]).toContain("by hour 3");
  });
  it("either order of the two runs", () => {
    expect(pair(started(20), WINDY, started(0), CALM).reading).toMatchObject({ verdict: "supports" });
  });
  it("the windy run behind in every zone: discounts ST-W-006 (the other way)", () => {
    expect(pair(started(0), WINDY, started(20), CALM).reading).toMatchObject({ verdict: "discounts", result: "windier-less" });
  });
  it("the zones disagree, or tie: nothing", () => {
    expect(pair(started(0), CALM, started(20), out(zone(0, [0.3, 0.6, 0.4]), zone(1, [0.05, 0.1, 0.1]))).reading).toBeNull();
    expect(pair(started(0), CALM, started(20), CALM).reading).toBeNull();
  });
  it("WP (any-two): any two different speeds, the faster run read as the windier one", () => {
    expect(pair(started(0), CALM, started(10), WINDY).reading).toMatchObject({ verdict: "supports", mph: [0, 10] });
    expect(pair(started(5), CALM, started(20), WINDY).reading).toMatchObject({ verdict: "supports", mph: [5, 20] });
    expect(pair(started(30), CALM, started(10), WINDY).reading).toMatchObject({ verdict: "discounts", result: "windier-less", mph: [10, 30] });
    const { s1, s2, reading } = pair(started(25), WINDY, started(15), CALM);
    expect(reading).toMatchObject({ verdict: "supports", slowerSeq: s2, fasterSeq: s1, mph: [15, 25] });
    expect(reading!.detail[0]).toContain("at 25 mph against");
    expect(s1).toBeLessThan(s2);
  });
  it("WP: the same speed twice, or a speed not logged: nothing", () => {
    expect(pair(started(0), CALM, started(0), WINDY).reading).toBeNull();
    expect(pair(started(10), CALM, started(10), WINDY).reading).toBeNull();
    const unknown = { ...started(20), wind: undefined, windSpeed: undefined };
    expect(pair(started(0), CALM, unknown as never, WINDY).reading).toBeNull();
  });
  it("WP: two windy runs from two directions: nothing; from one direction: read", () => {
    expect(pair(started(10, { direction: 0 }), CALM, started(30, { direction: 90 }), WINDY).reading).toBeNull();
    expect(pair(started(10, { direction: 90 }), CALM, started(30, { direction: 90 }), WINDY).reading).toMatchObject({ verdict: "supports" });
  });
  it("the zones differ between the runs: nothing", () => {
    expect(pair(started(0), CALM, started(20, { zones: [PS("Medium Drought"), PS()] }), WINDY).reading).toBeNull();
  });
  it("the sparks stand differently (a spark on top in one run), or one run has fewer sparks: nothing", () => {
    expect(pair(started(0), CALM, started(20, { tpi: [TOP, FLAT] }), WINDY).reading).toBeNull();
    expect(pair(started(0, { sparks: 1 }), CALM, started(20), WINDY).reading).toBeNull();
  });
  it("a different wind direction does not matter when one run is calm", () => {
    expect(pair(started(0, { direction: 0 }), CALM, started(20, { direction: 90 }), WINDY).reading).toMatchObject({ verdict: "supports" });
  });
  it("the runs on two pages: nothing", () => {
    expect(pair(started(0), CALM, started(20), WINDY, { pageB: "a2p3" }).reading).toBeNull();
  });
  it("a tool or a setup change during a run: nothing", () => {
    for (const between of ["FireLineAdded", "Helitack", "WindUpdated", "ZoneUpdated", "SparkPlaced"]) expect(pair(started(0), CALM, started(20), WINDY, { between }).reading, between).toBeNull();
  });
  it("a run read at a pause or a cut counts (the read is at the same number of hours)", () => {
    expect(pair(started(0), CALM, started(20), WINDY, { closeB: "pause" }).reading).toMatchObject({ verdict: "supports" });
    expect(pair(started(0), CALM, started(20), WINDY, { closeB: "cut" }).reading).toMatchObject({ verdict: "supports" });
  });
  it("only zones with a spark are compared", () => {
    // One spark in zone 1 only, in both runs; zone 2 burned nothing in either.
    const z2none = (o: ReturnType<typeof out>) => out(o.outcome.zones[0]!, zone(1, [0, 0]));
    expect(pair(started(0, { sparks: 1 }), z2none(CALM), started(20, { sparks: 1 }), z2none(WINDY)).reading).toMatchObject({ verdict: "supports" });
  });
  it("the port pairs a saved run with EARLIER runs only; the fold reads every pair", () => {
    const { r, s1, s2 } = pair(started(0), CALM, started(20), WINDY);
    expect(wildfireWindReader(r.entries, "a2p4", s2, null)).toEqual(["ST-W-006"]);
    expect(wildfireWindReader(r.entries, "a2p4", s1, null)).toEqual([]);
    expect(wildfireWindReader(r.entries, "a2p3", s2, null)).toEqual([]);
    const s3 = r.run(started(0), CALM);
    expect(deriveWildfireWindReadings(r.entries).map((x) => [x.slowerSeq, x.fasterSeq])).toEqual([[s1, s2], [s3, s2]]);
  });
  it("agrees with G1 (true) and G3 (ST-W-006: runs, two, wind 0 against 20 mph, one pair the reader takes; no statement read through it)", () => {
    expect(WILDFIRE_WIND_READER_IDS).toEqual(["ST-W-006"]);
    const g1 = json("docs/pedagogy/store/authored/claims-wildfire.json").claims.find((c: { id: string }) => c.id === "ST-W-006");
    expect(g1.trueInModel).toBe(true);
    const g3 = json("docs/pedagogy/store/authored/reveal-wildfire.json").entries;
    const e = g3.find((x: { id: string }) => x.id === "ST-W-006");
    expect([e.comparison, e.minimumRuns]).toEqual(["runs", 2]);
    expect(e.vary).toEqual([{ setting: "wind-speed", compare: [[WIND_LOW_MPH], [WIND_HIGH_MPH]] }]);
    expect(g3.filter((x: { seeCounterpart?: string }) => x.seeCounterpart === "ST-W-006")).toEqual([]);
  });
});
