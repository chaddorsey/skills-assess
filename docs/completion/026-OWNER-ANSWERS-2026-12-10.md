# Plan 026 — the owner's answers of 2026-12-10 (the sheet an approved wording row names)

Recorded by the session that wrote plans 026 and 027, from its conversation with the owner on 2026-12-10. The words
in quotation marks are verbatim.

## The question, as put to the owner

After drafting plans 026 and 027 the session listed three "Decisions for you". The third:

> **Film clock wording (026):** "0:12 of 0:33" is my draft; it stays draft until you approve it.

(The first two were plan 027's: closing the info popup on Reset, and re-measuring all 24 models.)

## The owner's answer

> "commit both plans and write /goal statements for them -- close the info popup; remeasure and approve the wording."

## What it approves

- **row W16-film-time: choice a**, the words "{time} of {total}" (shown to the owner as the example "0:12 of 0:33"),
  for the position line of the film of a saved Evolution Readiness run.

## What it does not approve (read narrowly, on purpose)

The answer followed a question about one row. It is not read as approving any other wording of this curriculum: the
three title rows `W16-title-stopped`, `W16-stopped-no-time` and `W16-title-run`, the card's setup and outcome rows,
and every other row of `docs/pedagogy/store/authored/scaffold-wording-evo.json` stay drafts, shown only with
`drafts=1`. The session told the owner of this reading when it committed the plans ("I read this narrowly, as
approving the film clock row only … If you meant to approve more than that row, tell me"); the owner started the goal
for plan 026 without changing it.

## The second question and answer, the same day (how an approved row is held)

Writing the row as approved failed this curriculum's guards (plan 023 D3: two scripts and two tests refused any
approved row; `docs/completion/026-S2.md`). The session bailed out and asked:

> May I edit `scripts/pedagogy-scaffold-wording.mjs`, `scripts/pedagogy-check.mjs`,
> `scripts/pedagogy-scaffold-wording.test.mjs` and
> `apps/activity/src/curricula/evolution-readiness/wording-cover.test.ts` so that an Evolution Readiness wording row
> can be approved when it names a sheet recording your words (option a)?

The owner's answer:

> "a; yes"

So: an Evolution Readiness wording row may be `approved` when its `approvedBy.sheet` is a file under
`docs/completion/` that exists and names the row as "row <id>:", and its `approvedBy.answer` names it too. Every
other part of plan 023 D3 stands. This file is such a sheet, for row W16-film-time: and for no other row.
