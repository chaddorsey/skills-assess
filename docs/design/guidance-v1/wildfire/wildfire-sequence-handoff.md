# Wildfire sequences 830, 855 and 856 · Plan 033 implementation handoff

**Use 830 for the December field research, 855 for the corresponding ForeverLearning curriculum, and 856 for related investigations with their own evidence requirements.** Start with Task 24 to verify the partner example and Task 41 to catch incorrect matches. Keep the original Plan 033 pilot on Task 23.

This document supplies curriculum bindings for D0, G0–G3, F1 and replay. It does not authorize a production identifier, live tutor request or student-facing change. Keep the original site and the experimental investigation mode independent of these curriculum copies.

## Files to use

| File | Contents and interpretation |
|---|---|
| [Page lookup](wildfire-830-855-856-pages.csv) | 43 paired 830/855 pages plus two additional 856 risk contexts. Includes activity, page, model, question references, presets and player links. All 40 distinct 856 pages are represented. An 856 page may appear twice. |
| [Question lookup from 830](wildfire-830-855-856-simulation-questions.csv) | All 54 questions on the 11 simulation pages in 830 and their verified 855 counterparts. Includes wording and proposed 856 analogues. Sixteen rows have no close standalone counterpart identified. |
| [Reverse review from 856](wildfire-856-simulation-review.csv) | All 56 simulation-page questions in 856. Of these, 35 have at least one proposed link from 830 and 21 have none. All remain disabled for automatic use. Review unlinked questions for new teaching opportunities, especially uncertainty and explanation. |

The two directions are intentionally asymmetric. A single question may correspond to several related prompts. Split the multivalue reference fields on ` | ` and preserve each relation. Do not join by a prompt substring or interpret a blank as a negative answer. Question numbers are activity-local locators derived from learner-state slots. Simulations may occupy a number.

## What was verified

