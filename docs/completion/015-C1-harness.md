# 015-C1-harness: the coding harness for unit C1 (completion note)

Plan 015 (`docs/plans/2026-12-05-015-feat-flood-data-informed-scaffolding-plan.md`), unit C1, the harness only: the
tools that cut the texts into blind batches, tell a model coder what to do, check its output, measure agreement between
two passes, and join the final codes back to every student answer-version. Built 2026-12-05 by a C1 harness agent
(Claude Opus 5.5) in worktree `~/.hazbot-worktrees/claims-map`, branch `flood-chooser`. **No real answer was coded.**
Nothing was committed or staged. No student's words, ids or class ids are in any repository file; real text was handled
only by scripts writing to the data side, and no text was printed. No network, no model API, no login, no spending. No
product code, store file, rubric or test was changed. The plan governs; where this note and the plan differ, the plan wins.

## What exists

| File (`tools/flood-data/`) | What it does |
|---|---|
| `c1-batch.mjs` | Builds the text keys, the key map, the reliability sample and the batch files for pass 1, pass 2 and an optional pilot. Data side only. |
| `c1-coder-instructions.md` | The exact instructions a coder subagent follows (about 2,000 tokens; the rubric carries the per-question detail). |
| `c1-validate.mjs` | Checks a coder's output against its batch, the rubric and `rubrics/scheme.json`; exports the record schema the other tools use. |
| `c1-agreement.mjs` | Raw agreement, Cohen's kappa, Gwet's AC1 and PABAK per question and field; the adjudicator's disagreement list; the aggregate table. |
| `c1-merge.mjs` | Final codes (pass 1 plus adjudicated values) joined to every coded answer-version; aggregate distributions over finals. |
| `c1-smoke.mjs` | End-to-end test on the rubrics' INVENTED examples and invented students: 35 checks. |

`tools/flood-data/README.md` gained a section listing every unit's tools and commands (A0 to C1).

Data side (`/Users/chaddorsey/hazbot-data/flood/analysis/`), written by the real run of `c1-batch.mjs`:
`c1-batches/keymap.jsonl` (one row per coded answer-version: student, learner run, question, role final or settled,
episode, version index, save time, dev flag, and its text key or automatic status), `texts.jsonl` (one row per text key:
the text, paired choice, length, writers, non-development writers, length tercile, sample membership), `sample-pass2.jsonl`,
`stats.json`, and `pass1/`, `pass2/`, `pilot-pass1/`, `pilot-pass2/` (each `<question>/batch-NNN.jsonl` plus
`manifest.json`). `analysis/c1-smoke/` holds the smoke test's invented material. `LOG.md` has the entry "unit C1 | batch 5".

## Commands for the orchestrator (from the worktree root)

```bash
node tools/flood-data/c1-smoke.mjs        # invented data only; exit 0 = 35 of 35 checks pass
node tools/flood-data/c1-batch.mjs --pilot 22268,22327,22358,22295,22293,22376   # already run; rerunning gives identical bytes
```

**Dispatch one coder per batch.** Each `manifest.json` (`/Users/chaddorsey/hazbot-data/flood/analysis/c1-batches/<pass>/manifest.json`)
lists `batches[]`, each with `question`, `batch` (the input), `output` (where the coder writes:
`analysis/codes/<pass>/<question>/batch-NNN.jsonl`), `rubric`, `n`, token estimates and a ready `prompt`. Give the coder
exactly that `prompt`. It points at `c1-coder-instructions.md`, `rubrics/SCHEME.md`, the rubric, the batch and the output
path, tells the coder to run the validator on its own output, and asks for a one-line summary of counts. A coder never
receives another pass's codes, `texts.jsonl` or `keymap.jsonl`. Pass 1 and pass 2 dispatch from different manifests;
their batches group texts differently (no pass-2 batch has the same texts as a pass-1 batch, checked).

