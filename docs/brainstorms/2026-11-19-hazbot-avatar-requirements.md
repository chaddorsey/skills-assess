---
date: 2026-11-19
topic: hazbot-avatar
status: confirmed by owner 2026-11-19; two decisions reopened by review — see OD1 and OD2 in docs/plans/2026-11-19-001-feat-hazbot-roaming-avatar-plan.md
---

# Hazbot avatar: a rigged, roaming, student-responsive 3D guide

Read `INVENTORY.md` at the root of this repository first. It records what exists in
Concord's repositories and at which commits it was read.

## Problem Frame

Concord Consortium's wildfire simulation (`github.com/concord-consortium/wildfire-model`)
contains a feedback feature called Hazbot, built by Doug Martin between June and
October 2026. It has an analysis engine that recognises patterns in what a student
does, and a popover library (`@concord-consortium/coachmarks`) that shows feedback
anchored to controls. The Hazbot character itself is three stacked SVG images in a
bottom-bar button with a timed blink. It is not rigged, does not move, and cannot
act on the simulation.

The owner (Chad Dorsey) wants to demonstrate what a far more capable Hazbot could
be: a 3D, rigged, animated character that leaves the bar, roams the whole lesson
page, and responds to what the student does — including in ways no author
anticipated. The purpose is to **illustrate what is possible**. Compatibility with
Concord's work is to be earned by building from Concord's own parts and patterns,
so that Concord developers recognise the result and could adopt pieces of it.

Prior art to reuse is the Dot companion for CODAP in
`/Users/chaddorsey/Dropbox/dev/codap-spirit-animal` (see
`docs/DOT-INTERACTION-STACK.md` and `docs/CHARACTER.md` there).

## Requirements

**Independence and compatibility**
- R1. All development happens locally and privately. Nothing may notify or be
  visible to Concord developers: no GitHub forks of Concord repositories, no
  issues, comments, pull requests or pushes to Concord remotes.
- R2. Concord's repositories are tracked read-only. Any change to Concord code is
  kept as a small, additive patch series on top of an unmodified upstream commit,
  so each patch could later be offered as its own pull request.
- R3. Doug Martin's analysis engine, rule-sets and the coachmarks library are used
  as published wherever they suffice. Extensions follow their existing patterns
  (the event spine in `src/log.ts`, engine `subscribe`/`getSnapshot`, coachmarks
  callbacks, anchor test ids).
- R4. The avatar must not depend on the Activity Player. It must be portable to
  other hosts; the Activity Player and CLUE are named later targets.

**The lesson page**
- R5. The demonstration runs on a lesson-like page the owner fully controls.
- R6. That page hosts the real wildfire simulation and speaks the host side of the
  same protocol the Activity Player uses (`@concord-consortium/lara-interactive-api`),
  so that what works on the page has a factual analog in the Activity Player.
- R7. The page's content — including questions — can change while the student
  works.

**The avatar**
- R8. The main Hazbot is built in 3D from the existing, complete 2D art (Zeplin
  project `5fe47ae231d1f6a428c53450`) and rigged.
- R9. Hazbot leaves the bottom bar and roams the whole page, over the simulation
  and over page content outside it.
- R10. Hazbot is controllable to the standard Dot reaches: layered animation
  clips, directed gaze, movement to screen positions, emotes.
- R11. Hazbot is more scripted and less self-directed than Dot. Hazbot may speak;
  Dot never does.
- R12. A family of related animal avatars is a later phase. Nothing built for the
  main Hazbot may prevent a second character from using the same stage.

**Actions and who issues them**
- R13. Everything Hazbot or the page can do is a named, typed action drawn from
  one closed vocabulary. Each action is validated before it runs.
- R14. Three sources may issue actions: authored scripts, rules matched by Doug's
  engine, and a language model reading a description of the student's situation.
- R15. Scripts and rules must work with the model switched off. The model is
  on for demonstrations and extends behaviour to situations no script or rule
  covers.
- R16. Actions are grouped into tiers that can be switched on or off per lesson
  and per source: (1) indicate — move, look, point, speak; (2) annotate — circle
  or mark a region; (3) gate — hold a control closed; (4) operate — run or change
  the simulation; (5) edit the page — change questions and content.
- R17. Hazbot can annotate regions inside the simulation, for example circling
  the area a fire burned. This requires the simulation to report named regions
  and their on-screen geometry.
- R18. Hazbot can hold further action closed until a stated condition is met, for
  example until the simulation has been re-run with new conditions. Any source
  may impose a hold; its release is always decided by code checking the
  simulation's event stream, never by a model call. Every hold has a release
  the student can reach.
- R19. Hazbot's float-above layer coexists with coachmarks popovers without
  modifying coachmarks.

## Success Criteria

- A person opening the page sees a 3D Hazbot leave the bar, cross the page, and
  act on both the simulation and the page content.
- With the model off, an authored script and at least one of Doug's rule-sets
  each drive Hazbot end to end.
