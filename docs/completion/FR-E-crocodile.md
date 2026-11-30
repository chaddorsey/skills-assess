# FR-E crocodile: the Fable character pass (family-ready, 2026-11-30)

Worktree branch `family-fr-croc`. Governing plan:
`docs/plans/2026-11-20-002-feat-hazbot-family-rig-plan.md`, "Family-ready pass".
Task list: `docs/HANDOFF-FAMILY-READY.md` section E. The weak points this answers:
`docs/completion/FABLE-REVISIT.md`, "F4 crocodile". Built on Fable 5.2.

Files changed: `assets/family/crocodile/spec.json`,
`assets/family/blender/clips_crocodile.py`, the build outputs under
`assets/family/crocodile/`, `packages/stage/src/crocodile-glb.test.ts`,
`packages/stage/src/card-clear.test.ts` (the crocodile case un-skipped, as the task
ordered). No library change (`lib.py`, `build_character.py`, `clips_shared.py`,
`skeleton.json` untouched). Hazbot's face and visor block are untouched (spec part 2
is the F4 part, unchanged). The tail bones are unchanged and rest on the centre line.

`docs/completion/FR-E-crocodile-gen.py` is the script that derived the new head,
snout, jaw and scute numbers (it rewrites `spec.json` from the F4 spec at commit
`f92e612`). `spec.json` stays the source of truth; the script is a record of where
the numbers come from (the rim's path, scutes placed on the skull surface, teeth
placed along the snout profile).

All shots are under `docs/completion/FR-shots/crocodile/`. In every
`*-before-after.png` the TOP row is before (F4, commit `f92e612`) and the BOTTOM
row is after.

## 1. Front silhouette, snout and card (E1, E2, C3)

Shots: `E1-front-back-before-after.png` (front, back, back three-quarter, stage-size
front), `E2-card-before-after.png`.

Measured cause of the card cover: the card's bottom edge is 30.8 au up (glass centre
40.75, half-height 9.95, `lib.HAZBOT_FACE`); the F4 snout topped out at 33.9 au.

What changed in `spec.json` (all on bone `head` unless said):

- **Snout base bar** (ellipsoid): centre `[9.6, 0, 27.65]`, r `[6.6, 20.6, 2.7]`. Top
  at 30.35 au, under the card. Half-width 20.6 (was 18.5) so it is still wider than
  the head, as `docs/design/family/crocodile/NOTES.md` requires.
- **Long snout**: one lathe (was two level ellipsoids), origin `[13, 0, 26.9]`, axis
  tilted 10 degrees DOWN (`[0.985, 0, -0.174]`), squash `[1, 0.26]`, with a waist
  and a bulb at the tip. Because it slopes down toward the viewer, the front view
  sees its light top surface, the nostrils and a fringe of teeth: a snout pointing
  at you, not a collar. Its highest point is 30.2 au.
- **Nostrils**: two domes on the tip bulb, about 26 au up. The smile's bottom is at
  35.2 au, so they are 9 au clear of it (F4: about 1 au).
- **Upper teeth**: five pairs along the snout edge plus two per bar end.
- **Lower jaw** (bone `jaw`): one lathe tilted 5 degrees down, narrower than the
  snout so the upper teeth hang outside it. The `jaw` bone moved with it: head
  `[4.0, 0, 23.6]`, tail `[8.0, 0, 23.1]` (was `[2.6, 0, 26.6]` / `[6.6, 0, 26.0]`).
- **Back**: the head's spine scutes are now a wide centre row (3) and two flanking
  rows (3 each), placed on the skull surface and RAKED UPWARD (squash `[1.0, 0.55]`).
  In F4 they pointed straight back and were thin, so from behind they were slivers
  or dots. One more on the nape. The two torso scutes and the four tail scutes are
  widened the same way (squash `[0.42, 1.0]` -> `[1.0, 0.6]`, 1.3x) and the torso
  pair raked up. Tail eggs 1-3 are 14% thicker.
