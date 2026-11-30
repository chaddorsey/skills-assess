# FR-E2 rabbit: the mouth pass (muzzle bones, own speak and reactions)

Written 2026-11-30 on branch `family-fr-m-rabbit` (worktree
`~/.hazbot-worktrees/fr-m-rabbit`). Governing plan:
`docs/plans/2026-11-20-002-feat-hazbot-family-rig-plan.md`, "Family-ready
pass", decisions FR-10b and FR-13. Previous rabbit pass:
`docs/completion/FR-E-rabbit.md` (its conventions and units apply: au, 1 au =
2/66 GLB units, points as [front, left, up]; clip times as fractions `t` of the
clip unless seconds are given).

**Why.** Owner decision FR-13 removed the screen mouth from the siblings: the
rabbit's pink nose light and two tooth tabs under the visor are its mouth. Both
were rigid on `head`, so nothing could move them. FR-13 also asked the Fable
pass to give the siblings "the speaking and reaction movements the screen mouth
used to carry" and "appropriate tweaks for additional mouth expressiveness
without significant additional effort". FR-10b and FR-13 made `react-concern`,
`change-of-mind`, `react-surprise`, `scramble-run` and `speak` replaceable.

Files changed: `assets/family/rabbit/spec.json`,
`assets/family/blender/clips_rabbit.py`, the build outputs under
`assets/family/rabbit/` (`rabbit.glb`, `clips.json`, `manifest.json`,
`renders/`), `packages/stage/src/rabbit-glb.test.ts`, the stills in
`docs/completion/FR-shots/mouth-rabbit/`, and this note. No runtime, contract,
library (`lib.py`, `clips_shared.py`, `build_character.py`) or other-character
file was touched.

## 1. The muzzle: two add-on bones (`spec.json` `bones`)

| bone | parent | head | tail | carries |
|---|---|---|---|---|
| `muzzle` | `head` | [9.0, 0, 29.7] | [12.6, 0, 29.7] | the pink nose light and its white glint |
| `teeth` | `muzzle` | [9.9, 0, 28.8] | [9.9, 0, 24.4] | the two tooth tabs |

Decided as cheap and safe, and done:

- The three parts only changed their `"bone"` key. The mesh, the rest pose,
  `manifest.json` `bounds` and every `sign` number are unchanged. Skinning is
  rigid (one bone per vertex), so there are no weights to paint.
- Add-on bones are declared the way `ear_*` and `tail_1` are; the lists in
  `packages/stage/src/rig-contract.ts` were not edited. `checkFamilyRig`
  passes.
- Shared clips: clip digests go by node NAME (`lib.clip_digests`), so two more
  nodes do not disturb them. `compareSharedClips` against the mannequin and
  the chick is empty for every clip the rabbit does not replace (17 of 25,
  the 15 always-shared ones among them).
- `rabbit.glb` is 939,236 bytes (was 892,976; limit 1,300,000). Two builds
  give identical bytes.
- `teeth` points DOWN from the teeth's top edge, so scaling its local Y
  lengthens the teeth downward from under the visor block.

Two rules, kept by the only two functions that pose these bones (`muzzle()`
and `teeth()` in `clips_rabbit.py`) and asserted by a new test:

1. **The nose never moves up relative to the head.** At rest its top edge
   (31.05 au) is 0.25 au above the pictogram card's bottom edge (30.8 au) and
   just under the lowest row of rays in `src/card-clear.test.ts` (31.35 au;
   rabbit: no sample covered, unchanged). So a "twitch" is a dip
   (`down`, au), a rock about the front axis (`wiggle`, degrees; the teeth
   swing under the nose like a pendulum), a `push` forward and a `flare` (22%
   wider, 15% deeper, never taller).
2. **The teeth only come down.** `teeth(drop)` with drop = 1 lowers them
   0.9 au (`TEETH_DROP`) and makes them 1.6 times as long (`TEETH_LONG`), so
   their top stays tucked under the visor block and the bottom edge comes down
   3.5 au. Rejected: lifting them (they poke through the visor block's bottom
   curve beside the nose); a plain 1.3 au drop with less stretch (from the
   side the tabs read as detached); pitching the muzzle for the twitch (the
   teeth, 5 au below the pivot, swing back into the skull).

