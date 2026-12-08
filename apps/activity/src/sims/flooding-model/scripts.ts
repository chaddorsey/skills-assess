// Flood's authored scripts (plan 004, unit S9), by the name a page asks for
// with `?script=<name>` (`features/script.ts` runs one from the page's
// simulation's `scripts` member and from nowhere else).
//
// Flood has no predicates (K7), so a flood script may not use `wait for`, `on`
// or `hold`; `mountScript` refuses such a script whole. Hazbot presses
// nothing in flood (plan 004, Boundaries): these only look, ring, move and
// point. Every name is in flood's vocabulary
// (packages/contracts/src/sims/flooding-model.ts).

import { FLOOD_AFFORDANCES, type AffordanceEntry, type MenuPick, type SimScripts } from "@hazbot/contracts";
import { FLOOD_PAGE_ORDER } from "../../curricula/geo-flood-678/index";

// A wordless tour of flood's inputs and its graph: ring and point at the three
// inputs and Start, look at the Graph tab, then go home. Runs on any flood page
// (every page has these controls and the Graph tab).
const tour = `# Flood (plan 004, S9): Hazbot attends to the inputs and the graph.
# Wordless; nothing is pressed.
pulse rain-intensity
moveTo anchor:rain-intensity
pointAt anchor:rain-intensity
wait 2s
pulse starting-water-level
moveTo anchor:starting-water-level
pointAt anchor:starting-water-level
wait 2s
pulse start-stop-button
moveTo anchor:start-stop-button
pointAt anchor:start-stop-button
wait 2s
clearPulse
pulse graph-tab
lookAt anchor:graph-tab
wait 2s
clearPulse
goHome
`;

// Plan 012, unit G12: the worked demonstration's flood moment, chosen at page
// load with `?script=claims-demo` (the owner's decision of 2026-12-03: flood's
// half is shown with a script chosen at page load; no proposal path, engine or
// rule is built for flood). Its pick from the claims menu is declared below
// (FLOOD_SCRIPT_PICKS): attend:hazbot for ST-F-008 ("How much rain and how long
// it rains work together to decide how big the flood is."), whose G3 items are
// the rain amount, the storm length and the graph; so Hazbot rings and points
// at the rain-intensity and rain-duration controls and looks at the Graph tab.
// Wordless; nothing is pressed. Every action is one of attend:hazbot's.
// A flood script cannot wait for the simulation to load (flood has no
// predicates; plan 004 S9 found `?script=tour` on a cold page would ring
// controls not yet drawn), so it first waits a fixed 240 s: about 2.5 times
// the a2p1 load measured in plan 011 (about 1.5 minutes at a load of 10 to
// 15; docs/completion/011-F7.md). On a slower load its first actions are
// refused as "not on screen" and recorded so: that is flood's gap, stated in
// docs/completion/012-G12.md, not hidden.
const claimsDemo = `# Plan 012 (G12): attend:hazbot for ST-F-008. Wordless; nothing is pressed.
wait 240s
pulse rain-intensity
moveTo anchor:rain-intensity
pointAt anchor:rain-intensity
wait 6s
clearPulse
pulse rain-duration
moveTo anchor:rain-duration
pointAt anchor:rain-duration
wait 6s
clearPulse
pulse graph-tab
lookAt anchor:graph-tab
wait 6s
clearPulse
goHome
`;

