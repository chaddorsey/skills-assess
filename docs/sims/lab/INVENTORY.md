# The Lab water model (`lab`): inventory

Written 2026-12-05 for plan 016, unit L0 (`docs/plans/2026-12-05-016-feat-lab-water-model-linked-to-flood-explorer-plan.md`),
from the pinned clones under `upstream/` (git-ignored; `npm run upstream:sync -- <key>`). Measured values (load times,
rectangles, frame rates, model times) are in `docs/completion/016-L0.md`, not here. **This note does not govern**; plan
016 does.

## 1. What it is, and which option the repository uses

The curriculum's "Water Model" (sequence 678, pages A2P5 and A3P2; `docs/sims/lab/CURRICULUM.md`) is three layers in
three public repositories of `concord-consortium`:

| Layer | Repository, pin | What it holds | Lock key |
|---|---|---|---|
| The water model | `agentscript-models` `bf713f1392aaf3da13dbe8cde1f3790b4fc5a84e` (2021-05-06, "Update water table models") | `water/lab-embeddable.html`, `water/js/{water-model,lab-integration,water-controls}.coffee`, `water/state/low-res/{water-table-low,water-table-medium,water-table-high,permeability}.json`, tiles and sprites; submodules `lib/agentscript` (`83691c2`, 2014-10-14), `lib/iframe-phone` (`7680a25`, 2014-08-12, iframe-phone 1.1.1), `lib/shutterbug.js` (`86b0588`, 2014-12-15) | `lab` (a simulation) |
| The interactive definitions | `lab-interactives-site` `d1942de00d4b644fedd573a2dc32f8121764abb3` | `src/interactives/water/water-table.json` (A2P5), `water-permeability.json` (A3P2) | `lab-interactives-site` (a reference, not built) |
| The Lab framework | `lab` `79ef76bbc0f8cae65b8593a7ada969878c580305` (tag `v1.17.5`) | `embeddable.html`; the model type `iframe-model` (`src/lab/models/iframe/`); the controllers whose log events the curriculum's logs hold | `lab-framework` (a reference, not built) |

**Option A (chosen in unit L0; reasons in `docs/completion/016-L0.md`, "Which option"):** the repository builds no part of
the Lab framework. Our shell (`apps/activity/src/sims/lab/shell/`, ours, MIT-compatible, plain JavaScript, no build)
does what Lab's `embeddable.html` did around the water model: it reads the two interactive definitions (carried verbatim
in `docs/sims/lab/inputs/interactives/`, copied into the bundle by `build-sim`; identical bytes to the pinned `lab-interactives-site` files), draws
their four controls, drives the water page over the water page's own iframe-phone channel with the messages Lab's
`iframe-model` used, and logs the student's moves to our LARA host with Lab's event names and payloads. The bundle
(`apps/activity/public/sim/lab/`, `npm run build:sim -- lab`) is a copy of the pinned, patched files the water page loads
plus the shell as `index.html`; nothing is installed or compiled at build time (the `.coffee` files compile in the
browser with the committed CoffeeScript 1.6.1 compiler; `agentscript.js` is committed built).

Provenance of what students ran (read from the clone, no network): the `agentscript-models` branch `production` (which
its `.travis.yml` deploys to `models-resources.concord.org` with `s3_website`) is at `b79560d`, "Update to
bf713f1392aaf3da13dbe8cde1f3790b4fc5a84e", 2021-05-06; between our pin and `origin/production`, `git diff` is empty for
`water/lab-embeddable.html`, `water/js`, `water/css`, `water/img`, `water/state/low-res`, `lib/import-export.coffee`,
`lib/well.coffee`, and the four files the page loads from the submodules (`agentscript.js`, `coffee-script.js`,
`iframe-phone.js`, `shutterbug.js`) have identical sha1s. So the pin is the code the production branch carried; that the
live host still serves that branch was not checked (the live sites are not fetched). Each water interactive definition
has exactly one version in the whole history of `lab-interactives-site` (`git log --all`: `water-table.json` 8fbf8d8,
2021-02-02; `water-permeability.json` 1caabf5 and 75b4b97, both 2020-09-15), so the definitions are the ones the
curriculum's URLs named unless a deployment carried an uncommitted copy. Which Lab framework build served
`lab.concord.org/embeddable.html` and `lab.concord.org/branch/no-fingerprint/embeddable.html` is not established and,
under option A, not needed.

