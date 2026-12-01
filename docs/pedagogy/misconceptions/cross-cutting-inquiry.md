# Cross-cutting inquiry misconceptions: control of variables, graph reading, reasoning from simulations

- Date: 2026-12-01
- Topic: student misconceptions and reasoning difficulties in (a) control of variables and fair tests, (b) reading graphs (height versus slope, graph as picture), (c) reasoning from computer simulations and from randomness
- Grade band: 6-12 (default). Sources outside the band are flagged in each entry.

## Method note

Searched the public web (standard-mode search; page and PDF fetches; the Crossref and OpenAlex public metadata APIs for abstracts). Nothing was logged into. The search tool returns model-written summaries, so nothing is treated as read unless the page, PDF or API record itself was fetched. Reading depth is stated per entry as "full text read", "abstract only", or "secondary source" (naming the work that cited it). Quotations were copied only from text actually fetched; the URL given is the one fetched.

Starting points, checked:
- Chen and Klahr 1999: CONFIRMED to exist (abstract fetched). Full text NOT obtained (the Carnegie Mellon PDF returned 404; the publisher page gave only an abstract). Sample is ages 7-10, below the 6-12 band.
- Schwichow et al. 2016 meta-analysis: CONFIRMED (abstract fetched via OpenAlex). Full text not obtained (CORE and ScienceDirect refused the fetch).
- Kuhn: confirmed one paper, Kuhn, Black, Keselman and Kaplan 2000 (abstract only). Kuhn et al. 1995 is known only as cited by Klahr and Chen 1997.
- Leinhardt, Zaslavsky and Stein 1990: CONFIRMED to exist (abstract fetched). Full text not obtained, so no entry rests on it. It is a review of functions and graphs, mainly mathematics.
- McDermott, Rosenquist and van Zee 1987: CONFIRMED (abstract fetched). Paywalled. The "slope/height confusion" wording comes through a secondary review (Murphy), not the paper. "Graph as picture" is not that paper's own term in what I could see; Murphy attributes it to Clement, Mokros and others.
- Grosslight et al. 1991: CONFIRMED (abstract fetched via Crossref). Full text not obtained.
- de Jong and van Joolingen 1998: CONFIRMED (abstract fetched). Full text not obtained (HAL copy blocked). The abstract names "problems that learners may encounter" but not which. No entry rests on the problem list.
- Konold 1989: confirmed to exist only through Konold et al. 1993 (full text read). Konold 1989 itself was not read.
- Treagust: DROPPED. Not searched to a usable source, so nothing is claimed.

Finding on the literature itself: control of variables and graph reading are well covered, mostly by 1980s-90s studies and by reviews. I found no study that directly measures "drawing conclusions from a single simulation run". The simulation-and-randomness entries below are assembled from probability-education studies and are indirect.

---

## Entries

### MX-01  Not controlling variables: designing confounded comparisons

