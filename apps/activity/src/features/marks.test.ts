// @vitest-environment jsdom
// Plan 019, unit W1m: display marks (features/marks.ts; flood's member sims/flooding-model/marks.ts), each mark with the
// switch glosses=1 on and off. The owner's mandate: docs/completion/019-G2-review.md "Owner's later answers", item 4.
import { FLOOD_ANCHORS, FLOOD_GRAPH_SERIES, FLOOD_SCAFFOLD_WORDS, FLOOD_STUDENT_ACTS, type AnchorLookup, type DisplayMark, type GraphPoint, type GraphSnapshot, type Rect } from "@hazbot/contracts";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LiveRecord } from "../sims/flooding-model/seen-enough.testkit";
import { floodAdapter } from "../sims/flooding-model/adapter";
import { FLOOD_MARKS } from "../sims/flooding-model/marks";
import { FLOOD_GLOSSES } from "./glosses";
import { checkMarks, graphPeak, MARK_POINT_HOLD_MS, MARK_RING_CLASS, mountMarks, settingValue, shownOnEarlierPage, type MarksBridge } from "./marks";

const PLOT: Rect = { x: 900, y: 130, width: 480, height: 560 };
const FRAME: Rect = { x: 300, y: 16, width: 1120, height: 700 };
// A line through these acres, one point per day: x from the plot's left, y up from the plot's bottom (1 px per 10 acres).
const line = (acres: readonly number[]): GraphPoint[] => acres.map((a, i) => ({ hour: i * 24, acres: a, x: PLOT.x + i * 30, y: PLOT.y + PLOT.height - a / 10 }));
const snapshot = (acres: readonly number[], over: Partial<GraphSnapshot> = {}): GraphSnapshot => ({
  open: true,
  allData: true,
  canvas: PLOT,
  plot: PLOT,
  hours: null,
  acres: null,
  series: [{ zone: 1, color: "rgba(0,0,0,1)", visible: true, points: line(acres) }],
  highlight: null,
  ...over,
});

describe("checkMarks: the member's check", () => {
  it("absent: null; flood's member passes and is the adapter's", () => {
    expect(checkMarks({ key: "x" })).toBeNull();
    expect(checkMarks(floodAdapter)).toBe(FLOOD_MARKS);
    expect(floodAdapter.marks).toBe(FLOOD_MARKS);
  });
  it("malformed: a stated error naming the simulation and the member", () => {
    const msg = /^the simulation "x" has a marks member that is not a list of display marks/;
    for (const bad of [[], [{ id: "a", kind: "sparkle" }], [{ id: "a", kind: "graph-key", row: "W4-read-graph" }], [{ id: "a", kind: "point-first-shown", anchor: "m" }, { id: "a", kind: "point-graph-peak", series: "s" }], 42]) {
      expect(() => checkMarks({ key: "x", marks: bad })).toThrow(msg);
    }
  });
  it("flood's marks name its own anchors, graph series and wording row; the key under the graph is the approved B", () => {
    for (const m of FLOOD_MARKS) {
      if (m.kind === "point-first-shown") expect(Object.keys(FLOOD_ANCHORS)).toContain(m.anchor);
      if (m.kind === "graph-key") expect(Object.keys(FLOOD_ANCHORS)).toContain(m.under);
      if (m.kind === "point-graph-peak") expect(FLOOD_GRAPH_SERIES as readonly string[]).toContain(m.series);
    }
    expect(FLOOD_MARKS.map((m) => [m.id, m.kind])).toEqual([
      ["W4-graph-peak", "point-graph-peak"],
      ["W4-relief", "point-first-shown"],
      ["W4-permeability-key", "own-key"],
      ["W4-read-graph", "graph-key"],
    ]);
    const row = FLOOD_SCAFFOLD_WORDS.find((r) => r.id === "W4-read-graph")!;
    expect(row.status).toBe("approved");
    expect(row.text).toBe("Up: Flood Area (acres). Across: Time (days).");
    // The three rows whose choice is "no words" stay withdrawn (no student text).
    for (const id of ["W4-graph-peak", "W4-relief", "W4-permeability-key"]) expect(FLOOD_SCAFFOLD_WORDS.find((r) => r.id === id)!.status).toBe("withdrawn");
    // The permeability key adds no words: the simulation's own (upstream src/components/maps-tab.tsx:41-45).
    const key = FLOOD_MARKS.find((m) => m.kind === "own-key")!;
    expect(key.kind === "own-key" && [key.title, ...key.items.map((i) => i.text)]).toEqual(["Key", "High (rural)", "Medium (suburban)", "Low (urban)"]);
    // The graph gloss no longer carries W4-read-graph (its words are the key's now).
    expect(FLOOD_GLOSSES.find((g) => g.id === "graph")!.lines).toEqual([{ row: "W4-flood-size" }]);
  });
});

