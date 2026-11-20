# Hazbot family — index

Five animal-shaped robots, siblings of Hazbot (crocodile, hedgehog, chick, rabbit, and a baby elephant replacing the first-drawn mole), designed 2026-11-20 as wordless
actors who arrive as a group and hold up signs with their ideas. This folder is
design only: 2D sheets and specifications. Nothing here is built in 3D yet.

**Paused on 2026-11-20 to conserve usage. Start nothing without the owner's word.**

## Read in this order

1. `STYLE.md` — the binding design language, body plan, palettes, and every owner
   decision (three dated sections at the end).
2. This file — what exists and what is open.
3. `rig/OPEN-QUESTIONS.md` — the rig spec's questions; see "Decisions" below for
   which are now answered.
4. `COORDINATION.md` — how this work relates to the Hazbot build session.

## What exists

| Piece | Where | State |
|---|---|---|
| Rabbit | `rabbit/` | Two rounds. Strongest. Has `turnaround-neutral` for 3D, and the only telescoping arm that reads (`pose-holding-sign.png`). Leg length accepted by the owner (long only in motion). |
| Mole | `mole/` | **Rejected by the owner as creepy; replaced by a baby elephant, not yet drawn.** Two rounds. Sign pose solved; thumbless grip diagrammed. Part ids repeat across views in `turnaround.svg` — fix before a build reads it. |
| Crocodile | `crocodile/` | Two rounds. Reads in colour; front/back fail in pure silhouette, accepted. |
| Chick | `chick/` | One round. Sign pose already one-handed. Thin outlines on small parts. |
| Hedgehog | `hedgehog/` | One round only; owner finds it cute, spikes a little imposing; **needs the redesign** (brief in `STYLE.md`, "State at the pause"). `round1/` is a copy of the same first-round files. |
| Group entrance and signs | `group/` | Two rounds: `SCRAMBLE.md`, storyboard, `SIGNS.md`, signs sheet, `SCENARIOS.md`, `RIG-NEEDS.md`. Sign system predates the "answers may be lengthy" decision. |
| Family rig | `rig/` | `FAMILY-RIG.md`, `family-rig-contract.md`, `OPEN-QUESTIONS.md`. Written against the built Hazbot (`assets/hazbot/hazbot.glb`) and `packages/stage/src/rig-contract.ts`. |
| First sketch | `2026-11-20-concept-sheet-01.png` | Busts only; superseded. |

Each character folder regenerates from its `build.py`.

## Decisions (owner, 2026-11-20) — all also in `STYLE.md` unless marked NEW

- Robots, not organic animals. Five: crocodile, hedgehog, chick, rabbit, mole
  (rabbit and mole were the designer's picks and can be swapped).
- Signs: one hand, pole at the side, pole may be long; telescoping forearm as an
  occasional flourish. Answers go on the signs and may be lengthy.
- One piece of species hardware below the visor; hedgehog gets a snout.
- The scramble is one of several entrances. Ageless appeal. Hazbot owns the left.
- NEW — **The body may react** beyond the screen face (drooping tuft, ears,
  quills). The face itself is still only on the screen. (Answers the rule in
  `STYLE.md` item 1, "Expression lives ONLY on the screen", which is relaxed.)
- NEW — **The family adopts Hazbot's lit look as built** (baked inverted-hull
  outline, per-face three-tone materials, lit). This answers `rig/OPEN-QUESTIONS.md`
  OQ-6 in Hazbot's favour: `rig/FAMILY-RIG.md` §7.1 (the unlit stepped-ramp
  shader and runtime hull) is withdrawn.
- NEW — **Hazbot is rebuilt onto the family skeleton if that causes no
  noticeable visual change; otherwise discuss first.** (OQ-1.) Assessment below.

- NEW (later) — **Hazbot's face does not change; it is well known.** This answers
  `rig/OPEN-QUESTIONS.md` OQ-5: Hazbot keeps its modelled face and will not move
  to the family's drawn screen. Accepted consequence: Hazbot cannot show a
  pictogram on its visor. **Where the two differ, the family is changed to
  cohere with Hazbot, never the reverse** — plan for that work. Concretely: the
  family's eyes, brows, mouth and blink must match Hazbot's as built in shape,
  size relative to the screen, and motion, judged side by side on the stage; if
  a drawn screen cannot match closely enough, the family's faces are modelled
  the way Hazbot's are, with pictograms shown by a swappable screen surface.
- NEW (later) — **The rabbit's legs may read as long only in motion.** The shared
  skeleton matters more (answers OQ-9). No raised hips.

## The build plan

`docs/plans/2026-11-20-002-feat-hazbot-family-rig-plan.md` governs the 3D build,
with its goal in `docs/GOAL-FAMILY-F0-F6.md`. It overrules parts of
`rig/FAMILY-RIG.md` — read its table "What this plan overrules".

