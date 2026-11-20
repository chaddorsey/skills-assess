# Four wordless exercises around a wildfire run

Written 2026-11-20 by the group-behaviour design session. These use the sign
grammar in `SIGNS.md` and the entrances, guards and exits in `SCRAMBLE.md`.
Page names, presets and controls come from `INVENTORY.md` (Concord sequence 830).

## Rules every scenario obeys

1. **The trigger is something the student did.** It is never a timer. The gang
   arrives under `SCRAMBLE.md` guards G1–G3, at most once per completed run.
2. **The student runs the simulation.** The gang can point at Start, Spark or
   Setup. It never presses them, never changes a setting, and never places a spark.
3. **Reactions describe the run the student just watched.** They never describe
   "the truth". One run is one piece of evidence, and someone in the gang always
   treats it that way: Rabbit, who tests everything twice.
4. **Nobody wins.** Reactions are `react-confirm` (a nod) or `react-surprise`
   (a pop), equal in size (`SIGNS.md` § Trust rules).
5. **Each scenario ends on an open question, as a tableau.** The gang holds its
   final signs in eager-idle at 50% amplitude, then scatters after 60 s or on the
   next student action. Nothing explains the tableau.
6. **Reaction budget.** From the end of the run to the final tableau is at most
   **6.0 s**. The gang rises from duck-watch 0.6 s after the run ends
   (`SCRAMBLE.md` § E).

Where a reaction depends on what the simulation actually did, it is written as a
**branch on a measurable quantity**: burned cells per zone, or time for the front
to reach a line. It is never written as an assumed result. This document does not
know the answers, and neither does the gang.

---

## Scenario 1: "What did the wind do?" (A2 P4 *Red Flag Warning*, `plainsTwoZone`)

**Trigger.** The student raised the wind speed and has not yet run with it.
The gang enters (Variant A if this is the session's first appearance).

**Post.** `wind+more →`

| Character | Board before the run | Stance |
|---|---|---|
| Chick | `faster` | confident |
| Crocodile | `faster` | leaning |
| Rabbit | `bigger` | leaning |
| Mole | `depends`. While holding it, Mole `point-at`s the wind direction dial. | leaning |
| Hedgehog | `unknown` | unsure |

That is three claims and two non-claims, so the home slots stay and nobody
re-packs.

**Run.** The student places a spark and starts. The gang duck-watches, with their
eyes on the fire front.

**Reactions** (from 0.6 s after the run ends):

- Chick `react-confirm` if the front crossed the zone faster than in the
  student's previous run (from the engine's run summary). Otherwise
  `react-surprise` and a `flip-swap` to `unknown`.
- Crocodile, in the same branch as Chick, `stance-shift`s leaning → confident.
  Otherwise it shifts to unsure.
- Rabbit looks at the burned patch for 1.0 s, then `stance-shift`s to unsure
  whatever the result, and `point-at`s the **Start** button for 1.2 s ("again?").
- Mole `lean-in`s toward the burn's downwind edge and keeps `depends`, still
  pointing at the wind dial.
- Hedgehog `flip-swap`s `unknown` → whatever Chick's final board shows, at
  leaning. Then it hop-crosses to stand beside Chick (`close-ranks`).

**Who changes.** Hedgehog changes its sign. Crocodile and Rabbit change stance.

**Left for the student.** Rabbit's `bigger` was never settled. A burn that runs
fast in one direction may or may not cover more ground. Mole is still pointing at
the *direction* dial. The questions are whether stronger wind makes the area
bigger or just the run longer, and whether its direction matters. To find out,
run it again, or change only the direction.

---

## Scenario 2: "Which zone will burn more?" (A2 P3 *Not all wildfires behave the same way*, `plainsTwoZone`)

**Trigger.** The student set the two zones to different vegetation (for example,
grass and shrub).

**Post.** `→ bigger`. There are **no boards**. This scenario uses position
(`SIGNS.md` § 7). Each character `walk-to`s the ground point under the centre of
the zone it bets on, projected through the live camera, and stands there looking
at the zone.

