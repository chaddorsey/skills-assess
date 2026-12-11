// The Evolution Readiness `graphControl` member (plan 028, unit GR; the owner's D-graph = "yes: build it",
// docs/completion/028-OWNER-ANSWERS-2026-12-10.md). It reverses plan 022 K11's "Graph control, highlight: absent"
// (docs/plans/2026-12-09-022-feat-evolution-readiness-sims-plan.md, K11), which refused `openGraph` and the other
// four graph actions on every Evolution Readiness page. What replaces it (docs/completion/028-GR.md):
//  - sim-host's `erGraphControl` (open, close, highlight through the shell's charts; no upstream patch);
//  - `refusals(page)` here: what is refused on a page before anything is tried, with the reason. Per incarnation
//    (`ER_GRAPH_KIND`):
//      "none"    the model draws no chart: all five graph actions are refused;
//      "shown"   a chart is drawn from the load and no control hides it: openGraph succeeds pressing nothing,
//                closeGraph is refused by the control ("always shown"), highlightGraph / clearGraphHighlight work;
//      "toggle"  the model's own "Show Graph" button shows and hides it (mountain-sunlight-variation): openGraph and
//                closeGraph press it once when needed;
//    and on every page setGraphRange is refused: no Evolution Readiness chart has a "Show All Data" / "Show Recent
//    Data" control (a line chart's axis grows to hold the whole run; charts.js `lineScale`).
//  - `view` and `restoreView` stay refused naming `camera` (K11's other row, "View control (camera): not
//    applicable (2D, fixed view)" stands: the field never pans or zooms), and the region `highlight` stays absent.
import type { ActionType, ErIncarnationId } from "@hazbot/contracts";
import { erGraphControl } from "@hazbot/sim-host/sims/evolution-readiness";
// The page list as adapter.ts reads it (imported from the data, not from adapter.ts, which imports this file).
import pages from "./pages.json";

export type ErGraphKind = "none" | "shown" | "toggle";

// Measured in a browser on 2026-12-10 (docs/completion/028-GR.md, "What the graph is"): which of the 24 models draws a
// chart and how it is shown. The 19 with a chart are the incarnations of fixtures/evolution-readiness/
// chart-options.json (graph-control.test.ts holds this table to it), and the one "toggle" is the one whose markup
// writes `chart-visibility` (layout.ts ER_ANCHORS_BY_MODEL).
export const ER_GRAPH_KIND: { readonly [M in ErIncarnationId]: ErGraphKind } = {
  "five-sunlight-one-plant": "none",
  "five-sunlight-three-plants": "none",
  "five-sunlight-three-plants-graph": "shown",
  "five-water-three-plants": "shown",
  "field-three-plants-breed-true": "shown",
  "three-sunlight": "none",
  "field-one-plant-one-sunlight": "none",
  "field-one-plant-variation": "shown",
  "field-water-one-plant-variation": "shown",
  "rabbit-controllable": "shown",
  "rabbit-controllable-multi": "shown",
  "hawk-controllable": "shown",
  "hawk-rabbit-evolution": "shown",
  "mountain-sunlight-variation": "toggle",
  "mountain-sunlight-variation-chart": "shown",
  "grass-variation": "shown",
  "grass-rabbits-variation": "none",
  "dam-plants-rabbits": "shown",
  "dam-plants-rabbits-reverse": "shown",
  "super-model-foxes-open": "shown",
  "super-model-no-foxes": "shown",
  "dam-plants": "shown",
  "hawk-rabbit-snow": "shown",
  "hawk-rabbit-brown": "shown",
};

export const ER_GRAPH_ACTIONS = ["openGraph", "closeGraph", "highlightGraph", "clearGraphHighlight", "setGraphRange"] as const satisfies readonly ActionType[];

// The reasons (capabilityRefusals prefixes `<type> is refused: on the page "<page>" `).
export const erNoGraph = (model: string): string => `its model (${model}) draws no graph`;
export const ER_NO_RANGE = 'no Evolution Readiness graph has a "Show All Data" control: it always shows the whole run';

export function erGraphRefusals(page: string): { readonly [T in ActionType]?: string } {
  const model = (pages as readonly { readonly id: string; readonly params: { readonly model: string } }[]).find((p) => p.id === page)?.params.model;
  // A page this simulation does not have: the page itself is refused elsewhere; nothing to add here.
  if (model === undefined) return {};
  const kind = ER_GRAPH_KIND[model as ErIncarnationId];
  if (kind === undefined || kind === "none") {
    const why = erNoGraph(model);
    return Object.fromEntries(ER_GRAPH_ACTIONS.map((t) => [t, why]));
  }
  return { setGraphRange: ER_NO_RANGE };
}

export const erGraphControlMember = { ...erGraphControl, refusals: erGraphRefusals };
