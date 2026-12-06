# RC2 measure: statement moves with resource offers outside `maxMoves` (plan 018, unit RC2)

Written 2026-12-06 by a build agent (Claude Opus 5.5) for the orchestrator, worktree
`/Users/chaddorsey/.hazbot-worktrees/rc2`, branch `rc2` (from `flood-engine` at `91ddf44`). Plan:
`docs/plans/2026-12-05-018-feat-flood-engine-and-scaffolding-build-plan.md`, "Amendment 2026-12-06 (owner's answers on
triad pages, budget, re-pin, recurrence, tray polish; units FT2, RC2)", RC2 "Budget (answer 2)". Completion note:
`docs/completion/018-RC2.md`. The RC1 measure this reruns: `docs/analysis/flood-data/RC1-resources-measure.md`.
**Aggregates only**: no id, no student text, every count of 1 to 4 written "fewer than 5", every denominator given.
Student-level outputs stay under `/Users/chaddorsey/hazbot-data/flood/analysis/rc2-out/`.

## What was run

H2's offline replay on the product path (`apps/activity/src/sims/flooding-model/data-replay/e2-offline.test.ts`,
`HAZBOT_E2_FIXES=all,D8-strict`, `HAZBOT_E2_PRODUCT=1`) over the 306 converted records and 3,400 page visits, on a new
shadow root `rc2-root` (its `e3-out` is the new directory `rc2-out`; `b1-out`, `c3-out`, `codes`, `records` linked):

| run | code | switch | `e2-aggregates.json` sha1 |
|---|---|---|---|
| reference (no resource offers) | `91ddf44` and RC2 alike | none | `49b21b124590002e4793c5cac5ae95dcadf5c4a8` (the pinned reference) |
| RC1's rule, at the base | `91ddf44` | `HAZBOT_E2_RESOURCES=1` | `27a4daa796221c3544be3ef0ec416dde0d27e272` |
| **RC2** | RC2's code commit | `HAZBOT_E2_RESOURCES=1` | **`49b21b124590002e4793c5cac5ae95dcadf5c4a8`** |

The RC2 runs (reference and with resource offers) were each made twice, with identical bytes both times
(`rc1-resources.json` `2976e26bdb70290fc0de413519acc671d5e4f21f`, `h2-diag.json`
`f00a9f9429fc3aecb3d61822f110a5a8ee010298` both times). R-resource decisions are tallied apart (`rc1-resources.json`)
and never enter the move tables.

**The result: with resource offers, the move tables are byte-identical to the reference.** The statement cards
delivered equal the run without resource offers, as the amendment requires.

## Statement moves delivered (3,400 visits)

| move (row) | candidates | without resource offers (reference) | with, RC1's rule (base `91ddf44`) | **with, RC2** |
|---|---|---|---|---|
| revisit-S9b (a card) | 566 | 314 | 287 | **314** |
| pose-card-S7 (a card) | 1,021 | 188 | 162 | **188** |
| suggest-S2 (a card) | 1,136 | 362 | 332 | **362** |
| **statement cards, the three together** | 2,723 | **864** | 781 (−83, −9.6 %) | **864 (0)** |
| point-display-S4 | 484 | 242 | 205 | **242** |
| point-slider-S1 | 687 | 123 | 123 | **123** |
| offer-first-run-P0 | 1,730 | 503 | 503 | **503** |
| all moves of the table | 5,624 | 1,732 | 1,612 | **1,732** |

Visits with 0, 1, 2 table moves (of 3,400): reference and RC2 2,052 / 964 / 384; RC1's rule 2,052 / 1,084 / 264.

These numbers are on the `49b21b12…` reference (after GF1, FS1 and FT1). RC1's own measure (848 → 767) was on the
earlier `59528316…` reference, so its cells differ from this table's; the loss under RC1's rule is about the same size
on both (−81 then, −83 now).

## Resource offers (the same 3,400 visits; once per visit, before the owner's "once per student" ruling below)

