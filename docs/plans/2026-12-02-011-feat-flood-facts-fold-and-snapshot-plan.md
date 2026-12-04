---
title: "feat: a page-side facts fold and snapshot for flood, with no rule of ours deciding anything"
type: feat
status: approved by the owner on 2026-12-02 with every recommendation in "Owner decisions" taken; execution started the same day
date: 2026-12-02
---

# feat: flood's page-side facts fold and snapshot

**Draft, written 2026-12-02 by the session orchestrating plans 005, 009 and 010 (Fable 5.2), in repo
`/Users/chaddorsey/Dropbox/dev/hazbot`, worktree `~/.hazbot-worktrees/reporting`, branch `reporting`.
It governs nothing until the owner approves it and answers "Owner decisions". Nothing in it has been
executed.**

**The goal in one sentence:** give flood pages a derived, tested account of what a student has run,
varied and consulted (and, in a second tier, what each run showed), exposed as a snapshot that a
script or a model can read to choose an approved flood statement, without any rule of ours deciding
when or which.

## Approval (2026-12-02)

The orchestrator put the eleven decisions D1 to D11 to the owner with a recommendation on each and
said that "go with your recommendations" would approve them all. The owner answered: "Go with your
recommendations on the flood fold." So:

- **The plan is approved**, and each of D1 to D11 is decided as its recommendation reads in "Owner
  decisions needed first" below: the first option stated in each. In particular D8 gives leave to add
  one evidence kind for the time course and to change the pinned `EVIDENCE_KINDS` test for it, and
  D10 says reading the simulation's own dataset at a run's end, pressing nothing, is within "our code
  never operates a simulation".
