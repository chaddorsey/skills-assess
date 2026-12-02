# FR-E2 crocodile: the jaw is the mouth (Fable mouth pass, 2026-11-30)

Worktree branch `family-fr-m-croc`. Governing plan:
`docs/plans/2026-11-20-002-feat-hazbot-family-rig-plan.md`, "Family-ready pass",
decisions FR-10b (four more replaceable clips) and FR-13 (the siblings show no
screen mouth; the costume piece is the mouth; `speak` becomes replaceable).
The previous crocodile pass is `docs/completion/FR-E-crocodile.md`. Built on Fable 5.2.

FR-13 supersedes line 3 of `docs/design/family/crocodile/NOTES.md` ("the snout,
teeth ... are hardware and never emote"): the bone `jaw` (child of `head`;
positive pitch opens it) now carries what a mouth would. That file is not edited
(this pass may not write under `docs/design/family/`).

Files changed: `assets/family/blender/clips_crocodile.py` (five new pose
functions, two small edits), `assets/family/crocodile/spec.json` (only
`renders.frames`: which preview frames the build draws), the build outputs under
`assets/family/crocodile/` (`crocodile.glb`, `clips.json` unchanged in content,
`manifest.json`, `renders/`), `packages/stage/src/crocodile-glb.test.ts`.
No change to `lib.py`, `build_character.py`, `clips_shared.py`, the model, the
skeleton, or any runtime file in `packages/stage/src/`. No runtime or contract
change was needed.

## 1. What was authored

All five clips that became replaceable are replaced. The crocodile now replaces
all ten names of `FAMILY_REPLACEABLE_CLIPS`; the other 15 shared clips stay
byte-identical to the mannequin's (`compareSharedClips`, asserted). Each
replacement keeps the shared row's seconds, loop flag and sidecar extras, with
channel `signature` so it may key `jaw` and `tail_1..tail_5`. Angles are degrees
of jaw pitch (0 = shut). For scale: `jaw-clack` opens 32 and 28.

| Clip | Length, loop | Function | The jaw | Also |
|---|---|---|---|---|
| `speak` | 2.5 s (60 frames), loop | `_speak` | 11 syllables in 3 phrases (`SYLLABLES`: start, length, degrees), 7 to 18 degrees, with breaths at t 0.42-0.48 and 0.81-0.85; hangs 2 degrees open inside a phrase (`PHRASES`); syllables overlap, so inside a phrase the jaw dips to 5-9 between them rather than shutting; peak 19.6; fully shut in the breaths and at both ends of the loop | The shared "offer" body (lean in, bob, hands turning over). The head lifts 0.28 degrees per degree of jaw (the mouth opens both ways); a nod, a dip and the brows on the two stresses (`STRESS`, t 0.22 and 0.607); tail in slow sway, tip flicking at each breath |
| `react-surprise` | 0.30 s (7 frames) | `_react_surprise` | drops to 26 with the pop, held, shut as it lets go | head thrown back 9 (shared: 7); arms thrown out wide past the bar ends (`STARTLE`); tail shot up stiff (`STIFF`) |
| `react-concern` | 1.2 s (29 frames) | `_react_concern` | hangs 5 open; the teeth chatter, 6 more, 3 frames a chatter, t 0.18-0.70 (small, fast, even: not speech) | shared shrink back and worried brows; hands wring low in front (`WRING`) instead of going to the chin; tail tucked round beside the left leg (`TUCK`), tip trembling |
| `change-of-mind` | 0.70 s (17 frames) | `_change_of_mind` | slides 8 open during the tilt ("hmm"), then one 15-degree clack on the pop, t 0.70-0.92 | shared head tilt and pop; the free (left) fist raised beside the jowl (`CHEER`, left arm only, as the shared clip keys only the left arm); tail tip curls up during the tilt, flicks on the pop |
| `scramble-run` | 0.48 s (12 frames), loop | `_scramble_run` | open 9, flapping +-6 twice a stride (3 to 15) | shared legs, pitch and bounce (`clips_shared._gait`, then the arms re-aimed lower and wider); tail streaming behind, whipping against each stride |

Cheap touches in existing crocodile clips (two lines of code each, nothing else moved):

