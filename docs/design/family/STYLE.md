# Hazbot family — shared style and body plan

Written 2026-11-20. Binding for every character sheet in this folder, so that
characters drawn separately come out as one family and fit one skeleton.

## What the family is (owner decisions, 2026-11-20)

Animal-shaped ROBOTS of Hazbot's make — not animals drawn in Hazbot's style.
Five to start: crocodile, hedgehog, chick, rabbit, mole. (The owner named the
first three and asked for two more; rabbit and mole were chosen by the designer
for contrasting silhouettes and entrances and are open to replacement.)

They mostly appear as a GROUP: they "scramble onto the screen as a gang and
settle in almost as if breathlessly eager to offer their ideas", then hold up
signs or otherwise wordlessly show a hypothesis or point of view. They never
speak. None of them is "the one who is wrong"; they differ in temperament. They
must be endearing.

| Character | Size in the line-up | Temperament | Signature entrance |
|---|---|---|---|
| Crocodile | long and low, widest | patient; watches before committing; bets on slow factors | slides in low and fast, tail whipping, skids to a stop |
| Hedgehog | small and round | careful; commits late; curls up when contradicted, uncurls to look again | rolls in as a ball, bounces, pops open |
| Chick | smallest, nearly all head | first to guess, loudest, changes its mind fastest | drops from above in its eggshell, pops out |
| Rabbit | tallest (ears) | restless; tests everything twice; can't stand still | bounds in with two big hops, overshoots, hops back |
| Mole | squat and heavy | digs for the hidden cause; near-sighted, leans in close to look | pops up through the bottom edge in a puff of dirt |

## Design language, taken from the real Hazbot art

