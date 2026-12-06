# B3: does the flood claims map hold? (aggregates only)

Plan 015, unit B3 (`docs/plans/2026-12-05-015-feat-flood-data-informed-scaffolding-plan.md`, with the owner's direction
of 2026-12-05 on evidence from unfinished runs). Written 2026-12-05. **Generated** by `tools/flood-data/b3-edges.mjs`
from `tools/flood-data/b3-claims-map.template.md` and unit B1's per-student output; edit the template, not this file.
Aggregates only: a count of 1 to 4 is written "fewer than 5" and a share resting on one is not printed; a column whose
header ends in " (n)" is a count column. Findings are tagged **measured** or **inferred**. **Nothing in the store was
changed**; section 6 holds proposals for the owner.

## 1. Method

- **Edges**: the 23 edges of `docs/pedagogy/store/authored/dependencies-flood.json` (`DE-F-01`..`DE-F-23`), and its 25
  learning-point edges. The triads' experience names come from the generated `FLOOD_CLAIM_PATHS`
  (`packages/contracts/src/claims/claim-paths.ts`: the triad bank and the owner-approved `experienceMapping`).
- **Evidence for a claim** is its **produced** heading (runs, pairs of runs, or separate-page runs meeting
  `reveal-flood.json`'s conditions; B1-replay.md section 6). The predicted and stated headings are empty for every
  student (no thinking box or statement card existed); consulted is not evidence (the owner's answer 2 on G4). Evidence
  for an **experience** is its first piece in G7's facts.
- **Lenses**: L1 (our readers, natural ends only), L2 (plus every cut with an outcome) and L3 (plus cuts that meet the
  claim's own seen-enough condition; experiences under condition A), as B1-replay.md section 2 defines them.
- **Order**: for each student with evidence for the dependent claim (the edge's `from`), the first record seq of that
  evidence against the first seq of the prerequisite's (`to`): **first** (earlier), **same moment** (the same run end
  made both appear: one run, or one pair, revealed both), **later**, or **never**. Denominator: 306 students with a
  non-empty record; per row, students with the dependent claim under that lens.
- **inferred, and important for reading every row**: these edges say that one claim's content presupposes another's
  (or, for curricular-order edges, that the module teaches one first). Producing revealing runs is not holding a claim.
  What the data measures is the **order in which students had the evidence available**, which is what reach (G8) gates
  on. A row where most students had the dependent's evidence without the prerequisite's says the gate would have held
  them out; it does not show that the conceptual dependency is false.

## 2. Every edge, under L1, L2 and L3 (measured)

| edge | dependent (from) | prerequisite (to) | kind, strength | lens | students with the dependent (n) | prerequisite first (n) | same moment (n) | later (n) | never (n) | share first | largest group |
|---|---|---|---|---|---|---|---|---|---|---|---|
| DE-F-01 | ST-F-028 | ST-F-001 | conceptual, requires | L1 | 160 | 67 | 0 | 7 | 86 | 42% | never (54%) |
| DE-F-01 | ST-F-028 | ST-F-001 | conceptual, requires | L2 | 191 | 125 | 0 | 12 | 54 | 65% | first (65%) |
| DE-F-01 | ST-F-028 | ST-F-001 | conceptual, requires | L3 | 188 | 106 | 0 | 15 | 67 | 56% | first (56%) |
| DE-F-02 | ST-F-028 | ST-F-008 | conceptual, requires | L1 | 160 | 20 | 0 | 0 | 140 | 13% | never (88%) |
| DE-F-02 | ST-F-028 | ST-F-008 | conceptual, requires | L2 | 191 | 79 | 0 | 0 | 112 | 41% | never (59%) |
| DE-F-02 | ST-F-028 | ST-F-008 | conceptual, requires | L3 | 188 | 76 | 0 | 0 | 112 | 40% | never (60%) |
| DE-F-03 | ST-F-028 | ST-F-011 | conceptual, requires | L1 | 160 | 22 | 0 | 0 | 138 | 14% | never (86%) |
| DE-F-03 | ST-F-028 | ST-F-011 | conceptual, requires | L2 | 191 | 83 | fewer than 5 | fewer than 5 | 103 | 43% | never (54%) |
| DE-F-03 | ST-F-028 | ST-F-011 | conceptual, requires | L3 | 188 | 58 | 0 | 0 | 130 | 31% | never (69%) |
| DE-F-04 | ST-F-028 | ST-F-014 | conceptual, requires | L1 | 160 | 19 | 95 | fewer than 5 | 43 | 12% | same moment (59%) |
| DE-F-04 | ST-F-028 | ST-F-014 | conceptual, requires | L2 | 191 | 43 | 128 | fewer than 5 | 17 | 23% | same moment (67%) |
| DE-F-04 | ST-F-028 | ST-F-014 | conceptual, requires | L3 | 188 | 39 | 130 | fewer than 5 | 16 | 21% | same moment (69%) |
| DE-F-05 | ST-F-028 | ST-F-027 | conceptual, order-only | L1 | 160 | 0 | 114 | 11 | 35 | 0% | same moment (71%) |
| DE-F-05 | ST-F-028 | ST-F-027 | conceptual, order-only | L2 | 191 | 0 | 166 | 7 | 18 | 0% | same moment (87%) |
| DE-F-05 | ST-F-028 | ST-F-027 | conceptual, order-only | L3 | 188 | 0 | 164 | 7 | 17 | 0% | same moment (87%) |
| DE-F-06 | ST-F-028 | EXP-F-met-flood-diamond | needs-experience, requires | all | - | - | - | - | - | - | cannot test: prerequisite EXP-F-met-flood-diamond: not observable in our own record either (A1P4 is outside the record) |
| DE-F-07 | ST-F-004 | ST-F-001 | conceptual, requires | L1 | 24 | 17 | 0 | 0 | 7 | 71% | first (71%) |
| DE-F-07 | ST-F-004 | ST-F-001 | conceptual, requires | L2 | 104 | 66 | fewer than 5 | 16 | 19 | 63% | first (63%) |
| DE-F-07 | ST-F-004 | ST-F-001 | conceptual, requires | L3 | 92 | 53 | fewer than 5 | 17 | 20 | 58% | first (58%) |
| DE-F-08 | ST-F-011 | ST-F-008 | conceptual, requires | L1 | 23 | 8 | 0 | 0 | 15 | 35% | never (65%) |
| DE-F-08 | ST-F-011 | ST-F-008 | conceptual, requires | L2 | 92 | 57 | 0 | fewer than 5 | 31 | 62% | first (62%) |
| DE-F-08 | ST-F-011 | ST-F-008 | conceptual, requires | L3 | 60 | 40 | 0 | fewer than 5 | 18 | 67% | first (67%) |
| DE-F-09 | ST-F-021 | ST-F-019 | conceptual, requires | L1 | 11 | fewer than 5 | 0 | 0 | 8 | - | never (73%) |
| DE-F-09 | ST-F-021 | ST-F-019 | conceptual, requires | L2 | 66 | 22 | 0 | 7 | 37 | 33% | never (56%) |
| DE-F-09 | ST-F-021 | ST-F-019 | conceptual, requires | L3 | 53 | 19 | 0 | fewer than 5 | 30 | 36% | never (57%) |
| DE-F-10 | ST-F-023 | ST-F-019 | conceptual, requires | all | - | - | - | - | - | - | cannot test: dependent ST-F-023: produced heading not derivable (levees placed on one bank) |
| DE-F-11 | ST-F-030 | ST-F-019 | conceptual, requires | L1 | 8 | 0 | 8 | 0 | 0 | 0% | same moment (100%) |
| DE-F-11 | ST-F-030 | ST-F-019 | conceptual, requires | L2 | 39 | 0 | 39 | 0 | 0 | 0% | same moment (100%) |
| DE-F-11 | ST-F-030 | ST-F-019 | conceptual, requires | L3 | 33 | 0 | 33 | 0 | 0 | 0% | same moment (100%) |
| DE-F-12 | ST-F-020 | ST-F-019 | conceptual, requires | all | - | - | - | - | - | - | cannot test: dependent ST-F-020: produced heading not derivable (levees placed on one bank) |
| DE-F-13 | ST-F-029 | ST-F-019 | conceptual, requires | L1 | 45 | fewer than 5 | fewer than 5 | 0 | 39 | - | never (87%) |
| DE-F-13 | ST-F-029 | ST-F-019 | conceptual, requires | L2 | 73 | 22 | 6 | fewer than 5 | 44 | 30% | never (60%) |
| DE-F-13 | ST-F-029 | ST-F-019 | conceptual, requires | L3 | 69 | 18 | 6 | fewer than 5 | 44 | 26% | never (64%) |
| DE-F-14 | ST-F-027 | ST-F-014 | conceptual, requires | L1 | 125 | 19 | 98 | 0 | 8 | 15% | same moment (78%) |
| DE-F-14 | ST-F-027 | ST-F-014 | conceptual, requires | L2 | 173 | 41 | 131 | 0 | fewer than 5 | 24% | same moment (76%) |
| DE-F-14 | ST-F-027 | ST-F-014 | conceptual, requires | L3 | 171 | 37 | 133 | 0 | fewer than 5 | 22% | same moment (78%) |
| DE-F-15 | ST-F-027 | EXP-F-changed-one-setting | needs-experience, requires | L1 | 125 | 44 | 0 | 5 | 76 | 35% | never (61%) |
| DE-F-15 | ST-F-027 | EXP-F-changed-one-setting | needs-experience, requires | L2 | 173 | 125 | fewer than 5 | 14 | 31 | 72% | first (72%) |
| DE-F-15 | ST-F-027 | EXP-F-changed-one-setting | needs-experience, requires | L3 | 171 | 116 | fewer than 5 | 13 | 40 | 68% | first (68%) |
| DE-F-16 | ST-F-031 | ST-F-026 | conceptual, requires | L1 | 76 | fewer than 5 | 0 | 0 | 75 | - | never (99%) |
| DE-F-16 | ST-F-031 | ST-F-026 | conceptual, requires | L2 | 125 | fewer than 5 | 0 | 6 | 118 | - | never (94%) |
| DE-F-16 | ST-F-031 | ST-F-026 | conceptual, requires | L3 | 118 | fewer than 5 | 0 | fewer than 5 | 116 | - | never (98%) |
| DE-F-17 | ST-F-031 | ST-F-027 | conceptual, requires | L1 | 76 | 44 | 17 | fewer than 5 | 11 | 58% | first (58%) |
| DE-F-17 | ST-F-031 | ST-F-027 | conceptual, requires | L2 | 125 | 74 | 29 | 13 | 9 | 59% | first (59%) |
| DE-F-17 | ST-F-031 | ST-F-027 | conceptual, requires | L3 | 118 | 65 | 31 | 15 | 7 | 55% | first (55%) |
| DE-F-18 | ST-F-008 | ST-F-001 | curricular-order, order-only | L1 | 21 | 21 | 0 | 0 | 0 | 100% | first (100%) |
| DE-F-18 | ST-F-008 | ST-F-001 | curricular-order, order-only | L2 | 85 | 81 | fewer than 5 | 0 | fewer than 5 | 95% | first (95%) |
| DE-F-18 | ST-F-008 | ST-F-001 | curricular-order, order-only | L3 | 82 | 68 | fewer than 5 | 5 | 6 | 83% | first (83%) |
| DE-F-19 | ST-F-014 | ST-F-011 | curricular-order, order-only | L1 | 119 | 17 | 0 | fewer than 5 | 98 | 14% | never (82%) |
| DE-F-19 | ST-F-014 | ST-F-011 | curricular-order, order-only | L2 | 180 | 54 | fewer than 5 | 28 | 94 | 30% | never (52%) |
| DE-F-19 | ST-F-014 | ST-F-011 | curricular-order, order-only | L3 | 177 | 39 | fewer than 5 | 17 | 120 | 22% | never (68%) |
| DE-F-20 | ST-F-019 | ST-F-014 | curricular-order, order-only | L1 | 8 | 8 | 0 | 0 | 0 | 100% | first (100%) |
| DE-F-20 | ST-F-019 | ST-F-014 | curricular-order, order-only | L2 | 39 | 35 | 0 | fewer than 5 | fewer than 5 | 90% | first (90%) |
| DE-F-20 | ST-F-019 | ST-F-014 | curricular-order, order-only | L3 | 33 | 30 | 0 | fewer than 5 | fewer than 5 | 91% | first (91%) |
| DE-F-21 | ST-F-026 | ST-F-023 | curricular-order, order-only | all | - | - | - | - | - | - | cannot test: prerequisite ST-F-023: produced heading not derivable (levees placed on one bank) |
| DE-F-22 | ST-F-027 | ST-F-026 | curricular-order, order-only | L1 | 125 | fewer than 5 | 0 | fewer than 5 | 123 | - | never (98%) |
| DE-F-22 | ST-F-027 | ST-F-026 | curricular-order, order-only | L2 | 173 | fewer than 5 | fewer than 5 | 6 | 165 | - | never (95%) |
| DE-F-22 | ST-F-027 | ST-F-026 | curricular-order, order-only | L3 | 171 | fewer than 5 | 0 | fewer than 5 | 168 | - | never (98%) |
| DE-F-23 | ST-F-030 | ST-F-023 | curricular-order, order-only | all | - | - | - | - | - | - | cannot test: prerequisite ST-F-023: produced heading not derivable (levees placed on one bank) |

## 3. What the rows say (inferred from the measured rows)

**Holds in the order of evidence** (the prerequisite's evidence usually came first): DE-F-07 (ST-F-004 after ST-F-001),
DE-F-17 (ST-F-031 after ST-F-027), DE-F-18 (ST-F-008 after ST-F-001), DE-F-20 (ST-F-019 after ST-F-014); and, **only once
unfinished runs count** (L2, L3), DE-F-01 (ST-F-028 after ST-F-001), DE-F-08 (ST-F-011 after ST-F-008) and DE-F-15
(ST-F-027 after the experience of changing one setting). Under L1 these three look contradicted ("never" largest): the
natural-end rule, not the students, produced the contradiction.

**Contradicted in the order of evidence** (the largest group never had the prerequisite's evidence, under every lens):

- DE-F-02 and DE-F-03 (ST-F-028, the whole, requires ST-F-008 and ST-F-011): most students with evidence for the whole
  never had evidence for the rain interaction or the water table. ST-F-028's "produced" is weak (one run in one arm of
  its design on one page, B1 section 6.1), and ST-F-008 needs a pair that changes rain alone or storm alone at medium
  water, which few made.
- DE-F-09 and DE-F-13 (ST-F-021 and ST-F-029 require ST-F-019): most students with evidence for "where the levee goes
  matters" or "enough levees keep the city dry" never ran the same storm with and without levees on one page.
  ST-F-019 is first elicited on a4p4, a page with no simulation (A1 section 3), so students may hold it without runs.
- DE-F-16 (ST-F-031 requires ST-F-026) and DE-F-22 (ST-F-027 after ST-F-026): almost no student ever produced ST-F-026.
  Its reveal needs heavy against extreme rain with the storm held; a5p2's instruction changes rain and storm together
  (A1 section 4), so following the page never produces it. The module's design, not the students' order, empties these
  rows.
- DE-F-19 (ST-F-014 after ST-F-011): ST-F-011 evidence rarely precedes ST-F-014's; ST-F-011 is first elicited on a2p5,
  the Lab water model, which is outside our record (A1).

**Same moment** (one run end revealed both claims, so the data cannot order them): DE-F-04 (ST-F-028 and ST-F-014),
DE-F-05 (ST-F-028 and ST-F-027), DE-F-11 (ST-F-030 and ST-F-019, which share one reveal condition), DE-F-14 (ST-F-027
and ST-F-014). All but DE-F-11 join claims that vary the time period, where one run is a separate-page piece for each.

**Cannot be tested** (each row above says why):

- DE-F-06: the prerequisite EXP-F-met-flood-diamond is not observable (A1P4 is outside the record);
- DE-F-10 and DE-F-12: the dependents ST-F-023 and ST-F-020 have no derivable produced heading ("levees placed on one
  bank": no table maps a levee position to a bank);
- DE-F-21 and DE-F-23: the prerequisite ST-F-023, for the same reason;
- and, partly, every edge whose prerequisite is first elicited on a page with no Flood Explorer (A1 section 3:
  ST-F-011 on a2p5, ST-F-014 on a3p3, ST-F-019 on a4p4, ST-F-028 on a3p6, ST-F-030 on a4p6, ST-F-032 on a4p3): a
  student can hold those from a question the record does not see. Unit D1, with coded answers, can test them.

## 4. Learning-point edges

| learning-point edge | disposition in the store | tested as | what the data can say |
|---|---|---|---|
| K-LP-F-C2 requires K-LP-F-C1 | not-pushed | - | cannot test: LP-F-C1 has no claim record of its own: the rival idea ST-F-009 (the flood is over when the rain stops) competes with K-LP-F-C1 and, since its counterpart ST-F-032 (GAP-F-06) was approved on 2026-12-03, is grouped under LP-F-C4, ST-F-032's; a true claim does not require a rival idea |
| K-LP-F-C3 requires K-LP-F-C2 | not-pushed | - | cannot test: No claim record sits on LP-F-C3 (ST-F-022, damage, is an about statement) |
| K-LP-F-C4 requires K-LP-F-C1 | not-pushed | - | cannot test: As the C2 edge: C1 holds only a rival idea |
| K-LP-F-C5 requires K-LP-F-C4 | not-pushed | - | cannot test: LP-F-C5's statement (ST-F-025, the model's limits) is an about statement |
| K-LP-F-C6 requires K-LP-F-C5 | not-pushed | - | cannot test: No claim record sits on LP-F-C5 or LP-F-C6 |
| K-LP-F-C6 requires K-LP-F-C3 | not-pushed | - | cannot test: No claim record sits on LP-F-C3 or LP-F-C6 |
| K-LP-F-C7 requires K-LP-F-C4 | not-pushed | - | cannot test: C7's claims are ST-F-014 (itself the permeability factor) and ST-F-019 (levees); neither presupposes a C4 claim (rain or water table) by its content |
| K-LP-F-C7 requires K-LP-F-C3 | not-pushed | - | cannot test: No claim record sits on LP-F-C3 |
| K-LP-F-C8 requires K-LP-F-C4 | not-pushed | - | cannot test: ST-F-026 is itself a rain claim; ST-F-031's edges go to ST-F-026 and ST-F-027 by its own content; ST-F-029 is a rival idea about levees |
| K-LP-F-C8 requires K-LP-F-C7 | pushed-down | DE-F-13 | see the rows of DE-F-13 |
| K-LP-F-R1 requires K-LP-F-C6 | not-pushed | - | cannot test: No claim record sits on LP-F-R1 (ST-F-013, risk, is an about statement) or LP-F-C6 |
| K-LP-F-R1 part-of K-LP-F-C6 | not-pushed | - | cannot test: As above |
| K-LP-F-R2 requires K-LP-F-C5 | not-pushed | - | cannot test: LP-F-R2's statement (ST-F-018, certainty) is an about statement |
| K-LP-F-R3 part-of K-LP-F-P4 | not-pushed | - | cannot test: Both are practices with no claim record; the skill is the experience EXP-F-changed-one-setting |
| K-LP-F-R4 requires K-LP-F-R3 | pushed-down | DE-F-15 | see the rows of DE-F-15 |
| K-LP-F-R4 requires K-LP-F-C4 | pushed-down | DE-F-14 | see the rows of DE-F-14 |
| K-LP-F-R5 requires K-LP-F-C4 | pushed-down | DE-F-02, DE-F-03 | see the rows of DE-F-02, DE-F-03 |
| K-LP-F-R5 requires K-LP-F-R4 | pushed-down | DE-F-05 | see the rows of DE-F-05 |
| K-LP-F-P2 requires K-LP-F-P3 | not-pushed | - | cannot test: Both are practices with no claim record |
| K-LP-F-P3 requires K-LP-F-P1 | not-pushed | - | cannot test: No claim record sits on LP-F-P3 (ST-F-003, reading the graph's peak, is an about statement); reading the graph is the derived need for the graph |
| K-LP-F-P4 requires K-LP-F-P1 | not-pushed | - | cannot test: Both are practices with no claim record |
| K-LP-F-P5 requires K-LP-F-P1 | not-pushed | - | cannot test: P1 is using the model, which every claim needs (EXP-F-ran); not written per claim |
| K-LP-F-P5 requires K-LP-F-C7 | pushed-down | DE-F-09 | see the rows of DE-F-09 |
| K-LP-F-R6 requires K-LP-F-P5 | pushed-down | DD-ST-F-020-levees, DD-ST-F-023-levees, DD-ST-F-030-levees | see the rows of DD-ST-F-020-levees, DD-ST-F-023-levees, DD-ST-F-030-levees (derived DD edges: not in the generated paths; not tested here) |
| K-LP-F-R6 requires K-LP-F-C7 | pushed-down | DE-F-10, DE-F-11, DE-F-12 | see the rows of DE-F-10, DE-F-11, DE-F-12 |

Of 25 learning-point edges, the store pushes 9 down to claim edges (tested through their DE rows above); the other 16
join nodes with no claim record and cannot be tested from runs. The DD edges named under K-LP-F-R6 are derived
(displays and tools a reveal uses) and are not in the generated paths, so reach never reads them.

## 5. Experiences the triads assume (measured)

For each experience name the triad bank uses (through the approved `experienceMapping`), on each page where a triad
naming it may be used (`fits.pages`): students on the page who had the experience before they first entered it, and by
the end of their last visit. L1 and L3 (only `compared-two-runs` and `placed-levees` depend on runs).

| experience name (triads) | G4 experience(s) | page | triads | students on the page (n) | had it before entering L1 (n) | by leaving L1 (n) | before entering L3 (n) | by leaving L3 (n) | note |
|---|---|---|---|---|---|---|---|---|---|
| compared-two-runs | EXP-F-changed-one-setting | a1p7 | TR-F-03, TR-F-04, TR-F-17 | 284 | fewer than 5 | 7 | fewer than 5 | 21 | 2% / 7% by leaving (L1 / L3) |
| compared-two-runs | EXP-F-changed-one-setting | a2p1 | TR-F-03, TR-F-04, TR-F-17 | 291 | 5 | 35 | 18 | 119 | 12% / 41% by leaving (L1 / L3) |
| compared-two-runs | EXP-F-changed-one-setting | a2p6 | TR-F-03, TR-F-04, TR-F-17, TR-F-06 | 281 | 33 | 52 | 115 | 131 | 19% / 47% by leaving (L1 / L3) |
| compared-two-runs | EXP-F-changed-one-setting | a3p4 | TR-F-03, TR-F-04, TR-F-17, TR-F-06 | 281 | 51 | 52 | 129 | 131 | 19% / 47% by leaving (L1 / L3) |
| compared-two-runs | EXP-F-changed-one-setting | a4p5 | TR-F-03, TR-F-04, TR-F-17, TR-F-06 | 283 | 51 | 53 | 132 | 139 | 19% / 49% by leaving (L1 / L3) |
| compared-two-runs | EXP-F-changed-one-setting | a4p7 | TR-F-03, TR-F-04, TR-F-17, TR-F-06 | 279 | 52 | 53 | 136 | 143 | 19% / 51% by leaving (L1 / L3) |
| compared-two-runs | EXP-F-changed-one-setting | a5p2 | TR-F-03, TR-F-04, TR-F-17, TR-F-06 | 284 | 53 | 56 | 143 | 147 | 20% / 52% by leaving (L1 / L3) |
| compared-two-runs | EXP-F-changed-one-setting | a5p4 | TR-F-03, TR-F-04, TR-F-17, TR-F-06 | 250 | 51 | 51 | 136 | 136 | 20% / 54% by leaving (L1 / L3) |
| compared-two-runs | EXP-F-changed-one-setting | a5p5 | TR-F-03, TR-F-04, TR-F-17, TR-F-06 | 282 | 56 | 61 | 147 | 155 | 22% / 55% by leaving (L1 / L3) |
| compared-two-runs | EXP-F-changed-one-setting | open exploration only | TR-F-16 | - | - | - | - | - | no module page (open exploration) |
| compared-with-given-picture | EXP-F-compared-given-picture | open exploration only | TR-F-07, TR-F-08 | - | - | - | - | - | cannot: not observable in our own record either |
| made-prediction-then-ran | EXP-F-predicted-then-ran | a1p7 | TR-F-01 | - | - | - | - | - | cannot: not observable in our own record either (no structured prediction on a simulation page) |
| made-prediction-then-ran | EXP-F-predicted-then-ran | a2p1 | TR-F-01 | - | - | - | - | - | cannot: not observable in our own record either (no structured prediction on a simulation page) |
| made-prediction-then-ran | EXP-F-predicted-then-ran | a2p6 | TR-F-01 | - | - | - | - | - | cannot: not observable in our own record either (no structured prediction on a simulation page) |
| made-prediction-then-ran | EXP-F-predicted-then-ran | a3p4 | TR-F-01 | - | - | - | - | - | cannot: not observable in our own record either (no structured prediction on a simulation page) |
| made-prediction-then-ran | EXP-F-predicted-then-ran | a4p5 | TR-F-01 | - | - | - | - | - | cannot: not observable in our own record either (no structured prediction on a simulation page) |
| made-prediction-then-ran | EXP-F-predicted-then-ran | a4p7 | TR-F-01 | - | - | - | - | - | cannot: not observable in our own record either (no structured prediction on a simulation page) |
| made-prediction-then-ran | EXP-F-predicted-then-ran | a5p2 | TR-F-01 | - | - | - | - | - | cannot: not observable in our own record either (no structured prediction on a simulation page) |
| made-prediction-then-ran | EXP-F-predicted-then-ran | a5p4 | TR-F-01 | - | - | - | - | - | cannot: not observable in our own record either (no structured prediction on a simulation page) |
| made-prediction-then-ran | EXP-F-predicted-then-ran | a5p5 | TR-F-01 | - | - | - | - | - | cannot: not observable in our own record either (no structured prediction on a simulation page) |
| placed-levees | EXP-F-ran-with-levee | a4p5 | TR-F-09, TR-F-10, TR-F-11, TR-F-13 | 283 | 0 | 29 | 0 | 75 | 10% / 27% by leaving (L1 / L3) |
| placed-levees | EXP-F-ran-with-levee | a4p7 | TR-F-09, TR-F-10, TR-F-11, TR-F-13 | 279 | 26 | 44 | 69 | 107 | 16% / 38% by leaving (L1 / L3) |
| placed-levees | EXP-F-ran-with-levee | a5p5 | TR-F-09, TR-F-10, TR-F-11, TR-F-12, TR-F-13 | 282 | 44 | 86 | 108 | 137 | 30% / 49% by leaving (L1 / L3) |
| placed-levees | EXP-F-ran-with-levee | open exploration only | TR-F-14 | - | - | - | - | - | no module page (open exploration) |
| read-a-gauge | EXP-F-opened-gauge | a2p6 | TR-F-06 | 281 | fewer than 5 | 152 | fewer than 5 | 152 | 54% / 54% by leaving (L1 / L3) |
| read-a-gauge | EXP-F-opened-gauge | a3p4 | TR-F-06 | 281 | 149 | 163 | 149 | 163 | 58% / 58% by leaving (L1 / L3) |
| read-a-gauge | EXP-F-opened-gauge | a4p5 | TR-F-06 | 283 | 161 | 171 | 161 | 171 | 60% / 60% by leaving (L1 / L3) |
| read-a-gauge | EXP-F-opened-gauge | a4p7 | TR-F-06 | 279 | 163 | 177 | 163 | 177 | 63% / 63% by leaving (L1 / L3) |
| read-a-gauge | EXP-F-opened-gauge | a5p2 | TR-F-06 | 284 | 176 | 181 | 176 | 181 | 64% / 64% by leaving (L1 / L3) |
| read-a-gauge | EXP-F-opened-gauge | a5p4 | TR-F-06 | 250 | 167 | 167 | 167 | 167 | 67% / 67% by leaving (L1 / L3) |
| read-a-gauge | EXP-F-opened-gauge | a5p5 | TR-F-06 | 282 | 182 | 188 | 182 | 188 | 67% / 67% by leaving (L1 / L3) |
| read-the-graph | EXP-F-opened-graph | a5p2 | TR-F-05, TR-F-15 | 284 | 188 | 191 | 188 | 191 | 67% / 67% by leaving (L1 / L3) |
| read-the-graph | EXP-F-opened-graph | a5p4 | TR-F-05, TR-F-15 | 250 | 173 | 173 | 173 | 173 | 69% / 69% by leaving (L1 / L3) |
| read-the-graph | EXP-F-opened-graph | a5p5 | TR-F-05, TR-F-15 | 282 | 194 | 198 | 194 | 198 | 70% / 70% by leaving (L1 / L3) |
| saw-flood-continue-after-rain | EXP-F-saw-flood-after-rain | a5p2 | TR-F-05 | - | - | - | - | - | cannot: needs a time course; the logs carry none (B0); B1 gives an analysis-only proxy |
| saw-flood-continue-after-rain | EXP-F-saw-flood-after-rain | a5p4 | TR-F-05 | - | - | - | - | - | cannot: needs a time course; the logs carry none (B0); B1 gives an analysis-only proxy |
| saw-flood-continue-after-rain | EXP-F-saw-flood-after-rain | a5p5 | TR-F-05 | - | - | - | - | - | cannot: needs a time course; the logs carry none (B0); B1 gives an analysis-only proxy |
| saw-levee-worsen-other-bank | EXP-F-saw-other-bank-worse | a4p5 | TR-F-09 | - | - | - | - | - | cannot: not observable in our own record either |
| saw-levee-worsen-other-bank | EXP-F-saw-other-bank-worse | a4p7 | TR-F-09 | - | - | - | - | - | cannot: not observable in our own record either |
| saw-levee-worsen-other-bank | EXP-F-saw-other-bank-worse | a5p5 | TR-F-09 | - | - | - | - | - | cannot: not observable in our own record either |

Reading (inferred):

- **compared-two-runs** (EXP-F-changed-one-setting), which TR-F-03, 04, 06 and 17 assume, is rare on the pages where
  those triads would be used: under L1 about one student in five has it by a5p5; under L3 about half. Most of it is
  made on a2p1 and a2p6.
- **placed-levees** (EXP-F-ran-with-levee) is assumed by the levee triads on a4p5, where nobody can have it on entry
  (the levee button first appears there); by leaving a4p5 a tenth (L1) to a quarter (L3) have it.
- **read-a-gauge** and **read-the-graph** are held by a half to two thirds of students; the graph is open at load, so
  this undercounts reading the graph.
- Four names cannot be evaluated from the logs at all (made-prediction-then-ran, compared-with-given-picture,
  saw-levee-worsen-other-bank, saw-flood-continue-after-rain).

**A1's three contradicted edges, checked against what the data can say:**

- **E1** `ST-F-028 order-only -> ST-F-027` (DE-F-05): L1: 160 with ST-F-028; ST-F-027 first 0, same moment 114, later 11, never 35; L3: 188 with ST-F-028; ST-F-027 first 0, same moment 164, later 7, never 17. **No
  student had ST-F-027's evidence before the whole's**: the two appear at the same run end (both vary the time period,
  so one run on a5p4 is a separate-page piece for each). The data cannot order them; it agrees with A1 that the module
  does not teach ST-F-027 before ST-F-028 (A1: the whole is asked at a3p6). **measured** (the agreement is inferred)
- **E2** `K-LP-F-C8 requires K-LP-F-C7` (pushed down only as DE-F-13): C8's claims against C7's (ST-F-014 or ST-F-019),
  in the order of evidence:

| C8 claim (dependent) | lens | students with it (n) | a C7 claim (ST-F-014 or ST-F-019) first (n) | same moment (n) | later (n) | never (n) |
|---|---|---|---|---|---|---|
| ST-F-026 | L1 | fewer than 5 | fewer than 5 | 0 | fewer than 5 | fewer than 5 |
| ST-F-026 | L2 | 10 | 7 | 0 | fewer than 5 | fewer than 5 |
| ST-F-026 | L3 | 5 | fewer than 5 | 0 | fewer than 5 | fewer than 5 |
| ST-F-029 | L1 | 45 | 35 | 0 | 0 | 10 |
| ST-F-029 | L2 | 73 | 70 | 0 | 0 | fewer than 5 |
| ST-F-029 | L3 | 69 | 65 | 0 | 0 | fewer than 5 |
| ST-F-031 | L1 | 76 | 44 | 15 | fewer than 5 | 15 |
| ST-F-031 | L2 | 125 | 91 | 19 | 7 | 8 |
| ST-F-031 | L3 | 118 | 81 | 23 | 8 | 6 |

  For the levee rival ST-F-029 and the interaction ST-F-031, a C7 claim's evidence usually came first; for the
  climate claim ST-F-026 the counts are too small to say (ST-F-026 is almost never produced, section 3). The data
  cannot separate A1's point (the climate half is asked in activities 1 and 2) because those are question pages.
  **measured**, reading **inferred**
- **E3** `ST-F-026 curricular-order -> ST-F-023` (DE-F-21): cannot be tested (prerequisite ST-F-023: produced heading not derivable (levees placed on one bank)).

## 6. Proposals for the owner (none applied)

Each with its evidence and strength. Store files, generated tables and owner-approved wording are unchanged.

1. **ST-F-026's reveal condition cannot be met by following a5p2.** Evidence: produced by fewer than 5 students under
   L1 and 5 under L3 (B1 section 6.1); DE-F-16 and DE-F-22 are empty for that reason. Options: let the storm vary
   with the rain (`together`) for ST-F-026 on a5p2, or keep the condition and record a5p2 as a page that cannot reveal
   it. **measured** (the count), **inferred** (the cause: A1's reading of the instruction)
2. **One run is "produced" evidence for every claim that varies the time period** (ST-F-014, 015, 027, 028, 031).
   Evidence: ST-F-015 is produced by every student with a completed run; four "same moment" rows. A tier ("one arm on
   one page") or a minimum (both arms seen, on two pages) would separate them. **measured**
3. **Gating ST-F-028 on produced evidence for ST-F-008 and ST-F-011 keeps it out of reach for almost everyone**
   (in reach for no student under L1 and fewer than 5 under L3, B1 section 6.1) while most students produce its
   evidence anyway. Consider letting stated evidence (coded answers, unit C1) satisfy the route, or making the
   each-factor route order-only. **measured** (counts), **inferred** (remedy)
4. **ST-F-020 and ST-F-023 need a levee-position-to-bank table** (G3's question 11) before any edge touching them can
   be read; every `LeveeAdded` carries x and y, so the table would make four edges testable. **measured** (the gap),
   **inferred** (the remedy)
5. **DE-F-15 holds once seen-enough runs count** (L1: "never" largest; L2, L3: "first" about seven in ten). Evidence for
   the owner's direction on unfinished runs. **measured**
6. **DE-F-19's basis ("a3p4 follows a2p6")**: ST-F-011's first elicitation is the Lab model on a2p5, outside the
   record; in the record, ST-F-014's evidence usually comes without ST-F-011's. Keep as order-only (it gates nothing),
   noting that the run data does not show the order. **inferred**
7. **The triads that assume compared-two-runs or placed-levees on early or first levee pages rarely fit** (section 5).
   Either their `pages` could start where the experience is common (after a2p6; after a4p5), or the experience
   could be moved from `holds` to a move that creates it. **measured** (counts), **inferred** (remedy)

**Bail-out check.** No row contradicts an owner-approved edge as the edge states it: the edges are about content and
teaching order, and the rows measure the order of run evidence (section 1). The contradictions in section 3 are
reported as findings for the owner and proposals above, not as framework decisions. **inferred**

## Known weaknesses

- Evidence is runs only; students' answers (Stage C) may show the prerequisite claims held from question pages.
- "Produced" is weak for time-period claims (proposal 2) and inherits B1's seen-enough reconstruction under L3.
- Same-moment ties are by record seq; a pair that completes at one run end reveals both claims at once by construction.
- Students are pooled across 38 classes and pages; the order of pages is the module's for everyone, so "first" is
  partly the curriculum's order.

## What this means for the engine (inferred, from the measured rows)

- **(b) Reach, as gated on produced runs, holds out the claims students are actually testing.** Several requires edges
  are "never" for most students who produce the dependent's evidence. An engine that scaffolds toward claims within
  reach would rarely point at the claims the student's runs are about. Either the gates should accept stated or
  exposed evidence, or the engine should scaffold from what was produced and attended (B1 section 8) rather than from
  reach.
- **(c) The edges that hold are the ones the module's sequence builds** (topography before rain, permeability before
  levees, the future map before the combined claim); the ones that fail need a contrast the module does not ask for
  (rain alone, with and without levees on one page, heavy against extreme). Those are the comparisons an open-ended
  environment must prompt for if the map's prerequisites are to be met by evidence.
- **Counting unfinished runs changes three edges from contradicted to holding** (DE-F-01, 08, 15): the owner's direction
  on seen-enough evidence matters for the map, not only for the facts.
