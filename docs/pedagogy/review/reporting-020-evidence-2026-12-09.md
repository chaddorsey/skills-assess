# Reporting plan 020's new evidence — PROPOSED, NOT APPROVED

Written by plan 020 unit RP1 (Claude Opus 5.5; completion note `docs/completion/020-RP1.md`), worktree
`/Users/chaddorsey/.hazbot-worktrees/rp1`, branch `rp1`, cut from `flood-engine` at `9826b09`. No script reads this file.

**State (read this first).**

- **PROPOSED, NOT APPROVED.** Under plan 010 (`docs/plans/2026-12-01-010-feat-critical-thinking-evidence-and-reporting-layer-plan.md`,
  ruling K3) the owner approves the weighing rules. Nothing on this sheet changes a rating: rule set 2
  (`packages/reporting/rules/ct-rules-2.json`, status `reviewed`) is unchanged and names none of the descriptors below.
- **What is built already (commit `c08365e`):** the ten descriptors below are entered as **draft** descriptors
  (`packages/reporting/src/descriptors.ts`, `DRAFT_DESCRIPTORS`, `status: "draft"`), and the shared helper
  `notebookDrafts` (`packages/reporting/src/notebook.ts`), called by flood's extractor, makes their items. Each item
  carries `draft: true` and **bears on no indicator** (`bearsOn: []`): it is in no packet, gives no indicator an
  opportunity, and no rule weighs it. The proposed indicators are stored beside it (`proposed`) and shown only on the
  researcher dashboard's list "Draft descriptors, proposed and not approved" (`data-testid="dash-draft"`).
- **What approval would change** (a later unit, not this one): move each approved descriptor from `DRAFT_DESCRIPTORS`
  into `DESCRIPTORS` with `bearsOn` = its approved indicators, add its need to `DESCRIPTOR_NEEDS`
  (`packages/reporting/src/opportunity.ts`) and the offer fields it needs, and write rule set 3 naming it. That moves
  the replay and the report file's descriptor list; it is the owner's call.
- **Levels stay off student surfaces** (plan 010, "Boundaries — do not"): every item here is reports-only. Nothing in
  this sheet or the code adds a level, a rating or a word to the activity page. Design rule 4: no descriptor id or
  description below says a set-up or answer was good or bad; `packages/reporting/src/boundaries.test.ts` passes.
- **No text is read.** A written question, a sub-question, a claim's words and a reason are never read by these
  descriptors. Where a level needs the words, the best guess says "needs a model (K4)", as rule set 2's `notRuled` does.

## How to read each entry

- **Descriptor**: id, the description as stored (one line a teacher could read), the evidence kind (E1–E15,
  `packages/reporting/src/frameworks.ts`), and the **proposed** indicator(s).
- **Evidence**: the record entries it rests on and when it fires, exactly as `notebook.ts` does it.
- **Rubric basis**: the Carnegie–ETS cell(s), quoted verbatim from `packages/contracts/src/rubrics/critical-thinking.ts`
  (generated from `docs/pedagogy/store/authored/ct-rubric.json`; owner ruling K2).
- **Offer**: what an activity offer (`ActivityOffer`) would have to say for the descriptor to give its indicator an
  opportunity. Today `ActivityOffer` has no field for any plan 020 feature; each proposal names the field it would add.
  An offer is decided from the activity's configuration (its switches), never from what a learner did.
- **Best guess**, then a blank **Owner** line.

The common proposal for the offer: three new optional fields, read from the page's switches as `statements` and
`thinking` are read today (`apps/activity/src/sims/flooding-model/reporting/offers.ts`):

| Field | Meaning | From |
|---|---|---|
| `question?: "fixed" \| "open"` | the page shows the activity's question (`fixed`), or lets the student write or choose one (`open`) | `question=1` and the curriculum's `questions` member (CQ1) |
| `notebook?: boolean` | claims as cards; sub-questions follow from `question` set and `notebook` true | `notebook=1` with CL1's words allowed (`claimCardsState`) |
| `counterclaims?: readonly string[]` | the statements the counterclaim card can pose on the page (`floodCounterable(page)`, PW1's table) | `prove=1` |

On the dashboard, which reads a live record, the offer is guessed from the record (as `statements` is today:
`apps/activity/src/reporting/dashboard/pipeline.ts`, `offerFor`). The proposal would add: `question` when a
`question-set` entry is on the page, `notebook` when a `thinking` entry with `claim` is, `counterclaims` when a support
with key `R-prove:` is. That is the dashboard's approximation only; the offline report uses the page's switches.

---

## 1. The question (`question-set`, CQ1)

Record: `{kind: "question-set", source: "activity" | "chosen" | "written", activity, text}` on the page's `rung`
(`docs/completion/020-CQ1.md`, "The record shape"). Source `activity` is written by the page when it shows its own
question: **not the student's act, so no item** (rejected below).

### 1a. `wrote-own-question` — proposed 1.1

- **Description (stored):** "Wrote their own question to explore on a page with no fixed question (the words are not
  read)." Kind E5.