**The section below is SUPERSEDED by that plan.** It describes lowering Hazbot's
hips to the STYLE.md plan. The plan instead makes the family skeleton Hazbot's
AS BUILT, so Hazbot's joints do not move at all; Hazbot only gains four bones
with no geometry, checked by a pixel comparison. Kept for the record.

## The Hazbot rebuild (OQ-1): what it would do — superseded

Measured by the rig agent from `assets/hazbot/hazbot.glb`; not re-measured since.

- **Lower the hip and neck joints to the shared plan** — Hazbot's hip is at 0.345
  file units against the plan's 0.323, about 7% higher. Leg bone lengths already
  agree; the difference is foot height. Expected visible effect: Hazbot stands
  very slightly shorter, an estimated one to two percent of standing height
  (estimate from the plan's proportions, not a render).
- **Add bones with no geometry**: two telescope sleeves and eight sockets (sign
  grips and similar). Invisible.
- **Keep** Hazbot's extra `helmet` and `brow` bones. No change.
- **Not part of this rebuild, and now ruled out:** replacing Hazbot's modelled
  face with the family's drawn screen (OQ-5). The owner has decided Hazbot's face
  does not change.

Verdict against the owner's test: no noticeable visual issue is expected, so the
rebuild should go ahead — AFTER the build session's goal
(`docs/GOAL-HAZBOT-U0-U11.md`) is complete, by changing the numbers in Hazbot's
build spec and re-running its build. Proof required before accepting it: render
Hazbot before and after from the same camera and compare; and first play
Hazbot's existing clips on the rebuilt rig. If the comparison shows a visible
difference, stop and discuss.

## Corrections to the record

- `rig/OPEN-QUESTIONS.md` OQ-10 says `group/SIGNS.md` and `group/RIG-NEEDS.md`
  still hold signs overhead and contradict the side-hold decision. **Stale.**
  Both files were revised at 01:26 on 2026-11-20 and specify the one-handed side
  grip with a long pole (checked: `SIGNS.md` lines 20, 58–67; `RIG-NEEDS.md`
  lines 18–19, 103). The rig agent read the earlier versions.

## Open

- Owner: whether the rabbit stays.
- **Mole → baby elephant (owner, 2026-11-20).** The mole is rejected as drawn
  (the owner found it "creepy") and is replaced by a BABY ELEPHANT, chosen over a
  bear cub, a sloth and a badger because it is "more distinctively different";
  a badger "might not be recognizable and is less differentiated". To design,
  when usage allows, to the same deliverables as the other four:
  - Big ears either side of the head — the front-on silhouette three of the
    current characters lack. Ears as two add-on parts that can flap and droop.
  - The trunk is the species hardware below the visor: a short, chunky,
    segmented chain (rig it like a tail) that can point, wave, curl round a
    sign pole, and react. The screen stays the only face.
  - Heavy and squat on the shared skeleton; sturdy little machine, not a plush
    toy (ageless appeal).
  - Palette: blue-grey is free — start from the mole's slate
    (`#C9CFDA` / `#7C879B` / `#474F63`); keep clear of the visor's blue.
  - Do NOT carry over what may have made the mole creepy: pinched goggle visor,
    pale mask-like muzzle, long claws, forward lean. The mole's files stay in
    `mole/` as the record; its thumbless-grip idea is not needed (the elephant
    has mitten hands).
  - Temperament and entrance, accepted by the owner ON TRIAL (2026-11-20:
    "let's give those two a trial as we experiment"), so open to change once
    seen: careful with its weight; REMEMBERS what happened last run and
    compares this run against it — the one character who does; stomps in and
    makes the others bounce.
- **The scramble must be reworked for the elephant.** `group/SCRAMBLE.md`, the
  storyboard, `group/SCENARIOS.md` and `group/RIG-NEEDS.md` are written for a
  mole that pops up through the bottom edge; the gag "mole pops up under the
  rolling hedgehog and launches it" (storyboard panel 6) no longer exists and
  needs a replacement beat. Nothing now enters from the bottom edge unless a
  new beat is invented for it. The sign sheet's line-up and every stand-in
  figure also show the mole. `rig/FAMILY-RIG.md` specifies mole parts (spade
  hands) that become elephant parts (ears, trunk chain).
- **Hedgehog: the owner finds it cute but its spikes "a little imposing".** Keep
  the charm of the round 1 face and body; the redesign should soften the quills
  (fewer, shorter, rounder-tipped, lying back), not only reduce their number.
- Design: a side-by-side face comparison of the family against Hazbot as built,
  and whatever change to the family's faces it shows is needed.
- Design not started: hedgehog redesign; longer-answer signs (reopens board size,
  spacing, how many fit); the other entrances; a properly drawn telescoping
  forearm for all five (rabbit's is the model); a line-up of all five beside
  Hazbot at true relative scale — the best first step on resuming.
- Build not started: the mannequin that proves the rig spec's unverified
  techniques, then the chick as pathfinder.
