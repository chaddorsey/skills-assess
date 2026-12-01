// @vitest-environment jsdom
// Plan 004, unit S6 (K3, K7): the page surface takes its simulation from the
// adapter. An optional capability that is absent is refused with a reason
// naming it, and nothing reaches the simulation; a layout that names an
// anchor its vocabulary lacks fails at start-up with the anchor's name.
//
// Three levels: the refusal table alone (capabilityRefusals); a real
// dispatcher with fake ports and that table; and the real wiring
// (mountActions, over a fake bridge that counts every press). The file runs
// in jsdom: `@hazbot/sim-host` reads `window` when it is imported.
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it, vi } from "vitest";
import { ANCHOR_IDS, type Action, type SimAdapter, type StreamEvent } from "@hazbot/contracts";
import { createDispatcher, type RealiserPorts } from "../actions/dispatcher";
import { createCountingShield } from "../actions/holds";
import { createRecord } from "../evidence/record";
import { createMemoryStore } from "../evidence/store";
import { capabilityRefusals, CAPABILITY_NEEDS, mountActions, surfaceTables } from "../features/actions";
import { mountScript } from "../features/script";
import { floodAdapter } from "../sims/flooding-model/adapter";
import { wildfireAdapter } from "../sims/wildfire-model/adapter";
import { wildfireLayout, wildfireSurface } from "../sims/wildfire-model/layout";
import { wildfireScripts } from "../sims/wildfire-model/scripts";

// Plan 004 amendment 94(b): flood as S3 and S5 left it — no graphRead,
// regions, camera or scripts, and the empty layout — so that the flood cases
// below keep testing an adapter without those capabilities after S9 gives
// flood's own adapter them. S9 asserts flood's new members in its own tests
// (apps/activity/src/sims/flooding-model/surface.test.ts).
const floodBeforeS9: SimAdapter = (() => {
  const { graphRead: _g, regions: _r, camera: _c, scripts: _s, ...rest } = floodAdapter;
  return { ...rest, layout: { barControls: [], panel: null } };
})();

// Wildfire's adapter with some members taken away (absent, not undefined-valued).
function without(...members: readonly (keyof SimAdapter)[]): SimAdapter {
  const copy: Record<string, unknown> = { ...wildfireAdapter };
  for (const m of members) delete copy[m];
  return copy as unknown as SimAdapter;
}

const GRAPH_ACTIONS: readonly Action[] = [
  { type: "openGraph" },
  { type: "closeGraph" },
  { type: "highlightGraph", series: "zone1", stretch: "whole" },
  { type: "clearGraphHighlight" },
  { type: "setGraphRange", range: "all" },
];
const HOLD: Action = { type: "hold", presenter: "activity", anchor: "start-button", reason: "Press Start.", until: "sim.runStarted", maxMs: 10_000 };

// ---- 1. The refusal table ------------------------------------------------------

