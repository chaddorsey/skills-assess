# Plan 028 — Evolution Readiness: out of draft, pictures, an opening, and parity with wildfire and flood

Written 2026-12-10 by the orchestrator (Claude Fable 5.2) in `/Users/chaddorsey/Dropbox/dev/hazbot`, branch `main` at
`9d9d44df`. This file governs the work it names. It was written from five read-only inventories made the same day;
their findings are summarised here with the file that proves each. Nothing in it has been approved by the owner
except where a line says so.

## 1. What the owner asked (2026-12-10, in chat)

1. Images and/or videos for all the modal pages of Evolution Readiness ("evo"): where it stands, and a plan to find or
   build and incorporate them.
2. Whether evo has an opening video and set of questions.
3. What is left to bring evo to parity with the wildfire and flood feature set.
4. What the owner must review, on an HTML page, so that evo is "out of draft completely".

## 2. Where things stand (measured 2026-12-10 on `main` at `9d9d44df`)

- **Modal pages.** The pages with a picture slot are the context slides: 5 decks, 16 slides, generated into
  `apps/activity/src/curricula/evolution-readiness/context.ts` from
  `docs/pedagogy/store/authored/scaffold-wording-evo.json` (`contextDecks`). **0 of 16 have a picture**; each has
  `picture: null` and a `needsPicture` line naming the still it wants. Flood has 22 slides, all 22 with pictures
  (`apps/activity/src/curricula/geo-flood-678/context.ts`, files in `apps/activity/public/context/flood/`, provenance in
  `apps/activity/public/context/SOURCES.md`). The schema (`packages/contracts/src/context.ts`) has no video field. The
  models' own message boxes (about 45 strings, `docs/completion/022-PLANNING.md` lines 358-456) have no picture slot.
- **Opening.** Evo has none: no `opening` member, no clip, no know/wonder questions. `OPENING_IDS` in
  `packages/contracts/src/opening.ts` is the closed list `["wildfire-opening","flood-opening"]`. Evo has 4 central
  questions (`CQ-E-i1` to `CQ-E-i4`, `docs/pedagogy/store/authored/questions-evo.json`), all proposed. The "film" of
  plans 025 and 026 is the replay viewer, not an opening.
- **Draft state.** `ER_DRAFT_MEMBERS` (`apps/activity/src/curricula/evolution-readiness/index.ts:69`) lists all nine
  content members: statements, triads, claims, wording, starters, glosses, situations, questions, context. Everything
  shows only with `drafts=1`. One wording row is approved (`W16-film-time`).
- **Not on `main`.** Branch `evolution-readiness-after-reset` (plan 027, 11 commits) is finished and unmerged; a trial
  merge conflicts in `apps/activity/e2e/ec-evidence.spec.ts` and `docs/sims/README.md`. Its open question: whether the
  shell should close an open model message box at Reset (the one model that replays 19 of 20 times).
- **The main checkout cannot run evo.** `apps/activity/public/sim/` (git-ignored) has no `evolution-readiness` or `lab`
  bundle here; built copies are in `/Users/chaddorsey/.hazbot-worktrees/evo-after-reset/apps/activity/public/sim/`.
- **Parity gaps** (evidence in section 5): no defaults profile; 1 situation row against flood's about 14; no teacher
  dashboard; Change my mind, the ladder, the fade and Hazbot on the open page are hard-wired to flood's tables; no
  resource cards; the facts state layer reads nothing live (BG27); no evo browser spec for the notebook, the family,
  context decks or next page; no browser run was ever made on the merged `main`.

## 3. The owner's page

`https://claude.ai/artifact/Txy9G3jEXWrKHXE9Tpx5Ta` (slug `da5e1c8a-f804-4766-9b31-54e1877b89dd`, private to the
owner). Source: `docs/pedagogy/review/evo-out-of-draft-2026-12-10/page/` (`template.html`, `build-page.mjs`), rows from
`../items.json` (built by `../build-items.mjs`) and `../extra-sections.json` (the decisions of section 4 below).
Answers are read with the artifact database tools: collection `answers`, document id = row id, fields `choice`,
`note`, `edit`, `at`. A document `section--<section id>` with `choice: "approve-unflagged"` approves every row of that
section that has no flag, no custom choices and no answer of its own. How an approval is applied to the stores is in
`docs/pedagogy/review/evo-out-of-draft-2026-12-10/APPLY.md`. An approval is entered only from an answer read from that
collection; no agent marks anything approved on its own judgment.

## 4. Decisions that are the owner's (row ids on the page)

`D-merge-027`, `D-027-message-box`, `D-modal-scope`, `D-picture-source`, `D-opening-build`, `D-opening-footage`,
`D-opening-captions`, `D-opening-know`, `D-opening-wonder`, `D-defaults`, `D-situations`, `D-dashboard`,
`D-change-my-mind`, `D-ladder-fade`, `D-resources`, `D-graph`. A unit marked "needs D-…" does not start until that
row is answered.

## 5. Units

Each unit works in its own worktree under `/Users/chaddorsey/.hazbot-worktrees/`, commits on its own branch, and
writes `docs/completion/028-<unit>.md`. Nothing merges into `main` and nothing is pushed without the owner's word.
The orchestrator verifies each unit by running its tests before reporting it done.

**Wave 1 — started 2026-12-10, no decision needed**

| Unit | Branch / worktree | What | Done when |
|---|---|---|---|
| PIC | `er-pictures` | A still for each of the 16 context slides, captured from our own redrawn models on the flood pattern (`apps/activity/e2e/cx1-capture.skip.ts`), files in `apps/activity/public/context/evolution-readiness/`, an alt row `W-CX-<slide>-alt` each (draft), a section in `apps/activity/public/context/SOURCES.md` | 16 slides have `picture` non-null in the generated `context.ts`; `node scripts/pedagogy-check.mjs` exits 0; one screenshot per deck in `docs/completion/028-PIC-shots/` |
| FS | `er-facts-state` | BG27: the facts state reader (`apps/activity/src/sims/evolution-readiness/facts/state-read.ts`) reads `state` from ModelStarted/Stopped/Reset events | a test that failed before passes; `git diff --exit-code -- fixtures/` exits 0 or every change is explained |
| BR | `er-specs` | A browser check of the notebook, family, context decks, next page, bring-here and arrival on evo pages; a spec for each that works; a diagnosis for each that does not | `docs/completion/028-BR.md` holds the table; each new spec passes twice through `tools/e2e/run-queue.sh` |
| RV | (main checkout, new files only) | The review rows and `APPLY.md` | `items.json` exists; the page is republished with it |

**Wave 2 — each waits on the row named**

| Unit | Needs | What | Shared files (sequence these) |
|---|---|---|---|
| M27 | `D-merge-027` | Merge `evolution-readiness-after-reset` into `main`; with `D-027-message-box` = yes, the Reset fix and its queue run | `ec-evidence.spec.ts` (BR must not edit it) |
| AP | the content sections of the page | Apply approvals per `APPLY.md`: statuses, regenerate tables, drop approved members from `ER_DRAFT_MEMBERS`, update the tests that pin the draft state | the evo wording store; `index.ts` |
| OP | `D-opening-build`, `-footage`, `-captions`, `-know`, `-wonder` | `evo-opening.mp4` and poster in `apps/activity/public/opening/` with a SOURCES table; `EVO_OPENING` and the id in `packages/contracts/src/opening.ts`; `opening:` on the evo curriculum; the pinned tests (`curricula/curricula.test.ts`) | `opening.ts`, `index.ts`, `capabilities.test.ts` |
| DF | `D-defaults`, after AP | An evo entry in `apps/activity/src/defaults.ts` | `capabilities.test.ts` |
| SI | `D-situations`, after PIC (same wording store) | Evo situation rows on flood's pattern (first run, display, suggest, revisit, question, triad) in `curricula/evolution-readiness/situations.ts` and `engine/external/er-situations-reader.ts`, with draft words that return to the page | the evo wording store |
| DB | `D-dashboard` | Evo in `DASHBOARD_SIMS` (`reporting/dashboard/pipeline.ts:35`), `model.ts`, `view.ts`; first version shows what the extractor produces now | reporting only |

