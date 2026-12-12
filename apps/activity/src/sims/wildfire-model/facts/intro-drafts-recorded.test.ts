// Plan 030, unit WR2: the drafted intro-only statements' readers (./intro-drafts.ts), the drought reader (ST-W-001,
// ./claims.ts) and the two-run wind reader (./wind.ts) on REAL runs, recorded in the browser by
// e2e/wr2-wildfire-intro-drafts.spec.ts with HAZBOT_WR2_WRITE=1 (attempt it030wr2a, docs/completion/030-WR2.md). Each
// walk repeated its run with Restart (a new run seed each time), so these pin how often a run goes each way:
//  - fixtures/wildfire-model/wr2-a2p3-mild-mild.json    a2p3 as it loads (both zones Mild Drought), 8 runs;
//  - fixtures/wildfire-model/wr2-a2p3-mild-medium.json  zone 2 at Medium Drought, 8 runs;
//  - fixtures/wildfire-model/wr2-a2p3-no-mild.json      zone 1 at No Drought, 8 runs;
//  - fixtures/wildfire-model/wr2-a2p3-no-medium.json    zone 1 No, zone 2 Medium Drought, 8 runs;
//  - fixtures/wildfire-model/wr2-a2p4-wind.json         a2p4, runs at 0 and 20 mph by turns;
// and plan 030 WR's fixtures/wildfire-model/wr-a2p3-drought.json (one run, zone 2 Medium). Read only.
// With HAZBOT_WR2_SUMMARY=<file> the per-run summary the completion note quotes is also written there.
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { EvidenceEntry } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { compareRun, wildfireRunView } from "./claims";
import { WILDFIRE_INTRO_DRAFT_IDS, deriveWildfireIntroDraftReadings, wildfireIntroDraftsReader } from "./intro-drafts";
import { deriveWildfireWindReadings } from "./wind";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../../../..");
const load = (name: string): readonly EvidenceEntry[] => JSON.parse(readFileSync(path.join(ROOT, "fixtures/wildfire-model", `${name}.json`), "utf8")).entries;
const startsOf = (es: readonly EvidenceEntry[]) => es.filter((e) => e.kind === "student-event" && (e as { name: string }).name === "SimulationStarted").map((e) => e.seq);
const DROUGHT = ["wr2-a2p3-mild-mild", "wr2-a2p3-mild-medium", "wr2-a2p3-no-mild", "wr2-a2p3-no-medium", "wr-a2p3-drought"] as const;
const r4 = (n: number) => Math.round(n * 10000) / 10000;

function summary(name: string) {
  const es = load(name);
  const drafts = deriveWildfireIntroDraftReadings(es);
  return startsOf(es).map((s) => {
    const v = wildfireRunView(es, s)!;
    const o = v.read!.outcome;
    return {
      fixture: name,
      startedSeq: s,
      zones: v.setup.zones.map((z) => z.drought),
      mph: v.setup.wind.mph,
      sparks: v.setup.sparks.map((p) => p.position),
      how: v.read!.how,
      hours: r4(o.durationHours),
      burnPercentage: o.zones.map((z) => r4(z.burnPercentage)),
      burnedAcres: o.zones.map((z) => Math.round(z.burnedAcres)),
      firstHour: o.zones.map((z) => z.burnRates[0]),
      steepestHour: o.zones.map((z) => z.maxBurnRate),
      drought: compareRun(v, "drought").result,
      drafts: drafts.filter((d) => d.startedSeq === s).map((d) => `${d.id}:${d.verdict}`),
    };
  });
}

describe("plan 030 WR2: the drafts' readers on real a2p3 runs (repeated)", () => {
  const all = DROUGHT.flatMap(summary);
  if (process.env.HAZBOT_WR2_SUMMARY) writeFileSync(process.env.HAZBOT_WR2_SUMMARY, JSON.stringify({ drought: all, wind: deriveWildfireWindReadings(load("wr2-a2p4-wind")), windRuns: summary("wr2-a2p4-wind") }, null, 1) + "\n");

  it("33 runs, each fair, each to its natural end, Plains / Shrub / calm, sparks 'neither'", () => {
    expect(all).toHaveLength(33);
    for (const r of all) {
      expect(r.how, `${r.fixture} ${r.startedSeq}`).toBe("natural end");
      expect(r.mph).toBe(0);
      expect(r.sparks).toEqual(["neither", "neither"]);
    }
  });

  it("every run settles all six drafts the model's way: ST-WI-001, 002, 003 supported; ST-WI-004, 005, 006 discounted", () => {
    for (const r of all) expect(r.drafts.sort(), `${r.fixture} ${r.startedSeq}`).toEqual(["ST-WI-001:supports", "ST-WI-002:supports", "ST-WI-003:supports", "ST-WI-004:discounts", "ST-WI-005:discounts", "ST-WI-006:discounts"]);
    // And so the intro port shows every draft on a2p3, none on another page.
    for (const name of DROUGHT) {
      const es = load(name);
      for (const s of startsOf(es)) {
        expect(wildfireIntroDraftsReader(es, "a2p3", s, null).sort()).toEqual([...WILDFIRE_INTRO_DRAFT_IDS].sort());
        expect(wildfireIntroDraftsReader(es, "a2p4", s, null)).toEqual([]);
      }
    }
  });

  it("measured: the most any zone burned is 16.9853 percent (Medium Drought, a 90.6-hour run), far from ST-WI-001's bar of 50", () => {
    expect(Math.max(...all.flatMap((r) => r.burnPercentage))).toBe(16.9853);
  });
  it("measured: every line's first hour is 0.0114 or 0.0116 thousand acres; every steepest hour is 0.1252 or more", () => {
    expect([...new Set(all.flatMap((r) => r.firstHour))].sort()).toEqual([0.0114, 0.0116]);
    expect(Math.min(...all.flatMap((r) => r.steepestHour))).toBe(0.1252);
  });
  it("measured: the runs end by themselves after 42.6, 51.4, 66.6, 75.8, 90.6 to 90.8 or 100.2 model hours (the model's end of a low-intensity fire, drawn day by day)", () => {
    expect([...new Set(all.map((r) => Math.round(r.hours * 10) / 10))].sort((a, b) => a - b)).toEqual([42.6, 51.4, 66.6, 75.8, 90.6, 90.8, 100.2]);
  });

  it("ST-W-001 (the drought comparison): the drier zone steeper on every run that differs in drought; twins give nothing", () => {
    for (const r of all) {
      if (r.zones[0] === r.zones[1]) expect(r.drought, `${r.fixture} ${r.startedSeq}`).not.toBe("drier-faster");
      else expect(r.drought, `${r.fixture} ${r.startedSeq}`).toBe("drier-faster");
    }
  });
});

describe("plan 030 WR2: the two-run wind reader on real a2p4 runs", () => {
  it("every 0 mph run against every 20 mph run of the walk: the 20 mph run burned more in every zone by the last common hour (ST-W-006 supported)", () => {
    const es = load("wr2-a2p4-wind");
    const runs = summary("wr2-a2p4-wind");
    const calm = runs.filter((r) => r.mph === 0).length;
    const windy = runs.filter((r) => r.mph === 20).length;
    expect(calm).toBeGreaterThan(0);
    expect(windy).toBeGreaterThan(0);
    const w = deriveWildfireWindReadings(es);
    expect(w).toHaveLength(calm * windy);
    for (const x of w) expect(x.verdict).toBe("supports");
  });
});