- **Evidence:** each `question-set` with `source: "written"` on the page; rests on that entry; its stamp is `unaided`
  (the kind carries none; `extract.ts` reads a missing stamp as unaided). Only the open page lets a student write one.
- **Rubric basis:** (1.1A) Exploring, "Identifies when more information is needed and asks questions with coaching.";
  Integrating, "Asks questions to explore gaps in information or to gather new relevant information on a topic."
  (1.1B) Analyzing, "Asks questions related to the basic elements of a topic."
- **Offer:** `question: "open"`.
- **Best guess:** 1.1 at **Exploring** from the item alone (a question of their own; the field is the page's default
  prompt, "What question are you exploring?", so it is "with coaching"). Analyzing and above need the question's
  words read (its relevance, the gap it explores): **needs a model (K4)**, as rule set 2's `notRuled` says for 1.1
  Integrating and Extending. The candidate wording "posed own investigable question" is not used: whether a question
  can be investigated in the model is a judgement of its words.
- **Owner:**

### 1b. `chose-a-question-to-investigate` — proposed: no indicator (recorded only)

- **Description (stored):** "Chose one of the activity questions to investigate from the list offered." Kind E1.
  Facet `activity` (which question, e.g. `a3`).
- **Evidence:** each `question-set` with `source: "chosen"` on the page.
- **Rubric basis:** none fits: 1.1 is "Formulate relevant questions to address gaps in information", and choosing one
  of five approved questions formulates none.
- **Offer:** `question: "open"` (it would open no indicator).
- **Best guess:** keep it **recorded only** (as `chose-the-opinion-answer` is: bears on nothing, shown to the
  teacher), so a teacher sees which question framed the open-page work. Rejected: 1.1 Exploring (it would credit
  asking a question for a click on a list).
- **Owner:**

**Rejected for the question:** an item for `source: "activity"` (the page wrote it; nothing the student did).

## 2. Sub-questions (`sub-question`, CL1)

### 2a. `wrote-a-sub-question` — proposed 1.1

- **Description (stored):** "Wrote a sub-question under the activity's question (the words are not read)." Kind E5.
- **Evidence:** each `sub-question` entry on the page; rests on it; stamp `unaided`.
- **Rubric basis:** (1.1A) Exploring, "Identifies when more information is needed and asks questions with coaching.";
  (1.1B) Integrating, "Asks questions about details beyond the basic elements of a topic."
- **Offer:** `question` set and `notebook: true` (CL1 shows "Sub-question" only then).
- **Best guess:** 1.1 at **Exploring** from the item alone; a sub-question written with no support asking for it
  (today nothing asks) at **Analyzing**, as rule set 2's `1.1-analyzing-asked-or-tested-unaided` treats an unaided
  Wonder. Above that needs the words (K4).
- **Owner:**

## 3. Claims attached to the question (`claim-attached`, CL1)

