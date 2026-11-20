# Research base behind the Concord Consortium wildfire / GeoHazard modules

Retrieved 2026-11-20 by anonymous GET requests of public pages only. No logins.

**How to read this file**

- **[S]** = stated by the cited source (paraphrased unless in quotation marks).
- **[S-verbatim]** = text reproduced from the source.
- **[I]** = inference or computation made while compiling this file. It is not in the source.
- **[2nd]** = taken from a secondary listing (search-engine summary, catalogue record), not from the paper itself. Treat as unverified.
- "Full text read" / "abstract only" is given for every item. Section 5 lists what could not be accessed.

Access summary: full text was read for the ETR&D wildfire log paper, the ETS contextualized-vs-generic feedback report, the 2013 NARST argumentation paper, the 2016 rubric document, the GeoHazard proposal, the GeoHazard poster, the hurricane literacy paper, the teacher guides, and the full public module sequence (JSON). The two other wildfire papers in *Journal of Science Education and Technology* and the 2019 HASBot paper in *Science Education* were available as abstracts only.

---

## 1–2. Annotated bibliography

### (a) Wildfire module and GeoHazard specifically

#### A1. Lord, Horwitz, Pallant & Lore (2024/2025) — log analysis of three wildfire tasks

Lord, T., Horwitz, P., Pallant, A., & Lore, C. (2024). From experience to explanation: An analysis of students' use of a wildfire simulation. *Educational Technology Research and Development, 73*, 261–282. https://doi.org/10.1007/s11423-024-10433-2
Public full text (NSF repository copy): https://par.nsf.gov/servlets/purl/10569370
**Full text read.**

- **Design [S].** n = 1,515 students, 24 teachers, 15 high schools and 9 middle schools, spring 2022 field test. Three single-variable tasks out of the module's "10 simulation-based tasks": Drought, Terrain, Vegetation. Each task = run the simulation, answer one multiple-choice *observation* question, answer one open-response *explanation* question.
- **Three log measures [S].** *Quantity* = number of runs. *Variation* = number of unique runs (differing in at least one input parameter). *Quality* = rubric score for the experimental setup, highest-scoring run counted.
- **Quality rubric, Terrain task (0–4) [S-verbatim].**
  - 0 "The student never went to the task page"
  - 1 "The student went to the task page but never ran the simulation"
  - 2 "The student ran the simulation but never with two sparks in the mountain zone"
  - 3 "The student ran the simulation with two sparks in the mountain zone, but those sparks were not placed with one at the bottom and one at the top of a mountain"
  - 4 "The student ran the simulation with at least one spark at the bottom and one at the top of a mountain"
  - Spark elevation is logged; "top" = highest elevation range, "bottom" = lowest elevation range.
- **Quality rubric, Drought and Vegetation tasks (0–5) [S-verbatim].**
  - 0 "The student never went to the task page"
  - 1 "The student went to the task page but never ran the simulation"
  - 2 "The student ran the simulation but not with a spark in both zones"
  - 3 "The student ran the simulation with sparks in both zones but both regions were the same with respect to the target variable (drought or vegetation)"
  - 4 "The student ran the simulation with a spark in each zone and each zone was different with respect to the target variable but also different with respect to some other variable (not a controlled experiment)"
  - 5 "The student ran the simulation with a spark in each zone and each zone was different with respect to the target variable and the same with respect to all other variables (a controlled experiment)"
- **Explanation rubric (0–4, knowledge integration) [S].** 0–1 = irrelevant or non-normative ("I have no idea"; an answer about a different factor). 2 = partial link (example: "Because flames point uphill"). 3 = full link between two ideas. 4 = complex link or multiple links. Score ≥ 2 counted as "high". Human–human quadratic weighted kappa: 0.930 Drought, 0.926 Terrain, 0.894 Vegetation.
- **Run counts [S].** Mean runs / mean unique runs: Drought 5.47 / 3.58 (range 0–61 / 0–25); Terrain 3.13 / 2.13 (0–36 / 0–15); Vegetation 2.43 / 1.76 (0–64 / 0–31). Experimentation declined across the module.
- **Main result [S].** Only *quality* predicted explanation score in all three tasks (chi-squared: Drought 20.7, p < .001; Terrain 5.94, p = .015; Vegetation 10.1, p = .001). Quantity never predicted either outcome. Variation predicted outcomes only in the Drought task (p = .016). Quality predicted the observation question in Drought (46.4) and Vegetation (201), not Terrain (1.12, p = .29).
- **Rates computed from the paper's contingency tables [I].** "High quality" was defined as score ≥ 4, so for Drought and Vegetation it includes uncontrolled comparisons. All 1,515 students are in each table, so "low" includes students who never opened the page.

  | Task | High-quality setup | Observation correct, high vs low quality | Explanation ≥ 2, high vs low quality |
  |---|---|---|---|
  | Drought | 907/1515 = 59.9% | 74.0% vs 57.1% | 81.5% vs 71.4% |
  | Terrain | 146/1515 = 9.6% | 76.0% vs 71.5% | 52.1% vs 41.2% |
  | Vegetation | 991/1515 = 65.4% | 90.0% vs 58.8% | 61.9% vs 53.2% |

  Only about 1 student in 10 placed sparks at both the top and the bottom of a mountain, yet 72% answered the uphill/downhill question correctly and 42% wrote an explanation scoring ≥ 2 **[I]**.
- **Sequence patterns [S].** 14 distinct orderings of simulate / observe / explain. Two dominate: *Linear* (simulate → observation → explanation): 34.9% Drought, 56.9% Terrain, 53.8% Vegetation. *Return* (simulate → observation → simulate again → explanation): 31.8%, 19.1%, 22.7%. Together 67%, 76%, 77%. Returning was associated with higher explanation scores only in Drought (chi-squared 10.697, p = .001). 4.5–7.1% answered both questions without ever running the simulation.
- **Anecdotes [S].** One student ran the Terrain task 16 times with 13 different setups and still answered that fire moves faster downhill. Another ran once with default settings and scored 3.
- **Design implications stated by the authors [S].** Score simulation runs in real time and give feedback on experimental setup *before* the explanation question. Alert the teacher when students are not running controlled experiments. This avoids needing natural-language scoring. "Simulations do not need to be locked down to allow access only to the variable in question". The Vegetation task instructions did not tell students to hold other parameters constant.
- **Discrepancy noted [I].** The paper calls Drought, Terrain and Vegetation "the first three" tasks. In the public sequence a wind task sits between Drought and Terrain (see section 4). The paper does not explain the omission.

#### A2. Lord, Horwitz, Lee, Pallant & Lore (2024) — simulation experience and pre/post gains

Lord, T., Horwitz, P., Lee, H.-S., Pallant, A., & Lore, C. (2024). Using simulations to support students' conceptual development related to wildfire hazards and risks from an experiential learning perspective. *Journal of Science Education and Technology.* https://doi.org/10.1007/s10956-024-10126-8 (read-only share link: https://rdcu.be/dJipw)
Abstract: https://cadrek12.org/resources/using-simulations-support-students-conceptual-development-related-wildfire-hazards-and
Author summary: Lord, T. (2024, August 27). Blazing a trail toward wildfire education. https://concord.org/blog/blazing-a-trail-toward-wildfire-education/
**Abstract and author blog summary only. Full text not accessed.**

- **Design [S].** n = 1,009 students, 18 teachers, urban/rural/suburban schools, spring 2022. Data: simulation logs, pre/post assessment, demographic survey, teacher post-implementation survey. Mixed-effects generalized linear model controlling for gender, race, English language status, pre-test and module completion rate.
- **Result [S].** "students' simulation experience and teacher variation were the two most significant effects, followed by students' real-life wildfire experience." The blog calls the simulation-experience effect "extra large".
- **Simulation scoring [S, blog].** A rubric per task for all 10 simulation tasks, scoring "systematicity". Higher scores for varying only the target variable. Scoring was automated with a script per task and validated against hand-scored logs.
- **Teacher effect [S, blog].** Teacher certification did not matter. Strategies did: largest gains for students whose teachers "frequently facilitated classroom discussions and encouraged connections between the simulation and students' personal experiences".
- **Prior experience [S, blog].** Students with real-world wildfire experience scored higher on the post-test; students without it still gained significantly.
- **Not available from public sources.** Test items, score ranges, means, effect sizes, model coefficients, and the rubrics for the other seven tasks.

#### A3. Conrath, Farris & McDonald (2025) — uncertainty in one 7th-grade class using the module

Conrath, B., Farris, A. V., & McDonald, S. (2025). Leveraging uncertainty as a means of facilitating sensemaking within a digital wildfire curriculum. *Journal of Science Education and Technology, 34*, 550–564. https://doi.org/10.1007/s10956-024-10168-y
Abstract: https://cadrek12.org/resources/leveraging-uncertainty-means-facilitating-sensemaking-within-digital-wildfire-curriculum
**Abstract only.**

