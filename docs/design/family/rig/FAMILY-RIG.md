# Hazbot family — rigging and build specification

Written 2026-11-20. Design only: no family character has been built, and no
number in it has been measured on a family model, because none exists. The stage
(plan Unit 4) and 3D Hazbot (plan Unit 5) WERE built while this was being
written; what is said about them below was read from their files.

Scope: how the five animal robots of `docs/design/family/STYLE.md` (crocodile,
hedgehog, chick, rabbit, mole) become rigged GLB characters that share ONE
skeleton and ONE clip library, and sit beside 3D Hazbot on the stage built by
Units 4 and 5 of `docs/plans/2026-11-19-001-feat-hazbot-roaming-avatar-plan.md`.

Companion files in this folder:
- `family-rig-contract.md` — the checkable contract a family GLB must pass.
- `OPEN-QUESTIONS.md` — decisions that are the owner's or wait on the Hazbot build.

All paths are relative to `/Users/chaddorsey/Dropbox/dev/hazbot` unless they
begin with `/`. "Dot" is the axolotl character in
`/Users/chaddorsey/Dropbox/dev/codap-spirit-animal` (abbreviated `DOT/` below).

## 0. How to read the claims in this document

Every claim carries one of three kinds of provenance:

- **[read: path]** — I read it in that file on 2026-11-20.
- **[derived]** — arithmetic or geometry worked here from numbers that were read.
- **[general]** — my general knowledge of Blender, glTF or three.js, NOT verified
  in these repositories. Each of these must be re-proved on the pathfinder
  (§11) before anything depends on it.

### State of the things this design must conform to, as found on 2026-11-20

| Thing | State | Consequence |
|---|---|---|
| `packages/stage/src/rig-contract.ts` | **Exists** (117 lines; `docs/design/family/COORDINATION.md` gives its commit as `99f1158`). Read in full. | Binding. §0.1 lists what it fixes. |
| Rest of `packages/stage/src/` | **Exists** — landed near the end of writing. `character.ts`, `stage.ts` and `docs/completion/U4.md` were read. | Binding. §0.2 lists what it fixes. Earlier assumptions about the stage, marked (A-U4) in drafts, are now replaced by what the code does. |
| `assets/hazbot/` | **Exists** — landed at the very end of writing. `hazbot.glb` (728,244 bytes) was parsed, and `docs/completion/U5.md` and the head of `blender/01_build_model.py` and `02_build_clips.py` were read. `docs/HAZBOT-CHARACTER.md` was NOT read. | Conformed to where a choice was open (bone names, rest axes, telescoping wrist, build method). §0.3 lists what it fixes and where the family deliberately differs. |
| `STYLE.md` | Gained a last section, "Owner decisions after the first round of sheets (2026-11-20)", WHILE this document was being written. | Binding: one-handed side hold, telescoping forearm as a flourish, one piece of species hardware below the visor (§2.3, §4). |
| Character sheets | All five folders hold a `build.py` generator, a `turnaround.svg` with four views (front, three-quarter, side, back), expression and sign-pose sheets and a `NOTES.md`. First-round; they landed while this was being written and may change. Their sign poses (pole behind the head) are withdrawn by the owner. | Read and used. The artists' conventions differ from each other (§8.4); what is still assumed is marked **(A-ART)**. |
| Group behaviour | `docs/design/family/group/SCRAMBLE.md`, `SIGNS.md`, `RIG-NEEDS.md` exist and were read; `SCENARIOS.md` exists and was not read. They predate the owner decisions above. | Clip names, durations, locators, draw order and stage scale here follow them, except where `STYLE.md` now overrules (§4). |
| `docs/design/family/COORDINATION.md` | Read. | It asks the build session to record Hazbot's bone list, face method and look in `docs/completion/U5.md`. |

This document was corrected three times during writing, each time because one
of the inputs above changed:

1. When the sheets and `SIGNS.md` appeared, the sign hold became "in front of the
   chest, pole drawn behind the head".
2. When the owner withdrew that hold, §4 was rewritten for a one-handed side
   hold and a telescoping forearm.
3. When the stage and Hazbot landed, the skeleton was renamed and re-posed to
   match Hazbot's (`hips`, arms resting 28° out), the telescoping was changed to
   Hazbot's sliding hand, the shared clips were moved INTO each character's GLB
   because the stage loads one file per character, and the budgets were re-based
   on Hazbot's measured sizes.

Each of those reversed something this document had recommended. Read what
remains with that in mind: the sheets are first-round and still moving, and
`docs/HAZBOT-CHARACTER.md` has not been read.

### 0.1 What `rig-contract.ts` already fixes [read: packages/stage/src/rig-contract.ts]

- glTF space is +Y up with the character's FRONT on +X; in Blender the character
  faces +X with +Z up. The scene origin is the FOOT POINT.
- Clip names use underscores or hyphens, never dots.
- `REQUIRED_CLIPS` = `idle, travel, point, look-hold, speak, indicate-region,
  react-positive, react-concern, celebrate, go-home`. `checkRig` reports each one
  that is absent. **A family character must therefore carry all ten, including
  `speak`, although the family never speaks** (`STYLE.md`). §5 says what each
  means for the family.
- `REQUIRED_NODES` = `head, eye_L, eye_R, hand_L, hand_R`.
- Any node matching `/^(eye|eyelid|pupil)/i` is an eye bone. Any clip matching
  `/^(blink|eye)/i` is an eye clip and may key ONLY eye bones; every other clip is
  a body clip and may key NO eye bone.
- `MAX_GLB_BYTES = 3_000_000`; a file of exactly that size fails (`>=`).
- `ClipManifestEntry` is `{ name, seconds, loop }`.
- `checkRig` takes a neutral `RigDescription` (`nodes`, `clips[].trackNodes`,
  `byteLength`). It can be fed from a GLB read in Node or from three.js at load.

Nothing in this document contradicts those. Where this design adds rules, they
are stricter, never looser.

### 0.2 What the stage as built fixes [read: packages/stage/src/character.ts, stage.ts; docs/completion/U4.md]

- **One file per character.** `Character.load(stage, { url, clipsUrl, … })`
  fetches one GLB and one clip manifest, and runs `checkRig` on the GLB's RAW
  tracks, before any stripping; any problem rejects the load. So a character GLB
  must by itself contain all ten required clips, and must already be free of
  rest-pose tracks on eye bones. (§1.6)
- Layers: one base loop, one one-shot that fades the base out, and `blink` on a
  1.8–5.3 s timer if the rig has it. Nothing additive, no masks.
- Gaze: after the mixer, both eye bones get one shared rotation toward the
  target, clamped to 0.45 rad, and slerp back to rest with no target —
  unchanged from Dot.
- `moveTo` turns the character a full quarter turn (±π/2) toward its target;
  `pointAt` and `indicateAt` use a 0.38π three-quarter turn. `facingOverride` is
  a public flag that stops the stage setting the yaw.
- Size: `setPixelHeight(px)` scales by the model's bounding-box height.
- Fades (reduced motion) set `opacity` and `transparent` on every material found
  in the model when the `Character` is constructed.
- The stage has an ambient and two directional lights, `antialias: true`, and
  sets the pixel ratio to the device's, uncapped. The camera is orthographic at
  40 px per world unit. GLB and manifest URLs are cache-busted with `Date.now()`.
- `mixer`, `actions`, `bones`, `model`, `root` are public and read-only; `base`,
  `oneShot`, the gaze state and `gazePass` are private. The constructor is public
  and takes an already-parsed glTF.

### 0.3 What Hazbot as built fixes, and where the family differs [read: docs/completion/U5.md; measured from assets/hazbot/hazbot.glb]

Hazbot's 21 bones:

```
root → hips → torso → head → { helmet, eye_L, eye_R, brow_L, brow_R }
                    → arm_upper_L → arm_lower_L → hand_L        (and _R)
            → leg_upper_L → leg_lower_L → foot_L                (and _R)
```

