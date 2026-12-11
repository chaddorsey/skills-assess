# Flood claim gaps: draft claim records and reveal rules (plan 020, unit CG1, 2026-12-09)

**PROPOSED, NOT APPROVED.** Nothing on this sheet is in any store, table, fixture or schema. No claim record, reveal
entry, claim kind, named place, triad entry or page row was written. Each item ends with a blank **Owner:** line.

> **Correction, 2026-12-09 (plan 020 unit CG2, `docs/completion/020-CG2.md`).** The sentence above was true when CG1
> wrote it and is no longer true. On the owner's standing instruction (plan 020, "Waves for 2026-12-09": work proceeds
> on the best guess; a later answer wins), unit CG2 entered the best guesses of **CG-01, CG-02, CG-04, CG-11, CG-12**
> and **finding 4.1** (ST-F-026 `instructionCannotReveal` + a5p4, a5p5) into the stores, as drafted, with three
> recorded departures (CG-11's `settles` moved to a note; ST-F-016's counterpart statements reordered; the triad
> `needs` text). **The Owner lines below are still blank: the owner has not answered.** CG-05 was not built (it needs
> wording). Everything else on the sheet is unchanged.

> **The owner's answers, 2026-12-11 (recorded by plan 020 unit CG3, `docs/completion/020-CG3.md`).** Verbatim:
> "approve the five claim-gaps items; leave CG-05 unreachable" (plan 020, section "The owner's answers on the claim-gaps sheet and on wildfire's notebook (2026-12-11, verbatim)"). The owner answered **CG-01, CG-02, CG-04,
> CG-11 and CG-12** (approved as CG2 built them) and **CG-05** (left unreachable: no suggested third run); their Owner
> lines below are filled. The owner was not asked about CG-03, CG-06 to CG-10, CG-13 to CG-17 or finding 4.1: their
> Owner lines stay blank, and those items stand as the sheet's own verdicts (most are "stays unreachable", needing no
> decision). Finding 4.1, which CG2 entered on its best guess, stays a best guess.

> **CG-F1 (finding 4.1) approved, 2026-12-11 (recorded by plan 020 unit WF6, `docs/completion/020-WF6.md`).** The
> orchestrator put finding 4.1 to the owner as "the note that the climate statement (ST-F-026) cannot be shown on a5p5
> either (CG-F1)"; the owner, verbatim: "go with your guess" (plan 020, section "The owner on three follow-ups
> (2026-12-11, verbatim)"). So ST-F-026's `instructionCannotReveal` on a5p5 (and on the retired a5p4), as CG2 entered
> it, is approved as built; the sentence just above ("stays a best guess") no longer holds. Its Owner line in section 4
> is filled. Nothing in the store's data changed: only its two notes now record the approval.

- **Written by:** the CG1 drafting agent (Claude Opus 5.5), 2026-12-09.
- **Where:** worktree `/Users/chaddorsey/.hazbot-worktrees/cg1`, branch `cg1`, cut from `flood-engine` at `9826b09`.
- **Governing doc:** `docs/plans/2026-12-08-020-feat-central-question-and-notebook-plan.md`, section "Waves for
  2026-12-09" ("CG1: drafts that fill the content gaps (claim records and reveal rules)"). Where this sheet and the
  plan differ, the plan wins.
- **Standing instruction:** the owner, verbatim: "use your best guesses to proceed". So every item has a best guess.
  None of them is entered until the owner marks it.
- **Not read by any script.** The statement reader (`scripts/pedagogy-review-read.mjs`) reads only
  `flood-statements.md` and the `flood-statements-additions-*` and `flood-statements-revisions-*` files. So this
  sheet reaches no student and no table.

## Start here

**1. The audit.** `docs/completion/020-PA0-path-audit.md` section 4, with data in `tools/audit/out/static-reach.json`.
It sorted the 52 flood statement-on-page pairs (nine curriculum pages; the open page's views are not counted). 27 of
them could not be reached:

| Reason | Pairs |
|---|---|
| No claim record | 17 |
| Cross-page (needs runs on another page) | 7 |
| Cannot-show | 2 |
| Blocked by the page's own instruction (ST-F-026 on a5p2) | 1 |

**2. Section 0** re-checks all 27 against the tree after PA2. PA2 gave a3p4 Past/Present/Future buttons and gave a5p4
a Present button.

**3. Section 1** gives the counts by verdict.

**4. Section 2** gives one item per statement or group, ranked by impact on the silent and thin pages. The order of
pages is a3p4, a5p2, a4p7, a2p6, then the rest.

**5. Section 3** says what each proposal would move:
- the claim map;
- the fixtures and schemas;
- replay (`2ba4fae3a1b18c37aed4e1cd2f452ecf7708ea18`);
- H2 (`2e0a44345d75a0e30c66e09d50363f484d166b5e`).

None of these may move before the owner approves.

**6. Section 4** lists findings outside the brief.

**Precedents followed.**
- **Claim records:** `docs/completion/015-A2c.md`, the shape of the nine statements entered on 2026-12-05.
- **Reveal entries:** `docs/pedagogy/store/authored/reveal-flood.json`, its conventions C1 to C10.
- **Kinds:** `docs/pedagogy/store/authored/claim-kinds.json`, its conventions and `unclassified_about`.
- **Drafting for the owner:** `docs/pedagogy/review/flood-new-claims-2026-12-05.md` (plan 015 A2b) and
  `docs/completion/016-L5.md`. Drafts are PROPOSED, with options and a best guess.
- **Moving an "about" statement to a claim record:** plan 019 unit G4 moved ST-F-043 and ST-F-044 from `unclassified`
  to `classified` under an owner's answer (claims-flood.json, ST-F-043 flags).

**The rule that makes 17 pairs unreachable.** It is plan 012's decision D1: a claim record exists only for a statement
with a claim kind. The 17 no-record pairs are all "about" statements, listed in `claim-kinds.json` `unclassified`.

So every type (a) proposal below has two parts, and both are the owner's:
1. Move the statement from `unclassified` to `classified`.
2. Write its record and reveal entry.

`claim-kinds.json` itself invites part 1 for the risk statements. Its `unclassified_about.risk-and-consequence`
reads: "Could be read as interaction claims (two factors decide risk together) if the owner prefers."

## 0. Re-check after PA2 (measured on this tree)

**Method.** Both audit scripts were run at `9826b09`, from the repo root:

```
npx vitest run --config tools/audit/vitest.config.ts static-reach
npx vitest run --config tools/audit/vitest.config.ts paths-offline
```

Both passed. Their outputs were compared with the committed PA0 outputs and then restored with
`git checkout tools/audit/out/`, so nothing under `tools/audit/out/` changed. The new outputs were kept outside the
repo, in the session scratchpad.

**Results.**
- **No verdict changed.** Across the 52 pairs, the static script's verdicts are identical to PA0's.
- **The script's cross-page label is stale for a3p4 and a5p4.** `static-reach.audit.ts` labels a claim cross-page
  whenever its reveal varies `time-period`. It does not look at what the page offers. After PA2:
  - `availableOn` gives a3p4 and a5p4 `offers: all` for ST-F-014, 015, 027 and 028, so those comparisons can be run on
    the page itself.
  - a5p5 still offers ST-F-028 and 031 only in part, missing `time-period present`.
- **The offline paths confirm it** (`paths-offline`, the per-run budget on this tree):
  - On a3p4, a Past run of heavy/long/high followed by the same storm on present **delivers the ST-F-014 card**.
  - On a5p4, a Present run followed by the intended future run **delivers ST-F-027**. ST-F-028 is raised in the same
    run and held back by "budget: one card already this run".
  - PA2's browser spec `e2e/pa2-pages.spec.ts` saw ST-F-014 become due on a3p4 (`docs/completion/020-PA2.md`,
    "Browser results").
