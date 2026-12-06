# Family landing fix: the rabbit stays on its slot after entering (completion note)

Closes the open fault "the family's rabbit lands away from its slot" (`docs/completion/HANDOFF-2026-12-05.md`, "Open
faults"; `docs/completion/E2E-GATE-2026-12-05.md`, "family, both 'family centre stage' tests (line 67)"), which is the
plan-008 open item in `docs/completion/008-A2-A3.md` ("`family.spec.ts` is flaky at its 'feet within 1 px of the slot
after enter' check"). Done 2026-12-05 by a build agent (Claude Fable 5.2) for the orchestrator, worktree
`/Users/chaddorsey/.hazbot-worktrees/r1`, branch `family-landing`, cut from `flood-engine` at `2075bfb`. Fix commit
`b86771f`. No push, no remote, no network, no model API, no spending, no student data. Browser runs only through
`tools/e2e/run-queue.sh`, Chrome native.

## Outcome

Done, no bail-out. The cause named in the gate note was a hypothesis; it is **confirmed**, on a clock the test
controls, and the fix removes the cause (nothing is snapped to the slot after the landing). No spec, expected value or
bound was edited. No product decision was needed: `enter`'s contract already says what "landed" means ("land with the
foot point at (px, py)", `packages/stage/src/family-character.ts`), and the path code already puts the root exactly on
the mark at the end of the last cycle; the drift came after that, from a second code path.

## The mechanism, with its evidence

`FamilyCharacter.stepTravel` (`packages/stage/src/family-character.ts`) moves the root for a clip that has a sidecar
`travel`, in one of two ways each frame:

- **path**: while `enter()` or `leave()` has a path on the clip, the root is interpolated from the start to the mark,
  and at the last wrap of the loop it is copied onto the mark and the path ends (`endPath(true)`);
- **free**: otherwise, any running travel clip moves the root by its own vector along the facing, times how far the
  clip's time moved through its travel window that frame, times the clip's effective weight.

When the path ends, `enter()` goes on in the same frame and starts the base clip from before:
`this.setBase(prevBase, then ? 0 : 0.2)`. The rabbit's entrance `enter-hop` has no follow-up clip (`followUpOf` is
null), so its fade is 0.2 s: `enter-hop` keeps running for 0.2 s at a weight falling from 1 to 0. The path is gone, so
for those frames `stepTravel` takes the **free** branch and carries the rabbit on, in the direction it was hopping.
The crocodile (`enter-slide`, follow-up `prone-to-stand`) and the chick (`enter-drop`, follow-up `hatch`) change clip
with fade 0, the entrance clip is disabled on the next frame, and they do not drift. That is why only the rabbit was
off its slot in the gate note's probe (indices 2 and 4 of `chick,crocodile,rabbit,chick,rabbit`), and why it was off
to the left for a rabbit that entered from the right.

Why the size depends on frame timing and not on the slot. `enter-hop` lasts 0.5 s and travels only in the window
0.12 to 0.74 of the clip (`assets/family/rabbit/manifest.json`: `forward` 1.7267 GLB units a cycle). The 0.2 s fade
covers clip time 0 to 0.4 after the landing wrap, so the fading clip passes through the first 45% of its travel window
while its weight falls. The drift is the sum over the fade's frames of (window fraction crossed that frame) x (weight
that frame) x (stride). With many short frames the sum settles near one value (constant, every run: native Chrome);
with few long frames the weight reaches 0 after one or two steps and most of the window is crossed at weight near 0,
or the landing wrap itself falls late in the clip (small, and different run to run: the slow, translated Chrome, 1.7
to 5.7 px). The slot's position does not enter the sum.

Measured, before the fix, with the new unit test (real rabbit GLB, stand-in stage at 40 px a unit, where one
`enter-hop` stride is 138.1 px; `enter(900, 600)`, then one more second of frames; worst distance of the foot point
from (900, 600) after `enter` had resolved `true` exactly on the mark):

| Frames a second | Worst drift, px | In strides |
|---|---|---|
| 240 | 16.61 | 0.120 |
| 120 | 14.80 | 0.107 |
| 60 | 18.15 | 0.131 |
| 30 | 20.25 | 0.147 |
| 10 | 5.24 | 0.038 |

