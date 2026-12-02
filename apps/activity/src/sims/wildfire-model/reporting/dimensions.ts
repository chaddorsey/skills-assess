// Which of materials, space and time each wildfire setting touches, for the
// systems profile's S1 (plan 010, unit C4). Authored data of the reporting
// layer, read by reports only.
//
// It follows packages/contracts/src/engine.ts FRAME_VARIABLE_DIMENSION (which
// this table does not change and the engine keeps using) for every setting but
// one: wind speed. The engine maps it to no dimension. The owner, reviewing C1's
// matrix on 2026-12-02 (wildfire S1): "Wind speed should map somehow as well",
// without saying to what. So it is `undecided` here and NO dimension is emitted
// for it until the owner decides.

import type { FrameVariable } from "@hazbot/contracts";
import type { Dimension } from "@hazbot/reporting";

export const WILDFIRE_SETTING_DIMENSION = {
  drought: "materials",
  vegetation: "materials",
  terrain: "space",
  "spark-position": "space",
  "wind-direction": "space",
  "wind-speed": "undecided",
} as const satisfies { readonly [V in FrameVariable]: Dimension | "undecided" };

// The dimension a setting touches, or null (wind speed while undecided; any
// name that is not a wildfire setting).
export function wildfireDimensionOf(setting: string): Dimension | null {
  if (!Object.hasOwn(WILDFIRE_SETTING_DIMENSION, setting)) return null;
  const d = (WILDFIRE_SETTING_DIMENSION as Readonly<Record<string, Dimension | "undecided">>)[setting]!;
  return d === "undecided" ? null : d;
}
