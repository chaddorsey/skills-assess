// @vitest-environment jsdom
// Plan 004, unit S9: flood's surface members — the layout, the vocabulary,
// the graph reader, the gauge locator, the read-only camera and the scripts —
// as the page reads them. Amendment 86 and 94(b): the presence assertions for
// what S9 attaches live here. jsdom only because `features/actions.ts` imports
// `@hazbot/sim-host`, whose root touches `window` when imported.
import { describe, expect, it, vi } from "vitest";
import { FLOOD_ANCHORS, FLOOD_BAR_ANCHORS, type Action } from "@hazbot/contracts";
import { bridgeParts } from "@hazbot/sim-host";
import type { ReachIn } from "@hazbot/sim-host";
import { floodCamera, floodGaugeLocator, floodGraphRead, floodMapLocator } from "@hazbot/sim-host/sims/flooding-model";
import { capabilityRefusals, CAPABILITY_NEEDS, hasReadOnlyCamera, surfaceTables } from "../../features/actions";
import { mountScript } from "../../features/script";
import { parseScript } from "../../sources/script/language";
import { wildfireAdapter } from "../wildfire-model/adapter";
import { floodAdapter } from "./adapter";
import { floodScripts } from "./scripts";

const meta = { source: "script", owner: undefined } as const;
const refusal = (table: ReturnType<typeof capabilityRefusals>, a: Action): string | null => {
  const realise = table[a.type];
  if (!realise) return null;
  const r = realise(a as never, {}, meta);
  return r.ok ? null : r.reason;
};

describe("flood's adapter carries the members S9 attaches", () => {
  it("graphRead, regions and camera are flood's sim-host readers; scripts are scripts.ts's", () => {
    expect(floodAdapter.graphRead).toBe(floodGraphRead);
    expect(floodAdapter.regions).toBe(floodMapLocator);
    expect(floodAdapter.camera).toBe(floodCamera);
    expect(floodAdapter.scripts).toBe(floodScripts);
  });

  it("the bridge accepts them", () => {
    const parts = bridgeParts(floodAdapter);
    expect(parts).toMatchObject({ graphRead: floodGraphRead, regions: floodMapLocator, camera: floodCamera });
    expect(parts.anchors).toBe(FLOOD_ANCHORS);
  });

  // Plan 013, amendment 2026-12-05 by the orchestrator: the adapter's regions
  // are now floodMapLocator (gauges, then places). The guarantee the old pin
  // gave is kept: the gauge regions through the adapter are exactly
  // floodGaugeLocator's, on a page with every gauge tab, some, and none.
  it("the gauge regions through the adapter are identical to floodGaugeLocator's", () => {
    const crossSections = [
      { riverGauge: { x: 187 / 300, y: 223 / 300 }, marker: { anchorX: 0.6, anchorY: 0.35 } },
      { riverGauge: { x: 44 / 300, y: 132 / 300 }, marker: { anchorX: 0.5, anchorY: 0.5, scale: 1.3 } },
      { riverGauge: { x: 184 / 300, y: 63 / 300 }, marker: {} },
    ];
    const grid = { gridWidth: 300, gridHeight: 300, planeWidth: 1, planeHeight: 1, ftToViewUnit: 1 / 8000 };
    const regions = bridgeParts(floodAdapter).regions!;
    for (const tabs of [["maps", "graph", "gauge1", "gauge2", "gauge3"], ["maps", "graph", "gauge2"], ["maps", "graph"]]) {
      const config = { tabs, modelWidth: 8000, modelHeight: 8000, crossSections, pointsOfInterestImg: "data/present-maps/present_map_03_point_of_interest_labels.png" };
      const reach = { model: () => ({ ok: true, value: { sim: { config, crossSections }, grid, cellSize: 8000 / 300 } }) } as unknown as ReachIn;
      const gauges = floodGaugeLocator.locate(reach)!;
      const viaAdapter = regions.locate(reach)!.filter((r) => r.name.startsWith("gauge-"));
      expect(JSON.stringify(viaAdapter), tabs.join(",")).toBe(JSON.stringify(gauges));
      expect(gauges.length, tabs.join(",")).toBe(tabs.filter((t) => t.startsWith("gauge")).length);
    }
  });
});

describe("flood's layout passes the start-up check (K3)", () => {
  it("the bar is the contracts table's bar controls; the panel does not slide; no burn to stand beside", () => {
    const c = surfaceTables(floodAdapter);
    if (!c.ok) throw new Error(c.problems.join(" "));
    expect(c.tables.barControls).toEqual(Object.keys(FLOOD_BAR_ANCHORS));
    expect(c.tables.barTopControls).toEqual(Object.keys(FLOOD_BAR_ANCHORS));
    expect(c.tables.panel).toEqual({ slides: false, panelAnchor: "side-panel", tabAnchor: null });
    expect(c.tables.standBeside).toEqual([]);
    // Every anchor but the panel is a control Hazbot stands beside, tabs included.
    expect(c.tables.controls).toEqual(Object.keys(FLOOD_ANCHORS).filter((id) => id !== "side-panel"));
  });
});

