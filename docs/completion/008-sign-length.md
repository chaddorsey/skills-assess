# Plan 008, amendment 17: signs hold full statements — completion note

Plan: `docs/plans/2026-12-01-008-feat-family-actions-plan.md` (amendment 17; 13, 14 and 16 bear on it).
Branch `sign-length`, worktree `~/.hazbot-worktrees/sign-length`, from `main` at `ef90156`. Written
2026-12-02.

**Question.** The owner said the family's signs will carry plan 007's approved statements as full sentences
(examples 91 and 107 characters). A4 measured only short texts. Do all the approved statements fit, legibly
(>= 14 px, no ellipsis) and without collisions, on every simulation page?

**Answer.**
- **In the `stagger` layout (the owner's, FR-12), yes.** All 53 statements fit every sibling at 17-18 px.
  The three longest, shown together, fit on all six pages with no overlap, every board inside the
  simulation rectangle, and no control covered.
- **In `plain` (C1 alone, 9 x 4 cap), no, for the chick.** Four statements overflow the chick's board at
  14 px.

No bail-out was triggered for stagger. The plain result is recorded for the owner (see "For the owner").

## The bank

- **Source:** branch `statements` at `c7d82260a5f0b4c3e6e8b8a75f299999a3b2a012`, file
  `docs/pedagogy/store/approved-statements.json`. The file was last changed in `149ace2`.
- **Read:** with `git show`, 2026-12-02. The statements worktree was not touched.
- **Selection:** 53 rows whose ids start with `ST-` (75 rows in the file). The shown text is `new_wording`
  if it is non-null, else `original`.
- **Snapshot:** `apps/activity/src/features/sign-length.statements.json` (id, decision, text, plus
  provenance), because `main` does not have the bank.
- **Length:** 38-118 characters. The longest are ST-W-021 (118), ST-W-011 (117), ST-W-002 (112),
  ST-X-003 (104), ST-W-017 (100) and ST-W-005 (97).

## What was built

1. **`apps/activity/src/features/sign-length.ts`** (pure).
   - `staggerTextOptions(gap, cellPx, px)` and `sharedSignPx(overflowsAt)`: the stagger layout's text
     options and its shared text size. They were moved out of `mountFamily` with no change of behaviour.
     `features/family.ts` now calls them, so the page and the check run the same rule.
   - `tableMeasure(metrics)`: a measurer built from captured browser widths.
   - `signFits(text, cellPx, measure, layout, gap)`, `staggerTogether`, `longestFitting` and
     `fitsAtMinimum`.
   - The layout itself is the stage's `layoutSignText`, unchanged.
2. **`features/family.ts`.**
   - The refactor described in item 1.
   - Three debug accessors on `__hazbot.family`, for measuring only: `cellPx()`,
     `layoutText(i, text, layout, px)` (the page's own layout, nothing shown) and `sharedPx(texts)`.
   - No layout behaviour changed. A4's and C2's specs re-ran (see "Tests").
3. **`sign-length.metrics.json`.** The browser's canvas widths for the sign font (`600 <px>px system-ui,
   sans-serif`, as `canvasMeasure`).
   - **Contents:** each character's advance and each adjacent pair's kerning, at 14-18 px in 0.5 px steps;
     the page's cell px per sibling; and the slot gap.
   - **Source:** written by `HAZBOT_WRITE_SIGN_METRICS=1` on the first test of
     `e2e/family-pages-long.spec.ts`, in HeadlessChrome 158 on darwin (SF Pro), on the wildfire page at
     1440 x 900.
4. **`sign-length.test.ts`** (vitest, 6 tests), described below.
5. **`e2e/family-pages-long.spec.ts`** (7 tests): the bank cross-check, then the six pages.

## Why the Node check is faithful

- **Cell px per sibling** come from the page. Hazbot is 150 px tall, which gives 74.70 px per GLB unit. A
  cell is 0.5 units, times the sibling's scale:
  - chick (0.62): 23.158 px;
  - crocodile (0.90): 33.617 px;
  - rabbit (1.0): 37.352 px.

  The test asserts the 0.62 : 0.90 : 1.0 ratios. The values do not depend on the viewport.
- **Slot gap:** 240 px. That is `slotsOver`'s `maxGap`; the simulation rectangle is 1252 px wide, so the
  gap reaches its cap. Stagger's width cap is therefore `min(9, floor(1.8 x 240 / cellPx))` = 9 columns
  for every sibling. With the 3:2 target shape, the height cap is `max(4, round(9 / 1.5))` = 6 rows
  (`sign-text.ts`, owner 2026-11-30). Neither cap was changed here.
- **Widths.** `sign-text.test.ts`'s stand-in measurer (0.55 em per character) is not used here, for two
  reasons:
  - **Optical sizing.** The system font's widths change with size: "a" is 0.566 em at 14 px and 0.550 em
    at 18 px.
  - **Kerning.** Summing single-character widths without kerning was off by up to 0.7% on whole
    statements, which is enough to move a line break.

  Advances plus pair kerning matched the browser's whole-string widths to within 1e-4 px at 14, 16 and
  18 px. Between half-pixel steps the table interpolates linearly; the worst error was 0.027 px, at 15.3 px.
- **Cross-check in the page** (e2e test 1, run on the final code). The test lays out all 53 statements x 3
  siblings x {stagger, plain} = 318 layouts in the real page, with the real canvas, and compares each with
  the Node result.
  - **Result:** 318 compared, **0 mismatches** in cells, line count or overflow.
  - **Stagger text px:** identical in every case.
  - **Plain text px:** differs in 3 cases, all on the chick: ST-W-024 (15.375 vs 15.4375), ST-W-036
    (15.0625 vs 15.125) and ST-X-003 (15.8125 vs 15.875). Plain px comes from a bisection that stops
    within 0.1 px, so the test allows a difference under 0.1 px for plain only.

## Results without a browser (`sign-length.test.ts`)

Each statement is shown on its own. "Cells" is columns x rows. Board size on screen is cells x cell px.

| Layout, sibling | Overflow at 14 px | Text px | Largest board | Longest statement that fits |
|---|---|---|---|---|
| stagger, chick | none | 17-18 (17 for 2 statements) | 9 x 6 (208.4 x 138.9 px) | ST-W-021, 118 |
| stagger, crocodile | none | 18 | 7 x 4 (235.3 x 134.5 px) | ST-W-021, 118 |
| stagger, rabbit | none | 18 | 6 x 4 (224.1 x 149.4 px) | ST-W-021, 118 |
| plain, chick | **ST-W-021 (118), ST-W-011 (117), ST-W-002 (112), ST-W-017 (100)**: 9 x 4 at 14 px, 4 lines, cut with an ellipsis | 14-18 (under 18 for 36 of the 49 that fit) | 9 x 4 (208.4 x 92.6 px) | ST-X-003, 104 (at 15.8 px) |
| plain, crocodile | none | 18 | 9 x 3 (302.5 x 100.8 px) | ST-W-021, 118 |
| plain, rabbit | none | 18 | 8 x 3 (298.8 x 112.1 px) | ST-W-021, 118 |

**The longest statements, per sibling (stagger):**
- ST-W-021 (118): chick 8 x 6, 17 px, 6 lines; crocodile 7 x 4, 18 px, 5 lines; rabbit 5 x 4, 18 px, 6 lines.
- ST-W-011 (117): chick 9 x 6, 18 px, 5 lines; crocodile 7 x 4, 18 px, 5 lines; rabbit 5 x 4, 18 px, 6 lines.
- ST-W-002 (112): chick 9 x 5, 17 px, 5 lines; crocodile 7 x 4, 18 px, 5 lines; rabbit 6 x 4, 18 px, 5 lines.

The vitest prints the full per-statement table on `SIGN-LENGTH stagger` and `SIGN-LENGTH plain` lines.

**The three longest together** (stagger, one shared size):
- chick, ST-W-021: 8 x 6, 6 lines;
- crocodile, ST-W-011: 6 x 4, 5 lines;
- rabbit, ST-W-002: 5 x 4, 6 lines.

All three share 17 px.

**The chick's capacity for typical text.** "Typical text" is the bank's own words, run on from the start of
each statement until the chick's board overflows at 14 px. Starts whose run reached the end of the bank are
not counted.

| Layout | Smallest run that fits | Median | Starts counted |
|---|---|---|---|
| stagger | 168 characters | 193 | 51 |
| plain | 93 characters | 109 | 52 |

**What the vitest asserts:**
- stagger has no overflow and text >= 14 px, for every statement on every sibling;
- the three longest fit together;
- the chick's stagger capacity is at least 118;
- plain's overflow list is pinned as a snapshot (`__snapshots__/sign-length.test.ts.snap`): the chick, 4
  ids; the crocodile and the rabbit, none. A change in that list is a change of fact.

## Every page: the three longest in stagger (`family-pages-long.spec.ts`)

**Setup:** 1440 x 900, `HAZBOT_PORT=5195`, `--workers=1`, run 2026-12-02 09:03-09:33. Load average
18.9-20.3 at the start.

**The sequence** (A4's): `familyEnter`; `showSigns`, layout `stagger`, with chick ST-W-021, crocodile
ST-W-011 and rabbit ST-W-002; a student click on the crocodile's pick button; Hazbot `moveTo` + `pointAt`
the control nearest the middle sibling's feet, then `goHome`; `familyLeave`.

**Asserted** (A4's checks, plus two new ones):
- text >= 14 px;
- **no overflow** (new);
- no board overlap;
- **every board wholly inside the simulation rectangle** (new);
- feet inside the simulation rectangle;
- no control of the page's anchor table covered by a body box or a board. The table includes the top
  controls: flood's maps, graph and gauge tabs and its zoom/reset-camera buttons; Connected Bio's
  explore-options and backpack; wildfire's panel tabs.
- Hazbot's box clear of every sibling's body box after `pointAt` and after `goHome`;
- the record: each family action `action-dispatched`, one `sign-pick` (crocodile, slot 1, idea
  `ST-W-011`, `shownSeq` = the showSigns entry's seq), no `action-rejected`, and no page errors.

**Result: 7 passed** (the bank cross-check, then the six pages).

**Common to all six pages:**
- **Simulation rectangle:** x 168, y 16, 1252 x 802.
- **Text:** 17 px on all three boards, with no overflow.
- **Cells:** chick 8 x 6, crocodile 6 x 4, rabbit 5 x 4.
- **No board overlaps; no board outside the simulation rectangle; no control covered.**

| Page | Feet y | Boards (x,y w x h) chick / crocodile / rabbit | Top of upper row (y) | Boards span x | Smallest board-board gap | Nearest control to a board | Hazbot at the control | Hazbot home |
|---|---|---|---|---|---|---|---|---|
| flood A1P7 | 673.6 | 408.6,422.1 185.6x137.8 / 587.1,257.2 202.3x133.2 / 1031.6,377 187.4x148.2 | 257.2 | 408.6-1219.0 | 31.7 | maps-tab, 172.7 px | reload-button, stand (686.3, 850.3), unchanged; box 643,700 110x149 | (84, 790) |
| flood A2P1 | 673.6 | 404.7,425.6 185.6x138.1 / 587.9,257.5 202.1x133.7 / 1032.8,377.5 187.3x148.4 | 257.5 | 404.7-1220.1 | 34.4 | maps-tab, 173.0 | reload-button, (686.0, 850.6); box 641,702 110x149 | (84, 790) |
| flood A4P5 | 673.6 | 401.4,424.1 185.4x138.7 / 587.9,257.4 202.1x133.7 / 1029.2,376.9 187.4x148.2 | 257.4 | 401.4-1216.6 | 33.0 | maps-tab, 172.9 | levees-button, (650.2, 848.8); box 606,700 110x148 | (84, 790) |
| Connected Bio A2P1 | 633.5 | 399.7,381.3 185.4x138.6 / 587.6,214.3 202.1x133.7 / 1018.8,332.4 187.1x148.8 | 214.3 | 399.7-1205.9 | 33.4 | backpack-items, 72.7 | reset-button, stand (700.6, 486.4), moved up; box 658,340 105x148 | (84, 790) |
| Connected Bio A11P2 | 633.5 | 401.1,380.9 185.4x138.6 / 590.4,213.2 202.1x133.7 / 1023.9,333.4 187.4x148.2 | 213.2 | 401.1-1211.3 | 34.2 | backpack-items, 74.1 | breed-button, (344.1, 744.6); box 299,597 110x149 | (84, 790) |
| wildfire | 673.6 | 403.4,423.6 185.6x138 / 589.5,256.1 202x133.8 / 1029.4,373.2 187.3x148.3 | 256.1 | 403.4-1216.7 | 33.7 | clear-all-button, 181.4 | restart-button, stand (741.0, 530.5), moved up; box 700,382 106x147 | (84, 790) |

**Margins:**
- The smallest margin from any board to the simulation rectangle's edge is 197.2 px, on Connected Bio
  A11P2. The nearest edge is the top: the upper row's top is about 197-241 px below the frame's top at
  y 16.
- The rightmost board ends at x 1220.1, which is 199.9 px inside the frame's right edge at x 1420.

**Controls absent:**
- flood A1P7 and A2P1: the three gauge tabs and `levees-button`;
- Connected Bio A2P1: `breed-button`;
- Connected Bio A11P2: `run-button` and `reset-button`;
- wildfire: `terrain-next` and `terrain-wind`.

**Feet:** the rabbit's feet stopped short of its slot on Connected Bio (1021.8 on A2P1, 1028.8 on A11P2).
This is the known entrance drift (`family.spec.ts:67`). The feet stayed inside the rectangle.

**Hazbot over a board (measured only, not asserted).** Amendment 13 keeps Hazbot's box off the siblings'
*bodies*. In two cases the box overlapped the crocodile's raised stagger board:
- Connected Bio A2P1: 105 x 6.9 px, at Reset, after Hazbot had moved up above the family;
- wildfire: 96.6 x 5.1 px, at Restart, also moved up.

In both cases the overlap is a strip along the board's lower edge, the edge nearest Hazbot. Board text is
inset from the edges (padding 0.32 em), but this was not checked against the pixels.

**No layout code was changed to reach these results.** No clamp or other fix inside stagger was needed: the
boards are inside the simulation rectangle by about 200 px on every side.

## Tests (final code)

- **`npx tsc --noEmit`:** exits 0 in packages/contracts, packages/stage, packages/sim-host and
  apps/activity.
- **vitest:**
  - stage: 336 passed (16 files);
  - activity: 1238 passed, 2 skipped (57 files). The 6 new tests are in `sign-length.test.ts`; no
    existing test changed.
- **Fixtures:** `HAZBOT_WRITE_FIXTURES=1 npx vitest run` in apps/activity, then
  `git diff --exit-code -- fixtures/`, exits 0.
- **e2e** (`HAZBOT_PORT=5195`, `--workers=1`):
  - `family-pages-long.spec.ts` (new): 7 passed (29.6 min).
  - `family-c2.spec.ts` (3), `family-pages.spec.ts` (A4's six short-text plain pages, unchanged) and
    `family.spec.ts` (3), in one run: **12 passed** (39.3 min). The known `family.spec.ts:67` drift did not
    fail this time.
  - The runs rewrote PNGs under `docs/completion/`; these were restored with `git checkout`.

## For the owner

1. **Plain boards cannot hold the longest statements on the chick.** In plain, ST-W-021, ST-W-011,
   ST-W-002 and ST-W-017 overflow the chick's 9 x 4 board at 14 px. The chick's plain board holds about
   93-109 characters of typical text. Amendment 17 reads that statement signs use `stagger`, where every
   statement fits every sibling.

   Nothing enforces stagger yet: `showSigns` accepts any layout. Whether to require stagger for statement
   signs (a validator or engine rule), to give the chick a larger plain board, or to leave it as a
   convention is yours. None of these was built.
2. **Hazbot can stand over the lower edge of a raised stagger board** when stand-aside moves it up (5-7 px
   strips, above). Amendment 13 covers bodies only. Whether boards should join Hazbot's stand-aside
   obstacles is yours.
3. **The width table is tied to this machine's system font** (SF Pro, macOS Chrome 158). On another
   platform, the cross-check e2e would report mismatches; rewrite the table with
   `HAZBOT_WRITE_SIGN_METRICS=1`.
