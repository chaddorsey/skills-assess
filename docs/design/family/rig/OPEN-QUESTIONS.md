# Family rig — open questions

Written 2026-11-20. Companion to `FAMILY-RIG.md` and `family-rig-contract.md` in
this folder. Each entry is a decision this design could not make, because it is
the owner's, because it changes code or assets another session owns, or because
it belongs to another design session. Each carries a recommendation and says
what is assumed until it is answered.

All paths are relative to `/Users/chaddorsey/Dropbox/dev/hazbot`.
"The plan" is `docs/plans/2026-11-19-001-feat-hazbot-roaming-avatar-plan.md`.

**State when written.** The stage (plan Unit 4) and 3D Hazbot (plan Unit 5) both
landed while this design was being written. Read: `packages/stage/src/rig-contract.ts`,
`character.ts`, `stage.ts`; `docs/completion/U4.md`, `U5.md`;
`assets/hazbot/hazbot.glb` (parsed); the heads of `assets/hazbot/blender/*.py`.
NOT read: `docs/HAZBOT-CHARACTER.md`, `docs/design/family/group/SCENARIOS.md`.
Neither the stage nor Hazbot has been seen running by this session, and U5 says
Hazbot has not been seen on the stage either.

Who decides: **Owner** = the project owner. **Build** = the session that owns
`packages/stage/` and `assets/hazbot/`. **Group** = the group-behaviour design
session (`docs/design/family/group/`). **Artists** = the character-sheet sessions.

Numbering has gaps (no OQ-8): numbers are kept stable because `FAMILY-RIG.md`
cites them, and OQ-8 was answered by the Hazbot build (see "Already settled").

---

## Already settled — recorded so they are not reopened

| Decision | Settled by | Where |
|---|---|---|
| Signs are held one-handed, to the side, on a pole that may be long. No two-handed overhead hold. The poses that layer the pole behind the head are withdrawn. | Owner, 2026-11-20 | `docs/design/family/STYLE.md`, "Owner decisions after the first round of sheets" |
| A telescoping forearm is allowed as a rare flourish, not the standard hold. | Owner, same | same |
| One piece of species hardware below the visor per character; the hedgehog gets a short pointed snout; the screen stays the only place expression lives. | Owner, same | same |
| The family conforms to `rig-contract.ts`: all ten required clips, `eye_L`/`eye_R` nodes, front +X, origin at the foot point, under 3,000,000 bytes. Family clips beyond the ten are additions. | Coordination between the sessions | `docs/design/family/COORDINATION.md`; `packages/stage/src/rig-contract.ts` |
| Bone names are Hazbot's: `root, hips, torso, head, eye_*, arm_upper_*, arm_lower_*, hand_*, leg_upper_*, leg_lower_*, foot_*`. Rest pose is Hazbot's: arms 28° out, legs straight. | Read from `assets/hazbot/hazbot.glb` and `docs/completion/U5.md`; adopted | `FAMILY-RIG.md` §0.3, §1.3 |
| (was OQ-8) The exporter's rest-pose tracks are removed in the BUILD by `strip_glb()`, because `checkRig` runs on raw tracks at load. | Read from `assets/hazbot/blender/02_build_clips.py`, `docs/completion/U4.md` | `FAMILY-RIG.md` §1.6 |
| Each character's GLB contains every clip it plays, because the stage loads and validates one file per character. | Read from `packages/stage/src/character.ts`, `Character.load` | `FAMILY-RIG.md` §1.6 |

---

## About Hazbot, now that it exists

### OQ-1. Is Hazbot rebuilt onto the family skeleton exactly? — Owner, then Build

Hazbot and the family now share bone names, parents and rest axes, and both are
the `STYLE.md` body plan in the same file unit. Three differences remain,
measured from `assets/hazbot/hazbot.glb`:

- Hazbot's hip joint is at 0.345 file units; the plan's is at 0.323 (about 7 %
  higher), and its neck correspondingly. Its legs are 4.7 + 4.3 art units against
  the plan's 22 + 20 plan units, which agree; the difference is foot height.
- Hazbot has `helmet`, `brow_L`, `brow_R`, which the family lacks.
- The family has `tele_L`, `tele_R` and eight sockets, which Hazbot lacks.

