# FR-H — the chick, the huddle clips (the silent squabble)

Done 2026-11-30 by the chick agent (Fable 5.2) in the worktree
`/Users/chaddorsey/.hazbot-worktrees/fr-h-chick`, branch `family-fr-h-chick`
(not merged, not pushed). Governing plan:
`docs/plans/2026-11-20-002-feat-hazbot-family-rig-plan.md`, section
"Family-ready pass", decision **FR-16** (the huddle), with FR-13 (no screen
mouth: the beak is the chick's mouth). Read `docs/completion/FR-E-chick.md` and
`docs/completion/FR-E2-chick.md` first; this note only adds to them. "Ran"
means run in this session.

## Why

FR-16: before the signs come up the siblings walk into a huddle, turn toward
each other and argue, silently, for 3-5 s. The runtime gives the speaker
`squabble-talk`, the others `squabble-listen`, and now and then plays
`squabble-interject` over the listen. The loops start at random offsets and are
cross-faded (about 0.2 s). Each character is turned 0.38 pi (68.4 degrees)
toward its opponent, so the clips are authored facing front (+X) and must read
nearly in profile.

## What was authored

Three rows at the end of `CLIPS` in `assets/family/blender/clips_chick.py`,
section "the squabble". They are the chick's OWN clips (sidecar `own_clips` is
now `enter-drop, egg-wobble, hatch, squabble-talk, squabble-listen,
squabble-interject`; nothing new in `replaces_shared`).

**Sidecar channel: `signature`, not `body`.** FR-16 says "body channel". The
build's `body` channel forbids add-on bones, and these clips must key the beak
(`beak`, `jaw`), cap, tuft and tail. `signature` is the build's channel for a
character's whole-body clip that also keys its add-on bones (every other chick
clip uses it), and the runtime plays it on the body layer; only `addon` clips
are layered as accents (`packages/stage/src/family-character.ts`). Each clip
keys 24 channels: hips (translation and rotation of legs by IK), torso, head,
both arm chains, both leg chains, both brows (translation and rotation, never
scale), `beak`, `jaw`, `eggshell_cap` (translation), `tuft`, `tail_1`. Never
root, eyes, `mouth`, sockets, `tele_*`, `helmet`.

**The idea.** The chick is the smallest sibling, so it argues UP at the others:
chin up, on its toes for the big points, wings up like a bantam's fists, and it
pecks. Everything that matters goes forward (beak, pecking head, wings in front
of the chest) or is the feet, because those are what a near-profile view shows.

Times below are `t`, the fraction of the clip (0..1), with the frame at 24 fps.

### `squabble-talk` — loop, 2.0 s, 48 frames

Stance throughout: hips 1.0 au forward and 0.35 au down, torso pitched 9
degrees forward, chin up 7 degrees, brows slanted angry (inner ends down 16
degrees), wings in `ARM_DUKES` (up at the chest, elbows back), tail up and
wagging three times a loop, tuft quivering. Three bursts, none like the last:

| t (frame) | Beat |
|---|---|
| 0.00-0.36 (0-17) | "and ANOTHER thing": the left wing is drawn back (`ARM_WIND`) and jabbed at the opponent (`ARM_JAB`), peak at 0.125 (frame 6); the right wing the same, peak 0.25 (frame 12). With each jab the body pecks: hips 0.9 au further forward, torso 9 degrees more, head 6 degrees down, the shoulder of the jabbing wing turned in 15 degrees, up on the toes 0.7 au. The tuft whips forward 22 degrees and the cap hops 0.7 au three hundredths later. Five syllables. |
| 0.39-0.67 (19-32) | "oh come ON!": both wings out, tips up (`ARM_COME_ON`), the chick up on its toes 1.3 au, leaning back 11 degrees, chin up, head rocking side to side, brows up and worried; the head goes in on "ON" at 0.47 (frame 23). One short syllable and one long squawk (0.445-0.635) that trembles. |
| 0.67-0.985 (32-47) | counting it off: the left wing held across the chest (`ARM_LIST`), the right raised out to the side (`ARM_TAP_UP`) and brought down on it (`ARM_TAP`) three times, at 0.74, 0.82, 0.885 (frames 35.5, 39.4, 42.5: deliberately not evenly spaced); a dip and a nod with each. Four syllables. |

