// What a flood page offers, as data for reports (plan 010, unit C8). See
// wildfire-model/reporting/offers.ts for what an offer is. For reports only:
// nothing in the page, the engine, the record or the learner state imports it.
//
// Where each fact comes from:
//  - tabs, levees: the page's `params` in apps/activity/src/sims/flooding-model/pages.json.
//    `tabs` lists the side-panel tabs: a2p1 has [maps,graph]; a4p5 has
//    [maps,graph,gauge1,gauge2,gauge3]. `maxLevees` is "0" on a2p1 (no levee can
//    be placed) and "10" on a4p5. So: graph on both, gauge only where a gauge tab
//    is listed, levee (and the `levees` setting) only where maxLevees is above 0.
//  - statements: none, and no thinking box. Flood has no statement card and no
//    thinking box today: the card and the box are mounted by main.ts for the
//    wildfire engine only, and FLOOD_STATEMENTS (packages/contracts/src/statements/flood.ts)
//    is "data only: nothing reads it yet" (its own header). So the offer lists
//    no statement, no competing pair, and no thinking box, although
//    FLOOD_STATEMENTS names these pages.
//  - settings: rain amount, storm length, starting water level and the time
//    period, with their dimensions from ./dimensions.ts. NOT ESTABLISHED per
//    page: which of these the student can change on that page (they are the
//    model's own controls, embedded; pages.json holds presets and switches, not
//    control lists; the page title "Starting Water Level" on a2p6 hints that
//    a2p1 may not offer it). The offer says all four on every page.
//  - map-click, map-layer, permeability-layer, time-slider, pause: NOT
//    ESTABLISHED per page. They are controls of the embedded model that the
//    extractor reads events for (SimulationClicked, MapLayerChanged,
//    TimeSliderChanged, SimulationStopped); the offer says they are on every page.
//  - zones: false (flood has one map, no zones).

import type { ActivityOffer, OfferDisplay } from "@hazbot/reporting";
import { FLOOD_SETTING_DIMENSION, FLOOD_SETTINGS } from "./dimensions";
import { FLOOD_SIM } from "./extractor";

// From pages.json: [tabs, maxLevees] of the pages the fixtures are replayed on.
const PAGES: Readonly<Record<string, { readonly gauges: boolean; readonly maxLevees: number }>> = {
  a2p1: { gauges: false, maxLevees: 0 },
  a4p5: { gauges: true, maxLevees: 10 },
};

export function floodOffer(page: string): ActivityOffer {
  const p = PAGES[page];
  if (p === undefined) throw new Error(`no flood offer is written for page "${page}"`);
  const levees = p.maxLevees > 0;
  const displays: OfferDisplay[] = ["graph", "time-slider", "pause", "map-click", "map-layer", "permeability-layer"];
  if (p.gauges) displays.push("gauge");
  if (levees) displays.push("levee");
  return {
    activity: { sim: FLOOD_SIM, page },
    runs: true,
    settings: FLOOD_SETTINGS.filter((s) => s !== "levees" || levees).map((name) => ({ name, dimension: FLOOD_SETTING_DIMENSION[name] })),
    zones: false,
    displays,
    thinkingBox: false,
    statements: [],
    competing: [],
  };
}
