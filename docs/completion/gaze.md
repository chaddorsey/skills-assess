# Gaze: eyes slide, head follows

Code: `packages/stage/src/character.ts` (`Character.gazePass`, `unGazeHead`,
the gaze constants and `springStep` near the top). Tests:
`packages/stage/src/gaze.test.ts` (Node, synthetic rig) and
`packages/stage/e2e/gaze-shots.spec.ts` (browser, the real `hazbot.glb`;
writes the shots in `docs/completion/gaze-shots/`). No public API changed:
`lookAt(px, py)` and `clearGaze()` keep their signatures.

## The problem

`lookAt` used to ROTATE the `eye_L` / `eye_R` bones toward the target (Dot's
way, up to 0.45 rad). Hazbot's eyes are flat black buttons (with a white
glint) laid on the face, and their bones pivot 9 art units *behind* the face
(`pivot_back` in `assets/hazbot/blender/01_build_model.py`). Rotating them
swung the buttons off the face surface and foreshortened them: the shapes on
the face distorted.

## What it does now

- **Eyes slide.** Both eye bones are TRANSLATED, never rotated, by one shared
  offset in the head's frame: sideways (model -Z at rest = screen right) and
  up/down (model +Y). Both eyes get the identical vector, so they stay exactly
  parallel. The eye quaternion stays at its bind value; blink (which keys eye
  *scale* only) squashes the eye about its moved pivot, so blink composes over
  the gaze unchanged (shot 07).
- **Head follows.** A yaw (about the character's own up) and a pitch (about
  its own sideways axis) are applied as an offset ON TOP of whatever the mixer
  wrote for the head this frame. Before every `mixer.update`, `unGazeHead()`
  puts back the quaternion the head had before last frame's offset, so when no
  playing clip keys the head the offset cannot accumulate (and when one does,
  the mixer overwrites it anyway). `gaze.test.ts` holds a gaze for 1,200
  frames on a rig with no head track and checks the turn never passes the
  cap; with the `unGazeHead()` call removed that test fails (checked).
- **Direction.** The vector from the head's screen point to the target is
  turned into a world direction through `stage.worldFromScreen`, then into the
  character's MODEL frame through the model's world quaternion. So facing (the
  root yaw while travelling or pointing) and the float lean are handled: a
  target straight ahead of a side-on character projects to ~0 sideways and the
  eyes stay centred. The direction's length saturates at 1 once the target is
  0.75 body heights (`GAZE_FULL_AT_BODY_HEIGHTS`) from the head, and is
  proportionally smaller nearer. A diagonal target gives a diagonal slide
  (an elliptical limit, not a square one).
- **Return.** `clearGaze()` sets the target to zero; the same springs bring
  the eyes and head home (shots 10, 11). The e2e checks the eye offset is back
  under 1e-4 after 1.5 s; the unit test checks the head is back on its bind
  quaternion to 1e-6.
- **Reduced motion.** Eyes still slide; the head does not turn at all. No
  motion is added.

## The numbers, and why

Eye caps are fractions of the distance between the two eyes, so they scale
with any rig; on Hazbot that distance is 14.9 art units (eye radius 3.37).

| Constant | Value | Why |
|---|---|---|
| `EYE_MAX_SIDE` | 1.8 art units | Outer eye's edge goes from 10.8 to 12.6 laterally; the screen glass edge is at 13.1. Shots 04/06: the eye stays inside the navy frame. |
| `EYE_MAX_UP` | 0.7 | Eye top at 24.3 (svg y); brows bottom ~23.0. 0.7 keeps a gap (shot 08). |
| `EYE_MAX_DOWN` | 1.2 | "A little" down; the mouth sits between the eyes, not under them. |
| `EYE_LIFT` | 0.6 toward the viewer, at full slide | The face bulges toward its centre; an eye sliding inward would otherwise have its rim cut by the glass (the rim stands only 0.15 proud). The ortho camera looks straight down this axis, so it does not show. |
| `HEAD_MAX_YAW` | 15 deg | Middle of the asked-for 12-18 range; visible in shots 04/06 (ears, helmet brim) without reading as a turn of the body. |
| `HEAD_MAX_PITCH_UP` / `_DOWN` | 8 / 6 deg | Down is smaller: the helmet brim hides more of the face when the head pitches down. |
| `EYE_OMEGA` | 34 rad/s | Critically damped spring: 95% in ~0.14 s, a saccade-like lead with no overshoot. |
| `HEAD_OMEGA` | 11 rad/s | 95% in ~0.43 s; the head starts slowly (spring, not exponential) and trails the eyes. |

`springStep` is the exact closed-form step of a critically damped spring, so
it is stable at any `dt` (a backgrounded tab returning with a long frame).

## The shots (`docs/completion/gaze-shots/`)

Hazbot at 560 px, stage stepped by hand at 60 Hz, scheduled blinks pushed out
of the way; every crop is the same rectangle (centred between the eyes at
rest), so the shots compare directly.

- `00-rest` — the face at rest.
- `01-left-0.05s`, `02-left-0.10s`, `03-left-0.25s` — the eyes have mostly
  arrived by 0.10 s while the head has barely started; by 0.25 s the head
  is visibly turning.
- `04-left` — far left: both eyes slid left together, round and undistorted,
  inside the frame; the head yawed left (the ear on the viewer's right shows more of its side).
- `05-right-0.10s`, `06-right` — straight across to the far right.
- `07-right-mid-blink` — blink at its closed point, over the held right gaze:
  two flat lines at the slid positions.
- `08-up-left`, `09-down-right` — diagonal slides, with a small pitch.
- `10-clear-0.10s`, `11-rest-again` — `clearGaze()`: eyes home first, head
  after. (`11` differs from `00` only by the idle clip's own head sway, which
  keys the head.)

## Not verified

- Only the front view (facing 0) was shot. Gaze while side-on (during
  `pointAt` / `indicateAt`, facing ±0.38π) and while travelling is covered by
  the model-frame projection in code, not by a picture.
- The placeholder GLB (`packages/stage/public/placeholder.glb`) is exercised
  only by the existing stage e2e, which never calls `lookAt`.
- Under a real GPU (the shots use SwiftShader) nothing should differ, but it
  was not looked at.