describe("capabilityRefusals: one refusing realiser per action whose capability is absent", () => {
  it("wildfire has every capability the page checks: nothing is replaced", () => {
    expect(capabilityRefusals(wildfireAdapter)).toEqual({});
  });

  it("flood (no graphControl, regions, highlight or predicates yet) refuses each such action, naming the capability", () => {
    const table = capabilityRefusals(floodBeforeS9);
    expect(Object.keys(table).sort()).toEqual(Object.keys(CAPABILITY_NEEDS).sort());
    const meta = { source: "script", owner: undefined } as const;
    const reason = (a: Action) => {
      const r = table[a.type]!(a as never, {}, meta);
      return r.ok ? null : r.reason;
    };
    for (const a of GRAPH_ACTIONS) expect(reason(a), a.type).toBe(`${a.type} is refused: the simulation "flooding-model" has no graphControl capability`);
    expect(reason({ type: "highlight", region: { name: "burned" }, style: "tint" })).toBe(
      'highlight is refused: the simulation "flooding-model" has no regions and no highlight capability',
    );
    expect(reason({ type: "clearHighlight" })).toContain("no highlight capability");
    expect(reason({ type: "view", region: { name: "burned" } })).toContain("no regions capability");
    expect(reason(HOLD)).toBe('hold is refused: the simulation "flooding-model" has no predicates capability');
  });

  it("takes each capability on its own", () => {
    expect(Object.keys(capabilityRefusals(without("graphControl"))).sort()).toEqual(
      ["clearGraphHighlight", "closeGraph", "highlightGraph", "openGraph", "setGraphRange"],
    );
    expect(Object.keys(capabilityRefusals(without("highlight"))).sort()).toEqual(["clearHighlight", "highlight"]);
    expect(Object.keys(capabilityRefusals(without("regions"))).sort()).toEqual(["highlight", "view"]);
    expect(Object.keys(capabilityRefusals(without("predicates")))).toEqual(["hold"]);
  });

  // Plan 004 amendment 88(b).
  it("without camera: view and restoreView are refused naming camera", () => {
    const table = capabilityRefusals(without("camera"));
    expect(Object.keys(table).sort()).toEqual(["restoreView", "view"]);
    const meta = { source: "script", owner: undefined } as const;
    for (const a of [{ type: "view", region: { name: "burned" } }, { type: "restoreView" }] as const) {
      const r = table[a.type]!(a as never, {}, meta);
      expect(r, a.type).toEqual({ ok: false, reason: `${a.type} is refused: the simulation "wildfire-model" has no camera capability` });
    }
  });
});

// ---- 2. Through a real dispatcher: refused, recorded, nothing pressed ----------

function gate(sim: SimAdapter) {
  const record = createRecord({ store: createMemoryStore(), now: () => 1, sessionId: "test", runLifecycle: null });
  const presses: string[] = [];
  const shield = createCountingShield();
  const listeners = new Set<(e: StreamEvent) => void>();
  const context: RealiserPorts = {
    simGraph: {
      open: () => (presses.push("graph.open"), "pressed"),
      close: () => (presses.push("graph.close"), "pressed"),
      spec: () => (presses.push("graph.spec"), { zone: 1 }),
      highlight: () => (presses.push("graph.highlight"), true),
      setRange: () => (presses.push("graph.setRange"), "pressed"),
    },
    simHighlight: { set: () => (presses.push("highlight.set"), true), clear: () => (presses.push("highlight.clear"), true) },
    findRegion: () => (presses.push("findRegion"), null),
    pendEcho: () => (presses.push("pendEcho"), { bind: () => {}, cancel: () => {} }),
  };
  const dispatcher = createDispatcher({
    record,
    stream: { subscribe: (l) => (listeners.add(l), () => void listeners.delete(l)) },
    context,
    shield,
    realisers: capabilityRefusals(sim),
  });
  const dispatch = (action: Action) => dispatcher.dispatch({ source: "script", action }).outcome();
  return { record, presses, shield, dispatch };
}

describe("through the dispatcher: a missing capability is a recorded rejection, and nothing is pressed", () => {
  it("without graphControl: openGraph, highlightGraph and setGraphRange (and the other two) are refused", () => {
    const g = gate(without("graphControl"));
    for (const a of GRAPH_ACTIONS) {
      expect(g.dispatch(a), a.type).toMatchObject({ ok: false, code: "refused", reason: expect.stringContaining("graphControl") });
    }
    expect(g.presses).toEqual([]);
    expect(g.record.entries().filter((e) => e.kind !== "session").map((e) => e.kind)).toEqual(GRAPH_ACTIONS.map(() => "action-rejected"));
  });

  it("the same gate with wildfire's adapter presses: the refusal is the capability's, not the port's", () => {
    const g = gate(wildfireAdapter);
    expect(g.dispatch({ type: "openGraph" })).toMatchObject({ ok: true });
    expect(g.presses).toEqual(["pendEcho", "graph.open"]);
  });

  it("without regions: highlight and view are refused naming regions; nothing is looked up or drawn", () => {
    const g = gate(without("regions"));
    for (const a of [{ type: "highlight", region: { name: "burned" }, style: "tint" }, { type: "view", region: { name: "burned" } }] as const) {
      expect(g.dispatch(a), a.type).toMatchObject({ ok: false, code: "refused", reason: expect.stringContaining("no regions") });
    }
    expect(g.presses).toEqual([]);
  });

  it("without highlight: highlight and clearHighlight are refused naming highlight; the hook is not touched", () => {
    const g = gate(without("highlight"));
    for (const a of [{ type: "highlight", region: { name: "burned" }, style: "tint" }, { type: "clearHighlight" }] as const) {
      expect(g.dispatch(a), a.type).toMatchObject({ ok: false, code: "refused", reason: expect.stringContaining("highlight capability") });
    }
    expect(g.presses).toEqual([]);
  });

  it("without predicates: a hold is refused naming predicates, and nothing is put on the shield", () => {
    const g = gate(without("predicates"));
    expect(g.dispatch(HOLD)).toMatchObject({ ok: false, code: "refused", reason: expect.stringContaining("no predicates capability") });
    expect(g.shield.active()).toEqual([]);
    // With wildfire's adapter the same hold is accepted and shielded.
    const w = gate(wildfireAdapter);
    expect(w.dispatch(HOLD)).toMatchObject({ ok: true });
    expect(w.shield.active()).toHaveLength(1);
  });
});

