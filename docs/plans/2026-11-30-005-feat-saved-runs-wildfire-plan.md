---
title: "feat: saved runs on wildfire — save, browse, attach as evidence, replay exactly"
type: feat
status: active
date: 2026-11-30
origin: docs/brainstorms/2026-11-30-saved-runs-requirements.md
---

# feat: saved runs on wildfire — save, browse, attach as evidence, replay exactly

**This document governs.** A goal statement written from it
(`docs/GOAL-SAVED-RUNS-V0-V9.md`) is a pointer; where the two differ, this document wins.
It governs only units V0–V9. Plans 001–004 and their amendments stay in force, except
where "Exceptions to plan 004" below says otherwise.

**This plan has been corrected once.** Four reviewers read its first draft against the code
on 2026-11-30 and found one blocking error and several units that could not run as written.
The corrections, with their evidence, are in "Corrections from review"; the owner's five
decisions are amendments 72–76. Nothing in this plan has been executed. Anything marked
"not verified" is exactly that.

**Milestone M4a (slice 1), in one sentence:** on the wildfire page with `engine=causal`, a
student saves a run or a paused moment, finds it later on a saved-runs shelf as a card,
attaches one or more saved items to their idea as supporting it or going against it, and
the record and the derived facts say so — on the wildfire build as plan 004 leaves it, with
no new upstream patch unless V0 shows the picture needs one.

**Milestone M4b (slice 2), in one sentence:** a saved run or moment replays in a viewer
over the page from its seeds, its recorded tick steps and its recorded inputs, reaches the
same model state as the original on the same browser, and never appears in the record as a
new run.

M4a is proven and merged before any unit of M4b starts. If replay cannot be made exact,
M4a stands. Slices 3 (flood) and 4 (Connected Bio) of the requirements are not in this plan.

## Start-of-work assessment (2026-12-02, the orchestrator; part B answered by the owner the same day)

**Why this section exists.** This plan was written on 2026-11-30 and no unit has started. Since then
plan 007 (statements and idea state), plan 008 (family actions), plan 009 (a recorded source choosing
statements; the student's "Next page" control and the `nextPage` action) and plan 010 (the reporting
layer, on branch `reporting`) changed the code under it. On 2026-12-02 the owner said: "Yes, start
plan 005 after 009 closes. We want all: V0-V9. Okay to put into a worktree and merge later as usual.
And start-of-work assessment is a good approach, agreed." The facts below were gathered read-only
from branch `mvp` at `a1a8cac` on 2026-12-02. **Where this section differs from the text below it,
this section wins.** Nothing in this plan starts until plan 009 is closed and part B is answered.

### A. Corrections of fact (made by the orchestrator)

1. **Where the work happens.** Not on `main` (the goal statement `docs/GOAL-SAVED-RUNS-V0-V9.md` says
   `main`; that is superseded). A new worktree and branch created from `mvp` once plan 009 closes;
   its name and base commit are written here at that time. A new goal statement replaces the old one.
   **Written 2026-12-02:** worktree `~/.hazbot-worktrees/saved-runs`, branch `saved-runs`, from `mvp` at
   `8fc9d72` (plan 009 complete, `main` merged in at `f356453`). Baseline at that commit: Vitest
   contracts 45, stage 336, sim-host 109, activity 1523 passed with 2 skipped; `npm run test:scripts`
   47 (`docs/completion/009-CLOSE.md`). These replace the counts in item 2. The goal statement
   `docs/GOAL-SAVED-RUNS-V0-V9.md` was rewritten the same day.
2. **Baseline counts** are those in plan 009's last completion note at that time, not plan 004's
   `b6df0f4`. At `docs/completion/009-M4.md`: Vitest contracts 45, stage 336, sim-host 109, activity
   1447 passed with 2 skipped; `npm run test:scripts` 47.
3. **Gates.** Gate A's script command is `npm run test:scripts` (plan 007 amendment 6), and
   `node scripts/pedagogy-check.mjs` exits 0. Gate B is the twelve specs of plan 007 amendment 3 (`m1`
   is run and recorded only, plan 004 amendment 96), plus `statement`, `inspector-ideas` and
   `page-change`. Counted runs follow plan 007 amendments 4, 8 and 17. Plan 007 amendment 21
   (`geometry`: one clean pass counts) was ruled for plan 007 only; the orchestrator applies it here
   too unless the owner objects. Gate C's write command includes
   `src/evidence/statement-fixture.test.ts`.
4. **The pinned test that V1 and V8 trip** is `packages/contracts/src/engine.test.ts` (the test that
   pins `EVIDENCE_KINDS` at sixteen, with `statement` last), not `contracts.test.ts`. There are 16
   kinds now; this plan adds `saved`, `unsaved`, `attachment` (V1) and `replay` (V8). See B1.
   `sourceOf` in `apps/activity/src/features/inspector/model.ts` is an exhaustive switch and must
   gain each new kind. Runtime validators live in `apps/activity/src/evidence/`, never in contracts.
5. **"The idea"** in this plan is the thinking box's `think` box ("Right now, I think … because …").
   It is not plan 007's idea state (`LearnerState.ideas`, one node per approved statement). The two
   are separate mechanisms with separate words (`supports`/`against` here; `supports`/`refutes`
   there). An attachment never becomes an `ideas` item (amendment 73 stands; see B6).
6. **V3 changes more of `thinking.spec.ts` than "the slot's interaction"**: the combobox "The run that
   shows it" (test id `thinking-evidence-run`) and the count of enabled controls in the region.
   Those edits are within V3's exception.
7. **V4's fixture.** Fixtures are listed by name in `FIXTURE_NAMES`
   (`fixtures/wildfire-model/engine/generate.ts`). V4 says in its note whether
   `saved-and-attached` is registered there (and so joins gate C) or has its own test.
8. **Amendment 75's file list is incomplete.** Waits and timeouts are also computed in
   `engine/external/recorded.ts`, `engine/replay/simulate.ts`, `features/engine.ts`,
   `features/actions.ts`, `features/ring.ts`, `engine/ladder/episode.ts`, `actions/holds.ts`, and the
   statement ask wait (30 s, `docs/completion/T6.md`). V8 checks each and says which exclude the
   viewer interval.
9. **The page change (plan 009 M4, M5).** The control and the `nextPage` action keep the same iframe
   element and set its `src`; the record continues with one `rung` entry; `hello` arrives twice per
   load. Consequences for this plan, each to be covered by a test in the unit named:
   - V0 adds a capture scenario after a page change.
   - V1: a handshake after a completed run is "idle" (K5) but run ids and ordinals are record-wide and
     continue; the end-count pairing of K8 must not attach the new document's first state to the
     previous run; registration must be idempotent under two `hello` messages.
   - V2: an item's page is the page its run happened on, not the page showing when it is saved.
   - V8: `nextPage`, by button or by action, is refused while the replay viewer is open (a new
     refusal reason `replay-open`), so no `rung` entry can fall inside a replay interval. This is the
     orchestrator's reading; it follows amendment 75 ("everything else waits").
10. **Reporting (plan 010).** The wildfire extractor derives runs from `student-event` entries only,
    so a replay (which writes none) is not read as a run; V8's test "the run count is unchanged" is
    extended to assert it through the extractor once the branches meet. V3 removes the slot that the
    descriptor `cited-a-run-in-the-thinking-box` reads, so that descriptor stops firing for new
    records. See B4.