- **Crest**: the four crest scutes are larger (R 2.6-2.7, h 3.9-4.2).

Result: `card-clear.test.ts` crocodile case un-skipped: 0 samples covered (was
14.1%).

Rejected, with reason:
- A brow slab over the visor's top band plus flat cheek pads (first attempt): read
  as a flat cap and ear-muffs, and made the head squarer.
- A curl baked into the tail mesh at rest: the bones must stay on the centre line
  (C-REST-5) and `eager-idle` curls them 120 degrees, so a pre-curled mesh would
  double-curl. The tail at rest stays straight back; the curl remains a pose.
- Lowering the snout without tilting it: the card clears, but the front still shows
  only the snout's end, i.e. the collar.

What remains: from straight behind the tail is still seen end-on (a stack of rings
with scutes). Only a pose can show its length (`eager-idle` curls it left;
`tail-thump` now swings it left). The snout covers more of the chest from the front
than in F4 (the chest lights at 20.6 au are behind the teeth); they show from any
turned view.

## 2. Box head (E3)

Shot: `E3-head-before-after.png`.

- **Skull** (part 1): centre `[-3, 0, 43.4]`, r `[15.2, 18.0, 17.4]`, n 2.3 (was n 3.0,
  a rounded box). A dome top.
- **Hood rim**: a green tube (r 2.5) round the visor block's front edge (a
  superellipse n 3.4, half-width 16.0, half-height 14.4, at 9.6 au front). It
  covers the broad blue band; a thin blue frame is left between it and the screen.
  Its inner edge is outside the card on every side (the card test would catch it).
- **Jowls**: an ellipsoid each side at `[8.6, +-17.2, 31.4]`, r `[4.6, 4.0, 6.2]`: the
  head widens toward the snout, so the silhouette is a bell (dome, sides, jowls,
  bar), not a box. They are kept FORWARD of 4 au on purpose: a first version
  reaching back to -2 au put the shared `thrust-sign` forearm 1.9 au inside the
  jowl (probe; F4 was -0.1). Now -0.2.
- **Nape**: an ellipsoid `[-3.4, 0, 31.7]`, r `[12.4, 15.4, 4.3]` closing the visor
  block's lower back corners (they showed blue from behind with the rounder skull).
  Its underside is at 27.4 au, level with the visor block's, for the same arm.
- The lamp and its collar keep their shape; they sit on the new skull top
  (front 4.6 au). The sign's `clear.top` rose from 1.87887 to 1.93479 GLB units and
  `pole_length` from 1.27705 to 1.33384 (computed by the build).

Rejected: thin green "temple" plates over the block's side between skull, rim and
jowl. The `thrust-sign` forearm passes exactly there (probe -2.2 au).

What remains: a small blue patch of the visor block's side still shows below the
skull in the pure side view (the space the sign arm needs). The head is a little
wider than in F4 (skull 18.0, rim 18.5, against 17.4 au half-width) and the bar is
lower and wider, right over the shoulders: see item 3.

## 3. Arm clips (FR-3)

Shots: `FR3-arm-clips-before-after.png`,
`E7-FR3-viewer-stage-size-slide-stand-point-region-positive.png` (rows 3-5: point,
indicate-region, react-positive in the clip viewer, stage size, yaw 35),
`E10-viewer-stage-size-front-idle-thump-clack-celebrate.png` (row 4: celebrate).

Measured with a probe (arm capsules against the posed head, jaw and torso vertices;
negative = the arm is inside): shared `point` -2.2 au, shared `indicate-region` -2.5,
shared `celebrate` -2.5, shared `react-positive` -2.4. In the last two both arms
disappear into the head. All four are replaced in `clips_crocodile.py` (same
seconds, loop flag and sidecar extras as the shared rows; channel `signature`, as
`eager-idle`, so they may key `jaw` and the tail):

