# C0b: the development-sample revision of the rubrics (plan 015, unit C0, second half)

Plan 015 (`docs/plans/2026-12-05-015-feat-flood-data-informed-scaffolding-plan.md`), unit C0, the one permitted revision
of the rubrics against a small development sample of real answers. Done 2026-12-05 by the C0b/C1 agent (Claude Opus 5.5)
in worktree `~/.hazbot-worktrees/claims-map`, branch `flood-chooser`, under the owner's answer Q1 of 2026-12-05 (agents may
read students' free-text answers to code them). **No student's words appear in this file**: categories, counts and
patterns are described in the coder's own words. Counts of 1 to 4 are written "fewer than 5"; a column whose header ends in
" (n)" is a count column. Codes here are one coder's (this agent's) judgements: **coded, single coder, no agreement
measured**. Not reviewed by the owner.

## 1. The development set

- **30 cohort students**, drawn by `tools/flood-data/c0b-dev-sample.mjs` with seed 20261205: each student's class is the class
  of the learner run with the most final answers; seats are allocated to classes in proportion to class size (largest
  remainder) with a cap of 3 per class (10% of the set), and students are drawn at random within each class. Result: 30
  students from 20 of the 38 classes, no class with more than 3. The list is on the data side only:
  `/Users/chaddorsey/hazbot-data/flood/analysis/c0-dev/dev-students.csv` (student id, class id, a label D01 to D30).
