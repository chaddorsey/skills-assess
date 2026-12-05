# B4 (second half): Lab water model use against the coded mechanism answers (aggregates only)

Plan 015, unit B4 second half (the owner's request of 2026-12-05 to "do the measuring": did students who used the Lab
water model state saturation and runoff better?), run 2026-12-05 on the part of the coding that exists. Written by the
C2/C3/D1/D2/B4b agent (Claude Opus 5.5) in worktree `~/.hazbot-worktrees/claims-map`, branch `flood-chooser`. Aggregates
only: no student id, no class id, no student text; counts of 1 to 4 are written "fewer than 5"; a header ending " (n)" is
a count column. **Every figure here is an association among unscaffolded students, not an effect of the Lab model.**

## Method

- **Join** (`B4-lab-model.md` section 7): `analysis/b4-out/lab-features.csv` and `lab-types.csv` (key student and
  placement) to the coded final answers, by student. Two-class students: the answer of the learner run that holds it.
- **Questions.** 22293 (on a2p5, the saturation Lab page; asks how the height of the water table bears on the likelihood of
  flooding; fully coded; carries ST-F-011 and ST-F-034) and 22320 (on a3p3, right after the a3p2 runoff Lab page; fully coded; asks whether developing urban areas raises
  the likelihood of flooding, and why; carries ST-F-014 and ST-F-035). 22312 and the other a3p2 questions are not on the coding list, so they are not joined.
- **Outcomes:** `mechanism_stated`; ST-F-034 or ST-F-035 asserted; ST-F-011 or ST-F-014 asserted; correctness correct.
  Denominator: students with a substantive coded final answer.
- **Groups:** B4's Lab types (written LT1 to LT7 here so they are not confused with the lenses L1 to L3) and flags
  (`compared_conditions`, `varied_water_table`, `ran_all_three_water_levels`, `watched_droplet`,
  `followed_several_droplets`, `varied_rain`), among students who ran the model, plus "did not run the model".
- **Next Flood Explorer placement:** whether the student started a run on a2p6 or a3p4 and was B2 type T5 there, and what
  they wrote next (22295 on a2p6, partly coded; 22305 on a2p7, fully coded; 22327 on a3p4 and 22332 on a3p5, both partly
  coded), by whether they stated a mechanism at the Lab question.
- **Class check:** Mantel-Haenszel odds ratio stratified by class, and the count of classes pointing each way.
- Command: `node tools/flood-data/b4b-lab-answers.mjs --report`.

## Main findings

- **Saturation (a2p5, 22293): comparing water levels in the Lab model does not go with stating the mechanism more**
  (coded). Among students who ran the model, those who compared two conditions state a mechanism 51% (41% to 60%) against
  44% (37% to 53%); ST-F-034 52% against 47%; correct 40% against 37%. The 35 students who ran all three water tables are
  correct less often (26% against 40%; intervals overlap). Stratified by class the odds ratio for "compared" on "states a mechanism" is 1.30,
  with 5 classes one way and 4 the other. Students who never ran the model state a mechanism at least as often (63%,
  48 students; class-stratified odds ratio for running 0.75). **No association that survives the class check.**
- **Runoff (a3p2, then 22320): following a droplet does go with stating the mechanism** (coded). Among students who ran the
  model, those who followed a droplet state a mechanism 75% (67% to 81%) against 62% (53% to 71%), and assert ST-F-035 75%
  against 61%; class-stratified odds ratio 2.04, 8 of 9 classes the same way, none opposite. Students with no Lab-model
  event at all state it 28% (46 students), but that group also skipped much else (a weak comparison; few classes).
- **Stating the mechanism at the Lab model and the next Flood Explorer page** (coded; association):
  - after 22293, students who stated a mechanism started a run on a2p6 as often as the others (69% against 73%) and varied
    one factor there as often (34% against 34%); in 22305 (fully coded) they assert ST-F-011 more often (34% against 22%);
  - after 22320, students who stated a mechanism started a run on a3p4 far more often (58% against 32%) and assert
    ST-F-035 more often in 22327 (47% against 21%) and 22332 (80% against 56%); both of those are **partly coded samples**.
    This looks like general engagement (the same students do more everywhere), not a Lab-model effect.

## Tables (generated)

<!-- BEGIN GENERATED TABLES -->

### 22293 (fully coded) against Lab-model use on a2p5: by Lab type (Lab-type names from B4 section 5; "LT" to keep them apart from the lenses L1 to L3)

Denominator: students with a substantive coded final answer to 22293: 289.

