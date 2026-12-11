// The Evolution Readiness simulations (`evolution-readiness`: concord-consortium/populations-models,
// pin 867018e, run inside our shell; plan 022, docs/plans/2026-12-09-022-feat-evolution-readiness-sims-plan.md):
// the key, the 24 incarnation ids, the page type, the event vocabulary the shell logs (K8), the
// student acts, the anchors, the region names and the graph series. Types and constant tables only.
//
// Plan 022 section 6: this file is the interface between the simulation (plan 022) and the parallel
// session (curriculum, statements, engine). It is FROZEN at unit ER2's commit; afterwards it changes
// only by appending (a new name at the end of a table, a new export).
//
// Written in unit ER2. Which capabilities read which table:
//  - ER_ANCHORS: the adapter's vocabulary now (ER2); ER4 adds `reachControls` to the layout.
//  - ER_REGION_NAMES, ER_GRAPH_SERIES: named now (decided in plan 022's ER4 section, so the frozen
//    interface holds them); the adapter has no `regions` and no `graphRead` until ER4 builds them
//    (K7: absent, not stubbed), so every action that needs one is refused until then.

import type { AnchorLocator, SimPage } from "../sim";

export const ER_KEY = "evolution-readiness";

// The 24 incarnations, in plan 022 section 1.1's order. An id is the upstream page's name
// (`interactives/<id>.jade`) and the shell's `?model=<id>`; the manifest is
// apps/activity/src/sims/evolution-readiness/incarnations.json (checked against the Jade pages by
// scripts/er-incarnations.test.mjs).
export const ER_INCARNATION_IDS = [
  "five-sunlight-one-plant",
  "five-sunlight-three-plants",
  "five-sunlight-three-plants-graph",
  "five-water-three-plants",
  "field-three-plants-breed-true",
  "three-sunlight",
  "field-one-plant-one-sunlight",
  "field-one-plant-variation",
  "field-water-one-plant-variation",
  "rabbit-controllable",
  "rabbit-controllable-multi",
  "hawk-controllable",
  "hawk-rabbit-evolution",
  "mountain-sunlight-variation",
  "mountain-sunlight-variation-chart",
  "grass-variation",
  "grass-rabbits-variation",
  "dam-plants-rabbits",
  "dam-plants-rabbits-reverse",
  "super-model-foxes-open",
  "super-model-no-foxes",
  "dam-plants",
  "hawk-rabbit-snow",
  "hawk-rabbit-brown",
] as const;
export type ErIncarnationId = (typeof ER_INCARNATION_IDS)[number];

// One page that embeds an incarnation. Plan 022 writes one page per incarnation (id = the
// incarnation id, title = its upstream label). The parallel session ADDS curriculum pages (ids
// `a<n>p<m>`) whose `params.model` names an incarnation; it does not remove the 24. The frame's
// URL is /sim/evolution-readiness/index.html?model=<params.model>.
export interface ErPage extends SimPage {
  readonly id: string;
  readonly title: string;
  readonly params: { readonly model: ErIncarnationId };
}

