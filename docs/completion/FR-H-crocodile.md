# FR-H crocodile: the three squabble clips for the huddle (FR-16, 2026-11-30)

Worktree branch `family-fr-h-crocodile`. Governing plan:
`docs/plans/2026-11-20-002-feat-hazbot-family-rig-plan.md`, decision **FR-16**
(the silent huddle before the signs), with FR-13 (no screen mouth: the jaw is
the mouth). Earlier crocodile passes: `docs/completion/FR-E-crocodile.md` (head,
arm clips) and `docs/completion/FR-E2-crocodile.md` (the jaw as the mouth).
Built on Fable 5.2.

Files changed:

- `assets/family/blender/clips_crocodile.py`: section "the huddle (FR-16)":
  pose functions `_squabble_talk`, `_squabble_listen`, `_squabble_interject`,
  helpers `pulse`, `snap`, `mix3`, `arm_layers`, the arm poses and timing
  tables named below, and three rows at the end of `CLIPS`.
- Build outputs in `assets/family/crocodile/`: `crocodile.glb`, `clips.json`,
  `manifest.json`, and six new preview frames
  `renders/frames/squabble-{talk-17,talk-34,listen-17,listen-34,interject-05,interject-10}.png`.
- `packages/stage/src/crocodile-glb.test.ts`: `OWN_CLIPS` gains the three
  names; one new test.
- `docs/completion/FR-shots/huddle-crocodile/` (nine sheets) and this note.

Not changed: `spec.json`, the model, the skeleton (no new bones), `lib.py`,
`clips_shared.py`, `build_character.py`, the contracts, any runtime file.

## 1. What the stage does with them, and what that meant for the animation

In the huddle the stage turns each sibling 0.38 pi (68.4 degrees) toward the one
it argues with, to either side, so the crocodile is seen in near-profile. The
clips are authored facing front (+X) like every clip. In that view:

- The 33 au snout and the jaw under it are the picture. Everything is timed on
  the jaw: wide snaps, clacks shut, nods, a sweeping head shake.
- The arm is 17 au, shorter than the snout, and the head is wider than the
  arms reach. A hand reads in three places only: forward and DOWN (under a shut
  jaw), up and out past the snout bar's end, and behind the body. The poses use
  those. A gesture forward lands while the jaw is shut (the jaw snaps wide on
  the wind-up and clacks as the fist lands), because an open jaw covers it.
- The tail's side-to-side swing points at the camera in profile, so emphasis is
  in its PITCH (lifted and slapped down); the sway is kept as a second layer.
- Arms as small as these are an accent. The read at stage size is jaw, head,
  the body's lean and the tail.

Angles below are degrees; au is the rig unit (body height 66 au). `t` is the
fraction of the clip, 0..1; seconds are in brackets. All three clips have
`channel: "signature"` in the sidecar (see judgement call 1).

## 2. The clips

### `squabble-talk`: loop, 2.0 s, 48 frames

Three phrases, uneven on purpose. The jaw's snaps are the table `TALK_SNAPS`
(open from, widest at, shut by, degrees).

| t (s) | What happens |
|---|---|
| 0.015-0.10 (0.03-0.20) | Jaw snaps to 27 and clacks shut as the LEFT fist is jabbed forward and down under it (`JAB`, lands t 0.105 / 0.21 s). The body lunges behind it: hips 2 au forward, torso +7 more pitch and 9 of twist. The tail is cocked up 20 before and slapped down as the fist lands. |
| 0.135-0.215 (0.27-0.43) | The same again, 24 degrees; the fist lands at t 0.22 (0.44 s). Between jabs the fist is cocked back by the ribs (`COCK`); the right arm pumps back against each jab. |
| 0.25-0.375 (0.50-0.75) | A quick patter: 10, then 13. |
| 0.40-0.64 (0.80-1.28) | "Oh, come ON": the body rocks back (torso -11), the head is thrown up, the jaw is held wide at 30 with a wobble of +-5 (t 0.47-0.62), both fists are thrown up and out past the bar ends and shaken (`FISTS`), brows up, the tail swings out wide and whips across. |
| 0.69-0.915 (1.38-1.83) | Counting, three clipped snaps of 16, 18 and 22: the right hand is held out low in front (`TALLY`); the left fist is lifted out past the bar end (`HAMMER`), swung round the outside (`SWING`) and hammered down in front (`STRIKE`) at t 0.74, 0.82 and 0.905 (1.48, 1.64, 1.81 s), the third hardest. A nod and a tick of the tail tip on each. |
| 0.925-0.985 (1.85-1.97) | A last word, 9 degrees; the arms fall back to the cock. The loop closes with the jaw shut. |

