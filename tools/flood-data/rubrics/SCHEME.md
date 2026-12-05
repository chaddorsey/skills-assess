# The common code scheme for flood answers (plan 015, unit C0)

Plan 015 unit C0, drafting half. Written 2026-12-05 by the C0 agent (Claude Opus 5.5) in worktree
`~/.hazbot-worktrees/claims-map`, branch `flood-chooser`. **Written from curriculum sources only, before any student
answer was read.** Revised once by unit C0b (2026-12-05) after trying the open and image rubrics on a development sample
of 30 students' real answers: the changes to this file are marked "C0b" and are recorded, with counts and without quoting
any answer, in `docs/analysis/flood-data/C0b-rubric-revision.md`. **NOT reviewed by the owner.**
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
| `completeness` | for each part id in the rubric's checklist: present yes or no | one per part |
| `support` | `cites-comparison`, `cites-own-run`, `cites-given-material`, `mechanism-only`, `assertion-only`, `none` | one |
| `mechanism_stated` | yes or no | one |
| `factors_named` | `rain-amount`, `storm-length`, `water-table`, `land-shape`, `ground-cover`, `levees`, `map-or-time-period`, `people-and-property`, `river-flow-upstream`, `climate` | many |
| `single_cause_for_multi_factor` | `yes`, `no`, `not-applicable` (only `not-applicable` where the rubric says so) | one |
| `reasoning` | the kinds in section 8 | many |
| `ct_evidence` | ids from the rubric's ct-evidence list | many (or none) |
| question-specific fields | as the rubric defines, each a closed list | as defined |
| `coder_confidence` | `high`, `low` | one |
| `flag_personal_info` | yes or no | one |
| `reports_technical_problem` | yes or no (C0b) | one |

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
| `blank` | empty, whitespace, punctuation only, or a single character | `correctness = off-topic-or-blank`, every claim `not-addressed`, `support = none`, every list empty, every part absent, `single_cause = not-applicable`. Nothing else. |
| `dont-know` | "I don't know", "not sure", "idk", "?" with nothing else | As `blank`. Kept apart from blank because "I do not know" is a statement about the student's state. |
| `copied-prompt` | the prompt's text, or its first sentence, or (C0b) the text of one of the question's options, copied with nothing added (allow changed capitals, punctuation, one or two words) | As `blank`. **A claim stated by the prompt is not the student's claim** (22250's prompt says more than one area flooded). If something is added to copied text, the status is `substantive` and only the added part is coded. |
| `refers-elsewhere` | "see above", "same as before", "look at my snapshot" with nothing else | `correctness = cannot-tell`; claims `not-addressed`; `support = none`. The coder does not look up the other answer. |
| `joke-or-refusal` | a joke, an insult, a refusal, a nonsense string, a meme with no attempt at the question | As `blank`. **If a joke answer also carries a real claim about floods, the status is `substantive`** and the claim is coded; the joke is ignored. |
| `non-english` | the answer is in another language | Code it fully if the coder reads the language reliably; set `coder_confidence = low` if not sure. Never translate the answer into any output. If the coder cannot read it, status stays `non-english`, `correctness = cannot-tell`, claims `not-addressed`. |
| `image-text-absent` | image questions only: the drawing exists but there is no accompanying text | Not coded. Image questions code the text only; **the drawing is never coded** (it is not available as text, and judging a sketch would need a different reliability study). |
| `substantive` | everything else | Code every field. |

**One-word and very short answers** are `substantive` and are read against the prompt. A one-word answer can assert a
claim when the prompt supplies the frame: in 22269 ("Under which storm duration does heavy rain not lead to
flooding?") the answer "short" asserts ST-F-008 in that question's terms. Its `support` is `assertion-only` and most
completeness parts are absent. A short answer that does not answer the question in the prompt's frame ("yes" to a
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
    floods are rarer) is an extra indication on 22273 only, beside ST-F-037. The owner-added ST-F-040 (floods come two
    ways) is on no rubric: no provisional row carried that idea on its own.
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

## 7. `support`: what the answer rests on

`support` is one value, chosen by this precedence (take the first that applies):

