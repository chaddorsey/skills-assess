# Plan 008, amendment 18: statement signs use stagger; Hazbot stands clear of the signs — completion note

Plan: `docs/plans/2026-12-01-008-feat-family-actions-plan.md` (amendment 18; 13, 16 and 17 bear on it).
Branch `sign-rules`, worktree `~/.hazbot-worktrees/sign-rules`, from `main` at `6a35849`. Written
2026-12-02.

**The two owner decisions** (2026-12-02, relayed by the session orchestrating plans 007 and 008, answering
the two questions in `docs/completion/008-sign-length.md`, "For the owner"):
1. Enforce stagger for statement signs: "go with your recommendation".
2. Sign boards join Hazbot's stand-aside obstacles: "yes".

**Result.** Both are built. No bail-out fired: on every page, every spot was placed by a clear candidate
(never by the least-overlap fallback), and Hazbot's box overlaps no sign board after `pointAt` or after
`goHome`. Three findings for the owner are listed at the end. The first is new: at Connected Bio A2P1,
Hazbot now covers the Run button while it points at Reset.

## Change 1: statement signs use the stagger layout

**The rule.** A sign whose `idea` is a statement id (`ST-…`) is shown only in the `stagger` layout. Free
ids (`idea-<n>`) are shown in any layout. A sign-word action that breaks the rule is refused through the
single gate: code `refused`, recorded as `action-rejected`. Example reasons:
- `showSigns is refused: sign 2 (crocodile) holds statement ST-W-021 in the plain layout, and statement
  signs use the stagger layout (plan 008 amendment 17)`
- `changeSign is refused: rabbit's sign would hold statement ST-W-002 in the plain layout in force, and
  statement signs use the stagger layout (plan 008 amendment 17)`

**Where it lives: the family realisers** (`apps/activity/src/realisers/family.ts`,
`statementLayoutRefusal`), not the validator.
- **Why there.** The validator is pure and checks only an action's form against `ACTION_SPECS`: types,
  enums, the `IdeaId` pattern, list lengths, repeated siblings. The refusals that depend on meaning or on
  the page are all in the realisers: "this page has no family", a sibling the page did not load, "is not
  on the stage", "holds no sign". The rule needs the page for `changeSign` (see below), so it sits with
  those.
- **Order.** It runs after the page's own checks. So an action on a page without a family is still
  refused "this page has no family", and a sibling off the stage is still named first.
- **No existing test changed.** One existing test depends on this order: `dispatcher.test.ts`, "family
  actions (plan 008, unit A1)". It dispatches `showSigns` with `ST-W-001` in `plain` on a page without a
  family and expects "this page has no family". In the validator, the new rule would have changed that
  reason.

**Per action:**
- **`showSigns`:** checks its own `layout` parameter.
- **`familyDeliberate`:** has no layout parameter. The huddle always ends in `stagger` (FR-12; the
  `DeliberateOptions` default). `ops.deliberateSigns` in `features/family.ts` now passes
  `{ layout: "stagger" }` explicitly, which does not change its behaviour. The realiser checks against
  the exported constant `DELIBERATE_LAYOUT = "stagger"`. A `familyDeliberate` is therefore never refused
  by this rule. There is no plain or focus case for it to test; the test asserts that statements are
  accepted.
