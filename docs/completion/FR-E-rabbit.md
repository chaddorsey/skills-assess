# FR-E rabbit: appeal and readability pass (family-ready, section E)

Written 2026-11-30 on branch `family-fr-rabbit`. Governing plan:
`docs/plans/2026-11-20-002-feat-hazbot-family-rig-plan.md`, "Family-ready pass".
Task list: `docs/HANDOFF-FAMILY-READY.md` section E. Starting point:
`docs/completion/F5.md` and the F5 section of `docs/completion/FABLE-REVISIT.md`.

Files changed: `assets/family/rabbit/spec.json`,
`assets/family/blender/clips_rabbit.py`, the build outputs under
`assets/family/rabbit/`, `packages/stage/src/rabbit-glb.test.ts`, and the shots
in `docs/completion/FR-shots/rabbit/`. No library, runtime or other-character
file was touched. Units below: au (1 au = 2/66 GLB units), points as
[front, left, up].

**Read this first if you wire the runtime: section "For the orchestrator".**
`manifest.json` `sign.clear.pole_length` is now right only while the ears hold
`ears-sweep`; until `FamilyCharacter` does that, the board overlaps the upright
ears wherever the board is wider than one cell.

## What changed, item by item

### 1. Head (E3) — `spec.json`, first part and the head furniture

| | before | after |
|---|---|---|
| skull ellipsoid centre | [-3.5, 0, 42.6] | [-3.0, 0, 42.0] |
| skull half-sizes [front, left, up] | [14.5, 18.5, 17.0] | [14.0, 20.6, 18.2] |
| skull exponent `n` (2 = ellipsoid, 4 = box) | 3.2 | 2.9 |
| lilac showing beside / above / below the visor block (front view) | 2.5 / 3.2 / 1.7 | 4.6 / 3.8 / 3.5 |
| dark band at the bottom of the skull, up to | 33.5 | 27.6 |
| cheek pods: lateral, radius | 18.3, 4.2 | 20.4, 4.6 |

The visor block (second part, r [13.0, 16.0, 14.55], n 4) and the face are
untouched. The back grille moved 1.2 forward with the skull's back; the ear
mounts, lamp and bolts moved up 0.6 with the skull's top.
Shot: `FR-shots/rabbit/E3-head-before-after.png`.

Rejected: a lower exponent still (2.6). The skull's corners then come within
1 au of the visor block's corners and the frame pinches there.
Rejected: a taller skull (up 19.4). It read as an egg; the sheet's head is
wider than tall.

### 2. Ears, legs and feet (E4) — `spec.json`

- **Ears.** Width 8.2 -> 10.4 (every ear lathe radius x 1.27), half-thickness
  +0.3, ear centre lines 9.3 -> 11.0 from the centre (bones `ear_*` and every
  ear part), mounts widened to match (half-size [3.6, 6.2, 2.0]). Length is
  unchanged (13.5 + 12.5 bone, 12.9 tip). Width over height is now 0.385; the
  sheet's is about 0.36; it was 0.30.
- **Legs.** Still on the shared bones (owner ruling). The mesh's knee is now
  4.3 forward and 1.7 outward of the hip joint (was 2.3 and 0.4) and the ankle 1.2
  behind it, so the Z-fold shows from the front and the side. Thigh r 3.3 -> 2.7
  (was 3.1 -> 2.4).
- **Feet.** Heel to toe 17.6 (was 14.4), toe pad 7.0 wide (was 5.8). The two
  toe lines are tubes that follow the toe's curve, so they read as lines from
  the front; they were short straight capsules, half buried.

Shot: `FR-shots/rabbit/E4-ears-legs-feet-before-after.png`.
Model bounds: width 1.2333 -> 1.3606 units, top 2.65303 -> 2.67121; GLB
892,976 bytes (was 863,000; limit 1,300,000).

### 3. Ears out of the board's way (E8, E6) — `clips_rabbit.py`, `spec.json` `sign`