**Wave 3 — after SI, each waits on its row**: Change my mind for evo (`D-change-my-mind`; `features/change-my-mind.ts:357`
refuses any table but `FLOOD_STATEMENTS`), the ladder and the fade (`D-ladder-fade`), Hazbot on the open page
(`engine/external/open-hazbot.ts:38`), resource cards (`D-resources`), Hazbot opening the graph (`D-graph`), and the
shared-code workarounds BG39, BG40, BG44. Every unit that edits code flood uses re-checks flood's pins (replay sha1
and H2 in `docs/completion/023-FINAL.md`).

**Found by unit FS (2026-12-10; `docs/completion/028-FS.md` on branch `er-facts-state`, head `da49eec7`; the
orchestrator re-ran the facts tests there: 7 files, 57 passed, `tsc` exit 0).** The facts fold now reads live state,
but nothing uses it yet: 14 of the 44 claims in `EVO_CLAIM_MAP` read `population` or `trait-mix` (ST-E-010, 012, 018,
020, 022, 023, 024, 030, 031, 035, 039, 040, 046, 049) and no reader computes those; the only evo experience reader
is `EXP-E-ran`. A unit **CR** (claim readers for population and trait mix) belongs in wave 2, before SI, and edits
shared claims code (`claims/runs.ts`, `claims/state.ts`, `claims/experiences.ts`), so it re-checks flood's pins. FS's
test entries are hand-built in the shell's shape; no fixture recorded after plan 025 RP8 is on disk.

**Found by unit BR (2026-12-10; `docs/completion/028-BR.md` on branch `er-specs`, head `f6171883`; queue summaries
there: the six existing evo specs pass unedited on the merged tree, 30 tests; four new specs `ec-notebook`,
`ec-context`, `ec-nextpage`, `ec-arrival` pass twice).** Works on evo: notebook, claim cards, context decks (the deck
mounts alone with no opening), next page, arrival. Broken, each a unit **FX** item waiting on its row:
- Triads (`D-fix-triads`): with `triads=1` no triad is posed and the statement card stops too;
  `apps/activity/src/features/flood-statement.ts` lines 592, 741, 812 hard-code `FLOOD_TRIAD_STATEMENTS`. Fix: an
  optional `statements.triadTable`, read `?? FLOOD_TRIAD_STATEMENTS`. Rejected: `table === FLOOD_STATEMENTS ? …`,
  because the Lab's table is `LAB_STATEMENTS` and its triads would change.
- Open page (`D-fix-open-page`): a10p1 with `notebook=1` throws `scaffoldWords: no wording row W-CQ-bring-here`
  (main.ts:345 → flood-words.ts:124); everything mounted after that line is missing. Fix: a draft row in the evo
  wording store (after PIC, same file), optionally a guard at flood-words.ts:124.
- A paused run's saved card says "Still running" (`saved-runs.ts:131`) (`D-paused-card`).
- The docked claim card covers the page title and the top box's sun marker on evo pages (`D-dock-overlap`).
- Not looked into: `facts=1` is refused on every evo page ("not of flood's record-fold shape"); on a2p1 without the
  notebook the words box is cut off.

**Found by unit TE (2026-12-10; `docs/completion/028-TE.md` on branch `er-teacher`, head `0dd199ee`).** The owner
gave the source in chat ("The Evolution Readiness activities are at https://learn.concord.org/evolution. There is a
full Teacher Edition as well."), which the orchestrator took as lifting plan 023's R1 for anonymous, read-only
reading. Now on that branch: the ten real activities (`docs/sims/evolution-readiness/inputs/concord-activity-*.json`,
ids 8221, 8222, 8228, 8234, 8248, 8249, 8250, 8254, 8255, 8256; 85 pages, 21 model embeds, 103 questions, 168 Teacher
Edition items), 21 teacher documents as text, `RECONCILE.md`, `TEACHER-EDITION.md`, `PAGES.md`. Results: of our 49
statements 40 agree, 7 agree with a doubt (ST-E-010, 018, 022, 038, 040, 044, 047), 2 are not covered (045, 050),
0 contradicted. Reconcile: same 16, moved 3, missing 2 (a1p2, a4p2), new 2. The real unit has no investigations (10
activities in order, each with a discovery question), 35 reading pages we do not show, and opens with a read-aloud
book, not a video. One script test fails on that branch by design
(`scripts/er-curriculum-reconcile.test.mjs:40`: `STATE.json` is now PRESENT while `curriculum-provisional.json` is
not `FROM-EXPORT`); it is fixed by the unit that rebuilds the sequence. The owner's choices are rows `R-structure`,
`R-pages`, `R-grass-words`, `R-need-language`, `R-opening`, `R-resource-cards`, `R-learning-points`, `R-vocabulary`,
`R-tests` on the page; a unit **SQ** (rebuild the sequence from the export) waits on `R-structure` and `R-pages` and
must land before AP applies the sequence, question and context sections. The pre- and post-test need a signed-in
teacher: the owner exports them to `docs/sims/evolution-readiness/inputs/concord-assessment-<n>.json`.

**PIC, after the owner's review:** 15 stills approved, i4-3 retaken as a pair (`er-pictures` head `f3443a8c`; row
`PIC-i4-3-v2`). The alt rows stay draft: the D3 guard (`evoOwnerApproval`) needs a sheet naming each row as
`row <id>:`; unit AP writes that sheet from the page's answers (`DEC-record-sheet` = yes) and flips them.

## 6. Rejected, with the reason

- **Copying the original Concord images.** Plan 022 K12 forbids it; none is on disk (`upstream/` holds no evo clone).
- **Generated illustrations.** No key or tooling is configured, any use is new spending, and they would not match
  the flat style of our art.
- **Pictures in the model message boxes**, unless `D-modal-scope` says otherwise: no slot exists; it needs a new
  upstream patch.
- **A video in a context slide.** The slide schema has no video field; the opening is where a clip goes.

## 7. Bail out and report — do not decide

Any spending; any push or deploy; a merge into `main`; marking anything approved without an answer read from the
page; a change that moves wildfire's or flood's pins; downloading media without `D-picture-source` or
`D-opening-footage` allowing it.

## 8. After the owner's full review (2026-12-10, about 23:56 UTC)

**The record.** All 161 answers are in `docs/pedagogy/review/answers-2026-12-10-evo/responses.json` (uncommitted in
the main checkout until unit INT commits it). Every content section is answered. The rows of section "real" (`R-*`)
were not answered on the page; the owner ruled in chat instead: *"Approved the rest of the sign-off document. The
documents and curriculum from the Concord site take precedence; in any cases where they augment or clarify, use the
responses from that HTML page."* The seven `SEQ-*` rows read "Curriculum resources found -- use those instead", and
`SEQ-investigations` adds "Also include an open exploration."

