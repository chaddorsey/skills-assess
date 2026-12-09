# 023 — planning note (Evolution Readiness curriculum)

Written 2026-12-09 by a planning agent (Claude Fable 5.2) in worktree
`/Users/chaddorsey/.hazbot-worktrees/evo-curr`, branch `evolution-readiness-curriculum`, cut from `main` at
`30e055d`. Documents only: no product code was written and no browser was started. The governing plan is
`docs/plans/2026-12-09-023-feat-evolution-readiness-curriculum-plan.md`; the goal statement is
`docs/GOAL-EVOLUTION-READINESS-CURRICULUM.md`; the pattern inventory is
`docs/sims/evolution-readiness/CURRICULUM-PATTERN.md`.

## 1. How this was established

Nine reading agents each inventoried one part of the repo or the public record and reported back (wildfire's
process; flood's process; plan 019's checklists; pages and open exploration; statements and claims; the engine
and scaffolding; gates, the browser queue and lessons; the Evolution Readiness text on this machine; the
public literature). Their reports are claims: the facts the plan rests on were re-checked by grep or by
running the command, and two citations in the pattern document that pointed at the wrong completion note were
corrected (lesson 4 now cites plan 020, "H2 re-pinned on the merged tree (2026-12-09)"; lesson 9 cites plan
021 section 11).

Commands run in this worktree at `30e055d`, 2026-12-09 (load averages up to 122 while they ran):

| Command | Result |
|---|---|
| `npx tsc --noEmit` in `packages/contracts`, `packages/reporting`, `packages/sim-host`, `packages/stage`, `apps/activity` | exit 0, all five |
| `npx vitest run` in `packages/contracts` / `packages/sim-host` / `packages/stage` | 53 / 206 / 341 passed |
| `npx vitest run` in `packages/reporting` | 155 passed, 1 `Test timed out in 5000ms` (`rules.test.ts`); the file alone: 48 of 48 |
| `npx vitest run --maxWorkers=3` in `apps/activity` | 4120 passed, 23 skipped, 1 `Test timed out` (`pa4-picker.test.ts`); the file alone: 12 of 12 |
| `npm run -s test:scripts` | exit 0 (310 tests: 308 pass, 2 skipped) |
| `node scripts/check-no-notify.mjs` | exit 0 |
| `node scripts/pedagogy-check.mjs` | exit 0, 21 checks, 0 skipped |
| `node scripts/pedagogy-{surface,scaffold-wording,glosses,situations,affordances,dependencies,questions}.mjs --check` | exit 0 each |
| `git merge-tree --write-tree 30e055d ab23756` | exit 0 (plan 022's head merges cleanly) |

Readability, measured with the formula of plan 023 D9: `packages/contracts/src/statements/wildfire.ts` 53
rows, mean 5.73, maxima 25 words and 118 characters; `flood.ts` 47 rows, mean 4.74, maxima 23 words and 111
characters.

## 2. Findings, with confidence

**The pattern (high confidence; read in code and plans).** Section 2 of `CURRICULUM-PATTERN.md` is the ordered
checklist. What matters for a third curriculum:

- A curriculum is a `Curriculum` object (`packages/contracts/src/curriculum.ts`) in
  `apps/activity/src/curricula/<id>/`, listed in `curricula/registry.ts`, named by the adapter's `curriculum`
  member. Content is authored JSON under `docs/pedagogy/store/authored/`, generated into tables under
  `packages/contracts/src/`, and guarded by `scripts/pedagogy-check.mjs`.
- The owner-review-later mechanism already exists: the `drafts` field (plan 016 L5; the Lab face) keeps
  listed members off the page unless the URL carries `drafts=1`; `"status": "PROPOSED"` is the precedent in
  `question-variables-flood.json`; the owner's standing instruction (plan 020, "Waves for 2026-12-09") is
  that work proceeds on the best guess and a later answer wins.
- Scaffolding has two forms. Wildfire's causal engine is a hand-written policy over wildfire's facts. Flood
  and the Lab use the situations table with a common scheduler, and a new curriculum's rows enter by one row
  in `READERS` (`apps/activity/src/engine/external/situation-readers.ts`).
- The paired shape (activity pages with a central question, and an open page) is complete only for flood.

**Things the brief assumed that the repo does not bear out (high confidence; each checked):**

- Wildfire has no `pages.json`, no central question and no open exploration; it uses `rungs/rungs.json`.
  "Paired activity pages and open exploration" is flood's shape.
- There is no page-chooser screen: a page is reached by URL (`/?sim=<key>&page=<id>`).
- "Outfitting" is not a term in the repo; plan 019's sections 3.2 and 3.3 are the checklists it stands for.
- "CHANGE MY MIND" is not in code at `30e055d`.
- H2 is the sha1 of an aggregate over the owner's flood data, held by hand in plans, not a statement hash and
  not held by a test.
- No reading-level check exists anywhere in the repo. Plan 023 adds one (D9).
- Flood's and wildfire's curriculum inputs were anonymous reads of Concord's public authoring JSON in
  November 2026, not owner-supplied files. Requirement R1 now closes that route.
- On `main`, plan 021 has only OX2 and OX3; OX4 to OX9 are on `flood-engine` (69 commits ahead).

**Plan 022's state (high confidence; read at `ab23756`, working tree of
`/Users/chaddorsey/.hazbot-worktrees/evo` read-only).** ER0 and ER1 ticked; ER2 committed (`8a6fba3`,
`ab23756`), box not ticked; ER3 files uncommitted. The interface of its section 6 is as plan 023 section 1.1
gives it.

