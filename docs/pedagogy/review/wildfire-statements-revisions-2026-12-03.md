# Wildfire statement review: a decision revised on 2026-12-03

A revisions file (plan 012, unit G13b, `docs/completion/012-G13b.md`). It changes the decision on one row of
`docs/pedagogy/review/wildfire-statements-additions-2026-12-03.md` and leaves that file as it is: its row,
"approve", stays on record, and `node scripts/pedagogy-review-read.mjs` reads this file after it (revisions
after additions, each in name order). Because of the `Revises:` line below, the reader accepts the second row
for the same id, takes this row as the decision, and keeps the earlier one in the output row's `previous` list.
Without that line a second row for an id is rejected.

**What happened.** ST-W-048 ("Fire climbs a hill fast because the flames below heat and dry the plants above
them.") was drafted for gap GAP-W-10 and approved as drafted by the owner on 2026-12-03 ("approve all four
statements as drafted"; `docs/completion/012-G2.md`), then entered in the table (`docs/completion/012-G2b.md`).
Later the same day, reviewing the triad bank, the owner wrote on GAP-W-10, verbatim: "I'd take this out -- too
tied to untestable mechanism so it confuses and carries the potential of reinforcing the wrong mechanism
without any chance to deny it" (`docs/pedagogy/review/answers-2026-12-03-triads/responses.json`, GAP-W-10;
recorded in `docs/completion/012-G13.md`, "The owner's marks"). The decision `drop` below is that answer,
written here by the orchestrating session's agent as amendment 14 of plan 007 and unit G2b did for the
owner's earlier answers. The statement stays in the store (`docs/pedagogy/store/authored/statements-wildfire.json`)
with its source, so the earlier approval and this withdrawal can both be read; `drop` keeps it out of the
generated table and so out of everything a student can be shown.

Every line of this file that begins with a pipe is read as a row, so the table below is the only table here.

Revises: wildfire-statements-additions-2026-12-03.md

Date: 2026-12-03

## Statements (1)

| id | words | node | pages | responses | leads-to | decision | new wording | reviewer |
|---|---|---|---|---|---|---|---|---|
| ST-W-048 | Fire climbs a hill fast because the flames below heat and dry the plants above them. | K-LP-W-C4 | lesson:W:a2p5 | agree and support, disagree and refute, wonder and test | none | drop |  | Chad Dorsey |
