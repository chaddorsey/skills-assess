// Flood's authored scripts (plan 004, unit S9), by the name a page asks for
// with `?script=<name>` (`features/script.ts` runs one from the page's
// simulation's `scripts` member and from nowhere else).
//
// Flood has no predicates (K7), so a flood script may not use `wait for`, `on`
// or `hold`; `mountScript` refuses such a script whole. Hazbot presses
// nothing in flood (plan 004, Boundaries): these only look, ring, move and
// point. Every name is in flood's vocabulary
// (packages/contracts/src/sims/flooding-model.ts).

import type { SimScripts } from "@hazbot/contracts";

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

export const floodScripts: SimScripts = { tour };
