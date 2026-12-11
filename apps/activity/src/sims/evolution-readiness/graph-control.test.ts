// @vitest-environment jsdom
// Plan 028, unit GR: the Evolution Readiness graph control member (`./graph-control.ts`) and what the page does with it:
//  - ER_GRAPH_KIND is held to the data it was measured against (the 19 incarnations of chart-options.json draw a
//    chart; the one whose layout has `chart-visibility` is the toggle);
//  - the refusal table, per page (capabilityRefusals(sim, page), features/actions.ts): on a page whose model draws no
//    chart, all five graph actions are refused naming the page and the model; on every other page only
//    setGraphRange; view / restoreView / highlight / clearHighlight / hold keep plan 022's refusals;
//  - the realisers over a port like Evolution Readiness's (no echo expected; a refusal from the control is the
//    action's refusal; the announcement names the series);
//  - wildfire's refusal table is unchanged ({}), with or without a page.
// jsdom: features/actions.ts imports `@hazbot/sim-host`, which reads `window` when it is imported.
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it, vi } from "vitest";
import { ER_INCARNATION_IDS, type Action } from "@hazbot/contracts";
import { capabilityRefusals, CAPABILITY_NEEDS } from "../../features/actions";
import { closeGraphRealiser, highlightGraphRealiser, openGraphRealiser } from "../../realisers/graph";
import type { RealiserContext, SimGraphPort } from "../../realisers/types";
import { wildfireAdapter } from "../wildfire-model/adapter";
import { erAdapter, ER_PAGES } from "./adapter";
import { ER_GRAPH_ACTIONS, ER_GRAPH_KIND, ER_NO_RANGE, erGraphControlMember, erGraphRefusals, erNoGraph } from "./graph-control";
import { ER_ANCHORS_BY_MODEL } from "./layout";
import { erGraphControl } from "@hazbot/sim-host/sims/evolution-readiness";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const CHART_OPTIONS = JSON.parse(readFileSync(path.resolve(HERE, "../../../../../fixtures/evolution-readiness/chart-options.json"), "utf8")) as { incarnations: Record<string, unknown> };

const meta = { source: "script", owner: undefined } as const;
const reasonOf = (table: ReturnType<typeof capabilityRefusals>, a: Action): string | null => {
  const r = table[a.type]?.(a as never, {}, meta);
  return r === undefined ? null : r.ok ? "ok" : r.reason;
};
const GRAPH: readonly Action[] = [
  { type: "openGraph" },
  { type: "closeGraph" },
  { type: "highlightGraph", series: "rabbits", stretch: "whole" },
  { type: "clearGraphHighlight" },
  { type: "setGraphRange", range: "all" },
];

describe("ER_GRAPH_KIND (plan 028, unit GR)", () => {
  it("covers the 24 incarnations; those with a chart are chart-options.json's; the toggle is the one with chart-visibility", () => {
    expect(Object.keys(ER_GRAPH_KIND)).toEqual([...ER_INCARNATION_IDS]);
    const withChart = ER_INCARNATION_IDS.filter((m) => ER_GRAPH_KIND[m] !== "none");
    expect([...withChart].sort()).toEqual(Object.keys(CHART_OPTIONS.incarnations).sort());
    expect(withChart).toHaveLength(19);
    expect(ER_INCARNATION_IDS.filter((m) => ER_GRAPH_KIND[m] === "toggle")).toEqual(
      ER_INCARNATION_IDS.filter((m) => (ER_ANCHORS_BY_MODEL[m] as readonly string[]).includes("chart-visibility")),
    );
    expect(ER_INCARNATION_IDS.filter((m) => ER_GRAPH_KIND[m] === "none")).toEqual([
      "five-sunlight-one-plant",
      "five-sunlight-three-plants",
      "three-sunlight",
      "field-one-plant-one-sunlight",
      "grass-rabbits-variation",
    ]);
  });

  it("the adapter carries the member: sim-host's control and the page refusals", () => {
    expect(erAdapter.graphControl).toBe(erGraphControlMember);
    expect(erGraphControlMember.open).toBe(erGraphControl.open);
    expect(erGraphControlMember.highlight).toBe(erGraphControl.highlight);
    expect(erGraphControlMember.echoes).toBeNull();
    expect(erGraphControlMember.refusals).toBe(erGraphRefusals);
  });
});

