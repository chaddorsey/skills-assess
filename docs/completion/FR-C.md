# FR-C — signs that carry real answers (C1, C3; C2 and C4 open)

Family-ready pass, plan `docs/plans/2026-11-20-002-feat-hazbot-family-rig-plan.md`
("Family-ready pass"). Opus 5.5 orchestrator, branch `family-fr-a`, 2026-11-30.

## C1 — text on boards (done)

**Decision (orchestrator, within the task's remit "decide a minimum legible
size"): 14 CSS px on screen.** The activity's own UI text is 12–13.5 px bold
`system-ui` (`apps/activity`); a board is face-on and level (FR-1), so it
reads like UI text, and 14 px is a notch above it. The board GROWS in cells to
hold the text at ≥ 14 px (preferring 18 px when there is room); text is never
shrunk below 14 px to fit. Font: `system-ui, sans-serif`, weight 600 (the
house font). Too much text for the largest board (9 × 4 cells): kept at 14 px,
cut with an ellipsis, `overflow: true` — the caller should shorten it.

Code: `packages/stage/src/sign-text.ts` (pure layout, injected measurer),
`FamilyCharacter.produceSign({ text })` and `signTextLayout()`. Tests:
`sign-text.test.ts`; e2e C1 in `family-ready.spec.ts`.

Measured on the stage with "The heavier ball falls faster because gravity
pulls harder on things that weigh more." (84 characters):

| Character | Board | Text | On-screen board | Visor hits |
|---|---|---|---|---|
| chick (0.62) | 6 × 4 cells | 14.6 px, 5 lines | ≈ 148 × 99 px | 0 |
| crocodile (0.90) | 6 × 3 | 18 px, 4 lines | 215 × 108 px | 0 |
| rabbit (1.0) | 7 × 2 | 18 px, 3 lines | ≈ 279 × 80 px | 0 |

Boards this size are large beside the characters; laying several out is C2.

## C3 — face hardware off the pictogram card (done)

Measure: `packages/stage/src/card-clear.test.ts` raycasts a 24 × 18 grid
(about 1.1 au apart) from straight in front over the shown card; a sample is
covered when something else is hit first.

| Character | Before | After | How |
|---|---|---|---|
| rabbit | 0% | 0% | — |
| chick | 2.0% (beak 6 samples, cap tooth 2) | beak 0; cap tooth 2 samples (0.5%) at the card's top edge | beak and jaw lowered 1.6 au (spec.json, Opus); before/after `FR-shots/C3-chick-beak-front-before-after.png` |
| crocodile | 14.1% (upper snout, spec parts 10–12) | 0% | Fable crocodile pass (snout hangs under the card), `FR-E-crocodile.md` |

Open (owner): the chick cap's front tooth tip touching the card's top edge.
The chick test asserts the lower half only for that reason.

## C2 — several long answers (two prototypes built; owner to choose)

Owner decision FR-9/FR-9a: the family takes centre stage over the live,
running simulation. FR-11: only three animals are built, so 4 and 5 boards use
stand-ins (`chick,crocodile,rabbit,chick[,rabbit]`). Built 2026-11-30 in
`apps/activity/src/features/family.ts` (`showSigns(texts, layout)`,
`address(i)`, `overlaps()` on `__hazbot.family`); spec
`apps/activity/e2e/family-c2.spec.ts` (3 passed), shots
`FR-shots/C2/<n>-<layout>.png` for n = 3, 4, 5, at 1280 x 800, with long
answers (up to 84 characters). Text >= 14 px on every board in every layout
(C1 rule held, never shrunk).

Layouts:
- **plain** (C1 alone, for reference): boards up to 9 x 4 cells in the default
  hand. Overlaps: 2 pairs at n = 3 (up to 3,398 px^2), 3 pairs at n = 5
  (up to 4,147 px^2); text is hidden.
- **stagger** (prototype A): boards at most 1.8 slot gaps wide; every other
  sibling's pole is lengthened by the lower row's tallest board + 12 px; each
  holds its sign on the outer side, an edge sibling inward if outward would
  leave the screen. **No overlaps at 3, 4 or 5; every board on screen
  (x 120..1238 at n = 5); every answer shown in full.** Top of the upper row:
  y = 316 (the simulation frame starts at y = 16).
- **focus** (prototype B, "board grows when addressed"): every board compact
  (at most one slot gap wide, 2 rows; longer answers end in an ellipsis, e.g.
  "…gravity pulls harde…"); `address(i)` produces sibling i's board afresh at
  full size (it grows from nothing) lifted above the compact row, and lowers
  the others (`rest`, which only drops them ~10 px). No overlaps at n = 3;
  at the right end at n = 4 and 5 an edge board held inward touches its
  neighbour's (849 and 144 px^2) — fixable by narrowing the edge board, not
  done before the owner chooses.

Correction recorded: the first run (same day) had the stagger's right-most
board cut off at the screen edge and the addressed focus board hidden behind
its neighbour (overlap 695–1,603 px^2); both fixed as above (edge hand
inward; addressed board lifted).

Orchestrator's reading, for the owner: stagger shows every idea at once and
fully, which is what comparing rival ideas needs; focus is quieter but hides
most of each answer until addressed. A combination is possible (stagger by
default, `address` lifts and thrusts one).
## C4 — picking a sign (open)
