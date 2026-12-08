# Flood statement additions of 2026-12-07: two misconception statements (APPROVED by the owner; ENTERED 2026-12-08 by unit G3a; P1 to P3 APPROVED and ENTERED 2026-12-08 by unit G4)

Written by plan 019 unit G2a (Claude Opus 5.5; `docs/completion/019-G2a.md`), following the way plan 015 A2b drafted
additions and A2c entered them. No script reads this file. It is named `statements-flood-additions-2026-12-07.md`, as
the G2a brief named it, and that name does not match the reader's `flood-statements-additions-*.md`.

**Correction, 2026-12-08 (plan 019 unit G3a, `docs/completion/019-G3a.md`).** The state below is G2a's, and is now
out of date. On 2026-12-08 the owner allowed the fixture and schema rewrite (hand-over item 1, A;
`docs/completion/REVIEW-GUIDE-2026-12-08.md`, "Owner's answers on the hand-over page"). Unit G3a applied
`docs/completion/019-G2a-statements.patch`, regenerated the schemas, re-pinned the 8 snapshots (additions only) and made
the count edits. **ST-F-043 and ST-F-044 are in the statement store** (`docs/pedagogy/store/statements.json`,
`approved-statements-flood.json`, `packages/contracts/src/statements/flood.ts`), still on no page and still `about:
outside-the-model`. G3a also redrafted P1 to P3 below with concrete entries (hand-over item 2, A); P2 changed page after
a measurement. G2a's text is kept below it.

**Correction, 2026-12-08 (plan 019 unit G4, `docs/completion/019-G4.md`).** The owner answered P1 to P3 on
2026-12-08, verbatim: "P1 - a; P2 - a; P3 - b; you may change these all. Rows yes."
(`docs/completion/REVIEW-GUIDE-2026-12-08.md`, last section). Unit G4 entered all three:

- **P1 (a):** ST-F-044 is a claim record (kind `mechanism`) with a `cannotShow` entry in `reveal-flood.json` and a Lab
  reveal entry on a2p5 in `reveal-lab.json`, seen-enough moment `water-table-at-surface` (contracts
  `LAB_SEEN_ENOUGH_RULES`).
- **P2 (a):** measured first in the browser (rain that lands on a2p5's banks does reach the river, at every starting
  level, by model month 2 to 5; `docs/completion/019-G4-measure/lab-bank-rain.log`). Then ST-F-043 is a claim record
  (kind `mechanism`) with a `cannotShow` entry and a Lab reveal entry on a2p5, under a NEW seen-enough moment
  `bank-rain-in-river` and a new Lab read `bankRainInRiver` (sim-host `readLabWorld`). New gap record GAP-F-20.
- **P3 (b):** the Lab poses ST-F-010, ST-F-034, ST-F-043, ST-F-044 on a2p5 (flood's table order); the open flood page
  with the Lab tab (`companion=lab:a2p5`) poses ST-F-043 and ST-F-044 under the Lab tab's runs (apps/activity
  `features/flood-statement.ts` `hostedStatementSims`).

The section "PROPOSED, NOT APPROVED: P1 to P3" below is kept as drafted, with the owner's answers on its Owner lines.
Where it and `docs/completion/019-G4.md` differ, the completion note says what was entered.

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

## P1 to P3, drafted by unit G3a on 2026-12-08: APPROVED by the owner 2026-12-08 (P1 (a), P2 (a), P3 (b)); entered by unit G4

Drafted by plan 019 unit G3a (Claude Opus 5.5; `docs/completion/019-G3a.md`) under the owner's hand-over item 2, A:
"draft P1–P3 (reveal and placement for ST-F-043/044) for the owner's approval"
(`docs/completion/REVIEW-GUIDE-2026-12-08.md`). **None of these is in any store or table.** Each needs the owner's
answer before a unit enters it. The entries are written in the shape of the three approved entries of
`docs/pedagogy/store/authored/reveal-lab.json` (ST-F-010, ST-F-034, ST-F-035), whose conventions they follow: `read`
names an anchor of `packages/contracts/src/sims/lab.ts` and its regions (a2p5: river, left-bank, right-bank; a3p2: farm,
pavement); `seenEnough` must equal a rule of contracts `LAB_SEEN_ENOUGH_RULES`; `settles` is a measurement, never a
result. The `basis` blocks would follow the same pattern as those entries and are left out here.

