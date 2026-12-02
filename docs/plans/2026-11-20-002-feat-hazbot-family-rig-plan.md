---
title: "feat: rig the Hazbot family — shared skeleton, mannequin, three characters, signs"
type: feat
status: active
date: 2026-11-20
origin: docs/design/family/README.md
---

# feat: rig the Hazbot family

**This document governs.** A goal statement written from it is a pointer; where
the two differ, this document wins.

## Start here

Paths are relative to `/Users/chaddorsey/Dropbox/dev/hazbot`. Read in order:

1. `docs/design/family/README.md` — what the family is, every owner decision,
   the state of each character.
2. `docs/design/family/STYLE.md` — design language and body plan.
3. This plan.
4. `docs/design/family/rig/FAMILY-RIG.md` and `family-rig-contract.md` — the rig
   specification. **Parts of it are overruled by this plan; see "What this plan
   overrules".** Read it for everything else.
5. `docs/completion/U4.md` and `U5.md`, `packages/stage/src/rig-contract.ts`,
   `assets/hazbot/blender/01_build_model.py` and `02_build_clips.py` — the stage
   and the Hazbot build this extends.

Progress is read from the unit checkboxes, each unit's named tests, and
`docs/completion/F<n>.md`.

**Current work (2026-11-29): "Family-ready pass" below** — owner decisions
FR-1..FR-8 and the follow-on task list `docs/HANDOFF-FAMILY-READY.md`.

## Paused 2026-11-20 — resumed and COMPLETED 2026-11-20 (historical; see the unit checkboxes)

The goal `docs/GOAL-FAMILY-F0-F6.md` was paused by the owner when the Fable 5.2
usage limit was hit (resets 2026-11-26 20:00 America/New_York). All work is in
git worktrees OUTSIDE the main checkout, because another session commits on
`main` in `/Users/chaddorsey/Dropbox/dev/hazbot`. Nothing has been merged to
`main` yet.

| Branch | Worktree | State |
|---|---|---|
| `family` | `/Users/chaddorsey/.hazbot-worktrees/family` | Integration branch. F0 and F1 done and ticked; F3's GLB merged (`baabc7c`); amendments recorded (`8bdaee8`). |
| `family-f2` | `/Users/chaddorsey/.hazbot-worktrees/f2` | F2 stage support, WIP commit `2ba2a20`. Agent (Opus 5.5) stopped before reporting: UNVERIFIED, no `docs/completion/F2.md`. Already contains `family` (merged in), so the chick is available to it. |
| `family-f3` | `/Users/chaddorsey/.hazbot-worktrees/f3` | Chick, `669ecd0`, merged into `family`. Worktree can be removed. |
| `family-f4` | `/Users/chaddorsey/.hazbot-worktrees/f4` | Crocodile: nothing saved; the agent stopped before writing files. Start over. |
| `family-f5` | `/Users/chaddorsey/.hazbot-worktrees/f5` | Rabbit, WIP commit `091fbdb`: only `assets/family/rabbit/spec.json` (unbuilt, untested). |

To resume, in order:
1. **F2** (Opus 5.5, no Fable needed): in the `f2` worktree, finish and verify
   unit F2 against its metrics, including the orchestrator's addition: SignProp
   reads `sign.clear` (Amendment F3-a), clips that un-stow a prop start without
   a cross-fade (F3-b), and the same e2e checks also pass with
   `?character=chick`. Write `docs/completion/F2.md`. Re-run
   `packages/stage` vitest, `tsc --noEmit` and Playwright yourself; restore
   `docs/completion/E2-shots/` if the e2e rewrites it. Merge into `family`;
   tick F2, and tick F3 once the chick's on-stage checks pass.
2. **F4 and F5** (Fable 5.2 per this plan, in parallel): crocodile in `f4`
   from scratch; rabbit in `f5` from its saved `spec.json`. Each follows the
   recipe in `docs/completion/F3.md` and amendments F0-a, F1-a..f, F3-a..d.
   Merge both into `family`, reconcile any library changes, rebuild every
   character, confirm shared clips byte-identical across all four.
   Running F4/F5 on Opus 5.5 instead would lower their model, which the plan
   permits only by the owner's decision (it was offered and not taken).
3. **F6** (Sonnet 5.5): line-up page and test on `family`.
4. Merge `family` into `main` by path-staged merge only when the owner asks,
   coordinating with the session working on `main`.

**Owner decision, 2026-11-20 (after the pause): continue on Opus 5.5.** The
remaining units — F2, F4 crocodile, F5 rabbit, F6 — and the orchestration are
run on Opus 5.5 instead of waiting for the Fable limit. This supersedes the
Fable 5.2 assignment for F4, F5 and the orchestrator. Everything built this way
is listed in `docs/completion/FABLE-REVISIT.md` as a candidate for a later Fable
refinement pass, which revises a character's `spec.json` and `clips_<name>.py`,
rebuilds, and re-runs that character's tests and the F6 line-up. Shared bones,
the required node names and the 24 shared clips are fixed and are not revisited
that way.

## Where things stand (2026-11-20)

- The first goal (`docs/GOAL-HAZBOT-U0-U11.md`) is complete: Units 0–11 are
  ticked in `docs/plans/2026-11-19-001-feat-hazbot-roaming-avatar-plan.md`.
  Hazbot exists in 3D: `assets/hazbot/hazbot.glb` (728,244 bytes, 21 bones,
  eleven clips), built by a deterministic, data-driven Blender script with no
  `.blend` file. The stage loads it (`packages/stage/src/character.ts`).
- The family exists only as 2D sheets and specifications under
  `docs/design/family/`. Nothing is built in 3D.
- Sheets fit to build from: **chick** (one round), **crocodile** and **rabbit**
  (two rounds). Not fit: **hedgehog** (needs a redesign) and the **elephant**
  (replaces the rejected mole; not drawn).

## What remains in the family rigging work

1. A skeleton file both Hazbot and the family are held to.
2. A character build that takes one spec per character.
3. A featureless mannequin carrying the shared clips, on which the rig
   specification's unverified techniques are proved.
4. Stage support: per-character scale, the sign held at the side, the
   telescoping forearm, the pictogram card.