- `point`: the left arm goes UNDER the bar (`POINT_ARM`), and the head tips up and
  away (`POINT_HEAD`: pitch -10, roll +8 degrees) to open the gap. Clearance +0.7 au at the tightest frame.
  Left hand tip at the held pose: (17.5, 14.4, 24.7) au against the shared clip's
  (20.8, 9.6, 28.3): 6.9 au apart, 10.4% of the 66 au body height.
- `indicate-region`: the same reach, the circle drawn wide to the OUTSIDE only (the
  inside is the jaw), the head following the hand; ends open-armed with both hands
  under the bar ends. Clearance never below +0.1 au. Left hand tip at the end
  (16.8, 14.1, 23.0) against the shared (19.4, 13.4, 28.2): 5.9 au, 8.9%.
- `celebrate`: the shared clip's two jumps and kick, with `CHEER` arms (elbows out
  and down, fists up beside the jowls, pumping), the jaw thrown open on each jump
  and clacked on landing, the tail wagging. Clearance +0.8 au or more.
- `react-positive`: the shared hop with `CHEER` arms, the jaw popping open at the
  top, the tail flicking up. Clearance +1.5 au.

Rejected: a V of raised arms for the crocodile. The arm is 17 au from shoulder to
fingertip and the head is 18.6 au to each side of a shoulder 9 au out: the hands
cannot get round it.

What remains, and is the owner's or the orchestrator's call:
- The pointing hand is lower than the shared clip's (chest height, under the snout)
  and from the character's right side the snout hides it. It reads from the front
  and from the left.
- `crocodile-glb.test.ts` asserted `shared.length >= 24`, which FR-3 makes false for
  any character that replaces more than one clip. Changed to
  `>= 25 - FAMILY_REPLACEABLE_CLIPS.length`; `OWN_CLIPS` lists the four new own clips.
- NOT replaceable under FR-3. The probe's tightest arm clearance per shared clip,
  au, new head (F4 head in brackets where measured): `react-concern` -2.1 (-2.5),
  `swap-hands` -2.1 (-2.2; the hands meet under the snout), `change-of-mind` -1.9
  (-1.4), `scramble-run` -1.5 (-0.8; a pumping fist brushes the bar end and its
  teeth for two frames), `react-surprise` -0.4 (+0.5), `thrust-sign` -0.2 (-0.1),
  `travel` +0.1 (+0.2), `go-home` +0.1 (-0.4), `look-at-neighbour` +0.2, `skid-stop`
  +0.5, `speak` +0.7, `look-hold` +0.8, `flip-sign` +1.0, `sign-hold`, `raise-sign`,
  `produce-sign` +1.2, `rest-sign` +1.7, `idle` +1.8, `settle-shuffle` +2.0. So
  `react-concern`, `change-of-mind` and `swap-hands` clipped before this pass and
  still do; `scramble-run` and `react-surprise` are slightly worse. Candidates if
  the owner widens FR-3 (`swap-hands` is a sign clip and cannot be replaced at all
  under C-OVR-3).
- The runtime's mirroring for a right-hand point (FR-4) is not in this branch; the
  own `point` keys `jaw` and `tail_1`, `tail_5` (pitch only, symmetric), which a
  mirror must leave alone or reflect.

## 4. `enter-slide` (E7)

Shots: `E7-enter-slide-before-after.png`, viewer rows 1-2 of
`E7-FR3-viewer-stage-size-slide-stand-point-region-positive.png` (side view, on the
ground line).

Finding: a head lifted LESS cannot work. The snout tip is 33 au in front of the
neck, so any forward pitch of the head buries it; F4's net 16 degrees already
pointed the snout into the ground, and with the lowered snout the jaw went through
it. So the slide is now a crocodile's: body flat (`SLIDE_PITCH` 68 -> 80 degrees,
`SLIDE_DROP` 3.3 -> 2.4 au, belly about 1 au up), head lifted all the way
(`SLIDE_HEAD` -52 -> -81 degrees) so the snout is LEVEL and leads with the chin
skimming about 2 au up, the tail streaming back off the top of the back to a
kicked-up tip (`_TAIL_WANT`; `SLIDE_TAIL_PITCH` is now derived from `SLIDE_PITCH`),
the feet fluttering (`SLIDE_KICK`), arms swept low and wide (`SLIDE_ARM`).

