# C1 pilot: what the two coders disagreed on, why, and what changed (scheme C1-pilot-2)

Plan 015 (`docs/plans/2026-12-05-015-feat-flood-data-informed-scaffolding-plan.md`), unit C1, the pilot's adjudication.
Written 2026-12-05 by the C1 pilot adjudicator (Claude Opus 5.5) in worktree `~/.hazbot-worktrees/claims-map`, branch
`flood-chooser`. **Aggregates only:** no student's words, no text key, no id; a count of 1 to 4 is written "fewer than
5". Every example answer in this file is **INVENTED** and labelled so. The plan governs; where this file and the plan
differ, the plan wins. **Not reviewed by the owner.** Strength tags (plan 015): the agreement figures are **measured**;
the causes are **coded** by one reader (this adjudicator) and are not themselves checked by a second reader; the new
definitions are **inferred** and not yet measured (section 7 says how they will be).

## 1. What the pilot was

Two independent model coders coded the same 289 distinct texts (the pass-2 reliability-sample texts of six questions:
22268, 22293, 22295, 22327, 22358, 22376), each in its own sessions, with different batch groupings, under scheme
C0b-1. Pass A (`pilot-pass1`) was a Sonnet model, pass B (`pilot-pass2`) an Opus model. Every record of both passes was
valid. Agreement: `node tools/flood-data/c1-agreement.mjs --a pilot-pass1 --b pilot-pass2` (report on the data side,
`analysis/c1-agreement/pilot-pass1-vs-pilot-pass2/agreement.md`). Kappa is Cohen's; "prev." marks a field where one
value holds 90% or more of the codes, judged on Gwet's AC1 instead.

Because the two passes were different models, a disagreement can be a model difference as much as a wording problem.
The diagnosis below asks of each disagreeing text whether the wording **allows** both codes; a wording that two
different careful readers apply differently is a wording a coder of either model can apply differently.

## 2. Agreement in the pilot, per question and field (measured)

| Field | 22268 (n 49) | 22293 (n 46) | 22295 (n 48) | 22327 (n 50) | 22358 (n 48) | 22376 (n 48) |
|---|---|---|---|---|---|---|
| response_status κ | 1.00 (prev.) | 1.00 (prev.) | 1.00 | 1.00 (prev.) | 0.89 | AC1 1.00 (prev.) |
| correctness κ (5 levels) | 0.77 | 0.83 | 0.83 | 0.82 | 0.92 | 0.76 |
| claims, macro κ (4-way) | 0.91 | 0.86 | 0.78 | 0.88 | 0.91 | 0.93 |
| misconceptions, macro AC1 | 0.96 | 0.97 | 0.97 | 0.97 | 1.00 | 0.98 |
| completeness, macro κ | 0.82 | 0.93 | 0.89 | 0.71 (P1 0.29) | 0.89 | 0.90 |
| **support κ** | 0.96 | 1.00 | **0.64** | **0.53** | **0.32** | 0.72 |
| mechanism_stated κ | 1.00 | 1.00 | **0.34** | 0.61 | 0.75 | 0.79 |
| factors_named, macro κ | 0.79 (map-or-time 0.00) | 0.64 | 0.77 | 0.51 | 0.72 | 0.41 (people-and-property 0.24) |
| reasoning, macro κ | 0.39 | 0.18 | 0.66 | 0.68 | 0.47 | 0.42 |
| ct_evidence, macro κ | 0.82 | 1.00 | 0.89 | 0.78 | 0.79 | 0.72 |
| question fields | relation_form 0.81 | none | risk_basis 0.83; area 0.74 | m2 basis 0.77 | hospital 0.79; across 0.90 | university_flooded 0.56 |
| coder_confidence κ | 0.57 | 0.50 | 0.54 | 0.67 | 0.63 | 0.31 |

Correctness and claims, the fields the question verdict and Stage D rest on, are reliable on all six questions.
`support` fails on exactly the three questions whose answers report a run (22358, 22327, 22295), which is where the
owner's evidence tiers need it most.