| Field | Content |
|---|---|
| Claim | Children test an effect by changing several things at once and then read the result as caused by the one they care about (our wording). |
| Competing correct idea | A fair test changes one factor and holds the others the same (Control of Variables Strategy, CVS). |
| Source | Chen, Z. and Klahr, D. (1999). All other things being equal: Acquisition and transfer of the control of variables strategy. Child Development, 70(5), 1098-1120. https://doi.org/10.1111/1467-8624.00081 (abstract fetched via https://api.crossref.org/works/10.1111/1467-8624.00081). Reading depth: **abstract only**. Supporting: Klahr, D. and Chen, Z. (1997). Analogical transfer of the control of variables strategy by elementary school children: An instructional method. Proc. Cognitive Science Society 19, p. 973. https://escholarship.org/uc/item/3vh6h9wp (**full text read**; a one-page summary). |
| Age and prevalence | Chen and Klahr: ages 7-10, N = 87 (below the 6-12 band). Prevalence of confounded designs before training: not reported in the abstract. Klahr and Chen 1997: grades 3-4, no counts in the text I read. Klahr and Nigam 2004 (Psychological Science; abstract only, via https://api.crossref.org/works/10.1111/j.0956-7976.2004.00737.x): N = 112, grades 3-4. Schwichow et al. 2016 abstract says CVS "does not routinely develop without practice or instruction" (see MX-02 source note). |
| Detection | Ask the student to design a test of one variable (e.g., ramp steepness, surface, ball type) from a pair of set-ups; a confounded pair differs in more than the target factor. Chen and Klahr also used paired-comparison evaluation ("is this a good test?"; from Klahr and Chen 1997). |
| What dislodges it | Explicit, direct training on CVS within a domain combined with probe questions worked. Probes without direct instruction "did not improve" design or inference (Chen and Klahr abstract). Transfer to remote situations improved with age. Gains were gradual; children kept using ineffective strategies on some trials after learning CVS (Klahr and Chen 1997). Klahr and Nigam 2004: more children learned from direct instruction than from discovery learning. A meta-analysis of 72 intervention studies found a mean effect g = 0.61 (95% CI 0.53-0.69); only cognitive conflict and demonstrations were significant instruction moderators (Schwichow et al. 2016, abstract only). |
| Quotation | "most children (and many adults, e.g., Kuhn et al., 1995) find it difficult to master the CVS and to distinguish between valid and invalid inferences" - Klahr and Chen 1997, https://escholarship.org/content/qt3vh6h9wp/qt3vh6h9wp.pdf?t=sh6nk3 (Kuhn et al. 1995 is a secondary citation here). | **[Orchestrator check, 2026-12-01: not confirmed verbatim at the cited URL (NOT FOUND (36% of 5-word windows); HTTP 200). Read as paraphrase.]**

### MX-02  Wrong model of how several causes combine, so controlling "other features" seems unnecessary

| Field | Content |
|---|---|
| Claim | Features of a system do not each have their own consistent, additive effect on an outcome, so a student does not see the point of isolating one (our wording, paraphrasing the source's account of an "incorrect mental model"). |
| Competing correct idea | Each variable has its own consistent effect that can be isolated by holding the others fixed. |
| Source | Kuhn, D., Black, J., Keselman, A. and Kaplan, D. (2000). The development of cognitive skills to support inquiry learning. Cognition and Instruction, 18(4), 495-523. https://doi.org/10.1207/S1532690XCI1804_3 (abstract fetched via https://api.openalex.org/works/doi:10.1207/S1532690XCI1804_3). Reading depth: **abstract only**. Volume and pages are from my memory of the citation and were not checked; the DOI and abstract were. Also Schwichow, M., Croker, S., Zimmerman, C., Hoeffler, T. and Haertig, H. (2016). Teaching the control-of-variables strategy: A meta-analysis. Developmental Review, 39, 37-63. https://doi.org/10.1016/j.dr.2015.12.001 (abstract via https://api.openalex.org/works/doi:10.1016/j.dr.2015.12.001; **abstract only**). |
| Age and prevalence | Kuhn et al.: middle school, "6th to 8th graders" in the intervention; the abstract says the wrong model is held by students "at the middle school level, and sometimes well beyond". N and prevalence: not reported in the abstract. |
| Detection | Not reported in the abstract. Implied: whether the student states the task objective as identifying effects of individual features, and whether they say other features must be controlled. |
| What dislodges it | An extended intervention with 6th to 8th graders produced both metalevel advances and transfer to a new task "among many (though not all) students" (abstract). |
| Quotation | "may have an incorrect mental model of multivariable causality (one in which effects of individual features on an outcome are neither consistent nor additive)" - https://api.openalex.org/works/doi:10.1207/S1532690XCI1804_3 | **[Orchestrator check, 2026-12-01: not confirmed verbatim at the cited URL (NOT FOUND (0% of 5-word windows); HTTP 200). Read as paraphrase.]**

### MX-03  Slope/height confusion: reading the height of a line where the slope is needed

| Field | Content |
|---|---|
| Claim | To say which thing is changing faster, the student picks the point where the line is highest, or reads a position or distance graph's height as if it were speed (our wording). |
| Competing correct idea | The rate of change is the slope; the height is the value of the quantity itself. |
| Source | Primary: McDermott, L. C., Rosenquist, M. L. and van Zee, E. H. (1987). Student difficulties in connecting graphs and physics: Examples from kinematics. American Journal of Physics, 55(6), 503-513. https://doi.org/10.1119/1.15104 (abstract via https://api.crossref.org/works/10.1119/1.15104; **abstract only**). Secondary for the specific confusion and the numbers: Murphy, L. D. (graphing misinterpretations and microcomputer-based laboratory instruction), https://mste.illinois.edu/murphy/Papers/GraphInterpPaper.html (**read**, but the fetch tool summarized the page; treat page numbers and counts as secondary). That page in turn cites Svec 1995, Clement, Mokros and Schultz 1985, Thornton and Sokoloff 1990, Brasell 1987, Berg and Phillips 1994, none read by me. Also Stephens, A. L. (2024). From graphs as task to graphs as tool. Journal of Research in Science Teaching, 61(5), 1206-1233, accepted version https://par.nsf.gov/servlets/purl/10613574 (**full text read**; its literature section is a secondary source on the older studies). |
| Age and prevalence | McDermott et al.: "several hundred university students" in a lab-based preparatory physics course (above the band); the abstract says the errors "are found in different populations and across different levels of sophistication". Murphy's page reports (as secondary): Svec 1995, 25% of undergraduate physics students used height of curve to judge velocity from a distance graph before instruction; Clement et al. 1985, 5 of 14 middle school students picked the highest point on a temperature graph as where temperature rose fastest, only 3 picked the steepest. Stephens 2024 reports that on a 2019 NAEP science item, 43% of U.S. 8th graders could not identify which linear segment of a line graph showed the greatest positive change (NAEP figure is secondary, via Stephens, citing U.S. Department of Education 2021). |
| Detection | Ask "where is it rising fastest?" on a time-series graph; ask for a velocity graph from a distance graph and see whether the student copies the shape; compare two segments with different steepness (Murphy; Stephens). |
| What dislodges it | The McDermott abstract says instructional strategies were designed but does not say what they were. Murphy's page is about microcomputer-based lab instruction; I did not extract effect sizes. Otherwise: not reported. |
| Quotation | "difficulties interpreting the meaning of slope in science contexts" - Stephens 2024, https://par.nsf.gov/servlets/purl/10613574 (describing 1980s findings; the same sentence names "graph-as-picture conceptions, slope-height confusion"). |

Note on the "three of four students" think-aloud mentioned in the task: I found no published source for that figure. It is not used.

### MX-04  Graph as picture: reading the graph as a drawing of the path

| Field | Content |
|---|---|
| Claim | A distance-time graph that goes up and down is read as the shape of the road or path travelled (our wording). |
| Competing correct idea | A graph relates two quantities (e.g., distance against time); its shape is not the path. |
| Source | Secondary: Murphy page above (https://mste.illinois.edu/murphy/Papers/GraphInterpPaper.html; names Mokros and Tinker 1987, McDermott et al. 1987, Barclay 1985, Clement et al. 1985, Berg and Phillips 1994 as reporting it). Secondary: Stephens 2024 (https://par.nsf.gov/servlets/purl/10613574; **full text read**) says "more recent studies ... have continued to show the presence of graph-as-picture and slope-height confusion for many middle and high school students" for motion and time-series graphs, citing Lai et al. 2016 and Vitale et al. 2015 (neither read). Reading depth overall: **secondary source**. |
| Age and prevalence | Murphy: no prevalence numbers for graph-as-picture. Berg and Phillips 1994 observed it in middle and high school students (secondary). Stephens: "many", no figure. |
| Detection | Show a distance-time graph of a trip that returns to the start and ask what it looks like; ask students to graph a described motion and see whether they draw the route (Murphy). |
| What dislodges it | Not reported in the material I read. Stephens 2024 (3 small groups, 9th to 12th grade) found that deeper engagement with graphs followed when students saw graphed patterns as misaligned with what they had physically done; this was exploratory and not a test of this misconception. |
| Quotation | "more recent studies of graph construction and comprehension have continued to show the presence of graph-as-picture and slope-height confusion for many middle and high school students" - Stephens 2024, https://par.nsf.gov/servlets/purl/10613574 |

### MX-05  Slope understood in mathematics class but not in a science context

| Field | Content |
|---|---|
| Claim | Students who can compute or interpret slope in a maths problem do not read the same slope as a physical quantity (our wording). |
| Competing correct idea | The slope carries a physical meaning in the situation (e.g., speed, rate). |
| Source | Secondary only: Stephens 2024 (https://par.nsf.gov/servlets/purl/10613574; full text read) reporting Planinic et al. 2012 (Croatian high school students, parallel maths and physics problems) and Lai et al. 2016 (over 460 6th-8th graders in the U.S., could not interpret graph features in context). I did not read either. Related review not read beyond abstract: Glazer, N. (2011). Challenges with graph interpretation: a review of the literature. Studies in Science Education, 47(2), 183-210. https://doi.org/10.1080/03057267.2011.605307 (abstract via OpenAlex; **abstract only**). The abstract says prior theory and expectations "may lead to biases and misinterpretation of graphs". Reading depth: **secondary source**. |
| Age and prevalence | Grades 6-8 (Lai et al., N over 460, as reported by Stephens) and high school (Planinic et al., N not given by Stephens). Proportions: not reported by Stephens. |
| Detection | Parallel problem pairs: the same graph in a maths and a physics context (Planinic et al., as described by Stephens). |
| What dislodges it | Not reported. Stephens notes teachers may assume maths graphing carries over "better than it does". |
| Quotation | "not only did students who understood slope in mathematics problems not understand the physical meaning of the same slope in the parallel physics problems" - Stephens 2024, https://par.nsf.gov/servlets/purl/10613574 (describing Planinic et al. 2012; secondary). |

### MX-06  Model taken as a copy of the world

| Field | Content |
|---|---|
| Claim | A model is a smaller or simpler physical copy of the real thing, so what the model shows is what the world does (our wording; the source says conceptions are "consistent with a naive realist epistemology"). |
| Competing correct idea | A model is a constructed representation for a purpose, used to build and test ideas; it can differ from reality. |
| Source | Grosslight, L., Unger, C., Jay, E. and Smith, C. (1991). Understanding models and their use in science: Conceptions of middle and high school students and experts. Journal of Research in Science Teaching, 28(9), 799-822. https://doi.org/10.1002/tea.3660280907 (abstract via https://api.crossref.org/works/10.1002/tea.3660280907). Reading depth: **abstract only**. |
| Age and prevalence | 33 seventh-grade mixed-ability students and 22 eleventh-grade honors students interviewed (plus 4 experts). Per the abstract "students in both groups" held conceptions consistent with naive realism; a count or percentage per level: not in the abstract. |
| Detection | Interview: what is a model; is a given item a model; why do scientists use models (the abstract lists these as the three analyses). |
| What dislodges it | The authors' suggestion, not an experiment: more experience using models as intellectual tools, models giving contrasting views of a phenomenon, and discussion of models' roles in inquiry. |
| Quotation | "more likely to think of models as physical copies of reality that embody different spatiotemporal perspectives than as constructed representations that may embody different theoretical perspectives" - https://api.crossref.org/works/10.1002/tea.3660280907 |

Caution: this is about models in general. It is not a study of computer simulations, and it is from 1991.

### MX-07  Outcome approach: "you can't predict one flip, so all the sequences are equally likely"

| Field | Content |
|---|---|
| Claim | Asked which result is most likely, the student treats the task as predicting what will actually happen on the next try, so a single trial cannot be foretold and all outcomes are "possible" (our wording). |
| Competing correct idea | Probability describes the long-run pattern of a chance process; a single trial is uncertain but its probability is well defined. |
| Source | Konold, C., Pollatsek, A., Well, A., Lohmeier, J. and Lipson, A. (1993). Inconsistencies in students' reasoning about probability. Journal for Research in Mathematics Education, 24(5), 392-414. https://srri.umass.edu/sites/srri/files/KonoldEtal1993b/index.pdf (**full text read**). The "outcome approach" itself is from Konold (1989), Informal conceptions of probability, Cognition and Instruction, 6, 59-98 (**secondary source**, via Konold et al. 1993). |
| Age and prevalence | Study 1: 16 high school students (a summer program for young women), 25 remedial-level undergraduates, 47 graduate students in a statistics methods course. Study 2: 20 interviewed subjects (from the abstract). 72% of subjects correctly answered that the sequences were equally likely; only half of those answered "equally likely" again when asked for the least likely sequence. Gambler's-fallacy answers on the four-heads item: 22% of remedial, 19% of high school and 4% of statistics students. The paper also quotes Green (1982), over 4,000 English pupils aged 11-16: 67% of 11-12 year olds and 80% of 15-16 year olds answered a similar item correctly (secondary; Green not read). |
| Detection | Pair a "most likely" and a "least likely" question on the same coin-sequence set, and ask for written justifications such as "it is impossible to predict which will occur" (Konold et al. 1993). |
| What dislodges it | Not reported as an intervention. The paper's main point is that multiple-choice items overstate understanding. |
| Quotation | "some believe they are being asked to predict what actually will happen" - Konold et al. 1993 abstract, https://srri.umass.edu/sites/srri/files/KonoldEtal1993b/index.pdf |

Caution: this is about coin flips, not simulations. It is relevant to a student reading one simulation run as "what will happen".

### MX-08  Expecting the "random" outcome to look even or regular (determinism versus chance variation)

| Field | Content |
|---|---|
| Claim | Where might sixteen random raindrops land on a 4 x 4 grid of tiles? Some students put one drop in the middle of each tile; others say "anything can happen" so no prediction is possible (our wording; the quoted phrases are from the source). |
| Competing correct idea | Random placement gives uneven, clumpy patterns; some tiles are empty. Unpredictable in detail, predictable in distribution. |
| Source | Canada, D. (2019). Middle school students' informal inferences about falling raindrops. IASE 2019 Satellite conference proceedings, Kuala Lumpur. https://www.fpce.uc.pt/iase-web/documents/papers/sat2019/IASE2019%20Satellite%20118_CANADA.pdf (**full text read**; emerging results, no formal quantitative analysis). Secondary: Engel, J. and Sedlmeier, P. (2005). On middle-school students' comprehension of randomness and chance variability in data. ZDM, 37(3), 168-177, as described by Canada (not read). |
| Age and prevalence | Middle school; 12 students in Tanzania and 21 in Vietnam. Prevalence: not reported (the paper describes "opinions ranging from a more deterministic approach ... to more of random approach"). Engel and Sedlmeier (secondary): found across tasks and grade levels that coordinating randomness and variability "seems to deteriorate with age" (Canada's wording). |
| Detection | Prediction task on a grid before any trials; Engel and Sedlmeier scored by number of empty squares predicted (1-3 empty = "Novice", 4-8 = "Expert", per Canada). |
| What dislodges it | After physical trials and then many simulated trials in Fathom, students "markedly changed their predictions" and integrated variability into inferences (Canada's own qualitative impression; a rubric was still being developed). Before trusting the simulation, the class had to accept it as "just as unpredictable as their physical models". |
| Quotation | "Some students wondered how it was possible to make any prediction since “anything can happen” or “rain can fall anywhere”" - Canada 2019, https://www.fpce.uc.pt/iase-web/documents/papers/sat2019/IASE2019%20Satellite%20118_CANADA.pdf |

### MX-09  Trusting the experiment over the model, and the reverse: "you need to do the data to see if it is half"

| Field | Content |
|---|---|
| Claim | A theoretical probability is only a claim until data bear it out. In one eighth-grader's words, you need to run it and see if it really comes out that way. The same student also expected experimental results might not match a model exactly. |
| Competing correct idea | Experimental results estimate an underlying true probability and vary from run to run; larger samples vary less; a theoretical model is a hypothesis about that true probability and can be wrong. |
| Source | Konold, C., Madden, S., Pollatsek, A., Pfannkuch, M., Wild, C., Ziedins, I., Finzer, W., Horton, N. J. and Kazak, S. (2011). Conceptual challenges in coordinating theoretical and data-centered estimates of probability. Mathematical Thinking and Learning, 13(1-2), 68-86. https://doi.org/10.1080/10986065.2011.538299 (copy fetched: https://srri.umass.edu/sites/srri/files/Konold%20et%20al.%20(2011)/index.pdf; **full text read**). |
| Age and prevalence | One eighth-grader ("Erin", a pseudonym), after ten days of an after-school probability program. N = 1; prevalence: not reported. The authors present it as a case that raises pitfalls in teaching "theoretical" versus "experimental" probability. |
| Detection | Interview problems comparing theoretical and experimental estimates (e.g., chips drawn with replacement, an irregular bone). |
| What dislodges it | The authors' tentative recommendations, not tested: treat experimental probability as an estimate of the true probability; use computer objects such as spinners where large amounts of data are quick to collect so that students see estimates from larger samples vary less; use real objects such as spun coins or hexagonal pencils where the symmetric model fails. |
| Quotation | "So before you could really assume that it’s half, you need to do the data and see if it will actually come out half." - the student, in Konold et al. 2011, https://srri.umass.edu/sites/srri/files/Konold%20et%20al.%20(2011)/index.pdf | **[Orchestrator check, 2026-12-01: not confirmed verbatim at the cited URL (NOT FOUND (0% of 5-word windows); HTTP 404). Read as paraphrase.]**

### MX-10  Signal versus noise: reading variation in a graph as error, or as a true effect, according to expectation

| Field | Content |
|---|---|
| Claim | Variation in data is attributed to measurement error or to a real effect depending on what the student already expects (our wording). |
| Competing correct idea | Variation can be noise around a signal; whether it is noise or effect has to be judged from the data pattern. |
| Source | Secondary only: Stephens 2024 (https://par.nsf.gov/servlets/purl/10613574; full text read), citing Schauble (1996), Kanari and Millar (2004), Konold and Pollatsek (2002), Masnick et al. (2007); none read. Also Konold, C. and Pollatsek, A. (2002). Data analysis as the search for signals in noisy processes. Journal for Research in Mathematics Education, 33(4), 259-289 (abstract via https://api.openalex.org/works/doi:10.2307/749741; **abstract only**; volume and pages are from my memory of the citation and unchecked). Reading depth: **secondary source**. |
| Age and prevalence | Stephens: Schauble found this "from middle school to adulthood"; Kanari and Millar: students struggled when "there was variation but no clear trend". N: not reported. |
| Detection | Show data with variation and ask whether a difference or trend is real. |
| What dislodges it | Not reported. Konold and Pollatsek's abstract recommends re-framing instruction around signal and noise but gives no trial results. |
| Quotation | "distinguishing whether that variation represents signal or noise seems to be a difficult task" - Stephens 2024, https://par.nsf.gov/servlets/purl/10613574 |

---

## Sought and not found

- **Drawing conclusions from a single simulation run.** Searched for studies of students (grades 6-12) who generalize from one run of a simulation or do not expect runs to differ. Found no study that measures this. The nearest items are MX-07 (single-trial prediction), MX-08 and MX-09. A search summary mentioned that a middle school study showed one simulated trial and that students needed to question whether to trust it; I confirmed that passage in Canada 2019 but it describes the instructor's design, not a measured student error.
- **Taking a simulation for the world.** No empirical study found that tests this for simulations specifically. Grosslight et al. 1991 (MX-06) is the general-models evidence; de Jong and van Joolingen 1998 was confirmed only by its abstract, which does not list the learner problems.
- **Chen and Klahr 1999 pretest percentages.** The pre-training proportion of children designing unconfounded tests was not obtainable. A figure of "30% before instruction to 96% after" appeared in a search summary and is attributed to Toth, Klahr and Chen (2000), a classroom study; I could not fetch that paper and do not use the number.
- **Tschirgi 1980 and "children vary everything when they like the outcome."** The paper exists (Child Development, 51, 1-10), but I found no fetched source stating that finding, so it is not claimed.
- **Zimmerman 2007** (Developmental Review, "The development of scientific thinking skills in elementary and middle school"): the title is confirmed (OpenAlex) but the text could not be fetched, so none of its claims are used.
- **Single-sentence "three of four students did not understand slope" think-aloud.** No published source found.
- **Treagust** on models: not pursued to a usable source.
- Any intervention study specific to slope/height confusion with effect sizes: not extracted from the material I could read.

## Central sources that could not be read at all

None of the central papers failed to yield at least an abstract. The following were abstract-only or second-hand, so any claim beyond the abstract should be checked against the full paper:
- Chen and Klahr 1999 (abstract only).
- Schwichow et al. 2016 (abstract only).
- McDermott, Rosenquist and van Zee 1987 (abstract only; the slope/height details are second-hand through Murphy).
- Leinhardt, Zaslavsky and Stein 1990 (abstract only; not used for any entry).
- Grosslight et al. 1991 (abstract only).
- de Jong and van Joolingen 1998 (abstract only).
- Konold 1989 (second-hand through Konold et al. 1993).
- Glazer 2011 (abstract only).
- Kuhn et al. 1995 (second-hand through Klahr and Chen 1997).

Two sources I did not read at all and that may be central: Kuhn's 1995 monograph "Strategies of knowledge acquisition" (Monographs of the SRCD), and Svec 1995 (undergraduate physics slope/height numbers). Both are known only as cited by the works named above.

## Orchestrator verification (2026-12-01)

Added by the orchestrating session after this file was written. The agent read pages through a fetch tool that summarises with a small model, so every quotation was re-checked by `node scripts/pedagogy-quote-check.mjs`, which fetches the cited URL anonymously, extracts the text (PDF through pypdf) and looks for the quotation after normalising case, punctuation and whitespace. Full results: `docs/pedagogy/misconceptions/quote-check.tsv`. "Found with breaks" means at least 80% of the quotation's five-word windows occur (PDF line and page breaks split it). A quotation not confirmed is marked inline and is to be read as paraphrase; the entry's claim is not withdrawn, but its support is weaker than stated.

| Entry | Result | HTTP |
|---|---|---|
| MX-01 | NOT FOUND (36% of 5-word windows) | 200 |
| MX-02 | NOT FOUND (0% of 5-word windows) | 200 |
| MX-03 | found | 200 |
| MX-04 | found | 200 |
| MX-05 | found | 200 |
| MX-06 | found | 200 |
| MX-07 | found | 200 |
| MX-08 | found | 200 |
| MX-09 | NOT FOUND (0% of 5-word windows) | 404 |
| MX-10 | found | 200 |

Sources this file lists as not read at all, whose abstracts the orchestrator retrieved from the Crossref or OpenAlex public APIs (reading depth: **abstract only**; quotations are from the API text at the URL given):

- Kuhn, D., Garcia-Mila, M., Zohar, A., & Andersen, C. (1995). Strategies of knowledge acquisition. Monographs of the Society for Research in Child Development. doi:10.2307/1166059. Abstract from https://api.openalex.org/works/doi:10.2307/1166059:
  > "knowledge acquisition is examined as a process involving the coordination of existing theories with new evidence"