1. `cites-comparison`: the answer compares **two or more runs or conditions that differ in a setting or a map**, by
   what each showed: two of the student's own runs ("short didn't flood but long did"), or the student's run set
   against a given picture or number for another condition (a3p4 and a5p4 compare the student's run with a given
   snapshot of the earlier map). Comparing **places within one run** is not a comparison of conditions: it is
   `cites-own-run`.
2. `cites-own-run`: the answer refers to something the student did or saw in **a simulation they operated** (the
   Flood Explorer on any page, or the Lab water models on a2p5 and a3p2): a setting, an outcome, a number, the graph,
   a gauge, the map, their snapshot of the model, their levees. "The model showed" counts. A snapshot of the model
   counts as their own run.
3. `cites-given-material`: the answer refers to material the page gave: page text, a photo, a map image, a video, a
   graph or map of real data, a given snapshot.
4. `mechanism-only`: no evidence cited, but the answer explains why or how (a cause, a process).
5. `assertion-only`: a claim or answer with neither evidence nor mechanism.
6. `none`: nothing codable (set automatically by the non-substantive statuses).

`mechanism_stated` (yes or no) is coded separately, so an answer that cites a run **and** explains why is not hidden by
the precedence. The evidence level used for revisions is: comparison 3, own run 2, given material 1, otherwise 0.

Each rubric names the support values that are **possible** for that question (for example 22247 comes before the
first Flood Explorer run, so no run can be cited).

`factors_named` lists every flood factor the answer names, by these definitions:

| Value | Named when the answer mentions |
|---|---|
| `rain-amount` | how much it rains, heavy, light, extreme, precipitation, rainfall |
| `storm-length` | how long it rains, duration, short, long, very long storm |
| `water-table` | starting water level, water table, ground already wet, full or saturated ground, groundwater |
| `land-shape` | topography, elevation, low, high, flat, steep, slope, hills, floodplain, being next to or near the river |
| `ground-cover` | permeability, pavement, concrete, roads or buildings **as surfaces** water cannot soak into, farmland, grass, fields, green space **as absorbing ground**, development as a change of the ground |
| `levees` | levees, walls, barriers along the river |
| `map-or-time-period` | Silverton, Silver City, Silver Metropolis, past, present, future map, "now" against "then" |
| `people-and-property` | people, population, homes, buildings, hospital, school, roads, businesses **as what is at stake** |
| `river-flow-upstream` | water coming down the river, upstream, downstream, the river's flow, the river rising |
| `climate` | climate change, warming, temperature, water vapour |

Buildings: "buildings" as surfaces (cannot absorb, cover the ground) is `ground-cover`; as things that get damaged or
hold people is `people-and-property`; if the role is not stated, code `people-and-property` (the more common reading
in these prompts), and if both roles are stated code both.

`single_cause_for_multi_factor`: `yes` when the answer attributes an outcome to **one** factor where the rubric says
the page's runs (or the prompt) varied or named several, and the other is not mentioned at all; `no` when it names
more than one or the rubric's single factor is the right one; `not-applicable` where the rubric says so.

## 8. `reasoning`: kinds of thinking observed

The kinds from A1's question map. Mark every kind the answer **does** (not what the prompt asks):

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

Each rubric lists the kinds A1 expects (`reasoning_expected`); the coder may mark any kind from the table.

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
- **Support:** evidence level (section 7) and `mechanism_stated`. `strengthened`: evidence level rises, or stays and a
  mechanism is added; `weakened`: the reverse; `mixed`: one rises while the other falls; `same`.
- **Completeness:** `more`, `fewer` (by count of parts present), `same` (same parts), `different` (same count, other
  parts).
- **Summary label**, the first that applies: `claim-reversed`, `claim-added-or-dropped`, `claim-firmed-or-softened`,
  `misconception-changed`, `correctness-changed`, `support-changed`, `completeness-changed`, `other-field-changed`
  (factors, reasoning, question-specific fields), `no-code-change`. **`no-code-change` is the trivial edit**: spelling,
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
- Image questions code text only. Where the prompt does not ask for a description (22256, 22362, 22394), most answers
  may be `image-text-absent`.
