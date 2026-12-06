# Published research and reports on the GeoHazard Wildfire module ("Wildfire Risks & Impacts", Wildfire Explorer)

Compiled 2026-12-06 by plan 019 unit R0 (`docs/plans/2026-12-06-019-feat-affordances-across-simulations-plan.md`,
section "R0"), the wildfire counterpart of `docs/pedagogy/flooding-model/PUBLICATIONS.md`. **No network was used.**
Every quotation below has a row in `publications-quote-check.tsv` beside this file, made by
`node tools/wildfire-data/check-publication-quotes.mjs --write` and checked by `--check`.

## 0. Method

**Where the content comes from.** This file is re-made from `docs/research/pedagogy/3-publications.md` (titled *Research
base behind the Concord Consortium wildfire / GeoHazard modules*, retrieved 2026-11-20 by anonymous GET requests; read
here in full, 635 lines), plus the wildfire figures in `docs/pedagogy/flooding-model/PUBLICATIONS.md` item 2 (the ISLAND
proposal, which the flood orchestrator checked online on 2026-12-01). Nothing was fetched again. Plan 019 section 9
records that `3-publications.md`'s quotations were never quote-checked; this file is that check, as far as it can go
offline.

**How the quotations were checked.** `tools/wildfire-data/check-publication-quotes.mjs` tests every quotation in this
file against the copies already saved in the repository: the teacher documents in `docs/inputs/teacher/wildfire-model/`
(four Google Doc texts and the FEMA checklist text), the two GeoHazard-wide teacher documents saved for flood in
`docs/inputs/teacher/flooding-model/` ("GeoHazard: Teaching Uncertainty and Risk" and "GeoHazard: Addressing
Socioscientific Issues in the Classroom"), the archived Class Dashboard Guide in `docs/inputs/teacher/shared/`, and the
module's own text as rendered verbatim in `PAGES.md` and `TEACHER-EDITION.md`. Normalisation is flood's (case,
whitespace, quotes, dashes, ellipses, punctuation). A quotation whose source has no saved copy is marked
`not checked (offline)`. No such quotation is treated as verified; each is a claim made by the 2026-11-20 agent, who
read through a fetch tool.

**A caution on the module's version.** `3-publications.md` read the public sequence 623
(`https://authoring.concord.org/api/v1/sequences/623.json`, 2026-11-20). Our module is sequence 830, "Wildfire Module
with Hazbot (26-27)" (`docs/inputs/concord-sequence-830.json`). A Teacher Edition quotation found in our
`TEACHER-EDITION.md` is therefore found in 830, not shown to be in 623; one not found may have been changed between
the two.

**Labels** (as in `3-publications.md`): **[S]** stated by the cited source, paraphrased unless quoted; **[I]** inference;
**[2nd]** from a secondary listing. **[WILDFIRE]**, **[PROJECT]**, **[HURRICANE]**, **[FLOOD]** say what an item is
about.

**Headline.** Three peer-reviewed papers are about the wildfire module itself (items 1 to 3). Only the log-analysis
paper (item 1) was read in full, and its quotations cannot be re-checked offline. The module's own Teacher Edition is
the best-checked source of documented student difficulties (item 9): four of the five difficulties quoted there are
found verbatim in sequence 830's Teacher Edition; the fifth, and three other quotations that `3-publications.md` gave
as Teacher Edition or guide text, are not in 830 (item 9 says what that may mean). No publication names an outside-the-model idea (the
Fire Triangle, fire suppression, smoke) as a student difficulty; the resource cards proposed in
`docs/pedagogy/review/wildfire-resources.md` therefore rest on the module's text, not on the publications (the same
holds for flood's W5 rows, plan 019 R0 "Not traced").

---

## 1. Lord, Horwitz, Pallant & Lore (2024/2025): log analysis of three wildfire tasks [WILDFIRE]

Lord, T., Horwitz, P., Pallant, A., & Lore, C. (2024). From experience to explanation: An analysis of students' use of
a wildfire simulation. *Educational Technology Research and Development, 73*, 261-282.
https://doi.org/10.1007/s11423-024-10433-2 . Public copy (NSF repository): https://par.nsf.gov/servlets/purl/10569370

**Reading depth (2026-11-20): full text read.** Re-read here: no.

**Local copy:** none

- **[S]** n = 1,515 students, 24 teachers, 15 high and 9 middle schools, spring 2022. Three single-variable tasks of the
  module's ten simulation tasks: Drought, Terrain, Vegetation. Each: run, one multiple-choice observation question, one
  open explanation question.
- **[S]** Three log measures: quantity (runs), variation (unique runs), quality (a rubric score for the experimental
  setup). Only quality predicted the explanation score, in all three tasks; quantity never did.
- **[S]** Terrain quality rubric, top two levels: "The student ran the simulation with two sparks in the mountain zone,
  but those sparks were not placed with one at the bottom and one at the top of a mountain" (3) and "The student ran
  the simulation with at least one spark at the bottom and one at the top of a mountain" (4).
- **[S]** Drought and Vegetation rubric, top two levels: "The student ran the simulation with a spark in each zone and
  each zone was different with respect to the target variable but also different with respect to some other variable
  (not a controlled experiment)" (4) and "The student ran the simulation with a spark in each zone and each zone was
  different with respect to the target variable and the same with respect to all other variables (a controlled
  experiment)" (5).
- **[I, from the paper's tables]** High-quality setup: Drought 59.9%, Terrain 9.6%, Vegetation 65.4%. About one student
  in ten placed sparks at both the top and the bottom of a mountain, yet 72% answered the uphill question correctly.
- **[S]** Design implications stated by the authors: score runs in real time and give setup feedback before the
  explanation; alert the teacher to uncontrolled experiments; "Simulations do not need to be locked down to allow
  access only to the variable in question".

**For R0.** Nothing here concerns an idea from outside the model; the paper is about setup quality.

---

## 2. Lord, Horwitz, Lee, Pallant & Lore (2024): simulation experience and pre/post gains [WILDFIRE]

*Journal of Science Education and Technology.* https://doi.org/10.1007/s10956-024-10126-8 ; author summary
https://concord.org/blog/blazing-a-trail-toward-wildfire-education/

**Reading depth (2026-11-20): abstract and the author's blog only.**

**Local copy:** none

- **[S]** n = 1,009 students, 18 teachers, spring 2022; mixed-effects model with demographic and pre-test controls.
- **[S]** "students' simulation experience and teacher variation were the two most significant effects, followed by
  students' real-life wildfire experience."
- **[S, blog]** The largest gains were for students whose teachers "frequently facilitated classroom discussions and
  encouraged connections between the simulation and students' personal experiences".

**For R0.** Real-life wildfire experience matters to learning. Read with the Teacher Edition's caution about students
who have lived through fires (item 9): any card on impacts must be written with that in mind.

---

## 3. Conrath, Farris & McDonald (2025): uncertainty in one 7th-grade class [WILDFIRE]

*Journal of Science Education and Technology, 34*, 550-564. https://doi.org/10.1007/s10956-024-10168-y

**Reading depth (2026-11-20): abstract only.**

**Local copy:** none

- **[S]** One class and teacher using Wildfire Risks and Impacts; three episodes of uncertainty: interpreting trends,
  "working with simulations as a means of scientific investigation", and "making meaning across disparate climate
  maps".
- **[S]** Productive sensemaking depended on teacher work "outside of the predetermined curriculum".

**For R0.** The climate maps of a5p1 to a5p3 are where students struggled to make meaning; the W5-W-warming card
proposed for R1 uses that page's text only, and its B option is not to build it.

---

## 4. Lore (2020): design description of the Wildfire Explorer [WILDFIRE]

Lore, C. (2020). Exploring the spread of wildfires and interpreting their risks. Concord Consortium newsletter,
*23*(3), 8-9. https://concord.org/newsletter/2020-winter/exploring-the-spread-of-wildfires-and-interpreting-their-risks/

**Reading depth (2026-11-20): full text, through a page summary.**

**Local copy:** none

- **[S]** Spread is computed with Rothermel's equation (wind, topography, vegetation). Five student-set variables;
  side-by-side zones for comparison; fire lines and helitacks with limited resources. Risk combines how likely an
  event is with how much damage it would do. No student data.

**For R0.** The model's basis is a spread equation: nothing in it represents smoke, damage or people (consistent with
`docs/research/pedagogy/12-presets.md` section 5.4, the outcome a run reports).

---

## 5. ISLAND proposal: the wildfire figures [WILDFIRE + PROJECT]

Concord Consortium, *Intelligent Simulation-based Learning About Natural Disasters (ISLAND)*, NSF award 2508895,
https://concord.org/wp-content/uploads/publications/island-proposal.pdf

**Reading depth:** read in full by the flood agent on 2026-12-01; its quotations were found verbatim in the PDF by the
flood orchestrator (`docs/pedagogy/flooding-model/PUBLICATIONS.md`, section *Orchestrator verification*). Not re-read here.

**Local copy:** none

- **[S]** Prior results for GeoHazard: assessment reliability (Cronbach's alpha) 0.86 for wildfire; pre/post gain
  ES = 0.77 SD for wildfire (the largest of the three modules); public use 232 teachers and 11,411 students; ten
  simulation-based tasks in the wildfire module.

---

## 6. GeoHazard project page, proposal and poster [PROJECT]

Project page https://concord.org/our-work/research-projects/geohazard/ (NSF DRL-1812362); proposal
https://concord.org/wp-content/uploads/publications/geohazard-proposal.pdf ; poster
https://cadrek12.org/sites/default/files/GeoHazard%20Poster.pdf

**Reading depth (2026-11-20): proposal and poster read in full.**

**Local copy:** none

- **[S, poster]** Seven design principles, among them "Frame risk as uncertainty in likelihood of event and severity of
  consequence.", "Connect geohazard risks to climate change to develop a broader perspective." and "Make activities
  authentic to students' real-world experience."
- **[S, proposal]** A caution: "It is difficult to isolate one variable in Earth's systems, which makes
  experimentation with the controlled variable strategy less feasible".
- **[S, poster]** Wildfire reach at poster time: 1,312 students, 60 classes, 28 teachers.
- **Earlier evidence on these quotations.** Flood's online check tested two of the same poster principles against the
  CADRE landing page, not the PDF, and returned `NOT FOUND (0% of 5-word windows)`
  (`docs/pedagogy/flooding-model/publications-quote-check.tsv`, item 10); the flood orchestrator read them as
  paraphrase. They are unconfirmed here too.

---

## 7. "GeoHazard: Teaching Uncertainty and Risk" (teacher guide) [PROJECT, with wildfire examples]

https://docs.google.com/document/d/1IIZ0lk_az4kwhdHLiOaeu0NgmAVJ01wSUmvjsrhQHoc/ ; the 2022 blog
https://concord.org/blog/teaching-risk-and-uncertainty-in-a-changing-world/ carries the same text. Both cite Rowe, W. D.
(1994), Understanding uncertainty, *Risk Analysis, 14*(5), 743-750.

**Reading depth (2026-11-20): full text read.** Here: the saved export, read for the quotations below.

**Local copy:** `docs/inputs/teacher/flooding-model/gdoc-1IIZ0lk_az4kwhdHLiOaeu0NgmAVJ01wSUmvjsrhQHoc.txt`

- **[S]** Definitions: hazard is "anything that has the potential to cause harm"; risk is "the likelihood of loss,
  damage, or impact from that hazard".
- **[S]** Four types of uncertainty: "Temporal uncertainty is uncertainty in identifying patterns in the past using
  data from the past as well as uncertainty in making predictions or forecasts about the future." "Structural
  uncertainty is uncertainty in complexity when models are used to describe and explain a natural phenomenon."
  "Metrical uncertainty is uncertainty in measurement. It arises during data collection and analysis." "Translational
  uncertainty is uncertainty in explaining and communicating uncertain results with people who take different
  perspectives and stakes in the community."
- **[S]** The stated goal: "to move students from explanations of personal uncertainty ('I just know it's going to
  happen!') toward explanations of uncertainty that exhibit scientific reasoning."
- **[S]** Expected difficulties: students doubt that past trends continue; simulations "cannot include every possible
  variable"; without attributing change to human activity "it is difficult for students to see any hope of
  remediating risk."
- **[S, blog]** "students must consider both the likelihood of the hazard occurring and the severity of the impacts".
  Not in the saved guide: `3-publications.md` says the blog carries the same text, but this sentence is the blog's own.

**For R0.** "Cannot include every possible variable" is the guide's own warrant for an *About this model* note
(proposed rows W6-W-*). The guide's definitions of hazard and risk differ in wording from the module's Teacher Edition
(item 9); the W5-W-risk-words card follows the Teacher Edition.

---

## 8. Addressing socioscientific issues [PROJECT and WILDFIRE]

Pallant, A., & Lord, T. (2022). Addressing socioscientific issues while studying natural hazards. Concord Consortium
newsletter, *26*(1), 8-9. https://concord.org/newsletter/2022-spring/addressing-socioscientific-issues-while-studying-natural-hazards/
Teacher guides: "Wildfire Module with Hazbot: Addressing Socioscientific Issues in the Classroom" (catalogued as U001 in
`TEACHER-RESOURCES.md`) and the GeoHazard-wide version saved for flood.

**Reading depth (2026-11-20): the newsletter, read; the teacher guide was downloaded, not analysed.** The wildfire
guide was read in full on 2026-12-01 (`TEACHER-RESOURCES.md`, U001).

**Local copy:** `docs/inputs/teacher/wildfire-model/gdoc-16g2nEsaGj1DYQ1jAPHpO36FQxMzY5X-RFqmDeHsq84s.txt`

- **[S, newsletter]** Each module opens by asking for lived experience of the hazard; three guiding questions per module
  (environmental factors, effects on people, future risk under warming); three years of piloting showed that teachers
  need support with difficult concepts and emotions.
- **[S, guide]** "Students can discuss science while still maintaining a lens of empathy and compassion."

**For R0.** This is the source for treating vulnerability (who is more at risk) as a value a family member holds, not
as a fact on a card (proposed row W5-W-vulnerability, not drafted).

---

## 9. The module's teacher materials: Teacher Edition and guides [WILDFIRE]

Module page https://learn.concord.org/geo-wildfire ; the Teacher Edition is part of the sequence (623 as read on
2026-11-20; 830 is ours); guides: Introduction to the Wildfire Module, Standards Alignment, Synthesizing Student Ideas
with a Summary Table, Teaching Uncertainty and Risk (item 7), Resources & Strategies for Teaching Natural Hazards &
Climate Change, Class Dashboard Guide (URLs in `3-publications.md` section (e)).

**Reading depth (2026-11-20): all read in full except two downloaded and not analysed.** Here: our sequence 830's
Teacher Edition (`TEACHER-EDITION.md`) and the saved wildfire guides.

**Local copy:** `docs/pedagogy/wildfire-model/TEACHER-EDITION.md`

- **[S]** On experiments: "To investigate the effect that a certain variable has on fire spread, they should only
  change one variable at a time." and "Students should keep other variables constant in the experiment."
- **[S]** The module's vocabulary: "A hazard is anything that has the potential to harm people or the environment."
  "An impact is an outcome of a hazard." "Risk is the likelihood of a hazard to cause a specific impact." Also: "Risk
  is not considered or estimated if there is a definite impact/damage/outcome."
- **[S]** On giving answers: "You will need to help facilitate this without jumping the gun and providing students
  with the answers."
- **[S]** The framing question: "How will wildfire risks and impacts change over the next 100 years?"
- **[S]** Concept statements of the Teacher Edition: "Wildfires become natural hazards when they bring fire and smoke
  to regions where people live or have various economic, ecological, or societal interests." "Wildfires cause damages
  and losses (negative impacts) to humans and the environment." "Assessing risk involves uncertainty." "Human actions
  can increase or decrease short-term and long-term wildfire risks."
- **[S]** Documented student difficulties: "Some students may think that fires burn all vegetation in their path."
  "Students may think that a fire travels faster downhill because they may be thinking about balls rolling uphill
  versus downhill." "it is not uncommon for students to think wildfires spread consistently regardless of the terrain
  slope." "Many students may think that rain can completely stop a wildfire."
- **[S, `3-publications.md` 3.2, paraphrase there]** Students attribute the fire season to natural conditions only;
  struggle to call a trend increasing when single years go down; confuse rate of spread with burned area; get stuck
  where the temperature map and the risk map do not align; cannot get fire to spread in forest unless drought and wind
  are raised.

**What the offline check found here.** Four quotations given above are not in sequence 830's Teacher Edition: the
one-variable instruction, the sentence on a definite impact, the sentence on jumping the gun, and the difficulty on
terrain slope. `3-publications.md` cites them to the Teacher Edition of sequence 623 and to guides that are not saved
here (the Introduction and Summary Table guides), so the result means *not in our copy*, not *wrong*. One is probably
traced: the jumping-the-gun sentence occurs word for word in the flood module's own Introduction
guide (`docs/inputs/teacher/flooding-model/gdoc-1isNCSYW2Vw8zpXH1b0ZWGfe25LaCICDGMrv81mX6PRY.txt` line 44), so the
wildfire Introduction guide probably carries the same sentence (inference; not checked).

**For R0.** The vocabulary is the source of the W5-W-risk-words card; "rain can completely stop a wildfire" is an
outside idea with no card proposed (class O-enriching in `tools/wildfire-data/concept-map.json`).

---

## 10. Related hurricane and flood papers [HURRICANE, FLOOD]

- Lee, H.-S., Pallant, A., & Gweon, G.-H. (2025). Enhancing natural hazard literacy through simulation-based scientific
  investigations: A case of hurricanes. *Journal of Hazard Literacy, 1*(1), e2. https://doi.org/10.63737/jhl.25.0012 .
  **[S]** n = 199 pre/post, d = 0.63; completed simulation tasks predicted the post-test.
- Lee, H.-S., Pallant, A., Gweon, G.-H., Lord, T., & Lore, C. (2025). Exploring students' engagement with
  inscription-based science practices from the perspective of epistemic (un)certainty. *International Journal of
  Science Education*. https://doi.org/10.1080/09500693.2025.2488407 . **[S]** "students exhibited the highest levels of
  certainty when analysing graphs and the lowest when using a simulation".
- Pallant, A., Lee, H.-S., Lord, T., & Lore, C. (2025). Framing geohazard learning as risk assessment using a computer
  simulation: A case of flooding. *Journal of Science Education and Technology, 34*(3), 532-549. Catalogued in
  `docs/pedagogy/flooding-model/PUBLICATIONS.md` item 1.

**Local copy:** none

---

## 11. Argumentation, uncertainty and automated feedback (the HASBot line) [PROJECT]

Listed without quotations. Their quotations are in `docs/research/pedagogy/3-publications.md` sections (b) to (d), not
re-checked here (none has a saved copy). None is about the wildfire module's content.

- Lee, Liu, Pallant, Roohr, Pryputniewicz & Buck (2014), *Journal of Research in Science Teaching, 51*(5), 581-605
  (uncertainty-infused argumentation; abstract level).
- Lee, Pallant, Pryputniewicz & Liu (2013), NARST paper (construct map and rubrics; full text read on 2026-11-20).
- Pallant & Lee (2015), *Journal of Science Education and Technology, 24*, 378-395 (arguments from climate models).
- Lee (2020), Concord Consortium newsletter *23*(3) (five-level uncertainty attribution).
- Pallant, Pryputniewicz, Lord & Lee (2016), argumentation rubrics (76-page PDF; first pages read).
- Olivera-Aguilar et al. (2022), ETS Research Report RR-22-03 (contextualised against generic feedback; full text read).
- Lee et al. (2019), *Science Education, 103*(3), 590-622 (HASBot main study); Lee, Gweon et al. (2021), *Journal of
  Science Education and Technology, 30*, 168-192 (argument and simulation feedback); Zhu, Liu & Lee (2020), *Computers &
  Education, 143*; Zhu et al. (2017); Mao et al. (2018); two Concord newsletter accounts of HASBot (2016, 2019).

**Local copy:** none

---

## 12. Not found, not accessed, or not re-checked

| Item | State | What is missing |
|---|---|---|
| Items 1 to 6, 10, 11 | No saved copy; no network in this unit | Any quotation of theirs is unverified; see the tsv |
| Lord et al. (2024), item 2; Conrath et al. (2025), item 3 | Publisher pages blocked on 2026-11-20 | Full text, instruments, statistics |
| Sequence 623 (the public module read on 2026-11-20) | Not saved in the repository | Whether its Teacher Edition text equals sequence 830's |
| Introduction to the Wildfire Module; Synthesizing Student Ideas with a Summary Table; Resources & Strategies guide | Not saved in the repository | The Summary Table's four sub-questions and the guides' own words |
| Licences of the module's pictures | Not stated in the authoring except one credit (CC BY 3.0 US, the fire-scar crosscut) | Every other picture is marked *licence not established* (`tools/wildfire-data/concept-map.json`, `counts.picturesByLicence`) |
| A wildfire learning-goal table (W1 to W8) in a paper | Not found; the W1 to W8 statements are in `docs/research/pedagogy/5-original-module-background.md` section 3.1 | Its published source |
