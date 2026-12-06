// @vitest-environment jsdom
// Plan 013 (the owner's answer m3 of 2026-12-05): the bridge's
// `regionCovered` — a place under one of the simulation's own controls drawn
// over its canvas is refused like one off the view. The frame is a fake: a
// jsdom document whose `elementFromPoint` is stubbed (jsdom does no layout),
// with the terrain canvas and one of flood's controls over its lower part.
import { afterEach, describe, expect, it } from "vitest";
import { FLOOD_ANCHORS, WILDFIRE_VOCABULARY } from "@hazbot/contracts";
import { createBridge, type Bridge } from "./index";
import { createReachIn } from "./reach-in";
import { floodMapLocator } from "../sims/flooding-model/index";
import { wildfireRegionLocator } from "../sims/wildfire-model/index";

// The frame at (168, 16) on the host page; inside it, the map canvas fills
// (0..600, 0..700), and a bar covers its rows y >= 600 (frame pixels).
function fakeFrame(): { iframe: HTMLIFrameElement; asked: [number, number][]; bar: HTMLElement; canvas: HTMLCanvasElement } {
  const doc = document.implementation.createHTMLDocument("sim");
  const decoy = doc.createElement("canvas");
  doc.body.appendChild(decoy);
  const canvas = doc.createElement("canvas");
  canvas.setAttribute("data-engine", "three.js r150");
  doc.body.appendChild(canvas);
  const bar = doc.createElement("div");
  bar.setAttribute("data-testid", "bottom-bar");
  doc.body.appendChild(bar);
  const asked: [number, number][] = [];
  (doc as unknown as { elementFromPoint: (x: number, y: number) => Element | null }).elementFromPoint = (x, y) => {
    asked.push([x, y]);
    if (x < 0 || y < 0 || x > 600 || y > 700) return null;
    return y >= 600 ? bar : canvas;
  };
  const win = { document: doc, location: { href: "http://localhost/sim/index.html" } };
  const iframe = document.createElement("iframe");
  Object.defineProperty(iframe, "contentWindow", { configurable: true, get: () => win });
  iframe.getBoundingClientRect = () =>
    ({ left: 168, top: 16, width: 1092, height: 702, right: 1260, bottom: 718, x: 168, y: 16, toJSON: () => ({}) }) as DOMRect;
  return { iframe, asked, bar, canvas };
}

const bridges: Bridge[] = [];
afterEach(() => {
  while (bridges.length) bridges.pop()!.dispose();
});
const floodBridge = (iframe: HTMLIFrameElement): Bridge => {
  const b = createBridge(iframe, { key: "flooding-model", vocabulary: { anchors: FLOOD_ANCHORS }, regions: floodMapLocator });
  bridges.push(b);
  return b;
};

describe("ReachIn.canvasShownAt", () => {
  it("is true where the topmost element is the terrain canvas, false under a control or outside", () => {
    const { iframe } = fakeFrame();
    const reach = createReachIn(iframe);
    expect(reach.canvasShownAt(100, 100)).toEqual({ ok: true, value: true });
    expect(reach.canvasShownAt(100, 650)).toEqual({ ok: true, value: false });
    expect(reach.canvasShownAt(-5, 100)).toEqual({ ok: true, value: false });
  });
});

describe("the bridge's regionCovered", () => {
  it("is true for a place (poi-*, river-at-gauge-*) whose point lies under one of flood's controls", () => {
    const { iframe, asked } = fakeFrame();
    const bridge = floodBridge(iframe);
    // Host point (268, 666) is frame point (100, 650): under the bar.
    expect(bridge.regionCovered({ name: "poi-airport" }, { x: 268, y: 666 })).toBe(true);
    expect(bridge.regionCovered({ name: "river-at-gauge-3" }, { x: 268, y: 666 })).toBe(true);
    expect(asked.at(-1)).toEqual([100, 650]);
    // Host point (268, 116) is frame point (100, 100): on the canvas.
    expect(bridge.regionCovered({ name: "poi-hospital" }, { x: 268, y: 116 })).toBe(false);
  });

  it("is false for the gauge markers, which the rule does not cover (their behaviour is unchanged)", () => {
    const { iframe, asked } = fakeFrame();
    const bridge = floodBridge(iframe);
    expect(bridge.regionCovered({ name: "gauge-1" }, { x: 268, y: 666 })).toBe(false);
    expect(asked).toEqual([]); // not even asked
  });

  it("is false for every region of a simulation whose locator names none coverable (wildfire)", () => {
    const { iframe, asked } = fakeFrame();
    const bridge = createBridge(iframe, { key: "wildfire-model", vocabulary: WILDFIRE_VOCABULARY, regions: wildfireRegionLocator });
    bridges.push(bridge);
    expect(bridge.regionCovered({ name: "zone", index: 0 }, { x: 268, y: 666 })).toBe(false);
    expect(asked).toEqual([]);
  });

  it("is false (not covered) while the frame cannot be read", () => {
    const iframe = document.createElement("iframe");
    Object.defineProperty(iframe, "contentWindow", { configurable: true, get: () => null });
    const bridge = floodBridge(iframe);
    expect(bridge.regionCovered({ name: "poi-airport" }, { x: 268, y: 666 })).toBe(false);
  });
});
