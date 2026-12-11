# 022-FOLLOWUP — three things the owner asked for after ER10 (2026-12-10)

After `docs/completion/022-FINAL.md`, the owner asked for: (1) seeding the draws that left seven
incarnations not reproducible, (2) fixing the two open-model pages that named their series twice,
(3) removing the side worktrees. Branch `evolution-readiness` in
`/Users/chaddorsey/.hazbot-worktrees/evo`; nothing merged into `main`, nothing pushed. The plan's
section 13 records the decisions; where `022-FINAL.md`'s list "What failed honestly, and what is
left for the owner" names items 1 and 4, and its closing paragraph the side worktrees, this note
supersedes them.

## 1. A model's start-up is seeded

**Cause** (`022-ER3.md`): seven models place their starting organisms at load
(`model.run()`: `env.randomLocation()` and trait draws), and K9 left a model's `window.onload` to
the browser's own `Math.random`.

**Change:** `apps/activity/src/sims/evolution-readiness/shell/random.js` wraps the library's
`helpers.preload(sources, callback)` once, at load: the callback a model gives it runs with the
model's generator active (`gen.inStep`). The preloader's own work is not wrapped. No patch, no
change to `vendor.js` or to a model. Tests added to `shell/random.test.ts` (3; 9 pass in all): the
callback's draws are `mulberry32(7)`'s first draws and the first step continues the sequence; the
preloader's own draw is the browser's; arguments and `this` pass through; wrapped once.

Why the callback and not `window.onload`: every model's `onload` only calls `helpers.preload`; the
start-up runs later, from the loader's completion (a timer), so seeding `onload` itself would seed
nothing. Why the model's generator and not a third: `hazbotRandom.state()` is `{model, input}` and
the state hook and its fixtures hold that shape.

**Measured in the browser:** new spec `apps/activity/e2e/er-seeded-start.spec.ts`, one test per
incarnation: two loads with seed 7 and no press but Play (for `dam-plants-rabbits-reverse`, Remove
the Dam first, as `er-shell` does), one load with seed 8. Run with the specs the change could
affect, from this worktree:

`PORT=5381 GROUP=1 HAZBOT_ER_SHOTS=docs/completion/022-FOLLOWUP-shots tools/e2e/run-queue.sh erfu er-seeded-start er-seeded er-shell er-boots er-actions er-contract`

```
group:er-seeded-start+er-seeded+er-shell+er-boots+er-actions+er-contract exit=0 start=20:34 waited=176s dur=364s commit=53e905fc … 41 passed (6.0m)
```

