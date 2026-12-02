// Plan 008, unit A4 (amendment 13): Hazbot's standing spot avoids every
// occupied slot. The rule is in stand-aside.ts.
import { describe, expect, it } from "vitest";
import { cbioLayout } from "../sims/connected-bio-spaces/layout";
import { floodLayout } from "../sims/flooding-model/layout";
import { wildfireLayout } from "../sims/wildfire-model/layout";
import { STAND_ASIDE_GAP, boxAt, overlapArea, placeAside, standAside, type Box, type Extent } from "./stand-aside";

const E: Extent = { left: 50, right: 50, up: 150, down: 10 };
const SCREEN = { minX: 40, maxX: 1400, minY: 120, maxY: 892 };
const G = STAND_ASIDE_GAP;
const clear = (foot: { x: number; y: number }, boxes: readonly Box[]): boolean =>
  boxes.every((b) => overlapArea(boxAt(foot, E), b) === 0);
// A sibling 80 px wide, 140 px tall, feet at (x, 700).
const sib = (x: number): Box => ({ x: x - 40, y: 560, width: 80, height: 140 });

describe("standAside", () => {
  it("keeps the spot when nobody is on the stage", () => {
    const spot = { x: 600, y: 700 };
    expect(standAside(spot, E, [], SCREEN)).toBe(spot);
  });

  it("keeps the spot when Hazbot's box, grown by the gap, meets no sibling", () => {
    const spot = { x: 600, y: 700 };
    // Hazbot's box spans x 550..650; a sibling whose box starts G + 1 px to the right.
    const b: Box = { x: 650 + G + 1, y: 500, width: 80, height: 200 };
    expect(standAside(spot, E, [b], SCREEN)).toBe(spot);
  });

  it("moves when only the gap is crossed", () => {
    const spot = { x: 600, y: 700 };
    const b: Box = { x: 650 + G - 1, y: 500, width: 80, height: 200 };
    expect(standAside(spot, E, [b], SCREEN)).not.toEqual(spot);
  });

  it("slides left past one sibling when left is nearest", () => {
    // Sibling at 620: its box x 580..660. Left: 580 - G - 50 = 522 (78 px); right: 660 + G + 50 = 718 (118 px).
    const got = standAside({ x: 600, y: 700 }, E, [sib(620)], SCREEN);
    expect(got).toEqual({ x: 580 - G - E.right, y: 700 });
    expect(clear(got, [sib(620)])).toBe(true);
  });

  it("slides right when right is nearer", () => {
    const got = standAside({ x: 640, y: 700 }, E, [sib(620)], SCREEN);
    expect(got).toEqual({ x: 660 + G + E.left, y: 700 });
  });

  it("an exact tie goes left", () => {
    const got = standAside({ x: 620, y: 700 }, E, [sib(620)], SCREEN);
    expect(got).toEqual({ x: 580 - G - E.right, y: 700 });
  });

  it("slides past a whole row of siblings, repeating until clear", () => {
    // Three siblings 100 px apart (gaps too narrow for Hazbot): it clears the row on the nearer side.
    const row = [sib(500), sib(600), sib(700)];
    // Feet at y 780: rising above the heads (238 px) is farther than going round the left (178 px).
    const got = standAside({ x: 580, y: 780 }, E, row, SCREEN);
    expect(got).toEqual({ x: 460 - G - E.right, y: 780 });
    expect(clear(got, row)).toBe(true);
  });

  it("rises above the siblings when that is the nearest clear spot", () => {
    // A wide row: going round either side is far, going up is near (spot just below the heads' line).
    const row = [sib(300), sib(400), sib(500), sib(600), sib(700), sib(800), sib(900)];
    const got = standAside({ x: 600, y: 580 }, E, row, SCREEN);
    expect(got).toEqual({ x: 600, y: 560 - G - E.down });
    expect(clear(got, row)).toBe(true);
  });

  it("skips a candidate off the screen and takes the next nearest", () => {
    // Sibling near the left edge: sliding left would put the feet at x < 40.
    const got = standAside({ x: 70, y: 700 }, E, [sib(80)], SCREEN);
    expect(got).toEqual({ x: 120 + G + E.left, y: 700 });
  });

  it("is deterministic: the same inputs give the same spot", () => {
    const row = [sib(500), sib(620), sib(740)];
    const a = standAside({ x: 610, y: 690 }, E, row, SCREEN);
    const b = standAside({ x: 610, y: 690 }, E, row, SCREEN);
    expect(a).toEqual(b);
  });

  it("with no clear spot inside the bounds, takes the clamped candidate that overlaps least", () => {
    // Siblings fill the bounds: every candidate is off screen or blocked.
    const tight = { minX: 500, maxX: 700, minY: 680, maxY: 700 };
    const wall: Box = { x: 400, y: 600, width: 400, height: 200 };
    const got = standAside({ x: 600, y: 700 }, E, [wall], tight);
    // Left clamps to (500, 700) and right to (700, 700), each overlapping 100 x 110 px;
    // up clamps to (600, 680), overlapping 100 x 90 px: up wins.
    expect(got).toEqual({ x: 600, y: 680 });
  });
});