- **Design [S].** Discourse analysis of one 7th-grade class and teacher using Wildfire Risks and Impacts.
- **Three episodes of uncertainty [S].** (1) interpreting trends; (2) "working with simulations as a means of scientific investigation"; (3) "making meaning across disparate climate maps".
- **Finding [S].** Productive sensemaking depended on teacher work done "outside of the predetermined curriculum".
- **Design claim [S-verbatim].** Maximizing learning "demands attention beyond teachers' ad hoc adaptation, and rather, the intentional design of tools that support sensemaking about uncertainty as a dialogic process that is negotiated in response to students' ideas."
- **Mapping to module pages [I].** Episode 1 matches the acres-burned graph in Activity 1; episode 3 matches the temperature and drought maps in Activity 5 (section 4).

#### A4. Lore (2020) — design description of Wildfire Explorer

Lore, C. (2020). Exploring the spread of wildfires and interpreting their risks. *@Concord, 23*(3), 8–9. https://concord.org/newsletter/2020-winter/exploring-the-spread-of-wildfires-and-interpreting-their-risks/
**Full text read (via page summary).**

- **Model basis [S].** Spread is calculated with Rothermel's equation (wind speed and direction, topography, vegetation properties).
- **Five student-set variables [S].** Terrain (mountains, hills, plains), drought level, vegetation type, wind speed, wind direction.
- **Interaction [S].** Terrain Setup window; place one or more sparks; side-by-side zones for comparison, which the article calls essential for seeing each variable's effect.
- **Mitigation tools [S].** Fire lines and helitacks, with limited resources so students must choose which areas to protect.
- **Risk framing [S].** Risk combines how likely an event is with how much damage it would cause. Impact differs by people and place.
- **No student data reported.**

#### A5. GeoHazard project page, proposal and poster

- Project page: https://concord.org/our-work/research-projects/geohazard/ (2018–2022; NSF DRL-1812362; PIs Amy Pallant, Hee-Sun Lee, Scott McDonald, Elaine Larson, Carla McAuliffe; partners Penn State, National Geographic Society, TERC).
- Proposal: The Concord Consortium. *GeoHazard: Modeling Natural Hazards and Assessing Risks* (proposal narrative). https://concord.org/wp-content/uploads/publications/geohazard-proposal.pdf **Full text read.**
- Poster: *GeoHazard: Modeling Natural Hazards & Assessing Risks* (2021). https://cadrek12.org/sites/default/files/GeoHazard%20Poster.pdf **Full text read.**

- **Research questions [S-verbatim, poster].** "How do students use data visualizations to make sense of data and build and refine conceptual models about natural hazards?" / "How do students incorporate data from models and the real world when formulating scientific arguments? How do students use scientific uncertainty to assess risks based on their understanding of a natural hazard system? How do students quantify and explain risks to humans and compare different sources of risks?" / "Do GeoHazard curriculum modules help students make gains in risk-infused scientific argumentation practice and conceptual understanding underlying natural hazards?"
- **Seven curriculum design principles [S-verbatim, poster].**
  1. "Frame risk as uncertainty in likelihood of event and severity of consequence."
  2. "Develop learning goals that combine domain knowledge and practice."
  3. "Connect geohazard risks to climate change to develop a broader perspective."
  4. "Address knowledge about factors influencing geohazard progression as a way to support student understanding of risks."
  5. "Develop scientifically-informed explanations in evaluating actions taken to avoid, mitigate, or manage risks."
  6. "Use simulations to help students learn about each factor influencing the natural phenomenon and apply their understanding to real-world situations."
  7. "Make activities authentic to students' real-world experience."
- **Construct: risk-infused scientific argumentation [S, proposal].** Uncertainty = "the extent to which knowledge claims are constrained by evidence generated from a particular investigation context". Risk = "uncertainty that is measurable", tied to losses. Two uses of uncertainty: confidence in one's own knowledge, versus uncertainty inherent in inquiry (measurement error, incomplete models, instrument limits).
- **Planned model sequence [S, proposal].** Wildfire models were to present single variables first, then a complex model with multiple conditions and impact on structures.
- **A caution in the proposal [S].** "It is difficult to isolate one variable in Earth's systems, which makes experimentation with the controlled variable strategy less feasible". **[I]** The later log studies (A1, A2) nonetheless score controlled comparison as the top level.
- **Prior results [S, proposal].** High-Adventure Science modules improved argumentation by Cohen's d 0.35–0.54.
- **Hurricane pilot [S, poster].** n = 193; 29 items (13 multiple choice, 6 true/false, 10 open-ended scored 0–4, 60 points); Cronbach's alpha 0.78; pre/post effect size 0.97 SD; gains on 22 of 29 items.
- **Wildfire reach at poster time [S].** 1,312 students, 60 classes, 28 teachers.

#### A6. Related GeoHazard hazard papers (hurricane, flood)

**Lee, H.-S., Pallant, A., & Gweon, G.-H. (2025).** Enhancing natural hazard literacy through simulation-based scientific investigations: A case of hurricanes. *Journal of Hazard Literacy, 1*(1), e2. https://doi.org/10.63737/jhl.25.0012 (open access: http://ejhl.org/archive/view_article?doi=10.63737/jhl.25.0012) **Full text retrieved; key passages read.**

- **[S]** n = 199 pre/post, Cohen's d = 0.63; all demographic subgroups improved.
- **[S]** General linear model (n = 174): four significant predictors of post-test: pre-test, simulation engagement, school level, race × prior hurricane experience.
- **[S]** Simulation engagement = number of completed simulation tasks (0–8). It predicted post-test (small-to-medium effect); overall module completion did not.
- **[I]** Contrast with A1: in the hurricane study a count of *completed* tasks predicted learning; in the wildfire study a count of *runs* did not, and setup quality did. The two are not the same measure.

**Lee, H.-S., Pallant, A., Gweon, G.-H., Lord, T., & Lore, C. (2025).** Exploring students' engagement with inscription-based science practices from the perspective of epistemic (un)certainty. *International Journal of Science Education*, 1–23. https://doi.org/10.1080/09500693.2025.2488407. Abstract: https://cadrek12.org/resources/exploring-students-engagement-inscription-based-science-practices-perspective-epistemic. Author summary: https://concord.org/blog/students-navigate-scientific-uncertainty-in-hurricane-science/ **Abstract and blog only.**

- **[S]** n = 266, grades 6–13. Three tasks: cone-of-uncertainty maps, a simulation, graphs. Each: claim, certainty rating, explanation.
- **[S]** "students exhibited the highest levels of certainty when analysing graphs and the lowest when using a simulation".
- **[S]** Four dimensions of epistemic uncertainty: conceptual, material, epistemological, social. The blog adds a fifth category, psychological (own confidence, familiarity, personal experience).
- **[S]** Reasoning was mostly conceptual and epistemological. Significant positive relationships among claim, certainty level and extent of epistemic engagement.
- **[S-verbatim, blog definitions]** *Material uncertainty*: awareness of "what aspects of a hurricane system were and were not represented" in each inscription. *Epistemological uncertainty*: "whether their claims were supported by valid and reliable evidence".

**Pallant, A., Lee, H.-S., Lord, T., & Lore, C. (2024).** Framing geohazard learning as risk assessment using a computer simulation: A case of flooding. *Journal of Science Education and Technology.* https://doi.org/10.1007/s10956-024-10151-7 **Not accessed directly.**

- **[2nd]** Print citation reported as 34(3), 532–549 (2025); ERIC record EJ1471703.
- **[2nd]** n = 375 high school students in nine schools. A "Geohazard Risk Framework" with four elements: scientific factors, impacts, human influences, likelihood.
- **[2nd]** Most students identified at least one risk factor; students who explored the simulation more thoroughly connected risk factors to one another. Student snapshots of the simulation were analysed as evidence.

#### A7. Other GeoHazard items (short)

- Pallant, A., & Lord, T. (2022). Addressing socioscientific issues while studying natural hazards. *@Concord, 26*(1), 8–9. https://concord.org/newsletter/2022-spring/addressing-socioscientific-issues-while-studying-natural-hazards/ — **[S]** Each module opens by asking for lived experience with the hazard. Three guiding questions per module: environmental factors, effects on people, future risk under warming. Three years of piloting showed teachers need support with difficult concepts and emotions.
- Lord, T. (2022, September 16). Teaching risk and uncertainty in a changing world. https://concord.org/blog/teaching-risk-and-uncertainty-in-a-changing-world/ — see B5.
- Lord, T. (2021, September 8). Wildfire module now freely available. https://concord.org/blog/wildfire-module-now-freely-available/
- Pallant, A. (2020). Perspective: Transforming Earth science education with technology. *@Concord, 23*(3), 2–3. https://concord.org/newsletter/2020-winter/transforming-earth-science-education-with-technology/ (not read).
- The Concord Consortium (2021). Innovator interview: Chris Lore. *@Concord, 25*(2), 15. https://concord.org/newsletter/2021-fall/innovator-interview/ (not read).

