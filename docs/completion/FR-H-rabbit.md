# FR-H rabbit: the three huddle clips (squabble-talk, squabble-listen, squabble-interject)

Written 2026-11-30 on branch `family-fr-h-rabbit` (worktree
`~/.hazbot-worktrees/fr-h-rabbit`). Governing plan:
`docs/plans/2026-11-20-002-feat-hazbot-family-rig-plan.md`, decision **FR-16**
(the huddle before the signs). Previous rabbit passes, whose conventions apply:
`docs/completion/FR-E-rabbit.md` and `docs/completion/FR-E2-rabbit.md`. Units:
au (1 au = 2/66 GLB units), points as [front, left, up]; `t` is the fraction of
a clip, 24 frames a second.

**What FR-16 asks.** The siblings walk into a tight huddle, turn toward each
other and argue, silently, for 3-5 s before the signs come up. The runtime
turns each character 0.38 pi (68.4 degrees) toward the sibling it argues with,
plays `squabble-talk` on the speaker and `squabble-listen` on the others
(random start offsets, cross-fades of about 0.2 s), and now and then plays
`squabble-interject` over a listener. Each character brings its own three
clips. These are the rabbit's.

Files changed: `assets/family/blender/clips_rabbit.py`; the build outputs
`assets/family/rabbit/rabbit.glb`, `clips.json`, `manifest.json` and six new
pictures `assets/family/rabbit/renders/frames/squabble-*.png`;
`packages/stage/src/rabbit-glb.test.ts`; the stills in
`docs/completion/FR-shots/huddle-rabbit/`; this note. `spec.json` is unchanged:
no mesh, colour, proportion or bone was touched, and no add-on bone was added.
No runtime, contract, library or other-character file was touched.

## 1. How the rabbit argues (the idea behind all three)

The clips are seen in near-profile, so they are built from moves in the
fore-and-aft plane: lunges, rocking back, things that stick out in front.

