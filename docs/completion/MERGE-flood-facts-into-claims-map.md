# Merge: `flood-facts` (plan 011) into `claims-map` (plan 012)

Worktree `~/.hazbot-worktrees/claims-map`, branch `claims-map` at `f72b28f`, merging
`flood-facts` at `1457c9a` (merge base `6c9e948`, branch `reporting`). The orchestrator
ran `git merge --no-commit --no-ff flood-facts`; it merged textually with no conflicts.
This note covers the work on the uncommitted merge. The orchestrator commits it.

Why the merge happened: plan 012's next unit, G6 (per-claim state), needs plan 011's
flood facts fold.

**Status: one item is left for the orchestrator (section 1b).** After the fixes,
every gate passes except one pinned literal in `apps/activity` vitest. The rules
for this merge do not allow me to edit that literal.

## 1. `apps/activity` vitest: `facts/snapshot.test.ts`

### 1a. The schema file

**Cause (confirmed):** `apps/activity/src/sims/flooding-model/facts/snapshot-schema.ts`
builds the schema from contracts. It has three `oneOf` lists of statement ids:
`FLOOD_STATEMENT_IDS` at lines 253 and 297, and `FLOOD_IDEA_TARGET_IDS` at line 243.
In `packages/contracts/src/engine.ts:151`, `FLOOD_IDEA_TARGET_IDS` is an alias of
`FLOOD_STATEMENT_IDS`.

- On `claims-map`, plan 012 G2b added `ST-F-032` to
  `packages/contracts/src/statements/flood.ts`
  (`git diff 6c9e948 HEAD -- packages/contracts/src/statements/flood.ts`).
- `flood-facts` did not change that file.
- The schema that `flood-facts` checked in therefore has 31 ids, and the
  generator on the merged tree gives 32.

**Fix:** I regenerated the schema with the documented switch:
`cd apps/activity && HAZBOT_WRITE_SCHEMA=1 npx vitest run src/sims/flooding-model/facts/snapshot.test.ts`.
I ran it twice and got identical bytes.

- The diff against the old file is exactly `"ST-F-032"` added after `"ST-F-031"` in
  three lists (old lines 530, 634, 800). Nothing else changed.
- `snapshot.schema.json` sha1: old `9f9c1025aad72093e75a71a06dc6a71027b3ac8d`, new
  `3e3f7e9d6a3ed8d2a5aa5e2ab3192db34f042a54`. Both runs gave the new value.
- Result: 23 of the 24 failures cleared. They were the schema test, the
  exactness test, and the per-fixture validations.

### 1b. LEFT FOR THE ORCHESTRATOR: a pinned literal list

This test still fails:
`snapshot.test.ts > one fixture, literal values: facts-synthetic-a2p1-more-rain-then-two-changes with statements > the envelope, the page row, the statements, the conditions`
(lines 232-252).

- **What it pins:** the exact `s.statements` list for page `a2p1`. It holds five
  rows: ST-F-005, 006, 007, 008, 009.
- **Why it fails:** `ST-F-032` (`claims-map`, plan 012 G2b) has
  `pages: ["a1p7", "a2p1", "a5p2"]`. A snapshot lists "every approved flood
  statement of the page, in the table's order". So the merged tree yields a sixth
  row.
- **The actual sixth row:**
  `{ id: "ST-F-032", nodeId: "K-LP-F-C4", nodeKind: "knowledge", claim: "effect", about: null, responses: ["agree","disagree","wonder"], posed: false, answered: false, posedSeqs: [], answers: [] }`.
- **Why I did not edit it:** this is a literal list, not a count that the merge
  makes the sum of both branches. So the rules say bail out. On `flood-facts` the
  list had 5 rows; `claims-map` never had this test; the merge yields 6.
