# FR-H — the huddle before the signs (owner decision FR-16)

Plan `docs/plans/2026-11-20-002-feat-hazbot-family-rig-plan.md`, decision
FR-16 and its addendum (evidence gestures). Opus 5.5 orchestrator, branch
`family-fr-b` (worktree `~/.hazbot-worktrees/fr-b`), 2026-11-30. Clips by
three Fable 5.2 agents on `family-fr-h-{chick,crocodile,rabbit}`, merged
into `family-fr-b`.

## What it does

`deliberate(texts, { seconds?, seed?, layout? })` on the activity's family
(`apps/activity/src/features/family.ts`; debug `__hazbot.family.deliberate`,
state `__hazbot.family.deliberation()`):

1. **enter**: any shown sign is stowed; the siblings enter (or walk) to their
   slots with no signs.
2. **look** (1.5 s): two staggered glances each at the upper middle of the
   simulation; with `engine=causal` one sibling's second glance goes to the
   thinking box (the student's documentation).
3. **huddle**: they walk to spots around their common centre, spaced
   min(slot gap, 0.6 × tallest body height), and turn 0.38 π toward each
   other (`facingOverride` holds the turn). Idle accents (the rabbit's nose
   twitch) are switched off (`FamilyCharacter.idleAccents`), because the
   squabble clips key the mouths every frame (FR-H-rabbit.md point 5).
4. **squabble** (3–5 s, default 4): the seeded plan from
   `apps/activity/src/features/squabble.ts` (unit-tested in
   `squabble.test.ts`): segments of 0.6–1.3 s, the floor changing hands each
   segment, a second talker 30% of the time (the one being argued at argues
   back), listeners cutting in (40% of segments), and EVIDENCE moments about
   every 1.6 s (at least one, none in the last 0.6 s): a talker points
   (`pointAt`, held 0.9 s) or sweeps a hand (`indicateAt`) at a point of the
   simulation or the thinking box, and the others look at that point for
   0.9 s. With the thinking box on screen the first evidence moment always
   goes to it. Talkers play `squabble-talk` facing the one they argue with;
   listeners `squabble-listen` facing and watching the talker; cut-ins
   `squabble-interject`. Fallbacks for a GLB without them (the mannequin):
   `speak`, `eager-idle`, `react-surprise`. No bubbles, no sound.
5. **emerge**: back to the slots, facing the viewer, gaze cleared.
6. **signs**: produced in the stagger layout (FR-12) at one shared size,
   150 ms apart.

Reduced motion: enter (instant), a 0.4 s pause, the signs.

## The clips (Fable)

| sibling | commit | talk / listen / interject | GLB bytes (before) | animation bytes | note |
|---|---|---|---|---|---|
| chick | `ca7c0ac` | 2.0 s loop / 2.0 s loop / 0.625 s | 900,736 (846,000) | 194,548 | `FR-H-chick.md` |
| crocodile | `44d3996` | 2.0 / 2.0 / 0.625 | 1,236,680 (1,178,976) | 205,300 | `FR-H-crocodile.md` |
| rabbit | `0d56a13` | 2.0 / 2.0 / 0.583 | 1,007,528 (939,236) | 225,868 | `FR-H-rabbit.md` |

All three are sidecar channel `signature` (they key add-on bones: beak, jaw,
tail, ears, muzzle), as every other own clip of those characters is; the
runtime plays them by name, so the channel does not matter to it. Shots per
character in `docs/completion/FR-shots/huddle-<id>/`. Every agent judged its
clips from stills only.

Not layered during the squabble, on the agents' advice: the crocodile's
`jaw-clack` (talk opens the jaw wider, they would fight), the rabbit's
`teeth-chatter` and `nose-twitch` (talk keys teeth and muzzle every frame).
The rabbit's `ears-sweep` companion only runs while a sign is up, so not in
the huddle.

## Tests

- `apps/activity/src/features/squabble.test.ts`: 16 tests (lengths clamped to
  3–5 s; segments tile the squabble; floor changes hands; two or more
  talkers; overlaps happen; evidence count, timing, by a talker, thinking box
  first when shown; interjections by listeners).
- `apps/activity/e2e/family-huddle.spec.ts`, two variants (plain, and
  `engine=causal` with the thinking box): phase order; squabble at least its
  4 s (upper bound 4 + 1.5 s: page timers ran 0.9 s late at load average
  ~150 on 2026-11-30, 4.00 s in the other run); no sign before the signs
  phase; huddle span < 0.8 × slot span; all turned (|yaw| > 0.6) in over half
  the samples; two or more talkers; at least one evidence gesture (one at the
  thinking box in the causal variant); afterwards on the slots within 2 px,
  facing the viewer (|yaw| < 0.05), all three signs held, no overlaps, text
  ≥ 14 px. State is sampled inside the page every 100 ms (a first version
  sampled by page round trips and saw only 2 samples while screenshots were
  being taken).
- Stage unit tests after the merges: 333 passed.
- Shots: `docs/completion/FR-shots/huddle/` (look, three squabble moments,
  the gesture at the thinking box, the signs).

Measured (2026-11-30, under heavy load): enter about 16–18 s and sign
production about 19 s of wall time, both frame-driven and slowed by
SwiftShader at load ~150; the squabble itself ran its planned 4 s.

## For the owner

- Watch it live: `?family=1` (or `&engine=causal`), then in the console
  `__hazbot.family.deliberate(["idea one", "idea two", "idea three"])`.
- The agents' judgement points are in each FR-H-<id>.md; the recurring ones:
  arms read small in near-profile (the mouth, head, lean, ears and tail carry
  the argument), each listen loop has its own built-in "almost cut in" that
  can coincide with a runtime cut-in, and nobody has seen the clips at speed.
