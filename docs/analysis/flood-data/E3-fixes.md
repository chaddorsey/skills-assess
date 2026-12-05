# E3: E2's nine misfires as switches in the offline check (plan 018, unit H1)

Written 2026-12-05 by Claude Opus 5.5 for the orchestrator (Claude Fable 5.2). Plan:
`docs/plans/2026-12-05-018-feat-flood-engine-and-scaffolding-build-plan.md`, sections "The situations table, and the
fix for each E2 misfire" and "H1". Completion note: `docs/completion/018-H1.md`. **Analysis only: no product code
changed.** Aggregates only; counts from 1 to 4 print as "fewer than 5".

## How to rerun

```bash
cd apps/activity && HAZBOT_E2_FIXES=<list> HAZBOT_FLOOD_DATA=/Users/chaddorsey/hazbot-data/flood npx vitest run --maxWorkers=3 src/sims/flooding-model/data-replay/e2-offline.test.ts
# <list>: "" (no fix), M1 .. M9 one at a time, all, and all,D7-signs; each writes analysis/e3-out/<fixes>/
cd ../.. && node tools/flood-data/e2-render.mjs --dir e3-out/all --checks e3-out --only 2-6 --doc docs/analysis/flood-data/E3-fixes.md --report
```

`HAZBOT_E2_FIXES` unset runs E2 exactly as before, into `analysis/e2-out/`. Set (even empty), the output goes to
`analysis/e3-out/<fixes>/` (`none`, `M1`, …, `all`, `all+D7-signs`). The harness inputs are E2's (B0's records, B1's
curves, the C1 merged codes, C3's page visits) and the repository's claims map, paths, statements and
`claim-kinds.json`. **The runs below were made on a snapshot of commit `9b4fe3f` with this unit's harness**, because
another unit had uncommitted edits to the store in the worktree at the time. That unit then committed them as
`7008ba8` (ST-F-042, the reason claim of ST-F-032): rerun at `7008ba8`, every switch's aggregates are identical to
those below except one added line in the `claimKinds` listing (`"ST-F-042": "mechanism"`), so with no fix the sha1 is
then `43a2ba1dc2f04df87e27096f2c8db1bccd79f583`, not E2's `a59e7b5b…`; no count changes (completion note).

## What each switch does in the harness (the plan's rule, nothing more)