## 3. The curriculum source: what is known, from where

Nothing on this machine gives the activity sequence. The models' own index
(`upstream/evolution-readiness/interactives/index.jade`, pin `867018e`) numbers 21 models 1.1 to 4.7;
`sepa.jade` and `mhe.jade` place `dam-plants`, `hawk-rabbit-snow` and `hawk-rabbit-brown` outside it. Model
messages ("Take a Snapshot to help answer the question", "continue on") show each model sat inside an outer
activity that is not on disk. `github.com/concord-consortium/evolution-readiness` returns 404; the directory
`upstream/evolution-readiness` is a clone of the populations-models repository.

The one public source found off Concord's hosts: Horwitz, McIntyre, Lord, O'Dwyer, Staudt (2013), "Teaching
'Evolution readiness' to fourth graders", *Evolution: Education and Outreach* 6:21,
`https://link.springer.com/article/10.1186/1936-6434-6-21`. It was read through a web extraction, not saved,
and its wording was not checked against the PDF. It gives:

- **Ten activities:** 1 The Virtual Greenhouse; 2 The Virtual Field; 3 Mystery Plant Adaptation; 4 Changes in
  the Environment; 5 Mystery Plant Mystery; 6 The Virtual Ecosystem; 7 Variations and Adaptations; 8 Natural
  Selection; 9 Predators and Prey; 10 Experiment with Ecosystems. Activities 6 to 10 are numbered in the
  paper; 1 to 5 are in its order of presentation, with "Activity 1 of 10" and "Activity 2 of 10" confirmed by
  third-party catalogue snippets.
- **Eleven big ideas:** basic needs of organisms; life cycle — birth and death; organisms and their
  environments; classification of organisms; inter-specific differences; interactions between species;
  intra-specific differences; adaptation/evolution; heritability of traits; reproduction; descent with
  modification.
- **Misconception targets:** teleological and Lamarckian reasoning, essentialism, and the individual-versus-
  population confusion ("individual plants do not evolve…; rather, it is the entire population").
- Offline classroom activities (clip birds, a Lego tree of life, a timeline, Fast Plants, a yarn food web);
  no teacher guide was found off Concord's hosts.

**Confidence.** High that the curriculum has these ten activities in this order. High to medium for which
incarnations each embeds (plan 023 section 1.2: inferred from the paper's descriptions against each model's
controls and messages; "Mystery Plant Adaptation" is the medium one).

**Could not be determined:** the pages of each activity and their text; the questions students were asked;
which page embeds which incarnation; the Teacher Edition; a Concord sequence number; whether a later web
edition differs from the 2013 paper.

## 4. The most consequential best guesses (full register: plan 023 section 5)

1. **BG1, BG2 — the sequence and the mapping** are reconstructed, marked PROVISIONAL everywhere, and
   reconciled by a script when the owner supplies an export.
2. **BG3 — four investigations and open exploration** rather than ten activities with ten questions. Page ids
   follow the source activity, so regrouping changes only the question file.
3. **D3, D4 — every word is PROPOSED:** all content members in `drafts`, an independent Opus reviewer with a
   seven-line rubric, no row ever marked approved, the owner's sheet generated blank.