- **`ears-sweep`** (0.458 s, addon, held, `sign_hand: "R"`): both ears lean to
  the character's LEFT, away from a sign in the right (default) hand. The near
  ear (right) goes first: root 50 deg, tip 17 deg more. The far ear follows
  0.06 s later: root 43 deg, tip 26 deg more. Each tip trails its root and
  overshoots. Parameters `SWEEP_NEAR`, `SWEEP_FAR`, function `_ears_sweep`.
- **`ears-sweep-left`** (same length, `sign_hand: "L"`): the mirror image, for
  a sign in the left hand. Added so the runtime needs no mirroring of add-on
  clips; the test checks the two are mirror images.
- **`sign.clear_margin` 7.0 -> -20.15.** The builder measures the margin from
  the mesh's highest point at rest (the upright ear tips, 88.15 au), so the
  number is negative: it puts the board's bottom edge 68.0 au up in
  `sign-hold`, 3.7 au above the lamp on the head top. `pole_length`
  2.27186 -> 1.44615 units (75 -> 47.7 au). `tilt_deg` stays 13. The spec's
  `sign.note` says the same.
- Measured on the stage (test page `family.html`, ears set to the last frame
  of the clip by hand): a 1x1 board's rectangle is 40 px square, its bottom
  41 px above the visor's top; a 3x1 board clears the visor too; in
  `rest-sign` the bottom is 27 px above the visor's top.
  Shots: `FR-shots/rabbit/E8-sign-before-after.png` (Blender, stand-in board),
  `FR-shots/rabbit/E8-sign-on-stage-after.png` (the runtime's board: ears up,
  swept 1x1, swept 3x1, swept in rest-sign, left hand).
- **`eager-idle` ear ticks.** The testing ear's root now swings 26 deg out and
  12 deg forward, the tip 16 deg more (was 13 and 9, on a slow sine). It does
  it twice (`twice()`: snap, half return, snap, hold, release) while the other
  ear stands straight with its tip cocked in 12 deg. Left ear over t 0.10-0.46,
  right over 0.58-0.94. Shots: `FR-shots/rabbit/E8-eager-idle-ears-before-after.png`,
  `E10-viewer-stage-size-idle.png`.
- **Optional states, both built** (addon, held, 0.5 s): `ears-think` (right
  ear up, left tipped forward with its top half folded across) and
  `ears-compare` (right ear folded short, left stretched 10% tall: the two
  bars of the sheet's "compare" pictogram, short on the viewer's left).
  Shot: rows 4 and 5 of `FR-shots/rabbit/E10-viewer-stage-size-ear-clips.png`.

Known and accepted: a 3x1 board's inner end covers about 3 au of the near
ear's root (the board is 8 au in front of the ears, so it hides a sliver; it
does not pass through). In `rest-sign` a board 2 or 3 cells wide sits 1.3 au
lower than the ear mounts' tops, again in front of them.

Rejected: a board above the whole swept pose. The far ear's knuckle tops out
near 74 au however flat the sweep, and flatter than 55 deg reads as the
"deflated" fold, not a sweep.
Rejected: pinning both ears straight back (symmetric, no mirror clip needed).
It reads as fear, and the sheet sweeps sideways.

### 4. `enter-hop` crouch (E9) — `_enter_hop`, `legs_air`, `LEG_AIR`, `LEG_REACH`, `CROUCH`

- The torso does the pitching (18 deg forward in the crouch, 9 forward on the
  way up, 9 back on the way down) and the head counter-turns by 0.93 of it, so
  the face stays within about 6 deg of level all the way round. Before, torso
  16 deg plus head 4 deg put the face at 20 deg toward the ground in the crouch.
- Crouch depth 2.4 -> 2.9 au; the legs trail on the way up and swing forward
  (`LEG_REACH`) for the landing; ears stream back further and whip forward on
  the landing with the tip a beat behind the root.
- New rule in `legs_air(room=...)`: the foot points down only as far as the
  height under the ankle allows. Before, the long foot swung through the
  ground on take-off.
