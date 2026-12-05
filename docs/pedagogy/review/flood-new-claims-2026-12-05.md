# Flood: five new claims for the owner's review (plan 015, unit A2b, 2026-12-05)

Written by hand by the A2b agent (Claude Opus 5.5) for the owner. Not generated, and not read by any script: the
statement reader (`scripts/pedagogy-review-read.mjs`) reads only `flood-statements.md` and files named
`flood-statements-additions-*.md` or `flood-statements-revisions-*.md`, so nothing here reaches a student or a
table. The filled sheet `flood-statements.md` was not touched.

**Where this comes from.** Plan 015's unit A1 (`docs/analysis/flood-data/A1-questions-to-claims.md`, section 6)
found five claims that the flood module asks students for and our store lacks (A1's C1 to C5). On 2026-12-05 the
owner answered: "those are all quite important and should be integrated into / influence our claims and
scaffolding." (plan 015, "Owner's answers after unit A1").

**Why they are not in the tables yet.** In our store a claim is an approved statement (plan 012, decision D1:
"a map entry is an approved statement that states a claim"), and the checks enforce it: a claim record, its reveal
entry and its dependency edges can only be written for a statement whose wording the owner has approved. So A2b did
what plan 012 did for GAP-F-06 before it became ST-F-032. Each claim is now a gap in
`docs/pedagogy/store/authored/gaps-flood.json` (GAP-F-15 to GAP-F-19, kind `owner-directed`, marked author; printed
in `gaps-flood.md`, section f), and its wording is drafted below. **Once you approve the wording, a later unit
enters everything mechanically, as plan 012's unit G2b did for ST-F-032.** That covers the statement rows, the claim
kinds, the claim records, the reveal entries and the dependency edges, all drafted below.

## Answered and entered (added by unit A2c, 2026-12-05)

The sheet below is kept as the owner saw it; nothing in it was reworded. The owner's answers, verbatim (plan 015,
"Owner's answers on the five new claims (unit A2b)" and "Owner's approval of the new statements, and the Lab water
model"):

- On the questions: "1) agreed, I think, but where do those statements come from? The curriculum? If so, let's think a
  bit more about it; 2) yes - it's intended as a proxy for that; 3) Add the first two of the three."
- On the seven wordings: "approve all the seven drafted statements; use option 3 for now, but do the measuring and
  also draft a plan for including and linking the Lab model to the flood explorer ..."

What was entered (unit A2c, `docs/completion/015-A2c.md`), through the addendum
`docs/pedagogy/review/flood-statements-additions-2026-12-05.md` (decision `approve`, reviewer Chad Dorsey, date
2026-12-05):

- **ST-F-033 to ST-F-039: approved as drafted**, with the words in the table below, character for character.
- **ST-F-040** "A flood can come from the river overflowing, or from rain that stays on the land." and **ST-F-041**
  "The bigger a flood is, the less often a flood that big happens.": the first two of the three optional
  statements. **The orchestrator read the owner's "Add the first two of the three" as approving the wording shown
  here**; the addendum's reviewer cell says so. If that is not what the owner meant, a revisions file corrects it.
  Their node, pages and kind were chosen in A2c and are not reviewed (ST-F-040: K-LP-F-C4, a3p4, mechanism; ST-F-041:
  K-LP-F-C5, no simulation page, about: variation).
- **Question 2 (saturation):** the water-table line counts ("it's intended as a proxy for that"). ST-F-034's reveal
  entry reads the gauge cross-section's water-table line, low against high starting level.
- **Option 3 for now:** ST-F-035 (runoff), ST-F-036 (levee) and ST-F-040 are stateable and askable, not posed as
  testable: their reveal entries are `cannotShow` with the owner's ruling as the reason, so no menu or chooser move
  reaches them, and none is on a triad (the ruling on TR-F-05 stands).
