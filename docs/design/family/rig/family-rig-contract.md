# Family rig contract — what a family GLB must pass

Written 2026-11-20. Companion to `FAMILY-RIG.md` in this folder, which explains
every rule here; section references (§) are to that document. Where the two
differ, `FAMILY-RIG.md` governs and this file is corrected.

This is a specification for an automated test, not the test. Nothing here has
been run. Every check is written so that a program can decide it: exact names,
exact counts, exact byte limits, numeric tolerances. No check asks whether
something "looks right".

All paths are relative to `/Users/chaddorsey/Dropbox/dev/hazbot`.

## 0. What is checked, and against what

**Files under test** (proposed location `assets/family/out/`):

| File | What it is |
|---|---|
| `<id>.glb` for `<id>` in `crocodile, hedgehog, chick, rabbit, mole` | one complete character: mesh, skin, and every clip it plays — the 37 shared clips (or its own replacement of one) plus its own |
| `<id>.clips.json` | `ClipManifestEntry[]` for that GLB's clips |
| `<id>.rig.json` | the sidecar manifest (§8.6) |
| `family-clips.glb`, `family-clips.json`, `family-clips.rig.json` | the REFERENCE: the skeleton with no mesh and the 37 shared clips. Not loaded by the page; the checks compare each character against it. |
| `sign.glb` | the sign prop |

**References the checks compare against:**

| Reference | Status on 2026-11-20 |
|---|---|
| `packages/stage/src/rig-contract.ts` | Exists. Imported and used UNEDITED. |
| `packages/stage/src/character.ts` (`Character.load`, `describeLoadedRig`) | Exists. Used unedited by C-STAGE-4. |
| `assets/hazbot/hazbot.glb` and `packages/stage/src/hazbot-glb.test.ts` | Exist. The same kind of test, for Hazbot; several checks below are its checks restated. |
| `assets/family/skeleton.json` | Does not exist. It is the machine-readable form of §1.3's table: for each of the 20 core bones, its parent and its rest local matrix in glTF space. It is written once, when the mannequin is built (§11 step 1), and is then the single source every check below reads. |
| `assets/family/specs/<id>.json` | Do not exist. One per character (§8.2). |

