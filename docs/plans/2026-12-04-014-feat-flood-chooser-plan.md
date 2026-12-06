---
title: "feat: a chooser on flood: flood triggers, and a recorded proposer that picks from the flood claims menu and poses the flood card (steps 1 and 2), then a review gate"
type: feat
status: completed 2026-12-05 (steps 1 and 2 built and verified; review gate closed by the owner); step 3 not approved
date: 2026-12-04
---

# feat: a chooser on flood (plan 014)

**DRAFT, written 2026-12-04 by a planning agent (Claude Opus 5.5) for the orchestrator (Claude Fable 5.2), from
read-only research in repo `/Users/chaddorsey/Dropbox/dev/hazbot`, worktree `~/.hazbot-worktrees/claims-map`, branch
`claims-map` (HEAD `c2e73c3` when the research started; the branch tip was `572b3c1` when it ended, because another agent
was committing there). It governs nothing until the owner approves it. Nothing in it has been executed. Where this
document and a later goal statement differ, this document wins; where this document and the code differ, the code
is the fact and the difference goes in a completion note.**

**The goal in one sentence:** give flood pages, behind switches that default off, a vocabulary of triggers read from
the record and a recorded proposer that picks from the flood claims menu at those triggers, carrying out a pointing
pick through the single action gate and a `pose:flood-card` pick through the flood card, every pick checked against
the menu exactly as wildfire's are; then stop and show the owner what it did.

## Start here (reading order for an agent with no history)

1. This document, all of it. The committed scope is units T1, M1, X1, P1, E1 and the review gate R1. The section
   "Step 3 without step 4" is analysis for the owner and is NOT approved work: build nothing from it.
2. `docs/completion/012-G10.md` (decision 5: the menu strips `rule` and `proposal` on flood), `docs/completion/012-G11.md`
   section "Flood" (what carrying out a flood pick would need), `docs/completion/012-G12.md` sections "For the owner
   first" and "Flood: the gap, stated plainly".
3. `docs/completion/OWNER-RULINGS-2026-12-04.md` rows 1, 2, 7, 17 and 20.
4. Code, in this order: `apps/activity/src/engine/external/recorded.ts`, `propose.ts`, `library.ts`;
   `apps/activity/src/claims/pick.ts`, `menu.ts`, `snapshot-part.ts`; `packages/contracts/src/claims/claim-moves.ts`
   (entries `attend:hazbot`, `tour:affordance`, `pose:flood-card`, and `MOVES_NOT_BUILT` `flood-posing-rule`);
   `apps/activity/src/features/flood-statement.ts`, `flood-facts.ts`, `engine.ts` (`mountEngine`, `claimsOn`,
   `knownSwitches`); `apps/activity/src/sims/flooding-model/run-lifecycle.ts`, `scripts.ts`, `adapter.ts`;
   `apps/activity/e2e/claims-demo.spec.ts`, `flood-statement.spec.ts`, `flood-runs.spec.ts` (`slideTo`).
5. The newest completion note on the base branch (see "Base and baselines") for the current gate counts, the replay
   sha1 and the two snapshot schema sha1s.

## The owner's direction (2026-12-04)

The orchestrator laid out six steps toward a flood engine: (1) triggers and predicates for flood (run ended, setting
changed, tab shown, wired to the trigger vocabulary; the flood run lifecycle exists); (2) a proposal path on flood,
so the recorded proposer can pick from the flood claims menu and pose a flood card through the same gate as wildfire;
(3) a flood ladder; (4) a flood policy (hand-written rules for when to act); (5) fixtures and a milestone spec;
(6) words. It recommended doing 1 and 2, then looking at the result before deciding on the rest. The owner, verbatim:

> "Let's do that–1 and 2 and then review. Is there a way that 3 also makes sense or not without more things like 4
> and beyond?"

So: steps 1 and 2 are this plan's committed scope; it ends at a review gate; the owner's question about step 3 is
answered from the code in a separate, clearly marked, not-approved section.