| Hazbot fact | The family |
|---|---|
| Names follow `STYLE.md`'s part list, plus `root` and `hips` | **Adopted.** (An earlier draft called `hips` "pelvis".) |
| Rest axes, measured from the GLB: trunk bones point up with local X to the character's left; leg bones point down with local X to the character's right; eye bones point forward with local Z up | **Identical** to the convention this document had derived independently (§1.2). |
| Arms rest 28° out from vertical (`"out_deg": 28.0` in its `SPEC`); legs straight down | **Adopted** as the family's rest pose. |
| Joint positions are the `STYLE.md` plan scaled by 0.213 (so the 150-wide head is the art's 32) and then by 0.0303 to Blender units: shoulders ±9.0, arm 6.4 + 6.4, hips ±3.8, leg 4.7 + 4.3 | **Same plan, same unit** (§1.1). Hazbot's hip joint sits about 7 % higher than the plan's (0.345 against 0.323 file units); the family follows the plan and the sheets. See OQ-1. |
| `hand_*` is not fixed to the forearm: it slides along it — a telescoping wrist of 6 art units, keyed as `hand_L` translation in `point` and `indicate-region` | **Adopted** as the first stage of the family's telescoping forearm (§4.3). |
| Face is geometry and bones: eye discs on `eye_*` (rotate to slide, scale local Z to blink), brow tubes on `brow_*` keyed by body clips, a tube mouth. U5 notes "the screen cannot show a pictogram without a rebuild; a family member that needs that should use a textured or swappable screen instead" | **Differs, on U5's own advice**: canvas-textured screen (§3). The family has no `brow_*` or `helmet` bones. |
| Outline is an inverted hull baked into the GLB as duplicated geometry, 0.55 art units; tones are one material per palette entry assigned per face (15 materials, 15 primitives); materials are lit PBR, and U5 notes an unlit material "would match the flat art more exactly" | **Same outline idea, different delivery** (§7): hull made at runtime, tones in one unlit shader. OQ-6. |
| Clips: whole frames at 24 fps, keys from frame 0, every one-shot starts from the rest pose, every loop closes; `strip_glb()` removes every channel a pose function did not author (1,001,960 → 728,244 bytes); two builds give identical bytes; no `.blend` file | **Adopted**, including reusing `strip_glb()`. |
| `speak` is a 2.5 s loop; `go-home` is a one-shot | The family's `speak` is a loop too (§5.1). |
| 9,483 vertices, 18,062 triangles (hulls included), no images; animation data is 94,420 bytes for 17.0 s of clips [measured] | §9's budgets are re-based on these. |
| Not yet seen on the stage: "Lighting, … cross-fades between clips, and procedural gaze on these eye bones are untested there" | The same is true of everything here. |

---

## 1. The shared core skeleton

### 1.1 Units and axes

- **Armature space** (Blender): +X = character's front, +Y = character's LEFT,
  +Z = up. [read: DOT/pipeline/02_build_clips.py, `Poser.aim` docstring;
  rig-contract.ts]
- **Lengths in this document are in P: 1 P = 100 plan units** of `STYLE.md`'s
  200 × 300 box. The box is 2.00 P wide × 3.00 P tall; the ground line (y = 285)
  is Z = 0; the centre line (x = 100) is Y = 0. [derived]
- **In the GLB, 1 P = 0.6454 units** — Hazbot's unit: its build scales the plan
  by 0.213 and then by 0.0303 [read: docs/completion/U5.md, build output
  `scale=0.03030` and "factor 0.213"]. Using the same constant makes a family
  skeleton and Hazbot's the same size in the file, so a translation track means
  the same thing on both. `skeleton.json` holds the file-unit values; every
  number written in this document and in the contract is in P.
- **Front view → armature:** `Y = (x − 100) ÷ 100`, `Z = (285 − y) ÷ 100`.
  Image-right is the character's left, so `STYLE.md`'s shoulder pivot (142, 174)
  is `arm_upper_L`. [derived; `STYLE.md` says left/right are the character's]
- **Side view → armature:** the character faces image-LEFT, so
  `X = (100 − x) ÷ 100`. `STYLE.md` does not state the facing, but the
  generators agree: "side (facing left) sx = 100 - z"
  [read: docs/design/family/crocodile/build.py docstring]; "side facing left"
  [read: docs/design/family/rabbit/NOTES.md, Method]; "toe towards -x"
  [read: docs/design/family/mole/build.py, `foot_side`].
- Bones run along their local +Y, as in Blender and as Dot's runtime assumes
  [read: DOT/web/src/character.js, `PAW_TIP` comment].
- Side suffixes are `_L` / `_R` with an underscore, as Dot's bones and
  `rig-contract.ts`'s required nodes are. Never `.L`: three.js strips dots from
  track node names [read: rig-contract.ts comment].

### 1.2 Roll convention — stated as axes, enforced as matrices

Blender's roll angle is easy to get subtly wrong, so the convention is stated as
the direction of each bone's local axes at rest, and the build sets roll with
`EditBone.align_roll(z_axis)` [general] and then ASSERTS the resulting rest
matrix against the table. The contract (C-REST) compares matrices, not rolls.

**The rule every bone obeys** [derived]: a centre-line bone's local X axis is
the lateral axis (parallel to armature ±Y), and a left bone's rest frame is the
mirror image of its right twin's with the X axis negated. Hazbot's skeleton
already obeys it [measured from `assets/hazbot/hazbot.glb`: trunk X = character's
left; both legs X = character's right; arms X perpendicular to the bone in the
frontal plane, left and right mirror images with X negated]. Two consequences:

1. Rotation about local X is forward-and-back swing for a limb, nod for the
   head, lift for a tail.
2. **A clip can be mirrored left↔right at load time** by swapping `_L`/`_R` in
   track names and mapping every quaternion `(x, y, z, w) → (x, −y, −z, w)` and
   every translation `(x, y, z) → (−x, y, z)`. So the library authors ONE side of
   every sided gesture (§5). This must be proved on the mannequin before the
   library relies on it; the fallback is to bake both sides, as Dot does with
   `_point_for("L")` / `_point_for("R")` [read: DOT/pipeline/02_build_clips.py].
   Hazbot's `point` is single-armed and relies on the stage turning the
   character [read: docs/completion/U5.md, Deviations].

| Class of bone | Local +Y (bone axis) | Local +Z | Local +X (follows) | Positive X rotation | Positive Z rotation |
|---|---|---|---|---|---|
| Trunk: `root`, `hips`, `torso`, `head`; ears | up | front | character-left | pitch forward (nod down) | lean toward character's right |
| Legs: `leg_upper/lower` (both sides, NOT mirrored) | down | front | character-right | swing forward | swing toward character's left |
| Arms: `arm_upper/lower`, `tele`, `hand` | down and 28° outward | front | perpendicular to the bone in the frontal plane; toward character-right on both sides | swing forward | swing toward character's left |
| `foot_L/R`, `eye_L/R`, `jaw`, grips | front (feet tilt down to the toe) | up | character-right | toe/jaw/eye tips UP | yaw toward character's left |
| Tails, quill rows, shell | back | up | character-left | tip rises | tip swings toward character's right |

Limb axes point the same way on both sides rather than being mirrored: the same
number swings both arms forward, and the mirror rule stays a pure sign flip.

### 1.3 Core bones — every family character has exactly these

Rest positions are in armature space, in P (§1.1), from the `STYLE.md` plan
table. They are identical in every family GLB (C-REST).

| Bone | Parent | Rest head (X, Y, Z) | Rest tail | Plan source | Keyed by |
|---|---|---|---|---|---|
| `root` | — | (0, 0, 0) | (0, 0, 0.30) | foot point | only clips flagged `root` (§5) |
| `hips` | `root` | (0, 0, 0.50) | (0, 0, 0.62) | hip line y = 235 | body clips (the only core bone they translate) |
| `torso` | `hips` | (0, 0, 0.50) | (0, 0, 1.25) | torso y 235 → 160 | body clips |
| `head` | `torso` | (0, 0, 1.25) | (0, 0, 1.90) | neck pivot (100, 160) → head centre (100, 95) | body clips; additive head-aim at runtime |
| `eye_L` | `head` | (0.55, +0.22, 1.85) | +0.15 along +X | driver bone, see §3 | eye clips and the gaze pass ONLY |
| `eye_R` | `head` | (0.55, −0.22, 1.85) | +0.15 along +X | driver bone | eye clips and the gaze pass ONLY |
| `arm_upper_L` / `_R` | `torso` | (0, ±0.42, 1.11) | (0, ±0.56, 0.85) | shoulder (142 / 58, 174), length 30, resting 28° out | body, sign clips |
| `arm_lower_L` / `_R` | `arm_upper_*` | (0, ±0.56, 0.85) | (0, ±0.70, 0.58) | forearm 30 | body, sign clips |
| `tele_L` / `tele_R` | `arm_lower_*` | (0, ±0.70, 0.58) | 0.04 further along the arm | at the wrist; the telescoping sleeve (§4.3) | ONLY clips flagged `telescope` |
| `hand_L` / `_R` | `tele_*` | (0, ±0.70, 0.58) | (0, ±0.76, 0.47) | mitten radius 13 | body, sign clips; translated ONLY by clips flagged `telescope` |
| `leg_upper_L` / `_R` | `hips` | (0, ±0.18, 0.50) | (0, ±0.18, 0.28) | hip (118 / 82, 235), thigh 22 | body clips; foot IK |
| `leg_lower_L` / `_R` | `leg_upper_*` | (0, ±0.18, 0.28) | (0, ±0.18, 0.08) | shin 20 | body clips; foot IK |
| `foot_L` / `_R` | `leg_lower_*` | (0, ±0.18, 0.08) | (0.20, ±0.18, 0.08) | foot 34 × 16 on the ground line | body clips; foot IK |

That is 20 core bones. `+` is `_L`, `−` is `_R`. The canonical rest pose is
Hazbot's: arms straight and 28° out from vertical, legs straight down. A
turnaround drawn with limbs at other angles is normalised by the build (§8.4),
never by changing this table.

Against Hazbot's 21: the family has every Hazbot bone except `helmet`, `brow_L`
and `brow_R`, with the same names and parents, plus `tele_L/R` inserted above
each hand. A clip authored for Hazbot would play on a family member with its
brow and helmet tracks finding no target; a family clip plays on Hazbot with
`tele_*` tracks finding no target.

**Sockets** — required by name in every character, NEVER keyed by any clip,
rest transform free per character (they carry no clip data, so they cannot break
sharing):

| Socket | Parent | Purpose |
|---|---|---|
| `grip_L`, `grip_R` | `hand_L`, `hand_R` | sign-pole attach point; local +Y is the pole axis (§4) |
| `fingers_L`, `fingers_R` | `hand_L`, `hand_R` | carries the finger pad that closes the mitten over a pole (§4.2); the runtime sets its scale to 1 while that hand holds a pole and 0 otherwise |
| `lamp` | `head` | the white lamp every member carries (`STYLE.md` design language 5); runtime glow attaches here |
| `face_centre` | `head` | centre of the visor screen; gaze, `snap-attention` and `lean-in` measure from it [read: group/RIG-NEEDS.md §2] |
| `head_top` | `head` | top of the head SHELL, excluding ears, quills and eggshell. `SIGNS.md` measures every sign stance from this point so a tall character does not look surest [read: docs/design/family/group/SIGNS.md, "Stance"] |
| `emote` | `head` | the point above the tallest thing on the head (rabbit ears, hard hat) where an emote or bubble may sit without overlap |

`RIG-NEEDS.md` §2 asks for named locators. The sidecar manifest (§8.6) carries a
`locators` table mapping each to a node, so no node is duplicated: `foot` →
`root` (the origin is the foot point); `sign_socket` → the holding grip;
`hand_R_front` → `fingers_R`; and per character `tail_tip` → `tail_5`,
`nose_tip` → a socket on the mole's `snout`, `quills_root` → `quills_crown_1`,
`eggshell_cap` → the chick's bone of that name, `ear_L` / `ear_R` → `ear_L_1` /
`ear_R_1`.

Total required: **28 nodes** (20 core bones + 8 sockets). Dot has 23 joints
[measured from `DOT/web/public/axolotl.glb`: one skin, 23 joints].

Why the trunk is three bones and not Dot's `pelvis–spine–chest–head`
[read: DOT/pipeline/01_build_rig.py]: the family are rigid-shelled robots drawn
as separable rigid parts (`STYLE.md` "built from separable parts"). One rigid
`torso` part gets one bone. `hips` exists so the legs can stay planted while
`torso` leans or twists; nothing is weighted to it.

### 1.4 Skinning: rigid, one bone per part

Every named part of a turnaround becomes one closed shell weighted 1.0 to exactly
one bone. No blended weights anywhere. Dot already does this for its gills, limbs
and eyes ("rigid per island") and blends only along its soft spine and tail
[read: DOT/pipeline/01_build_rig.py docstring and weights section]; a robot has
no soft spine. Joints are overlapping rounded ends — `STYLE.md` requires parts be
"drawn complete (not cut off where another part overlaps)", which is exactly what
a ball-jointed rigid rig needs.

All shells are joined into ONE skinned mesh per character (one draw call for the
body, one for its outline; §7).

### 1.5 Per-character proportions: uniform scale above the skeleton — chosen

**Decision.** Every family GLB contains the same skeleton with bit-identical
rest transforms on the 20 core bones (§1.3), authored at plan size. A
character's size is ONE uniform scale factor, stored in its sidecar manifest
(§8.6) and applied at runtime to the group above the model — the place Dot
already applies size (`setPixelHeight` sets `this.root.scale.setScalar`)
[read: DOT/web/src/character.js]. Everything that makes a chick look unlike a
crocodile lives in the MESH and in ADD-ON bones, never in core rest transforms.

This is what `STYLE.md` already asks of the artists: "the whole plan may be
scaled uniformly per character, with the ground line fixed" and characters differ
"not in where joints sit relative to each other". Scaling about `root` at the
foot point keeps the ground line fixed by construction.

Why the scale is in the manifest and not baked into the GLB: with it out of the
file, "same skeleton" is a byte-level comparison of rest matrices against one
master table (C-REST), with no per-character factor to divide out.

**Rejected: per-character bone lengths** (different rest translations, e.g. a
rabbit with longer shins). What breaks:

1. **Translation tracks are absolute.** A glTF translation track holds the
   bone's full local translation, not a delta, and three.js writes it verbatim
   [general]. Any clip that translates a bone snaps it to the authoring
   skeleton's length.
2. **The exporter makes (1) universal.** Blender's glTF exporter bakes
   rest-pose tracks for EVERY bone into EVERY clip — Dot's `blink` ships 69
   tracks [read: DOT/web/src/character.js, constructor comment; measured: 69
   channels per animation in `axolotl.glb` = 23 joints × 3]. Dot's runtime
   strips tracks that are constant AT THE LOADED MODEL'S BIND VALUE and keeps
   "constant-but-posed" ones. A shared clip played on a skeleton with different
   lengths has constant translation tracks that do NOT equal that skeleton's
   bind, so the strip keeps them and every clip snaps every limb to master length.
3. **Contacts break even with rotation-only clips.** Feet meet the ground at a
   hip height equal to leg length; a hand meets a pole at a place fixed by arm
   length. Different lengths mean floating or sunk feet and a sign that drifts
   out of the hand, in every clip, for every character — a per-clip,
   per-character IK repair with no end.
4. **One library becomes five.** The repair for (1)–(3) is to re-bake every clip
   per character. Dot's clips are procedural pose functions, so that is possible,
   but animation data is the largest thing in the file — about 1.03 MB of Dot's
   2.44 MB GLB [measured from `axolotl.glb`: bytes of all animation sampler
   accessors] — and it would be paid five times.

**Also rejected: per-bone rest scale** (e.g. `leg_upper` at 0.8). Scale tracks
are absolute too; Dot's clips key scale for squash and stretch (`root`, `chest`,
eyes) [read: DOT/pipeline/02_build_clips.py, `_hop`, `_idle`, `_blink`], and the
baked constant-1.0 scale tracks would overwrite a 0.8 rest scale in every clip.
C-REST forbids any rest scale other than 1.

**What the chosen option costs.** A character cannot have genuinely longer legs
or arms. A "long-legged" look must come from the mesh (a taller foot, a slimmer
shin), from posture (§6), or from an override clip (§6). If the owner wants a
character whose joints truly sit elsewhere, that is OQ-9, not a build option.

### 1.6 Where the shared clips physically live

**Chosen: every character's GLB contains the whole shared library**, built from
one set of pose functions onto the identical skeleton, so the shared clips are
byte-identical in all five files (contract C-SHARE-1 checks exactly that).

Reasons, both read from what now exists:

1. **The stage loads one file per character and validates that file.**
   `Character.load` fetches one GLB, runs `checkRig` on it and rejects it if any
   of the ten required clips is missing [read: packages/stage/src/character.ts,
   `Character.load`]. A character GLB without the shared clips cannot be loaded
   by the stage as built.
2. **The duplication is cheap.** Hazbot's stripped animation data is 94,420
   bytes for 17.0 s of clips [measured from `assets/hazbot/hazbot.glb`] — about
   5.6 KB per second. The family's 37 shared clips total about 30 s, so roughly
   170–250 KB per character, under 1.3 MB across five.

An earlier draft shipped the library once, in a separate `family-clips.glb`
bound to each character by node name. That saves about 1 MB and needs the stage
to compose a character from two sources. It remains available as a later
optimisation (OQ-3) and the build still writes `family-clips.glb` — the skeleton
and shared clips with no mesh — as the reference the contract compares each
character against. It is not loaded by the page.

**Tracks are stripped at build time.** `checkRig` sees the raw tracks, and
Blender's exporter bakes a rest-pose track for every bone into every clip — Dot's
`blink` ships 69 [read: DOT/web/src/character.js, constructor comment; measured:
69 channels per animation in `axolotl.glb`]. Unit 4's note says the consequence
outright: a GLB exported that way "would be rejected as 'body clip keys eye
bone'" [read: docs/completion/U4.md]. Hazbot's build solves it with
`strip_glb()`, which keeps only the (bone, path) pairs each pose function
touched [read: assets/hazbot/blender/02_build_clips.py; docs/completion/U5.md].
The family build reuses that function.

---

## 2. Add-on chains per character

Add-on bones are the only skeletal difference between characters. Rules:

- Names come from `STYLE.md`'s part list (`tail_1..n`, `ear_L/R`, `jaw`, …).
  No add-on name may start with `eye`, `eyelid` or `pupil` (it would be classed
  as an eye bone by `rig-contract.ts`).
- **Shared clips never key add-on bones.** A track for a node a character lacks
  makes three.js warn once per track per character [general], and a shared clip
  cannot know every character's add-ons anyway.
- Add-on motion during a shared clip comes from (a) runtime springs, and (b)
  optional per-character **companion clips** (§6.2) that key only add-on bones.
- "Driven by" below: **clip** = authored tracks in signature or companion clips;
  **spring** = runtime secondary motion; **both** = spring by default, and a clip
  that keys the chain takes it over for its duration.

| Character | Bone | Parent | Rest | Driven by | Used for |
|---|---|---|---|---|---|
| Crocodile | `jaw` | `head` | hinge at the lower back of the head; the pale lower jaw, shorter than the snout [read: crocodile/NOTES.md] | clip | the 4° clack in its eager idle, pant after the slide |
| Crocodile | `tail_1` … `tail_5` | `torso`, then chained | root at plan (100, 228) on the back; four ball segments and a pointed tip | both | travelling-wave whip on the slide, overshoot on the skid, the tail thump, the 2 Hz tip tap |
| Hedgehog | `quills_crown_1`, `quills_crown_2` | `head` | front row (7 plates) and back row (4 plates) of the hood crest | both | flare and flatten, as a wave |
| Hedgehog | `quills_back_1` … `quills_back_3` | `torso` | three tiers of plates down the back | both | flare and flatten; continue the wave |
| Hedgehog | `ball` | `root` | centre of the curled ball | clip (scale, bounce) + procedural spin | the curl (§2.2) |
| Chick | `jaw` | `head` | lower beak hinge | clip | beak opens when eager [read: chick/build.py, expressions table] |
| Chick | `tuft` | `head` | feather tuft root, top of head | both | up when eager, droops when deflated |
| Chick | `eggshell_cap` | `head` | upper shell half, worn as the head piece | clip + spring wobble | hatch pop; "eggshell cap jumps" on surprise |
| Chick | `egg_base` | `root` | lower shell half, on the ground | clip | the drop, the hatch, kicked away |
| Chick | `tail_1` | `torso` | tail feathers | spring | — |
| Rabbit | `ear_L_1`, `ear_L_2`, `ear_R_1`, `ear_R_2` | `head`, then chained | root hinge in the ear mount, mid hinge 52 units up [read: rabbit/NOTES.md] | both | each ear driven separately; root leads, segment 2 lags and overshoots |
| Rabbit | `tail_1` | `torso` | white ball low on the back | spring (+ one wag) | — |
| Mole | `claws_L`, `claws_R` | `hand_L/R` | the spade plate on each hand | clip | dig, fold flat along a pole |
| Mole | `snout` | `head` | the snout below the visor | clip | the 2 px, 3 Hz nose wiggle of its eager idle |
| Mole | `tail_1` | `torso` | stub | spring | — |

Add-on counts: crocodile 6, hedgehog 6, chick 5, rabbit 5, mole 4. With 28
required nodes the largest skeleton is 34. The contract allows 40. (Hazbot has 21.)

Three rules the sheets make necessary:

- **Add-on rest poses are left–right symmetric**, like the core's. The crocodile
  sheet draws the tail swung to the character's left so its tip shows from the
  front [read: crocodile/NOTES.md, Decisions]; the rabbit's ears are drawn
  deliberately unmatched [read: rabbit/NOTES.md]. In the RIG the tail rests
  straight back and the ears rest mirrored; the drawn asymmetry is that
  character's posture clip (§6.2). Otherwise the mirror rule of §1.2 fails for
  those chains.
- **One bone per quill ROW, not per plate.** The hedgehog sheet gives every plate
  its own pivot and asks for flare as rotation plus length scale, run as a wave
  from crown to rump about two frames apart [read: hedgehog/NOTES.md, "How flare /
  flat should move"]. Twenty-odd plate bones would double the skeleton. Five row
  bones, each scaling and tilting its row about the row's root line, staggered in
  time, give the wave. If the pathfinder pass on the hedgehog shows rows are too
  coarse, the crown's front row is the first to split.
- **The chick has no wing bones.** Its sheet has no `wing_L/R` group; the arm
  chain IS the wing and the wing tip is the mitten [read: chick/turnaround.svg
  group ids; chick/detail-wing-grip.svg]. That is the simplest possible case for
  clip sharing: the chick's wings play every shared arm clip unchanged.

Things that look like add-ons but get NO bone because they are rigid: the
crocodile's `snout`, teeth, `plates_crest`, `plates_head` (head) and
`plates_back` (torso); the chick's upper `beak`; the hedgehog's `ear_L/R` and
snout; the rabbit's `ear_mount_L/R`, nose light, `teeth`, `cheek_L/R`; the mole's
`hardhat`; every visor frame.

### 2.1 Runtime springs

A small damped-spring pass over the listed chains, run after the mixer and before
gaze — the same post-mixer slot Dot's gaze pass uses
[read: DOT/web/src/character.js, `update()` order]. [general] for the technique.
Requirements:

- Fixed sub-steps of 1/60 s. Dot's render loop clamps `dt` to 0.25 s as a
  backgrounded-tab guard [read: DOT/docs/DOT-INTERACTION-STACK.md §3]; one
  0.25 s spring step explodes. After any frame gap over 0.1 s the chain is reset
  to its clip pose instead of simulated.
- Parameters (stiffness, damping, per-segment falloff, max angle) come from the
  character's sidecar manifest (§8.6), not from code.
- A chain keyed by the currently playing signature or companion clip is not
  simulated; the spring fades back in over 0.15 s when that clip ends.
- Under reduced motion (plan "Interaction defaults") springs are off.

### 2.2 The hedgehog's ball — a swap, not a pose

Rigid robot parts cannot fold into a sphere. Chosen: a separate quilled-sphere
shell weighted to `ball`, hidden until needed. (Hidden means the runtime sets the
bone's scale to 0 straight after load: the manifest lists `ball`, `egg_base`,
`fingers_L` and `fingers_R` as `hidden_at_rest`. Their REST scale in the file is
1, like every node's — contract C-REST-2 — so the bind pose is sound.)
`curl-up` tucks the limbs and
head over about six frames while `torso` scales toward 0 and `ball` scales 0 → 1;
`uncurl` and `pop-open` reverse it. glTF cannot animate visibility in three.js's stock
loader [general], so scale-to-zero is the portable way to hide a part.

The hedgehog's artist describes the ball as the same four quill groups re-posed
around a tucked body, "not a new part", and is candid that it is "believable as a
cartoon tuck, not as a strict volume-preserving one" [read: hedgehog/NOTES.md].
In 2D that works because the mantle is redrawn as one fused disc; rigid 3D plates
cannot fuse. The swap shell is built FROM that drawing (`pose-ball.svg`, disc
radius 68 plan units), so it is the same design, realised differently. OQ-12.

Rolling is NOT a keyed 360° rotation. The runtime spins `ball` by
`distance travelled ÷ ball radius`, so the ball never slips on the ground at any
travel speed, and the clip only carries the bounce. This also sidesteps the two
pops Dot found on continuous-roll clips: exporter quaternion sign flips, and the
exporter's keyframe optimiser [read: DOT/web/src/character.js, hemisphere
comment; DOT/pipeline/03_export_glb.py, `export_optimize_animation_size=False`].

Rejected: a pose-only curl (gaps between rigid parts, no clean silhouette);
a second GLB for the ball (a visible swap frame and a second download).

### 2.3 Species hardware below the visor

Owner decision: each character carries ONE physical feature under the screen
that names the animal, and "the screen remains the only place expression lives"
[read: STYLE.md, owner decisions after the first round]. In rig terms these are
head parts — rigid on `head`, or on one add-on bone parented to `head`:

| Character | Hardware | Parts | Bone | May move for |
|---|---|---|---|---|
| Crocodile | jaw | `snout` (upper, rigid on `head`), `jaw` (lower) | `jaw` | a mechanical clack, panting |
| Rabbit | nose light and teeth | nose light on the visor frame, `teeth` | none — rigid | the nose light may blink; that is a tone swap in the material, not a bone |
| Mole | snout | `snout` | `snout` | the nose wiggle; carries the `nose_tip` locator |
| Chick | beak | `beak` (upper, rigid), `jaw` (lower) | `jaw` | opening when eager |
| Hedgehog | short pointed snout | `snout` (to be drawn; its first-round sheet has none and its notes record why one was left out [read: hedgehog/NOTES.md, Rejected]) | none — rigid | — |

Rules that keep the owner's sentence true in the rig:

- Hardware is keyed only by `addon` clips and the character's own `signature`
  clips — mechanical tells such as a clack or a wiggle. It is never driven by
  face cues and never by `FaceScreen`. The crocodile's notes put it well:
  "the snout, teeth, plates and tail are hardware and never emote"
  [read: crocodile/NOTES.md].
- Hardware must not cover the screen from the front or from the capped travel
  yaw (§6, R12). The build checks the front render (C-FACE-4).
- Hardware is the main new collision risk for shared arm clips (§6, R2).

---

## 3. The screen face

`STYLE.md`: "Expression lives ONLY on the screen. The screen can also show a
pictogram instead of a face." So the face is a picture, and the question is how
the picture is produced.

### 3.1 Recommended: one small canvas texture per character, drawn at runtime

- Each character's head has a `face_screen` surface: the screen area cut from the
  sheet's `face` group, mapped with UVs 0–1 across the screen's bounding box,
  with its own material named `face_screen` (C-FACE).
- At load the runtime creates one 2D canvas per character (256 × 160 logical
  pixels, times device pixel ratio capped at 2), wraps it in a
  `THREE.CanvasTexture` [general], and assigns it to that material. The material
  is unlit and tone-mapping-free so the screen colour is exactly `#96F1FF`.
- A shared `FaceScreen` module draws the family's whole facial vocabulary with
  2D canvas calls: screen fill `#96F1FF` with the `#3ACDDD` band along the top
  edge; two black dot eyes each with one white highlight up-left; two brow
  strokes; a mouth; or, in pictogram mode, a pictogram [colours and features
  read: STYLE.md design language 1]. The eye is Concord's: a disc with a glint of
  about 0.37 of its radius offset up-left [read:
  docs/design/family/reference/hazbot-eyes.svg — eye radius 3.37, glint radius
  1.25]. The blink is Concord's too: the eye is replaced by a short downward-open
  ARC, not squashed [read: docs/design/family/reference/hazbot-blinks.svg].
- The canvas is redrawn only when its state changes, and uploaded only then.
  Six faces at 512 × 320 are about 0.65 MB of pixels each [derived]; even all
  six changing in one frame is a small upload.
- The same module draws sign pictograms (§4), so a hypothesis looks identical on
  a sign and on a face.
- The GLB carries a 128 × 80 neutral face as a fallback texture so the model is
  not blank in Blender, in a GLB viewer, or if canvas creation fails.

What the group design already asks of the screen, all of which is a drawing
change and none of which touches the rig: a pictogram in place of the eyes for
at most 1.5 s, in `#070D28` at 70 % of the screen height
[read: docs/design/family/group/SIGNS.md §7]; spiral "dizzy" eyes for the mole
and wide eyes for the rabbit during the entrance; eyes that track the pointer
with no body motion [read: docs/design/family/group/SCRAMBLE.md §A, §B]; each
character's `expressions.svg` sheet.

The screen need not be flat. The hedgehog's artist asks for the visor to be "a
curved band, not a flat plate" so an eye stays visible from the side
[read: hedgehog/NOTES.md]. A canvas texture maps onto a curved `face_screen`
exactly as onto a flat one; a wrap-around visor is also the best mitigation for
R9 (§6).

Per-character layout (eye centres, eye radius, brow and mouth positions, the
screen's shape) comes from the character's sheet through the sidecar manifest.
The canvas is rectangular; the MESH crops it, so a two-lobed goggle screen like
the mole's `SCREEN_D` path
[read: docs/design/family/mole/build.py] needs no special case.

### 3.2 Gaze and blink: eye bones stay, as a data channel

The tension: the family's faces are pictures on a screen, yet the stage REQUIRES
`eye_L` and `eye_R` nodes — `checkRig` reports them missing, and the
`Character` constructor throws without them and rotates them every frame
[read: packages/stage/src/rig-contract.ts; character.ts constructor and
`gazePass`]. Hazbot satisfies this with real eye geometry on those bones
[read: docs/completion/U5.md].

The family resolves it by keeping both bones as **weightless driver bones**: no
vertex is skinned to them, they have Hazbot's rest axes (pointing forward, local
Z up), and the stage's eye machinery runs on them completely unchanged. What the
stage writes to them, the screen reads.

- **Gaze.** The ported gaze pass rotates both eye bones by one shared rotation
  toward the target, clamped to 0.45 rad, and slerps them back to rest when there
  is no target [read: packages/stage/src/character.ts, `gazePass`].
  `FaceScreen` reads `eye_L`'s rotation relative to rest each frame, takes its
  yaw and pitch, and draws both pupils shifted by
  `(yaw, pitch) ÷ 0.45 × maxTravel`, where `maxTravel` is in the manifest. The
  screen clips the eyes at its edge because the mesh crops the canvas.
- **Blink.** Dot's `blink` clip keys only the eye bones' vertical scale
  (`1 − 0.85·v`) and is fired on a random 1.8–5.3 s timer
  [read: DOT/pipeline/02_build_clips.py, `_blink`; DOT/web/src/character.js,
  blink scheduling]. The family library ships the same `blink` clip, keying only
  `eye_L`/`eye_R` scale Z. `FaceScreen` reads that scale: below 0.5 it draws the
  blink arc, otherwise the open eye. The stage already schedules `blink` whenever
  the rig has it [read: packages/stage/src/character.ts, `update`], and Hazbot's
  `blink` has exactly these two tracks [measured], so this is the same clip.
- **Expression** (brows, mouth, eye shape, pictogram mode) is not skeletal at
  all. It is set through `FaceScreen`'s API and by **face cues** in the sidecar
  manifest: a clip may list `{ t, expression }` entries so `react-concern`
  always arrives with its face. Manifest fields beside a clip have a precedent in
  Dot's `anchorShift` [read: DOT/web/public/clips.json, `tinkerbell`;
  DOT/pipeline/02_build_clips.py, manifest section].

**Why this is compatible with "body clips never key eye bones".** The rule
exists so gaze and blink compose over any body clip
[read: DOT/pipeline/02_build_clips.py, "LAYERING RULES"; rig-contract.ts]. Here
the eye bones are written by exactly two things — the gaze pass and eye clips —
and read by exactly one, `FaceScreen`. A body clip has no reason to touch them
and the contract forbids it (C-TRACK-1), so `checkRig`'s
`eye-track-in-body-clip` test means for the family precisely what it means for
Dot. The face cannot be disturbed by a body clip because no body-clip track can
reach it.

The bones cost two nodes and no bytes of weight data. Where `FaceScreen` reads
them is a post-mixer step: it runs after `Character.update`, which is where the
gaze pass writes them.

### 3.3 Rejected

| Option | Why not |
|---|---|
| **UV-animated atlas** — a grid of pre-drawn faces or features, selected by moving UVs | Gaze is continuous; an atlas quantises it, or multiplies into expressions × gaze steps × blink. Each character needs its own atlas (bytes × 5, plus Hazbot). Mip-mapping bleeds neighbouring cells at the small sizes these characters are shown at. Pictograms on demand would need a second mechanism anyway. |
| **Separate planes** — one quad per eye, brow and mouth, floating on the screen and moved by bones | Brings back real eye geometry and so real risk to the layering rule; needs clipping at the visor edge (stencil or shader); adds 5–7 draw calls per character; z-fights the screen at small sizes; brows and mouth would each need bones or shape swaps, and every new expression means new geometry and a rebuild. |
| **Morph targets on eye geometry** | Same objections as planes, plus glTF morph weights are per-mesh tracks that the layering contract would have to learn about. |

---

## 4. Holding a sign

**Owner decisions, binding** [read: STYLE.md, "Owner decisions after the first
round of sheets (2026-11-20)"]:

- Signs are held **one-handed, to the side**. The pole may be long. The free hand
  stays free to point or gesture. The sign must never cover the screen face.
- A two-handed overhead hold is impossible on this body plan, and the first-round
  poses that layer the pole behind the head are **withdrawn**.
- A **telescoping forearm** that extends to thrust the sign high is allowed as a
  rare comic beat, not as the standard hold.

`group/SIGNS.md` and `group/RIG-NEEDS.md` were written before those decisions and
still say the board is "over its own head … never held out to the side", that the
mole holds two-handed, and give stance heights for that placement. Where they
differ from `STYLE.md`, `STYLE.md` wins. Everything else in them — the board, the
pictograms, the back face, the flip, the clip names and durations — is followed
here. What the group session needs to re-derive is OQ-10.

### 4.1 The reach arithmetic [derived from the STYLE.md plan]

Shoulders are 0.42 from the centre line at Z = 1.11. An arm is 0.60 to the wrist
plus about 0.13 of hand: 0.73. The head is about 1.50 wide and spans roughly
Z = 1.25 to 2.55.

- A hand cannot rise above Z ≈ 1.84 — below the middle of the head. Nothing is
  ever held overhead. (Four artists report the same independently
  [read: crocodile/NOTES.md, hedgehog/NOTES.md, rabbit/NOTES.md, each under what
  fought the body plan; STYLE.md owner decisions].)
- The widest things on any head are the crocodile's snout bar (164 wide, so 0.82
  from centre), the hedgehog's hooded head (170 wide, 0.85) and the rabbit's
  cheek pods (centred 0.76 out) [read: the three NOTES.md files]. A pole clears
  every head at **|Y| ≥ 0.95**.
- With the grip at |Y| = 0.95 the wrist is 0.53 out from its shoulder, which
  leaves it a vertical range of about ±0.50: **the holding hand can be anywhere
  from Z ≈ 0.6 to Z ≈ 1.6** with the pole upright beside the head.

So the hold is comfortably inside the plan's reach, with a full unit of vertical
hand travel to spare for expression.

### 4.2 The hold

| | Specification |
|---|---|
| Attach bone | `grip_R` or `grip_L` — a socket on `hand_R` / `hand_L` at the centre of the closed mitten, whose local +Y is the pole axis. `RIG-NEEDS.md`'s `sign_socket` locator is this socket. |
| Default hand | Right [read: SIGNS.md, "Grip"]. Either hand works: sign clips are authored for the right and mirrored at load (§1.2). `swap-hands` passes the pole across the chest, where both hands can meet; the runtime re-parents the sign from one grip to the other at the clip's contact event. |
| Hold pose | Upper arm out to the side and slightly forward, elbow a little bent, wrist at about (X +0.15, Y ∓0.95, Z 1.1). Pole upright, tilted inward by a per-character `sign.tilt_deg` of 0–10°. |
| Closing the mitten | Palm behind the pole, finger pad in front of it: the `fingers_L/R` socket (§1.3), shown by the runtime while that hand holds a pole. This is how the sheets close the hand — `hand_*` plus `fingers_*` in the rabbit's sign pose [read: rabbit/NOTES.md], a folding wing tip in the chick's [read: chick/detail-wing-grip.svg], `hand_R_back` / `hand_R_front` in `RIG-NEEDS.md` §2. No finger bones, no clip tracks. The mole's `claws_*` bone folds the spade flat along the pole. |
| Pole length | Per character, `sign.pole_length` in the manifest. Set so the board's bottom edge is at or above the holder's `head_top` in every stance. For a small character that is a long pole — the chick's highest hand is about 32 px above the ground at stage scale and its board must clear heads 74–82 px tall, so its pole shows about 58 px, longer than the chick [derived from RIG-NEEDS.md §1: 0.32 px per plan unit; chick scale 0.62]. The owner's "the pole may be long" covers this, and it is funny. |
| Never covers a face | The board is beside and above the head, never in front of it. With everyone holding in the same hand, every board shifts the same way, so the 96 px slot pitch still leaves 38 px between 58 px boards [derived from SCRAMBLE.md slot table]. Checkable on the settled frame: no board rectangle intersects any visor rectangle (contract C-SIGN). |
| Free hand | Entirely free. `point` (aimed by IK), `indicate-region`, and the free-arm half of every reaction play on it while the other arm holds — see §4.6. |

**Stance** (how sure the holder is) is hand height, pole tilt and sway, set by
the runtime about the grip — not separate clips: confident = hand high and
still; leaning = mid, ±2° sway at 0.5 Hz; unsure = hand low, pole tilted,
±6° wobble at 1.5 Hz [sway figures read: SIGNS.md, "Stance"]. The hand's 1.0 unit
of vertical range is 32 px at scale 1.0 and 20 px for the chick, against the 44 px
of board travel `SIGNS.md` drew; the difference can be made up by sliding the
pole through the fist. The heights themselves need re-deriving for the side hold
(OQ-10): with boards starting above an 82 px head, a 58 px board and 44 px of
travel reach 184 px, past the 176 px gang strip [derived from RIG-NEEDS.md §1 and
SCRAMBLE.md stage geometry].

### 4.3 The telescoping forearm

The requirement: one rig feature, on all five, that extends the forearm for a
rare flourish and changes nothing about any ordinary clip.

**Hazbot already has one.** Its hand is not fixed to its forearm: "the wrist
telescopes 6 units (a robot may)", keyed as a translation of `hand_L` along the
forearm in `point` and `indicate-region` [read: docs/completion/U5.md; measured:
those two clips carry a `hand_L` translation track]. 6 of Hazbot's art units is
0.28 P — nearly the whole forearm.

**Chosen: Hazbot's sliding hand as stage one, plus one sleeve bone per arm as
stage two.**

- **Stage one — the hand slides.** A rigid rod is part of the hand's shell and
  reaches back up inside the forearm. Translating `hand_*` along the forearm
  draws it out. Up to 0.28 P. Same mechanism, same bone, same track as Hazbot's.
- **Stage two — the sleeve.** `tele_L` / `tele_R` sits between `arm_lower_*` and
  `hand_*`, at the wrist, with an identity transform at rest. It carries a rigid
  tube, fatter than the rod, also hidden inside the forearm. Translating it a
  further 0.24 P slides the tube out with the hand and rod riding on it.
- Together 0.52 P: the hand ends 85 % further from the elbow, about 17 px at
  stage scale for a scale-1.0 character. Nothing stretches; every shell is rigid
  and only translates.
- The flourish clip is `thrust-sign`. The runtime adds the rest of the gag: the
  pole shoots up through the fist, the board wobbles at the top, the face goes
  wide.

Why this does not break ordinary clips:

1. Ordinary clips have no translation track on `hand_*` and no track at all on
   `tele_*`: the build keeps only the channels a pose function authored (§1.6),
   and the contract allows those tracks only in clips flagged `telescope`
   (C-TRACK-6). An unkeyed channel stays at rest.
2. The translation tracks are absolute, which §1.5 names as the hazard of
   per-character bone lengths. Here it is harmless for the same reason: every
   family skeleton is identical, so the same absolute translation is right on
   all five.
3. Arm IK (for `point`, and the second-hand contact in `swap-hands`) assumes a
   fixed arm length, so it is switched off on an arm whose hand or sleeve is away
   from rest.
4. A `telescope` clip always ends by returning both to rest; the runtime also
   resets them on `stop()`.

`point` and `indicate-region` MAY be flagged `telescope` and use stage one, as
Hazbot's do, if an arm pointing forward does not clear a character's hardware.

What differs per character is only the radius of rod and tube, which must fit
inside that character's forearm shell (`telescope.radius` in the spec) — thin for
the chick's flat wing, fat for the mole.

**Rejected**

| Option | Why not |
|---|---|
| Scale the `arm_lower` bone along its length | A rigid shell stretches like rubber rather than extending, the outline thins with it, and the hand inherits the scale and must be counter-scaled. |
| Stage one alone | Conforms to Hazbot with no new bone, and is the fallback: 0.28 P, 9 px at stage scale. Probably too little to read as "thrust the sign high" at this size; decide on the mannequin (OQ-13). |
| A separate "long arm" shell swapped in by scale | A pop, not an extension. |

### 4.4 The prop

One shared `sign.glb`, built by the same pipeline, with nodes `pole` and `board`,
the family outline and palette treatment (§7), and two materials on the board:
`sign_face` (front; a runtime canvas drawn by the pictogram half of `FaceScreen`,
so a glyph looks the same on a sign and on a visor) and `sign_back` (the holder's
base colour with its light and shadow bands, set from the holder's palette at
attach time). Origin at the grip; pole along local +Y. Sizes at 1280 × 800: board
58 × 58 px (one cell) or 136 × 58 px (full, solo only); pole 6 px wide
[read: SIGNS.md §1; RIG-NEEDS.md §4]. The planted question post is the same prop
with a 10 px pole and no holder.

The sign's root is added as a child of the grip socket at runtime, which
three.js supports for any bone [general]. Nothing about the sign is in a
character GLB. `flip-sign` is a rotation of the `board` node about the pole, not
of the arm, and the board's content is replaced only while it is edge-on or
back-out [read: RIG-NEEDS.md §3 "Sign"; SIGNS.md "Actions on the sign"].

### 4.5 Rejected holds

| Option | Why not |
|---|---|
| Two hands on the pole, overhead or stacked at the chest | Overhead is unreachable (§4.1). Stacked at the chest sends the pole up through the head. Withdrawn by the owner. |
| Pole in front of the chest, drawn behind the head | The first-round sheets' "z-order cheat". An orthographic camera could reproduce it exactly with a depth offset on the upper pole, so it is technically available if the owner ever revisits it — but it is withdrawn, and it shows the pole emerging off-centre from behind the head at a three-quarter turn. |
| A socket on the character's back | Clean geometry, but nobody is holding the sign up. |

### 4.6 Sign clips are their own channel

A character must idle, react, point and be jostled WHILE holding a sign. Dot's
runtime has one base loop plus one one-shot that fades the base out
[read: DOT/web/src/character.js, `setBase`, `play`], which cannot do that.

- **Sign clips key ONLY arm-chain bones** (`arm_upper`, `arm_lower`, `tele`,
  `hand`): the holding arm, or both arms for `swap-hands`. Contract C-TRACK-3.
- While a sign is held, every body clip is played in a **sign-safe variant** with
  the holding arm's tracks removed. The variant is made at load by filtering
  `clip.tracks` — the same operation Dot's constructor already performs to strip
  rest tracks [read: DOT/web/src/character.js] — so it costs no bytes. The free
  arm keeps all its tracks, which is what leaves it free to gesture.

The stage as built has only the base loop and one one-shot
[read: packages/stage/src/character.ts]; this is a third simultaneous layer that
has to be added. See OQ-4.

---

## 5. The clip library

**Vocabulary.** Where `group/RIG-NEEDS.md`, `SCRAMBLE.md` or `SIGNS.md` names a
move, this library uses that name. Where `rig-contract.ts` requires a name, that
name is used and the group's name for the same thing is given beside it. Family
clips beyond the required ten are ADDITIONS to them, never replacements.

Conventions:

- Clip names are kebab-case. No dots. No clip other than an eye clip may start
  with `blink` or `eye` [read: rig-contract.ts].
- **Shared clips** are built from one set of pose functions and are identical in
  every character's GLB (§1.6). **A character's own clips** need no prefix,
  because each character has its own file. **Where a character has its own clip
  with the same name as a shared one, its GLB contains that instead** — that is
  the whole override mechanism (§6.2).
- As in Hazbot's build: 24 fps, every duration a whole number of frames, keys
  from frame 0, every one-shot starts from the rest pose, every loop closes
  [read: docs/completion/U5.md; packages/stage/src/hazbot-glb.test.ts]. Durations
  below are rounded to whole frames by the build.
  `RIG-NEEDS.md` writes such variants with a suffix (`eager-idle-croc`); that is
  the clip `eager-idle` in `crocodile.glb`.
- All clips are authored in place. Travel across the screen is the runtime's, as
  in Dot (`moveTo` moves the group; the clip is a loop)
  [read: DOT/web/src/character.js].
- **Channel** decides which bones a clip may key (contract C-TRACK):
  `body` = core bones except eyes and `tele_*`, rotation only apart from `hips`; `eye` = eye bones only;
  `sign` = arm chains only; `addon` = that character's add-on bones only;
  `signature` = core (not eyes, not `tele_*`) plus that character's add-ons.
- **Root** = the clip may key `root`. Dot limits root keys to a named list of
  clips for the same reason [read: DOT/pipeline/02_build_clips.py, "LAYERING
  RULES"].
- **Sided** clips are authored once, toward the character's LEFT or for the RIGHT
  hand, and mirrored at load (§1.2).
- "Amplitude and frequency are parameters" in `RIG-NEEDS.md` means, for a clip,
  its action weight (blended against `idle`) and its time scale. Both are
  runtime values; no extra clips.
- Seconds marked † are the group design's figures [read: RIG-NEEDS.md §3;
  SCRAMBLE.md §A–E; SIGNS.md §1]. The rest are targets, ±20 %.
- Loops end exactly on their start values; every clip is keyed from a zeroed
  pose [read: DOT/pipeline/02_build_clips.py, "LAYERING RULES"].

### 5.1 Shared library — identical in all five GLBs

The ten marked ● are required by `rig-contract.ts`.

| Clip | ● | Channel | Loop | Seconds | Root | Sided | What it is (group design's name, if different) |
|---|---|---|---|---|---|---|---|
| `idle` | ● | body | loop | 4.0 | | | Calm stand. The base the stage starts in; also the reduced-motion idle. |
| `travel` | ● | body | loop | 0.8 | | | Ordinary walk along the ground line (`walk-to`). Most characters replace it with their own gait (§5.2). |
| `scramble-run` | | body | loop | 0.48 | ✓ | | Flat-out run, body pitched forward. For any entrance or exit without a signature move. |
| `skid-stop` | | body | one-shot | 0.25 † | ✓ | | Heels in, lean back, rock upright. |
| `settle-shuffle` | | body | one-shot | 0.35 † | | | Small steps onto the exact slot. |
| `hop` | | body | one-shot | 0.5 | ✓ | | Crouch, jump, land. |
| `enter-popup` | | body | one-shot | 0.25 † | ✓ | | Rise from behind the ground mask with a small overshoot (Variant B, for everyone). |
| `go-home` | ● | body | one-shot | 0.8 | | | Sign tucks, glance at the way out, wind up. The runtime then runs the character's exit. (The stage's `goHome()` uses this clip as the base while travelling [read: docs/completion/U4.md]; the family's conductor does not call `goHome()`.) |
| `eager-idle` | | body | loop | 3.0 | | | Plain breathless stand. A FALLBACK: every character replaces it with its own (§5.2). |
| `breath` | | body (additive) | loop | 1.0 | | | Torso scale 1.00 ↔ 1.03. Played additively; the runtime eases its time scale from 1.6 Hz to 0.6 Hz. |
| `duck` | | body | one-shot, held | 0.20 † | | | Crouch. The runtime lowers the character behind the ground mask for `duck` and `duck-watch`, and reverses it for `rise`. |
| `double-take` | | body | one-shot | 0.20 † | | | Look at the others, then snap front. Used by the hedgehog. |
| `dizzy` | | body | one-shot | 0.45 † | | | Body sways ±6°; the face shows its `dizzy` state. Used by the mole. |
| `lean-in` | | body | one-shot, held | 0.30 † | | | Lean toward the gaze target; the runtime stops it 10 px short. Used by the mole. |
| `look-at-neighbour` | | body | one-shot, held | 0.25 † | | ✓ | Head and shoulders turn to the neighbour; released after a hold. Eyes follow through gaze. |
| `jostle-push` | | body | one-shot | 0.20 † | | ✓ | Elbow or shoulder toward the neighbour. |
| `jostle-recoil` | | body | one-shot | 0.25 † | ✓ | ✓ | Knocked sideways 14 px, recover. |
| `point` | ● | body | one-shot, held | 0.25 † | | ✓ | Free arm out toward a target (`point-at`); the hand is then aimed by IK and held at least 0.8 s. |
| `look-hold` | ● | body | one-shot, held | 0.20 † | | | Lean toward the gaze target and hold still (`look-at-point`). |
| `indicate-region` | ● | body | one-shot | 1.6 | | ✓ | A sweep of the free arm across a region. |
| `speak` | ● | body | loop | 2.5 | | | The family never speaks. For them: the wordless "offer" — lean in, chest forward, a bob. A loop of the same length as Hazbot's [read: assets/hazbot/clips.json]. Present so the rig passes `checkRig`. OQ-2. |
| `react-positive` | ● | body | one-shot | 1.0 | ✓ | | Small jump of delight. |
| `react-concern` | ● | body | one-shot | 1.2 | | | Shrink and look again. Constrained by `SIGNS.md`'s trust rules: never aimed at another character, never a slump at a dissenter. |
| `react-confirm` | | body | one-shot | 0.30 † | | | One small nod, the same size on every character. |
| `react-surprise` | | body | one-shot | 0.30 † | ✓ | | Pop and freeze. Ears, quills, tail or eggshell cap jump through companion clips (§6.2). |
| `change-of-mind` | | body | one-shot | 0.70 † | | | The body under `flip-swap`: stillness, head tilts up-left while the board's back is out, a small pop as the new face comes round. |
| `celebrate` | ● | body | one-shot | 1.6 | ✓ | | Two jumps, arms pumping. |
| `produce-sign` | | sign | one-shot, held | 0.30 † | | ✓ | Sign from behind the back out to the side hold, back side out. |
| `sign-hold` | | sign | loop | 3.0 | | ✓ | The side hold (§4.2). Height, tilt and sway come from the stance. |
| `rest-sign` | | sign | one-shot, held | 0.20 † | | ✓ | Pole tip to the ground by the foot, board edge-on. |
| `raise-sign` | | sign | one-shot, held | 0.25 † | | ✓ | From rest to the hold, face out. |
| `flip-sign` | | sign | one-shot | 0.30 † | | ✓ | A wrist accent only; the board's 180° turn is the prop's (§4.4). |
| `flip-swap` | | sign | one-shot | 0.70 † | | ✓ | Flip to back, hold 0.40 s, flip forward with the new pictogram. |
| `swap-board` | | sign | one-shot | 0.45 † | | ✓ | Board behind the back and a different board out. |
| `swap-hands` | | sign | one-shot | 0.6 | | | Pole passed across the chest to the other hand. Both arms. |
| `thrust-sign` | | sign, telescope | one-shot | 0.9 | | ✓ | The flourish: forearm telescopes, sign thrust high, wobble, retract (§4.3). The only shared clip that must be flagged `telescope`. |
| `blink` | | eye | one-shot | 0.35 | | | Eye-bone scale only (§3.2). |

37 shared clips: the ten required plus 27 additions.

### 5.2 Each character's own clips

| Character | Clip | Channel | Loop | Seconds | Root | What it is |
|---|---|---|---|---|---|---|
| all five | `eager-idle` | signature | loop | 2–3 | chick only | Replaces the shared one [specs read: SCRAMBLE.md §B]: crocodile nearly still, tail tip tapping at 2 Hz; hedgehog quills half-flared and pulsing; chick bouncing at 2.2 Hz with a double wing flap; rabbit shifting foot to foot at 1.2 Hz; mole leaning 6° toward the screen, nose wiggling. |
| all five | `posture` | body (additive) | loop | one pose | | §6.2. |
| Crocodile | `travel` | signature | loop | 0.8 | | Low shuffle (`shuffle-to`). |
| Crocodile | `enter-slide` | signature | loop | 0.5 | ✓ | Belly-down, snout first, tail a travelling wave down `tail_1..5`. Also the exit (`exit-slide`). |
| Crocodile | `prone-to-stand` | signature | one-shot | 0.20 † | ✓ | |
| Crocodile | `tail-thump` | addon | one-shot | 0.20 † | | One thud of the tail tip — the cue the whole gang freezes on. |
| Crocodile | `jaw-clack` | addon | one-shot | 0.2 | | 4° clack; layers over anything. |
| Hedgehog | `travel` | signature | loop | 0.5 | ✓ | A roll (`roll-to`); spin is procedural. Also `enter-roll` and `exit-roll`. |
| Hedgehog | `curl-up` | signature | one-shot, held | 0.20 † | ✓ | Into the ball (§2.2). |
| Hedgehog | `uncurl` | signature | one-shot | 0.30 † | ✓ | Out of it, in place. |
| Hedgehog | `ball-launched` | signature | one-shot | 0.35 † | ✓ | Knocked into the air by the mole. |
| Hedgehog | `ball-bounce` | signature | one-shot | 0.20 † | ✓ | Squash on landing; quills flare and settle. |
| Hedgehog | `pop-open` | signature | one-shot | 0.35 † + hold | ✓ | Half open in 0.20 s — one eye in the gap — then fully open in 0.15 s. A manifest event marks the half-open frame so the runtime can hold there. |
| Hedgehog | `look-around` | signature | one-shot | 0.40 † | | The exit gag: left, right, everyone has gone. |
| Hedgehog | `quill-flare` | addon | one-shot | 0.3 | | Rows flare as a wave, fast out (3–4 frames), slow back (10–12). |
| Chick | `travel` | signature | loop | 0.4 | ✓ | Hops (`hop-to`). |
| Chick | `enter-drop` | signature | loop | 0.5 | ✓ | Closed egg, falling; the runtime drops it. |
| Chick | `egg-wobble` | signature | one-shot | 0.40 † | ✓ | 12 px bounce, two ±10° wobbles. |
| Chick | `hatch` | signature | one-shot | 0.40 † | ✓ | Crack, head up wearing the cap, lower half kicked away. |
| Chick | `exit-drop-behind` | signature | one-shot | 0.30 † | ✓ | Hops down behind the ground line; the cap vanishes last. |
| Rabbit | `travel` | signature | loop | 0.5 | ✓ | Two quick hops (`hop-to`). |
| Rabbit | `enter-hop` | signature | one-shot | 0.40 † | ✓ | Long arc, legs unfold, ears streak back; apex height is the runtime's. Also `exit-hop`. |
| Rabbit | `hop-back` | signature | one-shot | 0.20 † | ✓ | Short, backwards, facing front. |
| Rabbit | `ears-perk`, `ears-pinned`, `ears-fold` | addon | one-shot, held | 0.2–0.5 | | Ear states from its `expressions.svg`; each ear is also flicked separately at runtime. |
| Mole | `enter-popup` | signature | one-shot | 0.12 † | ✓ | Replaces the shared one: claws first, then head. |
| Mole | `exit-dive` | signature | one-shot | 0.25 † | ✓ | Down through the ground line. |

Plus optional companion clips `x-<shared clip>` (§6.2). The mole's own `travel`
(a trundle) is optional; the shared walk may serve.

### 5.3 Moves in the group design that are NOT clips

| Group design's name | How it is done |
|---|---|
| `freeze` (0.15 s) | Every mixer's time scale set to 0. |
| `snap-attention` (0.12 s, 3 % overshoot) | The additive head-aim pass (§10), staggered per character. |
| `stance-shift` (0.25 s), sway, wobble | Hand height, pole tilt and sway about the grip (§4.2). |
| `duck-watch` / `rise` | `duck` held, the character lowered 55 % of its height behind the ground mask, head-aim on the fire front; reversed to rise. |
| `flip-sign`'s board turn | Rotation of the prop's `board` node (§4.4). |
| `close-ranks`, cross-over | `travel` (each character's own) along a runtime path. |
| The hedgehog's rolling spin | Procedural (§2.2). |
| The mole's lamp knocked 10° askew until the settle | Needs the mole's `hardhat` to be an add-on bone rather than rigid; one more bone on the mole if the gag is kept. |
| Face states (`wide`, `squint`, `dizzy`, `thinking`, `glyph(id)` …) | `FaceScreen` (§3); never bones. |
| Reduced-motion entrance, idle, flip | Fades and a static pose [read: SCRAMBLE.md §D]; no clips beyond `idle` and `blink`. |

### 5.4 Entrances and exits are choreography, not clips

Each signature entrance is a short SEQUENCE of clips plus a runtime path, listed
in the character's manifest, not one long baked clip. Root motion stays in the
runtime where Dot keeps it; the gang's timing (`SCRAMBLE.md` §A, settled at
3.40 s) can be retuned without a rebuild; shared clips are reused.

| Character | Entrance (clip @ path) | Exit |
|---|---|---|
| Crocodile | `enter-slide` @ fast line in along the ground → `skid-stop` → `prone-to-stand` → `settle-shuffle` | drop prone, `enter-slide` @ off the right edge |
| Hedgehog | (curled) `travel` @ in, two rotations → `ball-launched` (full scramble) → `ball-bounce` → `pop-open` → `settle-shuffle` | `look-around`, `curl-up`, `travel` @ off |
| Chick | `enter-drop` @ straight fall → `egg-wobble` → `hatch` → `settle-shuffle` | `exit-drop-behind` |
| Rabbit | `enter-hop` × 2 @ two arcs, the second past its slot → `hop-back` → `settle-shuffle` | `enter-hop` @ one big arc off |
| Mole | `enter-popup` @ fixed, rising through the ground line → `dizzy` (full scramble) → `settle-shuffle` | `exit-dive` |

Everything below the ground line `G` is clipped from the character canvas
[read: SCRAMBLE.md, "Ground mask"; RIG-NEEDS.md §6]. That is the stage's
depth-occluder rectangles, which Dot already uses to put the character behind
furniture [read: DOT/web/src/character.js, `coverRects`]. Dust and dirt puffs,
the egg's falling shadow, speed lines, the impact burst and the `!` emote are
runtime props in the manner of Dot's `props.js` and `emotes.js`
[read: DOT/docs/DOT-INTERACTION-STACK.md §3; RIG-NEEDS.md §4], not rigged
geometry. The chick's lower shell is the `egg_base` bone; the mole's dirt mound
(`mole/prop-dirt-mound.svg`) is a prop.

Desynchronising the gang is the runtime's job too: each `eager-idle` starts at a
random phase and a time scale within ±8 %. `SIGNS.md` reserves exactly one
synchronised move — the shared bob on agreement — which is why it reads as
agreement.

---

## 6. Retargeting risks and mitigations

Because the skeleton is identical and only uniformly scaled (§1.5), nothing here
is "retargeting" in the usual sense — no clip is ever re-solved onto different
bone lengths. What goes wrong is **the same bones moving inside five different
shells, at five different sizes**.

### 6.1 The risks

| # | What will look wrong | Worst on | Mitigation |
|---|---|---|---|
| R1 | **Arms pass through the head.** The head's half-width (0.75 and more) is far outside the shoulders (0.42) and its underside is just above them; any arm raised much past horizontal and inward enters the head. | Chick (nearly all head); hedgehog (hood 170 wide) | Author every shared clip against the **family envelope**: the union of all five shells, which the build emits as a debug mesh. The build runs an automatic penetration check per clip per character (C-PEN). Gestures that need a hand at or above the head are not in the library (§4.1). |
| R2 | **Arms pass through the hardware below the visor.** The crocodile's snout projects 72 units forward of the face and its bar is wider than the head [read: crocodile/NOTES.md]; any arm crossing the chest hits it. | Crocodile; mole and hedgehog snouts, chick beak to a lesser degree | Same envelope and check. Shared arm gestures are authored WIDE — out to the side, not across the chest. `swap-hands`, the one clip that must cross the chest, passes below the snout line and gets a crocodile companion clip if it still collides. |
| R3 | **Feet slide.** Stride length scales with the character, so at one shared ground speed a small character's feet skate. | Chick (0.62), hedgehog (0.80) | The runtime sets each character's gait time scale from `speed ÷ (stride × scale)`, with `stride` in the manifest. Small characters take more, quicker steps — which is also the right comedy. Most characters have their own `travel` anyway (§5.2). |
| R4 | **Every character stands the same way**, and one neutral stance suits none of them: the crocodile's tail should drag and swing left, the rabbit stands "like a sprinter in the blocks", the mole should squat. | All | A per-character **posture clip** (§6.2): one constant additive pose under everything. Followed by foot IK (R5). |
| R5 | **Feet sink or float** once posture, crouches or leans are layered on a clip authored for the neutral stance. | Any character with a posture clip | Analytic two-bone foot IK after the mixer: each foot is re-planted at the ground point the base clip put it on. [general] |
| R6 | **The rabbit's legs are longer than its bones.** Its sheet draws thigh 28, shin 28 and a 70-long foot, folded in a Z, against the plan's 22, 20 and 34, "by folding, not by moving joints" [read: rabbit/NOTES.md]. Hip and ground are where the plan puts them, but knee and ankle are not. | Rabbit | The BONES stay plan length (§1.5); the rabbit's leg SHELLS are longer than their bones and overlap at knee and ankle, and the Z-fold is its posture clip. When the legs open in a hop they are about 14 units shorter than drawn. If that is not acceptable on screen the answer is still not a longer bone — it is OQ-9. |
| R7 | **The sign clears one head and not another**; a board sits in front of ears or quills. | Rabbit (ears to 363 units), hedgehog | Per-character `sign.pole_length` and `sign.tilt_deg` (§4.2). A board may overlap its own holder's ears or quills; it may never overlap a visor (C-SIGN). Characters draw in the fixed back-to-front order Rabbit, Crocodile, Mole, Hedgehog, Chick [read: RIG-NEEDS.md §6], which the stage gets by giving each a depth slab; the camera is orthographic [read: DOT/web/src/stage.js], so depth changes nothing about size. |
| R8 | **The telescoping tubes show through a thin forearm.** | Chick (flat wing), any slim forearm | `telescope.radius` per character; the build fails if a tube is not wholly inside the forearm shell at rest (C-TELE). |
| R9 | **Spade hands collide** with thighs at rest and with each other in `celebrate`. | Mole | Posture clip spreads the arms; companion clip `x-celebrate` folds the claws. |
| R10 | **Quills, tail and shell intersect swinging arms and the ground** in crouches and the skid. The hedgehog's arms, hanging straight, reach its knees [read: hedgehog/NOTES.md]. | Hedgehog, crocodile | Spring chains get a ground plane and a per-segment max angle; quill rows flatten in a companion clip where a shared clip crouches; hedgehog posture keeps the hands in front of the belly. |
| R11 | **The same squash reads as a twitch on one character and a lurch on another.** Root scale is relative, so a head that is most of the body makes any squash enormous. | Chick | Manifest `squash_gain` (0–1) scales root scale tracks toward 1 at load. |
| R12 | **The face disappears in profile.** The stage yaws a full quarter turn to travel [read: packages/stage/src/character.ts, `faceToward`]; a visor on the front of the head is then edge-on — the rabbit's side view is "a plain blue slab with no face" [read: rabbit/NOTES.md] — exactly while the gang is running in. | All | Family travel yaw is capped near 60°, close to the 0.38π three-quarter turn the stage already uses for `pointAt` [read: packages/stage/src/character.ts]; the public `facingOverride` flag lets the family's conductor own the yaw; and the visor wraps a little round the head, as the hedgehog's artist asks (§3.1). |
| R13 | **`look-at-neighbour` misses.** One authored head turn cannot aim from a tall rabbit down to a chick and from a chick up to a rabbit. | Rabbit ↔ chick | The clip carries the body language; the additive head-aim toward the actual neighbour (yaw and pitch, clamped) does the aiming. |
| R14 | **Jostles do not connect** or interpenetrate, because widths differ. | Crocodile ↔ anyone | Manifest `footprint` (half-width at shoulder height). The runtime places the pair so the footprints touch at the contact frame, which the clip marks with a manifest event. |
| R15 | **An emote or bubble lands inside ears or a hard hat.** | Rabbit, mole | The `emote` socket (§1.3). |
| R16 | **Line weight differs across the gang**, because each is scaled differently. The sheets already compensate — they draw at 5 ÷ S so the line is 5 plan units after scaling [read: crocodile/NOTES.md, hedgehog/NOTES.md]. | Chick vs rabbit | Outline width is set in screen pixels for the whole shot, not per character (§7.2). |
| R17 | **A rabbit that walks.** A two-legged trot is wrong for it however well it retargets; likewise a crocodile that trots or a hedgehog that never rolls. | Rabbit, crocodile, hedgehog, chick | Each has its own `travel` in its GLB (§5.2). |

### 6.2 The three correction mechanisms, cheapest first

1. **Posture clip** `posture` — a one-pose clip in the character's GLB, turned
   into an additive layer at load with three.js's additive blend mode
   (`AnimationUtils.makeClipAdditive`, `AdditiveAnimationBlendMode`) [general],
   played at full weight for the character's whole life. One per character. May
   key core bones except eyes, `tele_*` and `root`, and the character's add-ons
   (which is where the crocodile's left-swung tail and the rabbit's unmatched
   ears live; §2).
2. **Companion clip** `x-<clip>` — played alongside the named shared clip. Keys
   add-on bones directly (ears pin back on `react-surprise`), and/or core bones
   additively (the chick's arms kept out of its head during `celebrate`).
3. **Override** — a clip in the character's GLB with the SAME NAME as a shared
   clip replaces it for that character. Same channel, same loop flag; length may
   differ. This is a fork of the library: each override no longer benefits from
   fixes to the shared clip. `eager-idle` and `travel` are overridden by design;
   beyond those the contract allows two more per character (C-OVR).

The sidecar manifest lists which of these a character has; the runtime needs no
per-character code.

---

## 7. The toon look in three.js

Target [read: STYLE.md design language 2–3]: one heavy outline `#070D28` of
constant weight with round joins around every shape; three flat tones per
colour; no gradients, textures or drop shadows. Outline weight is 5 in the
200 × 300 box.

How the artists are actually making the tones, from the one generator that
exists so far: the SHADOW is the part of a shape left uncovered when the base
colour is drawn shifted (up by 6 for bodies, sideways by 4 for limbs), i.e. a
crescent on the under and far side; the LIGHT is a short highlight stroke
up-left [read: docs/design/family/mole/build.py, `shape`, `limb`]. So the art's
tones behave like a light fixed to the VIEWER, above and to the left.

**What Hazbot does** [read: docs/completion/U5.md; measured from hazbot.glb]:
an inverted hull baked into the file as duplicated geometry; three tones by
giving every FACE one of fifteen flat materials according to a rule (its ring,
height or normal); ordinary lit materials at roughness 1, so "stage lighting adds
a gradient on top", with the note that an unlit material "would match the flat
art more exactly". Its hull "has only been seen in Blender". The family keeps the
hull idea and departs on the other two, for the reasons in §7.1; OQ-6 is whether
Hazbot then follows.

### 7.1 Recommended shading: one unlit material with a stepped ramp and exact palette lookup

A single shared `ShaderMaterial` (with skinning) [general] for all six characters
and the sign:

- **Unlit.** It ignores the scene's lights entirely. The stage has an ambient
  light and two directional lights carried over from Dot
  [read: packages/stage/src/stage.ts]; any lit material inherits them as a
  gradient, which is exactly what `STYLE.md` rules out. Tone
  mapping is off and the palette is sampled as sRGB so the hex values in
  `STYLE.md` arrive on screen unchanged.
- **Tone from a viewer-fixed light.** The tone index is a two-threshold step of
  `normal · L`, with `L` fixed in VIEW space (up, left, toward the camera). The
  bands therefore sit where an artist would redraw them when the character
  turns — under and away — instead of rotating with the body. Two thresholds,
  three tones, no interpolation between tones; the step is widened by exactly
  one screen pixel (`fwidth`) so the band edge is anti-aliased, not graded.
- **Exact colours.** Each character embeds a tiny palette image: one column per
  named colour, three rows (light, base, shadow), nearest-neighbour filtered.
  A vertex's UV picks the column; the shader's tone index picks the row. The
  crocodile's green is exactly `#B6F2A0` / `#2FBF4A` / `#14803A`.
- **Tone lock.** A per-vertex attribute can pin a surface to one tone. Used for
  designed bands that are graphic rather than lit — the visor frame's lower band
  `#007EC4`, flat plates, the white lamp, chest lights — and for the outline
  colour of line decals (§7.2).

The two thresholds and `L` are tuned ONCE on the pathfinder against its
turnaround and then frozen in the shared material for the whole family.

**Rejected**

| Option | Why not |
|---|---|
| `MeshToonMaterial` with a 3-step `gradientMap` | It multiplies a base colour by the ramp [general], so light and shadow are scaled versions of the base. `STYLE.md`'s triples are not: Hazbot's light `#FFABAB` is a tint toward white of `#FF0000`, which no multiplier yields. It is also lit by the scene's lights (above). |
| Bands fixed to the surface — baked into a texture, or per-face materials as Hazbot does | Exact in the rest pose, and Hazbot's bands "follow edges and come out straight". But they turn with the part: an arm raised to hold a sign carries its "underside" shadow on its side. Acceptable on a character that mostly stands; the family's arms are up most of the time. It also costs one draw call per tone per colour — fifteen for Hazbot. |
| Per-tone geometry (model the bands) | Triples the surface count and still rotates with the part. |

### 7.2 Recommended outline: inverted hull, plus line decals for interior lines

- **Silhouettes and part-over-part edges: inverted hull**, as on Hazbot. Hazbot
  bakes the hull into the GLB, roughly doubling its vertices. The family's is a
  second skinned mesh sharing the body's geometry and skeleton, created at load
  (zero bytes in the GLB), drawn with back faces only in `#070D28`, each vertex
  pushed out along a smoothed normal [general]. A runtime hull also lets the
  width follow the on-screen size (§7.3), which a baked one cannot. Because every part is its own closed shell (§1.4),
  an arm in front of the torso gets its own line, as in the art.
- **The stage camera is orthographic** [read: DOT/web/src/stage.js], so a hull
  offset in world units is a constant width on screen everywhere on the
  character. That is the "constant weight" the style demands, for free.
- **The offset is applied before skinning**, in the part's own space. A part
  scaled to zero (the hedgehog's hidden ball, §2.2) then collapses completely; an
  offset applied after skinning would leave an outline-coloured blob at the
  bone. [derived]
- **Smoothed outline normals** are baked by the build into a custom vertex
  attribute, so hard-edged parts do not split their hull at the crease. glTF
  custom attributes must be underscore-prefixed, and three.js's loader
  lower-cases them [general]; the contract names it `_OUTLINE_NORMAL` (C-MESH-4).
- **Mesh inset.** The 2D stroke is centred on the shape's edge
  [read: docs/design/family/mole/build.py — `stroke-width` on the shape path],
  2.5 units either side. The build makes each shell 0.025 smaller than the drawn
  fill edge and the hull 0.05 wide, so the outer edge of the 3D line lands where
  the outer edge of the 2D line is.
- **Interior lines the hull cannot draw.** A hull only outlines silhouettes and
  depth breaks. Shapes that lie ON a surface — the chest plate, the belly plate,
  the visor frame's inner edge — get no line from it unless they stand proud by
  more than the line width [derived]. The build gives each such shape a **line
  decal**: a ring of faces around its border, tone-locked to the outline colour.
  Deterministic, scripted from the same SVG path, no extra draw call.
- **Where two shells interpenetrate deeply** (a ball joint buried in the torso)
  the hull's line is hidden inside the other shell and the line vanishes at the
  joint. Parts must be modelled to OVERLAP in view rather than plunge into each
  other where a line is wanted. This is the outline's main known weakness and the
  first thing to look at on the pathfinder.

- **Fades.** The stage fades a character for reduced motion by setting `opacity`
  and `transparent` on its materials [read: packages/stage/src/character.ts,
  `setOpacity`]. A blended, half-transparent hull shows its dark inside through
  the body. The family's shader therefore fades by alpha-hashed discard (a
  screen-door pattern), not blending [general], and exposes `opacity` so the
  stage's existing call drives it.

**Rejected: post-process edge detection** (depth/normal edge pass over the
frame). The stage is a full-viewport transparent canvas at device pixel ratio
[read: DOT/web/src/stage.js]; an edge pass costs per screen pixel rather than
per character pixel, needs extra render targets, and must preserve alpha over the
page beneath. It yields hairline-uniform lines with no round joins, loses lines
between same-depth same-normal parts, and gets noisier as characters get small —
which is when these characters most need a clean line. It would also outline
Hazbot and any placeholder on the stage whether wanted or not.

### 7.3 Keeping it reading as the 2D art when small

The gang is SMALL. `RIG-NEEDS.md` §1 fixes the stage scale at 0.32 px per plan
unit at 1280 × 800: a scale-1.0 character's box is 64 × 96 px and its head top is
82 px above the ground line; the chick, at 0.62, is about 51 px to its head top.
At that scale [derived]:

| | Scale 1.0 (rabbit) | Scale 0.62 (chick) |
|---|---|---|
| Weight-5 outline | 1.6 px | 1.0 px |
| Head width (150 units) | 48 px | 30 px |
| Eye diameter (about 17–21 units on the sheets) | 5–7 px | 3–4 px |
| Shadow band (about 6 units) | 1.9 px | 1.2 px |

Everything in this section follows from those numbers. They are CSS pixels; a
2× display doubles the device pixels and makes all of it easier.

- **Outline has a floor.** Hull width = max(design width, 2 CSS px), computed
  per shot from the on-screen scale, and the SAME pixel width for every
  character in the shot (R16). At these sizes the line is therefore
  heavier, relative to the body, than on the sheet — which is what a 2D artist
  does at small sizes too.
- **The renderer's multisampling** (`antialias: true`) [read: DOT/web/src/stage.js]
  smooths the hull and silhouette. Band edges inside a surface are smoothed by
  the one-pixel step (§7.1). Nothing else is filtered.
- **Face level of detail.** The canvas is drawn at screen resolution, not a
  fixed one, so eyes stay crisp. Below a visor width of about 40 px — every
  family member at stage scale on a 1× display — the mouth
  and brows are thinner than a pixel; `FaceScreen` then switches to a "small"
  drawing — larger eyes, thicker brows, no mouth — and expression is carried by
  eye shape, brows and the body.
- **Shadow band floor.** Below about 60 px tall the shadow threshold is moved so
  the band cannot become a one-pixel sparkle; the light tone is dropped.
- **Fine parts are sized for the smallest display, in the SVG.** Teeth, quill
  tips and claw gaps narrower than 2 px at 70 px tall will flicker. The build
  warns when a part's narrowest dimension is under 6 plan units.
- **Device pixel ratio is capped at 2** for the stage.

---

## 8. The parametric build

One scripted Blender build, run headless, driven by one spec file per character.

**It extends Hazbot's build, not Dot's.** `assets/hazbot/blender/` already is the
family's pipeline in miniature [read: docs/completion/U5.md; the two scripts'
headers]:

- `01_build_model.py` builds mesh, materials, armature and rigid weights from one
  `SPEC` table (palette, proportions, parts) through a generic `build(spec)`:
  "Limbs, torso, head, screen and face are generic. The helmet, ears, shield and
  lamp are Hazbot-specific code inside `build()`; a sibling replaces that block
  with its own add-ons."
- `02_build_clips.py` runs the model build in-process, authors clips as pose
  functions `fn(t, P)` in Dot's style, exports, runs `strip_glb()`, writes
  `clips.json`, and renders previews. No `.blend` file exists; two runs give
  identical bytes.
- "Clips address limbs by direction (front, left, up) and legs by IK from the
  measured bone lengths, so they should replay on a rig with the same bone names
  and different proportions — untested."

What the family adds to it: the spec comes from a file instead of a table in the
script; the Hazbot-specific block becomes data-driven add-ons; the shells can
come from a character's sheet (§8.4); the look attributes of §7; the shared and
per-character clip sets; the sidecar manifest; the contract checks.

Proposed location, beside it: `assets/family/` (not created by this document;
the working rules for this folder forbid writing outside
`docs/design/family/rig/`).

```
assets/family/
  skeleton.json            the master bone table of §1.3 — the single source of truth
  specs/<id>.json          one per character (§8.2)
  blender/
    family_build.py        entry point:  blender -b -P family_build.py -- --spec specs/chick.json
    lib/model.py           Hazbot's generic build(spec), primitives and strip_glb, lifted out
    lib/sheet.py           character sheet or rig-input.json → per-part geometry input (§8.4)
    lib/skeleton.py        skeleton.json + add-ons → armature; asserts rest matrices
    lib/shells.py          per-part shell construction (§8.5)
    lib/look.py            palette image, UVs, tone locks, outline normals, line decals
    clips_shared.py        the 37 shared pose functions
    clips_<id>.py          each character's own, posture and companion pose functions
    lib/export.py          export, strip, write manifests
    lib/check.py           the contract checks that need Blender (penetration, silhouette)
  out/<id>.glb  out/<id>.rig.json  out/<id>.clips.json
  out/family-clips.glb  out/family-clips.json  out/family-clips.rig.json  out/sign.glb
```

### 8.1 Stages

| Stage | Does | Fails when |
|---|---|---|
| 0 validate | Schema-check the spec; check the source has every required part (and, for a sheet, every view and unique part ids); check every fill colour is in the spec's palette; check core part pivots against the plan | a group is missing, a colour is off-palette, a pivot is more than 3 plan units from the plan |
| 1 skeleton | Build the armature from `skeleton.json` plus the spec's add-ons | any core rest matrix differs from the table |
| 2 shells | Build one closed shell per part from the sheet (§8.5); weight it rigidly | a part has no usable outline in a view it needs |
| 3 look | Palette image, UVs, tone locks, outline normals, line decals, `face_screen` | — |
| 4 clips | Run the pose functions through `Poser`; one action per clip on its own NLA track, as Dot does | a loop does not close; a clip keys a bone outside its channel |
| 5 export | Export GLB; strip rest-constant tracks; write `<id>.clips.json` and `<id>.rig.json` | — |
| 6 check | Contract checks; penetration check; orthographic front/side/back renders compared with the sheet's silhouettes | any contract check fails |

The same entry point with `--shared` builds the reference `family-clips.glb` from
`skeleton.json` alone (§1.6), and with `--mannequin` builds a featureless
plan-proportioned character (§11).

Exporter settings carried from Dot, each for the reason Dot recorded
[read: DOT/pipeline/03_export_glb.py; 02_build_clips.py]: one animation per NLA
track; +Y up; keyframe optimisation OFF (it thins quaternion channels and pops);
the scene frame range extended to the longest clip (the exporter otherwise
freezes long clips at the range's end).

### 8.2 The spec schema

JSON, because Blender's Python reads it with no added dependency and the
TypeScript side can read the same file. Where Hazbot's `SPEC` already has a key
for the same thing, the family spec uses Hazbot's name and meaning — `palette`,
`outline`, `head` with its superellipse exponent `n`, `screen`, `eye`,
`arm.out_deg` — so one `build(spec)` serves both; the fields below are the
family's additions and are named here for the first time. The exact merge is done
when `lib/model.py` is lifted out of Hazbot's script. Field by field:

| Field | Type | Meaning |
|---|---|---|
| `id` | string, `^[a-z]+$` | Character id: `crocodile`, `hedgehog`, `chick`, `rabbit`, `mole`. Names the output files |
| `source` | object | EITHER `model`: path to a `rig-input.json` written by the character's generator (§8.4, preferred) OR `sheet`: `file`, and per view (`front`, `side`, `back`) the view group id, the part-id pattern (e.g. `"front-{part}"`) and the view's x offset in the file; `side_faces`; `drawn_scale` (the uniform factor the sheet was DRAWN at about (100, 285), divided out before use) |
| `telescope` | object | `radius` of the two forearm tubes (§4.3) |
| `scale` | number | Line-up scale factor. Written to the manifest; never applied to the skeleton (§1.5) |
| `palette` | object | name → `[light, base, shadow]` hex triple. Fixed names `outline`, `visor_frame`, `screen` are family-wide |
| `head` | object | `primitive` (`"loft"`, `"sphere"`, `"rounded_box"`, `"egg"`), `exponent` (superellipse exponent of the cross-section: 2 = round, 4+ = boxy), optional `depth` when no side view outline is usable |
| `parts` | object | part name → `{ bone, build, color, exponent?, thickness?, bevel?, tone_lock?, decal_line? }`. `build` is `"loft"`, `"extrude"` or `"lathe"` (§8.5). Core parts have defaults and may be omitted |
| `addons` | array | `{ bone, parent, head: [x,y,z], tail: [x,y,z], part, drive: "clip"\|"spring"\|"both", spring?: {stiffness, damping, max_deg} }` in armature space, plan-sized |
| `headgear` | array | part names rigid on `head` beyond the head shell (`hardhat`, `plates_crest`, `ear_mount_L`, the worn `eggshell` cap) |
| `lamp` | object | `position: [x,y,z]`, `radius`, on the head; places the `lamp` socket and the lamp part |
| `face` | object | `screen_part` (the group that is the screen), `eye_L`, `eye_R` (centres in screen UV), `eye_radius`, `brow_y`, `mouth: [u,v]`, `max_travel` (pupil travel in UV at the 0.45 rad gaze clamp) |
| `sockets` | object | `head_top`, `emote`, `face_centre`: `[x,y,z]`; `grip_L`, `grip_R` (offset from the hand bone and pole-axis direction); any per-character locator sockets (`nose_tip`) |
| `sign` | object | `hand` default, `grip_y` (lateral position of the hold, ≥ 0.95), `pole_length`, `tilt_deg` |
| `motion` | object | `stride`, `footprint`, `squash_gain`, `travel_yaw_max_deg` |
| `clips` | object | `own: [...]` (clips built into this character's GLB, including any that replace a shared clip by name), `companions: [...]`, `entrance: [ {clip, path} ... ]`, `exit: [...]` |
| `budget` | object | optional tighter limits than the contract's |

### 8.3 Worked example — the chick

Illustrative. Values marked in the notes below the block are placeholders: they
would be read off the chick's sheet, which is first-round and has no `NOTES.md`
figures for them. The scale, the palette and the part names are the chick
generator's [read: docs/design/family/chick/build.py header;
chick/turnaround.svg group ids].

```json
{
  "id": "chick",
  "source": {
    "sheet": {
      "file": "docs/design/family/chick/turnaround.svg",
      "front": { "group": "front", "part_id": "front-{part}", "x_offset": 0 },
      "side":  { "group": "side",  "part_id": "side-{part}",  "x_offset": 0 },
      "back":  { "group": "back",  "part_id": "back-{part}",  "x_offset": 0 },
      "side_faces": "left",
      "drawn_scale": 0.62
    }
  },
  "scale": 0.62,
  "palette": {
    "outline":     ["#070D28", "#070D28", "#070D28"],
    "visor_frame": ["#2BB3EF", "#2BB3EF", "#007EC4"],
    "screen":      ["#96F1FF", "#96F1FF", "#3ACDDD"],
    "body":        ["#FFF6A8", "#FFD92E", "#E0A800"],
    "beak":        ["#FFB95E", "#FF8A1E", "#D9650A"],
    "shell":       ["#FFFFFF", "#FFFFFF", "#D6E8E8"],
    "lamp":        ["#FFFFFF", "#FFFFFF", "#D6E8E8"],
    "light_green": ["#00EF00", "#00EF00", "#00EF00"],
    "light_yellow":["#EDE600", "#EDE600", "#EDE600"]
  },
  "head": { "primitive": "egg", "exponent": 2.2 },
  "parts": {
    "torso":    { "bone": "torso", "build": "loft", "color": "body", "exponent": 2.4 },
    "beak":     { "bone": "head", "build": "loft", "color": "beak" },
    "jaw":      { "bone": "jaw", "build": "loft", "color": "beak", "tone_lock": "shadow" },
    "tuft":     { "bone": "tuft", "build": "extrude", "color": "body", "thickness": 0.10, "bevel": 0.04 },
    "eggshell": { "bone": "eggshell_cap", "build": "lathe", "color": "shell" },
    "egg_base": { "bone": "egg_base", "build": "lathe", "color": "shell",
                  "from": "docs/design/family/chick/prop-eggshell.svg" },
    "tail_1":   { "bone": "tail_1", "build": "extrude", "color": "body", "thickness": 0.10, "bevel": 0.04 },
    "foot_L":   { "bone": "foot_L", "build": "loft", "color": "beak" },
    "foot_R":   { "bone": "foot_R", "build": "loft", "color": "beak" }
  },
  "addons": [
    { "bone": "jaw", "parent": "head", "head": [0.55, 0, 1.52], "tail": [0.75, 0, 1.50], "part": "jaw", "drive": "clip" },
    { "bone": "tuft", "parent": "head", "head": [0, 0, 2.55], "tail": [0, 0, 2.90], "part": "tuft",
      "drive": "both", "spring": { "stiffness": 80, "damping": 9, "max_deg": 40 } },
    { "bone": "eggshell_cap", "parent": "head", "head": [0, 0, 2.30], "tail": [0, 0, 2.75], "part": "eggshell",
      "drive": "both", "spring": { "stiffness": 140, "damping": 10, "max_deg": 12 } },
    { "bone": "egg_base", "parent": "root", "head": [0, 0, 0], "tail": [0, 0, 0.45], "part": "egg_base", "drive": "clip" },
    { "bone": "tail_1", "parent": "torso", "head": [-0.38, 0, 0.57], "tail": [-0.55, 0, 0.66], "part": "tail_1",
      "drive": "spring", "spring": { "stiffness": 60, "damping": 8, "max_deg": 40 } }
  ],
  "headgear": ["eggshell"],
  "lamp": { "position": [0.30, 0, 2.62], "radius": 0.07 },
  "face": {
    "screen_part": "face",
    "eye_L": [0.70, 0.52], "eye_R": [0.30, 0.52], "eye_radius": 0.11,
    "brow_y": 0.26, "mouth": [0.50, 0.80], "max_travel": 0.09
  },
  "sockets": {
    "head_top": [0, 0, 2.55], "emote": [0, 0, 3.05], "face_centre": [0.62, 0, 1.90],
    "grip_L": { "offset": [0, 0, -0.10], "pole_axis": [1, 0, 0] },
    "grip_R": { "offset": [0, 0, -0.10], "pole_axis": [1, 0, 0] }
  },
  "telescope": { "radius": 0.035 },
  "sign": { "hand": "R", "grip_y": 0.95, "pole_length": 3.6, "tilt_deg": 6 },
  "motion": { "stride": 0.55, "footprint": 0.80, "squash_gain": 0.5, "travel_yaw_max_deg": 60 },
  "clips": {
    "own": ["eager-idle", "travel", "posture", "enter-drop", "egg-wobble", "hatch", "exit-drop-behind"],
    "companions": ["x-celebrate", "x-react-surprise"],
    "entrance": [
      { "clip": "enter-drop", "path": "drop" },
      { "clip": "egg-wobble" },
      { "clip": "hatch" },
      { "clip": "settle-shuffle" }
    ],
    "exit": [ { "clip": "go-home" }, { "clip": "exit-drop-behind" } ]
  }
}
```

Placeholders in that example: every `addons[].head` and `tail`; `lamp.position`;
all of `face`; all of `sockets`; `telescope.radius`; `sign.pole_length` and
`tilt_deg`; all of `motion`; the three `x_offset` values (the turnaround lays its
views side by side); the spring numbers. Read from files: `scale` and
`drawn_scale` 0.62, the palette triples, the part and view ids.

### 8.4 How the character sheets feed the build

Every sheet is GENERATED: each character folder has a `build.py` that writes its
SVGs ("Edit the script, not the SVGs" [read: crocodile/NOTES.md, hedgehog/NOTES.md,
rabbit/NOTES.md]). That gives the build two possible inputs.

**Preferred — the generator's own model.** The rabbit's generator already holds
what a 3D build wants: one small 3D skeleton, every rigid part "the convex hull
of a few ellipsoid blobs", a `neutral_pose()` beside its `ready_pose()`, and
four views projected from it "so the four turnaround views agree by
construction" [read: docs/design/family/rabbit/build.py docstring and function
list; rabbit/NOTES.md, Method]. The owner names this "the method that worked
best" [read: STYLE.md]. For a sheet made this way the generator writes one more
file, `rig-input.json`: per part, its bone, its blobs (centre and radii in plan
units, in the neutral pose), its palette colour; per add-on bone, its pivot. The
build makes each shell directly from the blobs (§8.5, `blobs`). No measuring of
drawings, no depth to guess, and the art and the model cannot disagree. This is
a request to the artists, not something that exists (OQ-11).

**Fallback — measure the drawn views.** For a sheet drawn only in 2D the build
reads the turnaround. What it needs **(A-ART)**:

1. Front, side and back views, each a `<g>` with a known id, with one child `<g>`
   per rigid part. The four first-round sheets do NOT agree on ids
   [read: each `turnaround.svg`]:

   | Sheet | View group | Part group | Problem for a build |
   |---|---|---|---|
   | chick | `front`, `side`, `back`, `threeq` | `front-tail_1` | none |
   | crocodile | `view_front`, `view_threequarter`, … | `front-snout`, `threequarter-…` | none; views sit on a 265-unit pitch because snout and tail overflow the 200 box |
   | hedgehog | `view_front`, `view_threeq`, … | `front-quills_crown` | none |
   | rabbit | (per view) | `<view>-<part>` with `data-part` | box is 200 × 400, y from −100 |
   | mole | `view_front`, `view_three_quarter`, … | bare `tail_1`, `torso` … repeated in every view | **duplicate ids in one document** — a part cannot be addressed |

   The spec's `source.sheet` block absorbs the differences that are harmless.
   The mole's duplicate ids must be fixed in its generator.
2. **A neutral turnaround**: limbs straight, add-ons symmetric — arms either
   straight down or at the rest pose's 28°, stated in the spec, and the build
   rotates them to §1.3's rest pose. The rabbit's turnaround is "drawn in the ready
   stance, not a neutral bind pose" and its ears are deliberately unmatched; the
   crocodile's tail swings left [read: rabbit/NOTES.md, crocodile/NOTES.md]. Those
   are right for the art and wrong for measuring. Each generator poses its parts
   by angle, so a neutral sheet is a second call, not a redraw.
3. The uniform scale the sheet was drawn at, which the build divides out:
   chick 0.62, hedgehog 0.80, mole 0.85, crocodile 0.90, rabbit 1.0
   [read: each `build.py` header or NOTES.md]. Each view is wrapped in that scale
   about (100, 285), and outlines are drawn at 5 ÷ S so they are weight 5 after
   scaling.
4. Pivots for add-on bones (core pivots are the plan's), as numbers in the spec.
   The hedgehog's plates already carry `data-pivot` [read: hedgehog/NOTES.md].

How the fallback reads a view. It does NOT parse SVG path data. It renders each
part group alone to a mask with `rsvg-convert --export-id=<id>`, with a
stylesheet that removes strokes (`--stylesheet`), at 8 pixels per plan unit.
Both options exist in the installed `rsvg-convert` [verified: `rsvg-convert
--help` on this machine lists `-i, --export-id` and `-s, --stylesheet`], and
`rsvg-convert` is already the family's renderer (`STYLE.md` working rules).
From each mask it takes row-by-row extents and, where needed, a traced outline.
This works for anything a generator emits — transforms, arcs, clip paths —
because the renderer has already resolved it.

- **Front:** each part's width at every height, and its lateral position.
- **Side:** each part's depth at every height, and its fore-aft position. Depth
  is otherwise unknowable — plan Unit 5 notes that Hazbot's one-view SVGs force
  its depth to be invented [read: the plan, Unit 5 and Risks].
- **Back:** only what is not visible from the front: quill tiers, tail root, the
  rabbit's back hatch. Colour regions and decals on the rear half, never shape.
- **Three-quarter:** not an input. Stage 6 uses it as a fourth silhouette to
  check against.

Either way:

- **Fill colours** select the palette column for each part. The light and shadow
  shapes the artist drew are IGNORED by the build — the shader makes the tones
  (§7.1) — except on parts marked `tone_lock`. Colours the artists derived
  because `STYLE.md` gives only a base (the crocodile's belly shadow `#E0CF78`,
  the chick's beak light and shadow) are read from the generators.
- Small hardware is drawn with a 3–4 unit outline, not 5 [read: rabbit/NOTES.md].
  The hull is one width (§7.2), so such parts get line decals at their own width
  or are merged into their parent shell.
- Stage 6 closes the loop: the built character is rendered orthographically in
  rest pose from the front, side, back and three-quarter angle and its silhouette
  is compared with the neutral sheet's, view by view.

### 8.5 Building a shell from two silhouettes

| `build` | For | Method |
|---|---|---|
| `loft` (default) | head, torso, limbs, mitten, feet, snout, tail segments — anything chunky | For each height slice, width from the front mask and depth from the side mask give a superellipse cross-section with the spec's `exponent`. Stacked slices are skinned into a closed, smooth shell. It reproduces BOTH silhouettes exactly and is rounded in between, which is the family's "chunky, rounded" form. Needs each slice to be a single span in both views. |
| `extrude` | flat or gapped parts: ears, quill fans, claws, wing fins, teeth, plates, visor frame | The traced front outline, extruded to `thickness` with a `bevel`. |
| `lathe` | round things: eggshell halves, lamp, hedgehog ball | The front half-profile revolved about its axis. |
| `blobs` | any part, when the source is a generator's `rig-input.json` (§8.4) | The convex hull of the part's ellipsoids, built in 3D, lightly smoothed. |

All four are deterministic functions of the input and the spec. No sculpting,
no manual modelling step, no heat-map weights — the rule Dot's rig script states
for itself [read: DOT/pipeline/01_build_rig.py docstring]. [general] for the
loft technique; unproven here until the pathfinder.

### 8.6 What the build writes beside each GLB

- `<id>.clips.json` — exactly `rig-contract.ts`'s `ClipManifestEntry[]`:
  `{ name, seconds, loop }`. Nothing else, so it stays valid whatever Unit 4's
  loader does with it.
- `family-clips.rig.json` — for the shared library: each shared clip's `channel`
  and flags (`root`, `sided`, `telescope`, `additive`), face cues and events.
- `<id>.rig.json` — the **sidecar manifest**, everything family-specific that
  the runtime needs and the GLB cannot carry: `id`, `scale`, `face` layout,
  `sign`, `motion`, `locators`, spring parameters per chain, the entrance and exit
  sequences, the list of own and companion clips, and per-clip extras
  (`channel`, `root`, `sided`, `telescope`, `face` cues, `events`).

---

## 9. Budgets

Reference points, measured:

- Dot: 24,338 triangles, 23 joints, 30 clips, one 23 KB image, 2,440,104 bytes,
  of which about 1.03 MB is animation data with every bone baked into every clip
  [measured from `DOT/web/public/axolotl.glb`].
- Hazbot: 728,244 bytes; 9,483 vertices and 18,062 triangles INCLUDING its baked
  outline hulls; 21 bones; 11 clips totalling 17.0 s in 94,420 bytes of
  animation data after stripping; no images; 44 bytes per vertex (position,
  normal, joints, weights) [read: docs/completion/U5.md; measured from
  `assets/hazbot/hazbot.glb`]. Stripping took it from 1,001,960 bytes.

Per family file (hard limits are the contract's; targets are what to aim for):

| | Target | Hard limit | Basis |
|---|---|---|---|
| Triangles per character | 8,000 | 12,000 | Drawn twice (body + runtime hull). Hazbot's body without hulls is about 9,000. |
| Vertices per character | 5,000 | 10,000 | Hazbot's body without hulls is about 4,700. |
| Bones per character | ≤ 34 | 40 | 28 required + add-ons (§2). |
| Images in a character GLB | 2 | 2 | Palette strip ≤ 32 × 3 px; fallback face 128 × 80 px. |
| Image bytes per character | 6,000 | 16,000 | No painted textures exist in this look. |
| Mesh bytes per character | 350,000 | 700,000 | 68 bytes per vertex: Hazbot's 44 plus UV, outline normal and tone lock [derived]. |
| Animation bytes per character | 300,000 | 500,000 | 37 shared clips (about 30 s) plus its own (5–10 s), at Hazbot's measured 5.6 KB per second [derived]. |
| **Character GLB, complete** | **700,000** | **1,300,000** | Mesh + all clips + JSON. Under `rig-contract.ts`'s 3,000,000 by a wide margin. |
| `sign.glb` | 20,000 | 40,000 | |
| Runtime face canvas | 256 × 160 logical | × device pixel ratio, capped 2 | |

No mesh or animation compression is assumed: the stage parses with a bare
`GLTFLoader` and no decoder [read: packages/stage/src/character.ts,
`Character.load`].

### What five characters plus Hazbot on screen implies for the page

- **Download.** Family at targets ≈ 5 × 0.7 ≈ 3.5 MB; at hard limits 6.5 MB.
  Hazbot is 0.73 MB. About 1 MB of the family's total is the shared clips
  repeated five times (§1.6). **The family must load lazily** — after Hazbot
  and the simulation are up, before the gang's first cue — not in the page's
  critical path.
- **Do not cache-bust with `Date.now()`.** The stage appends `?v=<Date.now()>` to
  the GLB and manifest URLs, kept from Dot for a good development reason
  [read: packages/stage/src/character.ts, `withCacheBust`; docs/completion/U4.md],
  but with six model files it re-downloads four megabytes on every page load.
  The family's loader should address files by content hash.
- **Draw calls.** Per family character: body, hull, face screen, and when
  holding a sign: sign, sign hull, sign face — six, so thirty for the gang.
  Hazbot as built is fifteen by itself (one per material). Negligible either way.
- **Triangles.** 6 × 12,000 × 2 at the hard limit is 144,000 skinned triangles.
  Fine on integrated graphics by itself; the real load is that the stage is a
  full-viewport transparent canvas at device pixel ratio
  [read: DOT/web/src/stage.js] composited over a page whose simulation runs its
  own three.js scene in an iframe on the same main thread [read: the plan, K1,
  K2; DOT/docs/DOT-INTERACTION-STACK.md §0 for the shared event loop]. Fill and
  compositing, not geometry, are what to watch. The stage sets the pixel ratio to the device's
  with no cap [read: packages/stage/src/stage.ts]; on a 3× display that is nine
  times the pixels of 1× for a full-viewport canvas. A cap of 2 is asked for in
  §10.
- **CPU per frame.** Six mixers. Keep to at most four live actions per character
  (base, one-shot, sign layer, posture); companions are short. Springs: at most
  5 chains × 6 characters. IK: 12 legs and at most 6 arms, analytic. Face
  canvases: redrawn only on change. Characters are instances, not a singleton
  [read: the plan, Unit 4; docs/completion/U4.md, e2e test 5].
- **When settled.** Once the gang is in eager idle nothing demands 60 fps; the
  stage may render the family at 30 fps while no one-shot is playing.
- **Reduced motion** (plan "Interaction defaults"): entrances become fades,
  springs are off, eager idles fall back to `idle`.

---

## 10. Runtime additions this design asks of `packages/stage`

The stage exists now (§0.2). A family character loads through it TODAY with no
change, as a plain `Character`: one GLB, all ten required clips, eye bones,
foot-point origin. It would then stand, travel, point, blink and gaze — with a
blank fallback face, lit materials, no outline, no sign and no add-on motion.
Everything below is what turns that into the family, and none of it exists.

It can be added without editing `character.ts`: a `FamilyCharacter` that extends
`Character`, with its own static `load` (the constructor is public and takes a
parsed glTF, so the family loader can prepare the scene first) and an `update`
that calls `super.update(dt)` and then runs its own passes. `base`, `oneShot` and
`gazePass` are private, so the family's extra layers are its own actions on the
public `mixer`, not changes to the stage's two.

1. `FamilyCharacter.load`: fetch GLB, clip manifest and sidecar; run `checkRig`;
   swap in the toon material and build the hull BEFORE constructing, because the
   constructor collects the materials it will fade; set `hidden_at_rest` bones to
   scale 0; size from the manifest's `scale`, not the bounding box.
2. The shared toon material and runtime inverted-hull mesh (§7).
3. `FaceScreen`: canvas texture, reading `eye_L`/`eye_R` after `super.update`,
   face cues from clips (§3).
4. A sign layer: sign-safe clip variants, attach to `grip_*`, re-parent on
   `swap-hands`, stance (hand height, tilt, sway), board flip and texture swap,
   `fingers_*` shown while holding, arm IK off while a hand or sleeve is extended
   (§4).
5. Load-time clip mirroring (§1.2).
6. Post-mixer passes, after `super.update`: springs → foot and arm IK → head-aim
   → `FaceScreen` read.
7. Additive layers: `posture`, `breath`, companion clips (§6.2).
8. Yaw owned by the family through `facingOverride`, capped near 60° (R12);
   per-character gait time scale (R3).
9. A group conductor: `RIG-NEEDS.md` §5–§8's slot manager, variant selector,
   guards and draw order (a depth slab per character, with promotion), and
   desynchronised idles.
10. The ground mask at `G`, through the stage's `coverRects`.
11. Two changes to the stage itself, both small: a device-pixel-ratio cap of 2,
    and content-hashed URLs instead of `Date.now()` (§9).

Whether these go in as a subclass or as changes to `Character` is OQ-4.

---

## 11. Build order

### Step 0 — what the Hazbot build has now settled, and what is still to decide

Settled by reading what was built (§0.2, §0.3):

| Question | Answer found |
|---|---|
| Hazbot's bone names, hierarchy, rest axes | Read and adopted (§1.2, §1.3). |
| How the eye-track rule is met with Blender 5.1.2's exporter | `strip_glb()` after export; `checkRig` sees raw tracks. Reused (§1.6). |
| What the stage's `Character` can do | One file, base + one-shot + blink, gaze on eye bones, quarter-turn travel (§0.2). |
| Whether the build can be deterministic and `.blend`-free | Yes: identical bytes on two runs. |
| Hazbot's measured size | 728,244 bytes; budgets re-based (§9). |

Still to decide before the first family character, each in `OPEN-QUESTIONS.md`:

1. Whether Hazbot is rebuilt onto the family's `skeleton.json` exactly — its hip
   height differs by about 7 % and it lacks `tele_*` — so the two can share
   clips (OQ-1).
2. Whether Hazbot gets the family's face and look, or stays as built (OQ-5,
   OQ-6). Six toon characters beside one lit one is the family's most visible
   possible failure.
3. How the family's layers enter the stage (OQ-4).
4. The group session's sign placement and stance heights, re-derived for the
   one-handed side hold (OQ-10).
5. What the character sheets hand to the build (OQ-11).

### Step 1 — the mannequin and the shared library

Build `skeleton.json`, then `--mannequin`: a featureless character with a
plan-sized capsule on every core bone, a visor, sockets and a sign, carrying the
37 shared clips. It loads through the stage's `Character.load` unedited. Hazbot's
own pose functions (`arm` by direction, `plant` leg IK, `stand`) are the starting
point for the shared ones. The mannequin is where these are proved, each of
which is **[general]** or **[derived]** above and unverified:

- rest matrices come out as §1.2 says; the mirror rule works;
- Hazbot's untested claim that direction-addressed clips "should replay on a rig
  with the same bone names" — by playing Hazbot's eleven on the mannequin;
- additive posture, the sign layer, foot IK;
- the side hold on a board-sized sign: reach, clearance of the widest head, no
  board over a visor at the 96 px pitch;
- the telescoping forearm: tubes hidden at rest, `thrust-sign` and back, every
  ordinary clip unchanged with the `tele_*` bones present;
- the hull outline with pre-skin offset, the custom outline-normal attribute
  surviving export and load, exact palette colours on screen;
- `FaceScreen` reading the eye bones.

The contract tests in `family-rig-contract.md` are written against the mannequin.

### Step 2 — the pathfinder: the chick

Why the chick:

- **It is one of the three characters the owner named.** Rabbit and mole were
  "chosen by the designer … and are open to replacement" [read: STYLE.md]; a
  pathfinder that may be replaced is wasted.
- **It is the extreme for clip sharing**: "smallest, nearly all head". If the
  shared library survives the chick's shell — arms against that head, squash on
  that body, feet at that scale — it survives the others (R1, R3, R11).
- **It is the extreme for legibility**: at 0.62 its outline is one pixel and its
  eyes three or four (§7.3); the outline floor, band floor and face
  level-of-detail are decided on it.
- **It is the extreme for the sign**: the longest pole relative to the body, and
  the thinnest forearm to hide the telescoping tubes in (R8).
- **Its add-ons are cheap and cover both kinds**: spring chains (tuft, cap
  wobble, tail) and clip-driven parts (the hinged lower beak, the eggshell). Its
  entrance exercises the choreography table without the hedgehog's harder ball
  swap.

What the chick does NOT test: a long multi-segment chain, paired two-segment
chains, a ground mask.

**The case for the rabbit instead, stated so it is not re-argued blind.** The
rabbit's generator is the only one that already holds a 3D skeleton, blob parts
and a neutral pose (§8.4); it is the closest thing to a ready-made build input
and would get the `blobs` path working soonest. Against it: the rabbit is one of
the two characters the owner may replace, its scale is 1.0 so it tests nothing
about small sizes, and its legs are the one place a sheet departs from the plan's
bone lengths (R6). Recommendation: chick first, with the chick's generator
brought to the rabbit's method beforehand; if that conversion is not going to
happen, the rabbit becomes the pathfinder for the INPUT path only — what is
learned about the pipeline survives a replaced rabbit, its mesh does not. OQ-14.

### Step 3 onward

| Order | Character | What it adds that the previous ones did not |
|---|---|---|
| 3 | Crocodile | The long spring-plus-clip chain (5-segment tail), the largest hardware below the visor (R2), the widest footprint, the prone slide and stand |
| 4 | Hedgehog | The ball swap (§2.2), procedural spin, quill rows, the hardest transition clips |
| 5 | Rabbit | Two-segment paired chains driven separately, the tallest head gear (sign clearance, `emote`), shells longer than their bones (R6) |
| 6 | Mole | The ground mask through the stage's cover rectangles, spade hands on a pole |

Rabbit and mole are last because they are the two the owner may replace. After
each character, the shared library is re-run on all earlier ones and the
penetration check (C-PEN) repeated: a fix to a shared clip for the crocodile must
not break the chick.
