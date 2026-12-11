# Plan 026 — final note: the saved card's title, the film's clock, the statement card's stale choices

Plan: `docs/plans/2026-12-10-026-feat-evolution-readiness-card-title-film-time-and-picker-plan.md` (it governs).
Goal statement: `docs/GOAL-EVOLUTION-READINESS-SHARED-EDITS.md`. Worktree
`/Users/chaddorsey/.hazbot-worktrees/evo-shared-edits`, branch `evolution-readiness-shared-edits`, made from `main` at
`22c8193efb0f1bc40b8cd887f6bdcc68dc324707`. Written 2026-12-10 by the orchestrator (Fable 5.2), who wrote the code and
ran every command in these notes; no subagent was used. Nothing is pushed and no remote exists.

## What a student sees now

- A run saved while paused is titled "Run 1, stopped at 0:03" on its card, the same words the statement card uses for
  that stop (it was "Moment in run 1"). Draft wording: shown with `drafts=1`, marked `[draft]`.
- The film of a saved run reads "0:03 of 0:03", minutes and seconds (it was "Hour 0 of 0"). Approved wording: shown on
  every page.
- If a statement card is open offering "Run 1, stopped at …" and the student presses Reset, that choice goes away (it
  stayed, and picking it cited nothing).

Wildfire, flood and the Lab are unchanged: each edit to shared code is an optional hook their members do not supply,
or (the statement card) a redraw that happens only when the card's choices actually changed.

## Every unit's tick

| Unit | Result | Commit | Note | Evidence |
|---|---|---|---|---|
| S0 | Base and pins; the Lab's film reads whole hours ("Hour 11 of …" after one tick) and is not touched | `5b4e119e` | `026-S0.md` | Gates 21 lines `exit=0`; replay sha1 `63b903c0…`, flood H2 `cdd032f3…` |
| S1 | `SimRunCard.title?`; `erCardTitle` | `28c77d8a` | `026-S1.md` | `run-record.test.ts` through `cardModel`; the five `features/saved-runs*.test.ts` unedited and passing |
| S2 | `SimRunRecord.positionWords?`; `erPositionWords`; row `W16-film-time` approved | `28c77d8a` (built, row a draft), `5c31ac5c` (approved) | `026-S2.md` | `run-record.test.ts`; `pedagogy-scaffold-wording --check` exit 0; `features/replay*.test.ts` unedited and passing |
| S3 | The statement card's subscriber redraws on any student event that changed the choices | `28c77d8a` | `026-S3.md` | `features/statement-stale-choices.test.ts` (fails on the old file: `expected [ 'point:5' ] to deeply equal []`); `ec-statements exit=0` |
| S4 | Three assertions in `ec-evidence.spec.ts`'s a10p1 test | `28c77d8a`, `5c31ac5c` | `026-S4.md` | `ec-evidence exit=0`, 3 passed (the final run is below) |
| S5 | This note; "State after plan 026" in `docs/sims/README.md` | the commit that holds this note | this note | below |
| S6 | The merge into `main` | the merge commit in `/Users/chaddorsey/Dropbox/dev/hazbot` | this note | below |

## The final browser run (the committed tree, row approved)

```
ec-evidence exit=0 start=09:34 waited=4448s dur=64s commit=5c31ac5c renderer=default warm=0 workers=1 load=6.10 -> 13.13 ::   3 passed (1.1m);
```

It waited 4448 s (74 minutes) in the queue behind another session's `er-replay-after-reset` run (plan 027), inside
`run-queue.sh`'s 4-hour limit. From its log: the statement card's choice and the shelf card's title are both "Run 1,
stopped at 0:03 [draft]"; the film's position is "0:03 of 0:03" (no draft mark); the open card's run choices after the
Reset are `["","1","2"]` (no `point:` value). `ec-statements exit=0 … 1 passed (24.7s)` (`026-S3.md`; nothing it
reads changed after that run).

## Gates N and F and the pins, on the final tree (S5; and S6's merged tree, which is the same tree)

`git rev-parse main` and `git merge-base main evolution-readiness-shared-edits` both print
`22c8193efb0f1bc40b8cd887f6bdcc68dc324707`, and `git merge main` in the worktree printed `Already up to date.`: `main`
has not moved since S0, so the tree merged with `main` is the branch's own tree. Run on `5c31ac5c` plus this note and
the README section (documents only):

```
[tsc packages/contracts] exit=0
[tsc packages/reporting] exit=0
[tsc packages/sim-host] exit=0
[tsc packages/stage] exit=0
[tsc apps/activity] exit=0
[vitest packages/contracts] exit=0
[vitest packages/reporting] exit=0
[vitest packages/sim-host] exit=0
[vitest apps/activity] exit=0
[test:scripts] exit=0
[check-no-notify] exit=0
[pedagogy-check] exit=0
[pedagogy-surface --check] exit=0
[pedagogy-scaffold-wording --check] exit=0
[pedagogy-glosses --check] exit=0
[pedagogy-situations --check] exit=0
[pedagogy-affordances --check] exit=0
[pedagogy-dependencies --check] exit=0
[pedagogy-questions --check] exit=0
[F: write fixtures] exit=0
[F: git diff fixtures] exit=0
GATES fail=0
replay exit=0
replay sha1 63b903c0bc9c6e8f52d9b4518267c2f6a187923a
h2 test exit=0
flood H2 cdd032f38a140ade9ff38dda8ef67aef774323b3
```

