---
title: "feat: flood scaffolding designed from student data (framework check, log replay, response coding, revision analysis, engine design)"
type: feat
status: active; owner decisions answered 2026-12-05 (see "Owner's answers")
date: 2026-12-05
---

# Plan 015: flood scaffolding designed from student data

Written 2026-12-05 by the orchestrator (Claude Fable 5.2) in repo `/Users/chaddorsey/Dropbox/dev/hazbot`, worktree
`~/.hazbot-worktrees/claims-map`, branch `flood-chooser` (cut from `main` = `8a55913`, which holds plans 005 and 012).
This document governs the work; a goal statement or a chat message never does. Where they differ, this document wins.

**The goal in one sentence:** use the logs, answers and answer revisions of 308 students on Concord's flood module to
check and correct our flood claims framework, find where students' inquiry stalls or goes wrong and what moves them,
and turn that into a specified flood engine and family scaffolding that reuse the wildfire architecture and keep
writing evidence toward a running record of each student's critical thinking.

## Start here (reading order for a fresh agent)

1. This plan, whole. Then "Handling rules" below, twice.
2. `/Users/chaddorsey/hazbot-data/flood/ORIENTATION.md` (outside the repository): what the data is, the cohort, the
   `cc-data` tool, join keys, known pitfalls. It is the authority on the data; this plan does not repeat it.
3. What already exists for flood in this repository (do not rebuild any of it; check it and extend it):
   - the claims framework, `docs/pedagogy/store/authored/`: `claims-flood.json`, `statements-flood.json` (32
     statements `ST-F-001`..`ST-F-032`), `misconceptions-flood.json`, `knowledge-edges-flood.json`,
     `dependencies-flood.json` (17 experiences, 23 edges), `reveal-flood.json` (which runs can reveal which claim),
     `gaps-flood.json`, `triads-flood.json` (17 family dispute triads), `affordances-flood.json`,
     `lesson-flooding-model.json`, `guidance-flooding-model.json`, `scaffolds-flooding-model.json`, `ct-rubric.json`,
     `ct-evidence.json`; generated copies under `docs/pedagogy/store/` and `packages/contracts/src/claims/`;
   - the flood page table `packages/contracts/src/sims/flood-page-table.ts` and `apps/activity/src/sims/flooding-model/pages.json`
     (pages `a1p7`, `a2p1`, `a2p6`, `a3p4`, `a4p5`, `a4p7`, `a5p2`, `a5p4`, `a5p5`: the nine Flood Explorer placements,
     which are the nine Flood Explorer rows of ORIENTATION section 2);
   - the record readers: flood facts (`apps/activity/src/sims/flooding-model/facts/`, plan 011), claim state, experiences,
     reach and menu (`apps/activity/src/claims/`, plan 012), flood triggers and the flood chooser
     (`apps/activity/src/engine/external/flood-triggers.ts`, `flood.ts`, plan 014), the critical-thinking evidence and
     reporting layer (`packages/reporting/`, plan 010);
   - the authoring snapshot `docs/research/sequence_678.json`, `activity_12807..12811.json` (also in the data folder's
     `authoring/`), the teacher materials under `docs/inputs/teacher/`, and `docs/research/pedagogy/`.
4. How wildfire was done, which this plan mirrors: plan 003 (engine E0 to E10, `docs/GOAL-ENGINE-E0-E10.md`), the
   student-session replay of unit E9 (aggregates only, run outside the repository), `docs/research/2-island-derivations.md`,
   plan 010 (evidence and reporting), plan 012 (claims map, reach, menu, moves).
5. `docs/completion/OWNER-RULINGS-2026-12-04.md` for rulings in force, and the `docs/completion/015-*.md` notes for
   progress. Progress is read from those notes and from `/Users/chaddorsey/hazbot-data/flood/analysis/LOG.md`, never
   from memory of a session.

## Why this plan exists (the owner, 2026-12-05, verbatim extracts)

"Our ultimate goal is to design the supports needed to scaffold students engaged in open-ended inquiry with the flood
module. We wish to do so in an informed way based on the data. This scaffolding should be baked into the engine and our
family responses/scaffolding, and should include both reaction to / analysis of interaction with the simulation and
related inference of students' mental model state as inferred from their responses and revisions to them in response to
simulation revisits. All of this should be overlaid onto an informed pedagogical framework of claims / knowledge-graph
states underlying the activity structure and simulation interactions."

"the primary goal of the work is to generate an engine and scaffolding framing that echoes and ideally reuses our
existing architecture in order to a) monitor student interactions with the simulation, b) elicit, solicit and monitor
student claims, and c) monitor their claims in response to their interactions in a manner that ultimately scaffolds them
into useful testing of claims in ways that are supported by evidence from runs -- ALL WHILE at the same time capturing
students' interactions and choices in a way that provides ongoing evidence toward a running record of their critical
thinking."

"This work should be documented as you go, so we can analyze it separately for processes and correctness". "we should
be influenced more by the prior wildfire work/approach/infrastructure so that our engine, process, and structures remain
compatible". "make a plan that uses Fable reasoning in places where it is needed, but dispatches to subagents of
appropriate sophistication for tasks that do not require it, and leverage cc-data for data parsing".

The owner also sketched a possible sequence (extract the framework from the activity and teacher guide; organise
knowledge statements and claims; connect them to simulation states and evidence chains; then cluster responses, cluster
log interactions, connect the two, and connect response revisions to simulation interactions), "though we should be
influenced more by the prior wildfire work". This plan keeps that sequence but starts each step from what plans 006,
011, 012 and 014 already built, so the first three steps are a check against the authoring and the data, not a rebuild.

## Handling rules (student data; these override convenience)

From ORIENTATION section 1, plus this project's standing rules. Every unit carries them.

1. **Two places, never mixed.**
   - **Data side:** `/Users/chaddorsey/hazbot-data/flood/analysis/` (to be created; outside Dropbox). Everything that
     holds a student id, a learner-run id, a class id, one student's events or answers, or any student's words lives
     here and nowhere else. `learn.concord.org/` under the data root is read-only.
   - **Repository side** (this repository is inside Dropbox): only code, SQL, rubrics, and **aggregates**: counts,
     rates, distributions, cluster descriptions in our own words, with no student id, no class id, no teacher name,
     and no cell smaller than 5 students (report "fewer than 5"). Never a student's sentence. Paraphrased patterns only.
