# E3: E2's nine misfires as switches in the offline check (plan 018, unit H1)

Written 2026-12-05 by Claude Opus 5.5 for the orchestrator (Claude Fable 5.2). Plan:
`docs/plans/2026-12-05-018-feat-flood-engine-and-scaffolding-build-plan.md`, sections "The situations table, and the
fix for each E2 misfire" and "H1". Completion note: `docs/completion/018-H1.md`. **Analysis only: no product code
changed.** Aggregates only; counts from 1 to 4 print as "fewer than 5".

## How to rerun

```bash
cd apps/activity && HAZBOT_E2_FIXES=<list> HAZBOT_FLOOD_DATA=/Users/chaddorsey/hazbot-data/flood npx vitest run --maxWorkers=3 src/sims/flooding-model/data-replay/e2-offline.test.ts
# <list>: "" (no fix); M1 .. M9 one at a time; M9-narrow; all; all,D7-signs; all,D8-strict;
#         M1,M2,M3,M4,M5,M6,M7,M8,M9-narrow. Each writes analysis/e3-out/<fixes>/
# run the lists once in a snapshot of each input commit, copying analysis/e3-out/ to analysis/e3-out-at-<commit>/ after each
cd ../.. && node tools/flood-data/e2-render.mjs --dir e3-out-at-bbd6dfe/all --label bbd6dfe --also e3-out-at-9b4fe3f/all=9b4fe3f \
  --checks 9b4fe3f=e3-out-at-9b4fe3f,4493aff=e3-out-at-4493aff,bbd6dfe=e3-out-at-bbd6dfe \
  --anchors 9b4fe3f=a59e7b5b68977675ebf53bdad7c181985a6d39ac,4493aff=43a2ba1dc2f04df87e27096f2c8db1bccd79f583,bbd6dfe=f3988c8d378b8cc3e095995b42bc891bef81a076 \
  --moves "4493aff=ST-F-042 (7008ba8),bbd6dfe=P1's gate removal (870a48f)" --only 2-6 --doc docs/analysis/flood-data/E3-fixes.md --report
```

`HAZBOT_E2_FIXES` unset runs E2 exactly as before, into `analysis/e2-out/`. Set (even empty), the output goes to
`analysis/e3-out/<fixes>/`. The harness inputs are E2's (B0's records, B1's curves, the C1 merged codes, C3's page
visits) and the repository's claims map, paths, statements and `claim-kinds.json`.

**Every number is produced on three input sets** (each a snapshot of the commit with this unit's final harness, kept on
the data side as `analysis/e3-out-at-<commit>/`), and labelled:

| Input set | What it is | Role |
|---|---|---|
| `9b4fe3f` | before any plan 018 unit changed the store | comparable with E2's committed cells; **the exact-cell checks are judged here** (E3.0) |
| `4493aff` | after 015-F2 (`7008ba8`, ST-F-042) and before P1 | isolates ST-F-042's effect |
| `bbd6dfe` | current HEAD, after P1 (`870a48f`: DE-F-08, DE-F-06, DE-F-15 made order-only) and L1 (`40b4db7`, reads nothing here) | **H2's regression values** are this set's `all,D8-strict` run (E3.2), `e2-aggregates.json` sha1 `e675bb9a9c460ef51f11f6cc20d1eb9a94a099f9` |

No-fix sha1: `a59e7b5b…` (`9b4fe3f`, E2's), `43a2ba1d…` (`4493aff`), `f3988c8d378b8cc3e095995b42bc891bef81a076` (`bbd6dfe`).
**What moved, and why** (E3.4, checked over every switch list by comparing every field of the aggregates): from
`9b4fe3f` to `4493aff`, only the line `"ST-F-042": "mechanism"` in `claimKinds` (ST-F-042); from `4493aff` to `bbd6dfe`,
only the chooser's reach results (E2.4: fewer "gating prerequisite unmet" refusals, more claims within reach, chiefly
for `suggest-S2`), from P1's gate removal. No situation, candidate, delivery, budget, prompt, position or sign count
moved, so every E3.0 check reads the same on all three sets and E3.1 to E3.3 are identical on both columns.