**This direction supersedes, for the proposal path only, the owner's decision of 2026-12-03** recorded in
`docs/completion/012-G12.md` ("flood's half is shown with a script chosen at page load, and no proposal path, engine or
rule is built for flood"). A proposal path is now wanted. An engine and a rule are still not built: plan 012's D6 ("a
baseline chooser? none in this plan; the menu is the product") stands, and nothing in this plan decides by a rule of
ours when to act.

**The model.** No model is called. The chooser is the recorded proposer with canned picks only. A real model waits on
plan 010 decision K4, whose terms the owner said on 2026-12-04 are "still to come" (`OWNER-RULINGS-2026-12-04.md`
row 20: "a) Full model terms still to come").

## Current state, with evidence (read in code at `claims-map` HEAD `c2e73c3`)

### Wildfire's path, end to end

- **Triggers.** `engine/external/recorded.ts` `triggerOf(entry)` maps one record entry to one `ProposalTrigger`
  (`packages/contracts/src/engine.ts` `PROPOSAL_TRIGGERS`: `run-started`, `run-ended`, `spark-placed`,
  `thinking-saved`, `graph-shown`, `page-entered`). It is stateless. `run-ended` is `SimulationEnded` with
  `data.reason === "ByItself"` only (since commit `9282c91`, the owner's ruling "yes, natural ends only", row 2).
  `createRecordedProposer` counts occurrences per page visit (reset at each `rung` entry), replays the visit's
  existing entries first so a reload does not refire, fires each file item at most once, `debounceMs` after its
  trigger, one at a time, in file order, and hands the item's `proposal` to `external.propose()` unchanged.
  It needs only `record.entries()`, `record.subscribe()`, `external.propose`, `schedule` and `debounceMs`: nothing
  wildfire-specific except `triggerOf`.
- **The file.** `parseRecordedFile` accepts a list of `{ when, index?, proposal }`; `when` must be in
  `PROPOSAL_TRIGGERS`. Files are bundled at build time by `engine/external/library.ts` (`RECORDED_PROPOSALS`:
  `fixtures/wildfire-model/engine/proposals/*.json` plus exactly `fixtures/claims-map/proposals/claims-demo.json`);
  `engine/external/recorded.test.ts` pins the list `["claims-demo", "graph-notice", "rejections", "statement-rival"]`.
  `model=recorded:<name>` is read only by `features/engine.ts` `mountEngine`, which runs only on wildfire with
  `engine=causal` (`modelParam` and `claimsOn` have no other reader in `apps/activity/src`).
- **Validation.** `engine/external/propose.ts` `createExternal(...).propose(input)`: with a claim table (`claims=1`),
  `partForPick` builds the claims part from the record at that moment with the picked claim's menu
  (`claims/snapshot-part.ts` `buildClaimsPart`), and `claims/pick.ts` `checkPick(part, pick, carried, MOVES,
  channel = "proposal")` checks: the claim is within reach; the move is on its menu; the item has no `notNow` and its
  `channels` include the channel; what is carried is that move (a `ladder:<target>` move is an intent on that target;
  a `statement-posing` move is an intent whose target is the claim's own id; an `action`/`family`/`tour` move is
  actions whose every type is one of the move's and, since G14, whose every pointing target is a target of an
  affordance the claim's path needs, `FLOOD_CLAIM_AFFORDANCES` / `FLOOD_AFFORDANCES`). A failed pick is ONE
  `action-rejected` entry, source `model`, code from `PROPOSAL_REJECTIONS` (`invalid-pick`, `pick-not-within-reach`,
  `pick-not-on-menu`, `pick-not-available`, `pick-mismatch`). A passing pick is dropped and the rest is validated as
  before (`validateProposal`).
- **Carrying out.** Actions: all or nothing, each through the single gate `dispatch({ source: "model", action })`
  (the dispatcher records `action-dispatched` or `action-rejected`; `say` is refused, `hazbot-speech`; operate, gate
  and edit tiers are `not-permitted` for source `model`, `DEFAULT_PERMISSIONS`). An intent: `engine.startIntent`,
  which calls `ladder.start(intent, { fade: true, source })` (`engine/index.ts`; ceiling defaults to 7). A statement
  (an idea target, wildfire ids only, `IDEA_TARGET_IDS = WILDFIRE_STATEMENT_IDS`): `engine.startStatement`, which
  applies `decideStatementFor` and starts a ladder idea episode at rung 6, ceiling 6.
- **Stamping.** The ladder appends `support` entries (`ladderRung`, `intent`, `target`, `source`, `presenter`) and
  one `uptake` per support (`taken`, `timed-out`, `superseded`). The record's `assist` hook (bound by
  `actions.bindAssist(e.assist)` in `mountEngine`) stamps student events `cued`/`revealed`/... with a `supportSeq`.
  A statement answer is stamped by the card itself: `prompted-content`, `supportSeq` = the posing's
  (`features/statement.ts` `citedDraft`, `wonderDraft`, `opinionDraft`). Actions carried by a proposal write no
  `support` (moves table `NO_STAMP_OUTSIDE_EPISODE`).
- **Wildfire-specific in that path:** the `engine` object passed to `createExternal` (snapshot via `buildSnapshot`,
  `steering()` via `engine.facts()`, `startIntent`, `startStatement`), the ladder and its targets
  (`engine/ladder/targets.ts` `LADDER_TARGETS`: wildfire anchors `right-panel-tab`, `terrain-button`, region
  `burned`), `IDEA_TARGET_IDS`, the switches `engine=causal` and `claims=1`. **Generic:** `createRecordedProposer`,
  `parseRecordedFile`, `checkPick` (it already takes `channel` and reads flood tables by `part.sim`),
  `buildClaimsPart`, `validateProposal`'s actions branch, the dispatcher.

### Flood today

- **No engine, no predicates.** `sims/flooding-model/adapter.test.ts` line 113 asserts the flood adapter has none of
  `graphControl`, `highlight`, `predicates`, `engine`; `features/engine.test.ts` asserts `engine=causal` is refused on
  flood. `features/script.ts` refuses a script that waits on a simulation predicate when the adapter has no
  `predicates`.
- **Run lifecycle.** `sims/flooding-model/run-lifecycle.ts` `createFloodRunTracker`: `SimulationStarted` opens a run
  only when none is open and the previous run did not just end naturally (a Start after a natural end with no
  Restart is re-watching, not a run); `SimulationEnded` `ByItself` completes; any other end reason,
  `SimulationRestarted`, `SimulationReloaded`, `TopBarReloadButtonClicked` reset. This differs from wildfire's
  `evidence/runs.ts` `createRunTracker`, which opens a run on any Start with none open.
- **The flood card.** `features/flood-statement.ts` `mountFloodStatement`, behind `statements=1` (plan 010 C13):
  `pose(id)` poses only when `floodPoseProblem(entries, id, page, rules)` is null (an approved flood statement; of
  this page; no run open by flood's lifecycle; a completed run exists unless `opening=modal|beside`), through
  `createStatementCard(...).pose(id)` with no `supportSeq`. It is reachable only from `window.__hazbot.statement.pose`.
  `apps/activity/e2e/flood-statement.spec.ts` poses ST-F-005 on A2P1 that way after a natural run and answers
  Disagree citing run 1.
- **Scripts.** `sims/flooding-model/scripts.ts`: `tour` and `claims-demo` (G12; a fixed `wait 240s` because a flood
  script cannot wait for the simulation to load), chosen at page load by `?script=`. `FLOOD_SCRIPT_PICKS` declares
  the demo's pick (ST-F-008, `attend:hazbot`); only tests read it.
- **Snapshot and claims part.** `features/flood-facts.ts`, behind `facts=1`: `window.__hazbot.flood.snapshot({ claims:
  true, menusFor })` = `buildFloodSnapshot(entries, page, { map: FLOOD_CLAIM_MAP, paths: FLOOD_CLAIM_PATHS, ... })`.
  No `switches` are passed there.
- **The flood menu's channels.** `claims/menu.ts` (in `deriveTransitionMenu`): on `flooding-model` every move's
  `channels` are filtered to drop `rule` and `proposal`; an item left with no chooser channel gets
  `notNow: no-chooser-channel`. In `claim-moves.ts`, `pose:flood-card` has `channels: ["debug-handle"]`, `rung: null`,
  `switches: ["statements=1"]`, `where: ALL_FLOOD`; `attend:hazbot`, `attend:sibling` and `tour:affordance` have
  `["script", "proposal"]`. `MOVES_NOT_BUILT` lists `flood-posing-rule` (unit `owner-plan-010-C13`), which the menu
  lists under `notBuilt` on every flood claim. `features/flood-facts-claims.test.ts` asserts no flood menu item has
  a `proposal` channel (`012-G11.md`, "Flood").
- **Record events a trigger could use** (counted in `fixtures/flooding-model/*.jsonl` and
  `fixtures/claims-map/claims-flood-synthetic.jsonl`): `SimulationStarted`, `SimulationEnded` (reasons `ByItself`,
  `SimulationRestarted`), `SimulationRestarted`, `SimulationStopped`, `RainIntensityUpdated`, `StormDurationUpdated`,
  `SidePanelTabChanged` (`data.value`: `graph`, `gauge1`..`gauge3`, `maps`), `MapLayerChanged` (`data.value`:
  `topo`, `permeability`, `street`), `PlacesLayerShow`, `TimeSliderChanged`, `AddRemoveLeveeModeEnabled`/`Disabled`,
  `LeveeAdded`, `LeveeRemoved`, `SimulationMouseEnter`. `StartingWaterLevelUpdated` is named by the approved
  affordance table (`docs/pedagogy/store/authored/affordances-flood.json`, `use` of `starting-water-level`) and
  appears in no fixture. The consulted fold (`sims/flooding-model/facts/consulted.ts` `floodConsultedEvents`) counts a
  student's `SidePanelTabChanged` only when it names a tab other than the current one.
- **Stamps on flood.** No assist hook is bound (no engine), so every flood student event is stamped `unaided`
  (`features/actions.ts`: `assistHook?.(subject) ?? { assistance: "unaided", supportSeq: null }`). Flood answers are
  `prompted-content` with `supportSeq: null`.
- **Inspector.** On flood its header reads "... · no engine for this simulation" (`features/inspector/mount.ts` line
  357); its Record tab lists every entry.
- **Pages.** Nine flood pages (`sims/flooding-model/pages.json`): a1p7, a2p1, a2p6, a3p4, a4p5, a4p7, a5p2, a5p4,
  a5p5. Every one opens on the Graph tab (`activeTab: graph`). Levees exist on a4p5 (`maxLevees: 10`), a4p7, a5p5.
- **Timing.** A flood page loads in 75 to 261 s and a whole run takes 821 to 930 s headless on a loaded machine
  (`flood-statement.spec.ts`: `LOAD_MS = 900_000`, `RUN_MS = 2 * 930_000`). A flood e2e test with one natural run
  takes about 15 to 20 minutes.

## Design (steps 1 and 2)

### D-A. Where the chooser lives

| Option | What it is | Verdict |
|---|---|---|
| **1. Reuse the external/proposer layer without the wildfire engine** (make `createExternal`'s `engine` optional and branch on the simulation inside `propose.ts`) | One module serves both | **Rejected.** `propose.ts` (468 lines) is wildfire's most pinned module (`propose.test.ts`, `pick.test.ts`, `statements.test.ts`, `claims-demo.test.ts`, `recorded.test.ts`, the snapshot schema); every flood branch inside it is a risk to wildfire's bytes and behaviour, and its snapshot is wildfire's `buildSnapshot`, which has no flood form. |
| **2. A minimal flood host** (`createFloodExternal`) that reuses the generic parts: `createRecordedProposer`, `checkPick` (channel `proposal`), `buildClaimsPart`, `buildFloodSnapshot`, `validateProposal`'s actions check, the dispatcher, the flood card | A second, small external beside wildfire's; nothing of wildfire's changes behaviour | **Recommended.** Every pick meets the same check, the same rejection codes and the same single gate as on wildfire; flood's own rules (`floodPoseProblem`) decide whether a card may be posed; wildfire is untouched except a pluggable trigger reader with wildfire's as the default. |
| **3. Extend the flood script runner with predicates** (`wait for run-ended` in flood scripts) | Scripts wait on flood events | **Rejected.** It needs a `predicates` member on the flood adapter, which `adapter.test.ts` line 113 pins absent (plan 004 K7); a script's pick is checked only by tests (`FLOOD_SCRIPT_PICKS`), not by `checkPick` at the moment it acts; a script cannot pose a statement (no such script line); and the owner asked for a proposal path "through the same gate as wildfire", which scripts are not. |
| 4. Give flood an `engine` member so `engine=causal` mounts | | **Rejected** (already rejected in plan 011, "Rejected options"): it brings wildfire's policy table and thinking box, and `adapter.test.ts` and `features/engine.test.ts` refuse it. |

### D-B. The flood trigger vocabulary (step 1)

A new contracts list, separate from wildfire's so `PROPOSAL_TRIGGERS`, `parseRecordedFile`'s default and
`recorded.test.ts` stay unchanged: `FLOOD_PROPOSAL_TRIGGERS` in `packages/contracts/src/engine.ts`. Names are reused
where the meaning matches wildfire's. Each is read by a STATEFUL reader (flood's run triggers need the lifecycle),
`createFloodTriggerReader()` in `apps/activity/src/engine/external/flood-triggers.ts`, which returns
`{ read(entry): FloodProposalTrigger | null }` and is reset at each `rung` entry.

| Trigger | Fires on (exact) |
|---|---|
| `run-started` | a `student-event` whose `createFloodRunTracker().observe(...)` transition is `started` (a resume after a pause and a Start after a natural end are not runs) |
| `run-ended` | a `student-event` whose flood tracker transition is `completed` (only a `SimulationEnded` with reason `ByItself` while a run is open; the owner's "natural ends only") |
| `setting-changed` | a `student-event` with `actor: "student"` named `RainIntensityUpdated`, `StormDurationUpdated` or `StartingWaterLevelUpdated` (the approved affordance table's `use` events for the three settings; time period has no control on any page) |
| `graph-shown` | a `student-event` with `actor: "student"` named `SidePanelTabChanged` whose `data.value` is `"graph"` and differs from the reader's current tab (the current tab is updated by every `SidePanelTabChanged` with a string value, whoever caused it; the consulted fold's rule) |
| `tab-shown` | the same for any other string value (`gauge1`, `gauge2`, `gauge3`, `maps`) |
| `map-layer-shown` | a `student-event` with `actor: "student"` named `MapLayerChanged` with a non-empty string `data.value` |
| `levee-added` | a `student-event` with `actor: "student"` named `LeveeAdded` |
| `thinking-saved` | a `thinking` entry (flood's words box, plan 011 F8, writes these) |

**Rejected:** `page-entered` on flood (the `rung` entry comes before the simulation is drawn; pointing then is
refused "not on screen", the gap G12 met with its 240 s wait); `levee-removed` (no claim or affordance names it; add
on the owner's word); counting `SimulationEnded` `ByItself` without the lifecycle (identical on every fixture, but the
lifecycle definition equals the card's own run numbering, `floodRunChoices`, so "run-ended index n" means "run n
completed").

`createRecordedProposer` gains one optional option, `triggers?: () => { read(e: EvidenceEntry): string | null }`
(default: a reader around the existing `triggerOf`), and `parseRecordedFile` gains an optional second argument, the
allowed trigger list (default `PROPOSAL_TRIGGERS`). Both defaults keep every wildfire call byte-for-byte the same.

### D-C. The flags (off by default)

The flood chooser is created only when ALL of these hold, else nothing of it exists (no module state, no debug key,
no subscription): the page's simulation is `flooding-model`; the URL has `claims=1`; the URL has
`model=recorded:<name>` naming a file in the flood library. `pose:flood-card` is usable only when the URL also has
`statements=1` (the card exists); otherwise the menu marks it `switch-off` because the flood host passes the switches
it knows (`{ "statements=1": floodStatementsOn(search), family: q.get("family") !== null, "model=recorded": true }`).
On wildfire the same two parameters keep their present meaning (they are read only inside `mountEngine`). A flood
`model=` value naming no flood file, or malformed, mounts nothing and puts the reason on
`window.__hazbot.floodChooserRefused` (as `statementsRefused` does). Recorded flood files are bundled by a NEW table
`FLOOD_RECORDED_PROPOSALS` (`engine/external/flood-library.ts`, glob `fixtures/claims-map/proposals/flood-*.json`),
so wildfire's bundled list and its pin are unchanged.

### D-D. Making the flood menu offer the proposal channel

- `claims/menu.ts` `MenuOptions` and `claims/snapshot-part.ts` `ClaimsInput` gain `floodProposals?: boolean`
  (default false). With it true, on flood only `rule` is stripped; with it absent, exactly today's filtering.
- `packages/contracts/src/claims/claim-moves.ts`: `pose:flood-card` `channels` becomes `["proposal", "debug-handle"]`;
  its `trigger` and `limits` text, and the "Flood has no proposal path" lines in `attend:hazbot` and
  `tour:affordance` `limits`, are rewritten to say the proposal path exists behind `claims=1` with
  `model=recorded:<name>`. With `floodProposals` absent the filtered channels are `["debug-handle"]`, as today, so
  every pinned menu (`fixtures/claims-map/reach/*.expected.json`, `fixtures/claims-map/snapshots/*.claims.json`) keeps
  its bytes. `MOVES_NOT_BUILT` `flood-posing-rule` stays (a rule is still not built; only `{id, unit}` reach a menu).
- `ladder:*` moves stay wildfire-only (`where`), `reveal:graph` stays wildfire-only (flood has no `graphControl`).
  So with the flag, a flood menu's proposal-channel items are `attend:hazbot`, `attend:sibling` (needs `family`),
  `tour:affordance` and `pose:flood-card`.

### D-E. Validation and refusal (the flood external)

`createFloodExternal({ record, dispatch, now, page, switches, poser })` in `apps/activity/src/engine/external/flood.ts`
(pure: the `engine/external` import-graph rule, `actions/import-graph.test.ts` line 640, then covers it).

- `snapshot(menusFor?)`: `buildFloodSnapshot(entries, page, { map: FLOOD_CLAIM_MAP, paths: FLOOD_CLAIM_PATHS,
  switches, floodProposals: true, menusFor })`.
- `propose(input)`, never throws, in this order; each refusal is ONE `action-rejected` entry, source `model`,
  `action: { proposal: <bounded copy> }`, code `PROPOSAL_REJECTIONS[...]`, reason beginning with the code:
  1. Not a plain object: `not-an-object`. A `pick` is REQUIRED on flood: missing is `invalid-pick` ("a flood proposal
     must carry pick {claim, move}"). Keys other than `pick`, `intent`, `actions`, `words`: `unknown-key`.
  2. `checkPick(part, pick, carried, MOVES, "proposal")`, `part` = `buildClaimsPart(entries, page, { ...,
     floodProposals: true, menusFor: [pick.claim] })` taken now (as wildfire's `partForPick`).
  3. Actions form: the existing actions validation (`validateProposal(rest, { steering: true })`, which on an actions
     proposal checks shape, `PROPOSAL_MAX_ACTIONS` = 8, `say` refused, permissions for source `model`), then all or
     nothing through `dispatch({ source: "model", action })`, exactly wildfire's handling of failing actions.
  4. Intent form, `pose:flood-card` only: `intent` keys only `name`, `target`, `rung`; `target` = the picked claim
     (already checked by `checkPick`); `rung` = 6; `name` = `rival` for a flood row of `nodeKind: "misconception"`,
     `compare` for `"knowledge"` (wildfire's `STATEMENT_INTENTS` mapping); any `words`: `statement-words`; other
     mismatches: `invalid-intent`. Then `floodPoseProblem(entries, id, page, rules)`; a problem is
     `statement-refused: <problem>`.
  5. Accepted posing: append ONE `support` `{ intent, target: <id>, ladderRung: 6, source: "model", presenter:
     "activity" }`, then `poser.pose(id, support.seq)` (the card's `pose(id, supportSeq)`, which already exists on
     `createStatementCard`). The external then watches the record and appends exactly ONE `uptake` for that support:
     `taken` at the first answer whose `posedSeq` is that posing's seq; `superseded` if, before an answer, a `rung`
     entry arrives or another posing is appended. If `poser.pose` returns null after the support was written, an
     `uptake` `superseded` is appended at once.
- Results are returned as wildfire's `ProposalResult` shapes (`form`, `stage`, `code`, `reason`; on success the
  `pick`).

### D-F. Assistance stamping on flood

- A posing: answers carry `prompted-content` and `supportSeq` = the posing's support (the card does this already).
  So a stated piece on flood now names the help it had, as on wildfire. This is the one record difference the flag
  makes for an answer.
- A pointing pick (actions): no `support`, as on wildfire's actions form; the student's following act stays
  `unaided`. No assist hook is bound on flood (that is step 3's territory).
- `SupportEntry.target` (`packages/contracts/src/evidence.ts`) widens from `EngineTargetId | IdeaTargetId` to also
  `FloodIdeaTargetId`: a type change only (the precedent is plan 007 amendment 15); no existing entry's bytes change;
  `IntentRefusedEntry.target` is not widened (the flood external writes no `intent-refused`).

### D-G. What the inspector shows

With the chooser mounted, the header appends ` · flood chooser: replaying recorded proposals <name> (fired <k> of
<n>)`; otherwise it reads exactly as now. The Record tab already lists `support`, `uptake`, `action-dispatched`,
`action-rejected` and `statement` entries with their source and assistance. The debug handle
`window.__hazbot.floodChooser` = `{ snapshot(menusFor?), propose(input), proposer() }` (plain JSON), named apart from
wildfire's `__hazbot.engine`.

### D-H. What is never done

No model call; no network (the files are bundled); no rule of ours that decides when (the file's triggers decide, and
each item fires once); no flood policy, ladder or engine; no new wording (the card shows the approved table's words;
pointing is wordless); nothing pressed in the simulation (every carried action is `indicate` tier or below, checked
by the dispatcher's permissions).

## Base and baselines

- Work on a new branch `flood-chooser` cut from the tip of `claims-map` (or from `main` if the orchestrator has by
  then fast-forwarded `main` to `claims-map`, `OWNER-RULINGS-2026-12-04.md` row 14), in its own worktree
  `~/.hazbot-worktrees/flood-chooser`. Record the base commit in the first completion note.
- **Re-read every baseline from the newest completion note on the base branch** before T1 starts, and record it:
  Gate A counts (five packages), `test:scripts`, `pedagogy-check` counts, the C8 replay sha1, and the sha1s of
  `apps/activity/src/engine/external/snapshot.schema.json` and
  `apps/activity/src/sims/flooding-model/facts/snapshot.schema.json`. For orientation only: the replay sha1 was
  `2a61529c5f1cd0d14aecd0c99046b66b5d2423a1` on `claims-map` before the 2026-12-04 merge and
  `12bd3575be05cb93bae6d8647ed61e31be975f00` on the merged tree (`docs/completion/MERGE-005-012.md`, "The replay
  output's sha1", cause established there); the schema sha1s in `012-G12.md` are stale (G14 to G16 changed them).

## Units (dependency order; each one agent; Opus 5.5 for code touching contracts or shared modules, Sonnet 5.5 for fixtures and the sheet; the orchestrator verifies)

Every unit writes `docs/completion/014-<unit>.md` with a "Not verified" section, stages with path-scoped `git add`,
and runs the gates below. **Gates for every unit:** Gate A (`npx tsc --noEmit` in contracts, sim-host, reporting,
stage, activity, exit 0; `npx vitest run` in each, counts not below the recorded baseline); `npm run test:scripts`,
`node scripts/check-no-notify.mjs`, `node scripts/pedagogy-check.mjs` exit 0; `cd apps/activity &&
HAZBOT_WRITE_FIXTURES=1 npx vitest run` then `git diff --exit-code -- fixtures/wildfire-model fixtures/flooding-model
fixtures/claims-map/reach fixtures/claims-map/snapshots fixtures/claims-map/*.expected.json` exits 0;
`REPLAY_OUT=<scratch> npm run -s replay` sha1 equals the recorded baseline; both snapshot schemas regenerated twice
with `HAZBOT_WRITE_SCHEMA=1` give identical bytes equal to the recorded baseline sha1s.

### - [x] T1: flood triggers (step 1)

**Goal.** `FLOOD_PROPOSAL_TRIGGERS` and `createFloodTriggerReader()` as defined in D-B; the recorded proposer and
parser take a trigger reader and list, defaulting to wildfire's.
**Dependencies.** None.
**Files.** `packages/contracts/src/engine.ts` (new const and type); `apps/activity/src/engine/external/flood-triggers.ts`
(new) and `flood-triggers.test.ts` (new); `apps/activity/src/engine/external/recorded.ts` (the two optional
parameters).
**Test scenarios** (stream fixtures are read as `run-lifecycle.test.ts` and `facts-fixtures.testkit.ts` read them,
every event `actor: "student"`). Literal counts per page visit; the numbers below were computed by the plan's author
with a Python copy of `createFloodRunTracker` and the rules in D-B, not by the TypeScript code:

| Fixture | run-started | run-ended | setting-changed | graph-shown | tab-shown | map-layer-shown | levee-added |
|---|---|---|---|---|---|---|---|
| `fixtures/flooding-model/runs-start-end.jsonl` | 1 | 1 | 2 | 0 | 0 | 0 | 0 |
| `runs-start-stop-start-end.jsonl` | 1 | 1 | 2 | 0 | 0 | 0 | 0 |
| `runs-start-after-end.jsonl` | 2 | 1 | 2 | 0 | 0 | 0 | 0 |
| `runs-start-restart.jsonl` | 1 | 0 | 2 | 0 | 0 | 0 | 0 |
| `runs-restart-fresh.jsonl` | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `runs-levee-mid-run.jsonl` | 1 | 1 | 2 | 0 | 0 | 0 | 1 |
| `log-stream-a2p1.jsonl` | 1 | 1 | 2 | 0 | 0 | 0 | 0 |
| `facts-captured-a1p7-two-runs.jsonl` | 2 | 2 | 3 | 0 | 1 (`maps`) | 0 | 0 |
| `facts-synthetic-a2p1-exact-repeat.jsonl` | 3 | 3 | 0 | 0 | 0 | 0 | 0 |
| `facts-synthetic-a2p1-more-rain-then-two-changes.jsonl` | 4 | 3 | 0 | 1 | 0 | 0 | 0 |
| `facts-synthetic-a2p6-prescribed-water-levels.jsonl` | 3 | 3 | 0 | 1 | 3 | 1 | 0 |
| `facts-synthetic-a4p5-levee-mid-run.jsonl` | 3 | 3 | 0 | 0 | 1 | 0 | 2 |
| `facts-synthetic-a5p2-unknown-days-open-run.jsonl` | 4 | 3 | 0 | 0 | 0 | 0 | 0 |
| `fixtures/claims-map/claims-flood-synthetic.jsonl`, visit a3p4 | 2 | 2 | 0 | 0 | 1 | 1 | 0 |
| same, visit a5p4 | 3 | 3 | 0 | 1 | 1 | 0 | 0 |
| same, visit a4p5 | 3 | 3 | 0 | 0 | 0 | 0 | 2 |

Plus: for every fixture above, `run-ended` equals `deriveRunCores(entries, floodRunLifecycle).length` for the visit;
an entry with `actor: "hazbot"` never fires `setting-changed`, `graph-shown`, `tab-shown`, `map-layer-shown` or
`levee-added` (a hand-built case); `thinking-saved` fires once per `thinking` entry; a `rung` entry resets counts and
the current tab; `parseRecordedFile(json, FLOOD_PROPOSAL_TRIGGERS)` accepts `setting-changed` and rejects
`spark-placed`; `parseRecordedFile(json)` with no second argument rejects `setting-changed` with the existing
message.
**Verification / Done when.** `flood-triggers.test.ts` passes with the literal table above;
`engine/external/recorded.test.ts`, `propose.test.ts`, `claims-demo.test.ts` pass UNEDITED; the gates pass. A count
that differs from the table: bail out and report both values (see "Bail-outs") — do not edit the expected number.

### - [x] M1: the flood menu offers the proposal channel behind an option

**Goal.** D-D and D-F's type change; a synthetic record for the A2P1 moment.
**Dependencies.** None (parallel with T1).
**Files.** `apps/activity/src/claims/menu.ts`, `snapshot-part.ts`; `packages/contracts/src/claims/claim-moves.ts`
(`pose:flood-card` channels and text; `attend:hazbot` and `tour:affordance` limits text);
`packages/contracts/src/evidence.ts` (`SupportEntry.target`); new `fixtures/claims-map/flood-chooser-a2p1.jsonl`
(synthetic, entries format like `claims-flood-synthetic.jsonl`, `_about`-style first line or file-name marking it
synthetic: `session`; `rung` a2p1; student `RainIntensityUpdated` `{ value: "Heavy" }`; student `SimulationStarted`
with A2P1's set-up and `rainIntensity: "heavy"`; student `SimulationEnded` `{ reason: "ByItself", outcome: ... }`
copied in shape from `facts-synthetic-a2p1-more-rain-then-two-changes.jsonl`); new
`apps/activity/src/claims/flood-proposals.test.ts`.
**Test scenarios.** (a) Without the option, `deriveTransitionMenu` and `buildClaimsPart` outputs on every existing
fixture are deep-equal to the pinned files (the existing `reach.test.ts`, `snapshot-part.test.ts`,
`snapshot-unchanged.test.ts`, `flood-facts-claims.test.ts` do this; they must pass unedited). (b) With
`floodProposals: true` on `claims-flood-synthetic` (visit a4p5), ST-F-008's menu: `attend:hazbot` channels
`["script", "proposal"]`; `pose:flood-card` channels `["proposal", "debug-handle"]` with `notNow` containing
`statement-not-on-page`; no item on any flood menu has `rule`. (c) On `flood-chooser-a2p1.jsonl` at its end, with
`floodProposals: true` and switches `{ "statements=1": true }`: ST-F-005 and ST-F-008 are within reach;
`pose:flood-card` for ST-F-005 has `notNow: []`; with `{ "statements=1": false }` its `notNow` is exactly
`[{ kind: "switch-off", switch: "statements=1" }]`. (d) After the RainIntensityUpdated entry only (prefix of the same
file), `attend:hazbot` for ST-F-008 has `notNow: []` and channel `proposal`.
**Verification / Done when.** (a)-(d) pass; `claims/moves.test.ts` and `menu.test.ts` pass UNEDITED, or the only
edits are to an enumeration of `pose:flood-card`'s channels, each listed in the note with old and new value; the
gates pass (fixtures diff empty; both schema sha1s unchanged).

### - [x] X1: the flood external (step 2, pure)

**Goal.** `createFloodExternal` per D-E and D-F, and `fixtures/claims-map/proposals/flood-demo-a2p1.json` and
`flood-rejections.json`.
**Dependencies.** M1 (for the option and the fixture); T1 only for types.
**Files.** `apps/activity/src/engine/external/flood.ts`, `flood.test.ts` (new); `engine/external/propose.ts` may
EXPORT its existing actions-validation and actions-carrying-out code as named functions with no behaviour change (no
other edit to it); the two proposal files (new).
`flood-demo-a2p1.json`, exactly:
```json
[
  { "when": "setting-changed", "index": 1, "proposal": { "pick": { "claim": "ST-F-008", "move": "attend:hazbot" },
    "actions": [ { "type": "lookAt", "target": { "kind": "anchor", "id": "rain-duration" } },
                 { "type": "pointAt", "target": { "kind": "anchor", "id": "rain-duration" } } ] } },
  { "when": "run-started", "index": 1, "proposal": { "pick": { "claim": "ST-F-008", "move": "attend:hazbot" },
    "actions": [ { "type": "goHome" } ] } },
  { "when": "run-ended", "index": 1, "proposal": { "pick": { "claim": "ST-F-005", "move": "pose:flood-card" },
    "intent": { "name": "rival", "target": "ST-F-005", "rung": 6 } } },
  { "when": "run-ended", "index": 1, "proposal": { "pick": { "claim": "ST-F-019", "move": "pose:flood-card" },
    "intent": { "name": "compare", "target": "ST-F-019", "rung": 6 } } }
]
```
(ST-F-005, "Heavy rain always floods the town, even if the storm is short.", is a misconception: `rival`. ST-F-019 is
an a4p5 statement, posed here to show a refusal. The action JSON must match `packages/contracts/src/actions.ts`; fix
only its shape, never the moves or targets, and say so.)
`flood-rejections.json`: one item per refusal path: no pick; pick with `words`; pick-not-within-reach; pick-mismatch
(pointing at `anchor:levees-button` for ST-F-008); `say` action; wrong intent name (`compare` for ST-F-005); rung 5;
`statement-refused` (posing before any run).
**Test scenarios** (fake record with `entries/append/subscribe`, fake dispatcher accepting everything, fake poser
recording calls; records built from `flood-chooser-a2p1.jsonl` prefixes): (1) pointing pick at the
RainIntensityUpdated prefix: two `action-dispatched` requests, source `model`, no `support`; (2) the posing at the
end of the file: entries appended are exactly `[support {intent rival, target ST-F-005, ladderRung 6, source model,
presenter activity}]` and one poser call `("ST-F-005", <that support's seq>)`; (3) appending an answer entry with that
`posedSeq` appends exactly one `uptake {supportSeq, outcome: "taken"}`; a second answer appends nothing; (4) a `rung`
entry before any answer appends `uptake superseded`; (5) the ST-F-019 item: one `action-rejected`, source `model`, and
its exact code and reason pinned literally; (6) each `flood-rejections.json` item: exactly one `action-rejected` (or,
for the `say` action, the dispatcher path's records, as wildfire), nothing dispatched, no support, no poser call;
(7) `deriveFloodFacts` on the end-of-file record with the support and uptake appended equals the same without them;
(8) no string in any entry the external appends is longer than an id (no words).
**Verification / Done when.** (1)-(8) pass; every `engine/external/*.test.ts` and `claims/*.test.ts` file passes
UNEDITED; `actions/import-graph.test.ts` passes unedited and lists `engine/external/flood.ts` among the reached files;
the gates pass.

### - [x] P1: on the page (flags, library, mount, inspector)

**Goal.** D-C and D-G: the flood chooser mounts behind its flags, replays a bundled flood file, poses through the card.
**Dependencies.** T1, X1.
**Files.** `apps/activity/src/engine/external/flood-library.ts` (new, `FLOOD_RECORDED_PROPOSALS`) and its test (pins
the list `["flood-demo-a2p1", "flood-rejections"]`, plus any R1 file when R1 adds it); new
`apps/activity/src/features/flood-chooser.ts` (`mountFloodChooser(ctx, actions, page, search, floodStatement)`;
`createRecordedProposer` with `triggers: createFloodTriggerReader`, `debounceMs: ENGINE_TIMING.debounceMs`) and
`flood-chooser.test.ts`; `features/flood-statement.ts` (`FloodStatement.pose(id, supportSeq?)`: the debug handle's
`pose` keeps its one-argument behaviour); `apps/activity/src/main.ts` (keep `mountFloodStatement`'s return value and
pass it in); `features/inspector/mount.ts` (header text, D-G) and an inspector model or mount test.
**Test scenarios.** The switch matrix on a flood page (jsdom, as `flood-statement.test.ts` and
`flood-facts.test.ts` mount): none of `claims=1`, `model=recorded:flood-demo-a2p1`: `mountFloodChooser` returns null
and `ctx.debug` has no `floodChooser` key; only one of the two: the same; both: mounted; `model=recorded:none-such`
with `claims=1`: null and `floodChooserRefused` states the reason; both on a wildfire page: null and nothing set
(wildfire's own behaviour comes from `mountEngine`, unchanged). With `statements=1` absent the snapshot's
`pose:flood-card` items carry `switch-off`. The inspector header with and without the chooser.
**Verification / Done when.** The tests above pass; `features/flood-statement.test.ts`, `flood-facts.test.ts`,
`flood-facts-claims.test.ts`, `engine.test.ts`, `engine-claims.test.ts` and the inspector tests pass UNEDITED; the
gates pass.

### - [x] E1: the end-to-end flood moment

**Goal.** `apps/activity/e2e/flood-chooser.spec.ts`, modelled on `claims-demo.spec.ts` and `flood-statement.spec.ts`
(same `boot`, `LOAD_MS`, `RUN_MS`, frame helpers; `slideTo` from `flood-runs.spec.ts`), viewport 1440 x 900.
**Dependencies.** P1.
**Test scenarios.**
1. **Switch off.** `/?sim=flooding-model&page=a2p1&statements=1&model=recorded:flood-demo-a2p1` (no `claims=1`), then
   the same with `claims=1` and no `model=`: after the page is ready, `window.__hazbot.floodChooser` is undefined and
   the record holds no entry with `source: "model"` and no `support`. No run is needed.
2. **The moment.** `/?sim=flooding-model&page=a2p1&statements=1&claims=1&model=recorded:flood-demo-a2p1`. The test,
   as the student: slides Amount of Rain to Heavy (`slideTo(page, sim, "rain-intensity", "Heavy")`). Then the record
   gains exactly two `action-dispatched` entries, source `model`, `lookAt` and `pointAt` at `anchor:rain-duration`,
   after the `RainIntensityUpdated` entry, and no `support`. The test presses Start: one `action-dispatched`
   `goHome`, source `model`. The run ends by itself: within 10 s after the `SimulationEnded` `ByItself` entry the
   record gains, in order, one `support` (intent `rival`, target `ST-F-005`, `ladderRung` 6, source `model`,
   presenter `activity`), one `statement` posing ST-F-005 with `presenter: "activity"`, `words` equal to the
   `FLOOD_STATEMENTS` row's words and `supportSeq` equal to that support's seq, and one `action-rejected` for the
   ST-F-019 item whose code equals the one X1 pinned. The card in the left column shows the row's words. The test
   answers Disagree citing run 1: the answer has `assistance: "prompted-content"`, `supportSeq` = the support's seq,
   `posedSeq` = the posing's seq; one `uptake` `{ supportSeq, outcome: "taken" }` follows; ST-F-005 is no longer
   within reach in `window.__hazbot.floodChooser.snapshot()`. Every `action-dispatched` in the record has a tier
   other than `operate` (`ACTION_SPECS`). Screenshots to `docs/completion/014-E1-shots/`: Hazbot pointing at Storm
   Duration; the card.
**Verification / Done when.** The spec passes three counted times, one at a time; then these specs pass UNEDITED,
one run each: `flood-statement.spec.ts`, `flood-snapshot.spec.ts`, `flood-actions.spec.ts`, `claims-demo.spec.ts`,
`affordance-tour.spec.ts`, `flood-words.spec.ts`, `engine-smoke.spec.ts`, `inspector.spec.ts`. **Playwright rule:**
one run on the machine at a time, `--workers=1`, one spec per invocation, a distinct `HAZBOT_PORT`; start only when
`pgrep -f "node .*bin/playwrigh[t] test"` prints nothing and the 1-minute load is at most 20 (owner ruling 7,
2026-12-04), both checked twice 5 s apart; each run's start time, load and result in the note.

### - [x] R1: REVIEW GATE (stop here)

*Closed 2026-12-05 on the owner's word. The orchestrator reported E1's three passing runs and the two pictures, noted
that Hazbot's pointing from home with no ring does not make clear which control it means and that a card waiting for
a natural end would rarely fire on real sessions (23% of runs end by themselves, plan 015 unit B0), and proposed
skipping the fixed demos on a4p5 and a3p4 and treating the gate as passed on the mechanism, with when and about what
the chooser acts to be settled in plan 015's design. The owner, verbatim: "skip the extra demos, yes; let's revisit
the ring and walk over as we refine the scaffolding and the relatie run-completion integration into our frameworks."
So: the demos on a4p5 and a3p4 and the R1 sheet were not made; a ring or a walk over for the chooser's pointing, and
how run completion enters the frameworks, are carried into plan 015 (stage E). Step 3 (L1, L2) stays not approved.*

**Goal.** Show the owner what the chooser did on three flood pages, then stop.
**Dependencies.** E1.
**Files.** `fixtures/claims-map/proposals/flood-demo-a4p5.json` and `flood-demo-a3p4.json` (new; added to the flood
library and its pinned list); `apps/activity/e2e/flood-chooser-demo.spec.ts` (opt-in: it runs only with
`FLOOD_CHOOSER_DEMO=1`, as `inspector.spec.ts`'s screenshot test is opt-in with `INSPECTOR_SHOTS=1`; one test per page;
screenshots to `docs/completion/014-R1-shots/`); `docs/completion/014-R1.md` (the note, which holds the sheet).
**The demo files, fixed so no judgement is needed:**
- a4p5: `levee-added` index 1: `attend:hazbot` for ST-F-020 with `lookAt` and `pointAt` at `anchor:gauge-1-tab` (ST-F-020
  needs `levees`, `gauge1`, `map`, `FLOOD_CLAIM_AFFORDANCES`); `run-ended` index 1: `pose:flood-card` ST-F-020,
  intent `rival` (a misconception: "A levee only helps; it cannot make things worse anywhere else."). The demo
  student adds one levee, then runs.
- a3p4: `tab-shown` index 1: `attend:hazbot` for ST-F-014 with `lookAt` and `pointAt` at the first target, in
  `FLOOD_AFFORDANCES` order, of the first `read` affordance ST-F-014 needs that has a target; `run-ended` index 1:
  `pose:flood-card` ST-F-014 with the intent its `nodeKind` gives. The demo student opens Gauge 1, then runs.
- a2p1: the E1 file.
A unit test holds each demo file's picks against `checkPick` on a synthetic record of the demo student's acts (built
like `flood-chooser-a2p1.jsonl`). If one does not pass: bail out and report; do not choose another claim or target.
**The sheet** (in `014-R1.md`): for each page, the URL to open; what the student did; each trigger as it fired (seq);
the claim's menu at that moment (moves, channels, not-now reasons, from `floodChooser.snapshot([claim])`); the pick;
what was carried out (the entries, with seqs); what the student saw (screenshot); the answer's stamps; what was
refused and why. Then a short "what this cannot do" list (no ladder, no policy, picks only at fixed triggers, pointing
leaves the student's act `unaided`), and the owner questions below.
**Done when.** The demo spec has run once per page with exit 0 (each run's time and load recorded) and the sheet is
written. **Then stop and report; the owner decides what follows** (whether to keep the flags, and whether to approve
step 3, 4 or 6). No unit of step 3 starts without the owner's words recorded in this plan.

## Step 3 without step 4: a flood ladder driven by menu picks (NOT approved; for the owner's review after the gate)

Nothing in this section is in scope. It answers the owner's question, "Is there a way that 3 also makes sense or not
without more things like 4 and beyond?", from the code.

**Short answer: yes, in a narrow form.** The split the owner is asking about is already how wildfire's proposal path
works: a proposal names the target and a starting rung, and `engine.startIntent` hands it to `ladder.start(intent,
{ fade: true, source })` (`engine/index.ts`), so the ladder decides the actual start rung from the target's history
(`fade.ts` `fadeStart`: one below the highest rung last reached), climbs on time-outs (`LADDER_WAIT_MS`: 8 s at rung 1,
10 s at rungs 2 and 3), ends on uptake, and refuses starts by budget (`ENGINE_BUDGET`: 6 per page visit, 20 s quiet
between episodes, nothing above rung 2 while a run is in progress). G12's moment 1 is exactly that: a recorded pick
(`ladder:graph-tab` for ST-W-001) started a rung-1 notice and the student's opening of the graph was stamped `cued`
with its support seq. A flood ladder could take its target from a menu pick in the same way, with no policy.

**What the ladder needs, from the policy and from a pick** (`engine/ladder/index.ts` `start` and `StartOptions`):
a pick supplies the target (`checkPick` already maps a `ladder:<target>` move to an intent on that target), the
intent name and a starting rung, and `source: "model"`. The ladder itself supplies fade, the climb, uptake, the stamp
and the budget. Only the policy supplies, today: WHEN to start (the engine's evaluation loop), `ceiling` (a proposal
gets the default 7), `ask`/`tell` words for rungs 6 and 7, `decisionKey`, `continues` (a telling that continues an
unanswered question, amendments 48 and 53), `holdBack` and `elicit`, and sending Hazbot home after an episode that
moved it (amendment 40, done in `engine/index.ts`, not in the ladder).

**Which rungs are wordless** (`packages/contracts/src/engine.ts` `LADDER_RUNGS`): 0 wait (shows nothing), 1 glance,
2 indicate, 3 emphasise, 4 reveal, 5 focus are wordless; 6 ask and 7 tell need words the caller supplies (the ladder
never invents wording, `targets.ts`). On flood: rungs 1 to 3 can be realised on any affordance with an anchor
(`lookAt`; `pointAt`; `pulse`, which flood's tours already use). Rungs 4 and 5 cannot: wildfire's rung 4 opens the
graph and rung 5 highlights a line (`graphControl`, `highlight`), which flood does not have (`adapter.test.ts` line
113), and opening a flood tab would be pressing a simulation control. Rungs 6 and 7 need new words, so owner review,
i.e. step 6. (The one worded rung that needs no new words is rung 6 on an idea target, the approved statement on the
card, which step 2 already gives.)

**What would be needed (two units, wordless rungs only):**
- **L1, generalise the ladder with no wildfire change.** `createLadder` takes an optional target table (default
  `LADDER_TARGETS`) and an optional run lifecycle (default wildfire's `createRunTracker`). Today both are hard-wired:
  `LADDER_TARGET_IDS`/`LADDER_TARGETS` key the memory, `assist`, and `state().targets`; and the ladder's run tracker
  is wildfire's, which on flood would treat a Start after a natural end as a run in progress that never ends (flood's
  lifecycle does not), capping every episode at rung 2 and refusing starts above it until a Restart.
  **Done when:** `engine/ladder/ladder.test.ts`, `targets.test.ts`, `idea-target.test.ts`, every `engine/*.test.ts`
  pass UNEDITED; fixtures diff empty; replay sha1 and both schema sha1s unchanged.
- **L2, flood ladder targets and a flood host.** `FLOOD_LADDER_TARGETS` for the nine flood affordances that have an
  anchor and an observable use in the approved table (`affordances-flood.json`): `rain-amount` (`rain-intensity`),
  `storm-length` (`rain-duration`), `starting-water-level`, `levees` (`levees-button`), `graph` (`graph-tab`),
  `gauge1`..`gauge3` (`gauge-N-tab`), `maps` (`maps-tab`), `time-slider`; rung 1 `lookAt`, rung 2 `pointAt` (from where
  Hazbot stands, as the G14 tours do, so the bar-control placement issue of plan 012 FP does not arise and no
  go-home is needed), rung 3 `pulse`; rungs 4 to 7 null. Uptake = the table's `use` rule as a per-entry test, student
  only (`RainIntensityUpdated`, `StormDurationUpdated`, `StartingWaterLevelUpdated`, `LeveeAdded`; a student
  `SidePanelTabChanged` to `graph` / `gaugeN`; `MapLayerChanged`; `TimeSliderChanged`). `time-period` and `map`
  are left out (no anchor; not observable). Contracts: a separate `FLOOD_LADDER_TARGET_IDS` (not added to
  `ENGINE_TARGET_IDS`, which wildfire's snapshot schema enumerates); `SupportEntry.target` widened again (type only).
  Moves table: `ladder:flood-<affordance>` entries, `where` flood, `channels: ["proposal"]` (no `rule`: there is no
  policy). The flood external routes those picks to `ladder.start(intent, { fade: true, ceiling: 3, source: "model" })`
  and binds the flood ladder's `assist` to the record ONLY when the chooser is mounted. **Done when:** unit tests on
  `flood-chooser-a2p1.jsonl`-style records under a fake clock: a rung-1 start climbs 1 -> 2 -> 3 and ends `timed-out`
  with one `uptake` per `support`; a student `StormDurationUpdated` during rung 2 ends it `taken` and is stamped `cued`
  with the rung-2 support's seq; the next episode on that target starts at rung 1 (fade from 2); a seventh start on
  the page visit is refused `budget`; during an open run a rung-3 start is refused `run-in-progress` and a rung-1
  start is accepted; on `runs-start-after-end.jsonl` the re-watch Start leaves no run in progress. One e2e on a2p1:
  `setting-changed` -> pick `ladder:flood-storm-length` at rung 1 -> the student changes Storm Duration within 8 s ->
  `uptake taken` and the event stamped `cued`. Three counted passes.

**What it could NOT do without a policy:** start an episode on its own (a recorded file starts it at a fixed
trigger, whether or not the student needs it); choose the target (the pick does); decide that help is warranted or
that it should stop short of the budget; sequence intents (a question, then a telling); hold back on purpose; ask or
tell in words. It would be the mechanism of graded help, driven by a script, not responsive pedagogy.

**What it would add over step 2:** escalation and fade per target, the budget and quiet interval on flood, and,
most usefully, uptake detection: a student's act after the help would be stamped `cued` with the support that
preceded it, so flood evidence could tell helped from unaided. Step 2's pointing leaves the student's act `unaided`.

**Recommendation.** Worth doing after the gate, as its own short plan or an amendment of this one, in the order L1
then L2, wordless rungs 1 to 3 only, with no step 4 and no step 6. Do not bundle it into steps 1 and 2: the gate
should show the owner a chooser that only points and poses before graded help is added.

**Main risk.** L1 changes `engine/ladder/index.ts`, the most heavily pinned wildfire module (`ladder.test.ts` alone is
1,059 lines; the replay output depends on it). A generalisation that shifts any wildfire behaviour is caught by those
tests but would stall the work. A second risk is in the record: with the flag on, `cued` stamps start to appear in
flood evidence, which plan 012's claims fold and anything in plan 010's reporting that reads assistance will then see;
nothing reads them today without the flag, but the owner should know before turning it on for students.

**Owner decisions step 3 would need:** whether rung 2 on flood points from where Hazbot stands (recommended) or walks
to the control (the FP placement: hand 58 to 106 px above it); approval of the new `ladder:flood-*` rows in the moves
table (the G9 table the owner reviewed); whether the recorded file may start episodes during a run (rungs 1 and 2 are
allowed during a run on wildfire).

## Standing rules (carried from plans 004, 010, 011, 012)

- Hazbot and the family never operate a simulation; no action of tier `operate` is dispatched; nothing presses,
  drags or sets anything in the flood simulation, and no tab is opened to make anything possible.
- No push, no remote, no deployment, no model API, no spending, no network from the page.
- Nothing is posed or nudged by a hand-written rule in this plan: the chooser picks from the menu at a file's
  triggers; there is no flood policy.
- Generated stores change only through `docs/pedagogy/store/authored/` and their generators, never by hand.
- Owner-approved wording is never altered; no new student-facing words (the card shows the approved table's words;
  pointing is wordless).
- The owner's filled review sheets (`docs/pedagogy/review/answers-*`) are never regenerated or edited.
- Each unit writes `docs/completion/014-<unit>.md` with a "Not verified" section; `git add` is path-scoped (never
  `git add -A` or `.`); commits only on the plan's branch, never on `main`.
- One Playwright run at a time, `--workers=1` (owner ruling 7: load at most 20).

## Boundaries — do not

- Add a flood engine, policy, ladder, or any rule that decides when or which (step 3 is not approved; steps 4 to 6
  are not in scope).
- Change wildfire's behaviour, its recorded files or their pinned list, `PROPOSAL_TRIGGERS`, `triggerOf`,
  `IDEA_TARGET_IDS`, `ENGINE_TARGET_IDS`, or either snapshot schema.
- Change any existing fixture under `fixtures/wildfire-model`, `fixtures/flooding-model`, or any existing
  `fixtures/claims-map` file (new files only).
- Add a `predicates` or `engine` member to the flood adapter; add a script language line.
- Add an action to the vocabulary, a hold, a cover, or a rejection code (use the existing `PROPOSAL_REJECTIONS`).
- Remove or change `MOVES_NOT_BUILT` `flood-posing-rule`.
- Put words in a flood proposal or in any entry the flood external writes.
- Copy student data in; call a model; spend money.

## Bail-outs — bail out and report, do not decide

- An existing test or spec passes only with a changed expected value, other than the enumeration edits M1 allows.
- The write-mode fixtures diff is non-empty, the replay sha1 differs from the recorded baseline, or either snapshot
  schema sha1 changes.
- A T1 count differs from the literal table (report both values and the fixture lines; the owner or orchestrator
  decides which definition holds).
- On `flood-chooser-a2p1.jsonl`, ST-F-005 or ST-F-008 is not within reach at the moment its pick fires, or a demo
  file's pick fails `checkPick` (choosing another claim is a product decision).
- Posing on flood needs a new string on the card, a change to `floodPoseProblem`'s rules, or a change to the card's
  reviewed strings.
- A pick can be carried out only with a rule of ours deciding when (for example a fallback trigger or a timer).
- Any carried action would be of tier `gate` or `operate`, or would press a simulation control.
- The flood e2e cannot pass three counted runs for a reason outside this plan's code (load timing, the simulation):
  report the runs; do not lengthen waits beyond `flood-statement.spec.ts`'s `LOAD_MS` and `RUN_MS` without saying so.
- Any spending, or any need for a model.

An honest failure is a completion note that says what was tried and what happened, and it does not block a later
unit that does not depend on it.

## Rejected options (with reasons)

- Branch inside wildfire's `propose.ts` (D-A option 1): risk to wildfire's most pinned module.
- Flood scripts with predicates (D-A option 3): adapter pin, no live menu check, cannot pose, not the proposal gate.
- An `engine` member on flood (D-A option 4): rejected already in plan 011.
- Adding flood trigger names to `PROPOSAL_TRIGGERS`: a wildfire file could then name triggers that never fire there,
  and the parser's message pinned in `recorded.test.ts` would change.
- Bundling flood files in wildfire's `library.ts`: changes the pinned bundled list in `recorded.test.ts`.
- Turning the proposal channel on for flood by default: changes every pinned flood menu and the assertion in
  `flood-facts-claims.test.ts`.
- Posing on flood without a `support` entry (answers keep `supportSeq: null`): rejected as the default because the
  record could then not tell a chooser's posing from the debug handle's; kept as an owner option (decision O2).
- `page-entered` and `levee-removed` triggers (D-B).
- Flood proposals without a `pick` (as wildfire allows): rejected; on flood every act must be checked against the
  menu, which is the point of step 2.

## Owner's answers, 2026-12-04 (recorded by the orchestrator, Claude Fable 5.2)

The orchestrator put O1 to O6 to the owner in this form: (1) approve steps 1 and 2 as described; (2) should a flood
posing be recorded as help, with a support entry and an uptake entry, the plan recommends yes; (3) the trigger list:
should opening the Maps tab count as "tab shown", and should "levee removed" be added; (4) one row of the moves table
changes, "pose a flood card" gains the proposal channel; (5) no budget on flood proposals in this plan; (6) the three
demo pages a2p1, a4p5 and a3p4. It also proposed running plan 014 before plan 013 (both change the flood menu and its
pinned fixtures), both after `main` holds the merge of 2026-12-04. The owner's answer, verbatim: "yes to your
recommendations on 014 above, and yes to running 014 first."

So O1 yes; O2 yes (a `support` and an `uptake`); O4 approved; O5 accepted; O6 a2p1, a4p5, a3p4. O3: the question was
put without a recommendation of the orchestrator's own, so the answer is read (the orchestrator's reading, not the
owner's words) as this plan's recommendation: the list as written, `maps` counts as a tab shown, `levee-removed` is
not added. If that reading is wrong it is a one-line change in unit T1. O7 (step 3) was not put for approval and stays
not approved. Plan 014 runs before plan 013.

## Owner decisions (each with a recommendation)

- **O1. Approve steps 1 and 2 as designed, with the flags `claims=1` and `model=recorded:<name>` on flood
  (both required; `statements=1` for the card).** Recommended: yes.
- **O2. A chooser's flood posing writes one `support` (rung 6, source `model`) and one `uptake`, so the answer carries
  that `supportSeq`.** Recommended: yes. Alternative: no `support`; the answer keeps `supportSeq: null` as with the
  debug handle.
- **O3. The trigger list** (D-B: `run-started`, `run-ended`, `setting-changed`, `graph-shown`, `tab-shown`,
  `map-layer-shown`, `levee-added`, `thinking-saved`). Recommended: as listed; say if `maps` should not count as a tab
  shown, or if `levee-removed` should be added.
- **O4. The moves table you reviewed (G9) changes in one row:** `pose:flood-card` gains the `proposal` channel, and the
  "no proposal path on flood" limits are rewritten. Recommended: approve.
- **O5. No budget on flood proposals in this plan** (each file item fires once per page visit; wildfire's
  actions-form proposals bypass the budget too). Recommended: accept; a budget comes with step 3 or 4.
- **O6. The three demo pages and picks for the gate** (a2p1, a4p5, a3p4, R1). Recommended: approve or name others.
- **O7. After the gate: step 3 as L1 and L2** (wordless rungs 1 to 3), recommended as a separate short plan.

## Open questions (not blocking)

- Whether Hazbot should go home on its own after a chooser's pointing (nothing sends it home today outside a ladder
  episode; the a2p1 file sends it home at `run-started`).
- Whether a real model, once K4's terms arrive, should be bounded on flood by the same budget as wildfire.

## Risks

- **Slow flood specs.** Each counted E1 run is about 15 to 20 minutes; three counted runs plus the owed specs take
  most of a working session on a loaded machine.
- **The base branch is moving** (another agent was committing on `claims-map` while this was drafted; the opinion-answer
  ruling 19 was uncommitted in the worktree). Re-read baselines at the start, and re-check the plan's file names
  against the base.
- **Synthetic fixture.** `flood-chooser-a2p1.jsonl` is written by hand; the e2e is the check that the live record
  agrees with it.
- **Plan 013 (flood-map pointing) touches the same files.** Its draft (scratchpad
  `plan-013-flood-map-pointing-DRAFT.md`, not yet placed) names `packages/contracts/src/claims/claim-moves.ts`,
  `claim-affordances.ts`, `apps/activity/src/claims/pick.ts` and the flood adapter's vocabulary. If it gives the flood
  `map` affordance targets, flood menus and pinned claims fixtures change under it, and this plan's literal menus
  (M1) would have to be re-pinned. The orchestrator orders the two plans; whichever runs second re-reads the other's
  completion notes first and treats any changed pinned value from the first as its baseline.

## Not verified / assumptions

**Read in code** (at `claims-map` `c2e73c3`, committed content; `docs/completion/OWNER-RULINGS-2026-12-04.md` and
`MERGE-005-012.md` as committed): everything in "Current state" and the file, symbol and line references in the
design; the step-3 facts about `ladder/index.ts`, `targets.ts`, `assist.ts`, `budget.ts`, `fade.ts`, `episode.ts`,
`LADDER_RUNGS`, `ENGINE_BUDGET`, `LADDER_WAIT_MS`, and `engine/index.ts` `startIntent` (`fade: true`, no ceiling).

**Inferred, not checked:**
- The T1 counts were computed with a Python copy of the lifecycle and D-B's rules, not by the TypeScript code.
- That the simulation logs `SidePanelTabChanged` only on a change, and logs no `RainIntensityUpdated` at load (inferred
  from `flood-runs.spec.ts` line 70, which expects exactly one after one slide).
- That ST-F-005 and ST-F-008 are within reach after one natural heavy-rain run on A2P1 (inferred from the reach rule:
  a produced piece needs runs that could show the claim; not computed). M1 (c) checks it.
- That ST-F-019's pick on A2P1 is refused at `checkPick` (likely `pick-not-within-reach` or `pick-not-available`); X1
  pins the actual code.
- That `claims/moves.test.ts` does not pin `pose:flood-card`'s channels (not read).
- What `createStatementCard(...).pose` does when a card is already shown (not read), and whether Hazbot holds a
  `pointAt` until sent home (`docs/completion/point-hold.md` not read).
- That the inspector's Record tab renders a flood `support` entry without error (its model handles `support`,
  `features/inspector/model.ts` lines 90, 125, 241, 442; not run on a flood record).
- That plan 013 (flood-map pointing) does not touch these files; it was not on disk in any checkout looked at, and 014
  was the next free number in `docs/plans/` on `claims-map` and in the main checkout.
- The exact action JSON for `goHome`, `lookAt`, `pointAt` (`packages/contracts/src/actions.ts` was read only for
  `GoHomeAction { type: "goHome" }`).
- The current snapshot schema sha1s and the current replay sha1 (read them from the newest note; see "Base and
  baselines").
