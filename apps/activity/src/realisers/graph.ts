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
// Unit E11 (plan amendment 58): setGraphRange presses the graph's own "Show
// All Data" / "Show Recent Data" control, the one other simulation control
// Hazbot may press, by the same rules: refused while the panel is closed,
// idempotent, and the simulation's GraphDataRangeToggled echo attributed to
// Hazbot from `recorded(seq)`.
//
// The highlight is drawn by the chart itself (a halo under the line), never by
// anything of ours over the graph.

import type { ActionOf } from "@hazbot/contracts";
import type { EchoTicketPort, RealiserContext, RealiserResult } from "./types";

// The backstop for an echo expectation; normally it ends sooner.
//
// History. E1: 3000. E11 widened it to 10_000 after an echo arrived 5.0 s
// after its press; the orchestrator's run then saw one arrive later still
// (stamped "student"). The attribution-race fix (docs/completion/E11.md,
// "Attribution race") measured why: delivery waits behind main-thread tasks,
// which were up to 20.9 s long under load (6.4 s press-to-echo measured), so
// no wall-clock window is safe. The expectation now ends when the host's echo
// fence arrives (features/actions.ts, echoFence): the first moment at which
// everything the press posted has been delivered. This limit only applies if
// no fence ever comes (no window to post to); 60 s is about three times the
// longest main-thread task measured.
export const GRAPH_ECHO_TTL_MS = 60_000;

const NO_GRAPH = "the graph is not available (simGraph port not wired)";

const refuse = (reason: string): RealiserResult => ({ ok: false, reason });

// Runs a press with its echo ticket already registered: anything but
// "pressed" (and a press that throws) cancels the ticket, so no expectation is
// left for an echo that will not come.
function pressing<T>(ticket: EchoTicketPort | undefined, press: () => T): T {
  let outcome: T;
  try {
    outcome = press();
  } catch (e) {
    ticket?.cancel();
    throw e;
  }
  if (outcome !== "pressed") ticket?.cancel();
  return outcome;
}

function press(
  context: RealiserContext,
  want: "open" | "close",
): RealiserResult {
  const graph = context.simGraph;
  if (!graph) return refuse(NO_GRAPH);
  // The expectation exists before the press, so attribution does not depend on
  // whether the echo or the dispatch's `recorded(seq)` reaches the record first.
  // Plan 028, unit GR: the echo's name is the port's when it says (null: the
  // simulation logs nothing for Hazbot's press, so nothing is expected).
  const echoes = graph.echoes === undefined ? { open: "ChartTabShown", close: "ChartTabHidden" } : graph.echoes;
  const ticket = echoes === null ? undefined : context.pendEcho?.(echoes[want], GRAPH_ECHO_TTL_MS);
  const outcome = pressing(ticket, () => (want === "open" ? graph.open() : graph.close()));
  if (outcome === null) return refuse("the graph's tab is not there (simulation not loaded)");
  if (typeof outcome === "object") return refuse(outcome.refused);
  if (outcome === "already") return { ok: true };
  context.announce?.(want === "open" ? "The graph is open." : "The graph is closed.");
  return {
    ok: true,
    done: want === "open" && graph.settled ? graph.settled() : undefined,
    recorded: (seq) => ticket?.bind(seq),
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
  // Plan 028, unit GR (was: `zone3` for any series not zone1 or zone2): a series named otherwise (Evolution
  // Readiness's `rabbits`, `white-rabbits`, ...: a line or a set of bars) is announced as "the <name> series", its
  // hyphens as spaces.
  const zone = action.series === "zone1" ? "zone 1" : action.series === "zone2" ? "zone 2" : action.series === "zone3" ? "zone 3" : null;
  context.announce?.(zone ? `The ${zone} line on the graph is highlighted.` : `The ${action.series.replace(/-/g, " ")} series on the graph is highlighted.`);
  return { ok: true };
}

export function clearGraphHighlightRealiser(_action: ActionOf<"clearGraphHighlight">, context: RealiserContext): RealiserResult {
  const graph = context.simGraph;
  if (!graph) return refuse(NO_GRAPH);
  if (!graph.highlight(null)) return refuse("the graph's highlight hook is not there (simulation not loaded)");
  context.announce?.("The graph highlight is cleared.");
  return { ok: true };
}

export function setGraphRangeRealiser(action: ActionOf<"setGraphRange">, context: RealiserContext): RealiserResult {
  const graph = context.simGraph;
  if (!graph) return refuse(NO_GRAPH);
  if (!graph.setRange) return refuse("the graph's range control is not available (simGraph port has no setRange)");
  const ticket = context.pendEcho?.("GraphDataRangeToggled", GRAPH_ECHO_TTL_MS);
  const outcome = pressing(ticket, () => graph.setRange!(action.range));
  if (outcome === "closed") return refuse("the graph is closed: its Show All Data control is not on screen");
  if (outcome === null) return refuse("the graph's Show All Data control is not there (simulation not loaded)");
  if (outcome === "already") return { ok: true };
  context.announce?.(action.range === "all" ? "The graph shows all the data." : "The graph shows the recent data.");
  return {
    ok: true,
    done: graph.rangeSettled ? graph.rangeSettled(action.range) : undefined,
    recorded: (seq) => ticket?.bind(seq),
  };
}
