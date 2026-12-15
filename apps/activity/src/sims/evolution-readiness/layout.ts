// The Evolution Readiness layout (plan 022, unit ER2; ER4 adds `reachControls`, the toolbar's other anchors and the
// surface members).
//
// No bottom bar of wildfire's and flood's kind and no panel: the library's toolbar sits beside or
// under the model's field inside our shell, and each incarnation's own controls sit around it
// (shell/markup.js), as Connected Bio's and the Lab's do. With an empty bar and no panel every anchor
// is a control to `standingSpot` (features/actions.ts). Plan 022, unit ER4: `reachControls` (plan 004
// amendment 95(b), as the Lab's and Connected Bio's) makes Hazbot stand so its hand ends beside the
// control's edge.
//
// `anchorsByModel`: which of ER_ANCHORS's ids exist on each incarnation (the frame's document holds
// exactly one element for each): the toolbar's `play`, `pause` and `reset` on all 24, then (ER4) the
// toolbar's other buttons in the library's order, then that incarnation's own controls in the order its
// markup writes them. A curriculum page reads the list of the incarnation its `params.model` names.
// adapter.test.ts holds each list to markup.js (every `data-testid` the incarnation's markup writes, and
// no other; the toolbar's against `ErMarkup.toolbar(id)` once unit ER5's markup.js has it), and every id
// to ER_ANCHORS (K3).
//
// `erSurface` (ER4): the optional adapter members, from `@hazbot/sim-host/sims/evolution-readiness`:
// `graphRead` (the shell's charts through `window.hazbotGraph`, K7) and `regions` (the named places,
// projected in 2D through the field's canvas, as the Lab's). Never present: graphControl, highlight,
// camera (plan 022 K11).

import type { ErIncarnationId, SimLayout } from "@hazbot/contracts";
import { erGraphRead, erRegionLocator } from "@hazbot/sim-host/sims/evolution-readiness";

const TOOLBAR = ["play", "pause", "reset"] as const;
const MOUNTAINS = ["mountains5", "mountains4", "mountains3", "mountains2", "mountains1"] as const;
const HIGHLIGHT = ["highlight-none", "highlight-big", "highlight-medium", "highlight-small"] as const;
const KEYPAD = ["up", "left", "right", "down", "hunger-slider"] as const;

// Plan 022, unit ER4: the library's toolbar buttons other than play, pause and reset, per incarnation, in the library's
// order (add buttons, each followed by its remove button where the model has one, then the tools). The ids are unit
// ER5's, which tags them (shell/markup.js `TOOLBARS`, read through `ErMarkup.toolbar(id)`; shell/shell.js sets them as
// the library builds the toolbar). Copied from ER5's draft (branch `er5-chrome` at 5db778b): every testid
// `ErMarkup.toolbar(id)` gives there, without play, pause and reset. adapter.test.ts compares this table with
// `ErMarkup.toolbar` once ER5's markup.js is on this branch.
const SEEDS_3 = ["add-seeds-1", "add-seeds-2", "add-seeds-3"] as const;
export const ER_TOOLBAR_BY_MODEL: { readonly [M in ErIncarnationId]: readonly string[] } = {
  "five-sunlight-one-plant": ["add-seeds"],
  "five-sunlight-three-plants": SEEDS_3,
  "five-sunlight-three-plants-graph": SEEDS_3,
  "five-water-three-plants": ["add-seeds-x", "add-seeds-y", "add-seeds-z", "info", "carry"],
  "field-three-plants-breed-true": [...SEEDS_3, "info"],
  "three-sunlight": ["add-seeds", "info", "carry"],
  "field-one-plant-one-sunlight": ["add-seeds", "info"],
  "field-one-plant-variation": ["add-seeds", "info"],
  "field-water-one-plant-variation": ["add-seeds", "info"],
  "rabbit-controllable": [],
  "rabbit-controllable-multi": [],
  "hawk-controllable": [],
  "hawk-rabbit-evolution": ["add-grass", "add-rabbits", "add-hawks", "info"],
  "mountain-sunlight-variation": ["add-seeds", "info"],
  "mountain-sunlight-variation-chart": ["add-seeds", "info"],
  "grass-variation": ["add-grass"],
  "grass-rabbits-variation": ["add-grass-a", "add-grass-b", "add-grass-c"],
  "dam-plants-rabbits": ["add-grass", "add-rabbits", "info"],
  "dam-plants-rabbits-reverse": ["info"],
  "super-model-foxes-open": ["add-grass", "remove-grass", "add-rabbits", "remove-rabbits", "add-hawks", "remove-hawks", "add-foxes", "remove-foxes", "info"],
  "super-model-no-foxes": ["add-grass", "remove-grass", "add-rabbits", "remove-rabbits", "add-hawks", "remove-hawks", "info"],
  "dam-plants": ["add-grass", "info"],
  "hawk-rabbit-snow": ["add-white", "add-brown", "info"],
  "hawk-rabbit-brown": ["add-rabbits", "info"],
};

