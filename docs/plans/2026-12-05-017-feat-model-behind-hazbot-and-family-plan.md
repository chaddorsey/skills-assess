---
title: "feat: the model behind Hazbot and the family (skills layer, generated page matrices, the read and act ports, the model as chooser and reader)"
type: feat
status: draft, on hold by the owner (2026-12-05: "Holding on the model integration for the time being.")
date: 2026-12-05
---

# Plan 017: the model behind Hazbot and the family

Written 2026-12-05 by the orchestrator (Claude Fable 5.2) in repo `/Users/chaddorsey/Dropbox/dev/hazbot`, worktree
`~/.hazbot-worktrees/claims-map`, branch `flood-chooser`. This document governs; a goal statement or a chat message
never does. Nothing in it is started. A reading version for the owner is at
https://claude.ai/artifact/QxpgJ7nSD5tCjPRK7BrDNf (title "Model Integration Proposal", private to the owner; it
holds the same recommendations with their rationale and no more authority than this plan).

**The goal in one sentence:** put the model the wildfire scaffolding matrix is written for (its documents call it
CogOS) in the chooser's and reader's seat our system already has, so that it sees students' records and words and acts
only through Hazbot's and the family's gated moves, while everything our design holds (claims and stances, evidence
tiers, the single gate, approved statements, no verdicts, both end metrics) stays as it is.

## Start here (reading order for a fresh agent)

1. This plan, whole.
2. `docs/analysis/2026-12-05-comparison-with-wildfire-scaffolding-matrix.md`: what the matrix is, where it agrees
   with us and where it differs. The matrix itself: `concord-consortium/wildfire-model`, branch
   `WM-75-ai-scaffolding-matrix-for-wildfire-sim`, `docs/scaffolding-matrices/` (`skills-library.md`, `task-25.md`),
   read at commit `423cbad88be1` on 2026-12-05. Re-read it at its current commit before unit M1 and record the commit.
3. `docs/design/2026-12-05-flood-engine-and-scaffolding-design.md` (plan 015 E1): evidence tiers, seen-enough moments,
   claim kinds, the situations table, the evidence request, bringing a claim back, sections 2a and 6a.
4. The seat the model takes, already built: the snapshot, the menu and the proposal check
   (`apps/activity/src/engine/external/`: `snapshot.ts`, `propose.ts`, `recorded.ts`, `flood.ts`;
   `apps/activity/src/claims/menu.ts`; `packages/contracts/src/engine.ts`: `PROPOSAL_FORMS`, `PROPOSAL_REJECTIONS`,
   `PROPOSAL_TRIGGERS`, `FLOOD_PROPOSAL_TRIGGERS`); the action vocabulary and its tiers
   (`packages/contracts/src/actions.ts`, `ACTION_SPECS`: indicate, view, annotate, edit, gate, operate; operate is
   denied to every source); the reader contract (`packages/reporting/src/claim-reading.ts`,
   `packages/contracts/src/claims/claim-reading.ts`, plan 012 G16); the name redactor (plan 010 C14); the recorded
   scorer (plan 010).
5. The answer-coding scheme and its measured agreement: `tools/flood-data/rubrics/SCHEME.md` (version C1-pilot-2),
   `docs/analysis/flood-data/C1-pilot.md`, `C1-pilot2-agreement.md`.