Beak: 11 syllables (table `TALK_SYL`: start, length, openness), shortest 0.06
of the clip = 3 frames, rests of 0.03 (0.06 s) between bursts 1 and 2, 0.065
(0.13 s) between 2 and 3 and 0.03 across the loop point. Loudest gape
`TALK_OPEN` = 27 degrees (`speak` uses 22). Mid-phrase the beak never quite
shuts. All through `gape()` (upper beak lifts 0.22 of the jaw's drop).

### `squabble-listen` — loop, 2.0 s, 48 frames

Stance: wings on hips, elbows out (`ARM_HIPS`), weight on the right leg (hips
0.7 au to the right, 0.35 au down, torso rolled 2.5 degrees), head cocked 5
degrees, chin up 4, brows angry, tuft tipped 9 degrees forward, tail flicking
four times a loop.

| t (frame) | Beat |
|---|---|
| 0.035-0.325 (2-16) | three slaps of the left foot (toes up 26 degrees, heel down; table `LISTEN_TAPS`), the body dipping 0.15 au on each; the beak mutters three small syllables (largest 13 degrees x 0.6). |
| 0.28-0.54 (13-26) | "no, no, no": the head shakes twice, 14 degrees each way, beak clamped shut, the tuft swinging after it; the elbows flap up twice (`ARM_RUFFLE`, at 0.35 and 0.46): a huffy ruffle of feathers. |
| 0.50-0.765 (24-37) | three more foot slaps, two more mutters. |
| 0.74-0.97 (36-47) | it draws breath to cut in: up on its toes 1.4 au, 1 au forward, torso 12 degrees forward, chin up, brows up, beak open 19 degrees, the left wing off the hip and forward (`ARM_BUT`) ... and at 0.90-1.00 it is talked over: beak snaps shut (0.89-0.915), head and tuft drop, the body sinks 0.4 au, wing back on the hip. |

### `squabble-interject` — one-shot, 0.625 s, 15 frames, rest to rest

| t (frame) | Beat |
|---|---|
| 0.00-0.14 (0-2) | a dip of 0.7 au, the left wing drawn back, beak shut, head down. |
| 0.14-0.30 (2-4.5) | "But-!": a hop (hips up 2.0 au at t = 0.35, feet 2.3 au off the ground, staying over their rest place), hips 1.6 au forward, torso 14 degrees forward, chin up 8; the beak thrown open 31 degrees (the widest the chick ever opens it); the left wing shot forward with its tip up (`ARM_BUT`), the right flung back (`WING_BACK`); the cap jumps 2 au; brows up. |
| 0.30-0.58 (4.5-9) | held through the top of the hop and the landing (0.56), beak and tuft quivering. |
| 0.58-1.00 (9-15) | the beak snaps shut by 0.66 (cut off), a small rock back, rest. Every channel is exactly at rest on frames 0 and 15 (tested). |

### Compatibility for the cross-fades

All three stand on the same two planted feet (IK, `tiptoe()` / `lib.plant`); no
clip moves a foot from its rest place except the listen's toe slaps (heel
planted) and the interject's hop (straight up and down). Hips offsets from
rest, au (66 au = 2 GLB units): talk at most 1.9 forward, 0.3 sideways, -0.7 to
+1.0 up; listen at most 1.25 forward, 0.7 sideways, -0.75 to +1.05 up;
interject at most 1.6 forward, +2.0 up. Tested: the hips are never 0.1 GLB
units (3.3 au) from rest in any of the three.

## Sizes (ran)

- `assets/family/chick/chick.glb`: **900,736 bytes** (was 846,000; C-SIZE-1
  limit 1,300,000).
- Animation bytes (all animation sampler accessors, counted as
  `packages/stage/src/family-glb.ts` counts them): **194,548** (C-SIZE-2 limit
  500,000). Of that: talk 15,876, listen 18,228, interject 5,184.
- 31 animations in the GLB (25 shared names, of which the chick replaces 8, plus
  6 own).

## Tests (ran)

In `packages/stage`: `npx tsc --noEmit` exit 0; `npx vitest run`: **325
passed, 0 failed** (15 files), including `chick-glb.test.ts` "builds to
identical bytes twice, and to the committed bytes".

Changes to `packages/stage/src/chick-glb.test.ts` (added, nothing loosened):
`OWN_CLIPS` gained the three names (so "has the clip %s" covers them); the
three were added to "moves the beak in %s" (jaw and upper beak keyed, turned,
and ending where they began); and six new tests: lengths, loop flags and
`own_clips` membership; every track of each clip ends where it began; the
interject starts and ends exactly at rest; the talk has at least 9 jaw openings
above 8 degrees, unevenly spaced, wider than `speak`'s; the listen has at least
5 small openings and the interject's gape is the widest of the three; the hips
stay within 0.1 GLB units of rest.

