// @vitest-environment jsdom
// Plan 004, unit S7 (K3, K7): the bridge is made for one simulation, from its
// adapter. Anchors are found by the locator the simulation's vocabulary gives
// them (a test id, a CSS selector, or a role plus visible text); graph
// reading, region location and camera access are the adapter's members, and a
// simulation without one reads nothing there. A member present in the wrong
// shape is an error at creation.
import { afterEach, describe, expect, it } from "vitest";
import { WILDFIRE_VOCABULARY, type AnchorLocator, type GraphSnapshot } from "@hazbot/contracts";
import { bridgeParts, createBridge, type Bridge, type BridgeSim } from "./index";
import { initInteractive } from "../lara/messages";
import { wildfireCamera, wildfireGraphRead, wildfireRegionLocator } from "../sims/wildfire-model/index";

const stubRect = (el: Element, left: number, top: number, width: number, height: number): void => {
  el.getBoundingClientRect = () =>
    ({ left, top, width, height, right: left + width, bottom: top + height, x: left, y: top, toJSON: () => ({}) }) as DOMRect;
};

// A document shaped like flood's side panel and bottom bar (FLOOD §5): tabs
// with no test id, told apart by their text; a bar control with a test id.
function floodLikeWindow() {
  const doc = document.implementation.createHTMLDocument("sim");
  const tabs = doc.createElement("div");
  tabs.setAttribute("role", "tablist");
  ["Graph", "Gauge 1", "Gauge 2"].forEach((text, i) => {
    const tab = doc.createElement("li");
    tab.setAttribute("role", "tab");
    tab.innerHTML = `<span>${text.split(" ")[0]}</span> ${text.split(" ")[1] ?? ""}`;
    stubRect(tab, 900 + 80 * i, 40, 70, 30);
    tabs.appendChild(tab);
  });
  doc.body.appendChild(tabs);
  const start = doc.createElement("button");
  start.setAttribute("data-testid", "start-stop-button");
  start.textContent = "Start";
  stubRect(start, 400, 650, 90, 40);
  doc.body.appendChild(start);
  // Two buttons with the same text: a role-and-text locator for them is
  // ambiguous, and so not found.
  for (const x of [10, 60]) {
    const b = doc.createElement("button");
    b.textContent = "Reset";
    stubRect(b, x, 650, 40, 40);
    doc.body.appendChild(b);
  }
  const legend = doc.createElement("div");
  legend.className = "legend";
  stubRect(legend, 700, 300, 50, 20);
  doc.body.appendChild(legend);
  return { document: doc, location: { href: "http://localhost/sim/flooding-model/index.html" } };
}

function fakeFrame(win: unknown): HTMLIFrameElement {
  const iframe = document.createElement("iframe");
  Object.defineProperty(iframe, "contentWindow", { configurable: true, get: () => win });
  stubRect(iframe, 168, 16, 1092, 702);
  return iframe;
}

const FLOOD_LIKE_ANCHORS: { readonly [id: string]: AnchorLocator } = {
  "start-stop-button": { by: "testId", testId: "start-stop-button" },
  "graph-tab": { by: "role", role: "tab", text: "Graph" },
  "gauge-2-tab": { by: "role", role: "tab", text: "Gauge 2" },
  "reset-button": { by: "role", role: "button", text: "Reset" },
  legend: { by: "css", selector: "div.legend" },
  "bad-css": { by: "css", selector: "div[[" },
  "no-tab": { by: "role", role: "tab", text: "Gauge 9" },
};

const FLOOD_LIKE: BridgeSim = { key: "flood-like", vocabulary: { anchors: FLOOD_LIKE_ANCHORS } };

const bridges: Bridge[] = [];
afterEach(() => {
  while (bridges.length) bridges.pop()!.dispose();
});
const bridgeFor = (win: unknown, sim: BridgeSim): Bridge => {
  const b = createBridge(fakeFrame(win), sim);
  bridges.push(b);
  return b;
};

describe("anchors are found by their vocabulary's locators", () => {
  it("an anchor located by role and text resolves; one located by test id resolves as before", () => {
    const b = bridgeFor(floodLikeWindow(), FLOOD_LIKE);
    // Iframe at (168,16) plus the element's box in the frame.
    expect(b.anchorRect("graph-tab")).toStrictEqual({ found: true, testId: "graph-tab", rect: { x: 1068, y: 56, width: 70, height: 30 } });
    // Visible text is compared with its white space collapsed ("Gauge 2" is two text nodes).
    expect(b.anchorRect("gauge-2-tab")).toStrictEqual({ found: true, testId: "gauge-2-tab", rect: { x: 1228, y: 56, width: 70, height: 30 } });
    expect(b.anchorRect("start-stop-button")).toStrictEqual({ found: true, testId: "start-stop-button", rect: { x: 568, y: 666, width: 90, height: 40 } });
    expect(b.anchorRect("legend")).toStrictEqual({ found: true, testId: "legend", rect: { x: 868, y: 316, width: 50, height: 20 } });
  });

  it("a role (implicit, for a <button>) with text matching two elements is ambiguous: not found, never a guess", () => {
    const b = bridgeFor(floodLikeWindow(), FLOOD_LIKE);
    expect(b.anchorRect("reset-button")).toStrictEqual({ found: false, testId: "reset-button" });
  });

  it("no element, a selector the document cannot parse, and an id outside the vocabulary are not found", () => {
    const b = bridgeFor(floodLikeWindow(), FLOOD_LIKE);
    expect(b.anchorRect("no-tab")).toStrictEqual({ found: false, testId: "no-tab" });
    expect(b.anchorRect("bad-css")).toStrictEqual({ found: false, testId: "bad-css" });
    // A wildfire anchor is not in this simulation's vocabulary, even if an
    // element carried its test id.
    expect(b.anchorRect("start-button")).toStrictEqual({ found: false, testId: "start-button" });
    // `toString` is not an own key of the table.
    expect(b.anchorRect("toString")).toStrictEqual({ found: false, testId: "toString" });
  });

  it("wildfire's anchors, by test id, are found exactly as by the old lookup", () => {
    const doc = document.implementation.createHTMLDocument("sim");
    const el = doc.createElement("button");
    el.setAttribute("data-testid", "right-panel-tab");
    stubRect(el, 1000, 300, 30, 120);
    doc.body.appendChild(el);
    const b = bridgeFor({ document: doc, location: { href: "x" } }, { vocabulary: WILDFIRE_VOCABULARY });
    expect(b.anchorRect("right-panel-tab")).toStrictEqual({ found: true, testId: "right-panel-tab", rect: { x: 1168, y: 316, width: 30, height: 120 } });
  });
});

