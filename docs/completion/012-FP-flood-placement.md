# Plan 012, unit FP: the flood bar placement defect (diagnosed; NOT fixed: needs the owner's decision)

Branch `claims-map`, worktree `~/.hazbot-worktrees/claims-map`. Written 2026-12-04 by a delegated agent (Claude
Fable 5.2) for the orchestrator. **No code changed in this unit**: the brief said to stop and report the options if
the right fix needs a design decision, and the geometry below shows that it does. No browser run (by instruction).

## What was asked

`docs/completion/OWNER-RULINGS-2026-12-04.md` row 5: Hazbot's `moveTo` to a flood bottom-bar control leaves it standing
on the neighbouring control (plan 004 S9; visible in `docs/completion/012-G12-shots/moment-3-flood-rain-duration.png`,
where Hazbot points at Storm Duration while its body covers Amount of Rain). The owner's answer, "3 and 4 are fine.",
is read by the orchestrator as "fix it". The brief's target: after `moveTo` to any flood bottom-bar control, Hazbot's
body rectangle overlaps no other control's rectangle AND the pointing hand is at the target control (the spec's
limit: `HAND_GAP` + 4 = 16 px), wildfire unchanged.

## How the standing spot is computed today

`apps/activity/src/features/actions.ts`, `standingSpot(point)`:

- A point on a control (`controlAt`), when the layout sets `reachControls` (Connected Bio, plan 004 amendment 95(b);
  flood since amendment 97, `apps/activity/src/sims/flooding-model/layout.ts`): feet at
  `x = control.x - HAND_GAP - r.right` (to the control's left, pointing right; to its right, pointing left, only when
  there is no room on the left), `y = control mid-height + r.up`, where `reach()` gives `right = 0.97 body`,
  `left = 0.72 body`, `up = 1.05 body`, `half = 0.7 body` from the foot-to-head distance. It does not look at the
  neighbouring controls at all, so Hazbot's body lands on the control to the left.
- Wildfire (no `reachControls`): feet at `control.x - 40`, `control.y - 6`: Hazbot stands ABOVE the bar, on the
  simulation's map, so its body is clear of every bar control, and its hand is NOT at the control (it ends about
  52-75 px above it). Wildfire avoids the defect by not reaching the control.
- Plan 008 amendment 18 ("Hazbot stands clear of the signs") is a different mechanism: `placedClear` /
  `placeAside` (`features/stand-aside.ts`) moves Hazbot's feet off the family's bodies and boards. It moves Hazbot
  sideways or up until its box is clear, without regard to where the hand ends; it is used only with the family.

## Why no standing spot satisfies both clauses (measured geometry, not invented)

All at 1440 x 900 (`flood-actions.spec.ts`), A3P4; the iframe is x 168, y 16, 1252 x 802 (bottom edge y 818).
Rectangles are S9's run 4 (`docs/completion/S9.md`, "pointAt each bar control"), read by Playwright `boundingBox()`:

| Control | x from | x to | y from | y to |
|---|---|---|---|---|
| `rain-intensity` | 479.3 | 559.3 | 773 | 801 |
| `rain-duration` | 580.3 | 660.3 | 782 | 805 |
| `starting-water-level` | 681.3 | 741.3 | 773 | 801 |
| `reload-button` | 762.3 | 826.3 | 743 | 819 |
| `restart-button` | 826.3 | 890.3 | 743 | 819 |
| `start-stop-button` | 892.3 | 956.3 | 743 | 819 |
| `time-slider` | 977.3 | 1237.3 | 768 | 796 |

Gaps between neighbours: 21, 21, 21, **0**, **2**, 21 px. Hazbot's box (pixel difference with and without the stage,
`hazbotBox` in the spec): 105-107 px wide, 148 px tall. Held point pose (S9 run 4, plan 004 amendments 97-98): the
pointing-right hand is 62-63 px right of and 52-75 px above the feet (the "short" state: 48 px right, 54-55 above);
the pointing-left hand about 41 px left and 23 px above.

The decisive case is `restart-button`:

1. Its free horizontal span is its own 64 px (neighbours 0 px and 2 px away). Hazbot's body is 105-107 px wide, so a
   body whose vertical extent overlaps the bar's controls (y 743-819) overlaps `reload-button` or `start-stop-button`.
2. For the body to clear the bar vertically from above, the feet must be at y <= 743; the hand is then at least 52 px
   above the feet, i.e. at y <= 691, 52 px above the button's top: beyond the 16 px limit.
3. To clear it from below, the body's top must be at y >= 819, so the feet at y >= 967: below the 900 px viewport
   (the clamp in `standingSpot` is `innerHeight - 8` = 892).

