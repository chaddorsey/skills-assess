# Flood engine and scaffolding: design from the student data (plan 015, unit E1)

**Status: DRAFT for the owner's review, written 2026-12-05 by the orchestrator (Claude Fable 5.2); revised twice the
same day (notes below).** Repository `/Users/chaddorsey/Dropbox/dev/hazbot`, worktree `~/.hazbot-worktrees/claims-map`,
branch `flood-chooser`. Governing plan: `docs/plans/2026-12-05-015-feat-flood-data-informed-scaffolding-plan.md` (unit
E1; its "Owner's …" sections hold the rulings this design rests on, verbatim). Nothing here is built. No product code
changes until the owner has reviewed this document with the offline check (unit E2,
`docs/analysis/flood-data/E2-offline-check.md`) and a build plan is written (unit E3).

**Revised 2026-12-05 after the owner's answers (unit E1c, written by Claude Opus 5.5 for the orchestrator).** The owner
answered 38 open decisions on a review page; they are recorded verbatim in `docs/completion/OWNER-ANSWERS-2026-12-05.md`,
which is the source for every "closed" mark below. **This document was corrected; read its remaining open items with
that in mind.** What changed:

- **Who asks (answer e1, a change).** The owner: "The interface asks -- the robot is a wordless guide and encourager."
  The evidence request is now posed by the page's own interface (the statement card, or whichever surface the stance was
  taken on), never as coming from Hazbot. Hazbot stays wordless: it looks, points, rings and encourages. Sections 2, 5,
  7, 11, 14 and 15 are rewritten for it. The first draft's "Hazbot, not the family, asks it" is kept below as a rejected
  option with the owner's reason.
- **"Why?" everywhere a stance is taken (answer e2, a change).** The owner: "Make sure we're asking \"Why?\" in all
  these cases including the beginning. We want to hear at least something from students about rationale." Wherever a
  student takes or revisits a stance, including the first time and the opening, the interface also asks "Why?" and takes
  a short free reply: never required to continue, never judged, recorded as the student's rationale, feeding the
  attested tier only under section 2's existing rules. New section 5a; sections 5, 6a, 7, 9, 10 and 14 carry it.
- **Sections 6 and 6a revised from the concept map** (`docs/analysis/flood-data/E1b-concept-map.md`) and answers c1 to
  c9 and d1 to d5: seven channels of introduction instead of four (glosses and keys, resource cards and an "about this
  model" note added), a "to start" set per page kind, the opening naming the scenario, map switching on an open page, the
  recurrence strand kept with a data card, a prerequisite layer that never gates reach, and ST-F-032 to be reworded. The
  line between a fact to give and a claim to reason toward (d1 to d5) is new in section 6a.
- **Closed by approval:** e3 (no hand-written policy; a situations table over the menu), e6 (ring and walk), e7 (the
  wordless ladder, for the build plan), e9 (run the offline check on the coding that exists), e10 (the balance of the
  two end metrics and its four guards); l1 to l6 for the Lab model (section 12); f5 and k3 where they touch this design.
- **Still open** (section 15): the narrowing and the budget, the trigger names, ranking "within reach" by position, and
  every piece of student-facing wording (all listed in section 17, all DRAFT).
- The first draft's section 13 asked E2 to check the design; E2 has now run against this revised text. Its results are
  in `docs/analysis/flood-data/E2-offline-check.md`. No rule, threshold or budget here was changed on E2's numbers (that
  is unit E3's and the owner's); where E2 found a misfire that bears on a section, a pointer to it was added.

**Revised 2026-12-05, the same day, after the owner wrote:** "make sure we're taking Amy's framework and the systems
reasoning into account along with the critical thinking -- I think we have both, but our engine may push toward one or
another. And we need to consider where and how students are introduced to the various concepts as they move through an
open-format exploration design." The first draft did push toward one: it treated a one-factor pair as the route to
evidence and a several-settings change as a fault. Sections 2a, 6, 7, 10 and the new section 6a correct that against
`docs/pedagogy/SYSTEMS-REASONING-AND-PLAN-010.md` (Amy Pallant's framework as the owner recorded it, and the owner's
21 rulings of 2026-12-01). What changed is listed at the end of section 2a.

**How to read the strength tags.** Every design choice cites a finding. **measured**: a count from the logs.
**coded**: rests on the answer coding (scheme C1-pilot-2; agreement measured on six questions only; activities 1 and 2
fully coded, activities 3 to 5 samples: see "Coding held part-way" in the plan). **inferred**: reasoning from those.
**ruled**: the owner's decision. The cohort is 308 students who completed Concord's guided flood module with **no
Hazbot and no scaffolding of ours**: the data shows where help is needed and what unaided behaviour looks like; it
cannot show whether any of this works. That needs sessions with the engine on.

**Sources** (all under `docs/analysis/flood-data/` unless a path is given): `A0-profile.md`, `A1-questions-to-claims.md`,
`B0-converter.md`, `B1-replay.md`, `B2-interactions.md`, `B3-claims-map.md`, `B4-lab-model.md`,
`B4b-lab-and-mechanism-answers.md`, `C1-keyed-items.md`, `C1-pilot.md`, `C1-pilot2-agreement.md`,
`C2-response-types.md`, `C3-revisions.md`, `D1-interactions-and-responses.md`, `D2-stalls.md`; on branch `lab-model`,
`docs/completion/016-L0.md`.

---

## 1. What the data says the engine is for

Six findings carry the design.

1. **Students state claims; they almost never say what they saw.** For the claim that rain amount and storm length
   work together (ST-F-008), 102 of the 116 answers from students who had seen the evidence in a run and stated the
   claim did not point to it. Across all coded answers 39% of students ever name the simulation as a source and 14%
   ever compare two conditions in writing; 289 of 308 state at least one claim with nothing behind it. (coded, D1, C2)
2. **Seeing a run does not, unaided, change an answer.** After a run that could not reveal the page's claim, after
   opening no display, or after not running at all, 73% to 91% of students neither ran again nor revised. Real
   revisions are 5% of answers, and the share that improved after new runs (14 of 43) is no higher than after a visit to
   another page (35 of 92). 173 students made the run that bears on an answer only after saving it, and never went
   back. (measured and coded, D2, C3)
3. **Most of what students see is in runs they cut short.** 23% of runs end by themselves; our flood readers read
   only those. Half the abandoned runs were cut after day 4.8 of 14, mostly after the flood had peaked. Read by a
   per-claim "seen enough" rule, 2,453 of 4,586 runs carry evidence against 1,071 as built. (measured, B0, B1)
4. **Many students never run the simulation on a page.** 14% to 51% of students who reached a page started no run
   there; on the one free-choice page (a2p1) about 44% ran or saw nothing. Their answers on the page's own questions are
   correct 20% of the time against 45%. (measured and coded, A0, B2, D2)
5. **Open inquiry works for those who do it.** On a2p1 the 115 students who varied one factor and watched both runs
   assert ST-F-008 86% of the time and answer the follow-up correctly 94% of the time. Interaction types follow the
   page, not the student: nobody is a consistent one-factor experimenter. (coded and measured, D2, B2)
6. **"Within reach" as built is a weak predictor.** Most claims a student produced evidence for on a page were not
   within reach there, because reach is gated on prerequisites students rarely evidenced first; the whole-system claim
   (ST-F-028) is out of reach for almost everyone while most students produce its evidence anyway. (measured, B1, B3)

**What follows.** The engine's job on flood is not mainly to steer students toward runs. It is to (a) notice what a
student has been shown, (b) get their claims in a form it can read, and (c) join the two: ask for the evidence behind a
claim, and bring a claim back when evidence for or against it turns up. That is also what writes a truthful record of
their critical thinking.

## 2. Principles (the owner's rulings; plan 015)

- **Evidence in tiers of certainty, all of it kept** (ruled 2026-12-05): *exposed* (the revealing state was on screen
  during the student's run: our inference), *attended* (they also did something that points at it), *attested* (they
  said so). A claim with attested evidence, a claim with only exposure behind it, and a claim with nothing behind it
  are three different entries.
- **The scaffolding's job includes raising the tier** (ruled): create moments that make "both us and the student more
  sure", by requiring evidence for claims.
- **Runs keep their meaning; seen-enough is separate** (ruled, options 1 and 3): a completed run is one that ended by
  itself. Seen-enough cuts and pauses feed the exposed tier and exist as a fact and a trigger. A cut is never rewritten
  into a run.
- **Our own open-ended environment** (ruled): the module is mined for its goals, claims and paths; the engine must
  identify students' likely and possible claim-testing paths and respond to their evolving pathways and reasoning.