6. `docs/pedagogy/SYSTEMS-REASONING-AND-PLAN-010.md` (the systems framework and the owner's rulings, including K4:
   the owner provides the model's API and its terms) and `docs/completion/OWNER-RULINGS-2026-12-04.md`.

## Why this plan exists (the owner, 2026-12-05, verbatim)

"FWIW, the model we've been holding out on is the same one the comparative skills matrix I just posted is built
around. With that knowledge and the comparison, what might we add or modify to improve our approach, assuming we want
to keep everything that's solid about what we've designed so far, expose both student responses/logs and our
capabilities for driving the family and hazbot to the model, and improve anything based on the assumptions and/or
approach taken by that skills matrix? Write this up as a comparative document with suggestions and rationale in HTML
for me to read, and as a plan we could implement."

## What is kept, added and changed (the design in brief)

**Kept, unchanged:** claims with a stance and evidence in tiers (exposed, attended, attested); seen-enough moments
from the simulation's state; one gate for every action, with operating a simulation never permitted; only
owner-approved statements posed as claims; no score or verdict in the product; critical thinking and reasoning within
a system both as end metrics; exploration never negative evidence; recorded stand-ins for every model call in tests.

**Added:**
1. **A skills layer** beside the claims map: the matrix's generic practice and crosscutting skills, bound to our
   pages, with evidence graded by our tiers. No "not yet" descriptors; fair comparison is one evidence shape, not a
   gate (rulings S2, S3, S4).
2. **Page matrices generated from our stores**, in the matrix's own column format, as the model's instructions.
3. **The read port**: what the model is given about a student.
4. **The model as reader**: students' words into closed codes, validated.
5. **Probe templates** with slots filled from the student's record.
6. **The act port**: the whole repertoire of Hazbot and the family as menu moves.
7. **An offline trial** over converted records before any student sees it.

**Changed:**
1. The situations table (plan 015 design, section 7) becomes the **floor**: what is allowed, and what acts when the
   model does not. The model chooses.
2. **Voice in three levels**: approved only; approved templates with the student's own details; composed by the
   model behind a switch. Start at the second.
3. **Display-reading help the student can ask for**: an approved gloss on a control or display; not a chat.
4. **"Shown once, check again"** for skills across tasks.

## Rejected options, and why

- **Replacing the claims map with the skills matrix.** Rejected: the claims map carries what a student thinks and
  why, with reviewed content; the matrix carries what a student can do. Both are wanted (the owner: "keep everything
  that's solid").
- **A chat between student and model.** Rejected by the systems framework as the owner recorded it ("A chat-style
  assistant is off the table") and by the answer-giving risk; voice level 3 is the bounded experiment in its place.
- **Letting the model write statements or assert claims.** Rejected: content accuracy; only approved statements.
- **Sending raw logs and letting the model infer evidence.** Rejected: the flood data shows log patterns over- and
  under-read what students saw (23% of runs end by themselves); the model gets our facts and tiers.
- **Hand-writing a matrix per page.** Rejected: it would drift from the reviewed stores; generate them.
- **Adopting the matrix's "not yet" column.** Rejected by ruling S4.
- **Making the model the only chooser.** Rejected: the floor keeps the system working offline, in tests, and when the
  model is slow or refused.

## Units

Each unit is sized for one agent, writes `docs/completion/017-<unit>.md` with a "Not verified" section, and changes
generated stores only through `docs/pedagogy/store/authored/` and the generators. Units M1 to M5 need no model and no
network. Model: Opus for build units; Fable (the orchestrator) reviews each and writes M0 and M8's owner pages.

### M0: The model's interface and terms (owner; no code)
- **Goal:** know how the model is reached and what may be sent. This is plan 010's K4, still open.
- **To establish, from the owner:** the endpoint and authentication; the request and response format it expects
  (does it take a matrix as a prompt, a state object, a conversation; does it return text, tool calls, a structured
  proposal); latency and limits; what student content may be sent (records, redacted free text, nothing identifying);
  a spending cap; whether the 308 students' data may be sent for the offline trial.
- **Done when:** the answers are recorded verbatim in this plan. **Bail out and report — do not decide** on any of
  them. Units M1 to M5 do not wait on M0; M6 to M8 do.

### M1: The skills layer
- **Goal:** the library's generic skills as authored data, bound to pages, with evidence from our facts and tiers.
- **Files:** `docs/pedagogy/store/authored/skills.json` (the generic skills with their meaning and evidence shape,
  each tagged with its NGSS practice or crosscutting concept as the library gives it, and with the rubric indicator
  and systems-profile entry it feeds), `skill-bindings-flood.json`, `skill-bindings-wildfire.json`; a generator and
  check under `scripts/`; `packages/contracts/src/claims/skills.ts` (generated); a fold
  `apps/activity/src/claims/skills.ts` giving, per skill and page, the evidence pieces with their tier and assistance.
- **Rules:** a binding names an affordance, the facts that are its evidence, and the claim kinds it serves; it has no
  negative descriptor; `setup.fair_comparison` is bound as evidence for effect and condition claims only and is no
  skill's prerequisite in our data (the library's prerequisite column is kept as "usual order" and gates nothing).
- **Done when:** every skill in the library at the recorded commit has an entry or a written reason for none; the
  check rejects a binding naming an unknown fact, claim kind or affordance; on the existing flood and wildfire
  fixtures the fold's output is pinned; no existing fixture, snapshot or the wildfire replay output changes with the
  layer unused.

### M2: Page matrices generated from the stores
- **Goal:** for each page, the matrix in the WM-75 column format (skill, affordance, prerequisites, model evidence,
  behaviour evidence), a companion table of alternative ideas with probes, and design notes on the model's limits.
- **Sources:** affordance tables; claims by kind with reveal conditions; `tools/flood-data/rubrics/` (behaviour
  evidence: what an answer asserting, denying or citing looks like); misconceptions and rival statements; the concept
  map (`tools/flood-data/concept-map.json`: what the page presupposes; display-reading items); M1's bindings.
- **Files:** `scripts/pedagogy-matrix.mjs`, `docs/pedagogy/matrices/<sim>-<page>.md` and `.json` (generated).
- **Done when:** a matrix exists for the nine flood pages and the eleven wildfire pages; two runs give identical
  bytes; for the wildfire page the Task 25 matrix covers, a comparison document lists, row by row, what ours
  reproduces, what ours lacks (a proposal to the owner for the store), and what ours has that Task 25 lacks; no "not
  yet" text is emitted (a test greps for it); every probe is drawn from the approved list or marked "draft, not
  approved" and excluded from what a student can see.

### M3: The read port (snapshot version 2)
- **Goal:** one object the model reads per call: the page's matrix reference; the student's facts in summary (runs
  with their settings and what each showed, displays consulted, saved runs and moments with their stored state);
  claim state with tiers, stance history and path position; the open situations; skill evidence (M1); the menu; and
  student text items (redacted, each with an id and its source: thinking box, opening, system view, card, evidence
  reply).
- **Rules:** no session id, no learner id, no timestamps finer than order and elapsed seconds, no text that the
  redactor withheld; a size budget stated in the unit and tested; assistance stamps on everything.
- **Files:** `apps/activity/src/engine/external/snapshot-v2.ts`, its schema, tests on existing fixtures.
- **Done when:** the schema is pinned; the snapshot of every existing fixture validates; a test asserts the absence
  of every identifier class above; version 1 and everything reading it are unchanged.

### M4: The model as reader
- **Goal:** students' words into closed codes: per text item, which claims are asserted or denied, and the four parts
  of support (reports an observation; names its source; compares conditions; states a mechanism), each with the exact
  span it rests on. The contract generalises G16's: request (text items, the claim list for the page, the scheme
  version), reply (codes with spans), validator (unknown claim id, unknown text id, a span not verbatim in the item, a
  value outside the closed lists: the whole reply is refused), recorded reader, and the fold into claim evidence with
  `source: "model-read"`, never counted as attested by itself unless `reports_observation` is yes and a run is linked.
- **Evaluation harness (data side only; skipped without `HAZBOT_FLOOD_DATA`):** given a reader, compare its codes
  with the adjudicated codes on held-out coded answers and report agreement per field as `c1-agreement.mjs` does.
  **Bar, already on disk:** kappa at least 0.6 per primary field (the plan 015 bar the human-style coders met).
- **Done when:** with recorded replies, the fold's output on fixtures is pinned; every refusal path has a test; the
  request holds nothing but redacted text, ids and the claim list; the harness runs on a recorded reader built from
  one coder's codes and reports the agreement that pass had with the other (a known number: it must reproduce
  `C1-pilot2-agreement.md` for the six pilot questions).