- **`changeSign`: the decision.** It has no layout parameter. Its board is produced afresh in
  `shown.layout`, the layout of the last `showSigns` or huddle (`features/family.ts`, `ops.changeSign`).
  When nothing has been shown, the fallback is `plain`. So the faithful check is against that layout.
  - The family now reports it through a new optional `FamilyOps.signLayout()`
    (`realisers/types.ts`). It returns `shown?.layout ?? "plain"`, the same expression `changeSign` uses.
  - A `changeSign` to a statement is refused unless that layout is `stagger`.
  - A family that does not report a layout (a test's fake) is read as `plain`, the page's own fallback.
    It is optional so the existing fakes compile unchanged.
  - **Timing.** Family actions run one at a time in the family queue. A `changeSign` queued behind a
    `showSigns` is realised after that `showSigns` has set `shown` (it sets it synchronously, before its
    first await). So the check sees the layout the board will actually use.
- **Rejected alternative.** Refusing a statement `changeSign` only when the changed sign's earlier idea
  was a statement. Rejected because the board is laid out in `shown.layout` whatever it held before.

**Committed scripts and specs this could refuse: none.**
- `ST-` ids in committed specs: `family-actions.spec.ts` and `inspector-family.spec.ts` show `ST-W-001`
  in `stagger`. `family-pages-long.spec.ts` shows ST-W-021, ST-W-011 and ST-W-002 in `stagger`.
- `family-demo.hazbot` uses `idea-1..3` (`familyDeliberate`).
- `family-pages.spec.ts` uses `idea-1..3` in `plain`.
- Unit tests that pair `ST-` with `plain` either have no family (refused "this page has no family" first),
  or have the sibling not loaded (refused naming it first), or are validator tests, which this rule does
  not touch.

**Tests** (`src/actions/dispatcher-family.test.ts`, new block "statement signs use stagger", 7 tests):
- **`showSigns`:** refused in `plain` and in `focus` with an `ST-` id. The test asserts the exact reason,
  one `action-rejected` entry, nothing dispatched, and no family call. Accepted in `stagger`. Free ids
  accepted in every layout.
- **`familyDeliberate`:** `DELIBERATE_LAYOUT` is `stagger`, and statements are accepted.
- **`changeSign` to `ST-W-002`:** refused with `signLayout()` returning `plain` or `focus`, and when the
  family reports no layout. Accepted in `stagger`. A free id is accepted in every layout.
- **Order:** "this page has no family" and "crocodile is not on the stage" come first.

**Contracts: unchanged.** No contract changed, so `schema.json` did not change, and nothing under
`fixtures/` changed.

## Change 2: Hazbot stands clear of the signs too

**What changed.**
- **`features/stand-aside.ts`.** The rule is unchanged; only its obstacles are wider. It still has the
  8 px gap, the left, right and up candidates, the tie order left, right, up, the least-overlap
  fallback, and no down candidate. It now names its inputs "obstacles". The new `placeAside` returns the
  spot and the step that placed it (`kept`, `left`, `right`, `up` or `fallback`). `standAside` returns
  `placeAside`'s spot.
- **`features/family.ts`.** `Family.boards()` returns each sibling's sign board on screen, null while off
  stage or stowed. A lowered board ("rest") is still on the stage, so it counts.
- **`features/actions.ts`.** `PageFamily.loading` resolves to a family with optional `bodies()` and
  `boards()`, so the dispatcher still imports no family code. The obstacles are both lists together.
  They apply to the `moveTo`/`stepTo` spot (`placeFor`) and to `goHome`'s home.
- **Debug, for measuring.**
  - `__hazbot.resolveTarget(t)` also returns:
    - `spot`, the spot before stand-aside;
    - `aside`, the step that placed the stand;
    - `bodiesOnly`, what amendment 13's rule alone would give;
    - `extent`, Hazbot's box about its feet.
  - `__hazbot.homeSpot()` returns where `goHome` would put Hazbot's feet now.

**Tests.**
- **`stand-aside.test.ts`:** 7 new tests, 22 in all. A spot that clears the bodies but is under a raised
  board moves; it stays put when the board is absent. Sliding left past a body and a wider board
  together. Rising above a board's top, not just the body's. A board alone counts as an obstacle. The
  gap applies to boards. The fallback is reported. `standAside` equals `placeAside`'s spot.
- **`family-pages.spec.ts` and `family-pages-long.spec.ts`:** these now assert, on all six pages:
  - Hazbot's box (its own pixels) overlaps no sign board after `pointAt` and after `goHome`;
  - neither spot was placed by the fallback.

  They also record the bodies-only spot and the board overlap its box would have had, the feet and the
  rule's answer right after `moveTo` (`afterMove`), and the hand's gap to the target point and to the
  control's box.

## Measurements

1440 x 900, `HAZBOT_PORT=5195`, `--workers=1`. Runs: `family-pages.spec.ts` 10:11-10:36 (load 16), 6
passed; `family-pages-long.spec.ts` 10:36-11:02 (load 17), 7 passed. Connected Bio A2P1 long was re-run
alone at 11:05-11:08 with the `afterMove` measurement: 1 passed.

**How to read the table.**
- **Spot:** the standing spot before stand-aside (feet).
- **Bodies only:** where amendment 13's rule alone puts the feet, and the board overlap Hazbot's extent
  box would have there. The extent box is padded: 6 px for the bob, and at least the pointing reach
  wide, about 153-158 px. It is therefore larger than the pixel box; see "Before" below for pixel
  numbers.
- **Now:** the step and the feet after `pointAt`.
- **Box:** Hazbot's pixel box after `pointAt`.
- **Body/board overlap:** pixel box against every body and every board, after `pointAt`.
- **Hand gap:** the nearer hand's distance to the target point / to the control's box, px. `HAND_GAP` is
  12 px; an unmoved spot lands at about 9-12 px from the control's box.

### Short texts, `plain` (`family-pages.spec.ts`)

| Page | Control | Spot (feet) | Bodies only: step, feet, board overlap | Now: step, feet | Box after pointAt | Body / board overlap | Hand gap point / control |
|---|---|---|---|---|---|---|---|
| flood A1P7 | reload-button | (690.1, 846.2) | kept, none | kept, (689.6, 846.7) | 644,701 111x149 | 0 / 0 | 41.7 / 9.7 |
| flood A2P1 | reload-button | (688.0, 848.4) | kept, none | kept | 644,699 110x148 | 0 / 0 | 42.4 / 10.4 |
| flood A4P5 | levees-button | (649.0, 850.1) | kept, none | kept | 604,703 110x149 | 0 / 0 | 44.6 / 12.4 |
| Connected Bio A2P1 | reset-button | (701.8, 740.2) | up, (701.8, 490.3), **crocodile 116.6 x 30.6** | **left**, (429.6, 741.3) | 384,595 110x148 | 0 / 0 | **314.0 / 281.4** |
| Connected Bio A11P2 | breed-button | (347.9, 740.4) | kept, none | kept | 302,593 110x148 | 0 / 0 | 49.4 / 10.5 |
| wildfire | restart-button | (741, 737) | up, (741, 525.5), **crocodile 131.2 x 27.6** | **up**, (741, 491.4) | 700,344 106x148 | 0 / 0 | **326.2 / 281.6** |

Boards (plain, short texts) were at y 443-561 on every page.

### The three longest statements, `stagger` (`family-pages-long.spec.ts`)

| Page | Control | Spot (feet) | Bodies only: step, feet, board overlap | Now: step, feet | Box after pointAt | Body / board overlap | Hand gap point / control |
|---|---|---|---|---|---|---|---|
| flood A1P7 | reload-button | (686.5, 850.1) | kept, none | kept | 642,700 110x149 | 0 / 0 | 43.9 / 11.9 |
| flood A2P1 | reload-button | (686.1, 850.5) | kept, none | kept | 642,700 111x149 | 0 / 0 | 43.7 / 11.7 |
| flood A4P5 | levees-button | (650.7, 848.2) | kept, none | kept | 607,697 110x149 | 0 / 0 | 41.5 / 9.4 |
| Connected Bio A2P1 (full run) | reset-button | (700.8, 741.3) | up, (700.8, 486.1), crocodile 154.4 x 8.4 | **right**, (1181.2, 743.1); see below | 1132,596 94x149 | 0 / 0 | 328.2 / 295.6 |
| Connected Bio A2P1 (re-run alone) | reset-button | (699.2, 743.0) | up, (699.2, 490.9), crocodile 157.6 x 9.4 | **left**, (426.8, 744.3); after `moveTo` the rule still said left (424.7, 743.9) | 382,599 110x148 | 0 / 0 | **316.8 / 284.2** |
| Connected Bio A11P2 | breed-button | (348.0, 740.4) | kept, none | kept | 303,592 110x148 | 0 / 0 | 48.4 / 9.6 |
| wildfire | restart-button | (741, 737) | up, (741, 529.6), crocodile 129.2 x 7.9 | **left**: resolved (318.3, 737), placed at (430.6, 737) | 387,590 108x148 | 0 / 0 | **336.1 / 296.4** |

**Before (pixels).** Before this change, Hazbot's pixel box overlapped the crocodile's raised stagger board
(`008-sign-length.md`) by:
- **105 x 6.9 px** at Reset on Connected Bio A2P1;
- **96.6 x 5.1 px** at Restart on wildfire.

**Now: 0 on every page, in both specs.** In the plain short-text runs, A4's pixel check covered bodies
only. The bodies-only spot's extent box would have overlapped the crocodile's plain board by
116.6 x 30.6 (Connected Bio A2P1) and 131.2 x 27.6 (wildfire). Those A4 boxes sat right under the board
(box top 340-344, board y 471-545), and the overlap was not measured in pixels at the time.

**Home: never moved.** On every page in both specs, `homeSpot` was `kept` at (84, 790). The box was
x 28-31, y 640-644, 108-109 x 149-152, with no overlap with bodies or boards.

**Spot moves.** Only the two pages where amendment 13 already moved Hazbot (Connected Bio A2P1 at Reset,
wildfire at Restart) move again. Every flood page and Connected Bio A11P2 keep their spot.
- **Connected Bio A2P1:** rising above the crocodile's body now runs into its board. The left candidate
  (past the crocodile's and the chick's bodies, about 270 px) is nearer than rising past the board, so
  Hazbot stands left, at the toolbar's level.
- **Wildfire, plain:** Hazbot rises further, above the crocodile's board (feet y 491 instead of 526).
- **Wildfire, stagger:** Hazbot goes left. The crocodile's raised board is high (y 257-391), so rising
  past it is farther than going round.

**Placement differs between resolve and move (the boards bob).** `resolveTarget` is read just before the
`moveTo`, and `moveTo` re-applies the rule when it starts.
- **Wildfire stagger:** resolved left (318.3, 737), which clears the chick's board too. Placed at
  (430.6, 737), which clears the chick's body; the chick's board was then high enough to pass above.
- **Connected Bio A2P1, full run:** resolved left (429.4, 741.3), placed **right**, at (1181.2, 743.1),
  past the rabbit, 480 px from the spot instead of about 270.
  - This did not reproduce. The same test run alone placed Hazbot left; right after `moveTo` the rule
    still answered left (424.7) and the feet were at (426.8, 744.3).
  - The cause was not established. From the geometry, the right candidate wins only if, at that moment,
    the left one was off the screen. That needs Hazbot's extent to reach more than about 350 px right of
    its feet, for instance a transient pose.
  - Either way, the placed spot was clear: 0 body and 0 board overlap, asserted.

**Hand gaps (amendment 13: avoiding the overlap wins over reach).**
- At kept spots: 9.4-12.4 px from the control's box.
- At the moved spots: **281-296 px** from the control's box, 314-336 px from the target point.
- Before this change (bodies-only `up` spots), the gap was not measured. The feet were 211-250 px above
  the kept spot, so the hand was roughly 200-240 px from the control. Clearing the boards adds about
  40-90 px to that.

**Bail-out check.**
- No candidate failed to clear for a control A4 points at: every placement was `kept`, `left`, `right`
  or `up`, never `fallback`, asserted on all six pages in both specs.
- Home was always `kept`.

**Hazbot's box over controls** (at the control, after `pointAt`; measured only, not asserted).
- **Connected Bio A2P1 (new):** the left spot puts Hazbot's box over **`run-button`, 54.4 x 62.6 px**
  (56.4 x 62.6 in the re-run), while it points at Reset.
- **Flood (unchanged):** spots kept; the box is over `rain-duration` and `starting-water-level` on the
  bar, as plan 004 amendment 97 allows.
- **Connected Bio A11P2 (unchanged):** spot kept; the box is over `backpack-items` by 24-25 x 125 px.
- **Wildfire:** none.

## Tests (final code)

- `npx tsc --noEmit`: exits 0 in packages/contracts, packages/stage, packages/sim-host and apps/activity.
- vitest:
  - contracts 39 passed;
  - stage 336 passed (16 files);
  - activity **1252 passed, 2 skipped** (57 files). Before: 1238 + 2 skipped. The 14 new tests are 7 in
    `dispatcher-family.test.ts` and 7 in `stand-aside.test.ts`; no existing test changed.
- Fixtures: `HAZBOT_WRITE_FIXTURES=1 npx vitest run` in apps/activity, then
  `git diff --exit-code -- fixtures/`, exits 0. One of four write-fixtures runs (load about 18) reported 2
  failed tests. **Which two was not captured:** that run's output went only to a filtered summary. The
  next three runs passed 1252 + 2 skipped, as did the plain run, and the fixtures diff was clean after
  each.
- e2e (`HAZBOT_PORT=5195`, `--workers=1`): see the table below.

| Spec | Result |
|---|---|
| `family-pages.spec.ts` | 6 passed (24.8 min, 10:11-10:36, load 16). Re-run on the final spec code (with `afterMove`): 6 passed (25.4 min, 11:57-12:23, load 14-18), with the same placements and 0 board overlap. |
| `family-pages-long.spec.ts` | 7 passed (26.1 min, 10:36-11:02, load 17). This run used the spec before the measurement-only `afterMove` lines were added; Connected Bio A2P1 was re-run alone on the final spec: 1 passed (3.0 min). |
| `family-actions.spec.ts` | 2 passed (3.5 min) |
| `family-demo.spec.ts` | 1 passed (4.1 min) |
| `inspector-family.spec.ts` | 1 passed (3.3 min) |
| `cbio-actions.spec.ts` (family off) | 4 passed (6.6 min) |
| `flood-actions.spec.ts` (family off) | 8 passed, 1 failed (19.0 min). The failure is the known, accepted bar-control test, `flood-actions.spec.ts:269` (plan 004 amendment 98). |
| `m2.spec.ts` | In the chain (load 11-19): 1 passed, 1 failed. Pass A, `m2.spec.ts:322`, "Hazbot's body does not cover the point it points at"; the hand gap was 10.7 px. Re-run alone (12:23-12:40, load 13-23): **2 passed**, hand gap 10.8 px. m2 has no family, so stand-aside has no obstacles and keeps every spot. Pass A has failed under load before (`008-final.md`). |

No PNG under `docs/completion/` was rewritten by these runs (`git status` was clean there).

## Owner rulings (2026-12-02, relayed by the coordinating session)

These answer the three items under "For the owner" below, which are kept as they were reported.

1. **Hazbot over Connected Bio A2P1's Run button while it points at Reset.** The owner: "This is okay for
   now; we'll adjust as we go." Accepted as measured, with no code change.
2. **The hand 281-296 px from the control at the moved spots.** The owner: "Let's leave this as well unless
   there is a clear and easy alternative." Nothing was implemented.
   - **No clear and easy alternative was seen.** Hazbot's pointing hand sits at a fixed offset from its
     feet, so the hand's gap to the control grows with the distance the spot moves.
   - So "among clear candidates, prefer the one whose hand ends nearest the control" picks the same
     candidate as the current "nearest the original spot" on both moved pages. On Connected Bio A2P1,
     left moves about 270 px, right about 480 px, and up past the crocodile's board about 285 px (plain)
     or 530 px (stagger). On wildfire, up is
     chosen with plain boards and left with stagger. It would change no measured spot.
   - What would shorten the gap changes the rule or the signs: a down candidate, or lowering or moving a
     sibling's sign for Hazbot. Amendments 13 and 18 and this goal's boundaries rule both out.
3. **The one placement difference under load** (Connected Bio A2P1, long statements). The owner: "fine."

## For the owner

1. **Hazbot now covers Connected Bio A2P1's Run button while it points at Reset** (54.4-56.4 x 62.6 px).
   - **Why.** With boards as obstacles, rising above the crocodile is no longer the nearest clear spot,
     so Hazbot slides left to the toolbar's level, between the Run button and the chick.
   - **What the rule says.** Amendment 13's rule does not consider controls, and none of this goal's
     bail-outs covers it. Whether Hazbot may cover a control the student needs while pointing at another
     is the owner's call. Plan 004 amendment 97 allowed it on flood's bar only.
   - **Nothing was changed for it.**
2. **The hand no longer reaches the control at the two moved spots** (281-296 px from the control's box).
   Amendment 13 already chose avoiding overlap over reach, and these spots were already about 200-240 px
   away before.
3. **Placement is decided when `moveTo` starts**, against boards that bob. Once (Connected Bio A2P1, long
   statements, under load) that put Hazbot right of the rabbit instead of left of the chick. It was clear
   either way, the cause was not established, and it did not reproduce.
