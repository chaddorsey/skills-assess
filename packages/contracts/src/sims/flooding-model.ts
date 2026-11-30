// Flood (`flooding-model`, pin 083868b, v2.6.1): its key, its page type and
// ids, and its vocabulary (plan 004, unit S3; K3, K4). Types and constant
// tables only.
//
// The vocabulary tables are empty in S3: S9 fills the anchors (FLOOD §5's
// test ids for the bar controls; role and text for the tabs), the regions
// (`gauge-1..3`) and the graph series, in this file.

import type { AnchorLocator, SimPage } from "../sim";

export const FLOOD_KEY = "flooding-model";

// The nine pages of sequence 678 that embed the Flood Explorer, in the
// curriculum's order (docs/sims/flooding-model/CURRICULUM.md §1). An id is
// activity and page, as wildfire's rung ids are.
export const FLOOD_PAGE_IDS = ["a1p7", "a2p1", "a2p6", "a3p4", "a4p5", "a4p7", "a5p2", "a5p4", "a5p5"] as const;
export type FloodPageId = (typeof FLOOD_PAGE_IDS)[number];

// One embedding page. `params` are the embed URL's parameters as the
// simulation reads them (`getURLParam` in upstream `src/config.ts`): key and
// value strings, in the URL's order, before the simulation converts a value
// to a boolean, number or array. The rules that produced them are in
// docs/completion/S3.md.
export interface FloodPage extends SimPage {
  readonly id: FloodPageId;
  readonly title: string;
  readonly sourceActivity: number;
  readonly sourcePage: number;
  // The embed's `ref_id` in sequence 678, without "-MwInteractive".
  readonly embedRef: string;
  readonly params: { readonly [key: string]: string };
}

export const FLOOD_ANCHORS: { readonly [id: string]: AnchorLocator } = {};
export const FLOOD_REGION_NAMES: readonly string[] = [];
export const FLOOD_GRAPH_SERIES: readonly string[] = [];