// Plan 019, unit F6 (OD11, proceeding on the best guess): flood's wordless page tours, `tour-<page>`, played by
// features/tour.ts when the page is entered with `tour=1` (features/tour-mount.ts). Gated as plan 016 L7 gated the Lab's
// page tours (docs/completion/016-L7.md, departure 5): `tour=1` alone, since the scripts are a simulation member and
// `drafts=1` reaches only curriculum members.
//
// Unit M2 (the owner's G2 marks, 2026-12-07, verbatim in docs/completion/019-G2-review.md: "3. Flood page tours
// (wordless, nine pages): 3a=B (changed), 3b=A, 3c=A, 3d=A, 3e=A"): APPROVED (was PROPOSED). 3a B: each page's tour
// shows only what is new compared with the page before it in the curriculum's page order (FLOOD_PAGE_ORDER), so a page
// with nothing new has NO tour (its `tour-<page>` script does not exist); a1p7, the first page, keeps every control
// (was: 3a A, every control the page has, one tour on each of the nine pages). 3b A: `tour=1` alone (unchanged).
// The sheet with the marks: docs/pedagogy/review/page-tours-flood.md.
//
// Built, not written: a page's tour is the APPROVED flood affordance tours (contracts FLOOD_AFFORDANCES, generated from
// docs/pedagogy/store/authored/affordances-flood.json; the owner's review of 2026-12-04) of every affordance whose
// `pages` include the page and do NOT include the page before it, in that table's order, each tour's actions unchanged
// except its closing `goHome`, which is kept only once, at the end. So every action of a page tour is an action of an
// approved tour; no new words, no `moveTo`, nothing pressed. An affordance with no tour (time-period: `pages` empty)
// contributes nothing.
export const FLOOD_PAGE_TOURS_STATUS = "APPROVED" as const;

// The page before `page` in the curriculum's page order; null for the first page or a page not in the order.
export function floodPageBefore(page: string, order: readonly string[] = FLOOD_PAGE_ORDER): string | null {
  const i = order.indexOf(page);
  return i > 0 ? order[i - 1]! : null;
}

// The affordances whose tours make up `page`'s tour, in the table's order: those on the page and not on the page before.
export function floodPageTourParts(page: string, table: readonly AffordanceEntry[] = FLOOD_AFFORDANCES, order: readonly string[] = FLOOD_PAGE_ORDER): readonly AffordanceEntry[] {
  const before = floodPageBefore(page, order);
  const on = (a: AffordanceEntry, p: string): boolean => (a.pages as readonly string[]).includes(p);
  return table.filter((a) => a.tour !== null && a.tour !== undefined && on(a, page) && (before === null || !on(a, before)));
}

// The page tour's text: each part's tour without its last `goHome`, then one `goHome`; null when nothing is new.
export function floodPageTour(page: string, table: readonly AffordanceEntry[] = FLOOD_AFFORDANCES, order: readonly string[] = FLOOD_PAGE_ORDER): string | null {
  const parts = floodPageTourParts(page, table, order);
  if (parts.length === 0) return null;
  const body = parts.map((a) => {
    const lines = a.tour!.trimEnd().split("\n");
    if (lines.at(-1)!.trim() !== "goHome") throw new Error(`the flood affordance tour "${a.id}" does not end with goHome`);
    return `# ${a.id}\n${lines.slice(0, -1).join("\n")}\n`;
  });
  return `# Plan 019 (F6; unit M2, the owner's 3a B): the wordless page tour of ${page} (APPROVED): what is new against the page before, built from the approved flood affordance tours.\n${body.join("")}goHome\n`;
}

// Only the pages with something new have a tour (in FLOOD_PAGE_ORDER): a1p7, a2p6, a4p5 and a5p5.
export const FLOOD_PAGE_TOURS: SimScripts = Object.fromEntries(
  FLOOD_PAGE_ORDER.flatMap((p) => {
    const text = floodPageTour(p);
    return text === null ? [] : [[`tour-${p}`, text] as const];
  }),
);

export const floodScripts: SimScripts = { tour, "claims-demo": claimsDemo, ...FLOOD_PAGE_TOURS };

// Plan 012, unit G12: what each script picks from the claims menu, by script
// name. Read by the demonstration's tests only (the claims-demo unit test and
// e2e/claims-demo.spec.ts), which hold the pick against the menu derived from
// the record at the moment the script acts (claims/pick.ts, channel `script`).
// Nothing on the page reads it.
export const FLOOD_SCRIPT_PICKS: Readonly<Record<string, MenuPick>> = {
  "claims-demo": { claim: "ST-F-008", move: "attend:hazbot" },
};