// ---- 3. Scripts: the simulation's own, refused whole without predicates --------

describe("mountScript reads the simulation's scripts", () => {
  const dispatcher = { dispatch: vi.fn(), cancelOwner: vi.fn() } as never;
  const stream = { subscribe: () => () => {} };

  it("a name the simulation does not have is a stated error", () => {
    const s = mountScript(dispatcher, stream, floodBeforeS9, "?script=fixture-cross");
    expect(s.run).toBeNull();
    expect(s.errors).toEqual([{ line: 0, message: 'no script is named "fixture-cross" for the simulation "flooding-model" (known: none)' }]);
  });

  it("a script that waits on a predicate is refused whole, before anything moves, without predicates", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      const sim = { key: "test-sim", scripts: wildfireScripts };
      const s = mountScript(dispatcher, stream, sim, "?script=fixture-cross");
      expect(s.run).toBeNull();
      expect(s.errors.length).toBeGreaterThan(0);
      for (const e of s.errors) expect(e.message).toContain('the simulation "test-sim" has no predicates capability');
      expect(s.errors[0]!.message).toMatch(/waits for sim\.runEnded/);
      expect((dispatcher as { dispatch: ReturnType<typeof vi.fn> }).dispatch).not.toHaveBeenCalled();
    } finally {
      warn.mockRestore();
    }
  });
});

// ---- 4. The layout, checked at start-up (K3) -------------------------------------

describe("surfaceTables: the layout's ids are in the simulation's own vocabulary", () => {
  it("wildfire: the tables features/actions.ts used to hold inline, unchanged", () => {
    const c = surfaceTables(wildfireAdapter);
    if (!c.ok) throw new Error(c.problems.join(" "));
    expect(c.tables.barControls).toEqual(["restart-button", "clear-all-button", "terrain-button", "spark-button", "start-button", "fireline-button", "helitack-button"]);
    expect(c.tables.barTopControls).toEqual(["restart-button", "clear-all-button", "terrain-button", "spark-button", "start-button"]);
    expect(c.tables.panel).toEqual({ slides: true, panelAnchor: "right-panel", tabAnchor: "right-panel-tab" });
    // `controlAt` walked Concord's ten, then the Vegetation Key switch, in that order.
    expect(c.tables.controls).toEqual([...ANCHOR_IDS, "vegetation-key-switch"]);
    expect(c.tables.standBeside).toEqual(["burned", "burning"]);
  });

  it("flood (S3's empty layout): passes, with no bar, no panel and no burn", () => {
    const c = surfaceTables(floodBeforeS9);
    expect(c).toMatchObject({ ok: true, tables: { barControls: [], barTopControls: [], panel: null, standBeside: [] } });
  });

  it("a layout that names an anchor missing from its vocabulary fails, naming the anchor", () => {
    const bad = { ...wildfireAdapter, layout: { ...wildfireLayout, barControls: [...wildfireLayout.barControls, "levee-button"] } };
    expect(surfaceTables(bad)).toEqual({
      ok: false,
      problems: ['The simulation "wildfire-model" names the anchor "levee-button" in its layout\'s bar controls, and its vocabulary has no such anchor.'],
    });
    const badPanel = { ...wildfireAdapter, layout: { ...wildfireLayout, panel: { slides: false, panelAnchor: "side-panel", tabAnchor: "graph-tab" } } };
    const c = surfaceTables(badPanel);
    expect(c.ok).toBe(false);
    if (!c.ok) expect(c.problems.join(" ")).toMatch(/"side-panel".*"graph-tab"/);
  });

  it("a region name missing from the vocabulary fails likewise", () => {
    const bad = { ...wildfireAdapter, regions: { standBeside: ["burned", "flood-plain"] } };
    const c = surfaceTables(bad);
    expect(c.ok).toBe(false);
    if (!c.ok) expect(c.problems).toEqual(['The simulation "wildfire-model" names the region "flood-plain" in its regions\' standBeside, and its vocabulary has no such region.']);
  });
});