4. **BG5, D9 — grade 4 and a reading bar taken from numbers on disk** (25 words, 118 characters, mean 4.74).
5. **D5 — situations table, not a causal engine.**
6. **BG6 — base on `main` plus `evolution-readiness`,** so open exploration has plan 021's OX2 and OX3 only.
7. **BG9 — claims are settled in the model even where the model fakes a mechanism** (the hawk's coin flip,
   silent top-ups); those claims are flagged for the owner.

## 5. Risks

| Risk | What the plan does about it |
|---|---|
| **The curriculum source is unknown.** The mapping of pages to models could be wrong; question text is absent | PROVISIONAL marking (D11); ids by source activity; `scripts/er-curriculum-reconcile.mjs` (D12); statements are tied to models and learning points, not to page text, so a corrected sequence moves rows of one table |
| **Plan 022 does not finish.** ER3 (run lifecycle, state hook) and ER4 (graph, regions) are not committed | Plan 023 section 6.4: everything through EC8 and EC10 needs only the frozen interface; facts layer 2 is proved on synthetic records in plan 022 K10's shape; items that need ER3 or ER4 are recorded `awaiting 022 ER<n>` and do not block a tick |
| **Both sessions edit the same pinned test rows** (`capabilities.test.ts`, `curricula.test.ts`, `parts.test.ts`, the fixture count in `stance-uncited.test.ts`) | The adapter is attached once, late (D14); streams live outside `fixtures/` (D13); conflict rule: take plan 022's side, re-apply the named edit |
| **The browser queue.** One Playwright run at a time machine-wide; waits of 732 s to about 2.5 h were seen; the waiter gives up after 4 h | Node gates tick every unit; two batched background submissions, never awaited; `QUEUE: OPEN` closes the goal with the summary file as evidence (plan section 9) |
| **Authoring volume.** Up to 56 statements, their claims, reveals, triads, wording, glosses, tours, for 21 pages | Four Fable authors in parallel by investigation; a hard cap of 56; mechanical parts on Opus and Sonnet |
| **The pipeline is written for two or three curricula.** Per-curriculum maps and `ST-F-`/`ST-[WX]-` tests are hard-coded in about 25 scripts | EC2 is a whole unit for it, with "the 21 check lines of `30e055d` print unchanged" as its metric; tables in files of their own (D10) |
| **The pins.** One added row once moved the replay sha1; `claim-map.ts` moves H2 | Gate O (other curricula's bytes), the additive test, gate P at EC0, EC5, EC9, EC11; a moved pin is a bail-out |
| **Vitest timeouts under load** look like failures | Gate N's rule: a file whose only failures are timeouts is re-run alone, once, and that result counts (precedent `docs/completion/020-CL1.md`) |
| **The claims machinery still assumes flood** in places (`claims/stances.ts`, `seen-enough-moments.ts`, `path-position.ts`, `tiers.ts`) | `er-fold` as a reading set of its own; one named branch each allowed in `runs.ts`, `experiences.ts`, `state.ts`; anything further is a bail-out, not an edit |

## 6. Every place a third curriculum must be registered

Measured by reading; plan 023 section 7 is the binding list.

- **Runtime:** `apps/activity/src/curricula/registry.ts` (`CURRICULA`); `packages/contracts/src/index.ts`
  (exports); `apps/activity/src/claims/curriculum.ts` (`CLAIMS_READINGS`, and possibly one branch each in
  `claims/runs.ts`, `experiences.ts`, `state.ts`); `apps/activity/src/engine/external/situation-readers.ts`
  (`READERS`); `apps/activity/src/sims/reporting-replay/replay.ts` (`EXTRACTORS`);
  `apps/activity/src/sims/evolution-readiness/adapter.ts`, `pages.json`, `adapter.test.ts` (plan 022's, by
  its own assignment).
- **Scripts:** `scripts/pedagogy/lib.mjs` (`MODULES`), `scripts/pedagogy/ts-tables.mjs`,
  `scripts/pedagogy-{lesson,graphs,surface,statements-table,statement-nodes-table,review-sheet,review-read,
  sign-wordings-table,claims,reveal,claim-gaps,dependencies,triads,triads-table,claims-map-table,
  claims-paths-table,affordances,questions,scaffold-wording,situations,glosses,check}.mjs`, their tests,
  `scripts/index.js`.
- **Tests that pin lists:** `apps/activity/src/curricula/{curricula,parts,capabilities,facts-member}.test.ts`.
- **Deliberately not registered:** `apps/activity/src/defaults.ts`; `packages/contracts/src/opening.ts`
  (`OPENINGS`); the dashboard (`apps/activity/src/reporting/dashboard/{pipeline,model,view}.ts`);
  `packages/contracts/src/claims/claim-reading.ts` and `packages/reporting/src/claim-reading.ts` (two-key
  ternaries); `packages/contracts/src/claims/claim-moves.ts`; `scripts/pedagogy-ct-evidence.mjs` (`CT_SIMS`);
  the Teacher Edition stores.

## 7. Review of the goal statement: what was stripped

The statement is 3,863 characters by `wc -m`. It was reviewed twice for gates that loop or need a human:

- **A self-set bar, removed.** The first draft had EC3 "measure wildfire's and flood's reading level, then
  hold Evolution Readiness to it". The numbers were measured during planning and written into the plan (25
  words, 118 characters, mean 4.74), and EC2's test pins the formula to them.