- **D4 still needs the owner once more:** the page table (F1) is drafted by the orchestrator and
  reviewed by the owner as a sheet before F3 starts.
  **Done 2026-12-02:** the owner reviewed it through seven questions; the answers are in
  `docs/completion/011-F1.md`, "The owner's review". Two of them add to unit F6: measure, in the
  running simulation, which storm-length and rain options each of a1p7, a2p6, a5p4 and a5p5 really
  offers (the embed links' `?`-prefixed parameters), and the days recorded for Short and Very Long.
- **Where the work happens:** worktree `~/.hazbot-worktrees/flood-facts`, branch `flood-facts`,
  created from `reporting`. Unit C13 of plan 010 (statements on flood) was still uncommitted on
  `reporting` when this plan started; F4 reads C13's entries, so `reporting` is merged into
  `flood-facts` before F4.
- The words "Draft" and "governs nothing until the owner approves it" in the header below are
  superseded by this section.

## Correction (2026-12-02): finding 5 below is wrong

Finding 5 says flood's statements have no `tested_by`, `shown-by` or `competes-with` data. They do.
`docs/pedagogy/store/misconceptions.json` holds 26 flood misconception nodes, each with `tested_by`,
and 32 `competes-with` and 26 `shown-by` edges on them (counted by the orchestrator from the JSON on
2026-12-02, after the claims-map inventory reported it:
`docs/REPORT-2026-12-02-claims-map-inventory.md`, headline finding 4). What flood lacks is the
generated code table and the predicates that wildfire has in
`packages/contracts/src/statements/wildfire-nodes.ts`. The original finding came from the facts-fold
assessment, which looked in the code and not in the store. Consequences: this plan's exclusion "no
node table for flood statements" still stands as scope (that table is unit G5 of plan 012, a draft),
but its stated reason, that the data would have to be authored, does not; and D11's "a ranking needs
a flood node table, which this plan does not build" is true only of the code table.

## Why this plan exists

On 2026-12-02 the owner asked what "flood has no engine" means, how wildfire derives its facts, what
a model would need to drive in a pedagogically useful way, and then: "How do we get the page-side
facts fold?" and "yes please" to an assessment and a drafted plan. The assessment was done read-only
the same day on branch `reporting` (HEAD `be3512a`, with unit C13's uncommitted work in the tree).
Its findings, each checked against file and line by the assessing agent and summarised here:

1. **Wildfire's facts fold is wildfire-shaped at every level.** The `Facts` type is zone-based
   (`RunSetupFacts`, `packages/contracts/src/engine.ts`); `apps/activity/src/engine/facts/index.ts`
   is hard-wired to wildfire's run tracker, zone comparison, research coding and a two-page table
   (`facts/pages.ts`: only `a2p3` and `a2p5`). Reusable as they stand: the generic run derivation
   `deriveRunCores`/`deriveRunsWith` (`apps/activity/src/evidence/runs.ts`), the thinking, supports
   and elicitation folds, and the panel-interval pattern in `facts/view.ts`. So flood needs its own
   fold and its own types; it cannot be "wildfire's fold with flood data".
2. **Flood already has the first layer.** `apps/activity/src/sims/flooding-model/run-lifecycle.ts`
   and `run-data.ts` give runs with a set-up (rain amount, storm length, starting water level, time
   period, levees at Start) and an outcome.
3. **Part of the second layer exists, in the reporting layer only.**
   `sims/flooding-model/reporting/extractor.ts` and `dimensions.ts` hold a run's five settings
   (`floodCase`, `FLOOD_SETTINGS`), a coverage-like loop and a loop over displays consulted. They are
   pure and depend only on page-side code. The pairwise-difference helpers are in
   `packages/reporting/src/runsets.ts`, which the page may not import
   (`apps/activity/src/sims/reporting-boundary.test.ts`); they are about 25 lines.
4. **A flood run's logged outcome is nearly empty.** `SimulationEnded{ByItself}` carries the flooded
   area at the end of the 14-day run, which is 0 on all five natural ends captured because the water
   has drained (`docs/completion/S3.md`, `S5.md`). No peak and no time course are in the record. The
   simulation's own dataset (`window.stores.floodAreaDataset`, one point per simulated hour,
   `docs/sims/flooding-model/INVENTORY.md`) is reachable from our page without a patch and without
   pressing anything, but nothing reads it and the read has never been tried.
5. **Flood has no node table.** There is no `tested_by`, `shown-by` or `competes-with` data for
   flood's 31 approved statements, so wildfire's statement chooser cannot run on flood.
6. **The existing snapshot cannot carry flood facts.** Its schema is exact on wildfire's fact keys
   and its builder needs a ladder state. Its bytes are pinned by a test.
7. **Flood's fixtures are thin.** Seven streams, five completed runs, all with end area 0, and no
   stream with two completed runs. Nothing real shows a difference between runs.
8. **The curriculum is already mined** (`docs/pedagogy/flooding-model/PAGES.md`,
   `docs/pedagogy/store/lesson.json`): what each of flood's nine pages asks is known and is tabulated
   in "The nine pages" below. No code-readable table holds it.

## What this plan does not do

- No policy table and no rule of ours that decides when to pose or which statement. `engine=causal`
  stays refused on flood (pinned by `features/engine.test.ts` and
  `sims/flooding-model/adapter.test.ts`).
- No change to wildfire's `Facts`, `LearnerState`, fixtures, `snapshot.schema.json` or
  `FRAME_VARIABLES`.
- No model call, no spending, no student data copied in.
- Nothing that operates the flood simulation: no press of a tab, button or slider.
- No node table for flood statements (finding 5): that is authored pedagogy and belongs to a later
  plan with the owner's review.
- No replay of flood runs (a 14-day run takes 14 to 20 minutes and mid-run levee changes are not
  logged with times).

## The nine pages (from the mined curriculum; the source of F1's table)

| Page | What it asks | Inputs it exposes |
|---|---|---|
| a1p7 Flood Explorer | Set rain heavy, duration long, water level medium; compare a prediction with the run. | past; no levees; maps and graph. |
| a2p1 Let it Rain | Run several storms, varying rain amount and storm duration; water level stays medium. | as a1p7. |
| a2p6 Starting Water Level | Rain heavy, duration medium; three runs at low, medium, high water level; read the three gauges. | gauges 1 to 3; no levees. |
| a3p4 Local effects | Run Silver City (present) at heavy, long, high and compare with a given picture of Silverton (past). | present; permeability map; gauges. |
| a4p5 Levees | Find where it floods at heavy, long, high; place levees to protect the hospital. | present; up to 10 levees. |
| a4p7 Can you protect everyone? | Several runs at heavy, long, medium; levees on one or both banks. | up to 10 levees. |
| a5p2 Extreme Rainfall | Two runs: heavy/long/high, then extreme/very long/high. | extreme rain and very long storm available. |
| a5p4 Future problems | Run the future map at heavy, long, high and compare with a given picture of the present. | future; no levees. |
| a5p5 Future floods | Place 10 levees at extreme, long, medium to protect as many people as possible. | future; up to 10 levees. |

## Units

Models follow the pattern of plans 007 and 009: Opus 5.5 for anything that changes contracts, the
record or shared code; Sonnet 5.5 for fixtures and tables; the orchestrator (Fable 5.2) verifies
every claim by running the tests and keeps amendments and bail-outs. Each unit writes
`docs/completion/011-F<n>.md` with a "Not verified" section.

### Tier 1: what the student ran, varied and consulted (no new capture)

- [x] **F1: The flood page table.** A const table in contracts, one row per flood page: the settings
  the page asks the student to vary, the settings it prescribes and at what values, the values each
  setting offers on that page (from `pages.json`), whether levees are available, which displays
  exist, and whether the page's comparison is with a run or with a given picture (a3p4, a5p4).
  Authored from "The nine pages"; the owner reviews it before F3.
  **Done when:** a test checks every page in `pages.json` has a row and every offered value agrees
  with that page's parameters; the table is printed as a review sheet for the owner.
- [x] **F2: Shared set-up and difference code.** Move `FLOOD_SETTINGS`, `floodCase` and the setting
  dimension table from `reporting/` to a page-side module `sims/flooding-model/facts/`; add the
  pairwise difference there (per owner decision D1 to D3); the extractor imports it.
  **Done when:** the extractor's tests pass unedited; the C8 replay output is identical (sha1 of the
  default replay unchanged); the boundary and import-graph tests pass unedited.