**Units.** Every length in this file is in **P** (1 P = 100 plan units of
`docs/design/family/STYLE.md`'s body plan). A length read from a GLB is divided
by 0.6454 to get P (`FAMILY-RIG.md` §1.1). Tolerances given as bare numbers on
matrix elements apply to file units.

**Three levels of check**, by what is needed to run them:

- **N** — reads the GLB's JSON and binary chunks in Node. No three.js, no
  Blender. `packages/stage/src/hazbot-glb.test.ts` is this kind of test.
- **B** — needs Blender; run as stage 6 of the build (§8.1). The build exits
  non-zero if any fails.
- **S** — needs the stage running in a browser (Playwright). Listed here so they
  are not lost; most test the stage with the family loaded, not a GLB.

---

## 1. The stage's own contract

| ID | Level | Check |
|---|---|---|
| C-STAGE-1 | N | `checkRig` from `rig-contract.ts`, unedited, on a `RigDescription` made from `<id>.glb` alone (every node name; every animation with the target node of each channel; `byteLength` = the file's size), returns an empty array, for each of the five characters. This one call covers: the ten required clips present; `head`, `eye_L`, `eye_R`, `hand_L`, `hand_R` present; no body clip keys an eye bone; no eye clip keys anything else; under 3,000,000 bytes. |
| C-STAGE-2 | N | `checkRig` on `family-clips.glb` returns an empty array. |
| C-STAGE-3 | N | `extensionsRequired` is absent or empty in every file, so a bare `GLTFLoader` with no decoders loads it. |
| C-STAGE-4 | S | `Character.load(stage, { url: "<id>.glb", clipsUrl: "<id>.clips.json" })` from `packages/stage`, unedited, resolves for each of the five characters. |

## 2. Nodes

The 28 required node names, exactly:

```
root hips torso head eye_L eye_R
arm_upper_L arm_lower_L tele_L hand_L
arm_upper_R arm_lower_R tele_R hand_R
leg_upper_L leg_lower_L foot_L
leg_upper_R leg_lower_R foot_R
grip_L grip_R fingers_L fingers_R lamp head_top emote face_centre
```

The first 20 are **core bones**. The last 8 are **sockets**. Every Hazbot bone
except `helmet`, `brow_L`, `brow_R` is among the core bones, under the same name
and parent (measured from `assets/hazbot/hazbot.glb`).

Add-on nodes allowed per character, exactly (§2):

| Character | Add-on bones | Extra sockets allowed |
|---|---|---|
| crocodile | `jaw tail_1 tail_2 tail_3 tail_4 tail_5` | — |
| hedgehog | `quills_crown_1 quills_crown_2 quills_back_1 quills_back_2 quills_back_3 ball` | — |
| chick | `jaw tuft eggshell_cap egg_base tail_1` | — |
| rabbit | `ear_L_1 ear_L_2 ear_R_1 ear_R_2 tail_1` | — |
| mole | `claws_L claws_R snout tail_1` | `nose_tip` |

| ID | Level | Check |
|---|---|---|
| C-NODE-1 | N | Each of the 28 required names occurs exactly once among the skin's joints in every `<id>.glb`, and the 20 core names exactly once in `family-clips.glb`. |
| C-NODE-2 | N | The parent of each core bone and each required socket is the one in `skeleton.json`. |
| C-NODE-3 | N | The set of joints in `<id>.glb` equals the 28 required names plus exactly that character's add-on bones and allowed extra sockets from the table. No other joint. |
| C-NODE-4 | N | Every joint name matches `^[a-z]+(_[a-z]+)*(_[LR])?(_[0-9]+)?$`. (No dots, spaces, capitals other than the side letter.) |
| C-NODE-5 | N | Exactly two node names in the file match `/^(eye|eyelid|pupil)/i`: `eye_L` and `eye_R`. |
| C-NODE-6 | N | Joint count ≤ 40. |
| C-NODE-7 | N | Every joint whose name contains `_L` has a counterpart with `_R` in the same position of the name, and vice versa. |

## 3. Rest pose

"Rest local matrix" is the node's TRS as stored in the glTF. Tolerance is 1e-4
per matrix element unless stated.

| ID | Level | Check |
|---|---|---|
| C-REST-1 | N | For each of the 20 core bones, the rest local matrix in every `<id>.glb` and in `family-clips.glb` equals `skeleton.json`'s. (This is "one skeleton": §1.5.) |
| C-REST-2 | N | Every node in every file has rest scale (1, 1, 1) within 1e-6, including the armature's own node and every ancestor of `root`. |
| C-REST-3 | N | `root`'s rest world position is (0, 0, 0) and no ancestor of `root` has a translation or rotation. (Origin is the foot point; scale lives in the manifest.) |
| C-REST-4 | N | The mirror rule (§1.2), in glTF space where ±Z is the character's left–right. For every core or add-on bone with no side suffix, the rest world direction of its local X axis satisfies `|x · (0, 0, 1)| ≥ 0.9999`. For every `_L`/`_R` pair, with M = reflection across the plane Z = 0: `M(X_L) = −X_R`, `M(Y_L) = Y_R`, `M(Z_L) = Z_R`, each within 1e-4. Sockets are exempt. (Hazbot's GLB passes this as measured on 2026-11-20.) |
| C-REST-5 | N | For every `_L`/`_R` pair of bones, the rest world positions are mirror images across the glTF plane Z = 0, and bones with no side suffix have rest world Z = 0. |
| C-REST-6 | N | The mesh's rest-pose bounding box has minimum Y in [−0.005, 0.04]. (Feet on the ground; the 0.025 inset of §7.2 accounts for the upper bound.) |
| C-REST-7 | N | `tele_L` and `hand_L` have the same rest world position (the wrist), and likewise on the right. |
| C-REST-8 | N | The rest world direction of `arm_upper_L`'s local Y axis is 28° ± 0.1° from straight down, in the frontal plane, pointing outward; `arm_lower_L`, `tele_L` and `hand_L` have the same direction; likewise mirrored on the right. `leg_upper_*` and `leg_lower_*` point straight down within 0.1°. |

## 4. Mesh, materials, textures

| ID | Level | Check |
|---|---|---|
| C-MESH-1 | N | `<id>.glb` contains exactly one skinned mesh, named `body`, with at most three primitives. `family-clips.glb` contains no mesh. |
| C-MESH-2 | N | Rigid skinning: every vertex has one joint weight ≥ 0.999 and the rest ≤ 0.001. |
| C-MESH-3 | N | No vertex is weighted to `eye_L`, `eye_R`, `grip_L`, `grip_R`, `lamp`, `head_top`, `emote`, `face_centre`, `root` or `hips`. |
| C-MESH-4 | N | Every primitive has the attributes `POSITION`, `NORMAL`, `TEXCOORD_0`, `JOINTS_0`, `WEIGHTS_0`, `_OUTLINE_NORMAL`, `_TONE_LOCK`. No primitive has morph targets. |
| C-MESH-5 | N | Triangles ≤ 12,000 and vertices ≤ 10,000 in total. |
| C-MESH-6 | N | Material names are exactly `family_toon` and `face_screen`, each used by at least one primitive. |
| C-MESH-7 | N | At most two images: `palette` (height exactly 3 px, width ≤ 32 px) and `face_fallback` (128 × 80 px). Their combined encoded size ≤ 16,000 bytes. |
| C-MESH-8 | N | Decoding `palette`: for every colour name in `specs/<id>.json`'s `palette`, the column for that name holds exactly the three hex values (light, base, shadow) top to bottom. The `outline` column is `#070D28` in all three rows. |
| C-MESH-9 | N | Every `_OUTLINE_NORMAL` has length 1 ± 1e-3. Every `_TONE_LOCK` value is one of 0, 1, 2, 3 (free, light, base, shadow). |
| C-MESH-10 | N | The file contains no cameras, no lights, and no node that is neither a joint, the mesh node, nor an ancestor of `root`. |

## 5. The screen face

| ID | Level | Check |
|---|---|---|
| C-FACE-1 | N | Exactly one primitive uses the material `face_screen`. All its vertices are weighted to `head`. |
| C-FACE-2 | N | That primitive's `TEXCOORD_0` values lie in [0, 1] and span at least [0.01, 0.99] in both U and V. |
| C-FACE-3 | N | `face_screen`'s base colour texture is the image `face_fallback`. |
| C-FACE-4 | B | In an orthographic front render of the rest pose, at least 98 % of the `face_screen` primitive's projected area is not occluded by any other geometry of the character. (No hardware in front of the screen: §2.3.) |
| C-FACE-5 | N | No animation channel in any file has the target path `weights`. Every channel's path is `translation`, `rotation` or `scale`. (Faces are never animated in the GLB.) |

## 6. Clips present

The 37 shared clip names, with their loop flag (L = loop, 1 = one-shot).
`family-clips.glb` contains exactly these; every `<id>.glb` contains all of them
too:

```
idle L                travel L             scramble-run L       skid-stop 1
settle-shuffle 1      hop 1                enter-popup 1        go-home 1
eager-idle L          breath L             duck 1               double-take 1
dizzy 1               lean-in 1            look-at-neighbour 1  jostle-push 1
jostle-recoil 1       point 1              look-hold 1          indicate-region 1
speak L               react-positive 1     react-concern 1      react-confirm 1
react-surprise 1      change-of-mind 1     celebrate 1          produce-sign 1
sign-hold L           rest-sign 1          raise-sign 1         flip-sign 1
flip-swap 1           swap-board 1         swap-hands 1         thrust-sign 1
blink 1
```

Clips each character's GLB must contain IN ADDITION (`eager-idle` and `travel`
appear here because that character's version replaces the shared one):

| Character | Required own clips |
|---|---|
| crocodile | `eager-idle travel posture enter-slide prone-to-stand tail-thump jaw-clack` |
| hedgehog | `eager-idle travel posture curl-up uncurl ball-launched ball-bounce pop-open look-around quill-flare` |
| chick | `eager-idle travel posture enter-drop egg-wobble hatch exit-drop-behind` |
| rabbit | `eager-idle travel posture enter-hop hop-back ears-perk ears-pinned ears-fold` |
| mole | `eager-idle posture enter-popup exit-dive` |

| ID | Level | Check |
|---|---|---|
| C-CLIP-1 | N | `family-clips.glb`'s animation names are exactly the 37 above — none missing, none extra. |
| C-CLIP-2 | N | Each `<id>.glb` contains all 37 shared names and every clip in its row of the table. |
| C-CLIP-3 | N | Every animation name in every file matches `^[a-z][a-z0-9]*(-[a-z0-9]+)*$`. |
| C-CLIP-4 | N | No animation name other than `blink` matches `/^(blink|eye)/i`. |
| C-CLIP-5 | N | Each `*.clips.json` lists exactly the animations in its GLB, each entry has exactly the keys `name`, `seconds`, `loop`, and `seconds` is within 1/24 s of the animation's last key time. |
| C-CLIP-6 | N | `loop` in `family-clips.json` matches the list above. |
| C-CLIP-7 | N | For every clip with `loop: true`, on every channel the first and last key values are equal within 1e-4. |
| C-CLIP-8 | N | On every rotation channel, each key's quaternion has a non-negative dot product with the previous key's. (Dot's runtime repairs this at load, `/Users/chaddorsey/Dropbox/dev/codap-spirit-animal/web/src/character.js`; the family build bakes the repair in.) |
| C-CLIP-9 | N | Every animation has at least one channel. |
| C-CLIP-10 | N | Every animation's first key is at t = 0 and its last key time × 24 is a whole number within 1e-6. (Hazbot's build asserts the same.) |
| C-CLIP-11 | N | Every one-shot clip NOT listed as `from_pose` in the sidecar starts from the rest pose: on every track the first key equals the node's rest value within 1e-4. The `from_pose` list is exactly: shared `rest-sign raise-sign flip-sign flip-swap swap-board swap-hands thrust-sign`; crocodile `prone-to-stand`; hedgehog `uncurl ball-launched ball-bounce pop-open`; chick `egg-wobble hatch`. |
| C-SHARE-1 | N | One library. For every shared clip that a character does not replace (see C-OVR-1), the clip in `<id>.glb` has exactly the same set of (node, path) channels as in `family-clips.glb`, and every key time and key value is equal bit for bit. |

## 7. Tracks — the layering contract

Each clip's **channel** (`body`, `eye`, `sign`, `addon`, `signature`) and its
flags (`root`, `sided`, `telescope`, `additive`) are read from the per-clip
table in `<id>.rig.json` or, for shared clips, in `family-clips.json`'s sidecar
`family-clips.rig.json`. A "track" is one animation channel; its "target" is its
node name; its "path" is `translation`, `rotation` or `scale`.

| ID | Level | Check |
|---|---|---|
| C-TRACK-0 | N | No rest-constant track survives: no track exists whose every key equals that node's rest value for that path (within 1e-4, or quaternion dot ≥ 0.9999). |
| C-TRACK-1 | N | Eye bones: covered by C-STAGE-1. In addition `blink` has exactly two tracks, `eye_L` and `eye_R`, both with path `scale`. |
| C-TRACK-2 | N | `body` clips: every target is a core bone other than `eye_L`, `eye_R`, `tele_L`, `tele_R`. |
| C-TRACK-3 | N | `sign` clips: every target is one of `arm_upper_*`, `arm_lower_*`, `hand_*`, plus `tele_*` only if the clip is flagged `telescope`. A sign clip flagged `sided` targets only `_R` bones. |
| C-TRACK-4 | N | No clip in `family-clips.glb` targets a node outside the 20 core bones. (Shared clips never key add-ons or sockets.) |
| C-TRACK-5 | N | No clip in any file targets any of the 8 required sockets or an extra socket. |
| C-TRACK-6 | N | Telescoping. A track on `tele_L` or `tele_R`, and a `translation` track on `hand_L` or `hand_R`, appear only in clips flagged `telescope`. Such a track's path is `translation` and its first and last keys equal the rest translation within 1e-4. `thrust-sign` is flagged `telescope`; among shared clips only `point` and `indicate-region` may also be. |
| C-TRACK-7 | N | `root` is targeted only by clips flagged `root`. |
| C-TRACK-8 | N | Path allow-list. `translation` only on: `root`, `hips`, `tele_*`, `hand_*` (per C-TRACK-6), add-on bones. `scale` only on: `root`, `torso`, `head`, `eye_L`, `eye_R`, add-on bones. Every other track is `rotation`. |
| C-TRACK-9 | N | `addon` clips: every target is one of that character's add-on bones. |
| C-TRACK-10 | N | `signature` clips: every target is a core bone other than eyes and `tele_*`, or one of that character's add-on bones. |
| C-TRACK-11 | N | `posture`: every track has all keys equal (one pose); no target is `root`, an eye bone or a `tele_*` bone. |
| C-TRACK-12 | N | Companion clips (name `x-<clip>`): `<clip>` is one of the 37 shared names; the companion's duration is within 1/24 s of that clip's; its targets satisfy C-TRACK-10. |

## 8. Overrides

| ID | Level | Check |
|---|---|---|
| C-OVR-1 | N | The shared clips a character REPLACES — those whose channels or key data in `<id>.glb` differ from `family-clips.glb` — are a subset of `{eager-idle, travel}` plus at most two others. `mole` may use one of its two for `enter-popup`. |
| C-OVR-2 | N | A replacing clip has the same `loop` flag as the shared clip it replaces. |
| C-OVR-3 | N | No character replaces `blink` or any of the nine sign clips. (Eyes and the sign channel are never forked.) |

## 9. Size

| ID | Level | Check |
|---|---|---|
| C-SIZE-1 | N | `<id>.glb` < 1,300,000 bytes. (Under `rig-contract.ts`'s 3,000,000; Hazbot is 728,244.) |
| C-SIZE-2 | N | Within each `<id>.glb`, the bytes of all animation sampler accessors total < 500,000. |
| C-SIZE-3 | N | `sign.glb` < 40,000 bytes. |
| C-SIZE-4 | N | The five character GLBs and `sign.glb` together < 6,540,000 bytes. |

## 10. Sidecar manifest

| ID | Level | Check |
|---|---|---|
| C-MAN-1 | N | `<id>.rig.json` validates against the sidecar schema: keys `id`, `scale`, `face`, `sign`, `motion`, `locators`, `springs`, `hidden_at_rest`, `entrance`, `exit`, `clips`; no others. |
| C-MAN-2 | N | `0 < scale ≤ 1`, and `scale × (rest world height of head_top) ≤ 2.5625`. (That is `RIG-NEEDS.md` §1's requirement that no head top is more than 82 px above the ground at 0.32 px per plan unit: 82 ÷ 0.32 = 256.25 plan units.) |
| C-MAN-3 | N | `locators` has the keys `foot`, `head_top`, `face_centre`, `grip_R`, `grip_L`, `sign_socket`, plus per character: crocodile `tail_tip`; mole `nose_tip`; hedgehog `quills_root`; chick `eggshell_cap`; rabbit `ear_L`, `ear_R`. Every value is the name of a node in `<id>.glb`. |
| C-MAN-4 | N | Every clip named in `entrance`, `exit` and `clips` exists in `<id>.glb`. Every clip in `<id>.glb` has a `channel`. |
| C-MAN-5 | N | Every chain named in `springs` consists of add-on bones of that character, and no bone is in two chains. |
| C-MAN-6 | N | `sign.grip_y ≥ 0.95`. |
| C-MAN-7 | N | `hidden_at_rest` is a subset of that character's add-on bones plus `fingers_L`, `fingers_R`. |

## 11. Determinism

| ID | Level | Check |
|---|---|---|
| C-DET-1 | B | Running the build twice from the same spec and source produces byte-identical `<id>.glb`, `<id>.clips.json` and `<id>.rig.json`. |

## 12. Checks that need Blender

| ID | Level | Check |
|---|---|---|
| C-PEN-1 | B | Penetration. For every shared clip and every character, sampled at 24 fps: a sphere of radius 0.13 centred 0.065 beyond each wrist along the hand bone, and a capsule of radius 0.08 along each forearm, do not enter any shell weighted to `head` or to a head add-on bone by more than 0.03. Companion clips for that character are applied when sampling. Lengths in P. |
| C-PEN-2 | B | The same test against the shell weighted to `torso`, with a limit of 0.05. |
| C-TELE-1 | B | At rest, every vertex of the telescoping parts — the tube weighted to `tele_*` and the rod that is part of the hand's shell — lies inside the shell weighted to the same side's `arm_lower`. |
| C-SIL-1 | B | Orthographic renders of the rest pose from the front, side and back, compared as silhouettes with the character's neutral turnaround at the same scale: intersection ÷ union ≥ 0.92 in each view. |
| C-GROUND-1 | B | For every clip not flagged `root`, sampled at 24 fps, the lowest point of each foot shell is within [−0.03, 0.03] of Y = 0 on at least one foot. (Nothing floats or sinks in place.) |

## 13. Checks that need the stage

| ID | Level | Check |
|---|---|---|
| C-SIGN-1 | S | With all five characters settled in their home slots at 1280 × 800, each holding a one-cell sign in the right hand at each of the three stances, no board's screen rectangle intersects any character's visor rectangle. |
| C-MIRROR-1 | S | On the mannequin: `point` mirrored at load, sampled at 10 evenly spaced times, puts `hand_L`'s world position within 0.01 of the mirror image of `hand_R`'s under the unmirrored clip. |
| C-PLAY-1 | S | Each shared clip, played on each character, moves `hand_R` to the same position in the character's own unscaled space as on the mannequin, within 0.001 — unless that character has a companion for, or an override of, that clip. (Sharing actually shares.) |
| C-TELE-2 | S | With no clip flagged `telescope` playing, `tele_*` and `hand_*` local translations equal their rest values every frame, for every clip in the character. |
| C-COLOUR-1 | S | A screenshot of each character, front-on at 4× stage scale, contains only pixels whose colour is within 2/255 per channel of a value in that character's palette, the screen colours, or a blend along an anti-aliased edge between two of them at most 2 px wide. |

---

## 14. What this contract deliberately does not check

- Whether a character looks like its sheet beyond silhouette (C-SIL-1). Likeness
  is the owner's judgment; plan Unit 5 makes the same exclusion for Hazbot.
- Whether a clip is good animation.
- The numeric values of thresholds in the toon shader, spring parameters and
  outline floor. They live in the stage and the manifest, not the GLB.
- Anything about `SCENARIOS.md`, `SCRAMBLE.md`'s timing or the guards G1–G9.
  `group/RIG-NEEDS.md` §9 lists the acceptance checks for those.
