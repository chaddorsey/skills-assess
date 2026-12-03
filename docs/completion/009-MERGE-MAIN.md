# 009-MERGE-MAIN: merging `main` (plan 008 amendments 17 and 18) into `mvp` broke plan 007 T6

Worktree `~/.hazbot-worktrees/mvp`, branch `mvp`, HEAD `93e0a01` (M2), with an uncommitted, conflict-free
`git merge --no-ff --no-commit main` (`main` = `f356453`). Written 2026-12-02 by Opus 5.5 for the orchestrator
(Fable 5.2), who commits. This note changed no git state.

## The symptom

After the merge, `cd apps/activity && npx vitest run src/engine/statements-family.engine.test.ts` failed 5 of 15
(before the merge all passed): no sibling posing (`expected undefined to match object { source: 'rules', action: … }`,
`expected [] to deeply equal ['ST-W-012']`, `['ST-W-003']`, and two `Cannot read properties of undefined (reading
'response')` where the test's kit picks a posing that never came).

## The cause

Plan 007 T6's poser put the statement on the sign in the `plain` layout:
`apps/activity/src/features/statement-family.ts`, `signRequest`, built
`{ type: "showSigns", presenter: "sibling", signs: [{ sibling, idea: <statement id>, text: <approved words> }], layout: "plain" }`.

`main`'s commit `f356453` (plan 008 amendment 18) added a refusal in the family realisers
(`apps/activity/src/realisers/family.ts`, `statementLayoutRefusal`): a sign whose idea is a statement id (`ST-…`)
is shown only in `stagger`. The amendment's words (`docs/plans/2026-12-01-008-feat-family-actions-plan.md`,
amendment 18):

> **The rule.** A sign whose idea is a statement id (`ST-…`) is shown only in `stagger`. A sign-word action that
> would show one in another layout is refused through the single gate, code `refused`, recorded
> `action-rejected`.

So T6's `showSigns` (idea `ST-W-012`, layout `plain`) was refused ("showSigns is refused: sign 1 (chick) holds
statement ST-W-012 in the plain layout, and statement signs use the stagger layout (plan 008 amendment 17)"); the
poser returns null on a refused `showSigns` (T6 step 3), so nothing was posed, and every test downstream of the
posing failed. Amendment 18's audit ("Committed scripts and specs: none is refused", `docs/completion/008-sign-rules.md`)
was made on `main`, where plan 007/009's `statement-family.ts` does not exist, so it could not see this caller.

Nothing else in `main`'s changes touched T6's path: `familyEnter` is unchanged; `stand-aside.ts` and `boards()` move
only Hazbot's feet; the new optional `FamilyOps.signLayout()` is read only for `changeSign`, which T6 does not use;
`sign-length.ts` only moved the stagger rule and adds a test. The test kit needs no new port.

## The fix (plan 007's own code)

- `apps/activity/src/features/statement-family.ts`: `signRequest` now passes `layout: "stagger"` (and the header
  comment, step 3, says so and cites amendment 18). Nothing else changed: same sibling, idea, words, source `rules`,
  one sign.
- Length: amendment 17 measured every approved statement (53) on every sibling in `stagger` with no overflow
  (`docs/completion/008-sign-length.md`; `apps/activity/src/features/sign-length.test.ts`), so no statement is too
  long for the layout it is now shown in. No statement's words were changed.
- `main`'s files and tests are untouched.

## Expected values changed (each because of amendment 18, quoted above)

Each pinned T6's own request's layout as `plain`; under amendment 18 that request is refused, so the pinned value
describes a request that can no longer succeed. Only the `layout` changed in each:

- `apps/activity/src/engine/statements-family.engine.test.ts`: line ~304 and ~501, the `showSigns` entry's
  `layout: "plain"` → `"stagger"`; line ~320, the fake family's call log `showSigns plain chick=ST-W-012:…` →
  `showSigns stagger chick=ST-W-012:…`.
- `apps/activity/src/features/statement-family.test.ts`: line ~96 (`signRequest`) and ~235 (the poser's requests),
  `layout: "plain"` → `"stagger"`.
- `apps/activity/e2e/statement-family.spec.ts`: line ~407, the recorded `showSigns` entry, `layout: "plain"` →
  `"stagger"`. (An existing spec; the only edit in it. Without it the spec fails for the same reason as the unit
  tests: in the merged tree the page refuses a `plain` statement sign.)

Not changed, on purpose: `statement-family.test.ts` line ~134 and `evidence/statement-sibling.test.ts` line 27 build
`showSigns` record entries by hand (a script's sign; the record's own tests). They go through no realiser, and the
record does not check layouts; they still describe valid records.

`docs/completion/T6.md` (line 32) still says the sign is shown in `layout: "plain"`; that sentence is superseded by
this note.

## Checks

Run 2026-12-02 in the worktree, on the merged tree with this fix:
- `npx vitest run src/engine/statements-family.engine.test.ts src/features/statement-family.test.ts`:
  `Tests 32 passed (32)`. Before the fix, the engine test alone gave 5 failed and 10 passed of 15.
- `npx tsc --noEmit`: exit 0 in `packages/contracts`, `packages/stage`, `packages/sim-host` and `apps/activity`.
- `npx vitest run`: contracts `Tests 45 passed (45)`; stage `Tests 336 passed (336)`; sim-host
  `Tests 109 passed (109)`; activity `Test Files 75 passed (75)`, `Tests 1507 passed | 2 skipped (1509)`.
  - Before the merge it was 1487 + 2 skipped. All +20 come from `main`: `sign-length.test.ts` (new, 6),
    `dispatcher-family.test.ts` (14 → 21) and `stand-aside.test.ts` (15 → 22).
- E2E, from `apps/activity`, `HAZBOT_PORT=5321 npx playwright test e2e/statement-family.spec.ts --workers=1`,
  load 6.79 at start: `1 passed (7.4m)`.

## Not verified

- On screen: how a single stagger sign looks on the chick for each A2P3/A2P5 statement (amendment 17 measured the
  layouts, not this page's single-sign case with T6's sibling rotation).
- With `tour=1` and `family=` together.
- Whether any other branch's code (outside `mvp` and `main`) puts a statement on a sign in `plain` or `focus`.
