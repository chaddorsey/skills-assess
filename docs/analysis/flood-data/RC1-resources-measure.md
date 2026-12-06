# RC1 measure: what resource offers cost the statement moves under the RC1 budget (plan 018, unit RC1)

Written 2026-12-06 by a build agent (Claude Opus 5.5) for the orchestrator, worktree
`/Users/chaddorsey/.hazbot-worktrees/resource-cards`, branch `resource-cards`. Plan:
`docs/plans/2026-12-05-018-feat-flood-engine-and-scaffolding-build-plan.md`, "Amendment 2026-12-06 (resource cards:
placement and budget; unit RC1)", "The measure (reported, not a gate)". Completion note: `docs/completion/018-RC1.md`.
**Aggregates only**: no id, no student text, every count of 1 to 4 written "fewer than 5", every denominator given.
Student-level outputs stay under `/Users/chaddorsey/hazbot-data/flood/analysis/rc1-out/`.

## What was run

H2's offline replay on the product path (`apps/activity/src/sims/flooding-model/data-replay/e2-offline.test.ts`,
`HAZBOT_E2_FIXES=all,D8-strict`, `HAZBOT_E2_PRODUCT=1`), over the same 306 converted records and 3,400 page visits,
twice:

| run | switch | `e2-aggregates.json` sha1 |
|---|---|---|
| without resource offers (the reference) | none added | `5952831609515132622ed80854351798e275e767` |
| with resource offers | `HAZBOT_E2_RESOURCES=1` (new, RC1) | `1e633fe7877a571fa985a3409a7ffd48437912fb` |

Each run was made twice with identical bytes (`rc1-resources.json` `a184567660a2583913b89aef4b1f8b73e6f05f33` both times).

With the new switch the product's scaffold is handed the resource offers as R-resource candidates
(`engine/external/flood-scheduler.ts`, RC1's budget: an engine move under `maxMoves` 2, its own limit `maxResources` 1,
the 20 s quiet interval, never while a run blocks a card, never `maxCards`, after a statement card due at the same time).
The offers come from the product's resource reader (`features/resources.ts` `createResourceReader`), one per module page.
R-resource decisions are tallied apart and never enter the move tables, so the move tables show only what the offers
cost the statement moves.

**A correction to carry, with its evidence.** H2's product reference was `2f3153e4b8ae390248531c3874e4b4982b82894d`
(`docs/completion/018-H2.md`). The same command now gives `59528316…` at this unit's base `58133ae` (run with
`apps/activity/src` and `packages/contracts/src` checked out at `58133ae`) and at RC1's commit alike, so the change came
from a unit merged between H2 and `58133ae`, not from RC1. It was not traced. The reference here is `59528316…`.

## Statement moves delivered, without and with resource offers (3,400 visits)

| move (row) | candidates | delivered without | delivered with | change |
|---|---|---|---|---|
| revisit-S9b (R-revisit, a card) | 512 | 286 | 264 | −22 |
| pose-card-S7 (R-card, a card) | 961 | 178 | 154 | −24 |
| suggest-S2 (R-suggest, a card) | 1,136 | 384 | 349 | −35 |
| **statement cards, the three together** | 2,609 | **848** | **767** | **−81 (−9.6 %)** |
| point-display-S4 (R-display) | 475 | 237 | 200 | −37 |
| point-slider-S1 (R-slider) | 684 | 151 | 151 | 0 |
| offer-first-run-P0 (R-first-run) | 1,730 | 503 | 503 | 0 |
| all moves of the table | 5,498 | 1,739 | 1,621 | −118 |

Every loss is to "two moves already this visit": for the three card rows that suppression rises from 492 to 732 while
"one card already this visit" falls from 648 to 489 (a resource offer delivered earlier in the visit takes one of the
two moves, so a later card meets the move limit first). No candidate count changed. Visits with two table moves fall
from 388 to 270, with one rise from 963 to 1,081; visits with none stay 2,049 (of 3,400).

## Resource offers (candidates 2,641, over the same 3,400 visits)

| offer | delivered | budget: two moves already | budget: one resource offer already | a run in progress until the student left | no quiet moment before the student left | candidates |
|---|---|---|---|---|---|---|
| water-table card | 719 | 254 | 20 | 293 | 60 | 1,346 |
| levees card | 275 | 186 | 7 | 127 | 13 | 608 |
| recurrence card | 19 | 86 | 10 | 35 | fewer than 5 | 153 |
| the note (Hazbot points at it) | 58 | 306 | 48 | 108 | 14 | 534 |
| **all** | **1,071** | **832** | **85** | **563** | **90** | **2,641** |

Suppressed by the budget (the two limits together): 917 of 2,641. The flood-diamond card is not measured: its trigger
(two factor claims each exposed) needs F3's exposed tier, which the converted records do not give the harness, so it
never fell due here. The recurrence card was withheld as contradicting the student's latest stance 15 times (not a
candidate). The family's recurrence dispute (signs, not a resource offer, not budgeted) was raised 45 times; the risk
dispute never, because the injected answers carry no posing.

## Reading (for the owner's judgement, not a ruling)

- Counting resource offers as moves costs 81 statement cards of 848 (9.6 %) and 37 display points; the resource offers
  gain 1,071 arrivals. The owner asked to count them "as long as that won't limit what we want to do in problematic
  ways"; this is the size of that limit under `maxMoves` 2.
- The alternatives are options, not new rules: `maxResources` (default 1) on the scheduler, and resource offers not
  counted against `maxMoves` (not built; it would be a change to `flood-scheduler.ts` `deliver`).

## How to rerun

```bash
# data side, once: a shadow root whose e3-out is a new directory (H2's outputs are not touched)
D=/Users/chaddorsey/hazbot-data/flood/analysis; mkdir -p $D/rc1-out $D/rc1-root/analysis
cd $D/rc1-root/analysis && for x in b1-out c3-out codes records; do ln -sfn $D/$x $x; done && ln -sfn $D/rc1-out e3-out
cd <worktree>/apps/activity
HAZBOT_E2_PRODUCT=1 HAZBOT_E2_FIXES=all,D8-strict HAZBOT_FLOOD_DATA=$D/rc1-root npx vitest run --maxWorkers=1 src/sims/flooding-model/data-replay/e2-offline.test.ts
HAZBOT_E2_RESOURCES=1 HAZBOT_E2_PRODUCT=1 HAZBOT_E2_FIXES=all,D8-strict HAZBOT_FLOOD_DATA=$D/rc1-root npx vitest run --maxWorkers=1 src/sims/flooding-model/data-replay/e2-offline.test.ts
```

## Not verified

- The adapter's limits are H2's (E3-regression.md, "Not verified"); the resource reader adds the converted records'
  own student events (gauge tabs, Starting Water Level, the Levee button) and the injected coded answers. Whether these
  events carry the same values on a live page was not checked beyond the reader's unit tests.
- Which unit moved the product reference from `2f3153e4…` to `59528316…`.