| Edition | Source and intended use | Activities | Pages | Question widgets | Simulation questions |
|---|---|---:|---:|---:|---:|
| [830](https://authoring.concord.org/api/v1/sequences/830.json) | Wildfire Module with Hazbot (26–27). Field assignment, resource 3536. | 5 | 43 | 136 | 54 |
| [855](https://authoring.concord.org/api/v1/sequences/855.json) | ForeverLearning copy of Wildfire Module with Hazbot (26–27). Closest curriculum match. | 5 | 43 | 136 | 54 |
| [856](https://authoring.concord.org/api/v1/sequences/856.json) | ForeverLearning Wildfire Risks & Impacts Module. Alternate edition. | 5 | 40 | 129 | 56 |

For 830 and 855, page titles, normalized visible instructional text, normalized question prompts, response types, displayed choice text, question positions and simulation URLs matched. The count uses visible managed interactives with learner state. These checks do not establish that every media asset, answer key, runtime gate, deployment or provider assignment is identical. The field audit and feedback counts belong to 830 only.

The supplied ForeverLearning teaching map dated December 4, 2026 describes 83 pages across 855 and 856, with 71 eligible for its support catalog. The public authoring records identify pages and items. Verify eligibility and release separately. A page in this crosswalk alone is insufficient to initiate a partner turn.

## Simulation crosswalk

Each cell shows activity/page and numeric page ID. Rule is the `hazbotRules` URL parameter in 830 and 855. The 856 model URLs do not request these rules. The rule labels below are convenient references to the 830 investigations.

| Rule | Investigation | 830 | 855 | 856 closest model page | What changes in 856 |
|---|---|---|---|---|---|
| 23 | Drought | A2P3 · 162892 | A2P3 · 164319 | A2P3 · 164362 | Explicit rate question. A final footprint cannot establish spread rate. |
| 24 | Wind | A2P4 · 162893 | A2P4 · 164320 | A2P4 · 164363 | Separates speed, direction, explanations and uncertainty. |
| 25 | Terrain | A2P5 · 162894 | A2P5 · 164321 | A2P5 · 164364 | Three-zone ranking plus a slope test. Check the actual setup. |
| 32 | Natural vegetation | A3P2 · 162899 | A3P2 · 164327 | A3P2 · 164369 | Adds certainty and ways to strengthen an explanation. |
| 33 | Suppression | A3P3 · 162900 | A3P3 · 164328 | A3P3 · 164370 | Area comparison comes before the requested snapshot. |
| 34 | Intensity | A3P4 · 162901 | A3P4 · 164329 | A3P4 · 164371 | Different capture instructions and follow-up reasoning. |
| 35 | Tree survival | A3P5 · 162902 | A3P5 · 164330 | A3P5 · 164372 | Relates surviving vegetation to intensity. |
| 41 | Risk | A4P1 · 162907 | A4P1 · 164335 | A4P3 · 164378 | Partial match only. A forecast replaces the repeated-trial task. |
| 44 | Fighting fires | A4P4 · 162910 | A4P4 · 164338 | A4P5 · 164380 | Compares mitigation methods and asks for evidence. |
| 46 | Concord Wildfire | A4P6 · 162912 | A4P6 · 164340 | A4P7 · 164382 | Asks for a prediction before the baseline and intervention. |
| 54 | Future wildfire risk | A5P5 · 162917 | A5P5 · 164347 | A5P4 · 164387 | Varies ignition location and asks about model limitations. |

### Cases that should drive the implementation

**23 · First pilot.** Bind the 830 comparison question `830/370873-ManagedInteractive` (Q7) to `855/374902-ManagedInteractive` (Q7). In 856, Q6 (`375083-ManagedInteractive`) concerns which drought condition produced faster spread. Keep these assessment targets distinct. Preserve G5's one optional glance versus wait. None of these identifiers is a prerequisite for free exploration.

**24 · Partner example.** The supplied teaching map's wind example is 856, activity 14389, page 164363, *Everyone knows it's windy*. The partner example question is Q9, `375087-ManagedInteractive`. Its model is `106731-MwInteractive`. In 830 the page is *Red Flag Warning*, activity 14177, page 162893, model `106054-MwInteractive`. In 855 it is activity 14384, page 164320, model `106720-MwInteractive`. The 830/855 Q11–12 pair specifies a 20 mph investigation and comparison with a still-air reference. That pair relates to the open speed investigation in 856. Do not enforce 20 mph on its Q9. Distinguish speed from direction and accept a legitimate alternative design. Keep the existing synthetic AP fixture's 856 identity intact.

**25 · Same page number, different preset.** The preset changes from `mountainTwoZoneFixedTerrain` to `shrubThreeZone`. Verify actual terrain, zones, sparks and comparable settings before interpreting a test. A zone ranking and an uphill/downhill comparison require different evidence.

**33 · Worked question lookup.** The burned-area item is 830 Q15 `369438-ManagedInteractive` and 855 Q15 `374945-ManagedInteractive`. The related 856 Q9 is `375113-ManagedInteractive`. The graph capture is Q14 in the first two and Q10 in 856. Avoid requiring a prior snapshot for the 856 comparison. Keep photo observation, fuel, explanation and certainty separate. The published 856 Q12 refers to Question 12 itself. Flag that for editorial review before inferring a dependency on Q11.

**34 · Evidence at the right moment.** The 830/855 Q21 asks for a paused red fire front. The 856 Q15 asks for a graph after at least a day and a circled high-intensity zone. A final acreage measurement alone supports neither observation. A missing view means unknown. Never supply the conclusion in a caption or an unsolicited question.

**41 · Critical negative test.** In 830/855, *Estimating risk* means three complete trials with settings held fixed. In 856, A4P1 is the introductory *Hazards and risk*. A4P2 (164377) has the matching title *Estimating risk* but no simulation. A4P3 (164378), *Changes in risk*, is the closest model investigation. Students place an ignition, pause at 24 hours, forecast, then continue to compare with the outcome. The preset changes from `defaultTwoZoneFixedTerrain` with supplied sparks to `defaultTwoZone`. Do not count a resumed trial as another replicate. Maintain distinct bindings for replication, forecasting and uncertainty. The 830 A4P2 weather scenarios also relate to 856 A4P3. Avoid a one-to-one database assignment.

**54 · Requested rule versus delivered support.** The 830/855 URLs request 54 on A5P5. The audited 830 build lacked that rule. Preserve the independent transfer condition. Verify any 855 runtime separately. In 856, A5P4 is the future risk model. In 830 and 855 A5P4 is the preceding modeling lesson. Four Hazbot reflection pages in 830/855 have no 856 counterparts. Do not shift the remaining pages by a constant offset.

## Implementation and acceptance

1. **D0/G0.** Verify the target build, catalog and curriculum revisions. Read CSV IDs as strings. Join the existing probe library by `questionID = sequence + "/" + ref`, retaining the full suffix. Preserve activity ID, page ID, model ref and authoring revision. Keep the local teaching purpose distinct from the authored question, model interactive and rule number.
2. **G1.** Store reviewed equivalence separately from proposed topic overlap. Keep unmatched cases explicit. Validate the particular model configuration, prompt, choices, linked target, resource availability and task goal before enabling a binding. An authored URL is not evidence of an actual display.
3. **G2–G3.** Record the actual edition, investigation, revision, timing, relevant measurements, actor and unknowns. Separate learner observation, provider interpretation and field feedback exposure. Reuse teaching shapes across editions only where the evidence warrants it. A learner may pursue a valid goal unrelated to the authored task.
4. **F1.** Check the partner's registered catalog, task ID and content hash. Keep 856 example IDs out of live 830/855 and experimental requests. No verified binding means no remote turn for that task. Continue locally where authorized. Preserve the assigned mode and quiet controls. Never manufacture a completed run or learner request.
5. **Tests.** Verify the 23 and 33 reference joins, the 24 partner example, the 25 preset mismatch, the 34 missing-view case, the 41 false title match and the 54 page/rule discrepancy. Test a stale revision and an unlinked 856 item. Replay the same evidence across editions and explain which proposed move changed and why. Report unresolved mappings and actual versus simulated support in the 033 completion note.

**Source fingerprints.** These are SHA-256 hashes of the downloaded authoring JSON bytes for reproducibility. They are separate from a provider's catalog hash. If a hash changes, compare the relevant content and update affected bindings before use.

```text
830  a9975b2c0d1ddc075dd722c921f68fedcf331f5cf9ac9c5ae035e2dc9a9623ba
855  c694a7907d7dcf815e9399cd074d91dd1ce474b4f660e56c9bc111bebfb39300
856  dc1f4afda940c4b7718b8a14f9a7e1e734164a27220a75eb3db327ce9f78b732
```

In the complete Plan 033 package, read this alongside the implementation prompt, the question-probe companion and `docs/design/guidance-v1/modes-and-context.md`. This addendum concerns curriculum matching. It does not change the operating modes, authorization gates or order of implementation.
