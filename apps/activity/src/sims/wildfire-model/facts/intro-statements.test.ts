// Plan 030, unit WR2: the readers of wildfire's intro-only statements (./intro-statements.ts; was ./intro-drafts.ts, the
// drafts' readers) on SYNTHETIC records, kind by kind, each shown settled and not settled. The mutation check of
// docs/completion/030-WR2.md removed each key condition in turn and saw at least one case here fail.
// Plan 030 WP (the owner's round-9 answers: ST-WI-002..006 approved, ST-WI-001 dropped; named edits throughout): the
// rules come from the generated table (INTRO_STATEMENTS); ST-WI-001's cases are gone, except the hold, now shown on a
// rule built here (no approved statement has a hold); the sync is with intro-triads.json, not the drafts file; the scope
// case lists the modules that name an intro-only wildfire id now that the page reads them with intro=1.
import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { EvidenceEntry } from "@hazbot/contracts";
import { INTRO_STATEMENTS } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import {
  WILDFIRE_INTRO_IDS,
  WILDFIRE_INTRO_RULES,
  WILDFIRE_INTRO_READER_KINDS,
  deriveWildfireIntroReadings,
  introRuleOf,
  wildfireIntroReadings,
  wildfireIntroStatementsReader,
} from "./intro-statements";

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
const read = (x: { r: Rec; s: number }, bound: number | null = null) => wildfireIntroReadings(x.r.entries, x.s, bound).map((y) => `${y.id}:${y.verdict}`).sort();
const ALL_MODEL_WAY = ["ST-WI-002:supports", "ST-WI-003:supports", "ST-WI-004:discounts", "ST-WI-005:discounts", "ST-WI-006:discounts"];

describe("plan 030 WR2: an a2p3 run that burns out the model's way settles all five approved statements (WP: was six drafts)", () => {
  it("natural end, both zones under half burned, both lines get steeper", () => {
    expect(read(run())).toEqual(ALL_MODEL_WAY);
  });
});

describe("plan 030 WR2: most-unburned (ST-WI-005 false; WP: ST-WI-001, its true draft, dropped)", () => {
  const mu = (x: { r: Rec; s: number }) => read(x).filter((y) => /ST-WI-005/.test(y));
  // A true rule of the kind, with ST-WI-001's former hold, built here: the "other way" and the hold have no approved
  // statement now, and the kind's code still has both.
  const TRUE_MU = { id: "X-MU", trueInModel: true, kind: "most-unburned" as const, hold: [{ setting: "terrain" as const, values: ["Plains"] }, { setting: "vegetation" as const, values: ["Shrub"] }, { setting: "wind-speed" as const, values: [0] }] };
  const muTrue = (x: { r: Rec; s: number }) => wildfireIntroReadings(x.r.entries, x.s, null, [TRUE_MU]).map((y) => `${y.id}:${y.verdict}`);
  it("a zone at half or more: ST-WI-005 not settled (a true rule of the kind discounted); every zone under half: ST-WI-005 discounted", () => {
    expect(mu(run({ out: outcome(zone(0, 1.5), zone(1, 50)) }))).toEqual([]);
    expect(muTrue(run({ out: outcome(zone(0, 1.5), zone(1, 50)) }))).toEqual(["X-MU:discounts"]);
    expect(mu(run({ out: outcome(zone(0, 49.99), zone(1, 2)) }))).toEqual(["ST-WI-005:discounts"]);
    expect(muTrue(run({ out: outcome(zone(0, 49.99), zone(1, 2)) }))).toEqual(["X-MU:supports"]);
  });
  it("a zone that burned nothing (no fire in it): nothing", () => {
    expect(mu(run({ out: outcome(zone(0, 0, [0, 0], 0), zone(1, 2)) }))).toEqual([]);
  });
  it("read at a pause or a cut: nothing (it needs the fire burned out)", () => {
    expect(mu(run({ close: "pause" }))).toEqual([]);
    expect(mu(run({ close: "cut" }))).toEqual([]);
  });
  it("a hold (Plains, Shrub, 0 mph, as ST-WI-001 had): outside it the rule is not read; ST-WI-005 (no hold) still is", () => {
    for (const x of [run({ zones: [PS("Mild Drought", "Grass"), PS("Medium Drought", "Grass")] }), run({ zones: [PS("Mild Drought", "Shrub", "Foothills"), PS("Medium Drought", "Shrub", "Foothills")] }), run({ mph: 10 })]) {
      expect(mu(x)).toEqual(["ST-WI-005:discounts"]);
      expect(muTrue(x)).toEqual([]);
    }
    expect(muTrue(run())).toEqual(["X-MU:supports"]);
  });
  it("a missing zone outcome: nothing", () => {
    expect(mu(run({ out: outcome(zone(0, 1)) }))).toEqual([]);
  });
  it("WP: a generated row's hold (claims-map spelling) becomes the rule's hold, and is applied", () => {
    const rule = introRuleOf({ id: "X-HOLD", trueInModel: true, reader: { kind: "most-unburned" }, hold: [{ item: "setting", id: "wind-speed", values: [0] }, { item: "setting", id: "vegetation", values: ["Shrub"] }] as never });
    expect(rule).toEqual({ id: "X-HOLD", trueInModel: true, kind: "most-unburned", hold: [{ setting: "wind-speed", values: [0] }, { setting: "vegetation", values: ["Shrub"] }] });
    const grass = run({ zones: [PS("Mild Drought", "Grass"), PS("Medium Drought", "Grass")] });
    expect(wildfireIntroReadings(grass.r.entries, grass.s, null, [rule])).toEqual([]);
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
    expect(wildfireIntroStatementsReader(x.r.entries, "a2p3", x.s, null).sort()).toEqual([...WILDFIRE_INTRO_IDS].sort());
    expect(wildfireIntroStatementsReader(x.r.entries, "a2p4", x.s, null)).toEqual([]);
    // A saved moment before the end: only the pause-readable kind (no pause logged here, so nothing).
    expect(wildfireIntroStatementsReader(x.r.entries, "a2p3", x.s, x.s)).toEqual([]);
    // The other way: a true statement discounted is not "shown".
    const y = run({ out: outcome(zone(0, 1, [0.3, 0.1]), zone(1, 60, [0.3, 0.2])) });
    expect(wildfireIntroStatementsReader(y.r.entries, "a2p3", y.s, null).sort()).toEqual(["ST-WI-003", "ST-WI-006"]);
  });
  it("the fold reads every run of the record", () => {
    const x = run();
    x.r.ev("SimulationRestarted");
    x.r.ev("SimulationStarted", started([PS(), PS()]));
    x.r.ev("SimulationEnded", { reason: "ByItself", ...outcome(zone(0, 1), zone(1, 1)) });
    expect(deriveWildfireIntroReadings(x.r.entries).map((y) => y.startedSeq).filter((v, i, a) => a.indexOf(v) === i)).toHaveLength(2);
  });
});