A helper touches a channel only when its value differs from rest, because the
build keys every channel a clip ever touches and the contract rejects a track
that never leaves rest (C-TRACK-0).

At stage size 1 au is about 2.4 px, so the open mouth is about 8 px taller
than the closed one. It reads, but it is small: the ears, head and brows still
do most of the work, as before.

## 2. Clips authored (all in `clips_rabbit.py`, all `signature`, same seconds and loop flag as the shared clip)

`manifest.json` `replaces_shared` is now `speak, react-positive,
react-concern, celebrate, scramble-run, eager-idle, react-surprise,
change-of-mind` (8 of the 10 replaceable; `point` and `indicate-region` are
still the shared ones).

### `speak` — `_speak`, 2.5 s loop (60 frames)

The shared clip is a wordless "offer" (lean in 0.6 au, torso 6 deg forward, a
bob, forearms alternating). That body is kept. Added:

- **Syllables** (`SYLLABLES`: start, length, size): two phrases of four, in an
  uneven rhythm — starts at t 0.04, 0.135, 0.21, 0.295, then 0.52, 0.60,
  0.715, 0.785; lengths 0.06 to 0.115 (3.6 to 6.9 frames); sizes 1.0, 0.55,
  0.8, 1.0 / 0.7, 1.0, 0.5, 0.9. A breath at t 0.41-0.50 and a longer pause
  at 0.89-1.0, where the loop closes. `said(t, SYLLABLES)` is the mouth
  opening `m`.
- **Teeth** drop by `m`. **Nose** pushes forward 0.4 au and flares with `m`,
  and twitches once in the breath and once in the pause.
- **Head** kicks up 2.5 deg on each syllable and turns 4 deg toward the
  talking ear's side; brows lift 0.25 au with `m`.
- **Ears**: one ear "talks" (root 9 deg forward and 10 out, the tip ticking
  16 deg forward with each syllable, 0.015 late) while the other holds
  straight with its tip cocked in 13 deg. The left ear talks through phrase 1,
  the right through phrase 2 (`PHRASES`).
- While a sign is up the runtime's `ears-sweep` overrides the four ear tracks
  (FR-E-rabbit.md, "For the orchestrator", item 4), so the teeth, nose and
  head carry the talking alone. That was the reason to add the bones.

### `react-surprise` — `_react_surprise`, 0.2917 s (7 frames)

