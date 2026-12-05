# The common code scheme for flood answers (plan 015, unit C0)

Plan 015 unit C0, drafting half. Written 2026-12-05 by the C0 agent (Claude Opus 5.5) in worktree
`~/.hazbot-worktrees/claims-map`, branch `flood-chooser`. **Written from curriculum sources only, before any student
answer was read.** Revised once by unit C0b (2026-12-05) after trying the open and image rubrics on a development sample
of 30 students' real answers: the changes to this file are marked "C0b" and are recorded, with counts and without quoting
any answer, in `docs/analysis/flood-data/C0b-rubric-revision.md`. **Revised again after the C1 pilot (scheme version
C1-pilot-2, 2026-12-05):** two coders' codes of 289 real answers on six questions showed which definitions two careful
readers apply differently; the changes are marked "C1-pilot-2" below and recorded, with the agreement figures, the
diagnosis counts and the definitions before and after (no answer quoted), in `docs/analysis/flood-data/C1-pilot.md`.
In short: `support` is no longer coded but derived from four coded parts (section 7); `mechanism_stated`, `factors_named`
and completeness parts got operational tests; `reasoning` is no longer coded (section 8); `coder_confidence` is kept as a
coder's aid and left out of agreement (section 12). **NOT reviewed by the owner.**
Plan 015 governs; where this file and the plan differ, the plan wins.

Files in `tools/flood-data/rubrics/`:

| File | What it is |
|---|---|
| `SCHEME.md` | This file: what every code means and how a coder applies it. |
| `scheme.json` | The closed lists below, spelled exactly; `check.mjs` tests every rubric against it. |
| `provisional-claims.json` | A1's proposed claims C1 to C9 under ids `PROV-C1` .. `PROV-C9`, with their status. |
| `prov-aliases.json` | Plan 015 A2c (2026-12-05): `PROV-C1` .. `PROV-C5` -> the store ids they became, so codes written under the old ids can be read. |
| `content-open.mjs`, `content-mc.mjs` | The authored rubric content (the source). Edit these, then rebuild. |
| `build.mjs` | Merges the content with `tools/flood-data/question-map.json` (prompt, options, key, Teacher Edition text, page) and writes one `<answer_question_id>.json` per coded question, plus `docs/analysis/flood-data/C0-rubrics.md`. |
| `check.mjs` | The self-check (ids exist, coding list covered, closed lists respected). Exits 1 on any failure. |
| `managed_interactive_*.json` | The rubrics, one per coded question. Generated: do not edit by hand. |

Run from the repository root: `node tools/flood-data/rubrics/build.mjs && node tools/flood-data/rubrics/check.mjs`.
Both read only the repository. Neither reads anything under the data root.

## 0. What the codes are for

Two independent model coders apply a rubric to every final answer and every saved version of a coded question. The
codes are then joined (in later units) to what the student did in the simulation. The owner's aim is to "monitor their
claims in response to their interactions in a manner that ultimately scaffolds them into useful testing of claims in
ways that are supported by evidence from runs", and to infer "students' mental model state as inferred from their
responses and revisions". So a code says **what claim the student holds** and **what it rests on**, not only whether it
is right. Every code is a closed choice from a list below. Target agreement: Cohen's kappa of at least 0.6 per field
(a multi-select field is scored as one yes/no field per value).

## 1. The coding record (one per answer version)

A coder writes, for one version of one answer, exactly these fields. Codes are written only on the data side
(`/Users/chaddorsey/hazbot-data/flood/analysis/codes/`), keyed by learner run, question and version.

