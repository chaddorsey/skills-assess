# Wildfire statement review: two decisions revised on 2026-12-03 (ST-W-023, ST-W-029 retired)

A revisions file (plan 012, unit G5c, `docs/completion/012-G5c.md`), on the pattern of
`wildfire-statements-revisions-2026-12-03.md` (ST-W-048, unit G13b). It changes the decision on two rows of the
owner's filled sheet `docs/pedagogy/review/wildfire-statements.md` and leaves that file as it is: its rows, both
"approve" (dated 2026-12-01), stay on record, and `node scripts/pedagogy-review-read.mjs` reads this file after the
filled sheet and the addenda (revisions after additions, each in name order). Because of the `Revises:` line below,
which names the filled sheet's own file name, the reader accepts a second row for each id, takes this file's row as
the decision, and keeps the 2026-12-01 approval in the output row's `previous` list. The reader needed no change for
this: a `Revises:` line may name any earlier file it reads, the filled sheet included.

**What happened.** ST-W-023 ("When something burns it just disappears, so a burned place has no fuel left in it.")
and ST-W-029 ("Once a patch has burned, the fuel is gone and nothing there can burn again.") were approved as written
in the owner's filled sheet on 2026-12-01. Both are misconception statements on node MC-W-fuel-used-up, unknown in
the model, with no triad (owner ruling Q6 of 2026-12-03). Unit G5b measured them in the running simulation
(`docs/completion/012-G5b.md`, section 3, a4p1): a run's end disables Spark, Start and Setup, and Restart and Clear
All return every burned cell to unburnt (all 38,400 cells after Restart) before any spark can be placed. So no
student action can put fire on burned ground, and the model has no view of the fuel left after a burn (the node's
tested_by: "needs a fuel-remaining view after the burn"). Neither statement can be tested in the simulation.

The orchestrator put the question to the owner on 2026-12-03: "(3) ST-W-023 and ST-W-029 cannot be tested in the
simulation — keep as reasoning-only or retire." The owner's answer, verbatim (the whole answer to three questions):
"1) keep; 2) accept the noise but multiple ranks higher as evidence toward the appropriate critical thinking level;
3)retire them". The decision `drop` below is item 3 of that answer, written here by the orchestrating session's
agent as unit G13b did for ST-W-048. The statements stay in the store
(`docs/pedagogy/store/authored/statements-wildfire.json`) with their source, so the 2026-12-01 approval and this
retirement can both be read; `drop` keeps them out of the generated table and so out of everything a student can be
shown.

Every line of this file that begins with a pipe is read as a row, so the table below is the only table here.

Revises: wildfire-statements.md

Date: 2026-12-03

## Statements (2)

| id | words | node | pages | responses | leads-to | decision | new wording | reviewer |
|---|---|---|---|---|---|---|---|---|
| ST-W-023 | When something burns it just disappears, so a burned place has no fuel left in it. | MC-W-fuel-used-up | lesson:W:a3p3 | agree and support, disagree and refute, wonder and test | as in wildfire-statements.md | drop |  | Chad Dorsey |
| ST-W-029 | Once a patch has burned, the fuel is gone and nothing there can burn again. | MC-W-fuel-used-up | lesson:W:a3p5 | agree and support, disagree and refute, wonder and test | as in wildfire-statements.md | drop |  | Chad Dorsey |