Same envelope as the shared clip (up by t 0.3, held, released from 0.72). A
start 1.4 au off the ground (shared: 0.9), arms thrown out to the sides below
the cheek pods (`ARM_START`; the shared fists go up beside the head, inside
the rabbit's 41 au wide skull), ears shot into the stiff wide V of
`expressions.svg` "surprised" (roots 31 and 37 deg out, 10% stretch), teeth
fully dropped, nose pushed 0.5 au and flared, tail up 16 deg.

### `react-concern` — `_react_concern`, 1.2083 s (29 frames)

Same envelope (in by t 0.22, out from 0.72). Shrinks back deeper (0.9 au
drop), brows worried 16 deg as shared. Fists are wrung in front of the chest
UNDER the teeth (`ARM_WRING`); the shared "hands to the chin" would cover the
muzzle. Ears droop out and back with the tips hanging (`DROOP`: root 40/47 deg
out, tip 58/49 more; the right 0.05 behind, each tip sagging once past its
pose). The nose dips 0.45 au and rocks 7 deg three times; the teeth chatter
four times at about a third to a half open (`CHATTER`, t 0.25-0.675).
Rejected: the full "deflated" fold of `ears-fold` (88 deg; too much for a
1.2 s reaction and it hides the cheek pods).

### `change-of-mind` — `_change_of_mind`, 0.7083 s (17 frames)

Same beats (head tilts up-left while the board's back is out, t 0-0.6; a pop
from 0.72). During the tilt the nose sniffs twice (rocking left, then right)
and the ears take the "thinking" pose: right ear up, left tipped forward with
its top half folded 75 deg across. On the pop (1.1 au; shared 0.7) both ears
snap to the upright `PERK` pose with a 10% stretch and the teeth flash 0.8
open. The free (left) fist comes up under the teeth, not to the chin
(`ARM_CHIN`). With a sign up only the sniff, the teeth and the head show (the
ears are swept).

### `scramble-run` — `_scramble_run`, 0.5 s loop (12 frames)

Calls `clips_shared._scramble_run` for the body, so the body is the shared run
exactly and cannot drift from it, then adds: ears streaming back (root 60 deg
back, tip 20 more) and fluttering at the stride's pace, tips trailing, the two
ears out of step; the tail up and bobbing; the teeth jolting 0.4 open with each
footfall. Not done: a rabbit-style bounding gallop — a rework, not a cheap
gain, and `enter-hop` already is the rabbit's hop.

### Skipped

- `point`, `indicate-region`: not part of this pass (arm clips; unchanged
  since FR-E-rabbit.md, still not reviewed against the wider head).
- Nothing else among the five was skipped; each gains from the ears or the
  muzzle.

## 3. Small touches in existing rabbit clips

| clip | added |
|---|---|
| `eager-idle` | the nose twitches twice with each of the testing ear's two snaps, rocking toward that ear (8 deg, flare 0.8). No teeth. |
| `enter-hop` | the teeth jolt 0.6 open on the landing |
| `hop-back` | teeth jolt 0.5 on the landing; two nose twitches with the tail wag (t 0.62-0.90) |
| `celebrate` | mouth open in the air (0.85), nose flared and rocking with the cheer |
| `react-positive` | mouth open in the air (0.75), nose flared |

Bodies, ears and timings of these five are otherwise as FR-E-rabbit.md left
them.

## 4. Two muzzle one-shots (add-on clips; NOT wired in the runtime)

- `nose-twitch` (0.5 s): two twitches, the second smaller. Keys `muzzle` only.
- `teeth-chatter` (0.5833 s): four uneven syllables. Keys `teeth` and `muzzle`.

Both are `channel: "addon"`, not held, rest at both ends. They exist so the
runtime can layer a sniff over the shared `idle` (which the rabbit does not
replace and which therefore never moves the muzzle), or a word over a sign
hold, without changing the body clip. **The runtime cannot layer them today**:
`FamilyCharacter` layers only sign clips (`playSign`) and sign companions
(clips with `sign_hand`). A general "play this add-on clip over the body clip"
call is a runtime change and was not made here (out of scope for this pass).
Until then they can only be seen in the clip viewer.

## 5. For the owner to judge

1. Is the open mouth big enough at stage size (about 8 px)? `TEETH_DROP` and
   `TEETH_LONG` are the two numbers; more than about 1.2 au of plain drop
   detaches the tabs from the visor in side view, and at full drop the white
   tabs already reach the white chest plate when the head is level.
2. `speak` now reads as talking, not as the wordless "offer". If a silent
   offer is still wanted for some moments, it needs its own clip name.
3. `react-concern` no longer brings the hands to the chin (they would hide
   the mouth); the fists are wrung at the chest.
4. Whether to add the runtime layer for `nose-twitch` / `teeth-chatter`
   (section 4).
5. Blender stills show the screen mouth (the smile); the runtime hides it
   (`face.screen_mouth: false`). Judge the mouth from the viewer stills.

## 6. Tests

`packages/stage/src/rabbit-glb.test.ts` changes, all following from the above:

- `OWN_CLIPS` lists the seven new clips; `REPLACED` is the eight names;
  `ADDON_NODES` and the add-on bone list include `muzzle` and `teeth`; the
  "keys the ears in its own body clips" check covers the five new body clips.
- **One floor re-read, not loosened in meaning.** "at least 20 clips in common
  with the chick after leaving out what either replaces" was written when the
  rabbit replaced three clips. The rabbit now replaces eight, leaving 17
  before the chick's. Following FR-3a ("the floor becomes the contract's
  own"), the check is now: at least the 15 always-shared clips, and each of
  those 15 by name is in the compared set. The byte comparison itself
  (`compareSharedClips` empty) is unchanged.
- New: `teeth` is a child of `muzzle`, `muzzle` of `head`; the teeth are keyed
  in nine own body clips and the muzzle in six; the two one-shots key only
  `muzzle` / `teeth`, are `addon` and not held; and **no clip ever raises the
  muzzle or the teeth above rest or scales the muzzle taller** (rule 1 and 2
  of section 1, read from the GLB's tracks).

Results (in `packages/stage`, on the committed GLB):

| Suite | Result |
|---|---|
| `npx tsc --noEmit` | exit 0 |
| `npx vitest run` | 283 passed, 0 failed, 15 files; includes the rabbit's two-builds-identical-bytes check, `card-clear.test.ts` (rabbit: 0 covered) and the chick's, crocodile's and mannequin's GLB tests |
| `STAGE_PORT=5187 FAMILY_CHARACTERS=rabbit FAMILY_READY_CHARACTERS=rabbit npx playwright test e2e/family.spec.ts e2e/family-ready.spec.ts e2e/viewer.spec.ts` | 16 passed, 0 failed, first run, 24.0 min (machine load about 37); no re-run was needed |

The e2e rewrote ten committed pictures under `docs/completion/FR-shots/rabbit/`
(`a2-*`, `a3-after-flip`, `a4-*`, `c1-long-answer`); they belong to earlier
passes and were restored with `git checkout`. `e2e/lineup.spec.ts` was not run.

## 7. Stills (`docs/completion/FR-shots/mouth-rabbit/`)

From the clip viewer (`packages/stage/test-page/viewer.html?character=rabbit`,
yaw 20; the runtime's look, no screen mouth). "close" is the viewer's close-up
zoom cropped to the muzzle; "stage" is stage size captured at 3x pixel density.

- `viewer-speak-close.png`, `viewer-speak-stage.png`: `speak` at 0, 0.20,
  0.42, 0.62, 0.87, 1.12, 1.62, 2.08 s (rest of the loop, syllable 1, between
  syllables, syllable 3, syllable 4, the breath's twitch, syllable 6, syllable 8).
- `viewer-speak-with-sign.png`: `speak` at 0.20, 0.87, 1.62 s with a sign in
  the right hand: the ears are held in `ears-sweep`, the teeth and nose talk.
- `viewer-reactions-close.png`, `viewer-reactions-stage.png`, row by row:
  `react-surprise` 0.125 s; `react-concern` 0.36 and 0.60 s; `change-of-mind`
  0.25 s (the think) and 0.60 s (the pop); `scramble-run` 0.125 s (yaw 35);
  `nose-twitch` 0.135 s; `teeth-chatter` 0.075 s; `eager-idle` 0.39 s.

From Blender (pose functions, not the GLB; these show the screen mouth, which
the runtime hides):

- `blender-speak-face.png` (rest, then seven `speak` frames),
  `blender-speak-body.png` (eleven frames round the loop).
- `blender-reactions-face.png`: `react-surprise`, `react-concern` x2,
  `change-of-mind` x2, `nose-twitch`, `teeth-chatter`, `eager-idle`.
- `blender-reactions-body.png` (`react-concern` x5, `change-of-mind` x5),
  `blender-surprise-scramble-body.png`.

Seen in the viewer stills and not changed: with the sign box ticked the
viewer's pole crosses in front of the face at yaw 20; that is the viewer's
camera angle and the sign's tilt, not this pass.

## 8. What remains

- The runtime layer for add-on one-shots (section 4).
- `renders/sheet-rest.jpg`, `sheet-own-clips-*.jpg`, `sheet-sign.jpg` and the
  `stage-size-beside-hazbot*.png` pictures under `assets/family/rabbit/renders/`
  were made by hand in earlier passes and were NOT remade; the model's rest
  look is unchanged, so they are still right except that they predate the
  new clips. Every other file under `renders/` was rewritten by the build.
  `renders/frames/react-surprise-04.png` was replaced by `-03` (the spec's
  frame for that clip moved from 0.5 to 0.43, the held pose).
- The five new body clips were judged from Blender stills and the clip viewer
  stills listed above, not from a recording at speed on a real GPU.
