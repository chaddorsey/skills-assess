# The scramble: how the gang arrives, waits and leaves

Written 2026-11-20 by the group-behaviour design session. This is a design
document, not a build plan. It is binding on whoever animates the five robots as
a group. Companion files in this folder:

- `SIGNS.md` covers the sign object, the pictograms and how a hypothesis is shown.
- `SCENARIOS.md` has four wordless exercises.
- `RIG-NEEDS.md` lists the clips, attach points, slots, draw order and crowding budget.
- `scramble-storyboard.svg/.png` is the entrance in 10 panels.
- `src/` holds the Python that generates both sheets: `python3 src/storyboard.py`,
  then `rsvg-convert scramble-storyboard.svg -o scramble-storyboard.png`.

Sources it obeys: `../STYLE.md` (the family and each one's signature entrance),
`docs/inputs/2026-11-19-companion-philosophy.txt` (delight, trust, value),
the interaction defaults table in
`docs/plans/2026-11-19-001-feat-hazbot-roaming-avatar-plan.md` (Hazbot rests
lower-left; keep-outs; reduced motion; assistive text), and the comic timing rules
in `codap-spirit-animal/docs/CHARACTER.md` (stillness before a burst, overshoot and
recover, setbacks under 2 s, never interrupt flow).

## Stage geometry (1280 × 800 reference)

All positions are fractions of the **simulation view** width `W` and height `H`.
With the chart panel closed at 1280 × 800, the simulation view is the full screen,
so these are also screen fractions.

| Name | Value | Notes |
|---|---|---|
| Ground line `G` | top edge of the simulation's bottom control bar: y = 800 − 66 = **734 px (0.9175 H)** | Measured from source: `upstream/wildfire-model/src/components/common.scss` sets `$bottomBarHeight: 65px` and `$bottomBarBorderWidth: 1px`. `bottom-bar.scss` lets some buttons overflow 11 px above the bar (`$overflowHeight`), so the ground mask must also exclude any overflowing control rects under the gang strip. Read `G` at runtime from the bar's bounding box. |
| Ground mask | everything below `G` is clipped from the character canvas | The robots can stand on the bar, hide behind it and pop up from it. They are never drawn over its controls. |
| Hazbot home | lower-left (plan default) | The gang never uses x < 0.46 W, so Hazbot's corner stays his. |
| Gang strip | x 0.46 W → 0.94 W (Hedgehog's outside-held board reaches 0.93 W), y `G` − 0.22 H → `G` | Every settled pose stays inside this box. The right bound leaves 90 px clear for wildfire-model's right-panel tabs (`right-panel.tsx`, which slides in from the right edge). Their exact y was **not** checked; verify that the strip does not overlap them. |
| Question post | x = 0.500 W | Planted. See `SIGNS.md`. |
| Slot S1 Crocodile | x = 0.585 W | The patient one stands next to the question. |
| Slot S2 Chick | x = 0.660 W | |
| Slot S3 Rabbit | x = 0.735 W | The tall one in the middle gives a peaked silhouette. |
| Slot S4 Mole | x = 0.810 W | |
| Slot S5 Hedgehog | x = 0.885 W | The late one gets the end seat, nearest the edge it rolled in from. |

The slot pitch is 0.075 W (96 px), which holds one 58 px board per slot with
38 px of air between boards. Slots are a **home layout**. `SIGNS.md` re-packs them
for agreement and splits.

Entry edges: the **right** edge for Crocodile (low), Hedgehog (rolling) and Rabbit
(high arcs). These are three different heights and speeds, so they read as a
scramble out of the wings, not a queue. Chick comes from the **top** edge and
Mole from **below the ground line**. Nobody enters from the left: that is
Hazbot's side, and the gang crossing the whole terrain would put five bodies over
the simulation.

## A. The full scramble, beat by beat (settled at 3.40 s)

`t = 0` is the trigger. The panel numbers refer to `scramble-storyboard.png`.

| t (s) | Who | What | Panel |
|---|---|---|---|
| 0.00–0.70 | Crocodile | `enter-slide`: belly-down, snout first, from x 1.05 → 0.62 W along `G`, at about 790 px/s. Speed lines trail it. | 2 |
| 0.10–0.50 | Rabbit | `enter-hop` hop 1: from x 1.04 → 0.87 W, apex `G` − 200 px. | 2 |
| 0.40 | Chick | The egg appears at the top edge above x 0.66 W and falls (`enter-drop`, ease-in, gravity). From 0.55 its shadow grows on `G`. | 3 |
| 0.45–1.05 | Hedgehog | `enter-roll`: as a quill-ball from x 1.03 → 0.81 W, 2 rotations. | 3–5 |
| 0.50–0.75 | Rabbit | Hop 2 **overshoots** its slot (0.735) and lands at 0.66 W, right where the egg is falling. | 3–4 |
| 0.70–0.95 | Crocodile | `skid-stop`: skids from 0.62 to 0.585 W in a dust puff. The tail whips 3 times (0.70–1.10). | 4 |
| 0.75–0.85 | Rabbit | **Near-miss 1.** It looks up (eyes wide, ears pinned back) as the shadow swells under it, with a `!` emote. | 4 |
| 0.85–1.05 | Rabbit | `hop-back` to 0.735 W. The overshoot is corrected and the egg gives the correction its reason. | 5 |
| 1.00 | Chick | The egg lands at 0.66 W, **where Rabbit stood 0.15 s earlier**. It bounces 12 px and wobbles ±10° twice (1.00–1.40). | 5 |
| 1.10–1.30 | Crocodile | Stands up from prone to upright at its slot. | 5 |
| 1.05 | Mole + Hedgehog | **Collision 1.** Mole `enter-popup` at 0.81 W (rises in 0.12 s with a dirt puff) comes up directly under the rolling ball. The ball is launched on an arc (apex `G` − 130) back to the right. | 6 |
| 1.15–1.60 | Mole | `dizzy`: the screen face shows spiral eyes and the body sways ±6°. The lamp is knocked 10° askew and stays askew until the settle. | 7 |
| 1.40–1.60 | Hedgehog | The ball lands at 0.885 W and bounces once more, 20 px. | 7 |
| 1.40–1.80 | Chick | `hatch`: cracks at 1.40, pops out at 1.45–1.65 with the top half of the shell as its cap, and kicks the lower half away (it fades by 2.30). | 7 |
| 1.70–2.30 | Chick ↔ Rabbit | **Jostle.** Both lean toward the front centre. Rabbit's elbow bumps Chick 14 px sideways (1.75). Chick hops and head-butts Rabbit's hip (2.00). Both square up (2.20). | 8 |
| 1.70–2.30 | Mole ↔ Hedgehog | **Near-miss 2.** The near-sighted Mole `lean-in`s to inspect the ball, its nose within 10 px. Hedgehog half-uncurls (1.75), finds a nose in its face, and its quills flare (1.95). It opens fully (2.15–2.30). | 8 |
| 1.30–2.30 | Crocodile | **Does not jostle.** It stands still, eyes front. It is the first to notice the student (2.10). The patient one watches before it commits. | 8 |
| 2.30 | Crocodile | `tail-thump`: one thud of the tail tip. | 9 |
| 2.30–2.45 | all | `freeze`, mid-jostle, 0.15 s. This is the stillness before the snap. Do not trim it. | 9 |
| 2.45–2.65 | all | `snap-attention`: heads turn to the student in temperament order. Chick 2.45, Rabbit 2.50, Mole 2.55 (also leans 6° toward the screen), Crocodile is already facing front. Each snap takes 0.12 s with a 3% overshoot. | 9 |
| 2.55–2.75 | Hedgehog | `double-take`: it looks at the others (2.55), then snaps to the student (2.65–2.75). It is the last to commit, as always. | 9 |
| 2.75–3.10 | all | `settle-shuffle`: small steps onto the exact slot x, at most 12 px each. Mole straightens its lamp. | 10 |
| 2.80–3.40 | all | `produce-sign` (0.30 s each, one-handed at the side, the pole sliding up to the stance height), **back side out**. Order: Chick 2.80, Rabbit 2.85, Crocodile 2.95, Mole 3.00, Hedgehog 3.10. Hands follow the `SIGNS.md` hand rule. **Chick's comes up as a `telescope-thrust`** (the forearm shoots its sign 74 px above its head) and holds for 1.5 s. Then the forearm retracts to Chick's confident height. This is the scramble's single telescope. | 10 |
| 2.90–3.20 | post | The question post rises out of the ground at 0.50 W (from behind the ground mask) and lands with a thunk. | 10 |
| **3.40** | all | **Settled.** Everyone is in `eager-idle`. | 10 |

Count of gags: two collisions (egg on Rabbit's spot, Mole under the ball), two
near-misses (the egg shadow, Mole's nose), and one jostle. That is the ceiling.
More than this turns a scramble into slapstick that the student has to sit through.

Nothing in the scramble lands on, rolls into or shades the question post or the
bottom-bar controls.

## B. The held "breathlessly eager" idle

The signs are up with their **backs** to the student, in each holder's colour.
They have an idea and are bursting to show it. The face is on the screen and the
eyes track the pointer, eyes only, and only while the pointer is over the
simulation view.

Every character also runs a **breath layer**: torso scale 1.00 ↔ 1.03 at 1.6 Hz
for the first 3.0 s after settling (breathless), easing to 0.6 Hz over 1.0 s
(caught its breath).

| Character | Eager-idle loop (`eager-idle-<name>`) | Sign while waiting |
|---|---|---|
| Crocodile | The least bouncy. The tail tip taps the ground at 2 Hz (a foot-tap), and the body is otherwise still. The jaw clacks once (4°) every 2.4 s. | Steady, confident height, no waggle |
| Hedgehog | Quills held half-flared (quills group scale 1.10), pulsing ±3% at 1 Hz. Every 3–5 s (random) it does `look-at-neighbour` to the left. | Leaning height, ±2° sway |
| Chick | Bounces in place, 8 px at 2.2 Hz. The free wing flaps twice every 2.0 s. | Waggles ±12° at 2.2 Hz, in sync with the bounce |
| Rabbit | Shifts weight foot to foot at 1.2 Hz. The ears twitch alternately, each a 15° flick at random 0.8–1.6 s intervals. | Bobs ±6 px vertically at 1.2 Hz |
| Mole | Leans 6° toward the screen. The snout wiggles 2 px at 3 Hz and it squints. Every 3 s its free big hand pats the pole, as if checking it is still there. | One-handed, steady |

**Reveal.** After 1.5 s of eager idle, the signs flip to their fronts in
temperament order. Chick goes first (+0.00 s), then Rabbit +0.25, Mole +0.50,
Crocodile +0.80 and Hedgehog +1.20 (commits late). `SIGNS.md` gives `flip-sign`.
If the student touches the simulation during the 1.5 s, the reveal waits until
2.0 s after their last input (see guard G6). If a run starts before the reveal,
the gang ducks (section E) and the reveal is dropped. The idea was not more
important than the student's own experiment.

After the reveal, the eager loops calm down. They keep the same motions at 50%
amplitude and half the frequency. **No loop ever escalates to get attention.**
There is no waving, no jumping higher, and nothing louder over time. This is
Dot's rule 6 and the philosophy's "never demands attention".

## C. Calmer variants for repeat appearances

The full scramble is a treat, and a treat that plays every time is a toll.

| Variant | When (deterministic) | What | Duration |
|---|---|---|---|
| **A. Full scramble** | First gang appearance of the session; afterwards only if ≥ 10 min have passed since the last full scramble **and** ≥ 3 appearances have happened since it. | Section A | 3.40 s |
| **B. Pop-up** | Every other gang appearance. | The gang was waiting behind the bar. All five rise from behind the ground line at their slots (the mole's move, borrowed), staggered 0.08 s in the order Chick, Rabbit, Mole, Crocodile, Hedgehog. Each rise takes 0.25 s with a 4 px overshoot. Signs arrive already up, back side out. Hedgehog keeps a single 0.2 s `double-take`. | 0.65 s |
| **C. Solo / pair** | When a scenario needs only 1–2 characters (a lone thought, a quick check). | The named character(s) do their **own signature entrance**, shortened: Crocodile slide 0.5 s, Rabbit one hop plus hop-back 0.6 s, Chick drop plus hatch 0.9 s, Hedgehog roll plus pop-open 0.8 s, Mole pop-up 0.25 s. They take their home slots. | ≤ 0.9 s |

Variant A never plays twice in the same 10 minutes. A session that needs the gang
twelve times sees at most three full scrambles.

## D. Reduced motion (`prefers-reduced-motion: reduce`)

This follows the plan's rule: roaming fades instead of flying, and cues are static.

- **Entrance:** each character fades in at its slot (opacity 0 → 1 over 0.25 s),
  already standing, signs up and back side out. The stagger is 0.08 s in the
  Variant B order. Total 0.57 s. There is no translation, rotation, bounce or
  squash, and no scale change above 2%. The post fades in with Chick.
- **Idle:** a static pose. The screen face still blinks, at most once per 4 s
  each, with the characters offset so they never blink together. The eyes may
  follow the pointer, because that is on-screen pupil movement, not body motion.
  The breath layer, bounces, waggles and twitches are all off.
- **Sign flip:** a crossfade of the board face in 0.20 s, with no rotation.
- **Changing places:** fade out (0.20 s) at the old slot and fade in at the new one.
- **Exit:** everyone fades out together in 0.25 s.
- **Assistive text:** the same as the full version (section F).

## E. Exits

| Exit | When | Choreography | Duration |
|---|---|---|---|
| **Scatter** (the normal end) | The scenario ends, or 60 s pass with no gang activity. | 0.00: all signs lower and tuck behind the back (0.20 s). 0.20: Mole `exit-dive`, down through the ground with a dirt puff (0.25 s), and the post sinks with it (0.20–0.45). 0.25: Crocodile drops prone and `exit-slide`s off the right edge (0.55 s). 0.30: Rabbit makes one big `exit-hop` off the right edge (0.45 s). 0.35: Chick hops down behind the ground line, and its eggshell cap is the last thing to vanish (0.30 s). **0.40–0.80: Hedgehog looks left, looks right: everyone has gone.** 0.80–1.25: it curls and `exit-roll`s off the right edge. | 1.25 s |
| **Duck** (yield) | Any student input that has priority (guard G7), or a dismissal. | Everyone drops straight down behind the ground mask together in 0.20 s. No gag. | 0.20 s |
| **Duck-watch** (stay, but low) | A run starts while the gang is present. | Each character sinks until only its head and lowered sign show above `G` (the body is translated down by 55% of its height). The signs drop to rest. The heads turn to follow the fire front. They rise back to standing 0.6 s after the run ends, so they can react (`SCENARIOS.md`). | 0.25 s down / 0.30 s up |

The Hedgehog's look-around is the only joke in the exit. Dot's rule 5 applies:
exits are fast, and lingering reads as needy.

## F. Assistive text

Each line below is written once to the polite live region. This follows the
plan's rule that every nonverbal action has a text equivalent.

- Arrive (A, B, C, or reduced motion): "Five robot friends arrived holding signs: Crocodile, Chick, Rabbit, Mole and Hedgehog."
  The solo variant names only those who came.
- Reveal: one line per sign, for example "Chick's sign: more wind, fire spreads faster. Held high." The words come from the glyph labels in `SIGNS.md`.
- Duck-watch: "The robots are watching the fire."
- Exit: "The robots left."

## G. Guards against interruption (philosophy check)

The philosophy's risk is plain: an "uninvited third party in the course of their
learning". Five of them arriving at once is the extreme case. If the gang feels
like an interruption, the delight test fails. If it seems to have come to grade,
the trust test fails. If it shows up with nothing to do with what the student
just did, the value test fails. Every guard below can be checked against the
event log.

| # | Guard | Protects |
|---|---|---|
| G1 | The gang never enters before the student's **first completed run**. The student meets the simulation first, alone. | value, trust |
| G2 | The gang never enters while a run is in progress, while the pointer is down or dragging, within **2.0 s** of the last student input, or while a Hazbot speech bubble or coachmark is open. | delight (no interruption) |
| G3 | At most **one** gang appearance per completed run. At most one full scramble per 10 minutes (section C). | delight (not a toll) |
| G4 | Every appearance carries a question post whose factor is the setup variable the student **most recently changed**. If they changed none, it is the page's focus variable. The gang comes to talk about the student's own move. | value |
| G5 | Settled bodies and signs stay inside the gang strip: x 0.46–0.94 W, at most 0.22 H above `G`. Nothing is ever drawn below `G` over the controls. There are two exceptions: the entrance transit (Chick's fall, Rabbit's arcs), which is over by 1.05 s, and a telescope flourish (at most 1.5 s, board top up to 0.27 H above `G`). | value (the simulation stays the main show) |
| G6 | Student input during eager idle postpones the reveal (section B). It never cancels the student's action. | trust |
| G7 | Pointer within 80 px of a character makes that character **duck-watch** within 0.15 s. Starting a run makes the whole gang duck-watch. Any pointer-down over the simulation while the gang is mid-entrance cuts straight to the settled pose (no gags). | delight, trust |
| G8 | The character canvas is `pointer-events: none` (plan Unit 4). The gang can never block a click. | trust |
| G9 | No sign, face or reaction ever shows right/wrong, a tick, a cross, a score or a winner. See `SIGNS.md` § Trust rules. | trust ("thought partners, never teachers") |

**Residual risk, flagged honestly.** G1–G9 keep the gang polite. They do not make
it welcome. Whether a middle-schooler finds a five-robot entrance charming or
babyish at the third viewing is an empirical question. Variant B exists so the
answer can be "we turned the full scramble off" without redesigning anything.
`RIG-NEEDS.md` asks for a switch for exactly that.

## Open decisions (the owner's; this document does not decide them)

1. **Is Hazbot part of the gang?** This design keeps Hazbot at his lower-left home
   as a separate character and gives the five the right-hand strip. If he joins,
   he needs a slot (the strip has room for exactly one more at 1280 wide; see
   `RIG-NEEDS.md` § Crowding).
2. **Rabbit and mole.** These were chosen by the designer and are open to
   replacement (`../STYLE.md`). The slot order and gags here depend on a
   **tall bounder** and a **ground-popper**. A replacement pair with those two
   entrance types keeps this sheet valid. Any other pair means re-blocking
   panels 4–8.