Throughout: weight forward (hips 0.9 au in front of rest, torso pitched 9),
brows down and in (`worry` -7), a slow travelling sway in the tail.

### `squabble-listen`: loop, 2.0 s, 48 frames

Not listening so much as waiting to talk. Hands on hips (`AKIMBO`), weight back
on the heels (hips 0.35 au behind rest, torso -3). The right foot is set a
little forward and taps: the toes lift 24 degrees and come down at the times in
`LISTEN_TAPS` (t 0.06, 0.16, 0.26, 0.40, 0.50, 0.60, 0.86, 0.95). The tail tip
is held half raised and slaps the ground off the foot's beat (`LISTEN_TAIL`:
t 0.11, 0.33, 0.45, 0.80, 0.91) while the whole tail lashes slowly. The jaw
mutters under its breath, 5 to 10 degrees (`LISTEN_MUTTER`).

| t (s) | What happens |
|---|---|
| 0.02-0.30 (0.04-0.60) | A head shake, dying away: the snout sweeps +15, -14, +11, -6 (extremes at t 0.07, 0.145, 0.215, 0.275). |
| 0.30-0.52 (0.60-1.04) | "Unbelievable": the head rolls up and away (pitch -9, yaw -12), brows up, and the left hand flaps out past the bar end and back (`PFF`). |
| 0.555-0.70 (1.11-1.40) | It lunges in to cut in: hips 1.5 au forward, torso +11, the jaw opens to 25, the left fist comes up beside the jowl (`CHEER`, the raised finger), the tail shoots up. It is talked over: the jaw clacks shut at t 0.70. |
| 0.70-0.83 (1.40-1.66) | It rocks back onto the heels, the hand slapped back on the hip. |
| 0.78-0.96 (1.56-1.92) | Seething: faster muttering, the head jerking, elbows twitching, the tail lashing almost twice as wide, the taps closer together. |

### `squabble-interject`: one-shot, 0.625 s, 15 frames, rest to rest

"But--!"

| t (s) | What happens |
|---|---|
| 0.00-0.20 (0.00-0.125) | The wind-up: a 0.7 au dip, the hips 0.6 au back, the head pulled down, the tail lifted 26 at the root. |
| 0.14-0.40 (0.09-0.25) | The lunge: hips 2.6 au forward, torso +17, the head thrown up off a jaw thrown open to 33 (widest at t 0.36), the right fist up beside the jowl (`CHEER`, the raised finger), the left arm thrown straight back (`FLUNG`), brows up. |
| 0.40-0.47 (0.25-0.29) | The tail slams down and the jaw clacks shut in the same two frames; the head nods with it. |
| 0.50-0.88 (0.31-0.55) | Back onto the heels with a small squash and a 9-degree after-flap of the jaw; rest from t 0.88 on. |

One arm is up and the other back so that there is an arm to see whichever way
the stage turns the crocodile.

### Compatibility of the three (cross-fades, random offsets)

Feet are planted in all three (no hop: nothing leaves the ground). Measured
from the pose functions, every frame: hip height 10.41-11.15 au in talk,
10.45-11.12 in listen, 10.70-11.40 in interject (rest is 11.40); hips forward
of rest -0.1..+2.0 au in talk, -0.83..+1.15 in listen, -0.6..+2.6 in interject.
The largest offset is 4% of body height. `root` is never keyed.

## 3. Arms against the head (measured)

A scratch probe posed every frame from the pose functions and measured the
distance from each arm's bone line (outer 55% of the upper arm; forearm plus a
5.6 au hand) to the nearest posed vertex of `head` and `jaw`. This is distance
to the bone LINE, not a gap to the arm's surface, so it is not comparable with
the gaps in `FR-E2-crocodile.md`; it is calibrated against existing clips
measured the same way. au, worst frame:

| Clip | L upper | L fore/hand | R upper | R fore/hand |
|---|---|---|---|---|
| `speak` (existing) | 3.64 | 3.80 | 3.64 | 4.41 |
| `point` (existing) | 3.85 | 2.67 | 2.97 | 5.73 |
| `celebrate` (existing) | 2.85 | 3.27 | 2.85 | 3.26 |
| `squabble-talk` | 2.79 | 2.78 | 2.64 | 4.08 |
| `squabble-listen` | 2.83 | 4.11 | 2.67 | 4.49 |
| `squabble-interject` | 4.11 | 6.52 | 2.80 | 3.93 |

