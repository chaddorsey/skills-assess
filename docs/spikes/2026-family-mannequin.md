# Spike — the family mannequin (Unit F1)

Written 2026-11-20 by the Unit F1 agent in the worktree
`/Users/chaddorsey/.hazbot-worktrees/family`, branch `family`. Governing plan:
`docs/plans/2026-11-20-002-feat-hazbot-family-rig-plan.md`, unit F1. This note
records, true or false with evidence, the three findings F1 asks for, plus two
that fell out of the work. Everything below was run or looked at unless it says
"inferred". Renders are Blender EEVEE previews; nothing here was seen on the
browser stage (that is Unit F2).

The mannequin is `assets/family/mannequin/mannequin.glb`, built by
`blender -b -P assets/family/blender/build_character.py -- mannequin --spike`
(Blender 5.1.2). Its skeleton is `assets/family/skeleton.json` exactly, plus
`tele_L/R`, `grip_L/R`, `mouth`, `screen_card`.

## 1. Hazbot's eleven clips replay on the mannequin without visible breakage — FALSE for two, TRUE for nine

Method: `lib.GlbClips` reads the animation data out of
`assets/hazbot/hazbot.glb` (read only; the file is never written) and poses the
mannequin's armature from it BY BONE NAME, the way three.js binds tracks. Three
frames of each clip (40 %, 75 %, last) were rendered to
`assets/family/mannequin/renders/hazbot-replay/` and looked at as
`renders/sheet-hazbot-replay.jpg`.

- Every track found its bone: `renders/hazbot-replay/replay.json` lists
  `targets_missing: []` for all eleven clips (the mannequin keeps `helmet` and
  `brow_*`, which Hazbot's clips key).
- `idle`, `travel`, `look-hold`, `speak`, `react-positive`, `react-concern`,
  `celebrate`, `go-home`, `blink`: poses read as Hazbot's — limbs attached, feet
  on the ground where they should be, no limb through the head or body in the
  frames looked at. TRUE.
- `point` and `indicate-region`: **the left hand comes off the arm.** Both clips
  translate `hand_L` along the forearm (Hazbot's telescoping wrist, up to 5.4
  and 3.6 art units). On Hazbot a rod bound to the hand bridges the gap. The
  family rig deliberately has no such rod (finding 4), so the mitten floats
  beyond the forearm with nothing between: visible in
  `hazbot-replay/indicate-region-17.png` and `point-24.png`. FALSE.

Consequence: none for the family, which plays its own `point` and
`indicate-region` (no hand slide). It only means Hazbot's GLB clips cannot be
lifted onto a family character unedited. The general claim under test — a clip
authored on Hazbot's skeleton drives a family rig bone for bone — holds.

## 2. The telescope tubes are invisible at rest — TRUE

Method: the four rest views (front az 0, side az −90, back az 180,
three-quarter az −35 el 12; 720 × 720) were rendered twice, once from the normal
build and once with `--without-telescope`, which omits the tubes
(`--rest-renders DIR`), and compared pixel by pixel with PIL.

| view | max per-channel difference | differing pixels |
|---|---|---|
| front | 0 | 0 |
| side | 0 | 0 |
| back | 0 | 0 |
| three-quarter | 0 | 0 |

The tube is a capsule of radius 1.2 au (1.75 with its outline hull) bound to
`tele_*`, lying from 5.2 to 0.9 au above the wrist inside a forearm of radius
1.8. A character with a thinner forearm must shrink `telescope.tube_r` and
repeat this comparison.

Extended: `renders/mannequin-thrust-sign-front.png` shows the pale tube drawn
out of the forearm with the hand on its end. The stroke is short — 5.1 au,
0.1545 GLB units — and reads as a small extension, not the long one of
`docs/design/family/rabbit/pose-holding-sign.png`.

## 3. The card hides and shows — TRUE in Blender and in the file; not seen on the stage

- In the file: node `screen_card` has rest scale `[0, 0, 0]` (the test asserts
  it), so the card's vertices collapse to a point and nothing is drawn. Loaded
  with three.js 0.185 `GLTFLoader.parseAsync` in Node, `screen_card.scale` reads
  `[0, 0, 0]` and loading logged no warning or error.
- Hidden: `renders/mannequin-card-hidden.png` — Hazbot's face, no trace of the
  card.
- Shown (pose scale 1 on `screen_card`, 0 on `eye_L`, `eye_R`, `brow_L`,
  `brow_R`, `mouth` — what F2's `showCard` is to do):
  `renders/mannequin-card-shown.png` and `-three-quarter.png` — a test grid
  fills the glass edge to edge, the eyes, brows and mouth are gone, and the
  grid's letters read the right way round and upright ("B1 B2" over "A1 A2").
- A first build had the card's U axis mirrored (the letters read backwards);
  the render caught it and `card_uv` in `lib.py` was corrected.

Not verified: a runtime `CanvasTexture` on the card in a browser; whether
`blink` (which keys eye SCALE) un-hides the eyes while the card shows — it will
unless F2 stops blinking during `showCard`.

## 4. A rod bound to the hand cannot coexist with a sign hold — found, not asked for

The first build copied Hazbot's telescope rod (bound to `hand_*`) and added the
family's tube on `tele_*`. In `thrust-sign` the rod stuck out sideways from the
fist: the sign is held with the wrist bent (the pole is the grip socket's +Y,
ACROSS the hand, so an upright pole needs a level hand), and a rod rigid with
the hand swings out of the forearm as soon as the wrist bends more than about
3°. Seen in the first `mannequin-thrust-sign-front.png` (since overwritten).

Resolution, following Amendment F0-a literally ("`thrust-sign` translates
`hand_*` along the forearm by the same amount it extends the telescope tube on
`tele_*`"): the family has ONE telescope stage, the tube on `tele_*`, which is
a sibling of the hand and so keeps the forearm's orientation whatever the wrist
does. Cost: the stroke is 5.1 au (the rig spec's stage two, 0.24 P), not the
0.52 P of stages one and two together, and the family's `point` does not
telescope. Rejected: a second bone pair for a second stage (more bones for a
rare flourish; the plan does not ask for it); keeping the wrist straight in the
hold (then the pole is level, or the forearm is, and "thrust high" is
impossible).

## 5. Shared clips are byte-identical across different characters — TRUE on a probe

A throwaway spec (`id: probe`, scale 0.62, a bigger head, three add-on bones
`tail_1`, `ear_L_1`, `ear_R_1` with geometry; built to a scratch folder with
`--spec` and `--out`, not committed) gave a 477,048-byte GLB with 30 joints.
All 25 shared clips had the same sha256 digest as the mannequin's (compare the
`digest` fields of the two `manifest.json` files). The digest covers, per clip,
every channel's node name, path, interpolation and the raw bytes of its key
times and values. So add-on bones, a different mesh and a different scale do
not disturb the shared clips' bytes.