Record: `{kind: "claim-attached", claim, target: "question" | "subq-<n>", thinkingSeq, runs, items: [{item, stance}]}`.
CL1 allows it only for a claim in the "I claim" form with at least one piece of evidence (the owner: "Only claims with
at least one piece of evidence can be attached to the question").

### 3a. `attached-a-claim-with-evidence` — proposed 3.2 and 2.2

- **Description (stored):** "Attached one of their own claims, with its evidence, to the question or to a sub-question
  (target, evidence and stance named on the item)." Kind E4.
- **Evidence:** each `claim-attached` on the page. Rests on the entry, the claim's version it names (`thinkingSeq`),
  the start and end of each completed run it names, and the `attachment` entries of the saved items it names (found
  with the app's own `attachmentsOf`, which flood's extractor passes in). Facets: `target` (`question` /
  `sub-question`), `evidence` (`run`, `saved-item`), `stance` (`supports`, `against`) when saved items are attached.
  One item per target.
- **Rubric basis:** (3.2A) Analyzing, "Understands the difference between a fact and an opinion when developing
  arguments."; Integrating, "Prioritizes facts over opinions when developing arguments, drawing conclusions or
  suggesting course of action."; Extending, "Constructs a coherent argument that prioritizes facts over opinions and
  integrates source citations in the argument (e.g., in-text citations, sources of evidence, data or facts)."
  (2.2A) Exploring, "Identifies evidence used to support a conclusion."
- **Offer:** `question` set and `notebook: true`.
- **Best guess:** 3.2 at **Analyzing** (as rule set 2 rates `cited-a-run-in-the-thinking-box` at Analyzing: a claim of
  their own resting on a run), and 2.2 at **Exploring** (they identified the evidence for their conclusion). 3.2
  Integrating and Extending stay "needs the words" (rule set 2's `notRuled`). The candidate wording "attached a
  supported claim" is not used: whether the evidence supports the claim is not read; the student's own stance
  (`supports` / `against`) is named, not judged. Design rule 2 (bears on the kind of claim) cannot apply: a student's
  own claim has no authored claim kind.
- **Owner:**

### 3b. `attached-a-claim-resting-on-two-or-more-pieces` — proposed 2.1

- **Description (stored):** "Attached one of their own claims to the question or a sub-question while it rested on two
  or more pieces of evidence." Kind E4.
- **Evidence:** the same entry as 3a, when it names two or more distinct pieces (runs plus saved items). Same seqs and
  facets as 3a.
- **Rubric basis:** (2.1A) Exploring, "Summarizes key or main ideas from one source."; Analyzing, "Summarizes
  information from multiple sources." No descriptor bears on 2.1 today (rule set 2's `notRuled`: "Synthesis needs the
  learner's words or an answer citing two runs (plan 010, unit C10); no descriptor bears on it.").
- **Offer:** `question` set, `notebook: true`, and `runs`.
- **Best guess:** 2.1 at **Exploring** only: two pieces under one claim is the "answer citing two runs" shape C10
  named, but whether the claim *summarizes* them needs its words (K4). It would be the first descriptor to give 2.1 an
  opportunity anywhere.
- **Owner:**

## 4. Claims taken off (`claim-detached`, CL1)

### 4a. `detached-a-claim` — proposed 1.3 (only with a `since` facet)

- **Description (stored):** "Took one of their own claims off the question or a sub-question (facet since names what
  came in between: a new version, a completed run, evidence attached against it; evidenceThen none when its last
  evidence had been removed)." Kind E6.
- **Evidence:** each `claim-detached` on the page; rests on the latest earlier `claim-attached` of that claim to that
  target, and the detach. Facets: `target`; `evidenceThen`, the kinds of evidence the detach names, or `none` (CL1
  writes a detach itself once a claim's last evidence is removed: the owner's "I approve 1-3", item 1,
  `apps/activity/src/evidence/claims.ts` `planBareDetaches`; so `none` marks the student's removal of the last
  evidence, not a click on Detach); `since`, any of `new-version` (a version of the claim after the attach),
  `run-completed` (a run of the page ended after it), `evidence-against` (a saved item attached to the claim as "goes
  against" after it), absent when nothing came between.
- **Rubric basis:** (1.3A) Exploring, "Fact-checks information randomly."; Analyzing, "Fact-checks claims and ideas
  only when information is missing."
- **Offer:** `question` set and `notebook: true`.
- **Best guess:** the candidate "detached a claim that lost its support" is not decidable without the words (whether
  the new run or item undercuts the claim). Proposed instead: 1.3 at **Exploring** when `since` names `run-completed`
  or `evidence-against` (they took a claim back after checking it against something new); recorded only otherwise. A
  rule would have to match on a facet; rule set 2's `matches` read descriptors and claim kinds only, so that is new
  rule-set grammar (the owner's call). Alternative if the owner prefers no new grammar: split into two descriptors,
  `detached-a-claim-after-new-evidence` (1.3) and `detached-a-claim` (recorded only).
- **Owner:**

## 5. "I think" and "I claim" (`thinking` with `claim` and `form`, CL1)

A statement's versions are `thinking` entries with `claim: "claim-<n>"` and `form: "think" | "claim"`. "Still
investigating" and "Make this a Claim" each write a version that changes the form only (CL1, "Behaviour" 3).

### 5a. `made-a-claim-after-investigating` — proposed 3.2 and 1.3

- **Description (stored):** "Turned an \"I think\" of their own into an \"I claim\" (Make this a Claim) once it had
  evidence." Kind E6.
- **Evidence:** a version in the `claim` form whose previous version (same claim) is in the `think` form. Rests on
  both versions, the completed runs in its run slot, and its attached saved items' `attachment` entries as of that
  moment. Facet `evidence` (`run`, `saved-item`). CL1 offers the button only once the statement has evidence (the
  owner: "There should be a Make this a Claim button as soon as evidence is attached, so it's a conscious act").
- **Rubric basis:** (3.2A) Integrating, "Prioritizes facts over opinions when developing arguments, drawing
  conclusions or suggesting course of action."; (1.3A) Analyzing, "Fact-checks claims and ideas only when information
  is missing."
- **Offer:** `notebook: true` and `runs`.
- **Best guess:** 1.3 at **Analyzing** (they held an idea as "I think" until evidence was in, then claimed it: the shape
  of rule set 2's `1.3-analyzing-checked-when-unsure`); 3.2 at **Analyzing** (as 3a). Not 3.2 Integrating: "prioritizes
  facts over opinions" needs the words (rule set 2's `notRuled`).
- **Owner:**

### 5b. `marked-a-claim-still-investigating` — proposed 1.1

- **Description (stored):** "Turned an \"I claim\" of their own with no evidence yet into an \"I think\" (Still
  investigating)." Kind E6.
- **Evidence:** a version in the `think` form whose previous version is in the `claim` form. Rests on both.
- **Rubric basis:** (1.1A) Exploring, "Identifies when more information is needed and asks questions with coaching."
- **Offer:** `notebook: true`.
- **Best guess:** 1.1 at **Exploring** ("identifies when more information is needed"). Not higher: no question is
  asked. Rejected: 1.3 (nothing is checked yet).
- **Owner:**

### 5c. `revised-a-claim-after-new-evidence` — proposed 1.3

- **Description (stored):** "Edited a claim of their own after new evidence came in since its previous version (facet
  after: a completed run, a piece attached)." Kind E6.
- **Evidence:** a version in the same form as its previous one (an edit in place: words or run slot; a form change is
  5a or 5b), with, between the two versions, a run of the page that ended (`after: run-completed`) or a saved item
  attached to the statement (`after: attached`). Rests on both versions and those entries. Facet `form`. An edit with
  nothing new between makes no item (the words are not compared).
- **Rubric basis:** (1.3A) Exploring, "Fact-checks information randomly."; Analyzing, "Fact-checks claims and ideas
  only when information is missing." The existing `revised-a-stance-after-a-run` (E6) bears on 1.3 the same way.
- **Offer:** `notebook: true` and `runs`.
- **Best guess:** 1.3 at **Exploring**, the same weight as `revised-a-stance-after-a-run` would get (rule set 2 names
  neither). Whether the revision follows the evidence needs the words (K4).
- **Owner:**

## 6. The counterclaim card's answer (PW1)

PW1's card (headed with the owner's approved row W-PW-heading; `docs/completion/020-PW1.md`) writes no new kind: a
support whose `decisionKey` starts `R-prove:`, an ordinary posing naming it, and on Save **one disagree** citing saved
runs (`{kind: "run"}` for the page's own, `{kind: "item"}` for a companion's), plus a `rationale` when the student
wrote a reason. **Already rated under rule set 2:** that answer already makes `cited-runs-for-a-statement` (1.3),
`disagreed-with-a-misconception-citing-a-run` (4.2; every counterable claim today is a misconception node),
`cited-run-bearing-on-claim` when the run bears on the claim's kind (2.2, 4.2), `cited-an-earlier-run` (S4) when it
applies, and `gave-a-reason-for-a-stance` for the reason. Its stamp is `prompted-content` (a support posed it).

### 6a. `disagreed-with-a-counterclaim-citing-a-run` — proposed 3.1

- **Description (stored):** "Answered a counterclaim put to them in the counterclaim card by disagreeing and citing a
  run (facet reason: given when they wrote one)." Kind E4.
- **Evidence:** a disagree citing a completed run or an unfinished one (`runPoint`) whose posing's support carries a
  key starting `R-prove:`. Rests on the support, the posing, the cited runs, the answer, and the reason's `rationale`
  if any. Facets: `statement`; `reason: given`; `runs: unfinished` when an unfinished run is cited (as PA4 marks it).
  A companion's item alone (no run of the page) makes no item, as for every run descriptor.
- **Rubric basis:** (3.1A) Exploring, "Identifies basic opposing viewpoints or counterarguments."; Integrating,
  "Identifies different perspectives and potential counterarguments and develops responses to the opposing view.";
  Extending, "Evaluates counterarguments, refuting them when appropriate or considering them when they are reasonable;
  integrates multiple relevant perspectives into a coherent and reasonable argument (recognizing the value in diverse
  viewpoints)."
- **Offer:** `counterclaims` non-empty (the page has a counterable statement; PW1's table) and `runs`.
- **Best guess:** 3.1 at **Exploring** from the item alone (they took up an opposing claim and answered it with
  evidence). With `reason: given`, Integrating ("develops responses to the opposing view") needs the reason's words:
  **needs a model (K4)**. The candidate wording "refuted a counterclaim with evidence" is not used: whether it was
  refuted is a judgement; the item says they disagreed and cited a run. Rule set 2's `notRuled` for 3.1 Analyzing and
  above says "the items do not say which way each statement was answered"; this item does (always a disagree), but
  "explains opposing viewpoints" still needs words, so best guess: **not** Analyzing from the item.
- **Owner:**

## 7. An unfinished run cited (`runPoint`, PA4)

- **No new descriptor proposed.** PA4 already counts a `runPoint` wherever a completed run counts, marked unfinished
  (the owner, 2026-12-08: "2) agree - count and unfinished"; `packages/reporting/src/statements.ts`, facet
  `runs: unfinished`). 6a reads it the same way.
- **Open point for the weighing:** rule set 2 weighs an item resting only on an unfinished run exactly as one resting
  on a completed run. **Best guess:** keep that (the owner said "count"); the facet stays visible to teachers.
- Claim cards cannot cite an unfinished run yet (CL1 merge notes: the run slot offers completed runs only), so 3a, 3b,
  5a and 5c never rest on one today.
- **Owner:**

## Observations for the owner (no proposal)

1. **A claim card's every version re-cites its run.** `cited-a-run-in-the-thinking-box` (rated, 3.2) is made once per
   `thinking` version that cites a completed run, so "Still investigating", "Make this a Claim" and an edit each add one
   more such item for the same run. Rule set 2's 3.2 rules need one item, so no level changes; the item count on the
   dashboard does.
2. **Wildfire and the Lab:** no extractor reads these entries there (the question and the counterclaim card are flood
   only; the Lab has no extractor). The helper is simulation-agnostic and could be called by wildfire's extractor.

## Summary

| Descriptor | Kind | Proposed | Best-guess level from the item alone |
|---|---|---|---|
| `wrote-own-question` | E5 | 1.1 | Exploring (above needs K4) |
| `chose-a-question-to-investigate` | E1 | none (recorded only) | — |
| `wrote-a-sub-question` | E5 | 1.1 | Exploring; Analyzing if unprompted |
| `attached-a-claim-with-evidence` | E4 | 3.2, 2.2 | 3.2 Analyzing; 2.2 Exploring |
| `attached-a-claim-resting-on-two-or-more-pieces` | E4 | 2.1 | Exploring |
| `detached-a-claim` | E6 | 1.3 | Exploring, only with `since` run-completed or evidence-against |
| `made-a-claim-after-investigating` | E6 | 3.2, 1.3 | Analyzing on both |
| `marked-a-claim-still-investigating` | E6 | 1.1 | Exploring |
| `revised-a-claim-after-new-evidence` | E6 | 1.3 | Exploring |
| `disagreed-with-a-counterclaim-citing-a-run` | E4 | 3.1 | Exploring (Integrating needs K4) |

No systems-reasoning (S1–S6) entry is proposed: none of this evidence is about materials, space, time, conditions,
interactions or the whole; it is about questions and claims. Best guess: none. **Owner:**

**Owner, overall (approve all / approve some, by id / change):**
