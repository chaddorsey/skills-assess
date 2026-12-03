// Plan 011, F2: flood's page-side settings and the difference between two runs
// (owner decisions D1 to D3).
import { describe, expect, it } from "vitest";
import { FLOOD_PAGE_SETTING_IDS, REASONING_DIMENSIONS } from "@hazbot/contracts";
import { floodRunData, type FloodOutcome } from "../run-data";
import { floodDifferences } from "./difference";
import { FLOOD_SETTING_DIMENSION, FLOOD_SETTINGS, floodCase, floodDimensionOf, floodRunSettings, type FloodRunSettings } from "./settings";

interface Setup {
  rain?: string | null;
  storm?: number | null;
  water?: string | null;
  period?: string | null;
  levees?: readonly { segmentIndex?: number; x: number; y: number }[];
}
const startData = (s: Setup = {}) => ({
  rainIntensity: s.rain === undefined ? "medium" : s.rain,
  stormDuration: s.storm === undefined ? 2 : s.storm,
  startingWaterLevel: s.water === undefined ? "medium" : s.water,
  simulationLength: 14,
  presetName: s.period === undefined ? "past" : s.period,
  activeTimePeriod: s.period === undefined ? "past" : s.period,
  levees: (s.levees ?? []).map((l) => ({ segmentIndex: l.segmentIndex ?? null, x: l.x, y: l.y, leveeHeight: 1 })),
});
// An end outcome with these levees standing at the end.
const endWith = (levees: readonly { segmentIndex: number; x: number; y: number }[]): FloodOutcome =>
  floodRunData.readOutcome({
    reason: "ByItself",
    outcome: { timeInDays: 14, floodAreaAcres: 0, baselineGaugeReadings: [], finalGaugeReadings: [], leveeWaterLevels: levees.map((l) => ({ ...l, baselineWaterDepth: 0, finalWaterDepth: 0 })) },
  });
const at = (s: Setup = {}, end: FloodOutcome | null = null): FloodRunSettings => floodRunSettings(floodRunData.readSetup(startData(s)), end);

describe("the five settings", () => {
  it("are the page table's list, unchanged in order", () => {
    expect(FLOOD_SETTINGS).toBe(FLOOD_PAGE_SETTING_IDS);
    expect([...FLOOD_SETTINGS]).toEqual(["rain-amount", "storm-length", "starting-water-level", "time-period", "levees"]);
  });

  it("the dimension table covers all five settings, each with one of materials, space, time", () => {
    expect(Object.keys(FLOOD_SETTING_DIMENSION).sort()).toEqual([...FLOOD_SETTINGS].sort());
    for (const s of FLOOD_SETTINGS) expect(REASONING_DIMENSIONS).toContain(floodDimensionOf(s));
    expect(FLOOD_SETTING_DIMENSION).toEqual({ "rain-amount": "materials", "storm-length": "time", "starting-water-level": "materials", "time-period": "materials", levees: "space" });
    expect(floodDimensionOf("graph")).toBeNull();
    expect(floodDimensionOf("toString")).toBeNull();
  });

  it("floodCase is the extractor's Start-only case, as before", () => {
    expect(floodCase(startData({ rain: "heavy", storm: 3, levees: [{ x: 0.5, y: 0.2 }, { x: 0.39, y: 0.45 }] }))).toEqual({
      "rain-amount": "heavy",
      "storm-length": "3",
      "starting-water-level": "medium",
      "time-period": "past",
      levees: "[[0.39,0.45],[0.5,0.2]]",
    });
    expect(floodCase({})).toEqual({ "rain-amount": "?", "storm-length": "?", "starting-water-level": "?", "time-period": "?", levees: "[]" });
  });
});

