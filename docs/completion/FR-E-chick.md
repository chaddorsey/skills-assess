# FR-E — the chick, family-ready character pass

Done 2026-11-30 by the chick agent (Fable 5.2) in the worktree
`/Users/chaddorsey/.hazbot-worktrees/fr-chick`, branch `family-fr-chick`.
Governing plan: `docs/plans/2026-11-20-002-feat-hazbot-family-rig-plan.md`,
section "Family-ready pass" (FR-1..FR-8); task list `docs/HANDOFF-FAMILY-READY.md`
section E. Read `docs/completion/F3.md` first; this note only adds to it. A
deliberately narrow pass. "Ran" means run in this session.

## Commits

1. `73183d3` — renders only, rebuilt after the beak and jaw were lowered 1.6 au
   (commit `fd66c13`). GLB, `clips.json`, `manifest.json` unchanged by it. This
   is the "before" of every pair below.
2. The commit that carries this note — everything else here.

## Item 1 — arm clips (FR-3): own `celebrate` and `react-positive`. DONE

**Why the shared clips fail.** Shoulders are at 9 au out, 25.4 au up; the skull
(centre 5.5 au behind the neck, 44 au up, half-width 21, half-height 17,
exponent 2.6) starts 27 au up. The shared V aims the lower arm at
`(0.1, 0.45, 1.0)`: straight into the skull. The whole arm is 20.4 au long, so
it cannot reach round the head either.

**What was authored** (`assets/family/blender/clips_chick.py`):
- `WING_UP = ((0.25, 0.95, 0.15), (0.34, 0.73, 0.59), (0.20, 0.50, 0.85))` —
  upper arm, forearm, hand directions (front, out, up), left side. The upper arm
  goes out under the head and 4 au forward; forearm and hand turn up only beyond
  the head's side, where skull and visor block are at most about 16 au wide.
  This is the highest V found that clears the head from front, side, back and
  three-quarter.
- `WING_OUT = ((0.10, 0.99, -0.12), (0.12, 0.98, 0.10), (0.10, 0.93, 0.35))` —
  the down-stroke, wings straight out.
- `_celebrate` (1.6 s, not looped, as the shared clip): hips and legs copied
  from `clips_shared._celebrate` (two jumps, the second higher with the kick;
  same heights and times). Wings flap four times between `WING_OUT` and
  `WING_UP`, up at the top of each jump. Added: beak open while in the air,
  tuft and tail going, the cap lagging each jump, head back 8°.
- `_react_positive` (1.0 s, not looped): hips and legs copied from
  `clips_shared._react_positive`. Wings flung to `WING_UP` with one small beat
  at the top; one cheep; tuft, tail, cap.
- `hop_legs` is a copy of `clips_shared._hop_legs` (not imported: an own clip
  should not change when the shared file does).
- Both are `signature` clips (they key `jaw`, `tuft`, `tail_1`, `eggshell_cap`).
  Manifest `replaces_shared` is now `["react-positive", "celebrate", "eager-idle"]`.

**It does not read as "arms over the head" and cannot.** It reads as a chick
flapping for joy with its wings in a wide low V. Judged in the clip viewer at
stage size and close up, front and three-quarter (yaw 35): no intersection with
head, cap or visor in any of 14 + 10 frames; the wings are visible in every
frame (before: gone inside the head). The face is never covered.

Shots: `docs/completion/FR-shots/chick/E1-celebrate-before-after.png` (before |
after, wings up | after, wings out), `E1-react-positive-before-after.png`,
`E1-celebrate-stage-size-strip.png` (14 frames from the viewer at stage size).

Rejected: wings raised in FRONT of the head beside the visor (clear of the
skull, but from three-quarter the near wing covers part of the screen); a
steeper V (the wrist enters the skull above about 30° over horizontal).

Not looked at: `react-surprise` (shared, not replaceable under FR-3; F3.md
suspected the same sinking). `point` and `indicate-region` were not replaced.

## Item 2 — `hatch`, the toe through the shell wall. DONE

`_hatch` unfolded the legs (`LEG_FOLD` to `LEG_HANG`) over the first 40 % of the
flight, while the lower shell was still round them; at frame 13 of 24 the
splayed toes came through its wall. Now the legs stay folded until the shell has
left (it leaves at t = 0.52): `LEG_FOLD -> LEG_HANG` runs over k = 0.3..0.6 of
the flight (was 0..0.4) and `LEG_HANG -> LEG_REST` over 0.6..1 (was 0.4..1). No
duration, `travel` or shell change. Frames 12 to 18 looked at from four sides:
no toe; and in those views the legs no longer pass through the shell as it is
knocked away (F3.md problem 4, second half): they are tucked on the belly above it.

Shot: `E2-hatch-toe-before-after.png` (frame 13 before | frame 13 after | frame
14 after).

Remains, not fixed: during the peek's look to the side (frames 7 to 9) the side
of the head (the yellow ear bolt) shows through the lower shell's rim on the
side the head rolls toward. One frame at stage size, a few pixels. Seen in
`E10-hatch-stage-size-strip.png`, frame 8. It was there before this pass.

## Item 3 — optional model changes (E5). NOT DONE, on purpose