The rabbit's arms cannot do much of that. A straight arm ends 17 au ahead of
the shoulder line, 4 au past the visor, and the head is 41 au wide over 18 au
shoulders, so a fist can only work under the chin or wide of the cheeks
(FR-E-rabbit.md, item 5, found the same). So **the ears are its arguing
hands**, as `docs/design/family/rabbit/NOTES.md` has it ("ears do most of its
talking"): one ear is the pointing finger and jabs at the opponent with the
fist, both splay for "come ON!", and one ear's tip drops a notch for each point
counted on the fists. The listener **thumps its long foot**. The muzzle and
teeth (the mouth since FR-13) work throughout, and the brows scowl (inner ends
down: `brows(worry=)` with a negative angle, the first clips to use it).

All three share a stance: hips 0.5 au down, both feet on their rest marks, no
hips rotation. The largest hips offset in any of them is 3.4 au forward (the
jab), so a cross-fade or a random start offset does not shove the character.

## 2. The clips

All three are rows in `CLIPS` in `clips_rabbit.py`, sidecar `own_clips`,
channel `signature` (see judgement call 1), `shared: false`.

### `squabble-talk` — `_squabble_talk`, loop, 2.0 s (48 frames)

Stance: hips 1.8 au forward, torso 14 deg forward, head following by 0.4 of
it, brows scowling, ears pitched forward (roots 14 and 10 deg, tips 8 and 12).

| t | seconds | beat |
|---|---|---|
| 0.03-0.33 | 0.06-0.66 | "you, you — YOU!" Syllables at t 0.03, 0.105, 0.175, 0.285. A feint with the left fist (t 0.045-0.145, 0.45 size), then the jab (out by t 0.205, held to 0.28, back by 0.325): hips to 3.4 au forward, torso to 22 deg and turned 14 deg to put the left shoulder forward, the left fist straight at the opponent under the teeth, the right fist cocked back. The LEFT EAR jabs with it: root 34 deg forward, the tip 30 more a frame later, stretched 8%. The right ear holds back with its tip cocked in. |
| 0.34-0.60 | 0.68-1.20 | "oh come ON!" One long syllable (t 0.36-0.53) and a short one. The body rocks back (hips to 0.5 au behind rest, torso 4 deg back, chin up, head tilted 7 deg), both arms flung wide with the forearms up and shaken three times, both ears thrown back and splayed into a wide V (roots 35 and 43 deg out), brows up and pleading. |
| 0.58-0.90 | 1.15-1.80 | "one, two ... THREE." The right fist is held low in front; the left fist comes down on it at t 0.635, 0.715 and 0.825 (uneven on purpose), a syllable and a head nod with each. The right ear's tip drops 24 deg forward per count and stays there (72 deg after three); the left ear stands stiff and stretched. |
| 0.90-1.00 | 1.80-2.00 | a last short syllable, the counting ear springs back, the stance returns; the loop closes at rest-of-stance with the mouth shut. |

The mouth: ten syllables in 2 s (`TALK`), lengths 0.055 to 0.17 of the loop
(2.6 to 8.2 frames), sizes 0.5 to 1.0, in three bursts with gaps of 0.03 to
0.05; no two neighbours the same length. The teeth drop by the syllable and the
nose pushes forward 0.45 au and flares with it.

### `squabble-listen` — `_squabble_listen`, loop, 2.0 s (48 frames)

Stance: fists on the hips, elbows out; ears laid half back (`LISTEN_PIN`:
roots 40 and 33 deg back, tips 16 and 20 more — the full `ears-pinned` is 72 and
reads as fear); brows scowling; hips 0.4 au forward.

| t | seconds | beat |
|---|---|---|
| 0.03-0.30 | 0.06-0.60 | shakes its head twice (14 deg each way), leaning away with the chin up; the ears swing a frame behind the head; the nose twitches twice and the teeth grind (four small openings, 0.25-0.4). |
| 0.33-0.62 | 0.66-1.24 | THUMPS the long right foot three times, uneven: it hits at t 0.40, 0.47 and 0.585 (sizes 1, 0.7, 1). The foot comes up 2.2 au with the toe 34 deg high (toe tip about 9.8 au off the ground) and is slapped down flat. Weight shifts onto the left foot, body leans back. Each hit jolts the hips down 0.35 au, the ear tips forward 16 deg and the teeth half open. |
| 0.65-0.90 | 1.30-1.80 | cannot stand it: lunges (hips 2.4 au forward, torso 15 deg), both ears shoot bolt upright and stretch 10% (left first), the left fist comes off the hip to beside the chin, the mouth opens on a "bu—" (t 0.68-0.87) ... and is talked over. |
| 0.88-1.00 | 1.76-2.00 | huffs (nose flared, hips sink 0.3 au), fist back on the hip, ears slapped back past the pin and settle. |

Each ear also twitches on its own: left at t 0.325 and 0.60, right at 0.44 and
0.905 (a flick 16 deg up at the root, 24 at the tip, 0.075 long).

### `squabble-interject` — `_squabble_interject`, one-shot, 0.5833 s (14 frames; the row says 0.6 s and the build rounds to whole frames)

Rest pose at frame 0 and frame 14 (the test checks both).

| frames | beat |
|---|---|
| 0-2 | a dip: hips 0.9 au down, ears tipped 16 deg back. |
| 2-8 | a start off the ground and INTO the opponent: a 2.4 au hop (airborne t 0.14-0.56), hips 2.2 au forward, torso 16 deg forward. The left fist goes up beside the chin (the "but—!" finger), the right arm is thrown back. Both ears shoot bolt upright, tips in, stretched 13%, the left 0.05 before the right. Teeth fully dropped, nose pushed 0.5 au and flared, brows up and angry. The pose is full by frame 4 and held to frame 8. |
| 8-14 | lands (hips sink 0.6 au, the ear tips flop 20 deg forward), everything eases back to rest by t 0.96. |

Played over `squabble-listen` it takes the ears from laid back to bolt upright,
which is the part that reads; from the rest pose (ears already upright) only
the stretch, the lunge and the fist show.

## 3. Sizes and checks

| | before | after | limit |
|---|---|---|---|
| `rabbit.glb` bytes (C-SIZE-1) | 939,236 | 1,007,528 | under 1,300,000 |
| animation bytes (C-SIZE-2; the sampler accessors' bytes, as `family-glb.ts` counts them) | 177,244 | 225,868 | under 500,000 |

Tracks: `squabble-talk` 31, `squabble-listen` 31, `squabble-interject` 30.
Build: `/opt/homebrew/bin/blender -b -P assets/family/blender/build_character.py -- rabbit`
(its own assertions pass: nothing keys root, the screen `mouth`, sockets,
`tele_*`, `helmet`, eyes or a brow's scale).

`packages/stage`: `npx tsc --noEmit` exit 0; `npx vitest run` **315 passed,
0 failed, 15 files**, on the committed GLB, including the rabbit's
two-builds-identical-bytes check and the family contract. No e2e (playwright)
suite was run: the clips are not played by any runtime code in this worktree.

`rabbit-glb.test.ts` changes (nothing loosened):

- `OWN_CLIPS` lists the three; the "keys the ears in its own body clips", "moves
  the teeth" and "keys the muzzle" lists include them.
- New test "has the three huddle clips": frames 48 / 48 / 14, loop flags,
  channel, membership of `own_clips`; every track of all three ends on the
  values it starts on (the loops close); every track of the interject starts
  at the node's rest value; no hips translation is 0.12 units (4 au) or more
  from rest; none keys the hips' rotation.
- The existing "never lifts the nose or the teeth above rest" test covers the
  new clips unchanged.

## 4. Stills (`docs/completion/FR-shots/huddle-rabbit/`)

Rendered in Blender from the pose functions (not the GLB), with the screen
mouth hidden as the runtime hides it (FR-13). Each tile is labelled with its
frame, t and seconds. "turned" is the huddle view: the camera 68.4 degrees
round from the front, toward the character's left side or its right side —
what the audience sees when the stage turns the rabbit 0.38 pi one way or the
other.

- `squabble-talk-turned-seen-from-its-left.png`, `-right.png`, `-front.png`:
  frames 0 (stance), 5 (feint), 9 and 12 (the jab), 20 and 25 ("come ON!"),
  31, 34, 40 (counts one, two, three), 45 (springing back).
- `squabble-listen-...`: frames 0, 4 and 8 (head shake), 17 (foot up), 19
  (foot hits), 23 (third wind-up), 28 (last hit), 34 and 38 (the burst), 44 (the huff).
- `squabble-interject-...`: frames 0, 2 (dip), 4 and 6 (the pose), 9 (landing),
  11, 13.
- `squabble-*-face.png`: close-ups of the brows, nose and teeth.
- The build's own small frames: `assets/family/rabbit/renders/frames/squabble-{talk,listen}-{17,34}.png`,
  `squabble-interject-{05,10}.png`.

The render script is not committed (scratch): it builds the model with
`lib.build_model(spec)`, calls a clip's pose function on a `lib.Poser`, scales
the pose bone `mouth` to 0 and calls `lib.render(cam, path, az, 5, size=400,
ortho=3.3, look=(0, 0, 1.38))` with az = +68.4, -68.4 and 0.

## 5. Judgement calls for the owner

1. **Channel `signature`, not `body`.** The brief said "body channel". The
   build's `body` channel forbids add-on bones, and these clips are mostly ears
   and muzzle. Every body clip of the rabbit's (`speak`, `eager-idle`, ...) is
   `signature` for the same reason, and `FamilyCharacter` plays `signature`
   clips as body clips. If the huddle code selects on `channel === "body"`, it
   must accept `signature` too.
2. **The right foot thumps, the left arm gestures.** Turned one way the thumping
   foot and the jabbing fist are on the far side. The ears, the lean and the
   mouth carry the beat from either side (see both "turned" sheets); the far
   foot's raised toe still shows past the near foot.
3. **The talk loop's "come ON!" is the one beat that reads better from the
   front than turned** (arms wide are foreshortened in profile). In profile it
   reads as the rock back with ears thrown back and splayed.
4. **`teeth-chatter` over `squabble-talk` or the listen burst.** Both already
   key the teeth and muzzle on every frame. How the layer combines (replace or
   add) is the runtime's; if it replaces, the body clip's syllables are lost
   for 0.58 s and the mouth goes out of step with the gestures. Suggested:
   layer `nose-twitch` / `teeth-chatter` over `squabble-listen` only, and not
   during its t 0.65-0.90 burst.
5. **`ears-sweep` must be off in the huddle** (FR-16 says it is: no sign is
   up). If it were held, the three clips would lose their ears, which is most
   of them.
6. **Akimbo, not folded arms**, for the listener: folded arms sit under the
   teeth and vanish in profile; fists on the hips read from the front and
   leave the muzzle clear. From the side the elbows point back.
7. **Judged from stills, not at speed.** No recording was made; the timings
   (3-frame thumps, 3 to 8 frame syllables, a 4-frame hold in the interject)
   were chosen on paper. If the thump is too quick to read at stage size,
   `THUMPS` is the table (foot leaves, foot hits, size).
8. **Restored renders.** The full build rewrote every PNG under
   `assets/family/rabbit/renders/` (PNG bytes are not stable run to run). The
   look did not change, so the existing pictures were restored with
   `git checkout` and only the six new `squabble-*` frames were added.
   `sheet-own-clips-*.jpg` (made by hand in earlier passes) do not show the
   new clips.

## 6. Rejected

- A pointing fist as the main gesture: the arm is too short to clear the
  muzzle, so in profile it is a nub under the chin. It is kept, but the ear
  does the pointing.
- The full `ears-pinned` pose for the listener: reads as fear, and the brief
  wants impatience.
- `legs_air()` for the interject's hop: it re-aims the foot at full strength
  on the first airborne frame, which snaps the long foot 20 deg on a hop this
  small. The toes hang by `plant(toe=)` instead, limited by the height under them.
- A different length for the listen loop (so talkers and listeners drift out
  of step): the runtime's random start offsets already do that.