### M5: The act port
- **Goal:** everything the model may do, as menu moves with a closed reply format.
- **Moves:** the existing ones (`attend:*`, `tour:affordance`, `pose:card`, `pose:flood-card`, `pose:sibling-sign`,
  `ladder:*`, `reveal:*`); the design's new ones (`ask-evidence`, `revisit-stance`, `suggest-comparison`,
  `offer-first-run`); `triad:<id>` (siblings hold an approved pair or triple; the model picks which); `gloss:<id>` (an
  approved display-reading gloss); a strength parameter (the ladder's rung) where a ladder exists; and "nothing".
- **Voice:** level 1 picks approved text by id. Level 2 picks a **probe template** by id and fills its slots; the
  validator accepts a slot value only if it is a run, setting, display, place or quoted span present in the snapshot,
  and refuses any template text not on the approved list. Level 3 (behind a switch, off by default): composed text is
  accepted only if a check passes that it is a question or a pointer and contains no statement of the claims map
  (matched against the approved statements and their rivals) and no keyed answer; every level-3 text is recorded.
- **Files:** `docs/pedagogy/store/authored/probes.json` (templates, draft until the owner approves each),
  `glosses-flood.json`; menu and proposal-check changes; tests.
- **Done when:** every move has a refusal test; `operate` remains refused for every source; with the new moves
  unused, every pinned menu and fixture is byte-identical; a level-2 probe with a slot value not in the snapshot is
  refused; level 3 is unreachable without its switch.

### M6: The model adapter (needs M0)
- **Goal:** call the model with the read port and the page's matrix, and turn its reply into a proposal for the gate
  and reading replies for M4's validator. Recorded mode is the default; the live mode needs an explicit flag and the
  terms from M0. Timeouts and failures fall through to the floor (the situations table). Every exchange is recorded as
  a `support` entry with `source: "model"` and what was sent is reproducible from the record.
- **Done when:** with recorded replies an end-to-end spec on one flood page and one wildfire page passes; with the
  network blocked the page behaves exactly as with the floor alone; a test proves no request is made without the flag.

### M7: The offline trial (needs M0 and the owner's leave on what may be sent)
- **Goal:** the model over the converted records (`/Users/chaddorsey/hazbot-data/flood/analysis/records/`), or over
  synthetic records only if the owner so decides: how often it acts, when, about which claims and skills, how many
  moves per page visit, how often the gate refuses it and why, how its reading compares with the adjudicated codes,
  and the cost.
- **Done when:** `docs/analysis/flood-data/M7-model-trial.md` holds those aggregates (no ids, no student text) and the
  spend against the cap. **Bail out and report** if the cap would be exceeded or anything identifying would be sent.

### M8: Review gate, then a pilot (owner)
- A page for the owner with M7's numbers and recorded examples (synthetic students), then one wildfire page (the one
  Task 25 covers) and the free-choice flood page with the model on, behind flags. Stop and report after the gate.

