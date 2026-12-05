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
   `support_note`; `single_cause_for_multi_factor`; `factors_expected`; `question_fields` (each a closed list; `multi`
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
 "support":"cites-comparison|cites-own-run|cites-given-material|mechanism-only|assertion-only|none",
 "mechanism_stated":false,
 "factors_named":["rain-amount","storm-length","water-table","land-shape","ground-cover","levees","map-or-time-period","people-and-property","river-flow-upstream","climate"],
 "single_cause_for_multi_factor":"yes|no|not-applicable",
 "reasoning":["predict","observe-report","explain-cause","compare-runs","interpret-display","design-decide","opinion-values","recall","explain-consequence","judge-risk","rate-certainty","pose-question","self-report"],
 "ct_evidence":["<ids from the rubric's ct_evidence list>"],
 "question_fields":{"<each question_fields name>":"<one value>, or [values] when multi"},
 "coder_confidence":"high|low","flag_personal_info":false,"reports_technical_problem":false,"coder_note":null}
```

- `claims`: one entry for **every** candidate claim in the rubric, no others. `denied` is never used where the claim
  has `denial_applicable: false`. Not mentioning a claim is `not-addressed`, never `denied`. If you cannot tell
  asserted from denied, use `hedged` with `coder_confidence: low`. "I think" alone is not a hedge; the claim's own modal
  ("can", "could" on a likelihood question) is not a hedge (SCHEME section 3).
- `misconceptions`, `factors_named`, `reasoning`, `ct_evidence`: arrays of distinct values, possibly empty. Lists in
  the block above are the full closed lists; mark only what the text does. Never mark a `ct_evidence` item of kind E6.
- `completeness`: one boolean for **every** part id in the rubric.
- `support`: one value, by SCHEME section 7's precedence, from the rubric's `support_allowed` (or `none`).
- `single_cause_for_multi_factor`: `not-applicable` unless the rubric's `applicable` is true.
- `question_fields`: an object with every field the rubric defines (an empty object when it defines none).
- `flag_personal_info` and `reports_technical_problem`: SCHEME sections 12 and 1 (C0b).

## Awkward answers: decide `response_status` first (SCHEME section 2)

- `blank`, `dont-know`, `copied-prompt` (the prompt, or an option's text, copied with nothing added),
  `joke-or-refusal`: then `correctness: off-topic-or-blank`, every claim `not-addressed`, `support: none`, every list
  empty, every part `false`, `mechanism_stated: false`, `single_cause_for_multi_factor: not-applicable`, question fields
  at their "not stated" value. A joke that also states a real claim about floods is `substantive`.
- `refers-elsewhere` ("see above", "same as before"): `correctness: cannot-tell`, claims `not-addressed`,
  `support: none`. Do not look anything up.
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
levees soak up water") and is also used for `contradictory` and `contradicts paired choice`. `coder_note` is optional:
use it only for what the codes cannot say (e.g. "two readings possible; chose the literal one"). Most records have
`coder_note: null`.
