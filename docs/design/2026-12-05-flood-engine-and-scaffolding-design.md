# Flood engine and scaffolding: design from the student data (plan 015, unit E1)

**Status: DRAFT for the owner's review, written 2026-12-05 by the orchestrator (Claude Fable 5.2).** Repository
`/Users/chaddorsey/Dropbox/dev/hazbot`, worktree `~/.hazbot-worktrees/claims-map`, branch `flood-chooser`. Governing
plan: `docs/plans/2026-12-05-015-feat-flood-data-informed-scaffolding-plan.md` (unit E1; its "Owner's …" sections hold
the rulings this design rests on, verbatim). Nothing here is built. No product code changes until the owner has reviewed
this document with the offline check (unit E2) and a build plan is written (unit E3).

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
- **Standing rules:** Hazbot and the family never operate a simulation; no score, no verdict word, no right or wrong
  mark anywhere a student or the record can see; nothing is posed that the owner has not approved in wording; a
  mechanism that no run can show is never put on a sign as something to test (TR-F-05 ruling; saturation is testable
  through the water-table proxy, runoff and the levee-as-bank are stateable only until the Lab model is in).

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
never matched). So every claim the engine reasons about must arrive through a closed form. Four exist; one is new.

| Form | Exists | What it gives | When to use it (from the data) |
|---|---|---|---|
| **System-view question** at the start (plan 012 G16; wording approved 2026-12-05) | built with recorded readers only | several claims from one answer, *stated before any run* | once, on entering open exploration. With a real reader (waits on K4) it places the student on paths before they act; until then it is recorded and unread |
| **Statement card**: Agree / Disagree / Wonder, Agree and Disagree citing runs (plan 007; flood card plan 011; poseable by the chooser, plan 014) | built | a stance on one approved statement, with the cited runs: *attested* evidence when a run is cited | at a seen-enough moment for a claim the student has not stated (situation S7: 31% of exposed units never state the claim) |
| **"Can't test: this statement is an opinion"** (plan 012 G15; offered on ST-F-024 only among flood statements) | built | discrimination of testable from untestable | where a triad holds an opinion sign |
| **Thinking box and saved versions** (plan 011 F8) | built | free text with versions: recorded, not read | always available; its saves are a trigger |
| **Evidence request: "Which run shows that?"** | **new** | links a stance the student already gave to a run or a saved moment they pick, or records that they could not | when a stated claim meets a prior exposure (the 102-of-116 cell), and when a claim is stated with nothing behind it (S8, 289 of 308 students) |

**The evidence request (new move).** After a student takes a stance on a statement (card answer, or a claim the
system-view reader returned), and the facts hold an exposure piece for that claim, Hazbot's card asks which of their
runs shows it, offering the student's own runs on this page as choices (the run chips the card already uses for
citing) plus "none of these" and "I haven't seen it yet". Outcomes, all recorded with no verdict: picks a run that
holds the exposure → the piece becomes **attested** and is linked to the stance; picks a run that does not → recorded
as a mismatch between cited and exposed (the engine then knows the exposure was probably not what they meant);
"haven't seen it yet" → the claim moves to *stated, nothing behind it* and the path position says what run would test
it. Wording is the owner's to approve. This is the single move the data argues for most strongly. (coded, D1; ruled
principle)

**Bringing a claim back (new behaviour).** The engine keeps, per claim, the student's latest stance and when it was
given. When a later seen-enough moment for that claim occurs, the stance is raised again beside the run: "You said
this earlier. Does this run agree?" (situation S9b: 173 students tested only after answering and never returned;
S9: 7 were contradicted by their own later run and never revised). The reply is a new stance entry linked to the
earlier one: a revision the record can read. (measured and coded, D2, C3)

## 6. Claim-testing paths

For each claim, the route by which a student comes to test it, and where a given student is on it now.

**Path templates.** Five cover the 25 flood claim records, by what the reveal condition needs.

