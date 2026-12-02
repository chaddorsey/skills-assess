// What a wildfire page offers, as data for reports (plan 010, unit C8): the
// `ActivityOffer` the weighing needs to tell "the page never offered this"
// (no-opportunity) from "it was offered and too little was seen". For reports
// only: nothing in the page, the engine, the record or the learner state
// imports it (sims/reporting-boundary.test.ts).
//
// Where each fact comes from:
//  - statements: the rows of WILDFIRE_STATEMENTS (packages/contracts/src/statements/wildfire.ts)
//    whose `pages` list the page id. The engine poses a statement on a page
//    only from this list (engine/policy/causal.ts `poseableOn`: `s.pages.includes(page)`).
//    `misconception` is the row's `nodeKind`.
//  - competing: two statements of the page whose idea nodes compete, by
//    `wildfireStatementsCompete` (WILDFIRE_IDEA_NODES `competesWith`, the same
//    function the extractor uses).
//  - settings: the six frame variables (FRAME_VARIABLES, packages/contracts/src/engine.ts),
//    each with its dimension from ./dimensions.ts. NOT ESTABLISHED per page: that
//    each is changeable on every page. The simulation's own controls are in the
//    embedded model, and no table in this repository says which a page shows
//    (rungs.json `params` hold presets and switches, not control lists). The
//    offer therefore says all six, on every page.
//  - zones: true. The two pages with a rung id here (a2p3 "plainsTwoZone", a2p5
//    "mountainTwoZoneFixedTerrain", apps/activity/src/rungs/rungs.json) are two-zone
//    presets. The page id `rung-1` is a made-up page of a test fixture, not a
//    rung; it is given the same offer, and no statements (no row lists it).
//  - displays: graph, graph-range and vegetation-key (the events the extractor
//    reads: ChartTabShown, GraphDataRangeToggled, VegetationKeyShown). NOT
//    ESTABLISHED per page: that each page shows them; taken from the simulation
//    having them. Flood-only displays (gauge, levee, ...) are not offered.
//  - thinkingBox: true, but only when the page's URL carries `engine=causal`
//    (apps/activity/src/main.ts mounts the thinking box and the statement card
//    under that switch). The offer describes the page with the switch on, as
//    the fixtures were recorded.

import { FRAME_VARIABLES, WILDFIRE_STATEMENTS } from "@hazbot/contracts";
import type { ActivityOffer, OfferedStatement } from "@hazbot/reporting";
import { wildfireDimensionOf } from "./dimensions";
import { WILDFIRE_SIM, wildfireStatementsCompete } from "./extractor";

export function wildfireOffer(page: string): ActivityOffer {
  const rows = WILDFIRE_STATEMENTS.filter((s) => (s.pages as readonly string[]).includes(page));
  const statements: OfferedStatement[] = rows.map((s) => ({ id: s.id, misconception: s.nodeKind === "misconception" }));
  const competing: [string, string][] = [];
  for (let i = 0; i < rows.length; i++) {
    for (let j = i + 1; j < rows.length; j++) {
      if (wildfireStatementsCompete(rows[i]!.id, rows[j]!.id)) competing.push([rows[i]!.id, rows[j]!.id]);
    }
  }
  return {
    activity: { sim: WILDFIRE_SIM, page },
    runs: true,
    settings: FRAME_VARIABLES.map((name) => ({ name, dimension: wildfireDimensionOf(name) })),
    zones: true,
    displays: ["graph", "graph-range", "vegetation-key"],
    thinkingBox: true,
    statements,
    competing,
  };
}
