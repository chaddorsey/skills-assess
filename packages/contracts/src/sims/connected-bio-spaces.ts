// Connected Bio (`connected-bio-spaces`, pin 236cd95, v2.1.0): its key, its
// page type and ids, and its vocabulary (plan 004, unit S12; K3, K4). Types
// and constant tables only.
//
// Connected Bio has no regions and no graph series here: plan 004 gives it no
// graph, region or highlight actions (Scope boundaries), so those tables are
// empty and the adapter has none of those capabilities (K7).

import type { AnchorLocator, SimPage } from "../sim";

export const CBIO_KEY = "connected-bio-spaces";

// The 21 pages of sequence 573 that embed the Connected Bio simulation, in
// the curriculum's order (docs/sims/connected-bio-spaces/CURRICULUM.md §1,
// §1b). An id is activity and page, as flood's and wildfire's are. Page A11P1
// embeds the simulation twice; its id names the first embed (ref 92403); the
// second (ref 92404) differs only in `topBar: true` (docs/completion/S12.md).
export const CBIO_PAGE_IDS = [
  "a2p1",
  "a2p2",
  "a2p3",
  "a4p3",
  "a4p4",
  "a4p5",
  "a5p1",
  "a5p3",
  "a5p4",
  "a8p1",
  "a8p3",
  "a10p3",
  "a10p4",
  "a10p5",
  "a11p1",
  "a11p2",
  "a11p3",
  "a11p4",
  "a11p5",
  "a11p6",
  "a13p3",
] as const;
export type CbioPageId = (typeof CBIO_PAGE_IDS)[number];

// One embedding page. `params` is the embed URL's whole query, which is one
// URL-encoded JSON object (CURRICULUM.md §1a; upstream
// `src/utilities/url-params.ts`), decoded and parsed.
export interface CbioPage extends SimPage {
  readonly id: CbioPageId;
  readonly title: string;
  readonly sourceActivity: number;
  readonly sourcePage: number;
  // The embed's `ref_id` in sequence 573, without "-MwInteractive".
  readonly embedRef: string;
  readonly params: { readonly [key: string]: unknown };
}

// The five anchors (plan 004, amendment 70; S12 chooses from CBIO §8). Each is
// a stable `data-test` hook of the simulation, found by CSS: Connected Bio
// marks its controls with `data-test`, not the `data-testid` a `testId`
// locator reads. None of the five is among the ids CBIO §8 lists as
// duplicated (`inspect-button`, which Breed and Reset in the breeding view
// share; `color`; the organism rows' controls). The table's key order is the
// page's list of controls (features/actions.ts, `surfaceTables`); none of the
// five encloses another.
//
//  - `run-button`, `reset-button`: the population space's Run/Pause and Reset
//    (upstream `populations-container.tsx`).
//  - `breed-button`: the breeding space's toolbar switch between the nesting
//    and the breeding view (upstream `breeding-container.tsx`). Not the Breed
//    button inside a pair, whose `data-test` is `inspect-button`.
//  - `explore-options`, `backpack-items`: the left panel's "Explore" space
//    buttons and "Sample" backpack slots, in every space (upstream
//    `left-nav-panel.tsx`).
export const CBIO_ANCHORS = {
  "run-button": { by: "css", selector: '[data-test="run-button"]' },
  "reset-button": { by: "css", selector: '[data-test="reset-button"]' },
  "breed-button": { by: "css", selector: '[data-test="breed-button"]' },
  "explore-options": { by: "css", selector: '[data-test="explore-options"]' },
  "backpack-items": { by: "css", selector: '[data-test="backpack-items"]' },
} as const satisfies { readonly [id: string]: AnchorLocator };

export const CBIO_REGION_NAMES: readonly string[] = [];
export const CBIO_GRAPH_SERIES: readonly string[] = [];