11. **`patches/README.md`** says no fourth patch is planned; V6 corrects that sentence when 0004 lands.
12. **`packages/sim-host` is changed by this plan** (V1, V2, V7). That is in the plan's file lists and
    is restated here because other plans forbid it.

### B. Decisions that are the owner's (asked 2026-12-02; answers are written here when given)

- **B1. Leave to edit the pinned `EVIDENCE_KINDS` test** for the four new kinds, as plan 007
  amendment 9 gave for its two. Without it V1 bails out.
- **B2. Does the statement card cite only saved runs?** Today it lists every completed run. This plan
  makes the thinking box cite only saved items. Either the card follows (plan 007's card and tests
  change) or the two differ.
- **B3. Is a replay inside the rule "our code never operates a simulation"?** A replay is pressed by
  the student, runs in a second frame, is not wired to the record, and is stepped by our page through
  a hook this plan patches into the simulation. The live simulation is never driven.
- **B4. Reporting.** After V3 the thinking box's run citation is an `attachment` entry. Should plan
  010 read attachments (a new descriptor replacing `cited-a-run-in-the-thinking-box` for new
  records), and should saves or replays count as evidence of anything?
- **B5. The save window after a page change.** Amendment 74 lets a finished run be saved "until the
  next run starts". Pressing "Next page" reloads the simulation. Does the window close at the page
  change, or must the run stay saveable from the next page?

**The owner's answers (2026-12-02), verbatim:** "1) yes; 2) leave for now; 3) replay is okay; 4) go
with your recommendation -- we'll work out what replays count for as we proceed later; 5) window
closes at page change." The numbers are B1 to B5 as asked. What they settle:

- **B1: yes.** V1 and V8 may edit the pinned `EVIDENCE_KINDS` test in
  `packages/contracts/src/engine.test.ts` to add `saved`, `unsaved`, `attachment` and `replay`, and
  nothing else in it.
- **B2: the statement card is left as it is for now.** It keeps listing every completed run, saved or
  not; `runChoices` keeps serving it unchanged. The thinking box alone moves to saved items. The two
  differ on purpose until the owner revisits it.
- **B3: replay is within the rule.** A student-pressed replay in a second frame, not wired to the
  record, stepped through the patched hook, is allowed. The live simulation is still never driven.
- **B4: the orchestrator's recommendation is taken.** Plan 010 gets a unit that reads `attachment`
  entries as the replacement for `cited-a-run-in-the-thinking-box` on new records (to be written into
  plan 010 on branch `reporting`; it cannot start before V3 exists). What saves and replays count for
  is not decided: "we'll work out what replays count for as we proceed later". Until then no
  descriptor reads `saved`, `unsaved` or `replay`.
