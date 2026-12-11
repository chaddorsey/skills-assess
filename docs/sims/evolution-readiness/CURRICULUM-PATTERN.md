# How a curriculum comes into Hazbot: the pattern, from wildfire and flood

Written 2026-12-09 by the planning agent of plan 023 (Claude Fable 5.2), on branch
`evolution-readiness-curriculum`, worktree `/Users/chaddorsey/.hazbot-worktrees/evo-curr`, cut from `main`
at `30e055d`. **This note does not govern.** It is an inventory of what was done for wildfire and flood, read
from the repo at `30e055d` by nine reading agents (Sonnet 5.5) and checked by the planning agent where a claim
carries a decision. The governing document for Evolution Readiness is
`docs/plans/2026-12-09-023-feat-evolution-readiness-curriculum-plan.md`. How the reading was done, and what was
not verified, is in `docs/completion/023-PLANNING.md`.

Read section 1 for the vocabulary, section 2 for the ordered checklist, section 3 for the table across the
three curricula, section 4 for the gates, section 5 for the lessons.

## 1. The repo's words

The repo never uses the word "outfit" (`grep -rni outfit docs packages apps scripts`: no hit). What the owner
calls outfitting a simulation is, in the repo's terms, **declaring members**:

- A **simulation** is a key in `upstream.lock.json` with an **adapter** (`SimAdapter`,
  `packages/contracts/src/sim.ts`) registered in `apps/activity/src/sims/index.ts`. Its optional members
  (`runLifecycle`, `runData`, `runPhase`, `graphRead`, `regions`, `facts`, `starterVocabulary`, `scripts`,
  `predicates`, `studentActs`, `curriculum`, ...) are absent until built, never stubbed (rule K7 of `sim.ts`).
- A **curriculum** is one `Curriculum` object (`packages/contracts/src/curriculum.ts`) in
  `apps/activity/src/curricula/<id>/`, listed in `apps/activity/src/curricula/registry.ts` and named by its
  simulation's adapter. Its members are all optional: `pages` (K1), `statements` (K2), `triads` (K3), `claims`
  (K4), `wording` (K5), `starters` (K6), `glosses` (K7), `resources` (K8), `ladder` (K9), `situations` (K10),
  `opening` (K11), `pageOrder` (K12), `openPages` (K13), `reporting` (K14), `companions` (K15), `questions`
  (K16), `context` (K17). "A simulation is not a curriculum" (plan 019, section 3.1).
- A member **absent** turns its feature off. A member **present and malformed** throws a stated error
  (`apps/activity/src/curricula/parts.ts`). `capabilitiesOf(adapter)`
  (`apps/activity/src/curricula/capabilities.ts`) says, per feature, what is on and what is missing.
- A member whose content the owner has not approved is listed in the curriculum's **`drafts`** field: every
  feature that would show it mounts only with `drafts=1` and otherwise refuses with a reason
  (`apps/activity/src/features/scaffold-words.ts`, `draftsOn`, `draftMembersRefusal`). This is the repo's form
  of "PROPOSED, NOT APPROVED" (plan 016, unit L5; `apps/activity/src/curricula/geo-flood-678/lab.ts`).
- The two checklists that define the work are plan 019
  (`docs/plans/2026-12-06-019-feat-affordances-across-simulations-plan.md`), section 3.2 "Checklist for an N-th
  simulation" (S1 to S11) and section 3.3 "Checklist for an N-th curriculum" (K1 to K14; K15 to K17 were added
  by plans 016 and 020).

Hazbot never speaks and never operates a simulation. The words a student reads are the statement cards, the
family's signs, the central question, the notebook's labels and the interface wording rows. No model is called
at run time anywhere (plan 003 KE10; plan 017, the model behind Hazbot, is on hold). Everything is authored
tables and deterministic rules.

## 2. The ordered checklist (what was done, in the order it was done)

Each step names the plan and unit that did it for wildfire (W) and flood (F), and the file a new curriculum
must produce. "Store" means `docs/pedagogy/store/`; "authored" means `docs/pedagogy/store/authored/`.

### Step 1. Capture the source curriculum as a saved input