| Field | Values | One or many |
|---|---|---|
| `response_status` | `substantive`, `blank`, `dont-know`, `copied-prompt`, `refers-elsewhere`, `joke-or-refusal`, `non-english`, `image-text-absent` | one |
| `claims` | for **each** candidate claim the rubric lists: `asserted`, `denied`, `hedged`, `not-addressed` | one per claim |
| `misconceptions` | ids from the rubric's list, plus `other-wrong-idea` | many (or none) |
| `other_idea_note` | a short paraphrase in the coder's words, **never a quotation**; required with `other-wrong-idea` | text, optional |
| `correctness` | `correct`, `partially-correct`, `incorrect`, `off-topic-or-blank`, `cannot-tell` | one |
| `completeness` | for each part id in the rubric's checklist: present yes or no (C1-pilot-2: only what the text states, section 6) | one per part |
| `reports_observation` | yes or no (C1-pilot-2, section 7 step 1) | one |
| `names_source` | `simulation`, `given-material`, `none` (C1-pilot-2, section 7 step 2) | one |
| `compares_conditions` | yes or no (C1-pilot-2, section 7 step 3) | one |
| `mechanism_stated` | yes or no (C1-pilot-2: the test of section 7 step 4) | one |
| `factors_named` | `rain-amount`, `storm-length`, `water-table`, `land-shape`, `ground-cover`, `levees`, `map-or-time-period`, `people-and-property`, `river-flow-upstream`, `climate` | many |
| `single_cause_for_multi_factor` | `yes`, `no`, `not-applicable` (only `not-applicable` where the rubric says so) | one |
| `ct_evidence` | ids from the rubric's ct-evidence list | many (or none) |
| question-specific fields | as the rubric defines, each a closed list | as defined |
| `coder_confidence` | `high`, `low` (a coder's aid; not compared between coders, section 12) | one |
| `flag_personal_info` | yes or no | one |
| `reports_technical_problem` | yes or no (C0b) | one |

**C1-pilot-2: two fields are no longer written by a coder.** `support` (`cites-comparison`, `cites-own-run`,
`cites-given-material`, `mechanism-only`, `assertion-only`, `none`) keeps its six values and their meaning for every later
reader, but the tools **derive** it from the four parts above (section 7); `reasoning` (section 8) is dropped from coding.
A record therefore has 19 fields (`tools/flood-data/rubrics/scheme.json`, `coded_fields`).

**C0b: `reports_technical_problem`** is yes when the answer says the simulation, the model or an image did not work, lagged, would not play or could not be seen. It is coded whatever the response status (such answers are often `dont-know` or in another language). It exists so that unit D1 does not read such an answer as a misreading of a run; it occurred for more than one development student.

**C0b: reading an answer against its paired choice.** Many answers to "explain your answer" questions name no area, time or option: the student relies on the choice made in the paired question, which the coder is given. When the text names none, read it as explaining the paired choice, and judge correctness with that choice. When the text names a different one from the paired choice, code what the text says and add `other_idea_note: contradicts paired choice`.

**Code each version blind.** A coder codes each saved version on its own, without the codes of the other versions of
the same answer and without the student's other answers, except where a rubric names a **paired question** whose
choice is needed to read this answer (for example 22295 explains the choice made in 22300). Then the pair's choice is
supplied with the answer. Revision changes are computed from the code sets afterwards (section 10), never coded by
reading two versions side by side.

## 2. Response status, and what a coder does with awkward answers

Decide `response_status` first. Only `substantive` and `non-english` answers are coded further.

| Status | When | What else is coded |
|---|---|---|
| `blank` | empty, whitespace, punctuation only, or a single character | `correctness = off-topic-or-blank`, every claim `not-addressed`, the four support parts off (`reports_observation`, `compares_conditions`, `mechanism_stated` no; `names_source = none`; so `support` derives to `none`), every list empty, every part absent, `single_cause = not-applicable`. Nothing else. |
| `dont-know` | "I don't know", "not sure", "idk", "?" with nothing else | As `blank`. Kept apart from blank because "I do not know" is a statement about the student's state. |
| `copied-prompt` | the prompt's text, or its first sentence, or (C0b) the text of one of the question's options, copied with nothing added (allow changed capitals, punctuation, one or two words) | As `blank`. **A claim stated by the prompt is not the student's claim** (22250's prompt says more than one area flooded). If something is added to copied text, the status is `substantive` and only the added part is coded. |
| `refers-elsewhere` | "see above", "same as before", "look at my snapshot" with nothing else | `correctness = cannot-tell`; claims `not-addressed`; the four support parts off (`support` derives to `none`). The coder does not look up the other answer. |
| `joke-or-refusal` | a joke, an insult, a refusal, a nonsense string, a meme with no attempt at the question | As `blank`. **If a joke answer also carries a real claim about floods, the status is `substantive`** and the claim is coded; the joke is ignored. |
| `non-english` | the answer is in another language | Code it fully if the coder reads the language reliably; set `coder_confidence = low` if not sure. Never translate the answer into any output. If the coder cannot read it, status stays `non-english`, `correctness = cannot-tell`, claims `not-addressed`. |
| `image-text-absent` | image questions only: the drawing exists but there is no accompanying text | Not coded. Image questions code the text only; **the drawing is never coded** (it is not available as text, and judging a sketch would need a different reliability study). |
| `substantive` | everything else | Code every field. |

