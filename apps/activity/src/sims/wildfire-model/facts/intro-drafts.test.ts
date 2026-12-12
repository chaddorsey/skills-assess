// Plan 030, unit WR2: the readers of wildfire's DRAFTED intro-only statements (./intro-drafts.ts) on SYNTHETIC records,
// kind by kind, each shown settled and not settled. The mutation check of docs/completion/030-WR2.md removed each key
// condition in turn and saw at least one case here fail. Also: the drafts' rules against the drafts file
// (docs/pedagogy/store/authored/intro-drafts.json), the reader kinds against the intro check's list
// (scripts/pedagogy-intro-triads.mjs WILDFIRE_INTRO_READER_KINDS), and the scope (nothing a student sees names them).
import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { EvidenceEntry } from "@hazbot/contracts";
import { INTRO_STATEMENTS } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import {
  WILDFIRE_INTRO_DRAFT_IDS,
  WILDFIRE_INTRO_DRAFT_RULES,
  WILDFIRE_INTRO_READER_KINDS,
  deriveWildfireIntroDraftReadings,
  wildfireIntroDraftReadings,
  wildfireIntroDraftsReader,
} from "./intro-drafts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../../../..");
const json = (f: string) => JSON.parse(readFileSync(path.join(ROOT, f), "utf8"));

interface Z { terrainType: string; vegetation: string; droughtLevel: string }
const PS = (droughtLevel = "Mild Drought", vegetation = "Shrub", terrainType = "Plains"): Z => ({ terrainType, vegetation, droughtLevel });
const FLAT = [-3, 1, 2];
const started = (zones: Z[], mph = 0) => ({
  zones,
  zonesCount: zones.length,
  sparks: zones.map((_, i) => ({ x: (i + 0.5) / zones.length, y: 0.5, zoneIdx: i, tpi: FLAT })),
  heightmapMaxElevation: 20000,
  tpiMarginFraction: 0.02,
  windSpeed: mph / 5,
  windDirection: 0,
  wind: { speed: mph / 5, direction: 0, scaleFactor: 0.2 },
});
const zone = (zoneIndex: number, burnPercentage: number, burnRates: number[] = [0.01, 0.05, 0.2, 0.1, 0], burnedAcres = burnPercentage * 1111) => ({
  zoneIndex,
  burnPercentage,
  burnedAcres,
  burnRates,
  maxBurnRate: Math.max(...burnRates),
  timeOfMaxBurnRate: 3,
});
const outcome = (...zones: ReturnType<typeof zone>[]) => ({ outcome: { durationMinutes: 3000, durationHours: 50, zones, towns: [] } });

class Rec {
  entries: EvidenceEntry[] = [];
  seq = 0;
  constructor(public page = "a2p3") {}
  ev(name: string, data: unknown = null): number {
    this.seq += 1;
    this.entries.push({ seq: this.seq, at: 1000 + this.seq, rung: this.page, kind: "student-event", name, data, actor: "student", causeSeq: null, assistance: "unaided", supportSeq: null } as unknown as EvidenceEntry);
    return this.seq;
  }
}
// One a2p3 run: zones, wind, and how it closed.
function run(o: { zones?: Z[]; mph?: number; out?: ReturnType<typeof outcome>; close?: "end" | "pause" | "cut"; between?: string } = {}) {
  const r = new Rec();
  const s = r.ev("SimulationStarted", started(o.zones ?? [PS(), PS("Medium Drought")], o.mph ?? 0));
  if (o.between) r.ev(o.between, { x: 0.3, y: 0.3 });
  const out = o.out ?? outcome(zone(0, 1.5), zone(1, 2.3));
  if ((o.close ?? "end") === "end") r.ev("SimulationEnded", { reason: "ByItself", ...out });
  else if (o.close === "pause") r.ev("SimulationStopped", out);
  else r.ev("SimulationEnded", { reason: "SimulationRestarted", ...out });
  return { r, s };
}
const read = (x: { r: Rec; s: number }, bound: number | null = null) => wildfireIntroDraftReadings(x.r.entries, x.s, bound).map((y) => `${y.id}:${y.verdict}`).sort();
const ALL_MODEL_WAY = ["ST-WI-001:supports", "ST-WI-002:supports", "ST-WI-003:supports", "ST-WI-004:discounts", "ST-WI-005:discounts", "ST-WI-006:discounts"];