- W: the public sequence export `docs/inputs/concord-sequence-830.json` (866,202 bytes; 5 activities, 43
  pages, 11 embedding the simulation), saved 2026-11-19 (root `INVENTORY.md`, "Concord's own progression of
  simulation controls").
- F: `docs/sims/flooding-model/inputs/concord-sequence-678.json` (797,744 bytes; 5 activities, 41 pages, 9
  embedding the simulation) and the saved portal page, fetched 2026-11-30
  (`docs/sims/flooding-model/CURRICULUM.md`, sections 0 and 6).
- Connected Bio (the third, the nearest precedent for "inventoried but not approved"):
  `docs/sims/connected-bio-spaces/inputs/` (19 files).
- **Form:** an Activity Player sequence JSON (activities, pages, embeddables with their embed URLs, question
  items, Teacher Edition plugin items). One file holds the whole module.
- **How it was obtained then:** anonymous read-only GETs of public Concord pages, by the session, in
  November 2026. **That route is closed now:** requirement R1 as it stands (`docs/HANDOFF-FAMILY-READY.md`
  line 67; `scripts/check-no-notify.mjs`; plan 022 section 5) forbids any request to a `concord.org` or
  `concordqa.org` host. The route that remains is the owner's own words in plan 006: "I can export for you if
  needed or requested." So for a new curriculum the input is **owner-supplied into
  `docs/sims/<key>/inputs/`**, or reconstructed from what may be read.
- Teacher documents and papers: `docs/inputs/teacher/<module>/`, `docs/inputs/papers/`, each fetch logged in
  `docs/pedagogy/fetch-log.tsv` by `scripts/pedagogy-fetch.mjs`; register `docs/pedagogy/SOURCES.md`
  (plan 006, units P0 and P2).

### Step 2. Inventory the curriculum (pages, questions, what each page asks)

- `docs/sims/<key>/CURRICULUM.md` (F and Connected Bio; W's is a section of the root `INVENTORY.md`).
  Headings of flood's: 0 What the module is and how it was found; 1 Activities and pages (one row per page:
  Page, Title, Sim?, Other embed); 1a Exact embed URLs and what each parameter switches on; 2 Simulation pages
  (prompts, questions, what students vary, stated targets); 3 How the experience progresses; 4 Simulation host
  and version; 5 Teacher edition; 6 Fetches, and what was not retrieved. It "does not govern".
- Generated catalogues, plan 006 units P1 to P12 (`docs/GOAL-PEDAGOGY-P0-P12.md`):
  `docs/pedagogy/<module>/PAGES.md`, `TEACHER-EDITION.md`, `LESSON.md`, `SCAFFOLDS.md`,
  `TEACHER-RESOURCES.md`, `PUBLICATIONS.md`; stores `lesson.json`, `te-items.json`, `teacher-guidance.json`,
  `knowledge.json`, `misconceptions.json`, `statements.json`, `scaffolds.json`, `surface.json`.
- The misconception literature: `docs/pedagogy/misconceptions/*.md` (P7). **`natural-selection.md` (entries
  MN-01 to MN-09) and `inheritance.md` already exist**, written for Connected Bio.
- The table "what each page asks and which inputs it exposes": for flood, plan 011's "The nine pages", turned
  by unit F1 into `packages/contracts/src/sims/flood-page-table.ts`; for wildfire,
  `packages/contracts/src/sims/wildfire-page-table.ts` (plan 012, unit D7). Each has an owner review sheet
  (`docs/pedagogy/review/flood-page-table.md`, `wildfire-page-table.md`).

### Step 3. The simulation's pages

- `apps/activity/src/sims/<key>/pages.json`: a list of `{id, title, sourceActivity, sourcePage, embedRef,
  params}`, `id` = `a<activity>p<page>`. F 9 pages, Connected Bio 21, Lab 2. W's is
  `apps/activity/src/rungs/rungs.json` (11 rows; three have statements: a2p3, a2p4, a2p5).
- A page opens by URL: `/?sim=<key>&page=<id>` (no `sim` means wildfire). There is no page-chooser screen; a
  student moves on with "Next page", which follows the curriculum's `pageOrder` (K12). (Plan 014's "chooser"
  is a different thing: a recorded proposer of moves.)

### Step 4. The simulation side (plan 019, S1 to S10) — for Evolution Readiness this is plan 022

