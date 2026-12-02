// Which of materials, space and time each flood setting touches, for the
// systems profile's S1 (plan 010, unit C4). Authored data of the reporting
// layer, read by reports only. Flood has no engine table like wildfire's; this
// follows the proposal in C1's matrix (docs/pedagogy/store/authored/ct-evidence.json,
// flood S1, agreed by the owner on 2026-12-02): rain amount, starting water
// level, the permeability layer and the time period's land as materials;
// gauges, levees and map clicks as space; storm length, the graph, gauge
// charts and the time slider as time. (Displays carry their dimension on the
// item in the extractor; settings are here.)

import type { Dimension } from "@hazbot/reporting";

// Flood's settings at Start (sims/flooding-model/run-data.ts FloodSetup), named
// for reports, in the order they are compared.
export const FLOOD_SETTINGS = ["rain-amount", "storm-length", "starting-water-level", "time-period", "levees"] as const;
export type FloodSetting = (typeof FLOOD_SETTINGS)[number];

export const FLOOD_SETTING_DIMENSION = {
  "rain-amount": "materials",
  "storm-length": "time",
  "starting-water-level": "materials",
  "time-period": "materials",
  levees: "space",
} as const satisfies { readonly [S in FloodSetting]: Dimension };

export function floodDimensionOf(setting: string): Dimension | null {
  return Object.hasOwn(FLOOD_SETTING_DIMENSION, setting) ? FLOOD_SETTING_DIMENSION[setting as FloodSetting] : null;
}
