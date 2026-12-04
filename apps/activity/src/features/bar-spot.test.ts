// Plan 012, unit FP (owner ruling 17 of 2026-12-04): flood's bar controls,
// Hazbot stands above the bar. The rule is in bar-spot.ts. The rectangles are
// S9's run 4 at 1440 x 900, A3P4 (docs/completion/S9.md, "pointAt each bar
// control"; tabulated in docs/completion/012-FP-flood-placement.md), read by
// Playwright's boundingBox(). Hazbot's box is 148 px tall above the feet (S9).
import { describe, expect, it } from "vitest";
import { floodLayout } from "../sims/flooding-model/layout";
import { wildfireLayout } from "../sims/wildfire-model/layout";
import { cbioLayout } from "../sims/connected-bio-spaces/layout";
import { BAR_CLEARANCE, aboveBarSpot, type BarRect } from "./bar-spot";

const rect = (x0: number, x1: number, y0: number, y1: number): BarRect => ({ x: x0, y: y0, width: x1 - x0, height: y1 - y0 });
const S9: Record<string, BarRect> = {
  "rain-intensity": rect(479.3, 559.3, 773, 801),
  "rain-duration": rect(580.3, 660.3, 782, 805),
  "starting-water-level": rect(681.3, 741.3, 773, 801),
  "reload-button": rect(762.3, 826.3, 743, 819),
  "restart-button": rect(826.3, 890.3, 743, 819),
  "start-stop-button": rect(892.3, 956.3, 743, 819),
  "time-slider": rect(977.3, 1237.3, 768, 796),
};
const BAR = Object.values(S9);
// The simulation frame at 1440 x 900: x 168, width 1252; actions.ts insets 40.
const X_BOUNDS = { min: 168 + 40, max: 168 + 1252 - 40 };
// The extent actions.ts uses before Hazbot's posed body is known: the pointing
// reach (0.97 x 65 px) plus HAND_PAD 10 and HAZBOT_BOX_PAD 6 on each side.
const WIDE = { left: 0.97 * 65 + 16, right: 0.97 * 65 + 16 };
// The measured box: 105-107 px wide (S9), about half each side of the feet.
const MEASURED = { left: 54, right: 54 };
const BODY_HEIGHT = 148;

const overlaps = (a: BarRect, b: BarRect): boolean => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
const bodyAt = (foot: { x: number; y: number }, e: { left: number; right: number }): BarRect => ({
  x: foot.x - e.left,
  y: foot.y - BODY_HEIGHT,
  width: e.left + e.right,
  height: BODY_HEIGHT,
});

describe("aboveBarSpot (flood's bar, S9's rectangles)", () => {
  it("puts the feet at the expected spot for each control (wildfire's x; 6 px above the highest top under the box)", () => {
    const feet = Object.fromEntries(Object.entries(S9).map(([id, r]) => [id, aboveBarSpot(r, BAR, WIDE, X_BOUNDS)]));
    expect(feet).toEqual({
      "rain-intensity": { x: 439.3, y: 767 },
      "rain-duration": { x: 540.3, y: 767 }, // under the box: rain-intensity (top 773)
      "starting-water-level": { x: 641.3, y: 767 },
      "reload-button": { x: 722.3, y: 737 },
      "restart-button": { x: 786.3, y: 737 },
      "start-stop-button": { x: 852.3, y: 737 },
      "time-slider": { x: 937.3, y: 737 }, // under the box: restart and start-stop (top 743)
    });
  });

  for (const [name, extent] of [["the padded extent", WIDE], ["the measured box", MEASURED]] as const) {
    it(`with ${name}, Hazbot's body overlaps no bar control, for every bar control`, () => {
      for (const [id, r] of Object.entries(S9)) {
        const foot = aboveBarSpot(r, BAR, extent, X_BOUNDS);
        const body = bodyAt(foot, extent);
        const covered = Object.entries(S9).filter(([, b]) => overlaps(body, b)).map(([k]) => k);
        expect(covered, id).toEqual([]);
        expect(foot.y, id).toBeLessThanOrEqual(r.y - BAR_CLEARANCE);
      }
    });
  }

  it("the old rule's failure is gone: rain-duration's feet are not inside rain-intensity (own top alone would give 776)", () => {
    const foot = aboveBarSpot(S9["rain-duration"]!, BAR, MEASURED, X_BOUNDS);
    expect(foot.y).toBe(767);
    expect(foot.y).toBeLessThan(S9["rain-intensity"]!.y);
  });

  it("the pointing hand ends above the control, 58 to 106 px from it (hand 62-63 px right of and 52-75 px above the feet, S9)", () => {
    const gaps: Record<string, [number, number]> = {};
    for (const [id, r] of Object.entries(S9)) {
      const foot = aboveBarSpot(r, BAR, WIDE, X_BOUNDS);
      const hand = (up: number) => ({ x: foot.x + 62.5, y: foot.y - up });
      const gap = (p: { x: number; y: number }) =>
        Math.hypot(Math.max(r.x - p.x, 0, p.x - (r.x + r.width)), Math.max(r.y - p.y, 0, p.y - (r.y + r.height)));
      // The hand is over the control's x-range: the gap is vertical.
      expect(hand(52).x, id).toBeGreaterThan(r.x);
      expect(hand(52).x, id).toBeLessThan(r.x + r.width);
      gaps[id] = [Math.round(gap(hand(52)) * 10) / 10, Math.round(gap(hand(75)) * 10) / 10];
    }
    expect(gaps).toEqual({
      "rain-intensity": [58, 81],
      "rain-duration": [67, 90],
      "starting-water-level": [58, 81],
      "reload-button": [58, 81],
      "restart-button": [58, 81],
      "start-stop-button": [58, 81],
      "time-slider": [83, 106],
    });
  });

  it("ignores zero-size bar controls (levees-button where it is not drawn)", () => {
    const hidden = rect(700, 700, 0, 0);
    expect(aboveBarSpot(S9["rain-duration"]!, [...BAR, hidden], WIDE, X_BOUNDS)).toEqual({ x: 540.3, y: 767 });
  });

  it("clamps x into the bounds as wildfire does", () => {
    const near = rect(200, 260, 773, 801);
    expect(aboveBarSpot(near, [near], WIDE, X_BOUNDS)).toEqual({ x: 208, y: 767 });
  });
});

describe("which layouts stand above the bar", () => {
  it("flood only: wildfire and Connected Bio keep their rules", () => {
    expect((floodLayout as { standAboveBar?: boolean }).standAboveBar).toBe(true);
    expect((wildfireLayout as { standAboveBar?: boolean }).standAboveBar).toBeUndefined();
    expect((cbioLayout as { standAboveBar?: boolean }).standAboveBar).toBeUndefined();
  });
});