- With the model on, Hazbot responds sensibly to a student action that no script
  or rule covers, using only vocabulary actions.
- Hazbot circles a burned area that matches where the fire actually burned.
- A hold imposed after a run is released by re-running with changed conditions
  and by nothing else.
- The unmodified upstream simulation still runs on the page with every tier above
  "indicate" switched off.
- Concord's GitHub shows no trace of the work.

## Scope Boundaries

- Not delivering into the Activity Player or CLUE in the first phases. Their
  decision points are recorded below.
- Not building the animal family yet.
- Not modifying or republishing coachmarks or the analysis engine in the first
  phases.
- No classroom use, no student data handling beyond a local demonstration.

## Key Decisions

- **Own lesson page hosting the real simulation, speaking the Activity Player's
  protocol.** Rejected: building inside a `wildfire-model` fork (welds the avatar
  to one simulation and one host). Rejected: a clean-room page with a mock
  simulation (every claim of Activity Player compatibility becomes an argument
  rather than a fact).
- **One action vocabulary, three sources.** Rejected: rules only, and scripts
  only — the owner stated that student responses "very likely [are] not always
  anticipatable by deterministic branching". Rejected: model as a source of
  wording only (the first "layered" proposal) — it cannot decide to circle or to
  hold. Rejected: model with free rein over the page — unvalidated, unrepeatable,
  and no analog in the Activity Player.
- **Hold release is deterministic.** A slow or wrong model call must never leave
  a student locked out.
- **The "correction" in this bullet was itself WRONG and is withdrawn (2026-11-19, after review):** `window.debugCamera` exists only with `?cameraSettings=true` (`wildfire-model/src/components/view-3d/view-3d.tsx:174,204`), which no Concord page sets. The decision below — a small private patch is accepted — stands as first written. The withdrawn text follows for the record: the next decision says a patch is needed. It is not, for a same-origin host: `wildfire-model` already sets `window.sim` (`src/models/stores.ts`) and `window.debugCamera` (`src/components/view-3d/view-3d.tsx`). The patch is optional and only needed for cross-origin hosts. See `docs/plans/2026-11-19-001-feat-hazbot-roaming-avatar-plan.md`.
- **A small private patch to `wildfire-model` is accepted** for R17 and R18. The
  earlier statement that the simulation runs "unmodified" holds only for the
  indicate tier: Doug's bridge exposes ten control anchors
  (`src/hazbot/wildfire/anchor-testids.ts`) and nothing inside the terrain.
- **Compose with coachmarks now; extending it is a later pull-request candidate.**
  Its callbacks and `--coachmarks-z-index` variable are enough to coexist.
- **Silent mirrors, not forks.** A GitHub fork is publicly listed on the upstream
  repository.

## Dependencies / Assumptions

- Wildfire runs standalone outside an iframe host (verified: `inIframe()` guard in
  `src/interactive-state.ts`).
- Dot's stage, character, emotes, timeline and behaviour engine port with little
  change (about 2,100 lines import only three.js or nothing).
- Unverified: whether an Activity Player plugin may draw a full-page overlay.
- Version gaps to manage: wildfire uses `three@0.153.0`; Dot uses `three@^0.185.1`.

## Activity Player and CLUE: decision points for later

- Activity Player puts each interactive in its own iframe; a page-level avatar
  needs geometry reported out of that iframe. The same reporting is already
  needed on the owned page, so it is built once.
- Activity Player has a plugin interface and a custom-message channel; whether
  either permits a full-page overlay decides if delivery is a plugin or needs
  an Activity Player change.
- CLUE keeps its tiles in one document, so anchors are same-document and need no
  reporting bridge.

## Inputs and decisions added 2026-11-19 (after the first plan was written)

Two owner-supplied documents were read and saved under `docs/inputs/`:
`2026-11-19-companion-philosophy.txt` and `2026-11-19-evolving-activity-deck.txt`.
The plan `docs/plans/2026-11-19-001-feat-hazbot-roaming-avatar-plan.md` predates
them and is STALE until revised. Owner decisions that day:

- D1. One experience in two stages: a simulation-first, largely nonverbal
  onboarding with progressive disclosure, then the deck's inquiry arc. Overlays
  and questions may be layered on, but the exploratory experience must be
  preservable as it is.
- D2. RESOLVED. The interface transforms in two layers, tried in order. Layer 1:
  the stages are Concord's own eleven simulation configurations, in their order,
  each with its matching rule-set (table in `INVENTORY.md`). Layer 2: finer steps
  within a stage by covering individual controls and uncovering them as the
  student explores. A third layer — our own controls driving the simulation — was
  considered and is deliberately NOT planned; revisit only if layers 1 and 2
  cannot produce the transformation wanted. Known limits accepted: covering hides
  but does not rearrange Concord's bar; moving between stages may reload the
  simulation.
- D3. No student-asks-companion question channel is assumed; it may conflict with
  the philosophy. A model will ultimately respond to the student's multimodal
  inputs (actions, annotations, written responses) as feedback. Whether that
  feedback is voiced by the avatar or by the activity itself is undecided, so
  every spoken or written action must carry which of the two is presenting it.