| Switch | Rule as built in the harness |
|---|---|
| M1 (D3 (a), TD6) | A delivered revisit, S7 card or S4 point (all made at a seen-enough moment, about its claim) is checked by the moment check instead of reach: the page can reveal the claim (`in-full`, `in-part-only` or `separate-page-piece`); the move is on a menu derived with the within-reach assertion skipped for that claim only; channels and not-now unchanged. A revisit (no menu move yet) passes when the page can reveal the claim. |
| M2 (D5) | The budget admits candidates in the order revisit, S7, S2, S4, S1, P0, then time. |
| M3 (D6) | The evidence request is counted only after a stance on a claim with a claim record whose reveal is not `cannot-show` (`FLOOD_CLAIM_MAP`); "Why?" is unchanged. |
| M4 (D7, the plan's reading) | A claim and its counterpart (`see-counterpart`) are one target: at a moment, one S7 card for the pair when neither has a stance (the knowledge side when both are poseable on the page, else the poseable side, else the knowledge side) and one S4 point (knowledge side); revisits per member with a stance, as before. |
| M5 (TD7) | For S4, the claim's display already showing (the current tab; the graph on load) counts as attention. |
| M6 (D8) | A card held by a run when the student leaves is offered at the next entry to the page (`returned`). The other half, "a card at a pause past the peak", changes nothing here: E2's harness already treats every pause as "not running" (see "What the switches showed", item 4). |
| M7 (TD8) | A revisit names S9b as its situation even when the earlier stance disagrees; S9 and S6 stay recorded facts. |
| M8 (D9) | P0 kept as proposed: the switch changes nothing. |
| M9 (TD8) | S2 looks only at stand-in answers coded with exactly one claim. |
| D7-signs (D7, second half; reported apart) | Counts the delivered S7 cards for which an approved sibling sign pair exists on that page (a triad not retired, serving the card's claim, offered on the page, with at least two signs of approved wording, one of them the claim). It changes no delivery. |

## What the switches showed

1. **Seven of nine fixes meet their regression check exactly** (table E3.0): M1, M2, M4, M5, M6, M7, M8. With no
   fix the aggregates are byte-identical to E2's (`a59e7b5b…`).
2. **M3 does not meet its cells (bail-out).** The plan's rule ("reveal not `cannot-show`, and a claim record") asks
   the evidence request after 2,739 stances on fully coded questions and 1,106 on partly coded ones, and 200 and 18 of
   them are counted "about a claim no Flood Explorer run can show"; the plan's cells are 2,539, 1,088 and 0. The
   difference is ST-F-034 (the water table reaching the surface): its reveal has conditions (the water-table line,
   which F1 is to add as its seen-enough condition), but E2's harness counts it as a claim no run can show because the
   logs cannot show the water-table line. The cells equal E2's arithmetic for the harness's own reading
   (3,793 − 1,254 = 2,539; 2,210 − 1,122 = 1,088). Which reading is meant is not decided here.
3. **M9 does not meet its cells (bail-out).** With S2 restricted to single-claim answers, `suggest-S2` refusals of
   the kind "page cannot reveal the claim" are 72 under L1 and 66 under L3 (E2: 41 and 39); the plan's cells are 0.
   Traced: every such refusal in E2 and nearly every one under M9 is reach's page reason `in-part-only` (the page
   offers only part of the claim's conditions), with fewer than 5 `instruction-cannot-reveal` under M9; none comes
   from picking the wrong claim of a multi-claim answer. Narrowing the stance does not touch them.
4. **E2's model shows cards at any pause.** The harness's "running" ends at every pause, so cards were already shown
   at pauses in E2. With E2's rules (the M8 run), 56 cards were delivered at a pause not past the peak and 277 past
   it; with every fix on, 76 and 318 (held cards offered at a return land on a run left open, which the harness also
   counts as a pause). The product's rule (C4: a paused run is a run in progress; D8: a card only at a pause past the
   peak) is stricter, so H2 (the product's scheduler) should expect fewer cards at pauses than these tables.
5. **D7's second half (E3.1):** with every fix on, an approved sibling sign pair exists on the page for 84 of the 190
   delivered S7 cards. Note that the menu's `pose:sibling-sign` is offered only on wildfire's causal pages today
   (`claim-moves.ts`, `where: [CAUSAL]`), so on a flood page the chooser would refuse it; the count says how many
   cards the owner's preference would touch, not that the move exists.
6. **Every fix on** (tables E2.2 to E2.6 below): 1,920 of 5,708 candidate moves delivered, admitted in the priority
   order (M2), so the "delivered" and "delivered with priority order" columns of E2.3 agree and the per-visit table's
   "first come, first served" label does not apply to this run; revisits 351; the chooser accepts all but fewer than 5
   of the 260 S4 points and 122 of the 190 S7 cards (most of the rest are on the menu but their statement is not on the
   page); no "claim already evidenced" refusal remains on moment moves. "Why?" counts are E2's; per the owner's D16
   there is no "Why?" at the opening, and none is added.

## Tables (generated)

<!-- BEGIN GENERATED TABLES -->

### E3.0 Each fix alone against its regression check

| fix | check | expected (plan 018) | measured | result |
|---|---|---|---|---|
| none | sha1 of e2-aggregates.json | a59e7b5b68977675ebf53bdad7c181985a6d39ac | a59e7b5b68977675ebf53bdad7c181985a6d39ac | met |
| M1 | L1 revisit-S9b: refused, claim already evidenced | 0 | 0 | met |
| M1 | L1 pose-card-S7: refused, claim already evidenced | 0 | 0 | met |
| M1 | L1 point-display-S4: refused, claim already evidenced | 0 | 0 | met |
| M1 | L3 revisit-S9b: refused, claim already evidenced | 0 | 0 | met |
| M1 | L3 pose-card-S7: refused, claim already evidenced | 0 | 0 | met |
| M1 | L3 point-display-S4: refused, claim already evidenced | 0 | 0 | met |
| M1 | L3 point-display-S4: accepted | greater than 0 | greater than 0 | met |
| M2 | revisit-S9b: delivered | 348 | 348 | met |
| M2 | pose-card-S7: delivered | 188 | 188 | met |
| M2 | suggest-S2: delivered | 532 | 532 | met |
| M2 | point-display-S4: delivered | 416 | 416 | met |
| M2 | point-slider-S1: delivered | 115 | 115 | met |
| M2 | offer-first-run-P0: delivered | 433 | 433 | met |
| M3 | evidence request asked (fully) | 2539 | 2739 | **not met** |
| M3 | evidence request asked (partly) | 1088 | 1106 | **not met** |
| M3 | asked about a claim no Flood Explorer run can show (fully) | 0 | 200 | **not met** |
| M3 | asked about a claim no Flood Explorer run can show (partly) | 0 | 18 | **not met** |
| M3 | "Why?" answers with a stance (fully) | 3073 | 3073 | met |
| M3 | "Why?" answers with a stance (partly) | 1536 | 1536 | met |
| M4 | visits with candidate S7 moves for both members of a pair at one moment | 0 | 0 | met |
| M4 | visits with candidate S4 moves for both members of a pair at one moment | 0 | 0 | met |
| M4 | visits with delivered S7 moves for both members of a pair at one moment | 0 | 0 | met |
| M4 | visits with delivered S4 moves for both members of a pair at one moment | 0 | 0 | met |
| M4 | pose-card-S7 candidates | fewer than 1170 | 930 | met |
| M5 | S4 visits | 307 | 307 | met |
| M5 | S4 moments (fires) | 833 | 833 | met |
| M6 | cards held by a run in progress until the student left (three card rows) | fewer than 456 | 412 | met |
| M6 | cards delivered while a run was running (not paused) | 0 | 0 | met |
| M7 | delivered moves naming S9 as their situation | 0 | 0 | met |
| M7 | delivered moves naming S6 as their situation | 0 | 0 | met |
| M7 | S9 fact (fires) | 30 | 30 | met |
| M7 | S6 fact (fires) | 102 | 102 | met |
| M7 | revisit-S9b candidates | 504 | 504 | met |
| M8 | offer-first-run-P0 delivered | 503 | 503 | met |
| M9 | L1 suggest-S2: refused, page cannot reveal the claim | 0 | 72 | **not met** |
| M9 | L3 suggest-S2: refused, page cannot reveal the claim | 0 | 66 | **not met** |

### E3.1 D7, second half: an approved sibling sign pair in place of the card (with every fix on)

| what | count (n) | denominator (n) |
|---|---|---|
| S7 cards delivered that an approved sibling sign pair on the page would replace | 84 | 190 S7 cards delivered |
| S7 candidates with such a pair | 545 | 937 S7 candidates |

### E2.2 Situations: how often each holds, per page visit and per student

| situation | what | rests on | visits (n) | share of 3400 visits | flag (design section 13: under 5% or over 60%) | students (n), of 306 | fires (n) |
|---|---|---|---|---|---|---|---|
| S8 | claim stated, nothing behind it | coded stand-in | 1068 | 31.4% |  | 274 | 1912 |
| S2 | run ended or cut without the stance claim's evidence | coded stand-in + record | 1297 | 38.1% |  | 239 | 2913 |
| S7 | seen-enough moment, no stance on the claim | record (+ coded for "no stance") | 394 | 11.6% |  | 160 | 1702 |
| S9b | seen-enough moment for a claim with an earlier stance | coded stand-in + record | 401 | 11.8% |  | 156 | 865 |
| S9 | of S9b, the earlier stance disagrees with the run | coded stand-in + record | 16 | 0.5% | under 5% | 12 | 30 |
| S4 | seen-enough moment with no attention signal (as proposed) | record | 307 | 9.0% |  | 154 | 651 |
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
| S2 | 38.8% | 48.0% | 47.7% | 22.0% | 40.5% | 34.0% | 54.3% | 23.3% | 33.8% |
| S7 | 4.1% | 31.1% | 7.2% | — | 6.2% | 8.9% | 1.9% | 19.2% | 27.9% |
| S9b | 11.1% | 26.1% | 13.7% | 3.6% | 10.9% | 19.7% | 12.2% | — | 6.9% |
| S9 | — | 0.0% | — | — | — | — | — | 0.0% | 0.0% |
| S4 | 10.8% | 23.0% | 6.4% | — | 6.0% | 12.4% | 3.2% | — | 17.6% |
| S1 | 20.3% | 28.8% | 24.7% | 5.7% | 15.8% | 16.2% | 10.1% | 2.8% | 12.8% |
| S1 (left open, acted on at return) | 8.0% | 5.3% | 7.0% | 4.5% | 6.0% | 3.8% | 2.1% | 4.1% | 2.9% |
| left a run open, not past the peak | 37.8% | 37.7% | 32.2% | 15.8% | 23.4% | 24.3% | 16.0% | 13.2% | 19.4% |
| S3 | 23.4% | 2.6% | 1.5% | 8.4% | 14.5% | 10.2% | 50.3% | 6.0% | 10.4% |
| S5 | 3.9% | 10.3% | 4.1% | 22.5% | 8.3% | 3.8% | 5.3% | 6.0% | 2.1% |
| S6 | 10.0% | 0.0% | 0.0% | 1.7% | 6.5% | — | 0.0% | — | — |
| P0 (no run yet, after a first act) | 40.9% | 49.3% | 52.1% | 42.3% | 57.9% | 55.8% | 56.6% | 40.6% | 62.0% |

S4 as proposed against S4 refined (the claim's display already showing counts as attention; the graph tab is open on load): proposed 480 visits (14.1%), 1809 moments; refined 307 visits (9.0%), 833 moments.

Per student, all situations S1 to S9 summed: median 28, quartiles 10 to 45, over 306 students.

### E2.3 Moves against the budget (two engine moves a visit, one card, none while a run is in progress, 20 s of quiet)

| move (situation) | candidates (n) | delivered (n) | two moves already (n) | one card already (n) | a run in progress until the student left (n) | held: offered at the next entry (n) | no quiet moment before the student left (n) | did it unaided (a run started) (n) | did it unaided (looked) (n) | delivered with priority order (n) |
|---|---|---|---|---|---|---|---|---|---|---|
| revisit-S9b | 507 | 351 | 0 | 83 | 58 | fewer than 5 | withheld | 0 | 0 | 351 |
| pose-card-S7 | 937 | 190 | 0 | 617 | 93 | 7 | 30 | 0 | 0 | 190 |
| suggest-S2 | 1409 | 546 | 0 | 543 | 237 | 36 | 47 | 0 | 0 | 546 |
| point-display-S4 | 462 | 260 | 105 | 0 | 0 | 0 | 8 | 0 | 89 | 260 |
| point-slider-S1 | 663 | 117 | 7 | 0 | 0 | 0 | 47 | 492 | 0 | 117 |
| offer-first-run-P0 | 1730 | 456 | 47 | 0 | 0 | 0 | 42 | 1185 | 0 | 456 |

Cards delivered while a run was in progress: 0 (the scheduler holds a card until the run pauses or ends, so zero by construction; the cost shows as "a run in progress until the student left").

Engine moves delivered per visit (first come, first served):

| page | visits (n) | none (n) | one (n) | two (n) | moves delivered (n) |
|---|---|---|---|---|---|
| a1p7 | 389 | 220 | 117 | 52 | 221 |
| a2p1 | 379 | 195 | 96 | 88 | 272 |
| a2p6 | 388 | 217 | 115 | 56 | 227 |
| a3p4 | 418 | 256 | 144 | 18 | 180 |
| a4p5 | 385 | 192 | 148 | 45 | 238 |
| a4p7 | 371 | 204 | 105 | 62 | 229 |
| a5p2 | 376 | 182 | 164 | 30 | 224 |
| a5p4 | 318 | 227 | 81 | 10 | 101 |
| a5p5 | 376 | 210 | 104 | 62 | 228 |
| all | 3400 | 1903 | 1074 | 423 | 1920 |

Candidates per visit before the budget: median 1, quartiles 0 to 2, 5708 in all. Per student, moves delivered: median 6, quartiles 2 to 10.

### E2.4 Plan 014's chooser on the delivered moves (the claims menu: within reach, on the menu, usable now)


Readers as built (L1: natural ends only):

| move | menu move | delivered (n) | accepted (n) | new move (not on the menu), claim within reach (n) | new move (not on the menu), moment check passed (n) | on the menu, not usable now (statement not on the page) (n) | refused: claim already evidenced (reach excludes it) (n) | refused: a gating prerequisite unmet (n) | refused: page cannot reveal the claim (n) |
|---|---|---|---|---|---|---|---|---|---|
| revisit-S9b | none yet | 351 | 0 | 0 | withheld | 0 | 0 | 0 | fewer than 5 |
| pose-card-S7 | pose:flood-card | 190 | 122 | 0 | 0 | withheld | 0 | 0 | fewer than 5 |
| suggest-S2 | none yet | 546 | 0 | 252 | 0 | 0 | 32 | 205 | 57 |
| point-display-S4 | attend:hazbot | 260 | withheld | 0 | 0 | 0 | 0 | 0 | fewer than 5 |
| point-slider-S1 | attend:hazbot | 117 | 117 | 0 | 0 | 0 | 0 | 0 | 0 |
| offer-first-run-P0 | none yet | 456 | 0 | 456 | 0 | 0 | 0 | 0 | 0 |

Readers with seen-enough cuts (L3, B1):

| move | menu move | delivered (n) | accepted (n) | new move (not on the menu), claim within reach (n) | new move (not on the menu), moment check passed (n) | on the menu, not usable now (statement not on the page) (n) | refused: claim already evidenced (reach excludes it) (n) | refused: a gating prerequisite unmet (n) | refused: page cannot reveal the claim (n) |
|---|---|---|---|---|---|---|---|---|---|
| revisit-S9b | none yet | 351 | 0 | 0 | withheld | 0 | 0 | 0 | fewer than 5 |
| pose-card-S7 | pose:flood-card | 190 | 122 | 0 | 0 | withheld | 0 | 0 | fewer than 5 |
| suggest-S2 | none yet | 546 | 0 | 250 | 0 | 0 | 72 | 173 | 51 |
| point-display-S4 | attend:hazbot | 260 | withheld | 0 | 0 | 0 | 0 | 0 | fewer than 5 |
| point-slider-S1 | attend:hazbot | 117 | 117 | 0 | 0 | 0 | 0 | 0 | 0 |
| offer-first-run-P0 | none yet | 456 | 0 | 456 | 0 | 0 | 0 | 0 | 0 |

### E2.5 What the delivered moves are about

| move | effect (n) | condition (n) | interaction (n) | mechanism (n) | whole (n) | no claim named (n) |
|---|---|---|---|---|---|---|
| revisit-S9b | 292 | 39 | 17 | fewer than 5 | 0 | 0 |
| pose-card-S7 | 15 | 130 | 23 | 14 | 8 | 0 |
| suggest-S2 | 420 | 64 | 61 | fewer than 5 | 0 | 0 |
| point-display-S4 | 144 | 30 | 63 | 21 | fewer than 5 | 0 |
| point-slider-S1 | 0 | 0 | 0 | 0 | 0 | 117 |
| offer-first-run-P0 | 0 | 0 | 0 | 0 | 0 | 456 |

Path position of the claim when the move was delivered:

| move | P0 (n) | P1 (n) | P2 (n) | P3 (n) | P4 (n) | P5 (n) | P6 (n) | no claim named (n) |
|---|---|---|---|---|---|---|---|---|
| revisit-S9b | 0 | 0 | 0 | 0 | 194 | 154 | fewer than 5 | 0 |
| pose-card-S7 | 0 | 0 | 0 | 0 | 125 | 65 | 0 | 0 |
| suggest-S2 | 0 | 63 | 288 | 195 | 0 | 0 | 0 | 0 |
| point-display-S4 | 0 | 0 | 0 | 0 | 236 | 22 | fewer than 5 | 0 |
| point-slider-S1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 117 |
| offer-first-run-P0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 456 |

Per claim:

| claim | kind | revisit-S9b (n) | pose-card-S7 (n) | suggest-S2 (n) | point-display-S4 (n) |
|---|---|---|---|---|---|
| ST-F-001 | effect | 194 | 8 | 108 | 125 |
| ST-F-004 | interaction | 7 | 22 | 0 | 62 |
| ST-F-005 | condition | 0 | 11 | 0 | 0 |
| ST-F-006 | condition | 0 | fewer than 5 | 0 | 0 |
| ST-F-008 | interaction | 10 | 0 | 61 | 0 |
| ST-F-009 | mechanism | 0 | 7 | 0 | fewer than 5 |
| ST-F-010 | effect | 0 | fewer than 5 | 0 | 0 |
| ST-F-011 | condition | 39 | 5 | 64 | fewer than 5 |
| ST-F-014 | effect | 70 | fewer than 5 | 31 | fewer than 5 |
| ST-F-015 | condition | 0 | 75 | 0 | fewer than 5 |
| ST-F-019 | effect | 24 | fewer than 5 | 85 | 16 |
| ST-F-020 | effect | 0 | 0 | 0 | fewer than 5 |
| ST-F-021 | mechanism | fewer than 5 | 7 | fewer than 5 | 20 |
| ST-F-023 | effect | fewer than 5 | 0 | 33 | 0 |
| ST-F-026 | effect | fewer than 5 | fewer than 5 | 29 | fewer than 5 |
| ST-F-027 | condition | 0 | 11 | 0 | 0 |
| ST-F-028 | whole | 0 | 8 | 0 | fewer than 5 |
| ST-F-029 | condition | 0 | 27 | 0 | 22 |
| ST-F-030 | effect | 0 | 0 | 115 | 0 |
| ST-F-031 | interaction | 0 | fewer than 5 | 0 | fewer than 5 |
| ST-F-032 | effect | 0 | 0 | 19 | 0 |

### E2.6 The interface's "Why?" prompt (answer e2) and evidence request (answer e1), from the coded stand-in stances

| coding of the question | answers with a stance: "Why?" asked (n) | answer already gives a reason (n) | share already giving a reason | saved during a Flood Explorer visit (n) |
|---|---|---|---|---|
| fully | 3073 | 1607 | 52.3% | 783 |
| partly | 1536 | 1212 | 78.9% | 870 |

"Why?" per student (all coded questions): median 16, quartiles 11 to 20; fully coded questions only: median 11, quartiles 8 to 13. No "Why?" at the opening (the owner's D16); plus one per delivered revisit.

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
| fully | 2739 | 200 | 294 | 90 | 2245 |
| partly | 1106 | 18 | 85 | 27 | 1003 |

Where "nothing behind it" stances stood on the claim's path (the run the request's "I haven't seen it yet" would lead to):

| coding | P0 (n) | P1 (n) | P2 (n) | P3 (n) |
|---|---|---|---|---|
| fully | 489 | 424 | 906 | 177 |
| partly | 360 | 136 | 408 | 99 |

Evidence requests by claim kind:

| coding | effect (n) | condition (n) | interaction (n) | mechanism (n) | whole (n) | no kind (an about statement) (n) |
|---|---|---|---|---|---|---|
| fully | 1716 | 307 | 512 | 204 | 0 | 0 |
| partly | 972 | 65 | 11 | 47 | 11 | 0 |

<!-- END GENERATED TABLES -->
