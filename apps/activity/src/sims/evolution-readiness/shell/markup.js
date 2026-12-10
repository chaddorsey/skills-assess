// Plan 022 (K5), unit ER1: the markup of each Evolution Readiness incarnation, for our shell.
//
// A classic script (not a module): shell.js writes the page with document.write while the
// document is still parsing, so each model's `window.onload` fires as it did on upstream's page.
// It defines `window.ErMarkup` and nothing else.
//
// Where it comes from. Each entry is upstream's page `interactives/<id>.jade` at the pin
// (867018e52db0fbb886c4e8dc91b96006390d94c6) as Jade 1.11.0 renders it (not pretty): `style`
// is the page's own <style> block(s), `body` its <body>, `resize` says whether the page
// included `includes/resize.jade` (shell.js reproduces that script), `scripts` the page's own
// scripts in order. `apps/activity/src/sims/evolution-readiness/incarnations.json` is the
// manifest; `shell/markup.test.ts` holds this file to it (ids, order, labels, scripts, and every
// id of `domIds` exactly once in `body`). The shared includes are not copied: they loaded
// Google's chart loader, an icon font and d3 from other hosts; `charts.js` stands in for the
// charts (K7) and the shell loads no icon font.
//
// Changed from upstream's pages, on purpose (docs/completion/022-ER1.md):
//  - the four arrow buttons of `rabbit-controllable` and `rabbit-controllable-multi` showed
//    icon-font glyphs; they hold an inline SVG arrow and an aria-label instead;
//  - every control written here carries `data-testid` (its id; the rain dialog's Ok button
//    `rain-ok`; the full-screen button `fullscreen-button`, also given role and label);
//  - `dam-plants`'s style named two upstream pictures for the full-screen button. Since ER5 no
//    page's `style` is written (the look is shell.css, which draws that button with gradients),
//    and since ER6 the bundle holds no upstream picture; the two declarations were removed at
//    ER10's bundle check (every image string in the bundle names a sprite of ours).
//
// 2026-12-10 (the owner's instruction, docs/completion/022-FOLLOWUP.md): the two open-model pages'
// `#graph-legend` is kept as an element (upstream's page has it; `domIds` in incarnations.json names
// it) but is empty and `hidden`: its row of coloured words named the series a second time, above
// the legend every chart draws since ER8.
//
// Unit ER5 (the chrome; docs/completion/022-ER5-draft.md). Nothing in PAGES changed. What did:
//  - STYLESHEETS (was ["css/upstream.css", "shell.css"]): upstream's stylesheet is gone from the
//    bundle; the look is tokens.css and shell.css, the type Ubuntu from Google Fonts (plan 7.2).
//  - render() no longer writes a page's own `style` into the head. Those blocks placed each
//    page's parts with absolute pixel positions and upstream's colours; shell.css lays every
//    page out instead. `style` stays in PAGES as the record of what upstream's page said.
//  - render() wraps a known page's body in the frame: div.er-frame[data-er-model] > div.er-header
//    (the label as the title) + div.er-stage > the page's body, in which everything after
//    `#environment` is wrapped in div.er-side (the right-hand panel). No id, no data-testid and
//    no order of the page's own elements changes. The unknown-model page is as it was.
//  - TOOLBARS: for each page, the library's toolbar buttons in the order the library builds
//    them, each with its `data-testid` and the word shown under its icon. The library makes
//    these buttons (vendor.js, never patched), so shell.js puts the testid and the word on them
//    when they appear; this table is where both are written down and tested.
(function (root) {
  "use strict";

  var FONT = "https://fonts.googleapis.com/css?family=Ubuntu:400,500,700&display=swap";
  var STYLESHEETS = [FONT, "tokens.css", "shell.css"];
  // The library first (it defines jQuery, require, PIXI, iframePhone and LabGrapher), then
  // our charts, which take over `google` and `LabGrapher` before any model runs.
  var LIBRARY = ["js/vendor.js", "charts.js"];

  var PAGES = [
    {
      id: "five-sunlight-one-plant",
      label: "1.1 Flowerpots with one plant (sunlight)",
      scripts: ["species/varied-plants.js","environments/sunlight-flowerboxes.js","models/five-sunlight-one-plant.js"],
      resize: false,
      style: "",
      body: "<div id=\"environment\"></div>"
    },
    {
      id: "five-sunlight-three-plants",
      label: "1.2 Flowerpots with three plants (sunlight)",
      scripts: ["species/varied-plants.js","environments/sunlight-flowerboxes.js","models/five-sunlight-three-plants.js"],
      resize: false,
      style: "",
      body: "<div id=\"environment\"></div>"
    },
    {
      id: "five-sunlight-three-plants-graph",
      label: "1.3 Flowerpots with graph (sunlight)",
      scripts: ["species/varied-plants.js","environments/sunlight-flowerboxes.js","models/five-sunlight-three-plants-graph.js"],
      resize: false,
      style: "",
      body: "<div id=\"environment\"></div><button id=\"make-graph\" data-testid=\"make-graph\" style=\"position: absolute\">Make graph</button><div id=\"chart\"></div>"
    },
    {
      id: "five-water-three-plants",
      label: "1.4 Flowerpots with three plants (water)",
      scripts: ["species/varied-plants.js","environments/water-flowerboxes.js","models/five-water-three-plants.js"],
      resize: true,
      style: [
        "body {",
        "  margin: 0;",
        "}",
        "",
        "#wrapper {",
        "  display: flex;",
        "}",
        "",
        ".toolbar {",
        "  position: absolute;",
        "  left: 530px;",
        "}",
        "",
        "#chart {",
        "  position: absolute;",
        "  left: 598px;",
        "}"
      ].join("\n"),
      body: "<div id=\"wrapper\"><div id=\"environment\"></div><div id=\"chart\"></div></div>"
    },
    {
      id: "field-three-plants-breed-true",
      label: "2.1 Field, three plants, breed true",
      scripts: ["species/varied-plants.js","environments/sunlight-field.js","models/field-three-plants-breed-true.js"],
      resize: false,
      style: "",
      body: "<div id=\"environment\"></div><div id=\"chart\"></div>"
    },
    {
      id: "three-sunlight",
      label: "2.2 Three flowerpots",
      scripts: ["species/varied-plants.js","environments/sunlight-3-flowerboxes.js","models/three-sunlight.js"],
      resize: false,
      style: "",
      body: "<div id=\"environment\"></div>"
    },
    {
      id: "field-one-plant-one-sunlight",
      label: "2.25 Field, one sunlight with variation (sunlight)",
      scripts: ["species/varied-plants.js","environments/sunlight-mountain.js","models/field-one-plant-one-sunlight.js"],
      resize: true,
      style: [
        "body {",
        "  margin: 0;",
        "}",
        "",
        "#wrapper {",
        "  display: flex;",
        "}",
        "",
        ".toolbar {",
        "  position: absolute;",
        "  left: 611px;",
        "}"
      ].join("\n"),
      body: "<div id=\"wrapper\"><div id=\"environment\"></div></div>"
    },
    {
      id: "field-one-plant-variation",
      label: "2.3 Field, one plant with variation (sunlight)",
      scripts: ["species/varied-plants.js","environments/sunlight-field.js","models/field-one-plant-variation.js"],
      resize: true,
      style: [
        "body {",
        "  margin: 0;",
        "}",
        "",
        "#wrapper {",
        "  display: flex;",
        "}",
        "",
        ".toolbar {",
        "  position: absolute;",
        "  left: 611px;",
        "}",
        "",
        "#chart {",
        "  position: absolute;",
        "  left: 679px;",
        "}"
      ].join("\n"),
      body: "<div id=\"wrapper\"><div id=\"environment\"></div><div id=\"chart\"></div></div>"
    },
    {
      id: "field-water-one-plant-variation",
      label: "2.4 Field, one plant with variation (water)",
      scripts: ["species/varied-plants.js","environments/water-field.js","models/field-water-one-plant-variation.js"],
      resize: true,
      style: [
        "body {",
        "  margin: 0;",
        "}",
        "",
        "#wrapper {",
        "  display: flex;",
        "}",
        "",
        "#money {",
        "  position: absolute;",
        "  left: 812px;",
        "  top: 405px;",
        "  border: 3px solid black;",
        "  padding: 2px;",
        "  display: inline-block;",
        "  vertical-align: top;",
        "  height: 40px;",
        "  width: 130px;",
        "}",
        "",
        "#money-value {",
        "  font-weight: bold;",
        "  font-size: 1.2em;",
        "}",
        "",
        ".toolbar {",
        "  position: absolute;",
        "  left: 711px;",
        "}",
        "",
        "#chart {",
        "  position: absolute;",
        "  left: 779px;",
        "}"
      ].join("\n"),
      body: "<div id=\"wrapper\"><div id=\"environment\"></div><div id=\"money\">Money remaining:<br><span id=\"money-value\">$20</span></div><div id=\"chart\"></div></div>"
    },
    {
      id: "rabbit-controllable",
      label: "3.1 Single rabbit (controllable)",
      scripts: ["species/fast-plants-thin.js","species/white-rabbits.js","environments/grass-field.js","models/rabbit-controllable.js"],
      resize: false,
      style: [
        "#side {",
        "  padding: 2px;",
        "  display: inline-block;",
        "  vertical-align: top;",
        "  margin-top: 10px;",
        "}",
        "",
        "#time-value {",
        "  font-weight: bold;",
        "  font-size: 1.2em;",
        "  padding: 4px;",
        "}",
        "",
        ".hunger {",
        "  margin-top: 40px;",
        "}",
        "",
        "#graph {",
        "  position: absolute;",
        "  top: 500px;",
        "  left: 5px;",
        "  width: 500px;",
        "  height: 300px;",
        "}",
        "",
        ".controls {",
        "  position: relative;",
        "  margin-top: 20px;",
        "  height: 180px;",
        "}",
        "",
        ".controls button {",
        "  width: 60px;",
        "  height: 60px;",
        "  font-size: 2em;",
        "  position: absolute;",
        "}",
        "",
        "#up {",
        "  top: 0px;",
        "  left: 38px;",
        "}",
        "",
        "#down {",
        "  top: 124px;",
        "  left: 38px;",
        "}",
        "",
        "#left {",
        "  top: 62px;",
        "  left: 0px;",
        "}",
        "",
        "#right {",
        "  top: 62px;",
        "  left: 76px;",
        "}"
      ].join("\n"),
      body: "<div id=\"environment\"></div><div id=\"side\"><div class=\"time\">Time:<br><span id=\"time-value\">0</span>seconds</div><div class=\"controls\"><button id=\"up\" data-testid=\"up\" aria-label=\"up\"><svg class=\"er-arrow\" viewBox=\"0 0 24 24\" width=\"28\" height=\"28\" aria-hidden=\"true\" focusable=\"false\"><path transform=\"rotate(0 12 12)\" d=\"M12 3 4 12h5v9h6v-9h5z\"/></svg></button><button id=\"left\" data-testid=\"left\" aria-label=\"left\"><svg class=\"er-arrow\" viewBox=\"0 0 24 24\" width=\"28\" height=\"28\" aria-hidden=\"true\" focusable=\"false\"><path transform=\"rotate(270 12 12)\" d=\"M12 3 4 12h5v9h6v-9h5z\"/></svg></button><button id=\"right\" data-testid=\"right\" aria-label=\"right\"><svg class=\"er-arrow\" viewBox=\"0 0 24 24\" width=\"28\" height=\"28\" aria-hidden=\"true\" focusable=\"false\"><path transform=\"rotate(90 12 12)\" d=\"M12 3 4 12h5v9h6v-9h5z\"/></svg></button><button id=\"down\" data-testid=\"down\" aria-label=\"down\"><svg class=\"er-arrow\" viewBox=\"0 0 24 24\" width=\"28\" height=\"28\" aria-hidden=\"true\" focusable=\"false\"><path transform=\"rotate(180 12 12)\" d=\"M12 3 4 12h5v9h6v-9h5z\"/></svg></button></div><div class=\"hunger\">Hunger:<input id=\"hunger-slider\" data-testid=\"hunger-slider\" type=\"hidden\" value=\"0\"></div></div><div id=\"below\"><div id=\"graph\"></div></div>"
    },
    {
      id: "rabbit-controllable-multi",
      label: "3.2 Rabbit population (controllable)",
      scripts: ["species/fast-plants-thin.js","species/white-rabbits.js","environments/grass-field.js","models/rabbit-controllable-multi.js"],
      resize: false,
      style: [
        "#side {",
        "  padding: 2px;",
        "  display: inline-block;",
        "  vertical-align: top;",
        "  margin-top: 10px;",
        "}",
        "",
        "#time-value {",
        "  font-weight: bold;",
        "  font-size: 1.2em;",
        "  padding: 4px;",
        "}",
        "",
        ".hunger {",
        "  margin-top: 40px;",
        "}",
        "",
        "#graph {",
        "  position: absolute;",
        "  top: 500px;",
        "  left: 5px;",
        "  width: 500px;",
        "  height: 300px;",
        "}",
        "",
        ".controls {",
        "  position: relative;",
        "  margin-top: 20px;",
        "  height: 180px;",
        "}",
        "",
        ".controls button {",
        "  width: 60px;",
        "  height: 60px;",
        "  font-size: 2em;",
        "  position: absolute;",
        "}",
        "",
        "#up {",
        "  top: 0px;",
        "  left: 38px;",
        "}",
        "",
        "#down {",
        "  top: 124px;",
        "  left: 38px;",
        "}",
        "",
        "#left {",
        "  top: 62px;",
        "  left: 0px;",
        "}",
        "",
        "#right {",
        "  top: 62px;",
        "  left: 76px;",
        "}"
      ].join("\n"),
      body: "<div id=\"environment\"></div><div id=\"side\"><div class=\"time\">Time:<br><span id=\"time-value\">0</span>seconds</div><div class=\"controls\"><button id=\"up\" data-testid=\"up\" aria-label=\"up\"><svg class=\"er-arrow\" viewBox=\"0 0 24 24\" width=\"28\" height=\"28\" aria-hidden=\"true\" focusable=\"false\"><path transform=\"rotate(0 12 12)\" d=\"M12 3 4 12h5v9h6v-9h5z\"/></svg></button><button id=\"left\" data-testid=\"left\" aria-label=\"left\"><svg class=\"er-arrow\" viewBox=\"0 0 24 24\" width=\"28\" height=\"28\" aria-hidden=\"true\" focusable=\"false\"><path transform=\"rotate(270 12 12)\" d=\"M12 3 4 12h5v9h6v-9h5z\"/></svg></button><button id=\"right\" data-testid=\"right\" aria-label=\"right\"><svg class=\"er-arrow\" viewBox=\"0 0 24 24\" width=\"28\" height=\"28\" aria-hidden=\"true\" focusable=\"false\"><path transform=\"rotate(90 12 12)\" d=\"M12 3 4 12h5v9h6v-9h5z\"/></svg></button><button id=\"down\" data-testid=\"down\" aria-label=\"down\"><svg class=\"er-arrow\" viewBox=\"0 0 24 24\" width=\"28\" height=\"28\" aria-hidden=\"true\" focusable=\"false\"><path transform=\"rotate(180 12 12)\" d=\"M12 3 4 12h5v9h6v-9h5z\"/></svg></button></div><div class=\"hunger\">Hunger:<input id=\"hunger-slider\" data-testid=\"hunger-slider\" type=\"hidden\" value=\"0\"></div></div><div id=\"below\"><div id=\"graph\"></div></div>"
    },
    {
      id: "hawk-controllable",
      label: "3.3 Hawk and rabbits (controllable)",
      scripts: ["species/fast-plants-roots.js","species/white-brown-rabbits.js","species/hawks.js","species/plus-one.js","environments/snow.js","models/hawk-controllable.js"],
      resize: true,
      style: [
        "#side {",
        "  padding: 2px;",
        "  display: inline-block;",
        "  vertical-align: top;",
        "  margin-top: 10px;",
        "}",
        "",
        ".caught {",
        "  position: absolute;",
        "  top: 10px;",
        "  left: 540px;",
        "}",
        "#caught-value {",
        "  font-weight: bold;",
        "  font-size: 1.2em;",
        "  padding: 4px;",
        "}",
        "",
        "#graph {",
        "  position: absolute;",
        "  top: 80px;",
        "  left: 530px;",
        "  width: 420px;",
        "  height: 300px;",
        "}"
      ].join("\n"),
      body: "<div id=\"wrapper\"><div id=\"environment\"></div><div class=\"caught\">Rabbits caught:<br><span id=\"caught-value\">0</span></div><div id=\"graph\"></div></div>"
    },
    {
      id: "hawk-rabbit-evolution",
      label: "3.4 Hawks and rabbits in changing environment",
      scripts: ["species/fast-plants-roots.js","species/white-brown-rabbits.js","species/hawks.js","environments/snow.js","models/hawk-rabbit-evolution.js"],
      resize: false,
      style: [
        "#graph {",
        "  position: absolute;",
        "  top: 500px;",
        "  left: 5px;",
        "  width: 500px;",
        "  height: 300px;",
        "}"
      ].join("\n"),
      body: "<div id=\"environment\"></div><div id=\"below\"><div id=\"graph\"></div></div>"
    },
    {
      id: "mountain-sunlight-variation",
      label: "4.1 Plant variation with mountains",
      scripts: ["species/varied-plants.js","environments/sunlight-mountain.js","models/mountain-sunlight-variation.js"],
      resize: false,
      style: [
        ".mountain-selection {",
        "  padding: 2px;",
        "  vertical-align: top;",
        "}",
        "",
        ".mountain-selection input {",
        "  margin-left: 20px;",
        "}",
        "",
        "span.title {",
        "  font-weight: bold;",
        "  font-size: 1.2em;",
        "  padding: 4px;",
        "}",
        "",
        ".meta {",
        "  display: inline-block;",
        "  vertical-align: top;",
        "  margin-top: 20px",
        "}",
        "",
        "#chart-visibility {",
        "  display: block;",
        "  margin-top: 10px;",
        "}",
        "",
        "#chart {",
        "  display: none;",
        "}"
      ].join("\n"),
      body: "<div id=\"environment\"></div><div class=\"meta\"><div class=\"mountain-selection\"><span class=\"title\">Mountain height:</span><br><input id=\"mountains5\" data-testid=\"mountains5\" type=\"radio\" name=\"mountain-size\">High<br><input id=\"mountains4\" data-testid=\"mountains4\" type=\"radio\" name=\"mountain-size\"><br><input id=\"mountains3\" data-testid=\"mountains3\" type=\"radio\" name=\"mountain-size\"><br><input id=\"mountains2\" data-testid=\"mountains2\" type=\"radio\" name=\"mountain-size\"><br><input id=\"mountains1\" data-testid=\"mountains1\" type=\"radio\" name=\"mountain-size\" checked=\"checked\">Low</div><button id=\"chart-visibility\" data-testid=\"chart-visibility\">Show Graph</button><div id=\"chart\"></div></div>"
    },
    {
      id: "mountain-sunlight-variation-chart",
      label: "4.1 Plant variation with mountains (with chart)",
      scripts: ["species/varied-plants.js","environments/sunlight-mountain.js","models/mountain-sunlight-variation.js"],
      resize: false,
      style: [
        ".mountain-selection {",
        "  padding: 2px;",
        "  vertical-align: top;",
        "}",
        "",
        ".mountain-selection input {",
        "  margin-left: 20px;",
        "}",
        "",
        "span.title {",
        "  font-weight: bold;",
        "  font-size: 1.2em;",
        "  padding: 4px;",
        "}",
        "",
        ".meta {",
        "  display: inline-block;",
        "  vertical-align: top;",
        "  margin-top: 30px",
        "}",
        "",
        "#chart {",
        "  margin-top: 10px;",
        "  display: block;",
        "}"
      ].join("\n"),
      body: "<div id=\"environment\"></div><div class=\"meta\"><div class=\"mountain-selection\"><span class=\"title\">Mountain height:</span><br><input id=\"mountains5\" data-testid=\"mountains5\" type=\"radio\" name=\"mountain-size\">High<br><input id=\"mountains4\" data-testid=\"mountains4\" type=\"radio\" name=\"mountain-size\"><br><input id=\"mountains3\" data-testid=\"mountains3\" type=\"radio\" name=\"mountain-size\"><br><input id=\"mountains2\" data-testid=\"mountains2\" type=\"radio\" name=\"mountain-size\"><br><input id=\"mountains1\" data-testid=\"mountains1\" type=\"radio\" name=\"mountain-size\" checked=\"checked\">Low</div><div id=\"chart\"></div></div>"
    },
    {
      id: "grass-variation",
      label: "4.2 Variation in grass",
      scripts: ["species/fast-plants-roots-clumping.js","environments/desert.js","models/grass-variation.js"],
      resize: true,
      style: [
        "body {",
        "  margin: 0;",
        "}",
        "",
        "#wrapper {",
        "  display: flex;",
        "}",
        "",
        "#meta {",
        "  padding: 2px;",
        "  display: flex;",
        "  flex-direction: column;",
        "}",
        "",
        "#meta .left {",
        "  margin-top: 35px;",
        "  display: flex;",
        "}",
        "",
        "#meta .left>div, .level {",
        "  display: flex;",
        "  flex-direction: column;",
        "  align-items: center;",
        "}",
        "",
        "#timer {",
        "  padding-left: 27px;",
        "}",
        "",
        "#time {",
        "  font-size: 1.5em;",
        "}",
        "",
        "#meta .right {",
        "  margin-left: 4px;",
        "}",
        "",
        "#environment {",
        "  padding: 0;",
        "  overflow: unset;",
        "}",
        "",
        "#environment>div {",
        "  width: 525px;",
        "}",
        "",
        ".title {",
        "  font-weight: bold;",
        "  padding-right: 5px;",
        "}",
        "",
        "#water-level {",
        "  height: 100px;",
        "  width: 18px;",
        "  border-radius: 10px;",
        "  background-color: #cccccc;",
        "  position: relative;",
        "  padding: 2px;",
        "}",
        "",
        "#water-level-indicator {",
        "  position: absolute;",
        "  bottom: 0;",
        "  left: 3px;",
        "  height: 100%;",
        "  max-height: 100px;",
        "  margin-top: 2px;",
        "  margin-bottom: 2px;",
        "  width: 16px;",
        "  border-radius: 8px;",
        "  background-color: blue;",
        "}",
        "",
        "#modal-popup {",
        "  opacity: 1;",
        "  position: absolute;",
        "  left: 60px;",
        "  top: 100px;",
        "  width: 300px;",
        "  background-color: white;",
        "  padding: 10px;",
        "  transition: opacity 1s;",
        "}",
        "",
        "#modal-popup.hidden {",
        "  opacity: 0;",
        "  pointer-events: none;",
        "}",
        "",
        "#modal-frame {",
        "  border: 5px solid blue;",
        "  padding: 10px;",
        "}",
        "",
        "#modal-frame>div {",
        "  padding-bottom: 15px;",
        "}",
        "",
        "#modal-frame select {",
        "  font-size: 1.1em;",
        "}",
        "",
        "#modal-frame button {",
        "  margin-left: 89px;",
        "  width: 80px;",
        "}",
        "",
        "#meta #chart {",
        "  height: 254px;",
        "}"
      ].join("\n"),
      body: "<div id=\"wrapper\"><div id=\"environment\"></div><div id=\"meta\"><div class=\"left\"><div id=\"water-level-container\"><div class=\"title\">Amount of rain</div><div class=\"level\"><div>Lots of rain</div><div id=\"water-level\"><div id=\"water-level-indicator\"></div></div><div>Little rain</div></div></div><div id=\"timer\"><div class=\"title\">Time:</div><div id=\"time\">0</div></div></div><div class=\"right\"><div id=\"chart\">Chart</div></div></div><div id=\"modal-popup\" class=\"hidden\"><div id=\"modal-frame\"><div>Select an amount of rain to test, and then run the experiment!</div><div><select id=\"water-level-select\" data-testid=\"water-level-select\"><option>Most</option><option>Medium</option><option>Least</option></select></div><button data-testid=\"rain-ok\" onclick=\"model.setRain()\">Ok</button></div></div></div>"
    },
    {
      id: "grass-rabbits-variation",
      label: "4.3 Variation in rabbits and grass",
      scripts: ["species/fast-plants-roots-clumping.js","species/varied-rabbits.js","environments/desert.js","models/grass-rabbits-variation.js"],
      resize: true,
      style: [
        "body {",
        "  margin: 0;",
        "}",
        "",
        "#wrapper {",
        "  display: flex;",
        "}",
        "",
        "#meta {",
        "  padding: 2px;",
        "  display: flex;",
        "  flex-direction: column;",
        "}",
        "",
        "#meta .left {",
        "  margin-top: 35px;",
        "  display: flex;",
        "}",
        "",
        "#meta .left>div, .level {",
        "  display: flex;",
        "  flex-direction: column;",
        "  align-items: center;",
        "}",
        "",
        "#timer {",
        "  padding-left: 27px;",
        "}",
        "",
        "#time {",
        "  font-size: 1.5em;",
        "}",
        "",
        "#meta .right {",
        "  margin-left: 4px;",
        "}",
        "",
        "#environment {",
        "  padding: 0;",
        "  overflow: unset;",
        "}",
        "",
        "#environment>div {",
        "  width: 525px;",
        "}",
        "",
        "#environment .button.modal {",
        "  font-size: 1.3em;",
        "}",
        "",
        ".title {",
        "  font-weight: bold;",
        "  padding-right: 5px;",
        "}",
        "",
        "#water-level {",
        "  height: 100px;",
        "  width: 18px;",
        "  border-radius: 10px;",
        "  background-color: #cccccc;",
        "  position: relative;",
        "  padding: 2px;",
        "}",
        "",
        "#water-level-indicator {",
        "  position: absolute;",
        "  bottom: 0;",
        "  left: 3px;",
        "  height: 100%;",
        "  max-height: 100px;",
        "  margin-top: 2px;",
        "  margin-bottom: 2px;",
        "  width: 16px;",
        "  border-radius: 8px;",
        "  background-color: blue;",
        "}",
        "",
        "#modal-popup {",
        "  opacity: 1;",
        "  position: absolute;",
        "  left: 60px;",
        "  top: 100px;",
        "  width: 300px;",
        "  background-color: white;",
        "  padding: 10px;",
        "  transition: opacity 1s;",
        "}",
        "",
        "#modal-popup.hidden {",
        "  opacity: 0;",
        "  pointer-events: none;",
        "}",
        "",
        "#modal-frame {",
        "  border: 5px solid blue;",
        "  padding: 10px;",
        "}",
        "",
        "#modal-frame>div {",
        "  padding-bottom: 15px;",
        "}",
        "",
        "#modal-frame select {",
        "  font-size: 1.1em;",
        "}",
        "",
        "#modal-frame button {",
        "  margin-left: 89px;",
        "  width: 80px;",
        "}",
        "",
        "#meta #chart {",
        "  height: 254px;",
        "}"
      ].join("\n"),
      body: "<div id=\"wrapper\"><div id=\"environment\"></div></div>"
    },
    {
      id: "dam-plants-rabbits",
      label: "4.4 Dam model",
      scripts: ["species/fast-plants-roots.js","species/varied-rabbits.js","environments/dam.js","models/dam-plants-rabbits.js"],
      resize: true,
      style: [
        "body {",
        "  margin: 0;",
        "}",
        "",
        "#wrapper {",
        "  display: flex;",
        "}",
        "",
        "#meta {",
        "  padding: 2px;",
        "  display: flex;",
        "}",
        "",
        "#meta .left {",
        "  width: 150px;",
        "}",
        "",
        "#meta .right {",
        "  margin-left: 4px;",
        "}",
        "",
        "#environment {",
        "  padding: 0;",
        "  overflow: unset;",
        "}",
        "",
        "#environment>div {",
        "  width: 600px;",
        "}",
        "",
        ".title {",
        "  font-weight: bold;",
        "  padding-right: 5px;",
        "}",
        "",
        "",
        "#controls, #water-level-container, #highlight {",
        "  margin-top: 35px;",
        "}",
        "",
        "#water-level {",
        "  height: 100px;",
        "  width: 18px;",
        "  border-radius: 10px;",
        "  background-color: #cccccc;",
        "  position: relative;",
        "  padding: 2px;",
        "}",
        "",
        "#water-level-indicator {",
        "  position: absolute;",
        "  bottom: 0;",
        "  left: 3px;",
        "  height: 100%;",
        "  max-height: 100px;",
        "  margin-top: 2px;",
        "  margin-bottom: 2px;",
        "  width: 16px;",
        "  border-radius: 8px;",
        "  background-color: blue;",
        "}"
      ].join("\n"),
      body: "<div id=\"wrapper\"><div id=\"environment\"></div><div id=\"meta\"><div class=\"left\"><div class=\"year-container\"><span class=\"title\">Year:</span><span id=\"year\">1</span></div><div id=\"controls\"><button id=\"build-button\" data-testid=\"build-button\">Build Dam</button></div><div id=\"water-level-container\"><div class=\"title\">Water below the dam</div><div class=\"level\"><div>Lots of water</div><div id=\"water-level\"><div id=\"water-level-indicator\"></div></div><div>Little water</div></div></div><div id=\"highlight\"><span class=\"title\">Highlight:</span><br><input id=\"highlight-none\" data-testid=\"highlight-none\" type=\"radio\" name=\"highlight\" checked=\"checked\">None<br><input id=\"highlight-big\" data-testid=\"highlight-big\" type=\"radio\" name=\"highlight\">Big rabbits<br><input id=\"highlight-medium\" data-testid=\"highlight-medium\" type=\"radio\" name=\"highlight\">Medium rabbits<br><input id=\"highlight-small\" data-testid=\"highlight-small\" type=\"radio\" name=\"highlight\">Small rabbits</div></div><div class=\"right\"><div id=\"chart1\">Chart 1 here</div><div id=\"chart2\">Chart 2 here</div></div></div></div>"
    },
    {
      id: "dam-plants-rabbits-reverse",
      label: "4.5 Dam model (reverse)",
      scripts: ["species/fast-plants-roots.js","species/varied-rabbits.js","environments/dam.js","models/dam-plants-rabbits-reverse.js"],
      resize: true,
      style: [
        "body {",
        "  margin: 0;",
        "}",
        "",
        "#wrapper {",
        "  display: flex;",
        "}",
        "",
        "#meta {",
        "  padding: 2px;",
        "  display: flex;",
        "}",
        "",
        "#meta .left {",
        "  width: 150px;",
        "}",
        "",
        "#meta .right {",
        "  margin-left: 4px;",
        "}",
        "",
        "#environment {",
        "  padding: 0;",
        "  overflow: unset;",
        "}",
        "",
        "#environment>div {",
        "  width: 600px;",
        "}",
        "",
        ".title {",
        "  font-weight: bold;",
        "  padding-right: 5px;",
        "}",
        "",
        "",
        "#controls, #water-level-container, #highlight {",
        "  margin-top: 35px;",
        "}",
        "",
        "#water-level {",
        "  height: 100px;",
        "  width: 18px;",
        "  border-radius: 10px;",
        "  background-color: #cccccc;",
        "  position: relative;",
        "  padding: 2px;",
        "}",
        "",
        "#water-level-indicator {",
        "  position: absolute;",
        "  bottom: 0;",
        "  left: 3px;",
        "  height: 100%;",
        "  max-height: 100px;",
        "  margin-top: 2px;",
        "  margin-bottom: 2px;",
        "  width: 16px;",
        "  border-radius: 8px;",
        "  background-color: blue;",
        "}"
      ].join("\n"),
      body: "<div id=\"wrapper\"><div id=\"environment\"></div><div id=\"meta\"><div class=\"left\"><div class=\"year-container\"><span class=\"title\">Year:</span><span id=\"year\">1</span></div><div id=\"controls\"><button id=\"remove-button\" data-testid=\"remove-button\">Remove the Dam</button></div><div id=\"water-level-container\"><div class=\"title\">Water below the dam</div><div class=\"level\"><div>Lots of water</div><div id=\"water-level\"><div id=\"water-level-indicator\"></div></div><div>Little water</div></div></div><div id=\"highlight\"><span class=\"title\">Highlight:</span><br><input id=\"highlight-none\" data-testid=\"highlight-none\" type=\"radio\" name=\"highlight\" checked=\"checked\">None<br><input id=\"highlight-big\" data-testid=\"highlight-big\" type=\"radio\" name=\"highlight\">Big rabbits<br><input id=\"highlight-medium\" data-testid=\"highlight-medium\" type=\"radio\" name=\"highlight\">Medium rabbits<br><input id=\"highlight-small\" data-testid=\"highlight-small\" type=\"radio\" name=\"highlight\">Small rabbits</div></div><div class=\"right\"><div id=\"chart1\">Chart 1 here</div><div id=\"chart2\">Chart 2 here</div></div></div></div>"
    },
    {
      id: "super-model-foxes-open",
      label: "4.6 Open model: grass, rabbits, hawks and foxes",
      scripts: ["species/fast-plants-roots.js","species/white-brown-rabbits.js","species/hawks.js","species/foxes.js","environments/open.js","models/super-model-foxes-open.js"],
      resize: false,
      style: [
        "#graph-legend {",
        "  display: inline-block;",
        "  margin-left: 5px;",
        "  margin-right: 10px;",
        "  margin-top: 300px;",
        "  height: 100px;",
        "  vertical-align: top;",
        "}",
        "",
        ".grass { color: #00AA00; }",
        ".rabbit { color: #9999BB; }",
        ".hawk { color: #A31F05; }",
        ".fox { color: #DEB709; }",
        "",
        "#graph {",
        "  display: inline-block;",
        "  margin-left: 5px;",
        "  margin-top: 100px;",
        "  width: 500px;",
        "  height: 300px;",
        "}"
      ].join("\n"),
      body: "<div id=\"environment\"></div><div id=\"graph-legend\" hidden></div><div id=\"graph\"></div>"
    },
    {
      id: "super-model-no-foxes",
      label: "4.7 Open model: grass, rabbits, hawks",
      scripts: ["species/fast-plants-roots.js","species/white-brown-rabbits.js","species/hawks.js","environments/open.js","models/super-model-no-foxes.js"],
      resize: true,
      style: [
        "#graph-legend {",
        "  position: absolute;",
        "  left: 650px;",
        "  top: 340px;",
        "  height: 100px;",
        "  vertical-align: top;",
        "}",
        "",
        ".grass { color: #00AA00; }",
        ".rabbit { color: #9999BB; }",
        ".hawk { color: #A31F05; }",
        "",
        "#graph {",
        "  position: absolute;",
        "  left: 650px;",
        "  top: 20px;",
        "  width: 400px;",
        "  height: 300px;",
        "}"
      ].join("\n"),
      body: "<div id=\"wrapper\"><div id=\"environment\"></div><div id=\"graph-legend\" hidden></div><div id=\"graph\"></div></div>"
    },
    {
      id: "dam-plants",
      label: "Dam model (plants)",
      scripts: ["species/fast-plants-roots.js","environments/dam.js","models/dam-plants.js"],
      resize: true,
      style: [
        "body {",
        "  margin: 0;",
        "}",
        "",
        "#wrapper {",
        "  display: flex;",
        "}",
        "",
        "#meta {",
        "  padding: 2px;",
        "  display: flex;",
        "}",
        "",
        "#meta .left {",
        "  width: 150px;",
        "}",
        "",
        "#meta .right {",
        "  margin-left: 4px;",
        "}",
        "",
        "#environment {",
        "  padding: 0;",
        "  overflow: unset;",
        "}",
        "",
        "#environment>div {",
        "  width: 600px;",
        "}",
        "",
        ".title {",
        "  font-weight: bold;",
        "  padding-right: 5px;",
        "}",
        "",
        "",
        "#controls, #water-level-container, #highlight {",
        "  margin-top: 35px;",
        "}",
        "",
        "#water-level {",
        "  height: 100px;",
        "  width: 18px;",
        "  border-radius: 10px;",
        "  background-color: #cccccc;",
        "  position: relative;",
        "  padding: 2px;",
        "}",
        "",
        "#water-level-indicator {",
        "  position: absolute;",
        "  bottom: 0;",
        "  left: 3px;",
        "  height: 100%;",
        "  max-height: 100px;",
        "  margin-top: 2px;",
        "  margin-bottom: 2px;",
        "  width: 16px;",
        "  border-radius: 8px;",
        "  background-color: blue;",
        "}",
        "",
        "#fullscreen-button {",
        "  position: relative;",
        "  top: 6px;",
        "  left: -100px;",
        "  width: 42px;",
        "  height: 42px;",
        "  cursor: pointer;",
        "  border-radius: 5px;",
        "}",
        "",
        "#fullscreen-button:hover {",
        "  background-size: 105%;",
        "  box-shadow: 0 0 2px #D09845;",
        "}",
        "",
        "#fullscreen-button.exit {",
        "}"
      ].join("\n"),
      body: "<div id=\"wrapper\"><div id=\"environment\"></div><div id=\"meta\"><div class=\"left\"><div class=\"year-container\"><span class=\"title\">Year:</span><span id=\"year\">1</span></div><div id=\"controls\"><button id=\"build-button\" data-testid=\"build-button\">Build Dam</button></div><div id=\"water-level-container\"><div class=\"title\">Water below the dam</div><div class=\"level\"><div>Lots of water</div><div id=\"water-level\"><div id=\"water-level-indicator\"></div></div><div>Little water</div></div></div><div id=\"highlight\"><span class=\"title\">Highlight:</span><br><input id=\"highlight-none\" data-testid=\"highlight-none\" type=\"radio\" name=\"highlight\" checked=\"checked\">None<br><input id=\"highlight-big\" data-testid=\"highlight-big\" type=\"radio\" name=\"highlight\">Big grass<br><input id=\"highlight-medium\" data-testid=\"highlight-medium\" type=\"radio\" name=\"highlight\">Medium grass<br><input id=\"highlight-small\" data-testid=\"highlight-small\" type=\"radio\" name=\"highlight\">Small grass</div></div><div class=\"right\"><div id=\"chart1\">Chart 1 here</div><div id=\"chart2\">Chart 2 here</div></div></div><div id=\"fullscreen-button\" data-testid=\"fullscreen-button\" role=\"button\" aria-label=\"Full screen\"></div></div>"
    },
    {
      id: "hawk-rabbit-snow",
      label: "hawk-rabbit-snow",
      scripts: ["species/white-brown-rabbits.js","species/hawks.js","environments/snow.js","models/hawk-rabbit-snow.js"],
      resize: false,
      style: [
        "#graph {",
        "  position: absolute;",
        "  top: 500px;",
        "  left: 5px;",
        "  width: 500px;",
        "  height: 300px;",
        "}",
        "#meta {",
        "  padding: 2px;",
        "  display: inline-block;",
        "  vertical-align: top;",
        "}",
        "",
        "#meta .left {",
        "  width: 150px;",
        "  display: inline-block;",
        "  vertical-align: top;",
        "}",
        "",
        "#meta .right {",
        "  display: inline-block;",
        "  margin-left: 4px;",
        "  vertical-align: top;",
        "  position: absolute;",
        "  top: 10px;",
        "  left: 535px;",
        "}"
      ].join("\n"),
      body: "<div id=\"environment\"></div><div id=\"meta\"><div class=\"right\"><div id=\"chart1\">Chart 1 here</div></div></div>"
    },
    {
      id: "hawk-rabbit-brown",
      label: "hawk-rabbit-brown",
      scripts: ["species/white-brown-rabbits.js","species/hawks.js","environments/snow.js","models/hawk-rabbit-brown.js"],
      resize: false,
      style: [
        "#graph {",
        "  position: absolute;",
        "  top: 500px;",
        "  left: 5px;",
        "  width: 500px;",
        "  height: 300px;",
        "}",
        "#meta {",
        "  padding: 2px;",
        "  display: inline-block;",
        "  vertical-align: top;",
        "}",
        "",
        "#meta .left {",
        "  width: 150px;",
        "  display: inline-block;",
        "  vertical-align: top;",
        "}",
        "",
        "#meta .right {",
        "  display: inline-block;",
        "  margin-left: 4px;",
        "  vertical-align: top;",
        "  position: absolute;",
        "  top: 10px;",
        "  left: 535px;",
        "}"
      ].join("\n"),
      body: "<div id=\"environment\"></div><div id=\"meta\"><div class=\"right\"><div class=\"mountain-selection\"><span class=\"title\">Add new rabbits:</span><br><input id=\"mountains5\" data-testid=\"mountains5\" type=\"radio\" name=\"mountain-size\">White<br><input id=\"mountains4\" data-testid=\"mountains4\" type=\"radio\" name=\"mountain-size\">Sandy<br><input id=\"mountains1\" data-testid=\"mountains1\" type=\"radio\" name=\"mountain-size\" checked=\"checked\">Brown</div><div id=\"chart1\">Chart 1 here</div></div></div>"
    }
  ];

  // The toolbar of each page: [data-testid, word] per button, in the library's order (ui/toolbar
  // in vendor.js): play and pause (one is hidden at a time), then each add button, followed by
  // its remove button where the model asks for one, then the tool buttons, then reset. Read from
  // the `new Interactive` options of interactives/models/<model>.coffee at the pin. An add
  // button's testid is `add-<its word, in lower case, spaces as hyphens>` (`add-rabbits`,
  // `add-seeds-x`), with `-<n>` (n from 1) appended only where one page has several add buttons
  // with the same word (`add-seeds-1`); its remove button's is the same with `remove-`. (ER2's
  // log names the button `add-<n>` by position in `OrganismsAdded`; that is the event's data,
  // not this id.) The words are chrome, not model text: several add buttons of one page may
  // share a word (the picture tells them apart, as upstream's did).
  var PLAY = [["play", "Play"], ["pause", "Pause"]];
  var RESET = [["reset", "Reset"]];
  var INFO = ["info", "Info"];
  var CARRY = ["carry", "Carry"];

  function adds(words, withRemove) {
    var out = [];
    var total = {};
    var seen = {};
    var slugs = words.map(function (w) { return w.toLowerCase().replace(/[^a-z0-9]+/g, "-"); });
    slugs.forEach(function (g) { total[g] = (total[g] || 0) + 1; });
    for (var i = 0; i < words.length; i++) {
      var g = slugs[i];
      seen[g] = (seen[g] || 0) + 1;
      var name = total[g] > 1 ? g + "-" + seen[g] : g;
      out.push(["add-" + name, words[i]]);
      if (withRemove) out.push(["remove-" + name, "Remove"]);
    }
    return out;
  }

  function bar(addWords, tools, withRemove) {
    return PLAY.concat(adds(addWords, Boolean(withRemove)), tools, RESET);
  }

  var TOOLBARS = {
    "five-sunlight-one-plant": bar(["Seeds"], []),
    "five-sunlight-three-plants": bar(["Seeds", "Seeds", "Seeds"], []),
    "five-sunlight-three-plants-graph": bar(["Seeds", "Seeds", "Seeds"], []),
    "five-water-three-plants": bar(["Seeds X", "Seeds Y", "Seeds Z"], [INFO, CARRY]),
    "field-three-plants-breed-true": bar(["Seeds", "Seeds", "Seeds"], [INFO]),
    "three-sunlight": bar(["Seeds"], [INFO, CARRY]),
    "field-one-plant-one-sunlight": bar(["Seeds"], [INFO]),
    "field-one-plant-variation": bar(["Seeds"], [INFO]),
    "field-water-one-plant-variation": bar(["Seeds"], [INFO]),
    "rabbit-controllable": bar([], []),
    "rabbit-controllable-multi": bar([], []),
    "hawk-controllable": bar([], []),
    "hawk-rabbit-evolution": bar(["Grass", "Rabbits", "Hawks"], [INFO]),
    "mountain-sunlight-variation": bar(["Seeds"], [INFO]),
    "mountain-sunlight-variation-chart": bar(["Seeds"], [INFO]),
    "grass-variation": bar(["Grass"], []),
    "grass-rabbits-variation": bar(["Grass A", "Grass B", "Grass C"], []),
    "dam-plants-rabbits": bar(["Grass", "Rabbits"], [INFO]),
    "dam-plants-rabbits-reverse": bar([], [INFO]),
    "super-model-foxes-open": bar(["Grass", "Rabbits", "Hawks", "Foxes"], [INFO], true),
    "super-model-no-foxes": bar(["Grass", "Rabbits", "Hawks"], [INFO], true),
    "dam-plants": bar(["Grass"], [INFO]),
    "hawk-rabbit-snow": bar(["White", "Brown"], [INFO]),
    "hawk-rabbit-brown": bar(["Rabbits"], [INFO])
  };

  // The toolbar of page `id` as [{testid, label}], or [] for an unknown page.
  function toolbar(id) {
    var list = Object.prototype.hasOwnProperty.call(TOOLBARS, id) ? TOOLBARS[id] : [];
    return list.map(function (b) { return { testid: b[0], label: b[1] }; });
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function ids() {
    return PAGES.map(function (p) { return p.id; });
  }

  function find(id) {
    for (var i = 0; i < PAGES.length; i++) if (PAGES[i].id === id) return PAGES[i];
    return null;
  }

  function links() {
    return STYLESHEETS.map(function (href) { return '<link rel="stylesheet" href="' + href + '">'; }).join("");
  }

  function scriptTags(list) {
    return list.map(function (src) { return '<script src="' + src + '"></' + "script>"; }).join("");
  }

  // ER5: the frame around a known page's body. Everything the page has after `#environment`
  // (its counters, controls, charts) goes into one div.er-side; a page with nothing after it
  // gets no side panel. Every page's body starts with `#environment`, in `#wrapper` or not
  // (markup.test.ts holds the ids); a body of another shape is framed whole, without a side.
  var ENVIRONMENT = '<div id="environment"></div>';
  var WRAPPER_OPEN = '<div id="wrapper">';
  var DIV_CLOSE = "</div>";

  function frame(page) {
    var body = page.body;
    var wrapped = body.indexOf(WRAPPER_OPEN + ENVIRONMENT) === 0 && body.slice(-DIV_CLOSE.length) === DIV_CLOSE;
    var open = wrapped ? WRAPPER_OPEN + ENVIRONMENT : ENVIRONMENT;
    var close = wrapped ? DIV_CLOSE : "";
    var inner = body;
    if (body.indexOf(open) === 0) {
      var rest = body.slice(open.length, body.length - close.length);
      inner = open + (rest ? '<div class="er-side">' + rest + "</div>" : "") + close;
    }
    return '<div class="er-frame" data-er-model="' + escapeHtml(page.id) + '">' +
      '<div class="er-header"><span class="er-title">' + escapeHtml(page.label) + "</span></div>" +
      '<div class="er-stage">' + inner + "</div></div>";
  }

  // The page for `?model=<id>`: {ok, id, title, resize, head, body}. `head` is written while the
  // head parses (stylesheets, the library, our charts, the incarnation's scripts); `body` while
  // the body parses. An unknown or missing model gives a page with the stylesheets and one
  // message, and no script and no canvas. (`resize` is upstream's fact about the page; since ER5
  // shell.js fits every page to the window and does not read it.)
  function render(model) {
    var id = model == null ? "" : String(model);
    var page = find(id);
    if (!page) {
      var text = 'Unknown model "' + id + '". Known models: ' + ids().join(", ") + ".";
      return {
        ok: false,
        id: id,
        title: "Unknown model",
        resize: false,
        text: text,
        head: links(),
        body: '<div class="er-error" role="alert" data-testid="er-error">' + escapeHtml(text) + "</div>"
      };
    }
    return {
      ok: true,
      id: page.id,
      title: page.label,
      resize: page.resize,
      head: links() + scriptTags(LIBRARY.concat(page.scripts)),
      body: frame(page)
    };
  }

  root.ErMarkup = { STYLESHEETS: STYLESHEETS, LIBRARY: LIBRARY, PAGES: PAGES, TOOLBARS: TOOLBARS, ids: ids, find: find, toolbar: toolbar, render: render };
})(typeof window !== "undefined" ? window : this);