- **a3p4 is still silent on the page's own path.** a3p4's text asks for one present run only (PAGES.md 1217). The past
  storm is a snapshot picture (1199, 1211). On that path a fresh student still gets nothing: the paths output shows
  `fresh:a3p4:intended` raising only ST-F-042, which is refused because it is not one of a3p4's statements.
  - So the buttons make a3p4 reachable, but not reached.
  - Only a claim that one present run can reveal fills the page's own path. That is item CG-01.

| # | Page | Statement | PA0 verdict | After PA2 | Verdict on this sheet | Item |
|---|---|---|---|---|---|---|
| 1 | a3p4 | ST-F-033 | no-claim-record | unchanged | (a) record | CG-01 |
| 2 | a5p2 | ST-F-033 | no-claim-record | unchanged | (a) record | CG-01 |
| 3 | a3p4 | ST-F-017 | no-claim-record | unchanged | (a) record (see counterpart) | CG-02 |
| 4 | a5p2 | ST-F-017 | no-claim-record | unchanged | (a) record (see counterpart) | CG-02 |
| 5 | a3p4 | ST-F-014 | cross-page | **reachable on the page** (offers all; measured) | re-check: no change needed | CG-03 |
| 6 | a3p4 | ST-F-015 | cross-page | **reachable on the page** (offers all; three maps) | re-check: no change needed | CG-03 |
| 7 | a3p4 | ST-F-016 | no-claim-record | unchanged | (a) record (see counterpart) | CG-04 |
| 8 | a5p4 | ST-F-016 | no-claim-record | unchanged | (a) record (see counterpart) | CG-04 |
| 9 | a5p2 | ST-F-026 | instruction-cannot | unchanged | (c) fix | CG-05 |
| 10 | a5p2 | ST-F-022 | no-claim-record | unchanged | (b) stays | CG-06 |
| 11 | a4p5 | ST-F-022 | no-claim-record | unchanged | (b) stays | CG-06 |
| 12 | a3p4 | ST-F-018 | no-claim-record | unchanged | (b) stays | CG-07 |
| 13 | a4p7 | ST-F-018 | no-claim-record | unchanged | (b) stays | CG-07 |
| 14 | a3p4 | ST-F-035 | cannot-show | unchanged | (b) stays | CG-08 |
| 15 | a4p7 | ST-F-024 | no-claim-record | unchanged | (b) stays | CG-09 |
| 16 | a4p7 | ST-F-025 | no-claim-record | unchanged | (b) stays | CG-10 |
| 17 | a2p6 | ST-F-013 | no-claim-record | unchanged | (a) record | CG-11 |
| 18 | a2p6 | ST-F-012 | no-claim-record | unchanged | (a) record (see counterpart) | CG-12 |
| 19 | a2p6 | ST-F-007 | no-claim-record | unchanged | (b) stays | CG-13 |
| 20 | a2p1 | ST-F-007 | no-claim-record | unchanged | (b) stays | CG-13 |
| 21 | a5p4 | ST-F-015 | cross-page | **reachable on the page** (offers all) | re-check: no change needed | CG-14 |
| 22 | a5p4 | ST-F-027 | cross-page | **reachable on the page** (offers all; measured) | re-check: no change needed | CG-14 |
| 23 | a5p4 | ST-F-028 | cross-page | **reachable on the page** (offers all; raised, budget-held) | re-check: no change needed | CG-14 |
| 24 | a5p5 | ST-F-028 | cross-page | still cross-page (part: missing present) | (b) wait for PA3 | CG-15 |
| 25 | a5p5 | ST-F-031 | cross-page | still cross-page (part: missing present) | (b) wait for PA3 | CG-15 |
| 26 | a4p5 | ST-F-036 | cannot-show | unchanged | (b) stays | CG-16 |
| 27 | a1p7 | ST-F-003 | no-claim-record | unchanged | (b) stays | CG-17 |

## 1. Counts by verdict (27 pairs, 19 statements)

| Verdict | Pairs | Statements |
|---|---|---|
| (a) propose a claim record and reveal entry | 8 | 5: ST-F-033, 017, 016, 013, 012 |
| (b) stays unreachable, with what covers it instead | 13 | 10: ST-F-022, 018, 035, 024, 025, 007, 036, 003, plus ST-F-028 and 031 on a5p5 (waiting for PA3) |
| (c) fix ST-F-026 on a5p2 | 1 | 1 |
| Re-check: reachable on the page since PA2, no change needed | 5 | 4: ST-F-014 and 015 on a3p4; ST-F-015, 027 and 028 on a5p4 |