// ---- 5. Amendment 85: the members S6 attaches to wildfire are present ----------

describe("wildfire's adapter carries the members S6 attaches", () => {
  it("graphControl, regions and highlight are present; layout, predicates and scripts are S6's tables", () => {
    for (const m of ["graphControl", "regions", "highlight"] as const) expect(m in wildfireAdapter, m).toBe(true);
    expect(wildfireAdapter.graphControl).toBe(wildfireSurface.graphControl);
    expect(wildfireAdapter.regions).toBe(wildfireSurface.regions);
    expect(wildfireAdapter.highlight).toBe(wildfireSurface.highlight);
    expect(wildfireAdapter.layout).toBe(wildfireLayout);
    expect(wildfireAdapter.scripts).toBe(wildfireScripts);
  });

  it("the patch each descriptor names exists and installs the hook it names", () => {
    for (const d of [wildfireSurface.graphControl, wildfireSurface.highlight]) {
      // By path, not `new URL(..., import.meta.url)`: under jsdom the global URL is jsdom's.
      const file = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../..", d.patch);
      expect(existsSync(file), d.patch).toBe(true);
      expect(readFileSync(file, "utf8")).toContain(`window.${d.hook}`);
    }
  });
});

// ---- 6. The real wiring: mountActions over a fake bridge, in jsdom -------------

function fakeBridge() {
  const presses: string[] = [];
  const no = { found: false as const, testId: "" };
  const bridge = {
    anchorRect: (testId: string) => ({ ...no, testId }),
    regions: () => [],
    region: () => (presses.push("region"), { name: "burned", cells: [{ x: 1, y: 1 }], boundary: [{ x: 1, y: 1 }], bounds: { minX: 1, minY: 1, maxX: 1, maxY: 1 }, centroid: { x: 1, y: 1 } }),
    projectCell: () => ({ x: 100, y: 100, visible: true }),
    projectCells: () => null,
    camera: { readCamera: () => null, writePose: () => null, framePose: () => null, limits: () => null },
    highlight: {
      setHighlight: () => (presses.push("highlight.set"), true),
      clearHighlight: () => (presses.push("highlight.clear"), true),
      getHighlight: () => null,
    },
    pointer: { isDown: () => false, onDown: () => () => {} },
    graph: {
      // A plot that is already settled, so openGraph's wait ends at its second look.
      read: () => ({ plot: { x: 0, y: 0, width: 0, height: 0 }, series: [], hours: 0 }),
      highlight: () => (presses.push("graph.highlight"), true),
      open: () => (presses.push("graph.open"), "pressed" as const),
      close: () => (presses.push("graph.close"), "pressed" as const),
      range: () => null,
      setRange: () => (presses.push("graph.setRange"), "pressed" as const),
    },
  };
  return { bridge, presses };
}

const ALL_TRIED: readonly Action[] = [
  ...GRAPH_ACTIONS,
  { type: "highlight", region: { name: "burned" }, style: "tint" },
  { type: "clearHighlight" },
  { type: "view", region: { name: "burned" } },
  { type: "pointAt", target: { kind: "region", region: { name: "burned" } } },
  HOLD,
];