Judged at stage size (the chick is about 120 px tall in the viewer):
- **Feet larger**: they already read as orange bird feet. Longer toes would
  need `TOE` in `eager-idle` and the folded pose inside the egg re-fitted (the
  toe-through-the-shell defect is exactly that fit). Not clearly worth it.
- **Wings as feathered arms**: a wing is about 12 px long at stage size; more
  feather detail would not be seen. With the new clips they flap, which says
  "wing" better than modelling would.
- **Side spikes on the cap**: the brim already reaches 25 au and the sign pole
  stands 23 au out, cleared only by the 9° tilt (F3.md problem 1). Longer side
  teeth would put the pole back into the cap. Not worth the risk.

## Item 4 — own clips in motion (E10)

Watched `egg-wobble`, `hatch`, `enter-drop` frame by frame in
`packages/stage/test-page/viewer.html` (every frame, close-up and stage size).
Strips: `E10-egg-wobble-strip.png`, `E10-hatch-strip.png`,
`E10-hatch-stage-size-strip.png`.

**Timing: the authored (slower) lengths are right. Keep time scale 1.**
- `hatch` (1.0 s): the head rises over 6 frames, looks each way over 4, pops
  over 3, lands at frame 19, settles by 24. At time scale 2 the peek and both
  looks together last 5 displayed frames; the eyes over the rim, which is the
  point of the clip, would not be seen at stage size.
- `egg-wobble` (0.79 s): squash, bounce, second squash, two rocks. At time scale
  2 each rock is 2 to 3 frames: a shiver, not a wobble.

**`enter-drop`, note for the orchestrator (not faked in the clip).** The runtime
carries the egg at a constant -5 GLB units per 0.5 s loop. Two things would
make it a fall:
1. *Acceleration.* Height above the landing point should go as `h * (1 - u*u)`
   for u = 0..1 over the fall (starts slow, arrives fastest), not `h * (1 - u)`.
   The clip's `travel` (`up: -5`, window `[0, 1]`) stays the mean rate.
2. *A bounce on landing.* `egg-wobble` has the squash (clip time 0 to 0.13 s)
   and a lift of its own between 0.10 s and 0.29 s, but that lift is 4.5 au
   (0.085 GLB units at scale 0.62, about 4 px at stage size): felt, not seen.
   If a visible bounce is wanted, the runtime should add a hop of about 0.3 to
   0.4 GLB units, a half-sine over `egg-wobble` 0.10 s..0.29 s, so it sits on
   the clip's own lift and the second squash at 0.27 s is its landing.
Neither needs a new key in the clip.

## Reported, not changed

- **Brows**: still about 1 px at 0.62 scale (F3-d). Face untouched.
- **Cap's front tooth tip** touches the pictogram card's top edge: untouched
  (open owner question). Beak and jaw untouched; `card-clear.test.ts` passes.

## Tests (ran)

In `packages/stage`, on the final GLB (825,428 bytes):
- `npx tsc --noEmit`: exit 0.
- `npx vitest run`: **235 passed, 2 failed, 1 skipped** (14 files). The chick's
  file and `card-clear.test.ts` pass. The two failures are in files this pass
  may not edit and are caused by the chick now replacing two more shared clips:
  1. `src/crocodile-glb.test.ts`, "holds every shared clip that neither it nor
     the chick replaces byte-identical to the chick's":
     `expect(shared.length).toBeGreaterThanOrEqual(24)` gets 22. The floor
     predates FR-3.
  2. `src/rabbit-glb.test.ts`, "holds every shared clip it does not replace
     byte-identical to the mannequin's and the chick's": it compares the chick's
     `celebrate` and `react-positive` with the rabbit's because it filters only
     on the rabbit's `replaces_shared`. It needs the crocodile test's filter
     (`&& !chickSidecar.replaces_shared.includes(n)`).
  Both need the orchestrator (or the owner of those files); neither is a defect
  in a GLB. Until then `npx vitest run` is red on this branch.
- `STAGE_PORT=5185 FAMILY_CHARACTERS=chick npx playwright test e2e/family.spec.ts`: 7 passed.
- `STAGE_PORT=5185 FAMILY_READY_CHARACTERS=chick npx playwright test e2e/family-ready.spec.ts`: 3 passed.
- `STAGE_PORT=5185 npx playwright test e2e/lineup.spec.ts`: 1 passed.
  `docs/completion/F6-lineup.png` restored with `git checkout --`.

**Change to `packages/stage/src/chick-glb.test.ts`, to be read with suspicion.**
`OWN_CLIPS` gained `celebrate` and `react-positive`. The test "replaces no
shared clip but eager-idle" is now "replaces eager-idle, celebrate and
react-positive and no other shared clip" and asserts that exact list. In the
byte-identity test, `expect(shared.length).toBeGreaterThanOrEqual(24)` was
removed and `toBe(25 - sidecar.replaces_shared.length)` became `toBe(22)`:
the 24 floor cannot hold once FR-3's clips are replaced. The count is now exact
rather than a floor, but it is lower than 24, and the brief says never to
loosen a threshold: the orchestrator should confirm this reading of FR-3.

## Owner questions

1. Is a wide low V with flapping acceptable as the chick's "celebrate"? Arms
   over the head are not possible with this head on this skeleton.
2. Unchanged from before: the brows at 0.62 scale; the cap's front tooth tip on
   the card's top edge.
