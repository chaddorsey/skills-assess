// The Evolution Readiness layout (plan 022, unit ER2).
//
// No bottom bar of wildfire's and flood's kind and no panel: the library's toolbar sits beside or
// under the model's field inside our shell, and each incarnation's own controls sit around it
// (shell/markup.js), as Connected Bio's and the Lab's do. With an empty bar and no panel every anchor
// is a control to `standingSpot` (features/actions.ts). `reachControls` is ER4's (plan 022 ER4 Files),
// so it is not set here.
//
// `anchorsByModel`: which of ER_ANCHORS's ids exist on each incarnation (the frame's document holds
// exactly one element for each): the toolbar's `play`, `pause` and `reset` on all 24, then that
// incarnation's own controls in the order its markup writes them. A curriculum page reads the list
// of the incarnation its `params.model` names. adapter.test.ts holds each list to markup.js (every
// `data-testid` the incarnation's markup writes, and no other), and every id to ER_ANCHORS (K3).

import type { ErIncarnationId, SimLayout } from "@hazbot/contracts";

const TOOLBAR = ["play", "pause", "reset"] as const;
const MOUNTAINS = ["mountains5", "mountains4", "mountains3", "mountains2", "mountains1"] as const;
const HIGHLIGHT = ["highlight-none", "highlight-big", "highlight-medium", "highlight-small"] as const;
const KEYPAD = ["up", "left", "right", "down", "hunger-slider"] as const;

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
  Object.entries(own).map(([m, ids]) => [m, [...TOOLBAR, ...ids]]),
) as unknown as { readonly [M in ErIncarnationId]: readonly string[] };

export const erLayout: SimLayout & { readonly anchorsByModel: typeof ER_ANCHORS_BY_MODEL } = {
  barControls: [],
  panel: null,
  anchorsByModel: ER_ANCHORS_BY_MODEL,
};
