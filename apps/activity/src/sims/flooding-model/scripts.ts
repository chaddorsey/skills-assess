// Flood's authored scripts (plan 004, unit S9), by the name a page asks for
// with `?script=<name>` (`features/script.ts` runs one from the page's
// simulation's `scripts` member and from nowhere else).
//
// Flood has no predicates (K7), so a flood script may not use `wait for`, `on`
// or `hold`; `mountScript` refuses such a script whole. Hazbot presses
// nothing in flood (plan 004, Boundaries): these only look, ring, move and
// point. Every name is in flood's vocabulary
// (packages/contracts/src/sims/flooding-model.ts).

import type { MenuPick, SimScripts } from "@hazbot/contracts";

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

export const floodScripts: SimScripts = { tour, "claims-demo": claimsDemo };

// Plan 012, unit G12: what each script picks from the claims menu, by script
// name. Read by the demonstration's tests only (the claims-demo unit test and
// e2e/claims-demo.spec.ts), which hold the pick against the menu derived from
// the record at the moment the script acts (claims/pick.ts, channel `script`).
// Nothing on the page reads it.
export const FLOOD_SCRIPT_PICKS: Readonly<Record<string, MenuPick>> = {
  "claims-demo": { claim: "ST-F-008", move: "attend:hazbot" },
};