Both pins equal `026-S0.md`. The gates are run once more on the commit that holds this note, immediately before the
merge; that run is reported in the session, since it cannot be written into the tree it measures.

`git -C /Users/chaddorsey/Dropbox/dev/hazbot status --short` printed nothing and that checkout is on `main`. The
merge: `git -C /Users/chaddorsey/Dropbox/dev/hazbot merge --no-ff evolution-readiness-shared-edits`. To check after:
`git merge-base --is-ancestor evolution-readiness-shared-edits main` exits 0 and
`git diff --stat main evolution-readiness-shared-edits` prints nothing.

## Where the work departed from the goal statement, and why (read this before trusting a tick)

1. **Two example figures in the plan and the goal statement were wrong** (`026-S0.md`). The statement says a moment
   stopped at tick 55 is titled "… 0:03" and `positionWords(0.2, 0.545)` is "0:12 of 0:33". By the rule the plan fixes
   (the statement card's: whole seconds rounded down) tick 55 is 2997.5 ms, "0:02", and 0.545 minutes is 32.7 s,
   "0:32". The tests assert the rule on those inputs and the quoted strings on tick 56 and 0.55 minutes. The
   alternative, rounding to the nearest second so the examples come out, was rejected: the shelf card and the
   statement card would name different times for one stop. So S1's and S2's metrics are met in their intent and not
   in their literal figures.
2. **S2 bailed out once** (`026-S2.md`). This curriculum's guards (plan 023 D3) refused any approved row; the
   orchestrator's attempt to change them was refused by the session's permission system; the owner was asked and
   answered "a; yes". The guard change is in plan section 5 as an addition.
3. **One file beyond the four the owner was asked about** was edited: `scripts/pedagogy-check.test.mjs` gained four
   assertions on the function the owner allowed to change (none edited).
4. **S3 is narrower than plan D6 allowed**: the redraw applies to cards mounted with an `unfinishedRun` option, as the
   branch it replaced did.

## Named edits to shared code, as made (plan section 5)

`apps/activity/src/evidence/run-record.ts` (+9 lines: two optional members), `apps/activity/src/features/saved-runs.ts`
(`cardModel`'s two title lines and a helper), `apps/activity/src/features/replay.ts` (the position line),
`apps/activity/src/features/statement.ts` (the subscriber's last branch; `CUTS` removed), and, added by the owner's
answer, `scripts/pedagogy-scaffold-wording.mjs` (`evoOwnerApproval`, `checkEvoTable`) and `scripts/pedagogy-check.mjs`
(E1) with their tests. `packages/sim-host/src/bridge/index.ts` needed no edit. No layout change to `features/replay.ts`
or `features/saved-runs.ts`. No simulation's name or event name was added to shared code.

## Best guesses (plan section 4)

| # | Guess | Outcome |
|---|---|---|
| G1 | The film's words are "{time} of {total}" | No longer a guess: the owner approved it (removed from the plan's table when the plan was accepted) |
| G2 | A save of kind `run` is titled by `W16-title-run` ("Run {n}") | Built; draft; unit-tested (`erCardTitle` kind `run` gives "Run 2 [draft]"); not seen in the browser, since these models' runs are saved while paused |
| G3 | Computing the choices on every student event while a card is open is cheap enough | Built; not measured on a long flood run (below) |

## Not verified

- G3's cost on a long flood run with a card open. No flood browser run was made for this plan; flood's unit tests pass
  unedited.
- A card titled for kind `run` in the browser (G2).
- The film's clock on a run longer than a minute in the browser (the unit test covers "1:30 of 10:00").
- Wildfire's, flood's and the Lab's shelves and films in a browser after these edits. Their unit tests pass unedited
  and their members supply neither hook; no browser spec of theirs was run in this plan.
- Whether `momentState` (plan 025) should now be declared on `SimRunRecord` instead of the intersection type on
  `erRunRecord` (plan section 8 left it out of scope; not done).

## For the owner

- Every other row of this curriculum's wording is still a draft, including the three title rows this plan put to
  use. The way to approve one is now fixed: a sheet under `docs/completion/` that records the owner's words and names
  the row as "row <id>:", and the row's `approvedBy` pointing at it.
- Plan 027 (replay after a Reset) also edits `apps/activity/e2e/ec-evidence.spec.ts` and adds a section to
  `docs/sims/README.md`; its branch will need `main` merged into it after this plan's merge. Its a10p1 expectations
  must keep this plan's three assertions.
