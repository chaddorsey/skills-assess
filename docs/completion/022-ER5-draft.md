# 022-ER5 (DRAFT): chrome — frame, buttons, controls, icons

Plan 022 (`docs/plans/2026-12-09-022-feat-evolution-readiness-sims-plan.md`, which governs), unit ER5, **drafted
ahead of schedule**. Branch `er5-chrome`, worktree `/Users/chaddorsey/.hazbot-worktrees/evo-er5`, cut at ER1's commit
`2176fef`. Written 2026-12-09 by Claude Fable 5.2. **No browser was run, not once, not through the queue.** The plan's
ER5 box is NOT ticked: this is not a finished unit. ER2, ER3 and ER4 were still being built in another worktree; this
branch is to be rebased onto their result by the orchestrator, who then does the browser run.

**The real pages were not seen.** Everything below about how the pages look is reasoned from the CSS, checked for
structure in jsdom against the real library, and looked at only as hand-placed mock-ups (section "Pictures"). Section
"What remains" lists what the browser must show before ER5 is done.

## One Done-when bullet FAILS, honestly, and needs the plan's owner

`shell/tokens.test.ts` asserts what the plan's ER5 bullet says. One assertion fails:

| Pair | Plan's bar | Computed (WCAG 2 relative luminance, in the test) | Result |
|---|---|---|---|
| `--er-label` `#6d4d00` on `--er-button` `#ffecc0` | ≥ 4.5 | 6.64 | passes |
| `--er-white` `#ffffff` on `--er-button-on` `#d49600` | ≥ 3 | **2.57** | **fails** |

Section 7.2 fixes both values ("exactly these names", with values) and ER5's bullet fixes the bar; the two cannot both
hold. Nothing was loosened: the token values are the plan's, the test asserts ≥ 3 and is committed failing (1 failed
test in the suite, this one). This is a correction for section 13, not something this unit may decide. Measured
alternatives, for whoever corrects it: `--er-label` on `--er-button-on` is 3.01; white on `#b88200` would be about 3.4.
Until then the pressed/on state is drawn as section 7.2 says (white on `--er-button-on`).

Two related measurements, both acted on in the CSS and both reversible in one line:
- Section 7.2 says "a 30 px header with a white title". White on `--er-header` `#ebb93e` is **1.82**. The title is
  drawn in `--er-label` instead (4.26 on `--er-header`). `shell.css`, `.er-title`.
- `--er-icon` `#ebb93e` on `--er-button` is **1.56**, too faint for a glyph. Glyphs are drawn in the button's text
  colour (`--er-label`, 6.64; white when on). `--er-icon` is used for the hover edge of a button only.

## What was built