describe("boxAt / overlapArea", () => {
  it("builds Hazbot's box from the foot point and extent", () => {
    expect(boxAt({ x: 100, y: 300 }, E)).toEqual({ x: 50, y: 150, width: 100, height: 160 });
  });
  it("counts touching boxes as not overlapping", () => {
    expect(overlapArea({ x: 0, y: 0, width: 10, height: 10 }, { x: 10, y: 0, width: 10, height: 10 })).toBe(0);
    expect(overlapArea({ x: 0, y: 0, width: 10, height: 10 }, { x: 5, y: 5, width: 10, height: 10 })).toBe(25);
  });
});

// Plan 008 amendment 16 (owner, 2026-12-01: "Raise the family on CBio"): the
// family's ground line is the layout's. Only Connected Bio sets one.

describe("familyGround (amendment 16)", () => {
  it("wildfire and flood set none (slotsOver's default 0.82 stands); Connected Bio sets 0.77", () => {
    expect("familyGround" in wildfireLayout).toBe(false);
    expect("familyGround" in floodLayout).toBe(false);
    expect(cbioLayout.familyGround).toBe(0.77);
  });
  it("on Connected Bio's frame at 1440 x 900 (y 16, height 802) the feet stand at y 633.54, at or above the derived limit 634.5", () => {
    const y = 16 + 802 * cbioLayout.familyGround;
    expect(y).toBeCloseTo(633.54, 2);
    // Toolbar top 643.8, body box at most 1.3 px below the feet, 8 px margin.
    expect(y).toBeLessThanOrEqual(643.8 - 1.3 - 8);
  });
});

// Plan 008 amendment 18 (owner, 2026-12-02: "yes"): the siblings' sign boards
// on the stage are obstacles too, alongside their bodies (actions.ts passes
// both). The rule is unchanged; these are the cases boards add.

describe("standAside with sign boards (amendment 18)", () => {
  // A board held above a sibling: 180 x 120 px, its lower edge `bottom`.
  const board = (cx: number, bottom: number): Box => ({ x: cx - 90, y: bottom - 120, width: 180, height: 120 });

  it("a spot clear of the bodies but under a raised board moves; it is kept when the board is absent", () => {
    // The old (bodies-only) spot: Hazbot risen above the crocodile's body (top 560) to feet 542.
    const spot = { x: 600, y: 560 - G - E.down };
    const bodies = [sib(600)];
    expect(standAside(spot, E, bodies, SCREEN)).toBe(spot);
    // A stagger board whose lower edge is 6 px below Hazbot's head (box top 392): the A4 strip.
    const b = board(600, 398);
    const got = placeAside(spot, E, [...bodies, b], SCREEN);
    expect(got.how).not.toBe("kept");
    expect(clear(got.spot, [...bodies, b])).toBe(true);
  });

  it("slides left past a body and a wider board together, repeating until clear", () => {
    const obstacles = [sib(620), board(620, 560)];
    // The board (x 530..710) is wider than the body (x 580..660): left of it is 530 - G - 50.
    const got = placeAside({ x: 610, y: 700 }, E, obstacles, SCREEN);
    expect(got).toEqual({ spot: { x: 530 - G - E.right, y: 700 }, how: "left" });
    expect(clear(got.spot, obstacles)).toBe(true);
  });

  it("rising goes above the board's top, not just the body's", () => {
    // A wide row of bodies with a board over the middle one: up must clear the board too.
    const row = [sib(300), sib(400), sib(500), sib(600), sib(700), sib(800), sib(900)];
    const b = board(600, 560);
    const got = placeAside({ x: 600, y: 580 }, E, [...row, b], SCREEN);
    expect(got).toEqual({ spot: { x: 600, y: 440 - G - E.down }, how: "up" });
    expect(clear(got.spot, [...row, b])).toBe(true);
  });

  it("a board alone is an obstacle (a sibling's body elsewhere does not hide it)", () => {
    const b = board(600, 700);
    const got = placeAside({ x: 600, y: 760 }, E, [sib(1200), b], SCREEN);
    expect(got.how).not.toBe("kept");
    expect(clear(got.spot, [b])).toBe(true);
  });

  it("the gap applies to boards as to bodies", () => {
    const spot = { x: 600, y: 700 };
    const near: Box = { x: 650 + G - 1, y: 300, width: 180, height: 120 + 280 };
    const far: Box = { x: 650 + G + 1, y: 300, width: 180, height: 400 };
    expect(placeAside(spot, E, [far], SCREEN)).toEqual({ spot, how: "kept" });
    expect(placeAside(spot, E, [near], SCREEN).how).not.toBe("kept");
  });

  it("reports the least-overlap fallback when bodies and boards leave no clear candidate", () => {
    const tight = { minX: 500, maxX: 700, minY: 680, maxY: 700 };
    const got = placeAside({ x: 600, y: 700 }, E, [{ x: 400, y: 600, width: 400, height: 200 }, board(600, 600)], tight);
    expect(got.how).toBe("fallback");
  });

  it("standAside is placeAside's spot", () => {
    const obstacles = [sib(620), board(620, 560)];
    expect(standAside({ x: 610, y: 700 }, E, obstacles, SCREEN)).toEqual(placeAside({ x: 610, y: 700 }, E, obstacles, SCREEN).spot);
  });
});
