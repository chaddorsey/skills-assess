# C1 coder instructions (plan 015, flood answers)

You code **one batch** of students' answers to **one question** with that question's rubric, then stop. Your dispatch
message names four paths: the **rubric** (`tools/flood-data/rubrics/managed_interactive_<q>.json`), the **scheme**
(`tools/flood-data/rubrics/SCHEME.md`), the **batch** file, and the **output** file. These instructions, the scheme
and the rubric are everything you need. Where this file and SCHEME.md differ on what a code means, SCHEME.md wins.

## Handling rules (absolute: these are real students' answers)

1. Read only the four files named, plus this one. Do not open any other file under
   `/Users/chaddorsey/hazbot-data/` (not other batches, not `texts.jsonl` or `keymap.jsonl`, never anything under
   `codes/`: another coder's codes must stay unseen).
2. Write only the output file named in your dispatch message. Write nothing else anywhere: no scratch files, no copies.
3. **Never repeat a student's words** outside the output file's codes, and never inside it either: notes paraphrase.
   Your final message contains counts only. No quotation, no example answer, no text key.
4. No network, no web, no other model, no login, nothing that costs money.

## Steps

1. Read SCHEME.md in full, then the rubric. In the rubric use: `prompt`, `context`, `teacher_edition`,
   `prescribed_setup`; `claims` (each with `asserted_when`, `denied_when`, `denial_applicable`, `hedged_when`);
   `misconceptions` (`looks_like`); `correctness.criteria`; `completeness` (part ids); `support_allowed` and
   `support_note` (which displays on the page are the student's simulation and which were given); `single_cause_for_multi_factor`; `factors_expected`; `question_fields` (each a closed list; `multi`
   means several values); `ct_evidence` (`counts_when`); `paired_with`; `c0b_changes` (the revised rules: they apply);
   `invented_examples` (invented answers with their intended codes, for calibration only).
2. Read the batch. One JSON object per line: `key` (an opaque text key), `question`, `text` (the answer), and, for
   some questions, `paired_choice`: `{ "<question id>": "<the option the student had chosen>" }`.
3. Code **every** line, each on its own merits. Each text is independent: do not compare texts, do not count how many
   say something, do not let one text change how you read another. You do not know who wrote a text or whether it is
   an early or late version; do not guess. The same student may have written several lines; treat them as strangers.
4. Write the output file: one JSON object per line, one line per batch line, in any order, every field below present.
5. Check it: `node tools/flood-data/c1-validate.mjs <batch> <output>` (paths from your dispatch message). Fix every
   error it lists and run it again until it prints `OK`. It prints kinds and counts only.
6. Reply with one line and nothing else:
   `coded <n> of <n>; status substantive <n>, blank <n>, dont-know <n>, copied-prompt <n>, refers-elsewhere <n>, joke-or-refusal <n>, non-english <n>; correctness correct <n>, partially-correct <n>, incorrect <n>, off-topic-or-blank <n>, cannot-tell <n>; low confidence <n>; personal info flagged <n>; validator OK`
   Write a count from 1 to 4 as `<5`.

## The record (every field required; spellings exact)

```json
{"key":"<from the batch>","response_status":"substantive",
 "claims":{"<each candidate claim id in the rubric>":"asserted|denied|hedged|not-addressed"},
 "misconceptions":["<ids from the rubric's misconceptions list, or other-wrong-idea>"],
 "other_idea_note":null,
 "correctness":"correct|partially-correct|incorrect|off-topic-or-blank|cannot-tell",
 "completeness":{"<each part id in the rubric>":true},
 "reports_observation":false,"names_source":"simulation|given-material|none","compares_conditions":false,
 "mechanism_stated":false,
 "factors_named":["rain-amount","storm-length","water-table","land-shape","ground-cover","levees","map-or-time-period","people-and-property","river-flow-upstream","climate"],
 "single_cause_for_multi_factor":"yes|no|not-applicable",
 "ct_evidence":["<ids from the rubric's ct_evidence list>"],
 "question_fields":{"<each question_fields name>":"<one value>, or [values] when multi"},
 "coder_confidence":"high|low","flag_personal_info":false,"reports_technical_problem":false,"coder_note":null}
```

- `claims`: one entry for **every** candidate claim in the rubric, no others. `denied` is never used where the claim
  has `denial_applicable: false`. Not mentioning a claim is `not-addressed`, never `denied`. If you cannot tell
  asserted from denied, use `hedged` with `coder_confidence: low`. "I think" alone is not a hedge; the claim's own modal
  ("can", "could" on a likelihood question) is not a hedge (SCHEME section 3).
- `misconceptions`, `factors_named`, `ct_evidence`: arrays of distinct values, possibly empty. Lists in
  the block above are the full closed lists; mark only what the text does. Never mark a `ct_evidence` item of kind E6.
- `completeness`: one boolean for **every** part id in the rubric; `true` only when the **text** states the part (the
  paired choice never supplies a part; an implication counts only where the rubric names it). SCHEME section 6.
- **What the answer rests on: four fields, decided in this order from the text's own words (SCHEME section 7).** You do
  NOT write `support` or `reasoning` (scheme C1-pilot-2: `support` is computed from these four; `reasoning` is no
  longer coded).
  0. Status not substantive, `refers-elsewhere`, or correctness `off-topic-or-blank`: all four off (`false`, `none`).
  1. `reports_observation`: `true` when the text (a) points at a display or action and says what it showed or what
     happened (the model, simulation, run, snapshot, map, graph, gauge, layer, time slider; I saw, I ran, I placed, when
     I, looking at), or (b) gives a number or reading off a display, or (c) states an OUTCOME (flooded, stayed dry, was
     reached, rose, overflowed, acres, days, more or less water) as a fact in a particular case: past tense, or present
     tense about one named place, gauge, bank, map or setting. `false` for general rules, if/when rules, predictions
     and hypotheticals (will, would, could, might), likelihood or risk or possible damage, features of a place (more
     buildings, low, near the river), real places elsewhere, and fragments whose tense cannot be read.
  2. `names_source` (only if 1 is true, else `none`): `simulation` when it names the model, simulation, a run, the
     student's snapshot, the model's map/graph/gauge/layer/time slider, their levees or a setting they chose;
     `given-material` when it names page text, a photo, a video, a given picture or snapshot, real data; else `none`.
     A bare "the map" or "the snapshot" is the simulation unless the rubric's `support_note` says it was given.
  3. `compares_conditions` (only if 1 is true, else `false`): `true` when the reported outcomes belong to two or more
     conditions differing in a setting, a map or time period, or levees present or placed differently (or the own run
     against a given picture), each outcome stated or one stated relative to the other. Places in one run: `false`.
  4. `mechanism_stated` (on its own): `true` only when the text says what the water or ground does or cannot do between
     the cause and the outcome (cannot soak in, absorbed, saturated, runs off, flows, pools, held back, pushed or sent
     elsewhere, nowhere to go, overflows because..., the levee raises the bank), or, for impacts, the flood's link to
     the impact (a bridge under water, so nobody can get to work). `false` for a cause named with its outcome only
     (since the town grew), a restated outcome (the wall kept the flood off the shop), or a risk reason about what is
     there (lots of shops that could be hurt).
- `factors_named`: only factors named by a word in the text (never the prompt, the paired choice or a pronoun).
  `map-or-time-period` needs two maps or times set against each other (one place named as the setting is not it);
  `people-and-property` needs a noun for people or built property (they, them, classes alone are not). SCHEME section 7.
- `single_cause_for_multi_factor`: `not-applicable` unless the rubric's `applicable` is true.
- `question_fields`: an object with every field the rubric defines (an empty object when it defines none).
- `flag_personal_info` and `reports_technical_problem`: SCHEME sections 12 and 1 (C0b).

## Awkward answers: decide `response_status` first (SCHEME section 2)

- `blank`, `dont-know`, `copied-prompt` (the prompt, or an option's text, copied with nothing added),
  `joke-or-refusal`: then `correctness: off-topic-or-blank`, every claim `not-addressed`, the four support fields off
  (`reports_observation`, `compares_conditions`, `mechanism_stated` `false`; `names_source` `none`), every list empty,
  every part `false`, `single_cause_for_multi_factor: not-applicable`, question fields
  at their "not stated" value. A joke that also states a real claim about floods is `substantive`.
- `refers-elsewhere` ("see above", "same as before"): `correctness: cannot-tell`, claims `not-addressed`, the four
  support fields off. Do not look anything up.
- `non-english`: code it fully if you read the language reliably (`coder_confidence: low` if unsure); otherwise
  `correctness: cannot-tell`, claims `not-addressed`. Never translate the text into any output.
- `image-text-absent` never applies here (every line has text).
- Short answers are `substantive` and read in the prompt's frame. Spelling never changes a code. General or pasted
  text is coded on what it says for this question; text about another place or question is `substantive` with
  `correctness: off-topic-or-blank`. Never judge who wrote a text.

**Paired choice.** When a line has `paired_choice` and the text names no area, time or option, read the text as
explaining that choice and judge correctness with it. If the text names a different one, code what the text says and
set `other_idea_note` to `contradicts paired choice`. A paired choice such as "(nothing chosen)" or "(no choice saved
before this answer)" means there is none: code the text alone.

## Notes: `other_idea_note` and `coder_note`

Both are `null` or a short paraphrase **in your own words**: at most 20 words, never a quotation, no quotation marks,
no five consecutive words taken from the text (the validator rejects that), no names, places or details that could
identify a student. `other_idea_note` is required with `other-wrong-idea` (say what the wrong idea is, e.g. "says
levees soak up water") and is also used for `contradictory` and `contradicts paired choice`. `coder_confidence` is your own aid (it is not compared with the other coder). `coder_note` is optional:
use it only for what the codes cannot say (e.g. "two readings possible; chose the literal one"). Most records have
`coder_note: null`.
