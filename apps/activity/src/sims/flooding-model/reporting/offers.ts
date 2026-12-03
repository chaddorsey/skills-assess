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
//  - statements: plan 010, unit C13 puts plan 007's statement card on flood
//    pages, but ONLY with the page switch `statements=1` (features/flood-statement.ts;
//    off by default). So the offer depends on the switch, as wildfire's
//    thinking box depends on `engine=causal`:
//      - `floodOffer(page)` (switch off, the default) lists no statement, as
//        before C13. Every flood record fixture was recorded with no card (the
//        switch did not exist), so this is the offer the C8 replay uses, and its
//        output is unchanged.
//      - `floodOffer(page, { statements: true })` lists "statements poseable
//        here": the rows of FLOOD_STATEMENTS whose `pages` name the page (the
//        page's posing rule, flood-statement.ts `floodPoseProblem`), with
//        `misconception` from the row's `nodeKind`.
//    With the switch off: no competing pair. With it on: the pairs of those
//    statements whose idea nodes compete, by `floodStatementsCompete`
//    (FLOOD_IDEA_NODES `competesWith`, plan 012 G5; the extractor's function).
//    Either way: no thinking box (flood has none).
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

import { FLOOD_STATEMENTS } from "@hazbot/contracts";
import type { ActivityOffer, OfferDisplay, OfferedStatement } from "@hazbot/reporting";
import { FLOOD_SETTING_DIMENSION, FLOOD_SETTINGS } from "./dimensions";
import { FLOOD_SIM, floodStatementsCompete } from "./extractor";

// From pages.json: [tabs, maxLevees] of the pages the fixtures are replayed on.
const PAGES: Readonly<Record<string, { readonly gauges: boolean; readonly maxLevees: number }>> = {
  a2p1: { gauges: false, maxLevees: 0 },
  a4p5: { gauges: true, maxLevees: 10 },
};

// What the page's URL switched on. Absent: the switch is off.
export interface FloodOfferSwitches {
  // `statements=1`: plan 007's card is on the page (plan 010, C13).
  readonly statements?: boolean;
}

// The approved flood statements whose `pages` name `page`.
export function floodStatementsOffered(page: string): OfferedStatement[] {
  return FLOOD_STATEMENTS.filter((s) => (s.pages as readonly string[]).includes(page)).map((s) => ({ id: s.id, misconception: s.nodeKind === "misconception" }));
}

export function floodOffer(page: string, switches: FloodOfferSwitches = {}): ActivityOffer {
  const p = PAGES[page];
  if (p === undefined) throw new Error(`no flood offer is written for page "${page}"`);
  const levees = p.maxLevees > 0;
  const displays: OfferDisplay[] = ["graph", "time-slider", "pause", "map-click", "map-layer", "permeability-layer"];
  if (p.gauges) displays.push("gauge");
  if (levees) displays.push("levee");
  const statements = switches.statements === true ? floodStatementsOffered(page) : [];
  const competing: [string, string][] = [];
  for (let i = 0; i < statements.length; i++) {
    for (let j = i + 1; j < statements.length; j++) {
      if (floodStatementsCompete(statements[i]!.id, statements[j]!.id)) competing.push([statements[i]!.id, statements[j]!.id]);
    }
  }
  return {
    activity: { sim: FLOOD_SIM, page },
    runs: true,
    settings: FLOOD_SETTINGS.filter((s) => s !== "levees" || levees).map((name) => ({ name, dimension: FLOOD_SETTING_DIMENSION[name] })),
    zones: false,
    displays,
    thinkingBox: false,
    statements,
    competing,
  };
}