- **Questions 3 to 6** were not answered one by one. A2c entered the drafts' recommendations: C3 on K-LP-F-C4; C1 as an
  about statement; C5 labelled variation; the pages as drafted. They stay open for the owner, with the open part of
  question 1 (whether these mechanisms should become testable by other means, plan 016).
- Gaps GAP-F-15 to GAP-F-19 are closed by the statements entered; GAP-F-07 is closed again by the new mechanism
  claims. The three drafted edges are entered as DE-F-24, DE-F-25 and DE-F-26, awaiting the owner's review (they gate
  nothing until then, decision D4).
- **Later the same day, ST-F-040 was put on hold** (unit A2d, `docs/completion/015-A2d.md`). The owner, verbatim, on
  2026-12-05: "hold on claim 040 BTW until we can confirm/state better". ST-F-040 is no longer in the store, so
  the two entries above that name it no longer describe the store. Its wording is kept unchanged as a held draft
  under "Held" in `docs/pedagogy/review/flood-statements-additions-2026-12-05.md`, the id ST-F-040 stays reserved
  for it, and gap GAP-F-17 is reopened for it (ST-F-035 stays entered). GAP-F-07 stays closed by ST-F-034, ST-F-035
  and ST-F-036.

**How to answer.** Each statement row ends with an Owner cell: keep `approve`, or write `change:` and your wording.
The questions at the end each have a recommendation; "accept the recommendations" answers them all. The ids are
**reserved, not yet in the store**: they continue flood's numbering (ST-F-032 is the last).

## At a glance

| Reserved id | Claim | Words (draft) | Kind (draft) | Simulation can show it? | Owner |
|---|---|---|---|---|---|
| ST-F-033 | C1 | A flood can affect people whose buildings stay dry, by cutting off the roads they need. | about: risk and consequence | Only part of it: a road under water beside dry places | approve \| change: |
| ST-F-034 | C2 | When the ground is already full of water, new rain cannot soak in, so it floods the land. | mechanism | In part: a gauge's cross-section shows the water table reaching the top of the ground | approve \| change: |
| ST-F-035 | C3 | Rain soaks into farmland, but on pavement it cannot soak in, so it runs off. | mechanism | No: only the effect (more pavement, more flooding) | approve \| change: |
| ST-F-036 | C4 | A levee makes the river bank higher, so the river has to rise more before the land behind it floods. | mechanism | No: only the effect (water kept from the protected place) | approve \| change: |
| ST-F-037 | C5 | A 500-year flood has a small chance of happening every year, so two can come close together. | about: variation (see question 5) | No | approve \| change: |
| ST-F-038 | C5, rival | A 500-year flood comes once every 500 years, so another one cannot come soon. | about (as ST-F-037) | No | approve \| change: |
| ST-F-039 | C5, rival | If there has not been a big flood for a long time, one is due soon. | about (as ST-F-037) | No | approve \| change: |

C1's rival already exists and is approved: ST-F-017, "A flood only affects people whose buildings are under
water." It is not changed.

Each draft states one idea in a student's words, matching the existing flood statements. Responses, as for
ST-F-017 and the other claim statements: agree and support, disagree and refute, wonder and test. Poser: family.
Lengths are 67 to 100 characters. The longest sign measured so far (118) fits; these seven have not been measured.

## C1 (GAP-F-15): a flood affects people beyond the flooded places

- **In plain words.** A flood harms more than the people whose buildings are under water: a cut road can keep people
  from the hospital, the airport, school or work, and from family on the other side of town.
- **Where the module asks for it.**
  - Activity 3, page a3p4 (a Flood Explorer page), question 22326: "During the flood in Silver City, what happens
    along Route 8 … How does this affect people throughout the whole Silver City region?" The Teacher Edition
    exemplar (tg:F:17935:1) ends "people may be cut off from the places they need to go (airport, hospital, etc.)".
  - Activity 5, page a5p2 (a Flood Explorer page), question 22376: "How might the extreme flood have impacted the
    people going to school or working at Brookside University?" The exemplar (tg:F:17988:1): they "will not
    experience direct flood risks but they will be impacted by the flood".
  - Also 22379 (a5p2) and 22339 (activity 4, a4p1, a page with no simulation).