- `indicate-region` (`_indicate_region`): the jaw opens to 9 round the circle
  (t 0.24-0.74) and is shut before the held open-armed end.
- `eager-idle` (`_eager_idle`): the jaw hangs 4 open while it watches to its
  left (t 0.08-0.44), shut for the look the other way and the double clack.

Left as they were, because the jaw already acts in them: `point` (6, "there!"),
`react-positive` (24 at the top of the hop), `celebrate` (30 on each jump, clack on
landing), `tail-thump` (14 on the jolt), `prone-to-stand` (12 snap), `enter-slide`
(a 0-6 flutter), `jaw-clack`.

## 2. What was skipped, and why

- No replaceable clip was skipped. Each gains from the jaw, and four of the five
  also stop an arm passing through the head (item 3).
- The other 15 shared clips (`idle`, `travel`, `look-hold`, `go-home`,
  `skid-stop`, `settle-shuffle`, `look-at-neighbour`, the seven sign clips,
  `blink`) are not replaceable, so the jaw is still in them. Candidates if the
  owner ever widens the list: `idle` (a slow breath of the jaw) and `go-home`.
- No new bones and no model change: the jaw and the tail were enough, and the
  task ruled out a big rework.
- Brow scale is never keyed; brows move by translation and rotation only
  (`lib.brows`).

## 3. Arms against the head (measured)

A probe posed every frame of a clip from its pose function and measured the gap
between arm capsules and the posed `head` and `jaw` vertices (outline hull
included); negative = the arm is inside. "upper" is the outer 55% of the upper
arm (the shoulder itself sits under the snout bar), "fore/hand" the forearm and a
5.6 au hand capsule. This probe is stricter than the one quoted in
`FR-E-crocodile.md` (which used a small sphere for the hand), so compare only
within this table. au; worst frame of the clip.

| Clip | shared: upper | shared: fore/hand | own: upper | own: fore/hand |
|---|---|---|---|---|
| `speak` | +1.32 | +0.15 | +1.39 | +1.10 |
| `react-concern` | +0.15 | -2.66 | +0.78 | +2.05 |
| `change-of-mind` | +0.79 | -2.44 | +0.79 | +1.92 |
| `scramble-run` | +0.53 | -1.59 | +0.83 | +0.44 |
| `react-surprise` | +0.55 | -0.78 | +1.29 | +3.85 |

`speak`'s forearms are held lower than the shared offer's (forearm up-component
-0.38 against -0.25): with the first values the open jaw came down onto the hands
(-0.36). `indicate-region` and `eager-idle` are unchanged by their jaw touches
(fore/hand -0.10 and +1.45 before and after; `indicate-region`'s -0.10 is the
hand under the bar end that `FR-E-crocodile.md` already reports).

## 4. Stills

`docs/completion/FR-shots/mouth-crocodile/`. `viewer-*.png` are from the clip
viewer (`packages/stage/test-page/viewer.html?character=crocodile`, the real
runtime: no screen mouth), seeked and paused, at stage size and 2x pixels;
`yaw35` is the three-quarter view, `front` is yaw 0. Seek times, seconds, left to right:

- `viewer-speak-yaw35.png`, `viewer-speak-front.png`: 0, 0.21, 0.34, 0.5, 0.6, 0.9,
  1.1, 1.37, 1.52, 1.9, 2.2 (frames 4 and 9 are the stresses; 6 is the first breath).
- `viewer-react-surprise-*.png`: 0, 0.1, 0.2, 0.26, 0.3.
- `viewer-react-concern-*.png`: 0, 0.2, 0.45, 0.5, 0.55, 0.8, 1.0, 1.2.
- `viewer-change-of-mind-*.png`: 0, 0.15, 0.3, 0.45, 0.52, 0.58, 0.64, 0.7.
- `viewer-scramble-run-yaw35.png`: 0, 0.08, 0.16, 0.24, 0.32, 0.4.
- `viewer-indicate-region-yaw35.png`: 0.3, 0.6, 0.9, 1.3, 1.6.
- `viewer-eager-idle-yaw35.png`: 0.3, 0.6, 0.9, 1.5, 1.8.