const own: { readonly [M in ErIncarnationId]: readonly string[] } = {
  "five-sunlight-one-plant": [],
  "five-sunlight-three-plants": [],
  "five-sunlight-three-plants-graph": ["make-graph"],
  "five-water-three-plants": [],
  "field-three-plants-breed-true": [],
  "three-sunlight": [],
  "field-one-plant-one-sunlight": [],
  "field-one-plant-variation": [],
  "field-water-one-plant-variation": [],
  "rabbit-controllable": KEYPAD,
  "rabbit-controllable-multi": KEYPAD,
  "hawk-controllable": [],
  "hawk-rabbit-evolution": [],
  "mountain-sunlight-variation": [...MOUNTAINS, "chart-visibility"],
  "mountain-sunlight-variation-chart": MOUNTAINS,
  "grass-variation": ["water-level-select", "rain-ok"],
  "grass-rabbits-variation": [],
  "dam-plants-rabbits": ["build-button", ...HIGHLIGHT],
  "dam-plants-rabbits-reverse": ["remove-button", ...HIGHLIGHT],
  "super-model-foxes-open": [],
  "super-model-no-foxes": [],
  "dam-plants": ["build-button", ...HIGHLIGHT, "fullscreen-button"],
  "hawk-rabbit-snow": [],
  // Upstream's ids, kept: three radios "White", "Sandy", "Brown" named mountains5, 4 and 1 (wired to nothing; K13).
  "hawk-rabbit-brown": ["mountains5", "mountains4", "mountains1"],
};

export const ER_ANCHORS_BY_MODEL: { readonly [M in ErIncarnationId]: readonly string[] } = Object.fromEntries(
  Object.entries(own).map(([m, ids]) => [m, [...TOOLBAR, ...ER_TOOLBAR_BY_MODEL[m as ErIncarnationId], ...ids]]),
) as unknown as { readonly [M in ErIncarnationId]: readonly string[] };

export const erLayout: SimLayout & { readonly anchorsByModel: typeof ER_ANCHORS_BY_MODEL; readonly reachControls: true; readonly dockContent: string; readonly introFamilySlots: { readonly left: number; readonly right: number; readonly hand: "R" | "L" }; readonly playControl: string; readonly seedPots: { readonly buttons: string; readonly places: readonly string[] } } = {
  barControls: [],
  panel: null,
  anchorsByModel: ER_ANCHORS_BY_MODEL,
  // Plan 022, unit ER4.
  reachControls: true,
  // Plan 028, unit FX (the owner's D-dock-overlap = yes, 2026-12-10): the shell's frame (shell/shell.css `.er-frame`,
  // centred in the slot by shell.js fitFrame). The claim dock keeps off it (features/claim-dock.ts `dockPlacement`):
  // it covered the page-title strip and the top box's sun marker (docs/completion/028-BR.md).
  dockContent: ".er-frame",
  // Plan 030 EA (the owner's round-5 R5-covered = fix, "Yes: place the signs clear of the model's controls"): with intro
  // on, on the intro pages (a1p3, a1p4), the family stands in the right part of the simulation's panel (fractions of its
  // width), clear of the toolbar at the model frame's lower left (Play, the seed buttons, Reset). Read by main.ts and
  // features/family.ts slotsBetween; every other page, and intro off, keep slotsOver as before.
  // Plan 030 ER2 (R5-covered = fix; EA saw the crocodile's sign, held on its right, and the rabbit's, turned inward at
  // the screen's edge, overlap): every sibling holds its sign in its right hand (on screen left of its body), so the three
  // boards stand on the same side, a slot gap apart (features/family.ts mountFamily `place.hand`).
  introFamilySlots: { left: 0.5, right: 0.96, hand: "R" },
  // Plan 031, unit T (T2; features/tour-stops.ts `endOnPlay`): the Play/Start control a page tour ends on (tour=1 only;
  // the simulation's scripts are unchanged). Every incarnation's toolbar has it (TOOLBAR above).
  playControl: "play",
  // Plan 031 iteration 3, I3-T6 (features/seed-pots.ts): on the first press of a seed button in a page visit, the
  // flower boxes are ringed once each, in order (top to bottom; the water model's run left to right). A model without
  // flowerbox regions (the field models) rings nothing.
  seedPots: { buttons: '[data-testid^="add-seeds"]', places: ["flowerbox-1", "flowerbox-2", "flowerbox-3", "flowerbox-4", "flowerbox-5"] },
};

export interface ErSurface {
  readonly graphRead?: unknown;
  readonly regions?: unknown;
}

// Plan 022, unit ER4: graph read and regions (K11).
export const erSurface: ErSurface = {
  graphRead: erGraphRead,
  regions: erRegionLocator,
};
