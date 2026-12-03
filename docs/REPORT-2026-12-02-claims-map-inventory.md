<!-- Saved verbatim by the orchestrator on 2026-12-02 from a read-only assessment by a delegated agent (branch reporting at 6c9e948; flood's page table read from branch flood-facts). It is the evidence base for plan 012. Its claims were not re-verified line by line by the orchestrator; its own conventions mark what is in the data and what is the agent's reading. -->

# Claims-map inventory: what the repository holds and what is missing

Read-only. Worktree `/Users/chaddorsey/.hazbot-worktrees/reporting`, branch `reporting`, HEAD `6c9e948`. Flood's page table was read from branch `flood-facts` with `git show`.

Conventions in this report:
- **(data)** means the file says it.
- **(my reading)** means I inferred it.
- Paths are relative to the worktree. `store/` means `docs/pedagogy/store/`.
- Counts were computed from the JSON with scripts. They were not copied from prose.

## 0. Headline findings

1. **The mined learning points are coarse, and the statements are the fine-grained claims.** `LP-W-C4` is one node ("factors ... are drought, vegetation type, topography, wind strength & direction, and so on"). 4 wildfire statements sit directly on it: ST-W-001, 006, 011 and 016, one per factor. Another 12 misconception statements sit on rivals that compete with it. `LP-F-C4` is likewise one node, with 3 direct statements and 5 via rivals. A claims map of "relationships between variables" does not exist as nodes. It exists only as approved statements. The only link from a statement to a node is `knowledge` or `misconception` in `store/statements.json`.
2. **Half the statement bank is misconception-phrased.** Wildfire has 31 misconception and 22 knowledge statements. Flood has 12 misconception and 19 knowledge. Misconception statements are false claims for the student to agree with, disagree with or wonder about. The true claim is the competing knowledge node (`competes-with`), and the node is often a single bundle.
3. **"Shown by" data is a misconception detector, not a relationship-reveal condition.** It is student behaviour (a phrase, an answer, a set-up pattern). Only 3 of 33 wildfire edges on statement nodes are evaluable from the record. Condition-for-reveal data exists only as `tested_by`, whose experiment field is free text.
4. **Plan 011's finding 5 is contradicted by the store.** Plan 011 (`docs/plans/2026-12-02-011-...md`, "Why this plan exists", item 5) says there is no `tested_by`, `shown-by` or `competes-with` data for flood's statements. `store/misconceptions.json` holds all three for flood nodes. What flood lacks is the generated code table and the predicates. Details are in section 3.
5. **`ct-evidence.json` is stale on flood statements.** Its need `flood-statements` says "not built (plan 010 units C12 then C13)". HEAD `6c9e948` is "feat(C13): the statement card ... on flood pages behind statements=1". `flood-words` and `flood-time-course` are still true.
6. **Dependencies exist only as authored `requires` / `part-of` edges between learning points.** They are the P8 agent's inference, not sourced edges. Nothing relates statements to each other, and nothing records experiences as prerequisites.
7. **Systems-reasoning tags are not stored per statement or per learning point.** What exists is the claim kind per statement (not owner-reviewed), plus the S1 to S6 matrix cells with example statement ids. Wildfire has 0 statements of kind `whole`.
8. **Only the 11 wildfire and 9 flood simulation pages are mapped.** The curriculum has many more pages. 147 of wildfire's 287 teacher-guidance entries and 165 of flood's 248 are on non-simulation pages. No learning point or statement is mapped to those pages.

---

## 1. The goals as mined

### 1.1 Shape and counts

**Learning points** are in `store/lesson.json` under `learning_points`.
- Fields: `module, id, kind, text, basis, source, locator`.
- Ids are `LP-<W|F|C>-<C|P|R><n>`.
- There is no `pages` field on a learning point. Pages point to learning points through `pages[].learning_points`.

**Pages** are in `lesson.json` under `pages`. Fields: `id, module, page, page_ref, title, inquiry{type,reason,basis,source,locator}, learning_points[], background[], scaffolds[], evidence, student_evidence`. Counts: wildfire 11, flood 9, Connected Bio 21.

**Knowledge nodes** are in `store/knowledge.json` under `nodes`. This is one node per learning point, generated, with id `K-<LP id>`.
- Fields: `id, kind, module, text, basis, source, locator, learning_points[], pages[], evidence[]`.
- Edges are in `edges[]`: `from, type, to, basis, inferred_from`.
- There are 103 edges in all. Types: 63 `requires`, 28 `generalises`, 12 `part-of`.

**Misconception nodes** are in `store/misconceptions.json` under `nodes`.
- Fields: `id, text, origin (literature|codebook|lesson), literature[], module, basis, source, locator, prevalence, pages[], tested_by[]`.
- Edges are in `edges[]`: 149 `competes-with` (all misconception to knowledge), 95 `shown-by` (each with `observable` and `page`), 58 `often-with`.
- Per simulation (module field): wildfire 23, flood 26, `all` (the `MC-X-*` ones) 9.
- Origins: 8 codebook, 22 lesson, 54 literature.

**Counts per simulation:**

| | Learning points = knowledge nodes | Content | Practice | Reasoning | Misconception nodes | Approved statements |
|---|---|---|---|---|---|---|
| Wildfire | 20 | 8 (W-C1..C8) | 6 | 6 | 23 (+9 `all`) | 53 (47 ST-W, 6 ST-X) |
| Flood | 19 | 8 | 5 | 6 | 26 (+ the same 9 `all`) | 31 |

Authored edges (`store/authored/knowledge-edges-wildfire.json`, `-flood.json`; `basis: inferred`):
- Wildfire: 16 `requires` and 4 `part-of`.
- Flood: 23 `requires` and 2 `part-of`.
- 18 `generalises` edges run from wildfire to flood nodes.

Statements link only to a node, never to a learning point directly. Nodes link to pages only through the lesson pages. `knowledge.json` `pages` is empty for some nodes (for example K-LP-W-C1). Sources are linked by the `source` and `locator` fields. `store/sources.json` holds 496 source records.

### 1.2 Wildfire learning points and knowledge nodes

Type is my classification: R = relationship between variables, F = single fact or definition, L = about the model's limits or uncertainty, P = procedure or inquiry practice. Pages come from `lesson.json` `pages[].learning_points` (data).

| Id | Content (shortened) | Type (my reading) | Pages |
|---|---|---|---|
| LP-W-C1 | W1. Wildfire is an unplanned fire in a natural area; hazards are intense widespread fire and smoke | F | none of the 11 |
| LP-W-C2 | W2. Fires become hazards when they approach where people live | F | A4P1 |
| LP-W-C3 | W3. Wildfire hazards cause damage and loss to resources | F | none |
| LP-W-C4 | W4. Factors influencing formation and progression: drought, vegetation, topography, wind strength and direction, and so on | R (a bundle of several relationships) | A2P3, A2P4, A2P5, A3P2, A3P3, A3P4, A3P5 |
| LP-W-C5 | W5. (ontic uncertainty) Predicting likelihood and impact involves uncertainty | L (uncertainty) | A4P1, A5P5 |
| LP-W-C6 | W6. (epistemic uncertainty) Risk involves both uncertainty and impact at a place | F (definition of risk) | A4P1, A4P6 |
| LP-W-C7 | W7. Human actions can increase or decrease short- and long-term risk | R | A3P3, A3P5, A4P4, A4P6, A5P5 |
| LP-W-C8 | W8. Future risk increases given climate change and land management | R | A5P5 |
| LP-W-P1 | Plan an investigation: identify independent and dependent variables and controls | P | A2P3, A2P4, A3P2, A3P4 |
| LP-W-P2 | Construct, analyse and interpret graphs | P | A2P4, A2P5, A3P2, A3P3 |
| LP-W-P3 | Use a model of a simple system with uncertain factors | P/L | A4P1 |
| LP-W-P4 | Construct an explanation with relationships between variables | P | A2P3, A2P5, A3P5 |
| LP-W-P5 | Argument supported by evidence | P | A3P3, A4P6 |
| LP-W-P6 | Design project, design cycle | P | A4P4, A4P6, A5P5 |
| LP-W-R1 | Set up controlled experiments: change one factor, keep others constant | P | A2P3, A2P4, A3P2, A3P5 |
| LP-W-R2 | Claim agrees with the runs actually made, plus a mechanism, often a side of the Fire Triangle | P | A2P3, A2P5, A3P2, A3P3 |
| LP-W-R3 | Include uncertainty when making predictions | L | A4P1, A4P6 |
| LP-W-R4 | Judge what the simulation leaves out and how far a run bears on a real fire | L | A4P4, A5P5 |
| LP-W-R5 | A combination of factors (dry vegetation, high winds) produces the most intense fires | R (interaction) | A3P4, A3P5 |
| LP-W-R6 | Iterative trial and error, refining strategies across trials | P | A4P4, A4P6, A5P5 |

Wildfire page order and inquiry type (data, `lesson.json`):
- Causal: A2P3 (drought), A2P4 (wind), A2P5 (slope), A3P2 (vegetation), A3P3 (suppression), A3P4 (intensity), A3P5 (standing through fire).
- Forecasting: A4P1.
- Mitigation: A4P4, A4P6, A5P5.

### 1.3 Flood learning points and knowledge nodes

| Id | Content (shortened) | Type (my reading) | Pages |
|---|---|---|---|
| LP-F-C1 | Floods are caused by heavy rain, snowmelt or surge; hazards are currents and deep water | F | none |
| LP-F-C2 | Floods become hazards near the river or at similar or lower elevation | R (location) | A1P7, A3P4 |
| LP-F-C3 | Flood hazards cause damage and loss | F | A4P5, A5P2, A5P5 |
| LP-F-C4 | Factors: amount, intensity and duration of rain, topography, proximity, vegetation, permeability, water in the river | R (bundle) | A1P7, A2P1, A2P6, A3P4, A5P2, A5P4 |
| LP-F-C5 | Predicting likelihood and impact involves uncertainty | L | A3P4, A4P7 |
| LP-F-C6 | Risk involves uncertainty and impact at a place and time | F | A2P6, A3P4, A4P7, A5P4 |
| LP-F-C7 | Human actions (building, paving, levees) raise or lower risk | R | A3P4, A4P5, A4P7, A5P4, A5P5 |
| LP-F-C8 | Future risk increases with climate change and land management | R | A5P2, A5P4, A5P5 |
| LP-F-P1 | Use the Flood Explorer as a model | P | A1P7, A2P6, A4P5 |
| LP-F-P2 | Argument from evidence | P | A2P6, A3P4, A4P7, A5P4 |
| LP-F-P3 | Read flooded acres and days flooded from the graph; compare graphs | P | A1P7, A2P1, A5P2, A5P4 |
| LP-F-P4 | Plan and carry out investigations; choose several storms | P | A2P1 |
| LP-F-P5 | Design under constraint (levees) | P | A4P5, A4P7, A5P5 |
| LP-F-R1 | Judge risk = likelihood times damage at a place | F | A2P6, A5P2 |
| LP-F-R2 | Move from personal uncertainty to uncertainty explained with model evidence | L | A3P4, A4P7 |
| LP-F-R3 | Control of variables | P | A2P1 |
| LP-F-R4 | Compare across maps and times; attribute difference to land change | R | A3P4, A5P4 |
| LP-F-R5 | Systems reasoning with the Flood Diamond: several interacting factors plus human factors set flood extent | R (whole) | A5P4, A5P5 |
| LP-F-R6 | Trade-offs and unintended consequences: protection in one place can worsen flooding elsewhere | R | A4P5, A4P7, A5P5 |

Flood page order and inquiry type (data):
- A1P7 and A2P1, A2P6, A3P4 are causal.
- A4P5, A4P7 and A5P5 are mitigation.
- A5P2 and A5P4 are forecasting.

### 1.4 Misconception nodes

Misconception nodes, with their `tested_by` and `shown-by` edges, are in `store/misconceptions.json`. For a statement-by-statement view, see section 2.2 (the node column).

---

## 2. The statements as a claim set

**Where the statements live:**
- `store/statements.json` holds 135 statements: C 51, W 47, F 31, X 6.
- `store/approved-statements.json` has 75 rows, of which 22 are page-level "ask" prompts (`A2P3-ask-1`, ...). Of the other 53, 50 are `approve` and 3 are `edit` (ST-W-001, ST-W-040, ST-X-003).
- `store/approved-statements-flood.json` has 49 rows: 18 "ask" prompts and 31 ST-F rows. 30 are `approve` and 1 is `edit` (the `F-A2P1-ask-1` prompt).
- Reviewer for both: "Chad Dorsey", 2026-12-01.
- Code tables: `packages/contracts/src/statements/wildfire.ts` and `flood.ts`. Each row has `id, words, nodeId, nodeKind, pages, responses`.
- `wildfire.ts` gives ST-X-005 and ST-X-006 empty `pages`, so they are never posable on wildfire. ST-X-005 is flood's procedure node and ST-X-006 is a Connected Bio node. Posable wildfire statements: 51.

**Claim kinds:**
- They are in `store/authored/claim-kinds.json`: 87 classified and 48 unclassified.
- `reviewed_by_owner: false` (data). The plan 010 ruling S6 says the owner reviews them.
- Code copy: `packages/reporting/src/claim-kinds.generated.ts` and `FLOOD_STATEMENT_KIND` in `flood.ts`.

### 2.1 Counts

| | Wildfire (53) | Flood (31) |
|---|---|---|
| By node type | 22 knowledge, 31 misconception | 19 knowledge, 12 misconception |
| effect | 11 | 9 |
| condition | 5 | 6 |
| interaction | 2 | 3 |
| mechanism | 10 (only ST-W-021 is a true claim) | 2 (ST-F-021 true; ST-F-009 false) |
| whole | 0 | 1 (ST-F-028) |
| about:procedure | 11 | 1 |
| about:variation | 4 | 0 |
| about:representation | 3 | 1 |
| about:model-limits | 3 | 1 |
| about:risk-and-consequence | 1 | 5 |
| about:certainty-and-decision | 0 | 2 |
| about:definition-or-structure | 2 | 0 |
| about:outside-the-model | 1 | 0 |
| Claim-kinded total / "about" total | 28 / 25 | 21 / 10 |

Procedure nodes are K-LP-F-R3, K-LP-W-R1, MC-X-confounded-comparison and MC-X-single-run (`store/authored/statement-kinds.json`, `procedure`). A statement on a procedure node is posed only after the student has signalled a wish to test (plan 007 amendment 18).

### 2.2 Every approved statement

The first four columns are data: `statements.json` and `claim-kinds.json`. In "Node", K means a knowledge statement and M a misconception statement. "Rival K" is the knowledge node that `competes-with` the misconception (data).

**Wildfire**

| Id | Kind | Node | Pages | Words (shortened) |
|---|---|---|---|---|
| ST-W-001 | effect | K W-C4 | a2p3 | Fire spreads faster in drought than in moist vegetation |
| ST-W-002 | proc | K W-R1 | a2p3 | Compare fairly: change only drought |
| ST-W-003 | effect | M spark-location-irrelevant (rival W-C4, W-R1) | a2p3 | Spark location doesn't change spread |
| ST-W-004 | proc | K W-R2 | a2p3 | Answer must match the runs I did, and say why |
| ST-W-005 | proc | M confounded-comparison | a2p3 | Change terrain and drought together and still tell which |
| ST-W-006 | effect | K W-C4 | a2p4 | Stronger wind, more acres in the same time |
| ST-W-007 | effect | M oxygen-role-unclear | a2p4 | Fire only needs air present; airflow doesn't matter |
| ST-W-008 | effect | M wind-not-slope | a2p4 | Mountain differences are only wind, not slope |
| ST-W-009 | proc | K W-R1 | a2p4 | Keep the spark in the same spot |
| ST-W-010 | condition | M causes-dont-add | a2p4 | Wind helps sometimes, so can't say it speeds spread |
| ST-W-011 | effect | K W-C4 | a2p5 | Bottom-start fire reaches the top faster than the reverse |
| ST-W-012 | mechanism | M gravity | a2p5 | Downhill faster because gravity |
| ST-W-013 | mechanism | M ball-rolling | a2p5 | Fire is like a ball |
| ST-W-014 | mechanism | M more-oxygen-at-top | a2p5 | More oxygen at the top |
| ST-W-015 | mechanism | M warmer-at-top | a2p5 | Hotter at the top |
| ST-W-016 | effect | K W-C4 | a3p2 | Thin closely spaced vegetation spreads faster than forest |
| ST-W-017 | proc | K W-R1 | a3p2 | Keep drought and terrain same so vegetation is the only difference |
| ST-W-018 | effect | M some-fuels-wont-burn | a3p2 | Some vegetation can't burn |
| ST-W-019 | about:representation | M slope-height-confusion | a3p2 | Line ending highest = fastest spread |
| ST-W-020 | mechanism | M more-fuel-at-top | a3p2 | More vegetation at the top |
| ST-W-021 | mechanism | K W-C7 | a3p3 | Decades of suppression leave more dead fuel |
| ST-W-022 | mechanism | M suppression-means-less-fuel | a3p3 | Putting out every fire leaves less to burn |
| ST-W-023 | mechanism | M fuel-used-up | a3p3 | Burned place has no fuel left |
| ST-W-024 | interaction | K W-R5 | a3p4 | Dry, thick vegetation plus high wind gives the most intense fire |
| ST-W-025 | about:definition | M spread-equals-intensity | a3p4 | Most acres fastest = most intense |
| ST-W-026 | about:definition | M bigger-is-hotter | a3p4 | Bigger fire is always hotter |
| ST-W-027 | interaction | M causes-dont-add | a3p4 | Wind and dryness just add up |
| ST-W-028 | effect | K W-C7 | a3p5 | Less built-up fuel, more trees survive |
| ST-W-029 | mechanism | M fuel-used-up | a3p5 | Burned patch can never burn again |
| ST-W-030 | proc | K W-R1 | a3p5 | Everything the same except forest type |
| ST-W-031 | about:variation | K W-C5 | a4p1 | Same set-up can give a different fire |
| ST-W-032 | proc | M single-run | a4p1 | One run is enough to say which town burns |
| ST-W-033 | about:risk | K W-C6 | a4p1 | Risk depends on likelihood and harm |
| ST-W-034 | about:variation | M outcome-approach | a4p1 | Nobody can say which town is more at risk |
| ST-W-035 | about:variation | M variation-as-error | a4p1 | If three runs differ, the model is broken |
| ST-W-036 | condition | K W-R6 | a4p4 | Helitack and firelines work best when the fire has just started |
| ST-W-037 | condition | M mitigation-always-works | a4p4 | Fireline always stops a fire |
| ST-W-038 | mechanism | M water-neutralises | a4p4 | Water neutralises flames |
| ST-W-039 | effect | K W-P2 | a4p4 | After a good move the graph line gets flatter |
| ST-W-040 | about:representation | M slope-not-in-science | a4p4 | Steepness tells me nothing about the fire |
| ST-W-041 | effect | K W-C7 | a4p6 | Placement changes which towns burn |
| ST-W-042 | about:model-limits | M model-is-world | a4p6 | Model says saved, so real fire wouldn't burn it |
| ST-W-043 | proc | K W-R6 | a4p6 | Improve a plan by trying placements and comparing |
| ST-W-044 | condition | K W-C8 | a5p5 | Severe drought makes fire harder to contain than moderate |
| ST-W-045 | condition | M mitigation-always-works | a5p5 | Firelines contain a fire even in severe drought |
| ST-W-046 | about:outside-the-model | M always-accidental | a5p5 | Wildfires are always accidents and do nothing good |
| ST-W-047 | about:model-limits | K W-R4 | a5p5 | Model leaves things out; a guide, not a prediction |
| ST-X-001 | proc | M confounded-comparison | a2p3 | Change several settings at once and still tell which |
| ST-X-002 | proc | M single-run | a4p1 | One run is enough |
| ST-X-003 | about:representation | M graph-as-picture | a2p5 | Graph line is a picture of what happened |
| ST-X-004 | about:model-limits | M model-is-world | a5p5 | Model = real world |
| ST-X-005 | proc | K F-R3 (flood node) | none | Change one setting at a time |
| ST-X-006 | about:variation | K C-R5 (Connected Bio node) | none | Small differences are chance |

**Flood**

| Id | Kind | Node | Pages | Words (shortened) |
|---|---|---|---|---|
| ST-F-001 | effect | K F-C2 | a1p7 | Areas next to and lower than the river flood |
| ST-F-002 | effect | M one-place-floods | a1p7 | Only the spot I picked floods |
| ST-F-003 | about:representation | K F-P3 | a1p7 | Highest point on the line is the most acres flooded |
| ST-F-004 | interaction | K F-C4 | a1p7 | Where it floods depends on rain and land together |
| ST-F-005 | condition | M heavy-rain-always-floods | a2p1 | Heavy rain always floods, even if short |
| ST-F-006 | condition | M long-storm-always-floods | a2p1 | Long storm floods even if light |
| ST-F-007 | proc | K F-R3 | a2p1, a2p6 | Change one setting at a time |
| ST-F-008 | interaction | K F-C4 | a2p1 | Rain amount and duration work together |
| ST-F-009 | mechanism | M floods-stop-with-rain | a1p7, a2p1, a5p2 | Rain stops, flood is over |
| ST-F-010 | effect | M start-water-irrelevant | a2p6 | Ground wetness doesn't matter |
| ST-F-011 | condition | K F-C4 | a2p6 | High water table, even a smaller storm floods |
| ST-F-012 | about:risk | M risk-is-flood-size-only | a2p6 | Most flooded place is highest risk |
| ST-F-013 | about:risk | K F-R1 | a2p6 | Risk higher where flood likely and more to lose |
| ST-F-014 | effect | K F-C7 | a3p4 | Building on farmland and paving makes floods bigger |
| ST-F-015 | condition | M flood-size-fixed-by-storm | a3p4, a5p4 | Same storm, same flood on any map |
| ST-F-016 | about:risk | M risk-is-people-only | a3p4, a5p4 | Silver City is at more risk only because of people |
| ST-F-017 | about:risk | M only-flooded-places-affected | a3p4, a5p2 | Only flooded buildings affect people |
| ST-F-018 | about:certainty | K F-R2 | a3p4, a4p7 | Say how sure, then explain with the model |
| ST-F-019 | effect | K F-C7 | a4p5 | A levee can keep water away from the place it protects |
| ST-F-020 | effect | M levee-no-side-effect | a4p5, a4p7 | A levee only helps |
| ST-F-021 | mechanism | K F-P5 | a4p5 | Placement matters; water goes around the end |
| ST-F-022 | about:risk | K F-C3 | a4p5, a5p2 | Hospital flood hurts more people than an empty field |
| ST-F-023 | effect | K F-R6 | a4p7 | Protecting one bank can push water onto the other |
| ST-F-024 | about:certainty | M wait-for-certainty | a4p7 | If not sure levees work, better to wait |
| ST-F-025 | about:model-limits | K F-C5 | a4p7 | Fairly sure of model, not sure of real flood |
| ST-F-026 | effect | K F-C8 | a5p2 | Warmer-climate storm makes floods bigger and longer |
| ST-F-027 | condition | K F-R4 | a5p4 | Same storm floods the future map worse |
| ST-F-028 | whole | K F-R5 | a5p4, a5p5 | Rain, land shape, ground and water table decide together |
| ST-F-029 | condition | M levees-stop-all | a5p5 | Enough levees keep the city dry even in extreme rain |
| ST-F-030 | effect | K F-R6 | a5p5 | A levee that protects one place can mean more water downstream |
| ST-F-031 | interaction | K F-C8 | a5p5 | Extreme rain and more pavement make the city harder to protect |

### 2.3 Coverage check

**How I matched.**
- Statement to node uses the `knowledge` or `misconception` field (data).
- A misconception statement counts as expressing a learning point only through a `competes-with` edge (data) to a knowledge node.
- "Direct" means the statement's own node is that learning point's node.
- I did not match by reading text, except for the qualitative remarks.
- No statement traces to no node. All 135 statements have a node. Every misconception statement has at least one `competes-with` knowledge node.
- Several nodes in the wildfire table belong to other simulations (K-LP-C-R5, K-LP-F-R3). That is cross-module reuse, not a defect.

**Wildfire learning points**

| LP | Direct statements | Only via rival misconception statements | None |
|---|---|---|---|
| W-C1 | none | ST-W-046 | |
| W-C2 | none | none | **none** |
| W-C3 | none | none | **none** |
| W-C4 | 001, 006, 011, 016 | 003, 007, 008, 012, 013, 014, 015, 018, 020, 023, 025, 029 | |
| W-C5 | 031 | 032, 034, X-002 | |
| W-C6 | 033 | 034 | |
| W-C7 | 021, 028, 041 | 022, 023, 029, 037, 038, 045 | |
| W-C8 | 044 | 046 | |
| W-P1 | none | none | **none** |
| W-P2 | 039 | 019, 040, X-003 | |
| W-P3 | none | 042, X-004 | |
| W-P4 | none | none | **none** |
| W-P5 | none | none | **none** |
| W-P6 | none | none | **none** |
| W-R1 | 002, 009, 017, 030 | 003, 005, 010, 027, X-001 | |
| W-R2 | 004 | 007, 008, 012..015, 020 | |
| W-R3 | none | 032, 035, X-002 | |
| W-R4 | 047 | 042, X-004 | |
| W-R5 | 024 | 010, 025, 026, 027 | |
| W-R6 | 036, 043 | 037, 045 | |

- No statement at all: W-C2, W-C3, W-P1, W-P4, W-P5, W-P6.
- Only a false rival statement: W-C1, W-P3, W-R3.

**Flood learning points**

| LP | Direct | Only via rivals | None |
|---|---|---|---|
| F-C1 | none | ST-F-009 | |
| F-C2 | 001 | 002 | |
| F-C3 | 022 | 017 | |
| F-C4 | 004, 008, 011 | 005, 006, 009, 010, 015 | |
| F-C5 | 025 | none | |
| F-C6 | none | 012, 016 | |
| F-C7 | 014, 019 | 020, 029 | |
| F-C8 | 026, 031 | 029 | |
| F-P1 | none | X-004 | |
| F-P2 | none | none | **none** |
| F-P3 | 003 | X-003 | |
| F-P4 | none | none | **none** |
| F-P5 | 021 | none | |
| F-R1 | 013 | 012, 016 | |
| F-R2 | 018 | 024 | |
| F-R3 | 007, X-005 | X-001 | |
| F-R4 | 027 | 015 | |
| F-R5 | 028 | none | |
| F-R6 | 023, 030 | 020 | |

- No statement: F-P2 and F-P4.
- Only via a rival: F-C1, F-C6, F-P1.

**Observations (my reading).**
- The relationships a student should hold are carried by the statements, not by nodes. Wildfire's effect and condition relationships are ST-W-001, 006, 011, 016, 028, 036, 039, 041 and 044, plus the interactions ST-W-024 and 027.
- Wildfire statements say nothing true about human cause of ignition, damage and loss (W-C2, W-C3), or most practices.
- Flood's variable relationships (rain, duration, water level, map, levee) are well covered. Permeability as its own factor has no statement of its own. ST-F-014 ("building on farmland and paving") is the nearest, and ST-F-028 names "the ground".

---

## 3. What would reveal each claim

### 3.1 Wildfire node table

The table is `packages/contracts/src/statements/wildfire-nodes.ts`. It is generated by `scripts/pedagogy-statement-nodes-table.mjs`. It has 38 rows, one per node that an approved statement is about. Row fields (data, `IdeaNodeRow` in `engine.ts`):
- `test`: one of `usable`, `needs`, `none_possible`, `none` (`IDEA_TEST_STATUSES`, `engine.ts:395`).
- `competesWith[]`.
- `procedure`.
- `shownBy[]`, each with `page`, `observable`, `predicate|null` and `skipped`.

Counts I computed from the file:
- `test`: 20 usable, 4 needs, 1 none_possible, 13 none. All 13 `none` rows are knowledge nodes, because no knowledge node carries a `tested_by`.
- `procedure: true`: 4 rows.
- `shownBy` edges: 33 across the 25 misconception rows. Knowledge rows have none.
- Evaluable predicates (`predicate` not null): **3 of 33**.

The three predicates are in `apps/activity/src/engine/state/shown-by.ts`:

| Predicate | Node | Page |
|---|---|---|
| `two-sparks-in-one-zone` | MC-W-spark-location-irrelevant | a2p3 |
| `wind-above-page-start` | MC-W-wind-not-slope | a2p5 |
| `zones-differ-on-two-or-more` | MC-X-confounded-comparison | a2p3 |

Why the other 30 are not evaluable (data). The skip reason is in the table, and `docs/completion/T5.md` explains the engine facts:
- 30 of the 33 edges are phrases in a written explanation or answers to curriculum questions. The reason quoted in `wildfire-nodes.ts` is "a phrase in a written explanation: the page does not capture the curriculum's questions (owner decision E2), so the record holds no such answer".
- Several also add: "engine facts are derived for a2p3 and a2p5 only".
- Each predicate is evaluated over every run started on the edge's page. It produces a `shown-by` item with polarity `neither`. It never asserts a misconception (`shown-by.ts` header; FRAMEWORK part 6).

**Wildfire `tested_by`** (`store/misconceptions.json`, per node; wildfire entries on nodes of module wildfire or `all`):
- 23 usable, 6 needs, 3 none_possible.
- Fields: `sim, experiment` (free text), `actions[]`, `targets[]` (`surface.json` ids), or `needs` or `none_possible`.
- `experiment` is the only place the conditions that reveal a relationship are written down, and it is free text. Examples:
  - Gravity and the other "top of the mountain" misconceptions: "Spark at the bottom ... one zone and at the top in the other, with identical terrain, vegetation, drought and wind, then compare which zone's line ... is steeper".
  - `MC-W-mitigation-always-works`: "fireline at 0 mph wind, then repeat at the strongest wind and severe drought".
  - `MC-X-causes-dont-add`: "Run wind only, dryness only, then both".
- The `needs` entries name model views that do not exist: oxygen independent of wind, fuel remaining, heat transfer, flame direction, fuel moisture under a helitack.
- `none_possible` covers black smoke, fire as matter and wildfire cause.

**Competes-with.** 149 edges, all from a misconception to a knowledge node (T5 note). In wildfire's table, `competesWith` is the node-to-node rivalry. It is a rivalry, not a dependency (see section 8).

### 3.2 Flood

The store holds:
- `tested_by` for flood on 35 entries: 19 usable, 6 needs, 10 none_possible.
- 23 `shown-by` edges on flood pages (14 of them from MC-F-* nodes).
- 32 `competes-with` edges from MC-F and MC-R nodes.

The code holds none of it:
- No node table for flood.
- No predicates.
- `engine=causal` is refused on flood.
- `FLOOD_STATEMENTS` is "Data only: nothing reads it yet" (`flood.ts` header), though C13 now mounts a card behind `statements=1`.

Flood `tested_by` experiments are free text. Examples:
- "Run the same heavy, long storm at low, medium and high starting water level and compare the three gauges and the graph" (MC-F-start-water-irrelevant).
- "Place levees on one bank ... compare gauge 1 and the far bank" (MC-F-levee-no-side-effect).

Reveal conditions the data says are impossible in flood:
- Return periods and 100-year floods.
- Climate attribution.
- Repeat-run variation (`MC-X-single-run`, `outcome-approach`, `variation-as-error` are `needs`: "repeat runs give identical results").
- Porosity separate from permeability.
- Water in the ground as a visible pool.

### 3.3 Relationships testable with which settings, on which pages

**Wildfire** (`apps/activity/src/rungs/rungs.json`, `params` per page; `apps/activity/src/engine/facts/pages.ts`):

| Page | Preset | Offers (data) |
|---|---|---|
| a2p3 | plainsTwoZone | drought (None, Mild, Medium); severe drought off |
| a2p4 | plainsTwoZone (same params as a2p3) | wind on step 2 of Setup; Graph tab |
| a2p5 | mountainTwoZoneFixedTerrain | spark at top or bottom of a mountain; wind starts at 0 |
| a3p2 | threeGreenZonePlains | vegetation in three zones |
| a3p3 | mountainTwoZone | forest with suppression (not set false from here on) |
| a3p4, a3p5 | shrubThreeZone, mountainTwoZone | burn index (`showBurnIndex: true`) |
| a4p1 | defaultTwoZoneFixedTerrain | wind fixed at 2, spark fixed; repeats and towns |
| a4p4 | townsThreeZone | fireline and helitack (not set false) |
| a4p6 | dryTownsThreeZone | fireline and helitack |
| a5p5 | fiveTownsThreeZone | `severeDroughtAvailable: ""` (severe drought only here); burn index |

- `facts/pages.ts` encodes target variable and start state for a2p3 and a2p5 only. The fair-test, `confounded` and `single-condition` derivations exist for those two pages only. Other pages record runs and set-ups but have no facts.
- Page-bound conditions (my reading from the table):
  - ST-W-044 and 045 (severe drought) are testable only on a5p5.
  - ST-W-024 and 027 (interaction) fit a3p4. Wind is a slider on several pages, but a4p1 fixes it.
  - ST-W-011 (slope) fits a2p5 and a3p3.
  - Suppression (021, 022, 028) fits a3p3 and a3p5.
  - Fireline and helitack claims fit a4p4, a4p6 and a5p5.
  - ST-W-001 (drought) fits a2p3. Drought is also settable on later pages, but the page text prescribes it only there.
- Nothing is page-independent as data. The `tested_by` entries are per simulation, not per page. T5 says "usable on this page" is the node's wildfire test together with the statement's own `pages`.
- The `pages` on a statement are curriculum pages where the statement was authored. They are not "pages where the model can show it".

**Flood** (`git show flood-facts:packages/contracts/src/sims/flood-page-table.ts`, branch `flood-facts`, F1 done and owner-reviewed). Time period (the map) is fixed by the page. `leveesMax` is the limit on levees.

| Page | Targets | Prescribed | Offered extras | Compares with |
|---|---|---|---|---|
| a1p7 | none | heavy, long (3 d), medium | past map; rain light..heavy | runs |
| a2p1 | rain-amount, storm-length | water level medium | past | runs |
| a2p6 | starting-water-level | heavy, medium storm, water level low/medium/high | gauges 1 to 3 | runs |
| a3p4 | none | heavy, long, high | present map | a given picture |
| a4p5 | levees | heavy, long, high | present, up to 10 levees | runs |
| a4p7 | levees | heavy, long, medium | present, levees | runs |
| a5p2 | rain, storm-length | heavy then extreme; long then very long; high | extreme rain and very long only on a5p2, a5p4, a5p5 | runs |
| a5p4 | none | heavy, long, high | future | a given picture |
| a5p5 | levees | extreme, long, medium, 10 levees | future | runs |

- Past map is on a1p7, a2p1, a2p6. Present is on a3p4, a4p5, a4p7, a5p2. Future is on a5p4, a5p5.
- Because the map is fixed per page, the "different map, same storm" relationship (ST-F-014, 015, 027) cannot be revealed within a page. Two pages have to be compared, or a given picture is used. This is a page-bound relationship.
- Water level, rain amount and storm length are offered on every page. The short and very-long storm lengths have no known days value (`FLOOD_PAGE_TABLE_UNKNOWNS`).
- Levee relationships (ST-F-019 to 023, 029, 030) are testable only on a4p5, a4p7 and a5p5.
- The extreme-rain relationship (ST-F-026, 031) is testable only on a5p2, a5p4 and a5p5.
- Permeability is a map layer and has no setting. The data states the map layer (`MapLayerChanged`) as an event. Permeability cannot be varied independently of the time period.

**What the sources say flood cannot show.** See 3.2. The data holds statements that depend on these (ST-F-009 on "after the rain stops" needs the time course).

---

## 4. States a claim can be in

### 4.1 What the code can say today about one student and one claim

Source: `docs/completion/T4.md`, `T5.md`, `packages/contracts/src/engine.ts` (idea-state types near line 370), `apps/activity/src/engine/state/ideas.ts`.

**Derived.** The idea state is per node (not per statement) and is built only when a table is supplied. Each node is either `{status: "not-observed"}` or `{status: "observed", items: [...]}`.
- Response items: from a statement entry. Agree gives polarity `supports`, disagree `refutes`, wonder `prediction`.
- `shown-by` items: from a started run for which a predicate holds. Polarity is `neither`.
- Each item carries `seq`, `page`, `assistance` and (for responses) `statementId`.
- A posing with no answer adds no item.
- There is no score, no level and no "correct" (no-score test).
- Wildfire only has `shown-by` items. Flood has the response items from C13 behind `statements=1` (HEAD `6c9e948`).

**Per statement, from the record.** Posed (a `statement` entry), answered, the cited runs (`evidence` list; picker can cite two runs, plan 010 C10), a certainty (`CERTAINTIES`, optional behind `certainty=1`), and the prediction for a wonder.

**What it cannot tell today:**
- The student's runs revealed a relationship without a statement being posed. No code maps a set of runs to a claim, except the 3 predicates and wildfire's fair-test facts on a2p3 and a2p5.
- The student looked at the display that shows the relationship. Wildfire derives `graph-seen-after-run` (`PROCESS_FACTS`, `engine.ts:908`). Flood events exist in the record (`SidePanelTabChanged`, `TimeSliderChanged`, `MapLayerChanged`, `ChartTabShown`) but no flood fold derives anything from them (plan 011 F3, not built).
- The student stated the relationship in their own words. The thinking box exists on wildfire only (`think` and `maybe` boxes, `FRAME_VARIABLES`). Free text is stored and never read. Flood has no place for words (plan 011 F8, tier 3, not built).
- The curriculum's own question answers are not captured (owner decision E2).

### 4.2 Three candidate states

| State | Wildfire: existing derivation | Wildfire: missing | Flood: existing | Flood: missing (plan 011 tier) |
|---|---|---|---|---|
| **A. Has produced runs that could reveal it** | Per-run set-up facts and `fairTest`, `coverage`, `alsoVaried`, `abandoned`, `inProgress` for a2p3 and a2p5 only (`engine/facts/`). `varied-target`, `fair-test`, `repeated-setup` process facts. | A map from a claim to a run-pattern. Facts for the other nine pages. | Run set-ups (rain, storm, water level, time period, levees at Start) and outcomes exist (`sims/flooding-model/run-lifecycle.ts`, `run-data.ts`). | The fold is plan 011 tier 1 F3 (what was run, varied, consulted): not built. F2 (shared difference code) not built. The outcome is nearly empty: area at the end is 0 on all five natural ends captured, and no time course (tier 2: F6 probe, F7 record, not built). |
| **B. Has consulted what shows it** | `graph-seen-after-run`, `graph-range-changed` (graph only); the view fact in `facts/view.ts`. | Other displays: burn colour, towns, burn index. | Display events are in the record. The reporting extractor `sims/flooding-model/reporting/extractor.ts` derives some for reports. | Tier 1 F3 would derive displays consulted with the run each followed. |
| **C. Has stated or agreed to it** | Statement answers (agree, disagree, wonder) as response items on nodes; thinking-box frames and versions; `claim-stated`, `run-cited`. | Reading the student's words (not read anywhere). | Statement entries and idea items behind `statements=1` (C13). | Tier 3 F8: a place for words. The matching `flood-words` need. |

**One more state the code holds that the three candidates do not cover (data):** prediction before a run (`predicted-before-run`; a wonder's prediction item).

---

## 5. The moves

### 5.1 Vocabulary (data: `packages/contracts/src/actions.ts`, `ACTION_SPECS` at line 377)

- Tiers: `indicate, view, annotate, gate, operate, edit` (line 7).
- Sources: `script, rules, model` (line 10).
- `DEFAULT_PERMISSIONS`: `operate` is false for every source. The `model` source has `gate` and `edit` false.
- Presenters: `hazbot, activity, sibling` (line 16). Only `hazbot` and `activity` may speak through `say` and `setPrompt`, as `SPEECH_PRESENTERS`.

| Tier | Actions |
|---|---|
| indicate | moveTo, stepTo, lookAt, pointAt, emote, goHome, pulse, clearPulse, say; family: familyEnter, familyLeave, lowerSigns, raiseSign, siblingReact, siblingLookAt, siblingPointAt |
| view | view (a region), restoreView, openGraph, closeGraph, setGraphRange |
| annotate | highlight (tint, outline, blink), clearHighlight, highlightGraph, clearGraphHighlight |
| gate | cover, uncover, hold (with reason, predicate, maxMs) |
| operate | operate: off for every source |
| edit | setPrompt, clearPrompt, nextPage, familyDeliberate, showSigns, changeSign |

- `say` is an indicate-tier action with words (`say` at line 146 of `actions.ts`).
- Per the ruling recorded in `docs/completion/E7.md` (amendment 46), no `say` and no `presenter: "hazbot"` appear in the engine. Hazbot does not speak content. The page asks and tells.
- Plan 008 G2 (as proposed): the model may use indicate-tier family actions and may not put words on a sign. Sign-word actions are tier edit, which is off for `model`.
- `family.signPicked` is a page predicate and event (`PAGE_PREDICATE_NAMES`, `actions.ts:125`).

### 5.2 The ladder (data: `engine.ts:62`, `LADDER_RUNGS`)

| Rung | Name | Presenter | Words | Records assistance as |
|---|---|---|---|---|
| 0 | wait | activity | none | unaided |
| 1 | glance | hazbot | none | cued |
| 2 | indicate | hazbot | none | cued |
| 3 | emphasise | hazbot | none | cued |
| 4 | reveal | hazbot | none | revealed |
| 5 | focus | hazbot | none | revealed |
| 6 | ask | activity | yes | prompted-content |
| 7 | tell | activity | yes | told |

- Rung 8 ("show", Hazbot operates) is deliberately absent (owner decision 4).
- Rules, from `FRAMEWORK.md` part 3: the ladder never goes down in an episode; ask before tell; fade (the next episode on the same target starts one rung lower); a prediction before a run where the page has one.
- Seven assistance states (`ASSISTANCE_STATES`, `engine.ts:38`): unaided, cued, revealed, prompted-neutral, prompted-content, told, unaided-after-support.
- Timing is guessed, not measured (`LADDER_WAIT_MS`, `engine.ts:210`). During a run only rungs up to 2 are allowed (`ENGINE_BUDGET`, `engine.ts:170`).
- Budget: 6 engine-initiated interventions per page visit, with a 20-second minimum quiet interval (`ENGINE_BUDGET`).
- Intents (closed list, `INTENT_NAMES`, `engine.ts:87`): elicit, predict, notice, orient, compare, nameGap, reason, returnToSim, seekEvidence, rival, backFromOutcome, limits, affirm, encourage, holdBack.
- Engine targets (`ENGINE_TARGET_IDS`, `engine.ts:115`): graph-tab, graph-line, thinking-box, setup-button, burned-region, instructions. Idea targets are the statement ids (`IDEA_TARGET_IDS`, line 140), reachable only at rung 6.

### 5.3 The policy rows (data: `docs/completion/E7.md`, "The policy table as built"; code `apps/activity/src/engine/policy/causal.ts`)

The policy acts only on causal pages that the engine reads. Today that means a2p3 and a2p5 for wildfire. `engine=causal` is refused on flood. Row order is priority, and each row fires at most once per triggering entry.

| Row | Watches for (condition) | Move (intent to target; rung) | State change it aims at (E7 wording) |
|---|---|---|---|
| 1 | A spark placed, no run in progress, no `think` version | predict to thinking-box; rung 1, ceiling 6 | Student records a prediction before the first run |
| 2a to 2d | Default-state run that is not a fair test; question never asked on the page | elicit ("What were you trying to find out?" plus four statements), then affirm and holdBack; or nameGap to setup-button (rung 6 to 7); or notice to setup-button (rung 1 to 3) | Diagnose intent; affirm exploration; or lead the student to see that nothing differs between zones |
| 3 | Latest run's zones differ on the target and on another variable | compare to setup-button (rung 6 ask, then 7 tell via `reason`) | Student recognises two differences and chooses which changed the fire |
| 4 | Fair test; a zone burned at least 6,000 acres; graph never opened by the student | notice to graph-tab (rungs 1 to 6, with `highlightGraph` on the larger zone) | Student opens and reads the graph |
| 5 | Fair test; a claim exists; a run completed since it was saved | notice to thinking-box (rungs 1 to 6) | Student revisits their claim after a run |
| 6a to 6d | Third identical-set-up run in a row | elicit ("What are you looking for?"); affirm, notice or holdBack | Surface why the student is repeating; affirm variation-checking |
| 7 | Fair test, graph in view, claim written after | affirm then page-level holdBack (rung 7) | Reinforce the practice, then go quiet for the page |
| 8 | Fair test; no zone reached 6,000 acres; no `seekEvidence` yet | seekEvidence to burned-region (rung 6) | Prompt a repeat run |

- Statement row (T5, `causal.ts`, last section; `docs/completion/T5.md`), consulted last. It poses at most one statement per page visit, never during a run, never before the record's first completed run, and only a statement whose page includes this page. A misconception statement is posed only if its node's wildfire `test` is `usable`. A knowledge statement is posed only beside a posed rival. Ranking is a knowledge statement completing a pair, then one with a competing partner poseable here, then one with a `shown-by` item on this page, then lowest id. Intent is `rival` or `compare`, start and ceiling rung 6.
- Per plan 007, procedure statements are not posed by a set-up pattern alone (amendment 18, ruling S7).

### 5.4 The moves in one table

| Move | Performed by | Needs to know | Aims at | Defined in |
|---|---|---|---|---|
| Glance, point, pulse at a control or region (rungs 1 to 3) | Hazbot | Page target and that the student has not used it | Attention to a control or phenomenon | `engine.ts:62`, `ENGINE_TARGETS`, E7 rows 2d, 4, 5 |
| Open the graph, set the range, highlight a line (rungs 4 to 5) | Hazbot via view and annotate actions | A fair run, with a zone that has something to show | Student reads the graph | E7 row 4; `actions.ts` view and annotate tiers |
| Ask a question (rung 6) | The page (activity) | The trigger; the target | Prediction, comparison, revisit, repeat run | E7 rows 1, 3, 4, 5, 8; plan 003 amendment 46 |
| Tell (rung 7) | The page | A missed ask | State the gap plainly | E7 rows 2c, 3, 7; `words.ts` |
| Elicit with four statements | The page | Default-state run; question not yet asked | Find intent | E7 rows 2a, 6a |
| Affirm and hold back | The page, then silence | Exploration or a completed good loop | Reinforce, then withdraw | E7 rows 2b, 6b, 7 |
| Pose a statement | A family sibling holds a sign; the page shows the same words | Page, first completed run, node `test` usable, ranking | Agree, disagree or wonder; test with `tested_by` | plan 007 T3 to T6; `FRAMEWORK.md` part 5; `store/authored/family-signs-read.md` |
| Family enter, leave, react, look, point, raise or lower signs, huddle (`familyDeliberate`), change sign | Siblings | Statement id, sibling | Present rival ideas; show a stance changing after a run | plan 008 units A1 to A6; `actions.ts` |
| Wordless tour on each page | Hazbot, scripted | The page's new features | Orient to what is new on the page | plan 009 amendments 10 to 12; `docs/completion/009-M2.md` |
| Opening: captioned clip, then two questions ("What do you know about ... and what causes them?", "What are some things you wonder about ...?") | The page | Is the first page of the first activity | Surface preconceptions | `packages/contracts/src/opening.ts`; plan 010 C11; ruling S8 |
| `nextPage` | A script or a recorded proposal (not a policy row) | The page order; no run open; no statement card unanswered | Move to the next page | plan 009 amendments 13 and 14, unit M5 |
| `hold`, `cover` | Gate tier | | | `FRAMEWORK.md` Glossary: no card uses either |

### 5.5 Constraints that bound a future nudging framework

All data except where marked:
- The code never operates the simulation (`operate` off for every source, owner decision 4).
- No verdicts. No statement is marked right or wrong. Words rules: `empty, length, verdict, steering, answer` (`WORDS_RULES`, `engine.ts:1438`). The banned words "test", "compare", "experiment", "control", "variable" apply to every sentence in `words.ts` (E7 note).
- Approved wording only. A proposal on a statement names the id and never its words, and a proposal carrying words is rejected whole (`PROPOSAL_REJECTIONS["statement-words"]`).
- A model may choose only from a closed menu: intents, targets, rungs, series (`snapshot.menu`). It proposes one of two forms (`PROPOSAL_FORMS`: intent or actions), with at most 8 actions (`PROPOSAL_MAX_ACTIONS`). It may not use gate or edit actions, so it cannot put words on a sign.
- Holds are not used by any card.
- Hazbot does not speak content. The page asks and tells (amendment 46).
- Budgets and quiet intervals (above). No statement before the record's first completed run (plan 007 amendment 11), and one per page visit.
- No engine rule decides when to change page (plan 009 amendment 13).
- Procedure statements only after the student signals a wish to test (S7).
- Exploration is never negative evidence (`SYSTEMS-REASONING-AND-PLAN-010.md` Move 3).
- The engine does not coach procedure (Move 5).
- The family holds every statement, true or false, so that "the family holds it" does not mean wrong (`FRAMEWORK.md` part 5).

---

## 6. What the teacher materials say about moves

**Where it lives.**
- `store/teacher-guidance.json`: 861 entries, 14 `moves`, 6 `move_revisions`, 15 `exclusions`, and `missing: []`.
- `store/te-items.json`: 567 raw items (209 wildfire, 195 flood).
- Authored inputs: `store/authored/guidance-<module>.json`.
- Generated documents: `docs/pedagogy/<sim>/TEACHER-EDITION.md`, `TEACHER-RESOURCES.md`, `SCAFFOLDS.md`.

**Typing (data).** The store types teacher guidance, but only partly. Each entry has:
- `id` (`tg:W:26776:1`), `module`, `page`, `page_ref`, `te_item`, `field`, `quote` (an exact excerpt), `status` (stated or implied, with `implied_from`).
- `move`: from a closed list of 14.
- `trigger`: from a controlled list, but `on a named wrong answer: ...` and `on a named student behaviour: ...` carry free text after the colon.
- `target`: a `surface.json` id, `null`, or `needs:<what>`.
- `class` (boolean; class-level moves the avatar cannot do), `learning_points[]` and `generalises_to` (`move`, `phase`).
- `expects` is generated from answer keys.

The controlled `trigger` values are: before a run, during a run, after a run, at a question, at the start of a page, at the end of a page, before the activity, after the activity.

**Counts by move.**

| Move | Wildfire (287) | Flood (248) |
|---|---|---|
| check understanding | 156 | 139 |
| teacher background | 32 | 15 |
| frame | 19 | 21 |
| orient to the interface | 18 | 6 |
| discuss as a class | 14 | 29 |
| extend | 8 | 12 |
| redirect to the model | 7 | 3 |
| connect to background | 6 | 4 |
| surface a rival idea | 6 | 4 |
| press for reasoning | 6 | 9 |
| prompt control of variables | 6 | 2 |
| ask for evidence | 4 | 1 |
| prompt comparison | 4 | 1 |
| elicit a prediction | 1 | 2 |

- Wildfire status: 58 stated, 229 implied. Flood: 63 stated, 185 implied.
- Class-level (`class: true`): wildfire 23, flood 35.
- Triggers. Wildfire: 202 at a question, 21 at the start of a page, 14 at the end of a page, 12 after the activity, 12 before a run, 11 on a named student behaviour, 6 after a run, 3 on a named wrong answer, 3 during a run, 3 before the activity. Flood: 165 at a question, 24 at the end of a page, 17 on a named student behaviour, 13 at the start of a page, 11 after the activity, 9 before the activity, 4 before a run, 3 after a run, 1 on a named wrong answer, 1 during a run.
- Avatar-relevant guidance (not check, not background): wildfire 99 entries (53 on simulation pages), flood 94 (30 on simulation pages).
- Distribution by page: wildfire 140 entries on simulation pages and 147 elsewhere. Flood 83 on simulation pages and 165 elsewhere.

**Representative quotes (data, `teacher-guidance.json` `quote`).**

Wildfire:
- Redirect to the model, on a named student behaviour, A2P3 (`tg:W:26813:1`): "If students have trouble answering this question, make sure they are experimenting with different drought levels, which they can access in the Terrain Setup window." Target: `terrain-button`.
- Prompt control of variables, during a run, A2P3 (`tg:W:26813:2`): "Students should keep other variables constant in the experiment."
- Redirect, at the end of a page, A2P4 (`tg:W:26822:1`): "Encourage students to continue experimenting with the model to connect cause and effects between the factors and fire spread."
- Surface a rival, on a named wrong answer, A1P3 (`tg:W:26780:1`): "Some students may think that fires burn all vegetation in their path."
- Ask for evidence, at a question, A2P4 (`tg:W:26819:1`): "Encourage students to use evidence from the model to support their claim in the previous question." Target: `graph-tab`.

Flood:
- Redirect, on a named student behaviour, A1P7 (`tg:F:17863:2`): "If students have trouble reading the graph, consider projecting the model in front of the classroom."
- Redirect, A5P4 (`tg:F:17996:2`): "If students have trouble answering this question, point them to the permeability map key." Target: `maps-tab`.
- Prompt control of variables, on a named wrong answer, A2P1 (`tg:F:17879:2`): "If students come up with incorrect responses, make sure that they are not adjusting the starting water level."
- Press for reasoning, on a named student behaviour, A1P8 (`tg:F:18810:1`): "It is our goal throughout the module to move students from explanations of personal uncertainty toward explanations of uncertainty that exhibit scientific reasoning."
- Press for reasoning, at the start of a page, A1P4 (`tg:F:17848:1`): "Have students explain their thinking about how the four main factors are connected to one another before they investigate each one individually."

**Is it usable as a framework?** Partly. Move, trigger, target, status and learning-point links are typed and can be queried. What is not typed:
- The student state a move should produce (no `from` and `to` state).
- The named student behaviours and wrong answers, which are free text inside `trigger`.
- Whether the move belongs to a rung.
- The mapping from `generalises_to.move` to engine intents (it goes to a framework move: orient, elicit, rival, evidence, compare, reason, check, extend, class, teacher). `FRAMEWORK.md` part 2 says the move vocabulary has "thin footing in teacher practice".

**Scaffold cards** (`store/scaffolds.json`): 41 cards, one per simulation page. Each has `likely_states`, `ladder[]` (rung, target, action, presenter, wording, withdraw), `statements[]` with `leads_to {agree, disagree, wonder}`, and `not_possible[]`.
- Wildfire states WS-1..WS-9: has not run; ran defaults; changed something other than the target; contrast set but evidence incomplete; contrast confounded; only one condition tried; intervention without baseline; changed what was meant to stay fixed; well-formed.
- Rungs on cards: wildfire 72, all realisable. Flood 54, of which 44 are realisable and 10 are marked `needs`. No card uses `tell` on wildfire or flood (`FRAMEWORK.md` part 3 table).
- Cards are authored to the pre-plan-008 state: "Family actions are written `needs:family <call>`" (`authored/README.md`). The family actions now exist.

---

## 7. Gaps, as a list for a plan

### 7.1 Must be authored, and reviewed by the owner

1. **A per-claim relationship record for each simulation.** None exists at the claim level. Today it is the statement plus node. A relationship record would name the variables, the direction, the condition (for example "with enough rain, wind does not matter") and the claim kind. It would say whether the claim is true in the model.
2. **Claim kinds need owner review.** They are `reviewed_by_owner: false` in `claim-kinds.json`. Ruling S6: the owner reviews them.
3. **Statements and learning points that have no counterpart.** Wildfire: W-C2, W-C3, W-P1, W-P4, W-P5, W-P6, and true statements for W-C1, W-P3, W-R3. Flood: F-P2, F-P4, F-C1, F-C6 (no direct statement), F-P1. A claims map that wants these needs statements authored and approved (the same review as approved-statements).
4. **Wildfire statements with no true counterpart:**
   - Several relationships exist only as false statements: gravity, more oxygen, hotter at top, and so on (all through ST-W-014 to 020).
   - The true relationship is on ST-W-011, which is one slope statement.
5. **Flood node table.** `tested_by`, `shown-by` and `competes-with` are in the store. A code table and the predicates for flood are not built, and plan 011 says this "belongs to a later plan with the owner's review".
6. **A page-independent description of what reveals each relationship.** Today `tested_by.experiment` is free text, per simulation. It needs typed fields: which settings to vary, which to hold, which display to read, which pages offer it.
7. **Experiences and dependencies** (section 8): a typed edge list the owner reviews.
8. **Typed state-to-state transitions for the teacher moves**, if the framework is to draw on them.
9. **The flood statement wording for wonder and procedure** is approved. What is not authored is flood wording for nudges beyond the 18 page-level prompts.

### 7.2 Can be derived in code

1. Wildfire facts on the nine pages other than a2p3 and a2p5. `facts/pages.ts` is two rows. The fair-test machinery is page-agnostic for the zone variables but needs a target per page.
2. Flood's fold (plan 011 tier 1: F2, F3, F4, F5) and, optionally, the time course (tier 2: F6, F7). Only F1 (the page table) is done, on `flood-facts`.
3. "Has produced runs that could reveal claim X" as a predicate over runs, from a typed relationship record (item 1.1 above). The three existing `shown-by` predicates are the only precedent, and they detect set-up patterns, not reveal conditions.
4. "Has consulted the display that shows it": wildfire has the graph only. Flood has events but no fold.
5. A per-claim state (not per node). The idea state is per node. Several statements share a node (W-C4 has 4 direct and 12 rival statements), so per-node state cannot distinguish "wind" from "slope" claims. The `statementId` on response items could be folded per statement.

### 7.3 Depends on other plans

- **Plan 011** (flood fold; approved 2026-12-02): F2 to F8 not built. The `flood-time-course` need, and `flood-words`.
- **Plan 010** (reporting): the claim-kind table and the systems profile exist in `packages/reporting`. Section 9 covers the details. The ratings stay in the reporting layer (K1). C10 (two-run citation, certainty) is built. `ct-evidence.json` needs updating for C13.
- **Plan 008** (family actions): done on branch `family-actions`; amendments 17 and 18 (full statements on signs, stagger).
- **Plan 007** (statements and idea state): done for wildfire.
- **Plan 009** (MVP): the page change and tour.
- **Model plans**: K4 is "I'll be providing an API for a model". A model proposer chooses from the closed menu.

### 7.4 What the sources do not contain

- Student evidence for flood (`student_evidence` is wildfire-only; flood and Connected Bio say "no student evidence yet").
- Any statement of "student has had experience X" for a claim.
- A prerequisite statement between statements.
- The curriculum questions' answers (not captured, owner decision E2).
- Non-simulation pages' claims, mapped to learning points.
- The days value for flood's short and very long storms.
- A sourced statement of a claim's reveal conditions (it is only in `tested_by`).
- A systems-reasoning progression (none exists; S5 says "inventing one").

### 7.5 Smallest useful first version

**Claims map, per simulation.**
- Use the approved statements as the claim set: 53 (51 posable) for wildfire and 31 for flood.
- Add one authored sheet per statement with: the true or false direction, `relation` (variables and direction, for effect, condition and interaction kinds), `reveal` (settings to vary and hold, display to read, pages), and the pairing with its rival.
- Keep only the 28 wildfire and 21 flood claim-kinded statements as map entries. Hold the 25 and 10 "about" statements apart as inquiry and model-limit items.
- Start with the knowledge (true) statements as the targets: 22 wildfire, 19 flood.
- Derive it from data already on disk: node, page, claim kind and `tested_by` (the `reveal` conditions are written there in text). It would need review, not new research.

**First monitoring, moves and nudges framework using existing moves only.**
- The monitor reads three things: runs and set-ups (wildfire a2p3 and a2p5 today), displays consulted (the graph), and statement responses.
- State vocabulary: the statement's A, B and C states (section 4.2) plus "not observed". No score.
- Transition moves already available:
  - A to B: rungs 1 to 5 at the display (`notice`), as in E7 row 4.
  - B to C: ask at rung 6, or pose the statement through the family.
  - Before A: wordless orientation, as in the page tour, and `nameGap`.
- Constraints as in section 5.5. No new actions needed.
- Keep it per page and per statement, and use the node's `test` status (`usable`) as the gate.

**First dependency edges and systems tags: see 8.5 and 9.5.**

---

## 8. Dependencies

### 8.1 What the repository holds

Edge fields found (data):
- `requires` and `part-of` and `generalises` between learning points (`store/knowledge.json` `edges`, from `store/authored/knowledge-edges-*.json`). `basis` is `inferred` and each edge has `inferred_from`.
- `competes-with`, `often-with`, `shown-by` (misconceptions edges). None is a dependency (see 8.2).
- `scaffolds.json` mentions "prerequisite" only in text (`grep` found it in `scaffolds.json` and the authored scaffold files, not as a field).
- Page order: `lesson.json` `pages[]` order, and each page's `background[]` (for example A2P3's "Before this page the student has had Activity 1 ... and A2P1-A2P2 ... The page assumes no earlier use of the simulation", basis inferred).
- `lesson.json` `modules.<sim>.fading[]` (data) on how scaffolds fade.
- Fields searched with no hits for a dependency among `lesson.json`, `te-items.json` and `teacher-guidance.json`: `prerequisite`, `builds_on`, `depends`, `leads_to`, and `before` as a field.
- The only `leads_to` is in the scaffold card's `statements[].leads_to`, which says what each response to a statement leads to. It is not a dependency.

### 8.2 Are `competes-with`, `tested_by` and `shown-by` dependencies?

No (my reading, from the fields):
- `competes-with` is rivalry between a misconception and a knowledge node. Its use in the policy is to pose a true statement beside a false one.
- `tested_by` is an experiment that tells an idea apart from its rival. It says what a student could do, not what the student must have done first.
- `shown-by` is an observable that raises a statement. It is a trigger, not a prerequisite.
- The only dependency data is the authored `requires` and `part-of`.

### 8.3 What plan 006 deliberately did not capture

- Per `store/authored/README.md`, `requires`, `part-of` and `generalises` are the only edge types the P8 unit authored. `inferred_from` names the reasoning.
- `GAPS.md` section 1 lists what is missing but has nothing on dependencies among claims or experiences. I did not find a statement in plan 006 about excluding dependencies (the grep of the plan found nothing relevant).
- `FRAMEWORK.md` part 6: "'Not observed' is not 'low'"; a node's overlay is a list of items, not a trait score.

### 8.4 What the curriculum says about sequence (data: teacher editions)

| Source | Quote | Reading |
|---|---|---|
| `wildfire-model/TEACHER-EDITION.md:602`, te:W:26822, A2P4 | "It is important for students to understand how these factors influence wildfire spread so they can build on this knowledge moving forward in the module." | Stated: single-factor claims (A2P3 to A2P5) are the base for later pages |
| `:835`, te:W:26839, A3P1 framing | "In this activity, students are asked to reason about multiple variables affecting the spread and intensity of wildfires. In addition, they are asked to consider the human role and how short-term actions (fire suppression) connect to the impact ... In the last activity in this module, they will consider longer-term actions (climate change)." | Stated: Activity 3 multiple variables and human role; Activity 5 longer-term |
| `:1995`, te:W:27818, A5P5 | "Students may have noticed in earlier activities that fire lines are not always effective ... Under certain conditions in the model, such as when there is an 'extreme drought' or when there are very high winds, a fire will burn right through the fire lines." | Stated: A5P5 relies on an earlier experience of firelines failing (Activity 4) |
| `flooding-model/TEACHER-EDITION.md:28`, te:F:17837, A1 framing | "...introduced to the four factors of flooding with the Flood Diamond ... they will investigate the first factor of flooding, topography." | Stated: factors are introduced one at a time, topography first |
| `:113`, te:F:17846, A1P4 | "The Flood Diamond introduces four of the main factors of flooding to students. In this module, students will first explore each factor individually and then put them together as they evaluate the risk of flooding." | Stated: single-factor first, then the combined (whole) claim |
| `:135`, te:F:17848, A1P4 | "Have students explain their thinking about how the four main factors are connected to one another before they investigate each one individually." | Stated, and it points the other way: connections are elicited first. Evidence of an alternative route |
| te:F:18027 (A1P7 howToUse; `:229`) | "The module introduces the variables in stages [and] will reveal additional features of the model in later activities." | Stated: staged introduction of variables and displays |
| `:335`, te:F:17870, A1P8 | "This is the first time students are asked about certainty in their explanations ... Our goal is to move students from explanations of personal uncertainty toward explanations of uncertainty that exhibit scientific reasoning." | Stated: certainty is introduced at A1P8 |
| `flooding-model/LESSON.md` fading section; `docs/sims/flooding-model/CURRICULUM.md` section 3 | "Controls appear in stages: A1P7 has Amount of Rain and Storm Duration (Starting Water Level held at medium); A2P6 adds three gauge tabs and Starting Water Level as the variable; A4P5 adds the levee button; A5P2 adds the Extreme rain and Very long storm options." | Paraphrase in the store; stated by a source |
| `lesson.json` modules.wildfire fading | Six numbered click-steps on A2P3 fade to "Place one spark anywhere you want" on A5P5 | Stated (paraphrase) |

### 8.5 First-pass dependency tables

Legend for the basis column:
- **S** = stated by a source (quote in 8.4 or in the cited file).
- **E** = an authored edge in `knowledge-edges-*.json` (the P8 agent's inference, with `inferred_from`).
- **O** = implied by page order.
- **I** = my inference.

Kinds: CP = conceptual prerequisite, EXP = needs an experience, DISP = needs a display or skill, ORD = curricular order only.

**Wildfire**

| Claim or learning point | Depends on | Kind | Basis and source |
|---|---|---|---|
| LP-W-C2 | LP-W-C1 | CP | E |
| LP-W-C3 | LP-W-C2 | CP | E |
| LP-W-C4 | LP-W-C1 | CP | E |
| LP-W-C5 | LP-W-C4 | CP | E |
| LP-W-C6 | LP-W-C5, LP-W-C3 | CP | E |
| LP-W-C7 | LP-W-C6, LP-W-C4 | CP | E |
| LP-W-C8 | LP-W-C4, LP-W-C7 | CP | E |
| LP-W-R5 (interaction; ST-W-024, 027) | LP-W-R1 (controlled single-factor runs); part of LP-W-C4 | CP | E; reinforced by S (TE:602 and TE:835) |
| LP-W-P4 | LP-W-P2 (graph reading) | DISP | E |
| LP-W-P5 | LP-W-P4 | CP | E |
| LP-W-P6 | LP-W-P1 | CP | E |
| LP-W-R3, LP-W-R4 | LP-W-P3 (using the model) | CP | E |
| ST-W-006 (wind) | has used Setup and a run (A2P3 introduces Setup, zones, spark, Start) | EXP | O; tour table in `docs/completion/009-M2.md` |
| ST-W-006 | has the wind controls on step 2 of Setup | DISP | S: `009-M2.md` says the wind controls are "on the SECOND step of Setup" |
| ST-W-006 and any graph-based claim | has opened the Graph tab ("A2P4 is where the page introduces it") | DISP | S: `009-M2.md` |
| ST-W-011 (slope) | none stated beyond page order after A2P4 | ORD | O |
| ST-W-016 (vegetation) | single-factor effects (A2P3 to A2P5) | EXP | O |
| ST-W-024, 027 (interaction) | single-factor effects of vegetation and wind | CP | E and S (TE:835) |
| ST-W-044, 045 (severe drought; fireline) | has seen a fireline fail or work (A4) | EXP | S: TE:1995 |
| ST-W-044 | severe drought exists only on A5P5 | DISP | S: `rungs.json` |
| ST-W-047, ST-X-004 (model limits) | has used the model with a successful plan | EXP | S: LP-W-R4 requires LP-W-P3 (E); `tested_by` of MC-X-model-is-world says "after a protection plan succeeds" (data) |
| ST-W-031, 032, 034, 035 (variation) | has repeated a set-up and seen different results | EXP | `tested_by` for MC-X-outcome-approach, single-run, variation-as-error say "Repeat the unchanged run three times" (data); I read them as a prerequisite |

**Flood**

| Claim or learning point | Depends on | Kind | Basis and source |
|---|---|---|---|
| LP-F-C2 | LP-F-C1 | CP | E |
| LP-F-C3 | LP-F-C2 | CP | E |
| LP-F-C4 | LP-F-C1 | CP | E |
| LP-F-C5 | LP-F-C4 | CP | E |
| LP-F-C6 | LP-F-C5, LP-F-C3 | CP | E |
| LP-F-C7 | LP-F-C4, LP-F-C3 | CP | E |
| LP-F-C8 | LP-F-C4, LP-F-C7 | CP | E |
| LP-F-R4 | LP-F-R3, LP-F-C4 | CP | E |
| LP-F-R5 (whole; ST-F-028) | LP-F-C4, LP-F-R4 | CP | E; S (TE:113 "first explore each factor individually and then put them together") |
| LP-F-R6 (ST-F-023, 030) | LP-F-P5, LP-F-C7 | CP, EXP | E ("is seen by placing levees (A4P5, A4P7, A5P5)") |
| LP-F-P3 | LP-F-P1 | DISP | E |
| LP-F-P5 | LP-F-P1, LP-F-C7 | CP | E |
| LP-F-R2 | LP-F-C5 | CP | E; S (TE:335 first certainty at A1P8) |
| LP-F-R1 | LP-F-C6 | CP | E |
| ST-F-011 (water table) | water level is a variable and gauges 1 to 3 | DISP | S: A2P6 adds three gauge tabs and Starting Water Level (CURRICULUM section 3) |
| ST-F-019 to 023, 029, 030 (levees) | levee button | DISP | S: A4P5 adds the levee button |
| ST-F-026, 031 (extreme rain) | Extreme rain option | DISP | S: A5P2 adds it |
| ST-F-027, 015 (maps) | has seen the past or present map (different pages) | EXP | O; the map is fixed per page (`flood-page-table.ts`) |
| ST-F-009 (flood continues after rain stops) | time course (graph, time slider) | DISP | I (consistent with `tested_by`: "keep the run going and watch the flooded-acres line") |
| ST-F-023 (levee shifts water to the other bank) | has placed levees and read a gauge | EXP | `tested_by` of MC-F-levee-no-side-effect (data); I read it as a prerequisite |

### 8.6 Experiences the sources treat as formative

| Experience | Source | Detectable today? |
|---|---|---|
| Making a prediction, then running (the prediction compared with the run) | Flood A1P7: "Did the area you predicted on the prior page flood in the model?" (`te:F:17860`); wildfire row 1 `predicted-before-run` | Wildfire: yes (`predicted-before-run`). Flood: no fold; thinking box absent |
| Placing a spark and starting a run | Wildfire A2P3 | Wildfire: yes (a2p3, a2p5 facts) |
| Comparing two zones or two runs | Wildfire A2P3 to A3P5; flood a2p1, a2p6 | Wildfire: yes (a2p3, a2p5); flood: no (tier 1 F3) |
| Changing one setting and holding the rest | Both: LP-W-R1, LP-F-R3 | Wildfire: fair test (a2p3, a2p5); flood: no |
| Opening and reading the graph | Wildfire E7 row 4; flood A1P7 | Wildfire: yes; flood: events only |
| Reading a gauge | Flood a2p6 | Flood: events only (`SidePanelTabChanged`) |
| Comparing with a given picture | Flood a3p4, a5p4 (`comparesWith: a-given-picture`) | Flood: the picture is outside the record (decision D7) |
| Seeing a fire cross a fireline | A5P5 TE ("fire will burn right through the fire lines") | Not derived. Run outcome and set-up are in the record, but no fact says the fire crossed the line |
| Seeing a flood continue after the rain | Flood `tested_by` for ST-F-009 | Not derivable: no time course (tier 2) |
| Seeing levees worsen the other bank | Flood A4P5 and A4P7 | Not derivable: levee positions only, no per-bank outcome |
| Repeating an identical set-up | Wildfire E7 row 6 | Wildfire: yes (`repeated-setup`); flood: no |
| A surprising outcome | Not a stated experience in any source I read | Not found |
| A failed levee plan | Not a stated experience; flood `MC-F-levees-stop-all` tests it ("Set extreme rain ... place all 10 levees") | Not found as a fact |
| Opening questions (what do you know, what do you wonder) | `opening.ts` | Yes (`opening` entries) |
| Having a sign picked or switched | Plan 008 | The event exists; no plan uses it as a prerequisite |

### 8.7 What is missing to make dependencies usable by a nudging framework

- A typed edge list that includes claim-to-claim (statement level), claim-to-experience and claim-to-display edges, each with `kind` and `basis`. The existing edges are between learning points only, and only conceptual (`requires`, `part-of`).
- Owner review of the edges. All existing edges are `inferred` and unreviewed.
- A cycle check. There is none stated for the existing edges (the `requires` graph for wildfire and flood reads as acyclic in the lists above, but I did not run a check).
- Alternative routes. The flood teacher edition has two orders for the whole claim (individually first, TE:113; connections first, TE:135). A strict `requires` edge cannot express "either, or".
- An experience vocabulary tied to what the record can detect (the table above), with flood's tiers.
- Statement-level edges. Today one node stands for many statements.

---

## 9. Systems reasoning

### 9.1 The project's frame, and where it is defined

**The six profile entries S1 to S6** (data):
- `store/authored/ct-evidence.json`, `frameworks.systems-reasoning.entries` (evidence only, no levels).
- Plan 010 ruling S5: "Include it as evidence only, with no levels".
- The entries are in `docs/pedagogy/SYSTEMS-REASONING-AND-PLAN-010.md` Move 4.

| Id | Name (data) | Wording in Move 4 |
|---|---|---|
| S1 | Materials, space and time touched | which of materials, space and time their reasoning has touched |
| S2 | Reasoning across conditions | whether they reasoned across conditions |
| S3 | Reasoning about interactions | about interactions |
| S4 | Reasoning over time, not only from end states | about change over time (not only end states) |
| S5 | Reasoning from parts to the whole | from parts to the whole |
| S6 | A named limit of the model | whether they met and named a limit of the model |

**Dimensions.**
- `REASONING_DIMENSIONS = ["materials","space","time"]` at `packages/contracts/src/engine.ts:993`. The comment cites Pyle 2008: "systems thinking is the linking, not a fourth".
- `FRAME_VARIABLE_DIMENSION` (line 1003) maps thinking-box frame variables to a dimension: drought and vegetation are materials; terrain, spark position and wind direction are space; wind speed maps to none.
- `FRAME_OUTCOME_DIMENSION` (line 1012): spread is time, burned area is space, intensity maps to none.
- Flood: `FLOOD_SETTING_DIMENSION` in `apps/activity/src/sims/flooding-model/reporting/dimensions.ts`. Rain amount, starting water level and time period are materials; storm length is time; levees are space. Displays carry their dimension on the item: gauges and map clicks are space, the graph, gauge charts and time slider are time (comment in that file; it records the owner's agreement on 2026-12-02).
- The upstream frame (`docs/research/pedagogy/8-geoscience-reasoning-frame.md`) names five dimensions (materials, temporal, spatial, geographic facility, systems thinking: "identify feedbacks and interactions between aspects of the Earth system"). The code uses three, with systems thinking as the linking.
- The ReasoningState also holds `links` (a thinking-box statement whose variable and outcome map to different dimensions) and `warrants` (`WARRANT_KINDS`: controlled-comparison, converging-evidence, back-from-outcome, analogy-and-limits).

**Claim kinds** (data): `store/authored/claim-kinds.json` `kinds`:
- effect: "A stronger wind makes a fire burn more acres".
- condition: "With enough moisture, wind hardly matters".
- interaction: "How much rain and how long it rains work together".
- mechanism: "...because the wind carries the fire further".
- whole: "Rain, the shape of the land, the ground and the water table all decide the flood together".
- "About" labels: procedure, variation, representation, model-limits, risk-and-consequence, certainty-and-decision, definition-or-structure, outside-the-model.
- The code copy is `packages/reporting/src/claim-kinds.generated.ts` (`STATEMENT_KINDS`).

**Plan 010 design rules** (data: `SYSTEMS-REASONING-AND-PLAN-010.md`):
- Move 1: credibility is fit between evidence and claim.
- Move 2: fair testing alone stops at Analyzing, and Integrating needs relationships.
- Move 3: exploration is never negative evidence.
- Move 5: the engine does not coach procedure.

**What the mined curriculum says about systems.**
- Flood standards document: "Crosscutting: Patterns; Systems and System Models" (`docs/pedagogy/flooding-model/PUBLICATIONS.md:123`).
- LP-F-R5: "Systems reasoning with the Flood Diamond: several interacting factors (precipitation, topography, permeability, water table) plus human factors together set flood extent" (`lesson.json`; source is a Flood Module Introduction document).
- Flood TE:113, quoted in 8.4.
- LP-W-R5: "A combination of factors (dry vegetation, high winds) will produce the most intense fires."
- Wildfire Fire Triangle (LP-W-R2: "most often by naming a side of the Fire Triangle").
- Wildfire TE:835: "reason about multiple variables".
- Not found: "feedback", "stocks and flows", "scale" as stated learning goals in the wildfire or flood materials I read (`grep` for "feedback" matched only the hurricane paper in PUBLICATIONS and the geoscience frame). I did not read all of the teacher resources for these words.

### 9.2 Wildfire: each approved statement against claim kind, dimensions and S tags

Claim kind is data. The Dims and S columns are **my reading**, except where `ct-evidence.json` names the statement for an S tag (marked †). S1 applies to anything that touches a dimension, so I list it only when it is the sole tag. Where I wrote "about", the statement is not classified as a claim kind.

| Id | Kind | Dims (mine) | S (mine) |
|---|---|---|---|
| 001 | effect | materials, time | S1 |
| 003 | effect | space | S1 |
| 006 | effect | time | S1 |
| 007 | effect | materials | S1 |
| 008 | effect | space | S1 |
| 010 | condition | none | S2† |
| 011 | effect | space, time | S1 |
| 012 | mechanism | space | S1 |
| 013 | mechanism | space | S1 |
| 014 | mechanism | materials, space | S1 |
| 015 | mechanism | space, materials | S1 |
| 016 | effect | materials, time | S1 |
| 018 | effect | materials | S1 |
| 020 | mechanism | materials, space | S1 |
| 021 | mechanism | materials, time | S1, S4 (years) |
| 022 | mechanism | materials, time | S1 |
| 023 | mechanism | materials | S1 |
| 024 | interaction | materials | S3† |
| 027 | interaction | materials | S3† |
| 028 | effect | materials | S1 |
| 029 | mechanism | materials, space | S1 |
| 036 | condition | time, space | S2†, S4 |
| 037 | condition | space | S2† |
| 038 | mechanism | materials | S1 |
| 039 | effect | time | S4 (graph line) |
| 041 | effect | space | S1 |
| 044 | condition | materials | S2† |
| 045 | condition | materials | S2† |
| X-004 | about:model-limits | none | S6† |
| 047 | about:model-limits | none | S6† |
| 042 | about:model-limits | none | S6 |

All other wildfire statements are "about" and carry no dimension or S tag in my table: procedure (002, 004, 005, 009, 017, 030, 032, 043, X-001, X-002, X-005), variation (031, 034, 035, X-006), representation (019, 040, X-003), definition (025, 026), risk (033), outside the model (046).

**Wildfire learning points.** There is no learning-point to S mapping in the data. My reading:

| LP | Dims | S |
|---|---|---|
| W-C4 | materials, space, time (all via the factors) | S1 |
| W-C5, W-C6 | none (uncertainty, risk) | none |
| W-C7 | materials (fuel), space (placement) | S1 |
| W-C8 | materials, time | S1, S4 |
| W-R5 | materials | S3 |
| W-R4 | none | S6 |
| W-R2 | none | none (Fire Triangle names materials) |
| W-P2 | time (graph) | S4 |
| other W practices | none | none |

### 9.3 Flood: each approved statement

Same conventions.

| Id | Kind | Dims (mine) | S (mine) |
|---|---|---|---|
| 001 | effect | space | S1 |
| 002 | effect | space | S1 |
| 004 | interaction | materials, space | S3 |
| 005 | condition | materials, time | S2 |
| 006 | condition | time, materials | S2 |
| 008 | interaction | materials, time | S3† |
| 009 | mechanism | time | S4† |
| 010 | effect | materials | S1 |
| 011 | condition | materials | S2† |
| 014 | effect | materials | S1 |
| 015 | condition | space, materials | S2 |
| 019 | effect | space | S1 |
| 020 | effect | space | S1 |
| 021 | mechanism | space | S1 |
| 023 | effect | space | S1 (an effect across two places) |
| 026 | effect | materials, time | S1 |
| 027 | condition | materials, time | S2 |
| 028 | whole | materials, space | S5† |
| 029 | condition | space, materials | S2 |
| 030 | effect | space | S1 |
| 031 | interaction | materials | S3† |
| 025 | about:model-limits | none | S6† |

All other flood statements are "about": risk (012, 013, 016, 017, 022), certainty (018, 024), representation (003), procedure (007).

**Flood learning points (my reading).**

| LP | Dims | S |
|---|---|---|
| F-C4 | materials, space, time | S1 |
| F-R5 | materials, space | S5 (stated as systems reasoning) |
| F-R4 | materials, space | S2 |
| F-R6 | space | none (trade-off; closest is S5) |
| F-C7, F-C8 | materials | S1 |
| F-C5, F-R2 | none | S6 (the model's certainty) |
| F-P3 | time (graph) | S4 |

### 9.4 What has no claim or learning point behind it

Counts, from section 2.1:

| | Wildfire | Flood |
|---|---|---|
| System-level (interaction, mechanism, whole) | 12 (2 + 10 + 0); 8 of the 10 mechanism claims are false statements | 6 (3 + 2 + 1) |
| Single-factor (effect, condition) | 16 (11 + 5) | 15 (9 + 6) |
| About (not a claim kind) | 25 | 10 |

- **Whole.** Wildfire: 0 statements (the matrix says so: "No wildfire statement is classified `whole`"). Flood: 1 (ST-F-028).
- **True mechanism claims.** Wildfire: 1 (ST-W-021). Flood: 1 (ST-F-021). All other mechanisms are false claims, so the true mechanism is not stated anywhere in the approved bank for wildfire except suppression. The "no claim" mechanism entries in the matrix: the model has no oxygen, heat or flame views (`tested_by` `needs`).
- **Interactions.** Wildfire: 2 (ST-W-024 true, ST-W-027 false), both on a3p4 and both about wind and dryness. Nothing on three factors or on suppression with drought. Flood: 3 (ST-F-004, 008, 031).
- **Change over time (S4).** Wildfire: ST-W-039 only as a statement (the graph line after a move), plus the thinking-box spread frame. Flood: ST-F-009 only, and the record cannot show it (no time course).
- **The model's limits (S6).** Wildfire: 3 statements (042, 047, X-004). Flood: 1 (025). The matrix rates flood S6 `none` and wildfire S6 `partial`.
- **Condition claims.** Wildfire 5, flood 6. "With enough of X, Y doesn't matter" in the form `ST-W-010` ("Wind helps sometimes") is a false statement. No true wildfire condition about wind or dryness exists. The only true wildfire conditions are ST-W-036 and 044.
- **Feedback, scale, stocks and flows.** Not found in either statement bank.
- **Learning points with systems content and no statement:** W-R5 has one (024). F-R5 has one (028). F-R6 has two. The `tested_by` for the systems claims is one of: wildfire `MC-X-causes-dont-add`, flood `MC-X-causes-dont-add` (the same two statements' misconception).
- **ct-evidence cell fit** (data): wildfire S1 strong, S2 partial, S3 partial, S4 partial, S5 weak, S6 partial. Flood S1 partial, S2 partial, S3 partial, S4 partial, S5 weak, S6 none.

### 9.5 How dependencies and systems reasoning relate in the sources

For the hypothesis that interaction and whole claims rest on single-factor claims:
- **For:**
  - Authored `W-R5 requires W-R1` ("combinations are understood after single-factor controlled runs") and `W-R5 part-of W-C4`.
  - Authored `F-R5 requires F-C4 and F-R4`.
  - TE:113 (flood): "first explore each factor individually and then put them together".
  - TE:835 and TE:602 (wildfire).
  - Page order: wildfire's interaction statements (ST-W-024, 027) are on a3p4, after single-factor pages a2p3 to a3p3. Flood's ST-F-028 (whole) is on a5p4 and a5p5, after a1p7 to a4p7. The condition claim ST-F-011 (water table) is at a2p6, and the interaction ST-F-008 at a2p1.
- **Against or complicating:**
  - TE:135 (flood A1P4) asks for connections among the four factors before investigating each, so the whole is also an entry point.
  - Flood's first interaction statement (ST-F-004, a1p7) comes on the first simulation page.
  - Wildfire's condition claim ST-W-010 sits on a2p4, the second page.
  - The wind and drought claims (a2p3, a2p4) are interaction-prone from the start. The single-factor pages fix other factors by design.
- My reading: the dependency map runs from effect claims up to interaction, condition and whole claims, and the sources support that as the main route. They also show at least one stated alternative route (TE:135).

### 9.6 First version of the systems-reasoning tags

- Authored: a per-statement tag file with `dims` and `S` (the two tables above are a draft). It would extend `claim-kinds.json`. The owner reviews it (ruling S6).
- Derived: dimensions touched by a student's runs and displays. Wildfire already does this (`dimensions.*.frame-variable|frame-outcome|varied`). Flood has the table for reports only.
- Not in the sources: any levelled progression (none exists), any statement for feedback, scale or stocks and flows, and a wildfire `whole` claim. A first version would carry S1 to S6 on statements and leave the gaps in 9.4 listed rather than filled.
- Fold-in to 7.5: the first claims map would carry `claim kind`, `dims` and `S` per claim, and the first dependency edges would be the 45 authored `requires` and `part-of` edges (W 20, F 25) plus the stated display and experience edges in 8.5, with statement-level edges authored for the interaction and whole claims (ST-W-024, 027, ST-F-004, 008, 028, 031) and for model-limit claims.

---

**Not verified.**
- I did not run any tests or scripts from the repository.
- I did not check the `requires` graph for cycles.
- I did not read all teacher resources, or plans 003, 007 or 008 in full. For rungs and policy rows I relied on `engine.ts` and `docs/completion/E7.md`. For T5 I relied on `docs/completion/T4.md` and `T5.md`.
- Plan 011 F2 to F8 status on `flood-facts` was inferred from the branch log (only F1 and the C13 merge) and the file list, not from every file.
- Line numbers cited are from the worktree at HEAD `6c9e948`. `DEFAULT_PERMISSIONS` and `PAGE_PREDICATE_NAMES` are cited by name or approximate line.