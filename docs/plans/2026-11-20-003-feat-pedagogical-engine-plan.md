---
title: "feat: pedagogical engine, first pass — causal pages, support ladder, thinking box"
type: feat
status: active
date: 2026-11-20
origin: docs/brainstorms/2026-11-20-pedagogical-engine-requirements.md
---

# feat: pedagogical engine, first pass

> **Paths moved since this plan was written (added 2026-12-01).** Plan 004 moved some paths
> this plan cites; the old-to-new table is "Path changes" in
> `docs/plans/2026-11-30-004-feat-sim-adapter-and-flood-plan.md`.

**This document governs.** A goal statement written from it
(`docs/GOAL-ENGINE-E0-E10.md`) is a pointer; where the two differ, this document wins.

**Milestone M2, in one sentence:** on a private local surface, on the drought page, a
student who runs the default setup is asked what they were trying to find out; after
a run that compares drought levels, Hazbot leads them to the simulation's graph by
graded steps, opens it only if they do not, and the zone's line lights up inside the
simulation's own graph — and the record says who opened the graph and how much help
each piece of evidence had.

## Start here

Paths are relative to `/Users/chaddorsey/Dropbox/dev/hazbot` (branch `main`, no
remote). Upstream pin: `wildfire-model@10193cc`, in `upstream/wildfire-model`
(git-ignored), with patches `0001` and `0002` applied. Read in order:

1. `docs/brainstorms/2026-11-20-pedagogical-engine-requirements.md` — what the engine
   is for, the owner's seventeen decisions, the architecture, the support ladder.
   Its section numbers are cited below as "REQ §n".
2. This plan.
3. `docs/research/pedagogy/README.md` — index of the twelve source catalogs. Read a
   catalog only when a unit names it.
4. `docs/completion/graph-probe.md` and `docs/research/pedagogy/12-presets.md` — two
   checks made before this plan was written; their findings are built in below.
5. `docs/plans/2026-11-19-001-feat-hazbot-roaming-avatar-plan.md` and
   `docs/completion/M1.md` — what Units 0–11 built. That plan's Units 12–18 are
   superseded by this plan where they overlap (see "Relation to Units 12–18").
6. `packages/contracts/src/actions.ts`, `evidence.ts`; `apps/activity/src/actions/dispatcher.ts`;
   `apps/activity/src/features/actions.ts` — the gate everything goes through.

Progress is read from the unit checkboxes below, each unit's named tests, and
`docs/completion/E<n>.md`. A unit's box is ticked only after the orchestrator has run
that unit's tests itself.

## What the two pre-plan checks found

- **Graph probe** (`docs/completion/graph-probe.md`): the graph is one readable 2D
  canvas, but finding a line by colour also catches the legend, and pixels cannot be
  tied to hours or acres. By default the graph shows only recent hours, and its
  vertical axis is fixed at 0–100 thousand acres, so a small fire draws as a flat
  line. Consequence: patch `0003` exposes the chart's own geometry as well as a
  highlight, and the engine must know when the graph has something to show.
- **Presets** (`docs/research/pedagogy/12-presets.md`, read from source, not run): on
  the drought and terrain pages the default zones are identical, so running the
  defaults compares nothing. URL `windSpeed` is scaled by 0.2 for display. "Do not
  change the setup" on later pages is not enforced by the simulation.

## Scope

In: the two causal pages this pass targets — rung 1 (`plainsTwoZone`, the drought
page, Concord rule-set 23) and rung 3 (`mountainTwoZoneFixedTerrain`, the terrain
page, rule-set 25) — and everything general they need: evidence additions, the graph,
floating movement, facts, the thinking box, learner state, the support ladder, the
causal policy, the external-source interface, and an offline replay.

Out, by owner decision or by this plan:

- Forecasting and mitigation policies (defined in REQ §4.4; not built).
- The family signs (REQ §7.1) and everything in REQ §9.
- Hazbot operating the simulation. The `operate` tier stays off for every source.
- Any teacher-facing view.
- Reading free text with a language model. The "because" text is stored, not interpreted.
- Rungs other than 1 and 3.

## Key decisions (made by the orchestrating session unless marked owner)

- **KE1 — Opt-in.** The engine runs only when the page URL carries `engine=causal`.
  Without it the surface behaves exactly as at M1, so every Unit 0–11 spec stays valid.
- **KE2 — Where it lives.** Types and constant tables in `packages/contracts/src/engine.ts`
  (no functions, as for the other contracts). Code in `apps/activity/src/engine/`:
  `facts/`, `state/`, `ladder/`, `policy/`, `external/`. The engine dispatches as
  source `rules`; an external proposer dispatches as source `model`. The dispatcher
  remains the only thing that realises an action, and the import-graph test of Unit 9
  is extended to say so for `engine/`.
- **KE3 — New actions and targets** (owner decisions 11, 12, 17):
  - `openGraph`, `closeGraph` — view tier, no parameters.
  - `highlightGraph { series: "zone1"|"zone2"|"zone3", stretch: "whole"|"steepest" }`
    and `clearGraphHighlight` — annotate tier.
  - `stepTo { target }` — indicate tier; Hazbot walks. `moveTo` and `goHome` now
    **float**: no limb cycle, a forward lean and a bob, built in code from the `idle`
    clip. No new clip; the rig contract (`packages/stage/src/rig-contract.ts`) and the
    `.glb` are not touched.
  - A fourth target kind, `graph { series, stretch }`, usable by `lookAt`, `pointAt`,
    `moveTo`, `stepTo`.
  - Three more anchors, kept apart from Concord's ten in `EXTRA_ANCHOR_IDS`:
    `right-panel-tab`, `right-panel`, and the vegetation-key control (its test id is
    found by Unit E1 and added to the upstream-contract spec).