describe("what flood refuses (K7; plan 004 amendment 94(d))", () => {
  const table = capabilityRefusals(floodAdapter);

  it("the camera is read-only: view and restoreView are refused saying so", () => {
    expect(hasReadOnlyCamera(floodAdapter)).toBe(true);
    expect(hasReadOnlyCamera(wildfireAdapter)).toBe(false);
    expect(refusal(table, { type: "view", region: { name: "gauge-1" } })).toBe(
      'view is refused: the simulation "flooding-model" has a read-only camera, which Hazbot does not move',
    );
    expect(refusal(table, { type: "restoreView" })).toBe(
      'restoreView is refused: the simulation "flooding-model" has a read-only camera, which Hazbot does not move',
    );
    // Wildfire's camera is not read-only: nothing of its is replaced.
    expect(capabilityRefusals(wildfireAdapter)).toEqual({});
  });

  it("graph control, highlight and holds are refused naming the capability", () => {
    for (const a of [{ type: "openGraph" }, { type: "setGraphRange", range: "all" }, { type: "highlightGraph", series: "flood-area", stretch: "whole" }] as Action[]) {
      expect(refusal(table, a), a.type).toBe(`${a.type} is refused: the simulation "flooding-model" has no graphControl capability`);
    }
    expect(refusal(table, { type: "highlight", region: { name: "gauge-1" }, style: "tint" })).toBe(
      'highlight is refused: the simulation "flooding-model" has no highlight capability',
    );
    expect(refusal(table, { type: "clearHighlight" })).toContain("no highlight capability");
    expect(refusal(table, { type: "hold", presenter: "activity", anchor: "start-stop-button", reason: "x", until: "sim.runStarted", maxMs: 1000 } as unknown as Action)).toContain(
      "no predicates capability",
    );
  });

  it("refuses exactly those: pointing, looking and rings are not replaced", () => {
    // Every action the page gates is refused on flood: the graph-control
    // five, highlight and clearHighlight, view and restoreView (read-only
    // camera), and hold.
    expect(Object.keys(table).sort()).toEqual(Object.keys(CAPABILITY_NEEDS).sort());
    for (const t of ["pointAt", "lookAt", "moveTo", "pulse", "clearPulse"]) expect(table, t).not.toHaveProperty(t);
  });
});

describe("flood's scripts", () => {
  it("each parses with flood's vocabulary and uses no predicate", () => {
    for (const [name, text] of Object.entries(floodScripts)) {
      // Plan 021, unit OX5 (named edit; was: every script parses with flood's own vocabulary): `tour-open` names our
      // page's controls (`page:*`, features/page-anchors.ts) and the Lab tabs (`model-tab:*`), so it parses only with the
      // open page's vocabulary (tour=1, companion=); sims/flooding-model/open-tour.test.ts parses it there.
      const parsed = parseScript(text, floodAdapter.vocabulary);
      if (name === "tour-open") {
        expect(parsed.ok, name).toBe(false);
        expect(text, name).not.toMatch(/^\s*(wait for|on|hold)\b/m);
        continue;
      }
      expect(parsed.ok, name).toBe(true);
      expect(text, name).not.toMatch(/^\s*(wait for|on|hold)\b/m);
    }
  });

  it("the page runs one by name (mountScript), and names the known ones otherwise", () => {
    const dispatcher = { dispatch: vi.fn(() => ({ accepted: new Promise(() => {}), completed: new Promise(() => {}) })), cancelOwner: vi.fn() } as never;
    const stream = { subscribe: () => () => {} };
    const s = mountScript(dispatcher, stream, floodAdapter, "?script=tour");
    expect(s.errors).toEqual([]);
    expect(s.run).not.toBeNull();
    const none = mountScript(dispatcher, stream, floodAdapter, "?script=fixture-cross");
    // Plan 019, unit F6 (orchestrator-named edit, 2026-12-07; was "(known: tour, claims-demo, tour-a1p7, tour-a2p1, tour-a2p6, tour-a3p4, tour-a4p5, tour-a4p7, tour-a5p2, tour-a5p4, tour-a5p5)"): the nine page tours.
    // Unit M2 (owner's G2 marks, 2026-12-07; was "(known: tour, claims-demo, tour-a1p7, tour-a2p1, tour-a2p6, tour-a3p4, tour-a4p5, tour-a4p7, tour-a5p2, tour-a5p4, tour-a5p5)"): 3a B, four page tours.
    // Plan 021, unit OX5 (named edit; was "(known: ..., tour-a5p5)"): + tour-open.
    expect(none.errors).toEqual([{ line: 0, message: 'no script is named "fixture-cross" for the simulation "flooding-model" (known: tour, claims-demo, tour-a1p7, tour-a2p6, tour-a4p5, tour-a5p5, tour-open)' }]);
  });
});
