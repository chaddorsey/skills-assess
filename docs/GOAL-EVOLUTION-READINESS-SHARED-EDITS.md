# GOAL — S0 → S1 → S2 → S3 → S4 → S5 → S6 (seven units)

Give Evolution Readiness's saved card its own title, its film a minutes-and-seconds clock, and its statement card choices that refresh after a Reset, through three optional hooks in shared code, then merge into `main`.

**Repo** `/Users/chaddorsey/Dropbox/dev/hazbot`; work in a new worktree `/Users/chaddorsey/.hazbot-worktrees/evo-shared-edits`, branch `evolution-readiness-shared-edits` from `main`, no remote. Venue: this machine.

**Read before starting:** `docs/plans/2026-12-10-026-feat-evolution-readiness-card-title-film-time-and-picker-plan.md`, "Start here". The plan governs; where this statement and it differ, the plan wins.

**Discipline:** Each unit writes `docs/completion/026-<unit>.md` with commands and output, then ticks its box in the plan. Re-run a subagent's tests before ticking. Commit by path on the branch; the only commit made in `/Users/chaddorsey/Dropbox/dev/hazbot` is S6's merge. A needed decision is a best guess in plan section 4, never a question to the owner. Playwright only through `PORT=5392 tools/e2e/run-queue.sh`; S3 and S4 await their queue run. Gates N and F are written out in plan 025's file, as the plan says.

**Completion metrics** (every unit: gates N and F exit 0):
- S0: `026-S0.md` records `main`'s commit, the replay sha1, flood H2, and what the Lab's film reads today.
- S1: a test in `sims/evolution-readiness/run-record.test.ts` asserts through `cardModel` that a moment stopped at tick 55 is titled "Run 1, stopped at 0:03 [draft]" with `drafts=1` and "Moment in run 1" without, and that a member with no `title` gives "Moment in run 1"; `features/saved-runs*.test.ts` pass UNEDITED.
- S2: row `W16-film-time` is in `scaffold-wording-evo.json` with status `approved`; `pedagogy-scaffold-wording --check` exits 0; a test asserts `erRunRecord.positionWords(0.2, 0.545)` is "0:12 of 0:33" with and without `drafts=1`; the tests of `features/replay.ts` pass UNEDITED.
- S3: a unit test poses a card with an open stop point, appends `ModelReset`, and asserts no `point:` choice remains; flood's and the Lab's statement tests pass UNEDITED; queue summary line for `ec-statements` says `exit=0`.
- S4: queue summary line for `ec-evidence` says `exit=0`, with the three assertions of plan unit S4 added to its a10p1 test.
- S5: replay sha1 and flood H2 equal S0's; `026-FINAL.md` lists every tick, every guess and what was not verified; `docs/sims/README.md` has "State after plan 026".
- S6: `git merge-base --is-ancestor evolution-readiness-shared-edits main` exits 0; `git diff --stat main evolution-readiness-shared-edits` prints nothing; gates N and F at 0 on that tree.

**Boundaries — do not:**
- Push, add a remote, or merge into `main` before S6.
- Edit shared code beyond plan section 5, or the layout of `features/replay.ts` or `features/saved-runs.ts`.
- Name Evolution Readiness, or any simulation's event names, in shared code.
- Change wildfire's, flood's or the Lab's records, hooks, statements, tables, fixtures or tests.
- Mark any wording approved other than `W16-film-time` (the owner's approval of 2026-12-10 covers that row only); show any other wording of this curriculum without `drafts=1`.

**Bail out and report — do not decide:**
- A shared-code edit that plan section 5 does not name is needed.
- A test of flood, wildfire or the Lab must be edited to pass.
- The wording store cannot hold `W16-film-time` as approved without something only the owner can supply.
- The replay sha1, flood H2 or another simulation's fixtures move and a revert does not restore them.
- `run-queue.sh` gives up waiting (its own 4-hour limit) on an awaited run.
- At S6 the `main` checkout is not clean or not on `main`, or the merged tree fails a gate or a pin after one fix.
- Anything costs money.

An honest failure is a written reason with evidence, never a loosened metric.
