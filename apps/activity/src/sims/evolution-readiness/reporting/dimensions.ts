// Plan 023, unit EC10: which of materials, space and time each Evolution Readiness setting touches, for the systems
// profile's S1 (as flood's and wildfire's `dimensions.ts`). Authored data of the reporting layer, read by reports only
// (sims/reporting-boundary.test.ts).
//
// PROPOSED, not the owner's (best guess EC10-2, docs/completion/023-EC10.md). Wildfire's and flood's tables follow a
// matrix the owner reviewed (docs/pedagogy/store/authored/ct-evidence.json); plan 023 does not add Evolution Readiness
// to that store (plan 023 section 4), so this table follows flood's reading of its own settings by analogy:
//  - materials: what is in the place, and what it is made of: the kinds of organism added (`plants`, `rabbits`,
//    `hawks`, `foxes`), the kinds taken out (`removed`), which seed was planted (`seed-type`), and the water (`rain`;
//    flood's rain amount is materials);
//  - space: where things are, and the shape of the land: moving an organism (`place`), the mountain (`mountain-height`),
//    the dam (`dam`; flood's levees are space) and steering the rabbit (`steering`; flood's map clicks are space);
//  - time: the model's speed (`speed`).
// The setting ids are the facts fold's (sims/evolution-readiness/facts/settings.ts `ER_SETTING_IDS`, plan 023 EC7);
// the `satisfies` clause below makes a setting without an entry a type error.

import type { Dimension } from "@hazbot/reporting";
import type { ErSettingId } from "../facts/settings";

export { ER_SETTING_IDS, type ErSettingId } from "../facts/settings";

export const ER_SETTING_DIMENSION = {
  plants: "materials",
  rabbits: "materials",
  hawks: "materials",
  foxes: "materials",
  removed: "materials",
  "seed-type": "materials",
  rain: "materials",
  place: "space",
  "mountain-height": "space",
  dam: "space",
  steering: "space",
  speed: "time",
} as const satisfies { readonly [S in ErSettingId]: Dimension };

// The dimension a setting touches, or null for a name that is not an Evolution Readiness setting.
export function erDimensionOf(setting: string): Dimension | null {
  return Object.hasOwn(ER_SETTING_DIMENSION, setting) ? (ER_SETTING_DIMENSION as Readonly<Record<string, Dimension>>)[setting]! : null;
}