| Character | Stands under | Why it fits the temperament |
|---|---|---|
| Crocodile, Mole | the zone with the bigger vegetation (shrub) | slow factors; the hidden cause (fuel) |
| Chick, Rabbit | the grass zone | first guess; restless |
| Hedgehog | midway between the zones, holding `unknown` (unsure) | commits late |

**Run.** The student places a spark and starts. Wherever the spark goes is part
of the evidence.

**Reactions.** Let `Z*` be the zone with more burned cells at the end of the run
(engine data). Let the **other cluster** be the pair standing under the other zone.

- The pair under `Z*` each do `react-confirm`.
- In the other cluster, the faster-changing member crosses to `Z*`: Chick if the
  pair is Chick + Rabbit. If the pair is Crocodile + Mole, Mole goes, after a
  `lean-in` at the burn. The other member stays put, `stance-shift`s to unsure and
  `point-at`s **the spark's location** for 1.2 s.
- Hedgehog `curl-up`, `uncurl`, looks at the spark location, then `flip-swap`s
  `unknown` → `depends` (leaning) and stays midway.

**Who changes.** One member of the losing cluster moves. Hedgehog changes its
sign. The other member of the losing cluster changes stance.

**Left for the student.** The one who stayed is pointing at where the spark
started. The question is whether the zone burned more because of what grew there
or because of where the fire began. To find out, run it again with the spark in
the other zone.

---

## Scenario 3: the split, where the evidence partly supports two (A3 P2 *Natural Vegetation*, `threeGreenZonePlains`)

**Trigger.** It is **data-driven**: between two consecutive runs, the student
changed **two or more** setup variables, for example drought raised **and** one
zone's vegetation changed. This is read from the logged setup snapshots. The
second of those runs has just ended.

**Post.** `→ bigger`

| Character | Board | Stance |
|---|---|---|
| Crocodile | `drought` | confident |
| Rabbit | `grass` (or whichever vegetation the student changed to) | confident |
| Chick | `wind` | leaning |
| Mole | `zone`, pointing at the zone whose vegetation changed | leaning |
| Hedgehog | `depends` | unsure |

**Run.** This scenario reacts to the run that has just finished. It does not wait
for another.

**Reactions**, if the burned area is bigger than in the previous run (engine run
summaries). If it is not bigger, this scenario does not play.

- Crocodile and Rabbit each `react-confirm` **at the same moment** (both nod at
  +0.0 s). Then they `look-at-neighbour` at each other's board (+0.6 s). The
  shared nod is the joke: they can't both be the whole story.
- Crocodile, the patient one, `stance-shift`s confident → leaning (+1.2 s).
  Rabbit keeps its board up but begins its foot-to-foot shuffle at full
  amplitude: it can't stand not knowing.
- Chick `look-at-point`s the wind control (+1.0 s). The wind was not changed
  between the runs. Chick `react-surprise`s, `flip-swap`s `wind` → `unknown`, and
  hops to stand **between** Crocodile and Rabbit (+2.0 s). The slots re-pack as a
  split: Crocodile | Chick | Rabbit in the middle.
- Mole `lean-in`s at the zone it was pointing at (+1.5 s) and `flip-swap`s
  `zone` → `depends` (+2.5 s).
- Hedgehog raises `depends` from unsure to leaning (+3.0 s). Mole and Hedgehog
  now show the same board, so they `close-ranks` together.

**Final tableau.** Crocodile `drought` and Rabbit `grass` stand on either side.
Chick is in the middle with `unknown`, turning its head from one board to the
other every 1.5 s. Mole and Hedgehog stand together holding `depends`.

**Who changes.** Chick and Mole change their signs. Crocodile changes stance.
Hedgehog changes stance.

**Left for the student.** Both Crocodile and Rabbit have evidence; neither is
alone in having it. Was it the drought, the vegetation, or both? The gang does
not say "change one thing at a time". The tableau makes the question visible and
leaves the method to the student.

**Why this is the "two partly supported" case.** The run genuinely supports both
claims, and it cannot separate them. That makes it honest and keeps either
character from being wrong.

---

