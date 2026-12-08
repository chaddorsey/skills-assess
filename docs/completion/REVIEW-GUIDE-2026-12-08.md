# Review guide for the owner (2026-12-08)

Written by the orchestrator (Claude Opus 5.5) at the end of plans 019, 016 and 018's remaining work, built on best
guesses while the owner was away, per the owner's 2026-12-07 instruction (verbatim): "if there are questions, make your
best guesses and proceed as much as possible; I'll be away and want you to finish so I can review the full product and
tweak from there." Every best guess is recorded in the unit's completion note with the alternatives rejected. The plan
docs govern; this guide only points.

## Where the product is

- **Branch:** `flood-engine` merged into `main` locally after this guide was committed (see `git log main`; no push). Worktree
  `/Users/chaddorsey/.hazbot-worktrees/engine` is `flood-engine`; the primary checkout `/Users/chaddorsey/Dropbox/dev/hazbot` is
  `main`.
- **Demo server:** `http://localhost:5400/`, served from the engine worktree with the defaults profile ON
  (`VITE_HAZBOT_DEFAULTS` unset). If it is not running: `cd /Users/chaddorsey/.hazbot-worktrees/engine/apps/activity &&
  npx vite --port 5400 --strictPort`.
- **Pins:** replay sha1 `2ba4fae3a1b18c37aed4e1cd2f452ecf7708ea18` (moved once, by G2c, on the owner's condition: the
  sole difference is the added descriptor row, verified by diff); H2 `49b21b124590002e4793c5cac5ae95dcadf5c4a8`
  (never moved).
- **Final checks at `03f63bf`** (the last code merge): six pedagogy `--check` 0; tsc 0 in 5 packages; vitest contracts
  53, sim-host 204, stage 341, reporting 150, activity 3780 passed / 6 skipped; test:scripts 295 / 0 / 2; replay
  `2ba4fae3…`; H2 `49b21b12…`. **Full browser pass `eng-final`: 105 of 106 specs passed (247 tests passed, 1 failed,
  6 skipped).** The one failure, `wildfire-resources` test 4 (the Agree button stayed disabled 30 s after posing
  ST-W-033 during a running wildfire run), passed 3 of 3 on rerun (`eng-final-wr1`); G2b saw the same test fail once
  under load. Recorded as an intermittent fault, below. Summaries: `/tmp/hazbot-e2e/e2e-eng-final-summary.txt`,
  `e2e-eng-final-wr1-summary.txt`.

## What to try (each URL on the demo server)

| Try | URL | Look for |
|---|---|---|
| Wildfire, profile on | `/?page=a2p5&defaults=on` | the thinking box's button row stays in view as the idea box grows (G2b); glosses, resources tray, ask/revisit on the card, starters |
| Flood, guided page | `/?sim=flooding-model&page=a2p1&defaults=on` | starters, statement card, glosses; Next page is a full page change with only-new-things tours (M2) |
| Flood graph marks | `/?sim=flooding-model&page=a1p7&defaults=on`, run past the peak | ring at the graph's peak; key under the graph "Up: Flood Area (acres). Across: Time (days)." (W1m) |
| Flood map marks | same, open the Maps tab; choose Permeability | one ring at the Maps tab the first time; permeability key under the frame |
| Open flood page with the Lab | `/?sim=flooding-model&page=open&defaults=on&companion=lab:a2p5` | Lab tab; switch to the Past map and finish a run: ST-F-034 / ST-F-011 can be posed for real (G2d spec `open-posing`); with `triads=1` the Lab triads TR-F-L1/L2 can be posed here only (G2a) |
| The Lab, profile on | `/?sim=lab&page=a2p5&defaults=on` and `page=a3p2` | ask, revisit and starters now on; ask reads the Lab's own claim map (G2d fixed a wrong flood map); add `&drafts=1` to see the Lab's situations rows run (PROPOSED, marked) |
| Connected Bio | `/?sim=connected-bio-spaces&page=<page>` | unchanged ("run" left as is, 9=A) |
| Teacher report | spec `e2e/g2e-linked-report.spec.ts`, `e2e/ct-report.spec.ts` | learner card lists `linked-mechanism-and-effect-with-evidence` under 3.2 with the owner's words; counts toward no level |

