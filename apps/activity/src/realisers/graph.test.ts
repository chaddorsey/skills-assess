// Unit E1: the graph realisers against a fake simGraph port. Realiser modules
// are imported directly (test files are exempt from the import-graph rule).
import { describe, expect, it } from "vitest";
import type { GraphHighlightSpec } from "@hazbot/contracts";
import {
  clearGraphHighlightRealiser,
  closeGraphRealiser,
  GRAPH_ECHO_TTL_MS,
  highlightGraphRealiser,
  openGraphRealiser,
  setGraphRangeRealiser,
} from "./graph";
import type { GraphRange } from "@hazbot/contracts";
import type { GraphRangeOutcome, GraphTabOutcome, RealiserContext, SimGraphPort } from "./types";

function fake(over: Partial<SimGraphPort> = {}) {
  const marks: (GraphHighlightSpec | null)[] = [];
  // Bound expectations, as [name, causeSeq, ttl] (what `expectEcho` used to
  // receive), and every ticket with its state.
  const echoes: [string, number, number][] = [];
  const tickets: { name: string; ttl: number; state: "pending" | "bound" | "cancelled"; pendingAtPress: boolean }[] = [];
  const said: string[] = [];
  let open = false;
  let range: GraphRange = "recent";
  const presses: string[] = [];
  const setRange = (want: GraphRange): GraphRangeOutcome => {
    markPress();
    if (!open) return "closed";
    if (range === want) return "already";
    presses.push(`range:${want}`);
    range = want;
    return "pressed";
  };
  const markPress = (): void => {
    for (const t of tickets) if (t.state === "pending") t.pendingAtPress = true;
  };
  const toggle = (want: boolean): GraphTabOutcome => {
    markPress();
    if (open === want) return "already";
    open = want;
    return "pressed";
  };
  const simGraph: SimGraphPort = {
    open: () => toggle(true),
    close: () => toggle(false),
    spec: (series, stretch) => (series === "zone1" ? (stretch === "whole" ? { zone: 1 } : { zone: 1, fromHour: 3, toHour: 4 }) : null),
    highlight: (spec) => (marks.push(spec), true),
    setRange,
    ...over,
  };
  const context: RealiserContext = {
    simGraph,
    pendEcho: (name, ttl) => {
      const t = { name, ttl, state: "pending" as "pending" | "bound" | "cancelled", pendingAtPress: false };
      tickets.push(t);
      return {
        bind: (seq) => {
          if (t.state !== "pending") return;
          t.state = "bound";
          echoes.push([name, seq, ttl]);
        },
        cancel: () => {
          if (t.state === "pending") t.state = "cancelled";
        },
      };
    },
    announce: (text) => void said.push(text),
  };
  return { context, marks, echoes, tickets, said, presses, isOpen: () => open, range: () => range };
}

describe("openGraph / closeGraph", () => {
  it("open presses once and registers the ChartTabShown echo from recorded(seq)", async () => {
    const f = fake();
    const r = openGraphRealiser({ type: "openGraph" }, f.context);
    expect(r.ok).toBe(true);
    expect(f.isOpen()).toBe(true);
    expect(f.echoes).toEqual([]); // not before the dispatch is recorded
    if (r.ok) r.recorded?.(42);
    expect(f.echoes).toEqual([["ChartTabShown", 42, GRAPH_ECHO_TTL_MS]]);
    expect(f.said).toEqual(["The graph is open."]);
  });

  it("open on an open graph succeeds without pressing, and expects no echo", () => {
    const f = fake();
    openGraphRealiser({ type: "openGraph" }, f.context);
    const again = openGraphRealiser({ type: "openGraph" }, f.context);
    expect(again).toEqual({ ok: true });
    expect(f.isOpen()).toBe(true);
  });

  it("close presses only when open; its echo is ChartTabHidden", () => {
    const f = fake();
    expect(closeGraphRealiser({ type: "closeGraph" }, f.context)).toEqual({ ok: true });
    openGraphRealiser({ type: "openGraph" }, f.context);
    const r = closeGraphRealiser({ type: "closeGraph" }, f.context);
    if (r.ok) r.recorded?.(7);
    expect(f.echoes).toEqual([["ChartTabHidden", 7, GRAPH_ECHO_TTL_MS]]);
    expect(f.isOpen()).toBe(false);
  });

  it("waits for the panel to settle when the port can say so", async () => {
    let settle!: () => void;
    const f = fake({ settled: () => new Promise<void>((resolve) => (settle = resolve)) });
    const r = openGraphRealiser({ type: "openGraph" }, f.context);
    expect(r.ok && r.done).toBeInstanceOf(Promise);
    settle();
    if (r.ok) await r.done;
  });

  it("refuses without the port, or when the tab is not there", () => {
    expect(openGraphRealiser({ type: "openGraph" }, {})).toEqual({ ok: false, reason: expect.stringContaining("simGraph port not wired") });
    const f = fake({ open: () => null });
    expect(openGraphRealiser({ type: "openGraph" }, f.context)).toEqual({ ok: false, reason: expect.stringContaining("tab is not there") });
  });
});