5. Three characters built: chick, crocodile, rabbit.
6. All of them on one stage beside Hazbot.
7. Later, outside this plan's goal: hedgehog and elephant (2D first, owner
   approval, then 3D); the rest of the clip library; springs; the group
   conductor and the reworked scramble; longer-answer sign layout.

## What this plan overrules in the rig specification, and why

Owner decisions made after `FAMILY-RIG.md` was written (all in
`docs/design/family/README.md`):

| Rig spec says | This plan says | Owner decision behind it |
|---|---|---|
| §1.3: joints at the STYLE.md plan; Hazbot's hips are about 7% high and Hazbot should be rebuilt to the plan | **The family skeleton is Hazbot's as built**, measured from `hazbot.glb`. Hazbot's joints do not move. | "Where the two differ, the family is changed to cohere with Hazbot, never the reverse." |
| OQ-1: rebuild Hazbot | Hazbot is rebuilt only to ADD bones that carry no geometry (`tele_L/R`, `grip_L/R`), with a pixel comparison proving nothing visible changed | "Rebuild if no noticeable visual issue; otherwise discuss." |
| §3.1: faces are a canvas texture; §3.2 eye bones as a data channel | **Faces are modelled exactly as Hazbot's**: the same face-building code, eye discs on `eye_*` bones, brow tubes on `brow_*` bones, tube mouth. The family therefore has `brow_L/R`. | "Hazbot's face should not change; it's well known." Same code is the surest way to match it. |
| §3.1: pictograms drawn on the canvas | A `screen_card` plane just in front of the glass, on its own bone, scale 0 at rest; the runtime textures it and scales the eye, brow and mouth bones to 0 while it shows | Follows from the row above; U5's note recommended a swappable screen. |
| §7.1–7.2: unlit stepped-ramp shader, runtime hull, `_OUTLINE_NORMAL` attribute | **Hazbot's look as built**: baked inverted hull, one lit material per palette tone | "The family should adopt the lit look." |
| §1.2: mirror sided clips at load | Bake both sides in the build, as Dot and Hazbot do | Removes an unverified premise at no cost. |
| §5: 37 shared clips, additive `posture`/`breath`, springs | 25 shared clips now (list below); additive layers and springs deferred; add-on chains move by authored clips only | Scope. |
| §8.5: shells built from two SVG silhouettes | Shells built from the build library's primitives, from a spec written by hand from the sheets | Scope; the sheets are reference, not machine input. |
| Step 3+: mole sixth | Mole is rejected; elephant replaces it, later | Owner. |

The rabbit's legs stay on the shared skeleton and read as long only in motion
(owner). The body may react beyond the face (owner).

## Scope boundaries

- Hazbot's face, proportions, palette and look do not change.
- No edit to the lists in `packages/stage/src/rig-contract.ts`.
- No hedgehog or elephant in 3D. No group conductor, no scramble. No change to
  `apps/activity` behaviour beyond a demo page.
- Everything in the first plan's boundaries still holds: nothing pushed, no
  Concord contact, no remote, no spend.
- Likeness to the sheets is the owner's judgement and is never a completion gate.

## Key technical decisions

- **FK1. One skeleton file.** `assets/family/skeleton.json` is extracted from
  `hazbot.glb`: every bone's name, parent and rest matrix. Family rigs must
  match it to 1e-5 for every bone they share. Characters differ by ONE uniform
  scale each, stored in a sidecar manifest (rig spec §1.5) — never by bone
  length, because glTF translation tracks are absolute and the exporter bakes
  every bone into every clip.
- **FK2. One build, one spec per character.** `assets/family/blender/` holds a
  library copied from the generic helpers in Hazbot's `01_build_model.py`
  (capsule, dome, superellipsoid, lathe, tube, patch, the face, the hull, the
  material maker, `strip_glb`) and a `build_character.py` driven by
  `assets/family/<name>/spec.json`. Hazbot's own script is touched only to add
  the bones in F0. Copying rather than importing keeps Hazbot's build
  independent; the duplication is accepted and noted.
- **FK3. Shared clips are embedded in every GLB**, byte-identical across
  characters (rig spec §1.6), because the stage loads one file and rejects it if
  a required clip is missing.
- **FK4. The 25 shared clips for now.** Required ten: `idle`, `travel`, `point`,
  `look-hold`, `speak`, `indicate-region`, `react-positive`, `react-concern`,
  `celebrate`, `go-home`. Added fifteen: `scramble-run`, `skid-stop`,
  `settle-shuffle`, `eager-idle`, `look-at-neighbour`, `react-surprise`,
  `change-of-mind`, `produce-sign`, `sign-hold`, `raise-sign`, `rest-sign`,
  `flip-sign`, `swap-hands`, `thrust-sign`, `blink`. Definitions in rig spec
  §5.1. Only `thrust-sign` may key `tele_*`.
- **FK5. Signs are a prop the stage owns.** A pole and a board built at runtime,
  attached to `grip_L` or `grip_R`. The board takes a width and height in cells
  and a texture, so a longer answer is a wider or taller board (owner: answers
  "may be somewhat lengthy"). How long answers are LAID OUT among five
  characters is group design and is not decided here.
- **FK6. Family behaviour is a subclass.** `FamilyCharacter extends Character`
  in a new file; `character.ts` is not edited unless a private member blocks it,
  in which case the smallest change is made and recorded.

## Implementation units

Each unit ends by writing `docs/completion/F<n>.md`: what was built, test
output, what failed and why, and every render looked at.

- [x] **F0: Skeleton file; sockets on Hazbot** — done 2026-11-20, commit `9e3f547` on branch `family`; tests re-run by the orchestrator (stage 56 passed; render diff 0 in all three views). See `docs/completion/F0.md`.

**Amendment F0-a (2026-11-20).** `tele_L/R` are SIBLINGS of `hand_*` under `arm_lower_*`, not links in the chain, because inserting them would change the hand's parent and rest translation, which `skeleton.json` pins. Consequence for F1 and F2: moving `tele_*` does not carry the hand. `thrust-sign` therefore translates `hand_*` along the forearm by the same amount it extends the telescope tube on `tele_*`; "only `thrust-sign` keys `tele_*`" still holds. `grip_*` are children of `hand_*` at the palm with local +Y to the front at rest; F2 may orient the pole from the socket as it needs.