| Lab type | students (n) | states a mechanism | ST-F-034 (saturation) asserted | ST-F-011 asserted | correct |
|---|---|---|---|---|---|
| LT1 looked, did not run | 10 | all but fewer than 5 of 10 | all but fewer than 5 of 10 | all but fewer than 5 of 10 | all but fewer than 5 of 10 |
| LT2 ran and watched, changed no control | 16 | 6 of 16 = 37.5% (18%–61%) | 8 of 16 = 50.0% (28%–72%) | 11 of 16 = 68.8% (44%–86%) | 7 of 16 = 43.8% (23%–67%) |
| LT3 compared two conditions | 97 | 49 of 97 = 50.5% (41%–60%) | 50 of 97 = 51.5% (42%–61%) | 72 of 97 = 74.2% (65%–82%) | 39 of 97 = 40.2% (31%–50%) |
| LT4 one run, rain changed while it ran | 35 | 18 of 35 = 51.4% (36%–67%) | 18 of 35 = 51.4% (36%–67%) | 26 of 35 = 74.3% (58%–86%) | 14 of 35 = 40.0% (26%–56%) |
| LT5 one run, set up before it started | 36 | 19 of 36 = 52.8% (37%–68%) | 20 of 36 = 55.6% (40%–70%) | 25 of 36 = 69.4% (53%–82%) | 15 of 36 = 41.7% (27%–58%) |
| LT6 ran again under the same set-up | 7 | fewer than 5 of 7 | fewer than 5 of 7 | all but fewer than 5 of 7 | fewer than 5 of 7 |
| LT7 changed several things at once | 50 | 19 of 50 = 38.0% (26%–52%) | 20 of 50 = 40.0% (28%–54%) | 39 of 50 = 78.0% (65%–87%) | 15 of 50 = 30.0% (19%–44%) |
| no Lab event | 38 | 23 of 38 = 60.5% (45%–74%) | 24 of 38 = 63.2% (47%–77%) | 21 of 38 = 55.3% (40%–70%) | 17 of 38 = 44.7% (30%–60%) |

### 22293: by Lab-model flag (B4 section 4)

| group | students (n) | states a mechanism | ST-F-034 (saturation) asserted | ST-F-011 asserted | correct |
|---|---|---|---|---|---|
| compared two conditions: yes (ran the model) | 97 | 49 of 97 = 50.5% (41%–60%) | 50 of 97 = 51.5% (42%–61%) | 72 of 97 = 74.2% (65%–82%) | 39 of 97 = 40.2% (31%–50%) |
| compared two conditions: no (ran the model) | 144 | 64 of 144 = 44.4% (37%–53%) | 68 of 144 = 47.2% (39%–55%) | 106 of 144 = 73.6% (66%–80%) | 53 of 144 = 36.8% (29%–45%) |
| ran under two or more water tables: yes (ran the model) | 133 | 61 of 133 = 45.9% (38%–54%) | 63 of 133 = 47.4% (39%–56%) | 101 of 133 = 75.9% (68%–82%) | 47 of 133 = 35.3% (28%–44%) |
| ran under two or more water tables: no (ran the model) | 108 | 52 of 108 = 48.1% (39%–57%) | 55 of 108 = 50.9% (42%–60%) | 77 of 108 = 71.3% (62%–79%) | 45 of 108 = 41.7% (33%–51%) |
| ran all three water tables: yes (ran the model) | 35 | 15 of 35 = 42.9% (28%–59%) | 14 of 35 = 40.0% (26%–56%) | 22 of 35 = 62.9% (46%–77%) | 9 of 35 = 25.7% (14%–42%) |
| ran all three water tables: no (ran the model) | 206 | 98 of 206 = 47.6% (41%–54%) | 104 of 206 = 50.5% (44%–57%) | 156 of 206 = 75.7% (69%–81%) | 83 of 206 = 40.3% (34%–47%) |
| followed a droplet: yes (ran the model) | 96 | 51 of 96 = 53.1% (43%–63%) | 49 of 96 = 51.0% (41%–61%) | 73 of 96 = 76.0% (67%–83%) | 37 of 96 = 38.5% (29%–49%) |
| followed a droplet: no (ran the model) | 145 | 62 of 145 = 42.8% (35%–51%) | 69 of 145 = 47.6% (40%–56%) | 105 of 145 = 72.4% (65%–79%) | 55 of 145 = 37.9% (30%–46%) |
| did not run the model (no event, or no Start) | 48 | 30 of 48 = 62.5% (48%–75%) | 31 of 48 = 64.6% (50%–77%) | 29 of 48 = 60.4% (46%–73%) | 24 of 48 = 50.0% (36%–64%) |