So at today's size and pose no spot exists for `restart-button`; the same argument (body wider than control plus both
gaps) holds for `reload-button` (64 + 21 + 0 = 85 < 105) and `start-stop-button` (64 + 2 + 21 = 87 < 105) and
`starting-water-level` (60 + 21 + 21 = 102 < 105). Only `rain-intensity` (free space to its left),
`rain-duration` (80 + 21 + 21 = 122, but only with Hazbot standing on the target itself) and `time-slider` (free space
to its right) have a spot. S9 reached the same conclusion by the same arithmetic (`S9.md`, "Why I did not add a control
rule under 94(c)").

## Options for the owner (each is a design decision)

1. **Stand above the bar, as wildfire does** (feet at the control's top - 6; body on the map): no control is covered;
   the hand ends 52-75 px above the control, so the hand clause is relaxed to "pointing at it from above". Smallest code
   change (drop `reachControls` for bar controls on flood, or make it apply only off the bar); `flood-actions.spec.ts`'s
   hand limit would be replaced by "box over no bar control, hand above the target's x-range".
2. **A downward point pose** (a new clip or an aimed arm in `packages/stage/src/character.ts`), so Hazbot can stand on
   the map above the bar and still put the hand within 16 px of the control. Stage work; touches every simulation's
   pointing; needs new measurements.
3. **Smaller Hazbot near the bar** (scale so the body is at most about 64 px wide, i.e. about 0.6): Hazbot's size would
   change while it attends to flood's bar.
4. **Hybrid**: reach beside the control where the geometry allows (`rain-intensity` from its left, `time-slider` from
   its right) and stand above the bar (option 1) for the five others.
5. **Keep plan 004 amendment 97** ("Allow covering for now"): today's behaviour.

Rejected without asking: standing below the simulation frame (no room: 82 px under the frame for a 148 px body);
raising the spec's 16 px limit (a loosened metric, as amendment 97 already rejected).

## What changed in this unit

- This note; `docs/completion/OWNER-RULINGS-2026-12-04.md` row 5 (diagnosed, awaiting the owner's choice).
- No code, no test, no spec. `flood-actions.spec.ts`'s bar-control test is unchanged: it still asserts only the hand
  clause (amendment 97) and is still the accepted failing test of amendment 98.

## Not verified

- No browser run. The rectangles are S9's run 4 at 1440 x 900; the layout may have moved since (G12's screenshots are
  1280 x 800 and show the same order and spacing, by eye only).
- The 105-107 px box and the hand offsets are S9 / amendment 97-98 measurements; not re-measured.
- None of the options was built or measured.

## 2026-12-04: option 1 built (owner ruling 17, "4) agreed")

`docs/completion/OWNER-RULINGS-2026-12-04.md` row 17: the owner agreed to option 1. Built by a delegated agent (Claude
Fable 5.2), branch `claims-map`, in the commit that adds `apps/activity/src/features/bar-spot.ts` (find it with
`git log --oneline -- apps/activity/src/features/bar-spot.ts`).

- **Rule** (`bar-spot.ts`, `aboveBarSpot`; used by `features/actions.ts` `standingSpot` when the layout sets the new
  `standAboveBar` and the point is on one of the layout's `barControls`): feet x = wildfire's (`control.x - 40`,
  clamped to the simulation's box inset 40 px); feet y = wildfire's clearance (6 px) above the highest top among the
  target and every bar control whose rectangle Hazbot's box would span horizontally (Hazbot's box: `hazbotExtent()`
  once Hazbot is on the stage, else the pointing reach + 16 px each side). The "highest top under the box" is needed
  because flood's bar is not level: the target's own top alone (wildfire's literal rule) puts rain-duration's feet at
  y 776, inside rain-intensity (773-801).
- **Flood only**: `apps/activity/src/sims/flooding-model/layout.ts` gains `standAboveBar: true`. `reachControls` stays
  on flood for its non-bar controls (its tabs); wildfire's rule (`control.y - 6`, no `reachControls`) and Connected
  Bio's (`reachControls`, empty bar) are unchanged. No wildfire fixture or spec changed.
- **Computed from S9's rectangles** (`bar-spot.test.ts`, the table above, Hazbot's box 148 px tall, padded extent
  79 px each side): feet at y 767 for rain-intensity, rain-duration, starting-water-level; y 737 for reload, restart,
  start-stop and time-slider. Body over no bar control for both the padded extent and the measured 105-107 px box.
  Pointing hand (62-63 px right of, 52-75 px above the feet) over the control's x-range, 58-81 px above it
  (rain-duration 67-90, time-slider 83-106).
- **`apps/activity/e2e/flood-actions.spec.ts`**: the bar-control test was "pointAt each bar control ends with the hand
  within HAND_GAP + 4 px of it (Hazbot's box may cover bar controls: amendment 97)", asserting
  `gap <= HAND_GAP + 4` (16 px). It is now "moveTo and pointAt each bar control leaves Hazbot's box over no bar
  control, feet above the control, hand within 110 px of it (ruling 17: Hazbot stands above the bar)", asserting per
  control: Hazbot's pixel box intersects no bar control's box; feet y <= the control's top; hand gap <= 110 px
  (106 computed + 4 tolerance).

### Not verified (2026-12-04)

- No browser run (by instruction). The new `flood-actions.spec.ts` assertion and the placements are computed from
  S9's run-4 rectangles, not measured on today's layout.
- Whether Hazbot's rendered feet go below `footPoint()` while it bobs (the 6 px clearance is wildfire's, taken as is).
- Pictures that will change: `docs/completion/012-G12-shots/moment-3-flood-rain-*.png` (`claims-demo.spec.ts`
  moment 3: screenshots only, no position assertion); `family-pages.spec.ts` / `family-pages-long.spec.ts` on flood
  pages move to a bar control and assert clearance of the siblings (stand-aside then applies on top of the new spot).