describe("the refusal table per page (plan 028, unit GR; was: every graph action refused naming graphControl, plan 022 K11)", () => {
  it("every one of the 45 pages: no chart -> all five refused, naming the page and the model; a chart -> only setGraphRange", () => {
    expect(ER_PAGES).toHaveLength(45);
    for (const page of ER_PAGES) {
      const table = capabilityRefusals(erAdapter, page.id);
      const none = ER_GRAPH_KIND[page.params.model] === "none";
      for (const a of GRAPH) {
        const want = none || a.type === "setGraphRange" ? `${a.type} is refused: on the page "${page.id}" ${none ? erNoGraph(page.params.model) : ER_NO_RANGE}` : null;
        expect([page.id, a.type, reasonOf(table, a)]).toEqual([page.id, a.type, want]);
      }
    }
  });

  it("the actions outside the graph keep plan 022's refusals (camera, region highlight, predicates)", () => {
    const table = capabilityRefusals(erAdapter, "a9p5");
    expect(Object.keys(table).sort()).toEqual(["clearHighlight", "highlight", "hold", "restoreView", "setGraphRange", "view"]);
    expect(reasonOf(table, { type: "view", region: { name: "field" } })).toBe('view is refused: the simulation "evolution-readiness" has no camera capability');
    expect(reasonOf(table, { type: "clearHighlight" })).toBe('clearHighlight is refused: the simulation "evolution-readiness" has no highlight capability');
    expect(Object.keys(CAPABILITY_NEEDS)).toEqual(expect.arrayContaining([...ER_GRAPH_ACTIONS]));
  });

  // The flip (curricula/capabilities.test.ts "plan 028 GR" says why it is pinned here).
  it("before GR (no graphControl) all five were refused naming graphControl; with it, none is (no page given)", () => {
    const { graphControl: _g, ...before } = erAdapter;
    const t = capabilityRefusals(before as typeof erAdapter);
    for (const a of GRAPH) expect([a.type, reasonOf(t, a)]).toEqual([a.type, `${a.type} is refused: the simulation "evolution-readiness" has no graphControl capability`]);
  });

  it("without a page (any caller written before GR) only the capability is checked, and it is present", () => {
    const table = capabilityRefusals(erAdapter);
    for (const a of GRAPH) expect([a.type, reasonOf(table, a)]).toEqual([a.type, null]);
  });

  it("a page this simulation does not have adds nothing", () => {
    expect(erGraphRefusals("no-such-page")).toEqual({});
  });

  it("wildfire: unchanged, nothing replaced, with or without a page", () => {
    expect(capabilityRefusals(wildfireAdapter)).toEqual({});
    expect(capabilityRefusals(wildfireAdapter, wildfireAdapter.pages.list[0]!.id)).toEqual({});
  });
});

describe("the graph realisers over Evolution Readiness's port (plan 028, unit GR)", () => {
  const port = (over: Partial<SimGraphPort>): SimGraphPort => ({
    open: () => "pressed",
    close: () => "pressed",
    spec: () => ({ zone: 3 }),
    highlight: () => true,
    echoes: null,
    ...over,
  });
  const context = (simGraph: SimGraphPort) => {
    const pendEcho = vi.fn(() => ({ bind: vi.fn(), cancel: vi.fn() }));
    const announce = vi.fn();
    return { ctx: { simGraph, pendEcho, announce } as unknown as RealiserContext, pendEcho, announce };
  };

  it("open that presses expects no echo (the shell logs no untrusted press); 'already' succeeds silently", () => {
    const c = context(port({}));
    expect(openGraphRealiser({ type: "openGraph" }, c.ctx)).toMatchObject({ ok: true });
    expect(c.pendEcho).not.toHaveBeenCalled();
    expect(c.announce).toHaveBeenCalledWith("The graph is open.");
    const a = context(port({ open: () => "already" }));
    expect(openGraphRealiser({ type: "openGraph" }, a.ctx)).toEqual({ ok: true });
    expect(a.announce).not.toHaveBeenCalled();
  });

  it("a refusal from the control is the action's refusal, its reason as given", () => {
    const c = context(port({ close: () => ({ refused: "the graph on this page is always shown: there is no control to close it" }) }));
    expect(closeGraphRealiser({ type: "closeGraph" }, c.ctx)).toEqual({ ok: false, reason: "the graph on this page is always shown: there is no control to close it" });
  });

  it("the highlight is announced by the series' name", () => {
    const c = context(port({}));
    expect(highlightGraphRealiser({ type: "highlightGraph", series: "white-rabbits", stretch: "whole" }, c.ctx)).toEqual({ ok: true });
    expect(c.announce).toHaveBeenCalledWith("The white rabbits series on the graph is highlighted.");
  });

  it("wildfire's port (no `echoes`) still expects ChartTabShown / ChartTabHidden", () => {
    const { echoes: _e, ...rest } = port({});
    const c = context(rest);
    openGraphRealiser({ type: "openGraph" }, c.ctx);
    closeGraphRealiser({ type: "closeGraph" }, c.ctx);
    expect(c.pendEcho.mock.calls.map((x) => (x as unknown[])[0])).toEqual(["ChartTabShown", "ChartTabHidden"]);
  });
});