### What G3a measured (the Lab's own state files; every number can be re-derived)

The state files are `apps/activity/public/sim/lab/water/state/low-res/{water-table-low,water-table-medium,water-table-high,permeability}.json`
(the pinned copy of `agentscript-models` `bf713f1`, `docs/sims/lab/INVENTORY.md` section 1). Each is a 400 by 130 patch
world (x -200 to 199, y -65 to 64). G3a expanded each file's patch runs into a grid and read, per column, the top
patch that is not `sky`. Rain is read from `water/js/water-model.coffee` `createRain` (lines 255 to 262): 5 drops a
tick at a random x, `random(maxX - minX) + minX`, so x -200 to 198 (399 columns), on the top row.

| Template (page) | Columns by surface (x range, count, top y) | Sky patches below a column's top ground patch | Water agents at load |
|---|---|---|---|
| water-table-high (a2p5) | grass `soil` x -200..-65 (136, y -17); valley `rock1` x -64..82 (147, y -55..-24); grass `soil` x 83..199 (117, y -18) | 0 | 16,075 |
| water-table-low, -medium (a2p5) | the same ground as High except 6 patches of the one column x -65 at the left bank's edge | 0 each | 4,840; 9,975 (INVENTORY section 5) |
| permeability (a3p2) | slope `rock1` x -200..-168 (33, y -61..-15); farm `soil` x -167..3 (171, y -6); pavement `rock4` x 4..153 (150, y -6); slope `rock1` x 154..199 (46, y -62..-15) | 0 | 0 |

Read from the table:
- **a2p5 has no underground cavity.** In all three templates, no `sky` patch lies under any column's top ground
  patch: below the surface there is only `soil` and `rock1` (sand). The ground's water is water agents inside sand
  patches. This bears on ST-F-044.
- **a2p5: most rain lands on the land beside the river.** 253 of the 399 columns rain can fall on are grass bank
  columns (the 253 bank columns of `docs/completion/016-L0.md`), 147 are the valley. About 63 % of the rain lands on
  the banks, not in the river. L0 measured the water table rising from y -25 to about y -21 in the first model year, and
  the river at bank height by tick 1,037 (High, rain 0.5). This bears on ST-F-043.
- **a3p2 has no river.** The permeability template is a mound of sand with the farm and the pavement on its flat top
  (y -6), sloping to the bottom of the world at both ends. It has no valley, no channel and no water at load. What on
  a3p2 bears on rain falling outside a river is only this. Rain on the pavement stands and runs off its right edge,
  then soaks into the sand beside and under it. Rain on the farm soaks in. L0 measured pavement below-ground water
  rising from 14 to 300 agents between ticks 295 and about 1,013 (month 16.6), "water that ran off the pavement's ends
  and soaked in beside and under it" (`docs/completion/016-L0.md`, "Permeability (a3p2)"). There is no river to rise,
  so a3p2 cannot show that rain on land raises a river.
- **Not measured:** whether, and how soon, water from rain that lands on a2p5's banks reaches the river. A static read
  cannot say this. It needs a measuring unit in the browser: tag each new rain agent by the column it lands on (new
  members of `APP.rain` each tick), read positions once a model month, and count bank-tagged agents inside the valley
  below the river's water top. This is the method of `apps/activity/e2e/lab-measure.spec.ts`.

**P1. A Lab reveal entry for ST-F-044 (`MC-F-groundwater-lake`) on a2p5.**

