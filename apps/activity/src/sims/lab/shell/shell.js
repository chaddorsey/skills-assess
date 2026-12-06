// The Lab water model's shell: the page (plan 016, unit L0, option A). See
// core.js for what it replaces and where each behaviour comes from.
//
// One document, served as /sim/lab/index.html?interactive=<name>. It is the
// simulation as our LARA host sees it: it says hello over iframe-phone and
// posts `log` messages, as Lab's embeddable page did in the Activity Player.
// Inside it, the AgentScript water page runs in its own frame and is driven
// over that page's own iframe-phone channel, as Lab's `iframe-model` drove it.
//
// What Lab did, and this shell does the same (lab at 79ef76b):
//  - Load: a new model frame; the model's properties are sent with `set`
//    (template, rainProbability, evapProbability, controls); the follow button
//    is disabled and reads "Follow water droplet" (the interactive's onLoad
//    script and its `followRain` parameter's initial value).
//  - Start / Stop: `play` / `stop` to the model; when the model answers
//    `play.iframe-model` / `stop.iframe-model`, `StartedModel` / `StoppedModel`
//    is logged with the bound properties, and the follow button is enabled /
//    disabled.
//  - Reset: `ReloadedModel` is logged, then the model frame is replaced by a
//    new one with the current template and rain (Lab's reloadModel; its
//    iframe container recreates the frame). The old frame's stop answer is
//    never heard, so a reset logs no `StoppedModel`.
//  - The pulldown: the template is set, the model reloads (`ReloadedModel`),
//    then `PulldownChanged` is logged.
//  - The slider: the property is set while dragging; `SliderChanged` is logged
//    when the drag ends.
//  - The follow button: `ButtonClicked` with the label it showed; then
//    `addRainSpotlight` or `removeSpotlight` to the model and the label flips.
//
// Differences from Lab, on purpose: on a reload Lab sends the template twice
// (the definition's value, then the retained one), which races two template
// loads in the model page; the shell sends the retained values once.
// Lab's About, Credits, full-screen and CODAP paths are not built (the logs
// hold fewer than 5 students' dialog and full-screen events, B4 section 2).

import {
  FOLLOW_TEXT_OFF,
  FOLLOW_TEXT_ON,
  INTERACTIVES,
  SET_ORDER,
  alignSlider,
  buttonPayload,
  propertiesPayload,
  pulldownPayload,
  readInteractive,
  sliderPayload,
} from "./core.js";

const iframePhone = window.iframePhone;
const params = new URLSearchParams(window.location.search);
const name = params.get("interactive");

const root = document.getElementById("interactive");

function fail(message) {
  root.textContent = message;
  root.classList.add("error");
  throw new Error(message);
}

if (!INTERACTIVES.includes(name)) fail(`Unknown interactive ${JSON.stringify(name)}.`);
const def = readInteractive(await (await fetch(`interactives/${name}.json`)).json());
document.title = def.title;

// ---- The host: our LARA host, as the Activity Player was to Lab ----------------
const host = iframePhone.getIFrameEndpoint();
host.addListener("initInteractive", () => {});
host.initialize();
const log = (action, data) => host.post("log", { action, data });

// ---- State ---------------------------------------------------------------------
const props = { ...def.initial };
let running = false;
let following = false;
let phone = null;
let modelFrame = null;
let loads = 0;

// ---- Rendering -----------------------------------------------------------------
root.style.setProperty("--model-aspect", String(def.modelAspectRatio));
const modelBox = document.createElement("div");
modelBox.id = "model-container";
root.appendChild(modelBox);
const bottom = document.createElement("div");
bottom.id = "bottom";
root.appendChild(bottom);

const ICONS = {
  // Drawn for this shell: Lab used Font Awesome's sun-o, umbrella, play,
  // pause and step-backward glyphs, which are not in the bundle.
  sun: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" stroke-width="2"/><g stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 1.5v3M12 19.5v3M1.5 12h3M19.5 12h3M4.6 4.6l2.1 2.1M17.3 17.3l2.1 2.1M4.6 19.4l2.1-2.1M17.3 6.7l2.1-2.1"/></g></svg>',
  umbrella: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2C6.5 2 2.3 6.2 2 11.5c1-1.2 2.4-1.2 3.4 0 1-1.2 2.6-1.2 3.6 0 .8-.9 1.9-1.2 3-1 1.1-.2 2.2.1 3 1 1-1.2 2.6-1.2 3.6 0 1-1.2 2.4-1.2 3.4 0C21.7 6.2 17.5 2 12 2z" fill="currentColor"/><path d="M12 11.5v8a2 2 0 0 1-4 0" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l12-7.5z" fill="currentColor"/></svg>',
  pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 4.5h4v15h-4zM13.5 4.5h4v15h-4z" fill="currentColor"/></svg>',
  reset: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4.5h3v15H5zM20 4.5v15L9 12z" fill="currentColor"/></svg>',
};