- **The interface asks; Hazbot is a wordless guide and encourager** (ruled 2026-12-05, answer e1: "The interface asks
  -- the robot is a wordless guide and encourager."). Every question put to the student in words (the evidence request,
  "Why?", a brought-back claim) is posed by the page's own interface on the surface where the stance lives. Hazbot looks,
  points, rings and encourages; it never asks in words and is never shown as the source of a question.
- **"Why?" wherever a stance is taken or revisited, including the first time and the opening** (ruled 2026-12-05,
  answer e2: "We want to hear at least something from students about rationale."). The reply is short and free, never
  required to continue, never judged, and recorded as the student's rationale (section 5a).
- **Standing rules:** Hazbot and the family never operate a simulation; no score, no verdict word, no right or wrong
  mark anywhere a student or the record can see; nothing is posed that the owner has not approved in wording; a
  mechanism that no run can show is never put on a sign as something to test (TR-F-05 ruling; saturation is testable
  through the water-table proxy, runoff and the levee-as-bank are stateable only until the Lab model is in).

## 2a. Two end metrics, and the framework that keeps the engine from pushing one

**Closed 2026-12-05 (answer e10, "Approve"):** the balance below and its four guards are approved as written.

The owner ruled on 2026-12-01 (S1) that **both** are end metrics: critical thinking as a crosscutting measure, and
reasoning within a system; "fair tests are definitely not the only metric for students' progress or their critical
thinking". The rulings that bind this design, from `docs/pedagogy/SYSTEMS-REASONING-AND-PLAN-010.md` section 8:

| Ruling | What it requires here |
|---|---|
| S2: evidence is credible when it **fits the kind of claim** (an effect, a condition, an interaction, a mechanism, the whole) | paths are defined by claim kind (section 6), not by "one factor at a time". A run that changes two things is weak evidence for an effect claim and good evidence for an interaction claim; no run is set up correctly or incorrectly in itself |
| S3: fair testing alone stops at Analyzing | the record must show relationships (an effect across conditions, two factors together, a part tied to the phenomenon) and the whole, or the engine will only ever collect Analyzing-level evidence |
| S4: exploration is never negative evidence | no situation in section 7 treats messy runs as a fault; nothing is recorded as a failure to control anything |
| S5: an Earth-systems profile beside the rubric, evidence only | section 10 writes to both lenses: materials, space and time touched; reasoning across conditions, about interactions, over time, from parts to whole; a named limit of the model |
| S7 (plan 007 amendment 18): a set-up pattern by itself never raises a statement about procedure; one may be posed only when the student has plainly signalled a wish to test a claim | changing several settings is recorded and raises nothing by itself (section 7, S3) |
| S8: preconceptions before the first run, as a switch | the opening and the system-view question come first (section 6a) |
| S9: help by consent, noted for a later plan | flagged in section 7; not designed here |

**Amy's framework, point by point, against this design.**

| Her point | Where this design stands |
|---|---|
| The target is reasoning about an Earth system, not procedure; do not slide into a scientific-method checklist | the evidence request asks *what the student saw that bears on their claim*, never whether a comparison was controlled; rival statements are about the phenomenon |
| Parts only make sense within the whole; one variable cannot be reasoned about without its circumstances | every effect claim has a "does it hold when…" continuation (condition) and a route to the whole-system claim; the engine offers these after an effect claim is attested, so the route upward is toward the system, not toward more pairs (section 6) |
| Earth-systems reasoning: causality you cannot fully see, change over time, where in space, what materials | the seen-enough conditions already include time (the flood continuing after the rain; came and went) and place (gauges, banks, upstream and downstream of a levee); materials is permeability and the water table. Section 10 records which of the three each piece of evidence touches |
| Set the phenomenon and context, and surface what students know and want to know, first | the opening (plan 010 C11: know, wonder) and the system-view question (plan 012 G16); section 6a |
| Free exploration before any cookbook steps | the engine makes no move before the student's own first act on a page, except the opening; nothing is blocked; no move names a setting to choose |
| Nudges, not directives; after time, an offer of help, not imposed help | wordless rungs first; cards are questions with no verdict; consent-based help is S9, a later plan, and this design's budget (two moves a visit) is the interim restraint |
| Observations and annotations of what the student attends to, including dynamic capture | the attended tier; saved runs and moments with stance attachments (plan 005) are the closest thing built; richer annotation is units 16 and 17, still unplanned |
| A storyboard pulling background, questions and findings into one narrative | not designed here. The per-claim record (stance history, evidence by tier, links) is the material a storyboard would be built from |
| The AI gathers reasoning; it does not deliver answers | every move is a question, a point, or an approved statement to take a stance on; a mechanism the model cannot show is never asserted to the student. Since answer e2 the interface also asks "Why?" at every stance, so the student's own rationale is gathered, not only the stance (section 5a) |
| Content accuracy | only owner-approved statements are posed; the simulation's code was read for what it can show (rain never adds water to land cells: runoff is not modelled) |
| Measure the evolution of reasoning toward the goals, following the learner; some will not reach the end | stance history and tier changes per claim over time are exactly this; no completion requirement |
| Guardrails: the learning goals, what the simulation can and cannot show, what must be brought in from outside | the claims map; the "state only" claims; section 6a says where outside material enters |

**Where the engine could still push one way, and the guard on each.**

1. *Toward critical-thinking procedure:* the evidence request, used alone, rewards citing a run. Guard: its sequel is
   always a systems move (a condition or the next factor), never another request for more of the same evidence.
2. *Toward what is easy to detect:* pairs of runs and settings are what the facts see best (the trap named in the
   systems document, section 4). Guard: time, place and the whole get their own seen-enough conditions and their own
   moves, so they are as visible to the engine as pairs.
