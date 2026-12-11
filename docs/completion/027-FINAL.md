# Plan 027 — final note (2026-12-10)

Plan: `docs/plans/2026-12-10-027-fix-evolution-readiness-replay-after-reset-plan.md`. Worktree
`/Users/chaddorsey/.hazbot-worktrees/evo-after-reset`, branch `evolution-readiness-after-reset`, made from `main` at
`22c8193e`. No remote. **Nothing was pushed and nothing was merged: the merge into `main` is the owner's word.** No
commit was made in `/Users/chaddorsey/Dropbox/dev/hazbot`.

**Superseded by plan 028 M27 (2026-12-11), on the owner's word ("Mark it as replaying exactly, yes."): the message-box fix `ae7d94b2` was measured on all 24 models, every one is 20 of 20, `field-three-plants-breed-true` is now `exact` and no model is `none` after a Reset (`docs/completion/028-M27.md`). The text below is as written at the close.**

Result in one line: after a Reset, 23 of the 24 Evolution Readiness models replay exactly on 20 of 20 measured runs;
`field-three-plants-breed-true` is 19 of 20 and is marked `none`, with a named cause that needs an owner's decision.

## Every tick

| Unit | Note | Commit(s) | What the tick rests on |
|---|---|---|---|
| AR0 | `docs/completion/027-AR0.md` | `eb37c2d4` | `main` at `22c8193e`; replay sha1 `63b903c0bc9c6e8f52d9b4518267c2f6a187923a`; flood H2 `cdd032f38a140ade9ff38dda8ef67aef774323b3`; unchanged `er-replay`: `exit=0 … commit=22c8193e … 29 passed (7.1m)` |
| AR1 | `027-AR1.md` | `781a9611`, `dd206252` | `er-replay-after-reset exit=0 … dur=5587s commit=781a9611 … 24 passed (1.6h)`; `fixtures/evolution-readiness/after-reset-matrix.json` with 24 ids. Before any fix: 15 ids at 20 of 20, nine below |
| AR2 | `027-AR2.md` | `4d532a73` | `shell/graph-diff.test.ts` (6 tests) passes; the note names the differing state with both values for each of the nine ids |
| AR3 | `027-AR3.md` | `5ddc4a52`, `7cc0af74` | each fix has unit tests that fail on the old code (5 failed) and pass on the new; `shell/record.test.ts`, `shell/replay.test.ts`, `shell/replay-matrix.test.ts` pass; plan 025's fixture records still load |
| AR4 | `027-AR4.md` | `b9709968`, `d6cbd23d` | `er-replay-after-reset exit=0 … commit=7cc0af74 … 24 passed (1.6h)`; `er-replay exit=0 … 1 skipped; 28 passed (7.0m)`; `er-replay-checkpoints exit=0 … 24 passed (11.8m)`; `replay` exact on all 24; `incarnations.json` rewritten; `shell/after-reset-matrix.test.ts` |
| AR5 | `027-AR5.md` | `0711bae3` | `ec-evidence exit=0 … commit=d6cbd23d … 3 passed (44.3s)` |
| AR6 | this file | the commit that adds this file | gates `GATES fail=0`; pins equal AR0's (below); `docs/sims/README.md` has "State after plan 027" |

Gates N and F (`bash /private/tmp/claude-502/s/879038597764/scratchpad/ar-gates.sh`: tsc and vitest of
`packages/contracts`, `packages/reporting`, `packages/sim-host`, `packages/stage`, `apps/activity`; `test:scripts`;
`check-no-notify`; the eight pedagogy checks; fixtures written and `git diff` of fixtures clean) printed
`GATES fail=0` at the end of AR0, AR1, AR2, AR3, AR4, AR5 and at this close (run at `d6cbd23d`, after the AR5 browser
run). The scratch script is not in the repository; its lines are listed in `027-AR0.md`.

## Pins at the close

`bash /private/tmp/claude-502/s/879038597764/scratchpad/ar-pins.sh` at `d6cbd23d`:

```
replay exit=0
replay sha1 63b903c0bc9c6e8f52d9b4518267c2f6a187923a
h2 test exit=0
flood H2 cdd032f38a140ade9ff38dda8ef67aef774323b3
```

Both equal AR0's. `patches/evolution-readiness/` holds five patches; `vendor.js` is unpatched; no shared code was
edited; no file of wildfire, flood or the Lab was changed.