All five failed the 1 px bound before the fix; all five pass after it. The pattern matches the record: 16.9 px on
every run under native Chrome (`E2E-GATE-2026-12-05.md`), 1.7 to 5.7 px and intermittent under the slow Chrome
(`008-A2-A3.md`). The existing unit test "rabbit: enter() plays enter-hop from off-stage, lands exactly on the mark"
(`packages/stage/src/family-ready.test.ts`) did not catch it because it reads the foot point at the moment `enter`
resolves, before the fade.

## The fix

`packages/stage/src/family-character.ts`, commit `b86771f`. A clip whose path has ended on its mark carries the
character no further for the rest of that play: `stepTravel` records the clip in a private set `pathSpent` when it
ends the path as landed, and the free branch skips a clip in that set. The clip leaves the set when it stops running
(the fade's end disables it), when it is started again (`play` or `setBase` on it), or when a new path runs on it.
The section comment "travel (task A4)" now states the rule.

Rejected, and why:
- **Copy the root onto the mark after the fade** (the gate note's second suggestion): hides the drift, and the rabbit
  would visibly slide 17 px and jump back. The brief forbids it without evidence that the design intends a snap.
- **Change the rabbit's landing fade from 0.2 s to 0**: removes the drift but changes how the landing looks (the pose
  would pop from the hop to the base clip); the 0.2 s cross-fade is authored behaviour and is unchanged.
- **Scale free travel differently, or change `Character`**: free travel for a clip played on its own (`play("hop-back")`)
  is unchanged, and `packages/stage/src/character.ts` (Hazbot's own class) is not touched.

What does not change: the path itself (same frames, same positions up to and including the landing), `leave()` (its
path ends with the character hidden and the clip replaced with fade 0), free travel of any clip started on its own,
Hazbot, any simulation. An `enter()` superseded mid-path (`endPath(false)`: `stop`, `moveTo`, another `enter`) is as
before.

## Files

| File | Change |
|---|---|
| `packages/stage/src/family-character.ts` | `pathSpent`; `stepTravel` sets, honours and clears it; `play` and `setBase` overrides clear it; comment |
| `packages/stage/src/family-ready.test.ts` | + 5 tests, "rabbit: stays on its mark after enter() resolves, while enter-hop fades out (N frames a second)", N = 240, 120, 60, 30, 10 |
| `docs/completion/FAMILY-LANDING-FIX.md` | this note |
| `docs/completion/008-A2-A3.md` | one line on the open item, naming this note and the commit |

## Commands, exit codes, counts (all at `b86771f`)

| Command | Result |
|---|---|
| `npx tsc --noEmit -p .` in `packages/contracts`, `packages/sim-host`, `packages/stage`, `packages/reporting`, `apps/activity` | exit 0, all five |
| `npx vitest run` in `packages/contracts` | 53 passed |
| same, `packages/sim-host` | 167 passed |
| same, `packages/reporting` | 148 passed |
| same, `packages/stage` | 341 passed (336 + the 5 new), 16 files |
| `packages/stage`, the 5 new tests before the fix (`-t "stays on its mark"`) | 5 failed (table above) |
| `npm run -s test:scripts` | exit 0, 245 pass, 0 fail |
| `node scripts/check-no-notify.mjs` | exit 0 |
| `node scripts/pedagogy-check.mjs` | exit 0, "21 check(s) passed, 0 skipped" |
| `node scripts/pedagogy-surface.mjs --check` | exit 0 |
| gate C: `cd apps/activity && HAZBOT_WRITE_FIXTURES=1 npx vitest run --maxWorkers=3` | exit 0, 3086 passed, 6 skipped (177 files) |
| then `git diff --exit-code -- fixtures/` | exit 0 (empty) |
| `cd apps/activity && REPLAY_OUT=<scratch>/replay.json npm run -s replay` | exit 0, sha1 `2ffbf03f03320221154b8e06492be1657bc37c1d` |

The activity suite was run once, with `HAZBOT_WRITE_FIXTURES=1` (the gate C run); it was not run a second time
without the variable.

## Browser runs (`PORT=5351 tools/e2e/run-queue.sh <label> <spec>`, native Chrome, default renderer, 1 worker)

Summaries in `/tmp/hazbot-e2e/e2e-<label>-summary.txt`. Every spec unedited (`git diff 2075bfb -- apps/activity/e2e`
is empty).

| Label | Spec | Result | Load average, start -> end |
|---|---|---|---|
| fam-fix1 | family | exit 0, 3 passed (36.5 s) | 9.25 -> 17.70 |
| fam-fix2 | family | exit 0, 3 passed (28.8 s) | 17.70 -> 24.62 |
| fam-fix3 | family | exit 0, 3 passed (27.2 s) | 18.56 -> 13.98 |
| fam-others | family-huddle | exit 0, 2 passed (34.2 s) | 13.98 -> 9.84 |
| fam-others | family-pages | exit 0, 6 passed (5.4 min) | 9.77 -> 3.08 |
| fam-others | family-pages-long | exit 0, 7 passed (5.2 min) | 3.51 -> 4.75 |
| fam-others | flood-resources | exit 0, 2 passed (18.4 s) | 5.66 -> 5.48 |
| fam-others | statement-family | exit 0, 1 passed (1.3 min) | 4.53 -> 4.77 |
| fam-others | family-actions | exit 0, 2 passed (15.2 s) | 4.59 -> 4.87 |
| fam-others | family-demo | exit 0, 1 passed (24.2 s) | 4.48 -> 4.70 |
| fam-others | family-c2 | exit 0, 3 passed (37.7 s) | 4.05 -> 3.43 |
| fam-others | family-c4 | exit 0, 1 passed (13.4 s) | 4.68 -> 4.37 |
| fam-others | inspector-family | exit 0, 1 passed (10.2 s) | 3.77 -> 3.95 |

The load during the three `family` runs was this agent's own unit-test gates running beside the queue.

How the other specs were found: `grep -lE family apps/activity/e2e/*.spec.ts` gives 14 files; the 10 above are the
ones that bring the family on (`enter`, `familyEnter` or a deliberation) and read `feet()`, `slots()`, boards or
positions derived from them, plus `family-c2` and `inspector-family`, which the gate note lists for a rerun. The other
three contain the word but no sibling and were not run: `claims-demo` (the `family` switch is off), `flood-map-probe`
("colour family"), `replay` (browser engine family). `flood-resources.spec.ts` says in its own header
that it does not read the family's feet, because of this fault; it was run and left as written.

The runs rewrote 27 tracked screenshots under `docs/completion/`; all 27 were restored with `git checkout --` and none
is committed.

## Done-when

1. **A new unit test in `packages/stage` fails before the fix and passes after, reproducing the drift within the
   spec's 1 px bound: yes.** Five tests in `family-ready.test.ts`; before: 16.61, 14.80, 18.15, 20.25, 5.24 px; after:
   all pass (`expect(worst).toBeLessThan(1)`).
2. **`family.spec.ts` passes unedited, three counted queued runs: yes.** fam-fix1, fam-fix2, fam-fix3: 3 passed each.
3. **Every other spec that reads the family's position or feet passes unedited, one queued run each: yes.** Ten specs, one run each, all exit 0 (table above): family-huddle, family-pages,
   family-pages-long, flood-resources, statement-family, family-actions, family-demo, family-c2, family-c4,
   inspector-family.
4. **Every gate holds: yes.** Table above; no fixture or pinned value moved.

## Not verified

- The failure was not reproduced in the browser on this branch before the fix; the "before" in the browser is the gate
  note's (16.90 and 16.96 px, `gfcfam`). The "before" here is the unit test.
- The rabbit's stride in page pixels at 1280 x 800 was not measured, so the browser's 16.9 px was not converted to
  strides and compared with the unit table; the two agree in kind (constant at high frame rates, small at low), not to
  a computed figure.
- How the landing looks. No picture was compared by eye; the fix removes a 17 px slide during the 0.2 s cross-fade,
  and the cross-fade itself is unchanged.
- Software rendering, Linux, and the translated (x86_64) Chrome: no run. The unit tests cover 10 to 240 frames a
  second.
- Read from the code, not run: the case of `enter()` called while the entrance clip is already the base clip (two `enter()` calls with no base
  change between): then `prevBase` is the entrance clip, it keeps looping at full weight after landing and travels
  free, as before this fix. Not reached by any spec or by `apps/activity/src/features/family.ts`; not changed, not
  tested.
- The three `family` runs were at load averages 9 to 25, not on a quiet machine.