- **Assumed meanwhile:** the family follows the plan and the five sheets, not
  Hazbot's hip height. Hazbot's eleven clips and the family's are separate sets
  with the same names for the ten required ones.
- **Recommendation:** after Hazbot's own goal is met, change the few numbers in
  Hazbot's `SPEC` that put its hips and neck off the plan, add `tele_*` and the
  sockets, and rebuild — its build is deterministic and takes one command. Then
  Hazbot can play the family's 37 shared clips, hold a sign, and stand in a gang
  slot, and the contract's C-REST-1 can be run on Hazbot too.
- **If not:** nothing breaks. Hazbot stays a character with its own eleven
  clips. Anything the gang does that Hazbot should also do is authored twice.
- **Cheap evidence first:** play Hazbot's eleven clips on the family mannequin
  (`FAMILY-RIG.md` §11 step 1). U5 says its direction-addressed clips "should
  replay on a rig with the same bone names … untested". If they replay cleanly,
  the rebuild is low-risk; if not, that is worth knowing before either set grows.

### OQ-5. Does Hazbot keep its geometry face, or get the family's screen? — Owner

Hazbot's face is modelled: eye discs on eye bones, brow tubes on brow bones keyed
by its body clips, a tube mouth. U5 records that "the screen cannot show a
pictogram without a rebuild; a family member that needs that should use a
textured or swappable screen instead". The family's face is a runtime canvas
texture read from weightless eye bones (`FAMILY-RIG.md` §3).

- **Recommendation:** the family uses the canvas regardless — `group/SIGNS.md` §7
  requires pictograms on the visor, and U5 advises it. Hazbot should move to the
  same canvas when it is next rebuilt: its expressions are then drawn by the same
  code as its siblings', it gains pictograms, and its body clips stop carrying
  brow tracks. Until then the two will differ slightly in eye shape and brow
  motion at close range.
- **Why it is the owner's:** it changes how the one character that already
  exists looks, and Hazbot's likeness is the owner's call (plan Unit 5).

### OQ-6. Does Hazbot get the family's look, or the family Hazbot's? — Owner

As built, Hazbot's outline is an inverted hull baked into its GLB, its three
tones are fifteen per-face materials, and its materials are lit; U5 notes an
unlit material "would match the flat art more exactly" and that the hull "has
only been seen in Blender". The family design uses a runtime hull and one unlit
shader with a viewer-fixed stepped ramp (`FAMILY-RIG.md` §7).

- **Recommendation:** decide by looking, on the stage, at the family mannequin
  beside Hazbot as built — at stage size (64 × 96 px box) and at 4×. Then use ONE
  method for all six. This design expects the unlit shader to win on fidelity to
  the flat art and on raised arms, and Hazbot's per-face bands to win on
  crispness of band edges; if Hazbot's method wins, the family's build takes it
  (the generic `build(spec)` already produces it) and §7.1 is withdrawn.
- **Either way:** the stage's three lights should stop lighting characters
  (an unlit material ignores them; a lit one needs them retuned), and the outline
  needs the pixel floor of OQ-7.

### OQ-16. Is Hazbot part of the gang on screen? — Owner

Raised by `group/SCRAMBLE.md` ("Open decisions") and `group/RIG-NEEDS.md` §7: a
sixth character does not fit the gang strip at 1280 wide.

- **Rig consequence only:** if OQ-1 is answered "rebuild", Hazbot can take a slot
  and play every shared clip. If not, joining the gang means authoring the gang's
  clips a second time for Hazbot.

---

## About the stage, now that it exists

### OQ-2. Must every rig carry `speak`, `go-home` and `indicate-region`? — Build

`REQUIRED_CLIPS` in `rig-contract.ts` is Hazbot's ten, and `Character.load`
rejects any GLB missing one. The family never speaks (`STYLE.md`).

- **Assumed meanwhile:** the family ships all ten; `speak` is a wordless "offer"
  loop of Hazbot's length (`FAMILY-RIG.md` §5.1). It loads unedited.
- **Recommendation:** leave `rig-contract.ts` alone. One short clip buys the
  property that anything written to drive Hazbot can drive a family member.

### OQ-3. Later optimisation: ship the shared clips once? — Build

