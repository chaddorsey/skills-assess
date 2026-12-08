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