- [x] **F3: The fold.** `deriveFloodFacts(entries, page)`, pure, on `deriveRunCores` and
  `floodRunData`: completed, abandoned and open runs; for each run its settings, what differs from
  the previous run, repeats; coverage per setting against F1's table (values used, values offered,
  runs that changed exactly one setting, runs at the page's prescribed values); displays consulted
  (graph, each gauge, time slider, map layers, levee mode, a pause mid-run), each with the run it
  followed. New types in contracts (`FloodFacts` and its parts); wildfire's types untouched.
  **Done when:** new fixtures F5 yield literal expected facts; a no-score test covers `FloodFacts`
  (no field is a score, level, percentage or average); every existing test passes unedited.
- [x] **F4: The flood snapshot and its mount.** A separate `FloodSnapshot` type, builder and JSON
  schema (its own file; wildfire's schema bytes unchanged) holding the facts, the page's row from F1,
  the answers to statements so far (C13's entries) and the menu of approved statement ids for the
  page. Mounted behind a URL switch that defaults off, exposed on the page's debug handle. No typed
  student text in it. No proposer: who reads it is a later decision.
  **Done when:** the schema regenerates to identical bytes twice; a test shows the snapshot holds no
  text field longer than the existing per-field limit and no session id; with the switch off nothing
  is mounted; an end-to-end test on a flood page completes a run and finds the snapshot's run count
  and settings equal to the record's.
- [x] **F5: Fixtures.** Three to five flood records with two or more completed runs each, covering
  one-setting changes, a two-setting change, a repeat, and a levee change. Synthetic streams built as
  `extractor.test.ts` builds them, clearly named as synthetic, plus at least one real captured
  two-run stream if a capture run can be taken (each real run is 14 to 20 minutes).
  **Done when:** each fixture has a committed expected-facts file and the write-then-diff check
  leaves it unchanged.

### Tier 2: what a run showed

- [x] **F6: Probe the simulation's own dataset** (as plan 005's V0 probed the canvas). At a run's
  natural end, read `window.stores.floodAreaDataset` and the gauge dataset from our page, with the
  Graph tab open and with another tab open, after a scrub, and after Restart. No press of anything.
  **Done when:** `011-F6.md` states "the time course can be read at a run's end without operating the
  simulation" with the measured series for one run on a1p7 (S3 measured peak 1,376 acres at day
  3.96), or gives the evidence that it cannot.