Pin, patches, build, adapter, vocabulary (anchors, regions, graph series in
`packages/contracts/src/sims/<key>.ts`), event stream, run lifecycle, graph read, regions, run record,
fixtures `fixtures/<key>/log-stream-*.jsonl`, boots and actions specs. Not the curriculum's work, except three
members that read curriculum content or the record's meaning:

- **`facts`** (S8): `apps/activity/src/sims/<key>/facts/`, a pure fold of the record into settings per run,
  visits, `runOpen`, the state at a pause, seen-enough moments. F: plan 011. W: wraps `engine/facts`
  (plan 019, F2). Lab: plan 016, L4.
- **`starterVocabulary`** (S9): the ids of the settings and outcomes a sentence starter can name.
- **`scripts`** (S10): page tours.

### Step 5. Statements

1. Author `authored/statements-<short>.json`: `{id, text, knowledge | misconception, pages, responses, poser,
   basis, source, inferred_from}`. Each statement is tied to exactly one node: a knowledge node `K-<learning
   point id>` or a misconception node `MC-<letter>-<name>`. Ids match
   `/^(ST-[A-Z]+-\d{3}|...)$/` (`packages/contracts/src/family.ts`, `IDEA_ID_PATTERN`); letters in use: W, X
   (cross-cutting), F, C (Connected Bio). A statement record has no status field.
