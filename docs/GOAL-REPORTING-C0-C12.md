# GOAL — plan 010, goal one: (C0 · C1 · C2 · C11 sketch · C12 sheet)

Put on disk the critical thinking rubric as data and a matrix of what the three simulations can evidence against two frameworks, and publish three things for the owner's review: a dashboard and learner card sketch, an opening sketch, and flood's statement sheet.

Repo `/Users/chaddorsey/Dropbox/dev/hazbot`, no remote. Work only in worktree `~/.hazbot-worktrees/reporting`, branch `reporting`. Edit and commit nowhere else. Precondition: the plan's `status:` line begins "approved by the owner".

**Read before starting:** `docs/plans/2026-12-01-010-feat-critical-thinking-evidence-and-reporting-layer-plan.md`, "Approval and rulings" (it wins over the draft below it), then the two documents it names. The plan governs; where the two differ, the plan wins.

**Discipline:** Fable 5.2 orchestrates, hands unit work to less expensive models, runs each metric itself before ticking a box and publishes the review pages. Each unit writes `docs/completion/C<n>.md` with a "Not verified" section and commits, with path-scoped `git add`.

**Completion metrics**
- **C0:**
  - `node scripts/pedagogy-ct-rubric.mjs` run twice leaves `packages/contracts/src/rubrics/critical-thinking.ts` and `docs/pedagogy/CT-RUBRIC.md` with identical bytes.
  - A test counts 4 subskills, 9 indicators, 18 parts and 66 level cells.
  - `docs/completion/C0.md` lists each cell with the page image it was checked against.
- **C1:**
  - `docs/pedagogy/store/authored/claim-kinds.json` gives every statement in `docs/pedagogy/store/statements.json` one of five kinds: effect, condition, interaction, mechanism, whole.
  - `docs/pedagogy/CT-EVIDENCE-MATRIX.md` regenerates byte-identically and has, per simulation, a cell for each of the 9 indicators and each systems-profile entry, none empty.
  - `node scripts/pedagogy-check.mjs` exits 0 with a new check: every cell names entry kinds found in `packages/contracts/src/evidence.ts` or is marked `needs`, and every `needs` is in a closing list.
- **C2:** two pages regenerate byte-identically from `docs/pedagogy/review/ct-report-example.json`; every rating shows an evidence item or a no-rating state; both frameworks and a wildfire and a flood activity appear; the link is in `docs/completion/C2.md`.
- **C11 sketch:** a page showing the opening, how its answers are recorded and how they reach later choices and evidence packets, with comment fields; the link is in `docs/completion/C11.md`.
- **C12 sheet:** one row for each of the 31 `ST-F` statements, with its claim kind, and each flood ask wording; every decision cell empty; the reader exits non-zero on it; it is published as a review page.
- **On the final commit:** `npx tsc --noEmit` exits 0 in four packages; `npx vitest run` passes at least 38, 29, 109 and 1211 with no failure; `npm run test:scripts` at least 45; `node scripts/check-no-notify.mjs` exits 0; `git diff e152aa7 -- fixtures packages/stage apps/activity/e2e` is empty.

**Boundaries — do not**
- Change a Carnegie–ETS descriptor, or word any descriptor, cell or page string with `correct`, `incorrect`, `wrong`, `failed`, `mistake` or `properly`.
- Build `packages/reporting`, any extractor, rule or rating, or the opening itself (goal two).
- Put a level on the systems profile, or merge the two frameworks into one figure.
- Edit `docs/pedagogy/store/*.json`, the filled wildfire sheet, or `approved-statements.json`.
- Show anything to a student, call a model, spend money, or copy student data in.

**Bail out and report — do not decide:** a rubric cell's level cannot be settled from the page image; flood's record cannot evidence the systems profile at all; a statement fits none of the five kinds; an existing test passes only with a changed expected value.

Anything else that fails: diagnose it, write the command and its output in the unit's completion note, and go on. An honest failure is that note, never a loosened metric. Goal two starts only after the owner's review.
