# FR-E2 — the chick, mouth-expressiveness pass (the beak talks)

Done 2026-11-30 by the chick agent (Fable 5.2) in the worktree
`/Users/chaddorsey/.hazbot-worktrees/fr-m-chick`, branch `family-fr-m-chick`.
Governing plan: `docs/plans/2026-11-20-002-feat-hazbot-family-rig-plan.md`,
section "Family-ready pass", decisions FR-10b, FR-10e and FR-13. Read
`docs/completion/FR-E-chick.md` (the previous chick pass) first; this note only
adds to it. "Ran" means run in this session.

## Why

FR-13 (owner, 2026-11-30): the siblings show no screen mouth; the costume piece
is the mouth. For the chick that is the beak: bone `beak` (upper beak, child of
`head`) and bone `jaw` (lower beak, child of `beak`). The owner asked that the
Fable pass give the costume mouth "the speaking and reaction movements the
screen mouth used to carry", plus cheap extra expressiveness. FR-10b and FR-13
made `react-concern`, `change-of-mind`, `react-surprise`, `scramble-run` and
`speak` replaceable (`FAMILY_REPLACEABLE_CLIPS` in
`packages/stage/src/family-contract.ts`, `REPLACEABLE` in
`assets/family/blender/build_character.py`).

## What was authored

All in `assets/family/blender/clips_chick.py`, section "the beak talks". All
five replaceable clips were replaced; none was skipped. Each keeps the shared
clip's length and loop flag (the build asserts the flag; contract C-CLIP-6
checks the length) and is a `signature` clip (it keys add-on bones).

**`gape(P, angle)` — one helper for every beak opening.** The jaw drops by
`angle` and the upper beak LIFTS by `BEAK_LIFT = 0.22` of it (so the `jaw`
bone, a child of `beak`, is turned by `1.22 * angle`). Before this pass only
the jaw moved. With the upper beak lifting as well, the opening shows from the
front (where the beak points at the viewer) and not only from the side. The
upper beak does not touch the visor at the largest gape used (30°: upper beak
up 6.6°); looked at from front, three-quarter and side.