The statement column sums to 20 because ST-F-028 has two verdicts: reachable on a5p4, and waiting for PA3 on a5p5.

Of the 13 (b) pairs, 11 are permanent (model limits, or not a claim about the system). The other 2 (a5p5) clear when
PA3 combines a5p4 and a5p5 with the buttons.

## 2. Items, ranked

Each (a) item gives the draft claim record in the shape of `claims-flood.json`, without the `dimensions`, `systems`
and `basis` blocks, which follow mechanically as in 015-A2c. It also gives the draft reveal entry in the shape of
`reveal-flood.json`, without the derived `availableOn` and the `basis` quotes, which the check fills and verifies.
Basis lines are given in prose under each draft.

Line numbers:
- "PAGES.md n" is `docs/pedagogy/flooding-model/PAGES.md` line n.
- "INV n" is `docs/sims/flooding-model/INVENTORY.md` line n.
- "TE" is an entry of `docs/pedagogy/store/teacher-guidance.json`.

---

### CG-01. ST-F-033 on a3p4 and a5p2: a record and a reveal (a). **Rank 1: fills a3p4's own path**

> "A flood can affect people whose buildings stay dry, by cutting off the roads they need." (knowledge, K-LP-F-C3;
> pages a3p4, a5p2; now `about: risk-and-consequence`)

**Why first.** a3p4 is silent on its own path: one present run of heavy/long/high (section 0). Of a3p4's seven
statements, this is the only one a single present run can show.
- The page asks: "During the flood in Silver City, what happens along Route 8 shown in the bottom right corner of the
  map? How does this affect people throughout the whole Silver City region?" (PAGES.md 1281).
- The Teacher Edition's exemplar answers from the run: "Route 8 becomes completely blocked by water during the flood."
  (TE `tg:F:17935:1`, a3p4).
- a5p2's first run is the same storm on the same map (PAGES.md 1911). The page asks about Brookside University:
  "How might the extreme flood have impacted the people going to school or working at Brookside University?"
  (PAGES.md 1975). The TE answer is "will not experience direct flood risks but they will be impacted by the flood"
  (`tg:F:17988:1`).

**Kind (moves claim-kinds.json).** `mechanism`.
- Reason: "a because claim, a process or its steps" (convention 4). "By cutting off the roads they need" names the way
  a dry place is affected.
