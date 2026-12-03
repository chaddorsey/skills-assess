# Flood statement review: a decision revised on 2026-12-03

A revisions file (plan 012, unit G13b, `docs/completion/012-G13b.md`). It changes the decision on one row of
`docs/pedagogy/review/flood-statements-additions-2026-12-03.md` and leaves that file as it is: its row,
"approve", stays on record, and `node scripts/pedagogy-review-read.mjs --module flood` reads this file after
it (revisions after additions, each in name order). Because of the `Revises:` line below, the reader accepts
the second row for the same id, takes this row as the decision, and keeps the earlier one in the output row's
`previous` list.

**What happened.** ST-F-032 ("A flood can keep going after the rain stops, because water is still flowing down
the river from upstream.") was drafted for gap GAP-F-06 and approved as drafted by the owner on 2026-12-03
(`docs/completion/012-G2.md`), then entered in the table (`docs/completion/012-G2b.md`). Later the same day,
reviewing the triad bank, the owner marked triad TR-F-05 (whose target is ST-F-032) "change" and wrote,
verbatim: "Take out mechanism that can't be proven correct."
(`docs/pedagogy/review/answers-2026-12-03-triads/responses.json`, TR-F-05; `docs/completion/012-G13.md`).
The decision `edit` below applies that direction: the "because" clause, the mechanism no source shows in the
model, is taken out and nothing else is changed. **The shortened sentence is the orchestrating session's
application of the owner's words, not wording the owner has seen; it is to be put back to the owner to
confirm** (the reviewer cell says so). The claim column is the claim kind after the edit
(`docs/pedagogy/store/authored/claim-kinds.json`: effect; it was mechanism while the sentence gave a reason).
The store keeps the original sentence (`docs/pedagogy/store/authored/statements-flood.json`), as it does for
every edited statement; the generated table carries the new wording.

Every line of this file that begins with a pipe is read as a row, so the table below is the only table here.

Revises: flood-statements-additions-2026-12-03.md

Date: 2026-12-03

## Statements (1)

| id | words | node | pages | responses | leads-to | claim | decision | new wording | reviewer |
|---|---|---|---|---|---|---|---|---|---|
| ST-F-032 | A flood can keep going after the rain stops, because water is still flowing down the river from upstream. | K-LP-F-C4 | lesson:F:a1p7, lesson:F:a2p1, lesson:F:a5p2 | agree and support, disagree and refute, wonder and test | none | claim: effect | edit | A flood can keep going after the rain stops. | Chad Dorsey (the owner's direction on TR-F-05; the shortened wording to be confirmed by the owner) |

## Confirmed by the owner (2026-12-03)

The owner has now confirmed the shortened wording. The orchestrator put the fifteen wordings to the owner
(`docs/completion/012-G13b.md`, "Wording awaiting the owner"; item 1 is ST-F-032's card wording, "A flood can keep
going after the rain stops."), and the owner answered, verbatim: "Approve 1-15; A) yes; B) retire TR-W-19; C) rework;
D) keep" (`docs/completion/012-G13b.md`, "The owner's answers (2026-12-03)"). The row above is therefore the owner's
decision, not only his direction applied by the orchestrating session; the parenthesis in its reviewer cell ("the
shortened wording to be confirmed by the owner") is satisfied. The row, and so the reader's output and the generated
table, are left exactly as they were: the confirmation is recorded here in prose, which the reader ignores (it reads
only the lines that begin with a pipe).