- **A self-set count, removed.** "Enough statements to cover the big ideas" became: each page in at least 2
  statements, each node in at least 1, at most 56 (the size of `statements-wildfire.json`).
- **An ordering loop, removed.** EC7's and EC9's metrics first required a live run through plan 022's
  `runLifecycle`, which ER3 has not committed. They now assert on plan 022's three captured fixtures and on
  streams built from the frozen event names, and the live path is a queue item marked `awaiting 022 ER3`.
- **An ordering loop, removed.** Queue results were a condition of EC9's tick. No Node gate now reads a queue
  result; only EC11 records the queue's state, and either state closes the goal.
- **A third queue submission, removed** (a check after EC2 that the 24 pages still boot): nothing a browser
  could show changes before EC9 attaches the curriculum.
- **Mid-flight stop-and-asks, converted.** "Ask the owner for the export if absent" became a measured
  precondition (`inputs/STATE.json`) with the reconstruction as the path. "Ask whether a pinned test may be
  edited" became BG12's measured rule. "Stop if plan 022 changes the interface" became the merge rule of
  section 6.2 (keep the previous merge, record it). "Confirm the grouping with the owner" became BG3.
- **Human judgement, removed.** "The reviewer is satisfied" became a rubric with seven recorded marks and "no
  `fail`". "Statements read well for a fourth grader" is stated as not a metric.
- **Cut for length, kept in the plan:** per-unit detail (EC2's five-entry registry, EC4's byte identity,
  EC5's check names, EC10's dashboard guard), the defaults-profile and `packages/stage` boundaries, the
  owner's-answer bail-out, the do-not-wait-on-the-queue boundary (the discipline line says it).

## 8. Questions for the owner (none blocks; the goal proceeds on each recommendation)

| # | Question | The goal proceeds on |
|---|---|---|
| 1 | Can you export the Evolution Readiness sequence (Activity Player sequence JSON, and the teacher guide if there is one) into `docs/sims/evolution-readiness/inputs/`? | The reconstruction from the 2013 paper, marked PROVISIONAL; `node scripts/er-curriculum-reconcile.mjs` reports the differences when a file arrives |
| 2 | Four investigations with one central question each, plus open exploration on the two open models — or one question per source activity (ten)? | Four and open |
| 3 | Is grade 4 the reader, and is the bar (25 words, 118 characters, mean index 4.74) right? | Yes, as measured from the wildfire and flood tables |
| 4 | Should this build on `flood-engine` to have plan 021's OX4 to OX9 on the open pages? | No: `main` plus `evolution-readiness`; they arrive when `flood-engine` reaches `main` |
| 5 | Should `dam-plants`, `hawk-rabbit-snow` and `hawk-rabbit-brown` get curriculum pages, and should Evolution Readiness appear in the teacher dashboard? | No to both for now: the three stay simulation pages; the reporting extractor is built and proved in Node only |

## 9. Not verified

Nothing was run in a browser. The paper's quotations were not checked against the PDF. That each pedagogy
script takes a third entry without moving its existing output, that the scheduler accepts a third reader,
and that `CLAIMS_READINGS` takes a fourth set without changes elsewhere were read in code, not run. The shape
in which plan 022's ER3 writes model state into the record exists only as plan 022 K10's text.
