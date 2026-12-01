# Evidence of critical thinking in the Hazbot simulations

Written 2026-12-01 for the owner, who asked what evidence we can identify, incentivize and extract from
learners as they work through the simulations and their ideas, aligned to a critical thinking rubric
and its sub-skills. This is a thinking document: it proposes and decides nothing. Open questions are in
the last section; the HTML companion (`CRITICAL-THINKING-EVIDENCE.html`, also published as a private
review page) has a comment field under each one.

## 1. What was read, and what each source gives us

| Source | What it is | What we take from it |
|---|---|---|
| *Skills Progressions, Vol. 1* (Carnegie Foundation and ETS, 2026), "Critical Thinking", pages 22 to 26 | A progression with four subskills, nine indicators (most split into A and B), and four levels: Exploring, Analyzing, Integrating, Extending | The rubric to align to |
| Peczuh, Ashok Kumar, Baker and others, "Toward LLM-supported Automated Assessment of Critical Thinking Subskills", EDM 2026 | Human and language-model scoring of 500 student argumentative essays against an earlier, three-level version of the same progression | How hard each subskill is to score reliably, and what goes wrong |

Both were read in full as extracted text. For the rubric, the level each cell belongs to was recovered
from the position of the text on the page. Six "B" indicators have three descriptors, not four: there
is no separate Analyzing cell (1.1B, 1.3B, 2.2B, 3.1B, 4.1B, 4.2B).

The definition the progression uses: critical thinking is "the skill and disposition to actively seek
and evaluate information and construct evidence-based arguments to reach well-founded conclusions or
informed decisions, including recognizing and applying sound logical reasoning."

### Five lessons from the EDM paper that shape everything below

1. **No opportunity means no evidence.** For "synthesizing multiple sources", 91% of essays could not be
   rated at all, because the student cited one source or none. The task has to make each subskill
   possible before anything can be said about it. Our design question is therefore less "how do we
   score" than "where does the activity give a student the chance to show this".
2. **Essays could not show Information Seeking at all.** The paper dropped subskill 1 because a finished
   essay does not reveal how the student looked for information. A simulation is the opposite: what
   the student chooses to run, and when, is exactly that. This is where our evidence is strongest and
   theirs was absent.
3. **Agreement is modest, and uneven by subskill.** Human coders reached Krippendorff's alpha of 0.57 to
   1.00 depending on the subskill, against a deliberately lowered bar of 0.6. The best model (a
   fine-tuned open-weight Llama 3.1 8B) reached 0.61 overall, and by subskill from 0.23 (evaluating
   evidence strength) to 0.74 (synthesizing sources). Scoring a level from free text is unreliable
   where the levels differ subtly or one level dominates.
4. **The top level is rare.** "Exemplifying" was under 1% to 4% of essays. Expect almost all of our
   students at the first two levels, and do not build instruments that only discriminate at the top.
5. **Coders could not tell fact from opinion without the source material.** Their lowest agreement
   (0.57) came from not having what the student had read. We do have it: the record holds every run
   the student made, so "does this claim match what the runs showed" is checkable by code.

One more point from the paper matters for cost and privacy: a small model fine-tuned locally on
human-coded examples beat prompting a large hosted model, cost nothing per essay, and sent no student
text anywhere. Generalising to a subskill the model had no coded examples for did not work.

## 2. Translating the rubric into simulation terms

The progression is written for reading, searching and essay writing. Its nouns need translating before
it fits a student running a wildfire model. This translation is the main judgement in this document.

