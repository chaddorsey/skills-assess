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

## C2 — several long answers (open)

Owner decision FR-9/FR-9a: the family may take centre stage over the live,
running simulation; design for up to five siblings. Two prototypes to build
(staggered heights; board grows when addressed), judged with 3, 4, 5 boards.

## C4 — picking a sign (open)
