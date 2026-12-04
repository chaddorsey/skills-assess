// Flood's five settings, page-side (plan 011, unit F2). Moved here from the
// reporting layer (sims/flooding-model/reporting/dimensions.ts and
// extractor.ts) so the page-side facts fold (unit F3) and the reporting
// extractor share one home for a run's set-up. Pure: plain data and functions,
// no page, no clock; it reads only contracts and flood's run data.
//
// Holds no rule about what a student should have done: these are the
// settings a run had, and which of materials, space and time each touches.

import {
  FLOOD_PAGE_SETTING_IDS,
  type FloodLeveePosition,
  type FloodPageSettingId,
  type FloodRunSettings,
  type ReasoningDimension,
} from "@hazbot/contracts";
import { floodRunData, type FloodOutcome, type FloodSetup } from "../run-data";

// The five settings, in the order they are compared. The list is the page
// table's own (contracts, flood-page-table.ts), which was written to equal the
// list the reporting layer held; one list now serves both.
export const FLOOD_SETTINGS = FLOOD_PAGE_SETTING_IDS;
export type FloodSetting = FloodPageSettingId;

// Which of materials, space and time each setting touches (plan 010, unit C4;
// the proposal in C1's matrix, docs/pedagogy/store/authored/ct-evidence.json,
// flood S1, agreed by the owner on 2026-12-02). Typed with contracts'
// ReasoningDimension, the same three values as the reporting package's
// Dimension (reporting/dimensions.ts checks the two agree).
export const FLOOD_SETTING_DIMENSION = {
  "rain-amount": "materials",
  "storm-length": "time",
  "starting-water-level": "materials",
  "time-period": "materials",
  levees: "space",
} as const satisfies { readonly [S in FloodSetting]: ReasoningDimension };

export function floodDimensionOf(setting: string): ReasoningDimension | null {
  return Object.hasOwn(FLOOD_SETTING_DIMENSION, setting) ? FLOOD_SETTING_DIMENSION[setting as FloodSetting] : null;
}

// ---- The reporting extractor's case: a run's set-up AT START as five strings.
// Unchanged from the extractor's own version (plan 010, C4): a missing value is
// "?", storm length is its days as text, levees are the Start list's [x, y]
// pairs, sorted, as JSON. It does not see a levee placed mid-run (see
// floodRunSettings below for decision D3's levee set).
export type FloodCase = Readonly<Record<string, string>>;

const text = (v: string | number | null): string => (v === null ? "?" : String(v));

export function floodCase(startData: unknown): FloodCase {
  const s = floodRunData.readSetup(startData);
  return {
    "rain-amount": text(s.rainIntensity),
    "storm-length": text(s.stormDuration),
    "starting-water-level": text(s.startingWaterLevel),
    "time-period": text(s.activeTimePeriod),
    levees: JSON.stringify(s.levees.map((l) => [l.x, l.y]).sort()),
  };
}

// ---- The page-side settings of a run (decisions D1 to D3 of plan 011).

// FloodLeveePosition and FloodRunSettings are declared in contracts
// (sims/flood-facts.ts, plan 011 unit F3) so FloodFacts can name them; they
// are the same types, re-exported here. Two levees are the same levee when x
// and y are equal; segmentIndex is carried for reading only. A run's levees
// are D3's set: no duplicates, ordered by x then y, a missing coordinate first.
export type { FloodLeveePosition, FloodRunSettings };

export const leveeKey = (l: { readonly x: number | null; readonly y: number | null }): string => JSON.stringify([l.x, l.y]);

const byPosition = (a: FloodLeveePosition, b: FloodLeveePosition): number => {
  const c = (p: number | null, q: number | null) => (p === q ? 0 : p === null ? -1 : q === null ? 1 : p - q);
  return c(a.x, b.x) || c(a.y, b.y);
};

// A run's settings. With `outcome` (a completed run's end), the levees are D3's
// set: every levee in the Start list plus every levee in the end outcome's
// `leveeWaterLevels` whose position is not in the Start list (a levee placed
// mid-run is logged only there: run-data.ts, docs/completion/S5.md). With
// `outcome` null (a run not completed, or the Start-only variant), the levees
// are the Start list alone.
export function floodRunSettings(setup: FloodSetup, outcome: FloodOutcome | null): FloodRunSettings {
  const seen = new Map<string, FloodLeveePosition>();
  const add = (l: FloodLeveePosition) => {
    const k = leveeKey(l);
    if (!seen.has(k)) seen.set(k, { segmentIndex: l.segmentIndex, x: l.x, y: l.y });
  };
  setup.levees.forEach(add);
  outcome?.leveeWaterLevels.forEach(add);
  return {
    "rain-amount": setup.rainIntensity,
    "storm-length": setup.stormDuration,
    "starting-water-level": setup.startingWaterLevel,
    "time-period": setup.activeTimePeriod,
    levees: [...seen.values()].sort(byPosition),
  };
}

// The reporting extractor's case for a COMPLETED run, with D3's levees (plan
// 011, F3; the owner, 2026-12-02: "yes - same rule for the reports"): as
// floodCase, but the levees string is built from floodRunSettings(setup,
// outcome), the Start list plus any levee present at the run's end, as the
// [x, y] pairs sorted the way floodCase sorts them. For a run with no levee
// placed mid-run and no repeated position it equals floodCase(startData).
export function floodRunCase(startData: unknown, endData: unknown): FloodCase {
  const settings = floodRunSettings(floodRunData.readSetup(startData), floodRunData.readOutcome(endData));
  return { ...floodCase(startData), levees: JSON.stringify(settings.levees.map((l) => [l.x, l.y]).sort()) };
}