| Rubric term | In the simulations |
|---|---|
| A source of information | A completed run, a line on the graph, the burn map, a statement on a card or a sibling's sign |
| Multiple sources | Several runs; a run and its graph; runs from different pages |
| A credible source | A run that can bear on the question: a fair test (one thing changed) rather than a confounded one |
| A claim or idea to fact-check | A posed statement, a sibling's sign, the student's own "I think" |
| Fact-checking | Running the model to test a claim before answering it |
| Evidence | The run a student cites when they agree or disagree |
| Fact versus opinion | What a run showed versus what the student believes or was told |
| A counterargument | The rival statement (plan 006's `competes-with` pairs), or a sibling holding the opposite sign |
| A general statement and a specific conclusion | An idea ("fire climbs faster than it descends") and a prediction for one set-up ("If I put the spark at the bottom, then it will reach the top sooner because…") |
| A logical fallacy | A confounded comparison; concluding from one run; reading the graph as a picture of the hill; a false analogy ("fire is like a ball rolling") |

What does not translate: search terms, familiar and unfamiliar sources, source date and author
(indicators 1.2A, 1.2B, 2.1B at the lower levels). We should say so rather than force a fit.

## 3. Kinds of evidence, by how we get it

**Identify** means it is already in the record without asking the student anything. **Incentivize**
means an activity move creates the opportunity. **Extract** means it is derived or coded afterwards.

| Kind | What it is | How we get it | State today |
|---|---|---|---|
| E1. Action traces | What the student set up, changed and ran; which runs form a fair test; which are confounded; values tried | Identify | Built: run derivation and coverage facts (wildfire only) |
| E2. Predictions | "If I ___, then ___ will ___ because ___", recorded before the run | Incentivize | Record shape built (plan 007 T2); the card is being built (T3) |
| E3. Responses to a posed claim | Agree, disagree or wonder, to a statement drawn from the bank | Incentivize | Record shape built; 53 statements approved; card in progress |
| E4. Evidence selection | Which run the student cites for an agree or disagree | Incentivize, then Extract | Record shape built; whether the cited run is a fair test is computable from E1 |
| E5. Written reasoning | The thinking box ("I think", "because", "maybe"), with every saved version | Identify, then Extract | Built; the text is stored and never interpreted |
| E6. Revision | A later version, or a later answer, that differs from an earlier one after a run | Extract | Derivable now from E3 and E5 |
| E7. Response to others | Picking a sibling's sign, switching, contradicting it | Incentivize | Plan 008, approved, not built |
| E8. Assistance context | Whether each piece of evidence was unaided, cued, prompted or told | Identify | Built: every student entry carries an assistance state |
| E9. Sequence | The order: wonder, then run, then answer; or answer with no run | Extract | Derivable from the record's sequence numbers |

E8 deserves attention. The progression's first level repeatedly says "with coaching" or "with support"
(1.1A, 4.1A), and its second says "independently". Our record already stamps every piece of student
evidence with how much help preceded it. That is the progression's support dimension, measured
directly, and no essay corpus has it.

E8 also speaks to the word "disposition" in the definition. A student who tests a claim unprompted is
showing the disposition; one who does it after an ask is showing the skill. The record can tell them
apart.

## 4. Alignment, indicator by indicator

"Fit" is my judgement of how well the simulations can evidence the indicator: strong, partial or weak.
Examples use the wildfire pages and approved statements: A2P3 (drought), A2P4 (wind), A2P5 (slope).

### Subskill 1: Information Seeking

**1.1 Formulate relevant questions to address gaps in information.** Fit: partial.
- *What it looks like here:* the student chooses Wonder on a statement and writes what they expect; the
  "maybe" box holds an idea they are unsure of.
- *Example:* on A2P5, posed `ST-W-012` "Fire runs faster downhill because gravity pulls it down", the
  student answers Wonder: "If I start the fire at the top, then it will reach the bottom faster
  because gravity."
- *Evidence:* E2, E3, E8.
- *Level cues:* Exploring is a wonder that follows an ask (assistance `prompted`). Analyzing is a
  wonder that restates the statement. Integrating is a prediction naming a comparison the student has
  not yet run. Extending is a question the model cannot settle ("the model has no gravity setting, so
  how would I know?").
- *Gap:* there is no way for a student to ask a free question; requirement R28 rules out a channel to
  the companion. Wonder is the only question-shaped evidence we collect.

**1.2 Pursue multiple, credible, relevant sources.** Fit: strong for "multiple" and "relevant"; the
"search terms" and "familiar sources" wording does not apply.
- *What it looks like here:* how many runs, how varied, and whether they can answer the page's question.
- *Example:* on A2P3 a student runs the defaults three times (multiple, not informative), another
  changes drought and terrain together (multiple, not credible), a third changes drought only
  (a fair pair).
- *Evidence:* E1. The engine already distinguishes these: `repeat-x3`, `confounded` and
  `fair-test-drought` are existing record fixtures.
- *Level cues:* one run; several runs of the same kind; a fair pair on the target variable; a fair pair
  plus a replication or a second variable explored.

**1.3 Fact-check claims and ideas.** Fit: strong. This is the simulations' best indicator.
- *What it looks like here:* the student runs the model to test a statement before answering it.
- *Example:* on A2P5 the sequence Wonder, then a run with the spark at the base in one zone and at the
  top in the other, then Disagree citing that run. This is exactly the sequence plan 007's end-to-end
  test follows.
- *Evidence:* E9 with E3 and E4.
- *Level cues, which follow the rubric closely:* checks at random (runs unrelated to the statement);
  checks only when stuck; checks claims backed only by assertion (a sibling's sign); checks even a
  claim that looks well supported (tests a *true* statement such as `ST-W-011`, or reruns to see if a
  result repeats). 1.3B, checking even credible sources, is evidenced by whether the student tests
  the page's and the knowledge statements as readily as the siblings' and the misconception ones.

### Subskill 2: Information Analysis

**2.1 Synthesize multiple pieces of information.** Fit: partial today, strong with one change.
- *What it looks like here:* a claim that rests on more than one run, or on a run and its graph.
- *Example:* "In both runs the bottom fire's line is steeper, on the hill and on the mountain."
- *Evidence:* E4 and E5.
- *Level cues:* summarises one run; lists what several runs did; states the pattern across them; uses
  the pattern to pose a new question.
- *Gap:* the evidence picker offers one run. A student cannot formally cite two, so the paper's "no
  opportunity" problem would repeat here. See opportunity O4.

**2.2 Evaluate the strength of evidence.** Fit: strong, and partly automatic.
- *What it looks like here:* which run the student offers as support, and whether it can bear the claim.
- *Example:* asked to support `ST-W-001` "A fire spreads faster in drought than in the same vegetation if it's moist", one student cites a run
  where drought and terrain both changed; another cites the fair pair.
- *Evidence:* E4 crossed with E1. Whether the cited run belongs to a fair test is computed by code, with
  no reading of text.
- *Level cues:* cites any run; cites a run on the right variable; chooses the fair pair over a
  confounded one; says why the other run would not do (needs E5 and coding).
- *Note:* this is the subskill the paper's best model scored worst (alpha 0.23), because essays rarely
  say why evidence is strong. Here the choice itself is observable.

### Subskill 3: Argument Generation

**3.1 Effectively address counterarguments.** Fit: strong once statements and signs are live.
- *What it looks like here:* the student meets a claim that rivals their own and responds to it.
- *Example:* a student who agreed with `ST-W-011` (a bottom fire reaches the top faster) is later posed
  `ST-W-008` "The fire on a mountain behaves differently only because of the wind, not because of the
  slope", and disagrees citing a run with the wind held the same.
- *Evidence:* E3 on a `competes-with` pair, E4, and E7 when siblings hold opposing signs.
- *Level cues:* tells which statement opposes theirs; restates the rival; refutes it with a run; grants
  the part that holds ("wind matters too, but with the same wind the slope still does") and keeps the
  rest. 3.1B, noticing a counterargument is beside the point, would need a deliberately irrelevant
  rival, which the statement bank does not have.

**3.2 Rely on evidence, data and facts over opinions.** Fit: partial, with a ceiling we built ourselves.
- *What it looks like here:* reasons that point at what a run showed, not at what the student believes.
- *Example:* "because the line went up faster in zone 1" against "because fire always goes up".
- *Evidence:* E5 (needs coding), E4.
- *The ceiling:* the card requires a cited run for agree and disagree. Every student therefore "uses
  evidence", and the indicator cannot discriminate. What still discriminates: whether the cited run is
  relevant (automatic), whether the "because" refers to it (coding), and whether the student cites a
  run in the thinking box when nothing requires it (automatic, with E8). See question Q3.

### Subskill 4: Logical Reasoning

**4.1 Draw specific conclusions from general statements.** Fit: strong.
- *What it looks like here:* the prediction frame is a deduction written down: a general idea, applied
  to one set-up, with a reason.
- *Example:* general idea "wind pushes fire"; prediction on A2P4 "If I raise the wind, then the burned
  area will increase because the wind carries the fire further"; then the run; then an answer that
  does or does not follow from what the run showed.
- *Evidence:* E2, then E1, then E3. Whether the prediction's direction matches the run's outcome is
  computable where the frame was used; this is a fact about the reasoning chain and need never be
  shown to the student as right or wrong.
- *Level cues:* predicts only when asked (the rubric's "with support"); predicts unaided in a familiar
  set-up; predicts for a set-up combining two variables; states the assumption behind the prediction.
  4.1B, recognising others' reasoning, is evidenced by responses to a sibling's sign.

**4.2 Recognize and avoid logical fallacies.** Fit: strong, in a narrow family of fallacies.
- *What it looks like here:* several approved misconception statements *are* fallacies stated plainly.
  - `ST-W-005` "If I change the terrain and the drought together, I can still tell which one made the
    difference" (confounded comparison).
  - `ST-W-010` "Wind helps a fire sometimes and not other times, so I cannot say wind makes it spread
    faster" (an argument from inconsistency).
  - `ST-W-013` "A fire is like a ball: it goes downhill faster than uphill" (false analogy).
  - `ST-X-003` as the owner edited it: "The line on the graph is a picture of what happened. If the
    line goes up, it means the fire went uphill."
- *Evidence:* recognising is E3 (disagrees) with E5 (says what is wrong). Avoiding is E1: the student's
  own comparisons are unconfounded, and they do not conclude from a single run.
- *Level cues:* disagrees without a reason; disagrees with a run; names what is wrong with the
  reasoning; avoids the same fallacy in their own later comparisons.

### Summary

| Indicator | Fit | Mostly automatic from the record | Needs text coding |
|---|---|---|---|
| 1.1 Questions | Partial | Wonder count, timing, assistance | Quality of the question |
| 1.2 Multiple credible sources | Strong | Yes | No |
| 1.3 Fact-checking | Strong | Yes (sequence) | No |
| 2.1 Synthesis | Partial | Only with two-run citation | Yes |
| 2.2 Evidence strength | Strong | Choice of run | The explanation |
| 3.1 Counterarguments | Strong | Response to rival pairs | Quality of the response |
| 3.2 Facts over opinions | Partial | Relevance; unprompted citing | Yes |
| 4.1 Deduction | Strong | Prediction, outcome, answer chain | The stated reason |
| 4.2 Fallacies | Strong (narrow) | Avoidance in own runs | Naming the fallacy |

Five of nine indicators can be evidenced largely without reading any student text. That is the
practical difference from the essay study, where everything had to be read.

## 5. Incentivizing: moves that create the opportunity

None of these scores or judges a response. Each creates a moment in which the subskill can appear.

| Move | Opens | Status |
|---|---|---|
| Pose a statement with three responses | 1.3, 3.1, 4.2 | Plan 007, in progress |
| Offer Wonder, with a prediction before the run | 1.1, 4.1 | Plan 007, in progress |
| Require a cited run to agree or disagree | 2.2 (and caps 3.2) | Plan 007 |
| Pose a knowledge statement beside its rival | 3.1 | Plan 007 T5 prefers these pairs |
| Pose a *true* statement and see whether it is tested | 1.3B | Possible now: 53 approved statements include knowledge ones |
| Siblings hold opposing signs; the student picks and may switch | 3.1, 4.1B | Plan 008 |
| Ask "which run shows that?" at the ask rung | 2.2, 3.2 | The approved ask wordings include this kind |
| Let the student cite two runs | 2.1 | Not planned; see O4 |
| Ask how sure the student is, before and after a run | Calibration (below) | Not planned; see O5 |

**Calibration.** The EDM paper opens with a definition from Pasquinelli and colleagues: critical thinking
is assessing the quality of information and, as a consequence, "calibrating one's confidence in order
to act upon such information". The Carnegie–ETS rubric has no indicator for confidence. A single
"how sure are you?" before a run and after it would show whether confidence moves with evidence,
which is arguably the core of the construct and cheap to collect.

## 6. Extracting: from the record to the rubric

A suggested shape, in three layers, each usable without the next.

1. **An evidence packet per student per indicator.** For each indicator, the record entries that bear on
   it, with their sequence numbers, pages and assistance states: no level, no number. This is the same
   shape as plan 007's idea-level state (a list of evidence items per node), turned ninety degrees:
   items per critical thinking indicator. It respects the standing no-score rule as it stands.
2. **Record-derived descriptors.** Facts that need no reading: "tested the statement before answering",
   "cited a run from a fair pair", "predicted before running, unaided". Deterministic and replayable.
3. **Level judgements, by people first.** A rubric adapted from the progression to our evidence (as the
   paper adapted it to essays), two human coders on a sample, agreement measured per indicator before
   any model is involved. Only then a model, with the rubric text and a required justification, both
   of which the paper found necessary for anything it had not been trained on.

The paper's cautions apply directly: report agreement per indicator, never a single figure; record "no
opportunity" separately from the lowest level; and expect free-text indicators (2.1, 3.2) to be the
least reliable.

## 7. Open questions and suggested opportunities

Each has a comment field in the HTML companion.

### Questions

- **Q1. Levels and the no-score rule.** Plan 007 forbids any score, verdict or number on a student's
  response or idea. A progression level (Exploring to Extending) is a rating of the student. Is the
  intent that levels are assigned only offline, for research and evaluation, and never shown to a
  student or stored in the learner state? Or should the rule be revisited for critical thinking?

  _Your comment:_

- **Q2. Which indicators first.** I would start with 1.3, 2.2, 3.1, 4.1 and 4.2: strong fit, mostly
  automatic, and served by what plan 007 is already building. Agree, or is a different set more useful
  to you?

  _Your comment:_

- **Q3. The citation requirement caps "facts over opinions".** Because agree and disagree must cite a
  run, nobody can be seen choosing evidence over opinion. Should a student be allowed to answer
  without a run (recorded as such), so the choice becomes visible? It trades a pedagogical push for
  measurement.

  _Your comment:_

- **Q4. Who is this evaluation for?** Research on the activity, feedback to a teacher, a signal to the
  engine about what to pose next, or a credential-style report in the Carnegie sense? The answer
  changes how much reliability is needed and what may be shown to whom.

  _Your comment:_

- **Q5. Age band.** The progression was written for high school. The essay study used grades 6 to 12 and
  found the top level almost empty. Which grades do we expect, and should the level cues in section 4
  be rewritten for them?

  _Your comment:_

- **Q6. Runs as "sources".** Section 2 treats a run as a source of information and a fair test as a
  credible one. Is that translation acceptable to you and to people who know the progression, or does
  it stretch indicator 1.2 too far?

  _Your comment:_

- **Q7. Reading student text.** Four indicators need the thinking box read and coded. A hosted model
  means sending student text out, which no plan allows today, and a typed name is not detected. A
  locally run open-weight model avoids that and did best in the paper. Is either acceptable, and
  when?

  _Your comment:_

- **Q8. Human coding.** Who would code a first sample, how many sessions, and what agreement is enough?
  The paper accepted 0.6; the usual bar is 0.8.

  _Your comment:_

- **Q9. Flood and Connected Bio.** Everything automatic above depends on run and fact derivation, which
  exists only for wildfire. Is critical thinking evidence a reason to bring those two forward?

  _Your comment:_

### Suggested opportunities

- **O1. Use the assistance state as the progression's "with support" dimension.** We already record it
  on every piece of evidence. It would let us say "did this unaided" against "did this after an ask",
  which the rubric's first two levels turn on.

  _Your comment:_

- **O2. Evidence packets per indicator** (section 6, layer 1), built on plan 007's idea-state code. No
  levels, no numbers, and it would show quickly which indicators our sessions actually populate.

  _Your comment:_

- **O3. Pose true statements on purpose, and watch whether they get tested.** It is the only route to
  indicator 1.3B, and it costs nothing beyond a policy choice in plan 007's T5.

  _Your comment:_

- **O4. Let a student cite two runs.** Without it, synthesis (2.1) has no formal opportunity. Plan 005
  (saved runs) is the natural home.

  _Your comment:_

- **O5. Ask "how sure are you?" before and after a run.** One tap each. It would give calibration, which
  the paper's framing treats as central and the rubric omits.

  _Your comment:_

- **O6. Replay what we already have.** The offline replay over earlier student sessions (aggregate
  findings only, under the standing rule on that data) could report how often each automatic
  descriptor would have fired, before anything new is built.

  _Your comment:_

- **O7. Question capture (avatar-plan unit 17).** The curriculum's own questions are where students write
  arguments today, and the record does not see them. It would be the largest single source of text
  for indicators 2.1 and 3.2.

  _Your comment:_

- **O8. The other two progressions.** Collaboration and Communication share indicators with critical
  thinking (asking questions, engaging with differing ideas). The family's signs and a pair of
  students at one computer both bear on them. Worth a second pass?

  _Your comment:_

## Not verified

- The level each rubric cell belongs to was recovered from text positions, not from a rendered page; the
  three-cell "B" rows in particular should be checked against the PDF by eye.
- "Fit" ratings and level cues are my judgement. No student data was examined for this document, and
  none of the automatic descriptors has been run against a real session.
- The approved statement wordings quoted are from `packages/contracts/src/statements/wildfire.ts`.
