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
- **ST-F-040 is held, not approved** (plan 015 unit A2d, 2026-12-05; `docs/completion/015-A2d.md`). After A2c
  entered it, the owner answered, verbatim, on 2026-12-05: "hold on claim 040 BTW until we can confirm/state
  better" (plan 015, "Owner's hold on ST-F-040"). Its row is no longer in the table: the reader takes every pipe
  line as a decided row of a statement in the store, and it accepts only `approve`, `edit` and `drop`, none of
  which is the owner's answer. The row now stands, with its wording unchanged, under "Held" below, and ST-F-040
  is out of the store. ST-F-041 stays as entered.
- **ST-F-041's wording is confirmed by the owner** (2026-12-05, `docs/completion/OWNER-ANSWERS-2026-12-05.md`,
  item f1-st041, "ST-F-041 wording: 'The bigger a flood is, the less often a flood that big happens.'": Approve).
  The reviewer cell says so; the wording is unchanged (plan 015 unit 015-F1, `docs/completion/015-F1.md`).
- **ST-F-042, the reason for ST-F-032, approved by the owner** (2026-12-05, `docs/completion/OWNER-ANSWERS-2026-12-05.md`,
  second round, item j1-032-reason: "Approve (Draft A)", with the note, verbatim: "This is the observation --
  working with the Lab model would provide room for the B version or a bare mechanism, I'd think"). The words are
  Draft A of the review sheet `docs/pedagogy/review/flood-st-f-032-rewording-2026-12-05.md` (section 3), character
  for character; node, pages, responses and kind are that sheet's proposed record (pages as ST-F-032's). The id is
  the next free one: ST-F-040 stays reserved for the held draft. Draft B is not entered. Written here by plan 018's
  unit 015-F2 (`docs/completion/018-015-F2.md`), as A2c wrote the rows above.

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
| ST-F-041 | The bigger a flood is, the less often a flood that big happens. | K-LP-F-C5 |  | agree and support, disagree and refute, wonder and test | none | about: variation | approve |  | Chad Dorsey (the owner's "Add the first two of the three", read by the orchestrator as approving the wording shown; confirmed by the owner 2026-12-05, f1-st041: Approve) |
| ST-F-042 | After the rain stops, the water already on the land takes time to drain away, so the flood goes on for a while. | K-LP-F-C4 | lesson:F:a1p7, lesson:F:a2p1, lesson:F:a5p2 | agree and support, disagree and refute, wonder and test | none | claim: mechanism | approve |  | Chad Dorsey (Draft A of flood-st-f-032-rewording-2026-12-05.md; OWNER-ANSWERS-2026-12-05.md, j1-032-reason: Approve (Draft A)) |

## Held (1): not approved, not in the store

ST-F-040 was in the table above, decision `approve`, from unit A2c until unit A2d. **Decision now: held**, by the
owner on 2026-12-05, verbatim: "hold on claim 040 BTW until we can confirm/state better". The reason put to the
owner (plan 015, "Owner's hold on ST-F-040"): by A2c's reading of the simulation's code, rain never adds water to
land cells in the Flood Explorer, so "rain that stays on the land" is true of the world and of the Lab water model
but not of the main simulation.

- **id:** ST-F-040. The id stays reserved for this draft: no other statement takes it, and ST-F-041 keeps its id.
- **words (unchanged, character for character as A2c entered them):** A flood can come from the river overflowing, or from rain that stays on the land.
- **as A2c entered it (not reviewed):** node K-LP-F-C4; pages lesson:F:a3p4; responses agree and support, disagree and refute, wonder and test; leads-to none; claim: mechanism.
- **where it is kept open:** gap GAP-F-17 (A1 proposal C3, `docs/pedagogy/store/authored/gaps-flood.json`),
  reopened on 2026-12-05 for this statement; ST-F-035, the entry's first idea, stays entered.
- **what A2c had entered for it** (all removed by A2d; recoverable from commit `deaad05`): the row of
  `statements-flood.json`, its kind in `claim-kinds.json`, its claim record in `claims-flood.json` (with the
  reading of the model's code in its flags), its `cannotShow` reveal entry in `reveal-flood.json`, and its
  `noTriad` entry in `triads-flood.json`.
- **to enter it later:** once the owner confirms or rewords it, a row goes into a later addendum
  (`flood-statements-additions-<date>.md`, under the id ST-F-040), and the store entries above are made again.