2. Misconceptions are statements like any other: about half the bank is misconception-phrased
   (`docs/REPORT-2026-12-02-claims-map-inventory.md`). **The student is never shown which is which**
   (plan 020, the owner: "The student should not see which claims are misconceptions -- they should be engaged
   in both proving and disproving claims"). "CHANGE MY MIND" is not a sign or a table in the code at `30e055d`;
   it is a student move named in `docs/pedagogy/FRAMEWORK.md` (a separate branch, `change-my-mind`, plans a
   table).
3. Review sheet: `node scripts/pedagogy-review-sheet.mjs [--module flood]` writes
   `docs/pedagogy/review/<module>-statements.md` with blank decision cells. The owner fills decision
   (`approve`, `edit`, `drop`), new wording, reviewer, date. `scripts/pedagogy-review-read.mjs` writes
   `store/approved-statements[-flood].json`. `scripts/pedagogy-statements-table.mjs` writes
   `packages/contracts/src/statements/<module>.ts` from the approved and edited rows only.
4. Counts on disk: W 56 authored (50 approved, 3 edited, 3 dropped; table 53 rows), F 43 (42 approved, 1
   edited; table 43 plus 4 proposals), Connected Bio 51 authored, none reviewed, no table.
5. Wording rules that are enforced: no first person on a sign (`scripts/pedagogy-triads.mjs`, `firstPersonIn`;
   a first-person statement needs a sign wording `SW-...`); sign length is a layout fit
   (`apps/activity/src/features/sign-length.ts`). **No word limit and no reading-level check exists anywhere.**
   Measured on the tables at `30e055d` (the planning agent's script, formula in plan 023 section 3, D9):
   wildfire 53 rows, at most 25 words and 118 characters, mean readability index 5.73; flood 47 rows, at most
   23 words and 111 characters, mean 4.74.

### Step 6. Claim records, the claims map, the family's triads

Plan 012 (claims maps and moves), then plan 015 and plan 018 for flood. All checked by
`node scripts/pedagogy-check.mjs` (21 checks at `30e055d`).

| Authored file | What | Check | Generated |
|---|---|---|---|
| `claims-<s>.json` | One record per approved statement: claim kind (`effect`, `condition`, `interaction`, `mechanism`, `whole`), relation (causes, outcome, direction, condition), `trueInModel`, the evidence that settles it, counterpart | G1 (`scripts/pedagogy-claims.mjs`) | |
| `claim-kinds.json` | Kind of every statement in `statements.json` | C1 | `packages/contracts/src/claims/claim-kinds.ts`, `packages/reporting/src/claim-kinds.generated.ts` |
| `reveal-<s>.json` | Per claim: on which pages, with which settings, tools and displays the simulation can show it | G3 (`pedagogy-reveal.mjs`) | `claims/claim-map.ts` (G6) |
| `gaps-<s>.json` | Learning points with no statement, and what to do | G2 | |
| `dependencies-<s>.json` | Which claims need which first; prerequisites; experiences | G4 | `claims/claim-paths.ts` (G8), `claim-prerequisites.ts` |
| `triads-<s>.json` | The family's disputes: three signs on one claim (target, rival, companion), stances, sign wordings | G13 | `statements/triads.ts`, `sign-wordings.ts` |
| `affordances-<s>.json` | Each setting, tool and display a reveal condition names, with a wordless tour | G14 | `claims/claim-affordances.ts`, `docs/pedagogy/review/affordance-tours.md` |

Truth is never taken from outside knowledge: a claim is true in the model only by an evidence item that
`settles: "model"`. Every one of these files carries `reviewed_by_owner` or a status, and has an owner sheet
in `docs/pedagogy/review/`.

The scripts enumerate curricula from hard-coded maps (`SIMS` in `pedagogy-claims.mjs`, `-reveal`, `-triads`,
`-claim-gaps`, `-dependencies`, `-affordances`; `MODULES` in `scripts/pedagogy/lib.mjs`; the regexes `ST-F-`
and `ST-[WX]-` in `pedagogy-statements-table.mjs` and `pedagogy-review-sheet.mjs`). A third curriculum is
registered in each. The Lab's tables were generated into files of their own (`claim-map-lab.ts`), which left
flood's bytes unmoved.

### Step 7. Scaffolding: who chooses what Hazbot and the family do

Two choosers exist, and only one is reusable.

- **Wildfire's causal engine** (`apps/activity/src/engine/`, plan 003): a hand-written policy table of 8 rows
  and a statement row over wildfire's facts. It is wildfire's own. The flood design rejected repeating it
  ("Rejected: a hand-written flood policy on the wildfire pattern",
  `docs/design/2026-12-05-flood-engine-and-scaffolding-design.md`).
- **The situations table with the scheduler** (plans 015, 018): rows about claims and evidence that apply to
  any claim (`R-card`, `R-first-run`, `R-revisit`, `R-suggest`, `R-display`, `R-slider`, ...), a per-run or
  per-visit budget, a claims menu, and the moves table `packages/contracts/src/claims/claim-moves.ts`. The
  scheduler is common code despite its file name (`apps/activity/src/engine/external/flood-scheduler.ts`);
  wildfire runs on it with one row behind `situations=1` (plan 019, F4). A curriculum supplies `situations`
  (K10) and names a **reading set** in `claims.reading` (`apps/activity/src/claims/curriculum.ts`,
  `CLAIMS_READINGS`: `wildfire-fold`, `flood-fold`, `lab-fold`).
- **Fading.** The ladder's fade is generic (`engine/ladder/fade.ts`). The fade of pushed cards as the student
  makes matching claims (plan 020, FD1, `engine/external/flood-fade.ts`, behind `fade=1`) derives its table from
  `claims-flood.json` by one rule but holds flood's variable names as constants.
- **Per-curriculum words:** `authored/scaffold-wording-<s>.json` (rows with status `approved`,
  `approved-reuse`, `draft`, `withdrawn`; a draft shows only with `drafts=1`), the common table
  `scaffold-wording-common.json`, glosses (K7), resource cards (K8), the opening (K11), context decks (K17).
- **The family** (`packages/stage`, `assets/family/`) is shared. What is authored per curriculum is the triads
  and the sign wordings.

### Step 8. The paired shape: activity pages and open exploration

- **Activity pages:** the curriculum's pages in `pageOrder`, each with the activity's **central question**
  (K16, plan 020 unit CQ1; one per activity, the owner's ruling; authored `questions-flood.json`, generated
  `packages/contracts/src/statements/questions-flood.ts`, shown by `features/question.ts` behind
  `question=1`), the **notebook** (plan 020 units NB1, CL1, RN1: "My claims", "My runs", "I think" and
  "I claim" cards, evidence attached to a claim, claims attached to the question), statement cards, the
  family's signs, tours, glosses.
- **Open exploration** (plan 021, `docs/plans/2026-12-09-021-feat-open-exploration-plan.md`): a page with no
  fixed question. The student writes a question (the default) or chooses one of the central questions; picks
  variable chips, pre-selected by a keyword table (`authored/question-variables-flood.json`, status
  `PROPOSED`); runs; makes claims with evidence; meets counterclaims ("Prove me wrong"); Hazbot pushes cards
  by relevance to the question in force (`features/open-relevance.ts`), with a budget.
- **How they pair:** they share the statements, the claims map, the scheduler, the question feature and the
  notebook. The open page stands alone and is reached by a link, not by "Next page" (the owner, plan 021,
  OX-D11). The owner (plan 020): "the open exploration is our key target, but we're going to start by working
  through the activity pages."
- **State at `30e055d`:** flood has both. **Wildfire has no central question and no open page**; its notebook
  is mounted behind a switch (plan 020, WF2). Of plan 021, units OX2 and OX3 are in `main`; OX4 to OX9 are on
  branch `flood-engine` (69 commits ahead of `main` on 2026-12-09).

### Step 9. Reporting

One extractor per simulation (`apps/activity/src/sims/<key>/reporting/extractor.ts`); everything after
extraction is shared (`packages/reporting`). The dashboard is closed to two simulations
(`apps/activity/src/reporting/dashboard/pipeline.ts`, `DASHBOARD_SIMS`). Connected Bio and the Lab have no
extractor.

### Step 10. The owner's review, and working before it

Every student-facing word is the owner's to approve. The standing instruction (plan 020, "Waves for
2026-12-09"): "work proceeds on the best guess; a later answer wins", and "put anything you need my review or
comment on into a single HTML page so I can ensure you don't get hung up waiting for me." Precedents for
content entered before the owner answered: `docs/completion/020-CG2.md`, "Authority" ("everything below is a
best guess entered, not an owner decision. If the owner declines or changes an item, revert or revise that
item"); `authored/question-variables-flood.json` (`"status": "PROPOSED"`); the Lab face's `drafts` list.

## 3. Step → wildfire → flood → Evolution Readiness

| Step | Wildfire artefact | Flood artefact | Evolution Readiness equivalent (plan 023 unit) |
|---|---|---|---|
| Source capture | `docs/inputs/concord-sequence-830.json` | `docs/sims/flooding-model/inputs/concord-sequence-678.json` | None on disk. Owner's drop folder `docs/sims/evolution-readiness/inputs/`; until then the reconstruction of EC1 |
| Curriculum inventory | root `INVENTORY.md` section; `docs/pedagogy/wildfire-model/PAGES.md` | `docs/sims/flooding-model/CURRICULUM.md`; `docs/pedagogy/flooding-model/PAGES.md` | `docs/sims/evolution-readiness/CURRICULUM.md`, PROVISIONAL, with `curriculum-provisional.json` (EC1) |
| Simulation inventory | root `INVENTORY.md` | `docs/sims/flooding-model/INVENTORY.md` | `docs/sims/evolution-readiness/INVENTORY.md` (plan 022, ER0) |
| Pages | `apps/activity/src/rungs/rungs.json` (11) | `sims/flooding-model/pages.json` (9) + `open-page.json` | 21 curriculum pages appended to `sims/evolution-readiness/pages.json` after plan 022's 24 (EC9, the one late attachment; plan 023 D14) |
| Page table (K1) | `contracts/src/sims/wildfire-page-table.ts` | `flood-page-table.ts` | `evolution-readiness-page-table.ts` (EC2) |
| Learning points | `authored/lesson-wildfire-model.json` (20) | `lesson-flooding-model.json` | `lesson-evolution-readiness.json`, from the project's 11 published big ideas (EC3) |
| Misconceptions | `misconceptions-wildfire.json` (32 nodes) | `misconceptions-flood.json` (26) | `misconceptions-evo.json`, citing `docs/pedagogy/misconceptions/natural-selection.md` and `inheritance.md` (EC3) |
| Statements | `statements-wildfire.json` (56) → `statements/wildfire.ts` (53) | `statements-flood.json` (43) → `flood.ts` | `statements-evo.json` (`ST-E-...`) → `statements/evolution.ts`, every row PROPOSED (EC3, EC4) |
| Statement review | `review/wildfire-statements.md`, owner | `review/flood-statements.md`, owner | An independent reviewer's record now; the owner's sheet generated, blank (EC4, EC11) |
| Central questions (K16) | none | `questions-flood.json` (5, approved) | `questions-evo.json` (4, PROPOSED) (EC3) |
| Claims, reveal, dependencies, gaps | `claims-`, `reveal-`, `dependencies-`, `gaps-wildfire.json` | the same, `-flood` | the same, `-evo`; map in `claims/claim-map-evo.ts` (EC5) |
| Triads and sign wordings (K3) | `triads-wildfire.json` (21) | `triads-flood.json` (17) | `triads-evo.json` (EC6) |
| Facts (S8) and reading set | `engine/facts` wrapped; `wildfire-fold` | `sims/flooding-model/facts/`; `flood-fold` | `sims/evolution-readiness/facts/`; `er-fold` (EC7) |
| Wording (K5), starters (K6), glosses (K7), context (K17) | `scaffold-wording-wildfire.json`, `glosses-wildfire.json` | `scaffold-wording-flood.json`, `curricula/geo-flood-678/glosses.ts`, `context.ts` | `scaffold-wording-evo.json`, every row `draft` (EC8) |
| Keyword table for written questions | none | `question-variables-flood.json` (PROPOSED) | `question-variables-evo.json` (PROPOSED) (EC8) |
| Situations (K10), starter vocabulary (S9) | `situations-wildfire.json` (1 row) | `curricula/geo-flood-678/situations.ts` (6 rows) | `curricula/evolution-readiness/situations.ts` (EC9); `sims/evolution-readiness/starter-vocabulary.ts` (EC7) |
| Affordances and tours (K4, S10) | `affordances-wildfire.json` (12); 3 page tours | `affordances-flood.json` (12); page tours | `affordances-evo.json`; `sims/evolution-readiness/scripts.ts` (EC9) |
| Open exploration | none | page `open` behind a switch; K13 `openPages` | the two open models as the curriculum's open pages (`questions.open`) (EC3, EC9) |
| Opening (K11), resources (K8), ladder (K9), companions (K15) | opening, 13 cards, ladder | opening, 9 cards, ladder, Lab companion | Not in plan 023 (plan 023 section 4) |
| Reporting extractor (K14) | `sims/wildfire-model/reporting/` | `sims/flooding-model/reporting/` | `sims/evolution-readiness/reporting/` (EC10) |
| Curriculum object | `curricula/wildfire-830/index.ts` | `curricula/geo-flood-678/index.ts` | `curricula/evolution-readiness/index.ts`, every content member in `drafts` (EC2 onward) |
| Owner's page | sheets in `docs/pedagogy/review/` | the same | `docs/completion/023-review/index.html` (EC11) |

## 4. Gates a curriculum has had to pass

- **Type and unit tests:** `npx tsc --noEmit` in `packages/contracts`, `packages/reporting`,
  `packages/sim-host`, `packages/stage`, `apps/activity`; `npx vitest run` in the four packages;
  `cd apps/activity && npx vitest run --maxWorkers=3`; no existing test edited except named, listed edits.
- **Scripts:** `npm run -s test:scripts` (310 tests at `30e055d`); `node scripts/pedagogy-check.mjs` (21
  checks); `node scripts/pedagogy-{surface,scaffold-wording,glosses,situations,affordances,dependencies,
  questions}.mjs --check`; `node scripts/check-no-notify.mjs` (fails on a `concord.org` or `concordqa.org`
  host name in `packages apps scripts spikes fixtures assets`, and on a push URL to `concord-consortium` or
  `github.com`).
- **Fixtures unmoved (gate C):** after `HAZBOT_WRITE_FIXTURES=1 npx vitest run --maxWorkers=3` in
  `apps/activity`, `git diff --exit-code -- fixtures/<each other key>`.
- **Generated tables are what the generator writes:** every generator has `--check` or a test that runs it
  twice and compares bytes.
- **Pins held by hand in the plans, not by a test:** the replay sha1 (`npm run -s replay`,
  `2ba4fae3a1b18c37aed4e1cd2f452ecf7708ea18`) and flood's **H2** (the sha1 of `e2-aggregates.json` from
  `apps/activity/src/sims/flooding-model/data-replay/e2-offline.test.ts` run over the owner's flood student
  data outside the repo; `646a7c5f983f7121fccd4192191aeafa0ca887f2` on `main`). H2 is not a hash of
  statements. A unit that moves either bails out; only the owner re-pins.
- **Tests that count things and break when a curriculum is added** (each is a named edit when it must move):
  `sims/registry.test.ts`, `sim-frame.test.ts`, `curricula/capabilities.test.ts` (the per-key rows and 27
  features), `curricula/curricula.test.ts`, `curricula/parts.test.ts`, `curricula/facts-member.test.ts`,
  `evidence/stance-uncited.test.ts` (counts every `fixtures/**/*.jsonl`),
  `evidence/no-operate-fixtures.test.ts`, `evidence/sign-pick.test.ts`, `features/sign-length.test.ts` (53),
  `features/flood-triads.test.ts`, `sims/lab/adapter.test.ts` (`SIM_KEYS.at(-1) === "lab"`).
  `curricula/no-key-tests.test.ts` forbids a simulation key string in `features/` and `claims/`.
- **Browser specs** (`apps/activity/e2e/*.spec.ts`, 127 files): only through `tools/e2e/run-queue.sh`, one run
  on the machine at a time (`tools/e2e/README.md`). Per curriculum feature there is one spec
  (`cq1-question`, `nb1-notebook`, `cl1-claims`, `flood-open`, `ox2-question-history`, `ox3-relevance`, ...).

## 5. Lessons recorded in the repo (each with its source)

1. A subagent's report is a claim; the orchestrator re-runs the tests before ticking (plan 022, section 8).
2. Lists of "tests that pin the key list" were incomplete twice; the unit bailed out and the owner extended
   the list (`docs/completion/022-ER2.md`; plan 022 amendment of 2026-12-09). Measure the list, do not trust it.
3. A new key goes before `lab` in the registry (`sims/lab/adapter.test.ts` line 49).
4. One added row that never fires moved the replay sha1 (plan 018, "Amendment 2026-12-05 (R1 bail-out)").
   Restoring `claim-map.ts` alone restored H2 (plan 020, "H2 re-pinned on the merged tree (2026-12-09)", item (b)). Keep another curriculum's
   generated bytes unmoved, and say how that is checked.
5. A design written from reading was wrong in six places once measured (plan 018, "Corrections to the
   design", C1 to C6; plan 011, "Correction"). Re-read a design against the code before building on it.
6. An earlier brief's answers were "not treated as the owner's approval" (plan 007, amendment 11). Approval is
   a row with the owner as reviewer, or the owner's words quoted verbatim.
7. Wildfire's page a2p4 was silent because a page list had been left at two pages "out of that pass's scope"
   (`docs/completion/020-WF1.md`). Every page of the curriculum gets a row in every per-page table, or a
   stated reason.
8. The statement row posed at page entry until a "run completed this visit" condition was added
   (`020-WF2.md`); flood's visit budget "is spent by the first run" (`020-PA0-path-audit.md`). Audit each
   page's path with a synthetic record before a browser sees it.
9. Making the open page one more entry of `pages.json` produced 23 problems in `pedagogy-check`
   (plan 021, section 11, citing unit 018-P2); plans 019 and 021 rejected it.
10. Queue waits are the main cost of browser work: 732 s, then "about 2.5 hours for other units' runs"
    (`020-CX1.md`), with a 4 h cap after which a spec is `NOT RUN`. Load-induced 5 s timeouts in vitest are
    noise that must be shown to be noise by re-running the file alone (`020-CL1.md`; measured again
    2026-12-09 at load averages 122/89/43).
11. The queue overwrites committed screenshots; restore them with `git checkout -- <path>` (`020-CL1.md`).
12. A measurement taken while another unit edits the same file is not a measurement (`015-E2.md`).
13. Merge each unit as soon as it is green and re-measure on the merged tree (plan 020, waves).
14. Never check out, reset or commit in `/Users/chaddorsey/Dropbox/dev/hazbot`; one worktree per unit;
    `git add -- <paths>`, never `-A`; one `PORT` per worktree.
15. Connected Bio shows where a curriculum stops without approved content: 51 statements authored, none
    reviewed, so it "runs exactly the features that need no content" (plan 019, OD12, unit F7). The `drafts`
    list is what lets proposed content run for review without being shown as approved.