The stage loads one GLB per character and validates that file, so each family
GLB carries the whole shared library (`FAMILY-RIG.md` §1.6). At Hazbot's measured
5.6 KB per second of animation that is about 170–250 KB per character — roughly
1 MB repeated across five.

- **Recommendation:** do nothing now. Revisit only if the page's load is
  measured and the megabyte matters. The change would be a `sharedClipsUrl`
  option on the family's loader that merges animations before `checkRig`; the
  build already writes `family-clips.glb`, and contract check C-SHARE-1 already
  guarantees the copies are identical, so nothing else moves.
- **Unverified premise if it is done:** that a three.js clip binds by node name
  to a model it was not exported with.

### OQ-4. How do the family's layers enter the stage? — Build

As built, `Character` has a base loop, one one-shot that fades the base out,
blink, and a gaze pass; `base`, `oneShot` and `gazePass` are private; `mixer`,
`actions`, `bones`, `model` are public; the constructor takes a parsed glTF. The
family needs, in addition: a sign layer on the holding arm, additive `posture`
and `breath`, companion clips, springs, foot and arm IK, head-aim, the face
canvas, the toon material and hull, clip mirroring, a yaw cap
(`FAMILY-RIG.md` §10).

- **Recommendation:** a `FamilyCharacter extends Character` in `packages/stage`,
  with its own static `load` and an `update` that calls `super.update` and then
  runs the family's passes. It needs no edit to `character.ts` and leaves Unit 4's
  tests untouched. Build the pieces in this order, each proved on the mannequin
  before the next: material and hull → face canvas → sign layer → posture → foot
  IK → springs → head-aim → mirroring.
- **Two edits to the stage itself are asked for**, both small and both the
  build session's to accept: cap the device pixel ratio at 2
  (`stage.ts` sets it to the device's, uncapped), and replace the `Date.now()`
  cache-bust (`character.ts`, `withCacheBust`) with content-hashed URLs before
  the family ships, since it defeats caching of about four megabytes.
- **One interaction to watch:** the stage's reduced-motion fade sets `opacity`
  on every material it found at construction. The family's materials must exist
  before the `Character` constructor runs, and must fade by alpha-hash rather
  than blending, or the outline's dark inside shows through
  (`FAMILY-RIG.md` §7.2).
- **If a subclass is refused:** the minimum that still gives a usable family is
  the sign layer. Without it every body clip needs a sign-holding twin.

---

## The owner's

### OQ-7. Is the outline the same thickness on screen for every character, with a floor? — Owner

The sheets draw each character's line at 5 ÷ S so it is 5 plan units after
scaling (`crocodile/NOTES.md`, `hedgehog/NOTES.md`) — the same weight on every
character when they stand together. At stage scale that is 1.6 px
(`group/RIG-NEEDS.md` §1: 0.32 px per plan unit). Hazbot's baked hull is 0.55 of
its art units, about 2.6 plan units — roughly half the family's weight.

- **Recommendation:** one pixel width for all six, with a floor of 2 CSS px
  (`FAMILY-RIG.md` §7.3). A 1.6 px line shimmers on a 1× display. The floor makes
  the line slightly heavier than the sheets at stage size; that is a visible
  departure from the art and so the owner's to accept. Hazbot's thinner line is
  part of OQ-6.

### OQ-9. May any character's joints sit somewhere other than the shared plan? — Owner

The rabbit's sheet lengthens thigh, shin and foot (28, 28, 70 against the plan's
22, 20, 34) by folding them between an unmoved hip and the ground
(`rabbit/NOTES.md`). The design keeps every skeleton identical
(`FAMILY-RIG.md` §1.5), so the rabbit's leg SHELLS are longer than its BONES and
its opened legs come out about 14 plan units shorter than drawn (risk R6).

- **Recommendation:** no exceptions. One character with its own bone lengths
  stops the shared library being shared for it (§1.5 lists what breaks). Look at
  the rabbit's hop first; if the legs read as too short, lengthen the foot shell
  and deepen the posture fold before considering a bone.
- **If the owner wants true long legs anyway:** that character gets its own
  version of every locomotion clip, and contract check C-REST-1 gains a named
  exception. Decide before the rabbit is rigged, not after.

### OQ-12. The hedgehog's ball: a swapped shell, or the same plates re-posed? — Owner, with the hedgehog's artist