- Sidecar `travel` unchanged: `enter-hop` forward 1.7267, window [0.12, 0.74];
  `hop-back` forward -0.6167, window [0.24, 0.56]. Lowest mesh point per frame
  (rest value -0.55 au, the outline): `enter-hop` is off the ground on frames
  2-8 of 12 (t 0.17-0.67), `hop-back` on frames 6-12 of 22 (t 0.27-0.55), both
  inside their windows; the lowest value on any grounded frame is -0.7.
- `hop-back`: ears flatten 40 deg in the hop (was 25), flop forward on the
  landing, and the two perks are larger (tip in 18 deg, 9% stretch).

Shots: `FR-shots/rabbit/E9-enter-hop-before-after.png`,
`E9-hop-back-before-after.png`, `E10-viewer-stage-size-hop-s.png`,
`E10-viewer-stage-size-hopback.png`.

### 5. Arm clips (FR-3) — `_celebrate`, `_react_positive`, `_jump`, `_cheer_ears`, `ARM_WIDE`, `ARM_PUMP`, `EAR_V`

The rabbit now replaces `celebrate` (1.583 s, as the shared clip) and
`react-positive` (1.0 s), channel `signature`, not looping, rest at both ends.
`manifest.json` `replaces_shared` is `["react-positive", "celebrate", "eager-idle"]`.

- Arms are flung wide instead of up: the fist's centre sits 24 au out and
  29 au up, outside and below the cheek pod (the head is 20.6 au half-wide
  there). In the shared clips both fists are inside the skull.
- The ears carry the cheer: a wide V (root 27 deg out) in `celebrate`,
  trailing in the air and flopping on each landing; bolt upright with tips in
  for `react-positive`, left before right.
- Same beats: `celebrate` is two jumps, the second higher (6.6 and 9.0 au; the
  shared clip's are 2.6 and 3.4) with a heel click; `react-positive` is one hop
  (5.2 au).

Shots: `FR-shots/rabbit/FR3-celebrate-react-positive-before-after.png`,
`E10-viewer-stage-size-celebrate.png`, `E10-viewer-stage-size-reactpos.png`.

`point` and `indicate-region` are NOT replaced: the shared ones were not
reported as a problem for the rabbit and were not reviewed in this pass.

### 6. Own clips in motion (E10)

Every own clip was stepped through in the clip viewer at stage size and
captured as frame strips (`FR-shots/rabbit/E10-viewer-stage-size-*.png`; the
ear-clip strip rows are perk, pinned, fold, think, compare, sweep). Changes
that came out of watching them: the foot-through-the-ground fix (item 4), the
landing over-sink in `enter-hop` cut from 18% to 6%, and `ears-perk` made
larger (tip in 15 deg, was 11; a stretch that peaks at 12% and settles at 5%).
The ear-clip strip was captured before that last change, so its first row
shows the smaller perk. `ears-pinned` and `ears-fold` were left as they were.

## For the orchestrator: when `ears-sweep` plays and releases

1. **Which clip.** Sign in the right hand: `ears-sweep`. In the left:
   `ears-sweep-left`. The sidecar gives this as `clips[name].sign_hand`.
2. **Start.** At the same moment `produce-sign` starts. Play it once, forward,
   and hold the last frame (`held: true`). The near ear is 90% clear 0.15 s
   in; `produce-sign` brings the board up at about 0.26 s.
3. **Hold.** For as long as a sign exists, in every sign state: hold, rest,
   raising, resting, flipping, thrusting.
4. **Priority.** While it holds, its four ear tracks must win over every other
   source of ear motion: the ear tracks inside the `signature` clips
   (`eager-idle`, `enter-hop`, `hop-back`, `celebrate`, `react-positive`) and
   the other `ears-*` clips. Otherwise an ear swings back under the board.
5. **Hand change.** In `swap-hands`, at the sidecar's `contact` point
   (0.5 of the clip), cross-fade from one sweep clip's end pose to the
   other's over about 0.25 s.
6. **Release.** When the sign is stowed or disposed: play the clip in reverse
   from its end (0.458 s), or fade its weight out over 0.3 s. Start as the
   stow starts.
7. **Reduced motion.** Set the end pose at once; do not animate.

`sign.clear.margin` is now negative (-0.61061 units). Nothing in
`packages/stage/src` reads `margin` today; `pole_length` and `tilt_deg` are
what `SignProp` uses.

## The test file

`packages/stage/src/rabbit-glb.test.ts` changes, all following from the items
above:

- `OWN_CLIPS` lists the six new clips; the ear-clip check covers all seven
  `ears-*` clips; the body-clip check includes `celebrate` and `react-positive`.
- "replaces no shared clip but eager-idle" became "replaces only eager-idle,
  celebrate and react-positive".
- The shared-clip floor follows the orchestrator's reading of FR-3: the 20
  clips outside `FAMILY_REPLACEABLE_CLIPS` are always shared, and the
  comparison with the chick leaves out what either character replaces.
- **One assertion was replaced, not extended.** "puts the sign board above the
  ear tips in sign-hold, rest-sign and the thrust peak" contradicted item 3,
  which lowers the board below the upright ear tips on purpose. It now checks
  that the board's bottom edge is above the screen's top edge in all three
  poses, is 68 au up in `sign-hold`, and is below the rest ear tips; and a new
  test checks the two sweep clips are held add-on clips and mirror images.

## What remains

- **The runtime does not hold the sweep yet.** Until it does, on the stage the
  rabbit's ears stand upright beside a 1x1 board (no overlap: the board is
  wholly outside the ears) and behind the inner third of a 3x1 board.