```bash
node tools/flood-data/c1-validate.mjs <batch.jsonl> <codes.jsonl>      # one batch: exit 0 OK, 1 problems by kind and count
node tools/flood-data/c1-validate.mjs --pass pilot-pass1 --require-all # every batch of a pass (missing outputs count)
node tools/flood-data/c1-agreement.mjs --a pilot-pass1 --b pilot-pass2 # pilot: data side only
node tools/flood-data/c1-agreement.mjs --report docs/analysis/flood-data/C1-agreement.md   # pass1 vs pass2, plus the repo table
#   adjudicator reads analysis/c1-agreement/pass1-vs-pass2/disagreements/<q>.jsonl (keys and the two codes) and the texts in
#   analysis/c1-batches/texts.jsonl, and writes analysis/codes/adjudication/<q>.jsonl:
#   {"key": "...", "set": {"correctness": "partially-correct", "claims.ST-F-013": "asserted"}}
node tools/flood-data/c1-merge.mjs --require-complete --report docs/analysis/flood-data/C1-responses.md
node tools/flood-data/check-no-ids.mjs /Users/chaddorsey/hazbot-data/flood/flood-2517-completers-selection.json \
  docs/analysis/flood-data/C1-agreement.md docs/analysis/flood-data/C1-responses.md
```