- [x] **F7: Record the time course** (only if F6 succeeds). A new record entry written at a run's
  natural end, holding the hourly flooded area and gauge series; derived facts: peak area, day of
  peak, days flooded (owner decision D6). This adds an evidence kind and changes the pinned
  `EVIDENCE_KINDS` test; it needs the owner's leave (D8).
  **Done when:** an end-to-end test completes a run and finds one such entry whose peak is within the
  tolerance of D6 of the graph's own reading; the fold's outcome facts for F5's real fixture equal a
  committed expected value; existing records and exports still read.

### Tier 3: the student's words on flood

- [x] **F8: A place for words.** A free-text box on flood with no sentence frame (the existing
  `thinking` entry allows a null frame), behind the same switch as F4. Wildfire's framed box and
  `FRAME_VARIABLES` are untouched.
  **Done when:** an end-to-end test writes and revises a thought on a flood page and the record holds
  the versions; the fold's `thinking` fact carries the latest version's seq; the reporting extractor's
  thinking items fire on flood.
  **Amendment 2026-12-03 (orchestrator):** the `thinking` fact is a field of `FloodFacts` and so of the
  flood snapshot (`facts.thinking`: `versionSeqs`, `latestSeq`, `latestVersion`; seqs and a version
  number only, never words). F8 first shipped it as a separate reader because F4 had pinned "no
  `thinking` under `facts`" (`snapshot.test.ts`), the snapshot schema, `no-score.test.ts`'s numeric table
  and seven expected-facts files; the plan's wording "the fold's `thinking` fact" governs, so exactly
  those pins were changed (see `docs/completion/011-F8.md`, "Follow-up"). `floodOffer.thinkingBox` is unchanged.

**Order:** owner decisions → F1 → F2 → F3 · F5 → F4; then F6 → F7; F8 at any point after F4. The plan
may be stopped after tier 1 or tier 2.

## Owner decisions needed first

Each has the orchestrator's recommendation first.

- **D1. What is a difference between two runs?** Recommended: the five settings compared for
  equality, plus a direction where the setting is ordered (rain light < medium < heavy < extreme;
  water level low < medium < high; time period past < present < future; storm length in days), so a
  fact can say "more rain", not only "different rain". Alternative: equality only.
- **D2. Rain amount and storm length: one setting or two?** Recommended: two settings; a page may
  name both as its targets (a2p1 does). Alternative: one combined "storm".
- **D3. Levees: when do two runs differ?** Recommended: by the set of positions at Start plus any
  levee present at the end (a levee placed mid-run appears only in the end outcome), reported as
  count and positions; any change is a difference. Alternatives: count only; per bank (needs bank
  data the repository does not hold).
- **D4. The page table (F1).** Recommended: the orchestrator drafts it from "The nine pages" and the
  owner reviews it as a sheet, as flood's statements were reviewed.
- **D5. A run at the page's prescribed values.** Recommended: recorded as a fact ("ran the page's
  given settings"), never as a requirement.
- **D6. Outcome definitions (tier 2).** Recommended: peak area, day of peak, and days flooded as
  days with area above 1 acre (the threshold S3 used); two runs' outcomes are "the same" only when
  equal after rounding to whole acres.
- **D7. Pages that compare with a given picture (a3p4, a5p4).** Recommended: the facts say the
  comparison target is outside the record; the picture's published numbers are not typed in.
