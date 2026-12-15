// The Lab water model's shell: the pure part (plan 016, unit L0, option A).
//
// Option A (docs/completion/016-L0.md, "Which option"): our page embeds the
// AgentScript water page (`water/lab-embeddable.html`, pinned as lock key
// `lab`, concord-consortium/agentscript-models) and this shell plays the part
// Concord's Lab framework played around it in the curriculum: it reads the
// interactive definition (`interactives/water-table.json` and
// `water-permeability.json`, verbatim copies of lab-interactives-site at
// d1942de, kept in docs/sims/lab/inputs/interactives/), renders its four controls, drives the model over the model's own
// iframe-phone channel (the messages of Lab's `iframe-model`,
// lab `src/lab/models/iframe/modeler.js` at 79ef76b), and logs the student's
// moves to our LARA host with the names and payloads Lab's LogController,
// slider, pulldown and button controllers used
// (lab `src/lab/common/controllers/log-controller.js`, `slider-controller.js`,
// `pulldown-controller.js`, `interactive-component.js`).
//
// No DOM here: shell.js does that. Tested by `../shell-core.test.ts`.

// The definitions point at the model on Concord's models host, under
// `/agentscript/`; the bundle serves the same files from its own root
// (scripts/build-sim.mjs copies `water/` and `lib/`), so the shell keeps the
// path after `/agentscript/` and drops the host. Nothing is fetched from it.
const MODEL_URL = /^\/\/[a-z0-9.-]+\/agentscript\/(water\/[A-Za-z0-9._-]+\.html(?:#[A-Za-z0-9=&_-]*)?)$/;

// The interactive names a page may ask for (`?interactive=<name>`).
export const INTERACTIVES = ["water-table", "water-permeability"];

// The only scripts these two interactives carry, as Lab runs them. The shell
// does not evaluate script text: it implements these behaviours itself and
// refuses a definition whose scripts differ, so a changed definition is a loud
// error and not a silent difference.
export const FOLLOW_ON_CHANGE = [
  "// Note that we have to use .post() instead of method shortcuts, as this handler is",
  "// called before iframe can register its methods (before iframe communication is started).",
  "if (value) {",
  "  post('addRainSpotlight');",
  "  setComponentAttributes('followRainButton', {text: 'Stop following'});",
  "} else {",
  "  post('removeSpotlight');",
  "  setComponentAttributes('followRainButton', {text: 'Follow water droplet'});",
  "}",
];
const ON_LOAD_COMMON = [
  "function disableComponents(value) {",
  "  setComponentDisabled('followRainButton', value);",
  "}",
  "disableComponents(true);",
  "onStart(function() { disableComponents(false); });",
  "onStop(function() { disableComponents(true); });",
];
const ON_LOAD_RELOAD_ON_TEMPLATE = ["onPropertyChange('template', function() {", "  reloadModel();", "});"];
export const FOLLOW_ACTION = ["set('followRain', !get('followRain'));"];
export const FOLLOW_TEXT_OFF = "Follow water droplet";
export const FOLLOW_TEXT_ON = "Stop following";

const same = (a, b) => Array.isArray(a) && a.length === b.length && a.every((x, i) => x === b[i]);

// The model page's URL inside the bundle, from the definition's `modelOptions.url`.
export function localModelUrl(url) {
  const m = typeof url === "string" ? MODEL_URL.exec(url) : null;
  if (!m) throw new Error(`unsupported model url ${JSON.stringify(url)}: expected //<host>/agentscript/water/<page>.html`);
  return m[1];
}

// The definition, reduced to what the shell renders and does. Throws on
// anything it does not implement.
export function readInteractive(def) {
  const model = def && Array.isArray(def.models) && def.models.length === 1 ? def.models[0] : null;
  if (!model || model.type !== "iframe-model") throw new Error("expected exactly one iframe-model");
  const o = model.modelOptions ?? {};
  const onLoad = model.onLoad ?? [];
  let reloadOnTemplateChange;
  if (same(onLoad, ON_LOAD_COMMON)) reloadOnTemplateChange = false;
  else if (same(onLoad, [...ON_LOAD_COMMON, ...ON_LOAD_RELOAD_ON_TEMPLATE])) reloadOnTemplateChange = true;
  else throw new Error("unsupported onLoad script");
  const params = def.parameters ?? [];
  if (params.length !== 1 || params[0].name !== "followRain" || params[0].initialValue !== false || !same(params[0].onChange, FOLLOW_ON_CHANGE)) {
    throw new Error("unsupported parameters");
  }
  const byId = {};
  for (const c of def.components ?? []) byId[c.id] = c;
  const follow = byId.followRainButton;
  const rain = byId.rainSlider;
  const pulldown = byId.templatePulldown ?? null;
  if (!follow || follow.type !== "button" || !same(follow.action, FOLLOW_ACTION) || follow.text !== FOLLOW_TEXT_OFF) {
    throw new Error("unsupported followRainButton");
  }
  if (!rain || rain.type !== "slider" || rain.property !== "rainProbability") throw new Error("unsupported rainSlider");
  if (!byId.playback || byId.playback.type !== "playback") throw new Error("no playback");
  if (pulldown && (pulldown.type !== "pulldown" || pulldown.property !== "template")) throw new Error("unsupported templatePulldown");
  if (reloadOnTemplateChange !== Boolean(pulldown)) throw new Error("a template pulldown and a reload on template change go together");
  const rows = def.layout?.bottom;
  if (!Array.isArray(rows)) throw new Error("expected layout.bottom");
  // Lab logs the properties bound to components, in the components' order
  // (`logging.properties` "boundToComponents"; interactives-controller.js
  // getBoundProperties).
  const boundProperties = (def.components ?? []).filter((c) => typeof c.property === "string").map((c) => c.property);
  return {
    title: def.title,
    modelUrl: localModelUrl(o.url),
    aspectRatio: def.aspectRatio,
    modelAspectRatio: model.viewOptions?.aspectRatio,
    controlButtons: model.viewOptions?.controlButtons,
    initial: {
      template: o.template,
      rainProbability: o.rainProbability,
      evapProbability: o.evapProbability,
      controls: o.controls,
    },
    follow: { id: follow.id, text: follow.text, width: follow.width },
    rain: {
      id: rain.id,
      title: rain.title,
      min: rain.min,
      max: rain.max,
      steps: rain.steps,
      property: rain.property,
      labelId: rain.label,
    },
    pulldown: pulldown
      ? { id: pulldown.id, label: pulldown.label, labelOn: pulldown.labelOn, property: pulldown.property, options: pulldown.options.map((p) => ({ text: p.text, value: p.value })) }
      : null,
    rows: rows.map((r) => r.slice()),
    boundProperties,
    reloadOnTemplateChange,
  };
}

// The order Lab sends the model's own properties in, after a load
// (IFrameModel._defineModelSpecificProperties: the model options' keys).
export const SET_ORDER = ["template", "rainProbability", "evapProbability", "controls"];

// A slider value as jQuery UI's slider holds it: aligned to the step, five
// decimals (jquery.ui.slider.js 1.10, `_trimAlignValue`).
export function alignSlider(value, min, max, steps) {
  const step = (max - min) / steps;
  if (value <= min) return min;
  if (value >= max) return max;
  const mod = (value - min) % step;
  let aligned = value - mod;
  if (Math.abs(mod) * 2 >= step) aligned += mod > 0 ? step : -step;
  return parseFloat(aligned.toFixed(5));
}

// `StartedModel`, `StoppedModel`, `ReloadedModel`: the bound properties' values
// (log-controller.js `_getProperties`; an iframe model's custom properties have
// no description, so each is named by its property name).
export function propertiesPayload(bound, values) {
  const out = {};
  for (const p of bound) out[p] = values[p];
  return out;
}

// `SliderChanged` (slider-controller.js enableLogging): `label` is the
// component's `label`, which these sliders do not have, so it is left out as
// JSON leaves out an undefined value.
export function sliderPayload(slider, drag) {
  const data = { id: slider.id };
  if (slider.labelId !== undefined) data.label = slider.labelId;
  data.property = slider.property;
  data.startVal = drag.startVal;
  data.minVal = drag.minVal;
  data.maxVal = drag.maxVal;
  data.endVal = drag.endVal;
  data.time = drag.time;
  return data;
}

// `PulldownChanged` (pulldown-controller.js logChange).
export function pulldownPayload(pulldown, option) {
  const data = { id: pulldown.id, selected: option.text };
  if (pulldown.label) data.label = pulldown.label;
  data.property = pulldown.property;
  data.value = option.value;
  return data;
}

// `ButtonClicked` (interactive-component.js enableLogging): the label the
// button showed when pressed. Evidence for "when pressed": in the logs the
// label "Follow water droplet" is the more frequent one on both placements
// (B4 section 2: 284 against 270 on a2p5, 560 against 501 on a3p2), and every
// unbroken sequence of presses starts with a Follow press.
export function buttonPayload(id, label) {
  return { id, label };
}
