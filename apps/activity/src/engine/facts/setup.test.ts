import { describe, expect, it } from "vitest";
import { MOUNTAIN_ZONE, SPARK_A, SPARK_B, startPayload } from "../../../../../fixtures/wildfire-model/engine/generate";
import { atStart, differsBetween, fairTest, zonesDifferOn } from "./compare";
import { PAGES } from "./pages";
import { readSetup, sameSetting, sparkPosition, zoneCode } from "./setup";

describe("zone codes (researchers' level 1)", () => {
  it("terrain letter, vegetation letter, drought digit", () => {
    expect(zoneCode("Plains", "Shrub", "Mild Drought")).toBe("Ps1");
    expect(zoneCode("Foothills", "Grass", "No Drought")).toBe("Fg0");
    expect(zoneCode("Mountains", "Forest With Suppression", "Severe Drought")).toBe("Me3");
    expect(zoneCode("Mountains", "Forest", "Medium Drought")).toBe("Mf2");
  });
  it("an unknown label is ? in its place", () => {
    expect(zoneCode("Swamp", "Shrub", null)).toBe("?s?");
  });
});

describe("readSetup", () => {
  it("reads the captured payload's shape: zones, sparks with zones, wind in model units and MPH", () => {
    const s = readSetup(startPayload({ zones: [["Plains", "Shrub", "Mild Drought"], ["Plains", "Grass", "No Drought"]], sparks: [SPARK_A, SPARK_B], mph: 30, direction: 270 }));
    expect(s.codes).toEqual(["Ps1", "Pg0"]);
    expect(s.zones.map((z) => z.sparks)).toEqual([1, 1]);
    expect(s.oneSparkPerZone).toBe(true);
    expect(s.wind).toEqual({ speed: 6, direction: 270, mph: 30 });
  });

  it("one spark per zone needs exactly one in each of at least two zones", () => {
    expect(readSetup(startPayload({ sparks: [SPARK_A] })).oneSparkPerZone).toBe(false);
    expect(readSetup(startPayload({ sparks: [SPARK_A, { ...SPARK_A, x: 0.3 }] })).oneSparkPerZone).toBe(false);
    expect(readSetup(startPayload({ sparks: [] })).oneSparkPerZone).toBe(false);
  });

  it("a spark without zoneIdx is placed by x in equal strips", () => {
    const s = readSetup(startPayload({ sparks: [{ x: 0.1, y: 0.5 }, { x: 0.9, y: 0.5 }] }));
    expect(s.sparks.map((p) => p.zoneIndex)).toEqual([0, 1]);
    expect(s.oneSparkPerZone).toBe(true);
  });

  it("a payload without a wind object falls back to windSpeed/windDirection", () => {
    expect(readSetup({ zones: [], windSpeed: 2, windDirection: 90, windScaleFactor: 0.2 }).wind).toEqual({ speed: 2, direction: 90, mph: 10 });
  });

  it("garbage in, empty setup out — never throws", () => {
    expect(readSetup(undefined)).toEqual({ zones: [], codes: [], wind: { speed: 0, direction: 0, mph: null }, sparks: [], oneSparkPerZone: false });
  });
});

describe("spark position by TPI (Concord's SparksAtTopAndBottom)", () => {
  it("top / bottom beyond 2% of the max elevation (400 ft); neither inside; unknown without data", () => {
    expect(sparkPosition([500, 450, 420], 20000, 0.02)).toBe("top");
    expect(sparkPosition([-900, -600, null], 20000, 0.02)).toBe("bottom");
    expect(sparkPosition([-77.6, -85.6, -89.6], 20000, 0.02)).toBe("neither");
    expect(sparkPosition(undefined, 20000, 0.02)).toBe("unknown");
    expect(sparkPosition([null, null], 20000, 0.02)).toBe("unknown");
    expect(sparkPosition([500], undefined, 0.02)).toBe("unknown");
    expect(sparkPosition([500], 20000, 0)).toBe("unknown");
    // The fraction defaults to Concord's 0.02 when the payload omits it.
    expect(sparkPosition([401], 20000, undefined)).toBe("top");
  });
});