describe("a simulation without graphRead, regions or camera reads nothing there", () => {
  it("graph null (open/close/setRange press nothing), no regions, no cell state, no camera, no projection", () => {
    const b = bridgeFor(floodLikeWindow(), FLOOD_LIKE);
    expect(b.graph.read()).toBeNull();
    expect(b.graph.open()).toBeNull();
    expect(b.graph.close()).toBeNull();
    expect(b.graph.setRange("all")).toBeNull();
    expect(b.regions()).toStrictEqual([]);
    expect(b.region({ name: "burned" })).toBeNull();
    expect(b.readCellState()).toBeNull();
    expect(b.camera.readCamera()).toBeNull();
    expect(b.camera.limits()).toBeNull();
    expect(b.camera.framePose({ minX: 0, maxX: 1, minY: 0, maxY: 1 })).toBeNull();
    expect(b.camera.writePose({ position: [0, 0, 1], target: [0, 0, 0], up: [0, 0, 1] })).toBeNull();
    expect(b.projectCell({ x: 1, y: 1 })).toBeNull();
  });

  it("the simulation's own readers are the ones the bridge uses", () => {
    const snapshot: GraphSnapshot = { open: true, allData: true, canvas: null, plot: null, hours: null, acres: null, series: [], highlight: null };
    const calls: string[] = [];
    const sim: BridgeSim = {
      key: "own",
      vocabulary: { anchors: {} },
      graphRead: { read: () => (calls.push("graph"), snapshot) },
      regions: {
        key: () => (calls.push("key"), "k1"),
        locate: () => (calls.push("locate"), [{ name: "burned", index: 0, cellCount: 1, bounds: { minX: 2, maxX: 2, minY: 3, maxY: 3 }, centroid: { x: 2, y: 3 }, cells: [{ x: 2, y: 3 }], boundary: [{ x: 2, y: 3 }] }]),
      },
    };
    const b = bridgeFor(floodLikeWindow(), sim);
    expect(b.graph.read()).toBe(snapshot);
    expect(b.region({ name: "burned" })?.centroid).toStrictEqual({ x: 2, y: 3 });
    // Cached on the locator's key: a second read does not locate again.
    b.regions();
    expect(calls).toEqual(["graph", "key", "locate", "key"]);
    // No cellState on this locator: no cell state.
    expect(b.readCellState()).toBeNull();
  });
});

describe("the adapter's members are checked when the bridge is made", () => {
  it("a present member of the wrong shape is an error naming the simulation and the member", () => {
    const base = { key: "flooding-model", vocabulary: { anchors: {} } };
    expect(() => bridgeParts({ ...base, graphRead: { patch: "x" } })).toThrow('the simulation "flooding-model" has a graphRead member that is not a graph reader');
    // Wildfire's `regions` descriptor before S7 ({standBeside}) is not a locator.
    expect(() => bridgeParts({ ...base, regions: { standBeside: ["burned"] } })).toThrow("has a regions member that is not a region locator");
    expect(() => bridgeParts({ ...base, camera: { hook: "hazbotCamera" } })).toThrow("has a camera member that is not camera access");
  });

  it("absent members are none; wildfire's are its readers", () => {
    expect(bridgeParts({ vocabulary: { anchors: {} } })).toStrictEqual({ anchors: {}, graphRead: null, regions: null, camera: null });
    const parts = bridgeParts({
      vocabulary: WILDFIRE_VOCABULARY,
      graphRead: wildfireGraphRead,
      regions: { standBeside: ["burned", "burning"], ...wildfireRegionLocator },
      camera: wildfireCamera,
    });
    expect(parts.graphRead).toBe(wildfireGraphRead);
    expect(parts.camera).toBe(wildfireCamera);
    expect(parts.anchors).toBe(WILDFIRE_VOCABULARY.anchors);
  });
});

// Plan 004, S7 (amendment 90(b)): the LARA host's `initInteractive` names the
// simulation the page passes (createLaraHost's `interactiveName`).
describe("the interactive name", () => {
  it("is the one given, and wildfire's when none is given (as before plan 004)", () => {
    expect(initInteractive(null, "Flood Explorer").interactive).toStrictEqual({ id: "hazbot-sim", name: "Flood Explorer" });
    expect(initInteractive({ a: 1 }).interactive).toStrictEqual({ id: "hazbot-sim", name: "Wildfire" });
  });
});