## The causes and the fixes

1. **The library's cached Gaussian draw** (`grass-rabbits-variation`, `dam-plants-rabbits`,
   `dam-plants-rabbits-reverse`, `super-model-foxes-open`). `ExtMath.randomGaussianJava` makes two draws and keeps
   the second (`_nextNextGaussian`, `_haveNextNextGaussian`). A Reset does not clear it, so the episode after a
   Reset starts with a cached value a fresh replay page does not have. In AR2 the flag separated exact runs from
   failing ones on 40 of 40 runs. Fix: the recorder writes the cached value as `start.gaussian` when there is one;
   the replayer puts it back before its Reset and refuses the record if the page cannot; the host reader
   (`packages/sim-host/src/sims/evolution-readiness/run-hook.ts`) keeps the field.
2. **The info popup left open across a Reset** (`five-water-three-plants`, `field-one-plant-one-sunlight`,
   `field-one-plant-variation`, `field-water-one-plant-variation`). The popup (`env.infoPopup`, a `div.bubble`
   in `#environment` with its own canvas) survived the Reset; a press on its canvas was recorded as a field press at
   the wrong place, and its presence shifted `nth-child` selectors. Fix (the owner's D7): the shell closes and
   removes the popup at every `environment-reset`, on recording and replay pages alike; and a press on a canvas
   inside `.bubble` is no longer taken for a field press. This is the one thing a student sees differently: the info
   popup closes when Reset is pressed.
3. **A model message box left open across a Reset** (`field-three-plants-breed-true`, 1 run of 20). Not fixed; see
   "Remaining none".

## Both matrices and the manifest at the close

`fixtures/evolution-readiness/after-reset-matrix.json` (format `er-after-reset-matrix/1`, seed 7, 20 runs per id,
written by `apps/activity/e2e/er-replay-after-reset.spec.ts` with `HAZBOT_ER_AR_WRITE=1`) and
`fixtures/evolution-readiness/replay-matrix.json` (format `er-replay-matrix/1`, written by `er-replay.spec.ts` and
`er-replay-checkpoints.spec.ts`), with `apps/activity/src/sims/evolution-readiness/incarnations.json`:

| id | after-reset-matrix.json exact | replay-matrix.json replay / rewind / afterReset / checkpoints | incarnations.json replay / replayAfterReset |
|---|---|---|---|
| `five-sunlight-one-plant` | 20 of 20 | exact / exact / exact / true | exact / exact |
| `five-sunlight-three-plants` | 20 of 20 | exact / exact / exact / true | exact / exact |
| `five-sunlight-three-plants-graph` | 20 of 20 | exact / exact / exact / true | exact / exact |
| `five-water-three-plants` | 20 of 20 | exact / exact / exact / false | exact / exact |
| `field-three-plants-breed-true` | 19 of 20 at close; 20 of 20 after M27 | exact / exact / exact / false | exact / none at close; exact after M27 |
| `three-sunlight` | 20 of 20 | exact / exact / exact / true | exact / exact |
| `field-one-plant-one-sunlight` | 20 of 20 | exact / exact / exact / true | exact / exact |
| `field-one-plant-variation` | 20 of 20 | exact / exact / exact / true | exact / exact |
| `field-water-one-plant-variation` | 20 of 20 | exact / exact / exact / true | exact / exact |
| `rabbit-controllable` | 20 of 20 | exact / exact / exact / true | exact / exact |
| `rabbit-controllable-multi` | 20 of 20 | exact / exact / exact / true | exact / exact |
| `hawk-controllable` | 20 of 20 | exact / exact / exact / true | exact / exact |
| `hawk-rabbit-evolution` | 20 of 20 | exact / exact / exact / true | exact / exact |
| `mountain-sunlight-variation` | 20 of 20 | exact / exact / exact / true | exact / exact |
| `mountain-sunlight-variation-chart` | 20 of 20 | exact / exact / exact / true | exact / exact |
| `grass-variation` | 20 of 20 | exact / exact / exact / true | exact / exact |
| `grass-rabbits-variation` | 20 of 20 | exact / exact / exact / true | exact / exact |
| `dam-plants-rabbits` | 20 of 20 | exact / exact / exact / true | exact / exact |
| `dam-plants-rabbits-reverse` | 20 of 20 | exact / exact / exact / true | exact / exact |
| `super-model-foxes-open` | 20 of 20 | exact / exact / exact / true | exact / exact |
| `super-model-no-foxes` | 20 of 20 | exact / exact / exact / true | exact / exact |
| `dam-plants` | 20 of 20 | exact / exact / exact / true | exact / exact |
| `hawk-rabbit-snow` | 20 of 20 | exact / exact / exact / true | exact / exact |
| `hawk-rabbit-brown` | 20 of 20 | exact / exact / exact / true | exact / exact |

Before the fixes (AR1) the after-Reset counts were: `five-water-three-plants` 0, `field-one-plant-one-sunlight` 0,
`field-one-plant-variation` 0, `field-water-one-plant-variation` 0, `super-model-foxes-open` 5,
`dam-plants-rabbits-reverse` 8, `grass-rabbits-variation` 9, `dam-plants-rabbits` 12,
`field-three-plants-breed-true` 19; the other fifteen 20.

## Remaining `none`

**`field-three-plants-breed-true`: `replayAfterReset: "none"`, 19 of 20.**

- Failing run (the same one before and after the fixes): run 2, Reset pressed while running at tick 74. Difference:
  `input at tick 0 (mousedown): its target [id="environment"] > div:nth-child(1) > div:nth-child(4) > div:nth-child(6) is not on the page`.
- Cause: the model opened a message box (`helpers.showMessage`, a `div.message-box`) before the Reset. The library
  removes the box only at its own Ok button or when the next box opens, so it stays on the page after the Reset and
  the recorded press lands on it. A fresh replay page has no such box.
- What was tried: no fix was written. Removing the box at a Reset changes what a student sees beyond the info popup
  closing, which the plan makes a bail-out, not a decision for the work. Rebuilding the box on the replay page from
  a recorded flag was rejected in `027-AR3.md` (it would re-create model-made DOM by hand, the thing plan 025's
  checkpoints already could not do for this model).
- Effect: a moment saved on page a2p1 in an episode that began at a Reset is `reproducible: false` with the reason
  "this model's runs do not replay exactly after a reset" and offers no Replay (asserted in `ec-evidence.spec.ts`,
  test 3). Episodes from load replay exactly.

**For the owner to decide:** should the shell also remove an open model message box at a Reset (as it now does the
info popup)? If yes, this model is expected to reach 20 of 20, to be confirmed by re-running
`er-replay-after-reset`; that expectation is not measured.

No id is `none` in `replay` or `replayRewind`. `replayCheckpoints` is false on `five-water-three-plants` and
`field-three-plants-breed-true`, unchanged from plan 025 and outside this plan.

## Guesses made (decisions taken without asking)

- **`start.gaussian` is not in the state hash.** Adding it would change every hash and break the records saved
  under plan 025. The record format stays `er-record/1`; a record without `gaussian` loads as before. The hash was
  neither weakened nor narrowed: it is unchanged.
- **The popup is removed, not only hidden**, so that `#environment` has the children a fresh page has
  (`027-AR3.md` gives the reasoning).
- **The Reset schedule of the measurement**: tick 60+7k for k = 0..19, while running on even k and after Stop on odd
  k, seed 7. Other schedules were not measured.
- **`super-model-no-foxes` is marked `exact`.** Plan 025 had it `none` on a single run (first differing hash at tick
  10). Under plan 027 it measured 20 of 20 both before and after the fixes, so no failing run of it was diagnosed.
  Its plan 025 failure is read as the cached Gaussian draw (the model draws Gaussians as the four of cause 1 do).
  That reading is a guess; the mark follows the rule, which is the count.
- **AR5's cases**: the reproducible-after-Reset case is on a10p1; the not-reproducible case moved to a2p1.
- **A diagnostic run failed and was not repeated**: `ar2-diff` ended `exit=1` with `RangeError: Invalid string
  length` on the two `dam-plants-rabbits` models (the diagnostic's own description of about 40,000 objects). It is
  not one of the plan's metric runs; the files written before the error were enough to name the cause, and AR4's
  counts confirmed the fix.

## Not verified

- More than 20 runs per model; seeds other than 7; Reset ticks outside 60 to 193.
- Engines other than Chromium; touch input.
- The product path (save, card, film) after a Reset on the six newly exact ids other than `super-model-no-foxes`.
- Whether removing the message box would bring `field-three-plants-breed-true` to 20 of 20.
- That `super-model-no-foxes`'s plan 025 failure had the cause guessed above.
- A record made by this branch loaded by code from before it: an older replayer ignores `start.gaussian` and would
  replay such a record inexactly where the draw matters. Records saved under plan 025 load and replay on this branch.
- No student-facing wording was added or approved; draft content is shown only with `drafts=1`.

## `main` moved while this plan ran

At the close, `main` in `/Users/chaddorsey/Dropbox/dev/hazbot` is at `0576e4bc` (the merge of
`evolution-readiness-shared-edits`, plan 026), not at `22c8193e` where this branch was made. That merge was not made
by this plan's work. Nothing here was measured against `0576e4bc`: the merge of `evolution-readiness-after-reset` into
`main` has not been tried, conflicts were not checked, and the gates and browser runs above are of this branch alone.

## Owner's answer (2026-12-10, after the close) and the state it leaves

The owner answered the question under "Remaining `none`": **yes, the shell also removes an open model message box
at a Reset**, and the branch may be merged into `main`. (The same two answers are rows `D-027-message-box` and
`D-merge-027` of plan 028, `docs/completion/028-OWNER-ANSWERS-2026-12-10.md` in `/Users/chaddorsey/Dropbox/dev/hazbot`.)

**Done, commit `ae7d94b2`:** `apps/activity/src/sims/evolution-readiness/shell/record.js` gained
`closeMessageBoxes(doc)` (removes every `.message-box`; the box's Ok callback is not called, because in some models
it restarts the run) and `watchReset` calls it at every `environment-reset`, on recording and replay pages alike.
`shell/record.test.ts` has two new tests and one changed assertion; with the old `record.js` those three fail
(`Tests 3 failed | 13 passed (16)`), with the new one the shell's tests pass (`Test Files 14 passed, Tests 257 passed`).
No model shows a message from its own Reset listener (checked in the built `models/*.js`), so nothing a Reset itself
shows is removed. The sim bundle was rebuilt (`npm run build:sim -- evolution-readiness`).

**Not done, and not to be assumed:**

- **No browser run has measured `ae7d94b2`.** `fixtures/evolution-readiness/after-reset-matrix.json` still holds
  AR4's counts (measured at `7cc0af74`), and `incarnations.json` still has `field-three-plants-breed-true` at
  `replayAfterReset: "none"` (19 of 20). It must stay `none` until a 20-run measurement says 20 of 20. Because the
  change touches every model that shows a message box (18 of the 24 built models call `showMessage`), the honest
  re-measurement is all 24: `HAZBOT_ER_AR_WRITE=1 PORT=5392 tools/e2e/run-queue.sh <label> er-replay-after-reset`,
  then `er-replay` (with `HAZBOT_ER_REPLAY_WRITE=1`) and `er-replay-checkpoints`.
- If that model reaches 20 of 20, no id is `none` after a Reset, and test 3 of `apps/activity/e2e/ec-evidence.spec.ts`
  (a2p1: "after a Reset the save is not reproducible") must change to expect `reproducible: true`; the
  not-reproducible path then has no model in the browser and stays covered by `run-record.test.ts`.
- The gates and the pins were not re-run at `ae7d94b2`.
- The merge into `main` was not made by plan 027's session. Commit `7d5e4272` ("merge: main into
  evolution-readiness-after-reset (plan 028 M27)") was made in this worktree by plan 028's unit M27, which owns the
  merge and the queue run for this fix; `ae7d94b2` was committed on top of it by plan 027's session ten minutes later,
  before that session saw M27 was at work here. Plan 027's session stopped at that point so that two sessions do not
  measure and write the same fixtures at once.


## Watch (plan 028 M27, 2026-12-11)

Owner's word (2026-12-11, about 09:25 EST, in chat): "Mark it as replaying exactly, yes." (field-three-plants-breed-true after a Reset.)
Known one-off to watch: five-water-three-plants showed `afterReset: "none"` once in 82 samples (er-replay run `m27-rerun-b`, tick 30, recorded digest 3040236894 vs replayed 3426274197, load 8.6); 81 other samples were exact. It stays `exact`; see docs/completion/028-M27.md.