## 2. Licences (on file; the owner said the code may be used for this work, 2026-12-05)

| What | Licence as found | Where it says so |
|---|---|---|
| `agentscript-models` (the water model, its states, tiles, sprites) | **No licence file** at the root or under `water/`; its `package.json` declares `"license": "MIT"` | `upstream/lab/package.json`; no `LICENSE*`/`COPYING*` outside `bower_components` |
| AgentScript engine (`lib/agentscript`) | **GPL-3.0** (Copyright Owen Densmore, RedfishGroup LLC, 2012, 2013); Concord's contributions also BSD-2/MIT/Apache-2.0 | `lib/agentscript/LICENSE`, `README.md` "License" |
| CoffeeScript 1.6.1 compiler (`lib/agentscript/coffee-script.js`) | MIT | file header |
| iframe-phone 1.1.1 (`lib/iframe-phone`) | MIT, Concord Consortium 2014 | `lib/iframe-phone/LICENSE` |
| shutterbug.js (`lib/shutterbug.js/dist`) | no licence file in the submodule; the bundle embeds third-party code under MIT-style headers | `dist/shutterbug.js` header |
| jQuery 1.11.1, jQuery UI 1.10.3 and its theme (from `air-pollution/bower_components`, used by patch 0001) | MIT | `MIT-LICENSE.txt` in each |
| `lab-interactives-site` (the two definitions we carry) | MIT, Concord Consortium 2012 | `license.md` |
| `lab` (Lab framework; read, not built) | MIT, Concord Consortium 2018 | `LICENSE` |

Nothing is deployed or published (plan 016 standing rules). The bundle copies AgentScript's `LICENSE` beside
`agentscript.js` and iframe-phone's beside its `dist/`.

## 3. Controls (Lab's components, as the shell draws them)

Each is a `<div class="component">` with the component's id, inside the shell's document (the simulation frame): the
same ids Lab gave them and the logs hold (B4 section 2). Anchors for unit L1 are these elements.