**Dependencies:** none · **Model:** Opus 5.5 (four unweighted leaf bones and a file extraction; the pixel comparison is the safeguard, so the strongest model is not needed)
**Files:** `tools/extract-skeleton.mjs`, `assets/family/skeleton.json`;
modify `assets/hazbot/blender/01_build_model.py` (add `tele_L`, `tele_R`,
`grip_L`, `grip_R` to `SPEC`; no geometry); rebuild `assets/hazbot/hazbot.glb`,
`clips.json`; copy the current `assets/hazbot/renders/hazbot-{front,back}.png`
and a new side render to `assets/hazbot/renders-before/` BEFORE changing
anything; test `packages/stage/src/family-skeleton.test.ts`
**Approach:** Extract first, from the unmodified file. Then add the four bones:
`tele_*` between forearm and hand in the chain only if that leaves the hand's
rest matrix unchanged — otherwise as a sibling the family build uses; `grip_*`
as children of the hands at the palm. Re-render from the same cameras.
**Tests:** every bone in `skeleton.json` exists in the rebuilt `hazbot.glb` with
the same parent and a rest matrix equal within 1e-5; the four new nodes exist;
`packages/stage/src/hazbot-glb.test.ts` passes unedited; all eleven clips still
present with the same durations; no clip keys a new bone; for each of the three
views, every pixel of the new render differs from the `renders-before` copy by
at most 2 in every channel; the stage's Hazbot e2e specs still pass.
**Bail-out:** any pixel differs by more than 2 — restore the old files and
report. Do not adjust the camera, the tolerance or the model to pass.

- [x] **F1: Build library, mannequin, shared clips** — done 2026-11-20, commit `9e2d5c6` on branch `family`; tests re-run by the orchestrator (stage 119 passed, `tsc` exit 0; `mannequin.glb` 446,260 bytes). See `docs/completion/F1.md`.

**Amendments after F1 (2026-11-20), binding on F2–F6. Each is a reading the plan's own text forces, with its evidence in `docs/completion/F1.md`; none lowers a threshold.**
- **F1-a, height.** The mannequin's bounding box (1.742 units) is shorter than Hazbot's (about 2.008) because it has no helmet, so "on-screen height = manifest scale × Hazbot's" is measured on the SKELETON: the projected distance from the `root` origin to the `head` bone's origin, same measure on both characters, within 2 px.
- **F1-b, thrust.** The `thrust-sign` clip alone raises the grip socket 0.4594 units. The runtime `SignProp.thrust` also slides the pole up through the fist (rig spec assigns this to the runtime). The 40 px and 2 px thresholds are unchanged.
- **F1-c, blink.** `blink` keys eye scale; the runtime suspends it while the card shows.
- **F1-d, shared clips.** A character's `manifest.json` lists the shared clips it replaces (`replaces_shared`). Only `eager-idle` may be replaced. "Shared clips byte-identical" means every shared clip NOT so listed, compared with `compareSharedClips` from `packages/stage/src/family-contract.ts`; the test also asserts the replaced list is a subset of `["eager-idle"]`.
- **F1-e, open gap, not in this goal.** Shared `point`, `indicate-region` and `look-at-neighbour` are left-only, as Hazbot's are; the sided sign clips key both arms and the runtime plays one side's tracks. A right-arm point needs either mirroring at load or more clips. Owner's call later.
- **F1-f, telescope stroke.** One stage on `tele_*`, 0.1545 units: modest beside the rig spec's. A longer stroke needs another bone pair. Owner's call later.

**Dependencies:** F0 · **Model:** Fable 5.2
**Files:** `assets/family/blender/{lib.py,build_character.py,clips_shared.py}`,
`assets/family/mannequin/{spec.json,mannequin.glb,clips.json,manifest.json,renders/}`,
`packages/stage/src/family-contract.ts` (pure, like `rig-contract.ts`),
`packages/stage/src/family-mannequin.test.ts`, `docs/spikes/2026-family-mannequin.md`
**Approach:** The mannequin is a neutral grey character on the skeleton: a
capsule per limb bone, a plain head with Hazbot's visor and face, `screen_card`,
sockets, telescope tubes hidden at rest. `clips_shared.py` starts from Hazbot's
pose functions (`arm` by direction, `plant` leg IK, `stand`) and authors the 25
clips of FK4, both sides baked for sided clips (`point` already exists both ways
in Hazbot). `family-contract.ts` implements the checks of
`family-rig-contract.md` that run in Node and still apply after "What this plan
overrules". The spike document records, true or false with evidence: Hazbot's
eleven clips replay on the mannequin without visible breakage (looked at in
renders); the telescope tubes are invisible at rest; the card hides and shows.
**Tests:** `checkRig` returns no problems; exactly the 25 clips of FK4 are
present, each with the loop flag and duration (±0.05 s) of rig spec §5.1; nodes
`brow_L`, `brow_R`, `grip_L`, `grip_R`, `tele_L`, `tele_R`, `screen_card` exist;
shared bones match `skeleton.json` within 1e-5; no body clip keys an eye bone;
`blink` keys only eye bones; `thrust-sign` is the only clip keying `tele_L` or
`tele_R`; no clip keys `screen_card`; two builds give identical bytes;
`mannequin.glb` is under 600,000 bytes.

- [x] **F2: Stage support — scale, sign, telescope, card** — done 2026-11-20 on Opus 5.5, commit `c701cdc`, merged `1b99295`. Orchestrator re-ran: stage vitest 211 passed, `tsc` 0; Playwright with `FAMILY_CHARACTERS=mannequin,chick,crocodile,rabbit`: 35 passed, 3 failed — the 3×1 width check on chick, crocodile and rabbit only (Amendment F2-a). Every F2 metric passes on the mannequin; every other check passes on all four. See `docs/completion/F2.md`.

