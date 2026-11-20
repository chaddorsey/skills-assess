# Hazbot — the 3D character

Written 2026-11-20 with Unit 5 of
`docs/plans/2026-11-19-001-feat-hazbot-roaming-avatar-plan.md`. This is the
character document for the rigged, animated Hazbot in `assets/hazbot/`. Every
new clip and every behaviour that drives Hazbot is authored against it.

Likeness to Concord's 2D Hazbot is judged by the owner. It is not a test.

## What is on disk

| Path | What |
|---|---|
| `assets/hazbot/reference/hazbot-{back,eyes,blinks}.svg` | The only source art: a 48×48 front-view bust. Byte-identical copies of `upstream/wildfire-model/src/assets/bottom-bar/`. |
| `assets/hazbot/blender/01_build_model.py` | Mesh, materials, armature, skin weights. Driven by the `SPEC` table at its top. |
| `assets/hazbot/blender/02_build_clips.py` | Clips, export, GLB clean-up, manifest, preview renders. |
| `assets/hazbot/hazbot.glb` | GENERATED. 728,244 bytes. |
| `assets/hazbot/clips.json` | GENERATED manifest `[{name, seconds, loop}]`. |
| `assets/hazbot/renders/*.png` | GENERATED previews (Blender EEVEE, not the stage). |
| `packages/stage/src/hazbot-glb.test.ts` | Checks the GLB against `packages/stage/src/rig-contract.ts`. |

## Rebuild

From the repository root, with Blender 5.1.2 (`/opt/homebrew/bin/blender`):

```bash
blender -b -P assets/hazbot/blender/02_build_clips.py     # everything: glb, clips.json, renders
blender -b -P assets/hazbot/blender/01_build_model.py     # model only: front and three-quarter renders
cd packages/stage && npx vitest run src/hazbot-glb.test.ts
```

`02` runs `01` in-process. No `.blend` file is read or written; never hand-edit
one, and never hand-edit `hazbot.glb` or `clips.json`. Two consecutive builds on
2026-11-20 produced the same GLB bytes (sha1 `b077c0c3…`).

## Binding rules

### Interruptible by design

Carried from Dot (`codap-spirit-animal/docs/CHARACTER.md`, comic-timing rule 6):
everything Hazbot does yields instantly to the student's action. For the
character this means:

- No clip relies on running to completion. Every frame of every clip is a pose
  that can be cross-faded out of.
- `point`, `look-hold` and `indicate-region` end in a pose meant to be held;
  the stage releases them whenever it likes.
- `react-positive`, `react-concern`, `celebrate`, `go-home` return to the rest
  pose by their last frame, but may be cut anywhere.
- A clip keys only the bones it poses, so cutting one never drags unrelated
  bones.

### The layering contract (`packages/stage/src/rig-contract.ts`)

- A body clip never keys an eye bone (`eye_L`, `eye_R`). Gaze and blink are the
  stage's, composed over whatever body clip is playing.
- An eye clip (`blink`) keys only eye bones.
- Every clip is keyed from a zeroed pose. One-shots start at the rest pose.
  Loops end exactly at their start values.
- Clip names use hyphens or underscores, never dots.

The glTF exporter bakes a rest-pose track for every bone into every clip.
`strip_glb()` in `02_build_clips.py` removes every channel a clip did not
author (and the bytes behind it), so the shipped file already honours the
contract; the stage need not strip anything.

### Interaction defaults

From the plan's "Interaction defaults" table; binding on the character unless
the owner overrules them.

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

What these ask of the clips: `idle` is the rest loop; `go-home` plus `travel`
cover "sends it home"; "holds still" in marking mode means no clip, or `idle`
only; under reduced motion the stage should play no `travel`, `celebrate` or
`react-*` and may still use the held end pose of `point`.

## Taken from the SVGs

