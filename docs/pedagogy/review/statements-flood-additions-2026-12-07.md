# Flood statement additions of 2026-12-07: two misconception statements (APPROVED by the owner; NOT YET IN THE STORE)

Written by plan 019 unit G2a (Claude Opus 5.5; `docs/completion/019-G2a.md`), following the way plan 015 A2b drafted
additions and A2c entered them. No script reads this file. It is named `statements-flood-additions-2026-12-07.md`, as
the G2a brief named it, and that name does not match the reader's `flood-statements-additions-*.md`.

**State (read this first).**

- The two statements below are **APPROVED by the owner** (2026-12-07, "all recommendations", item 2; quoted below).
- They are **not entered** in the statement store, because entering them is a G2a bail-out. Entering them adds the two
  misconception nodes to every flood snapshot's node list. That changes the 8 pinned snapshots under
  `fixtures/claims-map/snapshots/` and the 3 flood snapshot schemas, and the permission system refused the fixture
  rewrite (`docs/completion/019-G2a.md`, "Bail-outs").
- The entry is ready as a patch, `docs/completion/019-G2a-statements.patch` (`git apply`). It holds:
  - the authored rows;
  - the generated tables;
  - the reader-format addendum `docs/pedagogy/review/flood-statements-additions-2026-12-07.md`, which holds the same
    table as below.
- The approved words are not changed anywhere.

**Where this comes from.**

- Plan 016 L5 sheet `docs/pedagogy/review/lab-link-2026-12-07.md`, row 6, "The two misconceptions with no statement":
  `MC-F-rain-only-in-river` and `MC-F-groundwater-lake`. Option (b) was "Ask for statement wordings, drafted on a flood
  statements additions sheet as plan 015 A2b did. Reveal entries would follow once the wordings are approved." The
  owner approved the whole sheet at its best guesses on 2026-12-07 ("lab claims review is good as it stands now";
  `docs/completion/016-L5.md`, "Owner's marks"). Row 6 was (b).
- G2 review item 8b, answered A (`docs/completion/019-G2-review.md`, "Owner's answers"): draft the misconception
  wordings for the owner's review. The orchestrator drafted the two sentences below.
- **The owner's later answer, 2026-12-07, verbatim: "all recommendations".** It is recorded in
  `docs/completion/019-G2-review.md`, section "Owner's later answers (2026-12-07, verbatim)", on branch `flood-engine`
  at commit `c89552c`. That commit came after this unit's base, `c959fd5`, so the section is not in this branch's copy
  of the file. Read it with `git show c89552c`. Item 2 reads: "**8b, misconception statements, approved as drafted:**
  'Rain makes a river rise only when it falls straight into the river.' 'Water under the ground sits in big
  underground lakes and rivers, not in the tiny spaces in soil and rock.'"
- The words below match those two sentences character for character. Each decision cell says `approve`, and each
  reviewer cell names the owner's answer, as A2c wrote the 2026-12-05 rows.

**What was decided in G2a, and is not the owner's review** (best guesses, as in `docs/completion/019-G2a.md`):

- **Ids.** ST-F-043 and ST-F-044 are the next free ids. ST-F-040 stays reserved for the held draft.
- **Node.** Each statement is on its misconception node.
- **Pages: none.** Neither is posed on any Flood Explorer page. Each node's `tested_by` says no run of the Flood
  Explorer can show it. Posing them on a page would also change which statements that page poses.
- **Responses.** The three that every flood row has, as for ST-F-038.
- **Claim column: about: outside-the-model.** The Flood Explorer has neither mechanism. It adds no rain to a land
  cell's surface, and it shows the water table only as a line. By `claim-kinds.json`'s fifth convention, each is then a
  statement about how things happen outside the model. This keeps both out of the Flood Explorer's claim map, so it
  needs no reveal entry and no claim record. If the Lab reveal entries below are approved, each becomes a claim
  (mechanism) record that the Lab reveals.
