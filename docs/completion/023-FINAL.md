# 023-FINAL — the close of plan 023 (Evolution Readiness curriculum)

QUEUE: PASSED

Written 2026-12-09 by the orchestrator (Claude Fable 5.2) in `/Users/chaddorsey/.hazbot-worktrees/evo-curr`, branch
`evolution-readiness-curriculum`, at `3b08e844 merge: main (58e16bbf) into evolution-readiness-curriculum (three conflicts, both sides kept: replay.ts, pedagogy-scaffold-wording.mjs and its test)` (the commit before this note). The plan,
`docs/plans/2026-12-09-023-feat-evolution-readiness-curriculum-plan.md`, governs. **Merged into `main` on 2026-12-09 at the owner's word ("let's merge into main"; see "The merge into `main`" below);
nothing was pushed; no remote exists. Nothing is approved by the owner: every statement, question, claim, triad, wording row, context deck, tour and
affordance is PROPOSED and shows only with `drafts=1`. The page sequence is PROVISIONAL.** The owner's page is
`docs/completion/023-review/index.html`.

## The queue (plan section 9: two submissions, never awaited)

Both were submitted through `tools/e2e/run-queue.sh` from `apps/activity` with `PORT=5391`. Files are in
`/tmp/hazbot-e2e/`.

**Q1** (`e2e-ec-q1-summary.txt`; `ec-pages ec-question ec-statements ec-open ec-tours`, one at a time):

```
ec-pages exit=0 start=20:26 waited=0s dur=23s commit=7e7e6763 renderer=default warm=0 workers=1 load=14.97 -> 12.68 ::   21 passed (21.4s);
ec-question exit=0 start=20:26 waited=12s dur=4s commit=7e7e6763 renderer=default warm=0 workers=1 load=10.99 -> 12.35 ::   2 passed (3.8s);
ec-statements exit=0 start=20:27 waited=48s dur=25s commit=cfc6762e renderer=default warm=0 workers=1 load=7.14 -> 6.84 ::   1 passed (24.7s);
ec-open exit=0 start=20:28 waited=0s dur=4s commit=cfc6762e renderer=default warm=0 workers=1 load=7.35 -> 7.35 ::   1 passed (3.7s);
ec-tours exit=0 start=20:28 waited=0s dur=33s commit=cfc6762e renderer=default warm=0 workers=1 load=8.12 -> 27.86 ::   2 passed (31.8s);
DONE
```

Q1 status file (`e2e-ec-q1-status.txt`) as it stands: `2026-12-09T20:28:59 DONE`

**Q2** (`e2e-ec-q2-summary.txt`; `GROUP=1`, the five `ec-*` specs plus UNEDITED `er-boots sim-boots flood-boots lab-boots`;
`git diff ce5e2194 HEAD` over those four spec files is empty):

```
group:ec-pages+ec-question+ec-statements+ec-open+ec-tours+er-boots+sim-boots+flood-boots+lab-boots exit=0 start=20:30 waited=116s dur=114s commit=fa533592 renderer=default warm=0 workers=1 load=11.49 -> 8.41 ::   35 passed (1.9m);
DONE
```

Q2 status file (`e2e-ec-q2-status.txt`) as it stands: `2026-12-09T20:32:35 DONE`

The bundles under `apps/activity/public/sim/` (ignored by git) were copied from plan 022's worktree
`/Users/chaddorsey/.hazbot-worktrees/evo` at `ce5e2194`, where they were built from the patched upstream clones; this
worktree's own `upstream/evolution-readiness` clone lacks plan 022's later patches, and syncing it would have meant a
network fetch this plan avoids.

## The merge into `main` (after the close, at the owner's word)

