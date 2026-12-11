# 028 PIC2-WIRE: the 14 stills of unit PIC2 on their slides

Worktree /Users/chaddorsey/.hazbot-worktrees/er-028, branch er-028.

## Applied
- `git merge --no-ff er-pic2` (head 01c1c0e3): no conflicts, including `apps/activity/e2e/er-context-capture.json`, `.skip.ts` and `apps/activity/public/context/SOURCES.md`; every entry of both sides kept. `node scripts/er-028-rename-pages.mjs --check` passed with no complaint.
- `docs/completion/028-PIC2-placements.json` applied to `docs/pedagogy/store/authored/scaffold-wording-evo.json`: 14 slides (a2-1, a2-3, a3-2, a3-3, a4-2, a5-1, a5-3, a6-3, a7-1, a7-2, a7-3, a7-4, a8-3, a10-3) each got `picture` (`source: "model"`, the placement's images), lost `needsPicture`, gained `alt: "W-CX-<slide>-alt"` and a new alt row (status draft, basis ours, locator `028-PIC2-placements.json, slide <id>`), inserted after the slide's last sentence row. a3-2 reuses `a2-3.jpg`; a7-2 holds two images (toolbar, field). a3-1 stays text-only with its `needsPicture`.
- Regenerated with `node scripts/pedagogy-scaffold-wording.mjs`: context.ts, scaffold-words-evo.ts, the two review .md files.
- No existing row's text or status was changed; no row marked approved.

## One deviation: five alt texts shortened
The generator's reading bar (25 words, 118 characters per row) rejected five placement alts (the PIC2 note checked per sentence, the bar is per row). They were tightened, meaning kept; these are new draft rows, so no approved text moved:
- a2-1: "...dimmest at the top and brightest at the bottom. Buttons let you plant seeds." (116 characters)
- a5-1: "...Three small plants grow in the middle." (was "in the middle boxes")
- a5-3: "...A water drop under each stripe shows water, a little at left to a lot at right."
- a7-2: "Left: buttons A, B and C with a short, a medium and a tall grass. Right: grass of different heights in a dry field."
- a7-4: "A dry brown field with three rabbits: one big, one middle-sized, one small. Buttons A, B and C plant three grasses."
The alt texts in 028-PIC2-placements.json were left as the PIC2 unit wrote them; the store is the record.

## Test edit
- `apps/activity/src/curricula/evolution-readiness/wording-cover.test.ts`, test "pictures": counts `[13, 4, 15]` -> `[27, 4, 1]` (model stills, open photos, text-only), title and comment updated, text-only list `["a3-1"]`. No browser spec touched.

## Gates (all green)
- tsc contracts: 0 errors; tsc activity: 0 errors.
- vitest packages/contracts: 55 passed (7 files). vitest apps/activity: 5330 passed, 23 skipped (367 files).
- `npm run -s test:scripts`: 454 tests, 452 pass, 0 fail, 2 skipped.
- pedagogy-check: 32 checks passed. scaffold-wording --check: exit 0. er-028-approved-set --check: current. er-028-apply-marks --check: 267 store items. er-028-rename-pages --check: ok.
- Fixtures: `HAZBOT_WRITE_FIXTURES=1 npx vitest run` (367 files pass) then `git diff --exit-code -- fixtures/`: exit 0.
- Browser specs and run-queue.sh were not run.

## Slides still without a picture
a3-1 only (no honest still; see `noStill` in 028-PIC2-placements.json: an open photo of a plant with leaves of different sizes, or keep text-only).