- **The edit the evidence supports, if you accept it:** after line 251 (the
  `ST-F-009` row), add
  `{ id: "ST-F-032", nodeId: "K-LP-F-C4", nodeKind: "knowledge", claim: "effect", about: null, responses: ["agree", "disagree", "wonder"], posed: false, answered: false, posedSeqs: [], answers: [] },`.
  No other pinned test changed. In particular, `thinking.expected.json`, the
  `facts/*.facts.json` fixtures and the a1p7 and a5p2 tests all pass.

## 2. `npm run test:scripts`: 11 failures; 3. `pedagogy-check`: 167 problems

Both have one cause, and it is the reader, not the vocabulary.

**Cause (confirmed):**

- `scripts/pedagogy-claims.mjs` `vocabularyOf('flooding-model')` read
  `FLOOD_SETTINGS` and `FLOOD_SETTING_DIMENSION` as literals from
  `apps/activity/src/sims/flooding-model/reporting/dimensions.ts`, using
  `constBody` (`scripts/pedagogy/ts-tables.mjs`).
- `scripts/pedagogy-triads.mjs:131` read `FLOOD_SETTINGS` from the same file.
- Plan 011 F2 changed that file to re-export both names:
  `export { FLOOD_SETTINGS, FLOOD_SETTING_DIMENSION, floodDimensionOf, type FloodSetting } from "../facts/settings"`.
- In `apps/activity/src/sims/flooding-model/facts/settings.ts`,
  `FLOOD_SETTINGS = FLOOD_PAGE_SETTING_IDS`. That constant is imported from
  `@hazbot/contracts`, and its literal is in
  `packages/contracts/src/sims/flood-page-table.ts`.
- `constBody` on `dimensions.ts` therefore returned null. The settings list came
  out empty and the dimension map `{}`.

Consequences:

- **G1 claims:** "not in the flood vocabulary" and "the mapping gives nothing".
- **G3 reveal:** reads the first `sources` list as the settings.
- **G4 dependencies:** `affordanceIds` reads the same first list.
- **G13 triads:** "not a flood setting".

The pedagogy-check count was 167 problems: 46 "names X" lines, the matching
dimension and setting lines, and G4 and G13.

**The two vocabularies do not disagree.**

- Code (`FLOOD_PAGE_SETTING_IDS`): `rain-amount, storm-length,
  starting-water-level, time-period, levees`.
- Plan 012's authored flood files use exactly these five names (`causes`,
  `setting`, `settingsVaried`).
- The dimension table in `facts/settings.ts` is byte-for-byte the same as the
  table `claims-map` had in `dimensions.ts`.
- The reveal file's compared values agree with contracts' `FLOOD_SETTING_ORDER`:
  rain light/medium/heavy/extreme, water level low/medium/high, time period
  past/present/future, storm short/medium/long. Levee values are the authored
  descriptions; D3 gives levees no order.
- The reader still gives flood `values: {}`, as before, so these values are not
  checked by code.

**Fix, in the reader only.** No authored file, review sheet, approved wording or
plan 011 id changed.

- `scripts/pedagogy/ts-tables.mjs`: added `exportedConstBody(readFile, file, name)`.
  It follows a name from the file that exports it to the file that writes the
  literal down. It handles four forms, in order:
  - the literal in the file itself;
  - `export { … } from "./x"`;
  - `export const N = OTHER;`, with OTHER imported from a relative path or from
    `@hazbot/contracts`, which maps to `packages/contracts/src/index.ts`;
  - `export * from`.

  It returns `{ body, file, name }`.
- `scripts/pedagogy-claims.mjs` `vocabularyOf` (flood) and
  `scripts/pedagogy-triads.mjs` now use it, still starting from
  `reporting/dimensions.ts`. The labels and `dimensionRefs` therefore keep
  naming `reporting/dimensions.ts`, which still exports both names. That keeps
  the 27 authored refs
  (`"apps/activity/src/sims/flooding-model/reporting/dimensions.ts FLOOD_SETTING_DIMENSION"`
  in `claims-flood.json`) valid, and it keeps the review sheets byte-identical.
