# Flood statement review: additions approved on 2026-12-05

An addendum to the filled sheet `docs/pedagogy/review/flood-statements.md` (plan 010, C12; filled
2026-12-01), in the form plan 012's unit G2b set up for `flood-statements-additions-2026-12-03.md`. That
sheet is not regenerated or edited: its rows and their decisions stand as they are. This file holds only
statements approved after it was filled, in the same columns, and
`node scripts/pedagogy-review-read.mjs --module flood` reads it with the sheet and the other addenda (with no
sheet argument it reads the sheet, then every `flood-statements-additions-*.md` here in name order, then every
`flood-statements-revisions-*.md`). Each row takes the date line of the file it is in.

**Where this comes from.** Plan 015 (`docs/plans/2026-12-05-015-feat-flood-data-informed-scaffolding-plan.md`).
Unit A1 found five claims the flood module asks for and the store lacked (A1's C1 to C5); the owner directed
on 2026-12-05 that they be integrated ("Owner's answers after unit A1"). Unit A2b listed them as gaps GAP-F-15 to
GAP-F-19 and drafted seven wordings, ST-F-033 to ST-F-039, on the review sheet
`docs/pedagogy/review/flood-new-claims-2026-12-05.md`, with three optional extra statements. The owner
answered on 2026-12-05, verbatim, on the extra statements: "3) Add the first two of the three." ("Owner's
answers on the five new claims (unit A2b)"), and on the seven drafts: "approve all the seven drafted
statements; use option 3 for now, ..." ("Owner's approval of the new statements, and the Lab water model").

- ST-F-033 to ST-F-039: the seven drafts, character for character as on the review sheet; the decision
  `approve` and the reviewer are the owner's answer "approve all the seven drafted statements", written here
  by the A2c agent (plan 015 unit A2c, `docs/completion/015-A2c.md`) as amendment 14 of plan 007 did for the
  filled wildfire sheet.
- ST-F-040 and ST-F-041: the first two of the three optional statements, with the exact wording the owner was
  shown on the review sheet. **The orchestrator read the owner's "Add the first two of the three" as approving
  that wording**; the reviewer cell says so. If the owner meant otherwise, a revisions file corrects the row.

The ids continue flood's sequence (ST-F-032 was the last). The node, pages and responses are the store's
(`docs/pedagogy/store/authored/statements-flood.json`) and the claim column is
`docs/pedagogy/store/authored/claim-kinds.json`'s. For the seven, node, pages, responses and kind are the
review sheet's drafts. For ST-F-040 and ST-F-041 they were chosen in unit A2c and are not yet reviewed by the
owner (`docs/completion/015-A2c.md`, "Decisions"). An empty pages cell means no Flood Explorer page: every page
that asks these is a page with no simulation (gap GAP-F-14).

Every line of this file that begins with a pipe is read as a row, so the table below is the only table here.

Date: 2026-12-05

## Statements (9)

| id | words | node | pages | responses | leads-to | claim | decision | new wording | reviewer |
|---|---|---|---|---|---|---|---|---|---|
| ST-F-033 | A flood can affect people whose buildings stay dry, by cutting off the roads they need. | K-LP-F-C3 | lesson:F:a3p4, lesson:F:a5p2 | agree and support, disagree and refute, wonder and test | none | about: risk-and-consequence | approve |  | Chad Dorsey |
| ST-F-034 | When the ground is already full of water, new rain cannot soak in, so it floods the land. | K-LP-F-C4 | lesson:F:a2p6 | agree and support, disagree and refute, wonder and test | none | claim: mechanism | approve |  | Chad Dorsey |
| ST-F-035 | Rain soaks into farmland, but on pavement it cannot soak in, so it runs off. | K-LP-F-C4 | lesson:F:a3p4 | agree and support, disagree and refute, wonder and test | none | claim: mechanism | approve |  | Chad Dorsey |
| ST-F-036 | A levee makes the river bank higher, so the river has to rise more before the land behind it floods. | K-LP-F-C7 | lesson:F:a4p5 | agree and support, disagree and refute, wonder and test | none | claim: mechanism | approve |  | Chad Dorsey |
| ST-F-037 | A 500-year flood has a small chance of happening every year, so two can come close together. | K-LP-F-C5 |  | agree and support, disagree and refute, wonder and test | none | about: variation | approve |  | Chad Dorsey |
| ST-F-038 | A 500-year flood comes once every 500 years, so another one cannot come soon. | MC-F-100yr-schedule |  | agree and support, disagree and refute, wonder and test | none | about: variation | approve |  | Chad Dorsey |
| ST-F-039 | If there has not been a big flood for a long time, one is due soon. | MC-R-event-due |  | agree and support, disagree and refute, wonder and test | none | about: variation | approve |  | Chad Dorsey |
| ST-F-040 | A flood can come from the river overflowing, or from rain that stays on the land. | K-LP-F-C4 | lesson:F:a3p4 | agree and support, disagree and refute, wonder and test | none | claim: mechanism | approve |  | Chad Dorsey (the owner's "Add the first two of the three", read by the orchestrator as approving the wording shown; for the owner to correct) |
| ST-F-041 | The bigger a flood is, the less often a flood that big happens. | K-LP-F-C5 |  | agree and support, disagree and refute, wonder and test | none | about: variation | approve |  | Chad Dorsey (the owner's "Add the first two of the three", read by the orchestrator as approving the wording shown; for the owner to correct) |
