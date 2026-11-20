# What the group behaviour needs from the rigs and the stage

Written 2026-11-20 by the group-behaviour design session. This is the hand-off
from `SCRAMBLE.md`, `SIGNS.md` and `SCENARIOS.md` to whoever rigs the five
characters (`../rig/`) and builds the stage (plan Unit 4, `packages/stage/`).
Everything here is a requirement or a number. Where a number depends on art not
yet drawn, it says so.

## 1. Scale on stage

- **Stage scale:** 1 design unit (the 200 × 300 view box in `../STYLE.md`) =
  **0.32 px** at 1280 × 800. A scale-1.0 character's design box is 64 × 96 px,
  and its head top (design y ≈ 30, ground 285) sits **82 px** above `G`.
- Each character's own scale factor (from its sheet) multiplies this.
  **Requirement:** with that factor applied, every character's `head_top` is no
  more than 82 px above `G`. The scale-1.0 character is therefore the tallest
  (not counting ears).
- Why 0.32: a confident side-held sign's top sits at `head_top` + 34 + 58 =
  **174 px above `G` = 0.2175 H**, which is inside the 0.22 H gang strip. A
  telescope (+74) reaches 214 px = 0.27 H, which is allowed for at most 1.5 s (`SCRAMBLE.md` § Stage
  geometry). A larger scale breaks the strip.

## 2. Locators each character must expose

These are named points in the rig, in the character's local space, and they move
with their bones.

| Locator | On | Used by |
|---|---|---|
| `foot` | all (ground contact, the centre between the feet) | slots, `walk-to`, ground mask |
| `head_top` | all. The top of the head shell, **excluding** ears, quills, eggshell cap and lamp. | stance heights (`SIGNS.md` § 1) |
| `face_centre` | all (centre of the visor screen) | gaze, `snap-attention`, screen-face glyph |
| `grip_R`, `grip_L` | all (centre of the closed mitten) | Sign pole attach, **one hand at a time**: the holding hand follows the hand rule in `SIGNS.md`. The free hand points. |
| `sign_socket_R`, `sign_socket_L` | all. Each is a child of its hand: the pole axis through that grip, with a **grip offset** parameter (where along the pole the mitten closes). | The pole attaches to one socket at a time. The board pivots on the pole axis for `flip-sign`. The grip offset carries the stance height without arm motion. |
| `tail_tip` | Crocodile | `tail-thump` contact, dust puff |
| `nose_tip` | Mole | `lean-in` (stops 10 px from its target) |
| `quills_root` | Hedgehog | half-flare scale pivot (1.10), `curl-up` |
| `eggshell_cap` | Chick | `react-surprise` hop of the cap |
| `ear_L`, `ear_R` roots | Rabbit | twitches, pinned-back pose |

**Hand layering.** For the mitten to close *around* the pole, each hand must be
split into `hand_*_back` (palm, drawn behind the pole) and `hand_*_front` (thumb
wrap, drawn in front of it). Both hands need the split, because either can hold.

**Telescoping forearm.** `arm_lower_L/R` needs an extension: an inner
`arm_lower_*_piston` part that slides out of the forearm along its axis, up to
+40 px on stage (about 125 design units at 0.32 px/unit). This is used only by
`telescope-thrust`. It is owner-approved as a rare comic flourish
(`../STYLE.md`). This adds a part to the
list in `../STYLE.md`. Flag it to the character artists.

## 3. Clips

Body clips never key the eye bones. Faces are a separate screen layer (plan
Unit 4 `rig-contract.ts`). "All" means one clip on the shared skeleton, playable
on every character. A named variant overrides that clip for one character.

### Entrance and exit