**Corrected 2026-12-05 (amendment by the orchestrator, recorded in plan 018 as "Amendment 2026-12-05 (H1)").** The
first version of this document (commit `13196a5`) reported M3 and M9 as bail-outs. The orchestrator ruled: M3's rule
stands and its check is restated (excluding ST-F-034); M9 is restated (the narrowing plus reach's page test). Two
switches were added: `M9-narrow` (the first M9, the narrowing alone, kept to measure its component) and `D8-strict`
(the product's pause rule, for H2). The first version's M9 results (72 and 66 refusals) are those of `M9-narrow`.

## What each switch does in the harness

| Switch | Rule as built in the harness |
|---|---|
| M1 (D3 (a), TD6) | A delivered revisit, S7 card or S4 point (all made at a seen-enough moment, about its claim) is checked by the moment check instead of reach: the page can reveal the claim (`in-full`, `in-part-only` or `separate-page-piece`); the move is on a menu derived with the within-reach assertion skipped for that claim only; channels and not-now unchanged. A revisit (no menu move yet) passes when the page can reveal the claim. |
| M2 (D5) | The budget admits candidates in the order revisit, S7, S2, S4, S1, P0, then time. |
| M3 (D6) | The evidence request is counted only after a stance on a claim with a claim record whose reveal is not `cannot-show` (`FLOOD_CLAIM_MAP`); "Why?" is unchanged. ST-F-034 keeps the request (the owner's A2b ruling (2): the gauge cross-section's water-table line shows saturation). |
| M4 (D7, the plan's reading) | A claim and its counterpart (`see-counterpart`) are one target: at a moment, one S7 card for the pair when neither has a stance (the knowledge side when both are poseable on the page, else the poseable side, else the knowledge side) and one S4 point (knowledge side); revisits per member with a stance, as before. |
| M5 (TD7) | For S4, the claim's display already showing (the current tab; the graph on load) counts as attention. |
| M6 (D8) | A card held by a run when the student leaves is offered at the next entry to the page (`returned`). The other half, "a card at a pause past the peak", changes nothing here unless `D8-strict` is on: E2's harness treats every pause as "not running". |
| M7 (TD8) | A revisit names S9b as its situation even when the earlier stance disagrees; S9 and S6 stay recorded facts. |
| M8 (D9) | P0 kept as proposed: the switch changes nothing. |
| M9 (TD8, restated) | S2 looks only at stand-in answers coded with exactly one claim, and is a candidate only for a claim that passes reach's page test as reach has it today (`in-full` or `separate-page-piece`; `in-part-only` and `instruction-cannot-reveal` give no S2). No change to reach. |
| M9-narrow | The narrowing alone (the first M9); used only to measure the components. |
| D8-strict (for H2) | A card waits while the page's run is running, and also while it is open but not running (a pause, or a run left open) unless the run was paused past the peak (C4 with D8). |
| D7-signs (D7, second half; reported apart) | Counts the delivered S7 cards for which an approved sibling sign pair exists on that page (a triad not retired, serving the card's claim, offered on the page, with at least two signs of approved wording, one of them the claim). It changes no delivery. |

## What the switches showed

1. **Every fix meets its check as corrected by the amendment** (table E3.0), with one exception in how M9's second
   check was phrased (item 3).
2. **M3:** all 200 (fully coded) and 18 (partly coded) residual "no run can show" requests are about ST-F-034 and no
   other claim; excluding it the residual is 0. Asked: 2,739 and 1,106. "Why?" unchanged at 3,073 and 1,536.
3. **M9:** "page cannot reveal the claim" refusals of `suggest-S2` are 0 under L1 and L3. S2 candidates: E2's 1,376;
   the narrowing removes 288 and adds 296 (it changes which answer's claim is picked), giving 1,384; the page test
   removes 315 (313 `in-part-only`, fewer than 5 `instruction-cannot-reveal`), giving 1,069, exactly as counted. The
   amendment phrased the second check as "fall by exactly the number previously refused for that reason"; those
   refusals (72 under L1, 66 under L3, under the narrowing alone) are counts of **delivered** moves, while the page test
   removes 315 **candidates**, so that equality does not hold as phrased. The candidate-level identity does.
4. **The pause rule (E3.2).** With E2's model (the M8 run) 56 cards were delivered at a pause not past the peak; with
   every fix on, 68. With `D8-strict` that count is 0, moves delivered fall from 1,756 to 1,698, and cards held by a
   run until the student left rise from 360 to 455. H2's regression values are the `bbd6dfe` column's
   `all + D8-strict` rows, with the `bbd6dfe` chooser tables below (P1 moved only those).
5. **D7's second half (E3.1):** with every fix on, an approved sibling sign pair exists on the page for 84 of the 190
   delivered S7 cards. The menu's `pose:sibling-sign` is offered only on wildfire's causal pages today
   (`claim-moves.ts`, `where: [CAUSAL]`), so on a flood page the chooser would refuse it.
6. **Rejected alternative for M9 (E3.3; owner decision D17):** letting S2 fire on `in-part-only` pages would add 313
   S2 candidates; with every fix on, S2 deliveries would be 546 instead of 382.
7. **Every fix on** (tables E2.2 to E2.6 below): 1,756 of 5,389 candidate moves delivered, admitted in the priority
   order (M2), so E2.3's "delivered" and "delivered with priority order" agree and the per-visit table's "first come,
   first served" label does not apply; revisits 351; the chooser accepts all but fewer than 5 of the 260 S4 points and
   122 of the 190 S7 cards (most of the rest are on the menu but their statement is not on the page); no "claim already
   evidenced" refusal remains on moment moves. Per the owner's D16 there is no "Why?" at the opening, and none is added.

## Tables (generated)

<!-- BEGIN GENERATED TABLES -->

### E3.0 Each fix alone against its regression check, inputs at `9b4fe3f` (comparable with E2; the exact cells are judged here)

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
| M3 | evidence request asked (fully) | 2739 | 2739 | met |
| M3 | evidence request asked (partly) | 1106 | 1106 | met |
| M3 (superseded) | evidence request asked (fully): the harness's reading, not the product's | 2539 | 2739 | superseded (amendment 2026-12-05) |
| M3 (superseded) | evidence request asked (partly): the harness's reading, not the product's | 1088 | 1106 | superseded (amendment 2026-12-05) |
| M3 (superseded) | asked about a claim no Flood Explorer run can show (fully), all claims | 0 | 200 | superseded (amendment 2026-12-05) |
| M3 | asked about a claim no Flood Explorer run can show (fully), excluding ST-F-034 (ST-F-034 in brackets) | 0 | 0 [200] | met |
| M3 (superseded) | asked about a claim no Flood Explorer run can show (partly), all claims | 0 | 18 | superseded (amendment 2026-12-05) |
| M3 | asked about a claim no Flood Explorer run can show (partly), excluding ST-F-034 (ST-F-034 in brackets) | 0 | 0 [18] | met |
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
| M9 | L1 suggest-S2: refused, page cannot reveal the claim | 0 | 0 | met |
| M9 | L3 suggest-S2: refused, page cannot reveal the claim | 0 | 0 | met |
| M9 | suggest-S2 candidates = no-fix candidates − removed by the narrowing + added by the narrowing − removed by the page test | 1376 − 288 + 296 − 315 = 1069 | 1069 | met |
| M9 | candidates removed by the page test, against the moves refused for that reason under the narrowing alone (delivered, L1 / L3), as the amendment phrased it | 72 / 66 | 315 | **not met** |

### E3.0b The same checks, inputs at `bbd6dfe` (current HEAD; informative, the plan's cells are judged on `9b4fe3f`)

| fix | check | expected (plan 018) | measured | result |
|---|---|---|---|---|
| none | sha1 of e2-aggregates.json | f3988c8d378b8cc3e095995b42bc891bef81a076 | f3988c8d378b8cc3e095995b42bc891bef81a076 | met |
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
| M3 | evidence request asked (fully) | 2739 | 2739 | met |
| M3 | evidence request asked (partly) | 1106 | 1106 | met |
| M3 (superseded) | evidence request asked (fully): the harness's reading, not the product's | 2539 | 2739 | superseded (amendment 2026-12-05) |
| M3 (superseded) | evidence request asked (partly): the harness's reading, not the product's | 1088 | 1106 | superseded (amendment 2026-12-05) |
| M3 (superseded) | asked about a claim no Flood Explorer run can show (fully), all claims | 0 | 200 | superseded (amendment 2026-12-05) |
| M3 | asked about a claim no Flood Explorer run can show (fully), excluding ST-F-034 (ST-F-034 in brackets) | 0 | 0 [200] | met |
| M3 (superseded) | asked about a claim no Flood Explorer run can show (partly), all claims | 0 | 18 | superseded (amendment 2026-12-05) |
| M3 | asked about a claim no Flood Explorer run can show (partly), excluding ST-F-034 (ST-F-034 in brackets) | 0 | 0 [18] | met |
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
| M9 | L1 suggest-S2: refused, page cannot reveal the claim | 0 | 0 | met |
| M9 | L3 suggest-S2: refused, page cannot reveal the claim | 0 | 0 | met |
| M9 | suggest-S2 candidates = no-fix candidates − removed by the narrowing + added by the narrowing − removed by the page test | 1376 − 288 + 296 − 315 = 1069 | 1069 | met |
| M9 | candidates removed by the page test, against the moves refused for that reason under the narrowing alone (delivered, L1 / L3), as the amendment phrased it | 72 / 66 | 315 | **not met** |

### E3.1 D7, second half: an approved sibling sign pair in place of the card (with every fix on)

| figure | at `9b4fe3f` (n) | at `bbd6dfe` (n) |
|---|---|---|
| S7 cards delivered that an approved sibling sign pair would replace | 84 | 84 |
| S7 cards delivered (every fix on) | 190 | 190 |
| S7 candidates with such a pair | 545 | 545 |
| S7 candidates | 937 | 937 |

### E3.2 Every fix on, with and without the product's pause rule (D8-strict); the HEAD column's "all + D8-strict" rows are H2's regression values

E2's harness treats every pause, and a run left open, as "not running". `D8-strict` holds a card while the page's run is open unless it was paused past the peak (C4 with D8).

| figure | at `9b4fe3f` (n) | at `bbd6dfe` (n) |
|---|---|---|
| all: revisit-S9b candidates | 507 | 507 |
| all: pose-card-S7 candidates | 937 | 937 |
| all: suggest-S2 candidates | 1090 | 1090 |
| all: point-display-S4 candidates | 462 | 462 |
| all: point-slider-S1 candidates | 663 | 663 |
| all: offer-first-run-P0 candidates | 1730 | 1730 |
| all: revisit-S9b delivered | 351 | 351 |
| all: pose-card-S7 delivered | 190 | 190 |
| all: suggest-S2 delivered | 382 | 382 |
| all: point-display-S4 delivered | 260 | 260 |
| all: point-slider-S1 delivered | 117 | 117 |
| all: offer-first-run-P0 delivered | 456 | 456 |
| all: moves delivered, all kinds | 1756 | 1756 |
| all: cards delivered at a pause past the peak | 280 | 280 |
| all: cards delivered at a pause not past the peak (or a run left open) | 68 | 68 |
| all: cards delivered while a run was running | 0 | 0 |
| all: cards held by a run until the student left (three card rows) | 360 | 360 |
| all: cards held to the next entry (M6) | 42 | 42 |
| all + D8-strict: revisit-S9b candidates | 512 | 512 |
| all + D8-strict: pose-card-S7 candidates | 953 | 953 |
| all + D8-strict: suggest-S2 candidates | 1105 | 1105 |
| all + D8-strict: point-display-S4 candidates | 462 | 462 |
| all + D8-strict: point-slider-S1 candidates | 663 | 663 |
| all + D8-strict: offer-first-run-P0 candidates | 1730 | 1730 |
| all + D8-strict: revisit-S9b delivered | 342 | 342 |
| all + D8-strict: pose-card-S7 delivered | 186 | 186 |
| all + D8-strict: suggest-S2 delivered | 334 | 334 |
| all + D8-strict: point-display-S4 delivered | 262 | 262 |
| all + D8-strict: point-slider-S1 delivered | 117 | 117 |
| all + D8-strict: offer-first-run-P0 delivered | 457 | 457 |
| all + D8-strict: moves delivered, all kinds | 1698 | 1698 |
| all + D8-strict: cards delivered at a pause past the peak | 284 | 284 |
| all + D8-strict: cards delivered at a pause not past the peak (or a run left open) | 0 | 0 |
| all + D8-strict: cards delivered while a run was running | 0 | 0 |
| all + D8-strict: cards held by a run until the student left (three card rows) | 455 | 455 |
| all + D8-strict: cards held to the next entry (M6) | 88 | 88 |

### E3.3 Rejected alternative for M9 (owner decision D17): S2 also on pages that reveal the claim only in part

| figure | at `9b4fe3f` (n) | at `bbd6dfe` (n) |
|---|---|---|
| suggest-S2 candidates the page test removes, in-part-only | 313 | 313 |
| suggest-S2 candidates the page test removes, instruction-cannot-reveal | fewer than 5 | fewer than 5 |
| suggest-S2 delivered, every fix on but the page test (M1 to M8, M9-narrow) | 546 | 546 |
| suggest-S2 delivered, every fix on | 382 | 382 |

### E3.4 Cells that moved between input sets (`9b4fe3f` → `4493aff` → `bbd6dfe`)

| fix or table | cell | between | before | after | moved by |
|---|---|---|---|---|---|
| none | sha1 of e2-aggregates.json | `9b4fe3f` → `4493aff` | a59e7b5b68977675ebf53bdad7c181985a6d39ac | 43a2ba1dc2f04df87e27096f2c8db1bccd79f583 | ST-F-042 (7008ba8) |
| none | sha1 of e2-aggregates.json | `4493aff` → `bbd6dfe` | 43a2ba1dc2f04df87e27096f2c8db1bccd79f583 | f3988c8d378b8cc3e095995b42bc891bef81a076 | P1's gate removal (870a48f) |
| E2.4 | no fix, L1, revisit-S9b: new move (not on the menu), claim within reach | `4493aff` → `bbd6dfe` | 30 | 34 | P1's gate removal (870a48f) |
| E2.4 | no fix, L1, pose-card-S7: refused: a gating prerequisite unmet | `4493aff` → `bbd6dfe` | 20 | 19 | P1's gate removal (870a48f) |
| E2.4 | no fix, L1, suggest-S2: new move (not on the menu), claim within reach | `4493aff` → `bbd6dfe` | 345 | 427 | P1's gate removal (870a48f) |
| E2.4 | no fix, L1, suggest-S2: refused: a gating prerequisite unmet | `4493aff` → `bbd6dfe` | 264 | 182 | P1's gate removal (870a48f) |
| E2.4 | no fix, L1, point-display-S4: accepted | `4493aff` → `bbd6dfe` | 102 | 108 | P1's gate removal (870a48f) |
| E2.4 | no fix, L1, point-display-S4: refused: a gating prerequisite unmet | `4493aff` → `bbd6dfe` | 72 | 66 | P1's gate removal (870a48f) |
| E2.4 | no fix, L3, suggest-S2: new move (not on the menu), claim within reach | `4493aff` → `bbd6dfe` | 360 | 407 | P1's gate removal (870a48f) |
| E2.4 | no fix, L3, suggest-S2: refused: a gating prerequisite unmet | `4493aff` → `bbd6dfe` | 211 | 164 | P1's gate removal (870a48f) |
| E2.4 | all, L1, suggest-S2: new move (not on the menu), claim within reach | `4493aff` → `bbd6dfe` | 252 | 311 | P1's gate removal (870a48f) |
| E2.4 | all, L1, suggest-S2: refused: a gating prerequisite unmet | `4493aff` → `bbd6dfe` | 102 | 43 | P1's gate removal (870a48f) |
| E2.4 | all, L3, suggest-S2: new move (not on the menu), claim within reach | `4493aff` → `bbd6dfe` | 250 | 287 | P1's gate removal (870a48f) |
| E2.4 | all, L3, suggest-S2: refused: a gating prerequisite unmet | `4493aff` → `bbd6dfe` | 77 | 40 | P1's gate removal (870a48f) |

## Every fix on, inputs at `bbd6dfe`


### E2.2 Situations: how often each holds, per page visit and per student

| situation | what | rests on | visits (n) | share of 3400 visits | flag (design section 13: under 5% or over 60%) | students (n), of 306 | fires (n) |
|---|---|---|---|---|---|---|---|
| S8 | claim stated, nothing behind it | coded stand-in | 1068 | 31.4% |  | 274 | 1912 |
| S2 | run ended or cut without the stance claim's evidence | coded stand-in + record | 984 | 28.9% |  | 233 | 2244 |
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
| S2 | 38.8% | 47.8% | 38.7% | 17.9% | 40.3% | 33.4% | 4.3% | 1.6% | 33.8% |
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

Per student, all situations S1 to S9 summed: median 25, quartiles 10 to 43, over 306 students.

### E2.3 Moves against the budget (two engine moves a visit, one card, none while a run is in progress, 20 s of quiet)

| move (situation) | candidates (n) | delivered (n) | two moves already (n) | one card already (n) | a run in progress until the student left (n) | held: offered at the next entry (n) | no quiet moment before the student left (n) | did it unaided (a run started) (n) | did it unaided (looked) (n) | delivered with priority order (n) |
|---|---|---|---|---|---|---|---|---|---|---|
| revisit-S9b | 507 | 351 | 0 | 83 | 58 | fewer than 5 | withheld | 0 | 0 | 351 |
| pose-card-S7 | 937 | 190 | 0 | 617 | 93 | 7 | 30 | 0 | 0 | 190 |
| suggest-S2 | 1090 | 382 | 0 | 435 | 209 | 32 | 32 | 0 | 0 | 382 |
| point-display-S4 | 462 | 260 | 105 | 0 | 0 | 0 | 8 | 0 | 89 | 260 |
| point-slider-S1 | 663 | 117 | 7 | 0 | 0 | 0 | 47 | 492 | 0 | 117 |
| offer-first-run-P0 | 1730 | 456 | 47 | 0 | 0 | 0 | 42 | 1185 | 0 | 456 |

Cards delivered while a run was in progress: 0 (the scheduler holds a card until the run pauses or ends, so zero by construction; the cost shows as "a run in progress until the student left").

Engine moves delivered per visit (first come, first served):

| page | visits (n) | none (n) | one (n) | two (n) | moves delivered (n) |
|---|---|---|---|---|---|
| a1p7 | 389 | 220 | 117 | 52 | 221 |
| a2p1 | 379 | 195 | 96 | 88 | 272 |
| a2p6 | 388 | 226 | 111 | 51 | 213 |
| a3p4 | 418 | 264 | 140 | 14 | 168 |
| a4p5 | 385 | 192 | 149 | 44 | 237 |
| a4p7 | 371 | 204 | 105 | 62 | 229 |
| a5p2 | 376 | 300 | 59 | 17 | 93 |
| a5p4 | 318 | 231 | 79 | 8 | 95 |
| a5p5 | 376 | 210 | 104 | 62 | 228 |
| all | 3400 | 2042 | 960 | 398 | 1756 |

Candidates per visit before the budget: median 1, quartiles 0 to 2, 5389 in all. Per student, moves delivered: median 5, quartiles 2 to 9.

### E2.4 Plan 014's chooser on the delivered moves (the claims menu: within reach, on the menu, usable now)


Readers as built (L1: natural ends only):

| move | menu move | delivered (n) | accepted (n) | new move (not on the menu), claim within reach (n) | new move (not on the menu), moment check passed (n) | on the menu, not usable now (statement not on the page) (n) | refused: claim already evidenced (reach excludes it) (n) | refused: a gating prerequisite unmet (n) | refused: page cannot reveal the claim (n) |
|---|---|---|---|---|---|---|---|---|---|
| revisit-S9b | none yet | 351 | 0 | 0 | withheld | 0 | 0 | 0 | fewer than 5 |
| pose-card-S7 | pose:flood-card | 190 | 122 | 0 | 0 | withheld | 0 | 0 | fewer than 5 |
| suggest-S2 | none yet | 382 | 0 | 311 | 0 | 0 | 28 | 43 | 0 |
| point-display-S4 | attend:hazbot | 260 | withheld | 0 | 0 | 0 | 0 | 0 | fewer than 5 |
| point-slider-S1 | attend:hazbot | 117 | 117 | 0 | 0 | 0 | 0 | 0 | 0 |
| offer-first-run-P0 | none yet | 456 | 0 | 456 | 0 | 0 | 0 | 0 | 0 |

Readers with seen-enough cuts (L3, B1):

| move | menu move | delivered (n) | accepted (n) | new move (not on the menu), claim within reach (n) | new move (not on the menu), moment check passed (n) | on the menu, not usable now (statement not on the page) (n) | refused: claim already evidenced (reach excludes it) (n) | refused: a gating prerequisite unmet (n) | refused: page cannot reveal the claim (n) |
|---|---|---|---|---|---|---|---|---|---|
| revisit-S9b | none yet | 351 | 0 | 0 | withheld | 0 | 0 | 0 | fewer than 5 |
| pose-card-S7 | pose:flood-card | 190 | 122 | 0 | 0 | withheld | 0 | 0 | fewer than 5 |
| suggest-S2 | none yet | 382 | 0 | 287 | 0 | 0 | 55 | 40 | 0 |
| point-display-S4 | attend:hazbot | 260 | withheld | 0 | 0 | 0 | 0 | 0 | fewer than 5 |
| point-slider-S1 | attend:hazbot | 117 | 117 | 0 | 0 | 0 | 0 | 0 | 0 |
| offer-first-run-P0 | none yet | 456 | 0 | 456 | 0 | 0 | 0 | 0 | 0 |

### E2.5 What the delivered moves are about

| move | effect (n) | condition (n) | interaction (n) | mechanism (n) | whole (n) | no claim named (n) |
|---|---|---|---|---|---|---|
| revisit-S9b | 292 | 39 | 17 | fewer than 5 | 0 | 0 |
| pose-card-S7 | 15 | 130 | 23 | 14 | 8 | 0 |
| suggest-S2 | 255 | 65 | 61 | fewer than 5 | 0 | 0 |
| point-display-S4 | 144 | 30 | 63 | 21 | fewer than 5 | 0 |
| point-slider-S1 | 0 | 0 | 0 | 0 | 0 | 117 |
| offer-first-run-P0 | 0 | 0 | 0 | 0 | 0 | 456 |

Path position of the claim when the move was delivered:

| move | P0 (n) | P1 (n) | P2 (n) | P3 (n) | P4 (n) | P5 (n) | P6 (n) | no claim named (n) |
|---|---|---|---|---|---|---|---|---|
| revisit-S9b | 0 | 0 | 0 | 0 | 194 | 154 | fewer than 5 | 0 |
| pose-card-S7 | 0 | 0 | 0 | 0 | 125 | 65 | 0 | 0 |
| suggest-S2 | 0 | 57 | 232 | 93 | 0 | 0 | 0 | 0 |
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
| ST-F-011 | condition | 39 | 5 | 65 | fewer than 5 |
| ST-F-014 | effect | 70 | fewer than 5 | 31 | fewer than 5 |
| ST-F-015 | condition | 0 | 75 | 0 | fewer than 5 |
| ST-F-019 | effect | 24 | fewer than 5 | 55 | 16 |
| ST-F-020 | effect | 0 | 0 | 0 | fewer than 5 |
| ST-F-021 | mechanism | fewer than 5 | 7 | fewer than 5 | 20 |
| ST-F-023 | effect | fewer than 5 | 0 | fewer than 5 | 0 |
| ST-F-026 | effect | fewer than 5 | fewer than 5 | 0 | fewer than 5 |
| ST-F-027 | condition | 0 | 11 | 0 | 0 |
| ST-F-028 | whole | 0 | 8 | 0 | fewer than 5 |
| ST-F-029 | condition | 0 | 27 | 0 | 22 |
| ST-F-030 | effect | 0 | 0 | 38 | 0 |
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


Of the requests "about a claim no Flood Explorer run can show", about ST-F-034 (which a run can show by the water-table line, the owner's A2b ruling (2)): fully 200 of 200; partly 18 of 18.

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

## Every fix on, inputs at `9b4fe3f`


### E2.2 Situations: how often each holds, per page visit and per student

| situation | what | rests on | visits (n) | share of 3400 visits | flag (design section 13: under 5% or over 60%) | students (n), of 306 | fires (n) |
|---|---|---|---|---|---|---|---|
| S8 | claim stated, nothing behind it | coded stand-in | 1068 | 31.4% |  | 274 | 1912 |
| S2 | run ended or cut without the stance claim's evidence | coded stand-in + record | 984 | 28.9% |  | 233 | 2244 |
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
| S2 | 38.8% | 47.8% | 38.7% | 17.9% | 40.3% | 33.4% | 4.3% | 1.6% | 33.8% |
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

Per student, all situations S1 to S9 summed: median 25, quartiles 10 to 43, over 306 students.

### E2.3 Moves against the budget (two engine moves a visit, one card, none while a run is in progress, 20 s of quiet)

| move (situation) | candidates (n) | delivered (n) | two moves already (n) | one card already (n) | a run in progress until the student left (n) | held: offered at the next entry (n) | no quiet moment before the student left (n) | did it unaided (a run started) (n) | did it unaided (looked) (n) | delivered with priority order (n) |
|---|---|---|---|---|---|---|---|---|---|---|
| revisit-S9b | 507 | 351 | 0 | 83 | 58 | fewer than 5 | withheld | 0 | 0 | 351 |
| pose-card-S7 | 937 | 190 | 0 | 617 | 93 | 7 | 30 | 0 | 0 | 190 |
| suggest-S2 | 1090 | 382 | 0 | 435 | 209 | 32 | 32 | 0 | 0 | 382 |
| point-display-S4 | 462 | 260 | 105 | 0 | 0 | 0 | 8 | 0 | 89 | 260 |
| point-slider-S1 | 663 | 117 | 7 | 0 | 0 | 0 | 47 | 492 | 0 | 117 |
| offer-first-run-P0 | 1730 | 456 | 47 | 0 | 0 | 0 | 42 | 1185 | 0 | 456 |

Cards delivered while a run was in progress: 0 (the scheduler holds a card until the run pauses or ends, so zero by construction; the cost shows as "a run in progress until the student left").

Engine moves delivered per visit (first come, first served):

| page | visits (n) | none (n) | one (n) | two (n) | moves delivered (n) |
|---|---|---|---|---|---|
| a1p7 | 389 | 220 | 117 | 52 | 221 |
| a2p1 | 379 | 195 | 96 | 88 | 272 |
| a2p6 | 388 | 226 | 111 | 51 | 213 |
| a3p4 | 418 | 264 | 140 | 14 | 168 |
| a4p5 | 385 | 192 | 149 | 44 | 237 |
| a4p7 | 371 | 204 | 105 | 62 | 229 |
| a5p2 | 376 | 300 | 59 | 17 | 93 |
| a5p4 | 318 | 231 | 79 | 8 | 95 |
| a5p5 | 376 | 210 | 104 | 62 | 228 |
| all | 3400 | 2042 | 960 | 398 | 1756 |

Candidates per visit before the budget: median 1, quartiles 0 to 2, 5389 in all. Per student, moves delivered: median 5, quartiles 2 to 9.

### E2.4 Plan 014's chooser on the delivered moves (the claims menu: within reach, on the menu, usable now)


Readers as built (L1: natural ends only):

| move | menu move | delivered (n) | accepted (n) | new move (not on the menu), claim within reach (n) | new move (not on the menu), moment check passed (n) | on the menu, not usable now (statement not on the page) (n) | refused: claim already evidenced (reach excludes it) (n) | refused: a gating prerequisite unmet (n) | refused: page cannot reveal the claim (n) |
|---|---|---|---|---|---|---|---|---|---|
| revisit-S9b | none yet | 351 | 0 | 0 | withheld | 0 | 0 | 0 | fewer than 5 |
| pose-card-S7 | pose:flood-card | 190 | 122 | 0 | 0 | withheld | 0 | 0 | fewer than 5 |
| suggest-S2 | none yet | 382 | 0 | 252 | 0 | 0 | 28 | 102 | 0 |
| point-display-S4 | attend:hazbot | 260 | withheld | 0 | 0 | 0 | 0 | 0 | fewer than 5 |
| point-slider-S1 | attend:hazbot | 117 | 117 | 0 | 0 | 0 | 0 | 0 | 0 |
| offer-first-run-P0 | none yet | 456 | 0 | 456 | 0 | 0 | 0 | 0 | 0 |

Readers with seen-enough cuts (L3, B1):

| move | menu move | delivered (n) | accepted (n) | new move (not on the menu), claim within reach (n) | new move (not on the menu), moment check passed (n) | on the menu, not usable now (statement not on the page) (n) | refused: claim already evidenced (reach excludes it) (n) | refused: a gating prerequisite unmet (n) | refused: page cannot reveal the claim (n) |
|---|---|---|---|---|---|---|---|---|---|
| revisit-S9b | none yet | 351 | 0 | 0 | withheld | 0 | 0 | 0 | fewer than 5 |
| pose-card-S7 | pose:flood-card | 190 | 122 | 0 | 0 | withheld | 0 | 0 | fewer than 5 |
| suggest-S2 | none yet | 382 | 0 | 250 | 0 | 0 | 55 | 77 | 0 |
| point-display-S4 | attend:hazbot | 260 | withheld | 0 | 0 | 0 | 0 | 0 | fewer than 5 |
| point-slider-S1 | attend:hazbot | 117 | 117 | 0 | 0 | 0 | 0 | 0 | 0 |
| offer-first-run-P0 | none yet | 456 | 0 | 456 | 0 | 0 | 0 | 0 | 0 |

### E2.5 What the delivered moves are about

| move | effect (n) | condition (n) | interaction (n) | mechanism (n) | whole (n) | no claim named (n) |
|---|---|---|---|---|---|---|
| revisit-S9b | 292 | 39 | 17 | fewer than 5 | 0 | 0 |
| pose-card-S7 | 15 | 130 | 23 | 14 | 8 | 0 |
| suggest-S2 | 255 | 65 | 61 | fewer than 5 | 0 | 0 |
| point-display-S4 | 144 | 30 | 63 | 21 | fewer than 5 | 0 |
| point-slider-S1 | 0 | 0 | 0 | 0 | 0 | 117 |
| offer-first-run-P0 | 0 | 0 | 0 | 0 | 0 | 456 |

Path position of the claim when the move was delivered:

| move | P0 (n) | P1 (n) | P2 (n) | P3 (n) | P4 (n) | P5 (n) | P6 (n) | no claim named (n) |
|---|---|---|---|---|---|---|---|---|
| revisit-S9b | 0 | 0 | 0 | 0 | 194 | 154 | fewer than 5 | 0 |
| pose-card-S7 | 0 | 0 | 0 | 0 | 125 | 65 | 0 | 0 |
| suggest-S2 | 0 | 57 | 232 | 93 | 0 | 0 | 0 | 0 |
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
| ST-F-011 | condition | 39 | 5 | 65 | fewer than 5 |
| ST-F-014 | effect | 70 | fewer than 5 | 31 | fewer than 5 |
| ST-F-015 | condition | 0 | 75 | 0 | fewer than 5 |
| ST-F-019 | effect | 24 | fewer than 5 | 55 | 16 |
| ST-F-020 | effect | 0 | 0 | 0 | fewer than 5 |
| ST-F-021 | mechanism | fewer than 5 | 7 | fewer than 5 | 20 |
| ST-F-023 | effect | fewer than 5 | 0 | fewer than 5 | 0 |
| ST-F-026 | effect | fewer than 5 | fewer than 5 | 0 | fewer than 5 |
| ST-F-027 | condition | 0 | 11 | 0 | 0 |
| ST-F-028 | whole | 0 | 8 | 0 | fewer than 5 |
| ST-F-029 | condition | 0 | 27 | 0 | 22 |
| ST-F-030 | effect | 0 | 0 | 38 | 0 |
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


Of the requests "about a claim no Flood Explorer run can show", about ST-F-034 (which a run can show by the water-table line, the owner's A2b ruling (2)): fully 200 of 200; partly 18 of 18.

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
