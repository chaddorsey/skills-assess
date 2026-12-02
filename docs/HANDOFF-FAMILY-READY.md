# Handoff — get the Hazbot family ready for use and integration

Written 2026-11-29 for a fresh session with no conversation history — best run as an Opus 5.5 orchestrator that launches Fable 5.2 subagents only where "Which model does what" says so.
This document, and the files it names, are the only inputs. Where it differs from
the governing plan, the plan wins and this document is out of date — say so.

## Paste this to start

> Read `/Users/chaddorsey/.hazbot-worktrees/family/docs/HANDOFF-FAMILY-READY.md`
> in full and follow it. Work on branch `family` in that worktree. Use the models
> its "Which model does what" section names: orchestrate yourself, and launch
> Fable 5.2 subagents only for the tasks marked Fable. Begin with "First hour",
> then bring the owner decisions and the render sheets before spending any Fable.

## What exists

Three of Hazbot's sibling robots — **chick, crocodile, rabbit** — are rigged 3D
characters on Hazbot's own skeleton. On the stage they stand beside Hazbot on one
ground line, each holding a sign at its side. The goal that built them
(`docs/GOAL-FAMILY-F0-F6.md`) is complete: all seven units are ticked in
`docs/plans/2026-11-20-002-feat-hazbot-family-rig-plan.md`, with every
orchestrator re-run recorded beside its checkbox.

Look at `docs/completion/F6-lineup.png` first. Then the character sheets:
`assets/family/<name>/renders/sheet-rest.jpg` and `sheet-sign.jpg`.

| Piece | Where | Built on |
|---|---|---|
| Skeleton file; four socket bones on Hazbot (`tele_L/R`, `grip_L/R`), pixel-identical renders | `assets/family/skeleton.json`, `assets/hazbot/` | Opus 5.5 |
| Build library, spec-driven Blender build, mannequin, 25 shared clips | `assets/family/blender/`, `assets/family/mannequin/` | Fable 5.2 |
| Stage runtime: `FamilyCharacter`, `SignProp`, `ScreenCard` | `packages/stage/src/{family-character,sign-prop,screen-card,family-rig-bytes}.ts` | Opus 5.5 |
| Chick (scale 0.62) | `assets/family/chick/`, `clips_chick.py` | Fable 5.2 |
| Crocodile (0.90) | `assets/family/crocodile/`, `clips_crocodile.py` | **Opus 5.5** |
| Rabbit (1.0) | `assets/family/rabbit/`, `clips_rabbit.py` | **Opus 5.5** |
| Line-up page and test | `packages/stage/test-page/lineup.*`, `e2e/lineup.spec.ts` | Sonnet 5.5 |

The crocodile and rabbit were built on Opus because the Fable limit ran out; the
owner asked for them to be revisited with Fable. **`docs/completion/FABLE-REVISIT.md`
is the list**: each character's weakest aspects in priority order, the render that
shows each, and the file and parameter that govern it.

## Where the code is — read before touching git

- Repo: `/Users/chaddorsey/Dropbox/dev/hazbot`. Local only, **no remote**.
- The family work is on branch **`family`**, checked out in the worktree
  `/Users/chaddorsey/.hazbot-worktrees/family`. It is **not merged into `main`**.
- **Another session works on `main`** in the main checkout (the pedagogical
  engine, `docs/plans/2026-11-20-003-feat-pedagogical-engine-plan.md`). Never
  check out, reset or commit in `/Users/chaddorsey/Dropbox/dev/hazbot` itself.
  Merging `family` into `main` is the owner's call and must be coordinated with
  that session.
- Since `family` forked (at `3972ab0`), `main` has moved on by many commits. The
  one that matters here is `e294127`: **`packages/stage/src/character.ts` gaze now
  slides the eye bones across the face and turns the head a little, instead of
  rotating the eyes.** `FamilyCharacter extends Character`, and the family
  faces are Hazbot's face code, so this should carry over. But it has never been
  run with a family character, with the pictogram card (which scales the eyes to
  0), or at the chick's 0.62 scale.
- `main` has not touched `assets/`; `family` rebuilt `assets/hazbot/hazbot.glb`
  (adding the four sockets; renders pixel-identical, see `docs/completion/F0.md`).