**Amendments after F2 (2026-11-20).**
- **F2-a, 3×1 board width on tilted signs.** The plan's F2 tests run on the mannequin, where the check passes (error −0.00005 px). The animals lean pole and board by `sign.clear.tilt_deg` (9°, 10°, 13°); the check measures the on-screen bounding box, which for a tilted board is narrower by 2 × cell height × sin θ: predicted −7.7, −12.5, −17.9 px, measured −7.74, −12.46, −17.94. The board's own width is exactly 3 cells. Not a defect in the board; the check's measure does not suit a tilted board. `e2e/family.spec.ts` defaults to the mannequin. Open for the owner: measure along the board's edge, or keep the board level while the pole leans.
- **F2-b, thrust return reference.** "Returns within 2 px" is measured against the sign-hold position at the same phase of the idle bob, and relative to the character's origin; both ≤ 2 px. The threshold is unchanged.
- **F2-c.** `vite.config.ts` serves repo `assets/` read-only at `/assets/`; `index.ts` exports the family API; `family-rig-bytes.ts` is a browser-safe GLB reader tested against `family-glb.ts`. `character.ts` unchanged.

**Dependencies:** F1 · **Model:** Opus 5.5
**Files:** `packages/stage/src/{family-character.ts,sign-prop.ts,screen-card.ts}`,
`packages/stage/test-page/family.html`, `packages/stage/e2e/family.spec.ts`,
unit tests alongside
**Approach:** `FamilyCharacter.load` fetches the GLB, clip manifest and sidecar,
runs `checkRig` and the family contract, sizes from the manifest's `scale`.
`SignProp`: pole plus board, attached to a grip socket; `produce`, `raise`,
`rest`, `flip`, `swapHands`, `thrust`; a stance sets how high on the pole the
hand sits. Board size is cells wide × cells high with a canvas texture.
`ScreenCard`: show a texture on `screen_card` and hide the face; hide it and
restore.
**Tests (e2e on the mannequin, 1280×800):** on-screen height equals manifest
scale × Hazbot's on-screen height within 2 px; after `produce`, the pole's grip
point is within 1 px of the socket's projection over 60 frames of `sign-hold`;
in `sign-hold` the board's projected rectangle and the visor screen's projected
rectangle do not intersect; `thrust` raises the board's top edge by at least
40 px over its `sign-hold` position and returns within 2 px; `swapHands` ends
with the pole at the other socket; a 3×1-cell board is 3 times the width of a
1×1 board within 2 px; `showCard` sets the eye, brow and mouth nodes' scale to 0
and the card's to 1, `hideCard` restores all of them; with reduced motion,
`thrust` is skipped and the sign stays in `sign-hold`; no request leaves
localhost.

