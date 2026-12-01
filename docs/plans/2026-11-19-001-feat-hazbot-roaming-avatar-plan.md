---
title: "feat: Hazbot roaming 3D avatar on a simulation-first activity surface"
type: feat
status: active
date: 2026-11-19
revised: 2026-11-20 (fourth pass — owner ruled OD1 and OD2, and replaced overlay "circling" with highlighting inside the simulation's own rendering)
origin: docs/brainstorms/2026-11-19-hazbot-avatar-requirements.md
---

# feat: Hazbot roaming 3D avatar on a simulation-first activity surface

> **Paths moved since this plan was written (added 2026-12-01).** Plan 004 moved some paths
> this plan cites; the old-to-new table is "Path changes" in
> `docs/plans/2026-11-30-004-feat-sim-adapter-and-flood-plan.md`.

**This document governs.** A goal statement written from it is a pointer; where
the two differ, this document wins.

## Start here

All paths are relative to `/Users/chaddorsey/Dropbox/dev/hazbot` unless absolute.
Read in order:

1. `INVENTORY.md` — what exists in Concord's repositories, and Concord's own
   eleven simulation configurations.
2. `docs/brainstorms/2026-11-19-hazbot-avatar-requirements.md` — requirements
   R1–R29 (R5, R16 amended) and owner decisions D1–D9.
3. `docs/inputs/2026-11-19-companion-philosophy.txt` and
   `docs/inputs/2026-11-19-evolving-activity-deck.txt` — the owner's two source
   documents for the experience.
4. This plan.
5. `/Users/chaddorsey/Dropbox/dev/codap-spirit-animal/docs/DOT-INTERACTION-STACK.md`
   and `docs/CHARACTER.md` there — the prior art ("Dot") being ported.

Nothing is implemented at the time of writing. Progress is read from the unit
checkboxes, the tests each unit names, and each unit's completion note under
`docs/completion/U<n>.md`.

Words used one way only: **stage** = the 3D canvas over the surface; **rung** =
one of Concord's eleven simulation configurations; **phase** = onboarding or
inquiry; **wave** = a set of units built in parallel; **surface** = our page.

### This plan has been corrected twice — read its claims accordingly

- Pass 1 planned a lesson page of prose around an embedded simulation. Replaced
  after the owner's two source documents (origin D1–D9).
- Pass 2 was reviewed by five reviewers on 2026-11-19. Claims of mine that were
  wrong, with the evidence (paths in `wildfire-model` at commit `10193cc`):
  - **"The camera is reachable with zero upstream changes" — wrong.**
    `window.debugCamera` is set only by `CameraDebugTracker`, mounted only when
    `config.cameraSettings` is true (`src/components/view-3d/view-3d.tsx:174,204`);
    default false (`src/config.ts:251`); no Concord page sets it, and setting it
    adds a debug panel and enables panning. The origin was right the first time:
    a private patch is needed.
  - **"A host-level shield blocks keyboard activation" — wrong.** Focus and key
    events live in the iframe's document.
  - **"Raising `--coachmarks-z-index` on our page keeps popovers above the
    stage" — wrong.** Coachmarks appends to `document.body` of the document its
    bundle runs in (`coachmarks/src/engine.tsx:119-120`), which is the iframe's.
  - **"`sim.load(config)` may change rung in place" — wrong.** URL parameters
    always overlay the passed config (`src/config.ts:321-328`), `config` is not
    observable (`src/models/simulation.ts:80`), and the rule-set is memoised once
    per page load (`src/hazbot/wildfire/engine-singleton.ts:24-28`).
  - **"Rule-set 54 is missing for unknown reasons" — resolved.** Its Hazbot was
    removed deliberately (`LOGGED-EVENTS.md:141-146`).
- Pass 4 (2026-11-20), owner direction: "circling" a burn with a stroke drawn on
  our overlay was "a miscasting or artificial broadening of the need. We should
  work within the interface, not against it" — the simulation itself should
  change the colour of, outline, or blink the area. The overlay annotator is
  removed; see K12. The owner also accepted the defaults for OD1 and OD2.
  All five pass-2 errors were grep-level readings stated as fact. Remaining upstream claims in
  this plan carry a file reference; Unit 1 re-proves the load-bearing ones at
  runtime before anything is built on them.

## Overview

Build, in a private local repository, an activity surface on which Concord's
real wildfire simulation is the main show from the first moment, and a 3D Hazbot
roams the whole surface. Two phases: a largely nonverbal onboarding in which the
interface unfolds as the student explores, then an inquiry arc (question, method,
observation, interpretation). Hazbot and the surface act only through one closed
vocabulary of actions, issued by authored scripts, by Doug Martin's analysis
engine, and later by a model responding to what the student does, marks and writes.

## What "compatible with Concord" means here — stated narrowly

| Claim | Status |
|---|---|
| The simulation runs unmodified in its model and behaviour, speaking the real Activity Player protocol for log, state, features and unlock | True; Unit 3 |
| Doug's analysis engine and rule-sets drive behaviour | True, by importing unpublished source by path plus bridge files that are not host-agnostic; Unit 12 |
| Geometry, covers, holds, marking would work in the Activity Player as built | **False.** They reach into a same-origin iframe; the Activity Player's iframes are cross-origin. Unit 1 measures exactly what fails cross-origin |
| Coachmarks is used | **Not on the host.** See decision K5 |
| The path to the Activity Player is a small additive patch | To be shown: the private patch series in `patches/wildfire-model/` is that path, kept small and single-purpose |

## Requirements Trace

| Req | Units |
|---|---|
| R1 no notification | 0, and the network allowlist in every e2e |
| R2 patch series on pinned upstream | 0 |
| R3 Doug's engine and patterns | 3, 12 |
| R4 portable, no Activity Player dependency | 2, 8 |
| R5 simulation is the main show; R6 LARA host protocol | 3 |
| R7 content changes live | 17 |
| R8 3D rigged Hazbot | 5 |
| R9 roams the surface; R10 Dot-grade control; R12 second character possible | 4 |
| R11 scripted, may speak | 11, 15 |
| R13 closed validated vocabulary; R16 tiers; R25 presenter | 2, 9 |
| R14–R15 three sources, model optional | 11, 12, 18 |
| R17 (amended) highlight regions inside the simulation's own rendering | 0, 8, 10 |
| R18 holds (as ruled in OD2) | 9, 13 |
| R19 coexist with coachmarks | Decision K5 (no coachmarks runs) |
| R20 manipulable from first moment; R22 cover/uncover; R23 soft coverage | 13 |
| R21 rungs mirror Concord's eleven (rule-sets as ruled in OD1) | 6, 12, 14 |
| R24 nonverbal guidance, first-fire reward | 15 |
| R26 evidence record | 7 |
| R27 student marking | 16 |
| R28 no ask-the-companion channel | Scope; 18 |
| R29 direct the view | 10 |

## Scope Boundaries

- No push, fork, issue, comment, pull request, or `gh`/GitHub-connector command
  against any `concord-consortium` repository. No request for Zeplin access.
- No public deploy and no public git remote for this repository.
- No request at runtime or in tests to any `concord.org` or `concordqa.org` host.
- No Activity Player or CLUE delivery; no animal family; no notebook, storyboard,
  teacher report or learning card.
- No channel for the student to ask the companion questions (R28).
- No controls of our own driving the simulation (origin D2, third layer).
- No change to or republication of coachmarks or the analysis engine.

## Verified upstream facts

`wildfire-model` at `10193cc` unless noted. "Runtime-proved in Unit 1" marks what
is still a source reading.

- `window.sim` (the `SimulationModel`) and `window.test` are assigned
  unconditionally (`src/models/stores.ts:33-37`). Runtime-proved in Unit 1.
- Cells: grid `x`,`y`, `fireState`, `elevation` including fire-line depth
  (`src/models/cell.ts`). Terrain mapping: plane `PLANE_WIDTH` × `planeHeight`,
  cells are vertices, row flipped (`gridHeight-1-cell.y`), z =
  `elevation·ftToViewUnit`, up is +Z (`src/components/view-3d/terrain.tsx:24,260-270,364-371`;
  `helpers.ts:3-11`). So world = (x/(gridWidth−1)·PLANE_WIDTH,
  y/(gridHeight−1)·planeHeight, elevation·ftToViewUnit).
- The build serves from a sub-path: no `output.publicPath`; data files resolve
  through `publicUrl()` (`webpack.config.js`, `src/public-url.ts`). It loads two
  Google Fonts stylesheets (`src/index.html:9-10`). `npm run build:webpack`
  bundles without lint.
- LARA use is exactly `getInitInteractiveMessage`, `setInteractiveState`,
  `flushStateUpdates`, `setSupportedFeatures`, `unlockQuestions`, `log`
  (`src/interactive-state.ts:1-3`, `src/log.ts:1`). The host must send
  `initInteractive` with `mode:"runtime"` on every `hello`; the log payload is
  `{action, data}`; `interactiveState` may be the strings `"nochange"`/`"touch"`
  (`activity-player/.../iframe-runtime.tsx:180,192-196,509-511`;
  `managed-interactive.tsx:360-362`).
- `src/hazbot/engine/` imports only itself and React; the parser is hand-written.
  An engine is constructible from parts without the singleton —
  `src/hazbot/wildfire/replay-fixture.test.ts:7-14` does it. `log.ts:19-24` adds
  `at: Date.now()` only on the engine side. The matched category is logged only
  on `HazbotButtonClicked` (`src/components/hazbot-button.tsx:326-334`).
- Rule-set feedback addresses a page we do not show: "Scroll up!", "the
  instructions under 'Drought Investigation'", "match the photos", "ask your
  teacher" (`src/hazbot/rule-sets/23.ts:12,22,37,23`; similar in 24–35).
- Fullscreen: `screenfull.request()` fullscreens the iframe document
  (`src/components/bottom-bar.tsx:43-53`); the button renders only when
  `screenfull.isEnabled`, which needs `allowfullscreen` on the iframe.
- Only ten controls carry anchor test ids, three inside Setup
  (`src/hazbot/wildfire/anchor-testids.ts`). Drought, vegetation and terrain
  controls have none.
- In Dot (`/Users/chaddorsey/Dropbox/dev/codap-spirit-animal/web/src`):
  `stage.js`, `character.js`, `emotes.js`, `props.js`, `demo/cursor.js`,
  `demo/timeline.js` import only three.js and each other. `stage.js` is sized to
  the viewport. `character.js` loads `/axolotl.glb` and `/clips.json`;
  `emotes.js` loads a font file; `demo/demo-lang.js` imports
  `demo-script.schema.json`. `behavior-engine.js` and `whisker.js` are NOT ported.

## Key Technical Decisions

- **K1. Same-origin hosting plus a one-purpose private patch.** The surface
  builds the pinned simulation and serves it from its own origin in an iframe
  without `allowfullscreen` (so Concord's fullscreen button does not render and
  cannot strip our overlays). **Corrected 2026-11-20 (Unit 3, measured):** omitting
  `allowfullscreen` is not enough for a same-origin iframe — the Permissions
  Policy default for `fullscreen` is `'self'`, `document.fullscreenEnabled`
  stayed true inside the frame, and the button rendered on the first e2e run.
  The iframe now also carries `allow="fullscreen 'none'"`; `sim-boots.spec.ts`
  asserts `fullscreenEnabled === false` and no `[title="Toggle Fullscreen"]`
  element inside the frame. See `docs/completion/U3.md`. Patch `0001` exposes the live camera on `window`
  unconditionally — a few additive lines, the first entry in the series R2
  describes. Patch `0002` is the highlight hook (K12). No third patch is planned. Rejected: `?cameraSettings=true` (adds a debug panel, enables
  panning, changes framing); reading the react-three-fiber store (module-private
  in the bundle); re-deriving the pose from constants (fragile).
- **K2. The bridge returns plain data only** — numbers, strings, arrays; never a
  live object from the iframe, never a three.js object. Camera matrices cross as
  number arrays. This is what keeps a later message-based bridge possible and
  keeps the two three.js versions apart. No interface/implementation split and no
  provider registry is built now (review: abstraction for code not being written).
- **K3. Blocking is two parts.** Visual and pointer blocking by an element on the
  surface; keyboard and assistive-technology blocking by setting `inert` on the
  anchored element inside the iframe through the bridge, re-applied after
  re-renders and iframe reloads. "No simulation model state is mutated" is the
  rule; the simulation's DOM is touched.
- **K4. A rung change reloads the iframe** with the rung's URL, only between
  runs. The host re-handshakes, re-installs blocking, and evidence sequence
  numbers continue. No in-place change is attempted.
- **K5. One Hazbot. Concord's in-simulation Hazbot never appears.** Each rung
  URL is Concord's parameters with `hazbotRules` removed; the rule-set id is kept
  in rung data for the host engine. Consequences, all intended: no second Hazbot
  speaking before ours; no coachmarks popovers inside the iframe (so no draw-order
  problem and no tour gating on a covered control); the simulation never declares
  `questionGating`, so the surface owns its own locks. Cost, stated plainly:
  coachmarks is not exercised by this plan, and "Show me" tours are re-realised
  through our vocabulary. Host-level coachmarks with virtual anchors is a later
  candidate. The `coachmarks` mirror is dropped from the lock file.
- **K6. Rules source = an engine constructed on the host per rung**, following
  `replay-fixture.test.ts`, never importing `engine-singleton.ts`; defaults built
  from the rung's parameters, never from `window.location`; `action`→`name` and
  `at` stamped on arrival; discarded on rung change. Rejected for now: a patch
  exposing the in-simulation engine — K5 removes that engine's button, and a host
  engine is the extraction upstream already plans.
- **K7. One record.** The evidence record is the dispatcher's only log.
- **K8. Covers and holds look different.** Both use the shield mechanism. A cover
  reads as "something will be here" (a visible sealed tile, not an erased gap)
  and belongs to the activity. A hold names its reason and its way out, and
  responds every time it is clicked. Neither ever swallows a click silently.
- **K9. Three packages, two apps.** `packages/contracts` (types only),
  `packages/stage` (the portable avatar), `packages/sim-host` (LARA host, bridge,
  geometry, blocking), `apps/activity` (surface, actions, sources, disclosure,
  evidence, rungs), `apps/model-proxy`. Rejected: nine packages (review:
  premature for a demonstration); one app with no packages (the avatar and the
  host are the two pieces with a real second home).
- **K10. TypeScript, npm workspaces, Vite, Vitest, Playwright.** Every Playwright
  test installs a network guard that fails on any request not to localhost,
  `fonts.googleapis.com` or `fonts.gstatic.com`.
- **K12. Attention is drawn inside the interface, not on top of it.** To point
  out a region such as a burn, the simulation's own terrain rendering changes:
  the region's cells are tinted, their boundary cells are coloured as an outline,
  or they blink. Hazbot looks at and points toward the region while this
  happens; nothing is drawn over the simulation by our canvas (2026-12-01: the family's figures and
  signs are an owner-ruled exception, plan 003 amendment 68). This needs a
  second private patch, because the default terrain is per-cell vertex colours
  computed in `updateColors` (`src/components/view-3d/terrain.tsx:117-157`) with
  no hook, and the shader path with uniforms is used only when the vegetation key
  is shown (`terrain.tsx:281-282`). Patch `0002` adds one thing: a per-cell
  colour override the terrain consults in both render paths, set and cleared
  from outside, plus a redraw trigger that touches no experiment state. The
  host computes which cells (a region, or its boundary) and what colour; blink is
  the host setting and clearing on a timer. This hook is the most natural
  upstream pull request in the project. Rejected: a stroke on our overlay
  (owner, above); driving existing shader uniforms such as `uBurntColor` (only
  affects the textured path, and cannot single out one region).
- **K11. Model calls go through a local proxy** holding the key. Nonzero spend,
  confined to Unit 18.

## Owner decisions ruled on 2026-11-20 (formerly OD1 and OD2)

- **OD1 — rule-sets judge compliance with page instructions the surface does not
  show. Ruled:** onboarding runs on rung 1's configuration with the rules source
  silent, driven by exploration coverage alone. In the inquiry phase a rung states
  its task as an `activity` prompt written by us, and only then is its rule-set
  live. Feedback text is re-authored per category in our own mapping; a category
  with no mapping emits nothing. Not chosen: dropping the rule-sets; showing
  Concord's page text verbatim.
- **OD2 — holds versus the trust principle. Ruled:** the gate tier is presented
  by `activity` only, never by Hazbot; the model may not impose holds; every hold
  states its reason and a release the student can reach, and has a maximum
  duration. Not chosen: no holds at all; holds by Hazbot.

## Interaction defaults (owner may overrule; chosen so builders do not invent them)

| Question | Default |
|---|---|
| Where Hazbot rests | Lower-left of the simulation frame, off the terrain, idle loop |
| Keep-out | Never over the control in use, the cursor's neighbourhood, a spark being placed, or the burning front |
| Quieting Hazbot | Clicking Hazbot sends it home and silences `say` from `hazbot` until clicked again; `activity` prompts unaffected |
| Missed speech | The last three bubbles are re-readable from Hazbot's home position |
| Covered control | Visible sealed tile; a click makes it shake once |
| First-fire order | Fire ends → celebration → pause → Setup uncovers → pause → Hazbot enters and looks at the burn, then at Setup |
| Drawing attention to a region | Tint by default; outline when the boundary is the point; blink only briefly (three cycles) and never under reduced motion. Cleared when the student next acts on the simulation |
| Rung change | Offered as a tile the student presses; never automatic. Last canvas frame held during reload. Controls uncovered on an earlier rung stay uncovered |
| Marking mode | Entered from a tool on the surface; tinted frame and "paused" badge; Esc or Done exits; simulation stays paused until the student resumes; undo and clear; Hazbot goes home and holds still; a finished mark settles onto its region |
| View moved by Hazbot (R29) | Never while the student is dragging; a "back to my view" button appears and restores the student's pose |
| Reduced motion | Roaming fades instead of flying; strokes draw at once; cues are static |
| Assistive text | Every nonverbal action writes a text equivalent to a polite live region; this text is exempt from the no-words-before-first-run rule |

## Implementation Units

Each unit ends by writing `docs/completion/U<n>.md`: what was built, test output,
anything that failed and why.

### Wave 0 — sequential, one agent each

- [x] **Unit 0: Workspace, pinned mirror, patch series, no-notify guard**

**Requirements:** R1, R2 · **Dependencies:** none
**Files:** `package.json`, `tsconfig.base.json`, `.gitignore`, `upstream.lock.json`
(`wildfire-model@10193cc` only), `scripts/upstream-sync.mjs`,
`scripts/build-sim.mjs`, `scripts/check-no-notify.mjs`,
`patches/wildfire-model/0001-expose-camera.patch`,
`patches/wildfire-model/0002-highlight-hook.patch`, `patches/README.md`;
test `scripts/check-no-notify.test.mjs`
**Approach:** One clone at `upstream/wildfire-model` (git-ignored), shared by all
worktrees through an absolute path in `HAZBOT_UPSTREAM`; sync is a no-op when the
pinned commit is present. Every remote's push URL is set to an unusable value.
Patches apply in order onto the pinned commit. `build-sim` runs `npm ci` then
`npm run build:webpack` in the clone and copies `dist/` whole to
`apps/activity/public/sim/`. The guard fails if any repository under the
workspace has a push URL containing `concord-consortium`, or if host source or
built host output contains `concord.org` or `concordqa.org`. `INVENTORY.md` is
updated: rule-set 54's removal is documented upstream; the camera correction.
**Tests:** sync leaves HEAD at the locked commit plus the series; sync twice is
identical; a clone with a real push URL fails the guard and is named; a patch
that does not apply fails sync naming the file and leaves the clone at the pin; a
host file containing `logger.concord.org` fails the guard.
**Done when:** guard exits 0; `apps/activity/public/sim/index.html` exists;
`git -C upstream/wildfire-model remote get-url --push origin` does not contain
`github.com`.

- [x] **Unit 1: Walking skeleton — prove the load-bearing premises at runtime**

**Requirements:** R4, R6, R17, R22 · **Dependencies:** 0 (both patches applied)
**Files:** `spikes/skeleton/{index.html,probe.ts}`, `spikes/skeleton/skeleton.spec.ts`,
`fixtures/skeleton-results.json`, `fixtures/log-stream-rung1.jsonl`,
`docs/spikes/2026-walking-skeleton.md`
**Approach:** Throwaway code, one page, the real built simulation at rung 1's
URL. Seven probes, each recorded pass/fail with its evidence:
1. A `log` message from the simulation reaches a bare iframe-phone parent.
2. `[data-testid="start-button"]` inside the iframe resolves to a page rectangle
   that contains the pixel Playwright clicks to start a run.
3. Grid cell (60,40) projected through the patched camera to a page pixel; in
   spark-placement mode a click at that pixel yields `sim.sparks[0]` within 2
   cells of (60,40). Repeated for (20,20) and (100,70).
4. With `inert` set on the Start button inside the iframe, Tab-then-Enter and a
   click both leave `sim.simulationStarted` false; removing `inert` restores both.
5. With `hazbotRules=23` added for this probe only: a host-constructed engine
   fed the captured log stream selects the same category id that the
   simulation's `HazbotButtonClicked` payload reports. The stream is saved as the
   fixture, and must contain at least one such click.
7. With cells (58..62, 38..42) passed to the patch-`0002` hook in a colour far
   from the terrain's, a screenshot pixel at the projection of cell (60,40)
   differs from the pre-highlight pixel by at least 40 in some RGB channel, the
   pixel at cell (20,20) differs by at most 10, and after clearing the (60,40)
   pixel is within 10 of its pre-highlight value. Run once with the vegetation
   key off and once with it on.
6. The same page served cross-origin (a second localhost port): record which of
   probes 1–4 still pass. Expected: 1 only. This is the compatibility ledger's
   measurement, not a gate.
**Done when:** `fixtures/skeleton-results.json` exists with a boolean per probe;
probes 1–4 and 7 are true; probe 5 is true or its failure is diagnosed in the
spike document; probe 6 lists four booleans. **If any of probes 1–4 or 7 is
false, stop the build: bail out and report — do not decide.**

- [x] **Unit 2: Contracts**

**Requirements:** R13, R16, R25 · **Dependencies:** 1
**Files:** `packages/contracts/src/{actions.ts,evidence.ts,bridge.ts,shield.ts,rung.ts,index.ts}`;
test `packages/contracts/src/contracts.test.ts`
**Approach:** Types and constant tables only, no behaviour: the action vocabulary
with a tier per action (`indicate`, `view`, `annotate`, `gate`, `operate`,
`edit`); `presenter: 'hazbot' | 'activity'` required on every action that shows
words; evidence entry kinds; the bridge's plain-data shapes; the shield's API;
the rung shape. Frozen before any parallel wave so parallel units do not each
invent them. The default permissions table has `operate` off for every source.
**Tests:** every vocabulary action has exactly one tier; every word-bearing
action's type requires `presenter` (type-level test); the default permissions
table denies `operate` for `script`, `rules`, `model`.
**Done when:** `tsc --noEmit` passes and no file in the package exports a function.

### Wave 1 — parallel

- [x] **Unit 3: LARA host and the surface** (`packages/sim-host/src/lara/`, `apps/activity/`)

**Requirements:** R3, R5, R6 · **Dependencies:** 2
**Files:** `packages/sim-host/src/lara/{host.ts,messages.ts}`,
`apps/activity/{index.html,vite.config.ts,src/main.ts,src/surface.ts,src/sim-frame.ts}`;
tests `packages/sim-host/src/lara/host.test.ts`, `apps/activity/e2e/sim-boots.spec.ts`
**Approach:** Host implements the messages listed under Verified upstream facts
over `iframe-phone`. The surface gives the simulation most of the viewport, with
a prompt area that starts empty. The orchestrator owns `main.ts`; units register
through a single `registerFeature()` call the orchestrator adds at merge.
**Tests:** `initInteractive` with `mode:"runtime"` is sent on every `hello`,
including after reload; `{action,data}` log messages reach the event stream in
order as `{name,data,at}`; `"nochange"` and `"touch"` are not stored as state;
state sent then reloaded returns in the next init; an unknown message is recorded
and ignored; e2e — the real simulation boots, occupies at least 70% of viewport
height at 1280×800, the prompt area has zero child elements, and starting a run
puts a `SimulationStarted` event on the stream.

- [x] **Unit 4: Stage port with a placeholder character** (`packages/stage/`)

**Requirements:** R9, R10, R12 · **Dependencies:** 2 (built against a bare test page)
**Files:** `packages/stage/src/{stage.ts,character.ts,emotes.ts,props.ts,timeline.ts,cursor.ts,speech.ts,rig-contract.ts}`,
`packages/stage/public/{placeholder.glb,placeholder-clips.json,font.json}`,
`packages/stage/test-page/index.html`; tests `timeline.test.ts`,
`rig-contract.test.ts`, `e2e/stage.spec.ts`
**Approach:** Convert the Dot modules named under Verified upstream facts to
TypeScript without behavioural change. The stage stays viewport-fixed and takes
viewport coordinates. Characters are instances, not a singleton. `rig-contract.ts`
states required clips and that body clips never key eye bones. `speech.ts` is a
DOM bubble at the head point, a polite live region, rendering only
`presenter:'hazbot'` text. Canvas is `pointer-events:none`.
**Tests:** timeline at fixed times gives identical positions on two runs;
`moveTo(x,y)` ends with the foot point within 2 px after a resize; a GLB missing
a required clip is rejected naming the clip; a click under the canvas reaches the
element beneath; WebGL context loss reports degraded and does not throw.

- [x] **Unit 5: 3D Hazbot** (`assets/hazbot/`)

**Requirements:** R8, R10, R11 · **Dependencies:** 4's `rig-contract.ts`
**Files:** `assets/hazbot/reference/*.svg` (copied from
`upstream/wildfire-model/src/assets/bottom-bar/`),
`assets/hazbot/blender/{01_build_model.py,02_build_clips.py}`,
`assets/hazbot/hazbot.glb`, `assets/hazbot/clips.json`, `docs/HAZBOT-CHARACTER.md`;
test `packages/stage/src/hazbot-glb.test.ts`
**Approach:** Scripted Blender build following Dot's pipeline. Clips: idle,
travel, point, look-hold, speak, indicate-region, react-positive, react-concern,
celebrate, go-home. The SVGs show one view, so depth, back and sides are
invented; the character document lists every invented feature and carries Dot's
"interruptible by design" rule and the interaction defaults as binding. Likeness
is owner-judged and is **not** a completion gate.
**Tests:** passes the rig contract with all ten clips; no body clip has tracks on
eye bones; `hazbot.glb` is under 3,000,000 bytes.

- [x] **Unit 6: Rungs** (`apps/activity/src/rungs/`)

**Requirements:** R21 · **Dependencies:** 2
**Files:** `apps/activity/src/rungs/{rungs.json,rungs.ts}`; test `rungs.test.ts`
**Approach:** Extract once from `docs/inputs/concord-sequence-830.json` and check
in the result: per rung, source activity and page, title, parameters with
`hazbotRules` removed (K5), and `ruleSet`.
**Tests:** exactly 11 rungs in sequence order; first has `preset`
`plainsTwoZone` and `ruleSet` `"23"`; last has `preset` `fiveTownsThreeZone` and
`ruleSet` `"54"`; for every rung, parameters plus `hazbotRules=<ruleSet>` equal
the saved sequence file's parameters key for key; no rung's parameters contain
`hazbotRules`.

- [x] **Unit 7: Evidence record** (`apps/activity/src/evidence/`)

**Requirements:** R26 · **Dependencies:** 2
**Files:** `apps/activity/src/evidence/{record.ts,store.ts,runs.ts,export.ts}`,
`fixtures/evidence-two-runs.jsonl`, `fixtures/evidence-two-runs.runs.json`;
tests `record.test.ts`, `runs.test.ts`
**Approach:** Append-only entries with a gap-free sequence number, kinds from
contracts. Browser storage with an in-memory fallback marked "not persisted".
Export as JSON Lines. `runs.ts` derives one record per completed run: setup,
duration, area burned per zone, supports given during it.
**Tests:** `runs.ts` over the two-run fixture produces exactly the committed
JSON; a restart before the run ends yields no run record and one `abandoned`
entry; sequence numbers stay gap-free across a simulated reload; with storage
unavailable the session is marked not persisted.

### Wave 2 — parallel

- [x] **Unit 8: Bridge and geometry** (`packages/sim-host/src/bridge/`)

**Requirements:** R4, R17 · **Dependencies:** 1, 3
**Files:** `packages/sim-host/src/bridge/{reach-in.ts,anchors.ts,regions.ts,projection.ts,blocking.ts,camera.ts,highlight.ts}`,
`fixtures/grid-burnt-block.json`; tests `regions.test.ts`, `projection.test.ts`,
`plain-data.test.ts`, `apps/activity/e2e/{upstream-contract.spec.ts,geometry.spec.ts}`
**Approach:** `reach-in.ts` is the only file touching `contentWindow` and
resolves it fresh on every call (Dot's stale-document bug). `regions.ts` is a
pure function from cell state to named regions (`burned`, `burning`, zones,
sparks, towns) with outlines, recomputed when `cellsStateFlag` changes.
`projection.ts` implements the mapping under Verified upstream facts, to the
canvas rectangle inside the iframe plus the iframe's rectangle. `blocking.ts`
applies and re-applies `inert`. `camera.ts` reads pose as numbers, and writes a
pose for R29. `highlight.ts` passes cell lists and colours to the patch-`0002`
hook; `regions.ts` also returns each region's boundary cells for outlines.
**Tests:** a burnt block yields one `burned` region whose bounds equal the
block's; two disjoint blocks yield two components, largest first; no burnt cells
yields no `burned` region; a missing test id returns not-found, never a zero
rectangle; every bridge return value survives `structuredClone` unchanged;
e2e contract — at rung 1's real URL the camera global, `sim.cells[0].fireState`,
`sim.cellsStateFlag` and all ten test ids exist; e2e geometry — the three cells
from Unit 1 project within 2 cells by the same spark-placement check, and again
after the camera is orbited.

- [x] **Unit 9: Dispatcher** (`apps/activity/src/actions/`)

**Requirements:** R13, R16, R18, R25 · **Dependencies:** 2, 7
**Files:** `apps/activity/src/actions/{validate.ts,dispatcher.ts,permissions.ts,holds.ts,predicates.ts}`;
tests alongside; `apps/activity/src/actions/import-graph.test.ts`
**Approach:** The single gate. Validates against contracts, checks tier × source
permission, queues, and appends every dispatched, rejected and expired action to
the evidence record. Holds require a `reason`, an `until` naming a registered
predicate over the event stream, and a maximum duration; a hold whose predicate
needs a control that is currently covered or held is rejected.
**Execution note:** test-first.
**Tests:** unknown type, missing parameter, unknown target — each rejected with a
reason and nothing realised; a tier that is off is rejected as not permitted;
`operate` is rejected under default permissions for every source; a `say` with
no `presenter` is rejected; a hold without `reason`, `until` or maximum is
rejected; a hold on Start `until` setup-changed-then-run while Setup is covered
is rejected; that hold releases on a setup change followed by a run start and not
on a run start alone; it expires at its maximum and the record says expired, not
released; two holds on one anchor count two until both end; the import-graph
test fails if any realiser module is imported from anywhere but `dispatcher.ts`.

### Wave 3 — parallel. Ends at milestone M1.

- [x] **Unit 10: Highlight a region inside the simulation; direct the view**

**Requirements:** R17, R29 · **Dependencies:** 4, 8, 9
**Files:** `apps/activity/src/realisers/{highlight.ts,view.ts,restore-view.ts}`;
tests `highlight.test.ts`, `apps/activity/e2e/{highlight-burn.spec.ts,view.spec.ts}`
**Approach:** `highlight` takes a region name and a style — `tint`, `outline` or
`blink` — and realises it through the bridge's `highlight.ts` (K12). Blink is a
host timer with a fixed cycle count and a test hook that forces the phase.
Hazbot's part is a separate, ordinary action: look at and point toward the
region's projected centre from outside it. `view` moves the simulation camera to
frame a region; it is refused while a pointer is down on the simulation; after it
runs a "back to my view" button appears and restores the pose captured before.
**Tests:** e2e, after a run to burn-out on rung 1 with a spark at cell (60,40):
`highlight burned tint` changes the screenshot pixel at a burned cell by at least
40 in some RGB channel and an unburned cell's pixel by at most 10; `outline`
changes a boundary cell's pixel by at least 40 and an interior burned cell's by
at most 10; `blink` forced on then off reproduces the tint and the baseline;
clearing returns the burned pixel to within 10 of baseline; a restart clears the
highlight without error; under `prefers-reduced-motion` a `blink` request is
realised as `tint`; a `view` action dispatched during a pointer-down on the
simulation is rejected and recorded; after a `view` action the restore button
exists, and pressing it returns the camera pose to within 1e-3 and removes it.
**M1 — first thing worth showing:** the character crosses the surface to the
real simulation, turns to the burn, and the burn lights up in the model itself.

- [x] **Unit 11: Script source** — port `demo/demo-lang.js` and its schema, with
  verbs retargeted to the vocabulary plus `wait for <predicate>` and `on <event>`.
  Files `apps/activity/src/sources/script/{language.ts,runner.ts,schema.json}`,
  `apps/activity/src/scripts/fixture-cross.hazbot`. Dependencies: 9. Tests: three
  lines yield three actions in order; `wait for sim.runEnded` suspends until the
  event; an unknown verb fails at parse with its line number and nothing runs; a
  script cancelled mid-wait leaves no hold. (R11, R14, R15)

### Wave 4 and later — outlined; detailed before they start, in light of what Units 0–11 found

**Note added 2026-11-20.** A pedagogical engine is now being designed on top of
Units 0–11: see `docs/brainstorms/2026-11-20-pedagogical-engine-requirements.md`
(draft for owner review) and the source catalog it rests on,
`docs/research/pedagogy/README.md`. Its section 10 says how Units 12–18 below would
be re-cut. Until a governing plan replaces this outline, Units 12–18 stand as
written and remain not started. Two owner rulings of 2026-11-20 change facts stated
elsewhere in this plan: a third upstream patch (highlighting inside the simulation's
graph) is approved, and opening the graph is a view-tier action, not operate.

- [ ] **Unit 12: Rules source** (K6; R3, R14, R15, R21). Dependencies: 6, 9, and
  Unit 1's probe 5. One engine per rung; a lesson-owned category→actions mapping;
  on every recorded divergence between host selection and any upstream-reported
  category, an evidence entry. Fable for construction, Opus for mapping.
- [ ] **Unit 13: Shield, covers, holds presentation, exploration coverage**
  (K3, K8; R18, R20, R22, R23). Dependencies: 8, 9. `coverage.ts` is a pure fold:
  controls touched, values tried per variable, runs completed, per rung;
  `targets.ts` holds hand-tuned weights and a threshold. Setup's inner controls
  have no test ids, so this unit adds our own selectors and extends the contract
  spec to check them. Spark and Start are never covered on rung 1.
- [ ] **Unit 14: Rung transitions** (K4; R21). Dependencies: 6, 13.
- [ ] **Unit 15: Onboarding choreography** (R11, R24). Dependencies: 5, 11, 13.
  Must assert before first `runEnded`: zero `say` actions, zero text nodes in the
  prompt area.
- [ ] **Unit 16: Student marking** (R27). Dependencies: 8, 10, 7. Named fixture
  strokes map to exact expected region lists.
- [ ] **Unit 17: Surface editing and the inquiry arc** (R7, D1). Dependencies:
  11, 16. Input fields emit student events into the stream and record; the
  inquiry phase is a script over existing actions with `presenter:'activity'`.
- [ ] **Unit 18: Model source** (R14, R15, R28). Dependencies: 12–17. Nonzero
  spend. A recorded-response mode makes tests free.

## Execution order and model allocation

Fable 5.2 orchestrates (origin D9). Units in a wave run in parallel, each in its
own git worktree with `HAZBOT_UPSTREAM` pointing at the one shared clone and
built simulation. Each unit owns the files it lists and no others; the
orchestrator owns root `package.json`, the lockfile and `apps/activity/src/main.ts`.
An agent's report is a claim: the orchestrator runs the unit's tests itself
before ticking its box. No agent prompt may include `gh` or GitHub tools.

| Wave | Units | Model |
|---|---|---|
| 0 | 0 → 1 → 2 (sequential) | 0 Sonnet 5.5 · 1 Fable 5.2 · 2 Fable 5.2 |
| 1 | 3 · 4 · 5 · 6 · 7 | 3 Opus 5.5 · 4 Opus 5.5 · 5 Fable 5.2 · 6 Haiku 5.5 · 7 Sonnet 5.5 |
| 2 | 8 · 9 | 8 Fable 5.2 (`regions.ts` Sonnet 5.5) · 9 Fable 5.2 |
| 3 | 10 · 11 | 10 Opus 5.5 · 11 Sonnet 5.5 |
| 4+ | 12–18 | set when Units 0–11 are complete and their completion notes are read |

Fable takes the skeleton, contracts, the avatar, the bridge and the dispatcher:
architecture, the character, and code where a subtle error is a highlight in the
wrong place or a student locked out. If a unit proves harder than its tier, the
orchestrator re-runs it one tier up and says so in the completion note.

## Risks

- **Accidental upstream contact** — one shared clone, push URLs disabled, the
  guard, the per-test network guard, no GitHub tools in agent prompts.
- **Two patches now, and `0002` touches rendering code.** It is the riskier of
  the two; Unit 1 probe 7 proves it in both render paths before anything depends
  on it.
- **The camera patch drifts** when the pin moves — the runtime contract spec fails first.
- **`inert` undone by a React re-render** — re-applied on mutation; Unit 1 probe 4 proves the base case only.
- **Hazbot's depth is invented** from one view.
- **Covers look masked rather than grown**, and a rung change swaps the whole
  landscape, so real disclosure rests on covers. If that reads badly on screen it
  is the evidence for the rejected third layer — report it, do not build it.
- **Coverage thresholds are guesses** until someone watches students.
- **The model sees written responses and the record is durable**, while the
  philosophy document calls what students tell the companion "inside baseball".
  Named as a tension (origin D5 defers it); not resolved here.

## Alternatives considered and closed

Avatar inside a `wildfire-model` fork; a mock simulation; rules-only or
scripts-only; model as wording source only; model with free rein; our own control
chrome; a chat input; porting Dot's exploration-classifier code; GitHub forks;
submodules; `ui.readOnly` for holds; `?cameraSettings=true`; in-place rung change
through `sim.load`; a z-index fix for coachmarks; nine packages; a source-text
contract test; a generator for the rung file; a stroke drawn on our overlay to
circle a region.

## Sources

Origin `docs/brainstorms/2026-11-19-hazbot-avatar-requirements.md`; `INVENTORY.md`;
`docs/inputs/`; upstream `github.com/concord-consortium/wildfire-model` @ `10193cc`
(read-only); prior art `/Users/chaddorsey/Dropbox/dev/codap-spirit-animal`.