- Other worktrees under `/Users/chaddorsey/.hazbot-worktrees/` (`f2` … `f6`) are
  spent; their branches are merged into `family`. Remove them only with the
  owner's agreement.

## Rules that still hold

- **Hard constraint:** fully independent development that does not notify or
  distract Concord Consortium developers in any way. No push, no remote, no
  deploy, no `gh` against `concord-consortium`, no requests to `concord.org` or
  `concordqa.org`.
- **Hazbot's face, proportions, palette and look do not change.** Where Hazbot
  and the family differ, the family changes. Don't edit the lists in
  `packages/stage/src/rig-contract.ts`.
- Don't write under `docs/design/family/` — that is the 2D design record and is
  owner-gated.
- Stage commits by path (`git add -- <paths>`), never `git add -A`. Commit only
  what you built. Trailer: `Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>`.
- **Models:** see "Which model does what" below. Each unit goes to one subagent
  on the model named there. A subagent's report is a claim: re-run its tests
  yourself before you call it done.
- **Usage is limited.** The owner conserves it. Don't launch parallel agents
  without saying what they cost.
- Never loosen a metric to pass. An honest failure is a written reason with
  evidence. Record any reading of an ambiguous metric as a dated amendment in
  the plan.
- Blender: `/opt/homebrew/bin/blender` (5.1.2). Builds are deterministic; there
  is no `.blend` file.

## Which model does what — conserve Fable, keep the quality

The owner wants tokens conserved **and** the result good. Fable is spent only
where its judgement shows in what a student sees: avatar shape, appeal and
motion, and a few design calls. Everything else runs on Opus 5.5 or Sonnet 5.5.
Never raise a task's model. A task that fails on its model gets a diagnosis
first; moving it to a stronger model is the owner's call.

**The orchestrator need not be Fable.** Orchestrating means verifying, merging,
running tests, writing amendments and briefing agents. Opus 5.5 does all of it
well. The cheapest good setup is an **Opus session as orchestrator, launching
Fable subagents only for the tasks marked Fable below.** If this handoff is
opened in a Fable session, keep that session's own work to orchestration. Read
summaries and completion notes, not whole files, and delegate everything else.

| Model | Tasks (IDs from the sections below) | Why |
|---|---|---|
| **Fable 5.2** | **E1–E10**: per-character modelling and animation. **E11–E14**: shared clips and rig, after the owner decides B1–B3. **D3**: the scramble's motion (timing, stagger, overshoot, settle), but not the conductor code. **C2**: one written proposal for laying out several long answers, two options with sketches; Opus builds them. | Appeal, silhouette and motion. Weak craft here is exactly what the owner is paying to fix. |
| **Opus 5.5** | **A1–A6**: measure fix, merge and gaze check, e2e coverage, entrance movement, bob, performance. **C1**: text on boards. **C3**: moving hardware off the card, which is a position change in `spec.json` and not a redesign. **C4**: picking a sign. **D1, D2, D4**: loading in the activity, action shapes (written as a proposal for the owner), fit to the screen. **D3**: the conductor code that plays Fable's scramble. Building C2's prototypes. All merging, verification and amendments. | Runtime code, tests, integration. Opus has built every runtime piece so far, and done it well. |
| **Sonnet 5.5** | Pages and tools: a **clip viewer / turntable page** on the stage (B5, E10 need it), contact-sheet renders, before/after render pairs for the owner, re-running suites and summarising results, completion-note bookkeeping, cleaning up spent worktrees (once the owner agrees). | Mechanical. It built the line-up page well. |

**Getting the most from each Fable token**

- **Build the Sonnet clip viewer first.** Fable can then judge motion in a
  browser rather than inventing render scripts, and the owner can watch the
  clips too.
- **One Fable agent per character.** Batch E1–E10 by character, so one agent
  loads the crocodile's sheets, spec and clips once and does all the crocodile
  items, rather than several agents each re-reading the same context.
- **Get the owner's reaction before refining.** Put the current render sheets in
  front of the owner and ask which E items matter. Spend Fable only on the ones
  chosen, in the owner's order.
- **Give each brief a stopping rule.** Tell each Fable agent to stop when further
  iterations stop clearly improving the result, and to report what remains.
  Craft can absorb unlimited tokens.