describe("plan 030 WP: the rules agree with intro-triads.json, the intro check and the scope", () => {
  const entry = json("docs/pedagogy/store/authored/intro-triads.json").curricula["wildfire-830"];
  it("the rules equal intro-triads.json's wildfire statements (id, truth, reader kind, hold), each approved; ST-WI-001 is not one", () => {
    expect(entry.statements.map((s: any) => ({ id: s.id, trueInModel: s.trueInModel, kind: s.reader.kind, hold: s.hold }))).toEqual(WILDFIRE_INTRO_RULES.map((r) => ({ id: r.id, trueInModel: r.trueInModel, kind: r.kind, hold: r.hold })));
    for (const s of entry.statements) expect(s.approval.date).toBe("2026-12-12");
    expect(WILDFIRE_INTRO_IDS).toEqual(["ST-WI-002", "ST-WI-003", "ST-WI-004", "ST-WI-005", "ST-WI-006"]);
    expect(INTRO_STATEMENTS.filter((s) => s.curriculum === "wildfire-830").map((s) => s.id)).toEqual([...WILDFIRE_INTRO_IDS]);
  });
  it("the reader kinds equal the intro check's WILDFIRE_INTRO_READER_KINDS", () => {
    const src = readFileSync(path.join(ROOT, "scripts/pedagogy-intro-triads.mjs"), "utf8");
    const m = /export const WILDFIRE_INTRO_READER_KINDS = \[([^\]]*)\]/.exec(src);
    expect(m).not.toBeNull();
    expect(JSON.parse(`[${m![1]!.replace(/'/g, '"')}]`)).toEqual([...WILDFIRE_INTRO_READER_KINDS]);
  });
  it("in src/ only the intro modules, the curriculum's K18 comment and tests name a wildfire intro-only id (ST-WI-)", () => {
    const hits: string[] = [];
    const walk = (d: string) => {
      for (const f of readdirSync(d)) {
        const p = path.join(d, f);
        if (statSync(p).isDirectory()) walk(p);
        else if (/\.(ts|tsx|json)$/.test(f) && readFileSync(p, "utf8").includes("ST-WI-")) hits.push(path.relative(path.join(ROOT, "apps/activity/src"), p));
      }
    };
    walk(path.join(ROOT, "apps/activity/src"));
    // Plan 033, unit M1 (named edit; the owner, 2026-12-18: "Bind IW-6"; docs/completion/033-M1.md): and the generated
    // guidance catalog (guidance/catalog.ts), which names the signs of the intro triad IW-6 that guidance may show on a2p3.
    expect(hits.filter((h) => !/\.test\.ts$/.test(h)).sort()).toEqual(["curricula/wildfire-830/index.ts", "guidance/catalog.ts", "sims/wildfire-model/facts/intro-reader.ts", "sims/wildfire-model/facts/intro-statements.ts"]);
  });
});
