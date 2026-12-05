# E2: the offline check of the flood engine design (aggregates only)

Plan 015, unit E2, run 2026-12-05 by Claude Opus 5.5 for the orchestrator, in worktree `~/.hazbot-worktrees/claims-map`,
branch `flood-chooser`, at commit `2f29b4a` (after unit 015-F1's f4 to f7 store changes). Governing documents: the plan
`docs/plans/2026-12-05-015-feat-flood-data-informed-scaffolding-plan.md` (unit E2) and the design
`docs/design/2026-12-05-flood-engine-and-scaffolding-design.md` **as revised by unit E1c for the owner's answers**
(`docs/completion/OWNER-ANSWERS-2026-12-05.md`): the interface asks (e1), "Why?" at every stance (e2). Aggregates only:
no student id, no class id, no student text; counts of 1 to 4 are written "fewer than 5"; a header ending " (n)" is a
count column; where exactly one cell of a row that partitions a total is suppressed, one more is "withheld". Tags:
**measured** (the record), **coded** (rests on the answer coding), **inferred**. These students had **no scaffolding**:
every figure says what the rules *would have done* over unaided sessions, never what they would cause.

## How to rerun

```bash
cd apps/activity && HAZBOT_FLOOD_DATA=/Users/chaddorsey/hazbot-data/flood npx vitest run --maxWorkers=3 src/sims/flooding-model/data-replay/e2-offline.test.ts
cd ../.. && node tools/flood-data/e2-render.mjs --report     # splices the tables below
```

The harness is skipped without `HAZBOT_FLOOD_DATA`. It reads B0's records, B1's curves, the C1 merged codes and C3's
page visits on the data side, and writes only `analysis/e2-out/` there. Two runs at `2f29b4a` gave identical bytes
(sha1 of `e2-aggregates.json` `a59e7b5b…`, `students.jsonl` `198a8ec0…`). Run counts reconcile with B1 exactly: 4,586
run starts, 1,071 natural ends, 2,323 cuts.

## Method

**Inputs.** 306 converted records (B0), 3,400 visits to the nine Flood Explorer pages. Our readers as built (L1) and
B1's seen-enough lens (L3) through the product's own claim state, experiences, affordance use, reach and menu. The
f5 rule (a time-period claim needs every arm) and f6 (ST-F-020 and ST-F-023 derivable) are in force, as committed by
unit 015-F1.

**Stand-in stances (coded).** The cohort gave no card stances. Each **settled** coded answer (C1's episodes, so typing
in progress is not a stance) that asserts, denies or hedges a claim is taken as a stance on that claim at its save
time: 6,132 claim stances from 6,825 coded substantive settled answers; 3,892 on the **17 fully coded questions**
(activities 1 and 2 complete, part of 4) and 2,240 on the **19 partly coded questions** (random samples of their texts;
activities 3 to 5). Coding is on hold; the owner chose "Run the check on what exists" (answer e9). Agreement is
measured on six questions only. Every figure below that involves a stance rests on these codes.

**What the harness adds (analysis only; no product reader changed).**
- *Seen-enough moments*: every L3 produced piece of a claim with a seen-enough group, timed at the first pause in its
  run that met the group, else at its natural end or cut; one per claim per run; a time-period piece is timed no
  earlier than the moment the student's last arm was completed (f5).
- *Triggers*: `page-entered`, `page-left`, `returned`, `run-started`, `run-ended`, `run-cut` (with whether a condition
  had been met), `paused-past-peak`, `seen-enough`, `stance-given` (stand-in).
- *Situations* (design section 7) and the move each proposes, narrowed to once per claim per visit. S2 needs a stand-in
  stance on a claim the page can reveal (design section 6, P2). P0 (offer a first run) is a candidate at the student's
  first act on a page with no run yet.
- *The budget* (design section 7): a candidate waits for 20 s with no student act (simulation events other than pointer
  moves, and answer saves on the page); a card also waits until no run is in progress; a wordless point is dropped if
  the student does the thing first (starts a run for S1 and P0; opens the display or moves the slider for S4); nothing
  after the student left (the next page visit's start, from C3's page visits). Then at most two a visit, at most one a
  card, first come first served. A **priority** variant (revisit, S7 card, S2 card, S4, S1, P0) is run beside it as a
  proposal; it is not in the design.
- *Plan 014's chooser*: each delivered move that maps to a menu move (`pose:flood-card` for S7; `attend:hazbot` for S4
  and S1) is checked the way `createFloodExternal` checks a pick: claim within reach on the page at that moment, move on
  the claim's menu with `floodProposals`, usable now. Moves the menu does not have yet (`revisit-stance`,
  `suggest-comparison`, `offer-first-run`) are checked for reach only.
- *The interface's prompts (answers e1, e2)*, counted apart from the engine's moves: "Why?" after every stand-in stance,
  and the evidence request after every agree or disagree.
- *Path positions* (design section 6) per claim the page can reveal: P0 no run; P1 ran, no condition met; P2 a condition
  met, not this claim's; P3 several settings moved together with no one-factor pair; P4 exposed; P5 exposed and
  attended; P6 a stand-in stance asserting the claim, reporting an observation, after exposure.

## Headline findings

1. **The interface would ask "Why?" about 16 times per student** over the coded questions (quartiles 11 to 20; 11 on
   fully coded questions alone), plus once at the opening and once per brought-back claim. On fully coded questions,
   52% of the answers already carried a reason unprompted (support or a mechanism), 79% on the partly coded sample; a
   card stance carries none, so on cards "Why?" is the only rationale the record will hold. (coded)
2. **The evidence request would be asked 3,793 times on fully coded questions** (2,210 on the partly coded sample). Of
   the fully coded ones, **1,254 (33%) are about a claim no Flood Explorer run can show** (risk, recurrence, mechanisms,
   "about" statements; 51% on the partly coded sample); 2,245 (59%) follow a claim with nothing behind it; only 294 (8%)
   follow a claim the student had been exposed to, and of those the answer reported an observation 90 times. Of the
   "nothing behind it" stances, 867 were at P2 (a run seen, but not what the claim needs), 489 at P0 and 422 at P1.
   (coded + measured)
