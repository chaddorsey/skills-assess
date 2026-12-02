---
title: "feat: statements students can agree with, refute or test, and idea-level learner state — wildfire first"
type: feat
status: complete — every unit T0 to T7 is ticked and Goal B's gates passed on 2026-12-02 (docs/completion/GOAL-B.md); approved by the owner on 2026-12-01 with amendments 1 to 21 (see "Approval and amendments")
date: 2026-12-01
---

# feat: statements and idea-level learner state, wildfire first

**Approved by the owner on 2026-12-01**, with the changes in "Approval and amendments" below; where
that section and the older text differ, that section wins. The plan was written as a draft on 2026-12-01
at the owner's request, in repo `/Users/chaddorsey/Dropbox/dev/hazbot`, branch `main` (after merge
`f0a272b` brought in plan 006's outputs). It is executed on branch `statements`, in worktree
`~/.hazbot-worktrees/statements`, never in the main checkout. Plans 001–006 and their amendments stay
in force.

## Approval and amendments (2026-12-01)

**How the approval was given.** The orchestrating session (Fable 5.2, worktree
`~/.hazbot-worktrees/statements`) asked the owner four questions in one dialog on 2026-12-01. The
answers below are the options the owner chose, quoted as the dialog recorded them. An earlier brief
written by another agent carried the same E1 to E6 answers in square brackets; that brief was not
treated as the owner's approval (`docs/HANDOFF-2026-12-01-plans-007-008.md`, section 2).

- **Approval.** Question: "Do you approve plan 007 (statements and idea-level learner state, wildfire
  first)?" Owner: "Approve with handoff changes (Recommended)". The handoff changes are amendments 1
  to 6.
- **E1 to E6.** The question listed the six as below. Owner: "Confirm all six".

  | Decision | Owner's answer, 2026-12-01 |
  |---|---|
  | E1, wording gate | Yes. Reviewers: the owner and one teacher; the owner chose "Name to follow" for the teacher's name. The filled review sheet carries each reviewer's name (T0's reader records it). |
  | E2, question capture | Proceed without it. |
  | E3, who shows the words | The page, until the family's sign actions are on `main`. |
  | E4, first pages | A2P5, then A2P4, then A2P3. |
  | E5, intents | Reuse `rival` and `compare`; no new intent. |
  | E6, tells | Statements stop at `ask`. |

- **The point-hold defect** (`docs/HANDOFF-2026-12-01-plans-007-008.md`, section 6;
  `docs/completion/M3a.md`). Owner: "Diagnose first (Recommended)": leave to add one read-only debug
  entry in `packages/stage` (the one-shot clip's name, weight and paused flag), reproduce on the merged
  `main`, and report the cause. **No fix until the owner has seen the diagnosis.** It is its own small
  piece of work, outside plans 007 and 008; nothing else in `packages/stage` may change under it. Read
  on `family-into-main` at `d70ca56`: `FamilyCharacter extends Character`
  (`packages/stage/src/family-character.ts` line 220) and its `pointAt` calls `super.pointAt` for a
  left-arm point (line 623), so siblings can be expected to inherit the defect. Not reproduced on a
  sibling.

**Amendments.**

1. **Two goals, with the owner's review between them.** A goal loop cannot wait for a person, so the
   plan runs as:
   - **Goal A: T0 and T2**, in parallel. T2's fixture uses a statement id with test wording that never
     reaches the page. Ends when the sheet is generated and T2's tests pass.
   - **The owner and the teacher fill in `docs/pedagogy/review/wildfire-statements.md`.** No session runs.
   - **Goal B: T1, then (T3 · T4), then T5, then T7; T6 if its gate is open.** Precondition, checked from
     disk: `docs/pedagogy/store/approved-statements.json` exists and T0's reader exits 0 on the filled
     sheet.

   This replaces "Order and parallelism" as first written.
2. **`engine=causal`.** The thinking box is mounted only with `engine=causal`, and T3's card opens its
   evidence picker. T3's e2e loads the page with `engine=causal`. Without `engine=causal` no statement
   is posed and no card is shown. (The second sentence is the orchestrator's reading, recorded
   2026-12-01: T5's policy row lives in the causal engine's policy, so nothing would pose a statement
   without it. The owner may overrule it.)
3. **Gate B is twelve specs**, under plan 004 amendment 96: `sim-boots`, `upstream-contract`,
   `geometry`, `view`, `highlight-burn`, `hazbot-on-surface`, `graph`, `graph-probe`, `thinking`,
   `engine-smoke`, `inspector`, `m2` (`apps/activity/e2e/<name>.spec.ts`). `m1.spec.ts` is run and
   recorded, and is not required to pass.
4. **"Three times in a row"** (the T3 e2e metric) means three consecutive runs, each taken alone: one
   spec, `--workers=1`, no other end-to-end run on the machine, with the one-minute load average
   recorded beside each result. A run started while that load is above 15 is not counted either way and
   is taken again.
5. **T6 and the point-hold defect.** T6 puts a family member in front of the student holding a sign.
   Until the defect above is diagnosed and the owner has ruled on a fix, T6 does not assert a held
   pointing pose, and its completion note says whether the defect was seen.
6. **Script tests.** Gate A's script-test command is `npm run test:scripts` (from the repository root;
   it runs `node --test scripts/*.test.mjs`). Record the count it gives; plan 004's notes record 22 from
   `node --test scripts/`, which may be short of the full set.
7. **Models** (the orchestrator's recommendation from the handoff, section 3 item 4, written in at
   approval as the handoff asked; the owner's standing instruction is that Fable 5.2 orchestrates and
   hands unit work to less expensive models):

   | Unit | Does the work | Reviewed by |
   |---|---|---|
   | T0 | Sonnet 5.5 | orchestrator runs both scripts |
   | T1 | Sonnet 5.5 | orchestrator runs the test |
   | T2 | Opus 5.5 | orchestrator reads the diff; it changes the record's shape |
   | T3 | Opus 5.5 | orchestrator runs the e2e |
   | T4 | Sonnet 5.5 | orchestrator, against the no-score rule |
   | T5 | Opus 5.5 | orchestrator reads the diff; engine policy and determinism |
   | T7 | Sonnet 5.5 | orchestrator runs the inspector spec |

   The orchestrator keeps every verification, amendment and bail-out. A subagent's report is a claim:
   the orchestrator runs the unit's tests itself before ticking its box.
8. **Goal A's names, baseline and run rules** (recorded by the orchestrator on 2026-12-01; the goal
   statement is `docs/GOAL-STATEMENTS-A-T0-T2.md`, and this plan governs it).
   - **T0's files.** Generator `scripts/pedagogy-review-sheet.mjs`; reader
     `scripts/pedagogy-review-read.mjs`; tests `scripts/pedagogy-review.test.mjs` (picked up by
     `npm run test:scripts`); sheet `docs/pedagogy/review/wildfire-statements.md`. The reader takes the
     sheet's path and the output path as arguments, defaulting to the sheet above and
     `docs/pedagogy/store/approved-statements.json`; its tests write only to a temporary directory. The
     sheet has 53 statement rows (47 `ST-W`, 6 `ST-X`, counted in `docs/pedagogy/store/statements.json`
     on 2026-12-01) and one ask-wording row for each card in `scaffolds.json` whose `page` begins
     `lesson:W:`. Decisions are `approve`, `edit` (with new wording) or `drop`.
   - **T2's test statement.** Id `ST-TEST-1`, wording "Test wording, never shown to a student." It may
     appear only in `*.test.ts` files and in `fixtures/wildfire-model/evidence-statement.jsonl`. That new
     fixture is the one change to `fixtures/wildfire-model` this plan makes; no existing file there
     changes.
   - **The nine existing record fixtures** T2's reader test must accept:
     `fixtures/wildfire-model/evidence-two-runs.jsonl` and the eight files
     `fixtures/wildfire-model/engine/*.jsonl` (`confounded`, `explore-then-control`, `fair-test-drought`,
     `never-ran`, `predicted-then-ran`, `ran-defaults`, `repeat-x3`, `revised-after-run`). The other
     `.jsonl` files under `fixtures/` are simulation log streams, not records.
   - **Baseline**, measured by the orchestrator on `896b974` (branch `statements`) on 2026-12-01, load
     average 12 at the start: `npx tsc --noEmit` exits 0 in all four packages; `npx vitest run` passes
     33 in `packages/contracts`, 29 in `packages/stage`, 109 in `packages/sim-host`, and 1105 with 2
     skipped in `apps/activity`; `npm run test:scripts` passes 30 of 30 (so plan 004's 22 from
     `node --test scripts/` was short); `node scripts/check-no-notify.mjs` and
     `node scripts/pedagogy-check.mjs` exit 0. Gate B was not run for the baseline.
   - **Dependencies and the built simulations.** The worktree has its own `node_modules` (`npm ci`).
     `apps/activity/public/sim` is git-ignored build output; on 2026-12-01 it was copied from the main
     checkout (`cp -R /Users/chaddorsey/Dropbox/dev/hazbot/apps/activity/public/sim`). Reading the main
     checkout is allowed; writing to it is not. If the directory is missing, copy it again.
   - **End-to-end runs.** From `apps/activity`:
     `HAZBOT_PORT=5302 npx playwright test e2e/<name>.spec.ts --workers=1`, one spec at a time, with no
     other end-to-end run on the machine. Record `uptime`'s one-minute load beside each result. A run
     started while that load is above 15 is not counted and is taken again, at most three times; after
     three uncounted runs the spec is written up as "not verified, load" in the completion note and the
     goal goes on. Ports 5173, 5193, 5197 and 5198 belong to other sessions; never stop a server on
     them.