- What bears on it is "a run plus what was seen during it" (the kinds table).
- Alternative: `effect`, as ST-F-001 is filed (a place's position as the cause, read on the map in one run).

**Draft claim record:**

```json
{
  "id": "ST-F-033", "node": "K-LP-F-C3", "nodeKind": "knowledge", "claimKind": "mechanism",
  "relation": {
    "causes": [], "outcome": null, "direction": null, "condition": null,
    "mechanism": "floodwater covers the roads, so places that stay dry are cut off from the places people need to reach",
    "plain": "A flood can cut off people whose buildings stay dry, by covering the roads they need.",
    "notes": [
      "A road is not a setting and no outcome id names a place other than the three gauges and placed levees (INV 196-204: the run's outcome records flood acres, gauge readings, cross-sections and levee water levels): causes empty, outcome null.",
      "Who is affected, and how, is not in the model (W6-no-damage, approved: \"It does not show damage to homes, roads or people.\"); the reading is the road under water while places it links stay dry."
    ]
  },
  "trueInModel": true,
  "truth": { "from": ["knowledge-statement", "teacher-edition", "tested_by"], "evidence": [
    { "source": "teacher-edition", "entry": "tg:F:17935:1", "quote": "Route 8 becomes completely blocked by water during the flood.", "settles": "model", "note": "Names a road on the simulation's Silver City map, on the page's own run." },
    { "source": "tested_by", "node": "MC-F-only-flooded-places-affected", "quote": "Run the storm on Silver City and watch Route 8 and the other roads go under water; note the places that stay dry but are cut off.", "settles": "model" }
  ] },
  "counterpart": null,
  "learningPoint": "LP-F-C3",
  "flags": [
    "Plan 020 CG1 draft: moved from about (risk-and-consequence) to a claim record. True here for the road under water; the people affected are outside the model (as ST-F-026's warmer climate)."
  ]
}
```

**Draft reveal entry:**

```json
{
  "id": "ST-F-033", "seenEnough": "B", "comparison": "within-run", "vary": [],
  "hold": [
    { "setting": "rain-amount", "values": ["heavy"] },
    { "setting": "storm-length", "values": ["long"] },
    { "setting": "starting-water-level", "values": ["high"] },
    { "setting": "time-period", "values": ["present"] },
    { "setting": "levees", "values": ["none"] }
  ],
  "read": [
    { "display": "map", "at": ["route-8", "higher-ground"], "when": "peak", "what": "whether water covers Route 8 while places beside it stay dry" },
    { "display": "maps", "what": "the Places layer, which names the places the road links" }
  ],
  "minimumRuns": 1, "minimumRunsReason": "One run that floods, read at a road and at the dry places it links.",
  "partCannotShow": { "what": "who is affected and how", "reason": "the simulation computes water, not damage or who is cut off" },
  "notes": ["The storm is held by value: whether Route 8 goes under water in smaller storms is not measured."]
}
```

- **New named place (moves `reveal-flood.json` `named`):**
  `{ "id": "route-8", "kind": "place", "plain": "Route 8, the road in the bottom right corner of the Silver City map" }`,
  with basis PAGES.md 1281 "what happens along Route 8 shown in the bottom right corner of the map".
- **`seenEnough` B** (past the peak, still flooded), as ST-F-001, the other map-read within-run claim. The card then
  comes while the map still shows water.
- **The holds** are a3p4's run (PAGES.md 1217) and a5p2's first run (PAGES.md 1911). `reveal.ts` `singleHoldsOk`
  enforces value holds on a within-run claim, so only that storm reveals it.
  - The hold on present: Route 8 is named on the Silver City map, and the past map is not known to have it.
  - The hold on no levees: a levee could keep the road dry.
- **`availableOn` (to be derived, not computed here).** Expected `all` on a3p4, a4p5, a4p7, a5p2 and a5p4 (by the
  Present button). Expected `part` (missing time-period present) on a1p7, a2p1, a2p6 and a5p5.
- **Settles (unmeasured, for whoever enters it):**
  - which map layer labels Route 8: a3p4 opens on `mapType=permeability` (PAGES.md 1293), a5p2 on `street`;
  - whether Route 8 goes under water on the future map too.
- **No triad.** It needs a `noTriad` entry, as 015-A2c gave ST-F-034.
- **What it would bring in:**
  - a3p4's single intended run gets a card for one of the page's own statements. Today it gets nothing.
  - a5p2's run 1 gets an own-page claim to weigh against ST-F-042, the PA1 own-first rule.
  - A stance on ST-F-033 is one trigger of the approved `impacts` resource card (`resources.ts`, "a stance on
    ST-F-017, ST-F-022 or ST-F-033"). That card is shown only with `pictures=1`.
  - With CG-02, a "Prove me wrong" pair exists on both pages.

**Rejected.**
- Leaving ST-F-033 as an about statement. a3p4 would stay silent on its own path, and the TE answers the question from
  the run.
- A "runs" comparison (road dry in a small storm against under water in a big one). The page asks for one run, and
  nothing in the sources compares two.

**Best guess:** approve as drafted (kind `mechanism`, the holds above, the new place `route-8`).

**Owner:** approved, 2026-12-11. The owner, verbatim: "approve the five claim-gaps items" (plan 020, section "The owner's answers on the claim-gaps sheet and on wildfire's notebook (2026-12-11, verbatim)"). Approved as unit CG2 built it (`docs/completion/020-CG2.md`); recorded by unit CG3.

---

### CG-02. ST-F-017 on a3p4 and a5p2: a record that reads its counterpart's reveal (a). **Rank 2**

> "A flood only affects people whose buildings are under water." (misconception MC-F-only-flooded-places-affected;
> pages a3p4, a5p2; now `about: risk-and-consequence`)

**Kind:** `mechanism`. Convention 2: a statement that denies a claim takes the kind of what it denies, here ST-F-033.

**Draft claim record (the key fields):**

```json
{
  "id": "ST-F-017", "node": "MC-F-only-flooded-places-affected", "nodeKind": "misconception", "claimKind": "mechanism",
  "relation": { "causes": [], "outcome": null, "direction": null, "condition": null,
    "mechanism": "a flood reaches people only through water in their own building",
    "plain": "A flood only affects people whose buildings are under water (as the statement says).",
    "notes": ["As ST-F-033: no setting or outcome id names a road or a building."] },
  "trueInModel": false,
  "truth": { "from": ["misconception-statement", "tested_by"], "evidence": [
    { "source": "tested_by", "node": "MC-F-only-flooded-places-affected", "quote": "note the places that stay dry but are cut off", "settles": "model" } ] },
  "counterpart": {
    "competesWith": [{ "node": "K-LP-F-C3", "statementsOnNode": ["ST-F-022", "ST-F-033"] }],
    "statements": [{ "id": "ST-F-033", "onCompetingNode": true, "why": "Roads under water cut off people whose buildings stay dry." }]
  },
  "learningPoint": "LP-F-C3"
}
```

**Draft reveal entry:**

```json
{ "id": "ST-F-017", "seenEnough": "B", "seeCounterpart": "ST-F-033",
  "why": "Its tested_by (MC-F-only-flooded-places-affected: \"watch Route 8 and the other roads go under water; note the places that stay dry but are cut off\") is ST-F-033's reading." }
```

- **The pairing is already on record:**
  - `misconceptions.json` has the edge `MC-F-only-flooded-places-affected competes-with K-LP-F-C3`.
  - 015-A2c says "ST-F-033's rival is ST-F-017; an about entry has no counterpart field, so that pairing stays recorded
    in GAP-F-15".
  - This item writes that pairing into the record.
- **Shape:** the same as ST-F-002, `seeCounterpart` with the counterpart's `seenEnough`.
- **Rejected:** a separate reveal of its own. Nothing tells the two apart except the same reading.

**Best guess:** approve together with CG-01. If CG-01 is declined, this item falls with it.

**Owner:** approved, 2026-12-11. The owner, verbatim: "approve the five claim-gaps items" (plan 020, section "The owner's answers on the claim-gaps sheet and on wildfire's notebook (2026-12-11, verbatim)"). Approved as unit CG2 built it (`docs/completion/020-CG2.md`); recorded by unit CG3.

---

### CG-03. ST-F-014 and ST-F-015 on a3p4: reachable since PA2 (re-check). **Rank 3**

- **Status.**
  - Both now have `offers: all` on a3p4.
  - ST-F-014 is measured: offline, its card is delivered after a Past run; in the browser, PA2's spec saw it become
    due.
  - ST-F-015 needs runs on past, present and future (`vary time-period past | present | future`). PA4's `same` holds
    apply.
- **No store change is proposed.**
- **Residual gap.** The page text never asks for a Past run: the past storm is a snapshot picture (PAGES.md 1199,
  1211). So a student who follows the page alone never reaches ST-F-014. Three options:
  1. Leave it, and rely on CG-01 to give the page's own path a card. **Best guess.**
  2. In F1 (the framing pass), draft a line that invites the Past run, e.g. "You can run Silverton too: press Past in
     the Maps tab." That is new student-facing wording, for the owner.
  3. Let R-suggest offer the comparison. R-suggest fires only for a claim the student has already answered
     (`flood-situations.ts` `close`), so it would need an engine change. Rejected here: an engine change is outside
     CG1's drafts-only scope.

**Best guess:** option 1 now, and option 2 handed to F1.

**Owner:** ____

---

### CG-04. ST-F-016 on a3p4 and a5p4: a record that reads ST-F-014's reveal (a). **Rank 4**

> "Silver City is at more risk only because more people live there." (misconception MC-R-risk-is-people-only;
> pages a3p4, a5p4; now `about: risk-and-consequence`)

**Kind:** `effect`.
- It denies that the flood itself changes. That is the effect of building and paving (ST-F-014, an effect), and what
  bears on it is a pair of runs that differ in the map.
- Alternative: `interaction`, if the owner takes the risk statements as interactions (CG-11). Its competing node is
  K-LP-F-R1.

**Draft claim record (the key fields):**

```json
{
  "id": "ST-F-016", "node": "MC-R-risk-is-people-only", "nodeKind": "misconception", "claimKind": "effect",
  "relation": { "causes": ["time-period"], "outcome": "flood-area", "direction": "no effect", "condition": null, "mechanism": null,
    "plain": "Silver City's greater risk comes only from its people, not from more flooding (as the statement says).",
    "notes": ["Read as denying that the map changes the flood: people are not a setting."] },
  "trueInModel": false,
  "truth": { "from": ["misconception-statement", "tested_by"], "evidence": [
    { "source": "tested_by", "node": "MC-R-risk-is-people-only", "quote": "the risk difference includes more flooding, not only more people", "settles": "model" },
    { "source": "teacher-edition", "entry": "tg:F:17933:1", "quote": "The flood covers more acres in the present.", "settles": "model" } ] },
  "counterpart": {
    "competesWith": [{ "node": "K-LP-F-R1", "statementsOnNode": ["ST-F-013"] }, { "node": "K-LP-F-C6", "statementsOnNode": [] }],
    "statements": [
      { "id": "ST-F-014", "onCompetingNode": false, "why": "The same storm floods more acres on the more built-up map." },
      { "id": "ST-F-013", "onCompetingNode": true, "why": "Risk is likelihood and what there is to lose together." } ]
  },
  "learningPoint": "LP-F-R1",
  "flags": ["The people half is outside the model (W6-no-damage)."]
}
```

**Draft reveal entry:**

```json
{ "id": "ST-F-016", "seenEnough": "A", "seeCounterpart": "ST-F-014",
  "why": "Its tested_by (MC-R-risk-is-people-only: \"Run the same storm on Silverton and Silver City and read the acres and days flooded for each\") is ST-F-014's reading." }
```

**Notes.**
- `statementsOnNode` for K-LP-F-C6 is to be recomputed on entry. No flood statement is known to sit there.
- **What it would bring in.** ST-F-016 is one of `RISK_STATEMENTS` in `resources.ts`. Posing it triggers the approved
  `risk-claims` dispute (signs W13-risk-013, 012 and 016, status approved-reuse). With `pictures=1` it also triggers
  the three risk-word cards. Today none of these can fire, because no risk statement is ever posed.
- **a5p4 is awkward.** There the page compares Silver Metropolis with Silver City (PAGES.md 2063). ST-F-014's reveal
  on a5p4 needs a past run and a present run, both offered by the buttons. Alternatives:
  - Make ST-F-027 the counterpart reveal on a5p4. `seeCounterpart` takes one id, so this would need a schema change.
    Rejected.
  - Drop a5p4 from ST-F-016's pages. That changes approved pages. Rejected.

**Best guess:** approve, with `effect` and `seeCounterpart` ST-F-014 on both pages.

**Owner:** approved, 2026-12-11. The owner, verbatim: "approve the five claim-gaps items" (plan 020, section "The owner's answers on the claim-gaps sheet and on wildfire's notebook (2026-12-11, verbatim)"). Approved as unit CG2 built it (`docs/completion/020-CG2.md`); recorded by unit CG3.

---

### CG-05. ST-F-026 on a5p2: a fix (c). **Rank 5: a5p2's own comparison**

> "A heavier storm from a warmer climate can make floods bigger and longer." (knowledge, K-LP-F-C8; page a5p2)

**The block.**
- The page's two runs change rain and storm length together: heavy/long/high, then extreme/very long/high (PAGES.md
  1911, 1915).
- The reveal holds storm length the same.
- The owner ruled on 2026-12-05 (f4-reveal-026): "Record the page as unable to reveal the claim; do not loosen the
  condition." `instructionCannotReveal` names a5p2.

**Measured on this tree.** `paths-offline`, `fresh:a5p2:intended+extra`: a third run of extreme/**long**/high delivers
the ST-F-026 card under the per-run budget. The reveal entry already says "a student who holds the storm length there
can still reveal it".

| Option | What | Moves | Verdict |
|---|---|---|---|
| c1 | A hazbot suggestion after the page's second run: one more run that holds the first run's storm length. Draft words, PROPOSED: "One more run? Set the rain to extreme, but keep the storm long and the water high. Then only the rain is different from your first run." Built as a general rule: on a page that records `instructionCannotReveal` for a claim, once the page's prescribed runs are done, suggest the run that holds what the instruction changed. Switch-gated, like the engine changes for scaffolding. | engine (new suggestion row); words for approval; H2 (moves on a5p2) when on in the product profile; replay unchanged when off | **best guess** |
| c2 | Add a third prescribed run to a5p2's row in `FLOOD_PAGE_TABLE` | the page table would misquote Concord's page, whose text has two runs (`askSources`, PAGES.md 1907) | rejected |
| c3 | Loosen the reveal: vary storm length `together` with the rain, as the page does | the owner's ruling forbids it ("do not loosen the condition") | rejected |
| c4 | Retarget ST-F-026 to a5p4 or a5p5, whose `availableOn` is `all` | on those pages `rainStrength=[0.0025,0.005,0.0125,0.01]` makes "extreme" weaker than "heavy" (PA4 section 3: the original module has it, so it is left). A heavy-against-extreme pair there would show the opposite of the claim. See section 4, finding 1 | rejected |
| c5 | Retarget the statement to a different claim (e.g. "more rain over the same storm length makes a bigger flood") | changes approved wording | rejected |

**Best guess:** c1, and draft its words in F1 or a wording sheet. The reveal entry is unchanged.

**Owner:** leave unreachable. The owner, 2026-12-11, verbatim: "leave CG-05 unreachable" (plan 020, section "The owner's answers on the claim-gaps sheet and on wildfire's notebook (2026-12-11, verbatim)"). ST-F-026 stays unreachable on a5p2; option c1 (the suggested third run) is not built.

---

### CG-06. ST-F-022 on a5p2 and a4p5: stays unreachable (b). **Rank 6**

> "A flood at the hospital would hurt more people than a flood in an empty field." (knowledge, K-LP-F-C3; now
> `about: risk-and-consequence`)

**Why it stays.**
- The claim compares harm to people at two places. The model computes water, not harm: the run's outcome has no
  people or damage (INV 196-204), and the approved note line W6-no-damage says so to students.
- Whether the hospital floods is ST-F-019's reading (protected-place).
- A record would have to be `trueInModel: "unknown"`, with nothing in the simulation that could settle it.

**What covers it instead:**
- the page's own questions (PAGES.md 1953, which places "are likely to impact the most people"; 1697, which place to
  protect);