---

### (b) Risk / uncertainty and scientific argumentation framework

#### B1. Lee, Liu, Pallant, Roohr, Pryputniewicz & Buck (2014) — the validated construct

Lee, H.-S., Liu, O. L., Pallant, A., Roohr, K. C., Pryputniewicz, S., & Buck, Z. E. (2014). Assessment of uncertainty-infused scientific argumentation. *Journal of Research in Science Teaching, 51*(5), 581–605. https://onlinelibrary.wiley.com/doi/10.1002/tea.21147/abstract
**Abstract-level only (via https://cadrek12.org/resources/assessment-uncertainty-infused-scientific-argumentation as reported by search).** The 2013 conference version (B2) was read in full.

- **[2nd]** Four elements: claim, justification, uncertainty qualifier, uncertainty rationale. Nine-task test, 473 students, nine high schools.
- **[2nd]** Claim, justification and uncertainty rationale form one scale; difficulty increases in that order.

#### B2. Lee, Pallant, Pryputniewicz & Liu (2013) — construct map and rubrics (public PDF)

Lee, H.-S., Pallant, A., Pryputniewicz, S., & Liu, O. L. (2013). *Measuring students' scientific argumentation associated with uncertain current science.* Paper presented at NARST. https://concord.org/wp-content/uploads/2016/12/pdf/lee-narst-2013.pdf
**Full text read.**

- **Six-level construct map [S].**
  - Level 1 Non-scientific.
  - Level 2 Scientific claim — "Students think scientific claims can be made without support of evidence."
  - Level 3 Coordination between claim and evidence — "Students recognize that adequate evidence is needed to support a claim."
  - Level 4 Reasoned coordination (claim + data + warrant) — "Students can use theory or established knowledge to coordinate claim and evidence."
  - Level 5 Modified, reasoned coordination (+ qualifier) — "Students recognize the uncertainty of claim given the strength of warrants."
  - Level 6 Conditional, modified, reasoned coordination (+ conditions of rebuttal) — "Students recognize conditions that the current claim may not be held by analyzing limitations related to measurements, current theory or model, and phenomena under investigation."
- **Justification rubric (0–4) [S].** 0 blank/off-task. 1 no knowledge/evidence (restated claim, non-normative idea, wrong or irrelevant data). 2 relevant knowledge/evidence (lists data, no link). 3 one warrant (knowledge + evidence). 4 two or more warrants.
- **Uncertainty-source rubric (0–3) [S].**
  - 0 No information: blank, "I do not know", off-task, restated the claim, restated the rating.
  - 1 Personal: did/did not understand the question; general knowledge or ability; lack of specific knowledge; difficulty with data; appeal to authority (teacher, textbook).
  - 2 Scientific – within investigation: refers to a specific piece of knowledge or data in the item.
  - 3 Scientific – beyond investigation: recognizes limits of the data, notes not all factors are considered, explains why the phenomenon is uncertain, or notes limits of current science and tools.
- **Certainty rating recode [S].** Responses 1–2 = uncertain (0), 3 = neutral (1), 4–5 = certain (2).
- **Response distribution, n = 837 [S].** 49.6% of claims scientific. About half of justifications had no relevant evidence or knowledge; 13.1% had one elaborated warrant; 2.3% had two or more. 40.1% of uncertainty rationales gave no information. 15.0% mentioned scientific uncertainty within the investigation; 2.7% went beyond it. More than two thirds of rationales that said anything cited personal reasons.
- **Calibration problem [S].** On one item most students could not make a correct claim yet were certain, "indicating that students attempted to find a direct answer from the graph shown."
- **Item difficulty order [S].** Easiest: certainty rating; then claim; then justification; hardest: conditions of rebuttal.

#### B3. Pallant & Lee (2015) — arguments from simulations

Pallant, A., & Lee, H.-S. (2015). Constructing scientific arguments using evidence from dynamic computational climate models. *Journal of Science Education and Technology, 24*(2–3), 378–395. https://doi.org/10.1007/s10956-014-9499-3. Public copy: https://concord.org/sites/default/files/pdf/constructing-scientific-arguments-using-evidence-from-dynamic-computational-climate-models.pdf
**Abstract read.**

- **[S]** N = 512; 1,294 arguments; three increasingly complex climate models; four-part item (claim, explanation, 5-point uncertainty rating, rationale).
- **[S]** A majority used the model as evidence.
- **[S]** Most used graph output "to confirm their claim rather than to explain simulated molecular processes".
- **[S]** Reliance on model results and certainty both fell as models became more complex.
- **[S]** "some students' misconceptions interfered with observing and interpreting model results or simulated processes".

#### B4. Lee (2020) — five-level uncertainty attribution taxonomy

Lee, H.-S. (2020). Making uncertainty accessible to science students. *@Concord, 23*(3), 14–15. https://concord.org/newsletter/2020-winter/making-uncertainty-accessible-to-science-students/
**Full text read.**

- **Taxonomy of how students attribute uncertainty [S].** (1) no information; (2) personal statements; (3) "Students use words like 'data,' 'reasoning,' or 'knowledge' without citing any specific details."; (4) "Students include scientific descriptions of the theoretical basis or empirical findings associated with the investigation."; (5) "Students elaborate theoretical, empirical, measurement-related, and analytical limitations associated with the investigation." Levels 1–2 are paraphrased here; 3–5 are verbatim.
- **Scale of evidence [S].** About 6,300 students, 132 teachers; argumentation gains of 0.35–0.54 SD without automated feedback.
- **With HASBot [S].** 18 teachers, 11 states; gains of 0.85 SD (climate module) and 1.52 SD (water module).
- **Four hazard-related uncertainty types [S].** Measurement, modeling, temporal, "transitional" (sensemaking and communication).

#### B5. Four uncertainty types used in the GeoHazard modules

Source: teacher guide "GeoHazard: Teaching Uncertainty and Risk" https://docs.google.com/document/d/1IIZ0lk_az4kwhdHLiOaeu0NgmAVJ01wSUmvjsrhQHoc/ and the 2022 blog https://concord.org/blog/teaching-risk-and-uncertainty-in-a-changing-world/ (same text). Both cite Rowe, W. D. (1994). Understanding uncertainty. *Risk Analysis, 14*(5), 743–750.
**Full text read.**

- **Definitions [S-verbatim].**
  - Hazard: "anything that has the potential to cause harm".
  - Risk: "the likelihood of loss, damage, or impact from that hazard".
  - Uncertainty "is caused by unpredictability in behavior" — for wildfire, fire behavior (path, intensity, rate) and human behavior (mitigating, evacuating, containing).
- **Four types [S-verbatim].**
  1. "Temporal uncertainty is uncertainty in identifying patterns in the past using data from the past as well as uncertainty in making predictions or forecasts about the future."
  2. "Structural uncertainty is uncertainty in complexity when models are used to describe and explain a natural phenomenon."
  3. "Metrical uncertainty is uncertainty in measurement. It arises during data collection and analysis."
  4. "Translational uncertainty is uncertainty in explaining and communicating uncertain results with people who take different perspectives and stakes in the community."
- **Stated goal [S-verbatim].** "to move students from explanations of personal uncertainty ('I just know it's going to happen!') toward explanations of uncertainty that exhibit scientific reasoning."
- **Task format [S].** Claim → explanation → certainty rating. Then either "explain your uncertainty" or "think of ways to improve their certainty".
- **Expected difficulties [S].** Students doubt whether past trends continue. Simulations "cannot include every possible variable". Interpretation of climate-change causes may follow political leaning; without attributing change to human activity "it is difficult for students to see any hope of remediating risk."
- **Risk as two factors [S, blog].** "students must consider both the likelihood of the hazard occurring and the severity of the impacts".

#### B6. Related (not read)

- Buck, Z., Lee, H.-S., & Flores, J. (2014). I'm sure there may be a planet: Student articulation of uncertainty in argumentation tasks. *International Journal of Science Education, 36*, 2391–2420. (Listed at https://concord.org/our-work/research-projects/high-adventure-science/, which prints the issue as "(4)"; issue number not verified.)
- Lee, H.-S., Pallant, A., Lord, T., & Liu, O. L. (2017). Articulating uncertainty attribution as part of critical epistemic practice of scientific argumentation. *CSCL 2017 Proceedings, Vol. 2*, 135–142.
- Pallant, A., Lee, H.-S., & Pryputniewicz, S. (2019). How to support secondary school students' consideration of uncertainty in scientific argument writing. *Journal of Geoscience Education.* https://www.tandfonline.com/doi/full/10.1080/10899995.2019.1622403
- Pallant, A., & Lee, H.-S. (2011). *Characterizing uncertainty associated with middle school students' scientific arguments.* NARST. https://concord.org/wp-content/uploads/2016/12/projects/has/uncertainty-narst-2011.pdf (downloaded, not analysed).

---

### (c) Automated feedback on arguments (HASBot) and measured effects

#### C1. Pallant, Pryputniewicz, Lord & Lee (2016) — the public rubric document

Pallant, A., Pryputniewicz, S., Lord, T., & Lee, H.-S. (2016). *Uncertainty-infused scientific argumentation rubrics* (version 1.0). The Concord Consortium. http://has.concord.org/argumentation-rubrics.pdf (76 pages)
**Retrieved; first pages read.** Contains task-by-task explanation and uncertainty-attribution rubrics with human intercoder kappa for the climate and water modules (for example .93–.94 explanation, .85 uncertainty attribution on the first two climate tasks). This is the primary public source for full rubric text.

#### C2. Olivera-Aguilar, Lee, Pallant, Belur, Mulholland & Liu (2022) — contextualized vs generic feedback (open access)

Olivera-Aguilar, M., Lee, H.-S., Pallant, A., Belur, V., Mulholland, M., & Liu, O. L. (2022). *Comparing the effect of contextualized versus generic automated feedback on students' scientific argumentation* (Research Report RR-22-03). ETS. https://doi.org/10.1002/ets2.12344. Open copy: https://files.eric.ed.gov/fulltext/EJ1366758.pdf
**Full text read.**

- **Explanation rubric, 0–6 [S-verbatim].**
  - 0 "Blank, off-task, 'I don't know'"
  - 1 "Incorrect data and/or reasoning; nominal use of 'data' or 'knowledge'"
  - 2 "Restatement of the claim without the involvement of data or reasoning"
  - 3 "Scientifically valid and partially elaborated data or reasoning"
  - 4 "Scientifically valid and fully elaborated data"
  - 5 "Scientifically valid and fully elaborated reasoning"
  - 6 "Scientifically valid and fully elaborated data with reasoning"
- **Uncertainty attribution rubric, 0–4 [S-verbatim].**
  - 0 "Blank, off-task, 'I don't know'"
  - 1 "Personal knowledge or experience"
  - 2 "Nominal use of data sources, such as 'model' and 'data table'"
  - 3 "Description of data patterns or causal mechanisms related to the investigation"
  - 4 "Description of scientific uncertainty that poses limitations associated with the investigation that undermine the claim or explanation"
- **Feedback statements, explanation, by score [S-verbatim, generic condition].**
  - 0 "You have not explained your claim yet. Can you include scientific evidence and reasoning that explain your claim?"
  - 1 "Your claim, evidence, or reasoning was either inconsistent with scientific views or was unclear. Can you modify or elaborate your explanation?"
  - 2 "You made a claim without an explanation. Can you include scientific evidence and reasoning that support your claim?"
  - 3 "You identified some climate-related factors associated with temperature. Can you include evidence and reasoning that explain the associations?"
  - 4 "You included evidence for your claim. Can you elaborate how or why the evidence supports your claim?"
  - 5 "You included scientific reasoning that explained your claim. Can you add evidence to support your reasoning?"
  - 6 "You included evidence and reasoning to support your claim. Great job!"
- **Contextualized examples [S-verbatim].** Score 1: "Are you sure? Run the model again, for a longer period of time, and observe both the CO2 and temperature graphs. Follow an energy packet…". Score 4: "You used evidence from the model and graphs. How does CO2 interact with the solar and infrared energy packets, and how does this affect the temperature?"
- **Feedback statements, uncertainty attribution [S-verbatim, generic].**
  - 0 "You have not explained your certainty rating. Have you compared the strengths and weaknesses of the evidence that you used to support your claim?"
  - 1 "Your personal beliefs, experiences, and attitudes can influence your certainty rating. How do the strengths and weaknesses of the scientific evidence affect your certainty rating?"
  - 2 "You mentioned that either the data or the model affected your certainty rating. Can you be more specific about how the data or model influenced your rating?"
  - 3 "You mentioned specific evidence and knowledge that influenced your certainty rating. Have you also considered the strengths and limitations of the data and models related to this question?"
  - 4 "You recognized strengths and limitations of knowledge and evidence related to the current investigation. Excellent!"
- **Pattern in the statements [I].** Every statement is two parts: a diagnosis of what the response contains, then one question pointing at the next rubric level. Contextualized versions replace the generic noun ("evidence") with a named action in the simulation ("Run the model again… observe both graphs").
- **Scoring engine [S].** c-rater-ML (support vector regression), trained on 1,010–1,444 human-scored responses per task. Human–human QWK .88 (explanation), .85 (uncertainty). Human–machine QWK .83 and .84.
- **Design [S].** 365 students; classes randomly assigned: 138 generic (9 classes), 227 contextualized (11 classes). Unlimited resubmission.
- **Gains from first to final submission [S].** Explanation 3.56 → 3.86 (d = .68). Uncertainty attribution 2.10 → 2.45 (d = .94).
- **Predictors [S].** Initial score and number of revisions dominate (86% of variance in final explanation score; 72% for uncertainty attribution). Feedback condition adds about 1%.
- **Interactions [S].** Contextualized feedback helped explanation scores more for students who revised more (B = 0.11). For uncertainty attribution, contextualized feedback helped only students with above-average initial scores (B = 0.24). Girls outscored boys under contextualized feedback only.
- **Authors' interpretation [S].** Students with no prior exposure to scientific uncertainty may not be able to use specific feedback about it.

#### C3. Lee, Pallant, Pryputniewicz, Lord, Mulholland & Liu (2019) — HASBot main study

Lee, H.-S., Pallant, A., Pryputniewicz, S., Lord, T., Mulholland, M., & Liu, O. L. (2019). Automated text scoring and real-time adjustable feedback: Supporting revision of scientific arguments involving uncertainty. *Science Education, 103*(3), 590–622. https://doi.org/10.1002/sce.21504
Abstract: https://cadrek12.org/resources/automated-text-scoring-and-real-time-adjustable-feedback-supporting-revision-scientific
Results also on the project poster: Liu, O. L., Pallant, A., Lee, H.-S., et al. (2018). *Enhancing scientific argumentation with automated feedback in the context of two Earth science curriculum units.* https://cadrek12.org/sites/default/files/Thurs_Liu_ScientificArgumentation.pdf
**Abstract read; poster read in full. Journal full text not accessed.**

- **Design [S].** 343 middle and high school students, 9 teachers, 7 states, water module with contextualized feedback, 2016–2017. Mixed methods including video of 14 student groups.
- **Pre/post by element [S, poster].**

  | Element | Pre mean (SD) | Post mean (SD) | Cohen's d |
  |---|---|---|---|
  | Claim | 1.78 (0.73) | 2.13 (0.70) | 0.49 |
  | Explanation | 5.29 (1.55) | 6.73 (1.77) | 0.87 |
  | Uncertainty rating | 7.39 (2.36) | 9.79 (2.09) | 1.08 |
  | Uncertainty attribution | 4.31 (2.17) | 7.35 (2.18) | 1.39 |
  | Total | 18.79 (4.47) | 26.01 (4.76) | 1.52 |

- **Regression on post-test [S, poster].** Pre-test B = 0.42 (p < .001); full completion of argumentation tasks B = 2.12 (p < .05); number of revisions after HASBot feedback B = 0.26 (p < .05). Gender, English as second language and prior computer use were not significant.
- **Affordances from video [S, poster].** HASBot helped students "determine what information to include and how to revise", "be motivated to revise with feedback from a friendly, non-judgmental robot", "frame how to talk about uncertainty as part of argumentation", "engage more deeply with the content and the data".
- **Limitations from video [S-verbatim, poster].** "false positive machine scores hindered students' revision efforts"; "some students had difficulty interpreting the feedback statements"; "repetitive feedback statements irritated some students when their revisions did not yield different score".
- **Student survey, 363 students, climate module [S, poster].** 3 of 5 said the amount of feedback was right. Nearly half said it made clear how to revise. 50% wanted more such activities; 16% did not. Reasons against: unhelpful/doesn't fit 31%, unspecific/unclear 25%, disliked 20%, prefers teacher 16%, too tedious 13%.
- **Time on task [S, poster].** Time writing initial arguments rose across the module; time on revisions fell.
- **Generic vs contextualized, earlier comparison on poster [S].** 168 generic, 230 contextualized. No difference in completion, revision rate, time or score change. Generic students made more revisions (M = 2.20 vs 1.77, p < .01): "More revisions under the generic HASbot feedback condition achieved similar score changes with fewer revisions under the contextualized feedback condition."

#### C4. Lee, Gweon, Lord, Paessel, Pallant & Pryputniewicz (2021) — argument feedback plus simulation feedback

Lee, H.-S., Gweon, G.-H., Lord, T., Paessel, N., Pallant, A., & Pryputniewicz, S. (2021). Machine learning-enabled automated feedback: Supporting students' revision of scientific arguments based on data drawn from simulation. *Journal of Science Education and Technology, 30*, 168–192. https://doi.org/10.1007/s10956-020-09889-7 (share link https://rdcu.be/cc4SP)
Abstract: https://cadrek12.org/resources/machine-learning-enabled-automated-feedback-supporting-students-revision-scientific
**Abstract only.**

- **Design [S].** Three groundwater simulation tasks (Trap, Aquifer, Supply). Two cohorts: argument-only feedback (n = 164) vs argument + simulation feedback (n = 179).
- **Revision [S].** 49% revised their arguments in both conditions; revised arguments scored higher in both (p < .001).
- **Re-running the simulation [S].** 36% of argument+simulation students reran the simulation after feedback vs 5% of argument-only students (p < .001).
- **Simulation score change [S].** For students who reran with simulation feedback, simulation scores rose on Trap (p < .001) and Aquifer (p < .01). Argument-only students who reran improved only on Trap.
- **Link to argument quality [S].** On Trap and Aquifer, students who raised their simulation score were more likely to raise their argument score than those who did not or who did not revisit. Not so for Supply.
- **How simulation feedback was generated [S, from A1's description of this paper and the 2018 poster].** Log files parsed in real time; a decision tree related combinations of settings and actions to argument quality; feedback "directs students to specific features in the model that they should explore or to actions necessary to generate meaningful data."
- **Not available publicly.** The simulation scoring rules and the simulation feedback messages.

#### C5. Zhu, Liu & Lee (2020) — revision behaviour

Zhu, M., Liu, O. L., & Lee, H.-S. (2020). The effect of automated feedback on revision behavior and learning gains in formative assessment of scientific argument writing. *Computers & Education, 143*. (The abstract page gives the year as 2019; the volume is dated January 2020.) Abstract: https://cadrek12.org/resources/effect-automated-feedback-revision-behavior-and-learning-gains-formative-assessment
**Abstract only.**

- **[S]** "(1) students with higher initial scores on average were more likely to revise after the automated feedback, (2) revisions were positively related to score increases, and (3) contextualized feedback was more effective in assisting learning."

#### C6. Zhu, Lee, Wang, Liu, Belur & Pallant (2017); Mao et al. (2018)

- Zhu, M., Lee, H.-S., Wang, T., Liu, O. L., Belur, V., & Pallant, A. (2017). Investigating the impact of automated feedback on students' scientific argumentation. *International Journal of Science Education, 39*(12), 1648–1668. ETS record: https://www.ets.org/research/policy_research_reports/publications/article/2017/jyum.html **Citation only; abstract not retrieved.**
- Mao, L., Liu, O. L., Roohr, K., Belur, V., Mulholland, M., Lee, H.-S., & Pallant, A. (2018). Validation of automated scoring for formative assessment of students' scientific argumentation in climate change. *Educational Assessment, 23*(2), 121–138. **Citation only** (from the 2018 poster).

#### C7. @Concord accounts of HASBot design

- Lord, T., & Pallant, A. (2016). Can a robot help students write better scientific arguments? *@Concord, 20*(1), 8–9. https://concord.org/publications/newsletter/2016-spring/robot-help-students-write-better-scientific-arguments **Full text read.**
- Pryputniewicz, S., & Pallant, A. (2019). Automated scoring helps student's arguments. *@Concord, 23*(1), 10–11. https://concord.org/newsletter/2019-spring/automated-scoring-helps-student-argumentation/ **Full text read.**

- **Early five-level explanation rubric and feedback (2016) [S-verbatim].**

  | Score | Meaning | General feedback |
  |---|---|---|
  | 1 | Off-task or non-scientific answer | "You haven't explained your claim. Look again at the pictures/models." |
  | 2 | Student repeated claim | "You made a claim without an explanation." |
  | 3 | Student made associations | "Your explanation needs more details." |
  | 4 | Student used data or reasoning | "You used evidence from the pictures/model or explained why this phenomenon happens." |
  | 5 | Student used data and reasoning | "You used evidence and reasoning." |

- **Mechanics [S].** All four parts must be answered before submission. Score shown on a "rainbow bar"; bold diagnostic statement; plain-text suggestion. Response within about four seconds. Each question also carries a static hint. Students may edit and resubmit.
- **Scoring accuracy [S, 2016].** Human–human kappa 0.82–0.95. Human–machine 0.70–0.89. In half the items machine agreement was more than 0.10 below human agreement. Hypothesised cause: few training responses at the top of the rubric.
- **Why the rubric was restructured [S, 2019].** "we then developed a new rubric structure that would allow us to provide specific types of feedback."
- **Student reaction [S, 2016].** "robots are non-judgmental". Several students "wanted more specific feedback with details on their mistakes and explicit hints", which led to contextualized feedback.
- **Teacher in the loop [S, 2019].** Dashboard with the same colour codes; shows whether a student is improving or "stuck on a particular score". "Even a trained robot is no substitute for a classroom teacher."
- **Worked example [S, 2019].** A student goes from restating the claim, to citing a correlation, to citing specific model data across three submissions, and still lacks mechanism — so does not reach the top score.

---

### (d) Simulation log analytics / student experimentation patterns

Primary items are A1, A2 (wildfire) and C4 (groundwater). Additional work cited inside A1 as the basis for its approach, **not read here** (citations as given in A1's text):

- Pallant et al. (2023): students' saved snapshots of a plate tectonics simulation; students whose snapshot showed the simulation configured to produce the needed evidence wrote explanations with "a significantly higher level of reasoning". **[S, as described in A1]**
- Horwitz et al. (2023): log-based assessment of student learning. **[S, cited in A1; not located]**
- Buckley et al. (2006): students who ran a genetics simulation systematically (one variable at a time) gained more than those who ran it repeatedly without changing variables. **[S, as described in A1]**
- Gobert et al. (2012, 2013): single-variable experimenters gained more. **[S, as described in A1]**
- McElhaney & Linn (2011): number of runs and variation in runs did not predict performance. **[S, as described in A1]**
- Pei, B., Xing, W., & Lee, H.-S. (2019). Analyzing student-augmented visual artifacts through digital image processing in the context of scientific argumentation. *British Journal of Educational Technology.* https://doi.org/10.1111/bjet.12741 (listed on the High-Adventure Science page; not read).

Logging facts for Wildfire Explorer **[S]**: every button click, setting change and spark placement (with elevation) is timestamped (A1). The simulation's public README states that a `LOGGED-EVENTS.md` file in the repository documents all logged events, parameters and trigger conditions: https://github.com/concord-consortium/wildfire-model (README read via raw file; `LOGGED-EVENTS.md` not fetched).

---

### (e) Teacher-facing module materials

All retrieved and read in full unless noted.

| Item | URL |
|---|---|
| Module resource page, "Wildfire Risks & Impacts" | https://learn.concord.org/geo-wildfire |
| Public module sequence (JSON, includes all prompts and Teacher Edition tips) | https://authoring.concord.org/api/v1/sequences/623.json |
| Teacher Edition (interactive) | https://activity-player.concord.org/?sequence=https%3A%2F%2Fauthoring.concord.org%2Fapi%2Fv1%2Fsequences%2F623.json&mode=teacher-edition |
| Introduction to the Wildfire Module | https://docs.google.com/document/d/1lYS3a9YuB2T82cVx1HEgYp-4JfwNw_Od__VMiLLEdbk/ |
| Standards Alignment (NGSS, NSES, AAAS) | https://docs.google.com/document/d/14nczp9v44SVN5adWeFqyOU6vEI_NsL6murH2g7yZ11s/ |
| Synthesizing Student Ideas with a Summary Table | https://docs.google.com/document/d/18L6beaYeOa9kaX7xMuvsjFnXpi-106S_qUy7kfqafU8/ |
| Teaching Uncertainty and Risk | https://docs.google.com/document/d/1IIZ0lk_az4kwhdHLiOaeu0NgmAVJ01wSUmvjsrhQHoc/ |
| Resources & Strategies for Teaching Natural Hazards & Climate Change | https://docs.google.com/document/d/18LzIn9btydN4wFYE5DTJmmwLfddJy9yJXyPZx3I4ztU/ |
| Addressing Socioscientific Issues (downloaded, not analysed) | https://docs.google.com/document/d/1tfQwtEKcYSlyCGl50DG_E7h1TmNjDqAiLmQWVUte8O4/ |
| Class Dashboard Guide (downloaded, not analysed) | https://docs.google.com/document/d/1SMEhpT04t5xX6h1VxUQTxIyt0JnMUTIpT8ivM_0YTOo/ |
| Wildfire Explorer simulation | https://wildfire.concord.org |
| Third-party catalogue entry | https://climate.gov/teaching/resources/wildfire-risk-and-impact-36497 (not read) |

What matters for an engine design:

- **Teacher Edition tip structure [S, sequence JSON].** 142 per-question tip records with fields `correctExplanation`, `distractorsExplanation`, `exemplar`, `teacherTip`, plus 32 page-level "window shade" notes. Exemplar answers exist for many open responses and some snapshot questions. These are a public source of expected answers per prompt.
- **Explicit experimentation instruction to teachers [S-verbatim].** "To investigate the effect that a certain variable has on fire spread, they should only change one variable at a time." And: "Students should keep other variables constant in the experiment."
- **CER structure [S].** "The first three questions focus on the scientific factors… the multiple choice question serves as the claim… the snapshot shows the evidence… The third question asks students to explain their reasoning. The final questions serve to prompt students to consider scientific uncertainty."
- **Vocabulary the module fixes [S-verbatim].** "A hazard is anything that has the potential to harm people or the environment." "An impact is an outcome of a hazard." "Risk is the likelihood of a hazard to cause a specific impact." Also: "Risk is not considered or estimated if there is a definite impact/damage/outcome."
- **Recommended teacher moves [S].** Talk moves ("Can you say more?", "What do you mean when you say ___?", "Who agrees/disagrees…?", "Does anyone have another idea?"). A public list of student ideas to revisit. A class Summary Table with three columns: what we observed / what is causing it / how it helps us understand wildfire hazards. A "Gotta Have List" at the end. Students work in pairs or small groups.
- **Stance on giving answers [S-verbatim].** "You will need to help facilitate this without jumping the gun and providing students with the answers."
- **Dashboard use [S].** Real-time view of each student's last answered question to spot rushing; auto-scored multiple choice to trigger a class discussion.

---

## 3. Consolidated lists

### 3.1 Stated learning goals for the wildfire module

From the module description, Introduction guide, Summary Table guide and Teacher Edition notes (all **[S]**; URLs in section (e)):

1. Answer the framing question: "How will wildfire risks and impacts change over the next 100 years?"
2. Explain how each factor affects wildfire spread: moisture content/drought level, wind speed, wind direction, topography/slope, vegetation type.
3. Use the fire triangle (heat, oxygen, fuel) to explain spread and mitigation.
4. Distinguish rate of spread from intensity; read rate of spread as the slope of the acres-burned line.
5. Explain how a century of fire suppression increased fuel and intensity; consider prescribed burns.
6. Distinguish hazard, impact and risk, and use the terms consistently.
7. Estimate which communities are at most risk under given conditions, and explain why forecasts are uncertain.
8. Evaluate mitigation (fire lines, helitacks, defensible space) and the conditions under which it fails.
9. Relate climate change (temperature, drought) to projected wildfire frequency, intensity and risk; consider forest succession and urban expansion.
10. Recognize that different groups of people face different risk and impact.
11. Include uncertainty when making predictions; attribute uncertainty to scientific rather than personal sources.
12. Recognize limitations of models.

Four sub-questions listed in the Summary Table guide **[S-verbatim]**: "What factors impact wildfire formation, spread, and frequency?" / "How do the differences in climate and terrain change the risk of and therefore the actions of people in response to wildfires?" / "In what ways do wildfires impact humans?" / "How can wildfire prediction be used to help people prepare for and mitigate wildfires?"

Module-level concept statements in the Teacher Edition **[S-verbatim]**: "Wildfires become natural hazards when they bring fire and smoke to regions where people live or have various economic, ecological, or societal interests." / "Wildfires cause damages and losses (negative impacts) to humans and the environment." / "Assessing risk involves uncertainty." / "Human actions can increase or decrease short-term and long-term wildfire risks."

### 3.2 Documented student difficulties and misconceptions

**About wildfire (Teacher Edition and Summary Table guide) [S]:**

- "Some students may think that fires burn all vegetation in their path."
- "Students may think that a fire travels faster downhill because they may be thinking about balls rolling uphill versus downhill." (A1 is consistent with this: 425 of 1,515 students, 28%, were scored incorrect on the uphill/downhill question; that count includes non-responders **[I, from A1 table]**.)
- "it is not uncommon for students to think wildfires spread consistently regardless of the terrain slope."
- "Many students may think that rain can completely stop a wildfire."
- Students attribute the summer/fall fire season to natural conditions only; the Teacher Edition says the main reason is human ignition.
- Trend reading: students struggle to call a trend "increasing" when individual years go down.
- Graph reading: students confuse rate of spread with burned area or with total acres; the correct reading is the slope of the line.
- Map comparison: the temperature map and the wildfire-risk map do not align perfectly; students get stuck on mismatches.
- Practical: students cannot get fire to spread in the forest zone unless drought and wind are raised.

**About hazard, risk and uncertainty [S]:**

- Students give personal reasons for uncertainty ("I just know it's going to happen!"). In B2, over two thirds of rationales that said anything were personal, and 40.1% said nothing.
- Only 15.0% of rationales cited scientific uncertainty within the investigation and 2.7% beyond it (B2).
- Uncertainty rationale is the hardest element of an argument; the certainty rating is the easiest (B1, B2).
- Students can be certain while wrong, reading "a direct answer from the graph" (B2).
- Students treat simulation output as confirmation of a claim rather than as a process to explain (B3).
- Prior misconceptions interfere with observing what the simulation shows (B3).
- Students are least certain when the evidence is a simulation and most certain with graphs (A6, hurricane).
- Students may doubt that past trends continue (B5).
- Students with no prior exposure to scientific uncertainty benefit less from specific feedback about it (C2).

**About explanations [S]:**

- About half of justifications contain no relevant evidence or knowledge; 13.1% contain a warrant (B2).
- Typical low-level response: restating the claim (rubric level 2 in C2; level 2 in C7).
- In A1, 875 of 1,515 students (58%) scored below 2 on the Terrain explanation (irrelevant, non-normative or missing) **[I, from table; includes students who never opened the page]**.

### 3.3 Documented experimentation patterns in the simulations

All from A1 unless noted.

- **Controlled comparison is not the default.** High-quality setup: 60% Drought, 65% Vegetation, 10% Terrain **[I, from tables]**.
- **Named setup failures (the rubric levels) [S].** Never ran. Ran with a spark in only one zone. Sparks in both zones but zones identical on the target variable. Target variable varied but another variable also varied. For Terrain: fewer than two sparks in the mountain zone; two sparks but not one at top and one at bottom.
- **Run count is not quality [S].** Means of 2.4–5.5 runs per task; maxima above 60. Number of runs never predicted outcomes.
- **Exploration declines [S].** Mean runs fell from 5.47 to 3.13 to 2.43 across the three tasks.
- **Answering without running [S].** 4.5–7.1% answered both questions with no run; about 1% answered only the observation question.
- **Stopping after the observation question [S].** 11.1% in Drought (simulate → observation, no explanation), about 1% in later tasks.
- **Return pattern [S].** 19–32% reran the simulation between the observation and explanation questions. Helpful only in the first task.
- **Explaining before observing [S].** 2–3% wrote the explanation before answering the observation question.
- **Free exploration is not harmful [S].** Access to non-target variables "did not deter from student learning".
- **Feedback changes behaviour (groundwater, C4) [S].** Simulation feedback raised the rerun rate from 5% to 36%.
- **Teacher-reported pattern [S, Resources & Strategies guide].** "Some students will rush through the activities".

### 3.4 Documented design principles for feedback

Stated by sources **[S]**:

1. Score against a rubric whose levels were built so that each level can receive a different, specific message (C7, 2019).
2. Each message has a diagnostic statement and a suggestion for improvement (C7, 2019).
3. Feedback complements static hints already on each question (C7, 2019).
4. Feedback is immediate (about four seconds) and revision is unlimited (C2, C7).
5. Feedback should push students back to the simulation and data, not only to rewrite (C7, 2016: "encourages additional experiments with the models, a closer look at the data").
6. Contextualized feedback (naming the model features to look at) is at least as effective as generic feedback and needs fewer revisions (C3 poster, C2, C5).
7. Uncertainty gets its own feedback track, separate from explanation (C2).
8. Keep the teacher in the loop with a dashboard using the same score display; flag students stuck at one score (C7, 2019).
9. Avoid repeating the same statement when a revision does not change the score; it irritates students (C3).
10. Machine false positives block revision; accuracy at the top of the rubric matters (C3; C7, 2016).
11. Give feedback on experimental setup before the explanation is written (A1).
12. Alert the teacher when students are not running controlled experiments (A1).
13. Do not lock the simulation down to the target variable (A1).
14. Tools should support sensemaking about uncertainty "as a dialogic process that is negotiated in response to students' ideas" (A3).
15. Do not hand students the answer (Introduction guide).

Inferences for an engine **[I]**:

- The two validated ladders map directly to feedback states: explanation (claim only → association → data *or* mechanism → data *and* mechanism) and uncertainty attribution (none → personal → names the source → cites patterns → names limitations).
- The wildfire simulation-quality rubric levels in A1 are already phrased as detectable setup states. Each can carry its own message in the same diagnose-then-ask form used by HASBot.
- A1's "high" band lumps uncontrolled and controlled comparisons. An engine that wants to teach control of variables should treat levels 4 and 5 separately.
- The Terrain result (10% correct setup, 72% correct observation) suggests that some target phenomena are visible without the intended setup. Setup feedback is most useful where the phenomenon cannot be seen without it (Vegetation: 90% vs 59% correct observation).
- Feedback effects were measured within a task (first to final submission) and on argument post-tests. No public source reports an effect of automated feedback on the wildfire module itself. The original wildfire module has no automated feedback on open responses (see section 4).

---

## 4. Publicly described structure of the original wildfire module

**Provenance and caveat.** The structure below is from the public sequence JSON at https://authoring.concord.org/api/v1/sequences/623.json as served on 2026-11-20, cross-checked against the Introduction guide. Activity names and goals match the guide. **[I]** The JSON could have been edited after the 2021 public release and the 2022 field test; this file cannot confirm it is byte-identical to the version studied in A1 and A2. The simulation's README mentions a branch named `hazbot-content-updates`, so later variants exist.

**Format [S].** Five activities, about five class periods (module page tag: "Unit 1 Week"; proposal: 5–7 periods). Grades 5–12 per the resource page; "middle and high school" per the guide. Pre-test and post-test with their own Teacher Editions and dashboards. A beta version had a sixth "Student Feedback" activity. Each activity ends with a Summary Page.

**Framing question [S].** "How will wildfire risks and impacts change over the next 100 years?"

**Question types present [S, JSON].** Multiple choice (auto-scored, some multi-select), open response, image question (snapshot of the simulation with drawing), certainty rating (four options: Very certain / Somewhat certain / Somewhat uncertain / Very uncertain), embedded videos and animations. **[I]** No automated scoring or feedback on open responses appears in the sequence. The certainty scale is four-point here, not the five-point scale of the High-Adventure Science tasks.

### Standards [S, Standards Alignment document]

- **Science and Engineering Practices:** Developing and Using Models; Engaging in Argument from Evidence; Analyzing and Interpreting Data.
- **Crosscutting Concepts:** Patterns; Systems and System Models.
- **Disciplinary Core Ideas:** ESS2.D Weather and Climate (tagged MS-ESS2-1 and HS.ESS2.D); ESS3.B Natural Hazards (tagged MS-ESS3-1 and HS-ESS3-3).
- **Performance expectation text quoted:** "Analyze geoscience data and the results from global climate models to make an evidence-based forecast of the current rate of global or regional climate change and associated future impacts to Earth systems. (HS-ESS3-5)".
- **[I]** The document lists codes in parentheses after DCI statements rather than a separate list of performance expectations. The codes that appear are MS-ESS2-1, MS-ESS3-1, HS-ESS3-3, HS-ESS3-5. The code "MS-ESS2-1" next to a weather-and-climate statement looks like a labelling slip in the source; it is reproduced as written.
- Also aligned to NSES (8FSPSP3.1, 8FSPSP4.1, 8FSPSP4.3, 12FSPSP5.3, 12FSPSP5.4) and AAAS Benchmarks (1B/M1b, 4C/M2a, 1B/H1, 5D/H2).
- The @Concord 2022 article additionally cites ESS3.B and ESS3.D.

### Activity 1 — Feelin' Hot, Hot, Hot!

**Goal [S].** Investigate the phenomenon of wildfires in the western US using real data on frequency and acres burned; begin to consider what makes wildfires hazardous.

**Simulation use:** none.

| Page | Driving question / content | Notable prompts |
|---|---|---|
| Introduction | Demographic questions | Grade, gender, race/ethnicity, first language, self-rating in science |
| Wildfires around the world | Video; framing question introduced | Impacts on a town; "Describe you or your family's experience with wildfires, if any." |
| Wildfires are natural | Tree-ring fire scars; fire-adapted species | Effects of fire on a forest (multi-select) |
| Wildfire History in the United States | Great Fire of 1910; origin of fire suppression | "How do you think forests change when wildfires are put out quickly for many years?" |
| Are wildfires burning more now than in the past? | Acres burned 1915–2015 graph | Claim (trend) → explain from graph → certainty rating → explain certainty. First certainty item in the module |
| Are wildfires staying wild? | 85% of wildfires started by people; LA County map | Are some groups more at risk? Explain |
| What happens when wildfires come too close? | Freeway fire video | Three impacts; can distant people be affected; "What questions do you have about wildfires?" |

### Activity 2 — Earth, Wind, and Wildfire

**Goal [S].** Investigate the roles of drought level, wind speed and direction, and terrain on speed and extent of spread, using Wildfire Explorer. Introduces the fire triangle.

| Page | Simulation configuration (URL parameters) | Task and prompts |
|---|---|---|
| Fire season | none | Why more fires in late summer/fall; Camp Fire animation and wind |
| The Fire Triangle | none (video) | Three factors; sources of heat |
| Not all wildfires behave the same | `preset=plainsTwoZone`; fire line, helitack, severe drought, burn index and forest-with-suppression all off | **Drought task.** Which information shows rate of spread (answer: slope of acres-burned line); which drought level spreads fastest (answer: medium, the highest available); snapshot with graph after at least one day, circle fastest zone; explain using moisture level |
| Everyone knows it's windy | `preset=plainsTwoZone`, same restrictions | **Wind task.** Effect of wind speed; effect of wind direction; explain each; "Which factor are you most uncertain about?" (drought / wind speed / wind direction / none) and why |
| The lay of the land | `preset=shrubThreeZone` (mountains, foothills, plains; vegetation fixed to shrub) | **Terrain task.** One spark per zone, rank zones by speed (answer: mountains, foothills, plains). Then one spark at the top of one mountain and one at the bottom of another; which is faster (answer: uphill); snapshot; explain; which effect are you more uncertain about, and why |
| Slope style | none (matchstick video) | Which setup spread fastest; how heat explains plains vs mountains |
| Putting it all together | none (Camp Fire animation with conditions listed) | Explain why the Camp Fire was so severe using drought, wind and terrain |

### Activity 3 — Growth of a Wildfire

**Goal [S].** How wildfire behaves with different vegetation; how fire suppression left fuel; short-term actions and their consequences.

| Page | Simulation configuration | Task and prompts |
|---|---|---|
| Bigger Fires | none (graph 1991–2020: number of fires vs acres burned) | Trend in number (answer: slight decrease); trend in acres (answer: increase); what accounts for both |
| Natural Vegetation | `preset=threeGreenZonePlains` (three zones; grass, shrub, forest) | **Vegetation task.** Which spreads fastest (answer: grass); snapshot after several days; explain; certainty rating; "Explain ways in which you can increase the level of certainty in your explanation." First full CER + uncertainty set |
| Back to Suppression | `preset=mountainTwoZone`; adds vegetation type "forest with suppression" | Which forest burns the most acres (answer: forest with suppression); snapshot; explain; certainty; ways to increase certainty |
| Fire Intensity | `preset=shrubThreeZone`, `showBurnIndex=true` (intensity shown by colour) | Which vegetation types produce intense fires (answer: shrub, forest with suppression); snapshot; explain; effect of past suppression on intensity; certainty; explain certainty |
| Standing through fire | `preset=mountainTwoZone`, burn index on | What survives in burned areas; snapshot circling surviving trees; under which intensities vegetation survives (low, medium) |
| More Intense Fires | none (ground fire vs crown fire graphics) | Which graphic is intense; why ground fires do little damage; risk to plants and animals |
| Future Burns | none | Will fires intensify forever under suppression; prescribed burns and risk to homes |

### Activity 4 — Risky Business

**Goal [S].** Explore hazards and risks; what makes wildfires more or less of a risk to different communities; containment and mitigation.

| Page | Simulation configuration | Task and prompts |
|---|---|---|
| Hazards and risk | none (map of December 2017 Southern California fires). Defines hazard and risk | Hazards wildfires bring (smoke, strong winds, mudslides, fire); impacts on a town and a national forest; risk factors in your own community |
| Estimating risk | none — a static snapshot of the simulation with three towns | Which town is at highest risk if conditions hold (answer: Happy Valley); explain; what a resident could do to lower personal risk |
| Changes in risk | `preset=defaultTwoZone`, `windSpeed=2`, `windDirection=270.5`; mitigation tools off | Which conditions contribute to each town's risk (all four); spark in the centre of three towns, run 24 hours, snapshot; forecast which towns will be impacted; run to burnout, snapshot; was the forecast right; "Explain why making wildfire forecasts ahead of time can be uncertain." |
| Fire hazards and vulnerability | none | Ways communities are impacted (multi-select); who is more at risk from smoke; smoke far from the fire |
| Fighting fires | `preset=townsThreeZone`, `windSpeed=4`, `windDirection=100`, preset sparks; fire lines and helitacks available | Why tools cannot all be used at once; why fire lines may fail; which method is most effective (answer: fire lines); snapshot; explain from snapshot; what conditions make effectiveness uncertain |
| Mitigation | none (FEMA defensible-zone graphic) | Explain defensible zone using the fire triangle; other ways fires are contained |
| The Concord Wildfire | `preset=dryTownsThreeZone`, preset sparks, `windSpeed=6`, `windDirection=265` | **Predict before running:** which town is at highest risk in the first 24 hours (answer: Hillsboro); explain from zone conditions; run without containment to 1 day 12 hours, snapshot; run again with fire lines and helitacks, snapshot; explain how successful containment was |

### Activity 5 — Wildfires in the Future

**Goal [S].** How climate change relates to projected wildfire frequency, intensity, risk and impact; forest succession; return to the framing question.

| Page | Simulation configuration | Task and prompts |
|---|---|---|
| Back to the future of wildfires | none (state temperature-change map 1970–2021; June 2021 drought map) | Compare maps; what happens to risk under continued drought; certainty; ways to increase certainty |
| Extreme drought | none (projected very-large-fire-weeks risk map) | Which claim can be made; other conditions affecting risk; certainty; explain |
| Modeling wildfire | none (video) | How models reduce risk (multi-select); "Do you think it is possible that a hotter and drier climate could produce fewer wildfires? Why or why not?" |
| Future wildfire risk | `preset=fiveTownsThreeZone`, severe drought available, `windSpeed=2`, `windDirection=165`, burn index on | Set all zones to severe drought; try to contain with fire lines and helitacks; run several times with sparks in different places; were you able to contain it and why; "What limitations do you think scientists encounter when they use models to investigate wildfires in the real-world?" |
| More wildfires today, fewer tomorrow? | none (post-fire photos) | Likelihood of another fire next year (answer: low); explain with the fire triangle; positive effects |
| A change in Forest Succession | none (succession graphic) | Will forests fully recover under climate change; how changed recovery affects risk |
| Putting it All Together | none (Santa Fe risk map; temperature graph) | Likelihood of impact at the city edge (answer: high); "Explain how this risk map might look different in 100 years." |

### How the simulation is used — summary

- **Embedded instances [I, counted from JSON].** 11: three in Activity 2, four in Activity 3, three in Activity 4, one in Activity 5. A1 and A2 say the unit has "10 simulation-based tasks". The mapping between the 11 embeds and the 10 scored tasks is not public.
- **Progressive disclosure [S, from URL parameters; I for the interpretation].** Features are switched on over time: two flat zones with only drought and wind; then three terrains; then three vegetation types; then "forest with suppression"; then the burn-index (intensity) display; then towns; then fire lines and helitacks; finally severe drought. This matches the proposal's plan of single variables first, then a complex model.
- **Recurring task shape [S].** Set up and run → multiple-choice observation (the claim) → snapshot as evidence → open-response explanation → certainty rating → explain certainty or propose how to increase it.
- **Predict-then-run [S].** Used on "Changes in risk" (forecast at 24 hours, then run to burnout) and "The Concord Wildfire" (predict before any run).
- **Shift of purpose [I].** Activities 2–3 use the simulation for controlled comparison between zones. Activities 4–5 use it for risk forecasting and mitigation under fixed scenarios, where "controlled experiment" is no longer the right standard of quality.
- **Outputs students read [S].** Map view of burned area; acres-burned-over-time graph per zone; intensity colour; elapsed time.
- **Model basis [S, A4].** Rothermel's spread equation.

---

## 5. Not found / could not access

| Item | What happened | What is missing |
|---|---|---|
| Lord et al. (2024), *J Sci Educ Technol*, 10.1007/s10956-024-10126-8 | Springer returned an authorization redirect loop / client challenge; the read-only share link https://rdcu.be/dJipw returned empty content | Pre/post instrument, means, effect sizes, model coefficients, rubrics for the other seven simulation tasks, the teacher-strategy survey. Volume and page numbers not confirmed |
| Conrath, Farris & McDonald (2025), 10.1007/s10956-024-10168-y | Same Springer block | Episode transcripts; the named areas of uncertainty; teacher moves |
| Pallant, Lee, Lord & Lore (2024), flood, 10.1007/s10956-024-10151-7 | Same Springer block; CADRE page returned no abstract | Everything in this file about it is from a search-engine summary of ERIC record EJ1471703 and is marked [2nd]. Framework definitions and rubric not verified |
| Lee, Gweon et al. (2021), 10.1007/s10956-020-09889-7 | Same Springer block; share link https://rdcu.be/cc4SP returned empty | Simulation scoring rules, decision tree, simulation feedback messages, argument rubrics for the water tasks (the latter are probably in the 2016 rubric PDF, pages not read) |
| Lee et al. (2019), *Science Education*, 10.1002/sce.21504 | Wiley page returned a challenge page; NSF repository record 10088378 returned "not found" | Journal full text. Numbers here come from the abstract and the 2018 poster. Whether the poster table is identical to the journal table is not verified |
| Lee et al. (2014), *J Res Sci Teach*, 10.1002/tea.21147 | Not fetched (Wiley) | Final published rubric; the 2013 NARST version was used instead |
| Lee et al. (2025), *Int J Sci Educ*, 10.1080/09500693.2025.2488407 | Taylor & Francis returned a challenge page | Coding scheme, counts per uncertainty dimension, statistics |
| Zhu et al. (2017), *Int J Sci Educ* | Taylor & Francis eprint and ETS record returned no usable text | Abstract and results |
| Mao et al. (2018), *Educational Assessment* | Not located beyond the citation | Abstract and results |
| Zhu, Liu & Lee (2020), *Computers & Education* | Abstract only | Numbers behind the three findings |
| Pallant et al. (2023), plate-tectonics snapshot study; Horwitz et al. (2023) | Known only as in-text citations in A1; reference list not parsed | Full citations |
| NSF award abstract for DRL-1812362 | https://www.nsf.gov/awardsearch/show-award/?AWD_ID=1812362 rendered with empty fields (script-driven page) | Official abstract, dates, amount. The proposal narrative was used instead |
| NSF public access repository listing by award | Search page is script-driven; returned no records to a plain GET | A complete list of deposited manuscripts for DRL-1812362 and DRL-1418019 |
| Concord publications index | https://concord.org/our-work/publications/ is a landing page with no searchable list in the static HTML | A systematic filter by keyword was not possible; items were found via the GeoHazard and High-Adventure Science project pages |
| Wildfire pre-test and post-test | The resource page says they are included but exposes no anonymous link | Assessment items and scoring |
| Wildfire Explorer `LOGGED-EVENTS.md`, `presets.ts`, `config.ts` | Not fetched (task rules excluded repository cloning and the GitHub API; only the README was read as a raw file) | Exact logged event names and preset definitions |
| Google Scholar | Not queried directly (blocks automated requests) | Citation-graph check for additional papers |
| "Addressing Socioscientific Issues" guide; Class Dashboard Guide | Downloaded but not analysed | Possible further teacher-facing detail |
| A paper authored by Chad Dorsey or with Ou Lydia Liu on wildfire specifically | None found | — |
| Any published study of automated feedback inside the wildfire module | None found | — |
| An earthquake GeoHazard module | Proposed in the proposal; the poster and project page list only hurricane, wildfire, flood | Not investigated further |
| NSTA *The Science Teacher* Nov/Dec 2022 "wildfire" article | Fetched; it is by Giamellaro, Wilson & Dixon and unrelated to the Concord module | Excluded |