describe("plan 030 WR2: an a2p3 run that burns out the model's way settles all six drafts", () => {
  it("natural end, both zones under half burned, both lines get steeper", () => {
    expect(read(run())).toEqual(ALL_MODEL_WAY);
  });
});

describe("plan 030 WR2: most-unburned (ST-WI-001 true, ST-WI-005 false)", () => {
  const mu = (x: { r: Rec; s: number }) => read(x).filter((y) => /ST-WI-00[15]/.test(y));
  it("a zone at half or more: ST-WI-001 discounted, ST-WI-005 not settled", () => {
    expect(mu(run({ out: outcome(zone(0, 1.5), zone(1, 50)) }))).toEqual(["ST-WI-001:discounts"]);
    expect(mu(run({ out: outcome(zone(0, 49.99), zone(1, 2)) }))).toEqual(["ST-WI-001:supports", "ST-WI-005:discounts"]);
  });
  it("a zone that burned nothing (no fire in it): nothing", () => {
    expect(mu(run({ out: outcome(zone(0, 0, [0, 0], 0), zone(1, 2)) }))).toEqual([]);
  });
  it("read at a pause or a cut: nothing (it needs the fire burned out)", () => {
    expect(mu(run({ close: "pause" }))).toEqual([]);
    expect(mu(run({ close: "cut" }))).toEqual([]);
  });
  it("ST-WI-001's hold (Plains, Shrub, 0 mph): outside it ST-WI-001 is not read; ST-WI-005 (no hold) still is", () => {
    expect(mu(run({ zones: [PS("Mild Drought", "Grass"), PS("Medium Drought", "Grass")] }))).toEqual(["ST-WI-005:discounts"]);
    expect(mu(run({ zones: [PS("Mild Drought", "Shrub", "Foothills"), PS("Medium Drought", "Shrub", "Foothills")] }))).toEqual(["ST-WI-005:discounts"]);
    expect(mu(run({ mph: 10 }))).toEqual(["ST-WI-005:discounts"]);
  });
  it("a missing zone outcome: nothing", () => {
    expect(mu(run({ out: outcome(zone(0, 1)) }))).toEqual([]);
  });
});

describe("plan 030 WR2: speeds-up (ST-WI-002 true, ST-WI-004 false)", () => {
  const su = (x: { r: Rec; s: number }) => read(x).filter((y) => /ST-WI-00[24]/.test(y));
  it("every line gets steeper: ST-WI-002 supported, ST-WI-004 discounted; also at a pause and at a cut", () => {
    expect(su(run())).toEqual(["ST-WI-002:supports", "ST-WI-004:discounts"]);
    expect(su(run({ close: "pause" }))).toEqual(["ST-WI-002:supports", "ST-WI-004:discounts"]);
    expect(su(run({ close: "cut" }))).toEqual(["ST-WI-002:supports", "ST-WI-004:discounts"]);
  });
  it("no later hour above the first in every zone: ST-WI-002 discounted, ST-WI-004 not settled", () => {
    expect(su(run({ out: outcome(zone(0, 1, [0.3, 0.3, 0.1]), zone(1, 1, [0.2, 0.1])) }))).toEqual(["ST-WI-002:discounts"]);
  });
  it("a line that never rises above its first hour (flat) is not 'faster': ST-WI-002 discounted", () => {
    expect(su(run({ out: outcome(zone(0, 1, [0.2, 0.2]), zone(1, 1, [0.2, 0.2, 0.1])) }))).toEqual(["ST-WI-002:discounts"]);
  });
  it("the zones disagree, or a line has one hour: nothing", () => {
    expect(su(run({ out: outcome(zone(0, 1, [0.3, 0.1]), zone(1, 1, [0.1, 0.3])) }))).toEqual([]);
    expect(su(run({ out: outcome(zone(0, 1, [0.3]), zone(1, 1, [0.1, 0.3])) }))).toEqual([]);
    expect(su(run({ out: outcome(zone(0, 1, [0.3]), zone(1, 1, [0.2])) }))).toEqual([]);
  });
});

describe("plan 030 WR2: burns-out (ST-WI-003 true, ST-WI-006 false)", () => {
  const bo = (x: { r: Rec; s: number }) => read(x).filter((y) => /ST-WI-00[36]/.test(y));
  it("the natural end: ST-WI-003 supported, ST-WI-006 discounted", () => {
    expect(bo(run())).toEqual(["ST-WI-003:supports", "ST-WI-006:discounts"]);
  });
  it("a pause or a cut by Restart shows nothing about it", () => {
    expect(bo(run({ close: "pause" }))).toEqual([]);
    expect(bo(run({ close: "cut" }))).toEqual([]);
  });
});