- **Proposed entry** (to `reveal-lab.json` `entries`, after ST-F-035):

  ```json
  {
    "id": "ST-F-044",
    "seenEnough": "water-table-at-surface",
    "comparison": "within-run",
    "vary": [],
    "hold": [],
    "read": [
      {"display": "model-view", "at": ["left-bank", "right-bank"], "what": "water under the grass held in the spaces between the grains of sand, the ground filling from below, with no open pool or tunnel under the ground"},
      {"display": "model-view", "at": ["river"], "what": "the water in the river at the same height as the water in the ground beside it"}
    ],
    "minimumRuns": 1,
    "minimumRunsReason": "The ground holds water from the start of any run; one span at the High starting level also shows it fill to the top.",
    "availableOn": [{"page": "a2p5", "offers": "all"}],
    "settles": {"measure": "Load the Lab water model on a2p5 at each starting level; count the sky patches under each column's top ground patch (G3a, 2026-12-08: 0 in all three templates) and the water agents in sand patches below the bank columns at a read in a rain season."},
    "notes": ["A misconception the Lab refutes: in this model the water under the ground is only ever water in sand. The Flood Explorer cannot show it (misconceptions-flood.json tested_by: it shows the water table only as a line)."]
  }
  ```
- **"Seen enough" moment:** reuse `water-table-at-surface` (the ground full to its top beside the river; L0 at High,
  rain 0.5: ticks 1,037 to 1,098). This needs no new reader, but only a long run at High reaches it. A new moment,
  "water in the sand below a bank column", would be seen in any run. It needs a new reader field in `LAB_READ_KEYS`,
  so it is not drafted.
- **What entering it changes:**
  - ST-F-044 moves from `about: outside-the-model` to a claim record (mechanism) in `claims-flood.json` (claims 26 to
    27, about 17 to 16). It is a shared file, so FLOOD_CLAIM_MAP gains the record. It needs a `cannotShow` entry in
    `reveal-flood.json`, as ST-F-035 has, and it moves the flood claims and reach fixtures and the flood schemas again.
  - `LAB_SEEN_ENOUGH_RULES` gains `{claim: "ST-F-044", condition: "water-table-at-surface", page: "a2p5"}`.
  - LAB_CLAIM_MAP gains the record, and the Lab face poses it on a2p5 (P3).