- the approved `impacts` resource card, which is triggered by a stance on ST-F-022;
- the "What this model leaves out" note (W6-title, W6-no-damage), on a claim no run can show.

**Alternative:** a record with `partCannotShow` for the whole comparison. Rejected: nothing in it would be shown.

**Best guess:** stays an about statement.

**Owner:** ____

---

### CG-07. ST-F-018 on a3p4 and a4p7: stays unreachable (b). **Rank 7**

> "I can say how sure I am and then explain why using what the model showed." (knowledge, K-LP-F-R2; `about:
> certainty-and-decision`)

**Why it stays.** It is about the student's own reasoning, not about how floods behave (claim-kinds convention 5).

**What covers it instead:**
- The notebook's claims, built and approved in CL1 (plan 020): "Still investigating" turns a statement into "I think";
  attaching a run and pressing "Make this a Claim" makes it "I claim". That is this statement acted out.
- "Prove me wrong" (PW1).
- The pages' own certainty questions (PAGES.md 1265, 1277, 1823, 1835).
- The certainty question on the card was retired in PA2 (`certainty=1` is inert).

**Best guess:** stays. A later unit could count a claim with attached evidence as evidence for K-LP-F-R2 in reporting
(RP1's ground, not CG1's).

**Owner:** ____

---