| Clip | Who | Duration | Loop | Notes |
|---|---|---|---|---|
| `enter-slide` | Crocodile | 0.70 s | no | Prone, snout first; the root translates on the stage path. Tail sways. |
| `skid-stop` | Crocodile | 0.25 s + 0.40 s tail whip | no | Dust puff at `foot`. Ends prone. |
| `prone-to-stand` | Crocodile | 0.20 s | no | |
| `enter-roll` | Hedgehog | variable (2 rotations nominal) | yes, while travelling | Ball form: the quills are a full sphere and the limbs are hidden |
| `ball-launched`, `ball-bounce` | Hedgehog | 0.35 s, 0.20 s | no | |
| `pop-open` | Hedgehog | 0.20 s half, hold, 0.15 s full | no | Must be able to **hold at half-open** |
| `enter-drop` + `egg-wobble` + `hatch` | Chick | 0.60 s + 0.40 s + 0.40 s | no | The egg is a prop with two halves. The top half becomes `eggshell_cap`; the bottom half is a loose prop that fades. |
| `enter-hop` | Rabbit | 0.40 s per hop | no | Apex height is a parameter (200 px, 120 px) |
| `hop-back` | Rabbit | 0.20 s | no | Short and backwards; the body faces front |
| `enter-popup` | Mole (and every character, for Variant B) | 0.12 s (Mole) / 0.25 s (others) | no | Rises from behind the ground mask with a 4 px overshoot |
| `dizzy` | all (used by Mole) | 0.45 s | no | Body sway ±6°; the face shows the `dizzy` state |
| `exit-slide`, `exit-roll`, `exit-hop`, `exit-dive`, `exit-drop-behind` | Crocodile, Hedgehog, Rabbit, Mole, Chick | 0.55 / 0.45 / 0.45 / 0.25 / 0.30 s | no | `SCRAMBLE.md` § E |
| `look-around` | Hedgehog | 0.40 s | no | The exit gag: left, right |
| `duck` | all | 0.20 s | no | Straight down behind the mask |
| `duck-watch` / `rise` | all | 0.25 s / 0.30 s | no | Translate down by 55% of height; the sign goes to rest |

### Group and idle

| Clip | Who | Duration | Loop | Notes |
|---|---|---|---|---|
| `jostle-push`, `jostle-recoil` | all | 0.20 s, 0.25 s | no | 14 px displacement on recoil |
| `freeze` | all | parameter (0.15 s) | hold | Holds the current pose exactly |
| `snap-attention` | all | 0.12 s | no | Head turns to front, 3% overshoot |
| `double-take` | all (used by Hedgehog) | 0.20 s | no | |
| `settle-shuffle` | all | ≤ 0.35 s | no | Up to 12 px of stepping |
| `eager-idle` | **per character**: `eager-idle-croc`, `-hedge`, `-chick`, `-rabbit`, `-mole` | — | yes | Specs in `SCRAMBLE.md` § B. Amplitude and frequency are parameters, because the post-reveal state runs at 50% / 50%. |
| `breath` | all | — | yes, **additive** | Torso scale 1.00 ↔ 1.03; frequency is a parameter (1.6 → 0.6 Hz) |
| `look-at-neighbour` (L/R) | all | 0.25 s in, hold, 0.25 s out | no | |
| `look-at-point` | all | 0.20 s | hold | Head aims at a screen target |
| `point-at` | all | 0.25 s in, hold ≥ 0.8 s | hold | Arm IK to a screen target; head and eyes follow |
| `walk-to`, `hop-to`, `shuffle-to`, `roll-to` | all / Chick and Rabbit / Crocodile / Hedgehog | by distance | yes, while travelling | Used for `close-ranks` and cross-over |
| `tail-thump` | Crocodile | 0.20 s | no | |
| `lean-in` | all (used by Mole) | 0.30 s | hold | Stops when `nose_tip` (or `face_centre`) is 10 px from the target |
| `curl-up` / `uncurl` | Hedgehog | 0.20 s / 0.30 s | hold between | |
| `react-confirm` | all | 0.30 s | no | One nod. The same size on every character. |
| `react-surprise` | all, with per-character accent (ears, quills, eggshell cap, tail, lamp) | 0.30 s | no | The same duration as `react-confirm` |