- D4. Notebook, storyboard, teacher report and learning card are later phases.
  The first of them to try is a stand-in record of each experimental run the
  student has performed.
- D5. This is early exploration of what is possible. Record everything locally;
  what teachers see is a much later question.
- D6. Zeplin is not accessible. The 3D Hazbot is built from the three SVGs that
  ship in `wildfire-model/src/assets/bottom-bar/`.
- D8. Wording: do not call the opening "full-screen". The simulation is the main
  show from the first moment, and other affordances or input fields may share the
  screen from early on.
- D9. Build method: use subagents wherever work is separable, with Fable 5.2 as
  orchestrator. Give each parallel task the least powerful model that does it
  well; use Fable 5.2 directly for avatar building and rigging, high-level
  architecture, and intricate or critical code.
- D7. From the philosophy document's trust principles: the companion suggests and
  the student initiates. The "operate" tier stays in the vocabulary but is off by
  default.

- D10 (2026-11-20). Rule-sets: onboarding runs with the rules source silent,
  driven by exploration coverage; in the inquiry phase a rung states its task as
  a prompt we write, and only then is its rule-set live, with feedback we
  re-author. (Plan OD1.)
- D11 (2026-11-20). Holds are presented by the activity, never by Hazbot; the
  model may not impose them; each states its reason and its way out. (Plan OD2.)
- D12 (2026-11-20). "Circling" was a miscasting. Owner: "We should work within
  the interface, not against it. For the case of attracting the user's attention
  to a burn area ... the interface might change the color, create a colored
  outline, or make the burn areas within the model blink." R17 is amended: Hazbot
  draws attention to a region by having the simulation's own rendering tint,
  outline or blink it. Nothing is drawn over the simulation. Wherever this
  document says "circle", read "highlight within the simulation". The student's
  own marking (R27) is unaffected.

### Requirements added or amended by those decisions

- R5 (amended). The surface is not a lesson page with a simulation in it. The
  simulation is the main show; prompts, input fields and other affordances appear
  around it and change over time.
- R16 (amended). The "operate" tier is off by default (D7).
- R20. The student can manipulate the simulation from the first moment.
- R21. Stages mirror Concord's eleven simulation configurations in order, each
  paired with its rule-set.
- R22. Within a stage, individual controls can be covered and later uncovered.
- R23. Progress within and between stages is judged by an exploration-coverage
  measure with deliberately soft targets — breadth of controls and values tried,
  not a checklist or a score the student sees.
- R24. Early guidance is nonverbal: highlighting or pulsing a control, and a
  visible reward when the student first makes a fire run.
- R25. Every spoken or written action states whether Hazbot or the activity is
  presenting it.
- R26. A durable, exportable local record joins student events, every action
  taken toward the student (including which supports were given), the stage, and
  coverage at that moment.
- R27. The student can pause the simulation and mark on it; the system resolves
  those marks to named regions.
- R28. There is no channel for the student to ask the companion questions.
- R29. Hazbot may act on the simulation's view without changing the experiment:
  for example moving the 3D camera to expose or highlight an aspect of a run
  (owner, 2026-11-19: "perhaps even changing the 3D view to highlight or expose a
  particular aspect of a run"). This is its own tier, "direct the view", separate
  from "operate" (which changes the simulation's state and stays off by default).
  Owner rules, 2026-11-19: the view is never moved while the student is dragging
  it; and after Hazbot has moved the view, a button appears that lets the student
  restore their original view.

## Outstanding Questions

### Resolve Before Planning
None. The owner confirmed all three on 2026-11-19:
- Workspace: its own private local repository at `/Users/chaddorsey/Dropbox/dev/hazbot`
  (moved out of the `codap-spirit-animal` git tree that day). Concord repositories
  are plain clones whose upstream remote is fetch-only. No GitHub forks.
- Sequencing: action vocabulary, scripts and rules first; the model is added as
  the third source in a later phase.
- 3D model: built in Blender in this project from the Zeplin art, using Dot's
  clip pipeline. Commissioning a modeller was the alternative and was not chosen.

### Deferred to Planning
- [Affects R17][Technical] How the simulation reports burned-area geometry
  (cell grid to screen coordinates through the terrain camera).
- [Affects R9][Technical] How anchor geometry crosses the iframe boundary.
- [Affects R14][Technical] What the situation description given to the model
  contains, and its latency budget.
- [Affects R3][Needs research] Whether the action vocabulary can be expressed as
  an extension of the rule-set DSL or sits beside it.
- [Affects R19][Technical] Draw order and pointer handling between the avatar
  canvas and coachmarks popovers.

## Phases

Superseded on 2026-11-19 by the phase list in
`docs/plans/2026-11-19-001-feat-hazbot-roaming-avatar-plan.md`, which adds the
stage ladder, disclosure, onboarding, evidence record and student marking.

## Next Steps
→ `/ce:plan`