- **The build's own sign previews** (`renders/rabbit-sign-hold-*.png`,
  `rabbit-rest-sign-front.png`, `rabbit-thrust-sign-*.png`,
  `rabbit-swap-hands-contact.png`) show the low board with UPRIGHT ears,
  because `build_character.py` cannot layer an ear clip over a sign pose and
  was out of scope. `renders/sheet-sign.jpg` was remade by hand with the ears
  swept (its last two tiles are the build's thrust and swap pictures).
- `renders/sheet-rest.jpg`, `sheet-own-clips-1.jpg`, `sheet-own-clips-2.jpg`,
  `stage-size-beside-hazbot.png` and `-x4.png` were remade from the new
  renders. `renders/stage-size-beside-hazbot-tall.png` was NOT remade (its
  recipe is not recorded) and still shows the old model.
- **Unexplained, in the viewer only.** In two capture sessions, stepping
  `enter-hop` at yaw 0 and then again at yaw 60 turned the model dark from
  about t = 0.27 s, and the next clip's first frames showed a dark patch on
  the visor. A fresh session stepping the same clip at yaw 60 was clean, and
  rest views at yaw 60, 120 and 180 were clean. Not reproduced on the family
  test page. The cause was not found; it may be state in the viewer page.
- The `celebrate` heel click reads as a leg flick from three-quarter; it was
  judged good enough at stage size and not iterated.
- `point` and `indicate-region` with the wider head were not reviewed.

## Tests

Run in `packages/stage` on the committed GLB (STAGE_PORT 5184):

| Suite | Result |
|---|---|
| `npx tsc --noEmit` | exit 0 |
| `npx vitest run` | 242 passed, 1 skipped (the crocodile card check), 14 files; includes the rabbit's two-builds-identical-bytes check |
| `FAMILY_CHARACTERS=rabbit npx playwright test e2e/family.spec.ts` | 7 passed |
| `FAMILY_READY_CHARACTERS=rabbit npx playwright test e2e/family-ready.spec.ts` | 3 passed |
| `npx playwright test e2e/lineup.spec.ts` | 1 passed |

`e2e/viewer.spec.ts` was not run. `docs/completion/F6-lineup.png` was restored
after the line-up run. The chick's and crocodile's `*-glb` tests passed in
this worktree; none went red on a shared-clip floor here.