9. **T2 may change two expected values in `packages/contracts/src/engine.test.ts`** (the owner's
   ruling, 2026-12-01). The T2 agent stopped before changing anything, on Goal A's bail-out "an
   existing test passes only with a changed expected value": the test "Unit E7: intent-refused is an
   evidence kind (the last, fourteen in all)" at lines 190 to 192 pins
   `EVIDENCE_KINDS.at(-1)` to `"intent-refused"` and the tuple's length to 14, and a new record kind
   must be appended to `EVIDENCE_KINDS` (`packages/contracts/src/evidence.ts`), which lists every kind.
   The orchestrator read the lines and confirmed them, then asked the owner. Owner: "Allow the two edits
   (Recommended)": append `"statement"` to `EVIDENCE_KINDS` and change exactly those two expected values
   to `"statement"` and 15 (the test's title may be corrected to match). No other existing expected
   value may change. Rejected: a second tuple for the new kind with a widened `EvidenceKind` type, which
   leaves the test unedited but stops `EVIDENCE_KINDS` listing every kind, against its own comment and
   what the test guards.
   Also found by the T2 agent and binding on T2: contracts may export no function
   (`packages/contracts/src/contracts.test.ts`, K4), so the runtime validator for `statement` entries
   lives in `apps/activity/src/evidence/`, and contracts holds types and type-level tests only.
10. **The point-hold diagnosis is not this session's** (the owner's ruling, 2026-12-01, later the same
    day). While this session worked, another session committed
    `f660855` on branch `family-into-main` ("fix(stage): a held point survives a move that was still
    flying (the lost point hold)"), changing `packages/stage/src/character.ts`, adding
    `packages/stage/src/hold.test.ts`, and citing plan 004 amendment 100 for the cause and the owner's
    leave. The orchestrator reported the overlap with the "Diagnose first" ruling above and asked which
    held. Owner: "I gave them leave; the fix is theirs, drop yours." So the "Diagnose first" ruling in
    "Approval and amendments" is superseded: this session adds no debug entry, does not diagnose or fix
    the defect, and does not touch `packages/stage`. Amendment 5 is read as: once `f660855` is on `main`
    and merged into `statements`, T6 may assert a held pose; before that it does not. This session has
    not read the fix or run `hold.test.ts`.
11. **No statement is posed before the session's first completed run** (the owner, 2026-12-01). The
    orchestrator's report `docs/REPORT-2026-12-01-plan-001-units-12-18-and-plan-007.md` (section 2.4)
    found that plan 001's unit 15 requires no words in the prompt area before the first run ends, while
    T3 allows a statement card with no completed run, and suggested this rule. Owner: "We may
    ultimately put words/cards up, but if useful for this run, then do the plan 007 amendment." So the
    rule holds for this plan and may be lifted later; it is not a standing product decision.
    The orchestrator's reading of what it changes:
    - **T5:** the policy row never poses a statement while the record holds no completed run in this
      session (any page). Add to T5's "Done when": a test shows no statement is posed before the first
      completed run.
    - **T3:** its e2e completes one run first, then has the statement posed, then answers Wonder, runs
      base and top, and answers Disagree with that run cited. The card's "no completed run" state
      (says so, offers Wonder) stays in the card and is covered by a unit test of the card, since a
      script could still pose one early; the e2e does not reach it.
    - Nothing else changes.
12. **Goal B's names, counts and fixed choices** (recorded by the orchestrator on 2026-12-01; the goal
    statement is `docs/GOAL-STATEMENTS-B-T1-T7.md`, and this plan governs it).
    - **Counts after Goal A**, measured by the orchestrator on the T2 working tree (committed as
      `8ec7162`): Vitest passes 34 in `packages/contracts`, 29 in `packages/stage`, 109 in
      `packages/sim-host`, and 1142 with 2 skipped in `apps/activity`; `npm run test:scripts` passes 36.
      Goal B's gate A counts must not be below these. If `main` is merged in first, take the counts
      again after the merge and before T1, and write them in `docs/completion/T1.md`; those then
      replace these.
    - **T1's files.** Generator `scripts/pedagogy-statements-table.mjs` (reads
      `docs/pedagogy/store/approved-statements.json` and `statements.json`); table
      `packages/contracts/src/statements/wildfire.ts`. Contracts exports no function (K4): the table is
      const data and types only.
    - **The statement T3's e2e poses.** `ST-W-012` ("Fire runs faster downhill because gravity pulls it
      down", node `MC-W-gravity`) if its decision is `approve` or `edit`. If it is `drop`: the
      lowest-numbered statement whose pages include `lesson:W:a2p5`, whose node id begins `MC-`, and
      whose decision is `approve` or `edit`. If there is none, bail out. On 2026-12-01 A2P5 has six
      statements: `ST-W-011` to `ST-W-015` and `ST-X-003`; "more than half rejected" (the plan's
      bail-out) is four or more of these six with decision `drop`.
    - **T3's files.** Spec `apps/activity/e2e/statement.spec.ts`. In a spec or test, the statement is
      posed through the dispatcher or record by the test itself until T5's policy row exists.
    - **The fixture T4 and T7 replay** ("T3's fixture" in the units) is
      `fixtures/wildfire-model/evidence-statement.jsonl`, written by T2 with the test statement
      `ST-TEST-1`. T4's derivation takes the statement table as an argument, so its test passes a
      one-row test table mapping `ST-TEST-1` to a test node id; `ST-TEST-1` stays out of the generated
      table and out of non-test code.
    - **T5's replay fixture** is `docs/completion/E9-replay.json`'s kind of input, as
      `apps/activity/src/engine/replay/replay.test.ts` already uses it.
    - **T6's gate**, checked from disk: `git grep -q '"showSigns"' main -- packages/contracts/src/actions.ts`
      exits 0 (plan 008's sign actions are in the contracts on `main`). Otherwise T6 is recorded as not
      started in `docs/completion/T6.md` and the plan closes without it.
13. **T4 starts before the owner's review, and `ideas` is present only when a statement table is
    given** (the orchestrator's readings, 2026-12-01, made under the owner's instruction of that day to
    "proceed from there, as independently as you're able"; the owner may overrule either).
    - **Goal A is complete** on `8ec7162` (`docs/completion/T0.md`, `T2.md`). Goal B waits for the
      filled review sheet. T4 needs no approved words: it is a pure derivation over the record, tested
      on T2's fixture with the test statement (amendment 12). So T4 runs now, ahead of Goal B's order in
      amendment 1. The wording gate is untouched: no statement words enter the code. When Goal B runs,
      T4 is already ticked and its metrics are rechecked on Goal B's final commit.
    - **A conflict in the plan as written, and the reading that resolves it.** T4 says "`LearnerState`
      gains `ideas`". The eight files `fixtures/wildfire-model/engine/*.state.json` are whole
      `LearnerState` values compared with `toStrictEqual` and rewritten under `HAZBOT_WRITE_FIXTURES=1`
      (`apps/activity/src/engine/state/fixtures.test.ts`). A field always present would change those
      bytes, which gate C and Goal B's bail-out forbid. Reading: `ideas` is an optional field of
      `LearnerState`. The derivation takes the statement table as an optional argument; with no table
      the key is absent and the state is byte-for-byte what it was; with a table, `ideas` has an entry
      for every node the table references, each either `not observed` or observed with its items. The
      existing fixture tests pass no table. Rejected: regenerating the eight state fixtures (it changes
      gate C's bytes, the owner's to allow); a separate idea-state object beside `LearnerState` (the
      plan says the state gains it).
    - **The external snapshot does not change in this plan.** `snapshotState`
      (`apps/activity/src/engine/external/snapshot.ts`) must not emit `ideas`; its schema bytes are
      pinned. Carrying idea state to an external source is plan 009's M1.
    - **Item shape for T4.** An item has `seq`, `page` (the record's rung id), `assistance`, `kind`
      (`response` or `shown-by`) and `polarity`. From a `statement` answer: agree gives `supports`,
      disagree gives `refutes`, wonder gives `prediction`, each toward the statement as posed and filed
      under the statement's node. `shown-by` items (polarity `neither`) are produced by T5; T4 defines
      the type and merges them but derives none. A posing with no answer adds no item.
    - **A correction to amendment 12 for T7** (found after T4 was built, 2026-12-01). Amendment 12 says
      T7 replays `fixtures/wildfire-model/evidence-statement.jsonl`. That fixture's statement is
      `ST-TEST-1`, which is in no generated table, so the page's inspector would derive no `ideas` from
      it. Reading: T7's unit test of the inspector's model uses that fixture with a test table, as T4's
      tests do; T7's inspector spec (the end-to-end one) uses the record its own page makes by posing
      and answering the approved statement amendment 12 names for T3. So T7 needs T1 and T3 and is not
      started before the owner's review.
    - **State on 2026-12-01 after T4** (`9bfd415`): T0, T2 and T4 are ticked. T1, T3, T5 and T7 all
      need `docs/pedagogy/store/approved-statements.json`, which exists only after the owner and the
      teacher fill in `docs/pedagogy/review/wildfire-statements.md`. Nothing more of this plan can be
      built until then. To resume: check that file with `node scripts/pedagogy-review-read.mjs`, then
      run `docs/GOAL-STATEMENTS-B-T1-T7.md` (T4 is already done; recheck its metrics on the final
      commit).
14. **The wording review is done, by the owner alone** (2026-12-01).
    The owner answered on 2026-12-01 in a private review page the orchestrator published for the
    purpose (readable only by the owner; 110 rows), and then told the session "ok -- done". The answers
    were read back from the page's store and are saved verbatim in
    `docs/pedagogy/review/answers-2026-12-01/responses.json`, with the questions and options as shown in
    `decisions.json` and `actions.json` beside it. The page's name field was left empty; the answers are
    attributed to the owner because the page was private to the owner.
    - **E1's second reviewer.** Asked whether the teacher would review, the owner chose "I am reviewing
      alone". So E1 is: reviewed by the owner; there is no second reviewer. This supersedes "name to
      follow" in the table above.
    - **Result.** Of the 53 statements, 50 are `approve` and 3 are `edit` (`ST-W-001`, `ST-W-040`,
      `ST-X-003`); none is `drop`. All 22 ask wordings are `approve`. `ST-W-012`, which T3's e2e poses
      (amendment 12), is `approve`.
    - **How the sheet was filled.** The orchestrator wrote each row's decision and new wording from
      `responses.json` into `docs/pedagogy/review/wildfire-statements.md`, with reviewer "Chad Dorsey"
      (the repository's git user) and date 2026-12-01, then ran `node scripts/pedagogy-review-read.mjs`,
      which exited 0 and wrote `docs/pedagogy/store/approved-statements.json` (75 rows). **Do not run
      `node scripts/pedagogy-review-sheet.mjs` with its default path again: it would overwrite the
      filled sheet with a blank one.** The filled sheet and `approved-statements.json` are not edited
      by hand from here on (Goal B's boundary).
    - **The two readings put to the owner stand:** amendment 2's second sentence (statements need
      `engine=causal`) and amendment 13's optional `ideas` were each answered "Stands".
    - Goal B's precondition is met. Goal B starts at T1; T4 is already ticked.
15. **Idea targets are a separate list, not part of `ENGINE_TARGET_IDS`** (the owner's ruling,
    2026-12-01). The T1 agent stopped before changing anything, on Goal B's bail-outs. The orchestrator
    read the lines and confirmed them: `packages/contracts/src/engine.test.ts` lines 149 to 156 pin
    `ENGINE_TARGET_IDS` to a literal six-id list; `apps/activity/src/engine/ladder/targets.test.ts`
    line 23 requires every engine target but `instructions` to be a ladder target;
    `NOTICING_TARGET_IDS` (`engine.ts` line 1097) is built from the list, so each of the eight pinned
    state fixtures would gain 53 noticing entries; the external snapshot schema
    (`apps/activity/src/engine/external/snapshot-schema.ts` lines 98 and 130) and plan 006's
    `docs/pedagogy/store/surface.json` (`scripts/pedagogy-surface.mjs` line 92) enumerate it too. Owner:
    "Separate idea-target list (Recommended)". So:
    - `ENGINE_TARGET_IDS`, `EngineTargetId`, `ENGINE_TARGETS`, `NOTICING_TARGET_IDS` and
      `LADDER_TARGET_IDS` do not change.
    - T1 adds a second const list, `IDEA_TARGET_IDS`, derived from the generated table (one id per
      approved statement, the statement's own id), with type `IdeaTargetId`. Every idea target is of
      kind `idea`.
    - Only the type of a `support` entry's `target` (and of an intent's target where T5 needs it)
      widens to `EngineTargetId | IdeaTargetId`, when T5 needs it; no recorded byte of an existing
      entry changes.
    - Idea targets are not noticing targets and cannot be proposed by an external source in this plan.
      Plan 009's M1 adds that on purpose.
    - This replaces T1's sentence "`ENGINE_TARGET_IDS` gains an `idea` id per approved statement" and
      the same clause in `docs/GOAL-STATEMENTS-B-T1-T7.md`; read both as "`IDEA_TARGET_IDS` has exactly
      one id per table row".
    - Rejected: adding the ids to `ENGINE_TARGET_IDS` and regenerating the eight state fixtures, the
      snapshot schema and `surface.json` (it changes gate C's bytes, gives every learner state 53
      noticing entries for ideas, and makes them proposable at once).
16. **Readings for T3's card** (the orchestrator, 2026-12-01; the owner may overrule any).
    - **The card blocks nothing.** The owner answered plan 009's H1 "No holds: the card asks for the
      prediction but nothing is blocked". So Wonder records the prediction when the student saves it.
      If a run starts while a prediction is being written and is not yet saved, the card discards the
      unsaved form and says a prediction has to come before a run; it does not stop the run.
    - **Assistance.** An answer given on a card the page posed is stamped `prompted-content`, the
      ask rung's state (as T2's fixture). `supportSeq` is null until T5 poses through a support.
    - **Who poses before T5.** T3 exports one function that poses a statement by id (it appends the
      posing entry with presenter `activity` and the table's words, and shows the card) and puts it on
      the debug handle `window.__hazbot` for tests. T5's policy row calls the same function.
    - **Words on the card that E1 did not review.** The plan's own words are used for the three
      buttons ("Agree", "Disagree", "Wonder") and the prediction frame ("If I ____, then ____ will
      ____ because ____"). The card also needs a few short lines the plan does not word (no completed
      run yet; a prediction comes before a run; the pick-a-run and save labels). T3 keeps every such
      string in one file, lists them in `docs/completion/T3.md`, and they go to the owner for review
      before the plan closes. They are not statement wording and do not come from plan 006's stores.
17. **T3 as built, and where end-to-end runs are taken** (the orchestrator, 2026-12-01, after reading
    T3's whole diff; the owner may overrule any).
    - **The card sits at the top of the thinking region, not in the prompt area.** T3's text says "a
      card in the prompt area". Plan 003 amendment 46 (the owner) puts every question the page asks in
      the thinking region and leaves the separate prompt area unused; the existing ask card
      (`apps/activity/src/features/engine.ts`) is there; and five existing specs assert the prompt area
      stays empty. The statement card follows the ask card. It is plain DOM on our own surface and
      dispatches no action, so nothing of tier `edit` (`setPrompt`) is involved.
    - **The prediction's `frame` is always null.** `ThinkingFrame` holds only "If I increase
      <variable>" from fixed lists, and cannot hold "put the spark at the bottom" or a "because". The
      whole sentence the student built from the four blanks is `prediction.text`.
    - **Closing the card is not recorded,** and on reload only a posing with no answer is restored: the
      `statement` entry has no field for closing, and adding one would change T2's shape.
    - **The card's strings not worded by the plan** are in
      `apps/activity/src/features/statement-words.ts` and listed in `docs/completion/T3.md`. They have
      not been reviewed by the owner (amendment 16) and must be before the plan closes.
    - **End-to-end runs are taken from a second worktree of the commit under test.** Amendment 8 has
      runs taken in `~/.hazbot-worktrees/statements`. Its dev server serves the working tree, so a unit
      being built there would change the page under a run. From this amendment on, counted runs are
      taken in `~/.hazbot-worktrees/statements-e2e`, a detached worktree checked out at the commit
      under test (its own `npm ci`; `apps/activity/public/sim` copied as amendment 8 says), on port
      5302. "No other end-to-end run on the machine" (amendment 4) includes other sessions' runs: a
      counted run waits until no other Playwright run is in progress and the one-minute load is 15 or
      below. Waiting is not an uncounted attempt.
18. **A set-up never brings on a statement about procedure by itself** (the owner's ruling S7,
    2026-12-01; `docs/pedagogy/SYSTEMS-REASONING-AND-PLAN-010.md`, section 8). The question put: "May
    the engine answer a set-up with a statement about procedure?" T5 as first built raised `ST-W-005`
    ("If I change the terrain and the drought together, I can still tell which one made the
    difference") ahead of other statements on a2p3 after a confounded set-up. The owner chose "Leave T5
    as planned" and wrote: "This is intended more as a lean toward the evidence-only recording, but
    with a caveat: if a student has clearly noted a desire to test a claim or provide evidence toward
    or against something in particular, it may behoove us to make statements about procedure; that's a
    different prospect than doing it out of the blue or as a matter of course, though. Please modify
    accordingly or ask more questions." The orchestrator's reading, built into T5 (the owner may
    overrule it):
    - **Shown-by items are still recorded** as evidence, exactly as built. Nothing about them changes.
    - **A procedure statement** is one whose node is about how to compare or how many runs are enough.
      On 2026-12-01 these nodes are `K-LP-W-R1`, `K-LP-F-R3`, `MC-X-confounded-comparison` and
      `MC-X-single-run`. (Corrected the same day after T5 built it from the generated table: nine
      approved statements are on these nodes, not the seven first written here: `ST-W-002`, `ST-W-005`,
      `ST-W-009`, `ST-W-017`, `ST-W-030`, `ST-W-032`, `ST-X-001`, `ST-X-002` and `ST-X-005`.) The list is authored data
      (`docs/pedagogy/store/authored/statement-kinds.json`) and reaches the code through the
      generated node table, not by retyping.
    - **A shown-by item never raises a procedure statement** in the policy's ranking.
    - **A procedure statement is eligible only after the student has signalled a wish to test.** The
      signal, from the record: a Wonder answer to a statement posed on this page that no later agree
      or disagree to the same posing has followed; or a prediction saved in the thinking box (a
      `thinking` entry with a frame) during this page visit. With no such signal, a procedure
      statement is not posed, whatever else is or is not available.
    - A non-procedure statement is chosen as before.
    - T5's "Done when" gains two tests: a confounded set-up with no signal poses no procedure
      statement; the same set-up after a saved prediction may.
19. **Statements before the first run: the rule stays while a switch is off** (the owner's ruling S8,
    2026-12-01). Asked whether to lift amendment 11, the owner chose "Lift it everywhere" and wrote:
    "Let's play out what this looks like — we may need to have a pre-simulation introduction or
    overlay; we will want to experiment with this as a switch, and link it to our understanding of
    what the student knows as an input to our later responses and measurements." So amendment 11 is
    not simply removed. It remains the behaviour of this plan's page by default. The pre-simulation
    opening is designed and sketched under plan 010 (its unit C11), behind a switch; when that switch
    is on, amendment 11 does not apply. Nothing in plan 007 builds the opening.
20. **The statement card's strings are reviewed** (the owner, 2026-12-01). Amendments 16 and 17 left
    the card's strings that the plan did not word to be reviewed before the plan closes. They were put
    to the owner on a private review page with flood's statements ("Flood Statement Review", 21 card
    strings with ids `CARD-<key>`), and the owner then told the session "statement review completed".
    Read back from the page's store and saved verbatim on branch `reporting` at
    `docs/pedagogy/review/answers-2026-12-01-flood/responses.json`. Result: 20 strings `approve`; one
    `edit`, `cardLabel` (the card's name for screen readers), from "A statement to think about" to the
    owner's new wording, typed as `"To think about"` with the quotation marks. The orchestrator applied
    it without the quotation marks, reading them as marking the phrase, not as part of it: the label is
    now `To think about`. If the owner meant the marks to be spoken, that is a one-line change in
    `apps/activity/src/features/statement-words.ts`. This closes what T3's tick note listed as still
    owed.
21. **Gate B and `geometry.spec.ts`** (the owner's ruling, 2026-12-02). `apps/activity/e2e/geometry.spec.ts`
    failed two of its three runs in this plan's gates (on `6ce281d` and on `85c048f`; it passed on
    `727327a`), each time at line 312: after the Spark button is pressed and the terrain clicked, no
    spark registers within 10 s. `docs/completion/U10.md` on `main` records the same step failing
    intermittently weeks earlier, with and without the code then under test (5 of 7 runs), and suggests
    waiting for spark mode before clicking; that was never done. The spec loads the page with no
    `engine=` and no `family=`, so none of this plan's code is mounted on it. The orchestrator asked
    whether one clean rerun is enough to close the plan or the spec should be fixed first. Owner:
    "Either a single clean pass or slightly changed spec is fine on gate B." So for this plan's gate B
    a single clean pass of `geometry` on the final commit counts, with its earlier failures recorded;
    and the spec may be changed slightly to wait on real state before that click, with no assertion
    removed or loosened, if a clean pass does not come.

**The goal in one sentence:** on the wildfire page, let the page pose a short statement drawn from plan
006's statement bank, let the student agree and support it, disagree and refute it, or wonder and test
it, record that response with its cited run and assistance state, and derive per-idea learner state from
the record, with no score and no verdict.

**What this plan does not do.**
- It does not touch flood or Connected Bio. `docs/pedagogy/FRAMEWORK.md` part 4 ("Scope") shows the
  framework is realisable today only on wildfire.
- It builds no family behaviour: the family's signs are plan 002's and live on branch `family`.
- It calls no model API.
- It never operates the simulation (owner decision 4).

## Start here

Read in this order:

1. This file: "What already exists" and "Owner decisions needed first".
2. `docs/pedagogy/FRAMEWORK.md`, parts 3 (the ladder), 5 (the three responses), 6 (tracking) and 7
   (choosing what to pose).
3. `docs/pedagogy/GAPS.md` §1 ("All three simulations", "Wildfire") and §3 (the unit order this plan
   refines).
4. `docs/pedagogy/wildfire-model/SCAFFOLDS.md`: the eleven cards, their statements and the gaps per page.
5. `docs/pedagogy/store/statements.json` (the `ST-W-…` and `ST-X-…` statements),
   `store/misconceptions.json` (`MC-W-…`, `MC-X-…`, their `tested_by`) and `store/knowledge.json`
   (`K-LP-W-…`).
6. `packages/contracts/src/engine.ts` (`LearnerState`, `INTENT_NAMES`, `ENGINE_TARGET_KINDS`,
   `ASSISTANCE_STATES`) and `packages/contracts/src/evidence.ts` (`ThinkingEntry`, `ElicitationEntry`,
   `EvidenceRef`).
7. `docs/pedagogy/store/authored/family-signs-read.md`: what the family can do today, and where.

## What already exists (state on 2026-12-01, `main` at `f0a272b`)

| Need (from plan 006) | What exists | Where |
|---|---|---|
| A student claim that cites a run | The thinking box: `ThinkingEntry` versions with `evidence: EvidenceRef[]` (`run`, `runPoint`, `graph`, `snapshot` kinds), `assistance`, `ideaSource`, `kept` | `packages/contracts/src/evidence.ts`; `apps/activity/src/features/thinking.ts`; mounted only with `engine=causal` (`apps/activity/src/main.ts` line 93) |
| A question asked and its answer, append-only | `ElicitationEntry`: one entry when asked, a second when answered, sharing `questionId` | `evidence.ts` |
| A learner state derived from the record | `LearnerState` (process, reasoning, claim, noticing, help, evidence), merged across pages, with a no-score test | `apps/activity/src/engine/state/`, `state/no-score.test.ts` |
| An intent to surface a rival idea | `rival` is in `INTENT_NAMES` | `engine.ts` |
| A target that is an idea | `idea` is an `ENGINE_TARGET_KIND`; "No target of kind `idea` exists yet" | `engine.ts` |
| The ladder, budget, fading, assistance states | Rungs 0–7, `LADDER_RUNGS`, budget, quiet interval, episode, fade | `apps/activity/src/engine/ladder/` |
| Statements, nodes and tests | 135 statements; 64 knowledge and 84 misconception nodes; `tested_by` per simulation; every one `inferred` wording, unreviewed | `docs/pedagogy/store/` |
| Family signs with words | A debug handle on branch `family` (`bb9585f`), not dispatcher actions, not on `main` | `family-signs-read.md` |
| Saved runs | Plan 005: approved, **not executed** | `docs/plans/2026-11-30-005-…` |

So "run as a target" (GAPS.md §3, unit 2) is not needed for this plan: a response cites a run the way the
thinking box already does, through an `EvidenceRef`. Hazbot pointing at a run is a later need.

## Owner decisions needed first

These are the owner's. **All six were answered on 2026-12-01; the answers are in "Approval and
amendments" above.** The text below is each question as it was put.

- **E1. Wording gate.** Every statement shown to a student, and every card's ask or tell wording, is
  plan 006's own and unreviewed (`statements.json` `_about`; GAPS.md §4 Q6). Proposed: the owner and one
  teacher review the wildfire set (47 `ST-W` and 6 `ST-X` statements) in a review sheet produced by unit
  T0. Only approved wording enters the code. Agree, or name another reviewer?
- **E2. Question capture.** Should the Hazbot page host the curriculum's questions (GAPS.md §3 unit 0)?
  This plan proceeds **without** them: wildfire's `shown-by` triggers then come only from simulation
  set-up and outcome patterns (engine facts), not from answer choices. Confirm, or ask for a question-capture
  unit first.
- **E3. Who shows the words until the family is on `main`.** Proposed: the page shows the statement in the
  prompt area. A family member holds it on a sign once plan 002's sign actions are dispatcher actions on
  `main` (unit T6 is that switch). Confirm, or wait for the family?
- **E4. Which pages first.** Proposed: **A2P5 (slope)**, then A2P4 (wind) and A2P3 (drought).
  - A2P5 has the Task 25 codebook counts (gravity 15, oxygen at the top 22, fuel at the top 88, of 500
    coded responses).
  - Its `tested_by` experiment (a spark at the base and at the top) works with existing actions.
  - Three of four think-aloud students did not understand slope.

  Confirm, or choose others?
- **E5. Does posing a statement use the `rival` intent**, or a new intent `pose`? Proposed: `rival` for
  misconception statements, and `compare` for knowledge statements set beside a rival. No new intent unless
  the owner asks.
- **E6. Tells.** May a rung-7 `tell` state content? This plan's ladder for statements stops at `ask`,
  which needs no decision. Recorded because GAPS.md §4 Q5 asks it.

## Units

Model and orchestration follow plan 004's convention. The orchestrator verifies each unit's claims before
the box is ticked, and each unit writes `docs/completion/T<n>.md` with a "Not verified" section.

- [x] **T0: Wording review sheet.**
  *(Ticked 2026-12-01. The orchestrator reran every Goal A metric for T0 on the working tree: the
  generator gave `7c60bddffe94552dd4eb604b2299607c9adff31c` on two runs; the sheet has 47 `ST-W` and 6
  `ST-X` rows and 22 ask rows (11 wildfire cards, 2 ask wordings each); the reader exits 1 on the blank
  sheet, naming `ST-W-001`; `npm run test:scripts` passes 36 of 36; `approved-statements.json` does not
  exist. Evidence: `docs/completion/T0.md`.)*
  - **What:** a script generates `docs/pedagogy/review/wildfire-statements.md` from `statements.json` and
    `scaffolds.json`. For each wildfire statement it gives the id, words, node, pages, the responses it
    supports and the card's leads-to text, plus each card's ask wording. It adds an empty "decision" column
    (approve / edit to … / drop).
  - **Owner work:** the owner and teacher fill it in.
  - **Script work:** a second script reads the filled sheet and writes
    `docs/pedagogy/store/approved-statements.json` with each decision, the new wording if edited, the
    reviewer and the date.
  - **Done when:** the generator is byte-stable on two runs, and the reader rejects a sheet whose decision
    cell is blank.
  - **Depends on:** E1.
- [x] **T1: Statements as engine targets of kind `idea`.**
  *(Ticked 2026-12-01 under amendment 15. The orchestrator read the diff and reran the checks on the
  working tree, load average 21: `tsc --noEmit` exits 0 in four packages; Vitest passes contracts 38,
  stage 29, sim-host 109, activity 1159 with 2 skipped; `npm run test:scripts` 40; the generated
  table is `9bd0a577286325232812568a506524490782e8f0` on a rerun and has 53 rows; fixture, schema and
  `docs/pedagogy` diffs exit 0; each of the 53 approved wordings is found in the table and in no other
  `.ts` file under `apps/activity/src` or `packages`. `ST-X-005` and `ST-X-006` have no wildfire page
  and so `pages: []`. Evidence: `docs/completion/T1.md`.)*
  - **What:** a generated contracts table, `packages/contracts/src/statements/wildfire.ts`, holding
    **approved** statements only (id, words, node id, node kind, pages, responses). Generated by a script
    from `approved-statements.json`. Contracts holds types and tables only (K4). `ENGINE_TARGET_IDS` gains
    an `idea` id per approved statement.
  - **Done when:**
    - the table regenerates byte-identically;
    - `npx tsc --noEmit` exits 0 in `packages/contracts`;
    - a test fails if a statement in the table is not `approve` or `edit` in `approved-statements.json`.
- [x] **T2: The statement entry in the record.**
  *(Ticked 2026-12-01 under amendment 9. The orchestrator read the whole diff and reran the checks on
  the working tree, load average 15: `tsc --noEmit` exits 0 in four packages; Vitest passes contracts
  34, stage 29, sim-host 109, activity 1142 with 2 skipped; the fixture
  `fixtures/wildfire-model/evidence-statement.jsonl` is `5764f4e48f2e657fdd5b1e33e295936498ccb11f` on
  two writes; gate C and `schema.json` diffs exit 0; `ST-TEST-1` is in three `*.test.ts` files only. The
  only existing expected values changed are amendment 9's two. Goal A's three end-to-end specs are
  recorded separately in `docs/completion/T2.md`. Evidence: `docs/completion/T2.md`.)*
  - **What:** a new entry kind `statement`, modelled on `ElicitationEntry`: one entry when posed
    (`statementId`, presenter, `supportSeq`) and one when answered. The answer has `response` (`agree`,
    `disagree` or `wonder`), `evidence: EvidenceRef[]` (required for agree and disagree), `prediction` (text
    and frame, required for wonder before any run), and `assistance`. Old records still read (the
    `upgrade.ts` pattern).
  - **Done when:**
    - contract tests for each shape pass;
    - a fixture with one statement posed and answered three ways replays to identical record bytes;
    - existing fixtures under `fixtures/wildfire-model/` are unchanged with `HAZBOT_WRITE_FIXTURES=1`
      (`git diff --exit-code`).
- [x] **T3: The statement card on the wildfire page.**
  *(Ticked 2026-12-01 under amendments 16 and 17. The orchestrator read the card's code and reran the
  unit checks (activity 1176 tests at the time). `apps/activity/e2e/statement.spec.ts` passed three
  consecutive counted runs on `0bcdaea`, each taken alone, loads 5.99, 13.28 and 12.68 at the start.
  Before that it failed two counted runs on `4bb5b4e` at the second run's spark placement; the likely
  cause, the engine opening the graph and moving the terrain under a click point worked out earlier,
  was fixed in the spec with no assertion about the record removed or loosened. Still owed before the
  plan closes: the owner's review of the thirteen card strings in
  `apps/activity/src/features/statement-words.ts`. Evidence: `docs/completion/T3.md`.)*
  - **What:** a card in the prompt area (presenter `activity`; the page asks, owner decision 15) shows the
    approved words and three buttons.
    - Agree or Disagree opens the thinking box's evidence-slot picker; the student must cite a completed
      run. With no completed run, the card says so and offers Wonder.
    - Wonder opens a prediction frame ("If I ____, then ____ will ____ because ____") and records it before
      the next run starts.
    - Nothing presses a simulation control.
  - **Done when:** an e2e spec on A2P5 shows these and the record holds them:
    - posing ST-W for "fire spreads faster downhill" (or its approved successor);
    - answering Wonder, running base and top, and answering Disagree with that run cited;
    - the expected `statement` entries in order;
    - no `action-dispatched` of tier `operate`.
- [x] **T4: Idea-level learner state.**
  *(Ticked 2026-12-01 under amendments 12 and 13. The orchestrator read the diff and reran the checks
  on the working tree, load average 25: `tsc --noEmit` exits 0 in four packages; Vitest passes
  contracts 34, stage 29, sim-host 109, activity 1159 with 2 skipped; `npm run test:scripts` 36; the
  fixture, script-schema and snapshot-schema diffs exit 0 after the fixture tests ran with
  `HAZBOT_WRITE_FIXTURES=1`. No existing expected value changed. Not wired into the live page: no
  caller passes a statement table yet (T1 and T5 do that). Evidence: `docs/completion/T4.md`.)*
  - **What:** `LearnerState` gains `ideas`: per node referenced by an approved statement, the list of
    evidence items. Each item has seq, page, assistance and polarity (supports, refutes, prediction,
    neither). It is derived from the record by a pure function, like the rest of the state.
  - **Rules:**
    - no number on a node;
    - an unobserved node is `not observed`, not empty-and-low;
    - agreeing with a misconception statement is evidence of the response, never a diagnosis;
    - a single set-up pattern (T5) adds an item of polarity `neither` and kind `shown-by`, never a diagnosis.
  - **Done when:**
    - the no-score test is extended to `ideas` and passes;
    - replaying T3's fixture yields the expected `ideas` (a test with the literal expected value);
    - merging across pages keeps the list (a test).
- [x] **T5: Shown-by from engine facts, and the choice of what to pose.**
  *(Ticked 2026-12-02. Both open points in the note below are closed: amendment 18 was built, and the
  end-to-end gate was taken with the policy live on the commit merged with `main`, `727327a`: gate B's
  twelve specs, `statement` and `inspector-ideas` pass. Evidence: `docs/completion/GOAL-B.md`,
  `docs/completion/T5.md`.)*
  *(Built and committed 2026-12-01, NOT ticked. The orchestrator read the policy code and reran the
  unit checks on the working tree, load average 27: `tsc --noEmit` exits 0 in four packages; Vitest
  passes contracts 38, stage 29, sim-host 109, activity 1211 with 2 skipped; `npm run test:scripts` 45;
  fixture, schema, store and e2e-spec diffs exit 0; the no-score test is unedited. Two things keep the
  box open. (1) No end-to-end run has been taken with the policy live: the page now poses a statement
  on a2p3 and a2p5 after a completed run, and gate B's specs and `statement.spec.ts` have not met that.
  (2) A ruling is pending from the owner on whether the engine may raise a control-of-variables
  statement in response to a set-up pattern (the review page "Systems Reasoning Rulings", ruling S7,
  published 2026-12-01): as built, the predicate `zones-differ-on-two-or-more` raises `ST-W-005`
  ahead of other statements on a2p3 after a confounded set-up. **That ruling came the same day and is
  amendment 18; T5 was changed to it and the orchestrator reran the checks: activity 1217 tests with 2
  skipped, script tests 47, fixture, schema and e2e-spec diffs exit 0. Point (2) is closed; point (1)
  remains.** Findings for the owner are in
  `docs/completion/T5.md`: only a2p3 and a2p5 can pose at all (the causal engine is inactive on the
  other nine pages); 3 of 34 wildfire shown-by edges could be built from facts, 25 need the
  curriculum's questions captured; a first visit always gets a misconception statement, and a
  knowledge statement needs a second visit.)*
  - **What, first part:** plan 006's wildfire `shown-by` edges whose observable is a set-up or outcome
    pattern (for example, two sparks in the same zone, or sparks only at the top) become predicates over
    engine facts.
  - **What, second part:** a policy row in `apps/activity/src/engine/policy/` poses a statement (intent
    `rival` or `compare`, E5). It follows FRAMEWORK.md part 7:
    - only a statement whose node has a usable `tested_by` on this page;
    - prefer a knowledge–misconception pair joined by `competes-with`;
    - at most one per page visit;
    - never during a run;
    - inside the existing budget and quiet interval.
  - **Done when:**
    - replaying the E9 replay fixture (`docs/completion/E9-replay.json` style) twice chooses the same
      statements at the same seqs;
    - a test shows no statement is posed while a run is open;
    - a test shows a statement whose `tested_by` is `none_possible` here is never chosen.
- [x] **T6: Family holds the sign (gated on plan 002).**
  *(Ticked 2026-12-02. Its gate opened when plan 008 reached `main` (`ef90156`). The orchestrator
  reran the unit checks on the working tree (contracts 45, activity 1409 with 2 skipped; fixture,
  schema and existing-spec diffs exit 0) and took the gate on `85c048f`:
  `apps/activity/e2e/statement-family.spec.ts` passed there, after two consecutive passes by the T6
  agent; plan 008's `family-actions` spec still passes. The record names the sibling (`sibling` and
  `shownSeq` on a sibling's posing; a page posing is written exactly as before). Findings for the
  owner in `docs/completion/T6.md`: no fallback to the page's card if the sign cannot go up; the
  ask rung's 30 s wait is short beside a 5.5 s entrance, so a slow answer leaves the support
  `timed-out` though the answer is recorded and tied to the posing; the engine choosing by itself to
  pose through a sibling on the live page is unit-tested only. Evidence: `docs/completion/T6.md`,
  `docs/completion/GOAL-B.md`.)*
  - **What:** when the family's sign calls are dispatcher actions on `main`, the poser of an approved
    statement switches from the page to a family member holding a sign with the words (owner decision D6:
    signs carry words). A student's pick of a sign, `family.signPicked`, is recorded as the statement
    response's opening.
  - **Gate:** this unit does not start until plan 002's integration has landed those actions on `main`. If
    it has not by the time T5 is done, the unit is recorded as not started and the plan closes without it.
  - **Done when:** the T3 spec passes with the family as poser and the record names the sibling.
- [x] **T7: Teacher-visible summary (read-only).**
  *(Ticked 2026-12-02. The orchestrator reran the unit checks when it was built (activity 1223 tests
  then) and the spec `apps/activity/e2e/inspector-ideas.spec.ts` passed on `6ce281d` and again on the
  merged commit `727327a`. The existing `inspector.spec.ts` was not edited and passes. Not verified:
  the tab was not looked at by eye in a browser. Evidence: `docs/completion/T7.md`,
  `docs/completion/GOAL-B.md`.)*
  - **What:** the inspector (`apps/activity/src/features/inspector/`) gains a tab listing, per idea node, its
    evidence items with assistance states, and the statements posed and answered. It is read-only, with no
    score and no verdict; it is plan 006's FRAMEWORK part 8 ("what stays with the teacher") in its smallest
    form.
  - **Done when:** the inspector spec shows the T3 fixture's ideas with their seqs.

## Order and parallelism

As amendment 1: Goal A (T0 · T2) → owner review → Goal B (T1 → (T3 · T4) → T5 → T7, and T6 when its
gate opens). No statement words enter the code before the review is done.

## Completion metrics (checkable without judgement)

- Gates A, B and C as plan 004 defines them pass, on the final commit (gate B as amendment 3):
  - `npx tsc --noEmit` in four packages;
  - Vitest in four packages;
  - `npm run test:scripts` (amendment 6);
  - `node scripts/check-no-notify.mjs`;
  - the fixture tests with `git diff --exit-code -- fixtures/wildfire-model`.
- `node scripts/pedagogy-check.mjs` exits 0 (plan 006's stores are not broken by this plan).
- Every statement in `packages/contracts/src/statements/wildfire.ts` is `approve` or `edit` in
  `approved-statements.json` (T1's test).
- The T3 e2e spec passes three times in a row on A2P5 (read as amendment 4).
- The no-score test covers `ideas` and passes.
- No `action-dispatched` entry of tier `operate` in any fixture or spec record (a test over the fixtures).

## Boundaries — do not

- Put any statement or card wording on screen that is not `approve` or `edit` in
  `approved-statements.json`.
- Mark any response right or wrong, show a verdict, or compute a score for a node.
- Operate the simulation, or let a response, a policy row or the family press a control.
- Change flood or Connected Bio behaviour; touch `packages/stage/`, `docs/design/family/`, the family
  worktrees, or branch `family`.
- Call a model API, spend money, or send records anywhere.
- Change plan 006's stores by hand. They are regenerated by their scripts; any change goes into the authored
  files with a note.

**Bail out and report, do not decide:**
- the review (E1) rejects more than half of the A2P5 statements;
- a statement response cannot cite a run without changing the thinking box's recorded shape for
  existing entries;
- a unit would need Hazbot to operate the simulation;
- a fixture's bytes change for a reason not in this plan.

An honest failure is a completion note that says what was tried and what happened.

## Rejected options

- **A separate overlay store for idea state** (plan 006 GAPS.md §3 unit 3 as first written). Rejected:
  the engine already derives `LearnerState` from the record as a pure function. A second store would be a
  second source of truth. Idea state is a new element of `LearnerState` instead (T4).
- **Flood or Connected Bio first.** Rejected: neither can realise the ladder above indicate, flood derives
  no facts, and Connected Bio derives no runs (FRAMEWORK.md part 4). They need GAPS.md's flood and
  Connected Bio units first, which belong to a later plan.
- **Wait for the family before posing any statement.** Rejected as the default (E3): the page can pose
  statements now, and the family takes over in T6 when its actions land. The owner may choose to wait.
- **A "run as a target" unit before statements.** Rejected: a response cites a run through the existing
  `EvidenceRef`; Hazbot pointing at a run is a separate, later need (GAPS.md marker
  `saved-run comparison (plan 005)`).
- **Statements phrased by a model at run time.** Rejected for this plan: model use is governed by the
  requirements document §4.6, and the wording gate (E1) requires fixed, reviewed words.
- **Posing every statement a page has.** Rejected: FRAMEWORK.md part 7 says pose rarely, and the HASBot
  finding is that repeated statements irritate (`docs/research/pedagogy/3-publications.md`).

## Risks

- **The review may change much of the wording.** T1 reads only approved words, so later units are
  insulated; the A2P5 bail-out covers the extreme.
- **The thinking box's evidence picker may not suit a statement card.** T3 then records the gap. It does
  not reshape existing entries (bail-out).
- **The family's integration may slip.** T6 is gated and optional, so the plan closes without it.
- **Few statements may be posed** once the part 7 rules apply (usable tests, one per visit). That is
  intended. T5's replay shows the actual rate, which is a finding for the owner.