| Component id | Kind | a2p5 | a3p2 | What it does | Logged as |
|---|---|---|---|---|---|
| `templatePulldown` | pulldown, label "Starting Water Level" on top; options Low, Medium, High = `state/low-res/water-table-{low,medium,high}.json`; initial Low | yes | no | sets the template, then the model reloads (the definition's onLoad: `onPropertyChange('template', reloadModel)`) | `ReloadedModel`, then `PulldownChanged` |
| `rainSlider` | slider "Rain amount", 0 to 1 in 50 steps (0.02), sun at the left end, umbrella at the right; initial 0.5 | yes | yes | sets `rainProbability` while dragging | `SliderChanged` at the end of a drag |
| `playback` | Reset (step-back icon) and Start/Pause (play/pause icon); `controlButtons: "play_reset"` | yes | yes | Start/Pause: `play`/`stop` to the model. Reset: a new model frame with the current template and rain | `StartedModel`, `StoppedModel` (on the model's answer); `ReloadedModel` (Reset) |
| `followRainButton` | button "Follow water droplet" / "Stop following"; width 11em (a2p5), 14em (a3p2); **disabled until the model runs and while it is stopped** | yes | yes | `addRainSpotlight` / `removeSpotlight`: darkens the view except a circle around one drop | `ButtonClicked` with the label shown when pressed |

Layout (the definitions' `layout.bottom`): a2p5 two rows, `[templatePulldown, rainSlider, playback]` then
`[followRainButton]`; a3p2 one row, `[rainSlider, playback, followRainButton]`. The model view is 2.8 wide to 1 high
(`viewOptions.aspectRatio`); the interactive is 1.6 to 1 (`aspectRatio`).

The water page's own controls (draw layers, wells, add/remove water) are all hidden by `controls: {wells, water, draw,
remove: false}`; no student could use them.

## 4. Messages

**Shell to our LARA host** (iframe-phone, the shell is the `IFrameEndpoint`): `hello`; `log {action, data}` for each
event below. Our host answers each hello with `initInteractive` (`interactiveName` "Water Model").

| Event | `data` | When |
|---|---|---|
| `StartedModel` | `{rainProbability}` (a3p2); `{rainProbability, template}` (a2p5) | the model answered `play.iframe-model` |
| `StoppedModel` | same | the model answered `stop.iframe-model` |
| `ReloadedModel` | same, the values the new model will get | Reset, or a template change; before the new frame loads; a running model's stop is not logged (Lab's iframe container drops the old frame's phone) |
| `SliderChanged` | `{id: "rainSlider", property: "rainProbability", startVal, minVal, maxVal, endVal, time}` (seconds) | end of a drag (pointer up, or key up) |
| `PulldownChanged` | `{id: "templatePulldown", selected: "Low"/"Medium"/"High", label: "Starting Water Level", property: "template", value}` | after the reload it causes |
| `ButtonClicked` | `{id: "followRainButton", label}` | each press of the enabled button |

Not produced (Lab produced them; the logs hold them): `ReloadedInteractive` (the Activity Player reloading the whole
embed), `FullScreenStarted`, About and Credits dialog events (fewer than 5 students each, B4 section 2).

**Shell to the water page** (iframe-phone, the shell is the `ParentEndpoint`; lab `src/lab/models/iframe/modeler.js`,
water `js/lab-integration.coffee`): after each load `set {name, value}` for `template`, `rainProbability`,
`evapProbability`, `controls`, then `removeSpotlight`; `play`, `stop`; `set rainProbability` while the slider moves;
`addRainSpotlight`, `removeSpotlight`.

**Water page to the shell:** `hello`; `registerScriptingAPIFunc` (`play`, `stop`, `step`, `addRainSpotlight`,
`removeSpotlight`); `outputs {month, year}` once; `tick {outputs: {month, year}}` after every model step;
`play.iframe-model`, `stop.iframe-model`; `log` only from the hidden drawing and well tools.

## 5. States and model time

- Templates (`water/state/low-res/`): a 400 by 130 patch world (x -200 to 199, y -65 to 64), patch size 2 (canvas 800 by
  260). Water-table templates: sandy ground (`rock1`) under a grass top layer (`soil`, green with `#greenSoil=true`),
  banks at y -17 (left) and -18 (right), a river valley between about x -60 and x 80 with its bed near y -55. Water
  agents at load: Low 4,840 (top of the water about y -53 to -56: the river nearly empty), Medium 9,975, High 16,075
  (top about y -23 to -30: the river full to about y -25, 7 to 8 patches below the banks). Permeability template: no
  water at load; a flat surface at y -6 from x -167 to 153, `soil` (the green farm) from x -167 to 3 and `rock4` (the
  black pavement, impermeable: resistance Infinity) from x 4 to 153, sand below, slopes down at both ends.
- Model time: `anim.ticks`; 732 ticks a model year, 61 a month (`ticksPerYear`, `ticksPerMonth`). Rain falls, 5 drops a
  tick at random x on the top row, while `ticks mod 732 < rainProbability x 732` (so at rain 0.5, for the first half of
  every model year). Evaporation is off (`evapProbability: 0`). The animator steps at most 30 times a second, driven by
  `requestAnimationFrame` (`setRate 30, false`), drawing on 2D canvas layers.
- No end: `WaterModel.step` has no stop condition; the model runs until stopped.

## 6. What our page can read without a patch

The shell and the water page are same-origin documents under `/sim/lab/`, so the host can reach the water page's globals
through `iframe.contentWindow` twice. The water page sets `window.APP` (the `WaterModel`; also `ABM.model`) itself
(`lab-embeddable.html`). From it, with no patch: model time (`APP.anim.ticks`); the current template (`APP.template`)
and rain (`APP.rainProbability`); every water agent's position (`APP.rain`, x and y); every patch's type
(`APP.patches`, so the ground surface per column); the followed droplet (`APP.spotlightAgent`). The water table is not
a variable of the model: it is derived from those (the method is in `apps/activity/e2e/lab-measure.spec.ts`,
`READ_STATE`). The shell also receives model month and year on every tick over the channel (`tick`).