Marginals that show the split (pass A · pass B): `support` on 22358: `cites-own-run` 7 · 25, `assertion-only` 22 · 13,
`none` 10 · 5, `mechanism-only` 8 · fewer than 5. On 22327: `mechanism-only` 17 · 27, `assertion-only` 23 · 13,
`cites-comparison` 5 · 8. On 22295: `mechanism-only` 10 · fewer than 5, `assertion-only` fewer than 5 · 12.
`mechanism_stated` on 22295: yes 18 · 7. `completeness.P1` on 22327: yes 39 · 22. `factors_named[map-or-time-period]` on
22268: 0 · 14; `[people-and-property]` on 22376: 44 · 29. `reasoning[judge-risk]` on 22293: 0 · 36; `[observe-report]`
on 22358: 8 · 29; `[explain-cause]` on 22376: 0 · 20; `[recall]` on 22293: 10 · 0.

## 3. Diagnosis: the cause of each disagreement (coded by the adjudicator)

Each disagreeing text was read with both coders' codes and given one cause: (W) the scheme's wording allows both
readings; (M) one coder misapplied a rule that is clear; (B) the answer is genuinely borderline under a clear rule;
(S) the field cannot be coded reliably from such short text. Counts are texts.

### 3.1 `support`

**22358 (25 disagreeing texts): W 25.**

| Kind of answer (described, not quoted) | Texts | Codes A · B | Cause, and the sentence |
|---|---|---|---|
| A past-tense statement of what happened at the hospital and/or across the river (that the levees protected one place and another flooded), naming no setting, number, display or "I"; fewer than 5 name a bank or district | 15 | `assertion-only` · `cites-own-run` | W: SCHEME 7, `cites-own-run` "refers to something the student did or saw in a simulation they operated: ... an outcome ... their levees". Reading 1: stating the outcome of the student's own levee placement **is** referring to what they saw (the only place it could be seen is their run; C0b had already ruled so for 22390). Reading 2: the answer must point at the run ("in my run", "the snapshot shows"); otherwise the outcome statement is the claim itself, so `assertion-only`. |
| The same kind of past-tense outcome report, plus a stated mechanism (water held back and sent to the other bank) | fewer than 5 (3) | `mechanism-only` · `cites-own-run` | W: the same sentence; pass A then fell through the precedence to the mechanism. |
| Text about levees in a real city elsewhere, a description of map shading, or an unplaceable phrase (correctness off-topic or cannot-tell) | 5 | `none` · `assertion-only` (one `mechanism-only`) | W: `none` is "nothing codable (set automatically by the non-substantive statuses)": one reading makes it the status's value only, the other also applies it to substantive text that bears on nothing. |
| A general present-tense statement that location matters, with a vague reason (near water, high or low ground) | fewer than 5 (2) | `mechanism-only` · `assertion-only` | W: `mechanism-only` "explains why or how (a cause, a process)": a vague location reason is "a cause" on one reading and not "a process" on the other. |

None of the 22358 disagreements was the "it worked" kind or a present-tense rule that could be read either way: they
were overwhelmingly one kind, a plain report of the run's outcome with no source named.

**22327 (16): W 15, B fewer than 5 (1).** A cause named with no process (development or built surfaces named as the reason flooding is likelier,
with nothing about the water): 10, `assertion-only` · `mechanism-only` (W, the same "a cause, a process" sentence).
The two times' flooding compared as a stated fact without saying it was seen: fewer than 5 (2), `assertion-only` ·
`cites-comparison` (W: "compares two or more runs or conditions ... by what each showed": does "showed" require the
showing to be stated?). The two maps compared by how built-up they are, not by flooding: fewer than 5 (1),
`cites-given-material` · `cites-comparison` (B). "The map" named without saying which: fewer than 5 (1),
`cites-given-material` · `cites-own-run` (W: the page has a given map and the student's own run; the scheme does not
say which a bare "the map" is). Off-topic substantive text: fewer than 5 (2), `none` · `assertion-only` (W, as above).

**22295 (12): W 11, B fewer than 5 (1).** A gauge's or area's water stated as a fact (present tense about the water at
one place, or past tense about where it flooded most) with no source: 5, `cites-own-run` · `assertion-only` in fewer than 5 and the
reverse in fewer than 5 (W, the own-run sentence). A risk reason about what is there (property that could be damaged): 5, `mechanism-only` · `assertion-only` (W, the mechanism sentence). A one-word answer: fewer than 5,
`assertion-only` · `none` (W, the `none` sentence). An implicit comparison of two gauges' water: fewer than 5 (B).