The goal closed with `QUEUE: OPEN` at `fa533592`; Q2 then finished (35 passed), so this note now says PASSED. The owner
then said: "remove the ec-4 through ec-10 worktrees and let's merge into main". `main` (`58e16bbf`, 138 commits past
this branch's base) was merged into this branch first: three conflicts, both sides kept
(`apps/activity/src/sims/reporting-replay/replay.ts`, `scripts/pedagogy-scaffold-wording.mjs` and its test). On that
tree: gate N all 19 steps exit 0 (activity 4911 passed, 23 skipped; scripts 449 pass, 0 fail, 2 skipped); gate F
diff empty; replay sha1 `63b903c0bc9c6e8f52d9b4518267c2f6a187923a` and H2
`cdd032f38a140ade9ff38dda8ef67aef774323b3`, both equal to `main`'s own recorded values (the `flood-engine` merge moved
them from EC0's; the gate table below is the pre-merge tree's). `scripts/er-additive.test.mjs` passed against
`58e16bbf` at the merge (`495f2568`) and was then retired 2026-12-09 after the merge into `main`, at the owner's word: its job (proving plan 023 only added records to the shared stores) ended at the merge, and a fixed base commit fails on the next legitimate change to another curriculum's stores.
**No browser run was made on the tree merged with `main`.**

## Units

| Unit | Tick | What | Note |
|---|---|---|---|
| EC0 | ticked | base, inputs, baseline | `docs/completion/023-EC0.md` |
| EC1 | ticked | sources and the curriculum inventory | `docs/completion/023-EC1.md` |
| EC2 | ticked | the pipeline takes a third curriculum | `docs/completion/023-EC2.md` |
| EC3 | ticked | learning points, misconceptions, statements, central questions | `docs/completion/023-EC3.md` |
| EC7 | ticked | the facts fold and the reading set | `docs/completion/023-EC7.md` |
| EC4 | ticked | the independent review | `docs/completion/023-EC4.md` |
| EC5 | ticked | claim records, reveal, dependencies, the map | `docs/completion/023-EC5.md` |
| EC6 | ticked | the family: triads and sign wordings | `docs/completion/023-EC6.md` |
| EC8 | ticked | the words of the scaffolding | `docs/completion/023-EC8.md` |
| EC9 | ticked | wiring: situations, starters, tours, attachment | `docs/completion/023-EC9.md` |
| EC10 | ticked | the reporting extractor | `docs/completion/023-EC10.md` |
| EC11 | ticked with this note | the owner's page, the final queue run, close | this file |

## Gates on the final tree (merge of `evolution-readiness` at `ce5e2194`, then EC11's commit)