**One-word and very short answers** are `substantive` and are read against the prompt. A one-word answer can assert a
claim when the prompt supplies the frame: in 22269 ("Under which storm duration does heavy rain not lead to
flooding?") the answer "short" asserts ST-F-008 in that question's terms. Its support parts are all no (so `support`
derives to `assertion-only`) and most completeness parts are absent. A short answer that does not answer the question in the prompt's frame ("yes" to a
"why" question) is `correctness = incorrect` if it states something wrong, otherwise `partially-correct` only where
the rubric says so, otherwise `cannot-tell`.

**Spelling, grammar and typing errors** never change a code. Code what the student plainly means.

**C0b: generic or pasted text.** A noticeable share of development answers read as general text not written about this module: polished definitions, lists of causes for a real city or river elsewhere, an answer that belongs to another question, an assistant's boilerplate that answers nothing, or the same text in two questions. The coder never judges who wrote an answer and there is no status for it. Code what the text says, for this question: a general statement that bears on the question is coded like any other (it usually lacks the run evidence and the specifics the rubric asks for); text about another place or another question, and boilerplate that answers nothing, are `substantive` with `correctness = off-topic-or-blank`. A fragment cut off mid-sentence is coded on what it states.

## 3. `claims`: stance toward each candidate claim

Each rubric lists candidate claims: our approved statements (`ST-F-*`, from `docs/pedagogy/store/authored/statements-flood.json`)
that A1's question map ties to the question, and A1's proposed claims under provisional ids (section 4). Misconception
statements (ST-F-002, 005, 006, 009, 010, 012, 015, 016, 017, 020, 024, 029) are **not** candidate claims: they are
reached through the misconception field (section 5), and each misconception entry names its statement.

For each candidate claim the coder chooses one value. Each rubric states, in the question's own terms, what counts as
asserting and as denying that claim. The general rules:

- **`asserted`**: the answer states the claim's idea, in any words, as true (here, or in general). The rubric's
  `asserted_when` gives the minimum content. The answer need not use the statement's words. A claim can be asserted by
  a report of a run when the report is the claim ("the short storm did not flood" asserts, in 22269, that heavy rain
  needs a long enough storm).