| File | What |
|---|---|
| `apps/activity/src/sims/evolution-readiness/shell/tokens.css` | New. The 13 tokens of section 7.2, those names and values, nothing else |
| `shell/shell.css` | Rewritten. The whole look, with `var(--er-…)` only; no colour literal except as the fallback of four `var(--er-series-…, …)` (the open models' legend words; upstream's page colours until ER8 defines the series tokens). Shades by `opacity`/`stroke-opacity`/`color-mix()` of tokens |
| `shell/markup.js` | Changed (exactly what: next section) |
| `shell/shell.js` | Changed (exactly what: next section) |
| `shell/tokens.test.ts` | New. 8 tests: 13 names/values; the two contrast ratios; the WCAG function itself; no colour literal in `shell.css` (hex, `rgb(`/`hsl(`/… functions, 53 colour names; checked on declaration values after removing `var(--er-…, fallback)` fallbacks) and a self-test of that check; only the 13 tokens are read (or `--er-series-*` with a fallback); every `url()` is one of the 12 icons and all 12 are used |
| `shell/chrome.test.ts` | New (jsdom), 78 tests: `TOOLBARS` per page (testid, non-empty word ≤ 8 letters, play/pause first, reset last, remove after its add); the frame around each page's body (and that the body inside is upstream's, unchanged); `shell.js` on a library-shaped toolbar for each of the 24 pages; `fitFrame` |
| `assets/evolution-readiness/icons/*.svg` | New. The 12 icons of 7.3 D, hand-written: `play pause reset info carry remove` (viewBox `0 0 44 28`, the button's icon box) and `close arrow-up arrow-down arrow-left arrow-right carry-cursor` (`0 0 24 24`). One colour (`#6d4d00`); `carry-cursor` also has a white outline so it shows on dark soil |
| `scripts/build-sim.mjs` | `ER_SHELL` loses `upstreamCss` (old value in a comment there) and gains `icons: {fromRepo: 'assets/evolution-readiness/icons', to: 'icons'}`; `installErShell` copies that folder's `*.svg` to `icons/` and throws when there is none. The `upstreamCss` branch of the function is left in place (unused), to keep the diff small for ER6 and ER7, which edit the same function |
| `scripts/er-sheets.mjs` | New. The sheet maker of 7.5: each drawing on its background (`--bg #rrggbb` or a PNG, cropped to the tile) at shown size and at 4×, name under it, plus `<sheet>.json` with every cell's rectangles. PNG and SVG inputs. Rasterised by `@resvg/resvg-js` with `loadSystemFonts: false`; it refuses an SVG holding `<text>`; names are drawn as rectangles from a built-in 5×7 dot font. Exports `composeSheet`, `dotText`, `drawingSize`, `rasterise`, `writeSheet`, `parseArgs`, `loadResvg` |
| `scripts/er-sheets.test.mjs` | New, 8 tests (composition without a rasteriser; pixels of a rendered sheet; two runs byte-identical; a PNG background). The three rendering tests skip, saying so, without resvg |
| `scripts/er-chrome.test.mjs` | New, 20 tests: the 12 icons (below); `ER_SHELL`; `installErShell` into a temporary folder gives `icons/<12>`, `tokens.css`, no `css/`; `TOOLBARS` against the clone's models (skips without a clone) |
| `scripts/index.js` | Two imports appended (the two new test files) |
| `tools/populations-build/package.json`, `package-lock.json` | `@resvg/resvg-js` 2.6.2, by `npm install --save-exact @resvg/resvg-js@2.6.2` in that folder. Both files are byte-identical to branch `er6-organisms`'s at `/Users/chaddorsey/.hazbot-worktrees/evo-er6` (`diff` empty). The root lockfile is unchanged |
| `docs/completion/022-ER5-draft-shots/` | The pictures of section "Pictures" and `mock.mjs`, the script that made the mock-ups |

**"No URL" in an icon, made precise** (`scripts/er-chrome.test.mjs`, header). A standalone SVG must declare the SVG
namespace, and a namespace *name* is spelled like an address though nothing fetches it. So
`xmlns="http://www.w3.org/2000/svg"` is allowed exactly once, on the root, with exactly that value. With that one
attribute removed the file may contain none of: `://`, `url(`, `href`, `src=`, `data:`, `@import`, `xmlns:`,
`<!DOCTYPE`, `<!ENTITY`, `<?xml-stylesheet`, `<script`, `<style`, `<use`, `<foreignObject`, `<a `, `<iframe`. Also
checked: well-formed (a small tag-stack parser), root `svg`, `viewBox` of four finite numbers, no `<image`, only shape
elements, only the glyph colour, no opacity, and (with resvg) between 5 % and 70 % of the box is ink.

## Exactly what changed in `markup.js` and `shell.js`

**`markup.js`** — `PAGES` (the 24 entries: ids, labels, scripts, `style`, `body`) is **untouched**; no id, no
`data-testid`, no order of a page's own elements changed. `markup.test.ts` passes unedited.
1. Header comment: a paragraph for ER5 replaces the two lines about `css/upstream.css`.
2. `STYLESHEETS`: was `["css/upstream.css", "shell.css"]`; now `[FONT, "tokens.css", "shell.css"]`, `FONT` =
   `https://fonts.googleapis.com/css?family=Ubuntu:400,500,700&display=swap` (the same URL Connected Bio's page
   uses, so the network guard's font cache serves it).
3. New `TOOLBARS` (with helpers `adds`, `bar`) and `toolbar(id)` → `[{testid, label}]`, exported on `ErMarkup`.
4. New `frame(page)`; `render()` now returns `body: frame(page)` and a `head` **without** the page's `<style>`.
   `frame` gives `div.er-frame[data-er-model=<id>] > div.er-header > span.er-title(<label>)` and
   `div.er-stage > <the page's body>`, where everything after `<div id="environment"></div>` is wrapped in one
   `div.er-side` (none when nothing follows: 5 pages). It is done on the string, so `PAGES[i].body` stays as ER1
   wrote it; `chrome.test.ts` checks that removing the wrappers gives back upstream's body exactly.
5. The unknown-model page is as it was.
- The pages' `style` strings stay in `PAGES` as a record and are **no longer written**. They placed charts, toolbars
  and counters with absolute pixels per page (and upstream's colours `blue`, `#cccccc`, `black`). Three things they
  did that still matter are kept in `shell.css`: `mountain-sunlight-variation`'s chart starts hidden; the rain
  dialog's `.hidden` fade; the level bar's geometry.
- **The header shows the page's `label` as it is** ("1.1 Flowerpots with one plant (sunlight)", and for the three
  pages upstream's index omits, the id or "Dam model (plants)"). Wording is the parallel session's; to change or drop
  the title, edit `frame()` or hide `.er-title`.

**`shell.js`**
1. Header comment rewritten for the two points below.
2. `tagToolbar`: ER1 tagged play, pause and reset. Now every `.toolbar > .button` gets `data-testid` (if it has
   none) and one `span.er-label` with its word from `ErMarkup.toolbar(model)`: kinds are read from what the library
   put in the button (`div.play|pause|reset|info-tool|carry-tool`; an `<img>` is add button n; class `no-button` is
   the remove button of add button n). Testids: `play`, `pause`, `reset`, `info`, `carry`, `add-<n>`, `remove-<n>`
   — `add-<n>` is the name ER2's `log.js` already gives the n-th add button. No `role` is added (ER2's log treats
   `[role="button"][data-testid]` as a control and would start logging toolbar presses as `ControlChanged`).
3. `sizeContentsToWindow` (upstream's `includes/resize.jade`, reproduced by ER1 for 11 pages) is **removed** and
   replaced by `fitFrame` for all pages (next section), with `queueFit`, `watchSize`. The `MutationObserver` that
   tags the toolbar also queues a fit.
4. `writeBody` calls `watchSize()` instead of the `page.resize` branch. `ErShell` gains `fit`.
Not touched: reading `?model=`/`?seed=`, the head and body writes, `watchFullscreen`.

## The layout decision (section 13: upstream's resize clipped six pages at 1280×800)

**One frame, laid out by CSS, scaled down to fit and never up.**
- Every page is the same frame: a 30 px header; under it the simulation panel on the left (the field; a 22 px
  speed strip on the 7 pages with a speed slider; the toolbar as a band under the field) and one side panel on the
  right holding whatever that page has (counters, keypad, hunger meter, radio groups, level bar, charts). Both
  panels are white-bordered, radius 7, on the amber ground. No element is placed by absolute page pixels any more.
- `fitFrame` (`shell.js`): `scale = min(1, window width / frame width, window height / frame height)`, floored to
  4 decimals, applied as `transform: translateX(<centring>px) scale(<s>)` with origin `0 0`; re-run on load, resize,
  font load, any change of the frame's size (`ResizeObserver`) and any DOM change. The body does not scroll. The
  library computes pointer positions from the field's bounding rectangle (`vendor.js`, `rect.width / env.width`),
  so a scaled frame keeps clicks, the carry tool and the speed slider right (read, not run in a browser).
- **Why it cannot clip:** the frame's size is its real layout size (`offsetWidth/Height`), with nothing positioned
  outside it. Upstream measured `#environment + #meta` and so missed the absolutely placed charts; it also enlarged
  small pages past the window.
- **Sizes at 1280×800, computed by hand from the CSS (not measured in a browser):** 21 pages fit at scale 1 (frames
  up to about 1146 wide and 700 tall). Three are taller than 800 and are scaled: `field-water-one-plant-variation` (field
  700×740: frame about 1246×874, scale about 0.915), `field-three-plants-breed-true` and
  `field-one-plant-variation` (field 600×700: about 1146×834, scale about 0.96). A 740 px field plus a header and a
  toolbar band cannot fit 800 px at scale 1 in any arrangement.
- The toolbar is one wrapping row of 52×50 buttons. The two open models have up to 11 buttons on a 500 px field;
  there the toolbar is a two-row grid, each Remove button under its add button (`:has(> .no-button)`).
- Rejected: keeping the toolbar as a column beside the field (plan 7.2 says a band under it; it would save 58 px of
  height and cost 58 px of width, and `field-water` would still need scaling); putting the speed slider in the header
  (it would run into long titles on 450 px fields) or in the toolbar band (no room beside 6 buttons at 450 px);
  scaling up to fill the window (blurs the canvas, and the Hazbot frame's size is ER2's to decide).

## Parts styled (7.3 D), and where

Frame, header, panels · toolbar band and buttons (up, hover, pressed/on, disabled; add buttons' pictures fixed at
44×28 with `object-fit: contain`, whatever the file's size; remove = the picture faded under the `remove` glyph) ·
field cursors (copy, zoom-in, `carry-cursor.svg`) · speed slider and hunger meter (the library's PPSlider; its inline
widths and knob positions are kept working) · arrow keypad (a 3×3 grid; the glyphs are the four arrow icon files as
masks, ER1's inline arrows hidden) · radio groups · rain picker dialog · level bars · counters (time, year, money,
rabbits caught) · text buttons (Build Dam, Remove the Dam, Make graph, Show Graph, Ok) · message box and its Ok ·
info popup (its close mark is `close.svg`; the library's icon-font element inside it is hidden) · loading screen ·
error box · chart text and lines (tokens; ER8 owns the rest) · the full-screen button of `dam-plants`, drawn with
CSS gradients (upstream's page named two image files; 7.3 D has no icon for it, and after ER7 no upstream image is in
the bundle).

## Commands and results (all in `/Users/chaddorsey/.hazbot-worktrees/evo-er5`)

| Command | Result |
|---|---|
| `cd apps/activity && npx tsc --noEmit` | exit 0 |
| `cd apps/activity && npx vitest run src/sims/evolution-readiness/` | 4 files, 120 tests: **119 passed, 1 failed** (the contrast bar above). `markup.test.ts` 30/30 and `charts.test.ts` 4/4, both UNEDITED (`git diff 2176fef -- …/markup.test.ts …/charts.test.ts` empty) |
| `cd apps/activity && npx vitest run --maxWorkers=3` | 281 files (280 passed, 1 failed), 4264 tests: 4240 passed, **1 failed** (the same), 23 skipped. ER1: 279 files, 4155 passed, 23 skipped |
| `npm run -s test:scripts` | 352 tests, 344 pass, 0 fail, **8 skipped** (ER1: 324/322/2) |
| `node scripts/check-no-notify.mjs` | ok, exit 0 |
| `node --test scripts/er-chrome.test.mjs` | 20 tests, 19 pass, 1 skipped (no clone) |
| `node --test scripts/er-sheets.test.mjs` | 8 pass, 0 skipped |
| `grep -rIl "concord\.org\|concordqa\.org"` over the new and changed files | no match |

**Skipped here because this worktree has no `upstream/` clone and no bundle** (they will run after the rebase):
`er-chrome` "TOOLBARS names, for each incarnation, the buttons its model's Interactive builds"; `er-incarnations` (3
tests); `er-retained` (2 tests, gate D's model comparison); flood's f6 and f7 as always. **Not run at all:**
`npm run build:sim -- evolution-readiness` (no clone), so "the bundle has no `css/upstream.css`" is shown only by the
`installErShell` test into a temporary folder; gate A's `tsc`/`vitest` in `packages/*`, gate C, the pedagogy checks
(nothing they cover was touched); `adapter.test.ts` and `log.test.ts` (ER2's, not on this branch).

**`node_modules`.** This worktree had none. Nothing was installed at the root. `/Users/chaddorsey/.hazbot-worktrees/evo`
has a real install; `evo-er6` has none at the root. For the gates I copied `evo`'s `node_modules` and
`apps/activity/node_modules` here with `cp -Rc` (APFS clones; both git-ignored; the workspace links inside are
relative, so they resolve to this worktree's packages). Root `package-lock.json` is unchanged.

**Honing in Node with the real library (not committed, a scratch script).** A copy of `evo`'s built bundle
(`js/vendor.js`, the 44 compiled files; read only) with this branch's shell and icons laid over it, served by a local
Node http server and loaded with `JSDOM.fromURL` (scripts and resources on, a stub 2D canvas, images that load at
once), for all 24 ids: every page boots (`model.env`, one canvas), no script error, no request missed, and the
toolbar the **real** library builds carries exactly `TOOLBARS`' testids and words, in order; Play advances `date` on
the 20 pages where it can (the other four are ER1's known ones). Repeated with `evo`'s in-progress ER2 `index.html`
and `log.js` (as they stood at about 15:00 on 2026-12-09): 24 of 24, no error. `TOOLBARS` was also compared with the
clone's 23 model files by the committed test's own function, pointed at `evo`'s clone: equal for 24.

## Pictures: every one looked at, and what changed after

- **The 24 "before" shots** (`docs/completion/022-ER1-shots/`), read as four 2×3 montages. Taken from them: the
  toolbar is a grey column of unlabelled glossy buttons; six pages are cut off at the right or bottom; counters are
  bare serif text, one in a black box; the rain dialog has a blue 5 px border; level bars are pure blue on grey; the
  open models' Remove buttons stand beside their add buttons (kept as pairs here); the keypad sits beside the field
  with the graph under it.
- **`sheet-icons-1.png`** (the 12 icons on `--er-button`, shown size and 4×). Seen: `reset`'s arrowhead was
  detached from the arc and read as a flag; `carry` read as a seedling in a dish. Changed: the arrowhead re-placed
  at the arc's start along its tangent; a thumb added to the hand.
- **`sheet-icons-2.png`**. Seen: `reset` reads as a restart arrow; `carry` as a hand under a sprout; the others
  clear at shown size. No further change.
- **`mock-1-1.png`, `mock-1-3.png`** (mock-ups, round 1: `hawk-rabbit-evolution` with the info popup;
  `dam-plants-rabbits`). Seen: buttons (`--er-button`) nearly vanished on a `--er-panel-light` band; the Build Dam
  button looked the same as the static counter cards. Changed: the toolbar band and speed strip are `--er-header`;
  a button's bottom edge is `--er-button-on`; static cards (counters, radio groups, level bar, charts) are white
  with a 1 px `--er-panel` border, so only things to press are amber.
- **`mock-2-1`, `-2`, `-4`, `-5`** (round 2, read as one montage: also `rabbit-controllable` with the message box,
  `field-water-one-plant-variation` at its fit scale, `super-model-foxes-open` with the rain dialog drawn over it
  to look at it). Seen: buttons now stand out; the scaled page fits; on the open model the 11 buttons wrapped so
  that Foxes' Remove fell alone onto a second row. Changed: the two-row grid with each Remove under its add; and
  the two panels now stretch to one height.
- **`mock-3-5.png`, `mock-3-2.png`** (round 3). Seen: the paired toolbar reads clearly; equal-height panels are
  tidy. No further change.

**The mock-ups are not the pages.** `mock.mjs` places boxes by hand following `shell.css`; the field and charts are
blank, the organism pictures are blobs, and all words are in the dot font (resvg has no fonts), so letter shapes and
widths are not Ubuntu's. They show the tokens together, the icons on the buttons at shown size, and proportions at
1280×800. They cannot show a CSS mistake.

## What remains for the real ER5, after the rebase

1. **The browser.** `build:sim`, then `er-shell` UNEDITED with `HAZBOT_ER_SHOTS=docs/completion/022-ER5-shots`; read
   all 24 and write the per-incarnation list (7.5). Nothing here stands in for that.
2. **Check first, in one live page**, the CSS this draft could only reason about: (a) the pane's `width:
   min-content` column (field, speed strip, toolbar band as wide as the field); (b) the two-row toolbar grid on the
   two open models (auto-placement in column flow with fixed rows) and that it survives play ↔ pause; (c)
   `mask-image` glyphs on buttons, keypad, remove sign and the popup's close; (d) the speed slider's knob and drag
   inside the restyled, 150 px-wide PPSlider, and the hunger meter's knob; (e) message box and info popup positions
   (the library's inline `left`/`top` now measure from `#environment`); (f) the rain dialog over the field and its
   fade; (g) `fitFrame` at 1280×800 on the three tall pages, and at the Hazbot frame's size; (h) the 8-letter words
   under 52 px buttons in Ubuntu 500 at 11 px; (i) the full-screen button; (j) the loading screen.
3. **The failing contrast test**: a plan correction (section 13), then either a token value or the bar changes.
4. **The header title**: white (plan) or `--er-label` (here); and whether the header shows upstream's label at all.
5. `adapter.test.ts` and `log.test.ts` UNEDITED (ER2's files; not on this branch).
6. `sheet-<group>.png` under `022-ER5-shots/` if the icons change again; tick the box; the unit's own note.

## Conflicts to expect when rebasing onto ER2–ER4

- `shell/shell.js`: ER2 had not edited it when last read; if ER2/ER3 add to `writeBody`, the `ErShell` object or
  the toolbar tagging, those lines conflict (this branch rewrites `tagToolbar`, removes `sizeContentsToWindow`,
  changes `writeBody`'s tail and the `ErShell` line). Keep both: their additions, this branch's `watchSize()`.
- `shell/markup.js`: only if they edit near `STYLESHEETS`/`LIBRARY` (adjacent lines: adding a script to `LIBRARY`
  will conflict textually with the `STYLESHEETS` change) or `render()`. `PAGES` cannot conflict (untouched here).
- `shell/index.html`: no conflict (unchanged here; ER2 added `log.js`).
- **Semantic, not textual:** if ER2 or ER4 also give toolbar buttons a `data-testid` (for example `add-rabbits`),
  whoever runs first wins, because `tagToolbar` does not overwrite one. One owner must be chosen; `TOOLBARS` in
  `markup.js` is the place, and ER2's `er-boots` "each anchor resolves to exactly one element" will show a clash.
- `scripts/build-sim.mjs`: `ER_SHELL` and `installErShell` are also edited by the ER6 and ER7 drafts (sprites,
  no upstream images). Small, adjacent, by hand.
- `scripts/index.js`: appended lines; the ER6 draft appends too.
- `tools/populations-build/package*.json`: identical to the ER6 draft's; no conflict.
- `shell/charts.js`, every existing test: untouched here.
- `shell.css` is wholly this branch's; ER8 later moves the `.er-chart` rules to `charts.css`.

## Not verified

- Any rendering in a browser: layout, fonts, masks, cursors, `:has()`, `color-mix()`, `accent-color`, the fit.
- That Google Fonts' Ubuntu is in the guard's font cache (same URL as Connected Bio's page; on a miss the guard
  waits up to 5 s and the page falls back to a system font, which is not a violation).
- The sizes and scales in "The layout decision" (hand arithmetic from the CSS).
- `build:sim` with the icons, and the bundle's file list (no clone here).
- The pages inside the Hazbot frame (its size; ER2), full screen, touch input.
- That the words under the add buttons are the right words. They are chrome, chosen here: `Seeds` (the three seed
  packs of a page share it; the picture tells them apart, as upstream's did), `Seeds X/Y/Z`, `Grass A/B/C`, `Grass`,
  `Rabbits`, `White`/`Brown` (`hawk-rabbit-snow`), `Hawks`, `Foxes`, `Remove`, `Info`, `Carry`, `Play`, `Pause`,
  `Reset`. The parallel session may want others.
- One read outside the worktrees: a `grep` for the font URL in `/Users/chaddorsey/Dropbox/dev/hazbot/upstream/
  connected-bio-spaces/src` (read only; nothing written, nothing copied but the URL).
