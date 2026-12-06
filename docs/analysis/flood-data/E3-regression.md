# E3 regression: the offline check through the product's situations, scheduler and moment check (plan 018, unit H2)

**Reference (re-pinned again 2026-12-06, the owner's yes, after unit GF1):** the product's run, `e2-aggregates.json`
sha1 `49b21b124590002e4793c5cac5ae95dcadf5c4a8` (`HAZBOT_E2_FIXES=all,D8-strict`, `HAZBOT_E2_PRODUCT=1`), after GF1's
fix (a reload abandons a run left open). Before it: `5952831609515132622ed80854351798e275e767` (G1-14, after the X1
reload fix `e5fd730`), and before that `2f3153e4b8ae390248531c3874e4b4982b82894d` (the owner's ruling of 2026-12-05).
The tables below were measured by H2 against `2f3153e4…`; what moved to `59528316…` is in "Re-pin (G1-14)" and what
moved to `49b21b12…` in GF1's section and `docs/completion/018-GF1.md`. The harness's own figures (H1's `e675bb9a…`)
were the hindsight comparison; they have moved since X1 (GF1's note: `f57baece…` after GF1), and are not pinned.

Written 2026-12-05 by a build agent (Claude Opus 5.5) for the orchestrator, in worktree
`/Users/chaddorsey/.hazbot-worktrees/engine`, branch `flood-engine`. Plan:
`docs/plans/2026-12-05-018-feat-flood-engine-and-scaffolding-build-plan.md`, unit "H2: offline regression through the
product's code", with its amendments "(H1)", "(S1 and I4 reviews)" item 6, "(S2, R1, P4 reviews and the JSON-import
fix)" and "(T1 and F3 reviews)" item 5. Completion note: `docs/completion/018-H2.md`. Aggregates only: no student id,
no student text; every count from 1 to 4 is written "fewer than 5" (the renderer writes it, or "withheld" where a
column's sum would reveal one).

## Outcome: the harness's copy and the product differ (a bail-out; reported, not decided)

With `HAZBOT_E2_FIXES=all,D8-strict`, the harness's own rules and the product's rules give different
`e2-aggregates.json` files. **The first differing table cell is E2.3, row `revisit-S9b`, column "delivered (n)":
342 with the harness's own copy, 286 through the product.** (E2.0, E2.1 and E2.2 are identical; the first row of
E2.3 has the same candidates, 512, so "delivered" is the first cell that differs.) Under the plan's rule neither side
was changed to match. Every number below is evidence for the orchestrator and the owner; none of it decides which
rule is right.

| file (data side, under `analysis/`) | sha1 |
|---|---|
| harness's own rules: `h2-out/all+D8-strict/e2-aggregates.json` | `e675bb9a9c460ef51f11f6cc20d1eb9a94a099f9` (equal to H1's value at `bbd6dfe`, E3-fixes.md table E3.2) |
| through the product: `h2-out/all+D8-strict+product/e2-aggregates.json` | `2f3153e4b8ae390248531c3874e4b4982b82894d` |

Each was produced twice with identical bytes (`docs/completion/018-H2.md`, "Commands").

**The store since `bbd6dfe`.** Twenty-six commits since `bbd6dfe` touch the store, the claims folder, the flood
simulation folder, contracts' claims or `tools/flood-data/`. The harness's `all,D8-strict` run at H2's base `fe688db`
gives `e675bb9a…` again, so nothing moved for this run; the no-fix run gives `f3988c8d378b8cc3e095995b42bc891bef81a076`,
as recorded after P1.

## H2.1 What differs, field by field

Fields of `e2-aggregates.json` that are byte-identical in the two runs: `unit`, `fixes`, `records`, `refusals`,
`studentsWithEvents`, `budget`, `pageClaims`, `claimKinds`, `visitsPerPage`, `studentsPerPage`, `triggers`,
`situations`, `seenHow`, `s4Variant`, `cardsDuringRun` (0 in both), `periodClaimsWithArms`, `priorityDelivered`,
`priorityPerVisit`, `why`, `evidence`, `stanceCoverage`, `positionsAtExit`, `statedNothing`, `kindPaths`. These are
the facts and tables the harness keeps computing in both runs (see "What the product replaces").

Fields that differ: `candidatesPerVisit`, `deliveredPerVisit`, `deliveredPerVisitByPage`, `candidates`, `chooser`,
`deliveredByKindClaimKind`, `deliveredByKindPosition`, `deliveredByClaim`, `perStudent` (its `delivered` part only),
`h1`. So, rendered: E2.3, E2.4 and E2.5 differ; E2.0, E2.1, E2.2, E2.6 and E2.7 are identical.

## H2.2 Table E2.3, both runs (all fixes and D8-strict)

Harness's own rules (`e675bb9a…`):

| move (situation) | candidates (n) | delivered (n) | two moves already (n) | one card already (n) | a run in progress until the student left (n) | held: offered at the next entry (n) | no quiet moment before the student left (n) | did it unaided (a run started) (n) | did it unaided (looked) (n) | delivered with priority order (n) |
|---|---|---|---|---|---|---|---|---|---|---|
| revisit-S9b | 512 | 342 | 0 | 81 | 67 | 10 | 12 | 0 | 0 | 342 |
| pose-card-S7 | 953 | 186 | 0 | 601 | 114 | 26 | 26 | 0 | 0 | 186 |
| suggest-S2 | 1105 | 334 | 0 | 418 | 274 | 52 | 27 | 0 | 0 | 334 |
| point-display-S4 | 462 | 262 | 103 | 0 | 0 | 0 | 8 | 0 | 89 | 262 |
| point-slider-S1 | 663 | 117 | 7 | 0 | 0 | 0 | 47 | 492 | 0 | 117 |
| offer-first-run-P0 | 1730 | 457 | 46 | 0 | 0 | 0 | 42 | 1185 | 0 | 457 |

Through the product (`2f3153e4…`; the last column is E2's hindsight variant, which the harness still computes from its
own candidates, so it is the same in both runs):

| move (situation) | candidates (n) | delivered (n) | two moves already (n) | one card already (n) | a run in progress until the student left (n) | held: offered at the next entry (n) | no quiet moment before the student left (n) | did it unaided (a run started) (n) | did it unaided (looked) (n) | delivered with priority order (n) |
|---|---|---|---|---|---|---|---|---|---|---|
| revisit-S9b | 512 | 286 | 83 | 54 | 0 | 77 | 12 | 0 | 0 | 342 |
| pose-card-S7 | 957 | 175 | 264 | 346 | 0 | 146 | 26 | 0 | 0 | 186 |
| suggest-S2 | 1129 | 382 | 145 | 244 | 0 | 331 | 27 | 0 | 0 | 334 |
| point-display-S4 | 473 | 235 | 134 | 0 | 0 | 0 | 8 | 0 | 96 | 262 |
| point-slider-S1 | 682 | 150 | 5 | 0 | 0 | 0 | 50 | 477 | 0 | 117 |
| offer-first-run-P0 | 1730 | 503 | 0 | 0 | 0 | 0 | 42 | 1185 | 0 | 457 |

Moves delivered, all kinds: 1,698 (harness) and 1,731 (product), over 3,400 visits. Candidates before the budget: 5,425
and 5,483. Cards held at a leave (the `h1` block): 88 and 554; held cards offered again at a later entry to the page: 88
and 94. Cards delivered at a pause past the peak: 284 and 264; at a pause not past the peak: 0 and 0; while a run was
running: 0 and 0.

## H2.3 What is the same, and where the differences sit (evidence, not a ruling)

- **The moment check agrees on every pick.** Every delivered moment pick of the product run (696 under L1, 696 under
  L3) was also put through the harness's own moment check at the same lens, page and time: the two answers are the same
  for all 696 under each lens (`h2-diag.json`). So the E2.4 differences come from which moves were delivered, not from
  `checkMomentPick`. The E2.4 cells the fixes table names hold in the product run (H2.4).
- **Same candidates where no ordering or look-ahead is involved:** `offer-first-run-P0` 1,730 candidates, 1,185 dropped
  because the student started a run, 42 with no quiet moment, in both; `revisit-S9b` 512 candidates in both.
- **Priority among moves due at the same time only (S1 note, departure 8 (a)).** The harness sorts a whole visit's
  candidates by priority with hindsight; the product scheduler delivers at each due time and applies priority only
  among candidates due at that time. A move due earlier (most often the first-run offer or a point) then spends the
  visit's two moves before a later revisit or card is due: "two moves already" rises from 0 to 83 for `revisit-S9b`,
  0 to 264 for `pose-card-S7`, 0 to 145 for `suggest-S2`, and falls from 46 to 0 for `offer-first-run-P0`, which is
  delivered 503 times (E2's first-come count, E3-fixes.md M8) instead of 457.
- **Held cards (D8's second half) without knowing whether the student returns.** The harness holds a card blocked by an
  open run at a leave only when the record shows a later visit to that page, and otherwise counts it "a run in progress
  until the student left"; the product cannot look ahead and holds every such card. "A run in progress until the
  student left" is 0 for all three card rows in the product (455 in the harness); "held" is 554 (88 in the harness), of
  which 94 come back at a later entry (88 in the harness).
- **S2's "no moment for the claim in that run" (S1 note, departure 8 (b)).** The harness checks every moment of the
  record, including later ones that join the run; the product sees only moments already fired. `suggest-S2` candidates:
  1,105 against 1,129.
- **S1 at a return.** The harness's "left a run open, not past the peak" reads whether the run was ever paused past the
  peak, including after the return; the product reads F2's `leftOpen.conditionsMet` (reads before the leave).
  `point-slider-S1` candidates: 663 against 682. Re-offered held cards add to the card rows' candidates.
- **R-display (S4):** 462 against 473 candidates, and "looked" drops 89 against 96. The product's attention signals
  are kept only while the moment's run is open and its tab is reset at each page entry; the harness reads the
  student's events on the moment's page after the run's start. Not traced further.

Which of these is the intended rule is the orchestrator's and the owner's to say (plan 018, "Bail-outs": "the product
and harness differ (H2)").

## H2.4 The fixes table's "Regression check" cells, on the product run

The cells were written for each fix switched on alone in the harness (unit H1). The product has no per-fix switches
(its rules are all on, with the owner's decisions as `FLOOD_SCAFFOLD_DEFAULTS`), so a cell that needs one fix alone
cannot be read from a product run; its all-fixes reading is given instead and marked.

| fix | cell (plan 018 fixes table, as amended) | harness `all,D8-strict` | product `all,D8-strict` | held? |
|---|---|---|---|---|
| M1 | "refused: claim already evidenced" 0 for revisit-S9b, pose-card-S7, point-display-S4 under L1 and L3; point-display-S4 accepted under L3 > 0 | 0 in all six; 261 | 0 in all six; 234 | held |
| M2 | with M2 alone, delivered = 348, 188, 532, 416, 115, 433 | not readable (all fixes on) | not readable (no M2-alone product run). The all-fixes analogue, "delivered" equal to "delivered with priority order" in the same run: 342 = 342, …, 457 = 457 | **not held** in the analogue: 286 against 342, 175 against 186, 382 against 334, 235 against 262, 150 against 117, 503 against 457 |
| M3 | "no run can show" excluding ST-F-034 = 0 (both rows); asked 2,739 and 1,106; "Why?" 3,073 and 1,536 | 0, 0; 2,739, 1,106; 3,073, 1,536 | the same (computed by the harness in both runs; not product code) | held |
| M4 | no visit with an S7 card (or S4 point) for both members of a pair at one moment; S7 candidates < 1,170 | 0 (candidates and delivered); 953 | 0 (candidates and delivered); 957 | held |
| M5 | S4 = 307 visits and 833 moments | 307, 833 | 307, 833 (the harness's facts in both runs) | held |
| M6 | "a run in progress until the student left" over the three card rows < 456; cards delivered while running and not paused = 0 | 455; 0 | 0; 0 | held |
| M7 | no delivered move names S9 or S6; facts 30 and 102; revisit-S9b candidates 504 (M7 alone) | none; 30, 102; 512 with all fixes | none; 30, 102; 512 with all fixes | held for the first two parts; the third not readable with all fixes on (512 in both) |
| M8 | with every fix off except M8, P0 delivered = 503 | not readable | not readable (product P0 delivered with all fixes: 503) | not readable |
| M9 | `suggest-S2` "refused: page cannot reveal the claim" = 0 under L1 and L3; candidate identity (M9 alone) | 0, 0 | 0, 0 | first part held; identity not readable with all fixes on |

## What the product replaces, and how it is fed (the adapter)

With `HAZBOT_E2_PRODUCT=1` the harness (`apps/activity/src/sims/flooding-model/data-replay/e2-offline.test.ts`)
takes candidates, delivery decisions and moment checks from the product: `createFloodScaffold`
(`engine/external/flood-scheduler.ts`, with T1's trigger reader and S1's rows in `engine/external/flood-situations.ts`,
decisions `FLOOD_SCAFFOLD_DEFAULTS`, no `carry`, so a refusal never reaches the budget, as in the harness) and
`checkMomentPick` (`claims/pick.ts`). It keeps its own facts: runs, pauses, seen-enough moments from B1's curves,
coded stances, visits and leave times; its triggers, situations, positions, "Why?" and evidence tables; reach's check
of picks not at a moment; E2's hindsight priority column.

The converted records have no `time-course` and no `statement` entries, so the product is shown each record with
synthetic entries, renumbered in record order: a `time-course` entry after every pause, run end, cut and moment entry
(carrying the read's conditions and the moments there, so the product's own trigger reader fires `seen-enough` and
`paused-past-peak`); a `statement` answer for every coded stance with exactly one claim, placed just before the next
run end at or after it (so R-suggest reads the last card answer as M9 has it, without adding an act the harness does
not count); no `thinking` entry was needed (no answer save names the visit's page, so the harness counts no save as
an act). The product's facts are passed through the options S1 provides for this (`seenEnough`, `facts`,
`pageReveals`). Deliveries stop at the harness's leave time of each visit; the record's end is treated as a leave.
Counts in `h2-diag.json`: 306 records driven; 5,892 time-course entries and 2,811 statement answers injected; 559
single-claim stances after a record's last run end were not injected (no run close reads them).

**Rejected while building (recorded so it is not retried):** placing each statement answer at its own time. The
product counts a statement answer as a student act (`isFloodStudentAct`), the harness does not, and 1,914 of the
answers fell inside a visit at no harness act time; that run raised 250 more first-run offers (1,980 against 1,730),
an artefact of the adapter. Moving the answers to the next run end removed it (1,730 in both).

## How to rerun

```bash
# data side, once: a copy of e3-out and a shadow root, so H1's outputs are never overwritten
cd /Users/chaddorsey/hazbot-data/flood/analysis && cp -Rp e3-out h2-out && mkdir -p h2-root/analysis
cd h2-root/analysis && for d in b1-out c3-out codes records; do ln -s ../../$d $d; done && ln -s ../../h2-out e3-out
# the two runs
cd <worktree>/apps/activity
HAZBOT_E2_FIXES=all,D8-strict HAZBOT_FLOOD_DATA=/Users/chaddorsey/hazbot-data/flood/analysis/h2-root npx vitest run --maxWorkers=3 src/sims/flooding-model/data-replay/e2-offline.test.ts
HAZBOT_E2_PRODUCT=1 HAZBOT_E2_FIXES=all,D8-strict HAZBOT_FLOOD_DATA=/Users/chaddorsey/hazbot-data/flood/analysis/h2-root npx vitest run --maxWorkers=3 src/sims/flooding-model/data-replay/e2-offline.test.ts
cd ../.. && node tools/flood-data/e2-render.mjs --dir h2-out/all+D8-strict && node tools/flood-data/e2-render.mjs --dir h2-out/all+D8-strict+product
```

(The links in the shadow root used here are absolute paths to the same directories.) Each run takes about 5 s.

## Not verified

- That the adapter shows the product exactly what a live page would record. It stands in for F2's facts with the
  harness's B1-curve moments (no series exists in the converted records), for F3 and F4's stances with every coded
  stance, and for card answers with single-claim coded stances; the first-run offers and the moment check match where
  no ordering is involved, which is evidence but not proof.
- The causes in H2.3 beyond the first two (priority without hindsight; holding without look-ahead) were not measured
  separately, for example by rerunning the product with other `FLOOD_SCAFFOLD_DEFAULTS`; doing so would be choosing
  between the rules.
- `students.jsonl` of the two runs differs by construction (the per-visit list follows each scheduler's order); only
  `e2-aggregates.json` is compared.
- S2's live path (moves with `floodRules`, channel `rule`, a refused pick not using the budget) is not what E2.4
  measures and is not exercised here.

## Re-pin (G1-14), 2026-12-06 (unit GF1, `docs/completion/018-GF1.md`)

Reproduced at `529f4ec` (branch `reload-fix`) through a fresh shadow root
(`/Users/chaddorsey/hazbot-data/flood/analysis/gf1-root`, `e3-out -> gf1-out`, a copy of `h2-out`): the product run gives
`5952831609515132622ed80854351798e275e767`, identical on two runs. Against `2f3153e4…`, rendered tables, first
differing cell E2.1, row `seen-enough`, "fires (n)": 2,879 → 2,884 (visits 613 → 617, of 3,400). Other moved cells in
E2.3 (old → new): `pose-card-S7` candidates 957 → 961, delivered 175 → 178; `suggest-S2` candidates 1,129 → 1,136,
delivered 382 → 384; `point-display-S4` candidates 473 → 475, delivered 235 → 237; `point-slider-S1` candidates
682 → 684, delivered 150 → 151. `revisit-S9b` (512 candidates, 286 delivered) and `offer-first-run-P0` (1,730, 503) did
not move. Cause (X1's note, "Defects fixed" 1): 14 runs of 14 students that start after a natural end and a reload are
now counted as runs.


**After GF1 (`2a8be0a`, a reload abandons a run left open; owner's G1-15):** the product run gives
`49b21b124590002e4793c5cac5ae95dcadf5c4a8` (two runs identical), which differs from the reference `59528316…`. That is
reported and not re-pinned. The first differing cell is E2.1, "run-cut, a condition met", "fires": 1,413 → 1,411. E2.3
delivered changes: `revisit-S9b` 286 → 314; all moves 1,739 → 1,732. Full list: `docs/completion/018-GF1.md`.


## Re-pin (owner, 2026-12-06, after GF1)

The owner answered "Yes" to re-pinning the reference to the product run after GF1 (plan 018, amendment "(owner's
answers on triad pages, budget, re-pin, recurrence, tray polish; units FT2, RC2)"). Reproduced by the orchestrator on
`flood-engine` after the GF1, RC1, FS1 and FT1 merges (`91ddf44`, every new switch off), in a fresh shadow root
(`orch-root`, `e3-out` linked to a copy of `h2-out`): two runs, each `1 passed | 1 skipped`, both
`49b21b124590002e4793c5cac5ae95dcadf5c4a8`. This is the reference from now on.