| Template | Claims (examples) | What testing takes | Seen-enough |
|---|---|---|---|
| **Single run** | ST-F-001 (heavy rain floods), ST-F-003 (graph reading) | one run under the named setting, read on the map or graph | A or B |
| **One-factor pair** | ST-F-008 (rain and duration together), ST-F-011 and ST-F-034 (starting water level; saturation), levee claims with and without | two runs differing in exactly one setting, both seen | both runs meet it |
| **Time course** | ST-F-009, ST-F-032 (the flood continues after the rain) | one run watched past the rain's end | C |
| **Given picture** | ST-F-014, ST-F-015, ST-F-027 (developed or future land floods more) | the student's run against a picture the page gives, because no page lets them change the map | one arm exposed + the picture consulted |
| **State only** | ST-F-035, ST-F-036 (runoff; a levee raises the bank), recurrence ST-F-037 to 039, ST-F-041 | nothing in the Flood Explorer; runoff and saturation in the Lab model (plan 016) | none here |

B3's proposal 2 applies to the given-picture template: one run should not count as evidence for every time-period
claim at once; the piece should say which arm it is. (measured, B3)

**Positions on a path.** Derived from facts and claim state, per claim, recomputed at every trigger:

| Position | Facts | Typical in the data | Move the menu should offer |
|---|---|---|---|
| P0 not started | no run on a page that can reveal the claim | 25% of visits no run at all | offer a first run: point at Start (wordless); if a stance exists, the evidence request's "I haven't seen it yet" already names the run |
| P1 ran, saw nothing | a run cut before any condition | 17% of visits (188 students) | at the cut or pause: point at the time slider or the graph; "let it run past the rain" only as a statement the student can agree with |
| P2 one arm seen | one set-up exposed; pair or picture claim needs a second | 18% of visits | suggest the comparison: name the second run through a rival statement ("Would a shorter storm flood the town too?") |
| P3 confounded | two runs seen that differ in several settings | 16% of visits (209 students; less on pages that prescribe it) | pose the rival pair ("Was it the rain, or the storm length?"); a one-factor run resolves it |
| P4 exposed | the reveal condition met (all arms) | 2,453 runs under L3 | pose the statement card at the moment if no stance (S7); the evidence request if a stance exists |
| P5 attended | P4 plus an attention signal | most P4 | as P4 |
| P6 attested | a stance linked to a run that holds the exposure | rare unaided (14 of 116 for ST-F-008) | none; record. A rival or the next claim on the route may follow |
| Stated, nothing behind it | a stance with no exposure piece | 289 of 308 students at least once | the evidence request; then the path from P0 |

**Routes between claims.** `dependencies-flood.json` stays the map of which claim leads to which, with two changes
proposed from B3 and A1, neither applied: (a) reach should accept *stated* evidence as meeting a prerequisite route,
not only produced evidence, or the each-factor route into the whole-system claim should be order-only (it keeps
ST-F-028 out of reach for almost everyone); (b) the three edges the module's order contradicts become order-only.
With tiers in place, "within reach" should rank claims by the student's position (P2 to P4 first: one step from
evidence) rather than gate on prerequisites. (measured, B1, B3; inferred)

**Placing a student who arrives with claims.** The system-view answer, once a reader exists, gives stances before any
run: each becomes "stated, nothing behind it" and its path starts at P0 with a concrete testing run. Until a reader
exists, the first statement card does the same job for one claim.

## 7. Respond: situations, triggers, moves

**Situations.** The engine recognises ten (D2), each a rule over facts and claim state. Base rates are unaided
students; E2 re-measures every one with the proposed thresholds before any build.

| # | Situation | Students (of 306 to 308) | Needs a read claim | Trigger | Move |
|---|---|---|---|---|---|
| S8 | claim stated, nothing behind it | 289 | yes | a stance is given | evidence request |
| S2 | runs that cannot reveal the page's claim | 270 | no | run cut or ended with no condition met for any claim in reach | suggest the comparison (rival statement) |
| S4 | no display consulted | 225 | no | seen-enough moment with no attention signal | point at the display that reads the claim (wordless: rung 1 to 3) |
| S3 | several settings changed at once | 209 | no | second run started differing in two or more settings | rival pair statement, once |
| S1 | ran, no outcome seen | 188 | no | run cut before any condition; or page left with a run open | point at the time slider or graph |
| S9b | the revealing run came after the stance | 173 | yes | seen-enough moment for a claim with an earlier stance | bring the claim back |
| S5 | answered without running | 168 | yes | a stance or a thinking save on a page with no run | evidence request ("I haven't seen it yet" leads to the run) |
| S7 | exposed claim never stated | 87 | yes | seen-enough moment, no stance on that claim | pose the statement card |
| S6 | several changed, then a single-cause stance | rare | yes | stance after P3 | rival |
| S9 | contradicted by own later run | 7 | yes | seen-enough moment that disagrees with the stance | bring the claim back |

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