- **B5: the save window closes at the page change.** Amendment 74 becomes: a finished run can be
  saved until the next run starts or the page changes, whichever is first. The page control's status
  line says so when an unsaved finished run exists (wording to the owner's review); the change is not
  blocked.

With these answers this section is no longer a draft. Readings the orchestrator makes unless the owner overrules:
- **B6.** Attachments still feed neither the engine nor plan 007's idea state (amendment 73, "for now").
- **B7.** The feature appears only with `engine=causal`, like the statement card and the page control.
- **B8.** The requirements' assumed items R5, R7, R12, R16 and R18 stand. Nothing here reaches
  students (no deployment), so "M4a before M4b to students" does not arise yet.

## Start here

Paths are relative to `/Users/chaddorsey/Dropbox/dev/hazbot` (branch `main`, no remote).
Read in order:

1. `docs/brainstorms/2026-11-30-saved-runs-requirements.md` — what is built and why. Its
   requirement ids are cited as "R n". It has been amended by the decisions below; where it
   and this plan differ, this plan wins.
2. `docs/plans/2026-11-20-003-feat-pedagogical-engine-plan.md`, amendments 58–67. 63, 64
   and 67 rule this work's mechanics; 62 governs patches; 59 explains why fixed time
   windows fail here.
3. `docs/plans/2026-11-30-004-feat-sim-adapter-and-flood-plan.md` — "Start here", its key
   decisions (cited here as "004-K n"), the gate definitions, the worktree rules.
4. This plan. Its own key decisions are cited as "K n".
5. `docs/research/saved-runs/history-systems-and-capabilities.md`, §2.1 and Part 3. Cited
   as "RESEARCH §n".
6. `docs/HANDOFF-2026-11-29.md` §6, §7, §10, §11.
7. `apps/activity/src/features/thinking.ts` (header comment and `planSave`),
   `apps/activity/src/engine/state/process.ts`, `apps/activity/src/engine/policy/causal.ts`
   rows 5 and 7. These show why attachments are not thinking versions (amendment 73).

Terms. An **item** is something the student saved: a **run** or a **moment** (the
requirements' "point within a run"). **Content** is what is stored beside an item's entry:
picture, state, and in slice 2 the replay record. An item is **reproducible** or **not
reproducible: reason**. A replay's result is **exact**, **differs**, or **not checked on
this browser**. The **digest** is defined once, in K11.

Progress is read from the unit checkboxes, each unit's named tests, and
`docs/completion/V<n>.md`. A box is ticked only after the orchestrator has run that unit's
tests itself.

## Owner decisions (Chad Dorsey, in session, 2026-11-30)

Numbered as amendments, continuing the sequence (plan 004 used 68–71). Later amendments to
this plan start at **78**.

72. **Saved items replace the thinking box's run slot, and the slot takes several.** The
    box has a slot, "the run that shows it", citing any completed run with no saving and no
    stance. The owner: "replace it -- students should be able to save runs they think are
    interesting into a storage location they can browse and access at a later point. At
    some point later, they will want to identify one or more runs to associate with a given
    thinking box idea, at which point they should be able to call up the list of saved runs
    and select one or more to attach to the chosen thinking box idea." Consequence,
    accepted: a run must be saved before it can be cited.
73. **Attaching has no effect on the engine for now.** Attachments are recorded as their
    own entries tied to the idea, not as a new version of the thinking box. Reason and
    evidence: any new version of the box is treated as a revision
    (`engine/state/process.ts`, "claim-revised-after-run"); policy row 7 then affirms "you
    came back to your idea" and holds the page back, and row 5 stops asking
    (`engine/policy/causal.ts`). Storing attachments in the version, as the first draft
    did, would make all of that fire on an attach, against R21. Rejected: letting attaching
    count as returning to the idea (possibly right, but untested behaviour, to be decided
    deliberately in a later plan).
74. **A finished run can be saved until the next run starts.** This replaces R3's "until
    Restart or a setup change". Reason: Hazbot's own prompts send the student to the Setup
    button after a run, and Setup is reachable only after Restart
    (`upstream/wildfire-model/src/models/simulation.ts`, `setupEnabled`), so the stricter
    rule would discard the run a student was following guidance about. Rejected: until
    Restart; any time in the session (close to the "keep all" option the owner turned down).
75. **While the replay viewer is open, everything else waits.** Replay opens only when the
    live run is not running. While it is open, the engine neither starts nor advances a
    prompt, and the time does not count toward any wait. Reasons: the replay frame shares
    the page's main thread, so a seek can stall a live run and change how it cuts time into
    steps, which plan 003 amendment 67 says changes the burn; and a question could
    otherwise lapse, and Hazbot escalate, beneath the viewer, recorded as help the student
    never saw. This is a deliberate, small engine change: it reacts to the viewer being
    open, not to what is replayed. Rejected: a viewer beside the page with nothing paused
    (no layout room; seeks still stall); blocking only the live run (questions still lapse).
76. **When the wording of an idea changes and it has attachments, the box asks.** Keep
    them with the changed idea, or leave them with the earlier wording. This replaces the
    assumed R17. Reason: the box saves when focus leaves it, so the assumed rule would
    silently detach everything on a typo fix. Rejected: always detach; always keep, marked.

## Problem frame

See the origin document. In brief: saving is the student's choice that a run matters, and
attaching is their statement of how it bears on their idea. Every run is already in the
evidence record. Wildfire sends each run's end state to our page when the run first ends;
the host keeps only the most recent one, in memory, and nothing records it
(`packages/sim-host/src/lara/host.ts`, `state`). What does not exist: a way to save, a
place to browse, a picture, a stance, and any way to make a wildfire run happen again the
same way.

## Requirements trace

| Requirements | Units |
|---|---|
| R1, R2, R4–R6; R3 as amended by 74; R22 | V1, V2 |
| R7–R10; R26 (state kept where available); R27, R28 | V1, V2 |
| R15, R15a, R16, R18; R17 as amended by 76; amendments 72, 73 | V1, V3 |
| R19, R20, R21 | V1, V4 |
| R11–R14; amendment 75; R24 (wildfire) | V6, V7, V8 |
| Origin success criteria 1, 2, 3, 4 (cards), 6 | V5 |
| Origin success criteria 4 (replay), 5 | V9 |
| R23, R25, slices 3–4 | not in this plan |

Plan 004's "What plan 005 must add", item by item:

| Plan 004 said plan 005 must add | Here |
|---|---|
| Paused and resumed transitions | K5, V1 |
| A member for capturing a simulation's state | K8: a bridge hook for wildfire, read through the wildfire adapter; declared as an optional adapter member `runCapture` in V1 |
| A stable run identity | K2, V1 |
| Simulation time on flood's mid-run levee events | Not here: slice 3 |
| Exposure of Connected Bio's stores | Not here: slice 4 |
| A thinking box for flood | Not here: slice 3, after the brainstorm plan 004 amendment 69 calls for |

## Scope boundaries

- Wildfire only.
- Mounted only with `engine=causal`, like the thinking box. Without it the page is as today.
- Nothing reacts to a save or an attachment (R6, R21, amendment 73): no policy row, prompt,
  elicitation, ladder target or Hazbot behaviour reads one, and the external snapshot does
  not carry them. The one engine behaviour added is the pause of amendment 75.
- Saving is the student's act on our page and does not go through the dispatcher, as a
  thinking-box save does not. No new action type.
- No restore into the live simulation (R10). No comparison view, annotation or caption.
- No restore of an exported record into a live profile: the inspector's Load stays the
  read-only view it is today.
- No support for the page open in two tabs at once; stated, not solved.
- No notebook, storyboard, teacher view or sharing. No fixed model timestep. No new text
  field.
- Not changed: `packages/stage/`, `assets/hazbot/`, `docs/design/family/`, `tools/e2e/`.

## Sequencing against plan 004

| Units here | Must be ticked in plan 004 |
|---|---|
| V0 | S2 |
| V1–V9 | S10 (milestone M3a) |

The origin document says slice 1 "does not wait for the adapter". That is superseded: both
plans edit the run code, the record, the thinking box, the inspector and contracts, and
running them interleaved produced conflicts in review that sequencing removes. V1–V9 may
run alongside plan 004's S11, S12 and S13. The one shared contract file is
`packages/contracts/src/sim.ts`: the members this plan adds are optional, so an adapter
written without them still type-checks. End-to-end runs across both plans stay one
worktree at a time.

### Exceptions to plan 004

Plan 004's 004-K1 says that under `apps/activity/src/engine/` and in contracts `engine.ts`
only import lines may change, and its gate B allows a spec to change only in paths. This
plan, written after it, makes these exceptions and no others. They are recorded in plan
004 as amendment 77 so that plan 004 read alone still tells the truth.

| Exception | Unit | Why |
|---|---|---|
| A new file `apps/activity/src/engine/facts/saved.ts` and its test | V4 | A new pure fold beside the others. No existing engine file's behaviour changes |
| A type-only widening of the assist hook's subject in `apps/activity/src/engine/ladder/ports.ts` | V1 | So the new entries pass through the same stamping hook; they come out unaided |
| `apps/activity/src/engine/index.ts` and the wait computations in `engine/policy/causal.ts` and `engine/ladder/` exclude intervals when the replay viewer is open | V8 | Amendment 75 |
| `apps/activity/e2e/thinking.spec.ts`: the slot's interaction | V3 | Amendment 72 |

No existing engine fixture's bytes change and `schema.json` does not change, so plan 004's
gate C holds unmodified through this plan. The `Facts` type is not changed.

## Key technical decisions

- **K1. An item is entries in the record plus content beside it.** The entries say who
  saved what, when, on which page. The content is held in the browser's IndexedDB, keyed by
  item id and piece name (`picture`, `state`, `replay`), and namespaced per simulation as
  the evidence store is (004-K8). Reason: content is from tens to hundreds of kilobytes per
  item, and the evidence store writes one `localStorage` key per entry and falls back to
  memory silently when a write fails (`apps/activity/src/evidence/store.ts`). Nothing
  persistent is stored for a run the student did not save. No hashing: each save is unique
  and no requirement asks for tamper detection. Rejected: content in `localStorage` (a few
  dozen saves would exhaust the quota the record shares); recording every run's end state.
- **K2. Identity.** A run item's id is the session id and the run's start sequence number.
  A moment's id adds the sequence number of the `SimulationStopped` entry that began the
  pause. Both exist in the record in both slices; slice 2 adds the tick count as content,
  not as identity (R22).
- **K3. New entry kinds, additive.** `saved`, `unsaved`, `attachment` (K4), `replay` (V8
  adds it, so a failed M4b leaves no unused kind). Student-authored ones carry the
  assistance stamp through the existing hook; since no ladder target shows a save or an
  attachment, the stamp is unaided (R19, R21).
- **K4. An attachment is its own entry, tied to a wording of the idea** (amendments 73,
  76). An `attachment` entry has an operation (attach, detach, keep), the item id, a
  stance (`supports` or `against`), and the sequence number of the thinking version whose
  wording it is attached to. The attachments of the current idea are a fold: those tied to
  the latest wording, minus detaches. A version made by "I still think this" has the same
  wording and inherits. A stance change is a detach and an attach. When the student
  changes the wording and the idea has attachments, the box asks before saving: keep
  (a `keep` entry ties each to the new wording, student-authored) or leave them with the
  earlier wording (nothing is appended; they remain visible as belonging to it). The
  thinking box's own entries, versions and `evidence` field are untouched. The old run
  slot is removed from the interface; a version that already cites a run by ordinal keeps
  that reference in every later version until the student removes it, so opening and
  leaving the box appends nothing.
- **K5. The run's phase is a fold supplied by the wildfire adapter.** Idle, running,
  paused, ended (completed or abandoned). Both upstream sites that log `SimulationStopped`
  mean paused (the Start/Pause button and the fire-line button); a `SimulationStarted`
  while a run is open is a resume; a new handshake from the simulation (its own Reload)
  means idle. Declared as an optional adapter member.
- **K6. What can be saved, when** (amendment 74). While running, paused or ended: the
  run. While paused: also that moment. After a run ends: still the run, until the next
  `SimulationStarted`. The page takes a picture when a run ends and holds it and the end
  state in memory for that window; a page reload in the window loses the chance, and the
  control then is not offered.
- **K7. The picture is taken from our page with no patch, if V0 shows it can be.** The
  canvas is same-origin. WebGL clears its buffer after presenting, so the capture must
  happen in the same frame as a draw; V0 tries that from a frame callback registered in the
  iframe's window, re-registered on every handshake because the simulation's own Reload
  replaces the document. 480 px wide, JPEG, at most 60 KB. The picture is the simulation's
  canvas only: no page overlay and nothing typed. **Not verified.** If V0 fails, V0 writes
  patch 0006 (K10).
- **K8. End state.** The simulation sends its state after its `SimulationEnded` log
  message, as a separate message. The host is changed to report each state with the count
  of end events seen, so the page pairs a state with the run whose end preceded it. A run
  saved while running gets its `state` content when it ends; if the page reloads first,
  the item has no state and its card says the run was stopped early (R4). In slice 1 a
  moment has no state content: its card's outcome and graph come from the outcome carried
  by its `SimulationStopped` entry, which is in the record.
- **K9. Exact replay: what is recorded, and where the seeds are drawn** (plan 003
  amendments 64, 67).
  - The four model sites (five draws: the wind change draws direction and speed) use a
    keyed generator: a draw depends on a seed and on what is being decided, not on call
    order. The global `Math.random` is not overridden.
  - **Two seeds.** The island seed is drawn at the top of the function that builds the
    cells (`populateCellsData`: at load, at Reload, and on every setup OK) and kept with
    the cells built from it, because overlapping builds can finish in either order. The run
    seed is drawn at the end of load and in `restart()`, so it is in the config before the
    Start handler logs `SimulationStarted`; a resume does not redraw it. A seed given in
    the URL is used as given and never redrawn; that is how a replay supplies them.
  - **Islands removed by earlier runs.** A spark placed inside an unburnt island removes
    that island, and Restart does not bring it back
    (`src/models/engine/fire-engine.ts`, the constructor; `src/models/cell.ts`, `reset`).
    So the island layout a run saw depends on earlier runs since the cells were built. The
    run's record carries which islands were inactive when it started.
  - Every tick's step, and every input in order with the count of ticks completed when it
    took effect: a helitack drop, a fire line built at a resume, the resume itself (whose
    first step is fixed at one model minute). The live loop still takes its step from real
    elapsed time.
- **K10. Patches named by this plan** (plan 003 amendment 62). Wildfire's series today is
  0001–0003.

  | Patch | What |
  |---|---|
  | `patches/wildfire-model/0004-seeded-draws.patch` | The keyed generator; `islandSeed` and `runSeed` as config keys; the four model sites; the seeds drawn where K9 says. Expected about 150 lines with its own unit test |
  | `patches/wildfire-model/0005-run-record-and-replay.patch` | `window.hazbotRun`: the current run's steps, ordered inputs, inactive islands, and a function returning the model state of K11. `window.hazbotReplay`: load a setup, seeds and a record; advance to a tick count. Nothing else: the digest and the pacing are our code. Expected several hundred lines; it may be split into a recording patch and a replay patch if that reads better as two upstream pull requests |
  | `patches/wildfire-model/0006-frame-capture.patch` | **Only if V0 fails K7.** A function on `window` that draws a frame and returns it as an image. Written by V0 |

  No other patch is authorised.
- **K11. The digest, and what "exact" means.** The digest is a SHA-256, computed by our
  page, over the model state only: model time, the burn map including survivors, burned
  cells per zone, and wind. It excludes everything a viewer cannot be expected to share:
  whether the graph is open, the vegetation key, the speed setting, the end reason, graph
  samples and annotations (the simulation takes those in render effects, not in the tick;
  `src/components/graph.tsx`), and unlocked questions. A replay is **exact** when its
  digest at the item's last tick equals the item's. Each check is recorded with the
  browser engine's family and major version. A card is labelled "this replay differs from
  the original" only when the most recent check on the **same** engine as the save
  differs; on another engine the viewer says "not checked on this browser" and records no
  mismatch.
- **K12. Reproducible or not.** An item is reproducible when it was saved with both seeds,
  a complete step list, every input placed, the inactive islands, the page's simulation
  parameters as they were, and the patch series' identity. Otherwise it records the first
  reason it is not, and Replay is not offered. Every item saved before V7 is "not
  reproducible: saved before replay existed", permanently.
- **K13. Replay runs in a second frame that is not wired to the record, and only when the
  live run is not running** (amendment 75; RESEARCH §3.4, option A). A second host on the
  second frame with no subscriber already answers the handshake and discards the log; the
  second frame gets its own test id. Re-simulation is done in slices of at most 8 ms with a
  yield between, so the page stays responsive. Seeking forward advances; seeking backward
  restarts from the first tick. A moment opens at its tick with the scrubber spanning the
  run up to it (R12). The page appends `replay` entries for opened, sought (once per
  settled seek, not per scrub movement), checked and closed.
- **K14. Export and the loaded view.** The inspector's export appends, after the entries,
  one line per content piece, each beginning with a `content` key so that it cannot be
  mistaken for an entry. The inspector's loader accepts those lines and holds them in
  memory. Its loaded view lists the saved items, their cards, their attachments and the
  derived facts (origin success criterion 3). It does not write anything into the live
  profile. A reader older than this plan is not expected to load a newer export.

## High-level technical design

> *This illustrates the intended approach and is directional guidance for review, not
> implementation specification. The implementing agent should treat it as context, not code
> to reproduce.*

```
Save (run | moment)                                   student, on our page
  ids taken at the press: session, run start seq, pause seq?            K2
  content.put(picture [, state] [, replay])           async; must succeed first    K1
  record.append(saved {item, page, pieces, reproducible | reason})
  saved only if content is durable AND the record is still persisted

shelf        = fold(record): saved minus unsaved; cards read content by id
attachments  = fold(record): attachment entries tied to the latest wording        K4
saved facts  = fold(all entries): per attachment {item, stance, wording, run?, bears?}
               items never attached                    not part of Facts; inspector only

Replay (slice 2), live run not running, engine waiting                           K13
  second frame <- page parameters as saved + seeds in URL
  hazbotReplay.load(record); advanceTo(tick) in 8 ms slices
  digest(model state) == item digest ?  -> replay {checked: exact | differs, engine}
  record gets only: replay {opened | sought | checked | closed}
```

## Implementation units

Discipline, gates A, B and C, the worktree rules, the baseline and the rule on servers are
plan 004's, with the exceptions listed above. Each unit writes `docs/completion/V<n>.md`.
Fable 5.2 orchestrates; a subagent's report is a claim. To keep end-to-end time bounded:
a unit's agent runs the specs its Verification names; the orchestrator additionally runs
`m2.spec.ts` once per wave; full gate B is required at V5, V6, V7 and V9.

### Wave 0

- [x] **V0: Can our page take the picture?** — Model: Opus 5.5

**Goal:** Settle K7 before anything is built on it.

**Requirements:** R8. **Dependencies:** plan 004 S2.

**Files:**
- Create: `apps/activity/e2e/saved-probe.spec.ts`, `docs/completion/V0.md`,
  `docs/completion/V0-shots/`
- Create only if the probe fails: `patches/wildfire-model/0006-frame-capture.patch`, and
  modify `patches/README.md`

**Approach:** A probe, not product code. On the drought page, capture the canvas before
Start, paused mid-run, and after the run ends; then again after the simulation's own
Reload; then again while the main thread is kept busy for two seconds at a time. An image
is blank when fewer than 1% of its pixels differ from its first pixel.

**Test scenarios:**
- Happy path: the three captures are non-blank and at most 60 KB each as 480 px JPEGs.
- Edge case: after the simulation's Reload, a capture is non-blank (the callback was
  re-registered).
- Edge case: ten captures under induced main-thread load; the count that are blank is
  recorded.
- Edge case: a capture taken outside a frame callback, recorded for comparison.

**Verification:** `docs/completion/V0.md` states "capture works without a patch" (all
captures in the first three scenarios non-blank), or gives the evidence that it does not
and names patch 0006 as written and applied, with the same scenarios passing through it.
Gate A passes.

### Wave 1

- [x] **V1: Entries, identity, content, phase, end-state pairing** — Model: Opus 5.5

**Goal:** K1–K6, K8 and K14 beneath the interface.

**Requirements:** R4, R5, R9, R19, R22, R27. **Dependencies:** V0; plan 004 S10.

**Files:**
- Modify: `packages/contracts/src/evidence.ts` (kinds `saved`, `unsaved`, `attachment`),
  `packages/contracts/src/contracts.test.ts`, `packages/contracts/src/sim.ts` (optional
  members: phase, `runCapture`), `apps/activity/src/evidence/record.ts`, `export.ts`,
  `upgrade.ts`, `apps/activity/src/engine/ladder/ports.ts` (type only),
  `apps/activity/src/sims/wildfire-model/run-lifecycle.ts`,
  `packages/sim-host/src/lara/host.ts` (state reported with the end count),
  `apps/activity/src/features/inspector/model.ts` (the loader accepts content lines),
  `mount.ts` (export; "Start over" clears content and waits for it before reloading)
- Create: `apps/activity/src/evidence/content.ts` (an async interface with a memory
  implementation and an IndexedDB one), `apps/activity/src/evidence/saved.ts` (pure folds:
  the shelf; the attachments of an idea), and a test beside each
- Test: `content.test.ts` (memory implementation; IndexedDB is exercised end to end),
  `saved.test.ts`, `export.test.ts`, `run-lifecycle.test.ts`,
  `packages/sim-host/src/lara/host.test.ts`

**Approach:** `saved.ts` has no clock and no DOM. A save is reported as done only if every
content piece was written **and** the record is still persisted after the append; if the
record has fallen back to memory, the save is reported as failed, because it will not
survive a reload. Reading content that is absent is an ordinary result, not an error.

**Test scenarios:**
- Happy path: `saved` then `unsaved` for one id gives an empty shelf; both entries remain.
- Happy path: two runs with the same ordinal in two sessions get different ids; two moments
  in one run get different ids.
- Edge case: phase is idle → running → paused → running → ended for start, stop, start,
  end; a fire-line pause is paused; a new handshake mid-run gives idle.
- Happy path: a state message arriving after the second end event is paired with the
  second run, not the first.
- Happy path: attach, attach, detach gives one attachment; a "still think this" version
  inherits; a `keep` entry ties an attachment to a new wording; without it the new wording
  has none and the earlier wording still shows its own.
- Error path: a failed content write appends no entry and reports failure.
- Error path: a successful content write with a record that is no longer persisted reports
  failure.
- Happy path: export then parse gives the same entries and the same content pieces; a
  record exported before this unit parses unchanged.
- Integration: "Start over" removes this simulation's content and entries and leaves
  another simulation's.

**Verification:** Gates A and C pass. Specs: `inspector`, `engine-smoke`.

### Wave 2

- [x] **V2: Save, the shelf, and cards** — Model: Opus 5.5

**Goal:** The student can save a run or a paused moment, browse the shelf, open a card and
remove an item.

**Requirements:** R1, R2, R4–R10, R26, R28; R3 as amended. **Dependencies:** V1.

**Files:**
- Create: `apps/activity/src/features/saved-runs.ts` (a pure half and a mounted half, as
  `thinking.ts` is split), `saved-runs.test.ts`,
  `packages/sim-host/src/bridge/capture.ts` (the capture lives behind the bridge, the one
  place that reaches into the frame), `apps/activity/e2e/saved-runs.spec.ts`
- Modify: `apps/activity/src/main.ts`, `apps/activity/index.html` (styles),
  `packages/sim-host/src/bridge/index.ts`

**Approach:** As K6, K7, K8. The control and shelf sit in our page's own column with the
thinking box, outside the simulation's frame; the spec asserts their boxes do not
intersect the simulation's. A card shows the picture, the setup, the outcome, the graph
line (from the end state for a run; from the pause's logged outcome for a moment), and the
page it came from. The setup is read from the run's own entries. With nothing saved, the
shelf says so in one neutral line. Wording follows the owner's rulings: neutral, and never
the word "test". When content for a card is missing, the card says the picture is
unavailable and still shows what the record holds.

**Test scenarios:**
- Happy path: run to the end, save; one card with a non-blank picture, the setup and the
  burned acres.
- Happy path: start, pause, save the moment; a card labelled as a moment whose graph ends at
  the pause.
- Edge case: no control while idle before any run; "save this moment" absent while running.
- Happy path (amendment 74): finish a run, press Restart, open Setup, change a zone; the
  run can still be saved and its card shows the picture taken when it ended. Press Start:
  it can no longer be saved, and the record still holds its events.
- Edge case: save while running, then Restart: the card says the run was stopped early.
- Edge case: save while running, reload the page before it ends: the card says stopped
  early and has no end state.
- Happy path: remove an item; it leaves the shelf; the record has `saved` then `unsaved`.
- Happy path: reload: the shelf is as it was. Open another page: the same items, each
  labelled with its page.
- Error path: content storage refuses the write: the student is told the run was not saved;
  nothing is added.
- Integration: no new text input exists; no request beyond localhost and Google Fonts.

**Verification:** `saved-runs.spec.ts` passes; gates A and C pass. Specs: `thinking`,
`inspector`.

### Wave 3 — parallel

- [x] **V3: Attach saved items to an idea** — Model: Opus 5.5

**Goal:** The thinking box's slot becomes the picker for saved items (amendments 72, 73,
76).

**Requirements:** R15, R15a, R16, R18; R17 as amended. **Dependencies:** V2.

**Files:**
- Modify: `apps/activity/src/features/thinking.ts`, `thinking.test.ts`,
  `apps/activity/e2e/thinking.spec.ts` (the slot's interaction only)
- Not modified: anything under `apps/activity/src/engine/`, and `EvidenceRef`

**Execution note:** Characterisation first. Before touching the slot, pin for one fixture
record: the learner state, the policy's decision, and the number of thinking versions.
After this unit, attaching, detaching and changing a stance must leave all three equal.

**Approach:** As K4. The picker opens from the idea, lists the shelf, and lets the student
select one or more, each with a stance; it cannot be confirmed while a selected item has no
stance. The ask of amendment 76 appears when a changed wording is about to be saved and
the idea has attachments; until answered, the wording is not saved. An attached item later
removed from the shelf stays attached and is shown as removed.

**Test scenarios:**
- Happy path: attach two items, one `supports`, one `against`; two `attachment` entries; no
  new thinking version.
- Happy path: change one stance; a detach and an attach; no new thinking version.
- Integration: the characterised learner state and policy decision are equal before and
  after an attach made after a fair test (the case where row 7 would have fired).
- Happy path (amendment 76): change the wording with two attachments; the box asks; "keep"
  saves the wording and appends two `keep` entries; the new wording shows both.
- Happy path: the same, answering "leave them": the wording is saved, nothing else is
  appended, the new wording shows none and the earlier wording still shows both.
- Edge case: focus leaves the box with unchanged wording: nothing is appended.
- Edge case: a record whose latest version cites `{kind: "run", run: 2}`: opening and
  leaving the box appends nothing; the citation is shown and can be removed.
- Edge case: "I still think this" after attaching: the kept version shows the attachments.
- Edge case: nothing saved yet: the picker shows the empty-shelf line.

**Verification:** `thinking.test.ts` and `thinking.spec.ts` pass; gates A and C pass.
Specs: `engine-smoke`.

- [x] **V4: Saved facts and the inspector** — Model: Opus 5.5

**Goal:** R20, without touching the engine's `Facts`.

**Requirements:** R19–R21. **Dependencies:** V2 (the entry kinds are V1's, so this runs
beside V3).

**Files:**
- Create: `apps/activity/src/engine/facts/saved.ts`, `saved.test.ts`,
  `fixtures/wildfire-model/engine/saved-and-attached.jsonl`,
  `fixtures/wildfire-model/engine/saved-and-attached.saved.json`
- Modify: `apps/activity/src/features/inspector/model.ts`, `views.ts`
- Not modified: `Facts`, `engine/facts/index.ts`, `engine/facts/thinking.ts`, the external
  snapshot and its schema, any existing fixture

**Approach:** A pure fold over **all** entries, not one page's, because items and ideas
cross pages (R9) while the engine's facts are per page. For each attachment: the item, the
stance, the wording it is tied to, the item's run on the item's own page, and whether that
run bears on the variable the idea is about, by the existing within-run comparison only. A
moment bears as its run does. When there is no completed run to resolve (the run was
abandoned, the item is from a session not in this record), the bearing is absent with a
stated reason. Also: for the current idea, whether it has evidence for and evidence
against; and items never attached. No count is presented as quality. The existing
per-version `bearing` (which describes the latest run, not a cited one), `citedRuns` and
the "run-cited" fact are left exactly as they are and describe only records that used the
old slot; the inspector labels them so.

**Test scenarios:**
- Happy path: the new fixture (two runs saved, one attached `supports`, one `against`, a
  third saved and never attached) gives exactly its `.saved.json`.
- Edge case: an idea about drought with an attached run whose zones do not differ in
  drought: does not bear.
- Edge case: an item saved on one page and attached on another: resolved against its own
  page's run, and marked as from another page.
- Edge case: an attached item whose run was abandoned: bearing absent, reason given.
- Edge case: no saves: empty lists.
- Integration: every existing engine fixture regenerates with no change; `causal.test.ts`
  and `snapshot.test.ts` pass unedited.
- Happy path: the inspector lists saved items (id, page, reproducible or the reason) and,
  per idea wording, its attachments with stance.

**Verification:** Gates A and C pass with no fixture regenerated differently. Specs:
`inspector`.

### Wave 4

- [x] **V5: M4a end to end** — Model: Fable 5.2 (the orchestrator)

**Goal:** Prove slice 1, and merge it, before any replay work begins.

**Dependencies:** V3, V4.

**Files:** Create: `apps/activity/e2e/m4a.spec.ts`, `docs/completion/M4a.md`

**Test scenarios:**
- Integration: run, save the run, Restart, run, pause, save the moment; reload; both cards
  present; open the second wildfire page; both present with their page labels.
- Integration: attach one as `supports` and the other as `against`; the inspector shows
  both; the thinking-version count is unchanged by the attaching.
- Integration: export; in a fresh profile, load the file in the inspector; its loaded view
  lists the same items, cards, attachments and saved facts.
- Integration: opening and closing a card leaves the inspector's run count unchanged.
- Integration: no request leaves localhost and Google Fonts.

**Verification:** `m4a.spec.ts` and `saved-runs.spec.ts` pass; gates A and C and full gate
B pass; `docs/completion/M4a.md` written. The wildfire patch series is 0001–0003 (plus
0006 only if V0 required it).

### Wave 5

- [x] **V6: Seeds that do not change a live run** — Model: Opus 5.5

**Goal:** Patch 0004 (K9, K10).

**Requirements:** R11, R13. **Dependencies:** V5.

**Files:**
- Create: `patches/wildfire-model/0004-seeded-draws.patch`,
  `apps/activity/e2e/seeded.spec.ts`
- Modify: `patches/README.md`

**Approach:** As K9. The `shuffle` in `src/charts/downsample-data.ts` and the 2D Hazbot
button's blink stay on `Math.random`: they are not model sites.

**Test scenarios:**
- Happy path: the same two seeds in the URL and the same setup, on two page loads, give
  the same active islands.
- Happy path: with no seeds in the URL, the run seed in each run's first
  `SimulationStarted` differs across two runs separated by Restart, and equals the seed the
  simulation's config holds during that run.
- Happy path: a setup OK changes the island seed; Restart alone does not.
- Edge case: two setup OKs in quick succession: the cells' recorded island seed is the one
  they were built from.
- Edge case: a resume after a pause logs the same run seed as the run's first start.
- Edge case (the generator's own test, inside the patch): one cell's draw does not change
  when another cell's draw is made first.
- Integration: `upstream:sync` run twice gives the same HEAD sha.

**Verification:** `seeded.spec.ts` passes; gates A and C pass; full gate B passes on the
rebuilt bundle; `m4a.spec.ts` and `saved-runs.spec.ts` pass on it.

### Wave 6

- [x] **V7: The run's record, the replay hook, and proof that replay is exact** — Model: Opus 5.5

**Goal:** Patch 0005; items carry what a replay needs; and a headless check, with no
viewer, that a replay reaches the same digest. M4b's central claim is tested here, before
the viewer is built on it.

**Requirements:** R11, R13, R26. **Dependencies:** V6.

**Files:**
- Create: `patches/wildfire-model/0005-run-record-and-replay.patch` (or the two it splits
  into, named `0005-run-record` and `0007-replay-driver`, recorded by amendment),
  `packages/sim-host/src/sims/wildfire-model/run-hook.ts`, `run-hook.test.ts`,
  `apps/activity/src/evidence/digest.ts`, `digest.test.ts`,
  `apps/activity/e2e/replay-exact.spec.ts`
- Modify: `apps/activity/src/features/saved-runs.ts` (read the hook at save; decide
  reproducible or the reason), `apps/activity/src/evidence/saved.ts`,
  `packages/contracts/src/bridge.ts`, `patches/README.md`

**Approach:** As K9, K11, K12. The run's record is reset when the next run's engine is
created, not at Restart, so a run saved while running and then ended by Restart can still
be completed. The step list is stored as packed 64-bit floats, not JSON text; a run at the
slow speed has four times the steps. The page's simulation parameters as they were at the
save are stored with the item, so a later edit to the page table cannot change what an item
replays against. `replay-exact.spec.ts` uses a second frame directly, with no viewer.

**Test scenarios:**
- Happy path: after a full run the record holds one step per tick, and the seeds equal
  `SimulationStarted`'s.
- Happy path: a helitack drop and a fire line appear in the inputs in order, each with a
  completed-tick count within the step list's length.
- Happy path: the digest of one run saved with the graph open and of the same model state
  with it closed are equal (K11).
- **Integration (the claim):** record a plain run; load its record into a second frame;
  advance to the last tick; the digest equals the original's.
- **Integration:** the same for a run with a helitack drop and a fire line.
- **Integration:** the same for: spark inside an island, run, Restart, move the spark, run,
  record the second run (K9, islands removed by earlier runs).
- **Integration:** the same at the slow speed and with a pause and resume.
- Edge case: advancing in one go and advancing in 8 ms slices give the same digest.
- Edge case: an item saved before this unit reads as "not reproducible: saved before replay
  existed".
- Integration: a run adds no entry to the record on account of the hook.
- Measured and written to the completion note: the step count and content size for a
  default-speed and a slow-speed run, and the time to re-simulate each without drawing.

**Verification:** `replay-exact.spec.ts` passes; gates A and C pass; full gate B,
`m4a.spec.ts` and `saved-runs.spec.ts` pass on the rebuilt bundle. **If the integration
scenarios cannot be made to pass, this unit ends with the differing digests and their
first point of divergence in its completion note, V8 and V9 are not started, and M4b is
recorded as not reached.**

### Wave 7

- [x] **V8: The replay viewer** — Model: Opus 5.5

**Goal:** R11–R14 and amendment 75.

**Requirements:** R11–R14. **Dependencies:** V7.

**Files:**
- Create: `apps/activity/src/features/replay.ts`, `replay.test.ts`,
  `apps/activity/e2e/replay.spec.ts`
- Modify: `packages/contracts/src/evidence.ts` (kind `replay`),
  `apps/activity/src/features/saved-runs.ts` (the Replay control and labels),
  `apps/activity/src/sim-frame.ts` (a second frame with its own test id),
  `apps/activity/src/features/engine.ts`, `apps/activity/src/engine/index.ts`,
  `apps/activity/src/engine/policy/causal.ts` and the wait computations under
  `apps/activity/src/engine/ladder/` (amendment 75; listed in "Exceptions to plan 004"),
  `apps/activity/index.html`

**Approach:** As K13. The Replay control is offered on a reproducible card and is disabled,
with the reason shown, while the live run is running. While the viewer is open the engine
is not evaluated, and when it closes, every wait is measured as if the open interval had
not happened; the interval is the record's own `replay` opened and closed entries, so the
computation stays a pure fold. No existing fixture contains a `replay` entry, so no
fixture's bytes change. Closing the viewer destroys the frame, including mid-seek.

**Test scenarios:**
- Happy path: replay a full run to its last tick; the result is exact; the record gains
  `replay` entries and no `student-event`; the run count is unchanged.
- Happy path: a moment opens at its tick; exact.
- Edge case: seek backward, then forward to the end; exact.
- Edge case: the Replay control is disabled while the live run is running and enabled when
  it is paused.
- Integration (amendment 75): a question is open with 30 s of its wait elapsed; the viewer
  is opened for 60 s and closed; the question has not lapsed, and lapses 15 s later (for a
  45 s wait), and no support entry was written in the interval.
- Integration: with the live run paused, opening, seeking and closing the viewer leaves the
  live simulation's model state digest unchanged.
- Edge case: closing mid-seek leaves no frame and appends `replay` closed.
- Error path: one stored step is altered; the check gives differs; the card is labelled
  after closing and on reload.
- Edge case: the engine identity stored with the item is changed in the test; the viewer
  says "not checked on this browser", and no mismatch is recorded or labelled.
- Error path: an item whose stored patch identity differs from the build's is not offered
  Replay and says why.

**Verification:** `replay.spec.ts` passes; gates A and C pass (no fixture changes). Specs:
`engine-smoke`, `thinking`, `m4a`, `saved-runs`; the orchestrator runs `m2`.

### Wave 8

- [x] **V9: M4b end to end** — Model: Fable 5.2 (the orchestrator)

*Ticked 2026-12-04 (`docs/completion/M4b.md`): `m4b.spec.ts` passes, full gate B passes on `f7e2360` (`geometry` on
its unedited rerun), gates A and C pass. Open defect recorded there, not fixed: `replay.spec.ts` test 1 failed twice
on its 70 s bound because a Close press while a replay plays took 10 to 23 s to land.*

**Goal:** Prove slice 2 and leave the documents true.

**Dependencies:** V8.

**Files:** Create: `apps/activity/e2e/m4b.spec.ts`, `docs/completion/M4b.md`. Modify:
`patches/README.md`, `docs/sims/README.md`, and the requirements document's status line.

**Test scenarios:**
- Integration: three runs of one setup separated by Restart are saved; their run seeds
  differ; each replays exact.
- Integration: a whole session (saves, attachments, two replays) exports, and its loaded
  view in a fresh profile lists the same items, attachments, saved facts and replay checks.

**Verification:** `m4b.spec.ts` passes; gates A and C and full gate B pass on the final
commit; `m4a.spec.ts` passes; `docs/completion/M4b.md` lists what was verified and what was
not.

## System-wide impact

- **Interaction graph:** the record gains four kinds. The thinking box's entries are
  unchanged. Saved facts are read only by the inspector. The dispatcher, permissions,
  `Facts`, learner state, policy rows and the external snapshot are not touched by slice 1;
  slice 2 changes only how waits are measured around an open viewer.
- **Error propagation:** a failed save is shown and appends nothing. Missing content shows
  on the card. A replay that cannot be offered says why.
- **State lifecycle:** content is removed only by "Start over". Content of an item removed
  from the shelf is kept, because an idea may still cite it.
- **Attribution:** saves and attachments are the student's. A replay produces no student
  events. Hazbot authors none of these.
- **Privacy:** an export now carries pictures of the simulation's canvas, where before it
  carried only events. Nothing typed is in a picture or a state. Nothing leaves the browser
  except by the inspector's manual export, as before.
- **Purity:** folds never read the content store.

## Risks and dependencies

- **The picture (K7) is unverified.** V0 settles it, including under load and after Reload.
- **Exact replay may fail for a reason not yet found.** RESEARCH's "Not verified" and the
  review found three (render-timed samples, removed islands, seed placement), each now
  handled. V7 tests the claim before the viewer exists and ends M4b there if it fails.
- **Keyed draws give each cell a different random outcome than upstream's stream would.**
  The distribution is the same; no run on our build ever matched Concord's site frame for
  frame. Stated so it is not mistaken for a regression.
- **Replay cost.** A backward seek re-simulates from the start. V7 measures it; K13 slices
  it.
- **A second simulation frame** costs a load (about a minute headless) and memory.
- **Students with zero saves** have no way to cite a run, where today's slot offers every
  completed run. Accepted by amendment 72.
- **Students between M4a and M4b** keep cards that never gain Replay (K12).
- **Browser storage.** Where IndexedDB is blocked, every save fails visibly and the slot is
  unusable for the session.
- **The engine pause (amendment 75) is the plan's one change to engine timing.** Its test
  is the 30 s / 60 s / 15 s scenario in V8.

## Boundaries — do not

- Push, fork, comment, open issues or pull requests, or run `gh` against
  `concord-consortium`; log in or write to a Concord host; contact Concord staff.
- Deploy, add a git remote, call a model API, or spend money.
- Write an upstream patch that K10 does not name.
- Change how a live run advances time, or override the global `Math.random`.
- Start V6 before V5 is ticked.
- Let Hazbot or the page save, remove, attach or detach; add a policy row, prompt, ladder
  target or Hazbot behaviour that reads a save or an attachment; put them in the external
  snapshot.
- Create a thinking-box version for an attachment; change `Facts`, `EvidenceRef`, or any
  existing engine fixture's bytes; change the engine beyond "Exceptions to plan 004".
- Restore a saved item into the live simulation, or a loaded export into the live profile;
  record anything from a replay as a student event.
- Enable `operate`; build controls for the simulation; draw over its terrain or graph.
- Add a text field. Send anything off the machine.
- Start on flood or Connected Bio, the notebook, the storyboard or a teacher view.
- Copy student data into this repository.
- Change or move `packages/stage/`, `assets/hazbot/`, `docs/design/family/`, `tools/e2e/`.
- Stop a server on port 5173.

## Bail out and report — do not decide

- A patch that K10 does not name seems necessary, or a named patch does not apply.
- Exact replay can only be reached by fixing the model's timestep or changing how a live
  run advances.
- Attaching, detaching or changing a stance changes the characterised learner state or
  policy decision (V3).
- An existing engine fixture or `schema.json` would change bytes.
- The pause of amendment 75 cannot be made without changing a policy row's condition.
- A gate B spec can only pass by changing an expected value (other than
  `thinking.spec.ts`'s slot interaction).
- Anything would cost money, contact Concord, or move student data.

Anything else that fails: diagnose in the completion note and continue with the units that
do not depend on it. An honest failure is a written reason with evidence, never a loosened
metric.

## Corrections from review (2026-11-30)

| First draft said | What is true | Evidence | Fixed in |
|---|---|---|---|
| Attachments live in the thinking version; an attachments-only change "must not count as a change of idea" | Every new version counts as a revision; rows 5 and 7 key on the latest version | `engine/state/process.ts` ("claim-revised-after-run"), `engine/policy/causal.ts` rows 5, 7 | Amendment 73, K4, V3 |
| The existing `bearing` describes the cited run | It describes the latest completed run and never reads the cited evidence | `engine/facts/thinking.ts`, `bearingOf` | V4 |
| `Facts` gains a section; fixtures regenerate "with added lines only" | The external snapshot's key list is closed, so its schema would change; appending a key also modifies the preceding line | `engine/external/snapshot-schema.ts` (`FACTS_KEYS`) | V4: a sibling fold; `Facts` untouched |
| A moment's id includes a tick index; its card's graph comes from the end state | Neither exists without patch 0005; the end state is sent only at a run's first end | `upstream/wildfire-model/src/interactive-state.ts` | K2, K8 |
| The end state "is dropped today" | The host keeps the latest one and exposes it; nothing pairs it with a run | `packages/sim-host/src/lara/host.ts` | Problem frame, K8, V1 |
| Export then load "into a fresh profile" restores items | The inspector's Load is a read-only view and rejects lines that are not entries | `features/inspector/mount.ts`, `model.ts` (`parseFile`) | K14, V5, V9 |
| The digest covers what `buildSavedState` serialises | That includes view state, speed, and graph samples taken in render effects | `upstream/wildfire-model/src/models/saved-state.ts`, `components/graph.tsx` | K11 |
| Seeds, steps and timed inputs determine a run | A spark in an unburnt island removes it for later runs; Restart does not restore it | `fire-engine.ts` (constructor), `cell.ts` (`reset`) | K9, V7 |
| The run seed "appears in `SimulationStarted` with no further change" | The start handler logs the config before the run's engine exists | `upstream/wildfire-model/src/components/bottom-bar.tsx` | K9, V6 |
| Replay patches run alongside slice 1; exactness first tested in the viewer unit | Slice 1 would never be proven without them; the central claim would be tested last | first draft's waves | Waves; V7 |
| "The live simulation is not touched" by a replay | The replay frame shares the main thread; engine timers keep running | same-origin frames; `causal.ts` waits | Amendment 75, K13 |
| An unsaved run disappears at Restart | Hazbot's own guidance leads through Restart to Setup | `causal.ts` rows 2, 3, 6; `simulation.ts` (`setupEnabled`) | Amendment 74, K6 |
| Content is addressed by hash | No requirement needs it | scope review | K1 |
| V4 parallel with the unit it depended on; fixture regeneration in two units | Inconsistent | first draft | Waves; no regeneration at all |
| Plan 004's engine rule "binds plan 004's units, not this plan" | Plan 004 states it without that limit | plan 004, 004-K1 | "Exceptions to plan 004"; plan 004 amendment 77 |

## Open questions

### Resolved during planning
- Where attachments live (amendment 73, K4). What happens on rewording (amendment 76).
- How long a run stays saveable (amendment 74). What waits during replay (amendment 75).
- Where content lives and what a failed save means (K1, V1).
- One seed or two, and where each is drawn (K9). What the digest covers (K11).
- Whether this plan changes the engine: one new fold file, one type widening, and the
  pause; nothing else.

### Deferred to implementation
- Whether the picture can be captured without a patch (V0).
- The exact shapes of the four entry kinds (V1, V8).
- Whether patch 0005 is one patch or two (V7).
- How the setup's zone choices reach the replay frame: by URL or through the hook's load
  (V7).

### For the owner, not blocking
- The feature appears only with `engine=causal`.
- Whether M4a should reach students before M4b, given that items saved in between can
  never be replayed.
- The requirements' remaining **(assumed)** items R5, R7, R12, R16, R18 stand.

## Sources

- **Origin document:** `docs/brainstorms/2026-11-30-saved-runs-requirements.md`
- Owner rulings: plan 003 amendments 58–67; plan 004 amendments 68–71, 77; this plan,
  72–76.
- `docs/research/saved-runs/history-systems-and-capabilities.md`
- `docs/plans/2026-11-30-004-feat-sim-adapter-and-flood-plan.md`
- Review of 2026-11-30: four reviewers' findings, summarised in "Corrections from review".
