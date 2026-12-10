# Plan 026 — Evolution Readiness: the saved card's title, the film's clock, and the statement card's stale choices

**Status: accepted by the owner on 2026-12-10 ("commit both plans and write /goal statements for them … approve the
wording"). **Execution, 2026-12-10: see the ticks in section 6 and `docs/completion/026-FINAL.md`; S2 bailed out once and the
owner answered (`docs/completion/026-S2.md`).** The goal statement is `docs/GOAL-EVOLUTION-READINESS-SHARED-EDITS.md`.** Written by the session that executed plan 025,
from that plan's notes and the code on `main` at `d47e8552` (the merge of plan 025). Every claim below names the file
it was read from; line numbers are those of `d47e8552` and will drift.

This plan makes three small edits to code that wildfire, flood and the Lab share. Plan 025 could not make them because
its section 6 did not name them (`docs/completion/025-RP6.md`, "Two things this unit could not do without shared
code"; `docs/completion/025-RP7.md`, "Known and not fixed"). Each edit is an optional hook that only Evolution
Readiness uses, so the other three simulations behave as before.

## Start here (reading order for an agent with no history)

1. This file, whole.
2. `docs/completion/025-FINAL.md`: what plan 025 built, its pins, its "Not verified" list.
3. `docs/completion/025-RP6.md`, `025-RP7.md`, `025-RP8.md`: the three gaps in their own words.
4. The plan 025 file, section "Setting up the worktree, and the gates written out": gates N and F and the two pin
   commands are used here unchanged. `docs/plans/2026-12-10-025-feat-evolution-readiness-replay-and-saved-runs-plan.md`.
5. The code named in section 1.

Work in a new worktree `/Users/chaddorsey/.hazbot-worktrees/evo-shared-edits`, branch `evolution-readiness-shared-edits`
from `main`. No remote exists; nothing is pushed. Playwright runs only through
`PORT=5392 tools/e2e/run-queue.sh <label> <spec>`; its result is the line in `/tmp/hazbot-e2e/e2e-<label>-summary.txt`.
After any change under `apps/activity/src/sims/evolution-readiness/shell/`, run
`npm run build:sim -- evolution-readiness` (this plan expects none). In a new worktree, `mkdir -p
apps/activity/public/sim` before the first build.

## 1. What is known

### 1.1 The card's title

- `apps/activity/src/features/saved-runs.ts` line 186–188: `runTitle(n)` gives "Run {n}", `momentTitle(runText)`
  gives "Moment in run {n}". `cardModel` (line 278) uses them directly (lines 290 and 303). The simulation's member
  (`SimRunCard`, `apps/activity/src/evidence/run-record.ts` line 91) has `setup` and `outcome` and no title hook.
- In Evolution Readiness a student's only way to save a run is to pause and save, which the store calls a `moment`
  (plan 025 K3, K4, BG1). "Moment in run 1" misleads there. Plan 025's best guess BG1: title a paused save "Run {n},
  stopped at {time}".
- Draft wording rows exist and nothing on the shelf reads them: `W16-title-stopped` ("Run {n}, stopped at {time}"),
  `W16-stopped-no-time`, `W16-title-run`, in `docs/pedagogy/store/authored/scaffold-wording-evo.json`. The statement
  card already uses `W16-title-stopped` and `W16-stopped-no-time` for its stop-point choice
  (`apps/activity/src/curricula/evolution-readiness/index.ts`, `statementAcceptsStopPoint`), with the time as `m:ss`
  from the stop's tick at 54.5 ms a tick (plan 025 K13).
- Seen in the browser (`docs/completion/025-RP8.md`): the statement card's choice reads "Run 1, stopped at 0:03
  [draft]" while the shelf card for the same stop reads "Moment in run 1". The two should read alike.

### 1.2 The film's clock

- `apps/activity/src/features/replay.ts` line 112: `positionWords(hour, ofHours)` gives "Hour {h} of {H}"; line 332
  `hourOf(minutes) = floor(minutes / 60)`; line 565 draws it from `c.times`, which is `member.tickMinutes(record)`
  (line 808).
- `erRunRecord.tickMinutes` (`apps/activity/src/sims/evolution-readiness/run-record.ts`) gives `i × 54.5 / 60000`
  minutes for tick `i`. A run of 600 ticks is 0.545 minutes, so the film reads "Hour 0 of 0" from its first tick to
  its last. Flood and wildfire model hours; the Lab's readings were not checked in this session (check in S0).

### 1.3 The statement card's stale choices

- `apps/activity/src/features/statement.ts`, the record subscriber near line 1048: an open card is redrawn on a
  `saved` or `unsaved` entry, on an event of a companion's frame, on `SimulationStarted` (discard), on
  `SimulationEnded`, and on a name in `CUTS` when `options.unfinishedRun` is set. Evolution Readiness logs
  `ModelStarted`, `ModelStopped`, `ModelReset` (contracts `ER_EVENTS`), none of which is among them.
- Effect (`docs/completion/025-RP7.md`): the student pauses, a card is posed offering "Run 1, stopped at 0:03", the
  student presses Reset; the choice stays drawn, and picking it cites nothing, because the run is no longer open as
  far as that stop. The redraw already has the right guard elsewhere in the same subscriber: compare
  `choicesFor(...).map(choiceValue).join("\n")` with `shownChoices` and call `live.update()` only on a difference.

## 2. Decided

| # | Decision | Reason |
|---|---|---|
| D1 | Each edit is an optional member or option that a simulation supplies; shared code never names Evolution Readiness or tests a simulation key | The pattern plan 025 used for `stopPointOf` and `momentStateOf`; it keeps the other simulations' behaviour provably unchanged (a member without the hook takes the old path) |
| D2 | Card title: `SimRunCard` gains optional `title?(info: { n: number \| null; kind: "run" \| "moment"; stopData: unknown }): string \| null`. `cardModel` uses its answer when it is a non-empty string, else the present `runTitle` / `momentTitle` | Null lets the member decline (a draft row without `drafts=1` must show nothing of this curriculum's wording, so the shared title stands) |
| D3 | Evolution Readiness's `title` returns `W16-title-stopped` with `{n}` and `{time}` (m:ss from `stopData.tick × 54.5 ms`) for a moment; `W16-stopped-no-time` when the stop entry has no `tick`; `W16-title-run` for kind `run`; null without `drafts=1` or when `n` is null | The same rows and the same time rule the statement card uses, so the two labels cannot differ |
| D4 | Film clock: `SimRunRecord` gains optional `positionWords?(minutesAt: number, minutesLast: number): string \| null`; `features/replay.ts` uses its answer when non-empty, else `positionWords(hourOf(..), hourOf(..))` as now | One call site (line 565); the scrubber's `aria-valuetext` is set from the same string on the next line, so it follows |
| D5 | Evolution Readiness's `positionWords` reads a new row `W16-film-time`, text "{time} of {total}", both `m:ss`, with status `approved` | **The owner approved this wording on 2026-12-10** (asked "Film clock wording: '0:12 of 0:33' is my draft", answered "approve the wording"). The approval is read narrowly: it covers this one row. Every other row of this curriculum, including the three title rows of D3, stays a draft; a session must not widen it. The row's `source` field records the owner's words and the date |
| D6 | Stale choices: in the `statement.ts` subscriber, the last branch (the `CUTS` test) is widened so that any `student-event` of the page's own frame redraws the card when the choices changed. `SimulationStarted` and `SimulationEnded` keep their present branches | The guard makes the widening a no-op wherever the choices did not change, which is every case flood and the Lab reach today outside `CUTS`. No simulation's event names enter shared code |

## 3. Rejected (so it is not re-proposed)

- **Renaming the store's kind `moment` to `run` for a paused save.** Changes the saved-entry format every simulation
  shares and the items already saved; plan 025 K3 closed it.
- **Editing `momentTitle` itself to read "Run {n}, stopped at …".** Changes flood's, wildfire's and the Lab's cards.
- **Making `tickMinutes` return seconds so "Hour" becomes a second count.** The word "Hour" would still be wrong, and
  `tickMinutes` also feeds the viewer's intervals.
- **Adding `"ModelReset"` to `CUTS`.** Puts one simulation's event name in shared code and leaves the same hole for
  the next simulation; the guarded redraw (D6) needs no names.
- **Closing an open card at a Reset.** A product change to the card's life; the posed statement is still answerable
  with another choice.

## 4. Best guesses (the work proceeds on each; the owner may overrule)

| # | Guess | What changes if overruled |
|---|---|---|
| G2 | A save of kind `run` (after a model stop; rare in this curriculum) is titled by `W16-title-run` as drafted | Only that row |
| G3 | D6's widening is acceptable though it runs `choicesFor` on every student event while a card is open (flood: a few events a second at most; the function is a pure pass over the record) | Fall back to an option `redrawOn?: ReadonlySet<string>` that the curriculum supplies |

## 5. Named edits to shared code (the complete list; each marked `Plan 026, unit …` with the old value)

| File | Edit | Unit |
|---|---|---|
| `apps/activity/src/evidence/run-record.ts` | `SimRunCard.title?` (D2); `SimRunRecord.positionWords?` (D4). Types only | S1, S2 |
| `apps/activity/src/features/saved-runs.ts` | `cardModel`: the title lines (290, 303) ask `member.card.title` first | S1 |
| `apps/activity/src/features/replay.ts` | Line 565: ask `member.positionWords` first | S2 |
| `apps/activity/src/features/statement.ts` | The subscriber's last branch (D6) | S3 |
| `scripts/pedagogy-scaffold-wording.mjs`, `scripts/pedagogy-check.mjs`, their two test files, `apps/activity/src/curricula/evolution-readiness/wording-cover.test.ts` | **Added 2026-12-10 by the owner's answer "a; yes"** (`docs/completion/026-S2.md`): an Evolution Readiness row may be `approved` when `approvedBy.sheet` is a file under `docs/completion/` that exists and names the row (`evoOwnerApproval`). Old value: any approved row refused | S2 |
| `packages/sim-host/src/bridge/index.ts` | None expected: `isRunRecordMember` does not reject extra members (read 2026-12-10). If it refuses, that is a bail-out | — |

This plan's own files: everything under `apps/activity/src/sims/evolution-readiness/`,
`apps/activity/src/curricula/evolution-readiness/`, the `-evo` stores and their generated tables, and
`apps/activity/e2e/ec-*.spec.ts`.

## 6. Units

Every unit: gates N and F exit 0; write `docs/completion/026-<unit>.md` with the commands and their output; tick the
box here; commit by path on the branch. Re-run a subagent's tests before ticking.

### [x] S0 — base and pins

- **Do:** make the worktree; run gates N and F and the two pin commands; open the Lab's `tickMinutes` and record what
  its film reads today.
- **Done when:** `026-S0.md` records `main`'s commit, the replay sha1 and flood H2 (expected, from plan 025:
  `63b903c0bc9c6e8f52d9b4518267c2f6a187923a`, `cdd032f38a140ade9ff38dda8ef67aef774323b3`; record what is measured).

### [x] S1 — the card's title

- **Done when:** a new test in `apps/activity/src/sims/evolution-readiness/run-record.test.ts` asserts, through
  `cardModel`: a moment with `drafts=1` and a stop at tick 56 is titled "Run 1, stopped at 0:03 [draft]" (**corrected
  2026-12-10, `docs/completion/026-S0.md`: this line said tick 55, which is 2997.5 ms and reads "0:02" by the
  statement card's rule; the test asserts both ticks**) (the string
  the statement card gives for the same stop, read from the same helper); without `drafts=1` it is "Moment in run 1";
  a member with no `title` gives "Moment in run 1". `apps/activity/src/features/saved-runs*.test.ts` (five files)
  pass UNEDITED.

### [x] S2 — the film's clock

**Bailed out and answered, 2026-12-10 (`docs/completion/026-S2.md`).** Plan 023 D3's guards refused any approved row
of this curriculum; the owner answered "a; yes": a row may be approved when it names a sheet under `docs/completion/`
that records the owner's words. The guard edits are in section 5.

- **Done when:** the row `W16-film-time` is in `scaffold-wording-evo.json` with status `approved` (D5) and the
  generated table and review page are regenerated (`pedagogy-scaffold-wording --check` exits 0); a test asserts
  `erRunRecord.positionWords(0.2, 0.55)` is "0:12 of 0:33" with and without `drafts=1` (**corrected 2026-12-10,
  `docs/completion/026-S0.md`: this line said 0.545, which is 32.7 s and reads "0:32" rounded down; the test
  asserts both**); the existing tests of
  `features/replay.ts` pass UNEDITED. If the wording store or its checks refuse an approved row without something
  this plan does not name (a place confirmation, a reviewer field), write the row as the store requires and record
  what was needed; if that needs the owner, bail out.

### [x] S3 — the stale choices

- **Done when:** a new unit test beside `features/statement.ts`'s tests poses a card on a record with an open stop
  point, appends a `ModelReset` student event, and asserts the card's choices no longer hold the `point:` value;
  flood's and the Lab's statement tests pass UNEDITED; `ec-statements` says `exit=0` in the queue.

### [x] S4 — in the browser (awaited)

- **Do:** extend `apps/activity/e2e/ec-evidence.spec.ts`'s a10p1 test: the saved card's title equals the statement
  card's option text for the same stop; the film's position text matches `/^\d+:\d\d of \d+:\d\d$/`; after
  the Reset the statement card (if still open) offers no `point:` option.
- **Done when:** the queue summary line for `ec-evidence` says `exit=0`.

### [x] S5 — close

- **Done when:** gates N and F exit 0; the replay sha1 and flood H2 equal S0's; `docs/completion/026-FINAL.md` lists
  each tick, each guess and what was not verified; `docs/sims/README.md` gains "State after plan 026".

### [x] S6 — merge into `main` (delete this unit if the owner wants to merge by hand)

- As plan 025's RP11: merge `main` into the branch, gates and pins there, then, only if
  `git -C /Users/chaddorsey/Dropbox/dev/hazbot status --short` prints nothing and that checkout is on `main`,
  `git -C /Users/chaddorsey/Dropbox/dev/hazbot merge --no-ff evolution-readiness-shared-edits`.
- **Done when:** `git merge-base --is-ancestor evolution-readiness-shared-edits main` exits 0 and
  `git diff --stat main evolution-readiness-shared-edits` prints nothing.

## 7. Boundaries and bail-outs

**Do not:** push or add a remote; edit shared code beyond section 5; change the layout of `features/replay.ts` or
`features/saved-runs.ts`; change wildfire's, flood's or the Lab's records, hooks, statements, tables or fixtures; mark
any wording approved other than `W16-film-time` (D5); show any other wording of this curriculum without `drafts=1`.

**Bail out and report — do not decide:**

- An edit to shared code that section 5 does not name is needed.
- A test of flood, wildfire or the Lab must be edited to pass.
- The replay sha1, flood H2 or another simulation's fixtures move and a revert does not restore them.
- At S6 the `main` checkout is not clean, or the merged tree fails a gate or a pin after one fix.
- Anything costs money.

Anything else that fails is diagnosed in the unit's note and work continues. An honest failure is a written reason
with evidence, never a loosened check.

## 8. Not verified (when this plan was written)

- That `isRunRecordMember` and the member's TypeScript type accept the two new optional members without other edits
  (plan 025 added `momentState` by an intersection type on `erRunRecord`; with the type edited here that workaround
  can go, and `momentState` could be declared on `SimRunRecord` too — not in scope unless trivial).
- What the Lab's film reads today (S0 records it).
- That the film's position text has no other consumer than line 565 and the `aria-valuetext` on line 566.
- The cost of D6's `choicesFor` on every event during a long flood run (G3).