### Sign

| Clip | Duration | Notes |
|---|---|---|
| `produce-sign` | 0.30 s | One-handed, from behind the body on the holding side; the pole slides up through the mitten to the stance height. Arrives back side out. |
| `telescope-thrust` / `telescope-retract` | 0.18 s / 0.20 s | The forearm piston extends 40 px with a 6% overshoot. At most one per gang appearance. |
| `switch-hands` | 0.35 s | Passes the pole to the other hand when a re-pack crosses the middle gap |
| `raise-sign` / `rest-sign` | 0.25 s / 0.20 s | At rest: pole tip on the ground by the right foot, board edge-on (70°) |
| `stance-shift` | 0.25 s | Between confident (board bottom 34 px above `head_top`), leaning (14 px) and unsure (0 px, pole leaning out 10°) by changing the **grip offset** (`SIGNS.md` § 1). Sway and wobble are additive layers with amplitude and frequency parameters. |
| `flip-sign` | 0.30 s | A rotation of the **board** about `sign_socket`, not of the arm. The board face swaps at 90°. |
| `flip-swap` | 0.70 s | Flip, hold the back out for 0.40 s, flip. The stage swaps the board texture while it is edge-on. |
| `swap-board` | 0.45 s | Exchanges a 1-cell board for a full board or the reverse |

### Face (screen layer, not bone clips)

The visor needs these states: `eyes-front`, `eyes-track(target)`, `wide`,
`squint`, `dizzy`, `thinking` (eyes up-left), `blink`, and `glyph(id)` (any of
the 20 pictograms, `#070D28` on the screen, 70% of screen height, at most 1.5 s).

## 4. Props

| Prop | Spec |
|---|---|
| Board 1-cell / full | 58 × 58 / 136 × 58 px. The front is a texture made from the glyph set (`src/glyphs.py` is the reference drawing). The back is the holder's colour. Two faces, with content swappable while edge-on. |
| Pole | 6 px wide, 160 px long. It slides through the mitten (grip offset) and attaches at the holding hand's `sign_socket_*`. |
| Question post | 10 px pole, board top 150 px above `G`, at x 0.50 W; rises from behind the mask in 0.30 s |
| Egg (two halves), loose lower shell | Chick's entrance |
| Effects | dust puff, dirt puff, impact burst, speed lines, `!` emote, wobble arcs. Always drawn on top (§ 6). |

## 5. Slots and layout

| Layout | Positions (fractions of simulation-view width `W`) |
|---|---|
| Home | post 0.500; S1 Crocodile 0.585; S2 Chick 0.660; S3 Rabbit 0.735; S4 Mole 0.810; S5 Hedgehog 0.885 (pitch 0.075 W = 96 px). Holding hands: Crocodile and Chick screen-left; Rabbit, Mole and Hedgehog screen-right (`SIGNS.md` hand rule). |
| Cluster | 72 px pitch inside a cluster, 150 px gap between clusters. Clusters are centred on S3, and left-to-right order keeps the home order. Boards follow the stagger rule (`SIGNS.md` § 1): bottom ≥ the head top of the neighbour on the holding side + 4 px. |
| Lone dissenter | It stays at its home slot and steps 12 px toward the student (scale 1.03 to stand in for depth). The others cluster. |
| Zone stand | x = the projected screen x of the zone centre's ground point (camera via patch 0001's `window.hazbotCamera`), clamped to 0.46–0.94 W. If two characters claim the same x, they offset by ±40 px. |
| Duck-watch | The home layout, each body translated down by 55% of its height |

The stage needs a **slot manager** that answers "where is character C in layout
L" and animates re-packs with `walk-to` and the like at 0.40 s per re-pack.

## 6. Draw order (back to front)

