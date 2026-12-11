// Plan 030, unit WR: wildfire's claim readers (./claims.ts) on REAL runs, recorded in the browser by
// e2e/wr1-wildfire-readers.spec.ts with HAZBOT_WR1_WRITE=1 (attempt it030wra, docs/completion/030-WR.md). Each walk is
// one run made through the simulation's own controls, at 2x, run to its natural end. Read only: no test writes them.
//  - fixtures/wildfire-model/wr-a2p5-spark.json: a2p5 as it loads (two Mountains / Shrub / Mild Drought zones, calm), a
//    spark at the bottom of zone 1 and one at the top of zone 2;
//  - fixtures/wildfire-model/wr-a2p3-drought.json: a2p3, Setup put zone 2 at Medium Drought (zone 1 Mild), one spark
//    in the middle of each zone;
//  - fixtures/wildfire-model/wr-a3p2-vegetation.json: a3p2, Setup put zone 2 at Shrub and zone 3 at Forest (zone 1
//    Grass), one spark in the middle of each zone.
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { EvidenceEntry } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { compareRun, deriveWildfireClaimReadings, wildfireClaimsIntroReader, wildfireRunView } from "./claims";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../../../..");
const load = (name: string): readonly EvidenceEntry[] => JSON.parse(readFileSync(path.join(ROOT, "fixtures/wildfire-model", `${name}.json`), "utf8")).entries;
const startOf = (es: readonly EvidenceEntry[]) => es.filter((e) => e.kind === "student-event" && (e as { name: string }).name === "SimulationStarted").map((e) => e.seq);
const verdicts = (es: readonly EvidenceEntry[]) => deriveWildfireClaimReadings(es).map((r) => `${r.claim}:${r.verdict}`).sort();

describe("plan 030 WR: the claim readers on the browser's recorded wildfire runs", () => {
  it("a2p5: the spark at the bottom (tpi mean below -400 ft) burned faster than the one at the top: ST-W-011 supported; 003, 008, 012, 013, 014, 015, 020 discounted", () => {
    const es = load("wr-a2p5-spark");
    expect(startOf(es)).toHaveLength(1);
    const v = wildfireRunView(es, startOf(es)[0]!)!;
    expect(v.page).toBe("a2p5");
    expect(v.setup.zones.map((z) => z.code)).toEqual(["Ms1", "Ms1"]);
    expect(v.setup.wind.speed).toBe(0);
    expect(v.setup.sparks.map((s) => [s.zoneIndex, s.position])).toEqual([[0, "bottom"], [1, "top"]]);
    expect(v.unfair).toEqual([]);
    expect(v.read?.how).toBe("natural end");
    // Measured: steepest hour 1.0245 (bottom) against 0.2431 (top) thousand acres per hour; burned 13,590 against
    // 2,284 acres, so the acres agree with the slope here.
    const zs = v.read!.outcome.zones;
    expect(zs[0]!.maxBurnRate).toBeGreaterThan(zs[1]!.maxBurnRate);
    expect(zs[0]!.burnedAcres).toBeGreaterThan(zs[1]!.burnedAcres);
    expect(compareRun(v, "spark").result).toBe("bottom-faster");
    expect(verdicts(es)).toEqual(["ST-W-003:discounts", "ST-W-008:discounts", "ST-W-011:supports", "ST-W-012:discounts", "ST-W-013:discounts", "ST-W-014:discounts", "ST-W-015:discounts", "ST-W-020:discounts"]);
    expect(wildfireClaimsIntroReader(es, "a2p5", startOf(es)[0]!, null).sort()).toEqual(["ST-W-003", "ST-W-008", "ST-W-011", "ST-W-012", "ST-W-013", "ST-W-014", "ST-W-015", "ST-W-020"]);
  });

  it("a2p3: the Medium Drought zone burned faster than the Mild one: ST-W-001 supported, nothing else", () => {
    const es = load("wr-a2p3-drought");
    expect(startOf(es)).toHaveLength(1);
    const v = wildfireRunView(es, startOf(es)[0]!)!;
    expect(v.page).toBe("a2p3");
    expect(v.setup.zones.map((z) => z.code)).toEqual(["Ps1", "Ps2"]);
    expect(v.setup.sparks.map((s) => s.position)).toEqual(["neither", "neither"]);
    expect(v.unfair).toEqual([]);
    expect(v.read?.how).toBe("natural end");
    // Measured: steepest hour 0.3472 (Medium) against 0.2618 (Mild); burned 2,548 against 1,722 acres.
    expect(compareRun(v, "drought").result).toBe("drier-faster");
    expect(verdicts(es)).toEqual(["ST-W-001:supports"]);
  });

  it("a3p2: Grass faster than Forest in slope and in acres, and all three zones burned: ST-W-016 supported, ST-W-018 discounted", () => {
    const es = load("wr-a3p2-vegetation");
    expect(startOf(es)).toHaveLength(1);
    const v = wildfireRunView(es, startOf(es)[0]!)!;
    expect(v.page).toBe("a3p2");
    expect(v.setup.zones.map((z) => z.code)).toEqual(["Pg1", "Ps1", "Pf1"]);
    expect(v.setup.sparks.map((s) => s.position)).toEqual(["neither", "neither", "neither"]);
    expect(v.unfair).toEqual([]);
    expect(v.read?.how).toBe("natural end");
    // Measured: steepest hour Grass 2.1256, Shrub 0.3271, Forest 0.122; burned 9,452, 1,596 and 121 acres.
    expect(v.read!.outcome.zones.map((z) => Math.round(z.burnedAcres))).toEqual([9452, 1596, 121]);
    expect(compareRun(v, "vegetation-spread").result).toBe("grass-faster");
    expect(compareRun(v, "vegetation-burns").result).toBe("all-burn");
    expect(verdicts(es)).toEqual(["ST-W-016:supports", "ST-W-018:discounts"]);
  });

  it("each recording, read on another page, shows nothing through the intro port", () => {
    for (const [name, other] of [["wr-a2p5-spark", "a2p3"], ["wr-a2p3-drought", "a2p5"], ["wr-a3p2-vegetation", "a2p3"]] as const) {
      const es = load(name);
      expect(wildfireClaimsIntroReader(es, other, startOf(es)[0]!, null), name).toEqual([]);
    }
  });
});
