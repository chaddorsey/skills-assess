# Plan 019, G2: review gate (a stop for the owner), 2026-12-07

Written by the orchestrator (Claude Opus 5.5). Plan 019's G2: "Pictures of each mirrored affordance on wildfire and
flood, the capability table for all four simulations, the list of draft rows awaiting approval, and every gate's
numbers. Nothing further is built until the owner rules." The plan governs; this note is its evidence.

## What was built since the owner's "go" (plan 019 section 6e), all merged on `flood-engine`

| Unit | What | Merge | Completion note |
|---|---|---|---|
| F1 | Sentence starters on every simulation that declares them (`starters=1`) | `eb68f91` | `019-F1.md` |
| R2 | Wildfire resource cards in the tray; flood picture cards; risk words as three cards | `b851c0d`, `1ccceba` | `019-R2.md` |
| plan 016 L1-L10, L5m | The Lab water model linked to the Flood Explorer; the owner's Lab claims approval entered | `22f9fd9` … `76d406a` | `016-L*.md` |
| F5 | The open flood page's statements (`open-statements=1`) | `dae315b` | `019-F5.md` |
| F6, F6b | Flood page order ("Next page", `nextpage=1`, a full navigation) and wordless page tours (`tour=1`) | `1b6aa18`, `2cec463` | `019-F6.md`, `019-F6b.md` |
| F2, F2b | Wildfire facts (OD9 PROVISIONAL) on the adapter; the evidence request, "Why?" and revisit on wildfire | `36961d5`, `9a12251` | `019-F2.md`, `019-F2b.md` |
| F3 | Wildfire glosses (draft rows) | `8726b94` | `019-F3.md` |
| F7 | Connected Bio declared (OD12: family, Hazbot, record only) | `21ad21e` | `019-F7.md` |
| F8 | The inspector's Ideas tab reads the curriculum (flood, and the Lab after L5m) | `8ce32da` | `019-F8.md` |
| F4, F4b, F4c, F4d | Wildfire on the common situations scheduler (`situations=1`); engine option `statementPosing`; held cards; triads with the table (under the owner's engine ruling) | `d09d287` … `928909c` | `019-F4*.md` |
| DF3 | The defaults profile (OD13, 6a, OL10); Save in view at 1440x900 | `c202567` | `019-DF3.md` |

Every orchestrator-named test edit is in that unit's "Amended" bullet in plan 019 (or plan 016 6b.3), with old values.

## Gates at `5d37e73`

| Gate | Value |
|---|---|
| tsc, five packages | 0 each |
| vitest contracts / sim-host / stage / reporting | 53 / 204 / 341 / 148 |
| vitest activity | 3674 passed, 6 skipped |
| test:scripts | 289 pass / 0 fail / 2 skipped |
| pedagogy-check | 21 |
| scaffold-wording / glosses / situations `--check` | 0 each |
| replay sha1 (every unit's agent) | `2ffbf03f03320221154b8e06492be1657bc37c1d`, unchanged all day |
| H2 (every unit's agent) | `49b21b124590002e4793c5cac5ae95dcadf5c4a8`, unchanged all day |

Browser checks on each merged tree (summaries `/tmp/hazbot-e2e/e2e-eng-*merge-summary.txt`): all passed; the last is
listed at the end of this note.

## The capability table, all four simulations (generated from `capabilitiesOf` at `5d37e73`)

ON = every member the feature needs is declared; part / no = what is missing, in brackets.

| Feature | Wildfire | Flood | Lab | Connected Bio |
|---|---|---|---|---|
| bridge | ON | ON | ON | ON |
| hazbot | ON | ON | ON | ON |
| actions | ON | ON | ON | ON |
| family | ON | ON | ON | ON |
| scripts | ON | ON | ON | ON |
| opening | ON | ON | no (curriculum.opening) | no (curriculum.opening) |
| page-tour | ON | ON | ON | no (scripts tour-<page>) |
| affordance-tour | ON | ON | ON | no (curriculum.claims) |
| causal-engine | ON | no (engine) | no (engine) | no (engine) |
| thinking-frames | ON | no (engine) | no (engine) | no (engine) |
| engine-statement-card | ON | no (engine) | no (engine) | no (engine) |
| saved-runs | ON | ON | ON | no (runRecord, runPhase) |
| page-change | ON | ON | no (curriculum.pageOrder) | no (curriculum.pageOrder) |
| statement-card | no (statements no engine poses) | ON | ON | no (curriculum.statements, facts) |
| engine-triads-signs | ON | no (engine) | no (engine) | no (engine) |
| resources | ON | ON | no (curriculum.resources) | no (curriculum.resources, facts) |
| situations | ON | ON | ON | no (curriculum.situations, curriculum.claims, facts) |
| wordless-ladder | no (curriculum.ladder, statements no engine poses) | ON | ON | no (curriculum.ladder, facts) |
| facts-tiers | no (statements no engine poses) | ON | ON | no (facts) |
| words-box | no (statements no engine poses) | ON | ON | no (facts) |
| glosses | ON | ON | no (curriculum.glosses) | no (curriculum.glosses, facts) |
| claims | ON | ON | ON | no (curriculum.claims) |
| wording | ON | ON | ON | no (curriculum.wording) |
| open-page | no (pages.behindSwitch) | ON | no (pages.behindSwitch) | no (pages.behindSwitch) |
| inspector | ON | part (engine) | part (engine) | part (engine) |
| defaults | ON | ON | ON | no (defaults profile entry) |
| companion | no (curriculum.companions) | ON | no (curriculum.companions) | no (curriculum.companions) |

Counts: wildfire 21 ON, 6 no; flood 22 ON, 1 part, 4 no; Lab 16 ON, 1 part, 10 no; Connected Bio 5 ON, 1 part, 21 no
(OD12: nothing that needs content until the owner approves its statements).

## Waiting on the owner (each with a best guess; nothing student-facing is approved by building it)

| # | Item | Where | Best guess |
|---|---|---|---|
| 1 | Wildfire situations: coexistence with the causal engine (A-D), row R-card, parameters D3-D10 | `docs/pedagogy/review/situations-wildfire.md` (10 Owner lines) | B (built); R-card A; flood's numbers |
| 2 | Wildfire glosses: 7 rows, words W4-W-* | `docs/pedagogy/review/glosses-wildfire.md` | A, except wind-direction B |
| 3 | Flood page tours: 9 rows + 4 general questions | `docs/pedagogy/review/page-tours-flood.md` | A on every row; `tour=1` alone; 3 s a stop |
| 4 | Lab tours | `docs/pedagogy/review/affordance-tours-lab.md` | as the sheet |
| 5 | Draft word rows in `scaffold-wording-flood.json`: rows 8, starters 16, companions 4, labStarters 13, labRunCard 2, labChoices 1, labLink 1 | the JSON; listed in `016-L10-review.md` and `019-F1.md` | as drafted |
| 6 | The defaults profile as built (flood, wildfire, the Lab by OL10) | `019-DF3.md` | keep; the owner may say no to any switch |
| 7 | The new Save position at 1440x900 (flood) | `019-DF3-shots/` | keep |
| 8 | L5m follow-ups: route groups ANY-F-034/035 (moves `FLOOD_CLAIM_PATHS`), the linked-piece item (moves the replay sha1: a re-pin), wordings for two misconceptions (row 6 (b)) | `016-L5m.md` | build the route groups; re-pin only on the owner's word |
| 9 | Connected Bio: what a "run" is (no run, no saved runs, facts, starters) | `019-F7.md` | leave until its statements are approved |
| 10 | The Lab card's look; short tray labels for the risk words; W15 day wording; the four W1 behaviour marks | handoff "Waiting on the owner" | as before (the owner: wait) |

## Pictures (each unit's own, in the repository)

- Flood: `019-F1-shots/` (starters), `019-F6-shots/` (a page tour's ring), `019-DF3-shots/` (Save before and after),
  `016-L9-shots/` (the open page with the Lab), `019-N1-shots/`, `019-N3-shots/` (notes, replay tabs).
- Wildfire: `019-F2-shots/` (the evidence request, revisit), `019-F3-shots/` (the drought gloss, "[draft]"),
  `019-F4-shots/` (the situations card), `019-R2-shots/` (cards in the tray).
- The Lab: `016-L0-shots/`, `016-L2-shots/`, `016-L7-shots/`.
- The demo server (defaults on): `http://localhost:5400/` in the engine worktree.

## Open faults and gaps (none blocks G2)

- Wildfire's thinking region overflows at 1440x900 (724 vs 584 px); its button stays visible (DF3).
- R2's "warming" trigger reads `droughtLevel`; whether the current build logs `moisture` must be measured (F3).
- OD9's wildfire moment is PROVISIONAL ("stopped spreading" read as a zero last burn rate).
- The browser queue waits while load > 20; parallel agents made waits of ~20 min (handoff).
- Not verified in a browser across units: played (not recorded) wildfire runs with `situations=1`; a reload while a
  card is held; the Lab with every default switch together beyond `m-lab`.

## Last browser check (`eng-f4dmerge`, at `5d37e73`)

wildfire-situations 7 passed, ft2-triads 2, statement-family 1, thinking 2, flood-situations 1, defaults-on 6: all exit 0.

## Owner's answers (2026-12-07, verbatim, pasted from the G2 review page https://claude.ai/artifact/R6jx6t2WvrJkt17AMpjDRQ)

```
G2 answers (owner):
1. Wildfire situations: 1a=B, 1b=A, 1c=A
2. Wildfire glosses (seven draft lines): drought=A, vegetation=A, terrain=A, wind-speed=A, wind-direction=B, spark=B (changed), graph=B (changed)
3. Flood page tours (wordless, nine pages): 3a=B (changed), 3b=A, 3c=A, 3d=A, 3e=A
4. Lab tours: 4=A
5. 46 draft word rows (flood and the Lab): 5=A
6. The defaults profile (internal testing): 6=A
7. Save button position on flood (1440×900): 7=A
8. Lab follow-ups: 8a=A, 8b=A
9. Connected Bio: what a 'run' is: 9=A
10. Older items: 10a=A, 10b=A
```

**What the letters mean** (the options as the page stated them):
- 1a B: the table chooses wildfire's cards; the engine keeps its prompts, hints and questions (as built, F4b). 1b A:
  R-card may pose every approved unanswered statement of the page. 1c A: flood's numbers with the two exceptions.
- 2: glosses drought, vegetation, terrain, wind-speed at A; wind-direction B ("Rotate the arrow in the compass to set
  the wind direction."); **spark B** ("Each spark you place starts a fire there."); **graph B** ("The graph shows the
  acres burned in each zone as the hours go by.").
- 3a **B**: each flood page tour shows only what is new compared with the page before (so a page with nothing new has
  no tour). 3b A: `tour=1` alone. 3c A: add flood's acts (a setting or tab change, the Time slider, placing a levee)
  to the tour stop list. 3d A: 3 s a control. 3e A: the next page's tour plays after "Next page".
- 4 A: Lab tours approved as the sheet proposes. 5 A: the 46 draft word rows approved as drafted (flood rows 8,
  starters 16, labStarters 13, companions 4, labRunCard 2, labChoices 1, labLink 1).
- 6 A: defaults profile kept as built. 7 A: Save position kept.
- 8a A: the linked-piece item not yet (no replay re-pin). 8b A: draft wordings for the two misconceptions for the
  owner's review.
- 9 A: Connected Bio's run left until its statements are approved.
- 10a A: the three wildfire risk cards' tray labels become "Hazard", "Impact", "Risk". 10b A: the Lab card's look, W15
  day wording and the four W1 behaviour marks still wait.

**Units to enter them** (orchestrator): **M1** wildfire marks (1, 2, 10a); **M2** flood and Lab marks (3, 4, 5);
**G2a** approved Lab claims rows 7, 8, 12 plus 8b's draft wordings; **G2b** the open faults. 6, 7, 9, 10b, 8a need no
build.

**Correction (orchestrator, 2026-12-07):** item 5 said "46 draft word rows"; its own breakdown (8 + 16 + 13 + 4 + 2 + 1
+ 1) is 45, and `scaffold-wording-flood.json` holds exactly 45 draft rows (M2 counted them). The owner's 5=A approves
the rows listed; the heading's number was the orchestrator's miscount. "As drafted" for the 8 `rows` drafts that carry
options a/b is read as their current text (option a).

## Owner's later answers (2026-12-07, verbatim): "all recommendations"

Given in reply to the orchestrator's explanation of four items. The recommendations, as offered:

1. **8a, the linked piece:** build the evidence descriptor `linked-mechanism-and-effect-with-evidence` ("Attached
   evidence from the Lab water model and from the Flood Explorer to one idea, for a mechanism and the effect it
   explains"), scored under rubric 3.2, counting toward no level until the owner says. Re-pin the replay sha1 only
   after confirming that the sole difference in the replay output is the added descriptor row; anything more, stop and
   report. Supersedes 8a=A above ("not yet"); agrees with Lab sheet row 14.
2. **8b, misconception statements, approved as drafted:**
   - "Rain makes a river rise only when it falls straight into the river."
   - "Water under the ground sits in big underground lakes and rivers, not in the tiny spaces in soil and rock."
3. **W15, hours on wildfire, approved:** "Run {n}, stopped at hour {h} of {length}: {setup}" and "Run {n}, ended at
   hour {h} of {length}: {setup}".
4. **W1, build the four marks** behind the existing switches: W4-graph-peak (wordless point at the peak of flood's
   graph), W4-relief (one wordless point at the Maps tab the first time the map shows), W4-permeability-key (keep the
   simulation's own permeability key visible whenever that layer is on), W4-read-graph B (key under the graph: "Up:
   Flood Area (acres). Across: Time (days).").

Units: G2a enters 2, G2b enters 3, W1m builds 4, G2c builds 1 after G2a and G2b merge.
