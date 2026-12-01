# FR-A — correctness and loose ends (tasks A1–A5), and FR-4 / sign companions

Family-ready pass, governing plan
`docs/plans/2026-11-20-002-feat-hazbot-family-rig-plan.md` ("Family-ready pass",
decisions FR-1..FR-9a). Built by the Opus 5.5 orchestrator on branch
`family-fr-a` (worktree `/Users/chaddorsey/.hazbot-worktrees/fr-a`),
2026-11-29/30. Tests: `packages/stage/src/family-ready.test.ts` (Node),
`packages/stage/e2e/family-ready.spec.ts` (stage). Shots from the e2e:
`docs/completion/FR-shots/<id>/a2-*, a3-*, a4-*, c1-*`.

## A2 — merge `main` into `family`, gaze on the family

- `main` at `812ee9f` merged INTO `family` as `377fa04`; no conflicts.
- Baseline on `family` after the merge (all four characters):
  **37 passed, 3 failed** — the three failures are exactly the known 3×1
  tilted-board measure (F2-a), same values as before (chick −7.74 px). The
  count is 40, not the handoff's 38, because `main` added
  `e2e/gaze-shots.spec.ts` and `e2e/float-shots.spec.ts`.
- Gaze (`main`'s `e294127`) on chick, crocodile, rabbit, mannequin, measured
  in each character's own head frame (Node): side cap 0.1208 of the eye
  spacing (Hazbot's 1.8/14.9), up 0.0470, down 0.0805 — identical on all
  four, so the caps scale; both eyes move by the same vector (< 1e-6); slid
  eyes stay inside the screen glass with margins 0.48 au side, 2.45 up,
  5.90 down (Hazbot's own doc gives 0.5 au at the side). Card shown: a gaze
  keeps eyes, brows and mouth at scale 0; hiding the card brings the slid
  eyes back. On the stage (e2e A2) eye centres stay ≥ 11 px inside the visor
  rectangle in every direction (crocodile numbers; all three pass).

## A1 / FR-1 — level boards

`SignProp.level()` (`packages/stage/src/sign-prop.ts`) turns the board in its
own plane against the pole's lean, fully when the pole is within 25° of
upright, blending back to following the pole by 50° (so it never spins at the
start of `produce-sign`). Measured: board top edge level within 0.00001° in
the hold, all three animals, either hand. **The F2 3×1 width check, unchanged,
now passes on every character** (first time; it failed on every run before).

## A5 / FR-2 — upper-body bob

`FamilyCharacter.bobUpperBodyOnly()`: Character's ambient bob lift is taken
off the model and given to the `torso` bone in the hips' frame; last frame's
offset is removed before the mixer runs (same pattern as `unGazeHead`). Not
during a `moveTo`/`enter`. Hazbot unchanged (`character.ts` not edited).
Node: feet move < 0.01 px against a bob-free twin over 4 s; the head still
bobs (> 0.3 px span). The line-up's reduced-motion workaround (F6-a) is left
in place; its threshold is unchanged.

## A3 — untested runtime paths

- On the stage, every animal: `rest`, `raise`, `flip` each resolve; grip
  within 1 px of the socket throughout (measured 0); no board–visor overlap;
  end states rest / hold / hold+flipped.
- **The suspected "stow during a held point leaves the arm at rest" bug was
  real**: 97.7° off with the sign in the left hand, 8.7° in the right. Cause:
  three.js `PropertyMixer.apply` writes a bone only when its mixed value
  changed since the previous frame; a held (clamped) body pose never changes,
  so a bone the sign player handed back stayed where the sign left it. Fix:
  `FamilyCharacter.remixNext()` puts a finite sentinel in both accumulator
  regions of the binding (NaN would poison `accu × 0 + original`), so the
  body mixer rewrites it next frame. Reads three.js's private `_bindings`;
  the A3 test fails if that ever changes. After the fix: < 0.5° both hands.
- Prop clips on the stage: the chick's `enter-drop` shows the eggshell
  (prop scale reaches 1) and `hatch` runs (e2e A4).

## A4 — entrances move the character

- Sidecar contract key `travel` = `{forward, up, window}` (GLB units per play
  of the clip, over a 0..1 clip-time window), check C-TRAVEL-1; the old
  free-text `moves` note is rejected (C-TRAVEL-2). Values: rabbit
  `enter-hop` forward 1.7267 in [0.12, 0.74] (1.4 body widths), `hop-back`
  −0.6167 in [0.24, 0.56]; crocodile `enter-slide` 1.6 in [0, 1]; chick
  `enter-drop` up −5.0 in [0, 1]. GLBs byte-identical when added.
- `FamilyCharacter.enter(px, py)`: starts off the nearer side edge (or above
  the top for a vertical entrance), plays the entrance loop a whole number of
  cycles (distance / stride, rounded; stride stretched to fit) so it lands
  exactly on its mark, then the follow-up (`from` = entrance, `to` = rest:
  `prone-to-stand`, `hatch`). A clip with travel played any other way (e.g.
  `play("hop-back")`) carries the character by its own vector.
- Stage: all three land within 1 px of the mark (measured 0), starting
  off-stage; the rabbit's crouch and landing do not skate (Node).
- Left for D3 (deferred, FR-8): a falling egg with acceleration and a bounce
  (chick agent's note in `FR-E-chick.md`).

## FR-3 — per-character arm clips

`FAMILY_REPLACEABLE_CLIPS` in `packages/stage/src/family-contract.ts`
(contract check C-OVR-4), mirrored in `build_character.py`. FR-3a: GLB test
floors follow the contract (the 20 shared clips outside the list are always
common).

## FR-4 / FR-4a — right hand by mirroring at load

`mirrorClip()` in `family-character.ts` builds `point-mirror`,
`indicate-region-mirror`, `look-at-neighbour-mirror` in model space with a
per-bone rest correction, baking every bone below a mirrored bone except
unkeyed face nodes (the crocodile's tail tip was 0.25 units off before that).
Every bone lands within 1e-4 GLB units of its opposite's reflection, all four
characters, including the crocodile's own `point`. `gestureSide()` picks the
free arm when a sign is up, else the arm on the target's side;
`pointAt`/`indicateAt` use it; `lookAtNeighbour("left" | "right")`.

## Sign companions (the rabbit's ear sweep)

A clip with sidecar `sign_hand` is held as the top layer while a sign is up
in that hand (`ears-sweep` right, `ears-sweep-left` left): starts with the
sign, holds its last frame in every sign state, cross-fades 0.25 s at the
hand-over, fades out 0.3 s on stow, instant under reduced motion. Node: held
ears match the clip's end pose to 0.01° over `eager-idle`; after stow the
ears match a never-signed twin to 0.01°.
