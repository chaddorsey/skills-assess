// The Evolution Readiness graph CONTROL (plan 028, unit GR; the owner's D-graph = "yes: build it", 2026-12-10). It
// reverses plan 022 K11's row "Graph control, highlight: Not built. No panel to open; no per-cell hook. Absent": the
// reasons K11 gave are answered here without an upstream patch, through our shell (apps/activity/src/sims/
// evolution-readiness/shell/charts.js, which is ours, K7):
//  - "no per-cell hook": the shell's `window.hazbotGraph` now has `highlight({series, from?, to?})` and
//    `highlighted()` (charts.js, "Hazbot's highlight"): a halo under one named series, drawn by the chart itself,
//    kept outside the chart store (so in no snapshot, saved run or replay) and touching no model state;
//  - "no panel to open": on 17 of the 19 incarnations that draw a chart it is always shown, so opening it is
//    "already" (nothing pressed). On `mountain-sunlight-variation` the model's own "Show Graph" button
//    (`chart-visibility`, a viewing control: apps/activity/src/sims/evolution-readiness/replay-view.ts) shows and
//    hides it, and Hazbot presses it as wildfire's Hazbot presses its graph tab. (`five-sunlight-three-plants-graph`'s
//    "Make graph" fills a chart that is drawn, empty, from the load; it sets `model.startData`, run-changing, and is
//    never pressed by Hazbot.)
//
// What the bridge takes (sim-host bridge/index.ts `isGraphController`): `open(reach, read, want)`,
// `highlight(reach, spec)`, `highlighted(reach)` and `echoes`. The page-level refusals (pages with no chart; the
// range control evo has none of) are apps/activity's (`sims/evolution-readiness/graph-control.ts`), which knows the
// page table.
//
// Echoes: none. The shell logs a press only when it is TRUSTED (shell/log.js "the student's presses"), and the host's
// `click()` is not, so pressing "Show Graph" logs no `ControlChanged` and nothing is attributed to anyone: the record
// keeps Hazbot's `action-dispatched` entry only. The shell's recorder (shell/record.js) likewise records trusted
// events only, and the seeded generators switch only on trusted presses (shell/random.js), so the press is in no
// saved run and draws no random number.
//
// Importable in node: nothing touches `window` when this file is loaded.
import { ER_GRAPH_SERIES, type GraphHighlightSpec } from "@hazbot/contracts";
import type { GraphRead, GraphTabOutcome } from "../../bridge/graph";
import type { ReachIn } from "../../bridge/reach-in";

// The model's own show/hide button (mountain-sunlight-variation), by the shell's data-testid (contracts ER_ANCHORS).
export const ER_CHART_TOGGLE = "chart-visibility";

// No control hides the chart.
export const ER_GRAPH_ALWAYS_SHOWN = "the graph on this page is always shown: there is no control to close it";

interface LiveErGraphHook {
  get(): unknown;
  highlight?(spec: { series: string; from?: number; to?: number } | null): number;
  highlighted?(): unknown;
}

export interface ErGraphControl {
  open(reach: ReachIn, read: GraphRead, want: boolean): GraphTabOutcome;
  highlight(reach: ReachIn, spec: GraphHighlightSpec | null): boolean;
  highlighted(reach: ReachIn): GraphHighlightSpec | null;
  // Pressing "Show Graph" logs nothing (above): no echo is expected.
  readonly echoes: null;
}

const finite = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

function button(reach: ReachIn, testId: string): HTMLElement | null {
  const found = reach.find({ by: "testId", testId });
  if (!found.ok || !found.value) return null;
  const el = found.value as HTMLElement;
  return typeof el.click === "function" ? el : null;
}

function hook(reach: ReachIn): LiveErGraphHook | null {
  const h = reach.global<LiveErGraphHook>("hazbotGraph", "no-graph");
  return h.ok && h.value && typeof h.value === "object" ? h.value : null;
}

// Opens (`want` true) or closes the chart. "already" when it is in that state (nothing pressed); "pressed" after one
// press of the model's "Show Graph" button; `{refused}` when asked to close a chart no control hides; null when there
// is nothing to read (not loaded, or no chart on the page).
export function erGraphOpen(reach: ReachIn, read: GraphRead, want: boolean): GraphTabOutcome {
  const now = read();
  if (now && now.open === want) return "already";
  const toggle = button(reach, ER_CHART_TOGGLE);
  if (toggle && now) {
    toggle.click();
    return "pressed";
  }
  if (!want && now) return { refused: ER_GRAPH_ALWAYS_SHOWN };
  return null;
}

// Marks a series (zone = its place in contracts ER_GRAPH_SERIES, from 1, as features/actions.ts `zoneOf` counts it)
// or clears with null. False when the spec is malformed, the shell's hook has no `highlight` (a bundle built before
// this unit), or the series is drawn nowhere now.
export function erGraphHighlight(reach: ReachIn, spec: GraphHighlightSpec | null): boolean {
  const h = hook(reach);
  if (!h || typeof h.highlight !== "function") return false;
  try {
    if (spec === null) return h.highlight(null) === 0;
    if (!Number.isInteger(spec.zone)) return false;
    const series = ER_GRAPH_SERIES[spec.zone - 1];
    if (series === undefined) return false;
    if (spec.fromHour !== undefined && !finite(spec.fromHour)) return false;
    if (spec.toHour !== undefined && !finite(spec.toHour)) return false;
    const marked = h.highlight({
      series,
      ...(spec.fromHour === undefined ? {} : { from: spec.fromHour }),
      ...(spec.toHour === undefined ? {} : { to: spec.toHour }),
    });
    return finite(marked) && marked > 0;
  } catch {
    return false;
  }
}

// What the shell marks now, as the bridge's spec (zone from 1); null when nothing is or it cannot be read.
export function erGraphHighlighted(reach: Pick<ReachIn, "global">): GraphHighlightSpec | null {
  const h = reach.global<LiveErGraphHook>("hazbotGraph", "no-graph");
  if (!h.ok || !h.value || typeof h.value.highlighted !== "function") return null;
  try {
    const x = h.value.highlighted() as { series?: unknown; from?: unknown; to?: unknown } | null;
    if (!x || typeof x !== "object" || typeof x.series !== "string") return null;
    const zone = (ER_GRAPH_SERIES as readonly string[]).indexOf(x.series) + 1;
    if (zone === 0) return null;
    return { zone, ...(finite(x.from) ? { fromHour: x.from } : {}), ...(finite(x.to) ? { toHour: x.to } : {}) };
  } catch {
    return null;
  }
}

export const erGraphControl: ErGraphControl = {
  open: erGraphOpen,
  highlight: erGraphHighlight,
  highlighted: erGraphHighlighted,
  echoes: null,
};
