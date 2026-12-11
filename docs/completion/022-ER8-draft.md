# 022-ER8 (DRAFT): graphs

Plan 022 (`docs/plans/2026-12-09-022-feat-evolution-readiness-sims-plan.md`, which governs), unit ER8, drafted
ahead of schedule. Branch `er8-graphs`, worktree `/Users/chaddorsey/.hazbot-worktrees/evo-er8`, cut at ER1's commit
`2176fef`. Written 2026-12-09 by Claude Fable 5.2.

**This is a draft, not the unit.** ER2 to ER7 did not exist where this branch was cut. **No browser and no
Playwright run was made; the real pages were not seen.** Every picture below is a chart drawn in jsdom from
synthetic values and rasterised with resvg in Arial. The plan's ER8 box is not ticked. What the real ER8 still has
to do after the rebase is the section "What remains".

## What was built

| File | What |
|---|---|
| `apps/activity/src/sims/evolution-readiness/shell/charts.js` | Rewritten around a plain-data store. The two interfaces of K7 are unchanged (`google.load`, `setOnLoadCallback`, `DataTable`, `ColumnChart(el).draw`, `LabGrapher(sel, opts) -> {addSamples, reset, data}`). New: `SERIES` (the 11 decided names with a legend label), `MAPPING` (incarnation id → chart element id → series names), `STORE`, the renderer (`drawBars`, `drawLines`, `extendLines`), `window.ErCharts`. No colour literal. A marked block at the end of the file is where ER4 adds `window.hazbotGraph`; nothing is installed there |
| `shell/charts-tokens.css` (new, **temporary**) | The 11 `--er-series-<name>` custom properties. The plan appends them to `tokens.css`, which is ER5's and did not exist at `2176fef` |
| `shell/charts.css` (new) | Chart layout and type. No series colour. Its only literals: the grid's `rgba(0, 0, 0, 0.1)` and the fallbacks of `var(--er-white, #ffffff)` and `var(--er-text, #434e56)` |
| `shell/charts.test.ts` | ER1's 4 tests unedited (`git diff 2176fef` of the file shows only added lines); 36 tests appended |
| `fixtures/evolution-readiness/chart-options.json` (new) | What each of the 19 incarnations' models passes to its chart library on set-up |
| `scripts/er-chart-options.mjs` (new, **not in the plan's file list**) | The recorder that writes that fixture; `--check` compares. Not a test, not named in `scripts/index.js`. The orchestrator may keep or drop it; without it the fixture cannot be regenerated |
| `tools/populations-build/package.json`, `package-lock.json` | `@resvg/resvg-js` 2.6.2, exact (for looking at renders; ER6's file list adds the same package). The root lockfile did not change |
| `docs/completion/022-ER8-draft-shots/` | 12 contact sheets (rounds `r1`, `r3`) and `render.mjs`, the script that made them |

Not touched: `shell.css`, `markup.js`, `shell.js`, `index.html`, `scripts/build-sim.mjs`, `packages/**`, any other
simulation, any model, `vendor.js`. No patch file.

### How the two new stylesheets reach the page

`charts.js` appends `<link rel="stylesheet" href="charts-tokens.css">` and `href="charts.css"` to the head when it
loads (a link already present is left alone). Reason: the page's stylesheet list is `STYLESHEETS` in `markup.js`,
which ER5's draft owns. `installErShell` copies every shell file but tests, so both files are in the bundle (checked:
`npm run build:sim -- evolution-readiness` in this worktree, exit 0). Because the links are appended after
`shell.css`, `charts.css` overrides the plain `.er-chart` rules ER1 left in `shell.css`.

## The store's shape

`window.ErCharts.store` is the live object; `window.ErCharts.snapshot()` is a deep copy (JSON round trip). Plain
data only; a test asserts `structuredClone(snapshot())` equals it.

```
STORE = { format: "er-charts/1", model: <incarnation id | null>, charts: [entry, …] }

entry (bars) = { id, kind: "bars", region: "top"|"bottom"|null, title, xTitle, yTitle, width, height,
                 axis: { y: { min, max, lines } },                  // vAxis.minValue, .maxValue, .gridlines.count
                 categories: [<row label>, …],
                 series: [ { name, label, token, values: [<per row>],
                             bars: null | [ { name, label, token, tone } per row ] } ] }

entry (line) = { id, kind: "line", region: null, title, xTitle, yTitle, width, height,
                 axis: { x: { min, max, ticks, interval }, y: { min, max, ticks } },   // xmin, xmax, xTickCount, sampleInterval…
                 series: [ { name, label, token, values: [<per sample>], bars: null } ] }
```

- `id`: the chart element's id (`chart`, `chart1`, `chart2`, `graph`).
- `name`: one of the 11 decided series names; `null` only for a chart `MAPPING` does not name (tests, unknown pages).
- `label`: a bar series' is the column label the model passed; a line series' is `SERIES[name].label` (LabGrapher is
  never given names); a per-row bar's is the row's category.
- `token`: the custom property the mark is painted with (`--er-series-<name>`).
- `tone`: `"full"` or `"light"` (`charts.css`: `fill-opacity: 0.5`). One use, below.
- `values`: a bar chart's are the model's own; a line's sample `i` is at `x = axis.x.min + i * axis.x.interval`.
- `bars` is set only where each **row** of a one-series bar chart is its own kind of organism
  (`hawk-rabbit-snow`, `hawk-rabbit-brown`); then the legend lists the rows.
- Tick positions and pixel layout are **not** in the store; the renderer derives them from the entry.
- `model` is `ErShell.model` in the page; `ErCharts.use(id)` sets it where there is no shell (tests).

`ColumnChart.last` and `LabGrapher(...).data()` are kept from ER1 (ER1's test reads `data()`).

**For ER4:** `hazbotGraph.get` can be `function () { return snapshot(); }` inside the marked block. Whether the
reader flattens per-row `bars` into series, and what it does with `region`, is ER4's to define.

## The per-incarnation series mapping

Recorded as data in `charts.js` (`MAPPING`, exposed as `window.ErCharts.MAPPING`) and pinned by `EXPECTED_SERIES` in
`charts.test.ts`. Read from `interactives/models/<name>.coffee` at pin `867018e` (which organisms each step handler
counts, in the order given to `addSamples` or the number columns of the table).

| Incarnation | Chart | Series, in order | Evidence in the model |
|---|---|---|---|
| `five-sunlight-three-plants-graph`, `field-three-plants-breed-true`, `field-one-plant-variation`, `mountain-sunlight-variation`, `mountain-sunlight-variation-chart` | `chart` | `flowers-by-leaf-size` | flowering plants counted by `size`; column 1 |
| `five-water-three-plants`, `field-water-one-plant-variation` | `chart` | `flowers-by-root-size` | flowering plants counted by `root size` |
| `rabbit-controllable`, `rabbit-controllable-multi` | `graph` | `plants` | `addSamples [plants]` |
| `hawk-controllable` | `graph` | `white-rabbits`, `brown-rabbits` | `addSamples [whiteRabbits, brownRabbits]` (line 112) |
| `hawk-rabbit-evolution` | `graph` | `white-rabbits`, `brown-rabbits` | `addSamples @countRabbits()`; a third colour is declared, never sampled |
| `super-model-foxes-open` | `graph` | `grass`, `rabbits`, `hawks`, `foxes` | `return [plants, rabbits, hawks, foxes]` |
| `super-model-no-foxes` | `graph` | `grass`, `rabbits`, `hawks` | `return [plants, rabbits, hawks]` |
| `grass-variation` | `chart` | `grass` | plants counted by `roots`; rows Small, Medium, Big |
| `dam-plants-rabbits`, `dam-plants-rabbits-reverse` | `chart1` (region `top`), `chart2` (region `bottom`) | `rabbits`, `grass` | `setValue(i, 1, rabbitCounts…)`, `setValue(i, 3, plantCounts…)` |
| `dam-plants` | `chart1` (region `top`) / `chart2` (region `bottom`) | `by-size-top` / `by-size-bottom` | one plants column per chart |
| `hawk-rabbit-snow` | `chart1` | `rabbits`; rows: `brown-rabbits`, `white-rabbits` | rows "Brown", "White"; `counts.top[1]` brown, `[2]` white |
| `hawk-rabbit-brown` | `chart1` | `rabbits`; rows: `brown-rabbits`, `rabbits` (token `--er-series-brown-rabbits`, tone `light`), `white-rabbits` | rows "Brown" 2, "Sandy" 5, "White" 14, written in `addRows`; the step handler's `setValue` is commented out |

Every one of the 11 decided names is drawn somewhere (asserted).

**K13 kept.** `hawk-rabbit-brown`'s numbers are in the model's own table and its step handler never changes them;
`charts.js` draws what the table holds, so the chart shows 2, 5, 14 as upstream. A test asserts the three bars.

### Decisions in the mapping that are not the plan's, for the orchestrator to accept or change

Each is one line of data in `MAPPING`/`SERIES`.

1. **The dam pages.** The plan's list has `by-size-top` and `by-size-bottom` but does not say which chart draws
   them. Here: `dam-plants` (one series per chart) uses them; the two rabbit dam pages (two series per chart) use
   `rabbits` and `grass`, with the half of the field in `region`. Rejected: naming both series of one chart
   `by-size-top` (two series with one name cannot be told apart by a reader).
2. **"Sandy"** (only in `hawk-rabbit-brown`'s fixed chart) is not a decided series. It is named `rabbits` and
   painted with the brown token's light tone, so it reads as pale brown. Rejected: a twelfth token (the plan says
   one per decided name).
3. **Line legend labels** are new student-facing words: "Plants", "Rabbits", "White rabbits", "Brown rabbits",
   "Hawks", "Foxes", "Grass" (upstream's page legend on the open models says "Grass", "Rabbits", "Hawks", "Foxes").
   Wording belongs to the parallel session; they are in `SERIES`.
4. **A legend is always drawn**, though every bar model passes `legend: {position: "none"}` (recorded in the
   fixture). Reason: ER8's Done-when ("every series drawn has a legend entry"). On single-series charts it repeats
   the axis title.
5. **The colours a model passes are not used** (`style` role columns, `dataColors`). So upstream's per-bar shades
   are gone: the purple-to-red gradient over leaf sizes 1 to 10 and the three greens / three browns for Small,
   Medium, Big. All bars of a series take the series colour; the category is on the axis. Rejected, with the
   measurement: lighter tones of the series colour as an ordered ramp fail the validator's `--ordinal` light-end
   floor (`#a4d4bb` at 1.65:1 for grass at 45 %, `#cbcbed` at 1.58:1 for rabbits; floor 2:1), and ten steps cannot
   keep its 0.06 lightness gap inside the band. If ER6's flowers or seed packs are coloured by leaf size, tying the
   bars to those colours is a decision for then.
6. `mountain-sunlight-variation`'s legend reads "Number of plants" under a y title "Flowers": that is the model's
   own column label (upstream's inconsistency, kept).

## The chart-options fixture

`fixtures/evolution-readiness/chart-options.json`, sha-256
`c58dafcf0f05f1c75e6342577798a71eb76469ff11ee7954286ac04066e18edc`, 19 incarnations (13 `ColumnChart`, 6
`LabGrapher`), 22 charts. Per chart: `library`, `element`, `options` as passed, and for bar charts `columns` and
`rows` as they stand at the first `draw`.

**How it was made (both ways, same bytes).** `scripts/er-chart-options.mjs` loads each compiled model file in a
Node `vm` with an inert `require` and recording stand-ins for `google.visualization` and `LabGrapher`, then calls
the model's own `setupChart` / `setupCharts` / `setupGraph` once. One library value is needed
(`sampleInterval: Environment.DEFAULT_RUN_LOOP_DELAY / 1000`); it is read from the text of the bundle's
`js/vendor.js` (54.5, so 0.0545).
- First against `/Users/chaddorsey/.hazbot-worktrees/evo/apps/activity/public/sim/evolution-readiness/`, read-only.
  That bundle was built with ER2's patch `0001` applied (its `dam-plants.js` has 0 `phone.post`).
- Then against a bundle built in this worktree from the unpatched pin: `npm run upstream:sync -- evolution-readiness`
  (HEAD `867018e…`, 0 patches) and `npm run build:sim -- evolution-readiness`, both exit 0. `upstream/` and the
  bundle are git-ignored and not committed.
- `node scripts/er-chart-options.mjs --check` → `chart-options: identical (19 incarnations)`, exit 0. The sha was
  the same from both bundles, so patch `0001` does not change what the models pass.

## The look (plan 7.2 "Graphs") and what departs from it

White ground (a `rect.er-ground`); grid `rgba(0,0,0,.1)` on half pixels; title 14 px, axis titles 12 px, ticks
11 px, legend 12 px; `font-family: Ubuntu, …`; the legend under the plot, centred, wrapping to rows, swatches 29 px
wide; lines 2 px with round joins; bars flat, 2 px apart in a group, at most 44 px wide; a title too wide for the
chart wraps to two balanced lines; each bar has an SVG `<title>` (a native hover tip) and the `svg` an `aria-label`.

- **"1 px points".** Not drawn as one element per sample: a model adds a sample every step (about 1,800 over
  100 s, per series). A 1 px-radius point on a 2 px line is the line's own width, which round joins give. Instead
  the newest sample of each series is a 3 px dot ringed in white, so a series of one sample (every line model
  starts with one) can be seen.
- **Line charts no longer rebuild on every sample.** While the scale is unchanged, `addSamples` appends to the
  polylines' `points` and moves the end dots; a full draw happens when a series is added, the element's size
  changes, or the data pass an axis. Tested (100 samples keep the same `svg` element).
- **Ticks.** ER1 drew `tickCount` equal divisions and rounded the labels ("0 1 3 4 5 7 8" on a 0 to 20 axis in 15
  parts). Now ticks are multiples of a step of 1, 2 or 5 × 10ⁿ, as many as the model asked for or as fit (40 px
  apart on x, 24 px on y), whole numbers on counts. The model's `min` and `max` stay the axis ends; an axis grows
  only when the data pass it (y to the next tick, x to the newest sample). Bar charts honour `minValue`,
  `maxValue` and `gridlines.count` the same way (0 to 10 with 6 lines gives 0, 2, … 10; 0 to 30 gives 0, 10, 20,
  30, not Google's 0, 6, … 30).
- Text widths are estimated (0.56 × size per character), because jsdom has no layout. Title wrapping and legend
  rows depend on it.

## Series colours and the validator

`dataviz` skill invoked; its `scripts/validate_palette.js` run against white (`--mode light`, surface `#ffffff`).

| Token | Value | Meaning kept from upstream |
|---|---|---|
| `--er-series-grass`, `-plants`, `-by-size-top`, `-by-size-bottom` | `#35a067` | grass green (`[0,170,0]`). One colour on purpose: all four count grass, and never share a chart |
| `--er-series-rabbits` | `#8b8cd6` | the open models' blue-violet rabbits (`[153,153,187]`) |
| `--er-series-hawks` | `#a21b18` | dark red (`[163,31,5]`) |
| `--er-series-foxes` | `#cf6f19` | upstream gold (`[222,183,9]`) moved to fox orange: gold beside this green fell to ΔE 2 to 6 under protanopia |
| `--er-series-white-rabbits` | `#868b93` | grey (`[153,153,153]`) |
| `--er-series-brown-rabbits` | `#8f4f12` | brown (`[153,85,0]`) |
| `--er-series-flowers-by-leaf-size` | `#a8328f` | the middle of upstream's purple-to-red |
| `--er-series-flowers-by-root-size` | `#3b9bd9` | upstream is plain grey `#888`; blue for the water pages, so grey stays the white rabbit's |

**Result: one FAIL, by the plan's own requirement.** "White rabbits grey" (plan 7.2) and "the validator reports no
failure" (ER8 Done-when) cannot both hold: a grey is below the validator's chroma floor by definition. The grey is
kept; the orchestrator decides. A swap that passes everything is one line: `--er-series-white-rabbits: #6289c9`
(steel blue; output below). Everything else passes with no WARN.

Sets that share a chart, all pairs (lines cross):

```
$ node scripts/validate_palette.js "#35a067,#8b8cd6,#a21b18,#cf6f19" --mode light --pairs all     # grass, rabbits, hawks, foxes
  [PASS] Lightness band         all 4 inside L 0.43–0.78
  [PASS] Chroma floor           all 4 >= 0.1
  [PASS] CVD separation         worst all-pairs #cf6f19↔#35a067 ΔE 8.7 (deutan) · tritan 8.9
  [PASS] Normal-vision floor    worst all-pairs #cf6f19↔#a21b18 ΔE 19.5 (normal)
  [PASS] Contrast vs surface    all 4 >= 3:1
  → ALL CHECKS PASS                                                                               exit=0

$ node scripts/validate_palette.js "#8b8cd6,#35a067" --mode light --pairs all                     # rabbits, grass (dam charts)
  [PASS] Lightness band         all 2 inside L 0.43–0.78
  [PASS] Chroma floor           all 2 >= 0.1
  [PASS] CVD separation         worst all-pairs #35a067↔#8b8cd6 ΔE 15.5 (deutan) · tritan 8.9
  [PASS] Normal-vision floor    worst all-pairs #35a067↔#8b8cd6 ΔE 21.7 (normal)
  [PASS] Contrast vs surface    all 2 >= 3:1
  → ALL CHECKS PASS                                                                               exit=0

$ node scripts/validate_palette.js "#868b93,#8f4f12" --mode light --pairs all                     # white rabbits, brown rabbits
  [PASS] Lightness band         all 2 inside L 0.43–0.78
  [FAIL] Chroma floor           below floor (reads gray): [["#868b93",0.013]]
  [PASS] CVD separation         worst all-pairs #8f4f12↔#868b93 ΔE 17.2 (deutan) · tritan 19.1
  [PASS] Normal-vision floor    worst all-pairs #8f4f12↔#868b93 ΔE 18.7 (normal)
  [PASS] Contrast vs surface    all 2 >= 3:1
  → FAILED — fix the marked checks                                                                exit=1

$ node scripts/validate_palette.js "#6289c9,#8f4f12" --mode light --pairs all                     # the passing alternative, NOT used
  [PASS] Lightness band         all 2 inside L 0.43–0.78
  [PASS] Chroma floor           all 2 >= 0.1
  [PASS] CVD separation         worst all-pairs #8f4f12↔#6289c9 ΔE 23.5 (deutan) · tritan 24.9
  [PASS] Normal-vision floor    worst all-pairs #8f4f12↔#6289c9 ΔE 25.2 (normal)
  [PASS] Contrast vs surface    all 2 >= 3:1
  → ALL CHECKS PASS                                                                               exit=0
```

The eight distinct colours as one list, adjacent pairs (order: grass, rabbits, hawks, foxes, white rabbits, brown
rabbits, leaf size, root size):

```
$ node scripts/validate_palette.js "#35a067,#8b8cd6,#a21b18,#cf6f19,#868b93,#8f4f12,#a8328f,#3b9bd9" --mode light
  [PASS] Lightness band         all 8 inside L 0.43–0.78
  [FAIL] Chroma floor           below floor (reads gray): [["#868b93",0.013]]
  [PASS] CVD separation         worst adjacent #3b9bd9↔#a8328f ΔE 13.7 (deutan) · tritan 5.7
  [PASS] Normal-vision floor    worst adjacent #868b93↔#cf6f19 ΔE 16.2 (normal)
  [PASS] Contrast vs surface    all 8 >= 3:1
  → FAILED — fix the marked checks                                                                exit=1

$ node scripts/validate_palette.js "#35a067,#8b8cd6,#a21b18,#cf6f19,#6289c9,#8f4f12,#a8328f,#3b9bd9" --mode light   # with the alternative
  … all five PASS …  → ALL CHECKS PASS                                                            exit=0
```

The light tone (brown at 50 % on white is `#c7a789`), as a two-step ramp:

```
$ node scripts/validate_palette.js "#c7a789,#8f4f12" --ordinal
  [PASS] Lightness monotone     steps read light→dark
  [PASS] Adjacent ΔL            all gaps >= 0.06
  [PASS] Light-end contrast     #c7a789 at 2.25:1 vs surface
  [PASS] Single hue             hue spread 7°
  → ALL CHECKS PASS                                                                               exit=0
```

Not validated, and why: all eight with `--pairs all` fails (hawks red beside brown, ΔE 2.9 under deuteranopia); those
two never share a chart, and the skill itself says no eight hues pass all pairs. The duplicated green is one colour
for one organism. Dark mode: none (the plan's ground is white).

## Renders looked at (plan 7.5)

`docs/completion/022-ER8-draft-shots/`, made by `render.mjs` there. Synthetic values; Arial, not Ubuntu (no Ubuntu
font file is on this machine), so glyph widths differ from the page; amber ground standing in for `--er-panel`.

| Sheet | What it shows |
|---|---|
| `r1-bars-big.png`, `r3-bars-big.png` | the 7 charts of 500×400 and 450×360 (flowers by leaf and root size) |
| `r1-bars-small.png`, `r3-bars-small.png` | the 9 charts of 300×250 (grass, the three dam pages, the two hawk pages), at 1.5× |
| `r1-lines.png`, `r3-lines.png` | the 6 line charts at 80 % of the model's time span |
| `r1-edge-empty.png`, `r3-edge-empty.png` | charts as they are before any count: all-zero bars, lines of one sample |
| `r1-edge-over.png`, `r3-edge-over.png` | counts and time past the model's axis maximum |
| `r3-zoom-line.png`, `r3-zoom-bars.png` | `super-model-foxes-open`, `hawk-controllable` at 2.5×; `dam-plants-rabbits`, `hawk-rabbit-brown` at 3× |

**Round 1, seen:** ticks read 0, 2, … 10 and 0, 5, … 30; titles, axis titles and legends in place; the four open-model
lines stay apart where they cross; grey and brown rabbit lines are easy to tell apart; "Sandy" reads as a pale
brown between brown and grey. Faults: (a) some vertical grid lines were darker than others (drawn at fractional
positions); (b) bars heavy at 68 % of their slot; (c) a series of one sample was a 2.5 px dot, hard to find on the
axis; (d) "Rabbits and plants in top of the / field" left one word on the second line; (e) the two-series dam
charts need two legend rows at 300 px, leaving a plot about 115 px tall; (f) in `hawk-rabbit-brown` the legend's
last word ended 8 px from the edge in Arial.

**Changed (round 2, then 3):** (a) grid and axis rules on half pixels; (b) bars 62 %; (c) end dot 3 px; (d) a
two-line title breaks where the lines are most alike ("Rabbits and plants in / bottom of the field"); (e) legend
rows 18 px instead of 20, two rows kept (one row does not fit: about 308 px of 292); (f) the legend row is clamped
inside the chart's width.

**Round 3, seen:** all of the above as intended; no overlap of tick labels, titles or legend in any of the 22
charts; over-range sheets keep lines inside the plot (y grows to the next tick, the time axis to the newest
sample, whose last label is then the last whole tick, not the axis end).

**Still weak, seen and left:** the dam rabbit charts are cramped (two-line title, axis title and two legend rows
in 250 px); single-series legends repeat the axis title; with Ubuntu's wider glyphs the estimates may wrap
differently.

## Commands and results (this worktree, 2026-12-09)

| Command | Result |
|---|---|
| `cd apps/activity && npx vitest run src/sims/evolution-readiness/` | 2 files, 70 tests passed (`charts.test.ts` 40: ER1's 4 + 36; `markup.test.ts` 30, unedited, including "no shell file contains `google.com`, `bootstrapcdn`, `cdnjs`, `fa-`") |
| `cd apps/activity && npx tsc --noEmit` | exit 0 |
| `cd apps/activity && npx vitest run --maxWorkers=3` | 279 files passed; 4191 passed, 23 skipped (ER1: 4155; +36) |
| `npm run -s test:scripts` | exit 0; 324 tests, 322 pass, 0 fail, 2 skipped (as ER1) |
| `node scripts/check-no-notify.mjs` | ok, exit 0 |
| `node scripts/er-chart-options.mjs --check` | identical (19 incarnations), exit 0 |
| `git diff 2176fef -- apps/activity/src/sims/evolution-readiness/shell/charts.test.ts \| grep '^-'` | only the `---` header: no ER1 line removed or changed |
| Mutation checks (each reverted): one series dropped from `MAPPING` | fails ("MAPPING's series are EXPECTED_SERIES" was added because the first run of this check failed only by accident) |
| … `entry.xTitle` forced to `""` | 14 tests fail |
| `grep -rn "concord\.org\|concordqa\.org"` over the new and changed files | no match |

Not run here: `tsc` and `vitest` in `packages/*`, `pedagogy-check`, `pedagogy-surface`, gate C, gate D,
`er-incarnations.test.mjs` on its own (they are part of `test:scripts` where they do not skip). Nothing under
`packages/` changed.

**`node_modules`.** This worktree had none. Other worktrees (`evo`, `l9`, `ox9`, `saved-runs`) each hold a real
root install with `@hazbot/*` linked to their own `packages/`; `evo-er5` and `evo-er6` have none. Nothing was
installed at the root. Instead a git-ignored `node_modules/` was made here whose entries are symlinks to
`/Users/chaddorsey/.hazbot-worktrees/evo/node_modules/*`, with `@hazbot/*` linked to **this** worktree's
`apps/activity` and `packages/*` and its own empty `.vite-temp` and `.vitest-cache`. `npm install --save-exact
@resvg/resvg-js@2.6.2` was run inside `tools/populations-build/` only.

## What remains for the real ER8, after the rebase

1. Fold `charts-tokens.css`'s eleven lines into `tokens.css`; delete the file and the
   `stylesheet("charts-tokens.css")` line in `charts.js`; point the test's `TOKENS_CSS` at `tokens.css` (its
   "exactly eleven" assertion then needs the 13 base names allowed). ER5's `tokens.test.ts` asserts "exactly the 13
   names": it has to allow the appended `--er-series-*`.
2. Decide whether `charts.css` stays linked by `charts.js` or moves into `STYLESHEETS`; delete the `.er-chart`
   rules ER1 left in `shell.css` if ER5 kept them.
3. ER4 adds `window.hazbotGraph` in the marked block; check `ER_GRAPH_SERIES` equals the 11 names in `SERIES`, and
   that `packages/sim-host/src/sims/evolution-readiness/graph.test.ts` passes unedited against `snapshot()`'s shape.
4. The open models' page legend (`#graph-legend` in `markup.js`, upstream's colours) now repeats the chart's own
   legend: ER5 or ER8 drops one or points its colours at the tokens.
5. The grey: accept the validator's FAIL or take `#6289c9`.
6. The decisions listed under the mapping (1 to 6).
7. The browser: `er-shell` and `er-actions` unedited, shots into `docs/completion/022-ER8-shots/`, and a look at
   all 19 with Ubuntu loaded, in the real containers. Things only that can show: container sizes (`LabGrapher`
   reads `clientWidth`/`clientHeight`, falling back to 500×300; bar charts use the model's `width`/`height`), the
   pages' own resize scaling, title wrapping with real glyph widths, the frame rate with the incremental line
   update.
8. Re-run `node scripts/er-chart-options.mjs --check` against the rebased bundle.
9. Tick the plan's box and write `022-ER8.md`; this note is input to it.

## Not verified

- **Anything in a browser.** No page was loaded; no real model drove these charts. The interfaces were exercised
  by the tests with the models' recorded tables and options, not by the models running.
- That `var(--er-series-*)` in an inline `style` paints in the page (standard CSS; resvg cannot resolve `var()`,
  so the renders substitute the values first).
- That the appended stylesheet links load before first paint without a flash.
- Ubuntu's glyph widths against the 0.56 estimate; any text overflow that depends on it.
- Chart sizes inside ER5's restyled panels; the `#graph` containers' real sizes.
- Performance of the line charts over a long run.
- The series counts a running model really samples (read from source, pinned in `EXPECTED_SERIES`; not observed).
- Gates C and D and the `packages/*` suites (not run; nothing they cover was changed).