- **Alternatives not taken:**
  - Claim records (mechanism) with a `cannotShow` reveal, as ST-F-035 got in A2c. This needs a drafted relation, and
    it changes the claim map, the reach fixtures and the flood snapshot schemas.
  - Pages a2p1 and a3p4 (MC-F-rain-only-in-river's lesson pages), or a2p6 (MC-F-groundwater-lake's). This changes what
    those pages pose, and the Flood Explorer cannot test either statement.

Date: 2026-12-07

## Statements (2), APPROVED by the owner on 2026-12-07 (in the reader's columns, as the patch's addendum has them)

| id | words | node | pages | responses | leads-to | claim | decision | new wording | reviewer |
|---|---|---|---|---|---|---|---|---|---|
| ST-F-043 | Rain makes a river rise only when it falls straight into the river. | MC-F-rain-only-in-river |  | agree and support, disagree and refute, wonder and test | none | about: outside-the-model | approve |  | Chad Dorsey (the owner's "all recommendations", 2026-12-07, item 2: approved as drafted; docs/completion/019-G2-review.md, "Owner's later answers", flood-engine c89552c) |
| ST-F-044 | Water under the ground sits in big underground lakes and rivers, not in the tiny spaces in soil and rock. | MC-F-groundwater-lake |  | agree and support, disagree and refute, wonder and test | none | about: outside-the-model | approve |  | Chad Dorsey (the owner's "all recommendations", 2026-12-07, item 2: approved as drafted; docs/completion/019-G2-review.md, "Owner's later answers", flood-engine c89552c) |

## PROPOSED, NOT APPROVED: what row 6 (b) says follows the wordings (for the owner)

None of these is in any store or table. Each needs the owner's answer before a unit enters it.

**P1. A Lab reveal entry for ST-F-044 (`MC-F-groundwater-lake`).**

- **Proposed:** add ST-F-044 to `docs/pedagogy/store/authored/reveal-lab.json` as a misconception the Lab refutes. The
  setup is one run on a2p5, the water-table page, at any starting level. The student reads the model view: water fills
  the spaces between the grains of sand and soil, and no separate underground pool forms. This is the reason the L5
  sheet gave for (b): "The water-table page shows water filling the spaces in sand".
- **"Seen enough" moment:** none of the Lab's moments today (`water-table-at-surface`, `pavement-standing-over-farm`)
  is this one. A new moment rule would be needed, or reuse `water-table-at-surface`, where the ground is full to the
  top.
- **What entering it changes:**
  - ST-F-044 becomes a claim record (mechanism) in the Lab's map;
  - the Lab face poses it on a2p5;
  - LAB_CLAIM_MAP and the Lab's statement list change (a named edit in `scripts/pedagogy-lab-claims.test.mjs`).
- **Options:**
  - (a) Approve, with `water-table-at-surface` as the moment.
  - (b) Approve, and draft a new moment.
  - (c) Leave it stateable only, with no reveal.
- **Best guess:** (a).
- **Owner:**

**P2. A Lab reveal entry for ST-F-043 (`MC-F-rain-only-in-river`).**

- **Proposed:** add ST-F-043 to `reveal-lab.json` as a misconception the Lab refutes. The setup is one run on a3p2:
  rain falls on the farm and on the pavement, away from the river, and water reaches the river through the ground
  (farm) and over the surface (pavement).
- **Not measured.** Unit L0 (`docs/completion/016-L0.md`) measured water standing on and below each surface, but not
  water reaching the river from rain on the land. A unit would have to measure that before any reveal rule is
  written.
- **Options:**
  - (a) Approve, after a measuring unit confirms the Lab shows it.
  - (b) Leave it stateable only.
- **Best guess:** (a).
- **Owner:**

**P3. Where the card may pose them.**

- **Proposed:** pose ST-F-044 on the Lab page a2p5 and ST-F-043 on a3p2, once P1 and P2 are approved. Until then,
  pose them nowhere. That is their state now (pages: none).
- **Words:** none new. The card shows the approved statement and the standard responses.
- **Options:**
  - (a) As proposed.
  - (b) Also pose them on the open flood page with the Lab tab.
  - (c) Pose them nowhere.
- **Best guess:** (a).
- **Owner:**