// The events the shell logs (plan 022 K8), posted as LARA `log {action, data}` through the
// iframe-phone endpoint the library opens (apps/activity/src/sims/evolution-readiness/shell/log.js).
// Data, by name:
//   ModelLoaded {model, seed, build}         once per load, when the model's environment exists
//   ModelStarted {}                          the environment starts (environment-start)
//   ModelStopped {by: "student"|"model"}     it stops while running; "student" when the stop
//                                            happened inside a student's press (Pause, Reset, …)
//   ModelReset {}                            environment-reset
//   OrganismsAdded {species, count, button}  a student's add: a scatter button's press, or a click
//                                            on the field in an add button's mode; `button` is
//                                            "add-<n>", the n-th add button of the toolbar (from 1)
//   OrganismsRemoved {species}               a remove button (user-removed-agents)
//   ToolSelected {tool: "info"|"carry"|"none"}  the student changes the field's tool
//   AgentInspected {species, properties}     a click with the info tool on an organism (plan 030 ER2: on
//                                            three-sunlight also `at` {x, y}, the organism's location, additive)
//   AgentCarried {species, from, to}         the carry tool picks up and drops an organism
//   ControlChanged {id, value}               a page control: a button (value: its label), a radio
//                                            (value: true when it becomes checked), a select (its
//                                            value), the speed slider (its number)
//   MessageShown {text}                      the model shows a message box (text: its words)
//   MessageClosed {}                         the student presses a message box's Ok
//   FieldPressed {x, y}                      a click (or touchstart) on the field that posted no other
//                                            event (the hawk's strike); environment coordinates, rounded
// Nothing per step, per offspring or per pointer move is logged; births, deaths and a model's
// silent top-ups are state (K10, ER3).
// Plan 025, unit RP1 (K10): every event's data may also carry `tick` (number: completed model steps
// since the load or the last reset) and `phase` ("setup" | "running" | "paused"; ModelStarted carries
// the phase before the start, ModelStopped "running", ModelReset the tick and phase before the reset,
// ModelLoaded 0 and "setup"; shell/log.js documents the rules). Both are additive and optional: a
// stream without them stays valid. FieldPressed was appended to ER_EVENTS, which held twelve events
// before (ModelLoaded … MessageClosed, the same order).
// Plan 025, unit RP8 (BG3): ModelStarted, ModelStopped and ModelReset data may also carry `state`, the shell's
// `hazbotRun.modelState()` at that point ({format, model, date, season, counts, settings, running}; a reset's is read
// before the library clears the field). Additive and optional, as `tick` and `phase` are.
// Plan 028, unit SB (docs/completion/028-SB.md): ModelStopped and ModelReset data may also carry `graph`, the page's
// charts sampled once per second of model time since the episode began (`er-graph-history/1`, shell/log.js
// `graphHistory`; read by apps/activity/src/features/er-story-views.ts). Additive and optional.
export const ER_EVENTS = [
  "ModelLoaded",
  "ModelStarted",
  "ModelStopped",
  "ModelReset",
  "OrganismsAdded",
  "OrganismsRemoved",
  "ToolSelected",
  "AgentInspected",
  "AgentCarried",
  "ControlChanged",
  "MessageShown",
  "MessageClosed",
  "FieldPressed", // Plan 025, unit RP1 (was twelve events, ending at MessageClosed)
] as const;
export type ErEventName = (typeof ER_EVENTS)[number];

// The student acts (the adapter member `studentActs`, declared on the adapter in ER3; plan 019 M2):
// the events of ER_EVENTS that are always the student acting on the simulation. Not listed:
// ModelLoaded and MessageShown (the page's and the model's), and ModelStopped, which the model also
// sends when it ends a run itself (`by: "model"`); a list of names cannot tell the two apart.
export const ER_STUDENT_ACTS = [
  "ModelStarted",
  "ModelReset",
  "OrganismsAdded",
  "OrganismsRemoved",
  "ToolSelected",
  "AgentInspected",
  "AgentCarried",
  "ControlChanged",
  "MessageClosed",
] as const;

