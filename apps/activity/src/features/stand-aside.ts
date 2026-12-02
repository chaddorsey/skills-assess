// Plan 008, unit A4 (amendment 13): while siblings are on the stage, Hazbot's
// standing spot avoids every occupied slot: Hazbot's box overlaps no
// on-stage sibling's box. Amendment 18 (owner, 2026-12-02: "yes"): the
// siblings' sign boards on the stage are obstacles too, alongside their
// bodies. Pure geometry, so the rule is unit-tested (stand-aside.test.ts);
// features/actions.ts feeds it Hazbot's extent and the obstacles (the
// siblings' body boxes and board boxes) through the page family's `bodies()`
// and `boards()` ports. "A box" below is any obstacle, body or board.
//
// The rule, deterministic:
//  1. Hazbot's box at a foot point is the foot point plus its extent. A spot
//     whose box, grown by `gap` on every side, meets no obstacle is kept
//     unchanged (so with no family, or with siblings off stage, nothing moves).
//  2. Otherwise three candidates are made from it, each by moving in one
//     direction only, past every box in the way (repeated until clear):
//       left  — Hazbot's right edge `gap` left of the blocking box's left edge;
//       right — Hazbot's left edge `gap` right of the blocking box's right edge;
//       up    — Hazbot's lowest point `gap` above the blocking box's top.
//     (Not down: below the siblings' feet is the simulation's bottom bar on
//     wildfire and flood, the place Hazbot is kept from.)
//  3. Of the candidates inside `bounds` and clear of every box, the one
//     nearest the original spot (straight-line distance) wins; ties go left,
//     then right, then up.
//  4. If none is both inside and clear, each candidate is clamped into
//     `bounds`, and the one whose box overlaps the obstacles least (in px²)
//     wins, ties as in 3. This is the only case in which an overlap can
//     remain; it needs the obstacles to fill the screen's width and height.
// A moved spot gives up the pointing reach: avoiding the overlap wins.
import type { Point } from "@hazbot/contracts";

export interface Box {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** How far Hazbot's box reaches from its foot point, in px (each >= 0). */
export interface Extent {
  readonly left: number;
  readonly right: number;
  readonly up: number;
  readonly down: number;
}

export interface Bounds {
  readonly minX: number;
  readonly maxX: number;
  readonly minY: number;
  readonly maxY: number;
}

/** Clearance kept between Hazbot's box and a sibling's box, px. */
export const STAND_ASIDE_GAP = 8;

export const boxAt = (foot: Point, e: Extent): Box => ({
  x: foot.x - e.left,
  y: foot.y - e.up,
  width: e.left + e.right,
  height: e.up + e.down,
});

const grow = (b: Box, g: number): Box => ({ x: b.x - g, y: b.y - g, width: b.width + 2 * g, height: b.height + 2 * g });

/** Overlap area of two boxes, px² (0 when they only touch or are apart). */
export const overlapArea = (a: Box, b: Box): number => {
  const w = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
  const h = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y);
  return w > 0 && h > 0 ? w * h : 0;
};

const blocking = (foot: Point, e: Extent, occupied: readonly Box[], gap: number): Box[] => {
  const mine = grow(boxAt(foot, e), gap);
  return occupied.filter((b) => overlapArea(mine, b) > 0);
};

type Direction = "left" | "right" | "up";
const DIRECTIONS: readonly Direction[] = ["left", "right", "up"];

const slide = (spot: Point, dir: Direction, e: Extent, occupied: readonly Box[], gap: number): Point => {
  let p = spot;
  // Each step clears at least one more box, so occupied.length steps suffice.
  for (let n = 0; n <= occupied.length; n++) {
    const hit = blocking(p, e, occupied, gap);
    if (hit.length === 0) return p;
    if (dir === "left") p = { x: Math.min(...hit.map((b) => b.x)) - gap - e.right, y: p.y };
    else if (dir === "right") p = { x: Math.max(...hit.map((b) => b.x + b.width)) + gap + e.left, y: p.y };
    else p = { x: p.x, y: Math.min(...hit.map((b) => b.y)) - gap - e.down };
  }
  return p;
};

const within = (p: Point, b: Bounds): boolean => p.x >= b.minX && p.x <= b.maxX && p.y >= b.minY && p.y <= b.maxY;
const clampTo = (p: Point, b: Bounds): Point => ({ x: Math.min(b.maxX, Math.max(b.minX, p.x)), y: Math.min(b.maxY, Math.max(b.minY, p.y)) });
const dist = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y);

/** How a spot was placed: kept, a clear candidate (step 3), or the least-overlap fallback (step 4). */
export type Placement = "kept" | Direction | "fallback";

/** Where Hazbot stands instead of `spot` so that its box meets no obstacle, and which step of the rule placed it. */
export function placeAside(
  spot: Point,
  extent: Extent,
  occupied: readonly Box[],
  bounds: Bounds,
  gap = STAND_ASIDE_GAP,
): { spot: Point; how: Placement } {
  if (occupied.length === 0 || blocking(spot, extent, occupied, gap).length === 0) return { spot, how: "kept" };
  const candidates = DIRECTIONS.map((d) => slide(spot, d, extent, occupied, gap));
  let best: number | null = null;
  candidates.forEach((c, i) => {
    if (!within(c, bounds) || blocking(c, extent, occupied, gap).length > 0) return;
    if (best === null || dist(c, spot) < dist(candidates[best]!, spot)) best = i;
  });
  if (best !== null) return { spot: candidates[best]!, how: DIRECTIONS[best]! };
  const covered = (p: Point): number => occupied.reduce((s, b) => s + overlapArea(boxAt(p, extent), b), 0);
  let fallback = clampTo(candidates[0]!, bounds);
  for (const c of candidates.slice(1).map((x) => clampTo(x, bounds))) {
    const d = covered(c) - covered(fallback);
    if (d < 0 || (d === 0 && dist(c, spot) < dist(fallback, spot))) fallback = c;
  }
  return { spot: fallback, how: "fallback" };
}

/** Where Hazbot stands instead of `spot` so that its box meets no obstacle (see the rule above). */
export function standAside(spot: Point, extent: Extent, occupied: readonly Box[], bounds: Bounds, gap = STAND_ASIDE_GAP): Point {
  return placeAside(spot, extent, occupied, bounds, gap).spot;
}