describe("D1, D2: each setting's equality and direction", () => {
  it("no difference between identical runs", () => {
    expect(floodDifferences(at(), at())).toEqual([]);
    const s = { rain: "extreme", storm: 3, water: "high", period: "future", levees: [{ segmentIndex: 4, x: 0.1, y: 0.2 }] };
    expect(floodDifferences(at(s), at(s))).toEqual([]);
  });

  it("rain amount: light < medium < heavy < extreme", () => {
    expect(floodDifferences(at({ rain: "medium" }), at({ rain: "heavy" }))).toEqual([{ setting: "rain-amount", from: "medium", to: "heavy", direction: "more" }]);
    expect(floodDifferences(at({ rain: "extreme" }), at({ rain: "light" }))).toEqual([{ setting: "rain-amount", from: "extreme", to: "light", direction: "less" }]);
  });

  it("starting water level: low < medium < high", () => {
    expect(floodDifferences(at({ water: "low" }), at({ water: "high" }))).toEqual([{ setting: "starting-water-level", from: "low", to: "high", direction: "more" }]);
    expect(floodDifferences(at({ water: "medium" }), at({ water: "low" }))).toEqual([{ setting: "starting-water-level", from: "medium", to: "low", direction: "less" }]);
  });

  it("time period: past < present < future", () => {
    expect(floodDifferences(at({ period: "past" }), at({ period: "future" }))).toEqual([{ setting: "time-period", from: "past", to: "future", direction: "more" }]);
    expect(floodDifferences(at({ period: "present" }), at({ period: "past" }))).toEqual([{ setting: "time-period", from: "present", to: "past", direction: "less" }]);
  });

  it("storm length by days, numerically, including days no storm word is known for", () => {
    expect(floodDifferences(at({ storm: 2 }), at({ storm: 3 }))).toEqual([{ setting: "storm-length", from: 2, to: 3, direction: "more" }]);
    expect(floodDifferences(at({ storm: 3 }), at({ storm: 2 }))).toEqual([{ setting: "storm-length", from: 3, to: 2, direction: "less" }]);
    // 1 and 4 days: the words Short and Very Long have no established days
    // (contracts FLOOD_STORM_LENGTHS, days null); the days still order.
    expect(floodDifferences(at({ storm: 3 }), at({ storm: 4 }))).toEqual([{ setting: "storm-length", from: 3, to: 4, direction: "more" }]);
    expect(floodDifferences(at({ storm: 2 }), at({ storm: 1 }))).toEqual([{ setting: "storm-length", from: 2, to: 1, direction: "less" }]);
    // A run whose set-up carries no days: a difference, with no direction.
    expect(floodDifferences(at({ storm: null }), at({ storm: 3 }))).toEqual([{ setting: "storm-length", from: null, to: 3, direction: null }]);
    expect(floodDifferences(at({ storm: null }), at({ storm: null }))).toEqual([]);
  });

  it("an unknown rank gives a difference with a null direction", () => {
    expect(floodDifferences(at({ rain: "torrential" }), at({ rain: "heavy" }))).toEqual([{ setting: "rain-amount", from: "torrential", to: "heavy", direction: null }]);
    expect(floodDifferences(at({ water: null }), at({ water: "high" }))).toEqual([{ setting: "starting-water-level", from: null, to: "high", direction: null }]);
    expect(floodDifferences(at({ period: "Present" }), at({ period: "present" }))).toEqual([{ setting: "time-period", from: "Present", to: "present", direction: null }]);
  });

  it("D2: rain amount and storm length are two settings; several differences come in the settings' order", () => {
    expect(floodDifferences(at({ rain: "heavy", storm: 3, water: "high" }), at({ rain: "extreme", storm: 4, water: "high", period: "present" }))).toEqual([
      { setting: "rain-amount", from: "heavy", to: "extreme", direction: "more" },
      { setting: "storm-length", from: 3, to: 4, direction: "more" },
      { setting: "time-period", from: "past", to: "present", direction: "more" },
    ]);
  });
});

describe("D3: levees, by the set of positions at Start plus any present at the end", () => {
  const A = { segmentIndex: 24, x: 0.39, y: 0.45 };
  const B = { segmentIndex: 25, x: 0.41, y: 0.45 };
  const C = { segmentIndex: 7, x: 0.1, y: 0.8 };

  it("the same set, in a different order, is no difference", () => {
    expect(floodDifferences(at({ levees: [A, C] }), at({ levees: [C, A] }))).toEqual([]);
    // A levee in both the Start list and the end outcome counts once.
    expect(at({ levees: [A] }, endWith([A])).levees).toEqual([A]);
    expect(floodDifferences(at({ levees: [A] }), at({ levees: [A] }, endWith([A])))).toEqual([]);
  });

  it("a levee moved one segment is a difference, with count and positions", () => {
    expect(floodDifferences(at({ levees: [A] }), at({ levees: [B] }))).toEqual([
      { setting: "levees", from: { count: 1, positions: [A] }, to: { count: 1, positions: [B] }, direction: null },
    ]);
  });

  it("a levee added mid-run (only in the end outcome) is in the run's set", () => {
    const midRun = at({}, endWith([A]));
    expect(midRun.levees).toEqual([A]);
    expect(floodDifferences(at(), midRun)).toEqual([
      { setting: "levees", from: { count: 0, positions: [] }, to: { count: 1, positions: [A] }, direction: null },
    ]);
    // The Start-only variant (outcome null) does not see it.
    expect(at().levees).toEqual([]);
    // Same Start, one levee added mid-run in the second run only.
    expect(floodDifferences(at({ levees: [C] }, endWith([C])), at({ levees: [C] }, endWith([C, A])))).toEqual([
      { setting: "levees", from: { count: 1, positions: [C] }, to: { count: 2, positions: [C, A] }, direction: null },
    ]);
  });

  it("a levee removed is a difference", () => {
    expect(floodDifferences(at({ levees: [A, C] }), at({ levees: [C] }))).toEqual([
      { setting: "levees", from: { count: 2, positions: [C, A] }, to: { count: 1, positions: [C] }, direction: null },
    ]);
  });

  it("positions are in a fixed order (x, then y) whatever the order of placement", () => {
    expect(at({ levees: [B, A, C] }).levees).toEqual([C, A, B]);
  });
});

describe("on set-ups at Start, the page-side difference names the same settings as the extractor's case", () => {
  const variants: Setup[] = [
    {},
    { rain: "heavy" },
    { rain: "heavy", storm: 3 },
    { storm: null },
    { water: null, period: "future" },
    { levees: [{ x: 0.39, y: 0.45 }] },
    { levees: [{ x: 0.41, y: 0.45 }, { x: 0.1, y: 0.8 }] },
    { levees: [{ x: 0.1, y: 0.8 }, { x: 0.41, y: 0.45 }], rain: "extreme" },
  ];
  it("for every pair of these set-ups", () => {
    for (const a of variants) {
      for (const b of variants) {
        const ca = floodCase(startData(a));
        const cb = floodCase(startData(b));
        const byCase = FLOOD_SETTINGS.filter((k) => ca[k] !== cb[k]);
        expect(floodDifferences(at(a), at(b)).map((d) => d.setting)).toEqual(byCase);
      }
    }
  });
});