- [x] **F3: The chick — pathfinder** — on-stage checks passed 2026-11-20 after F2 (board–visor gap ≥ 41.4 px, thrust rise 42.83 px, return ≤ 0.11 px; orchestrator's run). GLB half done 2026-11-20, commit `669ecd0` (merged to `family` as `baabc7c`); `chick-glb.test.ts` re-run by the orchestrator (stage 138 passed; `chick.glb` 819,812 bytes). On-stage checks wait on F2. See `docs/completion/F3.md`.

**Amendments after F3 (2026-11-20), binding on F2, F4, F5, F6.**
- **F3-a, sign geometry per character.** A manifest may carry `sign.clear` (`tilt_deg`, `pole_length`, in unscaled GLB units). The runtime `SignProp` uses them when present. Each character sets them so pole and board clear its head in hold, thrust and rest.
- **F3-b, stowed props.** A second object may rest stowed (scaled 1/64 about its bone inside the body) and be keyed to full size by its own clips; recorded in `manifest.props`. Clips that un-stow a prop start without a cross-fade.
- **F3-c, library.** F4 and F5 run in parallel: express a character through its `spec.json` and its own clips file. A change to `lib.py`, `build_character.py` or `clips_shared.py` is made only if unavoidable, is additive, and is listed in the completion note so the orchestrator can reconcile the two branches and rebuild every character.
- **F3-d, known defects, not gates, owner's call later.** At 0.62 scale the chick's brows are about 1 px and nearly lost (face unaltered, as ruled). In shared `celebrate` and `react-positive` the chick's raised wings sink into its wide head; F1-d forbids replacing those clips. The beak overlaps the bottom centre of the pictogram card.

**Dependencies:** F1 (F2 for its stage test) · **Model:** Fable 5.2
**Files:** `assets/family/chick/{spec.json,chick.glb,clips.json,manifest.json,renders/}`,
`assets/family/blender/clips_chick.py`, `packages/stage/src/chick-glb.test.ts`
**Approach:** Spec written from `docs/design/family/chick/` (turnaround, notes,
`build.py` numbers): scale 0.62, oversized head, eggshell cap with the lamp,
tuft, beak with a hinged `jaw` below the visor, wing-arms, three-toed feet,
lower eggshell as a separate object in the same file. Own clips: `eager-idle`
(replaces the shared one), `enter-drop`, `egg-wobble`, `hatch`. Render front,
side, back, three-quarter and the sign hold; look at each against the sheet and
say in the completion note where they differ.
**Tests:** the family contract passes; the 25 shared clips are byte-identical to
the mannequin's; the four own clips exist; nodes `jaw`, `tuft`, `eggshell_cap`,
`eggshell_lower` exist; under 1,300,000 bytes; two builds identical; on the
stage, `sign-hold` board and visor rectangles do not intersect and `thrust`
passes the F2 check.

- [x] **F4: The crocodile** · **F5: The rabbit** (parallel, after F3) — on-stage checks passed after F2 (crocodile: gap ≥ 21.0 px, thrust 61.88 px; rabbit: gap ≥ 98.5 px, thrust 68.76 px; orchestrator's run; 3×1 per F2-a). Earlier: GLB halves done on Opus 5.5 (owner decision): crocodile `c11a9db`, rabbit `e80b53f`, both merged to `family`; orchestrator re-ran the stage suite with all four characters (182 passed, `tsc` exit 0); shared clips byte-identical to mannequin and chick in both tests. On-stage checks wait on F2. See `docs/completion/F4.md`, `F5.md`, `FABLE-REVISIT.md`.

**Dependencies:** F3 · **Model:** Fable 5.2 each
**Files:** as F3 under `assets/family/crocodile/` and `assets/family/rabbit/`,
with `clips_crocodile.py`, `clips_rabbit.py`, and a `*-glb.test.ts` each
**Approach:** Crocodile from `docs/design/family/crocodile/` (scale 0.90):
snout and hinged `jaw` below the visor, back plates, `tail_1`..`tail_5`; own
clips `eager-idle`, `enter-slide`, `prone-to-stand`, `tail-thump`, `jaw-clack`.
Rabbit from `docs/design/family/rabbit/turnaround-neutral.svg` (scale 1.0):
`ear_L_1`, `ear_L_2`, `ear_R_1`, `ear_R_2`, tail, nose light and teeth below the
visor, legs on the shared bones with longer shells; own clips `eager-idle`,
`enter-hop`, `hop-back`, `ears-perk`, `ears-pinned`, `ears-fold`. If a shared
clip must change for one character, change `clips_shared.py`, rebuild ALL
characters, and re-run every character's tests.
**Tests:** as F3 with each character's nodes and clips; the shared clips are
byte-identical across mannequin, chick, crocodile and rabbit.

- [x] **F6: The line-up** — done 2026-11-20 on Sonnet 5.5, commit `52d9443`, merged `f9f15d7`. Orchestrator re-ran `npx playwright test e2e/lineup.spec.ts`: 1 passed; GLBs 3,423,708 bytes; no board–board or board–visor intersections; feet minus ground 1.33 / −0.04 / 1.20 / 1.32 px; 37 requests, all localhost. See `docs/completion/F6.md`, `F6-lineup.png`.

**Amendment F6-a, settled frame.** The idle bob lifts feet up to 3.08 px at an arbitrary frame, so the line-up turns reduced motion on for all four after the chick's thrust and measures 600 frames later. Threshold unchanged; bob-on values are printed by the test.

**Dependencies:** F2, F4, F5 · **Model:** Sonnet 5.5
**Files:** `packages/stage/test-page/lineup.html`,
`packages/stage/e2e/lineup.spec.ts`, `docs/completion/F6-lineup.png`
**Approach:** Hazbot at the left; chick, crocodile, rabbit in three slots on the
right at their manifest scales, on one ground line. Each plays its `eager-idle`,
produces a sign with a different pictogram at the side, and the chick thrusts
once. No conductor: fixed slots, a fixed timeline.
**Tests:** all four characters load and pass their contracts in the page; total
bytes fetched for the four GLBs is under 4,500,000; at the settled frame no two
boards' rectangles intersect, no board intersects any character's visor
rectangle, and every character's feet are within 2 px of the ground line; the
screenshot is written; no request leaves localhost.

## Family-ready pass (started 2026-11-29)

The task list is `docs/HANDOFF-FAMILY-READY.md` (task IDs A1–A6, B1–B5,
C1–C4, D1–D4, E1–E15). This plan governs where they differ. Orchestrator:
Opus 5.5; Fable 5.2 subagents only for the tasks the handoff marks Fable.
Commit trailers name the model that did the work. Completion notes are
`docs/completion/FR-<task id>.md` — NOT `E<n>.md`, because `main`'s
pedagogical-engine work already uses `docs/completion/E0.md`…`E11.md`.

**Merge, 2026-11-29.** `main` (`812ee9f`, 10 commits, including `e294127`
gaze) merged INTO `family` as `377fa04`, no conflicts. `family` is still
not merged into `main`.

**Owner decisions, 2026-11-29** (each was brought with the recommendation
recorded here and accepted as stated):
- **FR-1 (A1), level board.** The pole leans by `sign.clear.tilt_deg` as now;
  the board counter-rotates so it stays level on screen. The F2 3×1 width
  check stays exactly as written and must pass on every character. Rejected:
  measuring along the board's tilted edge — it would pass the check without
  making boards easier to read (C1).
- **FR-2 (A5), bob.** On family characters the idle bob moves the upper body
  only; feet stay on the ground line. Hazbot's bob does not change. Once it
  holds, the line-up's reduced-motion workaround (F6-a) should be unnecessary;
  the line-up keeps its threshold.
- **FR-3 (B1), per-character arm clips.** Amends F1-d. A character may
  replace `celebrate`, `react-positive`, `point` and `indicate-region` (and
  their mirrored right-hand forms, FR-4) as well as `eager-idle`, listing them
  in `replaces_shared`. The test's allowed subset becomes exactly those five
  names. Every shared clip NOT listed stays byte-identical across characters.
  Rejected: one wider arm arc in the shared clips for every head — it would
  compromise all of them, and chick wings, rabbit fists and crocodile jaw
  need different arcs.
  **FR-3a (2026-11-30, orchestrator's reading).** The GLB tests' floors of
  "at least 24 shared clips in common" were written for F1-d (only
  `eager-idle` replaceable) and fail as soon as a character uses FR-3. The
  invariant is unchanged and still asserted: every shared clip that neither
  character replaces is byte-identical. The floor becomes the contract's own:
  the 20 shared clips outside FAMILY_REPLACEABLE_CLIPS are always in common.
  Cross-character comparisons exclude both characters' replacements.
- **FR-4 (B2), right-hand point and look-right by mirroring at load.**
  `FamilyCharacter` builds right-side versions of `point`,
  `indicate-region` and `look-at-neighbour` by mirroring the arm and head
  tracks only (L↔R bones, mirrored across the character's sagittal plane).
  Tracks of the arm holding a sign are not mirrored onto it — the sign hand
  stays put. No new authored clips. Rejected: authoring right-hand clips —
  Fable cost for what is a symmetry; and mirroring the whole pose — it would
  swap the sign hand.
  **FR-4a (2026-11-30, orchestrator's reading while building it).** The
  whole pose is mirrored, not only the arm and head tracks: torso lean and
  weight shift belong to the gesture, and mirroring only some bones would
  break the pose. The sign arm is protected differently, and more simply: a
  gesture never uses the arm holding a sign (`FamilyCharacter.gestureSide`
  picks the free arm; the sign player owns the holding arm anyway). Without a
  sign the arm on the target's side gestures. Clips `point-mirror`,
  `indicate-region-mirror`, `look-at-neighbour-mirror` are built in model
  space with a per-bone rest correction; `family-ready.test.ts` checks every
  bone lands within 1e-4 GLB units of its opposite's reflection.
- **FR-5 (B3), telescope.** Deferred until C1 fixes board sizes; the current
  one-stage stroke (F1-f) stands.
- **FR-6 (C2), several long answers.** No Fable proposal. Opus builds two
  prototypes — staggered board heights, and a board that grows when its
  sibling is addressed — and shows the owner, who picks.
- **FR-7 (D2), presenter.** Opus writes a proposal for the action shapes and
  for who presents them, after reading the roaming and engine plans. Owner
  decides; nothing is built until then.
- **FR-8 (D3), conductor and scramble.** Deferred until D1 (family loads in
  the activity app) and A4 (entrances move the character) are done.
- **FR-9 (D4, C2), 2026-11-30: the family may take centre stage.** Owner, in
  answer to the finding that at 1280 x 800 the simulation fills everything
  right of Hazbot's gutter (no room "beside" it): "We actually want more than
  three siblings at times even -- they may need to overrun the simulation and
  take center stage." So: (a) during a family moment the siblings may stand
  over the simulation, centre stage; (b) layouts must work for MORE than three
  siblings (design for up to five: chick, crocodile, rabbit, and later
  hedgehog and elephant). Consequences: C2's prototypes are judged with 3, 4
  and 5 boards over the simulation; D4 becomes "the family's stage area over
  the simulation, and what happens to the simulation and its controls
  meanwhile". This relaxes, for family moments only, the roaming plan's rule
  that nothing is drawn over the terrain (plan K12 in
  `docs/plans/2026-11-19-001-feat-hazbot-roaming-avatar-plan.md`); that plan
  belongs to the session on `main`, so the relaxation must be raised when
  `family` is merged.
  **FR-9a, 2026-11-30 (owner):** "For now, let's leave it live. And let the
  simulation keep running -- we'll deal with the collisions as they arise and
  modify that ruling as soon as it is apparent it's silly (which may be
  immediately)." So the simulation is NOT paused or dimmed during a family
  moment, it keeps running, and nothing blocks its controls. Collisions
  (boards over a control, over the fire, over the graph tab) are recorded as
  they are seen, with a screenshot, in `docs/completion/FR-D4.md`, and brought
  to the owner; they are not designed away in advance. Provisional by the
  owner's own words: expect this to be revisited.

**Owner reactions, 2026-11-30.** Chick pass (Fable, `FR-E-chick.md`): "These
chick animations are all great" — taken as accepting the chick's wide low-V
`celebrate` (wings cannot go overhead with its head). Rabbit test reading
accepted by the orchestrator: `rabbit-glb.test.ts` now checks the board sits
above the screen and below the rest ear tips, replacing "above the ear tips",
which contradicted lowering the board with `ears-sweep` (E8/E6).

**Owner decisions FR-10, 2026-11-30** (owner: "Go with your recommendations
on all five; siblings may speak in a bubble at times, but mostly through
signs; exits can start as a fade unless we can extend the existing entrance
clips easily to make exit clips"):
- FR-10a: the crocodile's `point` ending with the hand at chest height is
  accepted (its short arms; FR-E-crocodile.md).
- FR-10b: FR-3 widens. `react-concern`, `change-of-mind`, `react-surprise`,
  `scramble-run` join `FAMILY_REPLACEABLE_CLIPS` (contract C-OVR-4 and
  `REPLACEABLE` in `build_character.py`). Replacing is allowed, not
  required; per-character versions are authored by Fable passes. `swap-hands`
  stays shared (E14).
- FR-10c: the rabbit's 3x1 board hiding a sliver of the near ear's root is
  accepted.
- FR-10d: the chick cap's front tooth tip touching the card's top edge
  (2 samples, 0.5%) is left as is; `card-clear.test.ts` keeps asserting the
  chick's lower half only, for that reason.
- FR-10e: D2 presenter is `"sibling"` (third value of `PRESENTERS`). Unlike
  the proposal's first draft, a sibling MAY speak in a bubble at times, but
  mostly speaks through signs: `say` accepts `presenter: "sibling"` with a
  `sibling: SiblingId`; `setPrompt` does not. Recorded as an amendment in
  `docs/completion/FR-D2-proposal.md`. The actions are still built in the
  engine plan's next pass, not here.
- FR-10f: exits. First choice: reuse the entrance clips — the character turns
  toward the nearer edge and plays its travelling entrance loop off-stage
  (rabbit `enter-hop`, crocodile `enter-slide`), using the same travel data
  as `enter` (A4). Where an entrance does not run backwards sensibly (the
  chick's `enter-drop` is a fall), the exit is a fade. Authored exit clips
  are not commissioned unless these look wrong to the owner.

**FR-11, 2026-11-30 (owner):** "Let's wait for now and see what happens with
three first." The hedgehog redesign and the elephant's first 2D sheets are NOT
started; neither exists in 3D, so neither has clips or exits. Work proceeds
with chick, crocodile, rabbit. C2's 4- and 5-board layouts use stand-ins
(a second instance of a built animal, or the mannequin) in the extra slots.

**FR-12, 2026-11-30 (owner):** "Staggered is good." C2's layout is
"stagger" (`FR-C.md` C2; `apps/activity/src/features/family.ts`). "focus" is
not pursued as a layout; whether one sibling may lift its board to draw
attention (the orchestrator's suggested combination) is not decided.
The owner also raised the screen mouth on characters that have a physical
mouth (crocodile jaw, chick beak, rabbit teeth); open, see the question of
the same date in the session and `docs/completion/F3.md` "A mouth".

**FR-13, 2026-11-30 (owner):** "This is good, yes -- let's go with it. If
there are good ways in the Fable pass to add appropriate tweaks for additional
mouth expressiveness without significant additional effort, we should explore
them, yes, including giving them the speaking and reaction movements the
screen mouth used to carry." Decided from side-by-side stills
(`docs/completion/FR-shots/mouth/`, page `packages/stage/test-page/mouth.html`).
- The siblings (chick, crocodile, rabbit) show **no screen mouth**: spec key
  `screen_mouth: false` -> manifest `face.screen_mouth: false` -> the runtime
  keeps the `mouth` node at scale 0 (`ScreenCard` `alwaysHidden`). GLBs
  unchanged (byte-identical on rebuild). The costume piece is the mouth.
- **An exception to the README rule** that the family's "eyes, brows, mouth
  and blink must match Hazbot's": eyes, brows and blink still match; the
  mouth does not apply to a sibling with a costume mouth. Hazbot's face is
  unchanged (its smile stays). The mannequin keeps its screen mouth.
- Rejected: keeping the smile above the jaw/beak (reads as two mouths — the
  owner's own observation); dropping it only on crocodile and chick (the
  rabbit's nose and teeth read as its mouth just as well in the stills).
- Finding: no shared clip ever keyed the screen mouth (the family's shared
  `speak` is a wordless "offer"), so hiding it removes no motion. Jaws
  already move in own clips (crocodile `jaw-clack` and its reactions, the
  chick's beak in its own clips); the rabbit's nose and teeth are rigid on
  `head`.
- `speak` joins `FAMILY_REPLACEABLE_CLIPS` (sibling bubbles, FR-10e). The
  Fable pass (with FR-10b's four clips) gives each sibling a `speak` that
  works its jaw/beak/muzzle and moves the costume mouth in its reactions,
  with cheap extra mouth expressiveness where the character allows (e.g. a
  rabbit muzzle add-on bone for a nose twitch and teeth).

**FR-14, 2026-11-30 (owner), on C4 (`docs/completion/FR-C4-proposal.md`):**
"Changeable and no for now." A sign pick is CHANGEABLE: while the pick is
open the student may pick another sign; the newly picked sibling reacts, the
previous one lowers. Hazbot does NOT comment on a pick for now; what follows
a pick is the engine's next action (engine plan's next pass). Rejected: a
single final pick; a Hazbot bubble on each pick (premature before the
engine's §7.1 interactions exist).

**FR-15, 2026-11-30 (owner).** (a) On the mouth pass's five points (speak
pace and size; the chick's cap popping in surprise; the crocodile's 0.3 s
gasp; the concern poses — crocodile teeth chatter, rabbit fists at chest;
small open mouths, no dark inside the chick's beak): "Fine on all five
questions -- these all look good for now." (b) Picking (C4): "Make the
unpicked react/change a bit more strongly, yes -- lower a bit and fade
slightly. When one sign is picked and the user hovers over a different one,
react to the hover by brightening and slightly raising to acknowledge and
invite a potential click. On hover over a given sign, freeze the bobbing of
that sign; resume the bob on hover departure." Built as `SignProp.setLook`
(lift along the pole through the fist, opacity, brightness) and
`FamilyCharacter.holdStill` (the whole character pauses, since the sign rides
the hand); values in `apps/activity/src/features/family.ts` "Looks":
unpicked lift -14 px, opacity 0.55, brightness 0.92; invite lift +8 px,
brightness 1.15. (c) "Go with the nose twitch": `FamilyCharacter.accent()`
layers any sidecar channel "addon" clip over the body; `IDLE_ACCENTS =
["nose-twitch"]` plays on its own every 3-8 s while idle. (d) "signs should
be able to wrap text and attempt to keep roughly a 2:3 landscape aspect ratio
but text should stay readable and relatively similar in size across the
different displayed signs": `layoutSignText` options `aspect` (1.5,
tolerance x1.2, largest board 9 x 6 with a shape) and `px` (fixed); the
stagger layout lays all shown signs out at one shared size, the largest of
18..14 px at which every answer fits.

**FR-16, 2026-11-30 (owner), the huddle before the signs.** Owner's words:
"the family should come onto the stage with no signs, look at the simulation
and/or student documentation, eagerly and actively engage in a heated group
conversation among themselves (that we don't hear but see occurring) for 3-5
seconds, then emerge, face forward and extend their signs as expressions of
their individual thinking outcomes after the mini-squabble. Add this, using
Fable where appropriate to make it happen effectively."

Design (orchestrator, Opus 5.5), one call `deliberate(texts, opts)` on the
activity's family (`apps/activity/src/features/family.ts`, debug
`__hazbot.family.deliberate`), in five phases:
1. **Enter** with no signs (`FamilyCharacter.enter`, staggered starts).
2. **Look** (about 1.5 s): each sibling gazes at points of the simulation
   region (`surface.rectOf("sim")`); when the thinking box (the student's
   documentation, surface `thinking`, shown with `engine=causal`) is on
   screen, at least one sibling glances at it.
3. **Huddle in**: the siblings walk toward their common centre (gaps shrink to
   about 0.6 of a body height) and turn toward each other (the three-quarter
   turn, 0.38 pi, that `pointAt` uses; `facingOverride` holds it).
4. **Squabble**, 3-5 s (default 4 s; `opts.seconds`, clamped to [3, 5]):
   silent, no bubbles, no sound. A turn-taking plan (pure, seeded, Node-tested,
   `apps/activity/src/features/squabble.ts`) changes the speaker every
   0.6-1.3 s, sometimes two talk at once (heated); the speaker faces the one it
   argues with and plays `squabble-talk`; the others play `squabble-listen`,
   gaze at the speaker, and now and then cut in with `squabble-interject`.
   Characters' own accents (rabbit `teeth-chatter`, crocodile `jaw-clack`) may
   ride on top.
5. **Emerge**: back to their slots, face forward, gaze cleared, then the signs
   come up in the stagger layout (FR-12), one after another (about 0.15 s
   apart).
Reduced motion: no walking or squabble; the family appears and the signs come
up after a short pause.

FR-16 addendum, same day (owner): "One or another should occasionally
gesture or look toward the elements on the screen as they argue, making clear
that they're taking the evidence from the simulation and student artifacts
into consideration." Built into the plan as EVIDENCE moments: about one per
1.6 s of squabble (never fewer than one; none in the last 0.6 s), each by a
sibling that is talking at that moment, who points (`pointAt`, held 0.9 s) or
sweeps a hand (`indicateAt`) at a point of the simulation or of the thinking
box; for those 0.9 s the others look at the same point. When the thinking box
is on screen the FIRST evidence moment always goes to it. These use the
shared `point` / `indicate-region` clips and their mirrors (FR-4), so the
Fable clip briefs did not change.

Clips: three per sibling, authored by Fable as each character's OWN clips
(sidecar `own_clips`, rows in `assets/family/blender/clips_<id>.py`), body
channel, authored facing front (+X) as every clip is; the stage turns the
character 0.38 pi toward its opponent, so a forward gesture lands on the other
sibling and must read in that near-profile view:
- `squabble-talk`, loop, about 2 s: heated, wordless arguing; the costume mouth
  (beak, jaw, muzzle and teeth) flaps fast; arms gesticulate (jabs, palms up,
  a counting hand); weight forward.
- `squabble-listen`, loop, about 2 s: impatient, about to burst in (head
  shakes, arms folded or hands on hips, a foot tap, the mouth working), not
  calm.
- `squabble-interject`, one-shot, about 0.6 s, from and back to rest: a sharp
  "but-!" (finger up or a jab, mouth wide, a small hop or lean).
Rejected: adding them to the shared library (`FAMILY_SHARED_CLIPS`), because
the plan fixes that library at 25 clips (FK4) and the mannequin needs none;
the runtime falls back to `speak` / `eager-idle` / `react-surprise` when a
character lacks them (the mannequin, stand-ins). Rejected: speech bubbles or
emote glyphs in the squabble: the owner asked for a conversation "we don't
hear but see".

**Progress (read from disk).** `family-fr-a` was merged into `family` on
2026-11-30 (`b245fec`) after the full stage e2e: 54 passed, 3 timed out under
machine load (load ~28) and passed when re-run alone. Work continues on
`family-fr-a`.
- Done: A1/FR-1, A2, A3, A4, A5/FR-2, FR-3/3a, FR-4/4a, sign companions,
  B5 viewer (`FR-B5.md`), C1, C3 — see `docs/completion/FR-A.md`, `FR-C.md`.
- Fable passes merged: chick (`FR-E-chick.md`), crocodile
  (`FR-E-crocodile.md`), rabbit (`FR-E-rabbit.md`).
- FR-10b/FR-13: `FAMILY_REPLACEABLE_CLIPS` widened (four clips, then
  `speak`). FR-13 (no screen mouth on the siblings) built, `1cfb559`.
- Fable mouth pass (FR-13) done and merged into `family-fr-a` 2026-11-30:
  chick `635c9e6` (`FR-E2-chick.md`), crocodile `898fb7a`
  (`FR-E2-crocodile.md`), rabbit `8b6ed1f` (`FR-E2-rabbit.md`; new add-on
  bones `muzzle` and `teeth`; own one-shots `nose-twitch`, `teeth-chatter`).
  Each sibling now has its own `speak`, `react-surprise`, `react-concern`,
  `change-of-mind`, `scramble-run`. Unit tests after the merges: 304 passed.
  The rabbit-vs-chick shared-clip floor in `rabbit-glb.test.ts` now follows
  the contract (15 clips outside FAMILY_REPLACEABLE_CLIPS), not FR-3's 20.
  Open: a runtime layer to play the rabbit's `nose-twitch`/`teeth-chatter`
  over a body clip (not built); owner judgements listed in each FR-E2 note.
- D1 (done, `5e39307`): `FamilyCharacter.load({ urls })`; the activity mounts the
  family under `?family=1` (or ids, repeats allowed as stand-ins) from
  `apps/activity/src/features/family.ts`, on Hazbot's stage, centre stage
  over the simulation; debug `__hazbot.family`; e2e
  `apps/activity/e2e/family.spec.ts`, shots `docs/completion/FR-shots/D1/`.
- D2: proposal amended by FR-10e/f; built in the engine plan's next pass.
- C2: prototypes "stagger" and "focus" built and shot at 3/4/5 boards
  (`FR-C.md` C2, `FR-shots/C2/`); owner chose stagger (FR-12).
- C4: changeable sign pick built (FR-14; `FR-C4-proposal.md` "Built").
- `family-fr-a` merged into `family` again as `54bc4b4` (2026-11-30):
  311 unit tests and the full stage e2e (57 passed, 49 min) green.
- FR-16 (the huddle) built on `family-fr-b`: runtime `deliberate()`, Fable
  squabble clips for chick, crocodile, rabbit; see `docs/completion/FR-H.md`.
- Integration into `main`: not done; how-to, predicted conflict and traps in
  `docs/HANDOFF-FAMILY-INTEGRATION.md` (2026-12-01).
- Open: D4 collisions log, A6
  performance on a real GPU, E11–E14, sibling speech bubbles (FR-10e).
- Owner questions of 2026-11-30 closed by FR-10.

## Design units that are NOT in this plan's goal

Independent of F0–F6 and owner-gated, so they belong to the design session:
the hedgehog redesign and the elephant's first sheets (briefs in
`docs/design/family/README.md`). Their 3D builds follow owner approval of the
2D, as later units on this same pipeline.

## Execution order

| Wave | Units |
|---|---|
| 1 | F0 |
| 2 | F1 |
| 3 | F2 · F3 |
| 4 | F4 · F5 |
| 5 | F6 |

Fable 5.2 orchestrates and does no unit work itself: every unit, serial or
parallel, is delegated to one subagent on the model its unit names, so the
orchestrator's context holds briefs, test output and renders only. Fable 5.2 is
named only where the work is avatar creation or animation (F1, F3, F4, F5);
F0 and F2 run on Opus 5.5 and F6 on Sonnet 5.5. Do not raise a unit's model. A
unit that fails on its named model is diagnosed in its completion note, not
re-run on a stronger one. Rejected: splitting each unit's test file out to a
cheaper agent — the test is a small share of a unit's work and the handoff costs
more than it saves. Parallel units get a git worktree each. Stage commits by
path. A subagent's report is a claim: the orchestrator runs each unit's tests
itself before ticking its box. Blender is at `/opt/homebrew/bin/blender`.

## Risks

- **Hazbot changes by accident in F0.** The pixel comparison is the guard, with
  a bail-out.
- **A modelled face at the chick's scale (0.62) loses its brows and highlights.**
  Report it; do not thin or enlarge the face away from Hazbot's proportions
  without the owner.
- **Shared clips break on the chick's head or the crocodile's snout** (arms
  through the head, sign through the jaw). The rig spec's remedy is a
  per-character override clip; use it, record it, keep the shared one intact.
- **The sheets were drawn at the STYLE.md plan's hip height, not Hazbot's.** The
  3D characters will stand on slightly taller feet than their sheets. Expected.
- **Blender renders may not be pixel-stable between runs** on this machine. If
  two renders of the UNCHANGED Hazbot already differ by more than 2, F0's
  comparison is unusable as written: bail out and report.

## Sources

`docs/design/family/` (README, STYLE, rig/, character folders);
`docs/completion/U4.md`, `U5.md`; `packages/stage/src/`; `assets/hazbot/`.
