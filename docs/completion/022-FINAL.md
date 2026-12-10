# 022-FINAL — the Evolution Readiness simulations, closed

Unit ER10 of plan 022 (`docs/plans/2026-12-09-022-feat-evolution-readiness-sims-plan.md`), by the
orchestrator (Fable 5.2), 2026-12-09. Repository `/Users/chaddorsey/.hazbot-worktrees/evo`, branch
`evolution-readiness`, cut from `main` at `30e055d`. **Nothing is merged into `main`; nothing was
pushed; there is no remote.**

All eleven units are ticked in the plan. Each has its note: `docs/completion/022-ER0.md` …
`022-ER9.md` (drafts kept: `022-ER5-draft.md`, `022-ER8-draft.md`), pictures in
`022-ER1-shots/`, `022-ER5-shots/`, `022-ER6-shots/`, `022-ER7-shots/`, `022-ER8-shots/`, and the
before/after page `docs/completion/022-sheets/index.html`.

## The full browser run (the plan's one)

From this worktree, on commit `47c89372`, with the five bundles built from the lock
(`npm run upstream:sync -- <key>` then `npm run build:sim -- <key>` for `evolution-readiness`,
`wildfire-model`, `flooding-model`, `connected-bio-spaces`, `lab`):

`PORT=5381 GROUP=1 tools/e2e/run-queue.sh er10 er-shell er-contract er-boots er-seeded er-actions sim-boots flood-boots cbio-boots lab-boots upstream-contract`

`/tmp/hazbot-e2e/e2e-er10-summary.txt`:

```
group:er-shell+er-contract+er-boots+er-seeded+er-actions+sim-boots+flood-boots+cbio-boots+lab-boots+upstream-contract exit=0 start=20:11 waited=20s dur=258s commit=47c89372 renderer=default warm=0 workers=1 load=19.91 -> 4.65 ::   43 passed (4.3m);
DONE
```

43 passed, 0 failed, 0 skipped, 0 flaky. By spec (tests listed in the run's log): `er-shell` 25,
`er-contract` 1, `er-boots` 3, `er-seeded` 4, `er-actions` 1, `sim-boots` 1, `flood-boots` 2,
`cbio-boots` 3, `lab-boots` 2, `upstream-contract` 1. The five older specs are byte-identical to
`30e055d` (`git diff --quiet 30e055d -- apps/activity/e2e/{sim-boots,flood-boots,cbio-boots,lab-boots,upstream-contract}.spec.ts`
exits 0). `er-boots` ran here for the first time with ER4's longer anchor lists and ER5's button
ids, and passed.

The commit this note is in comes after `47c89372` and changes only files under `docs/`.

## The bundle

- Patched HEAD of the clone: `3a035201093a679076fad25cb6ef3052e15519f9` (pin
  `867018e52db0fbb886c4e8dc91b96006390d94c6` + `0001-no-own-logging`, `0002-redrawn-organisms`,
  `0003-redrawn-environments`); `vendor.js` is not patched.
- `apps/activity/public/sim/evolution-readiness/` (git-ignored): 209 files, 4176 KiB. By folder:
  `images/` 140 (94 under `agents/`, 46 under `environments/`), `models/` 23, `icons/` 12,
  `environments/` 11, `species/` 10, `js/` 1 (`vendor.js`), and the shell's 12 files at the root.
- `node --test scripts/er-bundle.test.mjs`: 8 pass, 0 fail, **0 skipped**. No bundle file has a
  sha-256 in `fixtures/evolution-readiness/upstream-images.sha256` (131 entries); every `images/…`
  string in the bundle's `.js` and `.css` files names a file `sprites.json` lists (or, where a
  model completes the path, the start of one).

## Gates on the final tree (`47c89372`)

- A: `tsc --noEmit` ×5 exit 0; vitest contracts 53, reporting 156, sim-host 221, activity 288 files
  / 4342 passed / 23 skipped / 0 failed; `npm run test:scripts` exit 0; `check-no-notify` ok;
  `pedagogy-check` and `pedagogy-surface --check` exit 0.
- C: after the activity suite with `HAZBOT_WRITE_FIXTURES=1`, `git diff --exit-code` over the other
  simulations' fixtures is empty.
