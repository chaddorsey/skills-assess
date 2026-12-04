// Plan 012, unit FP (owner ruling 17 of 2026-12-04, "4) agreed": option 1 of
// docs/completion/012-FP-flood-placement.md). On flood, Hazbot attends to a
// bottom-bar control by standing ABOVE the bar, as it does on wildfire, and
// not beside the control with its body over the neighbouring control (plan 004
// amendment 97, which this replaces for bar controls). The hand is accepted
// not to reach the control: it ends above it.
//
// The rule, pure geometry so it is unit-tested (bar-spot.test.ts):
//  - x: wildfire's, the control's left edge minus BAR_STAND_LEFT (40 px),
//    clamped into `xBounds` (features/actions.ts: the simulation's box, inset
//    40 px, as on wildfire).
//  - y: wildfire's clearance (BAR_CLEARANCE, 6 px) above the control's top --
//    or above the top of any taller bar control that Hazbot's box would span
//    horizontally (its foot x minus `extent.left` to plus `extent.right`).
//    Flood's bar is not level (S9: the sliders' tops are at y 773 and 782, the
//    three buttons' at 743), so the target's own top alone would leave the
//    feet inside a taller neighbour (rain-duration: feet at 776, inside
//    rain-intensity's 773-801). Wildfire's rule (actions.ts, `control.y - 6`)
//    is not changed.
import type { Point } from "@hazbot/contracts";

export interface BarRect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** Wildfire's control rule: the feet this far left of the control's left edge. */
export const BAR_STAND_LEFT = 40;
/** Wildfire's control rule: the feet this far above the control's top. */
export const BAR_CLEARANCE = 6;

export function aboveBarSpot(
  control: BarRect,
  bar: readonly BarRect[],
  extent: { readonly left: number; readonly right: number },
  xBounds: { readonly min: number; readonly max: number },
): Point {
  const x = Math.min(xBounds.max, Math.max(xBounds.min, control.x - BAR_STAND_LEFT));
  const x0 = x - extent.left;
  const x1 = x + extent.right;
  let top = control.y;
  for (const r of bar) {
    if (r.width <= 0 || r.height <= 0) continue;
    if (r.x < x1 && r.x + r.width > x0) top = Math.min(top, r.y);
  }
  return { x, y: top - BAR_CLEARANCE };
}