### CG-08. ST-F-035 on a3p4: stays cannot-show (b). **Rank 8**

> "Rain soaks into farmland, but on pavement it cannot soak in, so it runs off." (knowledge, K-LP-F-C4; `cannotShow`)

**Why it stays.**
- The owner ruled on 2026-12-05: "use option 3 for now".
- The model's code adds no rain to the surface of land cells (claims-flood.json ST-F-035 flags).

**What covers it instead:**
- The Lab: `reveal-lab.json` ST-F-035 is available on a3p2.
- The approved note line W6-no-rain-on-land.
- On a3p4 the effect half is ST-F-014, reachable since PA2.

**Best guess:** stays, with no change.

**Owner:** ____

---

### CG-09. ST-F-024 on a4p7: stays unreachable (b). **Rank 9**

> "If I cannot be completely sure the levees work, it is better to wait than to build them." (misconception
> MC-R-wait-for-certainty; `about: certainty-and-decision`)

**Why it stays.**
- It is a decision under uncertainty. Its approved responses include "opinion, cannot test". It is the only flood
  statement that offers that response (checked in statements-flood.json).
- Its tested_by experiment (two levee arrangements under the same storm, highest water at gauge 1) is the evidence for
  choosing, not a test of waiting.

**What covers it instead:** triad TR-F-11 (`kind: opinion`, target ST-F-030) carries it as a position.

**Alternative:** a record with `seeCounterpart` ST-F-023. Rejected, for two reasons:
- ST-F-023 does not state the claim it denies;
- K-LP-F-R2 has no claim statement of its own.

**Best guess:** stays.

**Owner:** ____

---

### CG-10. ST-F-025 on a4p7: stays unreachable (b). **Rank 10**

> "I can be fairly sure about what the model shows and still not sure about a real flood." (knowledge, K-LP-F-C5;
> `about: model-limits`)

**Why it stays.** It is about the model's limits, not the flood.

**What covers it instead:** the approved note "What this model leaves out" (W6-intro to W6-no-upstream), whose
trigger is a stance on a claim no run can show.

**Best guess:** stays. Optionally, a later unit could trigger the W6 note from a stance on ST-F-025, through the
console or a triad. That is not proposed here.

**Owner:** ____

---

### CG-11. ST-F-013 on a2p6: a record and a reveal (a). **Rank 11: a2p6's second run**

> "Risk is higher where a flood is likely and there is more to lose." (knowledge, K-LP-F-R1; now
> `about: risk-and-consequence`)

**Why.**
- a2p6's Q21 asks for exactly this, from the run: "Which area would be at the highest risk of flood damage when the
  water level is medium? Remember to check the water level at all three gauges! Consider both the likelihood of
  flooding and the damage flooding can cause in the area." (PAGES.md 963-965).
- The page names what each gauge sits beside: "Gauge 1 is located on undeveloped land", "Gauge 2 is located near the
  Hidden Valley Farm", "Gauge 3 is located near the edge of the City of Silverton" (PAGES.md 895-899).
- The TE answer: "When thinking about both the likelihood of flooding and the potential damage, the area around gauge
  3 is at the highest risk." (`tg:F:17910:1`).
- Measured offline, a2p6's second intended run (heavy, medium storm, water medium) gets no card today. ST-F-013 would
  give it one.

**Kind:** `interaction`, the reading that `claim-kinds.json` itself offers: "Could be read as interaction claims (two
factors decide risk together) if the owner prefers."

**Draft claim record (the key fields):**

```json
{
  "id": "ST-F-013", "node": "K-LP-F-R1", "nodeKind": "knowledge", "claimKind": "interaction",
  "relation": { "causes": ["starting-water-level"], "outcome": null, "direction": "depends", "condition": null, "mechanism": null,
    "plain": "Risk at a place depends on how likely it is to flood and on what is there to lose, together.",
    "notes": ["Likelihood is read at the three gauges (whether the river stage passes the flood-stage line); what is there to lose is read from the page's description of each gauge site, not from the model; risk has no outcome id: outcome null."] },
  "trueInModel": true,
  "truth": { "from": ["knowledge-statement", "teacher-edition", "tested_by"], "evidence": [
    { "source": "teacher-edition", "entry": "tg:F:17910:1", "quote": "the area around gauge 3 is at the highest risk", "settles": "model", "note": "Names a gauge." },
    { "source": "tested_by", "node": "MC-R-risk-is-flood-size-only", "quote": "compare water height at gauges 1, 2 and 3 with what each gauge sits beside", "settles": "model" } ] },
  "counterpart": null, "learningPoint": "LP-F-R1",
  "flags": ["What there is to lose is outside the model (W6-no-damage); true here for where water reaches, set beside the page's description of each site."]
}
```