describe("graphPeak: the highest point, once the line has passed it", () => {
  const all: Rect = { x: 0, y: 0, width: 4000, height: 4000 };
  it("a rise then a fall: the highest point", () => {
    const p = graphPeak(snapshot([0, 200, 900, 1400, 1100, 600]), 1, all);
    expect(p).toMatchObject({ acres: 1400, hour: 72 });
  });
  it("no peak yet: still rising, flat at zero, or highest at the first or last point", () => {
    expect(graphPeak(snapshot([0, 200, 900, 1400]), 1, all)).toBeNull();
    expect(graphPeak(snapshot([0, 0, 0, 0]), 1, all)).toBeNull();
    expect(graphPeak(snapshot([1400, 900, 600]), 1, all)).toBeNull();
    expect(graphPeak(snapshot([0, 1400, 1400]), 1, all)).toBeNull();
    expect(graphPeak(snapshot([0, 900]), 1, all)).toBeNull();
  });
  it("nothing when the graph is closed, the series is not drawn, or the point is outside the visible box", () => {
    expect(graphPeak(snapshot([0, 900, 600], { open: false }), 1, all)).toBeNull();
    expect(graphPeak(snapshot([0, 900, 600]), 2, all)).toBeNull();
    expect(graphPeak(null, 1, all)).toBeNull();
    expect(graphPeak(snapshot([0, 900, 600]), 1, { x: 0, y: 0, width: 100, height: 100 })).toBeNull();
  });
});

describe("settingValue and shownOnEarlierPage", () => {
  const setting = { param: "mapType", fallback: "street", event: "MapLayerChanged", values: ["permeability", "perm"] };
  it("the page's parameter, else the default; then each event's value; a companion's events are not the page's", () => {
    const r = new LiveRecord("a3p4", "w1m-setting");
    expect(settingValue(setting, { mapType: "permeability" }, [])).toBe("permeability");
    expect(settingValue(setting, {}, [])).toBe("street");
    const e1 = r.ev("MapLayerChanged", { value: "topo" });
    expect(settingValue(setting, { mapType: "permeability" }, [e1])).toBe("topo");
    expect(settingValue(setting, { mapType: "permeability" }, [{ ...e1, frame: "lab:a2p5" } as never])).toBe("permeability");
  });
  it("an earlier page in the record: a rung entry for another page", () => {
    expect(shownOnEarlierPage(new LiveRecord("a2p1", "w1m-a").record.entries(), "a2p1")).toBe(false);
    expect(shownOnEarlierPage(new LiveRecord("a1p7", "w1m-b").rung("a2p1").record.entries(), "a2p1")).toBe(true);
  });
});