- **KE4 — Evidence additions** (owner decisions 7, 11):
  - `StudentEventEntry` gains `actor: "student" | "hazbot" | "activity"` and
    `causeSeq: number | null`. The simulation logs a Hazbot-opened graph as if the
    student opened it, so the dispatcher registers an expected echo
    (`record.expectEcho(name, causeSeq, ttlMs)`) before it opens the graph, and the
    record stamps the next matching stream event `actor: "hazbot"`.
  - Every `student-event` and every new student-authored entry carries
    `assistance`, one of `unaided`, `cued`, `revealed`, `prompted-neutral`,
    `prompted-content`, `told`, `unaided-after-support`, and `supportSeq`, the entry
    that set it. "Not observed" is expressed by absence of evidence, never by a value.
  - New entry kinds: `thinking` (a version of the thinking box), `elicitation` (a
    question put and the answer given), `support` (an intent realised at a rung on a
    target), `uptake` (a support was taken up, or timed out).
  - Adding fields changes the bytes of Unit 7's fixture. The fixture is regenerated
    once in E0, deliberately; `docs/completion/E0.md` records the diff.
- **KE5 — Facts are pure folds** over the record: `deriveFacts(entries, rung)`. No
  clocks, no DOM. The run coding follows the researchers' level 1–3 scheme as ported
  in `/Users/chaddorsey/Dropbox/dev/ISLAND-intro-analysis/src/island/rules.py`.