**Draft reveal entry:**

```json
{
  "id": "ST-F-013", "seenEnough": "E", "comparison": "within-run", "vary": [],
  "hold": [
    { "setting": "rain-amount", "values": ["heavy"] },
    { "setting": "storm-length", "values": ["medium"] },
    { "setting": "starting-water-level", "values": ["medium"] },
    { "setting": "time-period", "values": ["past"] }
  ],
  "read": [
    { "display": "gauge1", "at": ["gauge-1"], "what": "whether the river stage passes the flood-stage line beside undeveloped land" },
    { "display": "gauge2", "at": ["gauge-2"], "what": "the same beside Hidden Valley Farm" },
    { "display": "gauge3", "at": ["gauge-3"], "what": "the same near the edge of Silverton" }
  ],
  "minimumRuns": 1, "minimumRunsReason": "One run, read at the three gauge sites.",
  "partCannotShow": { "what": "what there is to lose at each site", "reason": "the simulation computes water, not damage" },
  "settles": { "measure": "At heavy rain, a medium storm and a medium starting level on the past map, record for each gauge whether its River Stage line passes the flood-stage line, and when." }
}
```

**Basis.**
- **Holds:** PAGES.md 921 ("set the Amount of Rain to heavy and the Storm Duration to medium") and 963 ("when the
  water level is medium").
- **Hold on past:** the gauge sites are described for Silverton (895-899).
- **`seenEnough` E:** past the peak, with a gauge above its baseline, as ST-F-011, the page's other gauge-read claim.
- **Gauge ids:** `gauge-1` and the others are used as in ST-F-011's `read`.

**Rejected:**
- A "runs" comparison across water levels. That is ST-F-011's comparison.
- Leaving it about. This would leave the approved risk dispute (W13) with no trigger anywhere.

**Best guess:** approve, kind `interaction`.

**Owner:** approved, 2026-12-11. The owner, verbatim: "approve the five claim-gaps items" (plan 020, section "The owner's answers on the claim-gaps sheet and on wildfire's notebook (2026-12-11, verbatim)"). Approved as unit CG2 built it (`docs/completion/020-CG2.md`); recorded by unit CG3.

---

### CG-12. ST-F-012 on a2p6: a record that reads ST-F-013's reveal (a). **Rank 12**

> "The place that floods the most is the place at the highest risk." (misconception MC-R-risk-is-flood-size-only; now
> `about: risk-and-consequence`)

**Kind:** `interaction`. Convention 2: it denies ST-F-013.

**Draft record:**
- `trueInModel: false`.
- Evidence: `tested_by` MC-R-risk-is-flood-size-only, "compare water height at gauges 1, 2 and 3 with what each gauge
  sits beside", settles model.
- Counterpart: `competesWith` K-LP-F-R1 and K-LP-F-C6; `statements` `[{ "id": "ST-F-013", "onCompetingNode": true }]`.
- `learningPoint` LP-F-R1.

**Draft reveal entry:**

```json
{ "id": "ST-F-012", "seenEnough": "E", "seeCounterpart": "ST-F-013",
  "why": "Its tested_by (MC-R-risk-is-flood-size-only: \"At medium starting water level, run the storm and compare water height at gauges 1, 2 and 3 with what each gauge sits beside\") is ST-F-013's reading." }
```

**Best guess:** approve together with CG-11. If CG-11 is declined, this item falls with it.

**Owner:** approved, 2026-12-11. The owner, verbatim: "approve the five claim-gaps items" (plan 020, section "The owner's answers on the claim-gaps sheet and on wildfire's notebook (2026-12-11, verbatim)"). Approved as unit CG2 built it (`docs/completion/020-CG2.md`); recorded by unit CG3.

---

### CG-13. ST-F-007 on a2p6 and a2p1: stays unreachable (b). **Rank 13**

> "To see what the rain does, I should change only one setting at a time." (knowledge, K-LP-F-R3; `about: procedure`)

**Why it stays.** It is a statement about how to compare (convention 5), not about the flood.

**What covers it instead:**
- triad TR-F-06, which carries it as a position;
- the engine's S3 fact, which records several settings moved together on a page with no pair of runs one setting
  apart (`flood-situations.ts`, `severalTogether`);
- the reveal conditions of every "runs" claim, which only count pairs one setting apart (`reveal.ts` `pairQualifies`).

**Best guess:** stays.

**Owner:** ____

---

### CG-14. ST-F-015, 027 and 028 on a5p4: reachable since PA2 (re-check)

- All three have `offers: all` on a5p4.
- **ST-F-027 is measured:** delivered after a Present run.
- **ST-F-028** is raised in the same run and held back by the per-run budget, so it comes on a later run.
- **ST-F-015** carries PA4's cross-page `same` check. On the page it is a plain same-page comparison.
- **No change is proposed.** a5p4's `rainStrength` applies on both of its maps, so its present-versus-future
  comparison is fair within the page (020-PA2 section 2).

**Best guess:** no change.

**Owner:** ____

---

### CG-15. ST-F-028 and 031 on a5p5: still cross-page (b), waiting for PA3

- a5p5 offers only the future map, so both claims are `part`, missing time-period present.
- PA3 combines a5p4 and a5p5 (owner: "agree on the combines").
- **Best guess:** the combined page keeps a5p4's `timePeriodButtons=true`. Both claims then become `all` there, with no
  store change.
- If PA3 drops the buttons, the continuing student's record still carries a present arm (a4p7's levee runs; PA0
  section 6, a5p5).
- **No claim change is proposed.**

**Owner:** ____

---

### CG-16. ST-F-036 on a4p5: stays cannot-show (b)

> "A levee makes the river bank higher, so the river has to rise more before the land behind it floods."