function component(id, cls) {
  const el = document.createElement("div");
  el.id = id;
  el.className = `component ${cls}`;
  return el;
}

// The follow button (component `followRainButton`).
const followEl = component(def.follow.id, "interactive-button");
followEl.style.width = def.follow.width;
const followButton = document.createElement("button");
followButton.type = "button";
followEl.appendChild(followButton);

// The rain slider (component `rainSlider`).
const rainEl = component(def.rain.id, "interactive-slider");
rainEl.innerHTML =
  `<div class="title">${def.rain.title}</div>` +
  `<div class="slider-row"><span class="end left">${ICONS.sun}</span>` +
  `<input type="range" aria-label="${def.rain.title}"><span class="end right">${ICONS.umbrella}</span></div>`;
const rainInput = rainEl.querySelector("input");
rainInput.min = String(def.rain.min);
rainInput.max = String(def.rain.max);
rainInput.step = String((def.rain.max - def.rain.min) / def.rain.steps);
rainInput.value = String(props.rainProbability);

// Start/Stop and Reset (component `playback`, controlButtons "play_reset").
const playbackEl = component("playback", "playback");
playbackEl.innerHTML =
  `<button type="button" class="reset" title="Reset the simulation" aria-label="Reset">${ICONS.reset}</button>` +
  `<button type="button" class="play-pause" title="Start / pause the simulation" aria-label="Start"><span class="icon-play">${ICONS.play}</span><span class="icon-pause">${ICONS.pause}</span></button>`;
const resetButton = playbackEl.querySelector(".reset");
const playButton = playbackEl.querySelector(".play-pause");

// The starting water level (component `templatePulldown`), a2p5 only.
let pulldownEl = null;
let pulldownSelect = null;
if (def.pulldown) {
  pulldownEl = component(def.pulldown.id, "pulldown");
  pulldownEl.innerHTML = `<label class="label-top"><span class="label">${def.pulldown.label}</span><select></select></label>`;
  pulldownSelect = pulldownEl.querySelector("select");
  def.pulldown.options.forEach((opt, i) => {
    const o = document.createElement("option");
    o.value = String(i);
    o.textContent = opt.text;
    pulldownSelect.appendChild(o);
  });
}

const byId = { [def.follow.id]: followEl, [def.rain.id]: rainEl, playback: playbackEl };
if (pulldownEl) byId[def.pulldown.id] = pulldownEl;
for (const row of def.rows) {
  const rowEl = document.createElement("div");
  rowEl.className = "row";
  for (const id of row) {
    if (!byId[id]) fail(`layout names an unknown component ${id}`);
    rowEl.appendChild(byId[id]);
  }
  bottom.appendChild(rowEl);
}

function render() {
  followButton.textContent = following ? FOLLOW_TEXT_ON : FOLLOW_TEXT_OFF;
  followButton.disabled = !running;
  followEl.classList.toggle("lab-disabled", !running);
  playButton.classList.toggle("playing", running);
  playButton.setAttribute("aria-label", running ? "Stop" : "Start");
  rainInput.value = String(props.rainProbability);
  if (pulldownSelect) {
    const i = def.pulldown.options.findIndex((o) => o.value === props.template);
    pulldownSelect.value = String(i);
  }
  root.dataset.running = running ? "true" : "false";
}