- **`denied`**: the answer states the **opposite** of the claim (the rubric's `denied_when`). Not mentioning a claim is
  never a denial. A claim stated and a claim denied must never look alike: if the coder cannot tell which, the value
  is `hedged` with `coder_confidence = low`, never one of the two.
- **`hedged`**: the answer states the claim as only possible, partial or uncertain about the claim itself ("it might",
  "maybe", "probably", "I'm not sure but", "sometimes"), **or** it both asserts and denies the claim (then add
  `other_idea_note: contradictory`). The filler "I think" alone does **not** make a claim hedged. A modal that is part
  of the claim's own wording is not a hedge ("a levee **can** keep water away").
- **`not-addressed`**: anything else.
- **C0b: a hedge changes the stance, not the correctness**, unless the rubric says otherwise. On questions whose claim is itself a likelihood (will these areas flood again, could another big flood come soon, how might the levee have made it worse) "could", "possible", "a chance" and "likely" are the claim's own wording, not a hedge.
- **A report of what happened in the student's own run is not a general denial.** "My levees did not keep the hospital
  dry" reports one placement; it does not deny ST-F-019 ("a levee **can** keep water away"). Rubrics give such reports
  their own question-specific fields (for example `hospital_outcome_reported`), so later units can compare the report
  with the run itself.
- **Where a claim has no meaningful opposite in a question** (practice and certainty claims such as ST-F-007 and
  ST-F-018), the rubric says `denied: not applicable here`, and `denied` is never used for it.
- For "about" statements (representation, procedure, risk, certainty, the model's limits), `asserted` means the answer
  **states or enacts** the statement as the rubric describes (ST-F-018 is asserted when the answer gives a certainty
  and explains it with what the model showed).

## 4. Provisional claims (A1's C1 to C9)

Ids `PROV-C1` .. `PROV-C9`, defined in `provisional-claims.json`. **They are not store ids.**

- **`PROV-C1` .. `PROV-C5` were approved by the owner on 2026-12-05** as important and to be integrated into the claims
  framework (plan 015, "Owner's answers after unit A1"). Their store ids do not exist yet (unit A2b adds them). In these
  rubrics they are **first-class candidate claims**: each carries full asserting and denying criteria wherever a
  question can carry it, including some questions beyond A1's evidence list where an answer can plainly state it
  (each such use is marked `source: C0`). When A2b assigns ids, the rubrics are re-pointed by renaming only; no
  answer is recoded.
  - C1 a flood affects people beyond the flooded places; C2 saturation; C3 runoff on pavement; C4 a levee raises the
    bank; C5 recurrence as a likelihood, not a schedule.
  - **Renamed on 2026-12-05 (plan 015 unit A2c).** The owner approved the wording and the statements were entered in
    the store, so the rubrics now use the store ids: `PROV-C1` is ST-F-033, `PROV-C2` ST-F-034, `PROV-C3` ST-F-035,
    `PROV-C4` ST-F-036, `PROV-C5` ST-F-037 (status `entered-in-store` in `provisional-claims.json`). No answer was
    recoded. `prov-aliases.json` maps the old ids, so codes written under them before the rename can be read. The
    rivals ST-F-038 (MC-F-100yr-schedule) and ST-F-039 (MC-R-event-due) appear as the `statement` of those
    misconception entries in the open rubrics (the build reads it from the store). The owner-added ST-F-041 (bigger
    floods are rarer) is an extra indication on 22273 only, beside ST-F-037. ST-F-040 (floods come two ways) is **a held
    draft, not a statement**: the owner put it on hold (2026-12-05) and it was taken out of `statements-flood.json`, so
    it is on no rubric and no related list (it had been listed as related to `PROV-C3`).
- **`PROV-C6` .. `PROV-C9` are unapproved proposals.** They are codable so the data can show how often students state
  them; they carry the marker `proposal-not-approved` everywhere they appear. C6 green space as a buffer; C7 floods
  have benefits (on no coded question); C8 reading a gauge; C9 duration as an outcome.
- **C9 rule:** a statement that a flood lasts **longer** (on the present or future map) is coded under `PROV-C9` and
  **not** under ST-F-014 or ST-F-027, which say "bigger" and "worse". A statement that a flood is bigger (more acres,
  more area) goes under ST-F-014 or ST-F-027. So the owner can later fold duration into either claim without recoding.

## 5. `misconceptions`

Each rubric lists the misconception nodes (`MC-F-*`, `MC-R-*` from `misconceptions-flood.json`) an answer to that
question could show, with what each looks like in that question. The coder marks each one the answer shows. A
misconception is shown when the answer states or plainly relies on the idea; a hedged statement of it counts. When the
answer shows a wrong idea that is not on the list, the coder marks `other-wrong-idea` and writes `other_idea_note`: a
short paraphrase in the coder's own words (for example "says levees soak up water"). **The note never quotes the
answer.** A misconception and a denial of its counterpart claim are usually coded together; that is intended.

## 6. `correctness`

Against the question **as asked**, by the rubric's per-question criteria. The five levels:

- `correct`: meets the rubric's `correct` criteria.
- `partially-correct`: meets the rubric's `partially-correct` criteria (typically: right but incomplete, or right
  with a wrong part alongside).
- `incorrect`: states something the rubric marks wrong, or does not answer the question that was asked.
- `off-topic-or-blank`: set by `response_status` (blank, dont-know, copied-prompt, joke-or-refusal), or a substantive
  answer about something else entirely.
- `cannot-tell`: the answer is substantive but the coder cannot place it (vague pronouns with no referent, unreadable,
  `refers-elsewhere`).

Correctness modes in rubrics: `single` (one set of criteria); `two-readings` (an authoring problem makes two readings
defensible; the coder codes `correctness_by_reading` for each named reading, and `correctness` is left for the owner's
choice); for multiple choice and fill-in, `key`, `key-two-readings` and `no-key` (section 11).

**Runs that differ from the prescribed set-up.** Many questions assume the student ran the page's prescribed storm.
Coders never see the logs, so correctness is coded against the prescribed set-up and the Teacher Edition. Rubrics mark
such questions `run_dependent: true`; later units compare the answer with the student's own run before treating an
`incorrect` as a misreading.

**C1-pilot-2: completeness parts are what the text states.** A part is present only when the text itself states it, in
any words. The **paired choice never supplies a part**: it is used to read correctness (section 1, "reading an answer
against its paired choice"), not to fill the checklist. So in 22327 the part "which time is at greater risk" is present
only when the text names or points to a time or map as the one at greater risk (now, today, present, currently, past,
before, back then, used to, Silver City, Silverton, the old or new map); an answer that only gives reasons, under a
paired choice of Silver City now, has that part absent. An implication counts **only where the rubric names it** (for
example 22358's C0b rule that sending the water to the other bank implies the link to the levees' location). The pilot
had the two coders crediting such parts at 39 against 22 on one question.

## 7. What the answer rests on: four coded parts, and `support` derived from them (C1-pilot-2)

**Why this changed.** Until C1-pilot-2 a coder chose one `support` value by a precedence list. In the C1 pilot the two
coders agreed on it at kappa 0.32 (22358), 0.53 (22327) and 0.64 (22295), and the disagreements came from two sentences
two careful readers apply differently: whether an answer that states what happened (for example, in invented words,
"the levees kept the hospital dry and the other bank flooded") "refers to something the student saw in a simulation
they operated", and whether naming a cause ("because of the pavement") "explains why or how". The owner's evidence tiers
(plan 015, "Owner's direction on evidence from unfinished runs") need exactly that first distinction made the same way
every time. So the coder now answers four narrow questions about the text, in order, and the tools compute `support`
from the answers (`deriveSupport` in `tools/flood-data/c1-validate.mjs`). Record of the change, with counts:
`docs/analysis/flood-data/C1-pilot.md`.

**Read only the text.** Each step is decided from the words of the answer: never from the prompt, the paired choice,
the page, or what the student probably did. Tense, a named display, a number and a stated outcome are the features
looked for.

**Step 0. Nothing to rest on.** When `response_status` is not `substantive` (or `non-english` coded fully), or
`correctness` is `off-topic-or-blank` (the answer is about something else, another place or another question), all four
parts are off: `reports_observation` no, `names_source` `none`, `compares_conditions` no, `mechanism_stated` no. Stop.

**Step 1. `reports_observation` (yes or no): does the text report something seen or done in a particular case?** Yes
when ANY of the following holds for at least one statement in the text:

- (a) it **points at a display or an action** and says what it showed or what happened: the model, the simulation, the
  Flood Explorer, a run, the snapshot, the screenshot, the picture, the map, the graph, a gauge, the cross-section, a
  layer, the time slider; or "I saw", "I noticed", "I ran", "I placed", "I tested", "when I", "as we can see",
  "looking at";
- (b) it gives **a number or a reading taken from a display**: acres, days, a gauge or river-stage value, a line or a
  colour on the graph or map;
- (c) it states **an outcome as a fact that happened or is shown, in a particular case**: past tense, or present tense
  describing one particular place or set-up of this module (a named area, gauge, building, bank, map, time period or
  storm). An **outcome** is what the water did or how far it went: flooded, stayed dry, was reached, rose, overflowed,
  covered, so many acres, lasted so many days, more or less water than somewhere else.

No when every statement in the text is one of: a **general rule** (present tense about no particular case: "levees keep
water away from what is behind them", "urban areas flood more"); a **conditional or general "when"** (if, when,
whenever, the more ... the more); a **prediction or hypothetical** (will, would, could, might, may), unless it carries a
reading as in (b); a statement of **likelihood, risk, danger or possible damage** ("more likely to flood", "at greater
risk", "could be damaged"), which is not an outcome; a **feature of a place** that is not an outcome (has more buildings,
is low, is near the river, is undeveloped); a fact about **a real place elsewhere**. A cut-off fragment whose tense cannot
be read is no. Saying the simulation did not work is `reports_technical_problem`, not an observation.

**Step 2. `names_source` (`simulation`, `given-material`, `none`): does the text say where it saw it?** Only when step
1 is yes; otherwise `none`. `simulation`: the text names a display or an action of a simulation the student operated
(the Flood Explorer on any page, or the Lab water models on a2p5 and a3p2): the model, the simulation, a run, their
snapshot of the model, the model's map, graph, gauge, cross-section, layer or time slider, their levees, a setting they
chose ("when I set the storm to long"). `given-material`: the text names something the page gave: page text, a photo, a
video, a given picture or given snapshot, a map image, real data. `none`: it reports an outcome without naming where it
was seen. A bare "the map", "the graph" or "the snapshot" is the simulation, **unless the rubric's `support_note` says
the page gives that display**. A rubric whose `support_allowed` has no `cites-own-run` (no run possible yet) allows no
`simulation`; one without `cites-given-material` allows no `given-material`.

**Step 3. `compares_conditions` (yes or no): does the reported observation set two conditions side by side?** Only
when step 1 is yes; otherwise no. Yes when the reported outcomes belong to **two or more conditions that differ in a
setting** (rain amount, storm length, starting water level), **a map or time period**, or **the presence or placement of
levees**, or the student's run against a given picture of another condition; and the outcome of each condition is
stated, or one is stated relative to the other ("more acres flooded now than in the past"). Places within one run are
not conditions (gauge 1 against gauge 3 in the same run is no: step 1 alone). Features of two maps without an outcome
(more buildings now than then) are no.

**Step 4. `mechanism_stated` (yes or no): does the text say HOW the cause produces the outcome?** Decided on its own,
whatever steps 1 to 3 gave. Yes when the text contains a cause, an outcome, and **between them a stated step of what the
water or the ground does or cannot do**: soaks in, cannot soak in, is absorbed, the ground is full or saturated, runs
off, flows downhill, collects or pools, is held back, blocked, pushed or sent elsewhere, has nowhere to go, overflows the
bank because the bank is low or the river is full, the levee raises the bank. For questions about impacts on people,
the stated link between the flood and the impact counts as the step (invented: the bridge is under water, so nobody can
get to work). No when the text only **names a cause with the outcome** (invented: "because of the car parks", "since the town grew",
"more concrete, more floods"); only **restates the outcome** (invented: "the wall kept the flood off the shop" says the
shop was protected, not how); or gives a **reason for risk that is about what is there** (invented: "lots of shops that
could be hurt"). A technical word alone (impermeable, saturated, runoff) counts
only when the text also says what the water does or cannot do because of it.

**The derived `support`** (never coded; `tools/flood-data/rubrics/scheme.json`, `support_derivation`). The first of
these that applies and whose value is in the rubric's `support_allowed`:

1. `none`: status other than `substantive` or `non-english`; `refers-elsewhere`; correctness `off-topic-or-blank`; or
   `non-english` with correctness `cannot-tell` (not read).
2. `cites-comparison`: `compares_conditions` yes.
3. `cites-given-material`: `reports_observation` yes and `names_source` `given-material`.
4. `cites-own-run`: `reports_observation` yes (`names_source` `simulation` or `none`).
5. `cites-given-material`: `reports_observation` yes, where the rubric allows no `cites-own-run`.
6. `mechanism-only`: `mechanism_stated` yes.
7. `assertion-only`: otherwise (a substantive answer always rests on at least its own assertion).

**What changed in meaning, and what did not.** The six values keep their names and order of strength (evidence level
for revisions: comparison 3, own run 2, given material 1, otherwise 0). One reading is now fixed: an answer that states
what happened in a particular case **without** naming the display (step 1 (c) with `names_source` `none`) derives to
`cites-own-run`, because on these pages the only place the student could have seen it is their own run, and unit D1
checks the stated outcome against the run in the log. Pass A of the pilot had read such answers as `assertion-only`.
The stricter reading is still recoverable: `names_source` `simulation` marks the answers that name the run, the model
or a display. For the owner's evidence tiers (plan 015): `names_source` `simulation` is an attestation that names its
source; `reports_observation` yes with `names_source` `none` is an attestation in "words that match", to be confirmed by
D1 against the run; `mechanism-only` and `assertion-only` are claims with nothing attested behind them.

Each rubric names the support values that are **possible** for that question (for example 22247 comes before the
first Flood Explorer run, so no run can be cited), and its `support_note` says which displays on that page were given.

Invented illustrations (none is a real answer):

| Invented answer | Step 1 | Step 2 | Step 3 | Step 4 | Derived |
|---|---|---|---|---|---|
| "In my run the levee kept the school dry but the other bank got more water." | yes (a), (c) | simulation | no | no | `cites-own-run` |
| "The school stayed dry and the far bank flooded." | yes (c) | none | no | no | `cites-own-run` |
| "Levees keep water away from whatever is behind them." | no (general rule) | none | no | no | `assertion-only` |
| "The levee blocked the water so it had to spill onto the far bank." | yes (c) | none | no | yes | `cites-own-run` |
| "Paved ground means more flooding." | no | none | no | no (cause only) | `assertion-only` |
| "Rain cannot soak into pavement, so it runs off into the river and it floods." | no | none | no | yes | `mechanism-only` |
| "My run on the newer map left far more fields under water than the older map's picture." | yes (a), (c) | simulation | yes | no | `cites-comparison` |
| "The river is over its bank at the farm but not at the town, so the farm is worse off." | yes (c) | none | no (places in one run) | no | `cites-own-run` |
| "The town could be damaged because there are more homes there." | no | none | no | no (risk reason) | `assertion-only` |

`factors_named` lists every flood factor the answer names. **C1-pilot-2: a factor is named only by a word or phrase in
the text itself**, never by the prompt, the paired choice, a pronoun, or an idea the coder infers. The definitions:

| Value | Named when the answer mentions |
|---|---|
| `rain-amount` | how much it rains, heavy, light, extreme, precipitation, rainfall |
| `storm-length` | how long it rains, duration, short, long, very long storm |
| `water-table` | starting water level, water table, ground already wet, full or saturated ground, groundwater |
| `land-shape` | topography, elevation, low, high, flat, steep, slope, hills, floodplain, being next to or near the river |
| `ground-cover` | permeability, pavement, concrete, roads or buildings **as surfaces** water cannot soak into, farmland, grass, fields, green space **as absorbing ground**, development as a change of the ground |
| `levees` | levees, walls, barriers along the river |
| `map-or-time-period` | C1-pilot-2: **two** maps or time periods set against each other (Silverton, Silver City, Silver Metropolis; past, present, future; "now" against "then", "before", "used to"), or an outcome or risk said to differ because of which map or time it is. **One place name used only as the setting** (often repeating the prompt, as in "people in Silverton will flood when ...") is **not** this factor. |
| `people-and-property` | C1-pilot-2: a **noun** in the text for people or built property at stake: people, residents, students, staff, workers, families, anyone, homes, houses, buildings, school, university, campus, hospital, roads, businesses, property, infrastructure, community. A pronoun (they, them, you) or an activity alone (classes, education, commuting) is **not** enough. |
| `river-flow-upstream` | water coming down the river, upstream, downstream, the river's flow, the river rising |
| `climate` | climate change, warming, temperature, water vapour |

Buildings: "buildings" as surfaces (cannot absorb, cover the ground) is `ground-cover`; as things that get damaged or
hold people is `people-and-property`; if the role is not stated, code `people-and-property` (the more common reading
in these prompts), and if both roles are stated code both.

`single_cause_for_multi_factor`: `yes` when the answer attributes an outcome to **one** factor where the rubric says
the page's runs (or the prompt) varied or named several, and the other is not mentioned at all; `no` when it names
more than one or the rubric's single factor is the right one; `not-applicable` where the rubric says so.

## 8. `reasoning`: kinds of thinking (C1-pilot-2: no longer coded)

**C1-pilot-2: coders no longer mark `reasoning`.** In the C1 pilot the two coders split systematically on it (one marked
`judge-risk` on 36 of 46 answers to 22293 and the other on none; `observe-report` 8 against 29 on 22358; `explain-cause`
0 against 20 on 22376; macro kappa 0.18 to 0.68 per question), because the kinds overlap (a consequence chain is also a
cause; a likelihood statement is also a risk judgement) and none had a test a coder could apply the same way twice. A
smaller closed list would only rename the fields that now carry those distinctions with tests: `observe-report` is
`reports_observation`, `compare-runs` is `compares_conditions`, `interpret-display` is step 1 (a) and (b) with
`names_source` `simulation`, `explain-cause` is `mechanism_stated`; `predict`, `judge-risk`, `design-decide`,
`explain-consequence` and `rate-certainty` follow from what the question asks (A1's `reasoning_expected`, kept in every
rubric) together with `correctness` and the claims. A later unit that needs a reasoning profile derives it from those;
nothing is lost that a coder supplied reliably. The table stays as the vocabulary of `reasoning_expected`:

| Kind | The answer... |
|---|---|
| `predict` | says what will or would happen |
| `observe-report` | reports what was seen (in a run, a picture, a video) |
| `explain-cause` | says why something happens (a cause or a process) |
| `compare-runs` | sets two conditions side by side by their outcomes |
| `interpret-display` | reads a value or pattern off a graph, gauge, map or picture |
| `design-decide` | chooses or justifies a design or an action (levee placement, a policy) |
| `opinion-values` | states a value or preference (what matters more, who should be protected) |
| `recall` | states a fact or definition without reasoning |
| `explain-consequence` | says what a flood does to people or places |
| `judge-risk` | weighs where or when risk is higher |
| `rate-certainty` | says how sure they are |
| `pose-question` | asks a question or wonders |
| `self-report` | tells something about themselves |

Each rubric lists the kinds A1 expects (`reasoning_expected`), as a description of the question, not a code.

## 9. `ct-evidence`

Which evidence items of plan 010's critical-thinking layer (`docs/pedagogy/store/authored/ct-evidence.json`) the answer
could count toward. An item here is an indicator and an evidence kind: `CT-1.1` .. `CT-4.2` are the nine critical
thinking indicators (Carnegie and ETS progression, `ct-rubric.json`), `SR-S1` .. `SR-S6` the six systems-reasoning
entries; the kind is one of `E2` (prediction), `E4` (evidence selection: a specific run cited), `E5` (written
reasoning), `E6` (revision). Each rubric lists the items its question can bear, each with `counts_when`. The coder marks
the item only when `counts_when` is met. **This marks an opportunity used, never a level**: plan 010's ratings are
made later by its own rules. `E6` items are never marked by a coder; they come from the revision classification.

## 10. Revisions: classifying a change from two code sets alone

For two consecutive versions A (earlier) and B (later) of one answer, each coded blind, the change is computed field by
field. No text is read again.

- **Per claim:** `same`; `added` (not-addressed to asserted, denied or hedged); `dropped` (to not-addressed); `reversed`
  (asserted to denied or denied to asserted); `firmed` (hedged to asserted or to denied); `softened` (asserted or
  denied to hedged). The value of B gives the direction.
- **Per misconception:** `appeared`, `disappeared`, `same`.
- **Correctness:** order incorrect (0) < partially-correct (1) < correct (2). `up`, `down`, `same` within that order;
  `from-blank` (A was off-topic-or-blank), `to-blank` (B is); `unclassifiable` when either is cannot-tell.
- **Support:** evidence level of the derived `support` (section 7) and `mechanism_stated`. `strengthened`: evidence level rises, or stays and a
  mechanism is added; `weakened`: the reverse; `mixed`: one rises while the other falls; `same`.
- **Completeness:** `more`, `fewer` (by count of parts present), `same` (same parts), `different` (same count, other
  parts).
- **Summary label**, the first that applies: `claim-reversed`, `claim-added-or-dropped`, `claim-firmed-or-softened`,
  `misconception-changed`, `correctness-changed`, `support-changed`, `completeness-changed`, `other-field-changed`
  (factors, the other support parts, question-specific fields), `no-code-change`. **`no-code-change` is the trivial edit**: spelling,
  rewording, a few words added that change no code.

Telling a revision from typing in progress is unit C3's question (time gaps and focus events); it is not decided here.

## 11. Multiple choice and fill-in

These rubrics are applied **by a script, not by coders** (no judgment, no kappa needed). Each option carries `key`
(`correct`, `incorrect`, `no-key`) and `indicates`: the claim it asserts or denies, the misconception it shows, or an
experience, each with A1's strength (`direct`, `partial`, `loose`).

- **Single answer:** the keyed option is `correct`; any other is `incorrect`; nothing chosen is `off-topic-or-blank`.
- **Multi-select:** exactly the keyed set is `correct`; at least one keyed option chosen but the set differs is
  `partially-correct`; no keyed option chosen is `incorrect`. Where every option is keyed, only the count chosen differs
  (recorded, not judged).
- **`no-key`** questions (certainty ratings, 22249, 22356) get no correctness; the choice is recorded and used with the
  paired open answer.
- **`key-two-readings`** (authoring problems): correctness is computed under each named reading and both are kept.
- **Fill-in:** each blank is normalised (trimmed, lower case; numbers parsed) and compared as the rubric says.
- **Pairs** (22298 with 22299; 22246 with 22247 and 22249; certainty ratings with their explanations) have a pair rule
  in the rubric, computed from the two choices.

## 12. Confidence, personal information, and quoting

- `coder_confidence = low` when the coder hesitated between two values of `claims` or `correctness`, read another
  language uncertainly, or the answer is ambiguous. Low-confidence codes are reported separately in C1.
  **C1-pilot-2:** it is a coder's aid, not a code: it is **not compared** between the two coders (the pilot's kappa on
  it was 0.31 to 0.67, and a coder's own hesitation has no reading that a second coder could check). It is kept in the
  record and counted per question.
- `flag_personal_info = yes` when the answer contains a name of a person (the student's, a classmate's, a family
  member's), an address, a school or town that identifies where the student lives, contact details, health or family
  circumstances, or an account of the student's own experience of a disaster. Flagged answers are never quoted
  anywhere and never used as examples. (Nothing is quoted from any answer in any case: handling rule 2.)
- No coder output ever contains the answer's words. Notes paraphrase.

## 13. Known limits of this scheme

- Before C0b no rubric had met a real answer. C0b tried the 38 open and image rubrics on 30 development students'
  answers and revised 27; its judgements of which fields look unreliable are in `C0b-rubric-revision.md`. Those 30
  students are excluded from every later reliability sample.
- Reliability is unknown until unit C1. The hardest fields are expected to be `hedged` against `asserted`,
  `partially-correct` against `incorrect`, and `support` on short answers.
- **C1 pilot (2026-12-05, 289 texts, six questions, two passes):** correctness and claims agreed at kappa 0.76 to 0.92;
  `support`, `mechanism_stated`, one completeness part, two factors, one question field, `reasoning` and
  `coder_confidence` did not. The C1-pilot-2 definitions (sections 6, 7, 8, 12) were written from that pilot's
  disagreements and are **not yet measured**: a re-pilot on fresh texts (`docs/analysis/flood-data/C1-pilot.md`
  section 7) decides whether they reach kappa 0.6. Until it has run, no `support` code under these definitions is
  known to be reliable.
- Image questions code text only. Where the prompt does not ask for a description (22256, 22362, 22394), most answers
  may be `image-text-absent`.