**How the orchestrator reads that rule (its interpretation; where a line below is wrong, the owner corrects it):**
1. `R-structure`, `R-pages`: the page sequence, order, titles and page set are the real unit's (the ten activities in
   `docs/sims/evolution-readiness/inputs/concord-activity-*.json` and `ACTIVITY-ORDER.json` on branch `er-teacher`):
   drop a1p2 and a4p2, add the second uses of `three-sunlight` and `super-model-foxes-open`, move
   `field-one-plant-one-sunlight` to open "Changes in the Environment". An open exploration stays (the real activity
   10, "Experiment with Ecosystems", with its free-play page).
2. The four central questions `CQ-E-i1`…`i4` and `CQ-E-open` were approved on the page after the real materials were
   on it, so they stand as the owner's additions. They stay attached to the same model pages they were approved for;
   "investigation" survives only as the name of a question's group of pages, not as the order of the unit. The five
   intro decks stay with their question and mount on the first page, in the real order, of that group.
3. `R-grass-words`: the real texts say short, medium and tall grass and never grass roots. ST-E-038 (edited by the
   owner to "In the model, a grass plant changes its roots when the water in the ground changes.") and ST-E-040
   (approved as drafted) are applied as answered; a reworded form using the real terms is drafted and returned to
   the owner as two new rows. Not applied silently.
4. `R-need-language`: ST-E-018 and ST-E-022 were approved as drafted with the flag in view; they stay false.
5. `R-opening`: the owner approved the four clips for download after the row was on the page; the clip and the
   approved captions and know/wonder questions stand. The real wonder questions are not used.
6. `R-resource-cards`, `R-vocabulary`, `R-learning-points`: drafted from the real materials (unit RC); the drafts
   return to the owner. `D-resources` = "mine" is met by these materials.
7. `DEC-state-layer` = no ("compute these"): unit CR. `DEC-prop-e-r1` = yes: PROP-E-R1 is entered as ST-E-051 with
   the owner's wording. `DEC-text-only-decks` = no: decks ship with their pictures.

**Units from here.** All on an integration branch `er-028` (worktree `/Users/chaddorsey/.hazbot-worktrees/er-028`),
never on `main` directly; the merge of `er-028` into `main` is the owner's word.
- **INT**: `er-028` from `main`; merge `er-facts-state`, `er-specs`, `er-question-key`, `er-pictures`, `er-opening`,
  `er-dashboard`, `er-teacher`, and later `er-fixes`, `er-nudges`, `er-graph`, `er-media`, `er-cards` and (once unit
  M27 has landed it on `main`) `main` itself; commit the answers record; gates N and F green after each merge.
- **MEDIA** (`er-media`): download exactly the files answered yes (`DL-OPV-1, 3, 5, 7`; `DL-PH-i1-1-1, i2-2-1,
  i2-2-2, i3-1-1, i3-1-2, i3-3-1, i3-3-2, i4-1-1, i4-1-2, i4-2-1, i4-2-2`), build `evo-opening.mp4` and its poster,
  add photos beside the stills, SOURCES tables, credits.
- **RC** (`er-cards`): resource cards, glosses and learning points drafted from the real materials; review rows.
- **SQ** (on `er-028`, after INT's first pass): rebuild the sequence from the export per point 1 and 2.
- **AP** (on `er-028`, after SQ): apply the answers per `APPLY.md`; then **DF** (defaults profile, `D-defaults`).

## 8a. The owner's second ruling (2026-12-10, in chat) — supersedes points 2, 3, 5 and 6 of section 8

The owner: *"Go with the overall curriculum's resources over my suggestions."* So where the real curriculum has its
own content, it replaces what the owner approved on the page; the page's answers stand only where the real
curriculum is silent. Section 8's points change as follows (points 1, 4 and 7 are unchanged):

- **2 → Central questions are the real ones.** Each of the ten real activities has a discovery question
  (`docs/pedagogy/evolution-readiness/PAGES.md` and the `concord-activity-*.json` files on branch `er-teacher`).
  Those are the central questions, keyed by real activity `a1`…`a10` (which `evidence/question.ts` always
  accepted). `CQ-E-i1`…`i4` are withdrawn; `CQ-E-open` stays only if activity 10 has no discovery question of its
  own. The four "investigations" disappear altogether; branch `er-question-key` (keys `i1`…`i4`) becomes
  unnecessary and unit SQ removes what it added. The intro decks are rebuilt per real activity: slide words come
  from the real activity's opening page where it has one (ours only where the real page is silent, and then marked
  as ours); the approved stills carry over to the slide of the same model.
- **3 → Grass is short, medium and tall.** ST-E-038 and ST-E-040 are reworded to the real terms and applied; the
  owner is shown the result, not asked to choose.
- **5 → Opening questions are the real ones.** The real unit's three wonder questions replace the approved know and
  wonder questions: "Where did all life come from?" / "Why have some plants and animals died while others
  survived?" / "Why are there so many different forms of life?" (`OPENING_QUESTION_IDS` has three slots: know,
  wonder, connect; SQ decides from the code how three questions fit and says so.) The clip stays: it is the
  parity feature the owner asked for and approved files for, and the real unit has nothing to replace it with (its
  opening is a read-aloud book, which cannot be reproduced). The burned-in captions are ours and stay, the real
  unit having none.
- **6 → Learning points, glosses and resource cards from the real materials replace ours**, they are not proposals
  beside ours: unit RC's `lesson-evolution-readiness.proposed-2026-12-10.json` becomes the lesson file in unit SQ.
- **New: statements are checked against the real text, and the real text wins.** ST-E-010 follows the real page
  ("The Mystery Plants are annual plants. … the parent plant dies, before the winter."), not "almost all". Every
  other statement the real materials support is applied as answered. Statements the real unit never states
  (ST-E-044, ST-E-045, ST-E-050) are ours and stay as answered, since the real unit is silent.
- **New: what a page asks.** Real model pages carry their own prompts and challenges (keep the rabbit alive 30 s,
  then 100 s; "more than 50 plants with every rainfall level"; a snapshot on every model page). SQ finds out how
  wildfire and flood carry their real pages' prompts and does the same for evo; if they carry none, it reports
  that and adds none.

## 8b. The owner on the real questions and the pictures (2026-12-10, in chat)

Asked about `docs/pedagogy/review/evo-real-2026-12-10/questions-real.json` (unit QD), the owner answered: *"The five
sentences as posed by your suggestions are good."* and *"Go with a second capture pass for me to review."* So the
student forms of the five long questions are: a1 **"What do plants need to live?"** (a two-word change from the real
"What do they need to live?", basis paraphrase); a2 "Do all plant and animal “babies” look exactly like their
parents?"; a3 "How might differences in the offspring be related to its chances of survival in the same
environment?"; a4 **the full real question** ("How might differences in offspring be related to the offspring's
chances of survival when there is a big change in the environment?", 22 words, 131 characters: over the
118-character bar by the owner's decision, to be recorded as an owner exception where the reading check runs);
a5 "Are there ways that plants or animals can be different that you cannot easily see?". a6–a10 are the real
questions unchanged. The 19 slides of `decks-real.json` with `picture: null` get stills in a second capture pass
(unit PIC2, after the real page ids are wired), which the owner reviews as the first set was.

## 8c. Storyboard views for evo (unit SB; found 2026-12-10 about 20:15 EST)