3. *Toward the claims students can test here:* the Flood Explorer cannot show three mechanisms. Guard: the Lab model
   (plan 016), and "what the model cannot show" kept as something a student can meet and name (S5's named limit).
4. *Toward correctness:* coded correctness is in the analysis; nothing in the product holds it. Guard: section 9.

**What changed from the first draft:** path templates are now claim kinds; "confounded" is no longer a position; the
several-settings situation raises nothing by itself; "controlling variables" is not an evidence item; systems moves
and the systems profile were added; section 6a is new.

## 3. Architecture: the wildfire layers, and what flood reuses

| Layer (wildfire: `apps/activity/src/engine/`) | Flood today | This design |
|---|---|---|
| **Facts** | built (plan 011: runs, settings, differences, time course, consulted, thinking) | add seen-enough moments, exposure pieces, attention signals, "visited without running", one meaning of a visit (section 4) |
| **Learner state** | the claims map (plan 012): per-claim state under produced / consulted / stated / predicted | add the tier to every piece; add a per-claim *stance history* (stated, denied, revised) and the *path position* (section 6) |
| **Ladder** | not built | a flood ladder, wordless rungs first (section 8) |
| **Policy** | not built; the menu-driven chooser of plan 014 exists | **no per-claim rule set.** A small fixed set of *situations* (section 7), each mapped to a menu move; the chooser picks among what the situations allow |
| **External** | flood snapshot, menu, triggers and chooser (plan 014) | new triggers and moves; the snapshot gains tiers and path positions |
| Evidence layer (plan 010) | reads flood records | new evidence items for the new moments (section 9) |

Rejected: a hand-written flood policy on the wildfire pattern. Wildfire's rules came from an analysis of how students
go wrong on that simulation; the flood data's dominant situations (section 7) are few, shared across claims, and
detectable from facts plus claim state, so a table of situations over the existing menu covers them without a second
rule language. (inferred from D2: ten situations, five record-only)

**Closed 2026-12-05 (answer e3, "Approve"):** "A situations table over the menu whose rows are about claims and evidence,
applying to any claim, every move an approved statement or a wordless point; not rows like wildfire's. Rows come back
after the offline check." The rows' numbers from the offline check are in `docs/analysis/flood-data/E2-offline-check.md`.

**The interface is a layer of its own (answer e1).** Beside the engine's moves, the page's interface owns three prompts
that follow a student's own stance: the evidence request, "Why?", and the posing of a brought-back claim. The engine
decides *when* a claim is brought back (a situation, section 7) and may ring the surface wordlessly; the words always
come from the surface, not from Hazbot.

## 4. Monitor: what the facts must add

All additions are facts derived from the record, under `apps/activity/src/sims/flooding-model/facts/`. Our own record,
unlike Concord's logs, holds the time course (plan 011 F7), so none of the analysis harness's reconstruction is needed.

1. **Seen-enough moments.** A fact `{claim, condition, run, at (seq, model hour), how: "cut" | "pause" | "natural end"}`,
   one per claim per run at most, when the run's state first meets that claim's condition. The conditions come from
   `reveal-flood.json` and are those B1 section 2 defined and counted, now read from the live time course and outcome:
   **A** past the flood's peak; **B** past the peak and still flooded; **C** flooded after the rain stopped (the rain
   stops at hour 24 + 24 × the storm's days); **D** the flood came and went; **E** past the peak with a gauge above its
   baseline; and for saturation (ST-F-034) the water-table line at the top of the ground at a gauge (measured
   2026-12-05: hour 39 at High, Heavy, Medium on a2p6, no later than the first flooding). For a pair claim the moment
   exists only when both runs of a revealing pair have met it. (measured, B1; ruled)
2. **Exposure pieces.** Each seen-enough moment writes a claim-evidence piece under the claim's *produced* heading
   with `tier: "exposed"`, the condition, and the assistance stamp. A natural end writes the same piece with
   `how: "natural end"`. Today's "produced" pieces become the exposed tier; nothing already built changes meaning.
3. **Attention signals**, attached to an exposure piece when present within the run or before the next run:
   the display that reads the claim opened (`tab-shown`, `map-layer-shown`), the time slider moved after the run, a
   pause while the condition holds. They raise the piece to `tier: "attended"`. For most claims 64% to 97% of exposed
   students show one; for the flood continuing after the rain only 17.5% do. (measured, B1)
4. **Visited without running**, per page visit: no `run-started` between entering and leaving, with whether a
   display was opened or a setting touched. 25% of student-page visits in the data; invisible to run-based triggers.
   (measured, B2)
5. **A run left open**: the student left the page with a run paused or running, and whether it had met any condition.
   1,192 runs in the data, 475 paused past the peak. (measured, B1)
6. **One meaning of a visit.** Facts carry run state across a leave-and-return; the flood triggers reset it. They
   disagree on about 3% of runs (125 student-pages). The build must make both use the facts' rule. (measured, B0, B1)
7. **Lab water model state** (when plan 016 is approved): its state is readable without a patch
   (`docs/completion/016-L0.md`), so the same kind of moment exists there: banks saturated; river at bank height;
   standing water on pavement against water underground on the farm side. The model never ends by itself, so its
   moments come from state only.

## 5. Elicit: getting claims in a form the engine can read

The engine cannot read free text (plan 010 K4: no model until the owner sets terms; and plan 012 ruled cue words are
never matched). So every claim the engine reasons about must arrive through a closed form. Four exist; two are new,
and both belong to the stance surface, not to Hazbot (answer e1). The second new one, "Why?", gathers free text the
engine records but does not read (section 5a).

| Form | Exists | What it gives | When to use it (from the data) |
|---|---|---|---|
| **System-view question** at the start (plan 012 G16; wording approved 2026-12-05) | built with recorded readers only | several claims from one answer, *stated before any run* | once, on entering open exploration. With a real reader (waits on K4) it places the student on paths before they act; until then it is recorded and unread |
| **Statement card**: Agree / Disagree / Wonder, Agree and Disagree citing runs (plan 007; flood card plan 011; poseable by the chooser, plan 014) | built | a stance on one approved statement, with the cited runs: *attested* evidence when a run is cited | at a seen-enough moment for a claim the student has not stated (situation S7: 31% of exposed units never state the claim) |
| **"Can't test: this statement is an opinion"** (plan 012 G15; offered on ST-F-024 only among flood statements) | built | discrimination of testable from untestable | where a triad holds an opinion sign |
| **Thinking box and saved versions** (plan 011 F8) | built | free text with versions: recorded, not read | always available; its saves are a trigger |
| **Evidence request** ("Which run shows that?", wording DRAFT, section 17) | **new**, part of the stance surface | links a stance the student already gave to a run or a saved moment they pick, or records that they could not | after every Agree or Disagree: when a stated claim meets a prior exposure (the 102-of-116 cell), and when a claim is stated with nothing behind it (S8, 289 of 308 students) |
| **"Why?"** (wording DRAFT, section 17) | **new**, part of every stance surface | a short free reply recorded as the student's rationale for that stance; unread by the engine (section 5a) | at every stance taken or revisited, including the first and the opening (answer e2) |

**The evidence request (new; posed by the interface, answer e1).** After a student takes an Agree or Disagree stance
on a statement (a card answer, or a claim the system-view reader returned once a reader exists), the surface on which
the stance was taken asks, in its own words, which of their runs shows it, offering the student's own runs on this page
as choices (the run chips the card already uses for citing) plus "none of these" and "I haven't seen it yet". It is not
spoken or shown as coming from Hazbot; Hazbot may look at, point to or ring the run list or a run chip, and encourage,
without words. Outcomes, all recorded with no verdict: picks a run that holds the exposure → the piece becomes
**attested** and is linked to the stance; picks a run that does not → recorded as a mismatch between cited and exposed
(the engine then knows the exposure was probably not what they meant); "haven't seen it yet" → the claim moves to
*stated, nothing behind it* and the path position says what run would test it. This is the single move the data argues
for most strongly. (coded, D1; ruled principle; **who asks: closed 2026-12-05, answer e1**)

*Rejected (by the owner, answer e1):* the first draft had **Hazbot** pose the evidence request ("The robot asks, not the
family"). The owner chose "Change", with the note "The interface asks -- the robot is a wordless guide and encourager."
Reason, as the orchestrator reads it: a question in words from the robot makes the robot a questioner and checker;
the owner wants it to guide and encourage without words. *Also rejected (first draft, unchanged):* the **family** asks
it; the siblings stay a source of claims, never of checks (section 11).

**Bringing a claim back (new behaviour; posed by the interface, with "Why?").** The engine keeps, per claim, the
student's latest stance and when it was given. When a later seen-enough moment for that claim occurs, the stance is
raised again beside the run, by the stance surface (the card showing the student's earlier stance beside the new run;
wording DRAFT, first draft: "You said this earlier. Does this run agree?"), followed by "Why?" (answer e2: "The revisit
move stands, with 'Why?' added", the orchestrator's reading recorded in `docs/completion/OWNER-ANSWERS-2026-12-05.md`).
Hazbot may ring the card. (situation S9b: 173 students tested only after answering and never returned; S9: 7 were
contradicted by their own later run and never revised). The reply is a new stance entry linked to the earlier one: a
revision the record can read. (measured and coded, D2, C3; **closed 2026-12-05 with the change, answer e2**)

## 5a. "Why?": the student's rationale at every stance (answer e2)

**Where it is asked.** Wherever a student takes or revisits a stance: a statement card's Agree, Disagree or Wonder; the
"Can't test: this statement is an opinion" answer; an evidence request's reply; a brought-back claim; the system-view
question; and the opening (know and wonder), which the owner named: "including the beginning". The first stance on a
claim is asked "Why?" as well as later ones.

**How.** The same surface asks, right after the stance is recorded, with a short free-text reply box. The reply is:

- **never required to continue**: the student can go on without writing; skipping is recorded as no reply, not as a
  refusal;
- **never judged**: no verdict, no mark, no correction, from the interface, Hazbot or the family;
- **recorded as the student's rationale**, attached to that stance entry (its time, its form, its assistance stamp:
  `prompted` by the interface);
- **read by nobody in the product now.** The engine reads no free text (plan 010 K4: no model until the owner sets
  terms; plan 012: cue words are never matched; plan 017, the model behind Hazbot, is on hold by the owner). So a reply
  changes no tier and raises no trigger today.

**How it bears on the evidence tiers.** Only under section 2's existing rules: *attested* means the student said so
(cited the run for a claim, saved it, answered about it in words that match). A run picked in the evidence request is
what attests a claim in the product. A "Why?" reply is kept as rationale; if a reader of free text is approved later,
a reply that names what a run showed would count as "answered about it in words that match", under the rule as it
stands, and nothing new is added to the tiers for it. (ruled principle; the reading of "under the existing rules" is
the orchestrator's, to be checked at the owner's next review)

**What the data says about it** (from E2, `docs/analysis/flood-data/E2-offline-check.md` section E2.6, on the coded
answers as stand-ins): about half the coded answers on fully coded questions already carried some reason (support or a
mechanism) unprompted; a card stance carries none, so on cards "Why?" is the only rationale the record will hold.

**Rejected:** asking "Why?" only when the stance changes (the first draft's revisit alone); the owner asked for it "in
all these cases including the beginning". Requiring a reply before going on; rejected because the owner's "at least
something" asks to hear from students, and a required box would turn the rationale into a gate (inferred; for the
owner to correct).

## 6. Claim-testing paths

For each claim, the route by which a student comes to test it, and where a given student is on it now.

**Paths by kind of claim** (ruling S2: evidence must fit the claim). Each flood claim is of one kind; the kind says
what testing it takes and where it leads.

| Kind | Claims (examples) | Evidence that bears on it | Seen-enough | Where it leads (the systems route) |
|---|---|---|---|---|
| **An effect** | ST-F-001 (heavy rain floods the town), ST-F-019 (a levee keeps water off the land behind it) | runs that differ in that factor; or one run where the page fixes the rest | A or B | to its condition: "does that hold when the storm is short, or the water table low?" |
| **A condition** | ST-F-011 (a high water table lets a smaller storm flood) | the same change tried under two or more circumstances | both circumstances seen | to the interaction it is part of |
| **An interaction** | ST-F-008 (rain amount and storm length work together), ST-F-023 (protecting one bank can push water to the other) | several runs varying both factors, or both places read in one run. A run that changes two settings **is** evidence here | the runs between them cover both factors | to the whole |
| **A mechanism** | ST-F-034 (saturation), ST-F-035 (runoff), ST-F-036 (a levee raises the bank) | a run plus what was seen during it, over time: the water-table line for saturation; the Lab model for runoff | state reached and attended | back to the effect it explains |
| **Change over time** | ST-F-009, ST-F-032 (the flood continues after the rain stops) | one run watched past the rain's end, on the graph or gauge | C or D | to mechanism (why it lingers) and to consequence. ST-F-032's approved wording names an upstream mechanism the Flood Explorer does not have; it is to be reworded to the observation alone, with the reason raised separately as its own claim (answer c9, "Reword (orchestrator drafts, owner approves)"; draft owed, section 17) |
| **Across maps or periods** | ST-F-014, ST-F-015, ST-F-027 (developed or future land floods more) | the student's own runs on two maps, now that an open page may let the student switch between the three maps (answer c6, "Yes"); else the student's run against a picture the page gives | **both arms exposed** (answer f5, approved: "Evidence for time-period claims says which arm it is; a claim needs both arms"); one arm alone is a P2 position, not exposure | to runoff (mechanism, via the Lab model) and to risk |
| **The whole** | ST-F-028 (rain, the shape of the land, the ground and the water table decide the flood together) | runs across the system, brought together by the student | no single moment: it is attested by linking evidence already held under its parts | this is the top of the route. The four factor names are given as labels for what is on the page, never with the claim that they decide the flood together (answer d3) |
| **Risk and consequence; recurrence** | ST-F-013, ST-F-033, ST-F-037 to 039, ST-F-041 | partly the map (who and what is where), partly outside the model: for recurrence, a small real-data card (answers c7, d5) | a road or place under water beside dry places; none for recurrence (no run can test it) | outside material (section 6a). Recurrence is kept as claims the family raises, never posed as testable by a run (answer c7, "Keep as recommended") |

Two consequences. First, **one-factor comparison is one tool among several**, fitted to effect and condition claims;
it is never the goal and never asked for by name. Second, for the across-periods kind a piece of evidence says which
arm it is, and one run is not evidence for every period claim at once: B3's proposal 2, **closed 2026-12-05 by answer
f5 ("Approve")**. (ruled S2, S3; measured B3)

**Positions on a path.** Derived from facts and claim state, per claim, recomputed at every trigger:

| Position | Facts | Typical in the data | Move the menu should offer |
|---|---|---|---|
| P0 not started | no run on a page that can reveal the claim | 25% of visits no run at all | offer a first run: point at Start (wordless); if a stance exists, the evidence request's "I haven't seen it yet" already names the run |
| P1 ran, saw nothing | a run cut before any condition | 17% of visits (188 students) | at the cut or pause: point at the time slider or the graph; "let it run past the rain" only as a statement the student can agree with |
| P2 part of the evidence seen | one arm, one circumstance or one factor exposed, where the claim's kind needs more | 18% of visits | a phenomenon question that opens the rest, posed as a statement to take a stance on ("A shorter storm would flood the town too."); only for a claim the student has taken a stance on or wondered about (S7) |
| P3 several factors moved together | runs that differ in several settings | 16% of visits (209 students; less on pages that prescribe it) | **nothing by itself** (ruling S7; exploration is never a fault, S4). These runs are exposure for interaction claims. If the student then takes a stance on a single-factor effect claim, the evidence request follows as for any stance; a statement about how to compare is posed only if they have signalled a wish to test (plan 007 amendment 18) |
| P4 exposed | the reveal condition met (all arms) | 2,453 runs under L3 | pose the statement card at the moment if no stance (S7); if a stance exists, the card brings it back (S9b), followed by the interface's evidence request and "Why?" |
| P5 attended | P4 plus an attention signal | most P4 | as P4 |
| P6 attested | a stance linked to evidence that fits the claim's kind | rare unaided (14 of 116 for ST-F-008) | the systems continuation for that kind (the last column of the kinds table in section 6): a condition, the interaction, the mechanism, or the whole. Never a request for more of the same |
| Stated, nothing behind it | a stance with no exposure piece | 289 of 308 students at least once | the interface's evidence request ("I haven't seen it yet" names the run that would test it) and "Why?"; then the path from P0 |

**Routes between claims.** `dependencies-flood.json` stays the map of which claim leads to which.

- **Closed 2026-12-05 (answer c8, "Approve"):** the concept map's 59 missing concepts are added as a *prerequisite
  layer* of prerequisite and display-reading ideas linked to claims (`E1b-concept-map.md` Part 5, P1: nodes
  `K-F-PRE-<name>`, edges `needs-idea` and `needs-reading`), and these **never gate "within reach"**: they rank and they
  trigger their channel (section 6a), never block. The same answer removes three existing gates (`E1b-concept-map.md`
  P4): ST-F-011 requiring ST-F-008 (becomes order-only, with the water-table and Starting Water Level readings as
  non-gating `needs-*` edges); ST-F-028 requiring `EXP-F-met-flood-diamond` (no channel can create that experience);
  ST-F-027 requiring `EXP-F-changed-one-setting` (replaced by `needs-reading` of the period maps). These are store
  changes for the build plan, made through `docs/pedagogy/store/authored/` and the generators; none is applied here.
- **Still open:** (a) whether reach accepts *stated* evidence as meeting a prerequisite route, not only produced
  evidence (B3); (b) the three edges B3 found the module's order contradicts, to become order-only (B3, A1); (c) whether
  "within reach" ranks claims by the student's position (P2 to P4 first: one step from evidence) rather than gating.
  (measured, B1, B3; inferred). E2 adds a finding here: plan 014's chooser holds every pick to "within reach", and
  "within reach" excludes a claim already evidenced, so the moves this design makes at a seen-enough moment (pose the
  card, point at the display, bring a stance back) are about claims the chooser as built refuses
  (`E2-offline-check.md` section E2.4). The build plan has to settle how picks about evidenced claims are checked.

**Placing a student who arrives with claims.** The system-view answer, once a reader exists, gives stances before any
run: each becomes "stated, nothing behind it" and its path starts at P0 with a concrete testing run. Until a reader
exists, the first statement card does the same job for one claim.

## 6a. Where and how concepts are introduced in an open-format design

*Revised 2026-12-05 from the concept map (`docs/analysis/flood-data/E1b-concept-map.md`, unit E1b, with its
machine-readable form `tools/flood-data/concept-map.json`) and the owner's answers c1 to c9 and d1 to d5
(`docs/completion/OWNER-ANSWERS-2026-12-05.md`). The first draft's version had four channels and left the concept map
"not done"; both are superseded below.*

The module introduces each idea on a page, in a fixed order, often away from the simulation: A1 found six of our
claims first asked for on pages with no Flood Explorer (the water table with the Lab model; developed land after a
reading; levees and a levee case study after readings; the flood after the rain from a video), and recurrence only
in readings. An open environment has no such pages. If nothing replaces them, a student can only meet the ideas the
simulation happens to show, which is the same narrowing section 2a warns about. The concept map found what the
simulations cannot supply (E1b, Summary): the Flood Explorer shows water, never loss; never says what its Starting
Water Level, storm lengths, cross-section lines or three maps *are*; and has no upstream inflow, no rain on land, no
currents, no failing levees and no recurrence. Of its 119 concept nodes, 27 are critical and come from no simulation
(class O-critical), 28 come from a simulation only with an outside idea (S+), and 20 are how to read a display or
control (R). So introduction is designed, with **seven channels**:

| Channel | What it introduces | When, in open exploration | Status |
|---|---|---|---|
| **The opening** (plan 010 C11; ruling S8) | the phenomenon and its context: **it names the river town and the coming storm**, then asks what the student knows and wonders, each followed by "Why?" (answer e2) | once, before the first run, as a switch | built behind a switch, flood on a1p7 (`packages/contracts/src/opening.ts`); the flood wording there is the owner's own (E1b P2.4 corrects the first draft's "flood's to review"). **Naming the scenario: closed, answer c5 "Approve"**; the scenario caption is new wording (section 17) |
| **The system-view question** (plan 012 G16) | nothing new: it asks how the student thinks the causes connect, and so tells the engine which concepts they already hold | once, at the start of open exploration, followed by "Why?" | wording approved 2026-12-04; recorded with no reader; no page asks it yet (`opening.ts`); a real reader waits on K4 |
| **The family's signs and triads** (plans 008, 012 G13) | a concept as a *claim someone holds*: siblings state ideas, including rival ones, and the student takes a side. This is how a concept the student has not raised enters without anyone telling them it is true; it is also how risk, vulnerability (as a sibling's value) and recurrence are raised | when the student's path reaches the claim (below), or when they have stalled with nothing in reach | signs and 17 triads built; none chooses when |
| **Wordless point** ("what to look at") | the *place* of a fact: the peak, the rain's end on the clock, the cross-section line, downstream | the first time a run passes a time or place condition unattended | the affordance tours exist (tabs and controls, not places) |
| **Glosses and keys at the control or display** (new) | the meaning of a control or display at the moment it first matters: Starting Water Level, storm lengths in days, Extreme, the cross-section's parts, Flood Stage, River Stage, each gauge's place, acres, the permeability key, Topographic, levee, Route 8, the map titles with place and year | first use of the control or display, once; wordless where a picture suffices | not built. **Closed, answer c1 "Approve"**; wording drafted for the owner (section 17) |
| **Openable resource cards** (new) | outside facts no model shows, from the module's own pictures and short texts: the water-table diagram, the levee photos, the Flood Diamond's four names, the warming graph, impact photos, a recurrence data card | **brought up by the family** when the student's path reaches the idea; never by Hazbot as a correction | not built. **Closed, answer c3 "Approve the form"**; the content is decided card by card with the owner, licences checked (E1b P3) |
| **An "about this model" note** (new) | what the model leaves out (no damage, no breach, no rain on land, no upstream inflow, no recurrence): the named limit of ruling S5 and ST-F-025 | the student can open it; the family can point to it, for example after a stance on a claim the model cannot show | not built. **Closed, answer c4 "Approve"**; text drafted for the owner (section 17) |
| **A second model for mechanisms** (plan 016) | why: saturation and runoff, where they can be seen | when an effect is attested and its mechanism is not, or on a Wonder | L0 done; the open decisions answered by l1 to l6 (section 12) |