| Gate | Result |
|---|---|
| N | all 19 steps exit 0: `tsc` ×5, vitest ×4 (activity 4661 passed, 23 skipped), `test:scripts` 443 tests, 441 pass, 0 fail, 2 skipped, `check-no-notify`, `pedagogy-check` (32 checks; the first 21 `--list` lines byte-identical to the block saved before EC2), the seven `--check` scripts |
| F | `HAZBOT_WRITE_FIXTURES=1 npx vitest run` exit 0; `git diff --exit-code -- fixtures/` exit 0 |
| O | `gateO.sh` against `ce5e2194` rc=0 (no other curriculum's file differs; `scripts/er-additive.test.mjs` passes against B0 `0007ba9a`) |
| P | replay sha1 `2ba4fae3a1b18c37aed4e1cd2f452ecf7708ea18`, flood H2 `646a7c5f983f7121fccd4192191aeafa0ca887f2`: both equal EC0's |
| R1 | `check-no-notify` exit 0; no Concord host name in any file this plan changed under `apps/`, `packages/`, `scripts/`, `fixtures/`, `assets/` |

`node --test scripts/er-review-page.test.mjs`: 5 pass.

## The reconcile script

`node scripts/er-curriculum-reconcile.mjs` (exit 0):

```
ABSENT: no concord-sequence-*.json or concord-activity-*.json in docs/sims/evolution-readiness/inputs; the provisional table stands
```

`docs/sims/evolution-readiness/inputs/STATE.json` says `ABSENT`: no export is on this machine. That is recorded, not a
failure.

## Merges of plan 022 (`evolution-readiness`), one way

`0007ba9a` (B0, at `12d8fff`), `ccc32da4` (B1, at `1394bfd8`), `7e7e6763` (B2, at `ce5e2194`: plan 022 finished, its
`022-FINAL.md` records 43 browser tests passed). Ledger: `docs/completion/023-QUEUE.md`.

## Items awaiting plan 022

None is open: plan 022 finished and is merged. Two things plan 022 built are still not used by this curriculum, both
recorded: ER3's state hook writes no state entry to the record, so the facts fold's state layer reads nothing live
(BG27, `023-EC9.md`); and ER3 says a run is over only when it completes, while the situations reader also counts a
pause (BG43).

## What failed honestly

1. **EC9, one "Done when" line of the plan is not met** (BG43): "on a10p1 with `variables: ["foxes"]` the first
   statement posed has foxes among its causes". No claim in `EVO_CLAIM_MAP` has `foxes` among its causes and a10p1's
   model has no foxes. The mechanism is shown with `["removed"]` (first card `ST-E-049`). The line was not reworded.
   EC9 is ticked on the goal statement's metrics; this line stands as failed.
2. **The reader and the live card disagree on when a run is over** (BG43): on 14 of the 24 streams the reader's first
   card comes before any completed run; the browser spec presses Pause, then Reset. A product decision.
3. **Two gaps in shared code were worked around, not fixed** (BG39, BG40; a third, BG44, for tours):
   `apps/activity/src/evidence/question.ts` accepts only `a<n>` activities; `apps/activity/src/features/question.ts`
   and `features/tour-mount.ts` do not read a curriculum's `drafts`. The workarounds live in this plan's own files.
4. **Five card wordings cannot be measured by the sign fit check** (BG42): plan 008's metrics have no width for
   capital G, E, L, B; five sign wordings stand in.
5. **`TR-E-07` cannot be posed** until the owner enters its rival `PROP-E-R1` (BG42).
6. **The paper could not be fetched** (BG21): the publisher served a challenge page; the plan's fallback applied.
7. **Records are extracted and scored but not weighed, replayed or shown in the dashboard** (BG36; section 4).
8. **`ST-E-041` was dropped** and six rows were reworded or lost a page after the agent review's first round (BG32–34).

## Left out by plan section 4 (rejected, so not re-proposed)

Fetching from any Concord host; waiting for the export; ten questions or one; page ids by investigation; a separate
open page and `openPages`; curriculum pages for `dam-plants`, `hawk-rabbit-snow`, `hawk-rabbit-brown`; a causal engine;
`approve` rows or the owner named as reviewer; a defaults profile; Teacher Edition and guidance stores; regenerating
any flood or wildfire table; attaching the curriculum at the start; streams under `fixtures/`; merging `flood-engine`;
the opening, resource cards, the ladder, the fade, saved runs; the teacher dashboard; Playwright per unit; changing a
model's message strings.

## Every best guess (plan section 5 has each one's reason, evidence and what changes if overruled)

| # | Guess (first words) |
|---|---|
| BG1 | The curriculum is the ten activities of the 2013 paper, in its order |
| BG2 | Each activity embeds the incarnations of section 1.2's table |
| BG3 | Ten activities are combined into four investigations and open exploration |
| BG4 | The three incarnations outside the sequence get no curriculum page |
| BG5 | Grade 4: the reading bar of D9 and the word choices of section 2.3 |
| BG6 | Base is `main` plus `evolution-readiness`; open exploration uses the question, the chips and relevance that `main` has (plan 021 OX2, OX3), not OX4 to OX9 |
| BG7 | The published paper may be fetched anonymously from its publisher and saved as text |
| BG8 | Our words never say one plant or animal "evolves" or "adapts", though the model's own messages do ("the plants could evolve") |
| BG9 | Claims are settled "in the model" even where the model fakes a mechanism (the hawk's coin flip for white rabbits; silent top-ups); such claims are flagged `model-mechanism-differs` in the claim record's `flags` and shown to the ow… |
| BG10 | Review URLs, not a profile: the owner's page lists one URL per page with the switches and `drafts=1` |
| BG11 | The offline classroom activities of the project (clip birds, the timeline, Fast Plants) are not represented |
| BG12 | A test outside section 7's list that fails only because Evolution Readiness rows were added (its expected value differs from the received one by Evolution Readiness ids only, or by a count equal to the rows added) is edited as a n… |
| BG13 | (EC2) Lesson pages of Evolution Readiness are the keys of the authored lesson file's `pages` (page-table ids), not all 21 automatically; an empty file adds nothing to `lesson.json` |
| BG14 | (EC2) Statement pages are written `lesson:E:<page id>` in the authored store; the generated table maps them to bare page ids |
| BG15 | (EC2) `drafts` lists all nine D3 content members from EC2 on, including members not yet present |
| BG16 | (EC2) The `statements` member is attached in EC2 over the empty generated table; `questions` is wired later |
| BG17 | (EC2) A page's confidence copies its activity's confidence of section 1.2 |
| BG18 | (orchestrator, after EC2) The `ST-E-` entries of `authored/claim-kinds.json` (and the regenerated `claim-kinds.ts`, `claim-kinds.generated.ts`, `docs/pedagogy/CT-EVIDENCE-MATRIX.md`) are brought forward from EC5 into EC3's merge s… |
| BG19 | (orchestrator, after EC2) EC6 appends the export lines for `triads-evo.ts` and `sign-wordings-evo.ts` to `packages/contracts/src/index.ts` (section 7 named EC2, EC5, EC8 only) |
| BG20 | (orchestrator, after EC2) The curriculum's `questions` member is wired in EC8, which writes its wording rows; the rows are read through a cast or a new sibling type in a file of this plan's own, never by editing flood's generated … |
| BG21 | (EC1) The paper could not be fetched anonymously (the publisher served a "Client Challenge" page); the file is absent, the failed row is in `docs/pedagogy/fetch-log.tsv`, and every learning point is `basis: "inferred"`, `inferred_… |
| BG22 | (EC1) A model "message string" is a string literal passed to a message-box call (plus one conditional suffix in `five-sunlight-one-plant`); labels and axis titles are excluded; `mountain-sunlight-variation-chart` shares `mountain-… |
| BG23 | (EC3) `scripts/pedagogy-gaps.mjs` gains the short name `E` and the group `evolution-readiness`, and `docs/pedagogy/GAPS.md` is regenerated (a named edit to a shared script that section 7 did not list) |
| BG24 | (EC3) "Two statements on one node with the same relation" = same node and word overlap of at least 0.6, or the orchestrator's reading; a node may carry several statements when each is tested in a different living system |
| BG25 | (EC3) No learning point for "runs differ by chance" (`MC-X-single-run` serves it); "classification of organisms" is folded into `LP-E-C3`, `LP-E-C4`; need-driven change is `LP-E-C9`'s rival and is not listed on a9p2 |
| BG26 | (EC3) Authors cite the pinned clone in `inferred_from` where `model-rules/` was thin; EC5 extends `model-rules/<id>.md` with the lines its claim records quote |
| BG27 | (EC7) Plan 022's ER3 has not committed how model state enters the record; the fold reads it from any non-event entry that carries a K10 `state` field, and `stateOfEntry` in `facts/state-read.ts` is the one place to change. Streams… |
| BG28 | (EC7) A paused run counts as closed (K11's paused/completed distinction is kept; a resume continues the same run) |
| BG29 | (EC7) The starter vocabulary has 12 setting ids and 7 outcomes (the 27 verdicts grouped under 5, plus 2 state outcomes); verdict ids are one per distinct meaning, prompts and trailing parts of multi-part messages map to `none` |
| BG30 | (EC7) Streams quote `messages.json` strings verbatim, so `a9p1-hunt-twice` shows the "caught" message with its `#{…}` placeholders unfilled and `a6p2-more-rabbits` only the first part of a four-part message; the verdict matcher al… |
| BG31 | (EC7) `er-fold` has `facts: null` (as the Lab's set); one branch each was needed in `claims/runs.ts` (`erPage`), `claims/experiences.ts` (`ER_READERS`, `EXP-E-ran`) and `claims/state.ts` (graph display), each marked `Plan 023, uni… |
| BG32 | (EC4; the reviewer's note calls it BG27) For a central question, rubric line 2 means "the model on its pages can answer it, with the rules named" |
| BG33 | (EC4; the note's BG28) A row fails rubric line 2 on a page where the model's hidden population controller makes a misconception true (`ST-E-047` on a9p2) or makes a knowledge claim false for organisms it keeps immortal (`ST-E-028`… |
| BG34 | (EC4; the note's BG29) `docs/pedagogy/review/central-questions-evo.md` is written by hand in the flood sheet's form (no generator writes it); `ST-E-041` was dropped by the author after round 1 and ids are not renumbered (49 statem… |
| BG35 | (orchestrator) EC8 and EC10 are started once their dependencies of section 11 are met (EC4 and EC7 for EC8; EC7 for EC10), beside EC5, on the session-2 merge `ccc32da4`; EC6 and EC9 wait for EC5. The "immediately before EC9" merge… |
| BG36 | (EC10; the note's EC10-1 to EC10-6) The extractor uses only existing descriptors; completed runs follow plan 022's lifecycle and a run only paused is a pause item citable as a `runPoint`; setting dimensions are materials (organism… |
| BG37 | (EC5; its note lists twelve) The five procedure and representation statements (`ST-E-003`, `044`, `050`; `009`, `025`) are `about` entries, not claims, and their claim kinds moved to `unclassified` (`about: procedure` / `represent… |
| BG38 | (EC8; its note lists nine) "The common table supplies it" = `COMMON_SCAFFOLD_WORDS`, `NOTEBOOK_WORDS`, `CLAIM_CARD_WORDS`, so the `notebook` and `claimCards` lists are empty; one chip row per variable (12); **no gloss is written, … |
| BG39 | (orchestrator, from EC8's GAP 1) `apps/activity/src/evidence/question.ts` accepts a question's activity only as `a<n>` (`/^a\d+$/`), so the investigation ids `i1` … `i4` of section 2.1 are refused by the evidence record and no que… |
| BG40 | (orchestrator, from EC8's GAP 2) `apps/activity/src/features/question.ts` does not read the curriculum's `drafts`, so a PROPOSED question would show with `question=1` alone. That file is shared runtime code outside section 7 and i… |
| BG41 | (orchestrator) After the session-2 merge, `scripts/pedagogy-reveal.mjs` answers `@hazbot/sim-host/sims/evolution-readiness` with a stub while it loads plan 022's `layout.ts` for the anchors table (plain Node cannot resolve that im… |
| BG42 | (EC6; its note lists eleven) 26 triads `TR-E-01` … `TR-E-26` serve all 44 claims, `noTriad` empty; the third sign is `beside` in 24 and a second rival in `TR-E-05`, `TR-E-23`; **five sign wordings (`ST-E-030`, `035`, `036`, `039`,… |
| BG43 | (EC9; its note lists six, EC9-1 … EC9-6) One situations row `R-er-card`, flood's parameters; the reader raises one card each time a run closes and keeps "at most one per run" itself; claims are posed relevant-first, then in map or… |
| BG44 | (orchestrator, at EC9's merge) The 21 page tours are PROPOSED, and `features/tour-mount.ts` (shared, not edited) plays a script with `tour=1` alone; `sims/evolution-readiness/scripts.ts` therefore holds the tours only when the add… |

## For whoever comes next

- The owner reads `docs/completion/023-review/index.html` and fills the review sheets under `docs/pedagogy/review/`
  (`evo-statements.md`, `central-questions-evo.md`, `triads-evo.md`, `affordance-tours-evo.md`, and the claim sheets).
- When an export arrives: put it in `docs/sims/evolution-readiness/inputs/` and run
  `node scripts/er-curriculum-reconcile.mjs`.