Reference: `reference/hazbot-back.svg`, `hazbot-eyes.svg`, `hazbot-blinks.svg`
(Concord's art, a 48×48 head-and-shoulders bust) and `reference/hazbot-rendered.png`.
First family sketch: `2026-11-20-concept-sheet-01.svg/.png` (busts only; the
crocodile there reads as a frog and must be fixed).

1. **Screen face.** A rounded-rectangle visor: frame `#2BB3EF` with a lower shadow
   band `#007EC4`; screen `#96F1FF` with a thin darker band `#3ACDDD` along its
   top edge. On the screen: two large black dot eyes each with one white
   highlight up-left, two short brow strokes, a small mouth. Expression lives
   ONLY on the screen. The screen can also show a pictogram instead of a face.
2. **One heavy outline**, colour `#070D28`, constant weight, round joins, around
   every shape. No thin lines, no sketchy lines.
3. **Three flat tones per colour** — light band, base, shadow band. No gradients,
   no textures, no drop shadows. Hazbot's red is `#FFABAB` / `#FF0000` / `#AD0000`.
4. **Chunky, rounded, symmetric** forms. Head much larger than body.
5. **One signature piece on the head** that says who it is (Hazbot: firefighter
   helmet with a white lamp, `#D6E8E8` shaded). Every family member carries the
   same white lamp somewhere on its head.
6. **Chest lights**: one green `#00EF00`, one yellow `#EDE600`, either side of a
   pale chest plate.

Palettes (light / base / shadow). Blue is reserved for the visor; red for Hazbot.
- Crocodile `#B6F2A0` `#2FBF4A` `#14803A`; belly plate `#FFF3A6`; teeth white.
- Hedgehog shell `#FFD9A8` `#F39A3C` `#B5601A`; quills `#7A4A22`, tips `#F3C58C`.
- Chick `#FFF6A8` `#FFD92E` `#E0A800`; beak and feet `#FF8A1E`; eggshell white, shade `#D6E8E8`.
- Rabbit `#E3D4FF` `#A77BF3` `#6B3FC2`; inner ear and nose `#FF8FB3`; tail white.
- Mole `#C9CFDA` `#7C879B` `#474F63`; nose and claws `#FF8FB3`; hard-hat-style lamp mount.

## Shared body plan — one skeleton for all five

All characters stand upright on two legs, robot-toy proportions, so one set of
animation clips plays on every one. Draw each VIEW in a 200 × 300 box, ground
line at y = 285, character centred on x = 100. Outline weight 5 in these units.

| Part | Front-view guide (deviate in silhouette, not in joint position) |
|---|---|
| Head | centre (100, 95); about 150 wide × 130 tall before add-ons |
| Neck pivot | (100, 160) |
| Torso | y 160 → 235, about 90 wide, barrel-shaped; chest plate and lights on it |
| Shoulder pivots | (58, 174) and (142, 174) |
| Arms | upper arm 30 long, forearm 30 long, mitten hand radius ~13; elbow and wrist are pivots |
| Hip pivots | (82, 235) and (118, 235) |
| Legs | thigh 22, shin 20, short; foot ~34 long × 16 tall on the ground line |
| Tail root (if any) | (100, 228) at the back |

Characters differ in overall scale (the whole plan may be scaled uniformly per
character, with the ground line fixed) and in add-ons, not in where joints sit
relative to each other. State your character's scale factor in its notes.

Species-defining parts are ADD-ONS on top of this plan: snout, tail, quills,
wings, ears, eggshell, claws. Each add-on must be its own group so it can get
its own bones later.

## Every sheet must be built from separable parts

Each view is an SVG `<g>` whose children are named groups, one per rigid part,
drawn complete (not cut off where another part overlaps it), so the art can be
puppeted in 2D and used as the orthographic reference for a 3D build:
`head`, `face` (visor + screen + eyes/brows/mouth), `lamp`, `torso`,
`arm_upper_L/R`, `arm_lower_L/R`, `hand_L/R`, `leg_upper_L/R`, `leg_lower_L/R`,
`foot_L/R`, plus add-ons (`tail_1..n`, `quills_*`, `wing_L/R`, `snout`, `jaw`,
`ear_L/R`, `eggshell`, `claws_L/R`). Left/right are the CHARACTER's left/right.

Hands must be able to hold a sign pole: a mitten that can close around a stick.

## Working rules for anyone drawing here

- Write only inside your own subfolder of `docs/design/family/`. Another session
  is building code elsewhere in this repository: touch no other path, and run no
  git commands.
- No network access is needed or allowed.
- Render with `rsvg-convert file.svg -o file.png` and LOOK at the PNG (Read tool)
  before calling anything done. Iterate until it is right. A sheet nobody looked
  at is not finished.
- Judge by: does it read instantly as that animal in silhouette alone; does it
  look like it came from the same factory as Hazbot; is it endearing.

## Owner decisions after the first round of sheets (2026-11-20)

- **Signs are held one-handed, to the side.** The pole may be long. A two-handed
  overhead hold is impossible on this body plan (four characters measured it
  independently: arm reach is about half of what the head size needs), and the
  first-round sign poses that layer the pole behind the head are withdrawn. The
  free hand stays free to point or gesture; the sign must never cover the screen
  face.
- **Telescoping forearm as an occasional flourish.** A robot forearm that extends
  to thrust the sign high is allowed as a rare comic beat (the "breathlessly
  eager" moment), not as the standard hold.
- **One piece of species hardware below the visor.** Each character carries one
  physical feature under the screen that names the animal — crocodile jaw, rabbit
  nose light and teeth, mole snout, chick beak — and the hedgehog gets a short
  pointed snout. The screen remains the only place expression lives.
- **Method that worked best:** project one small 3D skeleton to the four view
  angles so the views agree by construction (see `rabbit/build.py`).

## Further owner decisions (2026-11-20, later)

- **The scramble is one of several entrances**, not the entrance. Others are to
  be designed.
- **Ageless appeal.** Characters and animation must not read as made for young
  children; the audience includes middle-schoolers and older. Charm through
  timing, personality and craft, not cuteness for its own sake.
- **Hazbot owns the left** of the screen; the family keeps to the right.
- **Answers go on the signs, and they may be lengthy** — bigger boards than the
  first-round examples (larger than the crocodile's). The 58 px one-pictogram
  board and the "question post + short answer" split form are therefore not the
  only forms; the sign system must be reworked for longer answers, which also
  reopens spacing and how many signs fit at once.
- **Work is paused here to conserve usage.** Nothing new is to be started until
  the owner says so.

### State at the pause (2026-11-20)

- Crocodile, rabbit, mole: two rounds done. Chick: one round done (sign pose
  already uses the side hold). Group choreography and sign system: two rounds
  done, but the sign system predates the "lengthy answers" decision above.
- **Hedgehog: second round was STOPPED just after it began**, to conserve usage.
  Its first-round sheets are in `hedgehog/round1/`; files in `hedgehog/` may be
  first-round or partly rewritten. The second-round brief (short pointed snout,
  rounder ball-like body, 12–16 large quill plates swept back rather than
  radiating, one-handed side sign hold, projected-skeleton method) has not been
  carried out.
- Family rig spec: `rig/FAMILY-RIG.md` written; the contract and open-questions
  files were still being written at the pause.
- Not started: other entrances besides the scramble; longer-answer signs; a
  large, properly drawn telescoping forearm (the rabbit's is the model); a family
  line-up at true relative scale.

## Owner decisions at the pause (2026-11-20, last)

- The body may react beyond the screen face (tuft, ears, quills, lamp). Item 1
  above, "Expression lives ONLY on the screen", is relaxed to: the FACE is only
  on the screen.
- The family adopts Hazbot's lit look as built, not a separate flat shader.
- Hazbot is rebuilt onto the family skeleton if that causes no noticeable visual
  change; details and the required before/after check are in `README.md`.
- See `README.md` for the index, state of every piece, and what is open.
- Hazbot's face does not change. Where Hazbot and the family differ, the family
  is changed to cohere with Hazbot.
- The rabbit's legs may read as long only in motion; the shared skeleton is kept.
- The mole is replaced by a baby elephant (not yet drawn); the scramble and the
  other group documents must be reworked for it. Brief in `README.md`. Wherever
  this file says "mole", read "elephant, to be designed".