// The anchors: elements of the shell's own document (the simulation frame), each found by its
// `data-testid`. `play`, `pause` and `reset` are the library's toolbar buttons, tagged by the shell
// (shell/shell.js; every incarnation has all three; Play and Pause are two buttons, one hidden at a
// time). The rest are the page controls the shell's markup writes (shell/markup.js), each on the
// incarnations that have it (the adapter's layout lists, per incarnation, which exist there). The
// table's key order is the page's list of controls (features/actions.ts, `surfaceTables`); none
// encloses another. Plan 022 ER4 may append (for example the add and tool buttons).
export const ER_ANCHORS = {
  play: { by: "testId", testId: "play" },
  pause: { by: "testId", testId: "pause" },
  reset: { by: "testId", testId: "reset" },
  "make-graph": { by: "testId", testId: "make-graph" },
  up: { by: "testId", testId: "up" },
  left: { by: "testId", testId: "left" },
  right: { by: "testId", testId: "right" },
  down: { by: "testId", testId: "down" },
  "hunger-slider": { by: "testId", testId: "hunger-slider" },
  mountains1: { by: "testId", testId: "mountains1" },
  mountains2: { by: "testId", testId: "mountains2" },
  mountains3: { by: "testId", testId: "mountains3" },
  mountains4: { by: "testId", testId: "mountains4" },
  mountains5: { by: "testId", testId: "mountains5" },
  "chart-visibility": { by: "testId", testId: "chart-visibility" },
  "water-level-select": { by: "testId", testId: "water-level-select" },
  "rain-ok": { by: "testId", testId: "rain-ok" },
  "build-button": { by: "testId", testId: "build-button" },
  "remove-button": { by: "testId", testId: "remove-button" },
  "highlight-none": { by: "testId", testId: "highlight-none" },
  "highlight-small": { by: "testId", testId: "highlight-small" },
  "highlight-medium": { by: "testId", testId: "highlight-medium" },
  "highlight-big": { by: "testId", testId: "highlight-big" },
  "fullscreen-button": { by: "testId", testId: "fullscreen-button" },
  // Plan 022, unit ER4 (appended; the table froze at ER2): the library's other toolbar buttons, each tagged by the
  // shell with the `data-testid` unit ER5 names them by (shell/markup.js `TOOLBARS`, `ErMarkup.toolbar(id)`; shell.js
  // sets them as the library builds its toolbar): the add buttons by word, `add-<word>` (with `-<n>` where one page has
  // several of one word), the remove buttons beside them, `remove-<word>`, and the two tools. Every distinct id
  // TOOLBARS yields beyond play/pause/reset, in the order they first appear there (ER5's draft at 5db778b). The
  // layout lists which exist on each incarnation.
  "add-seeds": { by: "testId", testId: "add-seeds" },
  "add-seeds-1": { by: "testId", testId: "add-seeds-1" },
  "add-seeds-2": { by: "testId", testId: "add-seeds-2" },
  "add-seeds-3": { by: "testId", testId: "add-seeds-3" },
  "add-seeds-x": { by: "testId", testId: "add-seeds-x" },
  "add-seeds-y": { by: "testId", testId: "add-seeds-y" },
  "add-seeds-z": { by: "testId", testId: "add-seeds-z" },
  info: { by: "testId", testId: "info" },
  carry: { by: "testId", testId: "carry" },
  "add-grass": { by: "testId", testId: "add-grass" },
  "add-rabbits": { by: "testId", testId: "add-rabbits" },
  "add-hawks": { by: "testId", testId: "add-hawks" },
  "add-grass-a": { by: "testId", testId: "add-grass-a" },
  "add-grass-b": { by: "testId", testId: "add-grass-b" },
  "add-grass-c": { by: "testId", testId: "add-grass-c" },
  "remove-grass": { by: "testId", testId: "remove-grass" },
  "remove-rabbits": { by: "testId", testId: "remove-rabbits" },
  "remove-hawks": { by: "testId", testId: "remove-hawks" },
  "add-foxes": { by: "testId", testId: "add-foxes" },
  "remove-foxes": { by: "testId", testId: "remove-foxes" },
  "add-white": { by: "testId", testId: "add-white" },
  "add-brown": { by: "testId", testId: "add-brown" },
} as const satisfies { readonly [id: string]: AnchorLocator };

// The named places (decided in plan 022's ER4 section): flowerbox-1 … flowerbox-5 (top to bottom, or
// left to right for water), the field's halves, the mountain's sides, the dam's halves, and `field`
// (the whole canvas). Located by ER4's region locator; until then the adapter has no `regions`.
export const ER_REGION_NAMES = [
  "flowerbox-1",
  "flowerbox-2",
  "flowerbox-3",
  "flowerbox-4",
  "flowerbox-5",
  "field-top",
  "field-bottom",
  "mountain-left",
  "mountain-right",
  "dam-above",
  "dam-below",
  "field",
] as const;

// The graphs' series (decided in plan 022's ER4 section). Read by ER4's graph reader; until then the
// adapter has no `graphRead`.
export const ER_GRAPH_SERIES = [
  "plants",
  "rabbits",
  "white-rabbits",
  "brown-rabbits",
  "hawks",
  "foxes",
  "grass",
  "flowers-by-leaf-size",
  "flowers-by-root-size",
  "by-size-top",
  "by-size-bottom",
] as const;