Pictures for each unit are in `docs/completion/019-<unit>-shots/` (M1, M2, G2b, W1m, and earlier units).

## Units finished since the G2 review

| Unit | Merge | What | Note |
|---|---|---|---|
| M1 | `718c2a2` | wildfire marks from the G2 answers | `019-M1.md` |
| M2 | `c959fd5` | flood page tours (only-new), per-simulation stop acts, Lab tours approved, 45 word rows approved | `019-M2.md` |
| G2b | `10f8d9e` | thinking-region fit, warming key, queue status file, two Lab setups told apart, W15 hours (approved) | `019-G2b.md` |
| G2a | `43209a1` | Lab triads on the open page; route groups and two statements HELD as patches | `019-G2a.md` |
| W1m | `6afa341` | the four W1 marks, as a common `SimAdapter.marks` member | `019-W1m.md` |
| G2c | `ab503c4` | descriptor `linked-mechanism-and-effect-with-evidence`; replay re-pinned | `019-G2c.md` |
| G2e | `f7e8558` | the descriptor fires; flood's report offers the open page and its statements | `019-G2e.md` |
| G2d | `03f63bf` | Lab profile ask/revisit/starters/situations; Lab situations rows mounted (drafts); real open-page posing spec | `019-G2d.md` |

## Decisions waiting on the owner (each with the best guess in force)

1. **Apply the two held G2a patches.** The permission system refused the agent's fixture and schema rewrite, so they
   are not applied: `docs/completion/019-G2a-routes.patch` (Lab claims row 12, approved: route groups ANY-F-034/035)
   and `docs/completion/019-G2a-statements.patch` (the two approved misconception statements, ST-F-043/044). Step:
   allow the rewrite, `git apply` both, regenerate with `HAZBOT_WRITE_SCHEMA=1 HAZBOT_WRITE_FIXTURES=1`, confirm the
   fixture diff is additions only, re-measure replay and H2. Best guess: apply.
2. **Words for the two new statements' reveal and placement** (P1 Lab reveal for ST-F-044 on a2p5, P2 for ST-F-043 on
   a3p2, P3 where the card poses them): `docs/pedagogy/review/statements-flood-additions-2026-12-07.md`.
3. **Lab run labels repeat** across the two Lab setups ("run 1" twice) since G2b counts runs per setup. Draft words to
   tell them apart, e.g. "Lab run 1 (setup a2p5)" — the setup names are the owner's (OL7). Best guess: leave until
   the owner names the setups.
4. **The Lab card's picker shows "Run 1 —"** with an empty set-up line (from L5; OL7 owner's words).
5. **Permeability key shown twice** on flood's Maps tab with Permeability chosen (ours under the frame, the
   simulation's own inside). Hiding ours there needs a new anchor (changes `surface.json`). Best guess: accept for
   now.
6. **An attach control on flood's words box.** Flood has no way for a student to attach a saved item to an idea, so the
   linked-piece descriptor fires only on records with attachments (the G2e spec appends them). Product shape: owner.
   Best guess: add one, mirroring wildfire's thinking box.
7. **Card answers as linked pieces.** Only idea pieces make the descriptor ("to one idea"). Best guess: keep.
8. **`situations=1` on the Lab by default** while the Lab's rows are PROPOSED: it does nothing without `drafts=1` and
   logs no refusal. Best guess: keep in the profile.
9. **Lab triads on the Lab pages** stay drafts (only the open flood page poses them, option (a) of rows 7–8).
10. **W15 hour lines** are approved and generated but show on no page until the unfinished-run picker (plan 018 D2) is
    built on some simulation.
11. **Still the owner's from before:** Connected Bio's run (left), the Lab card's look, flood page tours as `tour:<page>`
    moves (open from F6).

## Open faults

- **Intermittent:** `e2e/wildfire-resources.spec.ts` test 4: after `statement.pose` of ST-W-033 during a running
  wildfire run, Agree sometimes stays disabled past 30 s (2 failures seen in about 8 runs; passes alone). Not
  diagnosed: either the spec's timing or a real wait in the card's enabling rule. Best guess: diagnose in the next
  session before any classroom use.

