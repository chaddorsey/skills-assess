// Connected Bio's authored scripts (plan 004, unit S12), by the name a page
// asks for with `?script=<name>` (features/script.ts runs one from the page's
// simulation's `scripts` member and from nowhere else).
//
// Connected Bio has no predicates (K7), so no script here may `wait for`, use
// `on` or `hold`: features/script.ts refuses such a script whole. Each script
// only draws attention (look, ring, point) and presses nothing (plan 004,
// Boundaries; plan 003, amendment 58). The source is written here rather than
// in a `.hazbot` file under `apps/activity/src/scripts/`, which is not in
// S12's Files list.

import type { SimScripts } from "@hazbot/contracts";

// The population space's Run button, then the space selector: Hazbot goes to
// each, looks at it, rings it and points at it, then clears the rings and goes
// home. For a population page (for example `?sim=connected-bio-spaces&page=a2p1`).
const populationTour = `# Connected Bio, population space: look, ring and point; press nothing.
moveTo anchor:run-button
lookAt anchor:run-button
pulse run-button
pointAt anchor:run-button
wait 2s
moveTo anchor:explore-options
lookAt anchor:explore-options
pulse explore-options
pointAt anchor:explore-options
wait 2s
clearPulse
goHome
`;

export const cbioScripts: SimScripts = { "population-tour": populationTour };