async function mounted(sim: SimAdapter, tried: readonly Action[]) {
  {
    const { bridge, presses } = fakeBridge();
    const doc = document;
    const debug: Record<string, unknown> = {};
    const rect = { x: 0, y: 0, width: 0, height: 0 };
    const ctx = {
      sim,
      surface: { root: doc.body, simSlot: doc.body, promptArea: doc.body, home: doc.body, thinking: doc.body, rectOf: () => rect },
      frame: doc.createElement("iframe"),
      host: { subscribe: () => () => {} },
      debug,
    };
    const actions = mountActions(ctx as never, bridge as never, new Promise(() => {}), sim.pages.list[0]!.id);
    const dispatch = debug.dispatch as (r: unknown) => Promise<{ accepted: { ok: boolean; reason?: string } }>;
    const outcomes: Record<string, { ok: boolean; reason?: string }> = {};
    for (const action of tried) {
      outcomes[action.type] = (await dispatch({ source: "script", action })).accepted;
    }
    return { outcomes, presses, entries: actions.record.entries() };
  }
}

// Plan 004 amendment 92: the page's dispatcher validates with the adapter's own
// vocabulary (S7, K3), and flood's is empty until S9, so wildfire's words
// (`zone1`, `burned`, `start-button`, `sim.runStarted`) would be rejected by the
// validator before the capability check. This is flood with wildfire's
// vocabulary: valid words, none of the capabilities.
const floodWithWildfireWords: SimAdapter = { ...floodBeforeS9, vocabulary: wildfireAdapter.vocabulary };

describe("mountActions wires the ports from the adapter (jsdom, fake bridge)", () => {
  it("flood: every graph, region, highlight and hold action is refused naming its capability; the bridge is never pressed", async () => {
    const m = await mounted(floodWithWildfireWords, ALL_TRIED);
    for (const a of GRAPH_ACTIONS) expect(m.outcomes[a.type], a.type).toMatchObject({ ok: false, reason: expect.stringContaining("no graphControl capability") });
    expect(m.outcomes.highlight).toMatchObject({ ok: false, reason: expect.stringContaining("no regions and no highlight capability") });
    expect(m.outcomes.clearHighlight).toMatchObject({ ok: false, reason: expect.stringContaining("no highlight capability") });
    expect(m.outcomes.view).toMatchObject({ ok: false, reason: expect.stringContaining("no regions capability") });
    expect(m.outcomes.pointAt).toMatchObject({ ok: false, reason: expect.stringContaining('the simulation "flooding-model" has no regions capability') });
    expect(m.outcomes.hold).toMatchObject({ ok: false, reason: expect.stringContaining("no predicates capability") });
    expect(m.presses).toEqual([]);
    expect(m.entries.filter((e) => e.kind === "action-dispatched")).toEqual([]);
    expect(m.entries.filter((e) => e.kind === "action-rejected")).toHaveLength(ALL_TRIED.length);
  });

  // Plan 004 amendment 88(b).
  it("without graphRead: a graph target is refused naming graphRead; the bridge is never pressed", async () => {
    const m = await mounted(without("graphRead"), [{ type: "pointAt", target: { kind: "graph", series: "zone1", stretch: "whole" } }]);
    expect(m.outcomes.pointAt).toMatchObject({ ok: false, reason: expect.stringContaining('the simulation "wildfire-model" has no graphRead capability') });
    expect(m.presses).toEqual([]);
  });

  it("wildfire: the same requests reach the bridge (the ports are wired)", async () => {
    const tried: Action[] = [
      { type: "openGraph" },
      { type: "clearGraphHighlight" },
      { type: "highlight", region: { name: "burned" }, style: "tint" },
      { type: "clearHighlight" },
    ];
    const m = await mounted(wildfireAdapter, tried);
    for (const a of tried) expect(m.outcomes[a.type], a.type).toMatchObject({ ok: true });
    expect(m.presses).toEqual(["graph.open", "graph.highlight", "region", "highlight.set", "highlight.clear"]);
  });
});