So the new clips sit at the same clearance as the tightest accepted clips and
no closer. The first drafts did not (a straight lift of the hammer fist passed
0.06 from the jaw; hence `SWING`). The probe is not committed (it lived in the
session scratchpad); the snout stays clear of the visor card because the snout
is rigid on `head` and the model is unchanged (`card-clear.test.ts` passes).

## 4. Sizes

- `crocodile.glb`: **1,236,680 bytes** (was 1,178,976; limit C-SIZE-1 is under
  1,300,000). 63,320 bytes of headroom remain.
- Animation data (C-SIZE-2, the sum of the distinct animation sampler
  accessors, as `family-glb.ts` counts it): **205,300 bytes** (was 163,928;
  limit under 500,000).
- 25 channels per clip, keyed on every frame as the build does for all clips.

## 5. Tests

In `packages/stage`: `npx tsc --noEmit` exit 0; `npx vitest run`: **15 files,
315 tests passed, 0 failed** (includes the crocodile's
two-builds-identical-bytes test against the committed files, the family
contract, and `card-clear.test.ts`). The stage e2e (Playwright) was not run:
no runtime file changed and the huddle runtime is not in this worktree.

Test edits in `crocodile-glb.test.ts`, none loosening a threshold:
`OWN_CLIPS` lists the three new names (17), and one new test asserts for each
of the three: its end time (2.0, 2.0, 0.625 s), its loop flag, that `jaw` and
`tail_1..tail_5` are keyed, and that the last key of every track equals its
first within 1e-4 (the loops close; the one-shot returns to where it started).

## 6. Stills

`docs/completion/FR-shots/huddle-crocodile/`, nine sheets,
`squabble-{talk,listen,interject}-{turned-right,front,turned-left}.png`. Each
tile is labelled with its key index and time in seconds. They are Blender
previews posed FROM THE EXPORTED GLB (`lib.GlbClips.apply`, the method the
build's own previews use), camera elevation 6 degrees. `turned-right` is the
camera 68.4 degrees round to the character's left, which is what the audience
sees when the stage turns the crocodile 0.38 pi to its right (snout toward
screen-left); `turned-left` is the mirror case. Blender's preview draws the
screen mouth (the little smile); the runtime hides it (FR-13), so ignore it.
The stills were judged frame by frame; nobody has watched these clips play in
real time in the runtime.

After the full build, the build's other preview PNGs (which Blender rewrites
with unstable bytes although their content did not change) were restored with
`git checkout --`; only the six new `renders/frames/squabble-*.png` were kept.
The contact sheets `renders/sheet-*.jpg` were not regenerated.

## 7. Judgement calls for the owner

1. **Sidecar channel is `signature`, not `body`.** The brief said "body
   channel". A sidecar `body` clip may not key add-on bones (contract
   C-TRACK-10 and the build's assert), and these clips are nothing without
   `jaw` and `tail_*`. Every other own clip of the crocodile, including its
   `speak`, is `signature` and plays on the body layer. If the huddle runtime
   picks clips by `channel === "body"`, it must accept `signature` too.
2. **No hop anywhere.** The interject is a planted lunge (2.6 au forward and
   back in 0.6 s) with a tail slam, because it plays over `squabble-listen`
   and a cross-faded jump would float. If a hop is wanted, `_squabble_interject`
   can use `_hop_legs` as `react-surprise` does.
3. **The jaw goes wider than `jaw-clack`.** Talk peaks near 35 (the held 30
   plus the wobble) and the interject at 33, against the clack's 32 and
   `speak`'s 19.6. That is deliberate (heated), but if the runtime also layers
   the `jaw-clack` accent over the squabble (FR-16 allows it) the two will
   fight over `jaw`; consider not layering it on the crocodile.
4. **Arms are an accent.** In near-profile the hands are small and partly
   behind the jaw; the argument is carried by jaw, head, lean and tail. The
   "counting gesture" is a hammer-on-the-palm count (three blows), not fingers:
   the hands are mitts.
5. **The talk loop has a recognisable order** (jab, jab, "come ON", one-two-
   three). With random start offsets and speaker changes every 0.6-1.3 s a
   viewer sees fragments, so it should not read as a repeat; if the crocodile
   ever holds the floor for many seconds it will.
6. **Listen leans into its own cut-in** at 1.11-1.40 s; if the runtime fires
   `squabble-interject` at that moment the two lunges add under the cross-fade.
   Harmless in the stills; unseen in motion.
7. **Brows** go down and in (cross) in talk and listen by rotating them
   (`lib.brows(worry=negative)`); brow scale is never keyed. At stage size
   this is slight.