| Incarnation | Organisms at load | Seed 7, both loads: start | digests at 50 and 100 | Seed 8: first organism (seed 7's) |
|---|---|---|---|---|
| `rabbit-controllable` | 23 | equal | equal (`86c032e9…`, `634665fb…`) | at 70, 281 (5, 27) |
| `rabbit-controllable-multi` | 91 | equal | equal (`42a8b779…`, `2a6496a1…`) | at 70, 281 (5, 27) |
| `hawk-controllable` | 307 | equal | equal (`f6ae3c6f…`, `3f2fe04b…`) | at 70, 281 (5, 27) |
| `grass-rabbits-variation` | 3 | equal | equal (`0d079614…`, `d32b3fcf…`) | at 313, 263 (314, 234) |
| `dam-plants-rabbits-reverse` | 196 (seed 8: 207) | equal | equal (`48200f1b…`, `0ee718ae…`) | at 78, 156 (5, 15) |
| `hawk-rabbit-snow` | 2 | equal | equal (`c7d289a2…`, `40e9fc53…`) | at 135, 313 (439, 314) |
| `hawk-rabbit-brown` | 2 | equal | equal (`c974b554…`, `f135cfff…`) | at 135, 313 (439, 314) |

"Start equal" is the species, x and y of every agent, in the environment's order. Every run
reached tick 100; none stopped itself first. `er-seeded` (unedited) still passes: the three
incarnations ER3 measured stay reproducible.

`incarnations.json`: the seven are `reproducible: true` with this evidence; none is `false`. The
fixture `fixtures/evolution-readiness/seeded-digests.json` is not rewritten (it records ER3's three).

**Not measured:** reproducibility with presses, keys or pointer movement while a model runs (two
of the seven are driven that way); ER3's note lists the same limit for the others.

## 2. The open models name their series once

`super-model-foxes-open` and `super-model-no-foxes` showed upstream's row of coloured words above
the chart and, since ER8, the chart's own legend below it. The row's words are removed from the two
pages in `shell/markup.js`; the element `#graph-legend` stays, empty and `hidden` (and
`display: none` in `shell/shell.css`, where its colour rules were), because `domIds` in
`incarnations.json` lists upstream's page ids and `markup.test.ts` requires each in the markup. No
model reads that element (`grep graph-legend upstream/evolution-readiness/interactives/models`:
none). The two pictures from the run above are in `docs/completion/022-FOLLOWUP-shots/`: one
legend, under the plot, in the series tokens' colours.

## 3. Side worktrees removed

`evo-er5`, `evo-er6`, `evo-er7`, `evo-er8`, `evo-er8b` under `/Users/chaddorsey/.hazbot-worktrees/`
were removed with `git worktree remove` after checking each had no uncommitted change. Their
branches are kept (`er5-chrome`, `er6-organisms`, `er7-environments`, `er8` are merged;
`er8-graphs` holds the ER8 draft commit `a14c2cf`, whose content came in through `er8`). The
worktree `evo-curr` (branch `evolution-readiness-curriculum`) is not this work's and was left.

## Gates

On the tree of this note's commit (code as `53e905fc` plus the seven flags in `incarnations.json`):
tsc ×5 exit 0; vitest contracts 53, reporting 156, sim-host 221, activity 288 files / 4345 passed /
23 skipped / 0 failed; `test:scripts`, `check-no-notify`, both pedagogy checks exit 0; gate C's
fixtures diff empty; gate D passes; the "other simulations untouched" diff is the one line of
`flooding-model/adapter.test.ts`. The browser run above was on `53e905fc`; the only code-side
change after it is the seven flags and the `about` text in `incarnations.json`.

## Merged into `main` (2026-12-10, on the owner's instruction)

`evolution-readiness` at `70f909e3` was merged into `main` (then `efa595bf`, 134 commits past the
branch point `30e055d`) with no conflict: merge commit `c69bb223`, made in the main checkout
`/Users/chaddorsey/Dropbox/dev/hazbot`, which was clean before and after. Before merging, a trial
merge in a throwaway worktree passed the gates (activity 308 files / 4592 passed / 23 skipped / 0
failed). On `c69bb223` itself, from the worktree `/Users/chaddorsey/.hazbot-worktrees/evo`
fast-forwarded to it, with the five bundles rebuilt from the lock: gates A, C, D exit 0, and

`PORT=5381 GROUP=1 tools/e2e/run-queue.sh ermain er-shell er-contract er-boots er-seeded er-seeded-start er-actions sim-boots flood-boots cbio-boots lab-boots upstream-contract`

```
group:er-shell+er-contract+er-boots+er-seeded+er-seeded-start+er-actions+sim-boots+flood-boots+cbio-boots+lab-boots+upstream-contract exit=0 start=20:47 waited=0s dur=346s commit=c69bb223 … 50 passed (5.8m)
```

Not merged, and not this work's to merge: `evolution-readiness-curriculum` (plan 023), which stands
on this branch at `ce5e2194`. It lacks the two follow-up commits (they merge into it cleanly) and
conflicts with `main` in `scripts/pedagogy-scaffold-wording.mjs` and its test (measured with
`git merge-tree` against `main` at `efa595bf`).