- D: `scripts/er-retained.test.mjs` passes; `species.json` and `environments.json` byte-identical.
- Other simulations untouched: from `30e055d`, over the other simulations' patches and sources,
  `packages/stage` and the engine, the only difference is one line of
  `apps/activity/src/sims/flooding-model/adapter.test.ts` (P11's named edit).
- No file under `apps/`, `packages/`, `scripts/`, `fixtures/`, `assets/` holds the upstream
  organisation's host names (grep, empty).

## The goal's metrics, unit by unit

| Unit | Metric | Where it is shown |
|---|---|---|
| ER0 | two syncs, one sha; build with 23 models / 10 species / 11 environments, identical twice; `er-incarnations` 0 skipped | `022-ER0.md` |
| ER1 | `er-shell` for 24 ids; `er-contract`; 24 files in `022-ER1-shots/` | `022-ER1.md`; again in the full run |
| ER2 | `er-boots`; three `log-stream-*.jsonl` | `022-ER2.md`; again in the full run |
| ER3 | `er-seeded` | `022-ER3.md`; again in the full run |
| ER4 | `er-actions`: ring within 4 px of three anchors; graph read gives `white-rabbits`, `brown-rabbits` | `022-ER4.md`; again after ER8's rewrite and in the full run |
| ER5 | `tokens.test.ts` (13 tokens, contrast ≥ 4.5); 12 icons; `er-shell` unedited | `022-ER5.md` |
| ER6 | `er-art.test.mjs` for the 80 ids, identical twice; no bundle file under `agents/` of the sha list | `022-ER6.md` |
| ER7 | the same for the 46 ids, under `environments/` | `022-ER7.md` |
| ER8 | `charts.test.ts` with ER1's assertions unedited | `022-ER8.md` |
| ER9 | `022-sheets/index.html` names 48 images that exist | `022-ER9.md` |
| ER10 | the run above; no bundle file in the sha list | this note |

## Browser budget

Unit runs: 8 of 8 (ER1 … ER8). Full run: 1 of 1. Re-runs: **2 of 4** (ER6 and ER7, both for one
bug: `grass-rabbits-variation` did not preload the rabbits' atlases; `022-ER6.md`).

## What failed honestly, and what is left for the owner

1. **Seven incarnations are not reproducible under a seed** (`reproducible: false` in
   `apps/activity/src/sims/evolution-readiness/incarnations.json`): `rabbit-controllable`,
   `rabbit-controllable-multi`, `hawk-controllable`, `grass-rabbits-variation`,
   `dam-plants-rabbits-reverse`, `hawk-rabbit-snow`, `hawk-rabbit-brown`. Their models place the
   starting organisms while `window.onload` runs, with draws K9 leaves to the browser. Seeding
   those draws too would very likely fix it with no patch, but it adds a case to K9, which is a
   decision: not taken (`022-ER3.md`, plan section 13). `er-seeded` covers the incarnations ER3
   left reproducible.
2. **Decisions the owner made during the work** (plan section 13): three pinned curricula tests
   became named edits of ER2; `--er-button-on` is `#c08700`, not 7.2's `#d49600` (white on it was
   2.57, below the bar of 3).
3. **Where the work departed from the plan's words, each recorded in section 13 with its
   evidence:** 19, not 20, incarnations have a graph; four models need a student act before Play;
   atlas frames are named `<art id>-<animation>-<i>`; five static add-button pictures beyond the
   80 ids; backgrounds at the environment's own size, not twice it; the series colours in
   `charts-tokens.css`, not `tokens.css`; white rabbits a blue-grey (`#6289c9`), not a neutral
   grey, because the palette validator is the metric; the build string's patch count follows the
   patches (now 3) while older captured fixtures keep `+1`; ER7 built on ER6's branch; no
   "live browser" tool exists, so looking was done through each unit's run.
4. **Seen and left** (`022-ER8.md`): the two open-model pages name their series twice, once in
   upstream's row of coloured words above the chart and once in our legend.
5. **Not judged** (plan 7.5: likeness and appeal are not metrics): whether the drawings please.
   The animations were checked as logic (`shell/motion.test.ts`) and as stills, not watched moving.
6. Units ran out of the plan's order in one respect: ER5's chrome, ER6/ER7's art and ER8's charts
   were drafted in side worktrees while earlier units' browser runs waited in the machine's
   queue; each was rebased onto the finished earlier units and verified there before its tick.

Side worktrees `evo-er5`, `evo-er6`, `evo-er7`, `evo-er8`, `evo-er8b` (branches `er5-chrome`,
`er6-organisms`, `er7-environments`, `er8-graphs`, `er8`) are merged or superseded and may be
removed; they were left in place.

## After this note (2026-12-10)

`docs/completion/022-FOLLOWUP.md` supersedes three things above: item 1 (the seven incarnations are
now reproducible: a model's start-up is seeded, by the owner's decision), item 4 (the open models
name their series once) and the closing paragraph (the side worktrees are removed).