`docs/handoff/025-storyboard-for-evolution-readiness.md` (written by plan 025's session, in the main checkout and on
branch `flood-engine`, commit `81844090`) asks the evolution readiness session to supply a `StoryViewsProvider`
(one view per graph, all graphs as a multi-view, the model view from pictures, a timeline) so an evo page with
`storyboard=1` shows the storyboard. Plan 028 did not know of it before; no unit briefed so far covers it. It is
**unit SB**, governed by that brief, to start after unit INT has settled `er-028`, and only once the storyboard code
(`apps/activity/src/storyboard/`) is on the base it branches from: if it is only on `flood-engine`, SB waits or
branches from there, and merging `flood-engine` with evo branches is the owner's word. Its view labels are
student-facing `W-SB-*` words and go to the owner. Not started; the owner has not yet said whether it runs before or
after evo is out of draft.

## 8d. State at 2026-12-10 20:15 EST

`main` is at `e38d5469` (plan 027 and the Reset message-box fix, fast-forwarded by unit M27 after gates and four
browser specs passed). Finished, on their branches, unmerged: GR (`er-graph` `9aa483bf`), RC (`er-cards`
`771e37d9`), MEDIA (`er-media` `434231ff`), QD (data in `docs/pedagogy/review/evo-real-2026-12-10/`, untracked in the
main checkout). Still running: INT (`er-028`), RN (`er-rename`), CR+SI (`er-nudges`), FX (`er-fixes`), M27's
measurement (`er-reset-box`). Open with the owner: glossed terms in our text; the graph-reading learning point; two
big-idea points with no page; the "balanced ecosystems" card; the DoD line in the evo credits; a per-image source on
`ContextPicture`; photos on introduction slides instead of beside stills.

## 8e. The owner delegates the open calls (2026-12-10, about 21:05 EST)

The owner, in chat: *"Do what's best -- your judgment on whatever works so we get finished most efficiently."* The
orchestrator's calls under that, each reversible and each the orchestrator's, not the owner's own words:

**Process.** (1) No more per-branch browser runs: the machine runs one browser spec at a time and the queue is not
first-come-first-served, so branch-by-branch verification starved other sessions for up to an hour. Units verify with
tsc, vitest, script checks and the fixtures gate; browser specs run once, batched, on `er-028`. (2) Evo browser work
is one queue invocation at a time. (3) The 24-model after-Reset measurement (branch `er-reset-box`,
`docs/completion/028-M27.md` there) is re-run last, when the queue is empty. (4) `er-028` takes `main` (now holding
plans 025 storyboard, 027 and the dashboard summary) before anything else is merged into it.

**Content defaults (applied as drafts; anything a student reads still goes to the owner's review page).**
- Glossed terms: our text may use a real-curriculum term (trait, adaptation, variation, …) once its gloss is approved.
- The graph-reading learning point (LP-E-P2) is kept as ours beside the real big ideas.
- The two real big-idea points no page serves (sorting into groups; fertile offspring within a species) are kept in
  the lesson file marked as taught off-screen, serving no page.
- The "balanced ecosystems" card keeps the real term; ST-E-047 stays false; the card's flag goes to the owner.
- Opening credits: the DoD endorsement line shows only for an opening whose credits include DoD footage.
- `ContextPicture` gains optional per-image sources (unit MEDIA's proposal); the five public-domain photos go on
  introduction slides that have no picture, not beside model stills.
- ST-E-038 and ST-E-040 take unit RC's short/medium/tall wordings.
- Unit SB (storyboard views) runs after evo is out of draft.

## 8f. Intro triads (the owner, 2026-12-10 about 21:20 EST) — a separate plan, 029 (renumbered 030: `docs/plans/2026-12-10-030-intro-triads-investigation.md`)

The owner asked for the triad posing rule to be investigated and set a cross-family direction: pose an easy "intro
triad" very early so the student picks an idea to test, statements one-run workable, three true statements allowed,
general across wildfire, flood, evolution readiness and connectedbio. Their words are quoted in full at the top of
`docs/plans/2026-12-10-030-intro-triads-investigation.md` (being written by an investigation agent, read-only on
code). This is not part of plan 028's units: evo's unbuilt triad nudge (unit SI's design, `docs/completion/028-SI.md`
on branch `er-nudges`) waits for 029's posing rule instead of being built to the old one.

## 8g. The owner's second review page (published 2026-12-10 about 22:11 EST)

The owner: *"If you need answers, create an HTML page for me"*. Round 2 is
https://claude.ai/artifact/DATkvXE1LBXr8vekEeXKBg (slug `627fd8fd-508b-4f4f-8a44-dbb9861bcc53`, private to the
owner, capability `db` with collection `answers`, same document shape as round 1: doc id = row id, fields `choice`,
`note`, `edit`; `section--<id>` with `approve-unflagged`). Built by
`docs/pedagogy/review/evo-round-2-2026-12-10/build-extra.mjs [worktree] [PIC2 placements file]` then
`page/build-page.mjs`, from `docs/completion/028-SQ-rows.json`, `028-RC-rows.json`, `028-SI-rows.json` (and
`028-AP-rows.json` when present) on branch `er-028`. First version: 23 sections, 233 rows: the orchestrator's calls to
confirm or overrule (`C-*`, including `C-merge`: merging `er-028` into `main`), open questions (`O-*`), the
dashboard's six (`DB-*`), the intro-triad questions not yet asked (`IT-*`), the opening clip, the ten questions, the
ten decks, opening questions, learning points, photo placements, resource cards, glosses, nudges, two small words.
Owed to the page when their units finish: unit AP's rows, unit PIC2's stills, plan 029's flood intro triads.
Read the answers with the artifact database tool (`db_list`, collection `answers`).

## 8h. The owner's round-2 answers (read 2026-12-10 about 23:45 EST)

All 109 documents are in `docs/pedagogy/review/answers-2026-12-10-evo-round-2/responses.json` (untracked in the main
checkout until a unit commits it); the rows as the owner saw them are
`docs/pedagogy/review/evo-round-2-2026-12-10/extra-sections.json`. Of 270 rows: 86 answered singly, 183 approved by
a section's "approve the unflagged rows", 1 without a choice (`OPQ-know`, note "Already responded about these
above", which refers to `O-opening-slots` = three).

**Decisions.** All nine `C-*` calls confirmed, including **`C-merge` = yes: merge `er-028` into `main` once its
gates and browser run are green.** `O-prompts` yes (carry the real pages' prompts as flood does). `O-opening-slots`
= three (add a third answer box: a change to the opening type shared with wildfire and flood; their behaviour must
not change). `O-rabbit-photo` out. `O-dock` leave. `O-suggest` leave. `O-balance-card` keep. `O-measure` yes
(overnight). Dashboard: `DB-1` no (not yet: bring a per-descriptor list), `DB-2` no (the six shared descriptors that
fired apply as they are), `DB-3` yes (keep the setting groups), `DB-4` no (no statements compete), `DB-5` yes (evo in
the wildfire and flood dashboards' links), `DB-6` yes. Intro triads (plan 029): `IT-verdict` no, `IT-discount` yes,
`IT-budget` yes, `IT-wildfire` yes (build readers), `IT-evo` yes, `IT-lab-cb` yes, `IT-picker` none, `IT-unknown`
no, `IF-budget` exempt (the intro triad goes through even when the visit's moves are used up), `IF-1` approve, `IF-3`
approved with its section, **`IF-2` rejected**: "The first statement doesn't work on Activity 1 where the gauges
aren't visible especially -- let's find a triad that works for this activity."

**Wording.** Approved by section: the clip, the ten questions, the ten decks, learning points, cards, glosses,
nudges, the two small words, the second set of stills, unit AP's sections. Edits: `CQ-E-a4` student form → "How
might differences in offspring relate to chances of survival during big changes in the environment?" (103
characters: the reading exception of section 8b is no longer needed); `AP-ST-E-040` → "When the water comes back,
small and medium grass grow below the dam again."; `W-CX-a8-1-s1` → "In this activity, you will explore how adding a
dam to an ecosystem affects the plants and animals there."; `card:passed-down` → "Leaf size is passed down from a
parent plant to its young. Features passed down like this are called inherited traits.". Rejected: `AP-DE-E-15`
(drop the edge), `AP-SW-E-036` (withdraw the sign wording), `W-CX-a4-3-s2` with the note "Find an image" (meaning
not clear: the row is a sentence), and the fifteen `<slide>-picture` rows "(no picture)" with the note "Find an
image", which the orchestrator reads as: no slide stays text-only. Fourteen of those slides have the stills the owner
approved in section `stills-2`; **a3-1 still needs an image.** `AP-CL-ST-E-021` approve: the mountain claim needs a
reader that tells a slow rise from a fast one (new work).

**Open with the owner after this reading:** what `IF-2`'s note asks (IF-2 is posed on activity 3; IF-1, approved, is
the one on activity 1 and holds the statement the note names); what "Find an image" on `W-CX-a4-3-s2` means; whether
ST-E-038 ("a short grass plant changes into tall grass") should say small and big, to match the owner's "small and
medium" in ST-E-040; an image for slide a3-1 (a photo needs the owner's yes per file).

## 8i. The owner on the four open points and the opening (2026-12-10 about 23:55 EST, in chat)

Verbatim: *"Wait -- the third answer box should not happen if it changes a shared convention; make this whatever is
shared across all. 1) Both if they can't be shown -- we want intro triads to be achievable. But to be clear, the
intro triad concept is something we want to fade after a few pages -- it should return to our prior paradigm after
the first couple pages -- we want to scaffold students to begin to adapt given claims and then ultimately get them
soon to creating their own claims after that. Adjust activity / triad paradigms following the first activity across
simulation types accordingly. 2) That was a slip. 3) Make it match the legend/provided text to avoid confusion.
4) Find an image for that one too."*