For completeness: 22376 had 8 `support` disagreements (predictions with "would" or "could" read as a report: fewer than
5; the mechanism sentence: fewer than 5; one-word answers, `none` sentence: fewer than 5; one record whose `support`
contradicted its own `mechanism_stated`: fewer than 5, M), and 22268 one (B).

**Totals for the three run-dependent questions: 53 disagreeing texts; W 51, B 2, M 0, S 0.** No disagreement came
from text too short to code: the short answers were coded alike by both, or differed only through the `none` sentence.

### 3.2 The other fields

| Field | Question | Disagreeing texts | Cause | What the two readings were |
|---|---|---|---|---|
| `mechanism_stated` | 22295 | 13 | W 13 | Pass A counted a reason for risk (property there to be damaged; fewer than 5 of them a flood's consequence) as "why"; pass B required a physical process. One text the other way (a factor named as the cause). Sentence: SCHEME 7, "explains why or how (a cause, a process)". |
| `mechanism_stated` | 22327 | 10 | W 10 | Pass B counted a cause named with its effect (development or pavement given as the reason, nothing about the water) as a mechanism; pass A did not. Same sentence. |
| `completeness.P1` ("which time is at greater risk") | 22327 | 19 | W 16, B fewer than 5 (2), M fewer than 5 (1) | Pass A credited the part from the paired choice when the text named no time; pass B only from the text. Sentence: SCHEME 1 (C0b), "when the text names none, read it as explaining the paired choice" — said for correctness, silent on completeness. The two borderline texts name both times but say which floods more, not which is at greater risk; the misapplied one names a time and was marked absent. |
| `factors_named[map-or-time-period]` | 22268 | 14 | M 14 (rule clear, rule wrong) | Every one names the town only as the setting, mostly repeating the prompt's frame. The table literally lists the town's name, so pass B applied it; pass A applied the field's purpose (a factor). The rule was clear and pass A departed from it; the rule itself does not serve the field. |
| `factors_named[people-and-property]` | 22376 | 15 | W 15 | The prompt names the people; the texts refer to them by a pronoun or only by an activity (getting there, classes). Sentence: "named when the answer mentions people ... as what is at stake": named by a pronoun or not? |
| `question_fields.university_flooded_reported` | 22376 | 10 | W 8, B fewer than 5 (2) | Pass B read closure of the campus or possible damage to buildings as saying the university flooded; pass A did not. Sentence: "What the text says about the university itself." The two borderline ones speak of people reaching or being on the campus, not of water. |
| `reasoning` | all six | 22293 `judge-risk` 36 and `recall` 10; 22358 `observe-report` 21; 22376 `explain-cause` 20; smaller splits elsewhere | W (category overlap) | A likelihood statement is also a risk judgement; a consequence chain is also a cause; a report of the run's outcome is also an observation; a textbook-like sentence is "recall" for one reader and an explanation for the other. No kind has a test. |
| `coder_confidence` | all six | 21 to 25% of texts per question | S | A coder's own hesitation: nothing in the text tells a second coder what the first felt. |

## 4. Decisions and what changed

The reading chosen for each is the one that (1) best serves the owner's purpose, to know whether a student's stated
claim rests on something they actually did or saw in the simulation (plan 015, "Owner's direction on evidence from
unfinished runs": exposed, attended, attested), and (2) a coder can apply from observable features of the text.

### 4.1 `support`: split into four coded parts; `support` is derived

**Before (C0b-1).** One value, by precedence: `cites-comparison` (compares two or more runs or conditions by what each
showed); `cites-own-run` (refers to something the student did or saw in a simulation they operated: a setting, an
outcome, a number, the graph, a gauge, the map, their snapshot, their levees; "the model showed" counts);
`cites-given-material`; `mechanism-only` (no evidence, but explains why or how: a cause, a process); `assertion-only`;
`none` (nothing codable, set automatically by the non-substantive statuses).

**After (C1-pilot-2; SCHEME.md section 7 in full).** The coder answers, in order, from the text's own words:

0. Status not substantive, `refers-elsewhere`, or correctness `off-topic-or-blank`: all parts off. Stop.
1. `reports_observation` (yes/no): the text (a) points at a display or an action and says what it showed or what
   happened, or (b) gives a number or reading taken from a display, or (c) states an **outcome** (flooded, stayed dry,
   was reached, rose, overflowed, acres, days, more or less water) as a fact in a particular case: past tense, or present
   tense about one named place, gauge, bank, map or setting. No for general rules, if/when rules, predictions and
   hypotheticals, likelihood or risk or possible damage, features of a place, real places elsewhere, and fragments
   whose tense cannot be read.
2. `names_source` (`simulation` / `given-material` / `none`), only if 1 is yes: does the text name where it was seen?
   A bare "the map" or "the snapshot" is the simulation unless the rubric's `support_note` says the page gave it.
3. `compares_conditions` (yes/no), only if 1 is yes: the reported outcomes belong to two or more conditions differing
   in a setting, a map or time period, or levees (or the own run against a given picture), each stated or one stated
   relative to the other. Places within one run are not conditions.
4. `mechanism_stated` (yes/no), on its own: the text states what the water or ground does or cannot do between cause
   and outcome (or, for impacts, the flood's link to the impact). A cause named with its outcome, a restated outcome, or
   a reason about what is there is not a mechanism.

`support` is then computed (`deriveSupport` in `tools/flood-data/c1-validate.mjs`; `support_derivation` in
`scheme.json`): `none` (step 0) > `cites-comparison` (3) > `cites-given-material` (1 with source given) >
`cites-own-run` (1) > `mechanism-only` (4) > `assertion-only`, each only if the rubric allows it. All six values are
kept; nothing downstream changes its field name or its values. `c1-merge.mjs` writes the derived `support` into every
merged record; `c1-agreement.mjs` reports agreement on it and on each part.

**Why this reading.** The 18 texts of the main 22358 kind state the outcome of the student's own levee placement; the
only place they could have seen it is their run, and D1 can check the stated outcome against the logged run. That is
the owner's "attested ... answered about it in words that match". Calling them `assertion-only` would put them with
general rules learned from the page, which is the distinction the owner asked us not to lose. C0b had already ruled the
same for 22390. The stricter reading is not lost: `names_source` `simulation` marks the answers that name the run or a
display, so D1 can report the two attestation strengths separately (proposal for D1, not decided here: `names_source`
`simulation` = attested with a named source; `reports_observation` yes with `names_source` `none` = attested in
matching words, confirmed only where the stated outcome matches the log; `mechanism-only` and `assertion-only` = a claim
with nothing attested).

**Why a split, not a better precedence list.** Every 22358, 22327 and 22295 disagreement was a disagreement about one
feature (is this an outcome report? is this a mechanism? is this "nothing"?) that the single field forced the coder to
resolve together with the others. Each part is now a yes/no on one observable feature, so a coder disagreement on one
feature no longer moves the whole value, and the agreement report shows which feature two coders read differently.

**What the new procedure does to the pilot's kinds (inferred, not measured):** past-tense outcome reports (18 on 22358,
5 on 22295) are step 1 (c) yes; stated comparisons of the two times' flooding (22327) are step 3 yes; off-topic text is
step 0; causes named without a process (10 on 22327) and risk reasons (5 on 22295) are step 4 no.

**Invented illustrations** (none is a real answer):

| Invented answer | 1 | 2 | 3 | 4 | derived |
|---|---|---|---|---|---|
| "In my run the levee kept the school dry but the other bank got more water." | yes | simulation | no | no | `cites-own-run` |
| "The school stayed dry and the far bank flooded." | yes | none | no | no | `cites-own-run` |
| "Levees keep water away from whatever is behind them." | no | none | no | no | `assertion-only` |
| "The levee blocked the water so it had to spill onto the far bank." | yes | none | no | yes | `cites-own-run` |
| "Paved ground means more flooding." | no | none | no | no | `assertion-only` |
| "Rain cannot soak into pavement, so it runs off into the river and it floods." | no | none | no | yes | `mechanism-only` |
| "My run on the newer map left far more fields under water than the older map's picture." | yes | simulation | yes | no | `cites-comparison` |
| "The town could be damaged because there are more homes there." | no | none | no | no | `assertion-only` |

### 4.2 `mechanism_stated`

**Before:** "explains why or how (a cause, a process)", used both as its own yes/no and inside `support`.
**After:** yes only when the text contains a cause, an outcome and **a stated step of what the water or ground does or
cannot do** between them (soaks in or cannot, absorbed, saturated, runs off, flows, pools, held back, pushed or sent
elsewhere, nowhere to go, overflows because the bank is low or the river full, the levee raises the bank); for impacts,
the stated link between the flood and the impact (invented: "the bridge is under water, so nobody can get to work").
No for a cause named with its outcome (invented: "more pavement, so more flooding"), a restated outcome (invented: "the
wall stopped the water reaching the shop"), a reason about what is there (invented: "more houses to be damaged"), or a
technical word alone. This fixes the 23 disagreements on 22295 and 22327 in the direction of the stricter reading,
because the store's mechanism claims (ST-F-034 saturation, ST-F-035 runoff, ST-F-036 bank height) are about exactly
that step, and naming a cause is already captured by the claims and `factors_named`.

### 4.3 Completeness parts

**Before:** a part is "present yes or no"; C0b's paired-choice rule was written for correctness only and was silent here.
**After:** a part is present only when the **text** states it; the paired choice never supplies a part; an implication
counts only where the rubric names it (22358's C0b rule on the link to the levees' location stays). Rubric 22327's P1
now lists the time words that count. Pilot effect (inferred): the 16 W texts on 22327 P1 become absent.

### 4.4 `factors_named`

**Before:** named "when the answer mentions" the listed words, with the town names under `map-or-time-period`.
**After:** only a word in the text itself counts, never the prompt, the paired choice or a pronoun.
`map-or-time-period` needs **two** maps or times set against each other, or an outcome said to differ because of which
map or time; one place named as the setting is not it (the 14 texts on 22268 become no). `people-and-property` needs a
**noun** for people or built property; a pronoun or an activity alone is not enough (most of the 15 texts on 22376
become no).

### 4.5 `university_flooded_reported` (22376)

**After:** `flooded` only when the text says the water reaches the university, the campus or its buildings (any tense
or modal); `not-flooded` when it says they stay dry or are outside the flood, or people on the campus are not affected
by the water; damage, closure, cancelled classes and whether people can get there are `not-stated`.

### 4.6 `reasoning`: dropped from coding

Rescue by a smaller closed list was considered and rejected: every kind that two coders could separate with a test is
now one of the support parts (`observe-report` = `reports_observation`; `compare-runs` = `compares_conditions`;
`interpret-display` = step 1 (a) or (b) with `names_source` `simulation`; `explain-cause` = `mechanism_stated`), and the
rest (`predict`, `judge-risk`, `design-decide`, `explain-consequence`, `rate-certainty`) follow from what the question
asks, which each rubric already carries as A1's `reasoning_expected`, together with correctness and the claims. Coding
them again would measure coder habits (pass B marked `judge-risk` on 36 of 46 answers to a question about the water
table; pass A on none). The field is removed from the record; `scheme.json` keeps the list as the vocabulary of
`reasoning_expected`. A later unit that needs a reasoning profile derives it.

### 4.7 `coder_confidence`: kept, not compared

Kept in the record as the coder's own aid (it marks codes to look at first in adjudication, and is counted per
question in `C1-responses.md`), but removed from `c1-agreement.mjs` (`scheme.json` `agreement_excludes`). It has no
reading in the text that a second coder could check.

## 5. Files changed (repository; nothing staged or committed)

| File | Change |
|---|---|
| `tools/flood-data/rubrics/SCHEME.md` | Header note; record table (19 fields); section 2 status rules; section 6 completeness rule; section 7 rewritten (the procedure, derivation, invented illustrations, factor rules); section 8 reasoning not coded; section 10 support from the derived value; section 12 confidence not compared; section 13 the pilot. Also (coordinator's request) ST-F-040 described as a held draft, not a statement. |
| `tools/flood-data/rubrics/scheme.json` | Version `C1-pilot-2`; `names_source`; `support_derivation`; `reasoning_coded: false`; `coded_fields`; `agreement_excludes`. |
| `tools/flood-data/rubrics/content-open.mjs` | A `C1P2` block: `support_note` for 22268, 22295, 22327, 22358, 22376 (which displays are the student's simulation, which are given, and the pilot's hard cases); 22327 P1 wording; 22376 `university_flooded_reported` definition; those five rubrics at version `C1-pilot-2`. Rebuilt: their `managed_interactive_*.json` and `docs/analysis/flood-data/C0-rubrics.md`. 22293 unchanged. |
| `tools/flood-data/rubrics/prov-aliases.json`, `provisional-claims.json` | ST-F-040 removed from `PROV-C3`'s related ids (owner hold; coordinator's request). |
| `tools/flood-data/c1-coder-instructions.md` | The record without `support` and `reasoning`; the four parts in order; the completeness and factor rules; confidence is the coder's aid. |
| `tools/flood-data/c1-validate.mjs` | `FIELDS` (19); `deriveSupport`; checks: `names_source` allowed by the rubric; parts off when nothing is coded or off-topic; no source or comparison without a reported observation. |
| `tools/flood-data/c1-agreement.mjs` | Derived `support` and each part compared; `reasoning` and `coder_confidence` not compared; headline table adds `reports_observation` and `mechanism` κ. |
| `tools/flood-data/c1-merge.mjs` | Blank record with the parts; derived `support` written into every merged record. |
| `tools/flood-data/c1-smoke.mjs` | Invented codes in the new fields; checks for the derivation, the derived-support disagreement, confidence not compared, a source without observation rejected, merged records carrying `support`: 39 of 39. |
| `tools/flood-data/c1-batch.mjs` | `--pilot q:n`, `--pilot-fresh`, `--pilot-name pilotN`; record-size estimate with the new fields. |

Checks: `node tools/flood-data/rubrics/build.mjs` (66 rubrics) and `check.mjs` exit 0; `node tools/flood-data/c1-smoke.mjs`
39 of 39.

**Consequence for the existing pilot codes:** the 289 records of each pilot pass no longer validate (they lack the three
new fields and carry `support` and `reasoning`), so `c1-agreement.mjs --a pilot-pass1 --b pilot-pass2` now counts them
all invalid. The pilot's agreement report on the data side stays as written; this file's section 2 is its record.

## 6. Adjudication of the fields that stay

Written on the data side to `analysis/codes/adjudication/<q>.jsonl` (format of `docs/completion/015-C1-harness.md`):
every pilot text with a disagreement on `response_status`, `correctness` or a claim, decided by the rubric.

| Q | texts adjudicated | field values set |
|---|---|---|
| 22268 | 8 | 9 |
| 22293 | 8 | 11 |
| 22295 | 11 | 14 |
| 22327 | 14 | 18 |
| 22358 | 9 | 10 |
| 22376 | 4 | 5 |
| all | 54 | 67 |

The decision matched pass A on 14 texts, pass B on 37, and neither or a mix on fewer than 5 (3; for fewer than 5 claim
values neither pass's value was right by the rubric, for example a statement of the low-water-table end of the claim
read by one pass as a denial and by the other as a hedge). The recurring rubric points: the C0b rule that a statement
of more people affected only because a bigger area floods is an extent reason (22327, fewer than 5 times it moved a
`correct` to `partially-correct`); the 22268 C0b rule that the dependence must be stated (a less-likely short storm is
not a non-flooding one); a report of one's own run is not a general denial (22358).

`support` and every redefined field (`mechanism_stated`, the support parts, completeness, `factors_named`,
`university_flooded_reported`) were **not** adjudicated: they will be recoded under the new definitions.

How these lines are used: `c1-merge.mjs` applies them to the **pass-1** record of the same text key, after the full
pass 1 has coded it (the pilot texts are pass-1 texts). If that record is then invalid with the set value (for example
pass 1 codes the text with a status that forbids the value), the merge rejects the line and exits 1; the full-run
adjudicator then decides again. A later line for the same key in the same file overrides an earlier one.

## 7. The re-pilot (prepared; not run)

**Question it answers:** does the C1-pilot-2 procedure reach kappa 0.6 on `support` on the run-dependent questions
without breaking it elsewhere? **On fresh texts**, because the procedure was written by reading the pilot's 289 texts;
measuring it on them would flatter it.

- **Batches:** `node tools/flood-data/c1-batch.mjs --pilot 22358:40,22327:40,22295:40,22268:20,22293:20,22376:20
  --pilot-fresh --pilot-name pilot2` (run 2026-12-05; deterministic). Manifests:
  `/Users/chaddorsey/hazbot-data/flood/analysis/c1-batches/pilot2-pass1/manifest.json` and
  `/Users/chaddorsey/hazbot-data/flood/analysis/c1-batches/pilot2-pass2/manifest.json`; outputs go to
  `analysis/codes/pilot2-pass1/` and `pilot2-pass2/`.
- **Texts:** 180 distinct texts, the same in both passes: 40 each on 22358, 22327, 22295 (13 + 13 + 14 by length
  tercile) and 20 each on 22268, 22293, 22376 (6 + 7 + 7). None is in the pass-2 sample (so none was in the first
  pilot), none was written only by development students. One batch per question per pass (6 batches per pass), shuffled
  differently in the two passes. All other batch files were byte-identical before and after the run; the pass-1 and
  pass-2 manifests now say scheme `C1-pilot-2`.
- **Both passes code full records** (the validator requires every field); the judgement is on the fields below.
  Estimated tokens (characters / 4): about 105k input and 36k output per pass.
- **Coders:** the same model assignment the full coding will use; if that is still Sonnet for pass 1 and Opus for pass
  2, keep it, so the re-pilot measures the disagreement the full run will have.
- **Then:** `node tools/flood-data/c1-agreement.mjs --a pilot2-pass1 --b pilot2-pass2`.

**Good enough (each checkable from `agreement.json` of `pilot2-pass1-vs-pilot2-pass2`, judged statistic = kappa, or AC1
where marked "prev."):**

1. `support` (derived) judged statistic ≥ 0.60 on each of 22358, 22327 and 22295.
2. `support` judged statistic ≥ 0.60 on each of 22268, 22293 and 22376 (they were 0.96, 1.00 and 0.72).
3. `reports_observation` and `mechanism_stated` judged statistic ≥ 0.60 on each of the six questions.
4. `completeness.P1` on 22327, `factors_named[map-or-time-period]` on 22268, `factors_named[people-and-property]` on
   22376 and `question_fields.university_flooded_reported` on 22376: judged statistic ≥ 0.60 (or the value unused by
   both passes).
5. Regression: correctness judged statistic ≥ 0.60 on all six (the pilot had 0.76 to 0.92), and the claims macro kappa
   (4-way) not below 0.6 on any question.
6. Validity: `node tools/flood-data/c1-validate.mjs --pass pilot2-pass1 --require-all` and the same for `pilot2-pass2`
   exit 0.

With 40 texts a kappa has a standard error of roughly 0.1, so criterion 1 is a point-estimate rule, not a confidence
bound; with 20 texts criteria 2 to 4 on the three short-sample questions are coarse checks against breakage. If 1 fails
on one question, the disagreement list of the re-pilot says which part (step 1, 2, 3 or 4) the coders read differently;
that part's test is what to fix, not the derivation. If `support` fails on two or more of the three, the honest
conclusion is that "does the answer rest on the run" cannot be coded reliably from these texts by model coders, and D1
should rest the evidence tiers on the logs alone for those questions.

## 8. Not verified

- The causes in section 3 are one reader's classification; no second reader checked them.
- The new definitions have not been applied by any coder; section 4's "pilot effect" lines are the adjudicator's
  expectation, not a measurement.
- The adjudicated values are one adjudicator's; they were not reviewed. They are stored per text key and will meet the
  full pass 1's records only later.
- Whether a pilot or full-run coder can follow the longer instructions (about 11k characters now, from about 8k) within
  one session was not tried.
- Whether D1 should treat an unsourced outcome report as attested evidence is a proposal for D1 and the owner, not a
  decision made here.