RC2 also removed the recurrence card (the owner's answer 4), so its candidates are gone from the RC2 column.

| offer | candidates (base / RC2) | delivered: RC1's rule / **RC2** | suppressed, one resource offer already: RC1 / RC2 | two moves already: RC1 / RC2 | a run in progress until the student left (both) | no quiet moment before the student left (both) |
|---|---|---|---|---|---|---|
| water-table card | 1,346 / 1,346 | 723 / **806** | 20 / 187 | 250 / 0 | 293 | 60 |
| levees card | 608 / 608 | 273 / **334** | 5 / 133 | 189 / 0 | 128 | 13 |
| the note (Hazbot points at it) | 534 / 534 | 58 / **119** | 47 / 293 | 307 / 0 | 108 | 14 |
| recurrence card | 153 / removed | 19 / — | 9 / — | 87 / — | 35 / — | fewer than 5 / — |
| **all** | **2,641 / 2,488** | **1,073 / 1,259** | 81 / 613 | 833 / 0 | 564 / 529 | 90 / 87 |

Under RC2, nothing is suppressed by "two moves already this visit" (0 of 2,488); the one-per-visit limit
(`maxResources` 1) now does that work: 613 of 2,488 are suppressed by it, most of them the note (293 of 534) arriving
after a card in the same visit. Delivered resource offers rise from 1,073 to 1,259 (of 2,641 and 2,488 candidates).
In the base run the family's recurrence dispute was raised 45 times and the recurrence card withheld as contradicting
15 times; under RC2 neither exists (no `disputesRaised` and no `withheldAsContradicting` tally). The flood-diamond
card is not measured, as in RC1 (its trigger needs F3's exposed tier, which the converted records do not give the
harness).

## Once per student (the owner, 2026-12-06: "yes to once per student and then remain in the tray")

Rerun after the ruling (commit `8d804d8`), each run twice with identical bytes. Each card and the note now arrive once
per student: the harness gives every page's reader the student's arrivals so far (its delivered R-resource offers).
`maxResources` 1 per visit, the quiet interval, "never during a run" and "statement cards first" are unchanged. The
comparison run, `HAZBOT_E2_RESOURCES_PER_VISIT=1`, reads the earlier rule (once per visit) and reproduces the
per-visit numbers above (806, 334, 119).

| run | `e2-aggregates.json` | `rc1-resources.json` |
|---|---|---|
| once per student (`+resources`) | `49b21b12…` (equal to the reference) | `725c4e496fab47ead388b30ba719fd620ca33e1e` |
| once per visit (`+resources+per-visit`) | `49b21b12…` | `f18435f3f07cc6aa0db7a5963b2da19212caea00` |

The statement moves are still byte-identical to the reference under both rules: 864 statement cards.

**Deliveries per card (candidates in brackets), before (once per visit) and after (once per student):**

| offer | once per visit | once per student |
|---|---|---|
| water-table card | 806 (of 1,346) | 217 (of 406) |
| levees card | 334 (of 608) | 200 (of 293) |
| the note (Hazbot points at it) | 119 (of 534) | 176 (of 304) |
| **all** | **1,259 (of 2,488)** | **593 (of 1,003)** |

Once per student, the suppressions are as follows:
- 85 by `maxResources` (was 613);
- 292 by a run in progress until the student left;
- 33 with no quiet moment before the student left.

The note is delivered more often (176, against 119) because the cards no longer take each visit's one resource offer
again and again.

**Resource deliveries per student (cards plus the note's ushering), over 306 students:**

| | once per visit (the earlier rule) | once per student (RC2) |
|---|---|---|
| mean | 4.11 | 1.94 |
| median | 4 | 2 |
| maximum | 13 | 3 |
| students with 0 | 67 (21.9 %) | 67 (21.9 %) |
| with 1 | 23 (7.5 %) | 31 (10.1 %) |
| with 2 | 22 (7.2 %) | 62 (20.3 %) |
| with 3 | 26 (8.5 %) | 146 (47.7 %) |
| with 4 | 27 (8.8 %) | 0 |
| with 5 or more | 141 (46.1 %) | 0 |

The per-visit tail, as counts of students out of 306:
- 5: 25;
- 6: 27;
- 7: 33;
- 8: 31;
- 9: 15;
- 10: 8;
- 12: fewer than 5;
- 13: fewer than 5.

The maximum under once per student is 3 because the harness never makes the fourth offer, the flood-diamond card,
due (its trigger is not fed, as above).

## How to rerun

```bash
D=/Users/chaddorsey/hazbot-data/flood/analysis; mkdir -p $D/rc2-out $D/rc2-root/analysis
cd $D/rc2-root/analysis && for x in b1-out c3-out codes records; do ln -sfn $D/$x $x; done && ln -sfn $D/rc2-out e3-out
cd <worktree>/apps/activity
HAZBOT_E2_PRODUCT=1 HAZBOT_E2_FIXES=all,D8-strict HAZBOT_FLOOD_DATA=$D/rc2-root npx vitest run --maxWorkers=3 src/sims/flooding-model/data-replay/e2-offline.test.ts
HAZBOT_E2_RESOURCES=1 HAZBOT_E2_PRODUCT=1 HAZBOT_E2_FIXES=all,D8-strict HAZBOT_FLOOD_DATA=$D/rc2-root npx vitest run --maxWorkers=3 src/sims/flooding-model/data-replay/e2-offline.test.ts
HAZBOT_E2_RESOURCES=1 HAZBOT_E2_RESOURCES_PER_VISIT=1 HAZBOT_E2_PRODUCT=1 HAZBOT_E2_FIXES=all,D8-strict HAZBOT_FLOOD_DATA=$D/rc2-root npx vitest run --maxWorkers=3 src/sims/flooding-model/data-replay/e2-offline.test.ts
shasum $D/rc2-out/all+D8-strict+product/e2-aggregates.json $D/rc2-out/all+D8-strict+product+resources/e2-aggregates.json
```

The base column was run at `91ddf44` (before RC2's code commit) with the second command; its outputs are kept in
`rc2-out/base-91ddf44-resources/`.

## Not verified

- As RC1's measure: the adapter's limits are H2's; whether the converted records' events carry the same values on a
  live page was not checked beyond the reader's unit tests.
- Byte-identity of the move tables follows from the scheduler's rule (a resource offer neither checks nor uses
  `maxMoves`, and the quiet interval and run state are read from student acts and triggers, not from deliveries); it
  was measured on this data only.
