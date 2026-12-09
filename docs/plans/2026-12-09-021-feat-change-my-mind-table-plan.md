---
title: "feat: the table set-up — a sibling walks on, unfolds a table draped CHANGE MY MIND, places a sign and perches"
type: feat
status: in progress 2026-12-09 (owner's brief of 2026-12-09; units T0-T4 below)
date: 2026-12-09
---

# feat: the table set-up ("Change my mind")

**The goal in one sentence:** a family character (chick, crocodile or rabbit) walks on from the right,
produces and unfolds a folding table from nowhere, a white cloth painted `CHANGE MY MIND` in dull red
over it, sets a sign with given words on the table, and perches behind the table to the left of the sign,
in about seven seconds, triggered as one dispatcher action like every other family action.

**Where:** repo `/Users/chaddorsey/Dropbox/dev/hazbot` (local only, no remote), worktree
`/Users/chaddorsey/.hazbot-worktrees/cmm`, branch `change-my-mind`, created from `main` at `bb7d64e`.
Unit T2 works in worktree `/Users/chaddorsey/.hazbot-worktrees/cmm-api`, branch `change-my-mind-api`,
created from `change-my-mind`. Never commit in the main checkout. Merging into `main` is the owner's call.

## The owner's brief (2026-12-09), verbatim in substance

- The family characters enter from the right side of the screen, unfold and set up a folding table that
  appears from nowhere, perch behind it, and place a sign on the left side of the table.
- The table has a white tablecloth draped over it with the words "CHANGE MY MIND" in all caps, as if
  painted on in dull-red paint.
- About seven seconds in all: the walk on about 3 s; producing and unfolding the table about 2.5 s; the
  rest (about 1.5 s) placing the sign and perching.
- The character is visible to the left of the sign after the sign is placed.
- Triggered in the same manner as the other animations of these characters; launched with a specified
  sign / message or a custom message; in compliance with and leveraging the existing statements and API.
- Later the same day: use subagents and appropriate models wherever feasible; Fable where it counts
  (motion and appeal) and as orchestrator of lesser agents.

**Reading of "the left side of the table" (recorded, the owner may overrule):** the character faces the
viewer, so its left is the viewer's right. The sign stands on the table's right-hand part as the viewer
sees it, and the character sits behind the left-hand part: it is seen to the left of the sign, as the brief
requires. This is also the arrangement of the well-known "change my mind" picture.

## Start here

1. `packages/stage/src/table-routine.ts`: `TableSetup` (the whole routine: props, timing, poses). Its
   header comment states the design. `TABLE_TIMING`, `TABLE_PHASES`, `phaseAt`, `rects()`, `pack()`,
   `cancel()`, `done`.
2. `packages/stage/src/family-character.ts`, section "routines (plan 021)": `CharacterRoutine`,
   `addPoseHook`, `beginRoutine`, `endRoutine`, `activeRoutine`, `setRoutineMoving`. `moveTo`, `enter`
   and `stop` cancel a routine; `leave` packs it up first.
3. `docs/plans/2026-12-01-008-feat-family-actions-plan.md` and its amendments: the family's action
   vocabulary, the `sibling` presenter, tiers, the family queue, sign words from approved tables only.
4. `packages/contracts/src/actions.ts` (`ACTION_SPECS`), `apps/activity/src/realisers/family.ts`,
   `apps/activity/src/features/family.ts` (`FamilyOps`, the debug handle),
   `apps/activity/src/features/statement-family.ts` (`signWordsFor`: a statement's sign words).
5. `docs/HANDOFF-FAMILY-READY.md`, "Rules that still hold".

## Decided (do not reopen without the owner)

| Decision | Why |
|---|---|
| Built at runtime in `packages/stage`; **no Blender work, no GLB or manifest change** | A GLB rebuild touches the byte-identity and size tests of every character and cannot be done and verified in a day. The three characters share one skeleton, so one runtime routine serves all. |
| The props (table, cloth, sign, puffs) are three.js meshes made by the routine, in a group on the stage scene at the character's spot, in the character's GLB units | As `SignProp` builds the held sign. The table stays put while the character perches. |
| The character's own clips play underneath (`travel` walking, `eager-idle` after); the routine poses arms (two-bone IK), legs (a seat) and the root over them through a pose hook | No new clips. Every pose is a pure function of time `t`, so any frame can be computed and tested. |
| The table sign is NOT a `SignProp` and is not a held sign: `holdsSign` stays false at the table | It has no pole and no hand. |
| The table's width follows the sign: the sign's text is laid out by `layoutSignText` at >= 14 px (`SIGN_TEXT_MIN_PX`), options `TABLE_SIGN_TEXT` | The same legibility rule as every sign (FR-C1). |
| One action, **`changeMyMind { presenter: "sibling", sibling, idea, text }`**, tier `edit`, `words: true`, in the family queue | It puts words on a sign, so it is a sign-word action (plan 008 amendment 3, finding 6b): a model cannot dispatch it. Same parameter shape as `changeSign`. |
| "A specified sign" = `idea` is a statement id (`ST-…`, `PROP-…`); the words are that statement's sign words from the approved tables (`signWordsFor`). "A custom message" = `idea` is `idea-<n>` with any text up to `TEXT_MAX_LENGTH` | Plan 008 G1 and 1A. The realiser refuses a statement id whose `text` is not the approved table's words for it. |
| `familyLeave` of a sibling at a table packs the table up first (0.6 s), then the sibling leaves as before | One way off the stage. |
| Under reduced motion the finished set-up appears at once | As every family action. |
| The set-up is centred on the simulation frame, feet on the family's ground line | `slotsOver`'s ground; clamped to the stage. |

## Rejected

- **Author `table-unfold` / `perch` clips in Blender.** See the first row above.
- **Reuse `SignProp` on the table.** It is built around a pole in a fist and the sign clips.
- **A new presenter or tier.** The existing `sibling` presenter and `edit` tier say exactly what this is.
- **Make the table sign pickable in this plan.** The pick layer tracks `SignProp` boards. Recorded as a
  follow-up, not built; `changeMyMind` is recorded as `action-dispatched` with its idea, so the record
  already knows which idea is on the table.

## Units

- [x] **T0: the routine's first draft** (Opus 5.5, in the session). `table-routine.ts`, the routines
  section of `family-character.ts`, exports in `index.ts`. `npx tsc --noEmit` exits 0 in
  `packages/stage`. Never yet seen running: T1 starts by looking at it.
- [x] **T1: the motion and look** (Fable 5.2). Done at `5930fc6`; re-run by the orchestrator 2026-12-09 on that commit: `tsc` exit 0, vitest 350 passed, `STAGE_PORT=5191 npx playwright test e2e/table.spec.ts` 27 passed. Note `docs/completion/021-T1.md`; a polish pass on its listed weaknesses is unit T1b. A test page `packages/stage/test-page/table.html` +
  `table.ts` (`?character=`, `?text=`, buttons to set up, pack, scrub `t`; exposes `window.__tableTest`).
  Look at every phase on all three characters, by screenshots at fixed `t`, and revise the routine until it
  reads well: the walk, the table appearing, unfolding, legs, the set-down, the cloth, the sign's carry and
  landing (the arm is short: use the telescope and a lean, or restage), the perch, the pack-up. Then
  `packages/stage/e2e/table.spec.ts`.
  **Done when** (each on chick, crocodile, rabbit, at 1280 x 800):
  - the phases begin at 0, 3.0, 5.5 s and the set-up is done at 7.0 s (stage time), within 0.05 s;
  - at the end the board's rectangle lies wholly right of the character's body rectangle (no overlap), and
    both lie inside the viewport;
  - the cloth's front is on screen, at least 40 px tall, and its texture holds red-dominant pixels (the
    words) on a near-white ground;
  - the sign's text is laid out at >= 14 px with `overflow` false for a 20-character and a 160-character text;
  - feet: at t = 3.0 s within 2 px of the spot's ground line;
  - `pack()` resolves true and leaves no object of the set-up in the scene; `cancel()` likewise at once;
  - under reduced motion the end state is reached on the first frame;
  - `npx vitest run` and `npx tsc --noEmit` in `packages/stage` pass, existing tests UNEDITED.
  Completion note `docs/completion/021-T1.md` with the screenshots looked at (under
  `docs/completion/021-shots/`).
- [x] **T1b: polish** (Fable 5.2; done at `8c58b50`, note `docs/completion/021-T1b.md`; re-run by the orchestrator: vitest 354 passed, `tsc` 0, and `table.spec.ts` 39 passed on the merged `20aff62`), on the weaknesses `docs/completion/021-T1.md` lists: the sibling
  looks at the sign as it places it and at the viewer at the end; the crocodile's snout through the bare
  table top (4.2-4.9 s); the cloth in flight (a flat pale rectangle); the carried sign over the head
  (5.6-5.9 s); the very wide folded panel beside a small sibling with a long sign. The walk keeps the
  `travel` clip: Hazbot's own walk covers 260 px/s on the same clip, so its slide is the house walk, not
  this routine's defect. **Done when** `table.spec.ts` (27 tests, UNEDITED except additions), vitest and
  `tsc` pass, and `docs/completion/021-T1b.md` lists each item, the before and after shot, and whether
  it was fixed.
- [x] **T2: the action** (Opus 5.5; done at `6ce5eab` on `change-my-mind-api`, note `docs/completion/021-T2.md`; re-run by the orchestrator on the merged tree, see T3). `changeMyMind` in `packages/contracts/src/actions.ts`
  (`Action`, `ACTION_TYPES`, `ACTION_SPECS`); realiser in `apps/activity/src/realisers/family.ts`;
  `FamilyOps.changeMyMind(sign, origin)` in `features/family.ts` calling `setUpTable`; the debug handle
  `window.__hazbot.family.changeMyMind(sibling, { statement } | { text })`, which dispatches the action
  through the page's dispatcher as source `script`; `FAMILY_ACTION_TYPES`; the inspector's family list;
  the script language and its regenerated `schema.json`; the claim-moves table; every other list a test
  says must name each action. `bodies()`/`boards()` report the table's rectangles so Hazbot stands clear.
  **Done when:**
  - `npx tsc --noEmit` exits 0 in all four packages; `npx vitest run` passes in `packages/contracts` and
    `apps/activity` with no existing assertion loosened;
  - tests show: refused with "this page has no family" without `family=`; refused from source `model`
    (`not-permitted`); refused when a statement id's text differs from the approved words; accepted and
    realised with a fake family; recorded as `action-dispatched` with presenter `sibling`;
  - a test lays out every approved statement's sign words (wildfire and flood tables) with
    `TABLE_SIGN_TEXT` at each sibling's measured cell px and finds `overflow` false;
  - a script `change-my-mind-demo` exists and an activity e2e runs it on wildfire with `family=1`:
    the action completes and the record holds it;
  - existing fixtures unchanged (`HAZBOT_WRITE_FIXTURES=1`, then `git diff --exit-code -- fixtures/`).
  Completion note `docs/completion/021-T2.md`.
- [x] **T3: merge and verify** (orchestrator). Merged at `5e6395f`, then `20aff62`; on `20aff62`,
  2026-12-09: `tsc` exit 0 in `packages/contracts`, `stage`, `reporting`, `sim-host` and `apps/activity`;
  vitest contracts 54 passed, stage 354 passed, activity 4054 passed (23 skipped);
  `HAZBOT_WRITE_FIXTURES=1` then `git diff --exit-code -- fixtures/` exit 0; `table.spec.ts` 39 passed;
  through `tools/e2e/run-queue.sh cmm-t3`: `change-my-mind-demo` 2 passed, and the existing `family`,
  `family-actions`, `family-demo`, `family-c4`, `family-huddle`, `inspector-family` all passed;
  `statement-family` reported its one test skipped (the spec skips itself; not a pass) (`/tmp/hazbot-e2e/e2e-cmm-t3-summary.txt`). Not run: `family-c2`, `family-pages`,
  `family-pages-long` (their code paths are not touched). The simulation bundles
  (`apps/activity/public/sim`, git-ignored) were copied from the main checkout. Merge `change-my-mind-api` into `change-my-mind`; re-run
  T1's and T2's checks on the merged tree; add "How to demo the table" to `docs/sims/README.md`.
- [x] **T4: an independent look** (done at `0e492e2`, note `docs/completion/021-T4.md`, pictures
  `docs/completion/021-shots/t4/`; re-run by the orchestrator on `0e492e2`, 2026-12-09: `tsc` exit 0 in
  the four packages and the app; vitest contracts 54, stage 357, activity 4054 passed; fixtures diff
  exit 0; `table.spec.ts` 45 passed; `run-queue.sh cmm-t4v change-my-mind-demo` 2 passed). Original text:
  **an independent look** (Fable 5.2, fresh agent, given the code and the brief, not this
  session's opinions): watch the routine in the activity on wildfire and flood, list what reads badly,
  fix what is cheap, report the rest.

## Amendment 1 (the owner, 2026-12-09): the set-up alone, from on the stage

The owner: "there is a separate animation for setting the table up so a character can be triggered to do
so while already on the stage (characters should not need to enter the stage for the table-setup
animation to be able to trigger)." So the routine has two forms, chosen by the caller:

- **`walkOn`** (the brief's seven seconds): the walk on from the right (3.0 s), then the set-up (4.0 s).
  A sibling already on the stage walks from where it stands to the spot instead.
- **`inPlace`** (4.0 s): no walk. The sibling sets the table up where it stands: phases `table` at 0 s,
  `sign` at 2.5 s, done at 4.0 s. Its spot is its own foot point; if the set-up would not fit on the stage
  from there, it is moved the least distance that makes it fit, and the sibling sidesteps there (the
  `travel` clip) within the first 0.5 s of the table phase, while it turns to the front.

How it is expressed:
- Stage: `TableSetupOptions.entrance: "walkOn" | "inPlace"` (default `"walkOn"`); with `inPlace`,
  `centre` is ignored. `TableSetup.seconds` is the form's total (7.0 or 4.0) and `TableSetup.phases` its
  phase table; `TABLE_SETUP_SECONDS = 4.0` is exported. Poses stay pure functions of `t`.
- Action: `changeMyMind` gains a required parameter `entrance`, an enum `["walkOn", "inPlace"]` (the
  vocabulary has no optional parameters). `inPlace` for a sibling that is not on the stage is refused
  ("<sibling> is not on the stage"), as every on-stage family action is. `walkOn` is accepted from off
  or on the stage. The debug handle takes `{ entrance }` too, default `walkOn`.
- Rejected: a second action type for the in-place form (two actions with one meaning and one record
  shape); deciding the form silently from whether the sibling is on the stage (a script could not say
  which it meant, and an `inPlace` asked of an absent sibling would walk on instead of being refused).

Added metrics. **T1:** for `inPlace` on each character, phases begin at 0 and 2.5 s and the set-up is
done at 4.0 s of stage time, within 0.05 s; the character's foot point at the end is its starting foot
point within 2 px when the set-up fits from there; the board-right-of-body and inside-viewport checks
hold. **T2:** tests show `changeMyMind` with `entrance: "inPlace"` refused for a sibling off the stage
and realised for one on it; script `change-my-mind-demo` uses `walkOn`, and a second script
`change-my-mind-in-place` (familyEnter, then `changeMyMind` `inPlace`) exists and the same e2e file runs
it.

## Amendment 2 (the orchestrator's reading, 2026-12-09; APPROVED by the owner the same day): census tests

**The owner, asked whether the five count-and-list edits below are approved: "Approve the edits."**

The boundary "do not edit an existing test to pass" is read as: no assertion about what existing things
DO may change. Five existing test files hold a census of the vocabulary (how many action types, which
are word-bearing, which are the family's, which scripts are authored); adding an action makes each
census one larger, as plan 008's additions did. T2 changed exactly those lines and nothing else in
existing tests, reviewed by the orchestrator in `git diff ea5b960 20aff62`:
`packages/contracts/src/contracts.test.ts` (35 to 36 action types; the word-bearing list and type; the
family slice 10 to 11), `apps/activity/src/actions/validate.test.ts` (one example per action type),
`apps/activity/src/actions/dispatcher-family.test.ts` (ten family actions to eleven; `ALL` unchanged),
`apps/activity/src/claims/moves.test.ts` (35 to 36, 10 to 11),
`apps/activity/src/sims/wildfire-model/adapter.test.ts` (the authored scripts' list). Also at the merge:
T2's own new `table-sign-length.test.ts` pinned `TABLE_SIGN_TEXT` at T0's 12 x 4; T1 had raised it to
16 x 6 (so the chick's 160-character sign has margin), and the pin was updated to the merged value
(`20aff62`); all 300 layouts still fit.

## Amendment 3 (the owner, 2026-12-09, after watching the routine): it must read as a table

The owner: "Make this more obviously a table now -- maybe rotated 15 degrees or so clockwise, with the
tablecloth appearing more draped, and with the table legs apparent at the bottom." Seen dead-on by the
level front camera, the finished set-up was a flat white banner with red words. Given to unit T4 as its
first fix:
- the table (cloth and sign with it) is seen three-quarter: turned about 15 degrees (read as clockwise
  seen from above; T4 tries both directions and records the one kept), with whatever prop-only pitch or
  shear makes the top's surface show, since the camera is level and does not change;
- the cloth lies over the top, breaks over the front edge and an end, and hangs in folds with an uneven
  hem; CHANGE MY MIND stays on the front drop, dull red, legible, unmirrored;
- the hem stops well above the ground (about a third to a half of the table's height bare), so the
  folding legs and foot bars show below it.
The brief's other terms, the timing, the exported names and `table.spec.ts`'s existing assertions hold.
The owner, the same day: "It's okay to edit the test or spec if needed to conform to this request." So an
assertion of `table.spec.ts` or `table-routine.test.ts` that the new look conflicts with (for example the
cloth front at least 40 px tall, T1's metric) may be changed to the nearest check that still means
something for the new look; every such edit is listed, old and new, in `docs/completion/021-T4.md`. The
timing, board-right-of-body, inside-viewport, 14 px, pack, cancel and reduced-motion checks do not change,
and no test outside those two files is edited.

## Amendment 4 (2026-12-09): T4's outcome and what is left for the owner

- The owner also asked, during T4: "make the painted text a bit more brushed -- the ends of some letter
  descenders or the like should appear a bit paint-frayed." Built in `paintCloth` (letters brushed one by
  one, lower stroke ends frayed, seeded).
- Amendment 3 as built: 15 degrees clockwise seen from above plus a prop-only look-down
  (`VIEW_DROP` 0.42); 42% of the table's height bare below the hem; long tables turn less. Each is a
  constant at the top of `packages/stage/src/table-routine.ts`.
- One existing assertion was edited under the owner's permission (Amendment 3): in `table.spec.ts`,
  "T1b long sign", the table's on-screen length now allows for the turn
  (`r.width * cos(yaw) + 0.7 * sin(yaw)`, was `r.width`).
- T1's metric "the cloth's front at least 40 px tall" still passes unedited, but it measures the turned
  cloth's bounding rectangle; the drop itself is 28 px (chick), 34 (crocodile), 37 (rabbit). A new test
  asserts the drop at least 24 px and the legs at least 12 px below the hem.
- Also fixed by T4: a second `changeMyMind` packs the first table up (0.6 s) before the new one; an
  `inPlace` set-up stays inside the simulation frame.
- **Open, the owner's to decide** (T4's findings 5 to 8; nothing was decided):
  1. `walkOn` asked of a sibling already at its spot stands idle about 2 s of the 3 s walk; use the
     in-place form then? (Changes Amendment 1's wording.)
  2. Several tables, or a table beside standing siblings, overlap: one table at a time, or neighbours
     step aside?
  3. Where the table stands per simulation: centred, it covers the lower-left of flood's graph panel,
     and a right-hand sibling's in-place table covers most of wildfire's Graph tab; a per-simulation
     place (as `familyGround` is) would clear both.
  4. The view's numbers above, and whether the 40 px cloth metric is restated as the drop.
- Still not built: the table's sign cannot be picked. The walk slides (the house `travel` walk).

## Final re-run by the orchestrator (2026-12-09, on `53deaef`; only documents changed after `0e492e2`)

- `apps/activity`: `npx vitest run` on `table-sign-length`, `dispatcher-change-my-mind`,
  `language-change-my-mind`: 23 passed (every approved wildfire and flood statement fits every
  sibling's table sign at 14 px or more, `overflow` false; the four refusals; the recorded action).
- `tools/e2e/run-queue.sh cmm-final`: change-my-mind-demo 2 passed, family 3, family-actions 2,
  family-demo 1, family-c4 1, family-huddle 2, inspector-family 1; summary ends `DONE`.
- On `0e492e2`: `tsc` exit 0 in the four packages and the app; vitest contracts 54, stage 357,
  activity 4054; fixtures diff exit 0; `table.spec.ts` 45 passed.

## Browser runs (the owner, 2026-12-09: "browser queues have been a big slowdown")

Rules in `tools/e2e/README.md`; only one Playwright run may happen on the machine at a time.
- Hone in Node (tsc, vitest) and, for the look, in ONE long-lived browser on one warm dev server
  (scrub `t`, screenshot); never a `playwright test` run per iteration.
- A spec file is run once per final candidate. Activity specs go through
  `tools/e2e/run-queue.sh <label> <spec>` with the worktree's own `PORT`; before a stage spec, check
  `pgrep -f "bin/playwright test"` is empty.
- Full-stack and regression browser suites run once, at T3, after the merge, not per unit. T4 looks in
  one live browser and re-runs only `table.spec.ts` and the `change-my-mind-demo` e2e.
- A timeout under load is re-run alone before it is called a failure.

## Boundaries — do not

- Change `packages/stage/src/rig-contract.ts`, anything under `assets/`, or `docs/design/family/`.
- Change what any existing family action does, or loosen any existing test.
- Add a `gate` or `operate` action, or let a model put words on the table.
- Push, add a remote, deploy, or contact `concord-consortium` or any `concord.org` host.

**Bail out and report — do not decide:** an existing family e2e changes behaviour; the set-up cannot fit
a 1280 x 800 page with an approved statement at 14 px; anything would cost money beyond session usage.

An honest failure is a written reason with evidence in the unit's completion note, never a loosened metric.