**Why it stays.**
- The owner's ruling: "use option 3 for now".
- There is no Lab entry.
- Its `settles` names one possible later route: a gauge's cross-section draws a levee placed at that gauge's bank.
  This is read from the code, not run.
- On a4p5 the effect half is ST-F-019.

**What covers it instead:** the note line W6-levees-hold.

**Best guess:** stays. The cross-section route belongs in a later owner question, not in CG1.

**Owner:** ____

---

### CG-17. ST-F-003 on a1p7: stays unreachable (b)

> "The highest point on the flood line is the most acres that flooded." (knowledge, K-LP-F-P3;
> `about: representation`)

**Why it stays.** It is about how to read a graph (convention 5).

**What covers it instead:**
- the graph's peak mark (`sims/flooding-model/marks.ts`). It deliberately has no caption, so as not to state ST-F-003;
- RN1's run cards, which show the graph at the peak.

**Best guess:** stays.

**Owner:** ____

## 3. What each proposal would move

Nothing below has moved: this unit wrote only this sheet. Everything listed is what entering an item would change.
Per the plan's boundaries, none of it moves before the owner approves. Replay and H2 must be measured on entry.

| Item | Store files | Claim map (`packages/contracts/src/claims/claim-map.ts`, generated) | Fixtures and schemas | Replay `2ba4fae3…` | H2 `2e0a4434…` |
|---|---|---|---|---|---|
| CG-01 ST-F-033 | `claim-kinds.json` (unclassified → classified); `claims-flood.json` (record; `about` list −1; `statementsOnNode` recomputed); `reveal-flood.json` (entry and named place `route-8`); `triads-flood.json` `noTriad` | **moves**: a new claim, with `availableOn` on about nine pages | **move**: `apps/activity/src/sims/flooding-model/facts/snapshot.schema.json` (`claims-id` enum); the generated `FLOOD_STATEMENT_KIND` in `packages/contracts/src/statements/flood.ts` (about → claim); `fixtures/claims-map/reach/*.expected.json` (at least `flood-facts-synthetic-a5p2-unknown-days-open-run`, whose a5p2 statement rows change) | **expected to hold, must be measured**. Flood replay streams run on a2p1 and a4p5 only (`reporting-replay/fixtures.ts`); ST-F-033 is a statement of neither. PA2's `availableOn` changes held replay. | **moves**: `pageClaims` gains ST-F-033 on every page its `availableOn` names (PA2 measured this rule); `positionsAtExit`; `kindPaths.mechanism`. **Outside the existing re-pin condition**, so it is the owner's. |
| CG-02 ST-F-017 | as CG-01, without a named place | moves (a see-counterpart claim) | as CG-01 | expected to hold, measure | moves, as CG-01 |
| CG-03 | none | none | none | none | none |
| CG-04 ST-F-016 | as CG-02 | moves | as CG-01. Also no a3p4 or a5p4 facts fixture is committed, so the reach fixtures may not change for this item. | expected to hold, measure | moves; posing ST-F-016 also fires the `risk-claims` dispute, which adds moves on a3p4 and a5p4 |
| CG-05 (c1) | none (the reveal entry is unchanged) | none | the engine's suggestion row and its tests; a new wording row | holds if switch-gated (no fixture sets the switch) | moves if turned on in flood's product profile (H2 runs `HAZBOT_E2_PRODUCT=1`) |
| CG-11 ST-F-013 | as CG-01 (no named place: the gauges exist) | moves | as CG-01, plus `flood-facts-synthetic-a2p6-prescribed-water-levels.expected.json` | expected to hold (a2p6 is not replayed), measure | moves; also fires the `risk-claims` dispute on a2p6 |
| CG-12 ST-F-012 | as CG-02 | moves | as CG-11 | expected to hold, measure | moves |
| all (b) items, CG-14 | none | none | none | none | none |

**Also moved by the (a) items, all generated:**
- `docs/pedagogy/review/claims-flood.md` and `reveal-flood.md`;
- the CT evidence a claim kind feeds (design rule 2, `ct-evidence.json` readers);
- the `scripts/pedagogy-reveal.test.mjs` flood summary.

**Consistent with the pins rule.** Entering CG-01, 02, 04, 11 and 12 is one change that moves H2. The best guess is to
enter them in one unit and measure H2 once, decomposed per claim as PA1 and PA2 did, for one owner re-pin.

## 4. Findings outside the brief

1. **ST-F-026's `availableOn` is `all` on a5p4 and a5p5, where "extreme" is weaker than "heavy".** Both pages carry
   `rainStrength=[0.0025,0.005,0.0125,0.01]`: heavy is 0.0125 and extreme is 0.01. PA4 confirmed this in Concord's
   original and left it, under the owner's answer "if they are truly such in the original, leave it".
   - A heavy-against-extreme pair there meets ST-F-026's conditions, but the run would show the opposite of the
     claim. The same applies to any heavy-against-extreme reading of ST-F-028 and 031 on those pages.
   - Best guess: record a5p4 and a5p5 in ST-F-026's `instructionCannotReveal`, or add a flag that the labels are
     reversed there. This is an owner decision on a reveal entry: not done here.
   - **Owner:** approved (CG-F1), 2026-12-11. The owner, verbatim: "go with your guess" (plan 020, section "The owner
     on three follow-ups (2026-12-11, verbatim)"). Approved as unit CG2 built it (`instructionCannotReveal` on a5p5,
     and on a5p4 before PA3 retired it); recorded by unit WF6.
2. **`tools/audit/static-reach.audit.ts` labels a3p4 and a5p4 cross-page** for claims they now offer in full. Its
   cross-page test should also check that no `availableOn` entry for the page has `offers: all`. Not changed here: CG1
   commits only this sheet.
3. **a3p4 is still silent on the page's own path** until CG-01 or CG-03's option 2 lands (section 0, measured).

## 5. Bail-outs

None taken. No item needed spending, a sealed or published result, or a change of product shape to be drafted.

Everything that would change product shape is left to the owner on the item's Owner line:
- the kind reclassifications (CG-01, 02, 04, 11, 12);
- the new suggestion and its words (CG-05);
- the rainStrength flag (section 4.1).