- Test added in `scripts/pedagogy-claims.test.mjs`: "flood's settings and their
  dimensions are followed from the reporting layer's exports to their literals
  (merge of flood-facts)". It asserts:
  - the list resolves to `FLOOD_PAGE_SETTING_IDS` in `flood-page-table.ts`, with
    the five ids;
  - the table resolves to `facts/settings.ts`, and the dimension map is exact;
  - `dimensionRefs` is unchanged, and `dimensions.ts` still re-exports
    `FLOOD_SETTING_DIMENSION`;
  - an unknown name resolves to null, and a literal in the named file wins.
- Changed test, `scripts/pedagogy-claims.test.mjs`, "the vocabulary is read from
  the code: a setting removed from the source is no longer allowed". This test
  injects a mutation into the file that holds the literal. Its injection target
  moved from `reporting/dimensions.ts`, which no longer holds the literal, to
  `packages/contracts/src/sims/flood-page-table.ts`.
  - The mutation is the same (`'"storm-length", '` removed).
  - The assertions are unchanged.
  - This is the only existing test edited. It is not a pinned expected value: the
    file it mutates moved.

Result: `test:scripts` gives 199 tests, 199 pass, 0 fail. That is the 198 on the
merged tree plus the 1 new test. `pedagogy-check` gives 18 checks passed and 0
problems.

## Changed expected values

- None in any test. (The one I would change is in section 1b, and it is left for
  the orchestrator.)
- Generated file: `snapshot.schema.json`, as in section 1a.

## Generators (each run twice; identical bytes)

I ran each of these twice:

- `pedagogy-claims`, `pedagogy-reveal`, `pedagogy-dependencies` and
  `pedagogy-triads`;
- `flood-page-table-sheet` and `pedagogy-claim-gaps`;
- `pedagogy-surface`;
- `pedagogy-statements-table --module wildfire|flood`;
- `pedagogy-statement-nodes-table --module wildfire|flood`;
- `pedagogy-sign-wordings-table`.

I compared the sha1 of every file under `docs/pedagogy` and
`packages/contracts/src`. The two runs were identical.

- **No review sheet changed.** `git diff -- docs/pedagogy/review` is empty.
  `wildfire-statements.md` and `flood-statements.md` are untouched.
- **No contracts table changed.**
- **Only output that changed: `docs/pedagogy/store/surface.json`.** It is stale
  on both parents before the merge: `node scripts/pedagogy-surface.mjs --check`
  exits 1 on a `git archive` of `f72b28f` and of `1457c9a`. The diff adds plan
  008's family and sign actions (`nextPage`, `familyEnter`, …, `siblingPointAt`)
  and re-picks event sources among the flood fixtures. Neither change is caused
  by this merge, and no gate covers the file. I restored it to the HEAD and index
  content. It is a separate item for the orchestrator.

## Hard constraints

- **`EVIDENCE_KINDS`:** `git diff MERGE_HEAD -- packages/contracts/src/evidence.ts`
  is empty. It holds the 18 kinds of `flood-facts`, with `time-course` before
  `opening`.
- **`fixtures/wildfire-model` unchanged:**
  `HAZBOT_WRITE_FIXTURES=1 npx vitest run`, then
  `git diff --exit-code HEAD -- fixtures/wildfire-model`, exited 0. No flood
  fixture changed either.
  - In write mode, 5 tests in `src/sims/reporting.test.ts` fail with "a record
    needs a session and a rung entry". The fixture writers rewrite `.jsonl` files
    in place while `reporting.test.ts` reads them in parallel.
  - Run alone in write mode, `reporting.test.ts` passes (7/7). It also passes in
    the normal run.
  - These failures come from that run order; this merge did not introduce them.
- **Replay:** `REPLAY_OUT=… npm run -s replay` exits 0, with sha1
  `2a61529c5f1cd0d14aecd0c99046b66b5d2423a1`, which is the pinned value.
- **Owner's filled sheets:** untouched.

## Gate outputs (merged tree, after the fixes)