## Scenario 4: the lone dissenter (A2 P5 *The lay of the land*, `mountainTwoZoneFixedTerrain`)

**Trigger.** It is the student's first run on mountain terrain on this page, and
they have just placed a spark (it is not yet started). The gang enters with
Variant B (`SCRAMBLE.md` § C), because a full scramble while a spark is waiting
would be in the way.

**Post.** `uphill →`

| Character | Board | Stance |
|---|---|---|
| Rabbit | `faster` | confident |
| Chick | `faster` | confident |
| Crocodile | `faster` | leaning |
| Mole | `faster`, with its free hand pointing at the vegetation in the spark's zone (the hidden cause) | leaning |
| Hedgehog | `slower`. **The lone dissenter**, guessing that a hill holds the fire back. It takes one step forward and holds the board high and still. | confident |

The four `close-ranks` into one cluster, and Hedgehog stays in its slot.
`SIGNS.md` § 6 applies: one curious glance at Hedgehog from each of the four,
and no reproach.

**Run.** The student starts it. The gang duck-watches.

**Reactions.** The branch is on the terrain at the spark, read from the elevation
under the spark cell.

- **Spark on a slope or valley floor (fire can run uphill).** The four do
  `react-confirm`, one at a time 0.15 s apart, never together. Hedgehog
  `curl-up`s for 0.6 s, `uncurl`s, and **looks again**, this time at the far side
  of the ridge. If the front's progress down the far side was slower than its
  climb (time-to-line measured along the ridge), Hedgehog `flip-swap`s `slower` →
  `depends`, stays confident, and `point-at`s the ridge top. If not, it keeps
  `slower` and drops to unsure.
- **Spark on a ridge top (fire must go downhill).** Hedgehog `react-confirm`s.
  The four `react-surprise`, and Rabbit `point-at`s the valley floor.
- **In both branches,** Mole keeps pointing at the vegetation and `flip-swap`s
  `faster` → `depends`. Mole found a second cause.

**Who changes.** Hedgehog changes its sign or stance. Mole changes its sign.

**Left for the student.** Does the slope matter, or which side of the hill the
fire is on? And how much of it was the plants? Where should the next spark go?
Hedgehog's point at the ridge top (or Rabbit's at the valley) suggests a place to
try. The student decides whether to try it.

---

## Ledger: nobody is the one who is always wrong

"Fit" means the scenario's run gave evidence for the claim the character held
before the run: **yes**, **partly**, **no**, or **branch** (depends on what the
run did). "Change" is the character's own move after the run.

| Character | S1 wind | S2 zones | S3 split | S4 uphill | Changes sign | Changes stance |
|---|---|---|---|---|---|---|
| Crocodile | `faster`: branch | shrub: branch | `drought`: **partly** | `faster`: branch | in S2 if Mole doesn't cross (stays, unsure) | S1, S3 |
| Chick | `faster`: branch | grass: branch | `wind`: **no** | `faster`: branch | S3; S1 on the slow branch | — |
| Rabbit | `bigger`: unresolved | grass: branch | `grass`: **partly** | `faster`: branch | — | S1; S2 if its cluster loses |
| Mole | `depends`: partly | shrub: branch | `zone`: partly | `faster`: partly | S3, S4 | — |
| Hedgehog | `unknown` | `unknown` | `depends`: partly | `slower`: branch, lone dissenter | S1, S2, S4 | S3 |

These conditions can be checked from the table:

- Every character holds at least one claim the evidence can support. Hedgehog's
  is S4 on the ridge-top branch, or its `depends` in S3.
- Every character changes sign or stance at least once.
- Only one character (Chick, S3) holds a claim that a run directly fails to
  support. Its `wind` was not even varied, which is a reason to look again, not
  a mistake.
- The lone dissenter appears once (Hedgehog), and it is the least confident
  character in the family, not the "wrong" one.

**Open for the owner (bail out and report; do not decide).** The S2 and S4
branches need per-zone burned-cell counts and time-to-line from the run. Whether
the engine's run summary already provides these was **not checked**. This design
assumes it. If it does not, those reactions need a new measurement in the bridge
layer, which is code outside this folder.