- **What it attaches to.** It is the true counterpart of ST-F-017 (node MC-F-only-flooded-places-affected, which
  competes with K-LP-F-C3). Draft node: K-LP-F-C3 ("Flood hazards can cause damages and losses … to resources
  important to humans"), where ST-F-022 also sits. Learning point LP-F-C3. Pages: a3p4 and a5p2, the pages of ST-F-017.
- **Kind.** Not a claim about how the model behaves. It is an "about" statement, risk and consequence, the same
  label as ST-F-017 (`claim-kinds.json`: "the models compute water or fire, not harm"). So it gets no claim record
  and no reveal entry. It goes in the about list, like ST-F-017.
- **Can the simulation reveal it?** Only the observable part. A Silver City run shows Route 8 and other roads going
  under water while the places beside them stay dry (the node's own test: map and time slider on a3p4). That people
  are then cut off is a step the student takes beyond the model.
- **Edges (draft).** None. Our edges join claims, and this is an about statement.

## C2 (GAP-F-16): saturation, the mechanism under ST-F-011

- **In plain words.** The ground can hold only so much water. When it is already full (the water table is at the
  surface), new rain cannot soak in, so it stays on the land and floods it. That is why a high starting water table
  lets a smaller storm flood (ST-F-011).
- **Where the module asks for it.** Activity 2, page a2p5, which uses a Lab water model and has **no Flood
  Explorer**:
  - Question 22292: "Using the snapshot, explain why rain can no longer be absorbed into the ground when flooding
    occurs." Exemplar (tg:F:17902:1): "the ground is already saturated with all the water it can hold, and the water
    table rises above the ground level".
  - Question 22293: "How does the height of a water table contribute to the likelihood of flooding?" Exemplar
    (tg:F:17903:1): "the ground will be able to absorb less of the water before it becomes saturated".
- **What it attaches to.** It is the mechanism under ST-F-011 (node K-LP-F-C4). Its rival at the level of effects is
  ST-F-010, "How wet the ground already is does not matter". MC-F-groundwater-lake (water underground sits in pools)
  is the misconception about what the ground holds. Draft node: K-LP-F-C4. Learning point LP-F-C4. Page: a2p6, where
  ST-F-011 is posed. No page of the nine asks for it directly.
- **Kind.** Mechanism (a because claim).
- **Can the simulation reveal it?** In part. Each gauge tab shows a cross-section in which the blue area is the
  water underground and a dark line is the top of the water table (the a2p6 page text). A run at a high starting
  level can show that line reaching the top of the ground before the land floods. a2p6 offers all three starting
  levels and all three gauges. No display shows rain failing to soak in. Draft reveal: compare a low with a high
  starting level, with the same storm. Read each gauge's cross-section over the run with the time slider: does the
  water table reach the top of the ground before the land beside the river floods? Read the flooded acres at the
  peak too. Minimum two runs. **See question 2.**
- **Edges (draft).** C2 requires ST-F-011 (conceptual, inferred: the mechanism explains that effect). This follows
  plan 012's DE-W-25, where a mechanism requires its effect.

## C3 (GAP-F-17): runoff, the mechanism under ST-F-014

- **In plain words.** Rain soaks into farmland and fields. On pavement and roofs it cannot soak in, so it runs off and
  collects. That is why building on and paving the land makes floods bigger (ST-F-014).
- **Where the module asks for it.** Pages with **no Flood Explorer**:
  - Activity 3, page a3p2 (Lab water model), question 22312: "explain how rain moves when it falls on a paved area as
    compared to a farm". Exemplar (tg:F:17921:1): "Water cannot move through the surface and pools on top."
  - 22313 (a3p2), which asks students to draw a drop's path on farmland and on pavement.
  - 22320 (a3p3). Exemplar (tg:F:17930:1): the land cover "cannot soak up any water and instead leaves it on the
    surface".
  - 22332 (a3p5, a video page).
- **What it attaches to.** It is the mechanism under ST-F-014 ("Building on farmland and paving it can make floods
  bigger"). Draft node: K-LP-F-C4, whose text names "permeability of the land" and with which
  MC-F-rain-only-in-river competes. The alternative is K-LP-F-C7, ST-F-014's own node (see question 3). Page: a3p4,
  where ST-F-014 is posed.
- **Kind.** Mechanism (a process).
- **Can the simulation reveal it?** No, only its effect. The Flood Explorer's Permeability layer shows where the land
  is built on, and runs show more flooded acres on the more built-on map: that is ST-F-014's reveal. No placement
  lets the student change the map, so the two maps are compared across pages or against the page's picture. Nothing
  on screen shows rain soaking in or running off. The drop paths come from a3p2's Lab model. Draft reveal: none
  (the simulation cannot show it). Whether the Flood Explorer leaves rain standing on paved land away from the river
  is not established.
- **Edges (draft).** C3 requires ST-F-014 (conceptual, inferred).
- **Kept out of the draft:** the a3p5 page text also says "floods can occur in two ways: First, when rivers overflow
  and second, when rain water stays on the surface". That is a second idea. Optional further statement (no id
  reserved): "A flood can come from the river overflowing, or from rain that stays on the land." (question 3)

## C4 (GAP-F-18): a levee raises the bank, the mechanism under ST-F-019

- **In plain words.** A levee is a raised bank: it changes the shape of the land beside the river, so the river has
  to rise higher before it spills onto the land behind it. That is why a levee can keep water away (ST-F-019).
- **Where the module asks for it.** Activity 4, page a4p4, a page with **no simulation**:
  - Question 22354 (multiple choice, keyed "It changes the topography around the river"; its Teacher Edition also
    accepts permeability or water table).
  - Question 22355: "explain how a levee can reduce flood damage". Exemplar (tg:F:17964:1): "Levees change the
    topography around a river by raising the banks to a higher elevations than they were naturally."
- **What it attaches to.** It is the mechanism under ST-F-019 ("A levee can keep water away from the place it
  protects"), on node K-LP-F-C7. It sits beside ST-F-021 (where a levee goes matters). Draft node: K-LP-F-C7. Page:
  a4p5, where ST-F-019 is posed.
- **Kind.** Mechanism (a because claim).
- **Can the simulation reveal it?** No, only its effect. Levees are drawn as lines on a flat map, every levee is the
  same 4 m, and no display shows a bank's height. A run shows only that water is kept from the protected place
  (ST-F-019's reveal). Whether a gauge cross-section draws a levee placed at its site is not established (not run).
  Draft reveal: none (the simulation cannot show it).
- **Edges (draft).** C4 requires ST-F-019 (conceptual, inferred).

## C5 (GAP-F-19): recurrence, a likelihood and not a schedule

- **In plain words.** A "500-year flood" is a flood so big that it has about a 1 in 500 chance in any year. It does
  not mean one comes every 500 years, so two can come close together. Bigger floods are rarer. And when large floods
  keep coming, the conditions (rain, land, water table) have probably changed.
- **Where the module asks for it.** Pages with **no simulation**:
  - Activity 2, page a2p7, question 22304: "do you think it is likely that the Turkey River will have another
    500 year flood soon?" Keyed "Yes". The explanation (tg:F:17915:1): "there's no reason to think this trend will end
    soon".
  - 22305 (a2p7, "Why or why not?").
  - Page a2p2, questions 22273 ("Which flood is more likely to occur?", keyed 10-year) and 22272 ("Which flood covers
    a greater area?", keyed 500-year).
  - A1 also finds it on a1p3 and a1p8.
- **What it attaches to.** It is the true side of two misconception nodes that have **no statement at all**:
  MC-F-100yr-schedule ("A 100-year flood comes once every 100 years on a schedule …") and MC-R-event-due ("after a
  long gap one is 'due'"). Both compete with K-LP-F-C5 (uncertainty in predicting floods). Draft node: K-LP-F-C5,
  where ST-F-025 also sits. Pages: none of the nine; it would be posed off the simulation pages, or not by the
  family at all.
- **Kind.** Not a claim about how the model behaves. Draft label: variation ("chance and variation between repeat
  trials"). See question 5.
- **Can the simulation reveal it?** No. Both nodes' own tests say no run is possible: "the 14-day storm simulation
  covers one storm in one place, so a return period … cannot be sampled or compared".
- **Rival wording (new, since neither node has a statement).** ST-F-038 for MC-F-100yr-schedule and ST-F-039 for
  MC-R-event-due, in the table above.
- **Optional further statements** (no id reserved; the owner's C5 names these too, and each is a separate idea):
  - "The bigger a flood is, the less often a flood that big happens." (22272, 22273)
  - "When big floods keep coming close together, something about the rain or the land has changed." (22303, 22276;
    near ST-F-026)

## What else would change once the wording is approved (all drafted, none applied)

- **Claim records** (`claims-flood.json`), for C2, C3 and C4 only. C1 and C5 (with its rivals) go in the about list.
  - Truth in the model: `unknown` for each. No source says what the model computes for infiltration, runoff or
    levee height.
  - Each claim's `settles` measure: for C2, the gauge read above. For C3 and C4, none.
- **GAP-F-07** (flood has one true mechanism claim, ST-F-021) would close once C2, C3 or C4 is entered as a
  mechanism claim on a knowledge node.
- **Reach and menus.** Adding claim records adds items to the flood claims map and so to reach and menu results.
  That is a later unit's change, measured then. Nothing in the menus changed in A2b.
- **Not proposed: triads, tours, affordances or moves** for these claims. Those are later work, which the owner
  reviews.

## Questions for the owner (each with a recommendation)

1. **The route.** Should approved wording come first, then the claims enter the map? That keeps decision D1 and
   follows the GAP-F-06 precedent. The alternative is to amend D1 so a claim can enter the map before its wording is
   approved. That needs a new "pending" state in the statement reader and the claims checks, and a rule that keeps
   pending statements out of every student-facing table. **Recommended: approve or change the wording above; keep D1.**
2. **Mechanisms the model cannot show.** Your ruling of 2026-12-03 on TR-F-05 ("Take out mechanism that can't be
   proven correct") led to the mechanism rule for triad signs: "A true mechanism the model cannot test is never on a
   sign." C3 and C4 are true mechanisms the Flood Explorer cannot show, and C2 is shown only by the water-table line.
   Should they be statements that can be posed, but never on a triad sign unless a run shows them? Or should only
   their effects (ST-F-011, 014, 019) be posed in the simulation, with the mechanisms coded in student answers?
   **Recommended: statements, never on a sign until shown. For C2, say whether the water-table line counts as
   showing it.**
3. **C3's node and its second idea.** K-LP-F-C4 (permeability as a flood factor), or K-LP-F-C7 (ST-F-014's node,
   human actions)? And should "floods come two ways" be its own statement? **Recommended: K-LP-F-C4; the two-ways
   statement left out for now.**
4. **C1 as an about statement** (risk and consequence, like ST-F-017), not a claim. **Recommended: yes.**
5. **C5's label and extra statements.** The draft label is variation; the alternative is outside-the-model. Should
   the two optional statements be authored? **Recommended: variation; optional statements left out for now.**
6. **Pages.** Each claim takes the pages of the approved statement it explains or answers: C1 a3p4 and a5p2; C2
   a2p6; C3 a3p4; C4 a4p5; C5 none. Every claim except C1 is first asked on a page with no Flood Explorer.
   **Recommended: accept.**