Not run: the Playwright e2e specs (they take over 20 minutes and no runtime
code changed in this pass) and the clip viewer.

## Stills

`docs/completion/FR-shots/huddle-chick/`, rendered in Blender (the path FR-E2
used for `beak-closeups-blender.png`): the clip's pose function applied to the
built model, the screen mouth hidden as the runtime hides it, camera 6 degrees
above the horizon. The images carry no labels; the layout is:

- `talk-keyposes.png`: columns = frames 0, 4, 6, 12, 19, 23, 28, 34, 36, 38,
  40, 43 of 48. Rows = from the front; turned 0.38 pi so it faces screen-right;
  turned 0.38 pi so it faces screen-left.
- `listen-keyposes.png`: same rows; frames 0, 4, 9, 15, 17, 19, 21, 29, 37, 40,
  42, 45 of 48.
- `interject-keyposes.png`: same rows; frames 0, 2, 3, 4, 6, 8, 10, 12, 15 of 15.
- `talk-strip-turned.png`, `listen-strip-turned.png`: every second frame (0, 2,
  .. 46), turned 0.38 pi facing screen-right, 8 to a row.
- `interject-strip-turned.png`: frames 0..14, same view.
- `talk-closeups.png`: frames 6, 24, 35.5, 39.5, 40.8 of the talk, closer; top
  row turned 0.38 pi, bottom row from the front-left (25 degrees).

The build's own previews are `assets/family/chick/renders/frames/squabble-*.png`
(two frames per clip at the default 0.35 and 0.7; these still draw the screen
mouth, as FR-E2 noted). The other preview PNGs were re-rendered by the build
with unstable bytes and restored with `git checkout --`; they are unchanged.

## Files changed

- `assets/family/blender/clips_chick.py` (section "the squabble": ten wing
  poses, helpers `hit`, `held`, `said`, `tiptoe`, `wing`, the three pose
  functions, three `CLIPS` rows)
- `assets/family/chick/chick.glb`, `clips.json`, `manifest.json` (build outputs)
- `assets/family/chick/renders/frames/squabble-*.png` (six new previews)
- `packages/stage/src/chick-glb.test.ts`
- `docs/completion/FR-shots/huddle-chick/*.png`, this note

Not changed: `assets/family/chick/spec.json` (no mesh, bone, palette or face
change; no new bones), any contract, runtime, shared-clip or other character
file.

## Rejected / not done

- A wing raised beside or above the head for "but-!" (a finger up): the
  chick's head is 42 au wide and starts 2 au above the shoulders, and a wing
  reaches 16 au; raised, it is hidden by the head in the near-profile view, and
  forward and up it lies on the face. The wing goes forward under the beak.
- Wings folded across the chest for the listen: at this wing length it reads
  as the talk's counting pose. Wings on hips with the foot slap instead.
- Syllables under 3 frames (alias to a flicker at 24 fps; FR-E2's finding).
- Moving the feet (a step in toward the opponent): the loops are cross-faded at
  random offsets, so a foot away from its rest place would slide.
- Keying anything on `root`, or a turn of the whole body: the stage owns facing.

## For the owner to judge

1. **Scale of the wing gestures.** The chick's wings are short; the jabs and
   the counting read mainly through the body (peck, shoulder turn, nod) and the
   beak. At stage size the counting may read as "wings busy at the chest" more
   than as counting. See `talk-strip-turned.png`, last row.
2. **Listen from the side.** Wings on hips is clear from the front and weaker
   in near-profile, where the foot slap, the head shake and the cut-in carry it
   (`listen-strip-turned.png`). If it looks too quiet in the huddle, the first
   thing to raise is the head shake (14 degrees) or the number of foot slaps.
3. **The listen's own "almost cut in" (t 0.74-0.97)** looks like a small
   interject. When the runtime also plays `squabble-interject` over the listen
   the two can land close together. It can be removed by setting `burst` to 0
   in `_squabble_listen`.
4. **The hop in the interject** takes the feet 2.3 au off the ground (about 3 %
   of the chick's height). Enough to see in close-up; small at stage size.
5. **Which wing.** Jabs alternate left, right; the interject and the listen's
   cut-in use the LEFT wing (the free arm of the default right-hand sign hold).
   Seen from the chick's right side the left wing still shows past the chest,
   under the beak (`interject-keyposes.png`, second row).
6. Judged from stills only; nobody has watched these play in the stage or the
   clip viewer in this pass.