So: **the opening keeps two answer boxes** (the shared form; `O-opening-slots` = three is withdrawn; the first box
holds the first real question, the second the other two, as unit SQ built it). `W-CX-a4-3-s2` is approved (the
rejection was a slip). ST-E-038 and ST-E-040 use the words the model itself shows the student for the grass (its
chart legend and labels): the applying unit reads them from the model and uses exactly those. Slide a3-1 gets an
image: candidates are found and shown to the owner for a yes per file. Intro triads: see plan 029, section "Owner's
second direction".

## 9. Merged (2026-12-11 about 01:55 EST)

`er-028` (head `6fec3fa0`) was merged into `main` as `96f32d53` by the orchestrator, on the owner's `C-merge` = yes,
after unit AP2 reported every gate green and 32 browser specs (113 tests) passing with `er-028` 0 commits behind
`main`. The merged tree is identical to `er-028`'s. Not pushed. The main checkout's git-ignored evo bundle was
refreshed from the `er-028` worktree; 23 untracked files that were byte-identical to tracked ones were moved aside
before the merge (session scratchpad, `main-untracked-backup/`). State: evo is on the real Concord sequence, its
six draft members are released, and it has a defaults profile (`docs/completion/028-AP2.md`).
**Owed after the merge** (028-AP2.md lists them): the owner's look at one alt row and two page tours
(`docs/completion/028-AP2-rows.json`); the real pages' prompts (`O-prompts` yes); wiring the twelve approved
glosses (needs a shared anchor mechanism); a reader for a slow against a fast mountain rise (CL-ST-E-021); an evo
dashboard offer and the per-descriptor list (`DB-1`); storyboard views (`C-storyboard`); a legible pointing pose;
the opening clip is not shown with no switches because no simulation's profile includes `opening`; the 24-model
after-Reset measurement (`O-measure` yes: overnight; branch `er-reset-box`); "roots" in teacher-side triad and
reveal wording. This section is uncommitted in the main checkout.

## 10. The opening by default, glosses, and commits (the owner, 2026-12-11 about 02:05 EST, in chat)

Verbatim: *"opening clip should show on all simulation families (wildfire, flood, evolution readiness, connectedbio)
on first activity load by default. Fix what's needed to show glosses. Commit when you think it's appropriate and not
disruptive."* So: (a) the shared rule that keeps `opening=` out of every profile is changed by the owner: each
family's opening shows by default on the first load of its first activity. Connected Bio has no opening content
today (`OPENINGS` in `packages/contracts/src/opening.ts` holds wildfire, flood and evo): the mechanism must cover it,
and its clip, captions and questions are content the owner has not supplied or approved. (b) The twelve approved evo
glosses are to be shown, with whatever shared anchor mechanism that needs, wildfire's and flood's glosses unchanged.
(c) The orchestrator may commit, and merge finished, verified work, when that does not disrupt other sessions;
pushing is still the owner's. Unit OG, branch `opening-glosses` from `main`.

## 11. Unit OG merged, and the owner's answers on its rows (2026-12-11 about 08:40 EST)

Branch `opening-glosses` was merged into `main` at `500903c8` (not pushed) after the orchestrating session re-ran: tsc for apps/activity (exit 0), vitest for apps/activity (384 files, 5501 passed, 23 skipped), `npm run -s test:scripts` (462 pass, 0 fail), `node scripts/pedagogy-check.mjs` (32 passed), and browser queue run `og028c` at commit `7955bc48` (`nb1-notebook` 4 passed, `flood-saved-runs` 2 passed, `og-defaults-opening` 6 passed). The completion note is `docs/completion/028-OG.md`; screenshots are in `docs/completion/028-OG-shots/`.

Correction recorded with its evidence: `nb1-notebook` and `flood-saved-runs` failed in runs `og028a` and `og028b` only because the git-ignored flood bundle `apps/activity/public/sim/flooding-model` in the main checkout (and in worktrees copied from it) was stale: `grep -rl hazbotRun` found 0 files there and 1 file in the `er-028` worktree's bundle, so flood run ticks stayed at 0. The bundle in the main checkout, `opening-glosses` and `intro-triads` was replaced with the `er-028` worktree's copy at about 08:12 EST; both specs then passed.

The owner, in chat, to five rows of `docs/completion/028-OG-rows.json` as put to them ("Yes to all five OG recommendations"):

| Row | Answer |
|---|---|
| `OG-amendment-11` | keep: the default opening does not lift amendment 11; statements still wait for a first run |
| `OG-form` | modal, with the context slides in the same modal after the clip |
| `OG-old-records` | accept: a record that dismissed the first deck before unit OG sees the clip once, alone |
| `OG-gloss-press` | press to open |
| `OG-gloss-once` | first appearance in each piece of text |

Not put to the owner as questions, so not answered: `OG-seen` (built as: remembered by the dismissal), `OG-gloss-unseen` (producer, consumer, extinction appear in no on-screen text), `OG-cbio-content` (Connected Bio has no opening until the owner supplies clip footage, three captions, two questions and the page).

### 11a. Correction, and three more answers (2026-12-11 about 08:55 EST)