// ---- The model ------------------------------------------------------------------
function loadModel() {
  if (modelFrame) {
    phone.disconnect();
    modelFrame.remove();
  }
  running = false;
  following = false;
  loads += 1;
  modelFrame = document.createElement("iframe");
  modelFrame.id = "iframe-model";
  modelFrame.title = def.title;
  modelFrame.src = def.modelUrl;
  modelFrame.dataset.load = String(loads);
  modelBox.appendChild(modelFrame);
  const thisPhone = new iframePhone.ParentEndpoint(modelFrame, () => {
    root.dataset.connected = String(loads);
  });
  phone = thisPhone;
  const mine = (fn) => (content) => {
    if (phone === thisPhone) fn(content);
  };
  thisPhone.addListener(
    "play.iframe-model",
    mine(() => {
      running = true;
      render();
      log("StartedModel", propertiesPayload(def.boundProperties, props));
    }),
  );
  thisPhone.addListener(
    "stop.iframe-model",
    mine(() => {
      running = false;
      render();
      log("StoppedModel", propertiesPayload(def.boundProperties, props));
    }),
  );
  // The model's own logs (drawing, wells): passed on, as Lab's iframe model
  // dispatched them to its LogController. These two interactives hide every
  // control that logs, so none is expected.
  thisPhone.addListener("log", mine((c) => c && log(c.action, c.data)));
  // Outputs (month, year) arrive on every tick; the shell keeps the last.
  thisPhone.addListener("tick", mine((c) => (lastOutputs = c && c.outputs ? c.outputs : lastOutputs)));
  thisPhone.addListener("outputs", mine((c) => (lastOutputs = { ...lastOutputs, ...c })));
  thisPhone.addListener("registerScriptingAPIFunc", () => {});
  for (const key of SET_ORDER) thisPhone.post("set", { name: key, value: props[key] });
  // The followRain parameter's initial value, false, runs its onChange.
  thisPhone.post("removeSpotlight");
  render();
}
let lastOutputs = {};

function reloadModel() {
  if (running) phone.post("stop");
  log("ReloadedModel", propertiesPayload(def.boundProperties, props));
  loadModel();
}

playButton.addEventListener("click", () => {
  phone.post(running ? "stop" : "play");
});
resetButton.addEventListener("click", () => reloadModel());

followButton.addEventListener("click", () => {
  if (!running) return;
  log("ButtonClicked", buttonPayload(def.follow.id, followButton.textContent));
  following = !following;
  phone.post(following ? "addRainSpotlight" : "removeSpotlight");
  render();
});

if (pulldownSelect) {
  pulldownSelect.addEventListener("change", () => {
    const option = def.pulldown.options[Number(pulldownSelect.value)];
    props.template = option.value;
    if (def.reloadOnTemplateChange) reloadModel();
    else phone.post("set", { name: "template", value: option.value });
    log("PulldownChanged", pulldownPayload(def.pulldown, option));
  });
}

// The slider: jQuery UI's slidestart / slide / slidestop, from pointer and keys.
let drag = null;
const sliderValue = () => alignSlider(Number(rainInput.value), def.rain.min, def.rain.max, def.rain.steps);
function dragStart() {
  if (drag) return;
  const v = props.rainProbability;
  drag = { startVal: v, minVal: v, maxVal: v, t0: Date.now() };
}
function dragMove() {
  const v = sliderValue();
  if (!drag) dragStart();
  drag.minVal = Math.min(drag.minVal, v);
  drag.maxVal = Math.max(drag.maxVal, v);
  props.rainProbability = v;
  phone.post("set", { name: "rainProbability", value: v });
}
function dragStop() {
  if (!drag) return;
  const d = drag;
  drag = null;
  log(
    "SliderChanged",
    sliderPayload(def.rain, { startVal: d.startVal, minVal: d.minVal, maxVal: d.maxVal, endVal: props.rainProbability, time: (Date.now() - d.t0) / 1000 }),
  );
}
rainInput.addEventListener("pointerdown", dragStart);
rainInput.addEventListener("input", dragMove);
window.addEventListener("pointerup", dragStop);
window.addEventListener("pointercancel", dragStop);
rainInput.addEventListener("keydown", (e) => {
  if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End", "PageUp", "PageDown"].includes(e.key)) dragStart();
});
rainInput.addEventListener("keyup", dragStop);

// ---- Fit: the interactive keeps Lab's aspect ratio inside the frame -------------
function fit() {
  const w = Math.min(window.innerWidth, window.innerHeight * def.aspectRatio);
  root.style.width = `${w}px`;
  root.style.height = `${w / def.aspectRatio}px`;
  // Lab's interactives were authored at the Activity Player's 576 px width.
  root.style.fontSize = `${(w / 576) * 13}px`;
}
window.addEventListener("resize", fit);
fit();

loadModel();
root.dataset.ready = "true";