*Rejected:* leaving outside material out of the open environment entirely (the first draft's open question): the owner
approved the resource-card form (c3), because the concept map found four strands with no channel at all (E1b Part 4:
recurrence; risk vocabulary and harm; the climate link; direction and upstream water). Outside material as long
readings or videos inside the page was not proposed and stays out: the cards are small, the module's own, and brought
up just in time.

**The "to start" set (closed, answer c2 "Approve").** Only what a first meaningful run needs is given before it;
everything else arrives just in time (E1b Part 4, "Ordering for open exploration"). Nothing on a "to start" list is a
claim.

| Page kind | To start | Just in time (trigger) |
|---|---|---|
| Free storm choice (a2p1-like) | the scenario (opening); what the two rain controls are, including that storm lengths are days (gloss); that the graph shows flooded land over time (wordless point) | reading the peak and the duration (first seen-enough with no attention signal); when the rain stopped (first rain-end moment watched: point at the clock's sun); the Flood Diamond's names (two factors with evidence); upstream water (only on a Wonder, as a resource card) |
| Water level (a2p6-like) | that Starting Water Level sets how wet the ground starts (gloss); that there are three gauges at three kinds of place (tab names) | the cross-section key and the word "water table" (first gauge tab); the flood-stage line (first gauge tab); saturation and the Lab model (an effect attested, or a Wonder) |
| Land-use periods | which place and year this map is, and that the maps are one place at three times (map title); the permeability key visible | "permeability" glossed (first layer opened); duration as a measure (first comparison); runoff in the Lab model (a Wonder or an attested effect); the other period (now by switching maps, answer c6) |
| Levee design | what a levee is (photo and gloss: "a raised bank"); how the tool places segments and its limit (tour); what the labelled places are (hover) | which way is downstream (first levee placed); vulnerability, as a sibling's value (a choice between places); the cross-section wall (gauge opened with levees); levees never fail here ("about this model", on request) |

The data says starting without these is costly: students who started no run answered the page's own questions
correctly 20% of the time against 45% (D2, fully coded), and 25% of student-page visits saw neither a run nor a display
(B2); whether a gloss changes that cannot be known from unaided data.

**Switching maps on an open page (closed, answer c6 "Yes").** An open page may let the student switch between the three
maps (past, present, future). This makes the across-period claims (ST-F-014, ST-F-015, ST-F-027) testable within one
student's own runs, with each piece of evidence saying which arm it is (answer f5). On the Lab model beside it, switching
is not allowed while the visible model runs (answer l2, section 12).

**The line between a fact to give and a claim to reason toward (closed, answers d1 to d5).** "The AI does not deliver
answers" applies to claims, not facts: a definition, a display's key, what a levee or an acre is, what a control sets,
what the model leaves out may be given at the moment they matter; a relation between causes and the flood is never
given. The five items on the line, each split as the owner answered:

| Idea | Answer | What is given | What stays a claim |
|---|---|---|---|
| Hazard, impact, risk (d1) | Split | the three words, with a picture each | how they combine (ST-F-013, against the rivals ST-F-012 and ST-F-016), raised by the family as a claim |
| Floodplain (d2) | Split | the word, only after the student has seen flooding there, as a name for what they saw | that the low flat land by the river floods (ST-F-001) |
| The four factor names, the "Flood Diamond" (d3) | Split | the names as labels for what is on the page | that they decide the flood together (ST-F-028): never said |
| Impermeable surfaces (d4) | Split | "permeability" as the word for the map key | what pavement does to the water (ST-F-035): left to the Lab model |
| Recurrence interval (d5) | Split, as recommended | (the recommendation for d5 was: a claim) | the claim itself; siblings hold the two readings (ST-F-037 against ST-F-038); a real-data card is the evidence |

**The recurrence strand (closed, answer c7 "Keep as recommended").** Kept as claims the family raises (ST-F-037,
ST-F-038, ST-F-039, ST-F-041), with a small real-data card as the evidence; never posed as testable by a run, since no
model here shows recurrence. *Rejected:* dropping the strand because nothing can test it (the concept map's question
4); the owner kept it.

**The prerequisite layer (closed, answer c8 "Approve").** The 59 missing concepts enter the store as prerequisite and
display-reading ideas linked to claims, never gating "within reach" (section 6, routes). Their use in this design is as
**triggers for their channel**: the first use of a display or control brings its gloss or key; a stance on a claim
that needs an outside idea lets the family offer the resource card. Nothing in the record can show that a student
holds a reading (the map has no event; the graph is open on load), so a gate on them would be permanent.

**ST-F-032 (answer c9, "Reword (orchestrator drafts, owner approves)").** Its approved wording gives an upstream
"because" the Flood Explorer does not model (the flood persists in the model because the ground stays saturated while
water stands; code reading, A2c). It is to be reworded to the observation alone (the flood goes on after the rain
stops), and the reason raised separately as a claim. The draft is owed to the owner (section 17); the approved wording
stays in force, unchanged, until the owner approves the new one.

**The rule for when a concept enters: just in time, from the student's own path.** A concept is introduced when the
student is one step from being able to use it, never in a fixed order:

- *First use → its key:* the first time a control or display is used, its gloss or key appears once (wordless where a
  picture suffices).
- *Effect → condition:* once an effect claim is attested (P6), a sibling's sign carries its condition
  ("Even a smaller storm can flood the land when the water table starts high").
- *Condition → interaction → the whole:* once two factors each have evidence, the family disputes how they combine,
  the four factor names become available as a resource card (labels only, d3), and the whole-system statement becomes
  available. The data says this route is plausible: most students produce the parts' evidence without ever being asked
  for the whole (B1, B3).
- *Effect → mechanism:* once an effect is attested and the student wonders (the Wonder answer, or a stance with "I
  haven't seen it yet" on the mechanism), the route to the Lab model opens.
- *A stance that needs an outside idea → the family offers the resource card;* never Hazbot, never as a correction.
- *Time and place:* the first time a run meets a time or place condition unattended (the flood continuing after the
  rain: 17.5% attended), a wordless point at the display introduces the *thing to look at* before any claim about it.
- *From the opening:* an idea the student wrote in "know" or "wonder", once readable, is treated as a stance or a
  wish to test, which is the one case where a how-to-compare statement may be posed (amendment 18). Its "Why?" reply
  is recorded and, like every reply, unread for now (section 5a).

**What the engine must not do:** introduce a concept by asserting it; introduce the next concept because a clock ran
out; hold a concept back until a prerequisite is evidenced by runs (today's reach rule does this and keeps the
whole-system claim from almost everyone: section 6, routes); or use a gloss, a card or the "about this model" note to
correct a stance.

## 7. Respond: situations, triggers, moves

**Situations.** The engine recognises ten (D2), each a rule over facts and claim state. Base rates are unaided
students; E2 re-measures every one with the proposed thresholds before any build.

| # | Situation | Students (of 306 to 308) | Needs a read claim | Trigger | Move |
|---|---|---|---|---|---|
| S8 | claim stated, nothing behind it | 289 | yes | a stance is given | the interface's evidence request and "Why?" (not an engine move: answer e1) |
| S2 | runs whose evidence does not yet fit a claim the student holds | 270 (for any claim on the page) | yes, after narrowing | run cut or ended with no condition met for the claim the student last took a stance on | a phenomenon statement that opens the missing part (section 6, P2) |
| S4 | no display consulted | 225 | no | seen-enough moment with no attention signal | point at the display that reads the claim (wordless: rung 1 to 3) |
| S3 | several settings moved together | 209 | no | (recorded as a fact; no trigger) | none (S7, S4). Counted as exposure toward interaction claims |
| S1 | ran, no outcome seen | 188 | no | run cut before any condition; or page left with a run open | point at the time slider or graph |
| S9b | the revealing run came after the stance | 173 | yes | seen-enough moment for a claim with an earlier stance | bring the claim back: the engine decides, the stance surface poses it with "Why?"; Hazbot may ring it |
| S5 | answered without running | 168 | yes | a stance or a thinking save on a page with no run | the interface's evidence request ("I haven't seen it yet" leads to the run) and "Why?" |
| S7 | exposed claim never stated | 87 | yes | seen-enough moment, no stance on that claim | pose the statement card |
| S6 | several moved together, then a single-factor stance | rare (fewer than 5) | yes | stance after P3 | the interface's evidence request and "Why?", as for any stance; the student's own runs then show whether they bear on it |
| S9 | contradicted by own later run | 7 | yes | seen-enough moment that disagrees with the stance | bring the claim back, as S9b |

S2 and S8 are near-universal, so as written they would fire for everyone: each is narrowed to **the claim the student
has most recently taken a stance on, else the claim nearest to evidence (position P2 to P4)**, and to once per claim
per page visit. (measured, D2; inferred narrowing, for E2 to test)

**New triggers** (added to `FLOOD_PROPOSAL_TRIGGERS`, which today holds run-started, run-ended, setting-changed,
graph-shown, tab-shown, map-layer-shown, levee-added, thinking-saved):
- `seen-enough` with the claim and condition (ruled). Whether `run-ended` stays a separate trigger: yes; a natural
  end fires `run-ended` and, if a condition is met, `seen-enough` with `how: "natural end"`. The chooser acts on
  `seen-enough`; `run-ended` remains for moves that are about the run as a whole.
- `run-cut` (Restart or Reload while a run was open), carrying whether any condition had been met.
- `paused-past-peak`: a pause while a condition holds. The data's cleanest moment to ask what the run showed: the
  state is on screen and the student has stopped (475 open runs were paused past the peak). (measured, B1)
- `stance-given` (a card answer, an evidence-request reply, a system-view reading).
- `page-entered` and `page-left` with the visit's facts, so "visited without running" and "left a run open" can be
  acted on at the next entry.
- `returned` (a second visit to a page): the moment to bring back an unanswered evidence request.

**New moves and prompts** (revised for answer e1). Two kinds, kept apart:

- *Engine moves* (menu items the chooser picks, each recorded as a `support` with its intent, like plan 014's posing):
  `revisit-stance` (bring a claim back; the card poses it), `suggest-comparison` (a rival statement naming the second
  run), `offer-first-run` (wordless: point at Start), plus the existing `attend:*`, `tour:affordance`,
  `pose:flood-card`. Hazbot's part in any of them is wordless: look, point, ring, encourage.
- *Interface prompts* (part of the stance surface, following the student's own act, never Hazbot's): `ask-evidence`
  (the evidence request, after an Agree or Disagree) and `ask-why` ("Why?", after every stance, section 5a), each
  recorded as a `support` with presenter `activity` so the reply is stamped `prompted`.
- *Rejected (answer e1):* `ask-evidence` as a Hazbot move (the first draft). Whether the interface prompts count against
  the engine's budget below is **open** (section 15): they follow the student's own act rather than interrupt, but they
  add to what the student is asked. E2 reports them apart from the engine's moves (`E2-offline-check.md` E2.6).

**How Hazbot indicates a control (closed 2026-12-05, answer e6 "Approve").** Carried from plan 014's review gate (the
owner: "let's revisit the ring and walk over"). Plan 014's picture showed pointing from home with no ring does not say
which control is meant. Approved: "A ring on every pointing move, and a walk to the control where a clear standing spot
exists; point from home with the ring otherwise." On flood every pointing move rings the control (`pulse`) for its
duration; Hazbot walks over for map and bar controls where a clear standing spot exists (plan 012 FP: above the bar).
E2 cannot test this; the build plan shows it in pictures. *Rejected:* pointing from home with no ring (plan 014's
pictures: it does not say which control is meant).

**Budget.** Sessions are short: median active time on a page is 1 to 4 minutes, median 1 to 5 runs. Proposal: at most
two engine-initiated moves per page visit, at most one of them a card, never a card while a run is in progress, and a
quiet interval of 20 s after any student act. Wildfire's thresholds would almost never fire here. (measured, A0;
inferred numbers, for E2). **Open** (section 15): the owner took the budget and the narrowing off the review page "as
settled by the offline check first"; E2's numbers are in `E2-offline-check.md` sections E2.2 and E2.3, including that
first-come-first-served lets almost no brought-back claim through, and a priority order that does.

## 8. The ladder on flood

A ladder decides how strongly to help with one target: start gentle, step up if the student does not take it up,
start lower next time. Plan 014's analysis found the wildfire ladder can run with the chooser supplying the target;
on flood only rungs 1 to 3 (look, point, ring) are possible without new words. Proposal: build those three for the
nine flood affordances, with uptake read from the approved affordance table, so that an act after help is stamped
`cued` and flood evidence can tell helped from unaided. Rungs with words are the moves of section 7, each needing the
owner's wording. Base rates for "took up the help" come from the unaided rates here: for example a display is opened
after a run by 11% to 54% of students depending on the page, so uptake within a window must be judged against the
page's own unaided rate. (measured, A0; inferred)

**Closed 2026-12-05 (answer e7, "Approve (for the build plan)"):** "A wordless flood ladder (look, point, ring) that
steps up and fades and stamps what follows help as cued. Rungs with words wait for wording." It goes into the build
plan (unit E3) as proposed; it fits answer e1, since every rung is wordless. Rungs with words stay unbuilt until the
owner approves their wording (section 17).

## 9. What the engine may conclude about a student's model

Never a score, a level, or right and wrong. Per claim the state holds:

- **stance history**: each stance (agree, disagree, wonder, opinion) with its time, the form it came through, and its
  assistance stamp; a later stance on the same claim is a revision, linked to what happened in between (the run that
  prompted `revisit-stance`, or nothing);
- **evidence by tier**: exposed, attended, attested pieces, each with its condition and run;
- **the join**: attested (a stance linked to a run that holds the exposure); stated with only exposure behind it;
  stated with nothing behind it; exposed and not stated; and *cited does not match exposed*;
- **rationale** (answer e2): the student's "Why?" reply to each stance, kept with the stance, unread and unjudged
  (section 5a); a skipped reply is recorded as none;
- **rival ideas shown**: a stance agreeing with a statement the store marks as a rival (for example ST-F-016,
  risk judged by who is there alone: 61% of answers on one activity-4 question, 8% to 10% on three others, while 42% of
  one sample judged risk by flood size alone; coded, C2), recorded as the stance it is, with no label of error.

What the engine does with it: choose the next move (section 7), and write the record. What it does not do: infer
understanding from a stated claim (the commonest case in the data is a claim with nothing behind it), or infer
anything from a single exposure the student did not attend to.

## 10. The running record of critical thinking

Plan 010's evidence layer reads the record into evidence items against the rubric in
`docs/pedagogy/store/authored/ct-rubric.json` and `ct-evidence.json`. This design adds moments that are themselves
evidence, each a new item kind for plan 010's extractors, unscored like the rest:

| Student act | What it is evidence of | Tier or stamp |
|---|---|---|
| picks a run in an evidence request that holds the exposure | grounding a claim in one's own observation | attested; assistance `prompted` (the request) |
| says "I haven't seen it yet", then makes the testing run | recognising a claim as untested and testing it | the run stamped `cued` by the request |
| revises a stance when a claim is brought back beside a run | revising in the light of evidence | linked stance pair |
| keeps a stance when the run agrees | confirming with evidence | attested |
| tries the same change under a second circumstance | reasoning across conditions (systems profile); evidence relevant to a conclusion (rubric: Analyzing, and Integrating when the relationship is stated) | unaided or `cued` |
| moves two factors and states how they work together | reasoning about an interaction (systems profile; rubric: Integrating) | unaided or `cued` |
| links evidence under several parts to the whole-system claim | reasoning from parts to the whole (systems profile; rubric: Extending) | attested by the links |
| reads the time course or a second place, and says so | reasoning over time, or in space (systems profile) | attended, or attested |
| meets a claim the model cannot show and says so ("I haven't seen it yet" with no run that could show it; the opinion answer) | a named limit of the model (systems profile; rubric: Extending) | recorded with the claim's kind |
| chooses "Can't test: this statement is an opinion" on an opinion statement, or on a testable one | telling testable claims from opinions | recorded with the statement's kind, no verdict (ruling 10) |
| cites a run that does not hold the exposure | (recorded as a mismatch; no inference) | - |
| writes a "Why?" reply to a stance (answer e2) | giving a reason for one's claim (recorded only; the engine reads no free text, so it is neither scored nor tiered now; plan 010's teacher view may show it) | `prompted` by the interface; no tier |
| skips the "Why?" reply | nothing (never negative, ruling S4) | not an item |

Every item is written to both lenses where it bears on both: the critical-thinking rubric (levels are plan 010's to
assign; a fair pair alone stops at Analyzing, ruling S3) and the Earth-systems profile (evidence only, no levels,
ruling S5), with which of materials, space and time it touches. No item is negative: a run that fits no claim is
simply not an item (ruling S4). Unaided versus helped is kept on every item, because the data's only base rates are
unaided ones.

## 11. The family

The seventeen flood triads (plan 012 G13) set siblings' signs against each other on a claim. From the data:

- A triad is the natural form of `suggest-comparison` and the rival moves: at P2 (one arm seen) or P3 (confounded),
  the siblings hold the two readings and the student's next run settles it. (inferred from D2 S2, S3)
- B3: triads that assume "compared two runs" or "placed levees and ran" rarely fit on early pages; either a triad's
  pages start where the experience is common, or the missing experience becomes the thing the triad prompts. Proposal
  for the owner, not applied. (measured, B3)
- Signs carry only testable statements (ruled). With the water-table proxy, a saturation triad becomes possible;
  runoff and the levee-as-bank wait for the Lab model (plan 016) or stay stateable only.
- Siblings never ask the evidence request or "Why?": the interface does (answer e1, "The interface asks -- the robot is
  a wordless guide and encourager"), so the family remains a source of claims, not of checks. *Changed 2026-12-05:* the
  first draft gave the evidence request to Hazbot; the owner moved it to the interface.
- New roles from the concept map and the answers: the family **brings up resource cards** when the student's path
  reaches an outside idea (answer c3), may **point to the "about this model" note** (c4), raises **risk** as a claim with
  its rivals (d1: ST-F-013 against ST-F-012 and ST-F-016), raises **vulnerability** as a sibling's value (E1b; near
  TR-F-10's PROP-F-O2), and raises the **recurrence** claims with a real-data card as evidence (c7, d5: ST-F-037 against
  ST-F-038). Recurrence is raised as claims someone holds, never as something to test by a run, which keeps the
  ruling that a sign never poses as testable what no run can show. The sign wordings for these are new (section 17).

## 12. The Lab water model beside the Flood Explorer (plan 016)

Decided so far: direct embedding (the owner, 2026-12-05). Bearing on this design: the Lab model gives the
mechanism claims a place to be tested, with state readable for seen-enough (L0). From the data: students ran it
almost universally (247 of 257; 244 of 245), compared one control at a time on activity 2 far more than on any Flood
Explorer page (99 students), but on activity 3 half ran once and watched; following a droplet goes with stating the
runoff mechanism within 8 of 9 classes, while comparing water levels unprompted does not go with stating saturation
once class is accounted for; and 105 students who used the activity-3 model never ran the Flood Explorer page that
shows the consequence. So the linking move ("you saw this in the small model; where does it show in the big one?")
is where scaffolding is needed, and the saturation comparison needs prompting. (measured and coded, B4, B4b)

**Closed 2026-12-05 (answers l1 to l6, plan 016's open decisions O2 to O6):**

| Id | Decided | Bearing on this design |
|---|---|---|
| l1 interface | "Tabs within one stage, with a carried strip of 'what I found there'" (Approve) | the strip is where a Lab observation is carried to the Flood Explorer; a stance taken on it is a stance like any other, so it gets "Why?" and, for an Agree or Disagree, the evidence request (answers e1, e2) |
| l2 switching | "No switching while running" | the Lab model's seen-enough moments come from its state while it runs; the student switches tabs only when it is stopped |
| l3 evidence | approve all three: (a) a Lab observation can reveal mechanism claims but never a flood-simulation effect claim; (b) a mechanism shown in the Lab model counts as "shown"; (c) a link between a Lab observation and a flood run is its own entry, counted only when the student makes it | the mechanism path (section 6) is testable in the Lab model; the linking move (this section's first paragraph) writes an entry only when the student links; no exposure piece in the Lab model ever counts toward an effect claim |
| l4 where | "In the open environment as the flood page's companion; stand-alone Lab pages for testing only" (Approve) | the channel "a second model for mechanisms" (section 6a) is a companion tab of the open flood page |
| l6 fidelity | "Acceptable for now" | nothing here |

(The answers page skipped l5; `OWNER-ANSWERS-2026-12-05.md` lists l1, l2, l3, l4 and l6.)

## 13. What unit E2 must check, offline, before any build

*Done 2026-12-05: results in `docs/analysis/flood-data/E2-offline-check.md` (harness
`apps/activity/src/sims/flooding-model/data-replay/e2-offline.test.ts`, tables by `tools/flood-data/e2-render.mjs`).*

Run over the 306 converted records with the facts additions implemented in the analysis harness only:
1. each situation's fire rate per student per page visit, with the section 7 narrowing and budget: revise or drop any
   that fires for under 5% or over 60% of visits;
2. how many moves per visit the budget allows through, and how many are suppressed;
3. per claim, the distribution of path positions at page exit; per path template, how many students followed it,
   left it, and where;
4. `seen-enough` and `paused-past-peak` counts per page, and how often a card would be posed during a run (must be
   zero);
5. plan 014's chooser with picks drawn from the situations table instead of the canned demo picks;
6. (added for answers e1 and e2) how often the interface would ask "Why?" and the evidence request, per student, and
   about which claims, claim kinds and path positions; kept apart from the engine's moves.
E2 cannot check the read-claim situations as they would occur live (the cohort gave no card stances); it uses the
coded answers as stand-ins for stances and says so. Coding is on hold (plan 015, "Coding held part-way"); the owner chose
"Run the check on what exists" (answer e9), so every figure that rests on codes says whether its questions were fully or
partly coded.

## 14. Proposed product changes, for the build plan (unit E3)

In dependency order; each is a unit-sized change. None is started.
1. Facts: seen-enough moments and conditions; exposure and attention tiers on claim-evidence pieces; visited-without-
   running; run-left-open; one visit rule for facts and triggers; the arm of each across-period piece (answer f5).
2. Claim state: tiers, stance history with each stance's "Why?" rationale, path positions; the snapshot and its schema.
3. Triggers: `seen-enough`, `run-cut`, `paused-past-peak`, `stance-given`, `page-entered`, `page-left`, `returned`
   (names still open, section 15).
4. Engine moves and menu: `revisit-stance`, `suggest-comparison`, `offer-first-run`; the situations table (answer e3);
   the budget (open); how picks about an already evidenced claim are checked (E2 section E2.4).
5. The stance surface (answers e1, e2): the evidence request and "Why?" on the statement card and on every other
   stance surface (system-view question, opening, brought-back claim, the Lab strip of answer l1); run chips reused; all
   wording to the owner (section 17).
6. The flood ladder, rungs 1 to 3 (answer e7); ring on every pointing move and walk-over where a standing spot exists
   (answer e6).
7. Introduction channels (answers c1 to c6): glosses and keys at controls and displays; resource cards brought up by
   the family; the "about this model" note; the opening's scenario caption; map switching on an open page.
8. Store, through `docs/pedagogy/store/authored/` and the generators (answers c8, c9, f4 to f7): the prerequisite layer
   (never gating) and removal of the three gates; ST-F-032's rewording once approved; the period-arm rule; the
   levee-bank table; the corrected stored test.
9. Plan 010 extractors for the new evidence items, including the rationale record (section 10).
10. Reach: rank by path position and accept stated evidence on prerequisite routes, if the owner approves (open).
11. Fixtures from synthetic records shaped like the real ones (never student data), a milestone end-to-end spec on a
   free-choice page, and the offline harness kept as a regression check.

## 15. Decisions for the owner

State after the owner's answers of 2026-12-05 (`docs/completion/OWNER-ANSWERS-2026-12-05.md`). Closed decisions quote
the answer; the first draft's numbering is kept.

1. **The evidence request** as the central new move (section 5). **Closed with a change (e1):** "The interface asks --
   the robot is a wordless guide and encourager." The first draft's "Hazbot, not the family, asks it" is rejected.
2. **Bringing a claim back** beside a later run (section 5). **Closed with a change (e2):** "Make sure we're asking
   \"Why?\" in all these cases including the beginning. We want to hear at least something from students about
   rationale." The move stands, with "Why?" added; "Why?" is asked at every stance (section 5a).
3. **No hand-written flood policy**: a situations table over the menu (section 3, 7). **Closed (e3, "Approve").**
4. **The narrowing and the budget** (section 7). **Open**: removed from the review page as settled by the offline check
   first; E2's numbers are in `E2-offline-check.md` E2.2 and E2.3. New with e1: whether the interface's prompts count
   against the budget.
5. **Reach** (section 6). **Partly closed (c8, "Approve"):** the prerequisite layer never gates, and three gates are
   removed. **Open:** ranking by position; accepting stated evidence on prerequisite routes; B3's three contradicted
   edges; and (from E2) how the chooser checks a pick about an evidenced claim.
6. **Ring on every pointing move, walking over where a standing spot exists** (section 7). **Closed (e6, "Approve").**
7. **The wordless flood ladder** (section 8). **Closed (e7, "Approve (for the build plan)").**
8. **New trigger names** and that `run-ended` stays beside `seen-enough` (section 7). **Open**: removed from the review
   page as settled by the offline check first.
9. **The balance of the two end metrics** (section 2a). **Closed (e10, "Approve").**
10. **How concepts are introduced** (section 6a). **Closed (c1 to c8, d1 to d5):** seven channels; the "to start" set;
    the just-in-time rule; outside material as resource cards brought up by the family; the opening names the scenario;
    map switching on an open page; recurrence kept with a data card; the prerequisite layer.
11. Whether to **resume the answer coding** before E2. **Closed (e9, "Run the check on what exists"):** "resume coding
    only if a decision depends on activities 3 to 5."
12. **New, open:** every piece of student-facing wording in section 17.
13. **New, open (from E2, for unit E3 and the owner):** the misfires E2 lists in `E2-offline-check.md` ("Where the
    rules misfire"), each with a proposed revision; none is applied here.

## 16. Not verified, and what only live sessions can settle

- Nothing here has been run in the product. Thresholds and budgets are proposals from unaided base rates; E2 ran them
  offline on unaided students, with coded answers standing in for stances.
- The readings of e1 and e2 in sections 5, 5a and 7 (that the interface poses the evidence request "as part of the
  statement card or the surface where the stance was taken"; that "Why?" follows every stance including the system-view
  question and the opening; that a reply feeds no tier until a reader exists) are the orchestrator's, recorded in
  `OWNER-ANSWERS-2026-12-05.md` "to be checked against the owner at the next review".
- Whether asking for evidence, or asking "Why?", changes what students do next, or annoys them; whether students
  write anything in reply; whether a brought-back claim gets revised; whether rings and walk-overs are noticed: all need
  sessions with the engine on, compared within a class (the data's link between seeing a run and answering correctly is
  mostly a between-class effect: odds ratio 1.68 falling to 1.04 within class).
- Whether a gloss, a resource card or the "about this model" note changes what a student does (E1b, Not verified).
- The coded findings for activities 3 to 5 rest on samples; "names the simulation" was too rare to measure agreement.
- The cohort completed a guided module. Behaviour in a genuinely open environment is inferred from two freer pages
  (a2p1, a5p5).
- The claims a real system-view reader would return are unknown until plan 010 K4's terms exist; plan 017 (the model
  behind Hazbot and the family) is on hold by the owner.

## 17. Student-facing wording awaiting the owner (all DRAFT)

Nothing below may be shown to a student until the owner approves or edits it. Quoted text is a draft or a candidate,
not approved wording. Approved wording elsewhere (statements, signs, the opening's existing text, the system-view
question) is unchanged by this revision.

| # | Wording | Where | Draft or candidate now | Source |
|---|---|---|---|---|
| W1 | the "Why?" prompt, its reply box and its way to go on without replying | every stance surface, including the opening and the system-view question | DRAFT prompt: "Why?" (the owner's word); reply hint and skip control not drafted | answer e2; section 5a |
| W2 | the evidence request and its choices | the statement card and other stance surfaces, after Agree or Disagree | DRAFT: "Which run shows that?"; choices: the student's run chips, "None of these", "I haven't seen it yet" | answer e1; section 5 |
| W3 | the brought-back claim | the card, beside the new run | DRAFT: "You said this earlier. Does this run agree?", then W1 | answer e2; section 5 |
| W4 | glosses and keys (about fourteen): Starting Water Level; storm lengths in days; Extreme; the cross-section's three parts; Flood Stage; River Stage; each gauge's place; acres; the permeability key's words; Topographic; levee; Route 8; the map titles with place and year; the risk word | at the control or display, first use | candidates in `E1b-concept-map.md` Part 4 (for example "Long: 3 days of rain"; "a raised bank" for a levee); none drafted as final | answer c1; E1b P3 |
| W5 | resource cards, card by card (the water-table diagram, the levee photos, the four factor names as labels, the warming graph, impact photos, the recurrence data card) | opened from the family's offer | content not chosen; licences to check (E1b P3) | answers c3, c7, d3, d5 |
| W6 | the "about this model" note | openable; the family can point to it | not drafted; its content is the list of omissions in E1b (`CN-F-about-this-model`) | answer c4 |
| W7 | the opening's scenario caption naming the river town and the coming storm | the flood opening | not drafted; a1p7's own sentence could be reused (Concord's text, licence not established) | answer c5 |
| W8 | ST-F-032 reworded to the observation alone, and its reason as a separate claim | statement card, sign TR-F-05 | owed by the orchestrator (c9: "orchestrator drafts, owner approves"); E1c candidate for the observation only: "A flood can go on after the rain stops." The approved wording stays in force until then | answer c9 |
| W9 | the risk words with a picture each (hazard, impact, risk) | gloss or resource card | not drafted | answer d1 |
| W10 | "floodplain", given after the student has seen flooding there | gloss | not drafted | answer d2 |
| W11 | the four factor names as labels | resource card | not drafted (the names themselves are the module's) | answer d3 |
| W12 | "permeability" as the word for the map key | gloss on the key | not drafted | answer d4 |
| W13 | sibling sign wordings for risk (ST-F-013 against ST-F-012, ST-F-016), vulnerability (a value), recurrence (ST-F-037 against ST-F-038) | family signs | not drafted (E1b P3) | answers c7, d1, d5 |
| W14 | the map-switching control's labels (the three periods) | open flood page | not drafted | answer c6 |