## Order and dependencies

M1, M3 and M5's store parts can run in parallel; M2 needs M1; M4 needs M3; M5's menu parts need plan 015's build
units for the new moves (or stubs marked not built); M6 needs M0, M3, M4, M5; M7 needs M6. This plan and plan 015's
build plan (unit E3, not yet written) share the facts additions (tiers, seen-enough, path positions): **the orchestrator
decides which lands first, and the second re-pins against the first's completion notes.**

## Completion metrics (checkable without judgment)

- M1: check exits non-zero on an unknown fact, claim kind or affordance; fixtures' skill folds pinned.
- M2: 20 matrices; identical bytes on two runs; zero occurrences of "not yet" (case-insensitive) in generated files.
- M3: schema pinned; no session id, learner id or withheld text in any fixture's snapshot.
- M4: the harness reproduces the pilot agreement table for the six pilot questions exactly.
- M5: `operate` refused for every source; pinned menus identical with new moves unused.
- M6: no network request without the flag (asserted); floor behaviour identical with the network blocked.
- Every unit: `tsc` exit 0 in five packages; unit suites pass; `fixtures/wildfire-model` unchanged; the wildfire
  replay output's sha1 equal to the value in the newest completion note at the time (12bd3575… on 2026-12-05).

## Boundaries (do not)

- Do not call any model, or send anything off the machine, before M0's terms are recorded.
- Do not let any path write or alter an approved statement, triad, tour or wording.
- Do not give the model a way to operate a simulation, or text that asserts a claim to a student.
- Do not put student data in the repository; the trial's per-student output stays under the data root's `analysis/`.
- Do not add a "not yet" or deficit descriptor anywhere.

## Bail-outs (bail out and report — do not decide)

- Any of M0's questions; any spend; any identifying content in a request.
- The model's interface cannot carry a structured proposal or a closed reading reply.
- The reader does not reach the bar on the held-out answers.
- A change would be needed to an owner-approved item or ruling.

## Owner decisions

1. The model's terms (M0), including whether the 308 students' data may be sent for the trial.
2. Voice: level 2 now, level 3 as a switched experiment (recommended).
3. The model reading free text live, redacted and validated, once it passes the bar offline (recommended).
4. The skills layer without a "not yet" column (recommended).
5. Display-reading glosses the student can ask for (recommended).
6. First pages: the Task 25 wildfire page and flood's free-choice page (recommended).
7. Probe templates and glosses: each needs the owner's wording approval before a student sees it.

## Not verified / assumptions

- How the model is called, what it accepts and returns, its speed and cost: unknown; M0.
- That the matrix at its current commit still matches what was read on 2026-12-05.
- That a model can meet the reading bar; that its choices help students. The first is M4 and M7; the second needs
  sessions with it on, compared within a class.
- Plan 015's build plan is not written; the facts additions this plan reads are designed, not built.