2. **No raw student text in chat, in a commit, in a completion note, or in a subagent's report to the orchestrator.**
   A report quotes categories and counts.
3. **No model API, no outside service, no spending.** Nothing from the data root is sent anywhere. `cc-data login`,
   new report runs and re-downloads are the owner's alone (they are billed queries): if more data seems needed, bail
   out and report.
4. **Whether agents may read students' free-text answers at all is the owner's decision (Q1).** Until Q1 is answered,
   no unit reads `answer_text`, `answer`, or the `answer_text` log parameter; units work on events, timings, counts,
   multiple-choice option ids and text lengths only.
5. Teacher columns (`report_prompts`, `reports`, the two raw report CSVs) are never selected.
6. The four two-class students and the two students with gaps are handled as ORIENTATION sections 3, 5 and 8 say.
   Every query uses the cohort CTE of ORIENTATION section 5; every result states its denominator.
7. The earlier standing rules stay: Hazbot and the family never operate a simulation; generated stores change through
   `docs/pedagogy/store/authored/` and the generators; owner-approved wording is never altered; path-scoped `git add`;
   each unit writes `docs/completion/015-<unit>.md` with a "Not verified" section; no push, no remote, no deployment.

## Documentation as we go (so process and correctness can be checked separately)

- `/Users/chaddorsey/hazbot-data/flood/analysis/LOG.md`: an append-only lab notebook on the data side. One entry per
  query batch or script run: date, unit, the question asked, the exact command or SQL file and its git commit, row
  counts in and out, the denominator, what was found, what was wrong and corrected (with the measurement).
- `tools/flood-data/` in the repository: every SQL file and script, with a README saying how to run each against
  `CC_DATA_ROOT=/Users/chaddorsey/hazbot-data/flood`. Scripts read from the data root and write only under
  `analysis/`. A script that would write student-level output into the repository is a defect.
- `docs/analysis/flood-data/` in the repository: the aggregate findings, one file per unit, each with the method, the
  numbers, the denominators, the known weaknesses, and "what this means for the engine". These are what the owner reads.
- Every finding that feeds the engine design is tagged with its strength: **measured** (a count from the data),
  **coded** (rests on response coding, with the agreement rate), or **inferred** (our reasoning).

## What the data can and cannot tell us

- It can show what students did with the simulation, what they wrote, how they revised, in what order, on the nine
  pages our own page table already describes.
- These students had **no Hazbot and no scaffolding of ours**. The data shows where help is needed and what unaided
  behaviour looks like; it cannot show whether our help works. That needs sessions with the engine on.
- The logs lack some things our record has (which graph line was read; gauge tab detail beyond `SidePanelTabChanged`;
  no thinking box, no statement cards). Unit B0 lists exactly which of our facts the logs can and cannot produce.
