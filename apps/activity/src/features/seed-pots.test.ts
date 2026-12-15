// @vitest-environment jsdom
// Plan 031 iteration 3, I3-T6 (docs/completion/031-T.md): the first press of a seed button rings the flower boxes once
// each, in order; nothing on a model without boxes; pots=0 off; never again in the visit.
import { afterEach, describe, expect, it, vi } from "vitest";
import { erLayout } from "../sims/evolution-readiness/layout";
import { mountSeedPots, placeBox, POT_GAP_MS, POT_RING_MS, seedPotsOf, type PotsBridge } from "./seed-pots";

const boxes = (n: number): PotsBridge => ({
  regions: () => Array.from({ length: n }, (_, i) => ({ name: `flowerbox-${i + 1}`, bounds: { minX: 0, minY: i * 10, maxX: 50, maxY: i * 10 + 8 } })),
  projectCells: (cells) => cells.map((c) => ({ x: c.x * 4, y: c.y * 4 })),
});
const frameWith = (html: string): HTMLIFrameElement => {
  const frame = document.createElement("iframe");
  document.body.appendChild(frame);
  frame.contentDocument!.body.innerHTML = html;
  return frame;
};
const rings = () => [...document.querySelectorAll<HTMLElement>('[data-testid="seed-pot-ring"]')];

describe("the seed pots", () => {
  afterEach(() => {
    vi.useRealTimers();
    document.body.innerHTML = "";
  });
  it("Evolution Readiness's layout declares the seed buttons and the five flower boxes, in order", () => {
    expect(seedPotsOf(erLayout)).toEqual({ buttons: '[data-testid^="add-seeds"]', places: ["flowerbox-1", "flowerbox-2", "flowerbox-3", "flowerbox-4", "flowerbox-5"] });
    expect(placeBox(boxes(2), "flowerbox-2")).toEqual({ x: 0, y: 40, width: 200, height: 32 });
    expect(placeBox(boxes(2), "flowerbox-3")).toBeNull();
  });
  it("the first press of a seed button rings each box once, top to bottom, one at a time; a second press does nothing", () => {
    vi.useFakeTimers();
    const frame = frameWith('<button data-testid="add-seeds-1"><span id="icon">Seeds</span></button><button data-testid="play">Play</button>');
    const h = mountSeedPots({ frame, layout: erLayout, bridge: boxes(5), search: "" })!;
    frame.contentDocument!.querySelector<HTMLElement>('[data-testid="play"]')!.click();
    expect(h.status().ran).toBe(false);
    frame.contentDocument!.getElementById("icon")!.click();
    const seen: string[] = [];
    for (let i = 0; i < 5; i++) {
      expect(rings()).toHaveLength(1);
      seen.push(rings()[0]!.dataset.anchor!);
      vi.advanceTimersByTime(POT_RING_MS);
      expect(rings()).toHaveLength(0);
      vi.advanceTimersByTime(POT_GAP_MS);
    }
    expect(seen).toEqual(["place:flowerbox-1", "place:flowerbox-2", "place:flowerbox-3", "place:flowerbox-4", "place:flowerbox-5"]);
    expect(h.status()).toEqual({ ran: true, rung: ["flowerbox-1", "flowerbox-2", "flowerbox-3", "flowerbox-4", "flowerbox-5"], missing: [] });
    frame.contentDocument!.getElementById("icon")!.click();
    expect(rings()).toHaveLength(0);
    h.dispose();
  });
  it("three boxes: three rings; a field model (no boxes): none; pots=0: not mounted", () => {
    vi.useFakeTimers();
    const frame = frameWith('<button data-testid="add-seeds">Seeds</button>');
    const three = mountSeedPots({ frame, layout: erLayout, bridge: boxes(3), search: "" })!;
    three.run();
    vi.advanceTimersByTime(10 * (POT_RING_MS + POT_GAP_MS));
    expect(three.status().rung).toEqual(["flowerbox-1", "flowerbox-2", "flowerbox-3"]);
    expect(three.status().missing).toEqual(["flowerbox-4", "flowerbox-5"]);
    three.dispose();
    const field = mountSeedPots({ frame, layout: erLayout, bridge: boxes(0), search: "" })!;
    field.run();
    expect(rings()).toHaveLength(0);
    expect(field.status().rung).toEqual([]);
    field.dispose();
    expect(mountSeedPots({ frame, layout: erLayout, bridge: boxes(5), search: "?pots=0" })).toBeNull();
    expect(mountSeedPots({ frame, layout: { barControls: [], panel: null }, bridge: boxes(5), search: "" })).toBeNull();
  });
});