3. **The situations fire within the design's 5% to 60% band except three.** Per visit: S2 38%, S8 31%, S7 15%, S1 15%,
   S3 14%, S4 14% (9% refined), S9b 12%, S5 8%, P0 51% (a candidate, mostly overtaken). **Under 5%: S9 (0.5%), S6
   (2.3%), S1 acted on at a return (4.9%).** None is over 60% on all pages; P0 is over 60% on a5p5 (62%). (measured,
   coded for S2, S5, S6, S7's "no stance", S8, S9, S9b)
4. **The budget lets through 2,032 of 6,653 candidate moves**: 56% of visits get none, 28% one, 16% two (median 7 per
   student, quartiles 2 to 11). No card is ever shown during a run (zero by construction), at a cost: 456 cards wait
   for a run that is still going when the student leaves. (measured)
5. **First come, first served starves the move the data argues for most.** Brought-back claims (S9b) reach the student
   62 times of 504 candidates; with the priority order 348 times. (measured + coded)
6. **Plan 014's chooser would refuse most moves made at a seen-enough moment**, because "within reach" excludes a claim
   that is already evidenced: S4 points 0 of 527 accepted under L3 (102 under L1), S7 cards fewer than 5 of 120 under either lens.
   Pointing at the time slider after an early cut (S1) is accepted every time. (measured)
7. **Claim-testing paths.** Students leave mechanism and whole-system paths without attesting them (P6: none for
   either kind); 138 of 306 students' best position on any mechanism claim is P3 (several settings moved together) and
   112 on the whole. Effect claims are followed (P4 or above) by 156 of 306, condition 147, interaction 128. (measured +
   coded for P6)

## Where the rules misfire (each with a proposed revision; none applied)

| # | Misfire | Measured | Proposed revision (for unit E3 and the owner) |
|---|---|---|---|
| M1 | **The chooser's reach gate contradicts the design's moments.** Every move at a seen-enough moment is about a claim that has just become evidenced, which `deriveClaimsWithinReach` excludes ("not yet evidenced" is condition 1). | E2.4: S4 0 of 527 accepted under L3; S7 fewer than 5 of 120; revisit fewer than 5 of 62 under L3 | check picks about the moment's own claim against "the page can reveal it" and the menu, not against reach; or add a reach reading "evidenced, not attested" for these moves. Design section 6, routes, now points here |
| M2 | **First come, first served starves revisits.** A seen-enough moment raises S4 and S7 for several claims at once; the visit's two moves are gone before a brought-back claim's turn. | E2.3: revisit 62 of 504; priority 348 | a priority order inside the budget (the one tested: revisit, S7, S2, S4, S1, P0), or a reserved slot for a revisit |
| M3 | **The evidence request is asked about claims no run here can show.** "Which run shows that?" has no right answer for risk, recurrence, mechanisms the model lacks, or "about" statements. | E2.6: 1,254 of 3,793 (33%) fully coded; 1,122 of 2,210 (51%) partly | ask the evidence request only for claims a run can bear on; for the rest let "Why?" stand alone, and let "I haven't seen it yet" (or the "about this model" note) carry the named limit of the design's section 10 |
| M4 | **S7 poses a claim's rival at the same moment as the claim.** A seen-enough moment for ST-F-001 is also one for its counterpart ST-F-002 (a misconception), and S7 treats them as two claims with no stance. | E2.5 per claim: ST-F-002 is the commonest S7 card, 52 of 120 | treat a claim and its counterpart as one target for S7 (and S4): pose one card per pair per moment |
| M5 | **S4 fires for graph claims while the graph is showing.** The graph tab is open on load, so "no display consulted" cannot be seen for it. | E2.2: S4 in 14.1% of visits as proposed, 9.0% if the display already showing counts as attention | count the current tab as attention (the trigger reader already tracks it) |
| M6 | **A card cannot be shown while a run is going, and many students leave mid-run.** | E2.3: 456 cards held until the student left (S7 123, revisit 61, S2 272) | let `paused-past-peak` carry the card (1,659 such pauses in 821 visits); or let a card held at leave be offered at the next entry (`returned`) |
| M7 | **S9 and S6 fire for almost nobody.** | E2.2: S9 0.5% of visits, S6 2.3% | fold S9 into S9b (same move) and S6 into the stance's evidence request (same move); keep both only as recorded facts |
| M8 | **P0 offers a first run that most students start anyway.** | E2.3: of 1,730 candidates, 1,185 overtaken by the student's own Start; 503 delivered | keep, since the quiet interval already filters it; or offer it only on a second visit with no run (P0 at `returned`) |
| M9 | **S2 picks its claim crudely.** "The claim the student last took a stance on" picks one claim of a multi-claim answer; S2 cards concentrate on ST-F-001, ST-F-019 and ST-F-030, and 41 were about a claim the page cannot reveal. | E2.5, E2.4 | narrow S2 to a single-claim stance surface (a card), which the live product has; the stand-in answers are multi-claim |

In an earlier run of this harness, before f5 and f6 were committed (its output not kept), the time-period rival
ST-F-015 was the commonest S7 card by far, from one-arm pieces; f5, with the arm timing above, removed most of that (seen-enough moments fell from 5,570 to
2,879). ST-F-015 still drew 30 S7 cards and 63 S4 points once every arm was met.

## What E2 could not compute, and why

- **The live time of a seen-enough moment.** Concord's logs hold no time course (B1); E2 times a moment at the first
  pause, natural end or cut that met the condition. Live, the engine would see it earlier, so the quiet interval and
  "a run in progress" would bite differently.
- **Runs left open after a pause past the peak** produce no exposure piece under L3 (as in B1); they count only as
  `paused-past-peak`.
- **Real stances, replies and picks.** No student saw a card, a "Why?" or an evidence request, so what they would have
  answered, picked or written is unknown. The stand-ins are free-text answers to the module's questions; 64% of the
  answers with a stance were saved off a Flood Explorer visit (on a follow-up page), which an open environment would not
  have.
- **Whether the interface prompts count against the budget.** Open in the design (section 15, item 4); E2 reports them
  apart.
- **The ring and walk (e6), the ladder (e7)**: nothing in the logs can show whether they are noticed.
- **Activities 3 to 5** are samples (partly coded); every stance-based figure is split by coding.
- **Reach at a moment for time-period claims** is computed from pieces filtered by their own run time, so under f5 it
  can count a period piece as present slightly before its last arm was met; this affects only E2.4's period-claim rows.

## Tables (generated)

<!-- BEGIN GENERATED TABLES -->

### E2.0 Coverage

| what | count (n) | denominator |
|---|---|---|
| converted records read (B0) | 306 | 306 records; refusals 0 |
| students with an event on a Flood Explorer page | 306 | students with logs |
| page visits to the nine Flood Explorer pages | 3400 | B0 visits |
| settled answers (C1 episodes) in the merged codes | 13296 | all questions |
| of which coded, substantive (stand-in stances) | 6825 | settled answers |
| stances (claim x settled answer, claim not "not addressed") | 6132 | coded settled answers |
| of which on fully coded questions | 3892 | stances |
| of which on partly coded questions (random samples) | 2240 | stances |
| answers with a stance, saved during a Flood Explorer visit of the page | 1653 | answers with a stance |
| answers with a stance, saved elsewhere (another page, or no visit) | 2956 | answers with a stance |

| page | visits (n) | students (n) |
|---|---|---|
| a1p7 | 389 | 284 |
| a2p1 | 379 | 291 |
| a2p6 | 388 | 281 |
| a3p4 | 418 | 281 |
| a4p5 | 385 | 283 |
| a4p7 | 371 | 279 |
| a5p2 | 376 | 284 |
| a5p4 | 318 | 250 |
| a5p5 | 376 | 282 |

### E2.1 Triggers (the design's new triggers and the built ones), all pages

| trigger | fires (n) | visits with one (n) | share of visits | students with one (n), of 306 |
|---|---|---|---|---|
| page-entered | 3400 | 3400 | 100.0% | 306 |
| page-left | 3400 | 3400 | 100.0% | 306 |
| returned | 885 | 885 | 26.0% | 204 |
| run-started | 4586 | 1849 | 54.4% | 274 |
| run-ended | 1071 | 754 | 22.2% | 211 |
| run-cut | 2323 | 973 | 28.6% | 233 |
| run-cut, a condition met | 1413 | 706 | 20.8% | 204 |
| paused-past-peak | 1659 | 821 | 24.1% | 201 |
| seen-enough | 2879 | 613 | 18.0% | 182 |
| stance-given | 2176 | 1187 | 34.9% | 276 |

"stance-given" here is the coded stand-in only (a coded settled answer on the page's own question saved during the visit); the live engine would fire it on card answers.

Per page (fires (n)):

| trigger | a1p7 (n) | a2p1 (n) | a2p6 (n) | a3p4 (n) | a4p5 (n) | a4p7 (n) | a5p2 (n) | a5p4 (n) | a5p5 (n) |
|---|---|---|---|---|---|---|---|---|---|
| run-started | 539 | 938 | 758 | 217 | 488 | 486 | 577 | 145 | 438 |
| run-ended | 132 | 158 | 152 | 69 | 80 | 57 | 257 | 67 | 99 |
| run-cut | 238 | 610 | 457 | 57 | 239 | 269 | 219 | 18 | 216 |
| paused-past-peak | 151 | 236 | 237 | 87 | 235 | 239 | 232 | 54 | 188 |
| seen-enough | 135 | 834 | 161 | 35 | 211 | 401 | 98 | 299 | 705 |
| stance-given | 205 | 417 | 180 | 482 | 439 | 89 | 164 | 120 | 80 |
| returned | 105 | 88 | 107 | 137 | 102 | 92 | 92 | 68 | 94 |

Seen-enough moments by how they were first met (fires (n)):

| page | at a pause (n) | at a natural end (n) | at a cut (n) |
|---|---|---|---|
| a1p7 | 12 | 114 | 9 |
| a2p1 | 232 | 318 | 284 |
| a2p6 | 61 | 45 | 55 |
| a3p4 | fewer than 5 | 32 | fewer than 5 |
| a4p5 | 89 | 72 | 50 |
| a4p7 | 179 | 71 | 151 |
| a5p2 | 21 | 65 | 12 |
| a5p4 | 0 | 294 | 5 |
| a5p5 | 211 | 304 | 190 |

### E2.2 Situations: how often each holds, per page visit and per student

| situation | what | rests on | visits (n) | share of 3400 visits | flag (design section 13: under 5% or over 60%) | students (n), of 306 | fires (n) |
|---|---|---|---|---|---|---|---|
| S8 | claim stated, nothing behind it | coded stand-in | 1068 | 31.4% |  | 274 | 1912 |
| S2 | run ended or cut without the stance claim's evidence | coded stand-in + record | 1289 | 37.9% |  | 241 | 2863 |
| S7 | seen-enough moment, no stance on the claim | record (+ coded for "no stance") | 511 | 15.0% |  | 179 | 2014 |
| S9b | seen-enough moment for a claim with an earlier stance | coded stand-in + record | 401 | 11.8% |  | 156 | 865 |
| S9 | of S9b, the earlier stance disagrees with the run | coded stand-in + record | 16 | 0.5% | under 5% | 12 | 30 |
| S4 | seen-enough moment with no attention signal (as proposed) | record | 480 | 14.1% |  | 172 | 1809 |
| S1 | run cut before any condition | record | 524 | 15.4% |  | 199 | 910 |
| S1 (left open, acted on at return) | page left with a run open not past the peak, student returned | record | 166 | 4.9% | under 5% | 83 | 166 |
| left a run open, not past the peak | (fact; acted on only at a return) | record | 836 | 24.6% |  | 248 | 836 |
| S3 | several settings moved together, no one-factor pair | record (no move) | 483 | 14.2% |  | 209 | 483 |
| S5 | stance on the page with no run there yet | coded stand-in + record | 257 | 7.6% |  | 137 | 349 |
| S6 | single-factor stance after several moved together | coded stand-in + record | 78 | 2.3% | under 5% | 70 | 102 |
| P0 (no run yet, after a first act) | no run on the page yet at the student's first act | record | 1730 | 50.9% |  | 268 | 1730 |

Share of each page's visits in which the situation holds:

| situation | a1p7 | a2p1 | a2p6 | a3p4 | a4p5 | a4p7 | a5p2 | a5p4 | a5p5 |
|---|---|---|---|---|---|---|---|---|---|
| S8 | 33.4% | 49.3% | 25.3% | 44.7% | 54.3% | 18.9% | 29.0% | 12.9% | 9.8% |
| S2 | 38.8% | 48.0% | 46.6% | 20.6% | 40.5% | 34.0% | 54.5% | 23.3% | 34.0% |
| S7 | 14.4% | 33.8% | 7.5% | — | 7.8% | 21.0% | 4.8% | 19.8% | 27.9% |
| S9b | 11.1% | 26.1% | 13.7% | 3.6% | 10.9% | 19.7% | 12.2% | — | 6.9% |
| S9 | — | 0.0% | — | — | — | — | — | 0.0% | 0.0% |
| S4 | 11.1% | 27.2% | 8.2% | 3.6% | 9.6% | 13.7% | 9.3% | 19.8% | 26.9% |
| S1 | 20.3% | 28.8% | 24.7% | 5.7% | 15.8% | 16.2% | 10.1% | 2.8% | 12.8% |
| S1 (left open, acted on at return) | 8.0% | 5.3% | 7.0% | 4.5% | 6.0% | 3.8% | 2.1% | 4.1% | 2.9% |
| left a run open, not past the peak | 37.8% | 37.7% | 32.2% | 15.8% | 23.4% | 24.3% | 16.0% | 13.2% | 19.4% |
| S3 | 23.4% | 2.6% | 1.5% | 8.4% | 14.5% | 10.2% | 50.3% | 6.0% | 10.4% |
| S5 | 3.9% | 10.3% | 4.1% | 22.5% | 8.3% | 3.8% | 5.3% | 6.0% | 2.1% |
| S6 | 10.0% | 0.0% | 0.0% | 1.7% | 6.5% | — | 0.0% | — | — |
| P0 (no run yet, after a first act) | 40.9% | 49.3% | 52.1% | 42.3% | 57.9% | 55.8% | 56.6% | 40.6% | 62.0% |

S4 as proposed against S4 refined (the claim's display already showing counts as attention; the graph tab is open on load): proposed 480 visits (14.1%), 1809 moments; refined 307 visits (9.0%), 833 moments.

Per student, all situations S1 to S9 summed: median 30, quartiles 10 to 52, over 306 students.

### E2.3 Moves against the budget (two engine moves a visit, one card, none while a run is in progress, 20 s of quiet)

| move (situation) | candidates (n) | delivered (n) | two moves already (n) | one card already (n) | a run in progress until the student left (n) | no quiet moment before the student left (n) | did it unaided (a run started) (n) | did it unaided (looked) (n) | delivered with priority order (n) |
|---|---|---|---|---|---|---|---|---|---|
| revisit-S9b | 504 | 62 | 254 | 115 | 61 | 12 | 0 | 0 | 348 |
| pose-card-S7 | 1170 | 120 | 706 | 184 | 123 | 37 | 0 | 0 | 188 |
| suggest-S2 | 1376 | 700 | 273 | 88 | 272 | 43 | 0 | 0 | 532 |
| point-display-S4 | 1210 | 527 | 468 | 0 | 0 | 29 | 0 | 186 | 416 |
| point-slider-S1 | 663 | 120 | fewer than 5 | 0 | 0 | withheld | 492 | 0 | 115 |
| offer-first-run-P0 | 1730 | 503 | 0 | 0 | 0 | 42 | 1185 | 0 | 433 |

Cards delivered while a run was in progress: 0 (the scheduler holds a card until the run pauses or ends, so zero by construction; the cost shows as "a run in progress until the student left").

Engine moves delivered per visit (first come, first served):

| page | visits (n) | none (n) | one (n) | two (n) | moves delivered (n) |
|---|---|---|---|---|---|
| a1p7 | 389 | 220 | 116 | 53 | 222 |
| a2p1 | 379 | 194 | 80 | 105 | 290 |
| a2p6 | 388 | 218 | 112 | 58 | 228 |
| a3p4 | 418 | 256 | 140 | 22 | 184 |
| a4p5 | 385 | 191 | 145 | 49 | 243 |
| a4p7 | 371 | 204 | 103 | 64 | 231 |
| a5p2 | 376 | 182 | 146 | 48 | 242 |
| a5p4 | 318 | 227 | 39 | 52 | 143 |
| a5p5 | 376 | 208 | 87 | 81 | 249 |
| all | 3400 | 1900 | 968 | 532 | 2032 |

Candidates per visit before the budget: median 1, quartiles 0 to 2, 6653 in all. Per student, moves delivered: median 7, quartiles 2 to 11.

### E2.4 Plan 014's chooser on the delivered moves (the claims menu: within reach, on the menu, usable now)


Readers as built (L1: natural ends only):

| move | menu move | delivered (n) | accepted (n) | new move (not on the menu), claim within reach (n) | on the menu, not usable now (statement not on the page) (n) | refused: claim already evidenced (reach excludes it) (n) | refused: a gating prerequisite unmet (n) | refused: page cannot reveal the claim (n) |
|---|---|---|---|---|---|---|---|---|
| revisit-S9b | none yet | 62 | 0 | 30 | 0 | withheld | fewer than 5 | 0 |
| pose-card-S7 | pose:flood-card | 120 | fewer than 5 | 0 | 28 | 70 | withheld | 0 |
| suggest-S2 | none yet | 700 | 0 | 345 | 0 | 50 | 264 | 41 |
| point-display-S4 | attend:hazbot | 527 | 102 | 0 | 0 | 353 | 72 | 0 |
| point-slider-S1 | attend:hazbot | 120 | 120 | 0 | 0 | 0 | 0 | 0 |
| offer-first-run-P0 | none yet | 503 | 0 | 503 | 0 | 0 | 0 | 0 |

Readers with seen-enough cuts (L3, B1):

| move | menu move | delivered (n) | accepted (n) | new move (not on the menu), claim within reach (n) | on the menu, not usable now (statement not on the page) (n) | refused: claim already evidenced (reach excludes it) (n) | refused: a gating prerequisite unmet (n) | refused: page cannot reveal the claim (n) |
|---|---|---|---|---|---|---|---|---|
| revisit-S9b | none yet | 62 | 0 | fewer than 5 | 0 | withheld | 0 | 0 |
| pose-card-S7 | pose:flood-card | 120 | fewer than 5 | 0 | withheld | 105 | 7 | 0 |
| suggest-S2 | none yet | 700 | 0 | 360 | 0 | 90 | 211 | 39 |
| point-display-S4 | attend:hazbot | 527 | 0 | 0 | 0 | 527 | 0 | 0 |
| point-slider-S1 | attend:hazbot | 120 | 120 | 0 | 0 | 0 | 0 | 0 |
| offer-first-run-P0 | none yet | 503 | 0 | 503 | 0 | 0 | 0 | 0 |

### E2.5 What the delivered moves are about

| move | effect (n) | condition (n) | interaction (n) | mechanism (n) | whole (n) | no claim named (n) |
|---|---|---|---|---|---|---|
| revisit-S9b | 54 | 8 | 0 | 0 | 0 | 0 |
| pose-card-S7 | 60 | 49 | 6 | fewer than 5 | fewer than 5 | 0 |
| suggest-S2 | 584 | 106 | 9 | fewer than 5 | 0 | 0 |
| point-display-S4 | 257 | 157 | 72 | 21 | 20 | 0 |
| point-slider-S1 | 0 | 0 | 0 | 0 | 0 | 120 |
| offer-first-run-P0 | 0 | 0 | 0 | 0 | 0 | 503 |

Path position of the claim when the move was delivered:

| move | P0 (n) | P1 (n) | P2 (n) | P3 (n) | P4 (n) | P5 (n) | P6 (n) | no claim named (n) |
|---|---|---|---|---|---|---|---|---|
| revisit-S9b | 0 | 0 | 0 | 0 | 38 | 24 | 0 | 0 |
| pose-card-S7 | 0 | 0 | 0 | 0 | 38 | 82 | 0 | 0 |
| suggest-S2 | 0 | 58 | 373 | 220 | 20 | 28 | fewer than 5 | 0 |
| point-display-S4 | 0 | 0 | 0 | 0 | 481 | 44 | fewer than 5 | 0 |
| point-slider-S1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 120 |
| offer-first-run-P0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 503 |

Per claim:

| claim | kind | revisit-S9b (n) | pose-card-S7 (n) | suggest-S2 (n) | point-display-S4 (n) |
|---|---|---|---|---|---|
| ST-F-001 | effect | 0 | fewer than 5 | 172 | 116 |
| ST-F-002 | effect | 0 | 52 | 0 | 75 |
| ST-F-004 | interaction | 0 | 5 | 0 | 46 |
| ST-F-005 | condition | 0 | 0 | 0 | 23 |
| ST-F-006 | condition | 0 | 0 | 0 | 5 |
| ST-F-008 | interaction | 0 | 0 | 9 | 6 |
| ST-F-009 | mechanism | 0 | 0 | 0 | 7 |
| ST-F-010 | effect | 0 | 0 | 0 | fewer than 5 |
| ST-F-011 | condition | 8 | 0 | 101 | 9 |
| ST-F-014 | effect | 54 | fewer than 5 | 87 | 45 |
| ST-F-015 | condition | 0 | 30 | 0 | 63 |
| ST-F-019 | effect | 0 | 0 | 120 | 10 |
| ST-F-020 | effect | 0 | fewer than 5 | 0 | fewer than 5 |
| ST-F-021 | mechanism | 0 | fewer than 5 | fewer than 5 | 14 |
| ST-F-023 | effect | 0 | 0 | 52 | fewer than 5 |
| ST-F-026 | effect | 0 | 0 | 12 | fewer than 5 |
| ST-F-027 | condition | 0 | fewer than 5 | 5 | 38 |
| ST-F-028 | whole | 0 | fewer than 5 | 0 | 20 |
| ST-F-029 | condition | 0 | 18 | 0 | 19 |
| ST-F-030 | effect | 0 | fewer than 5 | 131 | fewer than 5 |
| ST-F-031 | interaction | 0 | fewer than 5 | 0 | 20 |
| ST-F-032 | effect | 0 | 0 | 10 | fewer than 5 |

### E2.6 The interface's "Why?" prompt (answer e2) and evidence request (answer e1), from the coded stand-in stances

| coding of the question | answers with a stance: "Why?" asked (n) | answer already gives a reason (n) | share already giving a reason | saved during a Flood Explorer visit (n) |
|---|---|---|---|---|
| fully | 3073 | 1607 | 52.3% | 783 |
| partly | 1536 | 1212 | 78.9% | 870 |

"Why?" per student (all coded questions): median 16, quartiles 11 to 20; fully coded questions only: median 11, quartiles 8 to 13. Plus one at the opening per student (not in the data) and one per delivered revisit.

Stances the "Why?" would follow, by claim kind and by the stance taken:

| coding | effect (n) | condition (n) | interaction (n) | mechanism (n) | whole (n) | no kind (an about statement) (n) | asserted (n) | denied (n) | hedged (n) |
|---|---|---|---|---|---|---|---|---|---|
| fully | 1787 | 309 | 521 | 510 | 0 | 765 | 3728 | 65 | 99 |
| partly | 986 | 65 | 11 | 361 | 11 | 806 | 2170 | 40 | 30 |

Path position of the claim on its page when the stance was taken:

| coding | P0 (n) | P1 (n) | P2 (n) | P3 (n) | P4 (n) | P5 (n) | P6 (n) | no page that can reveal it (n) |
|---|---|---|---|---|---|---|---|---|
| fully | 497 | 439 | 947 | 184 | 97 | 75 | 126 | 1527 |
| partly | 369 | 138 | 435 | 101 | 20 | 12 | 27 | 1138 |

The evidence request (after an agree or disagree):

| coding | asked (n) | about a claim no Flood Explorer run can show (n) | claim exposed before the stance (n) | of which the answer reports an observation (n) | nothing behind it (n) |
|---|---|---|---|---|---|
| fully | 3793 | 1254 | 294 | 90 | 2245 |
| partly | 2210 | 1122 | 85 | 27 | 1003 |

Where "nothing behind it" stances stood on the claim's path (the run the request's "I haven't seen it yet" would lead to):

| coding | P0 (n) | P1 (n) | P2 (n) | P3 (n) |
|---|---|---|---|---|
| fully | 489 | 424 | 906 | 177 |
| partly | 360 | 136 | 408 | 99 |

Evidence requests by claim kind:

| coding | effect (n) | condition (n) | interaction (n) | mechanism (n) | whole (n) | no kind (an about statement) (n) |
|---|---|---|---|---|---|---|
| fully | 1716 | 307 | 512 | 503 | 0 | 755 |
| partly | 972 | 65 | 11 | 349 | 11 | 802 |

### E2.7 Path positions at page exit (end of the student's last visit to the page), per claim the page can reveal

| page | claim | kind | students (n) | P0 (n) | P1 (n) | P2 (n) | P3 (n) | P4 (n) | P5 (n) | P6 (n) | stated with nothing behind it on this page's questions (n) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| a1p7 | ST-F-001 | effect | 284 | 40 | 70 | 74 | 54 | withheld | fewer than 5 | 33 | 188 |
| a1p7 | ST-F-002 | effect | 284 | 40 | 70 | 74 | 54 | 37 | 9 | 0 | 0 |
| a1p7 | ST-F-004 | interaction | 284 | 40 | 70 | 94 | 71 | fewer than 5 | fewer than 5 | fewer than 5 | 29 |
| a1p7 | ST-F-005 | condition | 284 | withheld | 70 | 100 | 71 | fewer than 5 | 0 | 0 | 0 |
| a1p7 | ST-F-006 | condition | 284 | withheld | 70 | 102 | 71 | fewer than 5 | 0 | 0 | 0 |
| a1p7 | ST-F-008 | interaction | 284 | 40 | 70 | 103 | 71 | 0 | 0 | 0 | 0 |
| a1p7 | ST-F-009 | mechanism | 284 | withheld | 70 | 102 | 71 | 0 | fewer than 5 | 0 | 0 |
| a1p7 | ST-F-011 | condition | 284 | withheld | 70 | 102 | 71 | fewer than 5 | 0 | 0 | 0 |
| a1p7 | ST-F-014 | effect | 284 | 40 | 70 | 103 | 71 | 0 | 0 | 0 | 0 |
| a1p7 | ST-F-015 | condition | 284 | 40 | 70 | 103 | 71 | 0 | 0 | 0 | 0 |
| a1p7 | ST-F-019 | effect | 284 | 40 | 70 | 103 | 71 | 0 | 0 | 0 | 0 |
| a1p7 | ST-F-021 | mechanism | 284 | 40 | 70 | 103 | 71 | 0 | 0 | 0 | 0 |
| a1p7 | ST-F-023 | effect | 284 | 40 | 70 | 103 | 71 | 0 | 0 | 0 | 0 |
| a1p7 | ST-F-026 | effect | 284 | 40 | 70 | 103 | 71 | 0 | 0 | 0 | 0 |
| a1p7 | ST-F-027 | condition | 284 | 40 | 70 | 103 | 71 | 0 | 0 | 0 | 0 |
| a1p7 | ST-F-030 | effect | 284 | 40 | 70 | 103 | 71 | 0 | 0 | 0 | 0 |
| a1p7 | ST-F-032 | effect | 284 | withheld | 70 | 102 | 71 | 0 | fewer than 5 | 0 | 0 |
| a2p1 | ST-F-001 | effect | 291 | 64 | 62 | 71 | 7 | 47 | 40 | 0 | 0 |
| a2p1 | ST-F-002 | effect | 291 | 64 | 62 | 71 | 7 | 47 | 40 | 0 | 0 |
| a2p1 | ST-F-004 | interaction | 291 | 64 | 62 | 82 | 9 | 46 | 28 | 0 | 0 |
| a2p1 | ST-F-005 | condition | 291 | 64 | 62 | 59 | 9 | 42 | 55 | 0 | 0 |
| a2p1 | ST-F-006 | condition | 291 | 64 | 62 | 91 | 9 | 39 | 26 | 0 | 0 |
| a2p1 | ST-F-008 | interaction | 291 | 64 | 62 | 74 | 9 | 32 | 34 | 16 | 189 |
| a2p1 | ST-F-009 | mechanism | 291 | 64 | 62 | 119 | withheld | 34 | fewer than 5 | 0 | 0 |
| a2p1 | ST-F-011 | condition | 291 | 64 | 62 | 152 | 9 | fewer than 5 | fewer than 5 | 0 | 193 |
| a2p1 | ST-F-014 | effect | 291 | 64 | 62 | 156 | 9 | 0 | 0 | 0 | 54 |
| a2p1 | ST-F-015 | condition | 291 | 64 | 62 | 156 | 9 | 0 | 0 | 0 | 0 |
| a2p1 | ST-F-019 | effect | 291 | 64 | 62 | 156 | 9 | 0 | 0 | 0 | 0 |
| a2p1 | ST-F-021 | mechanism | 291 | 64 | 62 | 156 | 9 | 0 | 0 | 0 | 0 |
| a2p1 | ST-F-023 | effect | 291 | 64 | 62 | 156 | 9 | 0 | 0 | 0 | 0 |
| a2p1 | ST-F-026 | effect | 291 | 64 | 62 | 156 | 9 | 0 | 0 | 0 | 170 |
| a2p1 | ST-F-027 | condition | 291 | 64 | 62 | 156 | 9 | 0 | 0 | 0 | 0 |
| a2p1 | ST-F-030 | effect | 291 | 64 | 62 | 156 | 9 | 0 | 0 | 0 | 0 |
| a2p1 | ST-F-032 | effect | 291 | 64 | 62 | 119 | withheld | 34 | fewer than 5 | 0 | 0 |
| a2p6 | ST-F-001 | effect | 281 | 71 | 62 | 138 | 5 | fewer than 5 | fewer than 5 | 0 | 0 |
| a2p6 | ST-F-002 | effect | 281 | 71 | 62 | 138 | 5 | fewer than 5 | fewer than 5 | 0 | 0 |
| a2p6 | ST-F-004 | interaction | 281 | 71 | 62 | 121 | 5 | 9 | 13 | 0 | 0 |
| a2p6 | ST-F-005 | condition | 281 | 71 | 62 | 142 | withheld | 0 | fewer than 5 | 0 | 0 |
| a2p6 | ST-F-006 | condition | 281 | 71 | 62 | 143 | 5 | 0 | 0 | 0 | 0 |
| a2p6 | ST-F-008 | interaction | 281 | 71 | 62 | 143 | 5 | 0 | 0 | 0 | 0 |
| a2p6 | ST-F-009 | mechanism | 281 | 71 | 62 | 143 | 5 | 0 | 0 | 0 | 0 |
| a2p6 | ST-F-010 | effect | 281 | 71 | 62 | 140 | withheld | 0 | fewer than 5 | 0 | 0 |
| a2p6 | ST-F-011 | condition | 281 | 71 | 62 | 84 | 5 | 11 | 36 | 12 | 65 |
| a2p6 | ST-F-014 | effect | 281 | 71 | 62 | 143 | 5 | 0 | 0 | 0 | 217 |
| a2p6 | ST-F-015 | condition | 281 | 71 | 62 | 143 | 5 | 0 | 0 | 0 | 0 |
| a2p6 | ST-F-019 | effect | 281 | 71 | 62 | 143 | 5 | 0 | 0 | 0 | 0 |
| a2p6 | ST-F-020 | effect | 281 | 71 | 62 | 143 | 5 | 0 | 0 | 0 | 0 |
| a2p6 | ST-F-021 | mechanism | 281 | 71 | 62 | 143 | 5 | 0 | 0 | 0 | 0 |
| a2p6 | ST-F-023 | effect | 281 | 71 | 62 | 143 | 5 | 0 | 0 | 0 | 0 |
| a2p6 | ST-F-026 | effect | 281 | 71 | 62 | 143 | 5 | 0 | 0 | 0 | 97 |
| a2p6 | ST-F-027 | condition | 281 | 71 | 62 | 143 | 5 | 0 | 0 | 0 | 0 |
| a2p6 | ST-F-030 | effect | 281 | 71 | 62 | 143 | 5 | 0 | 0 | 0 | 0 |
| a2p6 | ST-F-032 | effect | 281 | 71 | 62 | 143 | 5 | 0 | 0 | 0 | 0 |
| a3p4 | ST-F-001 | effect | 281 | 142 | withheld | 92 | 24 | fewer than 5 | 0 | 0 | 0 |
| a3p4 | ST-F-002 | effect | 281 | 142 | withheld | 92 | 24 | fewer than 5 | 0 | 0 | 0 |
| a3p4 | ST-F-004 | interaction | 281 | 142 | withheld | 91 | 26 | 0 | fewer than 5 | 0 | 0 |
| a3p4 | ST-F-005 | condition | 281 | 142 | 21 | 92 | 26 | 0 | 0 | 0 | 0 |
| a3p4 | ST-F-006 | condition | 281 | 142 | 21 | 92 | 26 | 0 | 0 | 0 | 0 |
| a3p4 | ST-F-008 | interaction | 281 | 142 | 21 | 92 | 26 | 0 | 0 | 0 | 0 |
| a3p4 | ST-F-009 | mechanism | 281 | 142 | 21 | 92 | 26 | 0 | 0 | 0 | 0 |
| a3p4 | ST-F-010 | effect | 281 | 142 | 21 | 92 | 26 | 0 | 0 | 0 | 0 |
| a3p4 | ST-F-011 | condition | 281 | 142 | 21 | 92 | 26 | 0 | 0 | 0 | 0 |
| a3p4 | ST-F-014 | effect | 281 | 142 | 21 | 81 | 24 | 10 | fewer than 5 | fewer than 5 | 154 |
| a3p4 | ST-F-015 | condition | 281 | 142 | withheld | 91 | 26 | fewer than 5 | 0 | 0 | 0 |
| a3p4 | ST-F-019 | effect | 281 | 142 | 21 | 92 | 26 | 0 | 0 | 0 | 198 |
| a3p4 | ST-F-020 | effect | 281 | 142 | 21 | 92 | 26 | 0 | 0 | 0 | 0 |
| a3p4 | ST-F-021 | mechanism | 281 | 142 | 21 | 92 | 26 | 0 | 0 | 0 | 0 |
| a3p4 | ST-F-023 | effect | 281 | 142 | 21 | 92 | 26 | 0 | 0 | 0 | 0 |
| a3p4 | ST-F-026 | effect | 281 | 142 | 21 | 92 | 26 | 0 | 0 | 0 | 0 |
| a3p4 | ST-F-027 | condition | 281 | 142 | withheld | 91 | 26 | fewer than 5 | 0 | 0 | 0 |
| a3p4 | ST-F-030 | effect | 281 | 142 | 21 | 92 | 26 | 0 | 0 | 0 | 0 |
| a3p4 | ST-F-032 | effect | 281 | 142 | 21 | 92 | 26 | 0 | 0 | 0 | 86 |
| a4p5 | ST-F-001 | effect | 283 | 63 | 39 | 129 | 43 | withheld | fewer than 5 | 0 | 0 |
| a4p5 | ST-F-002 | effect | 283 | 63 | 39 | 129 | 43 | withheld | fewer than 5 | 0 | 0 |
| a4p5 | ST-F-004 | interaction | 283 | 63 | withheld | 137 | 43 | fewer than 5 | 0 | 0 | 0 |
| a4p5 | ST-F-005 | condition | 283 | 63 | 39 | 138 | 43 | 0 | 0 | 0 | 0 |
| a4p5 | ST-F-006 | condition | 283 | 63 | 39 | 138 | 43 | 0 | 0 | 0 | 0 |
| a4p5 | ST-F-008 | interaction | 283 | 63 | 39 | 138 | 43 | 0 | 0 | 0 | 0 |
| a4p5 | ST-F-009 | mechanism | 283 | 63 | withheld | 137 | 43 | 0 | fewer than 5 | 0 | 0 |
| a4p5 | ST-F-010 | effect | 283 | 63 | 39 | 135 | 43 | fewer than 5 | fewer than 5 | 0 | 0 |
| a4p5 | ST-F-011 | condition | 283 | 63 | 39 | 138 | 43 | 0 | 0 | 0 | 0 |
| a4p5 | ST-F-014 | effect | 283 | 63 | 39 | 124 | 32 | 15 | 10 | 0 | 0 |
| a4p5 | ST-F-015 | condition | 283 | 63 | 39 | 138 | 43 | 0 | 0 | 0 | 0 |
| a4p5 | ST-F-019 | effect | 283 | 63 | 39 | 129 | 38 | fewer than 5 | fewer than 5 | 9 | 149 |
| a4p5 | ST-F-020 | effect | 283 | 63 | 39 | 132 | 40 | fewer than 5 | withheld | 0 | 0 |
| a4p5 | ST-F-021 | mechanism | 283 | 63 | 39 | 127 | 39 | 5 | 10 | 0 | 28 |
| a4p5 | ST-F-023 | effect | 283 | 63 | 39 | 131 | 39 | fewer than 5 | fewer than 5 | fewer than 5 | 74 |
| a4p5 | ST-F-026 | effect | 283 | 63 | 39 | 138 | 43 | 0 | 0 | 0 | 0 |
| a4p5 | ST-F-027 | condition | 283 | 63 | 39 | 138 | 43 | 0 | 0 | 0 | 0 |
| a4p5 | ST-F-029 | condition | 283 | 63 | 39 | 138 | 43 | 0 | 0 | 0 | 0 |
| a4p5 | ST-F-030 | effect | 283 | 63 | 39 | 129 | 38 | 6 | withheld | fewer than 5 | 174 |
| a4p5 | ST-F-032 | effect | 283 | 63 | withheld | 137 | 43 | 0 | fewer than 5 | 0 | 0 |
| a4p7 | ST-F-001 | effect | 279 | 82 | 51 | 64 | 17 | 26 | 39 | 0 | 0 |
| a4p7 | ST-F-002 | effect | 279 | 82 | 51 | 64 | 17 | 26 | 39 | 0 | 0 |
| a4p7 | ST-F-004 | interaction | 279 | 82 | 51 | 108 | withheld | fewer than 5 | 0 | 0 | 0 |
| a4p7 | ST-F-005 | condition | 279 | 82 | 51 | 109 | 37 | 0 | 0 | 0 | 0 |
| a4p7 | ST-F-006 | condition | 279 | 82 | 51 | 109 | 37 | 0 | 0 | 0 | 0 |
| a4p7 | ST-F-008 | interaction | 279 | 82 | 51 | 109 | 37 | 0 | 0 | 0 | 0 |
| a4p7 | ST-F-009 | mechanism | 279 | 82 | 51 | 109 | 37 | 0 | 0 | 0 | 0 |
| a4p7 | ST-F-010 | effect | 279 | 82 | 51 | 107 | withheld | 0 | fewer than 5 | 0 | 0 |
| a4p7 | ST-F-011 | condition | 279 | 82 | 51 | 109 | 37 | 0 | 0 | 0 | 0 |
| a4p7 | ST-F-014 | effect | 279 | 82 | 51 | 104 | 35 | fewer than 5 | fewer than 5 | 0 | 0 |
| a4p7 | ST-F-015 | condition | 279 | 82 | 51 | 109 | 37 | 0 | 0 | 0 | 0 |
| a4p7 | ST-F-019 | effect | 279 | 82 | 51 | 101 | 33 | fewer than 5 | withheld | 0 | 0 |
| a4p7 | ST-F-020 | effect | 279 | 82 | 51 | 106 | 35 | fewer than 5 | fewer than 5 | 0 | 0 |
| a4p7 | ST-F-021 | mechanism | 279 | 82 | 51 | 88 | 30 | 9 | 19 | 0 | 0 |
| a4p7 | ST-F-023 | effect | 279 | 82 | 51 | 105 | 35 | fewer than 5 | fewer than 5 | fewer than 5 | 41 |
| a4p7 | ST-F-026 | effect | 279 | 82 | 51 | 109 | 37 | 0 | 0 | 0 | 0 |
| a4p7 | ST-F-027 | condition | 279 | 82 | 51 | 109 | 37 | 0 | 0 | 0 | 0 |
| a4p7 | ST-F-029 | condition | 279 | 82 | 51 | 109 | 37 | 0 | 0 | 0 | 0 |
| a4p7 | ST-F-030 | effect | 279 | 82 | 51 | 101 | 33 | fewer than 5 | withheld | 0 | 0 |
| a4p7 | ST-F-032 | effect | 279 | 82 | 51 | 109 | 37 | 0 | 0 | 0 | 0 |
| a5p2 | ST-F-001 | effect | 284 | 70 | 11 | 40 | 149 | withheld | fewer than 5 | 0 | 0 |
| a5p2 | ST-F-002 | effect | 284 | 70 | 11 | 40 | 149 | withheld | fewer than 5 | 0 | 0 |
| a5p2 | ST-F-004 | interaction | 284 | 70 | withheld | 43 | 159 | fewer than 5 | 0 | 0 | 0 |
| a5p2 | ST-F-005 | condition | 284 | 70 | 11 | 44 | 159 | 0 | 0 | 0 | 0 |
| a5p2 | ST-F-006 | condition | 284 | 70 | 11 | 44 | 159 | 0 | 0 | 0 | 0 |
| a5p2 | ST-F-008 | interaction | 284 | 70 | 11 | 44 | 159 | 0 | 0 | 0 | 0 |
| a5p2 | ST-F-009 | mechanism | 284 | 70 | 11 | 44 | 159 | 0 | 0 | 0 | 0 |
| a5p2 | ST-F-010 | effect | 284 | 70 | withheld | 42 | 159 | fewer than 5 | 0 | 0 | 0 |
| a5p2 | ST-F-011 | condition | 284 | 70 | 11 | 44 | 159 | 0 | 0 | 0 | 0 |
| a5p2 | ST-F-014 | effect | 284 | 70 | 11 | 40 | 135 | 16 | 12 | 0 | 0 |
| a5p2 | ST-F-015 | condition | 284 | 70 | withheld | 44 | 158 | fewer than 5 | 0 | 0 | 0 |
| a5p2 | ST-F-019 | effect | 284 | 70 | 11 | 44 | 159 | 0 | 0 | 0 | 0 |
| a5p2 | ST-F-020 | effect | 284 | 70 | 11 | 44 | 159 | 0 | 0 | 0 | 0 |
| a5p2 | ST-F-021 | mechanism | 284 | 70 | 11 | 44 | 159 | 0 | 0 | 0 | 0 |
| a5p2 | ST-F-023 | effect | 284 | 70 | 11 | 44 | 159 | 0 | 0 | 0 | 0 |
| a5p2 | ST-F-026 | effect | 284 | 70 | 11 | 39 | 159 | 5 | 0 | 0 | 0 |
| a5p2 | ST-F-027 | condition | 284 | 70 | 11 | 44 | 159 | 0 | 0 | 0 | 0 |
| a5p2 | ST-F-028 | whole | 284 | 70 | 11 | 41 | 159 | fewer than 5 | fewer than 5 | 0 | 0 |
| a5p2 | ST-F-029 | condition | 284 | 70 | 11 | 44 | 159 | 0 | 0 | 0 | 0 |
| a5p2 | ST-F-030 | effect | 284 | 70 | 11 | 44 | 159 | 0 | 0 | 0 | 0 |
| a5p2 | ST-F-032 | effect | 284 | 70 | 11 | 44 | 159 | 0 | 0 | 0 | 0 |
| a5p4 | ST-F-001 | effect | 250 | 127 | 25 | 82 | withheld | fewer than 5 | 0 | 0 | 0 |
| a5p4 | ST-F-002 | effect | 250 | 127 | 25 | 82 | withheld | fewer than 5 | 0 | 0 | 0 |
| a5p4 | ST-F-004 | interaction | 250 | 127 | 25 | 84 | 14 | 0 | 0 | 0 | 0 |
| a5p4 | ST-F-005 | condition | 250 | 127 | 25 | 84 | 14 | 0 | 0 | 0 | 0 |
| a5p4 | ST-F-006 | condition | 250 | 127 | 25 | 84 | 14 | 0 | 0 | 0 | 0 |
| a5p4 | ST-F-008 | interaction | 250 | 127 | 25 | 84 | 14 | 0 | 0 | 0 | 0 |
| a5p4 | ST-F-009 | mechanism | 250 | 127 | 25 | 84 | 14 | 0 | 0 | 0 | 0 |
| a5p4 | ST-F-010 | effect | 250 | 127 | 25 | 84 | 14 | 0 | 0 | 0 | 0 |
| a5p4 | ST-F-011 | condition | 250 | 127 | 25 | 84 | 14 | 0 | 0 | 0 | 0 |
| a5p4 | ST-F-014 | effect | 250 | 127 | 25 | 83 | withheld | 0 | 0 | fewer than 5 | 37 |
| a5p4 | ST-F-015 | condition | 250 | 127 | 25 | 41 | withheld | 44 | fewer than 5 | 0 | 0 |
| a5p4 | ST-F-019 | effect | 250 | 127 | 25 | 84 | 14 | 0 | 0 | 0 | 0 |
| a5p4 | ST-F-020 | effect | 250 | 127 | 25 | 84 | 14 | 0 | 0 | 0 | 0 |
| a5p4 | ST-F-021 | mechanism | 250 | 127 | 25 | 84 | 14 | 0 | 0 | 0 | 0 |
| a5p4 | ST-F-023 | effect | 250 | 127 | 25 | 84 | 14 | 0 | 0 | 0 | 0 |
| a5p4 | ST-F-026 | effect | 250 | 127 | 25 | 84 | 14 | 0 | 0 | 0 | 0 |
| a5p4 | ST-F-027 | condition | 250 | 127 | 25 | 38 | 10 | 45 | fewer than 5 | fewer than 5 | 30 |
| a5p4 | ST-F-028 | whole | 250 | 127 | 25 | 35 | withheld | 52 | fewer than 5 | 0 | 0 |
| a5p4 | ST-F-029 | condition | 250 | 127 | 25 | 84 | 14 | 0 | 0 | 0 | 0 |
| a5p4 | ST-F-030 | effect | 250 | 127 | 25 | 84 | 14 | 0 | 0 | 0 | 0 |
| a5p4 | ST-F-032 | effect | 250 | 127 | 25 | 84 | 14 | 0 | 0 | 0 | 0 |
| a5p5 | ST-F-001 | effect | 282 | 87 | 44 | 116 | 28 | withheld | fewer than 5 | 0 | 0 |
| a5p5 | ST-F-002 | effect | 282 | 87 | 44 | 116 | 28 | withheld | fewer than 5 | 0 | 0 |
| a5p5 | ST-F-004 | interaction | 282 | 87 | 44 | 122 | 29 | 0 | 0 | 0 | 0 |
| a5p5 | ST-F-005 | condition | 282 | 87 | 44 | 122 | 29 | 0 | 0 | 0 | 0 |
| a5p5 | ST-F-006 | condition | 282 | 87 | 44 | 122 | 29 | 0 | 0 | 0 | 0 |
| a5p5 | ST-F-008 | interaction | 282 | 87 | 44 | 122 | 29 | 0 | 0 | 0 | 0 |
| a5p5 | ST-F-009 | mechanism | 282 | 87 | 44 | 122 | withheld | fewer than 5 | 0 | 0 | 0 |
| a5p5 | ST-F-010 | effect | 282 | 87 | 44 | 121 | withheld | 0 | fewer than 5 | 0 | 0 |
| a5p5 | ST-F-011 | condition | 282 | 87 | 44 | 122 | 29 | 0 | 0 | 0 | 0 |
| a5p5 | ST-F-014 | effect | 282 | 87 | 44 | 122 | 29 | 0 | 0 | 0 | 18 |
| a5p5 | ST-F-015 | condition | 282 | 87 | 44 | 70 | 16 | 42 | 23 | 0 | 0 |
| a5p5 | ST-F-019 | effect | 282 | 87 | 44 | 114 | 23 | 5 | 9 | 0 | 16 |
| a5p5 | ST-F-020 | effect | 282 | 87 | 44 | 118 | 29 | fewer than 5 | fewer than 5 | 0 | 0 |
| a5p5 | ST-F-021 | mechanism | 282 | 87 | 44 | 100 | 22 | 14 | 15 | 0 | 0 |
| a5p5 | ST-F-023 | effect | 282 | 87 | 44 | 118 | 29 | fewer than 5 | fewer than 5 | 0 | 8 |
| a5p5 | ST-F-026 | effect | 282 | 87 | 44 | 122 | 29 | 0 | 0 | 0 | 13 |
| a5p5 | ST-F-027 | condition | 282 | 87 | 44 | 120 | withheld | fewer than 5 | 0 | 0 | 0 |
| a5p5 | ST-F-028 | whole | 282 | 87 | 44 | 115 | 26 | withheld | fewer than 5 | 0 | 8 |
| a5p5 | ST-F-029 | condition | 282 | 87 | 44 | 66 | 16 | 32 | 37 | 0 | 0 |
| a5p5 | ST-F-030 | effect | 282 | 87 | 44 | 114 | 23 | 5 | 9 | 0 | 8 |
| a5p5 | ST-F-031 | interaction | 282 | 87 | 44 | 74 | 18 | 30 | 29 | 0 | 9 |
| a5p5 | ST-F-032 | effect | 282 | 87 | 44 | 122 | withheld | fewer than 5 | 0 | 0 | 0 |

Paths by claim kind (per student: the best position reached on any page for any claim of that kind; "followed" = reached the evidence, P4 or above):

| kind | students (n) | followed (best P6) (n) | followed (best P5) (n) | followed (best P4) (n) | left at P3 (n) | left at P2 (n) | left at P1 (n) | left at P0 (n) |
|---|---|---|---|---|---|---|---|---|
| effect | 306 | 41 | 64 | 51 | 63 | 32 | 23 | 32 |
| condition | 306 | 15 | 91 | 41 | 70 | 34 | 23 | 32 |
| interaction | 306 | 18 | 64 | 46 | 89 | 34 | 23 | 32 |
| mechanism | 306 | 0 | 39 | 37 | 138 | 37 | 23 | 32 |
| whole | 297 | 0 | 5 | 54 | 112 | 39 | 19 | 68 |

<!-- END GENERATED TABLES -->

## What this means for the build plan (inferred)

- The situations table is usable as the design proposes it, with M1 to M9 settled first; M1 (the chooser's reach
  check) and M2 (priority) change the most.
- The interface's prompts are where most of the asking happens: about 16 "Why?" and 20 evidence requests per student
  over the coded questions, against 7 engine moves. Whether that is too much is the owner's to judge; it is the reason
  M3 matters.
- The data supports the design's emphasis: exposure is rare at the moment of stating (8% of evidence requests follow an
  exposure), so "I haven't seen it yet" and the run it names would be the commonest path.