`blender-*.png` are larger Blender previews of single poses (three-quarter, front,
side or back). Blender's preview draws the screen mouth because hiding it is the
runtime's job (`ScreenCard`, manifest `face.screen_mouth: false`); ignore it there.
The build's own preview frames are in `assets/family/crocodile/renders/frames/`
(`speak-06/13/27/36`, `react-surprise-04`, `react-concern-13`,
`change-of-mind-07/14`, `scramble-run-00/03`).

## 5. Tests

Final GLB: 1,178,976 bytes (was 1,159,032; the test's limit is 1,300,000). In
`packages/stage`:

- `npx tsc --noEmit`: exit 0.
- `npx vitest run`: 15 files, 278 tests passed, 0 failed, 0 skipped. This
  includes the crocodile's two-builds-identical-bytes test (Blender run twice and
  compared with the committed files) and `card-clear.test.ts` (crocodile: 0
  samples covered).
- Stage e2e for the crocodile only:
  `STAGE_PORT=5186 FAMILY_CHARACTERS=crocodile FAMILY_READY_CHARACTERS=crocodile npx playwright test e2e/family.spec.ts e2e/family-ready.spec.ts e2e/viewer.spec.ts`:
  16 passed, 0 failed, on the first run (23.2 minutes; the machine was loaded,
  load average 20-35): 4 of `family-ready.spec.ts`, 7 of `family.spec.ts`, 5 of
  `viewer.spec.ts` (the viewer spec always loads all five characters). The e2e
  rewrote committed shots under `docs/completion/FR-shots/crocodile/` (`a2-*`,
  `a3-*`, `a4-*`, `c1-*`); they belong to earlier tasks and were restored with
  `git checkout --`, so they still show the earlier pass.

Test edits in `packages/stage/src/crocodile-glb.test.ts`, none loosening a metric:

- `OWN_CLIPS` lists the five new own clips (14 names).
- New constant `REPLACED`: `replaces_shared` must equal exactly the ten
  replaceable names (before, only "a subset of the replaceable names" was asserted).
  The existing floor (`shared.length >= 25 - FAMILY_REPLACEABLE_CLIPS.length`,
  i.e. 15) is unchanged and is now met exactly: 15 shared.
- New: the jaw is keyed in `speak` and in every reaction and gesture the
  crocodile owns; each replaced clip ends at the same time as the mannequin's
  shared clip of that name; `speak` and `scramble-run` are loops.
- New: `speak`'s widest jaw angle is over 12 degrees and under 0.7 of
  `jaw-clack`'s widest, and its first and last keys are shut (the loop closes).
- The test title "replaces no shared clip but eager-idle" is older than FR-3 and
  was left as found.

## 6. For the owner to judge

- **Is `speak` the right size?** 7 to 18 degrees per syllable, peak 19.6, against
  the clack's 32. It reads as talking in the viewer at stage size; it was judged
  from seeked frames, not from real-time playback by a person. To change it, edit
  the third number of each row of `SYLLABLES` in `clips_crocodile.py` and rebuild.
  Inside a phrase the jaw does not shut between syllables (it dips to 5-9 degrees); if a crisper chatter is wanted, shorten the second number of each row.
  The rhythm is fixed (one 2.5 s pattern); it does not follow the bubble's text.
- **`react-concern` as chattering teeth.** The hands cannot reach the chin, so
  worry is carried by the brows, a tucked tail, low wringing hands (mostly hidden
  under the snout from the front) and a chatter. If chatter reads as cold or
  comic rather than worried, the simpler version is the jaw hanging 5 degrees open
  with no chatter (delete the `chat` term in `_react_concern`).
- **`react-surprise` is 0.3 s** (the shared length, which an override should
  keep): the dropped jaw is fully open for about 0.15 s. If a longer gasp is
  wanted, that is a change to the shared clip's length for everyone, or a
  runtime hold; neither was made here.
- `change-of-mind` plays under a sign flip; it keys only the left arm, as the
  shared clip does. With the sign in the left hand the runtime's sign tracks
  own that arm; this was not exercised here beyond the e2e above.
- FR-4's right-hand mirroring (`point-right`, `indicate-region-right`) mirrors
  arm and head tracks only; the jaw pitch added to `indicate-region` is symmetric
  and plays the same in the mirrored form (the viewer e2e loads the mirrored clips).
