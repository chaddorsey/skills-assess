# SK1 — checks that skip themselves: audit, run in the main checkout, and a report script

**Date:** 2026-12-10. **Branch:** `sk1` (cut from `flood-engine` at e151c5ca). **Audited and run in:** the main
checkout, `/Users/chaddorsey/Dropbox/dev/hazbot`, branch `main` at 4076d8f3 (read and run only; nothing there was
edited, committed or left changed: `git status --short` before and after is the same six untracked docs of other
sessions).

## Why

Session worktrees (`/Users/chaddorsey/.hazbot-worktrees/*`) lack git-ignored things: the `upstream/` clones, some
bundles under `apps/activity/public/sim/`, and `tools/populations-build/node_modules`. Tests that skip themselves when
one is absent can hide a failure for a long time: `scripts/flood-levee-banks.test.mjs` (f6, the fresh derivation)
failed unseen until 2026-12-10 because it only runs where `upstream/flooding-model` exists (fixed on `flood-engine`,
commit e3a0a1e9, "the levee-banks table records the pinned upstream commit"). The owner asked: find the other checks
that skip themselves, and run them in the main checkout.

## How the audit searched

`scripts/*.test.mjs`, `packages/*/src/**/*.test.ts`, `apps/activity/src/**/*.test.ts`, `apps/activity/e2e/*.spec.ts`,
the `--check` generators under `scripts/`, and the three vitest configs (`apps/activity`, `packages/reporting`,
`packages/stage`; none excludes a test conditionally), for: `skip`, `t.skip`/`it.skip`/`describe.skip`/`test.skip`,
`skipIf`, `runIf`, `existsSync(` guarding a skip or an early return, `process.env.` gates, "skipped without",
"not present", "no upstream", and conditional `return` at the top of a test. Every `if (!r.ok) return;` found is type
narrowing after an `expect(r.ok)`, not a gate. Then the skipped counts of full runs were accounted for, one by one.

