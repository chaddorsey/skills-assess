// @vitest-environment jsdom
// Plan 016, unit L7 (owner, 2026-12-07: option A): a simulation whose region locator projects without a camera (the
// Lab's) is ready once its document can be reached; a simulation without `project` keeps waiting for `window.sim` and
// the camera, as before.
import { afterEach, describe, expect, it } from "vitest";
import { labRegionLocator } from "../sims/lab";
import { createBridge, type Bridge, type BridgeSim } from "./index";

function frameWith(win: unknown): HTMLIFrameElement {
  const iframe = document.createElement("iframe");
  Object.defineProperty(iframe, "contentWindow", { configurable: true, get: () => win });
  document.body.append(iframe);
  return iframe;
}

const docWindow = (): unknown => {
  const doc = document.implementation.createHTMLDocument("model");
  return { document: doc };
};

const bridges: Bridge[] = [];
afterEach(() => {
  for (const b of bridges.splice(0)) b.dispose?.();
  document.body.innerHTML = "";
});
const bridgeOf = (iframe: HTMLIFrameElement, sim: BridgeSim): Bridge => {
  const b = createBridge(iframe, sim);
  bridges.push(b);
  return b;
};

describe("bridge readiness for a simulation with no camera (plan 016 L7)", () => {
  it("the Lab (regions project without a camera) is ready once its document is reachable", () => {
    const bridge = bridgeOf(frameWith(docWindow()), { key: "lab", vocabulary: { anchors: {} }, regions: labRegionLocator });
    expect(bridge.ready()).toBe(true);
    expect(bridge.status().ready).toBe(true);
  });

  it("the Lab is not ready while its frame has no window", () => {
    const bridge = bridgeOf(frameWith(null), { key: "lab", vocabulary: { anchors: {} }, regions: labRegionLocator });
    expect(bridge.ready()).toBe(false);
  });

  it("a simulation without `project` still waits for window.sim (unchanged)", () => {
    const bridge = bridgeOf(frameWith(docWindow()), { key: "other", vocabulary: { anchors: {} } });
    expect(bridge.ready()).toBe(false);
    expect(bridge.status().reason).not.toBeNull();
  });
});