Correction with its evidence: the merge `500903c8` did not pass tsc. `main` had moved between `7731b888` (the base of `opening-glosses`) and the merge, by `4a5ae797` (merge of `flood-engine`, plan 029 DU-D13), and the merged `apps/activity/src/main.ts` imported `currentUser` from `./users/seam` twice (lines 46 and 66; `npx tsc --noEmit -p .` printed TS2300 twice). The checks in section 11 were run on the branch at `7955bc48`, not on the merged tree. The duplicate at line 66 was removed on `main`; then tsc for apps/activity printed nothing and vitest for apps/activity gave 387 files, 5517 passed, 23 skipped. Lesson recorded: gates are re-run on the merged tree, not only on the branch.

The owner, in chat ("The first two are fine as recommended. Connected Bio can hold for the moment."):

| Row | Answer |
|---|---|
| `OG-seen` | keep: remembered by the dismissal at Start Exploring |
| `OG-gloss-unseen` | leave until a card or deck uses the word |
| `OG-cbio-content` | on hold; no Connected Bio opening for now |

### 11b. The owner approves the three AP2 rows, and the after-Reset promotion (2026-12-11 about 09:25 to 09:35 EST, in chat)

- "I approve the alt text and page tours.": rows `W-CX-a3-1-alt`, `TOUR-a3p2`, `TOUR-a10p9` of `docs/completion/028-AP2-rows.json` are approved as written there. To apply: `W-CX-a3-1-alt` becomes approved in the store (the photo's alt then shows without `drafts=1`), and the `drafts=1` guard on the a3p2 and a10p9 page tours in `apps/activity/src/sims/evolution-readiness/scripts.ts` is removed (21 tours play with `tour=1`).
- "Mark it as replaying exactly, yes.": `field-three-plants-breed-true` after Reset, on the evidence in `docs/completion/028-M27.md` (branch `er-reset-box`): 20 of 20 for all 24 models; one miss for `five-water-three-plants` in 82 samples (run `m27-rerun-b`, tick 30, digests 3040236894 vs 3426274197, machine load 8.6), which stays marked exact and is recorded as a one-off to watch.

## 12. Units LO and SB, and the round-3 page (2026-12-11 about 11:00 EST)

- **Unit LO** (branch `er-leftovers`, note `docs/completion/028-LO.md`, owner rows `docs/completion/028-LO-rows.json`) was merged into `main`. It adds 50 draft rows of the real Concord page prompts (shown only under `drafts=1`), the two-run rise reader for CL-ST-E-021 (`facts/rise.ts`, read by nothing at run time yet), and lists 30 teacher-side grass-wording rows without changing any. On the merged tree `apps/activity/src/curricula/evolution-readiness/framing.test.ts` failed tsc (it used `erScriptsAt`, removed by the `ap2-approve` merge); commit `688e497e` changed it to `erScripts`. After that: tsc for apps/activity printed nothing; vitest apps/activity 392 files, 5552 passed, 23 skipped; `test:scripts` 464 pass, 0 fail; `pedagogy-check` 32 passed.
- **Unit SB** (branch `er-storyboard`, head `f770ea20`, note `docs/completion/028-SB.md` on that branch) is NOT merged: it changes what an evo record stores (a per-second graph history on each stop) and replaces the first dashboard version's counts table with the weighed view, both the owner's to confirm. Known when it merges: other checkouts need `npm run build:sim -- evolution-readiness`; `apps/activity/e2e/du4-dashboards-for-user.spec.ts` lines 77 and 123 expect exactly two dashboard links and fail on `main` since evo's link (DB-5) was added.
- **The round-3 page for the owner**: sources in `docs/pedagogy/review/evo-round-3-2026-12-11/` (`build-extra.mjs`, `028-SB-rows.json` copied from `er-storyboard`, `extra-sections.json`, `page/`); 10 sections, 125 rows: three intro-triad questions (plan 030: `BR3-adapt-cmm`, `BR3-pose`, `BR3-budget`), SB's 34 rows, LO's 88 rows. Published as artifact slug `496c6a18-fba0-41a1-9a68-2d96ffdc18e1`; answers are in its `answers` collection, one document per row id.

## 13. Round-3 answers applied (2026-12-11); round 4 open

The owner answered every row of the round-3 page (56 documents covering 125 rows; saved in
`docs/pedagogy/review/answers-2026-12-11-evo-round-3/responses.json`, commit `6b586401`).

- **Unit LO2** (`docs/completion/028-LO2.md`; merge `3306e225`): the 50 real-page prompts are approved and show by
  default; the a5p4 typo is fixed; 26 teacher-side grass rewordings applied, five held rows unchanged; `facts/rise.ts`
  is still not read at run time (`LO-021-use` = later). **Not applied:** `LO-021-runs` = yes. It needs a new affordance
  entry (owner's wording) and would change the run-time claim map so ST-E-021 gets no evidence on a4p3; it conflicts
  with "later". Awaits the owner (round-4 row `R4-021-runs`).
- **Units SB and SB2** (`docs/completion/028-SB.md`, `028-SB2.md`; merge `91d1095e`): evo storyboard views and the
  weighed evo dashboard are on main; two labels approved; "All graphs" only with two or more charts; the 27 DB-1
  descriptors apply to evo; a8p4 long-title overflow fixed. Beyond the literal rows: `offerFor` in `pipeline.ts` now
  adds flood's notebook-switch guess for evo (round-4 row `R4-db-notebook`).
- **Checked on the merged tree at `91d1095e`** (evo bundle rebuilt in the main checkout): tsc clean ×5; vitest activity
  394 files, 5583 passed; reporting 183 passed; `test:scripts` 465 pass; pedagogy-check 32. Browser runs and the two
  pins were run by the units on their branches, not re-run on the merged tree.
- **Intro triads** (plan 030): the three answers are applied on branch `intro-triads` (head `1c930baf`,
  `docs/completion/030-BR4.md`); the branch stays unmerged and `intro=1` is in no defaults profile.
- **Round 4** is open: page https://claude.ai/artifact/RX5jMaJggr4Gv2enS2JD6W (slug
  `c68e8e5a-1942-4c82-b88e-4bfb8b822a07`, collection `answers`), sources in
  `docs/pedagogy/review/evo-round-4-2026-12-11/`. Seven follow-up rows (`R4-*`) and the eight evo-port rows (`BR4-E-*`).
  Nothing in it is approved until the owner answers.
- Still open, not on the page: a comment in `apps/activity/src/defaults.ts` says the a3p2 and a10p9 tours need
  `drafts=1` (stale); `claims-flood.md` is stale on main (a5p4 → a5p5 on three claims; flood's to regenerate);
  `EVO_DRAFT_NOTE` still says six descriptors (shown on no page).

## 14. Round-4 answers applied (2026-12-11); round 5 open

The owner answered all 15 round-4 rows, each with the recommended choice
(`docs/pedagogy/review/answers-2026-12-11-evo-round-4/responses.json`, commit `56f27dc3`).

- **Unit R4** (`docs/completion/028-R4.md`; merge `b089e15f`): "All graphs" stacked on the dam pages; the `du4` spec
  expects three dashboard links (it needs `HAZBOT_DEMO_USERS` set to run); stale notes corrected. `R4-021-runs` = leave,
  `R4-a5p4-lead` = keep, `R4-db-notebook` = keep: nothing built. Checked on the merged tree: tsc clean ×5; vitest
  activity 5584 passed; reporting 183; `test:scripts` 465; pedagogy-check 32. Browser runs were the unit's, on its branch.
- **Plan 030 unit EP** (branch `intro-triads`, head `15533237`, `docs/completion/030-EP.md`; NOT merged): the two flood
  fixes and evo's intro port (per-box readers for ST-E-001, 002, 004–008; intro on a1p3 and a1p4 behind `intro=1`).
  The evo adapt and author points are the next unit (the owner chose "after the intro port").
- **Round 5** is open: page https://claude.ai/artifact/HH6Qr1KBGwo1J3YBJfCwp6 (slug
  `83d1741f-2b1d-4ed8-aa25-2b866f53bffb`, collection `answers`), sources in
  `docs/pedagogy/review/intro-round-5-2026-12-11/`. Six `EP-*` rows and `R5-covered`, `R5-merge`. Merging
  `intro-triads` and turning `intro=1` on remain the owner's word.

## 15. Round-5 answers applied; intro triads merged and on by default (2026-12-11); round 6 open

The owner answered all 8 round-5 rows (`docs/pedagogy/review/answers-2026-12-11-intro-round-5/responses.json`, commit
`793a9b1c`). Two differ from the recommendation: `EP-scope-per-page` = once (one intro triad per activity), and
`R5-merge` = the owner's note, exactly: "Merge and leave intro=1 on for testing".

- That note was read by the orchestrator as: merge `intro-triads` into main, and intro ON by default in flood's and
  evo's defaults profiles, `intro=0` turning it off. This lifts the earlier rule that `intro=1` is in no defaults
  profile. The default-on change is commit `45437a48`, revertible alone. The reading awaits the owner's confirmation
  (round-6 row `EA-intro-default`).
- **Plan 030 unit EA** (`docs/completion/030-EA.md`): IE-1..3 approved; one intro triad per activity; evo intro signs
  placed clear of the model's controls; evo's adapt point (a2p2, a2p7) and author point (from a3p2).
- **Merged**: `intro-triads` into main at `60906935` (main then also held flood-engine's WF5). Before the merge the
  untracked main copy of the plan-030 file was removed; the branch's tracked copy replaced it. Checked on the merged
  tree, evo bundle rebuilt: tsc clean ×5; vitest activity 429 files, 5804 passed; reporting 183; sim-host 241;
  contracts 55; `test:scripts` 494 pass; pedagogy-check 33. Pins (replay `63b903c0…`, flood H2 `cdd032f3…`) were the
  unit's run on the branch, by default only. Browser on the merged tree: queue label `mainintro` (see
  `/tmp/hazbot-e2e/e2e-mainintro-summary.txt`; result recorded in the next section when it finishes).
- **Round 6** is open: page https://claude.ai/artifact/Cfx1HisqVcKeUnRCjZtSAY (slug
  `5e84afc0-ed7a-4b3a-ac40-7d38a48a8ea5`, collection `answers`), sources in
  `docs/pedagogy/review/intro-round-6-2026-12-11/`; seven `EA-*` rows from `docs/completion/030-EA-rows.json`.