- **Decide before you author.** Don't let a Fable agent author shared clips
  (E11–E14) until the owner has decided B1–B3. Undecided rules mean throwaway
  animation.
- **Keep Fable out of verification.** Every Fable unit's tests are re-run by the
  Opus orchestrator, or by a Sonnet agent the orchestrator checks.

## How to check the state (first hour)

In `/Users/chaddorsey/.hazbot-worktrees/family`:

1. `cd packages/stage && npx vitest run` — expect 211 passed (rebuilds the
   mannequin twice; needs Blender). `npx tsc --noEmit` — exit 0.
2. `npx playwright test e2e/lineup.spec.ts` — expect 1 passed (about 1 min;
   headless Chrome uses SwiftShader). Restore `docs/completion/F6-lineup.png`
   and `docs/completion/E2-shots/` with `git checkout --` afterwards; the tests
   rewrite them.
3. `FAMILY_CHARACTERS=mannequin,chick,crocodile,rabbit npx playwright test` —
   expect 35 passed and 3 failed (about 21 min). The three failures are the known
   3×1 board-width measure on tilted boards (task A1).
4. Read, in order: the plan's "Start here", its amendments (F0-a, F1-a..f,
   F3-a..d, F2-a..c, F6-a), `docs/completion/F1.md` … `F6.md`,
   `FABLE-REVISIT.md`.

## What "ready for use and integration" needs

The near-term use is fixed by `docs/brainstorms/2026-11-20-pedagogical-engine-requirements.md`
§7.1: **the siblings carry rival ideas on signs**, and the student adopts,
contradicts, distinguishes, matches, ranks, repairs or combines them. The engine
plan explicitly left the family signs out of its first pass. So "ready" means:
the characters look right, behave right on the real stage alongside the current
Hazbot, can carry real answer text, and can be driven by the activity app.

Tasks are grouped. **(owner)** marks a decision that is the owner's: bring it with
a recommendation, and don't decide it.

### A. Correctness and loose ends (do first; mostly Opus-level)

1. **3×1 board width on tilted signs** (amendment F2-a). The check measures the
   on-screen bounding box; tilted boards make it fail by exactly
   2 × cell height × sin θ. **(owner)** measure along the board's edge, or keep the
   board level while the pole leans. Recommendation: keep the board level. It
   also reads better and makes text legible (C1).
2. **Gaze after merging `main`'s `e294127`** (see "Where the code is"). Merge `main`
   INTO `family` (not the other way round), then run every family test. Then
   check gaze on each character, with the card shown and hidden, at stage size.
   Eye slide caps are fractions of the eye spacing, so they should scale. Verify
   that by measurement.
3. **Untested runtime paths** from `F2.md`: `rest`, `raise` and `flip` have only
   been tested in Node, not on the stage. Stowing a sign while a held pose like
   `point` plays may leave that arm at rest; this is inferred and not seen. Prop
   clips (`enter-drop`, `hatch`) have never run on the stage. Add e2e coverage.
4. **Entrances do not move the character.** `enter-slide`, `enter-hop` and
   `hop-back` play in place; manifests describe the intended motion in a `moves`
   note that is not a contract key. Make it a contract key, and have
   `FamilyCharacter` move the character with the clip (Hazbot's `moveTo` float
   and walk are the pattern).
5. **The idle bob lifts feet up to 3 px** (amendment F6-a works around it with
   reduced motion). Decide whether the bob should move the root or only the
   upper body. **(owner)** if it changes Hazbot.
6. **Performance.** Each family e2e test takes 30–60 s on SwiftShader. Measure the
   frame cost of four characters on a real GPU in the activity app before
   integrating. Four GLBs total 3.42 MB.

### B. Shared-clip and rig gaps (Fable for the clips; owner for the rules)

1. **Raised arms sink into wide heads.** In shared `celebrate` and
   `react-positive`, the chick's wings and the rabbit's fists go into the head.
   On the crocodile, `point` and `indicate-region` push the arm through the
   jaw. Amendment F1-d forbids per-character replacement of any shared clip except
   `eager-idle`. **(owner)** allow per-character overrides of a named few
   clips, or author the shared clips with a wider arm arc that suits every head.