- The module is a guided sequence, not open-ended inquiry. Open-ended behaviour is inferred from the freer pages
  (unit A1 identifies which of the nine placements leave the student's set-up free) and must be labelled as such.
- The cohort is completers (at least 95% of questions answered). Students who gave up are absent.

## The work, in five stages

Stage letters are also the unit prefixes. Each unit names the model it is meant for: **Fable** (the orchestrator:
design, adjudication, review of every unit, anything the owner will read), **Opus** (analysis design, rubrics,
converter, careful coding), **Sonnet** (SQL through `cc-data`, tabulation, running prepared scripts), **Haiku**
(mechanical checks). Units in one stage that share no output may run in parallel; nothing here needs a browser.

### Stage A: ground (framework and data, checked against each other)

- **A0: Data profile, no text.** Model: Sonnet, with `cc-data`. Create `analysis/` and `LOG.md`; confirm the
  ORIENTATION counts (805,717 events, 307 students with logs, 39,353 final answers, 83,584 history versions) or report
  the difference; per Flood Explorer placement (the nine `interactive_id`s): students who ran it, runs per student
  (distribution), natural ends against Restart and Reload, each event type's count, time between first and last event;
  per question: answer type, students answered, versions per student (distribution), median text length for open
  responses (length only). **Done when:** `tools/flood-data/a0-profile.sql` (or files) run from a clean shell; the
  four headline counts match ORIENTATION or the mismatch is explained with a query; `docs/analysis/flood-data/A0-profile.md`
  holds only aggregates with denominators; no query selects answer text or a teacher column.
- **A1: The module against our framework.** Model: Opus. No student data. From the authoring snapshot and the teacher
  materials: every question (128 current, plus how the 25 older ids map), its page, its prompt, its type, its options
  and keyed answer where one exists, the Flood Explorer placement it follows and that placement's configuration; then
  for each question, which of our claims (`ST-F-*`), misconceptions and experiences it elicits, or "none of ours" with
  what it asks instead; for each of our claims, which questions elicit it, and which claims no question elicits; the
  learning goals and the arc across the five activities as the teacher materials state them, against
  `lesson-flooding-model.json` and `knowledge-edges-flood.json`; which placements leave the set-up free (the nearest
  thing to open inquiry). **Done when:** `docs/analysis/flood-data/A1-questions-to-claims.md` and a machine-readable
  `tools/flood-data/question-map.json` exist; every one of the 128 current questions has a row; every `ST-F-*` id used
  exists in `statements-flood.json`; proposed framework changes (a claim missing, a claim nothing elicits, an edge that
  the module's order contradicts) are listed as proposals for the owner and **not applied**.
- **A2: Framework review gate.** Model: Fable, then the owner. The orchestrator reviews A1, decides nothing about the
  framework itself, and puts the proposed additions and corrections to the owner (a review page, as for plan 012's
  sheets). Approved changes go into `docs/pedagogy/store/authored/` through the generators in a small unit A2b.

### Stage B: what students did with the simulation

- **B0: Log to record converter.** Model: Opus. A script on the data side that turns one student's events on one
  Flood Explorer placement into our record format (the `student-event` entries our flood adapter writes, `rung` entries
  for page changes, and answer saves as their own neutral entries), so that our own readers run on it unchanged. It
  states, event by event, what maps exactly, what maps with a caveat, and what cannot be produced. **Done when:** for a
  sample of 20 students the converted records load through `apps/activity/src/evidence/export.ts`'s parser without
  refusal; the run counts our flood run lifecycle derives equal an independent SQL count of `SimulationStarted` and
  natural `SimulationEnded` for the same students and placements (exact, or each difference explained); a table in
  `docs/analysis/flood-data/B0-converter.md` lists every log event and every fact with its mapping status; converted
  records are written only under `analysis/records/`.
- **B1: Replay through our readers.** Model: Sonnet to run, Opus to write the harness. Every cohort student, every
  placement, through flood facts, claim state, experiences, reach, the menu and the flood triggers (the wildfire E9
  pattern: a harness that is skipped without an environment variable naming the data root, and writes aggregates with
  no ids). **Done when:** `docs/analysis/flood-data/B1-replay.md` gives, per placement: how many students produced
  each experience; per claim, how many had it within reach, how many produced revealing runs (`reveal-flood.json`),
  how many consulted the display that reads it; how often each trigger fired per student; and the harness is
  byte-deterministic on two runs.
- **B2: Interaction features and types.** Model: Opus for the feature design, Sonnet for the SQL. Per student and
  placement: number of runs, settings changed between consecutive runs (none, one, several), one-factor pairs, repeats,
  abandoned runs, use of the graph, gauges, map layers, time slider, levees placed and moved, time on the simulation,
  whether the set-up followed the page's instruction. Then a small number of interpretable interaction types
  (a rule-based typology first, in the terms our facts already use; a statistical clustering only as a check on it).
  **Done when:** every feature has a definition, a query and a distribution in `B2-interactions.md`; each type has a
  rule, a size, and three paraphrased sketches of what such a session looks like; type sizes sum to the denominator.
- **B3: Does the claims map hold?** Model: Opus, reviewed by Fable. From B1: for each dependency edge, among students
  who produced evidence for the dependent claim, the share who had produced the prerequisite first; edges the data
  contradicts; experiences the triads assume that few students have. **Done when:** every edge of
  `dependencies-flood.json` has a row with counts; nothing in the store is changed (proposals go to the owner).

### Stage C: what students wrote, and how it changed (needs Q1)

- **C0: Rubrics.** Model: Opus drafts, Fable reviews, the owner approves a sample. For each open-response and image
  question that A1 ties to one or more claims: the claims an answer could state, what counts as stating each, what
  counts as correct, partially correct, incorrect, off-topic, and which misconception each wrong pattern shows; for
  multiple-choice and fill-in questions, correctness from the authoring's key. Written from the authoring, the teacher
  materials and our store, **before** reading student answers, then revised once against a small development sample.
  **Done when:** `tools/flood-data/rubrics/` holds one rubric per coded question; the owner has approved the rubrics
  for the questions chosen in Q3.
- **C1: Coding.** Model: Opus codes, a second independent Opus pass codes a sample, Fable adjudicates disagreements
  and decides whether a rubric is usable. Each final answer and each saved version of the coded questions gets: claims
  stated, correctness, completeness, misconception shown, and whether the answer cites something from a run. Codes are
  written to `analysis/codes/` keyed by learner run and question; no answer text leaves the data side. **Done when:**
  agreement between the two passes on a random 15% is reported per question (Cohen's kappa and raw agreement); a
  question below kappa 0.6 is reported as not reliably codable and excluded from Stage D rather than patched; the
  aggregate table in `C1-responses.md` gives the code distribution per question.
- **C2: Response types.** Model: Opus. Per question and per activity: the types of answer that occur (by claims stated
  and correctness), their sizes, and per student a profile across questions. **Done when:** `C2-response-types.md`
  gives each type a rule in terms of C1's codes, a size, and a paraphrased description; no quotation.
- **C3: Revisions.** Model: Opus for the method, Sonnet for the joins. For each revision of a coded answer (consecutive
  saved versions): the change in codes (better, worse, unchanged, different claim), and what the student did between
  the two saves: nothing, a simulation visit with no run, new runs (and whether those runs could reveal the claim, by
  `reveal-flood.json`), a visit to another page. **Done when:** `C3-revisions.md` gives, per question and overall, the
  cross-table of "what happened between versions" by "direction of change" with counts, and states how a revision is
  told apart from typing in progress (a rule on time gaps and focus events, measured, with its error cases).

### Stage D: connecting the two

- **D1: Interactions against responses.** Model: Opus, reviewed by Fable. Interaction types (B2) and facts (B1)
  against response codes (C1) for the questions that follow each placement: which interaction patterns go with
  complete and correct claims, which with a named misconception, which with a claim stated but unsupported by any run
  the student made. Reported as rates with intervals, with class as a grouping factor (38 classes, a dozen hold most
  students), and with the plain warning that these are associations among unscaffolded students.
- **D2: Stalls, and what precedes a change.** Model: Opus, reviewed by Fable. The recurring situations in which a
  student's inquiry stops short (runs that cannot reveal the claim asked about; several settings changed at once then
  a single-cause answer; no display consulted; an answer never revised after contrary runs), each with a definition in
  terms of our record, a base rate, and what followed. And, from C3, the simulation activity that most often precedes
  an improvement. **Done when:** every situation in `D2-stalls.md` is defined so the flood triggers and facts could
  detect it, and has a count and a denominator.

### Stage E: the engine and scaffolding design (Fable, with the owner)

- **E1: Design document.** Model: Fable. From A to D, a specification of the flood engine and family scaffolding in
  the wildfire engine's own layers, saying for each what is reused, what is new, and which finding justifies it:
  - **monitor** (facts, claim state, reach: already built; additions the data showed are needed);
  - **elicit and solicit claims** (where and how a claim is asked for: the opening and system-view questions of plans
    010 and 012, statement cards, family signs and triads; which claims at which moments, from D1 and D2);
  - **respond** (a flood policy as rules over triggers and facts, each rule tied to a D2 situation with its base rate,
    or the decision that the menu-driven chooser of plan 014 is enough; a flood ladder calibrated from unaided base
    rates; budgets);
  - **mental-model inference** (what the engine may conclude about a student's model from what they state and how
    they revise after runs: as claim-state evidence with its source and assistance stamp, never as a score);
  - **the running record of critical thinking** (which student acts and choices write which evidence items of plan
    010's rubric, including the new moments this design adds);
  - **the family** (which triads and sign wordings serve which situations).
  - **how Hazbot indicates a control** (carried from plan 014's review gate, the owner on 2026-12-05: "let's revisit
    the ring and walk over as we refine the scaffolding and the relatie run-completion integration into our
    frameworks"): whether the chooser's pointing uses a ring or a walk over, since pointing from home was not clear in
    plan 014's pictures; and how run completion (natural ends, seen-enough cuts) enters the triggers and the facts.
  - **claim-testing paths** (added on the owner's answer of 2026-12-05, see "Owner's answers"): for each claim the
    likely and possible routes to testing it, how the engine places a student on them from the record and their stated
    claims as both evolve, and the scaffolding for each position; for our own open-ended environment, not the guided
    module.
  Every rule or threshold cites a finding and its strength (measured, coded, inferred). What the data could not settle
  is listed as a question for a study with the engine on.
- **E2: Offline check.** Model: Opus builds, Fable reads. The proposed triggers and rules, and plan 014's chooser, run
  over the converted records: how often each would have acted, when, about what, how many times per student per page.
  A rule that would fire for almost nobody or almost everybody is revised or dropped before any build.
- **E3: Owner review gate, then a build plan.** The owner reviews E1 with E2's numbers. Only then is a build plan
  written (the flood engine as its own plan, in units like wildfire's E0 to E10). **This plan builds no product code**
  beyond the analysis tools and the replay harness.

## Order, parallelism and what waits on the owner

- Now, in parallel, needing no decision: **A0** and **A1**.
- After A0: **B0**, then **B1**, **B2** (parallel), then **B3**.
- After A1: **A2** (owner review), and **C0** drafting.
- **C1, C2, C3, D1, D2 need Q1** (may agents read student text). If Q1 is "no", Stage C is replaced by its
  text-free part (multiple-choice and fill-in correctness, revision timing and counts, text length), and Stages D and
  E say plainly what could not be inferred.
- Stage E after D. Plans 013 and 014 are independent of this plan; 014's chooser is an input to E2.

## Owner decisions (put to the owner on 2026-12-05; record each answer here, verbatim, with its date)

- **Q1. May agents in this session (Claude models, running on the owner's machine through Claude Code) read students'
  free-text answers in order to code them?** The text would pass through the model provider as part of this session,
  like everything else an agent reads; it would not be written anywhere but the data side. The orientation guide is
  addressed to an analysing agent and restricts where text is written and pasted, not whether it is read; the
  orchestrator still treats this as the owner's call because the answers can contain names. Recommended: yes, with
  the rules above. Alternative: no text is read; Stage C shrinks as described.
- **Q2. Derived per-student files live only under `/Users/chaddorsey/hazbot-data/flood/analysis/`, and the
  repository gets aggregates with no cell under 5.** Recommended: yes.
- **Q3. Which questions to code first.** Recommended: the open-response and image questions on, or directly after,
  the nine Flood Explorer pages (A1 gives the exact list), all activities; other questions only for correctness from
  the key.
- **Q4. Who settles "correct".** Recommended: rubrics drafted from the authoring keys, the teacher materials and our
  store; the owner approves the rubric for each coded question (a review page), and adjudicates the questions where
  the two coding passes disagree most.
- **Q5. What "open-ended inquiry" is the target.** The module is guided. Recommended: design for the freer placements
  A1 identifies and for the open-exploration page that plans 010 and 012 anticipate, and say in E1 which findings
  transfer from guided pages by inference only.

## Owner's answers, 2026-12-05 (recorded by the orchestrator, Claude Fable 5.2)

The questions were put to the owner as four numbered items: (1) may agents in this session read students' free-text
answers in order to code them (this plan's Q1; recommended yes); (2) which questions to code first (Q3; recommended
the open-response and drawing questions on or just after the nine simulation pages, everything else scored from the
answer key only); (3) who settles "correct" (Q4; recommended rubrics drafted from the answer keys, the teacher guide
and our claims, approved by the owner on a review page, with the owner adjudicating where the two coding passes
disagree most); (4) what counts as "open-ended inquiry" (Q5; recommended designing for the freest of the nine pages
and for the open-exploration page our plans anticipate, saying which findings carry over from guided pages only by
inference). Q2 (per-student files only beside the data; aggregates with no cell under 5 in the repository) was stated
as how the plan works, not asked. The owner's answer, verbatim:

"1) yes; 2) go with your recommendation, though note that richer claim-related information is more likely to come
from the open response items; 3) that sounds like a good approach; 4) yes -- we want to extract the learning goals,
claims, and paths from the current modules and activities as a structure to inform us, then design our own open-ended
environment, as we have done before, with scaffolding and monitoring that makes it able to identify students' likely
and possible claim-testing paths and respond with appropriate scaffolding based on their evolving pathways and
reasoning."

What follows from it:

- **Q1 yes.** Units C0 (development sample), C1, C2, C3, D1 and D2 may read answer text under the handling rules:
  text is read on the data side, never written to the repository, never quoted in a report, never sent to any other
  service. Handling rule 4's hold is lifted for those units only; A0 and B-stage units still need no text.
- **Q3 as recommended, weighted toward open responses.** The orchestrator's reading of the owner's note: when coding
  effort has to be ranked, open-response items come first, including open responses away from the simulation pages
  where A1 ties them to a claim; multiple-choice and fill-in items are scored from the key.
- **Q4 as recommended.**
- **Q5, and a sharpening of Stage E.** The module is mined for its learning goals, claims and paths as a structure;
  the thing designed is **our own open-ended environment**, "as we have done before" (the wildfire open pages and
  engine). Stage E must therefore deliver, beyond the layers already listed, a **model of claim-testing paths**: for
  each claim, the likely and possible routes by which a student comes to test it (which earlier claims and
  experiences, which runs and comparisons, which displays, in which orders), taken from the framework (dependencies,
  reveal conditions) and weighted by what students actually did (B1, B3, C3, D2); a way for the engine to place a
  student on those paths from their record and their stated claims as both evolve; and the scaffolding response for
  each position (what to elicit, what to point at, which statement or triad to pose). Unit E1's document gains a
  section "Claim-testing paths", and E2's offline check also reports, per path, how many students in the data followed
  it, left it, and where.

## Owner's answers after unit A1, 2026-12-05 (recorded by the orchestrator)

Put to the owner with A1's findings (`docs/analysis/flood-data/A1-questions-to-claims.md`): (a) on questions 22325
and 22327 (page a3p4) the module's own teacher explanation justifies "Silver City is at more risk" by population
alone, which our framework treats as the rival idea ST-F-016: code a population-only justification as the
misconception (the orchestrator's recommendation) or as correct per the module's key (A1's item M2); (b) as
"mismatch 4", the claims the module targets that our store lacks: a flood affects people beyond the flooded places;
saturation; runoff on pavement; a levee raises the bank; and recurrence ("500-year" is a likelihood, not a
schedule), which the store has only as a misconception with no true claim (A1's proposals C1 to C5). The owner's
answer, verbatim:

"coding as misconception is okay -- we'll monitor how that progresses through our framework in case we need to change
it later; and re: the statements in 4), those are all quite important and should be integrated into / influence our
claims and scaffolding."

What follows:

- **M2:** a population-only justification on 22325 and 22327 is coded as the misconception (ST-F-016's rival idea).
  The rubrics keep the descriptive field (population-only, exposure or extent based, both) so the ruling can be
  changed later without recoding; C1's report gives the counts for each so the owner can "monitor how that
  progresses".
- **C1 to C5 are to be integrated** into the claims framework and to shape the scaffolding. New unit **A2b**: add
  them to `docs/pedagogy/store/authored/` (claims, statements, the misconception links, dependency edges, reveal
  conditions where the simulation can reveal them, pages) through the generators, with every pinned fixture that
  legitimately changes listed. The statements' student-facing wording is new text and goes to the owner for wording
  review before any student sees it; until then they are usable by the analysis (rubrics already carry them as
  codable) and by the design. A2b runs after plan 014's browser runs finish (it changes generated tables those runs
  are serving). A1's C6 to C9, E1 to E3, M1, M3 and P1 were not put to the owner in this exchange and stay proposals
  for the review page.

## Owner's direction on evidence from unfinished runs, 2026-12-05 (recorded by the orchestrator)

Context put to the owner (unit B0, `docs/analysis/flood-data/B0-converter.md`): 1,071 of 4,586 runs (23%) ended
naturally and our flood facts read only those; half the abandoned runs were cut after day 4.8 of 14; 1,724 abandoned
runs carry a full outcome at the cut and 57% of those were cut while the map was flooded; students mostly watch until
they have seen what they came for, then restart. The orchestrator said it would report every count two ways and let
the owner decide whether "natural ends only" (ruling 2 of 2026-12-04) should hold on flood. The owner's answer,
verbatim:

"This is quite important -- we want to identify students' evidence in the most true and informative way; if students
have been exposed to / seen something that can or should be counted as evidence, we want to be noting that for the
record and ensuring that we capture it overall -- and for our scaffolding and criticial thinking work, we want to
also make sure of it by creating conditions that make both us and the student more sure, e.g., by requiring evidence
for claims in a way that would reinforce the inferences we're making around whether a student had actually seen and
processed the "seen-enough moments" or not."

What follows (the principle is the owner's; the terms and the tiers below are the orchestrator's wording for it):

1. **Unfinished runs are evidence when the student saw enough.** "Natural ends only" no longer decides what counts as
   evidence on flood. A run cut short counts for a claim when, before the cut, the simulation had shown what that
   claim needs (a "seen-enough moment"): defined per claim from `reveal-flood.json` and the outcome at the cut (for
   example flooded area above the page's threshold; the rain had stopped and the flood persisted; a gauge above
   baseline), never from elapsed time alone. Ruling 2 of 2026-12-04 was about when a *trigger* fires; whether triggers
   should also fire at a seen-enough cut is a design question for E1, to be answered with B1's numbers.
2. **Evidence is recorded in tiers of certainty, and all of it is kept.** At least: **exposed** (the revealing state
   was on screen while the student's run was in progress: inferred from the record); **attended** (the student also
   did something that points at it: opened the display that reads it, moved the time slider to it, paused there);
   **attested** (the student said so: cited the run for a claim, saved it, answered about it in words that match).
   The record keeps the lower tiers rather than discarding them, each stamped with its tier and its assistance.
3. **The scaffolding's job includes raising the tier.** The engine and the family create moments that make "both us
   and the student more sure": asking for the evidence behind a claim (which run, what did it show), so that an
   inferred exposure becomes an attested one or is shown not to have been processed. The existing mechanisms are the
   starting point: a statement card's Agree and Disagree already cite runs (plan 007), saved runs and attachments
   with a stance (plan 005), the thinking box, the system-view question (G16). E1 specifies which of them is used at
   which seen-enough moment, and what the engine concludes when a student cannot produce the evidence.
4. **For the critical-thinking record,** a claim with attested evidence, a claim with only exposure behind it, and a
   claim with nothing behind it are three different entries, not one.

Changes to units:

- **B1** reports three lenses, not two: L1 our readers as built; L2 every abandoned run with an outcome; and **L3
  seen-enough**: per claim, an unfinished run counts only if its outcome at the cut (and, where the claim needs a
  pair, the other run's) meets that claim's reveal condition as far as the logged outcome can show it. For each claim
  B1 states what "seen enough" means in terms of the logged outcome, what the logs cannot show (no time course), and
  gives the counts under each lens. It also reports, per claim, how many students with exposure show an "attended"
  signal (tab, layer, time slider, pause) around the moment.
- **C1** gains nothing new in its codes (the scheme's `support` field already separates citing one's own run from
  asserting), but **D1** and **D2** must report, per claim, the three-way table: exposed in the simulation or not, by
  stated in an answer or not, by cited as evidence or not. The cell "exposed and stated but not cited" is the engine's
  main opportunity; "stated, not exposed" is the unsupported claim; "exposed, not stated" is evidence that may not
  have been processed.
- **E1** gains a section "Evidence tiers and seen-enough moments": the definition per claim, how each tier is written
  to the record, which scaffolding move raises which tier, and a proposal for the owner on how the product readers
  (facts fold, `run-data.ts`, the triggers) should change. No product reader is changed in this plan.

## Owner's decision on how the product reads seen-enough evidence, 2026-12-05 (recorded by the orchestrator)

Put to the owner with unit B1's numbers (`docs/analysis/flood-data/B1-replay.md`: our readers as built read 1,071 of
4,586 runs; a seen-enough rule, cut after the flood had peaked, reads 2,453), as three options that can be combined:
(1) add an "exposed" evidence tier fed by seen-enough cuts and pauses, each piece stamped with its tier, so nothing
already built changes meaning; (2) make the facts read a seen-enough cut as a run, so every reader gains at once but
every pinned fixture holding an abandoned run changes and the distinction between tiers is lost; (3) add a
seen-enough moment as a fact and a trigger, so the chooser can act at a cut or a pause past the peak. The orchestrator
recommended 1 and 3 together. The owner's answer, verbatim: "agreed on 1 and 3 together".

So the design (E1) and the later build plan take as settled: runs keep their present meaning (a completed run is one
that ended by itself); seen-enough cuts and pauses feed a separate **exposed** tier of claim evidence, stamped with its
tier and with the condition that was met; and a **seen-enough moment** exists as a fact and as a trigger for the
chooser. Option 2 is rejected: it would erase the certainty distinction the owner asked for. Still open for E1: the
exact per-claim conditions as product rules (B1 section 2 has the analysis versions), the record shape of an exposed
piece, and whether `run-ended` and the seen-enough trigger are one trigger with a reason or two.

## Owner's answers on the five new claims (unit A2b), 2026-12-05 (recorded by the orchestrator)

Put to the owner with A2b's review sheet (`docs/pedagogy/review/flood-new-claims-2026-12-05.md`): seven drafted
statement wordings (ST-F-033 to ST-F-039, reserved ids) for approval, and three decisions: (1) mechanisms the
simulation cannot show (runoff, the levee raising the bank; saturation only through the water-table line): keep all
three as statements a student can state and be asked about, but never put them on a family sign as something to test
until a run can show them (the orchestrator's recommendation, citing the owner's earlier ruling on TR-F-05, "Take out
mechanism that can't be proven correct"); (2) does the water-table line in the gauge cross-sections count as showing
saturation (the orchestrator said it would check it in the simulation before saying yes); (3) three optional extra
statements, in this order: "A flood can come from the river overflowing, or from rain that stays on the land."; "The
bigger a flood is, the less often a flood that big happens."; "When big floods keep coming close together, something
about the rain or the land has changed." The owner's answer, verbatim:

"1) agreed, I think, but where do those statements come from? The curriculum? If so, let's think a bit more about it;
2) yes - it's intended as a proxy for that; 3) Add the first two of the three."

What follows:

- **(2)** The water-table line counts as showing saturation: "it's intended as a proxy for that". ST-F-034's reveal
  condition may read the gauge cross-section's water table (a high starting water level run). Still to do before it
  is entered: run it and record what the display shows (A2b did not run the simulation).
- **(3)** Two more statements are to be drafted into the set: "A flood can come from the river overflowing, or from
  rain that stays on the land." and "The bigger a flood is, the less often a flood that big happens." The third is
  not added.
- **(1)** Agreed provisionally ("agreed, I think"), with a question the orchestrator answered in the conversation and
  the owner wants to think about further: the claims come from the curriculum (the module asks for each, mostly on
  pages with no Flood Explorer: saturation and runoff with the Lab water model on a2p5 and a3p2, the levee as
  topography on a4p4, recurrence on a2p2 and a2p7; evidence per claim in A1 section 6), while the statement wording
  is ours. **Open until the owner says more:** whether these mechanisms should be testable in our open environment by
  some other means (for example the module's second simulation, the Lab water model, which does show soaking in and
  runoff), rather than only stated. Until then the recommendation stands: stateable and askable, not posed on a sign
  as testable.
- **The seven wordings themselves were not explicitly approved or changed in this answer.** They stay drafts; the
  entering unit does not run until the owner approves or edits each (asked again on 2026-12-05).

## Owner's approval of the new statements, and the Lab water model, 2026-12-05 (recorded by the orchestrator)

The orchestrator had asked again for the wording of the seven drafted statements (ST-F-033 to ST-F-039, as listed in
`docs/pedagogy/review/flood-new-claims-2026-12-05.md`), and had set out three choices for mechanisms the Flood
Explorer cannot show: (1) state only; (2) bring in the module's Lab water model as a second place to test, linked to
a Flood Explorer run that shows the effect; (3) use what the Flood Explorer already draws as a proxy (the water-table
line for saturation). It recommended option 3 now for saturation, the other two state-only, option 2 as a design
question, and offered to measure from the logs whether students who used the Lab water model stated the mechanisms
better. The owner's answer, verbatim:

"approve all the seven drafted statements; use option 3 for now, but do the measuring and also draft a plan for
including and linking the Lab model to the flood explorer including design and integration of Hazbot and family
tour/supports/claims/scaffolding derived from what we know from the curriculum and logs and plans for how to
integrate comparison and switching into the UI."

What follows:

- **The seven statements are approved as drafted** (ST-F-033 to ST-F-039; wording in the review sheet). With the
  owner's earlier "Add the first two of the three", the two extra statements are entered too, with the wording the
  owner was shown ("A flood can come from the river overflowing, or from rain that stays on the land."; "The bigger a
  flood is, the less often a flood that big happens."): the orchestrator reads "add" as approving that wording, and
  marks the two rows so in the store for the owner to correct if not. New unit **A2c** enters all nine (statements,
  claim records for the mechanism claims, links, pages, the saturation reveal condition through the water-table
  display once it has been observed in a run), renames the rubrics' provisional ids, and measures what changes in
  flood reach and menus.
- **Option 3 for now:** saturation by the water-table proxy; runoff and the levee claim are stateable and askable,
  not posed as testable.
- **The measuring:** new unit **B4**: profile the Lab water model logs (two placements, a2p5 and a3p2) into
  interaction features, and after C1, set Lab-model use against how students stated saturation and runoff.
- **A new plan (016), drafted now, not started:** including the Lab water model beside the Flood Explorer and linking
  the two: design, Hazbot and family tours, supports, claims and scaffolding, and how comparison and switching enter
  the interface, from the curriculum and the logs. A document only; the owner reviews it before anything is built.

## Owner's hold on ST-F-040, 2026-12-05 (recorded by the orchestrator)

After unit A2c entered the nine statements, the orchestrator asked the owner to confirm the wording of the two extra
ones (entered on its reading of "Add the first two of the three") and pointed out that ST-F-040 ("A flood can come
from the river overflowing, or from rain that stays on the land.") says something the Flood Explorer does not model:
by A2c's reading of the simulation's code, rain never adds water to land cells, so "rain that stays on the land" is
true of the world and of the Lab water model but not of our main simulation; "Keep it, or hold it until the Lab
model is in?" The owner's answer, verbatim: "hold on claim 040 BTW until we can confirm/state better".

So **ST-F-040 is on hold**: it is not an approved statement, is not poseable, and takes no part in the claims map,
reach or menus until the owner confirms or rewords it. New unit **A2d** takes it back out of the statement and claim
tables (to a held draft in the review addendum and an open gap, following how an unapproved draft is kept: D1 holds),
and re-pins what A2c pinned for it. ST-F-041's wording ("The bigger a flood is, the less often a flood that big
happens.") was asked about in the same message and not answered: it stays as entered, marked as the orchestrator's
reading, until the owner says otherwise.

## Coding held part-way, 2026-12-05 (recorded by the orchestrator)

**State of unit C1 when held.** Pilot and re-pilot done (`docs/analysis/flood-data/C1-pilot.md`,
`C1-pilot2-agreement.md`: scheme C1-pilot-2; on 180 fresh texts no field under kappa 0.6; derived `support` 0.76 to
1.00). The full run was started with Sonnet as the first pass and Opus as the second, and stopped when the session
hit the account's five-hour usage limit (the orchestrator had about two dozen coders running at once). Finished and
validated at that point, on the data side under `analysis/codes/`: **first pass 193 of 280 batches, 7,245 of 10,484
distinct texts**; second pass 8 of 67 batches. Each batch is one file; a batch is done when its output has as many
lines as its batch file and passes `c1-validate.mjs`. Batches are random partitions of a question's distinct texts
(seeded shuffle), so a partly coded question is a random sample of its texts.

- **Fully coded (17 questions):** 22247, 22250, 22255, 22256, 22258, 22260, 22268, 22269, 22276, 22293, 22301, 22305,
  22320, 22355, 22357, 22360, 22362: all of activities 1 and 2 on the coding list (including a2p1, the free-choice
  page, 22268 and 22269), the Lab-model questions 22293 and 22320, and part of activity 4.
- **Partly coded (19):** 22295 (7 of 8 batches), 22361 (7/8), 22327 (7/9), 22358 (6/8), 22326, 22332, 22348 (5/8),
  22329 (5/9), 22367, 22379 (4/9), 22370 (3/9), 22376 (3/8), 22384 (3/9), 22390 (2/9), and one batch each of 22368,
  22392, 22393, 22397, 22403. **Not started:** 22381.
- `c1-merge.mjs` run without `--require-complete` gives 14,372 answer-versions coded plus 3,797 blank or textless
  ones set automatically, of 24,658; 6,489 have no code yet.

The orchestrator asked the owner whether to continue in small waves or hold; the owner, verbatim: "let's hold the
coding if we can work for the moment with what we have". So **coding is on hold**; the four coders restarted after
the limit reset were stopped. To resume later: the shard files under `analysis/c1-batches/<pass>/shards/` list every
batch with its prompt; a coder skips batches whose output is complete; run at most about four coders at a time.

**Working with what we have.** Units C2, C3, D1, D2 and the second half of B4 run now on the coded part, and must
say for every figure which questions it rests on and whether each was fully or partly coded. Reliability for now
rests on the pilot and re-pilot (six questions) and the eight second-pass batches; agreement on the other questions
is not yet measured, and each analysis document must say so. Activities 1 and 2 are complete; findings about
activities 3 to 5 are from samples (their size stated) and are provisional until coding resumes.

## The owner's direction on the design, the concept map, and the review page, 2026-12-05 (recorded by the orchestrator)

1. On the first draft of the design (`docs/design/2026-12-05-flood-engine-and-scaffolding-design.md`), the owner,
   verbatim: "And make sure we're taking Amy's framework and the systems reasoning into account along with the
   critical thinking -- I think we have both, but our engine may push toward one or another. And we need to consider
   where and how students are introduced to the various concepts as they move through an open-format exploration
   design." The design was revised the same day (commit `7425775`: sections 2a and 6a, claim kinds in section 6).
2. Then, verbatim: "Definitely do the concept mapping / knowledge graphing before we get much farther. Also inventory
   the other content students are exposed to, the information involved, and where it fits in the concept map /
   knowledge graph. We want to determine in particular what ideas will not come from the simulations themselves but
   are critical and/or prerequisite for understanding/interpreting the simulation and the phenomena and what
   consequently we need to do to provide that information to students in a form that is organic and doesn't break
   flow but ensures that they get what they need in their exploration and journey." This is **unit E1b**, started
   2026-12-05: `docs/analysis/flood-data/E1b-concept-map.md`, `tools/flood-data/concept-map.json`. **Units E2 and E3
   do not start until E1b is reviewed**, and the design's sections 6 and 6a are revised from it.
3. The owner asked for a page to answer open decisions on, then: "Based on the above revisions, make any changes
   needed in the Open Decisions document and republish so I'm not answering things that aren't relevant or useful".
   The page (https://claude.ai/artifact/Mz9ezk9AwrKL5DgLhcXaCc, collection `answers`) now holds twenty decisions.
   Removed as waiting on the concept map: how concepts are introduced; outside material; how "within reach" works;
   A1's four smaller candidate claims. Removed as settled by the offline check first: the budget and narrowing; the
   trigger names. **Decided by the orchestrator, for the owner to overrule** (stated on the page): fill-in 22377 is
   scored with the key's two values swapped (as the teacher edition has them) and a 10% tolerance (under the literal
   key no student is correct; `C1-keyed-items.md`); multi-select 22375 is scored by its one distinguishing option;
   image question 22394 (no text in any answer) is left out of text coding; the water-table proxy for saturation
   stays alongside the Lab model (the owner's earlier ruling). Answers on the page are not yet read back.

## The owner's answers to the 38 open decisions, 2026-12-05 (recorded by unit E1c)

The owner answered the review page's 38 open decisions and said in chat: "Open decisions answered. Holding on the model
integration for the time being." The answers were read back from the page's store the same day and are recorded,
with each item as it was proposed and the owner's notes verbatim, in **`docs/completion/OWNER-ANSWERS-2026-12-05.md`**;
that file, not this section, is the record. In short:

- **Two answers change the design:** e1, "The interface asks -- the robot is a wordless guide and encourager."; e2,
  "Make sure we're asking \"Why?\" in all these cases including the beginning. We want to hear at least something from
  students about rationale." Every other answer accepts the recommendation (e3, e6, e7 for the build plan, e10; c1 to
  c9; d1 to d5 split as recommended; l1 to l6; f1, f2 (ST-F-040 kept on hold), f4 to f7, k3; m1 to m4; p1).
- **e9:** "Run the check on what exists": unit E2 runs on the coding that exists; coding stays on hold and resumes only
  if a decision depends on activities 3 to 5.
- **Plan 017 is on hold** by the owner's word above; nothing in it starts.
- **E1b counts as reviewed** through answers c1 to c9 and d1 to d5, so E2 and E3 may start (the hold in "The owner's
  direction on the design, the concept map, and the review page", item 2, is lifted).
- **Unit E1c** (done 2026-12-05; `docs/completion/015-E1c.md`) revised the design
  (`docs/design/2026-12-05-flood-engine-and-scaffolding-design.md`) for every answer, recorded k3 in the rubric for
  question 22366 (`tools/flood-data/rubrics/content-mc.mjs`, reading `owner-k3`), and listed what the committed keyed
  aggregates would change under k3 without recomputing them. **Unit E2** (`docs/completion/015-E2.md`) ran the offline
  check against the revised design: `docs/analysis/flood-data/E2-offline-check.md`.
- Still owed to the owner: the student-facing wording listed in the design's section 17 (all DRAFT).

## Completion metrics (checkable without judgment)

- A0: the four headline counts equal ORIENTATION's or each difference has a query that explains it.
- A1: 128 of 128 current questions mapped; every claim id valid; zero store files changed.
- B0: 20 of 20 sample records parse; run counts equal the SQL count or each difference is listed.
- B1: two runs of the harness give identical bytes; the harness exits 0 and writes nothing without the data root set.
- C1: kappa reported for every coded question; questions under 0.6 excluded from Stage D.
- Every `docs/analysis/flood-data/*.md`: a script (`tools/flood-data/check-no-ids.mjs`, written in A0) finds no
  7-digit student id from the selection file, no class id, no `run_remote_endpoint`, and no cell count from 1 to 4.
- No file under the repository contains a student's sentence (checked by review, since no script can prove it).

## Boundaries (do not)

- Do not write anything student-level into the repository, `~/dev`, `~/Dropbox`, or a scratch directory outside the
  data root's `analysis/`.
- Do not log in to `cc-data`, create report runs, or download.
- Do not change `docs/pedagogy/store/authored/`, any owner-approved wording, or any product code in this plan, except
  through an owner-approved unit (A2b) and the analysis tools and replay harness.
- Do not present an association among unscaffolded students as an effect of scaffolding.
- Do not report a cluster, type or stall without its rule, its count and its denominator.

## Bail-outs (bail out and report; do not decide)

- The headline counts cannot be reproduced.
- A reader of ours refuses converted records for a reason that would need a product change.
- Coding agreement is under 0.6 on most questions (the rubric approach is not working).
- Anything that would need more data, a login, a model call, or spend.
- A finding that contradicts an owner-approved part of the framework (a ruling, an approved triad, an approved tour).

## Rejected options, and why

- **Rebuilding the framework from the materials first, as a fresh list.** Rejected: plans 006 and 012 already hold a
  reviewed claims map for flood; a fresh list would fork it. A1 checks it against the authoring instead.
- **Statistical clustering as the primary description** of interactions or responses. Rejected as primary: clusters
  without rules cannot become triggers. Rule-based types in the engine's own vocabulary come first; clustering checks
  them.
- **Coding responses by keyword matching.** Rejected: plan 012 already decided cue words are never matched; it cannot
  tell a claim stated from a claim denied.
- **Converting logs straight into engine rules without the claims layer.** Rejected: the owner asked for the
  scaffolding to be "overlaid onto" the claims framework, and wildfire's hand-written policy is the expensive part we
  want to avoid repeating.
- **Copying a sample of the data into the repository for tests.** Rejected by the handling rules. Tests use synthetic
  records shaped like the real ones.

## Not verified / assumptions

- That the nine placements' configurations in the authoring equal what our page table holds (A1 checks).
- That log event names and payloads equal what our flood adapter records today (B0 checks; the logs span 2023 to 2026
  and the simulation may have changed).
- That 308 completers from 38 mixed classes (university to middle school) can be analysed together (D1 groups by
  class; whether level is known per class is not established).
- That answer revisions can be told apart from typing in progress (C3 measures this).
