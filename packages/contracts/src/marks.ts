// Plan 019, unit W1m (the owner's "all recommendations", 2026-12-07, item 4: docs/completion/019-G2-review.md "Owner's
// later answers"): display marks, a simulation member (`SimAdapter.marks`) that any simulation may declare. Each mark is
// a wordless point or a key the simulation's displays lack; the common feature (apps/activity/src/features/marks.ts)
// reads only this member, behind the existing `glosses=1` switch (the switch of the W4 "glosses and keys" rows). Absent:
// no marks on that simulation. Malformed: a stated start-up error naming the simulation and the member (`checkMarks`
// in the feature, written as `bridgeParts` is).
//
// Words: a point has none. A key has either the simulation's OWN words, copied verbatim from its source with the file
// and line cited beside the declaration (`own-key`), or one owner-approved wording row, shown only as that row allows
// (`graph-key`, through `shownAs`, TD5). No mark composes words.

// A setting of the simulation that the page's parameters start and one logged event changes (its `value`).
export interface MarkSetting {
  // The page parameter that sets it at load (flood: `mapType`).
  readonly param: string;
  // Its value when the page does not set it (the simulation's own default).
  readonly fallback: string;
  // The student-event that changes it; its data's `value` is the new setting.
  readonly event: string;
  // The values for which the mark shows.
  readonly values: readonly string[];
}

export interface MarkKeyItem {
  // The swatch's colour, as the simulation draws it.
  readonly color: string;
  // The item's words, the simulation's own.
  readonly text: string;
}

export type DisplayMark =
  // One wordless point (a ring) at an anchor, the first time it is on screen in the student's session (not again on a
  // later page). Ends at the student's next act on the simulation, or when the anchor is gone.
  | { readonly id: string; readonly kind: "point-first-shown"; readonly anchor: string }
  // One wordless point (a ring) at the highest point of a graph series, once a page visit, the first time the open
  // graph shows that series past its peak (its last point lower than its highest). Ends at the student's next act on
  // the simulation, or when the graph no longer shows that point.
  | { readonly id: string; readonly kind: "point-graph-peak"; readonly series: string }
  // The simulation's own key (its title and items, verbatim), kept on screen under the simulation's frame, at its left,
  // whenever `shownWhile` holds.
  | { readonly id: string; readonly kind: "own-key"; readonly title: string; readonly items: readonly MarkKeyItem[]; readonly shownWhile: MarkSetting }
  // A key under the graph: one wording row's text, under the simulation's frame, below the anchor `under`, whenever the
  // graph is open.
  | { readonly id: string; readonly kind: "graph-key"; readonly row: string; readonly under: string };

export type DisplayMarkKind = DisplayMark["kind"];
export const DISPLAY_MARK_KINDS = ["point-first-shown", "point-graph-peak", "own-key", "graph-key"] as const satisfies readonly DisplayMarkKind[];