Class check (compared two conditions against "states a mechanism", students who ran the model): crude odds ratio 1.28, Mantel-Haenszel by class 1.30; classes with 10 or more such students and 3 or more in each arm: 9, same direction 5, opposite 4.
Class check (ran the model or not, against "states a mechanism", all students with a coded answer): crude odds ratio 0.53, Mantel-Haenszel by class 0.75; classes compared 6, same direction 2, opposite 3.

### 22320 (fully coded) against Lab-model use on a3p2: by Lab type (Lab-type names from B4 section 5; "LT" to keep them apart from the lenses L1 to L3)

Denominator: students with a substantive coded final answer to 22320: 286.

| Lab type | students (n) | states a mechanism | ST-F-035 (runoff) asserted | ST-F-014 asserted | correct |
|---|---|---|---|---|---|
| LT1 looked, did not run | 0 | — | — | — | — |
| LT2 ran and watched, changed no control | 119 | 84 of 119 = 70.6% (62%–78%) | 83 of 119 = 69.7% (61%–77%) | 100 of 119 = 84.0% (76%–90%) | 97 of 119 = 81.5% (74%–87%) |
| LT3 compared two conditions | 6 | fewer than 5 of 6 | fewer than 5 of 6 | 6 of 6 = 100.0% (61%–100%) | 6 of 6 = 100.0% (61%–100%) |
| LT4 one run, rain changed while it ran | 57 | 40 of 57 = 70.2% (57%–80%) | 37 of 57 = 64.9% (52%–76%) | 52 of 57 = 91.2% (81%–96%) | 49 of 57 = 86.0% (75%–93%) |
| LT5 one run, set up before it started | 44 | 28 of 44 = 63.6% (49%–76%) | 30 of 44 = 68.2% (53%–80%) | 36 of 44 = 81.8% (68%–90%) | 34 of 44 = 77.3% (63%–87%) |
| LT6 ran again under the same set-up | 14 | all but fewer than 5 of 14 | all but fewer than 5 of 14 | all but fewer than 5 of 14 | all but fewer than 5 of 14 |
| LT7 changed several things at once | 0 | — | — | — | — |
| no Lab event | 46 | 13 of 46 = 28.3% (17%–43%) | 12 of 46 = 26.1% (16%–40%) | 20 of 46 = 43.5% (30%–58%) | 13 of 46 = 28.3% (17%–43%) |

### 22320: by Lab-model flag (B4 section 4)

| group | students (n) | states a mechanism | ST-F-035 (runoff) asserted | ST-F-014 asserted | correct |
|---|---|---|---|---|---|
| followed a droplet: yes (ran the model) | 139 | 104 of 139 = 74.8% (67%–81%) | 104 of 139 = 74.8% (67%–81%) | 124 of 139 = 89.2% (83%–93%) | 119 of 139 = 85.6% (79%–90%) |
| followed a droplet: no (ran the model) | 101 | 63 of 101 = 62.4% (53%–71%) | 62 of 101 = 61.4% (52%–70%) | 81 of 101 = 80.2% (71%–87%) | 78 of 101 = 77.2% (68%–84%) |
| followed three or more droplets: yes (ran the model) | 69 | 52 of 69 = 75.4% (64%–84%) | 52 of 69 = 75.4% (64%–84%) | 63 of 69 = 91.3% (82%–96%) | 62 of 69 = 89.9% (81%–95%) |
| followed three or more droplets: no (ran the model) | 171 | 115 of 171 = 67.3% (60%–74%) | 114 of 171 = 66.7% (59%–73%) | 142 of 171 = 83.0% (77%–88%) | 135 of 171 = 78.9% (72%–84%) |
| varied the rain: yes (ran the model) | 62 | 44 of 62 = 71.0% (59%–81%) | 43 of 62 = 69.4% (57%–79%) | 56 of 62 = 90.3% (80%–95%) | 56 of 62 = 90.3% (80%–95%) |
| varied the rain: no (ran the model) | 178 | 123 of 178 = 69.1% (62%–75%) | 123 of 178 = 69.1% (62%–75%) | 149 of 178 = 83.7% (78%–88%) | 141 of 178 = 79.2% (73%–85%) |
| did not run the model (no event, or no Start) | 46 | 13 of 46 = 28.3% (17%–43%) | 12 of 46 = 26.1% (16%–40%) | 20 of 46 = 43.5% (30%–58%) | 13 of 46 = 28.3% (17%–43%) |