2. **No right-arm point; no look-right** (F1-e). Shared `point`,
   `indicate-region` and `look-at-neighbour` are left-only, as Hazbot's are.
   Siblings standing to Hazbot's right will need to point and look left AND right.
   **(owner)** mirror at load, or add right-hand clips.
3. **Telescope stroke is modest** (F1-f): one stage, 0.1545 units. The rig spec
   imagined more. A longer stroke needs another bone pair on every character.
   **(owner)**
4. **`swap-hands` passes the pole in front of the face** on every character.
5. Shared clips are only ever judged from stills. Watch them in motion. A turntable
   or clip-viewer page on the stage would serve the owner too.

### C. Signs that can carry real answers

1. **Boards are too small to read** at stage size (chick 29 px, crocodile 42 px,
   rabbit 47 px; the chick's chart is barely legible). The owner said answers
   "may be somewhat lengthy (bigger than the crocodile example, likely)".
   `SignProp` already takes width × height in cells and a canvas texture. Build
   text layout on the board (wrapping, size, the house font), and decide a
   minimum legible size.
2. **Layout of several long answers side by side** was explicitly left open (plan
   FK5). With Hazbot on the left and three to five siblings on the right, a wide
   board collides with its neighbour. Options include staggered heights, boards
   raised in turn, and a board that grows when its sibling is addressed.
   **(owner)** this is group design. Prototype two and show them.
3. **The pictogram card on the face** (`ScreenCard`). The chick's beak and the
   crocodile's nose cap cover the bottom of the card (about 8%), and the rabbit's
   nose light touches it. Fix it per character, in the spec, by moving the
   hardware.
4. **A sign must be pickable** for the §7.1 interactions: the student clicks a
   sign, or a sibling, to adopt or contradict it. Hit-testing a sign is not
   built. The stage canvas passes clicks through to the page (an existing e2e
   asserts this), so picking needs its own design. Follow how the activity app
   handles Hazbot's own targets.

### D. Integration into the activity app

1. The activity loads Hazbot in `apps/activity/src/features/hazbot.ts` via
   Vite `?url` imports of `assets/hazbot/hazbot.glb` and `clips.json`. Do the same
   for the family: their manifests, loaded through `FamilyCharacter.load`. The
   family test pages instead use the stage's `vite.config.ts`, which serves
   `/assets/` (amendment F2-c).
2. **Presenter and action vocabulary.** The action system has
   `presenter: hazbot | activity` and closed tiers (`indicate`, `view`, `annotate`,
   `gate`, `operate`, `edit`); see the roaming plan
   `docs/plans/2026-11-19-001-feat-hazbot-roaming-avatar-plan.md` and the engine
   plan. The family needs actions, for example "siblings enter", "show signs
   with these ideas", "a sibling reacts" and "siblings leave", plus a decision
   on who presents them. **(owner)** whether siblings are a third presenter or
   act under `activity`. Propose the action shapes. Don't build the
   interactions of §7.1; those belong to the engine plan's next pass.
3. **Entrances and the group.** The scramble ("scramble onto the screen as a gang
   and settle in almost as if breathlessly eager") and a group conductor were
   out of scope for the build goal. They are needed for real use. The scramble
   storyboard (`docs/design/family/group/SCRAMBLE.md`) was written for five
   siblings including the rejected mole, and must be reworked for the elephant.
   **(owner)** whether to build the conductor and a three-sibling scramble now.
4. **Fit to the screen.** Hazbot owns the left (owner). Check that three siblings
   with signs fit beside the simulation at the activity's real viewport sizes
   without covering controls. Hazbot already has a rule for this (`43f5c45`:
   feet stay above the simulation's bottom bar).

### E. The Fable revision pass on the characters

Work through `docs/completion/FABLE-REVISIT.md`, highest value first, and show
the owner before and after renders for each change. That file gives the render
and the governing parameter for every item. The complete Fable list, by kind:

**Modelling and rig (per character, in `spec.json`)**

1. **Crocodile front silhouette.** From the front, the snout foreshortens into a
   toothy collar under the face, and the back is plain. The contract (C-REST-5)
   rests the tail on the centre line, so the sheet's curl exists only as a pose.
   Front is the view the line-up uses most. Snout, teeth, scute and tail parts.
2. **Crocodile snout crowds the mouth and card.** The nostrils sit just under
   the smile. Move the nose cap and nostrils.
3. **Crocodile and rabbit heads read as boxes.** On both, a broad band runs round
   Hazbot's visor block, which is fixed. Reshape the skull, cheek pods and frame.
4. **Rabbit ears** are narrower than drawn. **Rabbit legs and feet:** a gentle
   fold and a short foot. The legs stay on the shared bones, by owner ruling.
5. **Chick:** wings read as feathered arms; side spikes on the cap are modest;
   feet are small; one `hatch` frame shows a toe through the shell wall. Brows
   are about 1 px at 0.62 scale. The face is unaltered by owner ruling, so report
   the brows; don't fix them by changing the face.
6. **`sign.clear` per character.** The rabbit's board rides 7 au above its ears.
   Revisit it after any ear or head change, and after task A1.

**Animation (per character, in `clips_<name>.py`)**

7. **Crocodile `enter-slide`** reads as a head skimming the ground, because the
   head is lifted 52°. Its hand-off into `prone-to-stand` was fixed once; keep
   the seam test. `SLIDE_*`, `slide_body`, `_enter_slide`.
8. **Rabbit ear acting.** The `eager-idle` ear ticks are too subtle at stage size,
   and there are no thinking or pictogram ear states. **A new ear clip sweeps the
   ears away from the board**, as the 2D sheet does, which lets the board sit
   lower (item 6).
9. **Rabbit `enter-hop`:** the head pitches far forward in the crouch.
10. **Every own clip has been judged only from stills.** Watch each in motion for
    timing and appeal: crocodile `eager-idle`, `tail-thump`, `jaw-clack`; rabbit
    `eager-idle`, `ears-*`, hops; chick `egg-wobble` and `hatch`. Those last two
    are deliberately slower than the rig spec, and time scale 2 gives the spec's
    timing.

**Shared clips and rig (every character at once, in `clips_shared.py` /
`lib.py`; needs the owner decisions in section B first)**

11. **Raised arms sink into wide heads** (B1): `celebrate` and `react-positive`
    on the chick and rabbit, and `point` and `indicate-region` through the
    crocodile's jaw.
12. **Right-hand point and look-right** (B2).
13. **A longer telescope** (B3): another bone pair on every character.
14. **`swap-hands`** passes the pole in front of the face (B4).
15. **Watch every shared clip in motion** (B5). `eager-idle` is the one shared
    clip a character may replace.

Items 11–15 change every character, so rebuild them all, and the 24 shared
clips must stay byte-identical across them. Items 1–10 change one character each.

Each character is two editable files: `assets/family/<name>/spec.json` and
`assets/family/blender/clips_<name>.py`. Rebuild, then re-run `<name>-glb.test.ts`,
`FAMILY_CHARACTERS=<name>` e2e, and `lineup.spec.ts`. A change to `lib.py`,
`build_character.py` or `clips_shared.py` reaches every character, so rebuild
and re-test them all. The 24 shared clips must stay byte-identical across
characters (`compareSharedClips` in `packages/stage/src/family-contract.ts`).

### F. Not in this handoff

The hedgehog redesign and the elephant (which replaced the rejected mole) need
2D sheets and owner approval before any 3D work. Briefs are in
`docs/design/family/README.md`. Springs and additive layers (rig spec §5) are
deferred.

## Suggested order

1. A2 (Opus): merge `main` into `family` and re-verify. Everything else builds on
   the current `character.ts`.
2. Bring the owner decisions as one short list with recommendations: A1, A5, B1,
   B2, B3, C2, D2, D3. In the same message, show the render sheets and ask which
   E items matter most. No Fable spent yet.
3. While the owner decides: the clip viewer (Sonnet), then A3, A4, A6, C1, C3
   (Opus).
4. The E craft pass (Fable), one agent per character, only on the items the
   owner chose. E11–E14 wait until B1–B3 are decided, because those decisions
   may change how arms meet heads.
5. C4 and D, integration (Opus; Fable only for the scramble's motion). Then
   the owner decides whether to merge `family` into `main`, coordinating with
   the session working there.

Write a completion note for each unit you finish under `docs/completion/`, and
record each owner decision as a dated amendment in the family plan. Anyone
should be able to tell the state from disk alone.