describe("highlightGraph / clearGraphHighlight", () => {
  it("marks the spec the port computes from the graph as drawn", () => {
    const f = fake();
    expect(highlightGraphRealiser({ type: "highlightGraph", series: "zone1", stretch: "whole" }, f.context)).toEqual({ ok: true });
    expect(highlightGraphRealiser({ type: "highlightGraph", series: "zone1", stretch: "steepest" }, f.context)).toEqual({ ok: true });
    expect(f.marks).toEqual([{ zone: 1 }, { zone: 1, fromHour: 3, toHour: 4 }]);
    expect(f.said).toEqual(["The zone 1 line on the graph is highlighted.", "The zone 1 line on the graph is highlighted."]);
  });

  it("refuses a line that is not drawn now, and a missing hook", () => {
    const f = fake();
    expect(highlightGraphRealiser({ type: "highlightGraph", series: "zone2", stretch: "whole" }, f.context))
      .toEqual({ ok: false, reason: "graph zone2 (whole) is not drawn now" });
    expect(f.marks).toEqual([]);
    const g = fake({ highlight: () => false });
    expect(highlightGraphRealiser({ type: "highlightGraph", series: "zone1", stretch: "whole" }, g.context).ok).toBe(false);
    expect(clearGraphHighlightRealiser({ type: "clearGraphHighlight" }, g.context).ok).toBe(false);
  });

  it("clear passes null", () => {
    const f = fake();
    expect(clearGraphHighlightRealiser({ type: "clearGraphHighlight" }, f.context)).toEqual({ ok: true });
    expect(f.marks).toEqual([null]);
  });
});

// Unit E11 (plan amendment 58).
describe("setGraphRange", () => {
  const all = { type: "setGraphRange", range: "all" } as const;

  it("refuses with a reason while the graph is closed, and presses nothing", () => {
    const f = fake();
    expect(setGraphRangeRealiser(all, f.context)).toEqual({ ok: false, reason: expect.stringContaining("the graph is closed") });
    expect(f.presses).toEqual([]);
    expect(f.echoes).toEqual([]);
  });

  it("presses once and registers the GraphDataRangeToggled echo from recorded(seq); again presses nothing", () => {
    const f = fake();
    openGraphRealiser({ type: "openGraph" }, f.context);
    const r = setGraphRangeRealiser(all, f.context);
    expect(r.ok).toBe(true);
    expect(f.presses).toEqual(["range:all"]);
    expect(f.range()).toBe("all");
    expect(f.echoes).toEqual([]); // not before the dispatch is recorded
    if (r.ok) r.recorded?.(9);
    expect(f.echoes).toEqual([["GraphDataRangeToggled", 9, GRAPH_ECHO_TTL_MS]]);
    expect(f.said.at(-1)).toBe("The graph shows all the data.");
    // Already showing all: accepted, nothing pressed, no echo expected.
    expect(setGraphRangeRealiser(all, f.context)).toEqual({ ok: true });
    expect(f.presses).toEqual(["range:all"]);
    // And back to recent.
    const back = setGraphRangeRealiser({ type: "setGraphRange", range: "recent" }, f.context);
    if (back.ok) back.recorded?.(10);
    expect(f.presses).toEqual(["range:all", "range:recent"]);
    expect(f.echoes.at(-1)).toEqual(["GraphDataRangeToggled", 10, GRAPH_ECHO_TTL_MS]);
  });

  it("waits for the redraw when the port can say so", async () => {
    let settle!: () => void;
    const f = fake({ rangeSettled: () => new Promise<void>((resolve) => (settle = resolve)) });
    openGraphRealiser({ type: "openGraph" }, f.context);
    const r = setGraphRangeRealiser(all, f.context);
    expect(r.ok && r.done).toBeInstanceOf(Promise);
    settle();
    if (r.ok) await r.done;
  });

  it("refuses without the port, without setRange, or when the control is not there", () => {
    expect(setGraphRangeRealiser(all, {})).toEqual({ ok: false, reason: expect.stringContaining("simGraph port not wired") });
    const bare = fake({ setRange: undefined });
    expect(setGraphRangeRealiser(all, bare.context)).toEqual({ ok: false, reason: expect.stringContaining("has no setRange") });
    const gone = fake({ setRange: () => null });
    expect(setGraphRangeRealiser(all, gone.context)).toEqual({ ok: false, reason: expect.stringContaining("not there") });
  });
});