- **These 30 students are used only for rubric development. They are excluded from every later reliability sample**
  (C1's 15% second pass and any adjudication sample). Later units read `dev-students.csv` to exclude them; the data-side
  text tables of C1 (`analysis/c1-text/`) carry a `dev` flag on every row for this purpose. Their answers are still coded in
  C1's first pass like everyone else's.
- **What was read:** for each of the 38 open and image rubrics (21 tier 1, 11 tier 2, 6 optional), each development
  student's final answer (1,130 student-question finals; the rest of the 1,140 had no final answer), with the paired choice
  supplied where the rubric names one. For the five rubrics chosen as hardest, also each student's earlier settled versions
  (the last version of each earlier episode under the revision rule of `C1-text-sizing.md` section 4): 30 earlier versions, 20
  of them non-empty. The C0 note names no five hardest rubrics; it names the hardest **fields** (`hedged` against
  `asserted`, `support` on short answers, `m2_justification_basis`, certainty reasons). The five chosen are the rubrics
  that carry those fields on multi-part answers: **22268** (relation_form), **22295** and **22384** (risk_basis), **22327**
  (m2_justification_basis), **22329** (certainty reasons).
- **How:** the coder tried each rubric on every answer, writing for each a response status, the correctness the rubric
  **as written** gives (cannot-tell where the draft gives no place), the correctness under the **revised** rubric, and a
  short note in the coder's words (data side: `analysis/c0-dev/codes/<question>.csv`). Only `response_status` and
  `correctness` (and the basis on 22327 and 22384) were coded for every answer; the other fields were tried on the answers
  but not recorded one by one.

## 2. How the development answers fell (revised rubrics)

| Q | tier | dev students with a final (n) | substantive (n) | no codable text: blank, dont-know, copied, refers-elsewhere, joke (n) | image text absent (n) | correct (n) | partially-correct (n) | incorrect (n) | off-topic-or-blank (n) | cannot-tell (n) | code moved by the revision (n) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 22250 | tier-1 | 30 | 28 | fewer than 5 | 0 | 12 | 5 | 8 | fewer than 5 | fewer than 5 | fewer than 5 |
| 22255 | tier-1 | 30 | 29 | fewer than 5 | 0 | 17 | 7 | fewer than 5 | fewer than 5 | fewer than 5 | 6 |
| 22258 | tier-1 | 30 | 29 | fewer than 5 | 0 | 20 | 8 | 0 | fewer than 5 | fewer than 5 | 9 |
| 22268 | tier-1 | 30 | 29 | fewer than 5 | 0 | 6 | 17 | 5 | fewer than 5 | 0 | fewer than 5 |
| 22269 | tier-1 | 30 | 29 | fewer than 5 | 0 | 23 | 0 | fewer than 5 | fewer than 5 | fewer than 5 | 0 |
| 22295 | tier-1 | 30 | 25 | 5 | 0 | 8 | 5 | 11 | 6 | 0 | fewer than 5 |
| 22305 | tier-1 | 30 | 29 | fewer than 5 | 0 | 18 | 11 | 0 | fewer than 5 | 0 | 5 |
| 22326 | tier-1 | 30 | 27 | fewer than 5 | 0 | 10 | 12 | fewer than 5 | fewer than 5 | fewer than 5 | 0 |
| 22327 | tier-1 | 30 | 29 | fewer than 5 | 0 | 7 | 14 | 6 | fewer than 5 | fewer than 5 | 5 |
| 22329 | tier-1 | 30 | 27 | fewer than 5 | 0 | 14 | 7 | fewer than 5 | 5 | fewer than 5 | fewer than 5 |
| 22358 | tier-1 | 30 | 27 | fewer than 5 | 0 | 6 | 14 | fewer than 5 | 7 | fewer than 5 | 7 |
| 22360 | tier-1 | 27 | 12 | fewer than 5 | 14 | fewer than 5 | fewer than 5 | fewer than 5 | fewer than 5 | 0 | fewer than 5 |
| 22361 | tier-1 | 30 | 29 | fewer than 5 | 0 | 14 | 13 | fewer than 5 | fewer than 5 | fewer than 5 | fewer than 5 |
| 22367 | tier-1 | 30 | 29 | fewer than 5 | 0 | 7 | 13 | fewer than 5 | fewer than 5 | 6 | fewer than 5 |
| 22370 | tier-1 | 30 | 28 | fewer than 5 | 0 | 12 | 14 | fewer than 5 | fewer than 5 | fewer than 5 | 0 |
| 22376 | tier-1 | 30 | 30 | 0 | 0 | 23 | 6 | fewer than 5 | 0 | 0 | 5 |
| 22379 | tier-1 | 30 | 30 | 0 | 0 | 20 | fewer than 5 | 8 | 0 | fewer than 5 | 0 |
| 22384 | tier-1 | 30 | 30 | 0 | 0 | 9 | 14 | 6 | 0 | fewer than 5 | fewer than 5 |
| 22390 | tier-1 | 30 | 29 | fewer than 5 | 0 | 9 | 17 | 0 | fewer than 5 | fewer than 5 | 7 |
| 22392 | tier-1 | 30 | 29 | fewer than 5 | 0 | 17 | fewer than 5 | fewer than 5 | fewer than 5 | 5 | 6 |
| 22393 | tier-1 | 30 | 29 | fewer than 5 | 0 | 9 | 18 | 0 | fewer than 5 | fewer than 5 | fewer than 5 |
| 22256 | tier-2 | 29 | 9 | fewer than 5 | 18 | fewer than 5 | 5 | 0 | fewer than 5 | fewer than 5 | 0 |
| 22260 | tier-2 | 30 | 29 | fewer than 5 | 0 | 16 | 9 | fewer than 5 | fewer than 5 | fewer than 5 | 0 |
| 22276 | tier-2 | 30 | 29 | fewer than 5 | 0 | 19 | 10 | 0 | fewer than 5 | 0 | 0 |
| 22301 | tier-2 | 29 | 12 | fewer than 5 | 13 | 8 | fewer than 5 | fewer than 5 | fewer than 5 | 0 | fewer than 5 |
| 22332 | tier-2 | 30 | 30 | 0 | 0 | 15 | 11 | fewer than 5 | fewer than 5 | fewer than 5 | fewer than 5 |
| 22357 | tier-2 | 30 | 29 | fewer than 5 | 0 | fewer than 5 | 22 | fewer than 5 | fewer than 5 | fewer than 5 | 0 |
| 22362 | tier-2 | 29 | 5 | fewer than 5 | 21 | fewer than 5 | fewer than 5 | 0 | 5 | fewer than 5 | 0 |
| 22368 | tier-2 | 28 | 13 | fewer than 5 | 14 | 5 | 7 | 0 | fewer than 5 | 0 | 0 |
| 22381 | tier-2 | 30 | 7 | fewer than 5 | 21 | fewer than 5 | fewer than 5 | 0 | fewer than 5 | 0 | 0 |
| 22394 | tier-2 | 29 | 0 | 0 | 29 | 0 | 0 | 0 | 0 | 0 | 0 |
| 22397 | tier-2 | 30 | 30 | 0 | 0 | 10 | 18 | fewer than 5 | 0 | fewer than 5 | 0 |
| 22247 | optional | 30 | 30 | 0 | 0 | 23 | fewer than 5 | 0 | fewer than 5 | fewer than 5 | fewer than 5 |
| 22293 | optional | 30 | 29 | fewer than 5 | 0 | 8 | 18 | 0 | fewer than 5 | fewer than 5 | 0 |
| 22320 | optional | 30 | 30 | 0 | 0 | 22 | 6 | fewer than 5 | 0 | 0 | 0 |
| 22348 | optional | 30 | 30 | 0 | 0 | 19 | 10 | fewer than 5 | 0 | 0 | 6 |
| 22355 | optional | 30 | 28 | fewer than 5 | 0 | 23 | fewer than 5 | fewer than 5 | fewer than 5 | 0 | fewer than 5 |
| 22403 | optional | 29 | 28 | fewer than 5 | 0 | 18 | 10 | 0 | fewer than 5 | 0 | fewer than 5 |

Totals over the 38 rubrics: 1,130 development answers with a final. Status: substantive 950 (including fewer than 5 in
another language), image-text-absent 130, blank 33, dont-know 8, copied-prompt, refers-elsewhere and joke-or-refusal fewer
than 5 each. Correctness of the 1,000 coded answers (all but image-text-absent) under the revised rubrics: correct 461,
partially-correct 340, incorrect 76, off-topic-or-blank 75, cannot-tell 48. Under the rubrics **as written** the same
answers gave cannot-tell 113 (the draft had no place for them), correct 415, partially-correct 334, incorrect 64,
off-topic-or-blank 74.

**Codes the revision moved (92 of 1,000):** 51 out of cannot-tell (31 to partially-correct, 20 to correct), 13 from
cannot-tell to incorrect, 26 from partially-correct to correct, fewer than 5 other. The 26 upward moves are the ones to
read with suspicion; each comes from a criterion that depended on something the prompt did not ask for: restating the
paired yes/no (22258), treating the modal of a likelihood as a hedge (22305), requiring the snapshot or gauge to be named
when the run's outcome is reported (22390), requiring explicit link words (22358, 22392), and requiring an explicit tie to
the paired choice in an image description (22301). No criterion was loosened to admit a wrong idea, and no category was
added for a pattern seen only once.

**Basis on the two M2-type rubrics** (development answers): 22327, exposure-or-extent-based 16, both 9, population-only
fewer than 5, neither-or-other fewer than 5, cannot-tell fewer than 5; 22384, exposure-or-extent-based 17, both 11,
cannot-tell fewer than 5. In this sample the owner's M2 ruling (population-only coded as the misconception) bites rarely:
the common gap is the opposite one, answers that explain the bigger flood (permeability, runoff) and leave out the people.
22357 (no key, choose a place to protect) is the reverse: almost every answer justifies by who is there alone.

**Earlier versions (the five hardest rubrics):** of the 20 non-empty earlier settled versions, most are the same answer cut
short (the student paused or ran the model mid-answer and then finished it). Fewer than 10 changed correctness from the
earlier to the final version, all upward (an answer completed with its second kind of reason or with model evidence); in
fewer than 5 one word changed the meaning (the name of the gauge). Nothing in them called for a rubric change; they bear on
C3's rule (`C1-text-sizing.md` section 4).

## 3. Every change, by rubric

27 of the 38 rubrics changed; each now carries `rubric_version: C0b-1` and its `c0b_changes` text (the same as below) in
`tools/flood-data/rubrics/managed_interactive_<id>.json` and in `docs/analysis/flood-data/C0-rubrics.md`. The source of every
change is the `C0B` block at the end of `tools/flood-data/rubrics/content-open.mjs`. The 11 unchanged (version
C0-draft-1, status "tried against the development sample and left unchanged"): 22269, 22379, 22256, 22276, 22362, 22368,
22381, 22394, 22397, 22293, 22320.

Changes to the shared definitions (they reach several rubrics):

- **risk_basis / m2_justification_basis** (22295, 22327, 22357, 22384): four rules, because development answers fell
  between the values: (a) only reasons about the chosen area or time count; (b) a conditional statement of damage in case
  of a flood is not a flooding reason; (c) damage or danger named without who or what is there is not a population reason,
  and people counted as affected only because a bigger area floods is an extent reason; (d) technical vocabulary for people
  or property at stake is a population reason.
- **certainty_reason_kinds** (22260, 22329, 22370): two values added, `general-knowledge` (what the student knows about floods
  or levees in general, not from the model or the page; it recurred on 22370) and `general-uncertainty` (forecasts or risk
  are uncertain in general, naming no limit of the model and no evidence; it recurred on 22329 and 22260).

Per rubric:

| Q | tier | what changed and why |
|---|---|---|
| 22250 | tier-1 | Elevation, height, slope or "the topography" named as what decides, without saying which way (no low or flat), now goes to partially-correct, not cannot-tell; cannot-tell keeps the bare one-word answer and answers that only say the areas are like the predicted one or name no feature. ST-F-001 is not asserted without a direction. |
| 22255 | tier-1 | Same boundary as 22250: topography, elevation or height named as what decides without a direction moves from cannot-tell to partially-correct when it is stated as a reason; cannot-tell is kept for the bare word alone and for answers whose referent cannot be told (which areas the stated height belongs to). |
| 22258 | tier-1 | The prediction (P1) may be implied: a reason that only makes sense as a yes (the land has not changed, the areas are still low or flat) counts as stating that the areas will flood again, and the paired yes/no 22257 is supplied. That the land or the areas do not change counts as the topography reason (P3 satisfies P2). The draft sent these answers to partially-correct for not restating the yes. |
| 22268 | tier-1 | Wording that the two factors combine, act together or multiply, with no statement that one factor alone is not enough, is now placed: partially-correct (relation_form additive). An answer that puts a third factor (the starting water level) in place of the two asked about is incorrect. Saying that either factor alone, if large enough, makes a flood is the misconception (incorrect); saying that either factor alone raises the likelihood is additive (partially-correct). |
| 22295 | tier-1 | Correctness now reads the area from the paired choice 22300 when the text names none. Two cases the draft did not place: gauge 1 with any reason is incorrect (the undeveloped area holds nothing to damage); gauge 2 without both kinds of reason is incorrect. The shared risk_basis rules (conditional flooding is not a flooding reason; damage alone is not a population reason) apply. |
| 22305 | tier-1 | On this likelihood question "could", "possible", "a chance" or "likely" are the claim's own modal (SCHEME section 3), not a hedge: a yes stated that way with a good reason is correct; the draft's "a hedged yes with a good reason" is removed from partially-correct. A recurring pattern is placed: the answer gives the annual-probability meaning and treats floods as independent, so recent floods make another neither more nor less likely; that is partially-correct (right about the name, misses that four floods in 27 years signal changed conditions), as is the definition alone. |
| 22326 | tier-1 | The boundary between a road's own users and the region is now drawn: an effect limited to people using the road itself, with no place or service that people cannot reach, is partially-correct; correct needs an effect beyond the road itself (getting in or out of the city, reaching services, emergency access, travel across the region). |
| 22327 | tier-1 | Correctness reads the time period from the paired choice 22325 when the text names none (a text that argues for now under a choice of the past is incorrect, as the choice is). The shared risk_basis rules decide most real answers here: damage or danger named without who or what is there, and more people affected only because more area floods, are exposure-or-extent reasons; technical words for people or property at stake are population reasons. |
| 22329 | tier-1 | The certainty may come from the paired rating 22328 when the text states none. A general statement that risk or forecasts are uncertain, naming no limit of the model and no evidence, is now placed: incorrect when it is the only reason (it does not use the model), with certainty_reason_kinds general-uncertainty. Two new reason kinds (general-knowledge, general-uncertainty). |
| 22358 | tier-1 | The link to the levees' location (P3) may be implied: saying the water was kept from the hospital and sent to the other bank ties the effect to the levees being on the hospital's side. An answer that names no area but describes a protective effect is partially-correct (the levees were placed to protect the hospital, so it counts as P1); one that only says the water was redirected is partially-correct (P2). |
| 22360 | tier-1 | Text that describes the flood but names neither where the levees are nor what happened at the hospital is now incorrect (it does not describe what was asked); text that describes only water elsewhere (across the river, downstream) is partially-correct. |
| 22361 | tier-1 | A second mechanism occurs often and is physically sound: the levee confines or constricts the river so the water rises higher or flows faster downstream. It now counts as P1 (the levee blocked or contained the water); with Fenton (or downstream) named as getting more or worse flooding it is correct. |
| 22367 | tier-1 | Two cases placed. Levees on both sides with a statement that the water went nowhere else or harmed no one is incorrect (MC-F-levee-no-side-effect). A general mechanism that names no side is partially-correct when it says the risk is moved elsewhere, otherwise cannot-tell. |
| 22370 | tier-1 | Only the two new certainty_reason_kinds values (general-knowledge for what real levees can do, general-uncertainty). Real-world levee limits without model evidence were already partially-correct (reasoning without model evidence). |
| 22376 | tier-1 | A vague impact on people, with no specific direct or indirect effect named, is now placed: partially-correct (P1 without P2). |
| 22384 | tier-1 | Correctness reads the period from the paired choice 22385 when the text names none. The shared risk_basis rules: abstract terms for people and property at stake count as population reasons; damage alone does not. |
| 22390 | tier-1 | A report of which places stayed dry or flooded in the student's run counts as evidence from the run (support cites-own-run), whether or not the snapshot or a gauge is named. A bare judgement with neither evidence nor people is now placed: partially-correct. |
| 22392 | tier-1 | Other places said to flood more, worse or instead (because of the levees) now counts as the link to the levees moving water; other places merely said to have flooded stays partially-correct. An answer that only says the levees fell short (did not stop all the flooding) names no consequence: incorrect, with a new consequence_reported value levees-fell-short. |
| 22393 | tier-1 | Both factors named, each with an effect on the water (more water, more runoff, less soaking in), counts as explaining both; the draft could not tell this from "names both with no how". |
| 22260 | tier-2 | A vague reference to the photos with no feature named is now partially-correct; the two new certainty_reason_kinds values. |
| 22301 | tier-2 | The tie to the risk choice (P2) is met when what is described supports the paired choice 22300 (supplied); a description of a run at another setting is partially-correct. |
| 22332 | tier-2 | A bare definition of permeability (what it is, with no consequence for the water) is now incorrect (it does not relate permeability to flooding); a definition that adds what happens to the water (soaks in, runs off) is partially-correct (mechanism only). |
| 22357 | tier-2 | Only the shared risk_basis rules changed (conditional flooding, damage alone, technical words). Most development answers justified the choice by who is there alone; the criteria were applicable as written. |
| 22247 | optional | Correctness judges the reason: a flat or low reason given for an area other than C is correct here (whether the area was right is 22246's key); the draft did not say. |
| 22348 | optional | A delay in the water's travel, drainage or flow, without the river being named, counts as water still coming (P1): correct. |
| 22355 | optional | A physical obstacle (a barrier or wall that blocks, holds back or contains the water) counts as a mechanism; a statement that the levee protects or keeps water out, without how, stays partially-correct. |
| 22403 | optional | A general statement that a changing climate dries places out so floods are fewer, with no region named, is now partially-correct (the regional answer, wetter places more and drier places fewer, stays correct). |

Changes to the scheme (`tools/flood-data/rubrics/SCHEME.md`, marked C0b; `scheme.json` version C0b-1):

- **Paired choice.** Many "explain your answer" texts name no area, time or option; the coder reads them as explaining the
  paired choice supplied with them, and codes the text (with a note) when it names a different one. Without this, the
  draft could not place a large share of answers on 22295, 22327, 22384 and 22301.
- **Hedge and correctness.** A hedge changes the claim stance, not correctness, unless the rubric says so; on likelihood
  questions the modal is the claim's own wording.
- **Generic or pasted text.** A noticeable share of development answers read as general text not written about this module
  (polished definitions; causes of floods in a real city or river elsewhere; an answer to another question; an assistant's
  boilerplate; the same text in two questions). The coder noted 56 such answers of 1,130, from 10 of the 30 students, four
  of whom account for most; fewer than 5 pairs of development students had word-for-word identical answers. There is
  deliberately **no status for it** (a coder cannot know who wrote a text): it is coded on content, and text about another
  place or question is off-topic. C1-text-sizing.md measures identity across the cohort (string identity only).
- **Copied option text** counts as `copied-prompt`.
- **New flag `reports_technical_problem`** (yes or no): the answer says the simulation, model or image did not work, lagged
  or could not be seen. Fewer than 5 development answers, from more than one student (one in another language). D1 needs it
  so as not to read such an answer as a misreading of a run.

**Misconceptions met that the rubrics do not list.** None reached the threshold for a named pattern. Seen once each (one
student each, left to `other-wrong-idea`, reported here for the owner): levees store floodwater (one student, the same
idea on three levee questions); more permeable ground floods more; the sun's evaporation ends a flood; the future map gets
more rain than the present one. The listed misconceptions that did occur in the development answers: MC-R-risk-is-people-only
(15 of the 30 development answers on 22357, fewer than 5 on 22327), MC-R-risk-is-flood-size-only (between 10 and 15
answers on 22295 and 22379 together), and, in fewer than 5 answers each, MC-F-levee-no-side-effect (22367, 22370),
MC-F-heavy-rain-always-floods (22268, 22269) and MC-F-only-flooded-places-affected (22376). MC-F-100yr-schedule and MC-R-event-due were not met in clear form (22305, 22258).

**Runs that differ from the prescribed set-up.** Fewer than 10 development answers report a run that was not the page's
prescribed one (another water level, a different place protected, a protected side that flooded). They are coded against
the prescribed set-up as the scheme says; the run-dependent flag already sends them to D1.

## 4. How reliably each field can be applied (the coder's judgement; to be tested by C1's two passes)

**Fields that look unreliable in general:**

- **`hedged` against `asserted`: poor.** Modals are everywhere (could, may, probably, likely), most of them the claim's own
  wording or a style of writing rather than doubt about the claim; generic texts hedge by habit. Two coders will split on
  them. Recommendation for C1: report claim stance with `hedged` folded into `asserted` for agreement, and keep `hedged`
  as a secondary descriptive flag.
- **`support` on short answers: uncertain.** Short answers rarely cite anything; the split between `mechanism-only` and
  `assertion-only` turns on whether a "because" clause is a mechanism, and an outcome report of the student's own run (22390,
  22358) sits between `cites-own-run` and `assertion-only`. The scheme's precedence helps; the 22390 revision settles one case.
- **`m2_justification_basis` / `risk_basis`: uncertain** even after rules (a) to (d): generic urbanization answers that name
  danger or damage, and one-line answers, need judgement. Its counts matter to the owner (M2), so C1 should report its
  agreement separately.
- **`certainty_stated` and `certainty_reason_kinds`: uncertain to poor.** The text often states no certainty (the rating is
  in the paired question), and its reasons mix the claim with the certainty; general knowledge against structural reasons
  was not decidable until the two values were added.
- **`reasoning` (many kinds per answer): likely poor.** Most answers do several kinds at once, and explain-cause against
  recall is a judgement on almost every answer.
- **`completeness` parts that can be implied** (a link, a prediction): uncertain; the revisions name when an implied part
  counts, which should help.
- **`ct_evidence`: uncertain**; it rests on the fields above.
- **Reliable-looking:** `response_status` (good), `factors_named` (good: mostly lexical), `flag_personal_info` (no
  development answer was flagged), and `correctness` on short, single-part prompts (22269, 22376, 22379, 22247, 22320).

**Per rubric (correctness):**

| Q | correctness | the hardest field or boundary, and why |
|---|---|---|
| 22250 | uncertain | the line between a nearness-only reason (partially-correct) and no spatial reason (incorrect) is thin; many answers explain flooding, not where |
| 22255 | good | after the revision most answers state a direction; generic answers that name elevation without one are now placed |
| 22258 | good | after the implied-prediction rule; PROV-C5 (past flooding) against ST-F-001 is clear |
| 22268 | uncertain | relation_form (interaction against additive) is the hardest call in the set: most answers say both matter, few say one alone is not enough |
| 22269 | good | short answers naming a duration; the frame is fixed by the prompt |
| 22295 | uncertain | risk_basis on one-line answers, and the paired choice is needed to read most of them |
| 22305 | uncertain | the independence answer and the likelihood modal are now placed, but record-based against vague reasons stays a judgement |
| 22326 | good | road state and a wider effect are both concrete |
| 22327 | uncertain | m2_justification_basis: generic urbanization answers that name damage or danger without who or what is there |
| 22329 | uncertain | vague against specific model evidence; certainty reasons |
| 22357 | good | almost every answer justifies by who is there; risk_basis is easy here |
| 22358 | uncertain | many answers name one place or none; the location link is often only implied |
| 22360 | good on text, poor coverage | about half of the development answers have no text (image only) |
| 22361 | good | after the constriction rule |
| 22367 | uncertain | general levee mechanisms that name no side (cannot-tell was frequent) |
| 22370 | good | model evidence against a vague reference; certainty_reason_kinds uncertain |
| 22376 | good | indirect against direct impacts is clear |
| 22379 | good | people-based against flood-based reasons is clear |
| 22384 | uncertain | risk_basis with abstract vocabulary; generic answers |
| 22390 | uncertain | three required parts (judgement, evidence, people); what counts as evidence |
| 22392 | good | after the revision; generic fragments remain cannot-tell |
| 22393 | uncertain | "explains both" against "names both" |
| 22256 | poor coverage | most answers are a drawing with no text |
| 22260 | good | photo evidence against reasoning |
| 22276 | good | causes are concrete |
| 22301 | good on text, poor coverage | about half without text |
| 22332 | good | direction and mechanism are concrete |
| 22362 | poor | most answers have no text; the few with text are mostly off-topic |
| 22368 | good on text, poor coverage | about half without text |
| 22381 | poor coverage | most answers have no text |
| 22394 | not codable from text | no development answer has text (and no cohort final has any: C1-text-sizing.md) |
| 22397 | good | a measure and a mechanism; "how" against a stated purpose is the one boundary |
| 22247 | good | a topography reason is almost always given |
| 22293 | good | direction only against direction with mechanism is clear |
| 22320 | good | most answers give the impermeable-surface reason |
| 22348 | good | after the revision |
| 22355 | good | most answers give a barrier mechanism (little variation to agree on) |
| 22403 | good | climate mechanism stated or not |

## 5. What this means for C1 (inferred)

- Code with the revised rubrics (version C0b-1) and the paired choice supplied for every rubric that names one.
- Expect the lowest agreement on 22268, 22295, 22327, 22384, 22390, 22393, 22367 and 22358 (multi-part answers and the
  hardest boundaries), and on the fields above. The plan's rule stands: a question under kappa 0.6 is reported as not
  reliably codable and left out of Stage D, not patched.
- Image questions with little text (22256, 22362, 22381, 22394, and half of 22301, 22360, 22368) yield few codable answers;
  22394 has none (no cohort final has text) and can be left out of model coding.

## 6. Known weaknesses

- One coder (this agent), one pass, no agreement measured; the as-written codes are the coder's reading of where the draft
  would have put each answer.
- 30 students is small: a pattern below about 3 in 30 cannot be told from noise, so rare misconceptions are reported, not
  added.
- The revisions were written by the coder who then coded with them, so the revised distribution is not an independent test
  of the revision (C1's two passes are).
- Image questions were coded on text only, as the scheme says; drawings were not looked at.