| Clip | Length, loop | Body | Beak and other hardware |
|---|---|---|---|
| `speak` | 2.5 s, loop | the shared "offer" (`clips_shared._speak`): hips 0.6 au forward, torso 6°, the bob | 11 syllables in three phrases (5, 3, 3) with rests of 0.21 s, 0.16 s and 0.18 s (the last closes the loop). Table `SYLLABLES`: (start, length, openness) in fractions of the clip; shortest syllable 0.05 = 3 frames. Loudest gape `SPEAK_OPEN` = 22°; mid-phrase the beak never quite shuts (3.5°, `PHRASES`). One stressed syllable per phrase (`STRESS`, at 0.50 s, 1.46 s, 2.28 s): head dips 4°, brows up 0.4 au, tuft nods, and a wing gestures to `ARM_TALK` (held out, tip up): left wing on phrase 1, right on phrase 2, both on phrase 3. |
| `react-surprise` | 0.30 s, one-shot | the shared start and 0.9 au hop | beak drops open 30°, the cap jumps 3 au off the head (the 2D sheet's SURPRISED pose lifts the cap), tuft back, tail up 22°, wings straight out (`WING_OUT`/`WING_UP` mix 0.3) instead of the shared forearms-up. |
| `react-concern` | 1.2 s, one-shot | the shared shrink (hips drop 0.8 au, was 0.5), head down 7° and tilted 6°, worried brows, wings to the beak (the shared arm pose: on the chick the wing tips meet under the beak) | beak hangs 9° open and quivers ±5°, five times; tuft droops 48° forward (the sheet's DEFLATED tuft); tail droops 26°; the cap sinks 0.7 au over the brow. |
| `change-of-mind` | 0.70 s, one-shot | the shared tilt (head up-left), free LEFT wing toward the beak, then the pop | beak nearly shut while it thinks (one 5° "hm"), then one 26° cheep on the pop; tuft tips over 20° with the thought and flicks back; cap hops 0.9 au on the pop. Only the left arm is keyed, as in the shared clip. |
| `scramble-run` | 0.48 s, loop | the shared body and legs (`clips_shared._gait` with the same numbers, copied) | the wings do not pump: they are swept back (`WING_BACK`) and flap toward `WING_OUT` twice a stride; beak open 15° ± 6°; tuft streams back 30°; tail up; the cap bounces 0.5 au. |

**Small touches to existing chick clips** (no rework):
- `eager-idle`, `celebrate`, `react-positive`, `hatch` now open the beak through
  `gape`, so the upper beak lifts with every cheep (same jaw timings; the jaw
  itself opens 22 % further because it is carried by the lifted upper beak).
- `eager-idle` gained two quieter peeps at 2.24 s and 2.48 s (55 % of the first
  pair's 24°), so the beak is not silent for the last two seconds of the loop.

Nothing else changed: no mesh, bone, palette or face change
(`assets/family/chick/spec.json` gained only `renders.frames` entries for the
new clips' preview frames). `chick.glb` is 846,000 bytes (was 825,428; limit
1,300,000). Manifest `replaces_shared` is now `speak, react-positive,
react-concern, celebrate, scramble-run, eager-idle, react-surprise,
change-of-mind` (8 of the 10 replaceable; `point` and `indicate-region` stay
shared). The 15 always-shared clips are unchanged (byte-identical to the
mannequin's: asserted by `chick-glb.test.ts`).

## Rejected / not done

- A mesh change to make the open beak darker inside or show the tongue
  (the sheet has a pink tongue): not cheap, changes the look; not attempted.
- Syllables shorter than 3 frames: at 24 fps they alias to a flicker.
- Head nodding on every syllable: tried on paper only; 11 nods in 2.5 s on a
  head this size would read as shaking. One nod per phrase instead.
- `point`, `indicate-region`: no mouth content; left shared.

## Stills

`docs/completion/FR-shots/mouth-chick/`. The `*-viewer.png` strips are from the
clip viewer (`packages/stage/test-page/viewer.html?character=chick`, close-up,
yaw 35, the runtime's own rendering: no screen mouth). Frame numbers are at 24 fps.
- `speak-strip-viewer.png`: frames 0, 2, .. 58 of 60. `speak-front-viewer.png`:
  frames 4, 7, 12, 24, 35, 56 from the front.
- `react-surprise-strip-viewer.png`: frames 0..7 (the whole clip).
- `react-concern-strip-viewer.png`: frames 0, 3, .. 27.
- `change-of-mind-strip-viewer.png`: frames 0, 2, .. 16, 17.
- `scramble-run-strip-viewer.png`: frames 0..11.
- `eager-idle-cheeps-strip-viewer.png`: frames 18..34 (the two cheeps with the
  flap) and 48..60 (the two new peeps).
- `beak-closeups-blender.png`: Blender close-ups, front / three-quarter / side,
  screen mouth hidden by hand as the runtime does. Rows: idle rest | `speak` at
  0.2; `react-surprise` at 0.5 | `react-concern` at 0.5; `change-of-mind` at
  0.86 | `scramble-run` at 0.25.
The build's own preview frames are in `assets/family/chick/renders/frames/`
(those still show the screen mouth: the build's previews do not apply the
manifest's `face.screen_mouth: false`).

## Tests (ran)

In `packages/stage`:
- `npx tsc --noEmit`: exit 0.
- `npx vitest run`: **284 passed, 1 failed** (15 files). `src/chick-glb.test.ts`
  passes, including "builds to identical bytes twice, and to the committed bytes".
  The one failure is in a file this pass may not edit:
  `src/rabbit-glb.test.ts`, "holds every shared clip it does not replace
  byte-identical to the mannequin's and the chick's", line 124:
  `expect(both.length).toBeGreaterThanOrEqual(20)` gets 17. That floor of 20
  predates FR-10b and FR-13: the same test, six lines above, already says the
  always-shared set is 15. `both` is the rabbit's shared clips minus what the
  chick replaces, and the chick now replaces 8. The byte comparison on the next
  line is not reached, but the same comparison in `crocodile-glb.test.ts`
  (crocodile against chick, all clips neither replaces) passes. Fix for the
  orchestrator or the rabbit pass: make that floor 15, or assert as the
  crocodile test does that every clip outside `FAMILY_REPLACEABLE_CLIPS` is in
  `both`. Not a defect in any GLB.
- Stage e2e, chick only: see "E2E" below.

**Changes to `packages/stage/src/chick-glb.test.ts`, to be read with suspicion.**
`OWN_CLIPS` gained the five new names. `REPLACED` is now the eight names, and
the test "replaces exactly the eight shared clips in REPLACED and no other"
asserts that exact list. The count of shared clips compared with the mannequin
is `25 - REPLACED.length` = 17 (was 22), with an added floor: never fewer than
the 15 outside `FAMILY_REPLACEABLE_CLIPS` (FR-3a's reading). Added, not
loosened: "moves the beak in %s" for eight clips (jaw and upper beak are both
keyed, turn more than 1° somewhere, and end where they began) and "chatters in
speak" (at least 9 separate jaw openings above 8° in the loop; the clip has 11).

## E2E (ran)

`cd packages/stage && STAGE_PORT=5185 FAMILY_CHARACTERS=chick FAMILY_READY_CHARACTERS=chick npx playwright test e2e/family.spec.ts e2e/family-ready.spec.ts e2e/viewer.spec.ts`:
**16 passed, 0 failed** in 23.3 min on the first run (machine load about 40; no
timeouts, no re-runs): `family.spec.ts` 7, `family-ready.spec.ts` 4,
`viewer.spec.ts` 5 (all five characters). The run rewrote eight committed
screenshots under `docs/completion/FR-shots/chick/` (`a2-gaze-*.png`,
`a3-after-flip.png`, `a4-landed.png`, `c1-long-answer.png`); they belong to
earlier passes and were restored with `git checkout --`.

## For the owner to judge

1. `speak`: is three phrases in 2.5 s the right pace for a bubble? The runtime
   loops it; a long bubble repeats the same 11-syllable pattern. The rhythm is
   one table (`SYLLABLES`) and easy to change.
2. `react-surprise`: the cap leaves the head by 3 au for about 0.2 s. It is the
   sheet's SURPRISED pose, but at stage size it shows a sliver of the inside of
   the cap's rim.
3. `scramble-run` with flapping, swept-back wings instead of pumping arms: more
   chick, less "family run". No runtime code plays it on a sibling yet.
4. The open beak has no dark inside or tongue; from straight in front the gape
   reads as a darker lower beak under the upper one. A model change, not done.

## Notes for the orchestrator

- No runtime or contract change was needed.
- `rabbit-glb.test.ts` line 124 (above) must change before `npx vitest run` is
  green on any branch that carries this chick.
- The build's preview renders still draw the screen mouth on siblings
  (`build_character.py` does not read `screen_mouth`); cosmetic, previews only.