| Gate | Result |
|---|---|
| `npx tsc --noEmit` (contracts, sim-host, reporting, stage, activity) | exit 0 in all five |
| `packages/contracts` vitest | 52 passed |
| `packages/sim-host` vitest | 118 passed |
| `packages/reporting` vitest | 141 passed |
| `packages/stage` vitest | 336 passed |
| `apps/activity` vitest | **1 failed** (section 1b), 1927 passed, 2 skipped (1930) |
| `npm run test:scripts` | 199 tests, 199 pass, 0 fail |
| `node scripts/check-no-notify.mjs` | `check-no-notify: ok (1 git repo(s) checked)` |
| `node scripts/pedagogy-check.mjs` | 18 checks passed, 0 skipped, 0 problems |
| wildfire fixtures | diff exit 0 |
| replay sha1 | `2a61529c5f1cd0d14aecd0c99046b66b5d2423a1` |

## E2E specs owed a run after this merge (none run here)

- **Plan 011's own specs, now on a tree that has `ST-F-032` and plan 012's
  changes:**
  - `flood-snapshot.spec.ts`: its statements list on a1p7, a2p1 and a5p2 now
    includes ST-F-032.
  - `flood-time-course.spec.ts`, `flood-words.spec.ts` and
    `flood-dataset-probe.spec.ts`.
  - `flood-statement.spec.ts`, `flood-runs.spec.ts`, `flood-actions.spec.ts` and
    `flood-boots.spec.ts`.
  - `thinking.spec.ts`.
- **Plan 012 G5c's seven specs**, because `flood-facts` changed
  `apps/activity/src/main.ts`, `index.html`, `features/inspector/model.ts`,
  `evidence/record.ts` and `export.ts`:
  - `statement.spec.ts`, `statement-two-runs.spec.ts`, `statement-family.spec.ts`;
  - `inspector-ideas.spec.ts`, `page-change.spec.ts`, `ct-report.spec.ts`,
    `wordless-tour.spec.ts`.
- **Also:** `inspector.spec.ts`, `opening.spec.ts` (EVIDENCE_KINDS order) and
  `engine-smoke.spec.ts`.

## Left for the orchestrator

1. **The pinned a2p1 statements literal** (section 1b). I propose a one-row
   addition; it needs your decision.
2. **No setting-vocabulary disagreement** exists between plan 012's authored
   names and plan 011's code ids (section 2).
3. **`surface.json` is stale on both parents** (see Generators). It is not
   caused by the merge.
4. **Stale wording that is now out of date.** It needs a plan 012 decision, not
   a merge fix. `docs/pedagogy/store/authored/reveal-flood.json` and
   `scripts/pedagogy-reveal.mjs` (around line 464) say flood page availability
   comes from `pages.json` "until FLOOD_PAGE_TABLE (branch flood-facts) is on
   this branch". It is now on this branch. Switching G3 to
   `packages/contracts/src/sims/flood-page-table.ts` would change the reveal
   sheet, so I left it alone.

## Not verified

- Every e2e spec: none were run.
- Whether the reveal file's page offers, which are derived from `pages.json`,
  agree with `FLOOD_PAGE_TABLE`'s `offered` and `prescribed` on every page. I
  compared only the setting names and the value spellings.
- `pedagogy-surface.mjs` output on the merged tree beyond the diff described
  above.
- Whether `exportedConstBody` handles TypeScript forms other than those in the
  repository today (default exports, namespace imports, multi-line `import type`).
  Those forms return null, and the checks then fail loudly.

## Orchestrator's decision on the item left open (2026-12-03)

The pinned five-row statement list for a2p1 in `snapshot.test.ts` gains the sixth row, ST-F-032, exactly as
proposed above: plan 012 G2b put ST-F-032 on a1p7, a2p1 and a5p2, so the merged tree is right to list it.
With it: activity tsc exit 0; vitest 1928 passed, 2 skipped; script tests 199 passed; pedagogy-check 18
passed. The e2e specs listed above are still owed a run on the merge commit.