`c1-agreement.mjs` and `c1-merge.mjs` write a repository file only with `--report`. `c1-merge.mjs` writes
`analysis/codes/merged/answer-codes.jsonl` (the table C2, C3 and D1 read: per student, learner run, question, role,
episode and version, the code source, the question's agreement verdict and the codes) and `coverage.json`.

## Counts (real run, 2026-12-05; nothing coded)

- **Questions:** 37 (the 38 open and image rubrics minus 22394, whose finals carry no text).
- **Answer-versions to be coded** (option B of `C1-text-sizing.md`: every final plus the settled answer of every episode):
  20,861 with text, plus 3,797 empty ones coded automatically (`blank`, or `image-text-absent` for a drawing with no text).
- **Distinct texts:** 10,354 distinct question-and-text pairs (equal to `C1-text-sizing.md`'s option B, reproduced); with the
  paired choice in the key, **10,484 text keys**. 1,006 keys were written only by development students (coded in pass 1,
  never sampled).
- **Pass 1:** 280 batches, 10,484 texts (31 to 40 per batch).
- **Pass 2 (reliability sample):** 67 batches, 1,731 texts (16.5% of pass 1; 22 to 40 per batch).
- **Pilot:** 6 questions, 289 texts, 12 batches per pass (23 to 25 per batch), the same texts in both pilot passes in
  different groupings.
- **Estimated tokens per coder batch** (characters / 4; instructions, SCHEME.md, the rubric, the batch file and 600 tokens
  of prompt): **input** mean 12.7k (10.8k to 15.1k); **output** mean 6.8k (5.1k to 8.3k) for 31 to 40 records, from a typical
  full record of the question's rubric. Coded JSON values tokenise worse than prose, so allow up to about 1.3 times the
  output figure. Pass 1 in all: about 3.6M input and 1.9M output tokens; pass 2 about 0.8M and 0.3M; the pilot about 0.15M and
  0.06M per pass. A coder's own system prompt and tool framing are not included.
- **Paired choices supplied:** 8,775 (on 14 questions); 220 had no paired choice saved before the answer (the coder is told
  so); fewer than 5 had no answer to the paired question at all; 358 differ from the student's final choice (the choice in
  force when the text was saved is the one supplied).

Per question (text keys are distinct texts, not students; batches are not counts of students):

| Q | paired choice supplied | distinct text keys, pass 1 (n) | dev-only keys (n) | pass-2 sample (n) | sample by length tercile | pass-1 batches | pass-2 batches | pilot batches per pass |
|---|---|---|---|---|---|---|---|---|
| 22247 | 22246 | 335 | 32 | 51 | 17 + 17 + 17 | 9 | 2 | — |
| 22250 | 22246 | 345 | 32 | 52 | 17 + 17 + 18 | 9 | 2 | — |
| 22255 | — | 325 | 32 | 49 | 16 + 16 + 17 | 9 | 2 | — |
| 22256 | — | 96 | 10 | 40 | 13 + 13 + 14 | 3 | 1 | — |
| 22258 | — | 320 | 31 | 48 | 16 + 16 + 16 | 8 | 2 | — |
| 22260 | 22259 | 328 | 32 | 50 | 16 + 17 + 17 | 9 | 2 | — |
| 22268 | — | 326 | 34 | 49 | 16 + 16 + 17 | 9 | 2 | 2 |
| 22269 | — | 257 | 28 | 40 | 13 + 13 + 14 | 7 | 1 | — |
| 22276 | — | 313 | 29 | 47 | 15 + 16 + 16 | 8 | 2 | — |
| 22293 | — | 305 | 29 | 46 | 15 + 15 + 16 | 8 | 2 | 2 |
| 22295 | 22300 | 317 | 30 | 48 | 16 + 16 + 16 | 8 | 2 | 2 |
| 22301 | 22300 | 142 | 14 | 40 | 13 + 13 + 14 | 4 | 1 | — |
| 22305 | 22304 | 319 | 30 | 48 | 16 + 16 + 16 | 8 | 2 | — |
| 22320 | — | 318 | 31 | 48 | 16 + 16 + 16 | 8 | 2 | — |
| 22326 | — | 303 | 29 | 46 | 15 + 15 + 16 | 8 | 2 | — |
| 22327 | 22325 | 332 | 35 | 50 | 16 + 17 + 17 | 9 | 2 | 2 |
| 22329 | 22328,22325 | 329 | 32 | 50 | 16 + 17 + 17 | 9 | 2 | — |
| 22332 | — | 309 | 30 | 47 | 15 + 16 + 16 | 8 | 2 | — |
| 22348 | — | 305 | 29 | 46 | 15 + 15 + 16 | 8 | 2 | — |
| 22355 | 22354 | 324 | 27 | 49 | 16 + 16 + 17 | 9 | 2 | — |
| 22357 | — | 325 | 30 | 49 | 16 + 16 + 17 | 9 | 2 | — |
| 22358 | — | 314 | 30 | 48 | 16 + 16 + 16 | 8 | 2 | 2 |
| 22360 | — | 114 | 11 | 40 | 13 + 13 + 14 | 3 | 1 | — |
| 22361 | — | 310 | 29 | 47 | 15 + 16 + 16 | 8 | 2 | — |
| 22362 | — | 64 | 7 | 40 | 13 + 13 + 14 | 2 | 1 | — |
| 22367 | 22366 | 326 | 28 | 49 | 16 + 16 + 17 | 9 | 2 | — |
| 22368 | 22366 | 124 | 16 | 40 | 13 + 13 + 14 | 4 | 1 | — |
| 22370 | 22369 | 322 | 29 | 49 | 16 + 16 + 17 | 9 | 2 | — |
| 22376 | — | 314 | 30 | 48 | 16 + 16 + 16 | 8 | 2 | 2 |
| 22379 | 22375 | 343 | 35 | 52 | 17 + 17 + 18 | 9 | 2 | — |
| 22381 | — | 99 | 7 | 40 | 13 + 13 + 14 | 3 | 1 | — |
| 22384 | 22385 | 331 | 31 | 50 | 16 + 17 + 17 | 9 | 2 | — |
| 22390 | — | 331 | 32 | 50 | 16 + 17 + 17 | 9 | 2 | — |
| 22392 | — | 299 | 29 | 45 | 15 + 15 + 15 | 8 | 2 | — |
| 22393 | — | 307 | 28 | 47 | 15 + 16 + 16 | 8 | 2 | — |
| 22397 | — | 311 | 30 | 47 | 15 + 16 + 16 | 8 | 2 | — |
| 22403 | — | 302 | 28 | 46 | 15 + 15 + 16 | 8 | 2 | — |

## The validator's rules (`c1-validate.mjs`)

Errors (exit 1), each reported as a kind with a count and the number of batches, never with text:

1. Every line is a JSON object (`bad-json-line`); every text key of the batch appears exactly once (`missing-key`,
   `duplicate-key`); no key outside the batch (`unknown-key`).
2. Exactly the 18 fields of the record, no more (`missing-field`, `unknown-field`).
3. Closed lists: `response_status` from the scheme, and never `image-text-absent` (every batch line has text);
   `claims` has one entry for every candidate claim of the rubric and no other, each `asserted`, `denied`, `hedged` or
   `not-addressed`, with `denied` refused where the rubric says `denial_applicable: false`; `misconceptions` only from the
   rubric's list plus `other-wrong-idea`; `correctness` from the five levels; `completeness` one boolean per rubric part;
   `support` from the rubric's `support_allowed` (or `none`); `factors_named` and `reasoning` from the scheme; `ct_evidence`
   from the rubric's list (never E6); `single_cause_for_multi_factor` from the rubric's values (or `not-applicable`); every
   rubric question field present, single-valued from its list or an array of distinct values when `multi`; booleans where
   the scheme has yes or no; arrays without duplicates.
4. Notes (`other_idea_note`, `coder_note`): null or a string of at most 20 words, containing no run of 5 or more
   consecutive words of the text being coded (`note-quotes-text`); `other-wrong-idea` requires a non-empty
   `other_idea_note`.
5. Consistency with the status (SCHEME section 2): `blank`, `dont-know`, `copied-prompt` and `joke-or-refusal` require
   `off-topic-or-blank`, every claim `not-addressed`, `support: none`, empty lists, no part present, `not-applicable`
   single cause and no mechanism; `refers-elsewhere` requires `cannot-tell`, claims `not-addressed`, `support: none`.

Warnings (printed, exit unaffected): quotation marks in a note; a `substantive` record with `support: none`.

## Design decisions and reasons

1. **Text key = hash of question, normalised text and (where supplied) the paired choice**, 16 hex characters. It carries
   no student id, learner run, class, version or time, so a coder cannot tell who wrote a text or where it sits in a
   revision; identical texts are coded once (normalisation as in `C1-text-sizing.md`: trim, collapse spaces, lower case;
   the coder sees one original spelling).
2. **Only the choice a text explains is supplied** (`PAIR_MAP` in `c1-batch.mjs`, 14 questions), not every multiple-choice
   question the rubric lists as context (22249, 22303, 22323, 22324, 22383, 22388). Each supplied choice splits one text into
   one key per choice; context questions do not decide how the text is read, and splitting on them would code the same
   words several times. C0b's development reading sheets supplied every paired multiple-choice answer, so the coders now see
   less context than the development coder did (see "Not verified").
3. **The paired choice in force when the text was saved** (the paired question's latest saved version at or before the
   text's save), not the final choice: an earlier settled answer explains the choice made then.
4. **22258 carries no paired choice:** its paired yes/no 22257 is not in the extract (`c1-answers.sql` covers the 66 coded
   questions). Its rubric's C0b rule reads an implied prediction from the text alone.
5. **Batch size 40, balanced** (`--size`; sizes within a question differ by at most one): input stays about 13k tokens and
   output about 7k, so one coder session stays small and one Write call holds the output.
6. **Order within a question shuffled** with fixed seeds (20261206, per pass and question), so neither pass sees texts in
   the order of the data and the two passes group texts differently.
7. **Reliability sample:** per question, 15% of the question's pass-1 keys or 40, whichever is larger (all eligible texts if
   fewer), drawn only from keys written by at least one non-development student, stratified by normalised-length tercile
   with equal allocation, so short answers fill no more than a third. The minimum of 40 makes the six image questions'
   samples 28% to 63% of their keys.
8. **Pilot = the pass-2 sample texts of the pilot questions, for both passes.** The pilot list asked for 22246 and 22293 as
   the easier pair; 22246 is a multiple-choice item (key-scored, not on the text list), so **22376** (tier 1, judged "good"
   by C0b: indirect against direct impacts is clear) replaced it. 22293 (optional tier, judged good) is on the list and kept.
9. **Empty answers never reach a coder**: they are coded automatically in the merge (SCHEME section 2's blank codes, or
   `image-text-absent`).
10. **Agreement:** per question and field, raw agreement, Cohen's kappa, Gwet's AC1 and PABAK, with n and both passes'
    marginals; claims on the four-way stance and with `hedged` folded into `asserted` (C0b's recommendation); correctness
    on five levels and collapsed to correct / partially-correct / other; every multi-select field one yes/no field per
    value plus a macro average over the values either pass used. **Prevalence:** where one category holds 90% or more of
    the pooled codes, or kappa is undefined (one category only), the field is marked "prev." and judged on AC1 rather than
    kappa; a field is flagged when its judged statistic is under 0.6. **Question verdict:** correctness on five levels;
    under 0.6 = "not reliably codable", to be excluded from Stage D; a verdict on fewer than 30 texts in both passes is
    marked provisional. The fields the owner asked to monitor (`m2_justification_basis`, `risk_basis`) have their own table.
11. **The disagreement list holds keys and codes only**; the adjudicator reads the texts on the data side. Adjudicated
    values are re-validated before the merge applies them; an invalid line is rejected and the merge exits 1.
12. **Repository outputs only on request** (`--report`), so a pilot or a smoke run never writes into the repository.

## Decisions for the orchestrator

- Whether the pilot's codes are kept: pilot-pass2 holds exactly the pass-2 sample texts of six questions (in other
  groupings). If the rubrics and instructions do not change after the pilot, its two passes could stand as pass 1 and pass 2
  for those texts; if anything changes, recode.
- Whether the question verdict should rest on correctness alone (as built) or also on the claims macro (hedged folded) or
  any other field.
- Whether to supply 22257 for 22258 (needs a small extension of `c1-answers.sql` and a rerun of `c1-prepare.mjs`, a local
  `cc-data` query with no login), and whether to supply the context multiple-choice answers as well (decision 2).
- Pass 2's coder model: the plan names "a second independent Opus pass"; independence here is separate sessions,
  different batch groupings and no access to pass 1's files.

## Completion checks

| Check | Result |
|---|---|
| Smoke test end to end on invented texts | `node tools/flood-data/c1-smoke.mjs`: 35 of 35 checks pass, exit 0 |
| The validator rejects a broken output | smoke: exit 1 with `note-quotes-text`, an off-list correctness value, `missing-key`, `duplicate-key`; no text printed |
| Batches deterministic | identical tree hash of `analysis/c1-batches/` on two real runs (and in the smoke test) |
| Distinct texts reproduce the sizing | 10,354 distinct question-and-text pairs, equal to `C1-text-sizing.md` option B |
| Batch lines carry nothing but key, question, text and paired choice | checked on all 12,793 real batch lines |
| `check-no-ids.mjs` | 0 findings on this note, `tools/flood-data/README.md` and `c1-coder-instructions.md` |

## Not verified

- **No real coder has run.** Whether a subagent follows the instructions, codes 40 texts in one session and passes the
  validator first time, and how long that takes, is untested; the pilot is the test.
- **Token estimates are characters / 4** with a typical record per rubric; no tokenizer was run, and a coder's system prompt,
  tool framing and validator rounds are not counted.
- **Coders see less paired context than the C0b development coder did** (decision 2), and the rubrics were revised under
  the fuller context; whether this matters for 22250, 22305, 22327 and 22384 (context pairs dropped) is untested.
- The 5-word quoting guard is mechanical: a note that paraphrases closely, or quotes a four-word phrase, passes it.
  Absence of students' words in notes is otherwise a matter of review.
- The prevalence rule's 90% threshold and the provisional mark under 30 texts are this agent's choices, stated in the
  output, not settled by the plan.
- The agreement and merge tools ran only on invented data; their aggregate reports on real codes have not been looked at.
- Whether `final` and the last `settled` version are the same text for every student was not checked one by one (they
  share a key when they are, which costs nothing; C1-text-sizing measured fewer than 20 exceptions across 66 questions).