Seam: `prone-to-stand` is built from the same constants, including the new kick and
head roll at frame 0; the existing test (first key equals `enter-slide`'s first key)
passes. Travel: the loop is still 0.5 s and the sidecar `travel` is unchanged
(forward 1.6 per loop, window 0-1); the body does not step in this clip, so there is
no foot to skate.

What remains: the head is still the biggest thing in the picture (it is 60% of the
character). It now reads as a crocodile lying on its belly with its snout out, not a
head rolling along; the body shows as the belly under the head, the trailing legs
and the raised tail. The shoulders are inside the tipped-back head (probe -2 au);
the arms emerge from under it.

## 5. Own clips in motion (E10)

Shots: `E10-own-clips-before-after.png`,
`E10-viewer-stage-size-front-idle-thump-clack-celebrate.png` (clip viewer, stage
size, front; rows: eager-idle, tail-thump, jaw-clack, celebrate; 9 frames each).

- `eager-idle`: the head scan was a sine (a pendulum). Now a look HELD one way,
  a quick cross, held the other (`tanh(2.4 sin)`), the head cocked into the look,
  the torso following a little late. The single jaw clack is an eager double clack
  (t 0.50 and 0.60) with a bounce on the toes and the brows up. `CURL` starts 10
  degrees out at the root so the tail tip shows further out past the left leg.
- `tail-thump`: from the front nothing showed (the tail went up and down behind the
  body). Now the wind-up swings the tail out to the LEFT (`THUMP_YAW`, 98 degrees
  down the chain) while the body leans away and the head looks at it; held 0.34-0.40;
  slam 0.40-0.47; the body POPS off the ground with the arms flying out and the jaw
  clacking; landing squash; settled by 0.95.
- `jaw-clack`: a small dip first (anticipation), then two snaps of nearly equal size
  (32 and 28 degrees; was 30 and 20), each shut in one frame with a nod and a bounce.

What remains: these were judged from Blender frame strips and from seeked frames in
the clip viewer at stage size, not from real-time playback by a person.

## Tests

Run on the final GLB (1,159,032 bytes; F4 was 1,011,456; the test's limit is
1,300,000), in `packages/stage`:

- `npx tsc --noEmit`: exit 0.
- `npx vitest run`: 14 files, 240 passed, 0 skipped (the crocodile card case is
  un-skipped and passes: 0 samples covered). The chick's and rabbit's GLB tests
  pass in this worktree.
- `STAGE_PORT=5183 FAMILY_CHARACTERS=crocodile npx playwright test e2e/family.spec.ts`:
  first run 6 passed, 1 failed on a 180 s test timeout inside `page.screenshot`
  (SwiftShader, machine busy with other suites; its measurements had already
  printed: grip error 0, 0 board/visor hits). That test re-run alone
  (`-g "produce: grip point"`): passed. So 7 of 7 pass, one on a second run.
- `STAGE_PORT=5183 FAMILY_READY_CHARACTERS=crocodile npx playwright test e2e/family-ready.spec.ts`:
  3 passed.
- `STAGE_PORT=5183 npx playwright test e2e/lineup.spec.ts`: 1 passed.
  `docs/completion/F6-lineup.png` was restored with `git checkout --`; the line-up
  as this pass leaves it is `FR-shots/crocodile/lineup-after.png`.

No test or threshold was loosened. Two test edits, both stated above: the
crocodile card case un-skipped; `crocodile-glb.test.ts`'s floor of 24 shared clips
replaced by `25 - FAMILY_REPLACEABLE_CLIPS.length` (20), which is what FR-3 allows.
