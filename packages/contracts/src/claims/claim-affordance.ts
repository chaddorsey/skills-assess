// Plan 012, unit G14: affordance tours mapped to claim paths. Types only (the
// package exports no function). The data is GENERATED into
// ./claim-affordances.ts by scripts/pedagogy-affordances.mjs from the authored
// docs/pedagogy/store/authored/affordances-<sim>.json (PROPOSED, for the
// owner's review as docs/pedagogy/review/affordance-tours.md) and G3's
// reveal-<sim>.json.
//
// An affordance is a setting, tool or display a reveal condition of unit G3
// names (its id is the G3 item id). Each has the targets on the page that
// stand for it (the exact table an attention move's or a tour's pointing is
// checked against: apps/activity/src/claims/pick.ts), the pages where they
// exist, a wordless tour as a script (look, point, pulse; no words, no hold,
// never operating the simulation), or null when nothing can be pointed at,
// and the rule by which the record shows the student used or consulted it
// (apps/activity/src/claims/affordances.ts).

import type { FloodConsultedKind } from "../sims/flood-facts";
import type { ClaimMapSim } from "./claim-state";

export type AffordanceKind = "setting" | "tool" | "display";

// What stands for the affordance on the page. A region matches any index of
// that region (zone 0, zone 1...); `graph` matches any line of the
// simulation's own graph.
export type AffordanceTarget =
  | { readonly kind: "anchor"; readonly id: string }
  | { readonly kind: "region"; readonly name: string }
  | { readonly kind: "graph" };

// How the record shows the student used or consulted it:
//  - student-event: a `student-event` entry of that name with actor student
//    (and, when `dataKey` is set, with that key in its data);
//  - flood-consulted: a fact of plan 011's displays-consulted fold of that
//    kind (and, when `which` is set, that tab or layer);
//  - not-observable: the record cannot show it (the reason is in the authored
//    file and on the review sheet).
export type AffordanceUseRule =
  | { readonly kind: "student-event"; readonly event: string; readonly dataKey: string | null }
  | { readonly kind: "flood-consulted"; readonly consulted: FloodConsultedKind; readonly which: string | null }
  | { readonly kind: "not-observable" };

export interface AffordanceEntry {
  readonly id: string;
  readonly kind: AffordanceKind;
  // Empty when it cannot be pointed at (then `tour` is null).
  readonly targets: readonly AffordanceTarget[];
  // Where every target its tour names exists (a page id of the simulation).
  readonly pages: readonly string[];
  // The tour, as a script in the language of
  // apps/activity/src/sources/script/language.ts; null: no anchor.
  readonly tour: string | null;
  readonly use: AffordanceUseRule;
}

// How G3 names an item a claim needs: varied, held at a value (or a tool held
// used), or read.
export type AffordanceVia = "vary" | "hold" | "read";

// The derived table: one row per claim record, the affordances its path needs.
export interface ClaimAffordances {
  readonly claim: string;
  // The counterpart whose reveal conditions it takes (G3 seeCounterpart), or null.
  readonly from: string | null;
  readonly needs: readonly { readonly affordance: string; readonly via: readonly AffordanceVia[] }[];
}

// One observation of use: the page and the seq of the entry that shows it.
export interface AffordanceUsePiece {
  readonly page: string;
  readonly seq: number;
}

// The fact for one affordance: what the record shows, or that it cannot show it.
export type AffordanceUseFact =
  | { readonly id: string; readonly observable: true; readonly used: boolean; readonly pieces: readonly AffordanceUsePiece[] }
  | { readonly id: string; readonly observable: false };

export interface AffordanceUseFacts {
  readonly sim: ClaimMapSim;
  // One per affordance, in the affordance table's order.
  readonly affordances: readonly AffordanceUseFact[];
}