- Known, not fixed: two of evo's intro signs (the crocodile's and the rabbit's) overlap at the edge on a1p3 and a1p4;
  arc-walk's first test takes about 4.6 of its 5 minutes and failed once under load.

## 16. Round-6 answers applied (2026-12-11); round 7 open

- Section 15's browser run on the merged tree (queue label `mainintro`, commit `7aa2d867`): defaults-on 7, it1-intro-triad
  5, ie1-evo-intro 3, ea1-evo-arc 3, er-boots 3, flood-triads 2, cm1-change-my-mind 2; all passed.
- The owner answered all 7 round-6 rows (`docs/pedagogy/review/answers-2026-12-11-intro-round-6/responses.json`, commit
  `b872a738`). `EA-intro-default` = confirm: intro on by default for flood and evo is the owner's confirmed word.
  `EA-E-inspect` = fund (the recommendation was later); `EA-E-places-three` = fund; the rest confirm what was built.
- **Plan 030 unit ER2** (`docs/completion/030-ER2.md`; merge `0f09adce`): readers for ST-E-019 (`facts/young-places.ts`)
  and ST-E-013, 016, 017 (`facts/inspect.ts`), each confirmed on the real recording
  `fixtures/evolution-readiness/er2-a2p7.json`; the record gained, on the three-sunlight model only (a2p7, a3p2),
  `state.places` and `AgentInspected.at {x, y}`; evo intro signs no longer overlap. Checked on the merged tree, evo
  bundle rebuilt: tsc clean ×5; vitest activity 432 files, 5839 passed; reporting 183; sim-host 241; `test:scripts`
  494 pass; pedagogy-check 33. Pins and browser were the unit's, on its branch; a merged-tree browser run is queue
  label `mainer2`.
- Some ER2 commits (`45c304fb` on) carry a "Claude Opus 5.5" attribution line rather than the project's usual one; left
  as committed.
- **Round 7** is open: page https://claude.ai/artifact/WhFc1n7MB1gCKNCgNNzU3T (slug
  `f077c593-2c2f-4390-80cf-709975e002f2`, collection `answers`), sources in
  `docs/pedagogy/review/intro-round-7-2026-12-11/`; rows `ER2-E-019-would`, `ER2-E-013-box`, `ER2-E-inspect-pages`.
- Still without a reader on evo: ST-E-011 (not funded); ST-E-006 and 007 on a2p2 (a field model, no per-box data).
- Plan 030 work not started: Lab statements; wildfire claim readers, then wildfire claim cards. Connected Bio's
  opening is on hold by the owner.

## 17. Round-7 answers (2026-12-11): the ER2 readers stand as built

The owner answered the three round-7 rows with the recommended choices
(`docs/pedagogy/review/answers-2026-12-11-intro-round-7/responses.json`): `ER2-E-019-would` = seen, `ER2-E-013-box` =
new-box, `ER2-E-inspect-pages` = three-only. All three are what unit ER2 built; no code change. Section 16's
merged-tree browser run (queue label `mainer2`): ea1-evo-arc, ie1-evo-intro, er-boots, defaults-on, it1-intro-triad
all exit 0. No review page is open. Not started and awaiting the owner's word to begin: Lab statements; wildfire
claim readers, then wildfire claim cards; Connected Bio's opening (on hold). Nothing on main is pushed.

## 18. The Lab and wildfire readers (2026-12-11, evening); round 8 open

The owner, in chat: "Do the Lab statements and the wildfire claim readers".

- **Plan 030 unit WR** (`docs/completion/030-WR.md`; merge `ba228fbd`): pure wildfire claim readers
  (`apps/activity/src/sims/wildfire-model/facts/claims.ts`) for ST-W-001, 003, 008, 011–016, 018, 020, each confirmed on
  a real recording; read by nothing a student sees; nothing added to the record. Finding: no triad of approved
  statements can be settled by one ordinary run on a2p3 (wildfire's intro page by the owner's `C-wildfire`).