The sheet treats the ball as the same four quill groups pulled round a tucked
body, "not a new part", and says the tuck is "believable as a cartoon tuck, not
as a strict volume-preserving one" (`hedgehog/NOTES.md`). The design swaps in a
separate quilled sphere by scale (`FAMILY-RIG.md` §2.2) because rigid 3D plates
cannot fuse into a disc.

- **Recommendation:** the swap, with the sphere built from
  `hedgehog/pose-ball.svg` so it is the artist's ball. `curl-up` is 0.20 s — five
  frames — so the swap is one frame.
- **What would change the recommendation:** if `pop-open`'s half-open hold (one
  eye in the gap) cannot be made to read with a sphere and a hidden body, the
  ball needs a real gap and the plate-re-posing route has to be tried.

### OQ-13. Small things that each cost a bone — Owner / Group

The largest family skeleton is 34 bones against the contract's limit of 40.

| Thing | Asked for by | Cost | Recommendation |
|---|---|---|---|
| The second telescoping stage (`tele_L`, `tele_R`) | this design, to get 0.52 P of extension instead of Hazbot's 0.28 | 2 core bones on every character, and a difference from Hazbot's skeleton | Keep, but decide on the mannequin: if Hazbot's sliding hand alone (9 px at stage scale) reads as "thrust the sign high" once the pole shoots through the fist, drop `tele_*` and match Hazbot exactly. |
| The mole's lamp knocked 10° askew until the settle | `group/SCRAMBLE.md` §A, 1.15 s | `hardhat` becomes an add-on bone on the mole | Yes — a good gag for one bone. |
| Per-plate quill motion on the hedgehog | `hedgehog/NOTES.md`, "How flare / flat should move" | about 20 bones instead of 5 row bones | No. Rows, staggered in time. Split only the crown's front row if rows prove too coarse. |
| A wiggle bone for the hedgehog's new snout | nobody yet | 1 bone | No — rigid, like the rabbit's teeth. |

### OQ-14. Which character is the pathfinder — Owner, informed by OQ-11

- **Recommendation:** the chick, after the featureless mannequin
  (`FAMILY-RIG.md` §11). It is one of the three characters the owner named, the
  smallest (so it settles outline and face legibility), the most extreme
  proportion (so it settles clip sharing), and its add-ons are cheap.
- **The alternative, and when to take it:** the rabbit's generator is the only
  one that is already close to a build input. If the chick's generator will not
  be brought to that method, use the rabbit to prove the INPUT path only, knowing
  the rabbit may be replaced (OQ-15); the chick is still the first character
  taken all the way through.

### OQ-15. Rabbit and mole may be replaced — Owner

`STYLE.md` says the rabbit and mole "were chosen by the designer … and are open
to replacement"; `group/SCRAMBLE.md` notes its blocking depends on "a tall
bounder and a ground-popper".

- **Consequence for the rig:** nothing in the shared skeleton, the shared
  library or the contract's general checks names either animal. A replacement
  costs one spec, one set of own clips, and one row in each of the contract's
  per-character tables.
- **Recommendation:** rig them last (`FAMILY-RIG.md` §11) and decide before the
  crocodile is finished.

---

## Other design sessions'

### OQ-10. Sign placement and stance heights for the one-handed side hold — Group

`group/SIGNS.md` and `group/RIG-NEEDS.md` predate the owner's decision. They
place the board over the holder's own head and say it is "never held out to the
side", reject side-held boards after measuring overlap at the 96 px pitch, give
the mole a two-handed grip, and set stance heights (34 px above `head_top`,
12 px above, 10 px below) for that placement.

What needs re-deriving, with the numbers this design can offer
(`FAMILY-RIG.md` §4.1–4.2; all derived from the body plan, none measured):