- **KE6 — The thinking box** (owner decision 16) is a region of its own on our
  surface, not the prompt area, so Unit 3's "prompt area has no children" metric still
  holds. It is: "Right now, I think ____", "because ____", and a "maybe ____" box.
  Each save is a new version in the record. A structured frame ("If I increase ____,
  then ____ will increase / decrease / stay the same") fills the first box; free text
  is always allowed. Evidence slots are typed references (`run`, `runPoint`, `graph`,
  `snapshot`); in this pass only `run` can be filled.
- **KE7 — The support ladder** is REQ §5, rungs 0–7 (rung 8 is on hold). Its runtime
  is generic over targets; a target supplies an uptake test and a realisation per rung.
- **KE8 — The causal policy is a table**, `apps/activity/src/engine/policy/causal.ts`:
  rows of (condition over facts and state) → (intent, target, starting rung). First
  rows are listed under Unit E7. Elicitation comes before any `nameGap`.
- **KE9 — Budget.** At most six engine-initiated interventions per page visit; at
  least 20 seconds between them; during a run only rungs 1–2 (wordless). Constants in
  `packages/contracts/src/engine.ts`.
- **KE10 — No model, no spend.** The external interface is exercised with recorded
  proposals only. Nothing in this plan calls a model API.
- **KE11 — Student data stays out of this repo.** The replay reads the pseudonymous
  file `/Users/chaddorsey/Dropbox/dev/ISLAND-intro-analysis/data/replay/drought-runs.json`
  in place and writes aggregates only.

## Implementation units

Discipline, carried from the avatar plan: Fable 5.2 orchestrates. Units in a wave run
in parallel, one git worktree each, on the model named. A subagent's report is a
claim: the orchestrator runs each unit's tests itself before ticking the box. Each
unit writes `docs/completion/E<n>.md` (what was built, test output, corrections with
evidence, what was not verified). Path-scoped `git add` only; `docs/design/family/`
is another session's and is left alone.

"All existing tests" means: `tsc --noEmit` exits 0 in every package; `vitest run`
passes in `packages/contracts`, `packages/stage`, `packages/sim-host`, `apps/activity`;
`node --test scripts/` passes; `node scripts/check-no-notify.mjs` exits 0.

### Wave 0 — sequential

- [x] **Unit E0: Contracts.** Fable. `packages/contracts/src/engine.ts` (assistance
  states, ladder rungs, intent names, target kinds for the engine, budget constants,
  thinking-box and evidence-reference types, facts and learner-state shapes);
  additions to `actions.ts` and `evidence.ts` per KE3 and KE4; `DEFAULT_PERMISSIONS`
  unchanged for `operate`.
  Complete when:
  - `tsc --noEmit` exits 0 in all packages;
  - `packages/contracts/src/engine.test.ts` passes and asserts: `engine.ts` exports no
    function; exactly seven assistance states and eight ladder rungs (0–7) with the
    state each rung records; exactly fifteen intent names equal to REQ §4.4's table;
  - `contracts.test.ts` passes and asserts `openGraph`/`closeGraph` are view tier,
    `highlightGraph`/`clearGraphHighlight` annotate, `stepTo` indicate, and that
    default permissions still deny `operate` for every source;
  - all existing tests pass (dispatcher validation extended for the new actions and
    target kind; realisers for them may reject with `not-implemented` until E1/E2).

**Amendments after E0 (2026-11-20; evidence in `docs/completion/E0.md`).** These
correct wording above and below; where they differ from a unit's text, they win.

1. A `support` entry's ladder rung is the field `ladderRung`. Every entry already
   has `rung`, meaning the page. E6, E7 and E10 read `ladderRung`.
2. KE4's echo is registered from the realiser's `recorded(seq)` callback, because the
   `action-dispatched` entry — whose `seq` is the `causeSeq` — is written only after
   the realiser accepts. E1 adds the port that lets a realiser call `record.expectEcho`.
3. There is no `not-implemented` rejection code; an unrealised action is recorded as
   `refused` with a reason naming the unit that will realise it.
4. An elicitation is two entries sharing a `questionId`: asked, then answered. Its
   assistance state is `prompted-neutral`, set by whoever appends it; no ladder rung
   records that state.
5. Thinking-box versions count per box. A save writes an entry only for a box whose
   content changed.
6. The engine target `graph-line` names no zone. E6 may extend `Intent` with a
   series when it needs one, and says so in `E6.md`.
7. `standingSpot` in `apps/activity/src/features/actions.ts` knows only Concord's ten
   anchors; E1 extends it for the three extra ones.
8. Echo expectations are held in memory only; a reload inside the window loses the
   attribution. Accepted for this pass.
9. Parallel worktrees run e2e on their own port: `HAZBOT_PORT=<port>` (activity
   config). Port 5173 may be in use by the owner's own dev server; do not stop it.

**Amendments after E3 (2026-11-20; evidence in `docs/completion/E3.md`; parity run by
the orchestrator: 852 students, 3,776 runs, 0 mismatches).**

10. Facts code completed runs only. A run restarted before it ended is listed in
    `abandoned` and is not coded. (The researchers coded every Start because their
    older logs had no end event.)
11. The researchers' level 1–3 codes do not fit the terrain page: a perfect
    investigation there never reaches a control-of-variables code. On rung 3,
    fairness is read from `fairTest`, which follows Concord's top/bottom spark rule.
12. E7 row 2 is keyed on "the run is not a fair test and is at the page's starting
    state", not on "zones identical" — identical zones are the fair condition on the
    terrain page.
13. E7 row 4's "a line rises ≥ 15 px" is not a fact; it is read from the graph
    geometry E1 exposes, at the time the policy runs.
14. E7 row 7's "graph seen" means the graph was open after the fair run
    (`graphAfter`), whoever opened it; who opened it is carried by the assistance state.
15. "Camera moved" cannot be a fact: the simulation logs no camera event.
16. E5 decides and documents: abandoned runs do not count as evidence generated; the
    assistance state of a noticing is read from the entry the facts point to.
17. No rung-3 event payload has been captured from a running simulation; the spark
    position values in rung-3 tests are invented. E10 does not cover rung 3; a
    captured payload is owed before any claim about the terrain page.
18. In a worktree, `node_modules/@hazbot/*` must point at the worktree's own
    packages, not the main checkout's.

**Amendments after E5 (2026-11-20; evidence in `docs/completion/E5.md`; tests run by
the orchestrator: activity 499 passed, 1 skipped; `engine/state` 77 passed).** Rulings
by the orchestrating session on the questions E5 left for E7:

19. **Keeping a claim is evidence.** A student who looks again and keeps their claim
    must be able to say so. E7 adds `kept: boolean` to the `thinking` entry and an
    "I still think this" control to the thinking box; pressing it writes a new version
    with unchanged text and `kept: true`. This overrides amendment 5 for that one
    control only. The `claim-not-revisited` gap clears on either a change or a keep.
20. E7 row 5 reads `claim.sinceCurrent`: at least one completed run that bears on the
    current version since it was written.
21. E7 row 7 is the narrow test: a fair-test run, the graph open after it, and a
    `think` version (changed or kept) written after it. It does not require a prediction.
22. Run-to-run comparisons (both zones mild, then both medium) are not counted as a
    controlled comparison on rung 1 in this pass. Open; revisit with the wind page.
23. `affirm` does not require the student to have acted unaided. It names what the
    student did; the assistance state stays in the record.
24. `prediction-not-made` after the first run is reported in the state and not acted on.
25. Claims are per page.
26. Gaps come in a fixed report order; choosing among them is the policy's job (E7).
27. The vegetation key is a noticing target (`NOTICING_TARGET_IDS`), not an engine
    target. `graph-line`, `burned-region` and `instructions` cannot be observed as
    noticed, because nothing is logged for them.
28. The map view and the graph of one run are counted as two sources for "converging
    evidence", though they are not independent in Ault's sense. Recorded as a known
    weakness of that reading.

**Amendments after E1 (2026-11-20; evidence in `docs/completion/E1.md`).**

29. **E7 row 4 is redefined, replacing amendment 13.** No rise between consecutive
    drawn points reached 15 px in either measured run (5.1 and 2.5 px). The graph
    "has something to show" when, for the fair-test run, some zone's final burned
    area is at least 6,000 acres — about 15 px of rise on the fixed 0–100 thousand
    acre axis (plot height ≈ 250 px). This is a fact from `SimulationEnded`, needs no
    geometry, and is a constant in `packages/contracts/src/engine.ts`.
30. **The same setup gives very different fires.** Two runs of the E1 spec's setup on
    rung 1 burned 27k/44k acres over 139 hours and 1.6k/2.3k acres over 42.7 hours.
    On the small run the graph is nearly flat (10 px over the whole line with all
    data shown). Row 4 therefore fires on some fair-test runs and not others; that is
    intended.
31. The graph highlight is not cleared automatically. The ladder (E6) clears it when
    the episode for that target ends.
32. After merging E1 the orchestrator rebuilt the simulation in the main checkout
    (`npm run upstream:sync && npm run build:sim`); `apps/activity/public/sim` now
    carries patch `0003`.

**Amendments after E4 and E6 (2026-11-20; evidence in `docs/completion/E4.md`,
`E6.md`; run by the orchestrator on merged code: `thinking.spec.ts` 2 passed and
`sim-boots.spec.ts` 1 passed unedited; activity vitest 585 passed, 1 skipped, of
which 45 are the ladder's).** Rulings by the orchestrating session for E7:

33. A start the ladder refuses is recorded. E7 adds an evidence kind
    `intent-refused { intent, target, reason }` and appends one per refusal.
34. On the graph-tab target, after Hazbot opens the graph at rung 4 the same episode
    continues to rung 5. It does not cost a second intervention.
35. The line for rung 5 is the zone that burned more acres in the latest fair-test
    run; zone 1 on a tie.
36. Fade is the default from a target's second episode on.
37. A rung-0 (watch only) episode does not count against the budget or the quiet
    interval. E7 changes the ladder's budget accordingly, with a test.
38. A Hazbot-caused echo outside any episode (for example a scripted `openGraph`) is
    stamped `revealed` with a null support seq, not `unaided`.
39. **Words.** Every sentence the engine can show is authored in
    `apps/activity/src/engine/policy/words.ts`, keyed by intent and row: at most 140
    characters, no verdict of correct or incorrect, never the answer, always pointing
    back to the model. Rungs 6–7 are spoken by Hazbot (`say`, presenter `hazbot`), in
    its bubble; the activity's prompt area is not used in this pass.
40. An episode ends with Hazbot floating home unless another starts at once.
41. Known limit, accepted: E5's `highestRungReached` counts a rung whose actions were
    all refused, because a `support` entry is written before dispatch.
42. **The thinking box as a target.** E7 passes `{kind:"surface", id:"thinking"}` to
    the ladder as `places.thinkingBox`; `standingSpot` gets a stand-off so Hazbot
    stands beside the box, not on it. Only a `think` version (changed or kept) counts
    as uptake for `predict`. E7 adds the "I still think this" control of amendment 19.
43. **Elicitation needs somewhere to answer.** E7 adds an elicitation card at the top
    of the thinking region: the question, two to four statements as buttons, and a
    free-entry line (owner decision 9). Asked and answered are two `elicitation`
    entries sharing a `questionId`, assistance `prompted-neutral`. Free text is stored
    and not interpreted. For row 2 ("What were you trying to find out?") the buttons
    are "See what the fire does", "Compare the two zones", "Test what drought does".
    The choice decides what follows: the first is exploring — `affirm` it and
    `holdBack`; the other two get `nameGap` (the zones are set the same, so there is
    nothing yet to compare). A free-text answer or no answer in 45 seconds gets
    `orient` (Hazbot points to the instructions… there are none on our page yet, so:
    Hazbot glances at Setup — the `notice` intent on the setup-button target).
44. **Row 8, added because the same setup gives very different fires (amendment 30):**
    a fair-test run in which no zone burned 6,000 acres → `seekEvidence`, target
    burned-region, from rung 6: "Fires can turn out differently each time. Would
    another run make you surer?" Row 4 and row 8 are mutually exclusive.
45. E10's second step sets the wind to at least 10 MPH as well as raising zone 2's
    drought. Wind applies to both zones, so the run is still a fair test of drought,
    and the fire is reliably large enough for row 4. If a run still burns under 6,000
    acres the spec restarts and runs again, up to three times, and `M2.md` records
    how many tries it took.

**Owner rulings received while E7 was building (Chad Dorsey, in session,
2026-11-20).** They override amendments 39 and 43 where they differ.

46. **The page asks, not Hazbot.** Hazbot is a helpful avatar on the side: it
    glances, floats over, points, pulses, opens the graph and lights a line. It does
    not pose questions or make statements. Every question and sentence — elicitation,
    the invitation to predict, ladder rungs 6 and 7, affirmation — is presented by
    the activity, in the thinking region as a "box" question. Hazbot's speech bubble
    is not used by the engine. The page's separate prompt area stays unused.
47. **Neutral wording for the first question.** Do not say "test" or "compare":
    naming them steers the student from the start. The options for row 2 ("What were
    you trying to find out?") are: "Explore what the fire does" · "Try out the
    controls" · "Find out what changes how a fire spreads" · "Something else…" with an
    open response. The first two are exploring (`affirm`, then `holdBack`); the third
    is inquiry about a cause (`nameGap`); "Something else", or no answer in 45
    seconds, gets `notice` on the Setup button. The words "test", "compare",
    "experiment", "control" and "variable" appear in nothing shown before the student
    has set up a comparison themselves.

**Amendments after E7 (2026-11-20; evidence in `docs/completion/E7.md`; unit tests
run by the orchestrator: activity 801 passed, 1 skipped).**

48. A question and its routed reply are one intervention. The reply does not spend
    the budget and is not held by the quiet interval (`continues` on `ladder.start`,
    accepted within 60 seconds).
49. Row 1 (the invitation to predict) fires at most once per page, before the first
    completed run, and is not repeated after a reload.
50. `support` entries carry `decisionKey` ("row:triggerSeq"); reload matching is exact
    on it. `intent-refused` entries carry no key and still match by intent and target.
51. Accepted as built for this pass: row 4 climbs on to a question about the lines
    after the highlight; row 6 (three identical setups) has its own question and
    three statements, designed by the building agent; `ClaimVersion` does not carry
    `kept`; `holdBack` is recorded as a rung-0 support; dismissing a question routes
    like "Something else".
52. Not exercised in a browser by E7: the card being answered, any worded rung, the
    graph episode, Hazbot moving to the thinking box, going home. E10 covers the
    first four on the drought page. The terrain page remains unverified (amendment 17).

**Amendments after E8 and E9 (2026-11-20; evidence in `docs/completion/E8.md`,
`E9.md`, `E9-replay.json`; run by the orchestrator on merged code: activity vitest
875 passed, 2 skipped; the replay rerun with the data present, 852 students read, no
`R\d{4}` in its output).**

53. **Row 3 is capped.** The replay shows row 3 (zones differ on the target variable
    and another) firing for 245 of 852 students about 3.5 times each, at two
    interventions a time, and accounting for most students who exhaust the budget.
    Row 3 fires at most twice per page visit, and its question and the reason that
    follows are one intervention.
54. Accepted from E8: an outside proposal cannot make Hazbot or the prompt area
    speak (`say` is rejected for any presenter); a list of actions is all or nothing;
    the steering-word ban applies to an outside model's words only until the student
    has set up a comparison.
55. Known gap before any live model: a student's own name typed into the thinking
    box is not detected; it would be in a snapshot, cut to 280 characters. No live
    model is connected by this plan.
56. Known limit of the replay output: a cell written "<5" can sometimes be recovered
    by subtracting from a total beside it. The data is pseudonymous and the file is
    in a private repository with no remote; stricter suppression is owed before the
    file is shared anywhere.
57. The first run of `m2.spec.ts` (20.1 min): pass B passed; pass A failed at the
    spec's own expectation that the gap statement appears immediately after the
    answer. The engine asks first ("Take a look at how each zone is set up. What do
    you notice?", ladder rung 6) and states the gap at rung 7 only if the student
    does nothing — which is the design. The spec was corrected to assert rungs 6
    then 7; no threshold or plan metric was changed.

**Owner ruling after M2 (Chad Dorsey, in session, 2026-11-20).**

58. **Hazbot may press "Show All Data".** It is a view action like opening the
    graph: it changes what is shown, not the experiment. This amends the boundary
    "press any simulation control except the graph tab" to "except the graph tab and
    the graph's Show All Data / Show Recent Data control". Follow-up unit E11 below.

**Correction during E11 (2026-11-23), evidence in `docs/completion/E11.md`,
"Attribution race".**

59. **Echo expectations are registered before the press, not from `recorded(seq)`.**
    This amends amendment 2. A fixed echo window (3 s, then 10 s) failed: under load,
    18 probe presses saw dispatch-to-echo gaps up to 6,446 ms, with main-thread tasks up
    to 20.9 s. That blocking, not an ordering race, is the cause. Graph realisers now call
    `record.pendEcho(name, ttl)` before pressing and bind the ticket's `causeSeq` in
    `recorded(seq)`. The record holds an early echo until the bind, so nothing is
    rewritten. A same-window fence message (`echoFence`, `features/actions.ts`) posted
    after the bind closes the expectation. `GRAPH_ECHO_TTL_MS` = 60 s is only a backstop.
    Rejected: widening the window again, because no fixed window bounds a blocked
    thread.

**Owner direction on animation (Chad Dorsey, in session, 2026-11-23).**

60. **Pointing reaches the thing, and the cue stays on.**
    - Hazbot stands so its pointing hand ends `HAND_GAP` (12 px) short of what it
      points at, using the measured point-pose reach scaled by Hazbot's height on
      screen. The pose is a fixed clip, not IK. Measured at 1440×900: hand 63 px
      right or 47 px left of the feet, 68 px above them.
    - For the closed graph tab, Hazbot stands just left of the tab. Its feet stay
      above the bottom bar only if Hazbot would overlap a bar control, which keeps
      the Restart fix.
    - Rung 4 is now `openGraph, moveTo graph-tab, setGraphRange all`: Hazbot steps
      back beside the opened panel.
    - Rung 5 is now `setGraphRange all, moveTo graph{series, steepest},
      highlightGraph, pointAt`: Hazbot goes right next to the line, then lights it
      and points at the same moment.
    - Beside the line, Hazbot stands to the point's lower right, pointing left, or
      to its lower left when there is no room. Its feet stay above the Show All
      Data control.
    - **This reverses E11's "Hazbot's box does not intersect the plot".** The new
      checks: the hand is within 40 px of the steepest point, which Hazbot's body
      does not cover. Not covering the control is unchanged.
    - `pulse` no longer flashes for 1.6 s and vanishes. The ring stays on, bolder
      and pulsing, following its control, until the new action `clearPulse` (the
      ladder's cleanup for `pulse`), until the control leaves the screen, or until
      it moves more than 24 px. The graph tab slides when the panel opens, so the
      ring ends then; while it stayed on, its animation also inflated M2's
      screenshot-diff measurement of Hazbot's box (a 340×378 px "box"). The action
      itself still completes after 1.6 s.
    - Gaze: the eyes slide together and the head turns slightly, instead of the
      eye bones rotating. See `docs/completion/gaze.md`.

**Owner rulings opening the generalisation work (Chad Dorsey, in session, 2026-11-30).**
The owner asked for two extensions: saving, recalling and replaying simulation runs, and
generalising Hazbot to two more simulations, `concord-consortium/flooding-model` and
`concord-consortium/connected-bio-spaces`. Asked for rulings where that collides with
"Boundaries — do not", the owner wrote: "we should do what is needed for curriculum
inventory and patches, and are authorized to develop infrastructure for saved runs,
including seeded random reproduction to guarantee reproduced wildfire runs." Amendments
61–64 record that. They amend the boundaries in this plan and in
`docs/HANDOFF-2026-11-29.md` §6; every boundary they do not name stands. This plan does
not govern the new work: plans `004` onward will, and are not yet written. Layout for the
new simulations is in `docs/sims/README.md`.

61. **Reading Concord's public pages for curriculum inventory is allowed.** Anonymous,
    read-only requests to Concord hosts (`learn.concord.org`, `authoring.concord.org`,
    `activity-player.concord.org`, `connectedbio.org`, the simulations' own hosts) and
    anonymous read-only clones of public `concord-consortium` repositories are allowed
    where an inventory needs them. Still forbidden: logging in, any write, `gh` or other
    authenticated GitHub tools, forks, issues, comments, pull requests, pushes, contact
    with Concord staff, and anything that submits student or session data. Fetched
    inputs are saved under `docs/sims/<key>/inputs/` with the URL and date.
62. **Patches are allowed where needed, for all three simulations.** This lifts "a
    fourth patch is a bail-out" (patches README; "Bail out and report"). Each simulation
    has its own series in `patches/<key>/`, applied by
    `npm run upstream:sync -- <key>`. Every patch is still private, minimal, written as
    a plausible upstream pull request, never sent upstream, and named in the governing
    plan before it is written.
63. **Saved runs are in scope.** This lifts "saved runs" from the handoff's
    out-of-scope list and takes up REQ §9 ("Saved and replayable runs"). Authorised:
    infrastructure to save, recall and replay runs. Notebook, storyboard and teacher
    view remain out of scope.
64. **Wildfire replay is to be exact, by seeded randomness.** The upstream fire engine
    calls `Math.random` (`src/models/engine/fire-engine.ts:155,183`,
    `src/models/simulation.ts:586-587`, `src/models/utils/data-loaders.ts:64`, read at
    pin `10193cc` on 2026-11-30), so the same setup can burn differently. The owner
    authorised a seeded-random patch so a saved wildfire run reproduces. Rejected by
    this ruling: treating a re-run from the same setup as a replay.

The owner also named where the saved-run patterns to borrow are: "the implementations of
'history systems' or similar in `concord-consortium/collaborative-learning` and other
places in `concord-consortium` repos."

65. **Owner direction: for highlighting and focusing page elements, consider extending
    coach-marks patterns and code first.** The owner (in session, 2026-11-30): "When
    we're highlighting and focusing elements of the page, we should consider extending
    coachmarks patterns and code unless that ends up not making sense." This is a
    default to argue against, not a requirement: the plan that generalises pointing,
    rings and highlights must either build on coach marks or record why not. Nothing is
    decided. Facts read on 2026-11-30 from `upstream/coachmarks` (pinned in
    `upstream.lock.json` at `ace70bc`, `0.0.1-pre.13`, MIT, about 2,600 source lines;
    `npm run upstream:sync -- coachmarks`):
    - It is a React library: peer dependencies `react >=18` and `@floating-ui/react`
      (`package.json`). Our page has no React (`apps/activity/package.json`).
    - Its focus ring is `src/outline-ring.tsx`: a portal element kept on its target by
      floating-ui `autoUpdate`, copying the target's corner radii, with a themed stroke
      width (there is a `hazbot` theme). `src/use-target-watcher.ts` ends a mark when
      its target is removed or hidden; `src/wait-for-target.ts` waits for a selector.
    - Targets are selectors or elements in its own `document`. A search of `src/`
      found no code that targets an element inside another frame. Hazbot's anchors are
      inside the simulation's iframe.
    - Wildfire uses it at `0.0.1-pre.11` inside its own React tree
      (`src/components/hazbot-button.tsx`, `src/hazbot/wildfire/build-tour.ts`). Flood
      and Connected Bio do not depend on it; Connected Bio is on React 16, below its
      peer range.
    - What Hazbot has instead: its own ring, a `div.pulse-ring` appended to our page
      (`apps/activity/src/features/actions.ts`, `pulse`), ended when the control moves
      more than 24 px (amendment 60).
    The options the plan has to choose between: depend on the package in our page (adds
    React); mount it inside each simulation's iframe by patch (not possible as-is for
    Connected Bio); or keep our own code and adopt its patterns (`autoUpdate`-style
    tracking, radius copying, the target watcher, wait-for-target, its theme variables).

66. **Owner ruling on amendment 65: keep our own code and adopt coach-marks patterns.**
    The owner (in session, 2026-11-30): "We don't need its popovers -- option 3."
    Hazbot's rings and highlights stay in our own code on our page and take over the
    patterns listed at the end of amendment 65. Rejected: depending on the
    `@concord-consortium/coachmarks` package in our page (it would add React, and its
    popovers and tours are not wanted); mounting it inside the simulations' iframes by
    patch (not wanted, and not possible as-is for Connected Bio). The MIT licence allows
    copying code from it; copied code keeps its notice.
67. **Owner ruling on exact wildfire replay: record every tick's step.** This completes
    amendment 64. A seed alone does not reproduce a wildfire run: model time advances
    once per animation frame by a step computed from real elapsed time
    (`upstream/wildfire-model/src/models/simulation.ts`, `rafCallback`, lines 546-568 at
    pin `10193cc`), and spread depends on how time is cut into steps. Evidence and the
    full analysis are in `docs/research/saved-runs/history-systems-and-capabilities.md`.
    The owner chose (in session, 2026-11-30, "to stay as consistent as possible"): the
    live simulation keeps upstream's variable timestep; a patch records each tick's
    step with the run, and replay re-simulates from setup, seed, timed inputs and that
    recorded step sequence. Rejected: a fixed model timestep in our build, because it
    would change how Concord's fire model is paced and discretised on our page.
    Consequences the plan must carry: replay is bit-exact only on the same browser
    engine, so each replay is checked against the saved end state and a saved run
    states whether it reproduced exactly; the per-tick record adds to each run's size,
    which has not been measured.

68. **Owner ruling, 2026-12-01 (in session): the family may be drawn over the simulation.** Plan 002's
    "Family-ready pass" (decisions FR-9 and FR-9a) puts the siblings centre stage over the live
    simulation during family moments. That conflicts with this plan's boundary "Draw anything of ours over
    the terrain or the graph" and with plan 001's K12 ("nothing is drawn over the simulation by our
    canvas"). The owner ruled: "Family over the sim is allowed. We can allow the family on all the pages,
    since we'll be using them in all cases." So:
    - the family is an exception to both rules, for the family's own figures and signs only, and only
      while it is on the page (`?family=` until a later plan makes it standing);
    - Hazbot's attention cues stay inside the interface as K12 says (tints, outlines, blinks in the
      simulation's own rendering);
    - the family may appear on every simulation page (wildfire, flood, Connected Bio), not only the wildfire
      page it was built and measured on.

    Recorded before merging branch `family` into `main`, as `docs/HANDOFF-FAMILY-INTEGRATION.md` on that
    branch asks. Making the family's sign calls dispatcher actions is a separate, preparatory plan for plan
    007 (unit T6).

- [x] **Unit E11: Show all the data** (follow-up to M2; evidence for the need in
  `docs/completion/M2.md`, "What the screenshots show"). A view-tier action
  `setGraphRange { range: "all" | "recent" }`, realised by pressing the simulation's
  own control, idempotent, with the simulation's `GraphDataRangeToggled` echo
  attributed to Hazbot as `ChartTabShown` is. On the graph-tab target the reveal rung
  (4) opens the graph and then shows all data; when the student opened the graph
  themselves, the focus rung (5) shows all data before lighting and pointing.
  Hazbot's standing spot at the graph covers neither the plot nor that control.
  Complete when: unit tests assert the new rung sequences exactly; `graph.spec.ts`
  gains a check that `setGraphRange all` makes `bridge.graph.read().allData` true with
  the echo recorded `actor: "hazbot"` and a student press recorded `actor: "student"`;
  `m2.spec.ts` gains, in pass A, that when the line is lit all data is shown and the
  lit line rises at least 15 px from its first drawn point to its last, and that
  Hazbot's box does not intersect the control's box; `m2.spec.ts`, `graph.spec.ts`
  and all unit tests pass; `docs/completion/E11.md` written.

### Wave 1 — parallel

- [x] **Unit E1: The graph.** Opus. Patch
  `patches/wildfire-model/0003-graph-hook.patch` adding
  `window.hazbotGraph { get(), highlight(spec | null) }`: `get()` returns whether the
  panel is open, whether all data is shown, the plot area in canvas pixels, both axis
  ranges, and per series its zone index, colour and points as
  `{ hour, acres, x, y }`; `highlight` marks a whole series or an hour range in the
  chart's own drawing. `packages/sim-host/src/bridge/graph.ts`; realisers for
  `openGraph`, `closeGraph`, `highlightGraph`, `clearGraphHighlight`; resolution of
  the `graph` target to a page point; the echo attribution of KE4; the three extra
  anchors.
  Complete when:
  - `node scripts/upstream-sync.mjs` applies `0001`, `0002`, `0003` to the pin and
    `node scripts/check-no-notify.mjs` exits 0;
  - `apps/activity/e2e/upstream-contract.spec.ts` passes with added checks that
    `window.hazbotGraph.get` and `.highlight` are functions and the three extra
    anchors resolve;
  - `apps/activity/e2e/graph.spec.ts` passes: after a two-spark run on rung 1 with
    zone 2 set to a higher drought than zone 1, dispatching `openGraph` produces a
    `ChartTabShown` record entry with `actor: "hazbot"`, and a student click on the
    tab produces one with `actor: "student"`; the page point for
    `graph{zone1, steepest}` lies inside the plot area and within 3 pixels of a pixel
    of zone 1's line colour; after `highlightGraph{zone1, whole}` at least 40 pixels
    inside the plot area differ by ≥40 in some channel from the unhighlighted
    drawing, and after `clearGraphHighlight` at most 10 do;
  - `docs/completion/E1.md` states, from a measured run, the largest pixel rise of a
    line on that run, and whether the vertical axis expands past 100.
- [x] **Unit E2: Floating.** Sonnet. `packages/stage`: `MoveOptions.gait`, float as
  default for `moveTo` and `goHome`, walk for `stepTo`; realiser for `stepTo`.
  Complete when: `packages/stage` vitest passes with a new test asserting that during
  a float no track of the `travel` clip is playing and the foot point still lands
  within 2 px of the target after a resize; `packages/stage/e2e/stage.spec.ts` passes;
  `apps/activity/e2e/hazbot-on-surface.spec.ts` and `m1.spec.ts` pass unedited except
  for assertions that named the travel clip (none are expected; any edit is listed
  in `E2.md`); `hazbot.glb` bytes unchanged (`git diff --stat` shows no change under
  `assets/hazbot/`).
- [x] **Unit E3: Facts.** Opus. `apps/activity/src/engine/facts/`: per-run setup
  codes, within-run zone comparison, between-run comparison, repeat / tweak / streak
  markers, target-variable coverage, outcomes, what was seen and by whom, supports
  given. Fixtures in `fixtures/engine/`.
  Complete when:
  - `apps/activity/src/engine/facts/*.test.ts` pass, including six named fixtures:
    `never-ran`, `ran-defaults`, `confounded`, `fair-test-drought`, `repeat-x3`,
    `explore-then-control`, each asserting the exact facts object;
  - with `HAZBOT_ISLAND_REPLAY` set to the file in KE11, the parity test compares the
    TypeScript run coding with `rules.py` run on the same file and reports mismatches;
    `E3.md` records students compared and mismatches. Target: 0 mismatches. A nonzero
    count is written up with examples by pseudonymous key and does not block E5.
  - facts functions import nothing from `realisers/`, `features/` or the DOM
    (asserted by the import-graph test).
- [x] **Unit E4: The thinking box.** Sonnet. `apps/activity/src/features/thinking.ts`
  and a `thinking` surface region: the three boxes, the fill-in frame, versioning,
  one `run` evidence slot. Appears only with `engine=causal`.
  Complete when: `apps/activity/e2e/thinking.spec.ts` passes — without `engine=causal`
  the region has no children and `sim-boots.spec.ts` passes unedited; with it, saving
  twice yields two `thinking` entries with versions 1 and 2, the second's
  `previousSeq` equal to the first's `seq`; choosing "drought", "spread", "increase"
  in the frame yields `frame: {variable:"drought", outcome:"spread", direction:"increase"}`;
  a reload restores the latest version; every control is reachable by keyboard and
  has an accessible name.

### Wave 2 — parallel

- [x] **Unit E5: Learner state.** Opus. `apps/activity/src/engine/state/`: a pure
  fold from entries and facts to the state of REQ §4.3 — process axis; reasoning axis
  (dimensions linked, taken from the frame and from which variables the student
  varied; kind of warrant, from which evidence the student's runs provide); current
  claim; noticing per target with assistance state; persistence across reload.
  Complete when: `state/*.test.ts` pass on the six E3 fixtures plus `predicted-then-ran`
  and `revised-after-run`, each asserting the exact state; the state JSON-round-trips;
  no field of the state is a score or an average (asserted over the type by a test
  that lists every numeric field and its meaning).
- [x] **Unit E6: The support ladder.** Opus. `apps/activity/src/engine/ladder/`:
  rungs, uptake tests, climb on no uptake, fade, budget (KE9); targets for the graph
  tab, a graph line, the thinking box, the Setup button, the burned region.
  Complete when: `ladder/*.test.ts` pass with a fake clock and a fake dispatcher,
  asserting for the graph-tab target the exact action sequence at rungs 1–5
  (`lookAt`; `moveTo`+`pointAt`; `pulse`; `openGraph`; `pointAt graph`), that uptake at
  rung 2 stops the climb and stamps later evidence `cued`, that the next episode for
  the same target starts one rung lower, that a student doing it unprompted after
  support is stamped `unaided-after-support`, and that a seventh intervention on one
  page is refused with a `budget` reason.

### Wave 3 — sequential

- [x] **Unit E7: The causal policy, wired.** Fable. `policy/causal.ts`, `engine/index.ts`,
  `features/engine.ts`, mounted from `main.ts` when `engine=causal`. First rows:
  1. spark placed, thinking box empty → `predict`, target thinking box, from rung 1;
  2. run ended, zones identical on every variable → `elicit` ("What were you trying
     to find out?"), then on answer or timeout `nameGap`;
  3. run ended, zones differ on the target variable and on another → `compare`, then `reason`;
  4. run ended, fair test, graph never opened by the student, a line rises ≥ 15 px
     → `notice`, target graph tab, from rung 1, continuing to the line;
  5. fair test and the thinking box unchanged since before the run → `returnToSim`
     reversed: `notice`, target thinking box ("Does this change what you think?");
  6. third consecutive identical setup → `elicit`;
  7. fair test, graph seen, box revised → `affirm`, then `holdBack` for the page.
  Each row carries its source in the catalogs as a comment.
  Complete when: `policy/causal.test.ts` passes, asserting for each E3/E5 fixture the
  exact ordered list of intents with targets and rungs; a test asserts no `nameGap`
  precedes an `elicit` in any fixture's output; all existing tests pass.

### Wave 4 — parallel

- [x] **Unit E8: External source.** Sonnet. `engine/external/`: `snapshot()` (facts,
  state, budget remaining; contains no name, no free text longer than 280 characters
  per field) and `propose()` accepting an intent or a list of actions, checked against
  budget and permissions, dispatched as source `model`; a recorded-proposal mode
  selected by `model=recorded:<name>` reading `fixtures/engine/proposals/<name>.json`.
  Complete when: `external/*.test.ts` pass — a recorded `notice` proposal produces the
  same actions the ladder would; a proposal containing `operate` is rejected with
  `not-permitted` and recorded; an unknown intent is rejected naming it; the test
  suite makes no network request (the Playwright guard for e2e; a vitest check that
  `fetch` is never called).
- [x] **Unit E9: Offline replay.** Sonnet. A vitest file gated by `HAZBOT_ISLAND_REPLAY`
  that turns each student's runs into record entries, runs facts → state → policy, and
  writes `docs/completion/E9-replay.json`: for each policy row, how many students
  would trigger it, and at which run. Aggregates only; any cell under 5 is written as
  "<5".
  Complete when: with the variable unset the file reports itself skipped and exits 0;
  with it set the JSON exists, names the number of students read, and contains no key
  or value matching the pseudonymous id pattern `R\d{4}`.

### Wave 5 — sequential. Ends at milestone M2.

- [x] **Unit E10: M2 end to end.** Fable. `apps/activity/e2e/m2.spec.ts`, written by
  the orchestrator, on `/?engine=causal`, rung 1:
  1. a spark in each zone and Start with default zones → after the run ends the record
     holds an `elicitation` entry before any `support` entry whose intent is `nameGap`;
  2. Setup: zone 2 to a higher drought; a spark in each zone; Start; run ends → `support`
     entries for the graph-tab target at rungs 1, 2, 3 in order, with no student
     input, then `openGraph`, then a `ChartTabShown` entry with `actor: "hazbot"` and
     assistance `revealed`;
  3. `highlightGraph` follows and at least 40 pixels in the plot area change;
  4. a second pass in a fresh session where the test clicks the graph tab after rung
     2 → no `openGraph` is dispatched and the `ChartTabShown` entry has
     `actor: "student"`, assistance `cued`;
  5. no request leaves localhost and Google Fonts.
  Complete when `m2.spec.ts` passes, all existing tests pass, the seven M1-era
  activity specs and the stage e2e pass, and `docs/completion/M2.md` records the run.

## Relation to Units 12–18 of the avatar plan

Unit 12 (rules source): Concord's engine is not imported in this pass; E3 computes
facts directly. Unit 13 (covers, coverage): coverage is in E3; covers are not used.
Unit 15 (onboarding): not in this pass. Unit 16 (student marking): REQ §9. Unit 17
(surface inputs): E4. Unit 18 (model source): E8, without a live model. Units 12–18
are not to be started as written.

## Boundaries — do not

- Push, fork, comment, open issues or PRs, or run `gh` or any GitHub tool against
  `concord-consortium`. No contact with Concord staff; nothing that makes this work
  visible to them.
- Deploy, or add a git remote.
- Call any model API, or spend money.
- Modify upstream beyond patches `0001`, `0002` and `0003`.
- Enable the `operate` tier for any source, or have Hazbot press a simulation control
  other than the graph tab and the graph's Show All Data / Show Recent Data control
  (amendment 58).
- Draw anything of ours over the terrain or the graph (the family's figures and signs excepted, amendment 68).
- Copy student data, pseudonymous or not, into this repository.
- Change `packages/stage/src/rig-contract.ts`, `assets/hazbot/`, or anything under
  `docs/design/family/`.
- Start the family signs, saved runs, notebook, storyboard or any teacher view.

## Bail out and report — do not decide

- A fourth upstream patch seems necessary, or `0003` cannot be made to apply to the pin.
- The rig contract or the `.glb` would have to change.
- Anything would cost money, including any model API call.
- A metric can only be met by changing the metric.
- Any step would contact Concord or make this work visible to them.
- Student data would have to leave `/Users/chaddorsey/Dropbox/dev/ISLAND-intro-analysis`.

Anything else that fails: diagnose it in the unit's completion note and continue. An
honest failure is a written reason with evidence, never a loosened metric.

## Known risks

- **The graph may have nothing to show on the pages this pass targets.** If E1's
  measured run shows no line rising 15 px even with a drought contrast, policy row 4
  never fires on rung 1; E1 reports it and E7 keeps the row, tested on fixtures.
- **Parity with `rules.py` needs that project's Python environment.** If it cannot be
  run, E3 says so and tests against its own fixtures only.
- **Pushed support may irritate.** Nothing here measures that; the budget is a guess.
- **Simulation load is about a minute in headless Chrome**; e2e specs are slow and
  must run one worker at a time when the machine is busy.
