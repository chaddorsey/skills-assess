# GOAL — plan 010, goal one: (C0 · C1 · C2 · C11 sketch · C12 sheet)

Put on disk the critical thinking rubric as data, a matrix of what wildfire, flood and Connected Bio can evidence against two frameworks, and three things for the owner to review: a dashboard and learner card sketch, a pre-simulation opening sketch, and flood's statement review sheet.

Repo `/Users/chaddorsey/Dropbox/dev/hazbot`, no remote. Work only in worktree `~/.hazbot-worktrees/reporting`, branch `reporting`. Never edit or commit anywhere else. Precondition: the plan's `status:` line begins "approved by the owner".

**Read before starting:** `docs/plans/2026-12-01-010-feat-critical-thinking-evidence-and-reporting-layer-plan.md`, "Approval and rulings" (it wins over the draft below it), then `docs/pedagogy/SYSTEMS-REASONING-AND-PLAN-010.md` and `docs/pedagogy/CRITICAL-THINKING-EVIDENCE.md`. The plan governs; where the two differ, the plan wins.

**Discipline:** Fable 5.2 orchestrates and hands unit work to less expensive models. The orchestrator runs each metric itself before ticking a box and publishes the review pages. Each unit writes `docs/completion/C<n>.md` with a "Not verified" section and commits, with path-scoped `git add`. The two sources are not in the repository; the owner has them.

**Completion metrics**
- **C0:**
  - `node scripts/pedagogy-ct-rubric.mjs` run twice leaves `packages/contracts/src/rubrics/critical-thinking.ts` and `docs/pedagogy/CT-RUBRIC.md` with identical bytes.
  - A test counts 4 subskills, 9 indicators, 18 parts and 66 level cells (12 parts with four levels, 6 with three).
  - `docs/completion/C0.md` lists each of the 66 cells with the page image it was checked against.
- **C1:**
  - `docs/pedagogy/store/authored/claim-kinds.json` gives every statement in `docs/pedagogy/store/statements.json` one of five kinds: effect, condition, interaction, mechanism, whole.
  - `docs/pedagogy/CT-EVIDENCE-MATRIX.md` regenerates byte-identically and has, for each of 3 simulations, a cell for each of the 9 critical thinking indicators and each systems-profile entry, none empty.
  - `node scripts/pedagogy-check.mjs` exits 0 with a new check: every cell names record entry kinds found in `packages/contracts/src/evidence.ts`, or is marked `needs`; every `needs` appears once in a closing list.
- **C2:** the two pages regenerate byte-identically from `docs/pedagogy/review/ct-report-example.json`; every rating on them shows an evidence item or one of the two no-rating states; both frameworks and both a wildfire and a flood activity appear; the page is published privately and its link is in `docs/completion/C2.md`.
- **C11 sketch:** a page showing the opening, how its answers are recorded, and how they reach later choices and evidence packets, published privately with comment fields; its link is in `docs/completion/C11.md`.
- **C12 sheet:** a generated sheet with one row for each of the 31 `ST-F` statements and each flood ask wording, each statement showing its claim kind, every decision cell empty; the reader exits non-zero on it; it is published as a review page.
- **On the final commit:** `npx tsc --noEmit` exits 0 in the four packages; `npx vitest run` in each has no failure and counts not below 38, 29, 109 and 1211; `npm run test:scripts` has no failure and at least 45 passing; `node scripts/check-no-notify.mjs` exits 0; `git diff e152aa7 -- fixtures packages/stage apps/activity/e2e` is empty.

**Boundaries — do not**
- Change a Carnegie–ETS descriptor, or word any descriptor, cell or page string with `correct`, `incorrect`, `wrong`, `failed`, `mistake` or `properly`.
- Build `packages/reporting`, any extractor, rule or rating (goal two), or the opening itself.
- Put a level on the systems profile, or merge the two frameworks into one figure.
- Edit `docs/pedagogy/store/*.json` by hand, the filled wildfire sheet, or `approved-statements.json`.
- Show anything to a student; call a model; spend money; copy student data in.

**Bail out and report — do not decide:** a rubric cell's level cannot be settled from the page image; flood cannot evidence the systems profile at all from what its record holds; a statement fits none of the five kinds; an existing test passes only with a changed expected value.

Anything else that fails: diagnose it, write the command and its output in the unit's completion note, and go on. An honest failure is that note, never a loosened metric. Goal one ends when the three review items are published; the owner's review follows, and goal two starts only after it.