What the main checkout has (2026-12-10): `upstream/` clones of wildfire-model, flooding-model, connected-bio-spaces,
coachmarks, evolution-readiness, each at its `upstream.lock.json` pin plus our patches (the pin is an ancestor of each
clone's HEAD; coachmarks has no patches); bundles for connected-bio-spaces, evolution-readiness, flooding-model, lab,
wildfire-model; `tools/populations-build/node_modules` with `coffee-script` and `@resvg/resvg-js`. The `sk1` worktree
has none of `upstream/`, no `public/sim/evolution-readiness`, and no `tools/populations-build/node_modules`.

## The table

"Main" = `/Users/chaddorsey/Dropbox/dev/hazbot`; "worktree" = `/Users/chaddorsey/.hazbot-worktrees/sk1`, typical of a
session worktree. ER = Evolution Readiness (plans 022, 023, 026, 027, 028).

### A. Skip (or fail) when a git-ignored path is absent — listed by `scripts/skipped-checks.mjs`

| # | File: tests | Needs | Main | Worktree | Result in main | Owner |
|---|---|---|---|---|---|---|
| 1 | `scripts/flood-levee-banks.test.mjs`: "f6: the committed table is a fresh derivation…" (1) | `upstream/flooding-model/src/models/utils/load-and-initialize-cells.ts`, or `HAZBOT_UPSTREAM` | yes | no (skips) | pass | flood |
| 2 | `scripts/pedagogy-flood-stored-test.test.mjs`: "f7: the cited code says what the correction says" (1) | `upstream/flooding-model/src/models/engine/flooding-engine.ts`, or `HAZBOT_UPSTREAM` | yes | no (skips) | pass | flood |
| 3 | `scripts/er-incarnations.test.mjs`: "for each id, scripts equal…", "every require in the compiled files…", "upstream-images.sha256 lists…" (3) | `upstream/evolution-readiness/interactives` | yes | no (skips) | pass | ER |
| 4 | `scripts/er-retained.test.mjs`: "species: …", "environments: …" (2) | `upstream/evolution-readiness/interactives` | yes | no (skips) | pass | ER |
| 5 | `scripts/er-curriculum-reconcile.test.mjs`: "messages.json: every string…", "messages.json: a spot check…", "model-rules: the 21 curriculum incarnations…" (3) | `upstream/evolution-readiness/interactives/models` | yes | no (skips) | pass | ER |
| 6 | `scripts/er-chrome.test.mjs`: "TOOLBARS names…" (1) | `upstream/evolution-readiness/interactives/models` | yes | no (skips) | pass | ER |
| 7 | `scripts/er-chrome.test.mjs`: "every icon rasterises…" (1) | `tools/populations-build/node_modules/@resvg/resvg-js` | yes | no (skips) | pass | ER |
| 8 | `scripts/er-sheets.test.mjs`: "rasterise refuses an SVG…", "a rendered sheet…", "writeSheet writes the PNG…" (3) | `@resvg/resvg-js` as in 7 | yes | no (skips) | pass | ER |
| 9 | `scripts/er-art.test.mjs`: "the generator gives the committed bytes, twice" (1) | `@resvg/resvg-js` as in 7 | yes | no: **FAILS** (does not skip) | pass | ER |
| 10 | `scripts/er-bundle.test.mjs`: ER6 ×2, ER7 ×3, ER10 ×2 (7) | `apps/activity/public/sim/evolution-readiness/index.html` | yes | no (skips) | pass | ER |
| 11 | `scripts/build-sim.test.mjs`: "a compileCopy build compiles exactly…", "a compileCopy build with a script missing…" (2) | `tools/populations-build/node_modules/coffee-script` | yes | no (skips) | pass | ER (the compileCopy route of plan 022) |

Rows 1–11 are 25 tests. In the worktree, 24 of them skip and row 9 fails. In the main checkout all 25 run and pass.

### B. Skip unless an opt-in variable names research or student data (outside the repo) — also listed by the script

| # | File: describe | Needs | Main | Worktree | Result in main | Owner |
|---|---|---|---|---|---|---|
| 12 | `apps/activity/src/engine/replay/replay.test.ts`: "offline replay of the causal policy (HAZBOT_ISLAND_REPLAY)" (1) | `HAZBOT_ISLAND_REPLAY=/Users/chaddorsey/Dropbox/dev/ISLAND-intro-analysis/data/replay/drought-runs.json` | file present; variable unset by default | same | skipped in the full run; **run by SK1 with the variable: pass** (852 students, 3776 runs; it rewrote the tracked `docs/completion/E9-replay.json` with identical bytes) | common framework |
| 13 | `apps/activity/src/engine/facts/parity.test.ts`: "parity with rules.py on the replay file" (1) | the same variable, and Python | as 12 | same | **run by SK1: pass** (852 students, 3776 runs, 0 mismatched) | common framework |
| 14 | `apps/activity/src/sims/flooding-model/data-replay/b0-records.test.ts`: "B0: …" (1) | `HAZBOT_FLOOD_DATA` (the flood data root under `/Users/chaddorsey/hazbot-data/flood`) | data present; variable unset | same | still skipped: not run by SK1 (see below) | flood |
| 15 | `…/data-replay/b1-replay.test.ts`: "B1: …" (1) | as 14 | as 14 | same | still skipped (see below) | flood |
| 16 | `…/data-replay/b2-features.test.ts`: "B2: …" (1) | as 14 | as 14 | same | still skipped (see below) | flood |
| 17 | `…/data-replay/e2-offline.test.ts`: "E2: …" (1) | as 14, plus the `HAZBOT_E2_*` switches | as 14 | same | still skipped (see below) | flood |

Each of 12–17 has a twin `describe.skipIf(!!VAR)` holding one test that logs "is skipped: … is not set"; with the
variable unset that twin passes and the real test is the skipped one. **Why 14–17 were not run:** they write outputs
into the student-data tree (`<root>/analysis/b0-out/`, `e2-out/`, `e3-out/…`), which this audit was not asked to
change, and E2 under the D8/H1 switches is the H2 measurement that has its own pin (H2 cdd032f3), run by its own gate.
They are opt-in measurement harnesses by design, not checks a merge should run.

### C. Guards on committed things: present in every checkout, never skip now (not in the script)

| File: test | Guard | Result (main and worktree) | Owner |
|---|---|---|---|
| `scripts/pedagogy-reveal.test.mjs`: "the flood derivation agrees with FLOOD_PAGE_TABLE" | `packages/contracts/src/sims/flood-page-table.ts` exists (committed since flood-facts merged; the skip message about branch flood-facts is stale) | pass in both | common framework (pedagogy) |
| `apps/activity/src/sims/evolution-readiness/adapter.test.ts`: "each incarnation's toolbar anchors…" | `skipIf(!hasToolbar)`: `shell/markup.js` defines `ErMarkup.toolbar` (committed with ER5) | pass in both | ER |
| `packages/reporting/src/rules.test.ts`: "the statement helpers treat a sibling's posing as the page's" | `skipIf` `PRESENTERS` lacks `"sibling"` (it has it) | pass | common framework |
| `scripts/pedagogy-check.mjs` (and its test, which asserts "0 skipped") | each of 32 checks `applies()` only if its committed store file exists | 32 passed, 0 skipped | common framework (pedagogy) |
| `scripts/run-queue.test.mjs`: "G2b: while it waits…" | `skip: process.platform === 'win32'` | pass (macOS) | common framework |

### D. Unconditional skips (`it.skip` / `describe.skip`): the rest of apps/activity's 23

| File | Skipped tests | Why (per the file) |
|---|---|---|
| `apps/activity/src/engine/statements-family.engine.test.ts` | 11 (10 in `describe.skip` "with the family, a sibling poses the statement the policy chooses (plan 007, T6)", 1 `it.skip` "the family failed to load…") | parked sibling-posing tests |
| `apps/activity/src/features/flood-signs.test.ts` | 5 (1 in `describe.skip` "the page with signs=1 and a family", 4 `it.skip`) | parked sibling-posing tests |
| `apps/activity/src/features/statement-family.test.ts` | 1 (`it.skip` "with the family: a sibling poses…") | parked sibling-posing test |

Not requirement-gated, so not in the script; listed so that every one of the 23 is accounted for:
**23 = 11 + 5 + 1 (D) + 6 (rows 12–17, one each).** Verified with
`npx vitest run --reporter=verbose` on those files in the main checkout: 66 passed, 23 skipped.

### E. Playwright (`apps/activity/e2e`; not run: no Playwright in this unit)

Unconditional `test.skip`: `statement-two-runs.spec.ts` (A2P5 with certainty=1), `statement-family.spec.ts`
(A2P5 with the family), `flood-signs.spec.ts` (signs=1 with family=1), `flood-marks.spec.ts` (a5p4 permeability key).
Opt-in: `flood-live-reads-probe.spec.ts` (`FLOOD_LIVE_PROBE=1`), `inspector.spec.ts` shots (`INSPECTOR_SHOTS=1`),
`flood-rain-probe.spec.ts` (`HAZBOT_G7B_ONLY` selects), `lab-measure.spec.ts` (`HAZBOT_L0_ONLY` selects),
`er-replay.spec.ts` (skips while writing the matrix), `er-replay-checkpoints.spec.ts` (skips an incarnation whose
first episode is not "exact" in the committed matrix). None is gated on a git-ignored path.

### F. Not self-skipping, noted for completeness

`packages/stage/src/{family-mannequin,chick-glb,crocodile-glb,rabbit-glb}.test.ts` "builds to identical bytes twice"
need Blender (`$BLENDER`, default `/opt/homebrew/bin/blender`): machine-level, not checkout-level, and they FAIL (not
skip) without it. Blender is installed on this machine (5.1.2), so they run in every checkout here.

## Totals in the main checkout (2026-12-10, `main` at 4076d8f3, load average about 31)

- `npm run -s test:scripts`: **442 tests, 442 pass, 0 fail, 0 skipped** (27.5 s). Every row of A ran.
- `apps/activity`, `npx vitest run --maxWorkers=3`: **5229 tests: 5206 passed, 0 failed, 23 skipped** (106 s); the 23
  are D (17) and B (6).
- `apps/activity`, rows 12–13 with `HAZBOT_ISLAND_REPLAY` set: 2 passed (and the 2 twins skipped).
- `packages/reporting`, `npx vitest run src/rules.test.ts`: first run 54 passed, **1 failed by timeout** ("adding any
  item never lowers any rating … (seeded, 400 trials)", 5482 ms against the 5000 ms default, while the activity suite
  ran beside it at load 31); rerun with `--testTimeout=60000`: **55 passed, 0 skipped**. Load, not a defect.
- For comparison, `test:scripts` in the worktree before SK1: 442 tests, 417 pass, **1 fail** (row 9), 24 skipped
  (rows 1–8, 10, 11).

## Failures and owners

1. **`scripts/er-art.test.mjs` "the generator gives the committed bytes, twice" FAILS in every checkout without
   `tools/populations-build/node_modules`** (every session worktree). Evidence: `Error: Cannot find module
   '@resvg/resvg-js'`, from `scripts/er-art.mjs:127-128` (`createRequire(…tools/populations-build/package.json)`), via
   `scripts/er-art.test.mjs:125`. Its siblings in `er-sheets.test.mjs` and `er-chrome.test.mjs` skip on
   `loadResvg()` instead. It passes in the main checkout. Introduced with ER6 (commit ae4e5c9f, plan 022). **Owner:
   the Evolution Readiness session. Not fixed here.** A likely fix, theirs to decide: the same
   `{ skip: loadResvg() ? false : 'SKIPPED: …' }` as `er-sheets.test.mjs`. Until then, `npm run -s test:scripts` exits 1
   in every worktree without that folder, which hides any new failure behind a known one.
2. The reporting timeout above: load only; passes with a longer timeout. No owner action.

No failure in the main checkout reflects a difference between a clone and its pin: each clone is its pin plus our
patches, and every clone-reading test passed there.

## What SK1 changed (branch `sk1`)

- `scripts/skipped-checks.mjs` (new): the A and B tables as data (`CHECKS`); for a checkout it prints each check as
  `runs`, `SKIPS` or `FAILS` (row 9) with what it needs; `--json`; `--root <checkout>` to report another checkout.
  Honours `HAZBOT_UPSTREAM` for rows 1–2 as those tests do. Always exits 0: skipping is reported, not made a failure.
  In the main checkout: 11 of 17 rows `runs`; the 6 opt-in rows `SKIPS`. In the worktree: all 17 absent (31 tests).
- `scripts/skipped-checks.test.mjs` (new, 4 tests): every row's file holds the tests it names (so the table cannot
  rot silently when a test is renamed); every row needs a path or an opt-in; an empty checkout reports everything
  absent and a path or a variable flips just its row; `HAZBOT_UPSTREAM` stands in for the flood clone.
- `docs/REVIEW-CHECKOUT.md`: one paragraph naming the script.
- No test was changed, nothing the app runs was changed: no replay or H2 run was needed.

**Env-var route, verified:** in the worktree, `HAZBOT_UPSTREAM=/Users/chaddorsey/Dropbox/dev/hazbot/upstream/flooding-model
node --test scripts/flood-levee-banks.test.mjs scripts/pedagogy-flood-stored-test.test.mjs` → 7 pass, 0 skipped (rows
1–2 run). The ER rows have no such variable; they run only in a checkout that has the clone, bundle and tools (the
main checkout).

**Gate:** `npm run -s test:scripts` in the worktree after SK1: 446 tests, 421 pass, 1 fail (failure 1 above, unchanged
from before SK1), 24 skipped. No TypeScript touched.

## Keeping it true

A new test that skips itself on an absent path or variable gets a row in `CHECKS`. Run
`node scripts/skipped-checks.mjs --root /Users/chaddorsey/Dropbox/dev/hazbot` after a merge: every path row should say
`runs` there.