All positions are SVG user units of the 48×48 art with the group transform
applied (x right, y down; the head's centre line is x = 24).

| Feature | From the art |
|---|---|
| Head | Rounded box x 8.0–40.0, y 12.5–41.6; `#2BB3EF`, lower shadow band `#007EC4` below y 35.2 |
| Screen | Navy frame x 10.2–37.8, y 17.5–38.8; glass `#96F1FF`; darker band `#3ACDDD` above y 21.6 |
| Eyes | Black discs r 3.37 centred (16.55, 27.63) and (31.45, 27.63); one white glint r 1.25, up-left of centre on BOTH eyes |
| Brows | Two short black strokes, inner ends higher, about (30.5, 22.0)→(33.0, 23.0) and mirrored |
| Mouth | Black lower half-circle, centre (24, 31.76), radius 1.98 |
| Ears | Red puck x 5.3–9.3, y 22.4–34.5; blue cap beyond it, `#86DDFC` / `#2BB3EF` / `#007EC4` top to bottom |
| Helmet | Red dome to y 4.5; brim x 0.5–47.5 dropping from y ≈ 14 at the centre to y ≈ 26 at the tips; `#FFABAB` / `#FF0000` / `#AD0000`; navy seams; five-sided front shield peaking at y 3.7; white lamp r 3.9 at (24, 10.6) with a `#AFD6D8` shade |
| Torso (top only) | Red, about 21 wide at the crop line y 46.5; dark collar band above y 42.6; pale plate `#D6E8E8` with a black slot; green light `#00EF00` at x 17.3, yellow `#EDE600` at x 30.7 |
| Outline | One heavy line; `#070D28` on the helmet (used for every outline here) |
| Blink | `hazbot-blinks.svg`: each eye becomes a thin arc |

Scale: 1 SVG unit = 0.030303 model units. The character is 2.0 units tall
(ground at SVG y 68.9, helmet crest at y 2.9). The head is 0.97 wide, the brim
1.42 wide.

## INVENTED — everything the SVGs do not show

The art is one front view of a head and shoulders. All of this is made up, kept
modest, and open to the owner's correction:

1. **All depth.** Head depth (26 SVG units, front to back), the head as a
   superellipsoid (exponent 4), a torso 0.82 as deep as it is wide.
2. **The whole back and both sides**: plain blue back of the head, plain red
   back of the torso, no detail.
3. **Everything below SVG y 46.5**: the lower torso (a barrel ending at y 58.4),
   the lower two-thirds of the chest plate, the full circles of the two lights.
4. **Arms**: red two-segment arms (6.4 + 6.4 units) from shoulders at
   (±9.0, 43.5), hanging 28° out from vertical, with a dark red cuff. The art
   shows only sloping red shoulders.
5. **Hands**: blue mittens with a thumb nub. The colour echoes the ear caps.
   They do not open or close.
6. **Telescoping wrists**: the hand slides up to 6 units out of the forearm on a
   pale rod. Invented so a short-armed, big-headed robot can point past its own
   helmet brim; used by `point` and `indicate-region`.
7. **Legs and feet**: two short red legs (4.7 + 4.3 units, upper segment dark
   red) and blue boots with a dark sole. The art implies no lower body; legs
   follow the sibling characters' body plan in `docs/design/family/STYLE.md`.
8. **Helmet in the round**: the brim's front reach (18.5) and longer rear reach
   (21), how far it drops at the back, its 1.2 thickness, the seams read as four
   meridians, a pink comb over the top, the shield leaning back 28°.
9. **Ears as discs** with a domed cap; their front-to-back size.
10. **The eye pivot**: 9 units behind the face, so that rotating an eye bone
    slides the eye across the screen.
11. **The blink as a flat line** (the art's blink is a slight upward arc).
12. **How it moves**: every clip. The art has no pose but the bust.
13. **Left as drawn but simplified**: the shield's pink inner border, the pink
    side strips on the torso and the pink shoulder highlights are omitted; the
    face is geometry on the head, not a screen that can show pictograms.

## Skeleton

Bones run along local +Y. glTF node names are the bone names.

```
HazbotRig (armature object)
└─ root                         at the foot point, pointing up
   └─ hips                      pelvis; moved for bobs, crouches, jumps
      ├─ torso                  pelvis → neck
      │  ├─ head                neck → top of head  (speech bubble attaches here)
      │  │  ├─ helmet           secondary bounce
      │  │  ├─ eye_L, eye_R     EYE BONES — never keyed by body clips
      │  │  └─ brow_L, brow_R   expression (not eye bones under the contract)
      │  ├─ arm_upper_L → arm_lower_L → hand_L
      │  └─ arm_upper_R → arm_lower_R → hand_R
      ├─ leg_upper_L → leg_lower_L → foot_L
      └─ leg_upper_R → leg_lower_R → foot_R
```

21 bones. `_L` is the CHARACTER's left: glTF −Z, the viewer's right when Hazbot
faces the camera. (The SVG's own "Eye-R" label is the viewer's right, i.e.
`eye_L` here.) Every vertex is bound to exactly one bone with weight 1.

Orientation: glTF +Y up, front +X, origin at the foot point (the soles touch
y = 0; the outline hull dips 0.017 below).

**Eyes.** `eye_L`/`eye_R` point forward (+X) from a pivot inside the head, with
local Z up. Rotate the bone to move the gaze: about ±12° keeps the eye on the
screen (more and it meets the frame). Blink by scaling local Z toward 0.12; that
is all the `blink` clip does. Eye rest quaternions are not identity — compose
gaze over the rest orientation, as Dot's `character.js` does.

**Hands and pointing.** `hand_L`/`hand_R` start at the wrist and run to the
fingertip. The equivalent of Dot's `PAW_TIP`:

```
HAND_TIP = (0, 0.1697, 0)     // in the hand bone's local frame, model units
```

Measured: with `point` held, `hand_L.localToWorld(HAND_TIP)` in three.js is
(0.788, 0.885, −0.299) in glTF space, equal to Blender's bone tail. The hand
bone carries a translation track in `point` and `indicate-region` (the
telescoping wrist), so read the tip from the live bone, never from a constant.

## Clips

24 fps, one glTF animation each, times starting at 0.

| Clip | Seconds | Loop | Intent |
|---|---|---|---|
| `idle` | 4.0 | yes | Alive but calm: one breath (a slight knee bend), small head sway, arms drift |
| `travel` | 0.75 | yes | Crossing the screen: an airborne scamper, leaning forward, legs and arms pumping. The stage supplies the path |
| `point` | 1.0 | no — hold the last frame | Left arm draws back, snaps out forward (direction (0.983, 0.049, 0.177) in front/left/up), wrist telescopes, small overshoot, settles |
| `look-hold` | 0.75 | no — hold the last frame | Attentive: leans in, head cocked, brows up, hands come up |
| `speak` | 2.5 | yes | While a bubble shows: nods, brow beats, small forearm gestures |
| `indicate-region` | 1.75 | no — hold the last frame | Left arm reaches out and draws one wide circle; ends open-armed toward the area |
| `react-positive` | 1.0 | no | Crouch, one happy hop with arms out, land |
| `react-concern` | 1.5 | no | Shrinks back, hands to the chin, brows worried, then recovers |
| `celebrate` | 2.0 | no | Two jumps, the second higher with a kick, arms in a waving V, helmet bouncing |
| `go-home` | 1.5 | no | A goodbye wave with the left hand and a small bow; play it as Hazbot sets off, then `travel` |
| `blink` | 0.25 | no | EYE CLIP. Squashes both eyes to a line and back |

Which bones each clip keys is printed by the build (`CLIP name: … bones: […]`).
No clip keys `root`; the stage owns the character's position and facing.

**Which arm points.** There is one `point` clip, so it uses one arm: the LEFT.
The stage turns the character toward its target. From the rest place
(lower-left) targets lie to the viewer's right, which puts the left arm on the
far side, where it extends clear of the head (`renders/hazbot-point.png`).
Turned the other way the left arm is the near arm and reads shorter
(`renders/hazbot-point-near-side.png`). The arm points along the character's
front, so turning the character aims the gesture.

**Adding a clip.** Write `def _name(t, P)` in `02_build_clips.py` (t runs 0..1;
`P.turn`, `P.aim`, `P.mv`, `P.slide`, `P.scale`, and the helpers `arm`, `stand`,
`plant`, `brows`), add a `CLIPS` row with a duration that is a whole number of
frames, rebuild, run the test. Directions are (front, left, up).

## Look

- **Flat tones.** Fifteen single-colour materials named after the palette
  (`red`, `red_lt`, `red_dk`, …), assigned per face: no textures, no vertex
  colours, no UVs. Standard lit PBR, roughness 1, metallic 0.
- **Outline.** An inverted hull: each outlined part copied, pushed 0.55 SVG units
  out along its normals, faces reversed, material `outline`. All materials are
  single-sided (`doubleSided: false`); a renderer that draws both sides will
  show a solid navy character.
- **Size.** Checked at about 160 px tall: `renders/hazbot-small-160px.png`.

Previews: `renders/hazbot-front.png`, `hazbot-three-quarter.png`,
`hazbot-side.png`, `hazbot-back.png`, `hazbot-point.png`,
`hazbot-point-near-side.png`, `hazbot-indicate-region.png`, and one frame each of
the other clips.
