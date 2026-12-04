// Which of materials, space and time each flood setting touches, for the
// systems profile's S1 (plan 010, unit C4). Authored data, read by reports.
// Flood has no engine table like wildfire's; this follows the proposal in C1's
// matrix (docs/pedagogy/store/authored/ct-evidence.json, flood S1, agreed by
// the owner on 2026-12-02): rain amount, starting water level, the
// permeability layer and the time period's land as materials; gauges, levees
// and map clicks as space; storm length, the graph, gauge charts and the time
// slider as time. (Displays carry their dimension on the item in the
// extractor; settings are here.)
//
// Plan 011, unit F2: the settings list and the setting-to-dimension table now
// live page-side in sims/flooding-model/facts/settings.ts, so the page's facts
// fold can read them too; this file re-exports them for the reporting layer.

import type { Dimension } from "@hazbot/reporting";
import type { ReasoningDimension } from "@hazbot/contracts";
import { FLOOD_SETTING_DIMENSION } from "../facts/settings";

export { FLOOD_SETTINGS, FLOOD_SETTING_DIMENSION, floodDimensionOf, type FloodSetting } from "../facts/settings";

// The page-side table is typed with contracts' ReasoningDimension; the reports
// read it as the reporting package's Dimension. The two are the same three
// values: each must be assignable to the other.
type Same<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;
const DIMENSIONS_AGREE: Same<Dimension, ReasoningDimension> = true;
void DIMENSIONS_AGREE;
const TABLE_IS_DIMENSIONS: { readonly [k: string]: Dimension } = FLOOD_SETTING_DIMENSION;
void TABLE_IS_DIMENSIONS;