1. Question post
2. Characters, in this fixed priority from the back: **Rabbit, Crocodile, Mole,
   Hedgehog, Chick**. The tallest is at the back and the smallest at the front,
   so nobody small is hidden. Inside each character: tail and back quills, then
   `hand_*_back`, then the pole, then body, head and ears, then `hand_*_front`,
   then the board. The board is above `head_top`, so it overlaps only ears, quills
   or eggshell cap, never the face.
3. **Active promotion.** A character performing a sign clip, a reaction or a
   cross-over draws in front of all other characters for the clip's duration
   plus 0.30 s. Only one character can be promoted at a time. If two act
   together, the later one wins.
4. Effects and emotes.
5. **Ground mask:** everything is clipped at `G`, and at any overflowing control
   rect in the bar (`$overflowHeight: 11px` in wildfire-model `bottom-bar.scss`).

## 7. Crowding: how many before the simulation stops being the main show

At 1280 × 800 with the chart panel closed, the simulation view above the bar is
1280 × 734 = 939,520 px².

| Item | Approx. opaque area |
|---|---|
| 5 bodies (≈ 60% fill of a 64 × 82 box each) | 15,700 px² |
| 5 one-cell boards | 16,800 px² |
| 5 poles (long, about 140 px visible) | 4,200 px² |
| Post (board and pole) | 4,300 px² |
| **Total** | **≈ 41,000 px² = 4.4% of the simulation view** |

**Budget.** The gang's opaque area is at most **6%** of the simulation view and
always inside the strip (x 0.46–0.94 W, at most 0.22 H above `G`). Two things
are exempt: the full scramble's transit (at most 1.05 s) and one telescope
flourish (at most 1.5 s).

**Maximum on screen.** `n_max = floor((0.47 · W_sim − 96) / 96)`. That gives
**5 at 1280 px** (W_sim = 1280), 4 below 1150 px and 3 below 950 px (for example
with the right panel open). A sixth character, such as Hazbot joining the gang,
does **not** fit at home pitch at 1280 wide. That is an owner decision
(`SCRAMBLE.md` § Open decisions). When `n_max` < 5, the scenario's lowest-priority
non-claims (`unknown` holders first) stay away. Full boards never appear more than
one at a time (`SIGNS.md` § 4).

The 6% figure is this design's judgment of "the simulation is still the main
show". It has not been measured with students. It can be checked by summing
alpha over the character canvas in a settled screenshot.

## 8. Stage behaviours (not clips)

- Multiple character instances (the plan already says "instances, not a singleton").
- **Variant selector** with per-session counters (`SCRAMBLE.md` § C), plus two
  config switches: `gang.enabled` and `gang.fullScramble`. The second exists so
  that "the scramble got old" is fixable without code.
- Entrance guards G1–G8, fed from the event spine (`src/log.ts`, engine
  snapshot): run state, last input time, pointer down, open coachmark or bubble,
  setup snapshots for the post's factor and for Scenario 3's trigger.
- Pointer proximity (80 px) per character, giving duck-watch within 0.15 s.
- `prefers-reduced-motion` path (`SCRAMBLE.md` § D): fades and crossfades only.
- Polite live region lines (`SCRAMBLE.md` § F).

## 9. Acceptance checks (no judgment needed)

1. Full scramble: every character is at its home slot x within ±2 px and in
   `eager-idle` at t = 3.40 s ± 1 frame; nothing is drawn after 3.40 s outside the strip.
2. Variant B settles at 0.65 s; reduced-motion settles at 0.57 s, and no
   character's root position changes between its first visible frame and settle.
3. With the gang settled, a click at any pixel the gang covers reaches the
   element beneath (`pointer-events: none`).
4. Starting a run while the gang is present: every character is in duck-watch
   within 0.25 s, and no pixel of any character is drawn below `G`.
5. Two consecutive sessions with identical inputs produce identical variant
   choices and identical frame positions at fixed times (timeline determinism, as
   in plan Unit 4).
6. Summed alpha of the character canvas in the settled frame is ≤ 6% of the
   simulation-view area at 1280 × 800.