- **Options:**
  - (a) Approve the entry as drafted, with `water-table-at-surface`.
  - (b) Approve it, and draft a new moment seen in any run.
  - (c) Leave ST-F-044 stateable only, with no reveal (today's state).
- **Best guess:** (a). The words read only what the model draws, and the measurement above shows the model has no
  cavity to draw.
- **Owner:** (a). From the owner, 2026-12-08, verbatim, for all three rows and the Lab rows: "P1 - a; P2 - a; P3 - b; you may change these all. Rows yes." (docs/completion/REVIEW-GUIDE-2026-12-08.md, last section).

**P2. A Lab reveal entry for ST-F-043 (`MC-F-rain-only-in-river`), moved from a3p2 to a2p5.**

- **Changed from G2a's draft, with the evidence.** G2a proposed one run on a3p2. G3a measured that a3p2's template has
  no river (table above), so a3p2 cannot show a river rising from rain on land. a2p5 has the river, and about 63 % of
  its rain lands on the banks. It also has the Follow water droplet button (`docs/sims/lab/INVENTORY.md` section 3:
  `followRainButton`, on both pages).
- **Proposed entry** (entered only after the measuring unit above confirms that bank water reaches the river):

  ```json
  {
    "id": "ST-F-043",
    "seenEnough": "<a new moment, drafted by the measuring unit: bank-landed water inside the river>",
    "comparison": "within-run",
    "vary": [],
    "hold": [],
    "read": [
      {"display": "model-view", "at": ["left-bank", "right-bank"], "what": "a followed droplet that lands on the grass beside the river sinking into the ground and moving through the sand toward the river"},
      {"display": "model-view", "at": ["river"], "what": "the water in the river rising while most of the rain falls on the land beside it"}
    ],
    "minimumRuns": 1,
    "minimumRunsReason": "The banks and the river are side by side in one span: one span shows both.",
    "availableOn": [{"page": "a2p5", "offers": "all"}],
    "settles": {"measure": "Run the Lab water model on a2p5 at the page's rain; tag each rain agent by the column it lands on; once a model month, count the agents that landed on a bank column and are now in the valley below the river's water top."},
    "notes": ["A misconception the Lab refutes. Curricular basis: a2p5's question 'Which of the following occurs when rain falls?', correct answer 'The water table both near and in the river increases' (docs/pedagogy/flooding-model/PAGES.md line 851). The Flood Explorer cannot show it (misconceptions-flood.json tested_by: it adds no rain to any land cell)."]
  }
  ```
- **What entering it changes:** the same kinds as P1 (claim record, `cannotShow` in `reveal-flood.json`, fixtures and
  schemas), plus a new seen-enough condition and a reader for it in `packages/contracts/src/sims/lab-facts.ts`.
- **Options:**
  - (a) Approve the entry on a2p5, to be entered after a measuring unit confirms the Lab shows it.
  - (b) Keep G2a's a3p2 draft. Not recommended: the measurement above shows a3p2 has no river.
  - (c) Leave ST-F-043 stateable only (today's state).
- **Best guess:** (a).
- **Owner:** (a). From the owner, 2026-12-08, verbatim, for all three rows and the Lab rows: "P1 - a; P2 - a; P3 - b; you may change these all. Rows yes." (docs/completion/REVIEW-GUIDE-2026-12-08.md, last section).

**P3. Where the statement card asks them.**

- **How the card chooses today.** The Lab face's statements are the claims of LAB_CLAIM_MAP. Each is on the Lab pages
  its `reveal-lab.json` entry offers in full, in flood's table order (`apps/activity/src/curricula/geo-flood-678/lab.ts`,
  K2). So an approved entry places the statement on the card. No separate placement row is needed.
- **Proposed placement:**
  - **a2p5:** ST-F-010, ST-F-034, then ST-F-043 (if P2 (a) is entered), then ST-F-044 (if P1 (a) is entered), in
    flood's table order. The card asks under its existing posing rules (`features/flood-statement.ts` `floodPoseProblem`: no run in progress, and, by amendment 11,
    not before a completed run), so after the student has run the model once. The card shows the approved words and the three standard responses. No new words.
  - **a3p2:** ST-F-035 only, unchanged.
  - **The open flood page and every Flood Explorer page:** neither statement. Their `pages` stay empty, and the
    Flood Explorer cannot test either.
  - **Until P1 or P2 is entered:** nowhere (today's state).
- **Options:**
  - (a) As proposed.
  - (b) Also on the open flood page with the Lab tab (`companion=lab:…`).
  - (c) Nowhere, whatever P1 and P2 say.
- **Best guess:** (a).
- **Owner:** (b). From the owner, 2026-12-08, verbatim, for all three rows and the Lab rows: "P1 - a; P2 - a; P3 - b; you may change these all. Rows yes." (docs/completion/REVIEW-GUIDE-2026-12-08.md, last section).

## G2a's first drafts of P1 to P3 (2026-12-07; superseded by G3a's section above, kept for the record)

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
- **Owner:** (superseded: answer on G3a's row of the same number above)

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
- **Owner:** (superseded: answer on G3a's row of the same number above)

**P3. Where the card may pose them.**

- **Proposed:** pose ST-F-044 on the Lab page a2p5 and ST-F-043 on a3p2, once P1 and P2 are approved. Until then,
  pose them nowhere. That is their state now (pages: none).
- **Words:** none new. The card shows the approved statement and the standard responses.
- **Options:**
  - (a) As proposed.
  - (b) Also pose them on the open flood page with the Lab tab.
  - (c) Pose them nowhere.
- **Best guess:** (a).
- **Owner:** (superseded: answer on G3a's row of the same number above)