describe("within a run", () => {
  it("zonesDifferOn lists the variables in terrain, vegetation, drought order", () => {
    const s = readSetup(startPayload({ zones: [["Plains", "Shrub", "Mild Drought"], ["Foothills", "Shrub", "No Drought"]] }));
    expect(zonesDifferOn(s)).toEqual(["terrain", "drought"]);
  });

  it("a fair drought test needs drought only and a spark in each zone", () => {
    const fair = readSetup(startPayload({ zones: [["Plains", "Shrub", "Mild Drought"], ["Plains", "Shrub", "No Drought"]], sparks: [SPARK_A, SPARK_B] }));
    expect(fairTest(fair, "drought")).toEqual({ target: "drought", targetVaried: true, alsoVaried: [], fair: true, undetermined: null });
    const oneSpark = readSetup(startPayload({ zones: [["Plains", "Shrub", "Mild Drought"], ["Plains", "Shrub", "No Drought"]], sparks: [SPARK_A] }));
    expect(fairTest(oneSpark, "drought").fair).toBe(false);
  });

  it("spark position (rung 3): top and bottom, one per zone, zones alike", () => {
    const top = { ...SPARK_A, tpi: [800, 700, 650] };
    const bottom = { ...SPARK_B, tpi: [-700, -650, -500] };
    const z = [MOUNTAIN_ZONE, MOUNTAIN_ZONE];
    expect(fairTest(readSetup(startPayload({ zones: z, sparks: [top, bottom] })), "spark-position")).toEqual({
      target: "spark-position",
      targetVaried: true,
      alsoVaried: [],
      fair: true,
      undetermined: null,
    });
    expect(fairTest(readSetup(startPayload({ zones: z, sparks: [top, { ...bottom, tpi: [10, 5, 0] }] })), "spark-position").fair).toBe(false);
    const confounded = readSetup(startPayload({ zones: [MOUNTAIN_ZONE, ["Mountains", "Forest", "Mild Drought"]], sparks: [top, bottom] }));
    expect(fairTest(confounded, "spark-position")).toMatchObject({ targetVaried: true, alsoVaried: ["vegetation"], fair: false });
    const noTpi = readSetup(startPayload({ zones: z, sparks: [top, { x: 0.75, y: 0.5, zoneIdx: 1 }] }));
    expect(fairTest(noTpi, "spark-position")).toMatchObject({ targetVaried: null, fair: null });
    expect(fairTest(noTpi, "spark-position").undetermined).toMatch(/tpi/);
  });

  it("no target, or wind as target: undetermined, never false", () => {
    const s = readSetup(startPayload({ sparks: [SPARK_A, SPARK_B] }));
    expect(fairTest(s, null)).toMatchObject({ fair: null, targetVaried: null });
    expect(fairTest(s, "wind-speed").undetermined).toMatch(/whole map/);
  });
});

describe("between runs", () => {
  const base = readSetup(startPayload({ sparks: [SPARK_A, SPARK_B] }));
  it("names zone variables, wind speed and direction, and spark position", () => {
    expect(differsBetween(base, base)).toEqual([]);
    const windy = readSetup(startPayload({ sparks: [SPARK_A, SPARK_B], mph: 10, direction: 90 }));
    expect(differsBetween(base, windy)).toEqual(["wind-speed", "wind-direction"]);
    const moved = readSetup(startPayload({ sparks: [SPARK_A, { ...SPARK_B, y: 0.6 }] }));
    expect(differsBetween(base, moved)).toEqual(["spark-position"]);
    const drier = readSetup(startPayload({ zones: [["Plains", "Shrub", "Mild Drought"], ["Plains", "Shrub", "Medium Drought"]], sparks: [SPARK_A, SPARK_B] }));
    expect(differsBetween(base, drier)).toEqual(["drought"]);
  });
  it("a direction turned while calm is not a change", () => {
    const calmEast = readSetup(startPayload({ sparks: [SPARK_A, SPARK_B], direction: 90 }));
    expect(differsBetween(base, calmEast)).toEqual([]);
    expect(sameSetting(base, calmEast)).toBe(true);
  });
});

describe("the page's starting state", () => {
  it("rung 1 starts Plains/Shrub/Mild twice with no wind; rung 3 the same on Mountains", () => {
    expect(atStart(readSetup(startPayload({})), PAGES.a2p3!.start)).toBe(true);
    expect(atStart(readSetup(startPayload({})), PAGES.a2p5!.start)).toBe(false);
    expect(atStart(readSetup(startPayload({ zones: [MOUNTAIN_ZONE, MOUNTAIN_ZONE] })), PAGES.a2p5!.start)).toBe(true);
    expect(atStart(readSetup(startPayload({ mph: 1 })), PAGES.a2p3!.start)).toBe(false);
    expect(atStart(readSetup(startPayload({})), null)).toBeNull();
  });
});
