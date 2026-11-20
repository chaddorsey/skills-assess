// Unit E1: the simulation's graph — openGraph, closeGraph, highlightGraph,
// clearGraphHighlight (plan KE3), over the `simGraph` port (bridge, patch 0003).
//
// Opening and closing press the simulation's OWN tab, the one simulation
// control Hazbot may press (plan Boundaries). Both are idempotent: asking for
// the state the panel is already in succeeds and presses nothing, so no echo
// is expected and nothing is logged. When the tab IS pressed, the simulation
// logs ChartTabShown / ChartTabHidden exactly as for a student; the realiser
// registers the echo from `recorded(seq)` (amendment 2 of the plan) so the
// record stamps that event `actor: "hazbot"`, `causeSeq: seq`.
//
// The highlight is drawn by the chart itself (a halo under the line), never by
// anything of ours over the graph.

import type { ActionOf } from "@hazbot/contracts";
import type { RealiserContext, RealiserResult } from "./types";

// How long after the press the simulation's echo may arrive. It comes by
// postMessage within milliseconds; the margin covers a busy main thread.
export const GRAPH_ECHO_TTL_MS = 3000;

const NO_GRAPH = "the graph is not available (simGraph port not wired)";

const refuse = (reason: string): RealiserResult => ({ ok: false, reason });

function press(
  context: RealiserContext,
  want: "open" | "close",
): RealiserResult {
  const graph = context.simGraph;
  if (!graph) return refuse(NO_GRAPH);
  const outcome = want === "open" ? graph.open() : graph.close();
  if (outcome === null) return refuse("the graph's tab is not there (simulation not loaded)");
  if (outcome === "already") return { ok: true };
  context.announce?.(want === "open" ? "The graph is open." : "The graph is closed.");
  const echo = want === "open" ? "ChartTabShown" : "ChartTabHidden";
  return {
    ok: true,
    done: want === "open" && graph.settled ? graph.settled() : undefined,
    recorded: (seq) => context.expectEcho?.(echo, seq, GRAPH_ECHO_TTL_MS),
  };
}

export const openGraphRealiser = (_action: ActionOf<"openGraph">, context: RealiserContext): RealiserResult =>
  press(context, "open");

export const closeGraphRealiser = (_action: ActionOf<"closeGraph">, context: RealiserContext): RealiserResult =>
  press(context, "close");

export function highlightGraphRealiser(action: ActionOf<"highlightGraph">, context: RealiserContext): RealiserResult {
  const graph = context.simGraph;
  if (!graph) return refuse(NO_GRAPH);
  const spec = graph.spec(action.series, action.stretch);
  if (!spec) return refuse(`graph ${action.series} (${action.stretch}) is not drawn now`);
  if (!graph.highlight(spec)) return refuse("the graph's highlight hook is not there (simulation not loaded)");
  context.announce?.(`The ${action.series === "zone1" ? "zone 1" : action.series === "zone2" ? "zone 2" : "zone 3"} line on the graph is highlighted.`);
  return { ok: true };
}

export function clearGraphHighlightRealiser(_action: ActionOf<"clearGraphHighlight">, context: RealiserContext): RealiserResult {
  const graph = context.simGraph;
  if (!graph) return refuse(NO_GRAPH);
  if (!graph.highlight(null)) return refuse("the graph's highlight hook is not there (simulation not loaded)");
  context.announce?.("The graph highlight is cleared.");
  return { ok: true };
}