## Known not verified (from the units' notes)

- A Lab revisit in the browser (unit-tested only); the model-tab tour stopped by a student act (unit-tested only).
- W1m marks with the opening on, at other viewport sizes, during tours, with reduced motion.
- Two Lab setups in one browser session (G2b, unit-tested only).
- The linked item on the class view and the systems page (only the learner card was checked).

## Owner's answers on the hand-over page (2026-12-08, verbatim)

"I just reviewed that page -- take all untouched as confirmed." The page (https://claude.ai/artifact/KjqhBDAejzjAoMdX4tnrsT)
keeps its choices in the owner's browser only; no pasted answers and no comment threads reached the orchestrator, so
every decision is read as its best guess, confirmed:

1. A: apply both held G2a patches; the owner allows the fixture and schema rewrite.
2. A: draft P1–P3 (reveal and placement for ST-F-043/044) for the owner's approval.
3. A: Lab runs per setup: leave until the owner names the setups.
4. B: hide the dash in the Lab picker's "Run 1 —" until the set-up words exist.
5. A: permeability key shown twice: accept for now.
6. A: add an attach control on flood's words box, mirroring wildfire's thinking box.
7. A: linked pieces stay ideas only.
8. A: `situations=1` stays in the Lab's defaults.
9. A: Lab triads stay drafts on the Lab pages.
10. A: diagnose the intermittent `wildfire-resources` test 4 next.
11. A: reading "build it now" as covering the pinned-test line is fine.
12. A: flood page tours stay without `tour:<page>` moves.

If the owner later pastes changed answers, those win and this section is corrected with them.

## Owner's answers on P1–P3 and the Lab rows (2026-12-08, verbatim)

"P1 - a; P2 - a; P3 - b; you may change these all. Rows yes."

Read by the orchestrator as:
- **P1 = (a):** enter ST-F-044's Lab reveal entry on a2p5 as drafted, moment `water-table-at-surface`
  (`docs/pedagogy/review/statements-flood-additions-2026-12-07.md`, G3a's P1).
- **P2 = (a):** enter ST-F-043's Lab reveal entry on a2p5, after a measuring unit confirms in the browser that water
  landing on a2p5's banks reaches the river; the measuring unit drafts the new seen-enough moment and its reader. If the
  measurement shows it does not, bail out and report.
- **P3 = (b):** pose them on the Lab's a2p5 (after ST-F-010, ST-F-034, in flood's table order) AND on the open flood
  page with the Lab tab (`companion=lab:…`).
- **"you may change these all":** the owner allows the claim map, claims and reach fixtures, flood snapshot schemas and
  named test edits these entries move (as hand-over item 1A did). Replay and H2 must still be measured; a moved pin
  needs a diff showing only these entries' rows.
- **"Rows yes":** the plan 016 L8 Lab rows (R-lab-card, R-lab-tour, R-co-model-tab, R-co-link) and the Lab ladder are
  APPROVED; they run without `drafts=1`. The Lab triads (TR-F-L1/L2) on the Lab pages are NOT covered (item 9A stands).

## Owner's answer on the flood attach control (2026-12-08, verbatim)

"Re: the farther-above question collapse until a student opens it, then turn it on by default."

Read by the orchestrator as: the attach control on flood's words box (G3b, `attach=1`) is collapsed until the student
opens it, so it no longer pushes the saved-runs shelf past its limit; then `attach=1` joins flood's defaults profile.
Plan 019 unit G5 carries it out.

## Owner's answer on a live dashboard (2026-12-08, verbatim)

"yes, build the researcher dashboard; teachers and researchers only"

Read by the orchestrator as: build a live researcher dashboard as a SEPARATE page (`/dashboard.html`) in the
activity app, opened in a second tab on the same origin. It reads the same browser's record live and runs the
reporting layer over it. Plan 010's boundary is unchanged: the activity page never imports `@hazbot/reporting`, and
no level, rating or dashboard is ever shown to a student. Teachers and researchers only. No model, no network, no
spend; text-only indicators are listed as needing a model, never guessed. Plan 019 unit G6 carries it out.

## Owner's request on flood offers (2026-12-08, verbatim)

"And please draft the entries for the other flood pages"

Context: the researcher dashboard (G6) rates a flood page only where a written offer exists; today that is a2p1, a4p5 and open. Read by the orchestrator as: DRAFT the offers for flood a1p7, a2p6, a3p4, a4p7, a5p2, a5p4 and a5p5, for the owner's review. Drafted, not approved. They enter no report until the owner approves them, because entering them may move replay or H2. Plan 019 unit G7 carries it out.

## Owner's answer on the H2 re-pin and merging G4 and G5 (2026-12-08, verbatim)

"go on both"

This answered two questions. The first asked to re-pin H2 from `49b21b124590002e4793c5cac5ae95dcadf5c4a8` to `ac95fd063faefaf04e6456dfffd4b0aea37753b7`. The only difference is two added `claimKinds` entries, `ST-F-043` and `ST-F-044`, both "mechanism". The orchestrator verified this: removing those two keys and writing the file back as 2-space JSON gives exactly `49b21b12…`. The second asked to merge G4 and G5 now. Both are approved.

The owner confirmed it separately, verbatim: "approve the pin". **H2 is now pinned at `ac95fd063faefaf04e6456dfffd4b0aea37753b7`** (from `49b21b124590002e4793c5cac5ae95dcadf5c4a8`). The replay pin is unchanged at `2ba4fae3a1b18c37aed4e1cd2f452ecf7708ea18`.

## Owner's answers on the flood offers (2026-12-08, verbatim)

"1) yes; 2) c; 3) go with your guess"

The sheet is `docs/pedagogy/review/flood-offers-2026-12-08.md` (plan 019 unit G7). The orchestrator reads the answers as follows:
- **1 = yes:** the seven offers (a1p7, a2p6, a3p4, a4p7, a5p2, a5p4, a5p5) are APPROVED as drafted.
- **C1 = (c):** add a `thinking` switch to flood's offers on all nine curriculum pages, as `statements` has. The dashboard infers it from a words (thinking) entry on the page. The replay passes no switch, so its output must not move.
- **C2 = (a):** keep `time-period` on every page for now. Dropping it from all nine pages is a later cleanup.

G7 carries out C1 (c) before the offers are merged.

## Owner's request on the dashboard's layout (2026-12-08, verbatim)

"Organize the dashboard so it's more apparent at a glance where the learner is with regard to critical thinking levels and the evidence is displayed more prominently when clicked. Consider card layouts that show the hierarchy and color levels and larger fonts"

Plan 019 unit G8 redesigns the dashboard's view (G6) to match. It is a view-only change: the pipeline and the reporting rules are untouched, and the dashboard stays for teachers and researchers only.

Owner, 2026-12-08, verbatim: "merge yes" (merge G7: the seven flood offers, approved, and the `thinking` switch, C1 (c)).

## Owner's answer on the dashboard redesign (2026-12-08, verbatim)

"Great -- proceed in this direction and follow your best guesses"

Read by the orchestrator as: merge G8 as built, and keep its two best guesses.
- In dark mode the shade order is reversed, so the highest level is the brightest.
- "Seen, no level yet" stays an outlined, empty ladder.

## Owner's request: a button to trigger a family dispute (2026-12-08, verbatim)

"Can you give me a switch to display a subtle button at lower left to trigger a family dispute at any given time?"

Read by the orchestrator as: a URL switch, `dispute=1`. It is a testing control in no defaults profile. It shows a small, subtle button at the lower left of the activity page. Pressing it poses a triad, meaning the family dispute in which three siblings each hold one sign, through the page's existing triad poser and dispatcher (source `debug`). It works on flood, wildfire and the Lab, on whatever page is open, and the family loads with it.

Best guesses:
- Each press poses the next triad that can pose on the page.
- The existing rules still apply. A triad never comes up during a run. If a press is refused, the button shows the reason briefly.
- No student-facing words: the button has an icon and a tooltip for the tester.

Plan 019 unit G9 builds it.

The owner corrected the placement, verbatim: "actually lower right". The button sits at the **lower right**.

Owner, 2026-12-08, verbatim: "go for it -- merge" (merge G9, the `dispute=1` testing button).