- The grip must be at least 0.95 P (95 plan units) from the centre line to clear
  the widest head (the hedgehog's hood, 85). At scale 1.0 that is 30 px to the
  holder's side.
- If every character holds in the same hand, every board shifts the same way and
  the 38 px of air between 58 px boards is preserved. Whether that is enough once
  boards are beside heads rather than over them should be measured again, with
  the boards raised above the tallest neighbouring head.
- The holding hand has about 32 px of vertical travel at scale 1.0 and 20 px on
  the chick; the stance table drew 44 px. A board that starts above an 82 px head
  and travels 44 px tops out at 184 px, outside the 176 px gang strip.
- The mole's two-handed grip and its "re-grips with its other big hand" idle are
  now a one-handed hold and `swap-hands`.

- **Recommendation:** the group session redraws `signs-sheet.svg` for the side
  hold and restates the three stances as hand height plus pole tilt and sway,
  with a board-travel budget that fits the strip (about 36 px). Until then the
  rig carries stance as runtime parameters, so no clip waits on the answer.

### OQ-11. What the character sheets hand to the build — Artists

The first-round turnarounds do not share id conventions, the mole's repeats part
ids within one SVG, the rabbit's and crocodile's are not in a neutral pose, and
only the rabbit's generator holds a 3D model (`FAMILY-RIG.md` §8.4 has the
table). Hazbot's build, meanwhile, generates every part analytically from a
`SPEC` table and measures no drawing at all.

- **Recommendation**, in order of value:
  1. Every generator adopts the rabbit's method (the owner's "method that worked
     best", `STYLE.md`) and writes a `rig-input.json`: per part its bone, its
     ellipsoid blobs in plan units in a neutral pose, its palette colour; per
     add-on bone its pivot. The build then never measures a drawing, exactly as
     Hazbot's does not.
  2. Failing that, every generator emits a NEUTRAL turnaround (limbs straight,
     add-ons symmetric) beside the posed one, with ids in the form `view_<view>`
     and `<view>-<part>`, unique in the document.
  3. `STYLE.md`'s part list gains `fingers_L/R` (the finger pad that closes the
     mitten over a pole; `group/RIG-NEEDS.md` §2 calls it `hand_R_front`) and the
     hedgehog's `snout`.
- **Assumed meanwhile:** route 2, with the per-sheet differences absorbed by the
  spec's `source.sheet` block.

---

## Unverified premises this design rests on

Not decisions, but the reader should know which load-bearing statements are
general knowledge rather than something read or measured in these repositories.
Each is proved or refuted on the mannequin before any character is built
(`FAMILY-RIG.md` §11 step 1). If one fails, the named fallback applies.

| Premise | Used for | Fallback if false |
|---|---|---|
| A clip can be mirrored left↔right at load by swapping `_L`/`_R` and negating quaternion y, z and translation x, given the rest-frame rule of `FAMILY-RIG.md` §1.2 | authoring one side of each sided clip | bake both sides in the build, as Dot does (`/Users/chaddorsey/Dropbox/dev/codap-spirit-animal/pipeline/02_build_clips.py`, `_point_for`) |
| A custom vertex attribute named `_OUTLINE_NORMAL` survives Blender's export and three.js's loader | the outline on hard-edged parts | bevel hard edges and use ordinary normals, as Hazbot's hull does |
| An inverted hull offset applied before skinning collapses with a zero-scaled bone | hiding the hedgehog's ball and the finger pads | hide those shells by moving them inside the torso instead of scaling |
| three.js additive blending (`makeClipAdditive`) composes a one-pose posture over full-weight clips without drift | `posture` and `breath` | bake posture into each character's own clips; fold `breath` into `eager-idle` |
| A second skinned mesh can share the first's geometry and skeleton, with a different shader, at load | the runtime outline hull | bake the hull into the GLB, as Hazbot does, and accept the bytes |
| Alpha-hashed discard gives an acceptable fade at these sizes | reduced-motion fades with an outline | fade the whole family by fading the stage canvas's CSS opacity for those characters' region |
| `rsvg-convert --export-id` with a stroke-removing stylesheet isolates one part's fill (the options exist in the installed tool; the result was not tried) | the fallback sheet reader | the `rig-input.json` route (OQ-11), which needs no SVG reading |
| Hazbot's clips, addressed by direction and leg IK, replay on a rig with the same names (U5: "untested") | sharing pose functions between Hazbot and the family | author the family's shared clips from scratch against the mannequin |

Confirmed by the Hazbot build, and so no longer on this list: Blender 5.1.2
exports one animation per NLA track with dense keys; a post-export strip leaves
only authored channels; the build is deterministic without a `.blend` file;
rigid one-bone weights and an inverted hull work for this kind of character.