- **Plan 030 unit LB** (`docs/completion/030-LB.md`; merge `9a787c4a`, the plan-030 file's two appended sections both
  kept): per-run readers for the Lab's five statements and the adapt point on the Lab's pages through the shared
  presenter. Off by default (`intro=1` is not in the Lab's profile), and as built never reached in real use, because
  nothing on the Lab brings an answered statement back for the second answer flood's moment waits for.
- Checked on the merged tree (`9a787c4a`): tsc clean ×5; vitest activity 440 files, 5932 passed; `test:scripts` 495
  pass; pedagogy-check 33. Pins and browser runs were the units', on their branches.
- `ft2-triads`' wildfire test fails on main and has since WF2 (`44545ff2`, 2026-12-09): the engine poses a statement only
  after a run completed in the current visit, and the spec's second visit runs none. Not caused by plan 030; diagnosis
  by reading, no browser run. Not fixed (round-8 row `R8-ft2`).
- **Round 8** is open: page https://claude.ai/artifact/MYPBXfBKGmVskT43C3j9Zw (slug
  `a6587ffa-df2d-4111-aba5-2a9d6a424f26`, collection `answers`), sources in
  `docs/pedagogy/review/intro-round-8-2026-12-11/`; 5 `LB-*` rows, 12 `WR-W-*` rows, `R8-ft2`.

## 19. Round-8 answers applied (2026-12-11, night); round 9 open

The owner answered all 18 round-8 rows (`docs/pedagogy/review/answers-2026-12-11-intro-round-8/responses.json`, commit
`7fc77561`). Three differ from the recommendation: `LB-budget` = exempt, `WR-W-IW-1` = drop, `WR-W-adapt-write` = fund.

- **Plan 030 unit LB2** (`docs/completion/030-LB2.md`; merge `b15a5921`): the Lab's adapt point comes at a run's end
  (Reset or a Starting Water Level change), `intro=1` is in the Lab's defaults profile (the owner's `LB-default`),
  and the point is outside the Lab's visit budget. Checked on the merged tree: tsc clean ×5; vitest activity 441 files,
  5944 passed; `test:scripts` 495; pedagogy-check 33.
- **Plan 030 unit WR2** (`docs/completion/030-WR2.md`; merge `044c113d`, the plan-030 file's appended sections all
  kept): six intro-only a2p3 statements ST-WI-001…006 drafted in `docs/pedagogy/store/authored/intro-drafts.json`
  (PROPOSED; no generator reads the file; unseen by students), with readers and 33 real recorded a2p3 runs; rows
  IW-1…3 withdrawn; the intro check's wildfire rules (page-target, zone count, IT13 table) with flood's and evo's
  results byte-identical before and after; the two-run wind reader for ST-W-006 (`facts/wind.ts`, wired nowhere);
  `ft2-triads`' wildfire test fixed (test only). Checked on the merged tree: tsc clean ×5; vitest activity 444 files,
  5983 passed; `test:scripts` 501; pedagogy-check 33. Pins and browser batches were the units', on their branches;
  a merged-tree browser run is queue label `mainlb2` (g9-dispute-button, lb1-lab-arc, lab-switches, defaults-on).
- **Round 9** is open: page https://claude.ai/artifact/F75APAHyGYFWUzG6V8scdT (slug
  `7238f7f8-7efc-495a-bc79-38c3dd98d0ae`, collection `answers`), sources in
  `docs/pedagogy/review/intro-round-9-2026-12-11/`; rows `WR2-D1`…`D6` (the drafted wordings), `WR2-rows`,
  `WR2-a2p4`, `WR2-001-hold`, `WR2-wind-speeds`, `LB2-author-budget`.
- Not started: moving approved drafts into `intro-triads.json`; wildfire's intro port and wiring; wildfire's claim
  cards / "Test this" / pointable box (the owner's `C-wildfire-pieces`: after the readers); ST-F-010 is posed by no
  Lab rule.

## 20. Round-9 answers applied (2026-12-12); round 10 open

- Section 19's merged-tree browser run (queue label `mainlb2`): g9-dispute-button 7, lb1-lab-arc 3, lab-switches 3,
  defaults-on 7; all passed.
- The owner answered all 11 round-9 rows (`docs/pedagogy/review/answers-2026-12-12-intro-round-9/responses.json`,
  commit `0937390a`): ST-WI-002…006 approved as written; ST-WI-001 dropped; `WR2-rows` = other, note "IW-6", read by
  the orchestrator as IW-6 (ST-W-001 / ST-WI-005 / ST-WI-006) being the one approved row; a2p3 only; the wind reader on
  any two speeds; `LB2-author-budget` keep.
- **Plan 030 unit WP** (`docs/completion/030-WP.md`; merge `44e0396a`): those approvals; wildfire's intro sequence on
  a2p3 through the shared presenter, mounted beside wildfire's engine (`features/engine.ts` `mountEngineIntro`),
  behind `intro=1` and NOT in wildfire's defaults profile; IW-5 left PROPOSED. Checked on the merged tree: tsc clean
  ×5; vitest activity 446 files, 6000 passed; `test:scripts` 506; pedagogy-check 33. Pins and the browser batch were
  the unit's, on its branch; a merged-tree browser run is queue label `mainwp`.
- **Round 10** is open: page https://claude.ai/artifact/YAanBFeaXi7xjrFbRVfL85 (slug
  `fc61cf33-b078-4fe3-8ac7-612b342b8a76`, collection `answers`), sources in
  `docs/pedagogy/review/intro-round-10-2026-12-12/`; seven `WP-*` rows and `R10-wf-arc`.
- Not built: wildfire's adapt point (a2p4) and write point (a2p5); the scoped proposal is in `030-WP.md`.

## 21. Round-10 answers applied (2026-12-14); round 11 open

- Section 20's merged-tree browser run (queue label `mainwp`): wp1-wildfire-intro 3, ft2-triads 2, statement 1,
  defaults-on 7, sim-boots 1; all passed.
- The owner answered all 8 round-10 rows with the recommended choices
  (`docs/pedagogy/review/answers-2026-12-14-intro-round-10/responses.json`, commit `7db29794`): `WP-default` = on
  (intro on by default for wildfire), `R10-wf-arc` = here, `WP-IW-5` = withdraw, `WP-LP` = confirm, the rest as built.
- **Plan 030 unit WA** (`docs/completion/030-WA.md`, which ends with the arc's state per family; merge `5347ca68`):
  `intro=1` in wildfire's defaults profile (commit `aa66bda1`, revertible alone); "Test this" on wildfire's statement
  card; the adapt point on a2p4 at run end (wildfire's engine never poses a statement twice); the write-your-own point
  on a2p5; Hazbot points from home on wildfire. The agent was cut off once by a network error and resumed from the
  worktree's state.
- Checked on the merged tree: tsc clean ×5; `test:scripts` 507 pass; pedagogy-check 33; vitest activity 449 files,
  6031 passed and 1 failed on two full runs: `src/reporting/dashboard/user-record.test.ts` (plan 029 DU4, flooding-model
  case) times out at 5000 ms in the full suite while a browser run was also going; alone it passed 3 of 3 runs. A load
  timeout in another unit's test, not a logic failure of this merge; not fixed. Pins and the 16-spec browser batch were
  the unit's, on its branch; a merged-tree browser run is queue label `mainwa`.
- **Round 11** is open: page https://claude.ai/artifact/Y7Zk82mqcA1R1N1DGSn6fN (slug
  `fbf5f0a1-3097-49de-a2f4-bf9499f91e5d`, collection `answers`), sources in
  `docs/pedagogy/review/intro-round-11-2026-12-14/`; nine `WA-*` rows.
- Known limits: on a2p4 the adapt point needs a return visit (the engine's first card there is ST-W-010, which has no
  reader; row `WA-a2p4-reach`); saving a "Test this" adaptation of an intro-only statement (ST-WI-*, ST-FI-*) does
  nothing (ids not in `TEST_FROM_IDS`; found by reading, not tested in a browser).
