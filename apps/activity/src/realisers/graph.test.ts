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
} from "./graph";
import type { GraphTabOutcome, RealiserContext, SimGraphPort } from "./types";

function fake(over: Partial<SimGraphPort> = {}) {
  const marks: (GraphHighlightSpec | null)[] = [];
  const echoes: [string, number, number][] = [];
  const said: string[] = [];
  let open = false;
  const toggle = (want: boolean): GraphTabOutcome => {
    if (open === want) return "already";
    open = want;
    return "pressed";
  };
  const simGraph: SimGraphPort = {
    open: () => toggle(true),
    close: () => toggle(false),
    spec: (series, stretch) => (series === "zone1" ? (stretch === "whole" ? { zone: 1 } : { zone: 1, fromHour: 3, toHour: 4 }) : null),
    highlight: (spec) => (marks.push(spec), true),
    ...over,
  };
  const context: RealiserContext = {
    simGraph,
    expectEcho: (name, seq, ttl) => void echoes.push([name, seq, ttl]),
    announce: (text) => void said.push(text),
  };
  return { context, marks, echoes, said, isOpen: () => open };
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