// The attribution-race fix (docs/completion/E11.md, "Attribution race"): the
// echo's expectation exists BEFORE the press, and is withdrawn when nothing
// was pressed, so no expectation is left for an echo that will not come.
describe("echo tickets: registered before the press, cancelled when nothing is pressed", () => {
  it("openGraph, closeGraph and setGraphRange register their ticket before pressing, and bind it to the dispatch", () => {
    const f = fake();
    const open = openGraphRealiser({ type: "openGraph" }, f.context);
    const all = setGraphRangeRealiser({ type: "setGraphRange", range: "all" }, f.context);
    const close = closeGraphRealiser({ type: "closeGraph" }, f.context);
    expect(f.tickets.map((t) => [t.name, t.ttl, t.state, t.pendingAtPress])).toEqual([
      ["ChartTabShown", GRAPH_ECHO_TTL_MS, "pending", true],
      ["GraphDataRangeToggled", GRAPH_ECHO_TTL_MS, "pending", true],
      ["ChartTabHidden", GRAPH_ECHO_TTL_MS, "pending", true],
    ]);
    if (open.ok) open.recorded?.(1);
    if (all.ok) all.recorded?.(2);
    if (close.ok) close.recorded?.(3);
    expect(f.tickets.map((t) => t.state)).toEqual(["bound", "bound", "bound"]);
    expect(f.echoes).toEqual([
      ["ChartTabShown", 1, GRAPH_ECHO_TTL_MS],
      ["GraphDataRangeToggled", 2, GRAPH_ECHO_TTL_MS],
      ["ChartTabHidden", 3, GRAPH_ECHO_TTL_MS],
    ]);
  });

  it("already / closed / no control / a press that throws: the ticket is cancelled", () => {
    const f = fake();
    expect(closeGraphRealiser({ type: "closeGraph" }, f.context)).toEqual({ ok: true }); // already closed
    expect(setGraphRangeRealiser({ type: "setGraphRange", range: "all" }, f.context).ok).toBe(false); // closed
    openGraphRealiser({ type: "openGraph" }, f.context);
    expect(openGraphRealiser({ type: "openGraph" }, f.context)).toEqual({ ok: true }); // already open
    const gone = fake({ open: () => null });
    expect(openGraphRealiser({ type: "openGraph" }, gone.context).ok).toBe(false);
    const boom = fake({ open: () => { throw new Error("boom"); } });
    expect(() => openGraphRealiser({ type: "openGraph" }, boom.context)).toThrow("boom");
    expect(f.tickets.map((t) => [t.name, t.state])).toEqual([
      ["ChartTabHidden", "cancelled"],
      ["GraphDataRangeToggled", "cancelled"],
      ["ChartTabShown", "pending"], // the one real press, not yet recorded
      ["ChartTabShown", "cancelled"],
    ]);
    expect(gone.tickets.map((t) => t.state)).toEqual(["cancelled"]);
    expect(boom.tickets.map((t) => t.state)).toEqual(["cancelled"]);
    expect(f.echoes).toEqual([]);
  });
});