describe("the page: mountMarks", () => {
  const frame = { getBoundingClientRect: () => ({ left: FRAME.x, top: FRAME.y, width: FRAME.width, height: FRAME.height, x: FRAME.x, y: FRAME.y, right: FRAME.x + FRAME.width, bottom: FRAME.y + FRAME.height, toJSON: () => ({}) }) } as unknown as HTMLIFrameElement;
  const rects: Record<string, Rect> = {
    "side-panel": { x: 860, y: 50, width: 560, height: 690 },
    "maps-tab": { x: 870, y: 50, width: 70, height: 34 },
    "graph-tab": { x: 945, y: 50, width: 70, height: 34 },
  };
  let graph: GraphSnapshot | null;
  let ready: boolean;
  const lookup = (id: string): AnchorLookup => (rects[id] ? { found: true, testId: id, rect: rects[id]! } : { found: false, testId: id });
  const bridge: MarksBridge = { anchorRect: lookup, ready: () => ready, graph: { read: () => graph } };
  const flood = floodAdapter;

  beforeEach(() => {
    vi.useFakeTimers();
    graph = snapshot([]);
    ready = true;
    Object.defineProperty(window, "innerHeight", { value: 900, configurable: true });
  });
  afterEach(() => {
    vi.useRealTimers();
    document.body.innerHTML = "";
  });

  const mount = (search: string, pageId = "a2p1", params: Record<string, string> = { mapType: "topo" }, opts: Parameters<typeof mountMarks>[5] = {}, r = new LiveRecord(pageId, "w1m-mount")) => {
    const debug: Record<string, unknown> = {};
    const h = mountMarks({ sim: flood, debug: debug as never, frame }, bridge, r.record, { id: pageId, params }, search, opts);
    return { r, h, debug };
  };
  const rings = () => [...document.querySelectorAll(`.${MARK_RING_CLASS}`)] as HTMLElement[];
  const keys = () => [...document.querySelectorAll('[data-testid="mark-key"]')] as HTMLElement[];
  const marksNow = () => [...document.querySelectorAll("[data-mark]")].map((e) => (e as HTMLElement).dataset.mark);
  const tick = () => vi.advanceTimersByTime(300);

  it("without glosses=1 (every switch off): nothing is mounted and nothing is drawn, whatever the page and graph", () => {
    graph = snapshot([0, 400, 1200, 800]);
    for (const search of ["", "?drafts=1", "?glosses=0", "?facts=1&statements=1"]) {
      const { h, debug } = mount(search, "a5p4", { mapType: "perm" });
      expect(h).toBeNull();
      expect(debug.marks).toBeUndefined();
      tick();
    }
    expect(document.body.innerHTML).toBe("");
  });

  it("a simulation with no marks member: nothing, and the reason stated", () => {
    const debug: Record<string, unknown> = {};
    const r = new LiveRecord("a2p3", "w1m-wildfire");
    const h = mountMarks({ sim: { key: "wildfire-model", vocabulary: { anchors: {}, regions: [], graphSeries: [] } } as never, debug: debug as never, frame }, bridge, r.record, { id: "a2p3", params: {} }, "?glosses=1");
    expect(h).toBeNull();
    expect(debug.marksAbsent).toMatch(/declares no display marks/);
    expect(Object.keys(debug).filter((k) => k.endsWith("Refused"))).toEqual([]);
    tick();
    expect(document.body.innerHTML).toBe("");
  });

  it("writes nothing into the record", () => {
    graph = snapshot([0, 400, 1200, 800]);
    const { r } = mount("?glosses=1", "a3p4", { mapType: "permeability" });
    const before = r.record.entries().length;
    tick();
    r.ev("MapLayerChanged", { value: "street" });
    tick();
    expect(r.record.entries().length).toBe(before + 1);
  });

  describe("W4-relief: one wordless point at the Maps tab, the first time the map shows", () => {
    it("on: a ring at the Maps tab, no words; ended by the student's next act; not again", () => {
      const { r, h } = mount("?glosses=1");
      tick();
      const ring = rings().find((e) => e.dataset.mark === "W4-relief")!;
      expect(ring).toBeDefined();
      expect(ring.dataset.anchor).toBe("maps-tab");
      expect(ring.textContent).toBe("");
      expect(ring.style.pointerEvents).toBe("none");
      expect(ring.classList.contains("pulse-ring")).toBe(false);
      expect(h!.log()[0]).toMatchObject({ mark: "W4-relief", shown: true });
      expect(FLOOD_STUDENT_ACTS).toContain("SidePanelTabChanged");
      r.ev("SidePanelTabChanged", { value: "maps" });
      expect(rings()).toHaveLength(0);
      tick();
      tick();
      expect(rings()).toHaveLength(0);
      expect(h!.log().filter((l) => l.mark === "W4-relief")).toEqual([
        { mark: "W4-relief", shown: true, rect: expect.anything() },
        { mark: "W4-relief", ended: "the student's SidePanelTabChanged" },
      ]);
    });
    // Plan 031 iteration 3, I3-T1 (the owner: "The Maps ring stays and keeps blinking until clicked"; "After the tour, the
    // robot points toward Start but Maps blinks instead"): the cause was this mark, held while the tour played and drawn
    // at the Maps tab right after it, until the student's next act. Now it is not drawn once the tour has rung the Maps
    // tab in the session, and any point's ring ends after MARK_POINT_HOLD_MS.
    it("I3-T1: not drawn after the page tour rang the Maps tab in this session", () => {
      const r = new LiveRecord("a1p7", "i3t1-after-tour");
      r.record.append({ kind: "action-dispatched", source: "script", action: { type: "pulse", anchor: "maps-tab" } } as never);
      const { h } = mount("?glosses=1", "a1p7", { mapType: "topo" }, {}, r);
      tick();
      expect(rings()).toHaveLength(0);
      expect(h!.log().filter((l) => l.mark === "W4-relief")).toEqual([{ mark: "W4-relief", shown: false, why: "maps-tab was already rung in this session (the page tour)" }]);
    });
    it("I3-T1: drawn without a tour, it ends after MARK_POINT_HOLD_MS when the student does not act", () => {
      const { h } = mount("?glosses=1");
      tick();
      expect(rings()).toHaveLength(1);
      vi.advanceTimersByTime(MARK_POINT_HOLD_MS);
      expect(rings()).toHaveLength(0);
      expect(h!.log().filter((l) => l.mark === "W4-relief").at(-1)).toEqual({ mark: "W4-relief", ended: "its hold ended" });
    });
    it("waits for the opening, the bridge and any tour", async () => {
      let dismiss!: () => void;
      const after = new Promise<void>((res) => (dismiss = res));
      let busy = true;
      ready = false;
      mount("?glosses=1", "a2p1", { mapType: "topo" }, { after, busy: () => busy });
      tick();
      expect(rings()).toHaveLength(0);
      dismiss();
      await vi.advanceTimersByTimeAsync(300);
      expect(rings()).toHaveLength(0);
      ready = true;
      tick();
      expect(rings()).toHaveLength(0);
      busy = false;
      tick();
      expect(rings().map((e) => e.dataset.mark)).toEqual(["W4-relief"]);
    });
    it("not on a page reached from an earlier page (shown there)", () => {
      const r = new LiveRecord("a1p7", "w1m-later").rung("a2p1");
      const { h } = mount("?glosses=1", "a2p1", { mapType: "topo" }, {}, r);
      tick();
      expect(rings()).toHaveLength(0);
      expect(h!.log()).toContainEqual({ mark: "W4-relief", shown: false, why: "shown on an earlier page of this session" });
    });
    it("off: no ring", () => {
      mount("");
      tick();
      expect(rings()).toHaveLength(0);
    });
  });

  describe("W4-graph-peak: a wordless point at the peak of the graph", () => {
    const later = () => {
      const r = new LiveRecord("a1p7", "w1m-peak").rung("a2p1");
      return r;
    };
    it("on: no ring while the line rises; a ring at the highest point once passed, no words; ended by the student's act", () => {
      const { r, h } = mount("?glosses=1", "a2p1", { mapType: "topo" }, {}, later());
      graph = snapshot([0, 400, 1200]);
      tick();
      expect(rings()).toHaveLength(0);
      graph = snapshot([0, 400, 1200, 900]);
      tick();
      const ring = rings().find((e) => e.dataset.mark === "W4-graph-peak")!;
      expect(ring).toBeDefined();
      expect(ring.textContent).toBe("");
      const peak = line([0, 400, 1200, 900])[2]!;
      // The ring is the square of MARK_POINT_PX around the peak, grown by the ring's stroke (ring.ts).
      expect(parseFloat(ring.style.left) + parseFloat(ring.style.width) / 2).toBeCloseTo(peak.x, 5);
      expect(parseFloat(ring.style.top) + parseFloat(ring.style.height) / 2).toBeCloseTo(peak.y, 5);
      r.ev("SimulationStarted", {});
      expect(rings()).toHaveLength(0);
      graph = snapshot([0, 400, 1200, 900, 600]);
      tick();
      expect(rings()).toHaveLength(0);
      expect(h!.log().filter((l) => l.mark === "W4-graph-peak").map((l) => ("shown" in l ? l.shown : l.ended))).toEqual([true, "the student's SimulationStarted"]);
    });
    it("a new visit to the page may point at the peak again", () => {
      const { r } = mount("?glosses=1", "a2p1", { mapType: "topo" }, {}, later());
      graph = snapshot([0, 1200, 900]);
      tick();
      r.ev("SimulationStarted", {});
      r.rung("a2p1");
      tick();
      expect(rings().map((e) => e.dataset.mark)).toEqual(["W4-graph-peak"]);
    });
    it("ends when the graph no longer shows the peak (closed)", () => {
      const { h } = mount("?glosses=1", "a2p1", { mapType: "topo" }, {}, later());
      graph = snapshot([0, 1200, 900]);
      tick();
      expect(rings()).toHaveLength(1);
      graph = snapshot([0, 1200, 900], { open: false });
      tick();
      expect(rings()).toHaveLength(0);
      expect(h!.log()).toContainEqual({ mark: "W4-graph-peak", ended: "its target is gone or moved" });
    });
    it("off: no ring", () => {
      mount("", "a2p1", { mapType: "topo" }, {}, later());
      graph = snapshot([0, 1200, 900]);
      tick();
      expect(rings()).toHaveLength(0);
    });
  });

  describe("W4-permeability-key: the simulation's own key, visible whenever the layer is on", () => {
    const words = () => keys().find((k) => k.dataset.mark === "W4-permeability-key")?.textContent ?? null;
    it("on: drawn on a page that opens on the layer (a3p4), the simulation's words only, under the frame at its left", () => {
      const { h } = mount("?glosses=1", "a3p4", { mapType: "permeability" });
      graph = snapshot([], { open: false });
      tick();
      expect(words()).toBe("KeyHigh (rural)Medium (suburban)Low (urban)");
      const k = keys().find((e) => e.dataset.mark === "W4-permeability-key")!;
      expect(k.style.pointerEvents).toBe("none");
      expect([...k.querySelectorAll("[data-swatch]")].map((s) => (s as HTMLElement).dataset.swatch)).toEqual(["#4bdf53", "#f5e633", "#ffa333"]);
      expect(parseFloat(k.style.left)).toBe(FRAME.x);
      expect(parseFloat(k.style.top)).toBeGreaterThanOrEqual(FRAME.y + FRAME.height);
      expect(h!.showing().map((s) => s.mark)).toContain("W4-permeability-key");
    });
    it("a5p4's mapType=perm (the map draws permeability; no map button matches): drawn", () => {
      mount("?glosses=1", "a5p4", { mapType: "perm" });
      tick();
      expect(words()).toBe("KeyHigh (rural)Medium (suburban)Low (urban)");
    });
    it("follows the layer: off on street, on when the student picks Permeability, off again on Topographic", () => {
      const { r } = mount("?glosses=1", "a4p5", { mapType: "street" });
      tick();
      expect(words()).toBeNull();
      r.ev("MapLayerChanged", { value: "permeability" });
      tick();
      expect(words()).toBe("KeyHigh (rural)Medium (suburban)Low (urban)");
      r.ev("MapLayerChanged", { value: "topo" });
      tick();
      expect(words()).toBeNull();
    });
    it("not drawn when there is no room under the frame (never over the simulation)", () => {
      Object.defineProperty(window, "innerHeight", { value: FRAME.y + FRAME.height, configurable: true });
      const { h } = mount("?glosses=1", "a3p4", { mapType: "permeability" });
      tick();
      expect(words()).toBeNull();
      expect(h!.log()).toContainEqual({ mark: "W4-permeability-key", shown: false, why: "no room under the simulation" });
    });
    it("off: no key", () => {
      mount("", "a3p4", { mapType: "permeability" });
      tick();
      expect(words()).toBeNull();
    });
  });

  describe("W4-read-graph (B): the key under the graph", () => {
    const key = () => keys().find((k) => k.dataset.mark === "W4-read-graph") ?? null;
    it("on: while the graph is open, exactly the approved words, unmarked, under the side panel", () => {
      mount("?glosses=1");
      tick();
      const k = key()!;
      expect(k.textContent).toBe("Up: Flood Area (acres). Across: Time (days).");
      expect(k.querySelectorAll("[data-wording]")).toHaveLength(0);
      expect(parseFloat(k.style.left)).toBe(rects["side-panel"]!.x);
      expect(parseFloat(k.style.top)).toBeGreaterThanOrEqual(FRAME.y + FRAME.height);
      graph = snapshot([], { open: false });
      tick();
      expect(key()).toBeNull();
      graph = snapshot([0, 100]);
      tick();
      expect(key()!.textContent).toBe("Up: Flood Area (acres). Across: Time (days).");
    });
    it("the same with drafts=1 (the row is approved: no [draft])", () => {
      mount("?glosses=1&drafts=1");
      tick();
      expect(key()!.textContent).toBe("Up: Flood Area (acres). Across: Time (days).");
    });
    it("off: no key", () => {
      mount("?drafts=1");
      tick();
      expect(key()).toBeNull();
    });
  });

  it("all four on one page: each drawn once, none overlapping another key", () => {
    const r = new LiveRecord("a3p4", "w1m-all");
    mount("?glosses=1", "a3p4", { mapType: "permeability" }, {}, r);
    graph = snapshot([0, 1200, 900]);
    tick();
    expect(marksNow().sort()).toEqual(["W4-graph-peak", "W4-permeability-key", "W4-read-graph", "W4-relief"]);
  });
});

// Type-level: a mark is one of the four kinds.
const _kinds: DisplayMark["kind"][] = ["point-first-shown", "point-graph-peak", "own-key", "graph-key"];
void _kinds;