- **D8. Leave to add one evidence kind for the time course (F7)**, changing the pinned
  `EVIDENCE_KINDS` test, as allowed for plans 007, 005 and C11.
- **D9. The switch.** Recommended: a new URL switch for the facts and snapshot, default off;
  `engine=causal` stays refused on flood.
- **D10. Is reading the simulation's own dataset at a run's end acceptable** under "our code never
  operates a simulation"? It presses nothing and changes nothing; it reads a value the simulation
  already holds. Recommended: yes.
- **D11. Which statements appear in the snapshot's menu?** Recommended: the page's own approved
  statements, all of them, with no ranking. A ranking needs a flood node table, which this plan does
  not build.

## Completion metrics (checkable without judgement)

- Gate A as plan 010 runs it (five packages), with Vitest counts not below the counts in the last
  completion note on branch `reporting` when the plan starts; `npm run test:scripts`,
  `node scripts/check-no-notify.mjs` and `node scripts/pedagogy-check.mjs` exit 0.
- `git diff --exit-code -- fixtures/wildfire-model apps/activity/src/engine/external/snapshot.schema.json`
  exits 0 on the final commit.
- The C8 replay's default output is byte-identical before and after F2.
- Every unit's "Done when" tests pass; each new end-to-end spec passes three times, one at a time.
- The existing flood specs (`flood-boots`, `flood-runs`, `flood-actions`) pass unedited.
- No `action-dispatched` of tier `operate` in any fixture or spec record.

## Boundaries — do not

- Add a policy row, a chooser or any rule that decides when or which.
- Press, drag or set anything in the flood simulation; open a tab to make a read possible.
- Change wildfire's facts, state, fixtures, snapshot schema or thinking box.
- Put a score, level, percentage or verdict in any fact.
- Put a student's typed words or a session id in the snapshot; send a snapshot anywhere.
- Author a node table for flood statements, or reword an approved statement.
- Copy student data in; call a model; spend money.

**Bail out and report — do not decide:**
- the dataset read in F6 needs a tab opened, a patch to the simulation, or returns a series that
  does not match the graph;
- F2 cannot move the shared code without changing the replay's output or an existing expected value;
- a fact cannot be derived without a rule about what the student should have done;
- an existing test passes only with a changed expected value (other than D8's, if granted);
- any spending.

An honest failure is a completion note that says what was tried and what happened.

## Rejected options

- **Reuse wildfire's fold with flood data.** Rejected: finding 1; the types are zone-based.
- **Add an `engine` member to the flood adapter so `engine=causal` mounts.** Rejected: it would
  bring the policy table and the wildfire-bound thinking box, and two pinned tests refuse it.
- **Widen the existing snapshot schema to carry either simulation's facts.** Rejected: it changes
  pinned bytes; a separate flood snapshot costs less and risks nothing on wildfire.
- **Recover a run's time course by replaying it from the logged inputs.** Rejected: 14 to 20
  minutes per run, a second simulation instance, and wrong whenever a levee was changed mid-run.
- **Read the time course from the graph on screen.** Rejected as the main route: it works only while
  the Graph tab is open, and opening the tab would be operating the simulation.
- **Derive the facts' definitions from a dataset of earlier student sessions before writing any
  code.** Not rejected, deferred: the owner raised such a dataset on 2026-12-02; its contents are not
  known to this session. If it is made available, an aggregate, in-place reading of it should inform
  D1 to D3 and D6 and supply real multi-run records for F5.

## Risks

- **F6 is untried.** If the dataset cannot be read at a run's end, tier 2 stops and flood's
  snapshot can say what was run and consulted but never what a run showed.
- **Synthetic fixtures.** Until real two-run flood records exist, the fold is tested against streams
  we wrote ourselves.
- **Three branches add record kinds** (`reporting`: `opening`; `saved-runs`: `saved`, `unsaved`,
  `attachment`; this plan's F7). Each merge must keep them all and repin the count.
- **Unit C13** (statements on flood) was in progress when this was drafted; F4 reads its entries. If
  C13's shape differs from what is described here, amend this plan first.