**New moves** (menu items; each recorded as a `support` with its intent, like plan 014's posing):
`ask-evidence` (the evidence request), `revisit-stance` (bring a claim back), `suggest-comparison` (a rival statement
naming the second run), `offer-first-run` (wordless: point at Start), plus the existing `attend:*`, `tour:affordance`,
`pose:flood-card`.

**How Hazbot indicates a control** (carried from plan 014's review gate; the owner: "let's revisit the ring and walk
over"). Plan 014's picture showed pointing from home with no ring does not say which control is meant. Proposal: on
flood every pointing move rings the control (`pulse`) for its duration, and Hazbot walks over for map and bar controls
where a clear standing spot exists (plan 012 FP: above the bar) and points from home with the ring otherwise. E2
cannot test this; it is for the owner to judge from pictures in the build.

**Budget.** Sessions are short: median active time on a page is 1 to 4 minutes, median 1 to 5 runs. Proposal: at most
two engine-initiated moves per page visit, at most one of them a card, never a card while a run is in progress, and a
quiet interval of 20 s after any student act. Wildfire's thresholds would almost never fire here. (measured, A0;
inferred numbers, for E2)

## 8. The ladder on flood

A ladder decides how strongly to help with one target: start gentle, step up if the student does not take it up,
start lower next time. Plan 014's analysis found the wildfire ladder can run with the chooser supplying the target;
on flood only rungs 1 to 3 (look, point, ring) are possible without new words. Proposal: build those three for the
nine flood affordances, with uptake read from the approved affordance table, so that an act after help is stamped
`cued` and flood evidence can tell helped from unaided. Rungs with words are the moves of section 7, each needing the
owner's wording. Base rates for "took up the help" come from the unaided rates here: for example a display is opened
after a run by 11% to 54% of students depending on the page, so uptake within a window must be judged against the
page's own unaided rate. (measured, A0; inferred)

## 9. What the engine may conclude about a student's model

Never a score, a level, or right and wrong. Per claim the state holds:

- **stance history**: each stance (agree, disagree, wonder, opinion) with its time, the form it came through, and its
  assistance stamp; a later stance on the same claim is a revision, linked to what happened in between (the run that
  prompted `revisit-stance`, or nothing);
- **evidence by tier**: exposed, attended, attested pieces, each with its condition and run;
- **the join**: attested (a stance linked to a run that holds the exposure); stated with only exposure behind it;
  stated with nothing behind it; exposed and not stated; and *cited does not match exposed*;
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
| makes a one-factor pair unprompted | controlling variables | unaided |
| makes one after a rival statement | controlling variables, cued | `cued` |
| chooses "Can't test: this statement is an opinion" on an opinion statement, or on a testable one | telling testable claims from opinions | recorded with the statement's kind, no verdict (ruling 10) |
| cites a run that does not hold the exposure | (recorded as a mismatch; no inference) | - |

Unaided versus helped is kept on every item, because the data's only base rates are unaided ones.

## 11. The family

The seventeen flood triads (plan 012 G13) set siblings' signs against each other on a claim. From the data:

- A triad is the natural form of `suggest-comparison` and the rival moves: at P2 (one arm seen) or P3 (confounded),
  the siblings hold the two readings and the student's next run settles it. (inferred from D2 S2, S3)
- B3: triads that assume "compared two runs" or "placed levees and ran" rarely fit on early pages; either a triad's
  pages start where the experience is common, or the missing experience becomes the thing the triad prompts. Proposal
  for the owner, not applied. (measured, B3)
- Signs carry only testable statements (ruled). With the water-table proxy, a saturation triad becomes possible;
  runoff and the levee-as-bank wait for the Lab model (plan 016) or stay stateable only.
- Siblings never ask the evidence request; that is Hazbot's, so the student always knows who wants the evidence and
  the family remains a source of claims, not of checks. (design choice, for the owner)

## 12. The Lab water model beside the Flood Explorer (plan 016)

Decided so far: direct embedding (the owner, 2026-12-05). Bearing on this design: the Lab model gives the
mechanism claims a place to be tested, with state readable for seen-enough (L0). From the data: students ran it
almost universally (247 of 257; 244 of 245), compared one control at a time on activity 2 far more than on any Flood
Explorer page (99 students), but on activity 3 half ran once and watched; following a droplet goes with stating the
runoff mechanism within 8 of 9 classes, while comparing water levels unprompted does not go with stating saturation
once class is accounted for; and 105 students who used the activity-3 model never ran the Flood Explorer page that
shows the consequence. So the linking move ("you saw this in the small model; where does it show in the big one?")
is where scaffolding is needed, and the saturation comparison needs prompting. (measured and coded, B4, B4b)

## 13. What unit E2 must check, offline, before any build

Run over the 306 converted records with the facts additions implemented in the analysis harness only:
1. each situation's fire rate per student per page visit, with the section 7 narrowing and budget: revise or drop any
   that fires for under 5% or over 60% of visits;
2. how many moves per visit the budget allows through, and how many are suppressed;
3. per claim, the distribution of path positions at page exit; per path template, how many students followed it,
   left it, and where;
4. `seen-enough` and `paused-past-peak` counts per page, and how often a card would be posed during a run (must be
   zero);
5. plan 014's chooser with picks drawn from the situations table instead of the canned demo picks.
E2 cannot check the read-claim situations as they would occur live (the cohort gave no card stances); it uses the
coded answers as stand-ins for stances and says so.

## 14. Proposed product changes, for the build plan (unit E3)

In dependency order; each is a unit-sized change. None is started.
1. Facts: seen-enough moments and conditions; exposure and attention tiers on claim-evidence pieces; visited-without-
   running; run-left-open; one visit rule for facts and triggers.
2. Claim state: tiers, stance history, path positions; the snapshot and its schema.
3. Triggers: `seen-enough`, `run-cut`, `paused-past-peak`, `stance-given`, `page-entered`, `page-left`, `returned`.
4. Moves and menu: `ask-evidence`, `revisit-stance`, `suggest-comparison`, `offer-first-run`; the situations table;
   the budget.
5. The evidence request card and the revisit card (new wording for the owner; run chips reused).
6. The flood ladder, rungs 1 to 3; ring on every pointing move.
7. Plan 010 extractors for the new evidence items.
8. Reach: rank by path position; accept stated evidence on prerequisite routes (if the owner approves section 6).
9. Fixtures from synthetic records shaped like the real ones (never student data), a milestone end-to-end spec on a
   free-choice page, and the offline harness kept as a regression check.

## 15. Decisions for the owner

1. **The evidence request** as the central new move (section 5), and that Hazbot, not the family, asks it.
2. **Bringing a claim back** beside a later run (section 5).
3. **No hand-written flood policy**: a situations table over the menu (section 3, 7).
4. **The narrowing and the budget** (section 7): the most recent stance, else the claim nearest evidence; two moves
   per visit, one card, none during a run.
5. **Reach**: rank by position; accept stated evidence on prerequisite routes; make the three contradicted edges
   order-only (section 6; B3's and A1's proposals).
6. **Ring on every pointing move, walking over where a standing spot exists** (section 7).
7. **The wordless flood ladder** (section 8): plan 014's step 3, still not approved.
8. **New trigger names** and that `run-ended` stays beside `seen-enough` (section 7).
9. Whether to **resume the answer coding** before E2 (activities 3 to 5 are samples; agreement is measured on six
   questions), or run E2 on what exists.

## 16. Not verified, and what only live sessions can settle

- Nothing here has been run. Thresholds and budgets are proposals from unaided base rates.
- Whether asking for evidence changes what students do next, or annoys them; whether a brought-back claim gets
  revised; whether rings and walk-overs are noticed: all need sessions with the engine on, compared within a class
  (the data's link between seeing a run and answering correctly is mostly a between-class effect: odds ratio 1.68
  falling to 1.04 within class).
- The coded findings for activities 3 to 5 rest on samples; "names the simulation" was too rare to measure agreement.
- The cohort completed a guided module. Behaviour in a genuinely open environment is inferred from two freer pages
  (a2p1, a5p5).
- The claims a real system-view reader would return are unknown until plan 010 K4's terms exist.
