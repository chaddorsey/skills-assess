// What an Evolution Readiness curriculum page offers, as data for reports (plan 023, unit EC10; as wildfire's and
// flood's `offers.ts`): the `ActivityOffer` the weighing needs. For reports only (sims/reporting-boundary.test.ts).
//
// Where each fact comes from:
//  - statements: the rows of contracts `EVO_PROPOSED_STATEMENTS` (packages/contracts/src/statements/evolution.ts, every
//    row PROPOSED) whose `pages` list the page id; `misconception` is the row's `nodeKind`.
//  - competing: none (best guess EC10-3, ./extractor.ts `erStatementsCompete`).
//  - runs: true on every curriculum page (every incarnation has Play, Pause and Reset: contracts ER_ANCHORS).
//  - settings: the 12 setting ids of the facts fold, each with its dimension (./dimensions.ts). NOT ESTABLISHED per
//    page: which a page's model lets the student change (the controls differ by incarnation; plan 022's
//    `022-PLANNING.md` appendix A lists them). The offer says all twelve on every page, as wildfire's says all six.
//  - zones: false (no Evolution Readiness model has zones).
//  - displays: `pause` on every page; `graph` where the page's incarnation shows one (`ER_INCARNATION_GRAPH`, held to
//    plan 022's apps/activity/src/sims/evolution-readiness/incarnations.json `graph` by ./offers.test.ts; this module
//    reads no JSON, so the table is written out).
//  - thinkingBox: true (the notebook; the curriculum's members are shown with `drafts=1`, plan 023 D3).
// The page is one of contracts `ER_PAGE_TABLE`'s 21 rows, or an incarnation id (plan 022's own 24 pages).

import { ER_PAGE_TABLE, EVO_PROPOSED_STATEMENTS, type ErIncarnationId } from "@hazbot/contracts";
import type { ActivityOffer, OfferDisplay, OfferedStatement } from "@hazbot/reporting";
import { ER_SETTING_IDS, erDimensionOf } from "./dimensions";
import { ER_SIM, erStatementsCompete } from "./extractor";

// Which graph each incarnation shows (plan 022 K5, `incarnations.json` `graph`).
export const ER_INCARNATION_GRAPH: { readonly [M in ErIncarnationId]: "none" | "bars" | "line" } = {
  "five-sunlight-one-plant": "none",
  "five-sunlight-three-plants": "none",
  "five-sunlight-three-plants-graph": "bars",
  "five-water-three-plants": "bars",
  "field-three-plants-breed-true": "bars",
  "three-sunlight": "none",
  "field-one-plant-one-sunlight": "none",
  "field-one-plant-variation": "bars",
  "field-water-one-plant-variation": "bars",
  "rabbit-controllable": "line",
  "rabbit-controllable-multi": "line",
  "hawk-controllable": "line",
  "hawk-rabbit-evolution": "line",
  "mountain-sunlight-variation": "bars",
  "mountain-sunlight-variation-chart": "bars",
  "grass-variation": "bars",
  "grass-rabbits-variation": "none",
  "dam-plants-rabbits": "bars",
  "dam-plants-rabbits-reverse": "bars",
  "super-model-foxes-open": "line",
  "super-model-no-foxes": "line",
  "dam-plants": "bars",
  "hawk-rabbit-snow": "bars",
  "hawk-rabbit-brown": "bars",
};

const incarnationOf = (page: string): ErIncarnationId | null =>
  ER_PAGE_TABLE.find((r) => r.id === page)?.incarnation ?? (Object.hasOwn(ER_INCARNATION_GRAPH, page) ? (page as ErIncarnationId) : null);

export function erOffer(page: string): ActivityOffer {
  const rows = EVO_PROPOSED_STATEMENTS.filter((s) => (s.pages as readonly string[]).includes(page));
  const statements: OfferedStatement[] = rows.map((s) => ({ id: s.id, misconception: s.nodeKind === "misconception" }));
  const competing: [string, string][] = [];
  for (let i = 0; i < rows.length; i++) {
    for (let j = i + 1; j < rows.length; j++) {
      if (erStatementsCompete(rows[i]!.id, rows[j]!.id)) competing.push([rows[i]!.id, rows[j]!.id]);
    }
  }
  const model = incarnationOf(page);
  const displays: OfferDisplay[] = model !== null && ER_INCARNATION_GRAPH[model] !== "none" ? ["graph", "pause"] : ["pause"];
  return {
    activity: { sim: ER_SIM, page },
    runs: true,
    settings: ER_SETTING_IDS.map((name) => ({ name, dimension: erDimensionOf(name) })),
    zones: false,
    displays,
    thinkingBox: true,
    statements,
    competing,
  };
}