describe("plan 030 WR2: a fair run (no setup change, no tool)", () => {
  it("a setup event or a tool during the run: nothing at all", () => {
    for (const between of ["ZoneUpdated", "WindUpdated", "SparkPlaced", "ZonesCountChanged", "FireLineAdded", "FireLineUpdated", "Helitack"]) expect(read(run({ between })), between).toEqual([]);
  });
});

describe("plan 030 WR2: the intro port's shape and the whole-record fold", () => {
  it("the port returns what a run SHOWS (true supported, false discounted), on the run's own page only, up to the bound", () => {
    const x = run();
    expect(wildfireIntroDraftsReader(x.r.entries, "a2p3", x.s, null).sort()).toEqual([...WILDFIRE_INTRO_DRAFT_IDS].sort());
    expect(wildfireIntroDraftsReader(x.r.entries, "a2p4", x.s, null)).toEqual([]);
    // A saved moment before the end: only the pause-readable kind (no pause logged here, so nothing).
    expect(wildfireIntroDraftsReader(x.r.entries, "a2p3", x.s, x.s)).toEqual([]);
    // The other way: a true draft discounted is not "shown".
    const y = run({ out: outcome(zone(0, 1, [0.3, 0.1]), zone(1, 60, [0.3, 0.2])) });
    expect(wildfireIntroDraftsReader(y.r.entries, "a2p3", y.s, null).sort()).toEqual(["ST-WI-003", "ST-WI-006"]);
  });
  it("the fold reads every run of the record", () => {
    const x = run();
    x.r.ev("SimulationRestarted");
    x.r.ev("SimulationStarted", started([PS(), PS()]));
    x.r.ev("SimulationEnded", { reason: "ByItself", ...outcome(zone(0, 1), zone(1, 1)) });
    expect(deriveWildfireIntroDraftReadings(x.r.entries).map((y) => y.startedSeq).filter((v, i, a) => a.indexOf(v) === i)).toHaveLength(2);
  });
});

describe("plan 030 WR2: the drafts agree with the drafts file, the intro check and the scope", () => {
  const drafts = json("docs/pedagogy/store/authored/intro-drafts.json").curricula["wildfire-830"];
  it("the rules equal the drafts file's statements (id, truth, reader kind, hold); every draft is PROPOSED with no approval", () => {
    expect(drafts.statements.map((s: any) => ({ id: s.id, trueInModel: s.trueInModel, kind: s.reader.kind, hold: s.hold }))).toEqual(WILDFIRE_INTRO_DRAFT_RULES.map((r) => ({ id: r.id, trueInModel: r.trueInModel, kind: r.kind, hold: r.hold })));
    for (const s of drafts.statements) {
      expect(s.status).toBe("PROPOSED");
      expect(s.approval).toBeUndefined();
    }
  });
  it("the reader kinds equal the intro check's WILDFIRE_INTRO_READER_KINDS", () => {
    const src = readFileSync(path.join(ROOT, "scripts/pedagogy-intro-triads.mjs"), "utf8");
    const m = /export const WILDFIRE_INTRO_READER_KINDS = \[([^\]]*)\]/.exec(src);
    expect(m).not.toBeNull();
    expect(JSON.parse(`[${m![1]!.replace(/'/g, '"')}]`)).toEqual([...WILDFIRE_INTRO_READER_KINDS]);
  });
  it("no draft is in the generated intro-only table, and in src/ only this module and its tests name a draft id", () => {
    expect(INTRO_STATEMENTS.filter((s) => (WILDFIRE_INTRO_DRAFT_IDS as readonly string[]).includes(s.id))).toEqual([]);
    const hits: string[] = [];
    const walk = (d: string) => {
      for (const f of readdirSync(d)) {
        const p = path.join(d, f);
        if (statSync(p).isDirectory()) walk(p);
        else if (/\.(ts|tsx|json)$/.test(f) && readFileSync(p, "utf8").includes("ST-WI-")) hits.push(path.relative(path.join(ROOT, "apps/activity/src"), p));
      }
    };
    walk(path.join(ROOT, "apps/activity/src"));
    expect(hits.sort()).toEqual(["sims/wildfire-model/facts/intro-drafts-recorded.test.ts", "sims/wildfire-model/facts/intro-drafts.test.ts", "sims/wildfire-model/facts/intro-drafts.ts"]);
  });
});