Class check (followed a droplet against "states a mechanism", students who ran the model): crude odds ratio 1.79, Mantel-Haenszel by class 2.04; classes with 10 or more such students and 3 or more in each arm: 9, same direction 8, opposite 0.
Class check (ran the model or not, against "states a mechanism", all students with a coded answer): crude odds ratio 5.81, Mantel-Haenszel by class 2.31; classes compared 4, same direction 2, opposite 2.

### Stating the mechanism at the Lab model, against what the student did and wrote at the next Flood Explorer placement

Next placement a2p6 (and the question after it, 22305 on a2p7). 22295 is partly coded, 22305 fully coded.

| group | students (n) | started a run on a2p6 | varied one factor and watched both (B2 T5) on a2p6 | 22295 states a mechanism | 22305 asserts ST-F-011 | 22305 asserts ST-F-034 |
|---|---|---|---|---|---|---|
| 22293: stated a mechanism | 143 | 98 of 143 = 68.5% (61%–76%) | 48 of 143 = 33.6% (26%–42%) | 13 of 110 = 11.8% (7%–19%) | 47 of 139 = 33.8% (26%–42%) | 11 of 139 = 7.9% (4%–14%) |
| 22293: did not | 146 | 107 of 146 = 73.3% (66%–80%) | 49 of 146 = 33.6% (26%–42%) | 7 of 120 = 5.8% (3%–12%) | 32 of 143 = 22.4% (16%–30%) | fewer than 5 of 143 |

Next placement a3p4. 22327 is partly coded and 22332 partly coded: rates on them are on a random sample of texts.

| group | students (n) | started a run on a3p4 | varied one factor and watched both (B2 T5) on a3p4 | 22327 asserts ST-F-035 | 22327 states a mechanism | 22332 asserts ST-F-035 |
|---|---|---|---|---|---|---|
| 22320: stated a mechanism | 180 | 105 of 180 = 58.3% (51%–65%) | fewer than 5 of 180 | 67 of 143 = 46.9% (39%–55%) | 71 of 143 = 49.7% (42%–58%) | 86 of 107 = 80.4% (72%–87%) |
| 22320: did not | 106 | 34 of 106 = 32.1% (24%–41%) | 0 of 106 = 0.0% (0%–3%) | 16 of 77 = 20.8% (13%–31%) | 16 of 77 = 20.8% (13%–31%) | 36 of 64 = 56.3% (44%–68%) |
<!-- END GENERATED TABLES -->

## Coverage and reliability

- 22293 and 22320 are fully coded: the Lab-type and flag tables are findings (on 289 and 286 substantive answers).
  22293's agreement is measured (pilot 2, 20 texts, provisional: correctness kappa 0.71, mechanism 0.79, claims macro 0.89);
  **22320's is not measured**. The next-page outcomes on 22295, 22327 and 22332 are partly coded samples and provisional;
  22305 is fully coded, agreement not measured.
- Lab features and types are measured (B4 first half).

## Known weaknesses

- Students who did more in the model probably also wrote more everywhere (B4 section 7's caution), so a positive
  association is the weakest kind of evidence for the model's value; a null one (saturation) is not evidence against it
  either, because 22293's prompt can be answered from the page's text.
- The droplet flag counts clicks on "Follow water droplet", not watching.
- The "did not run" groups are small and mix students who skipped the page with students whose events were not logged.
- 22293 is on the Lab page itself, so "stated at the Lab model" for saturation is the answer written beside it; for runoff
  the coded answer (22320) is on the next page (a3p3).

## What this means for the engine and for linking the Lab model to the Flood Explorer (inferred; input to plan 016)

- **For saturation, the Lab model as the module uses it does not show a link between comparing water levels and stating
  the mechanism.** If plan 016 brings the Lab model beside the Flood Explorer for ST-F-034, the comparison has to be made
  explicit (two water tables side by side, then "what happened to the rain in each?"), since doing the comparison unprompted
  did not go with saying it.
- **For runoff, following a droplet goes with stating it**, consistently across classes: a "follow a droplet on pavement,
  then on grass" step is a candidate tour or support for ST-F-035, with the statement asked right after it.
- **Owner's option 3 (the water-table line as the saturation proxy)** is not contradicted here; these data cannot test it
  (the Flood Explorer's cross-section use is not separable in the logs).
- **For the record:** a mechanism stated after a Lab-model comparison could be stamped with the Lab run as its source,
  giving the claim an "attested" entry that the Flood Explorer alone cannot give for runoff and saturation.
