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
// Plan 016, unit L6a (section 6b.3 L6a; run.js has what a span depends on): each model load gets a seed, put in the
// water page's URL for patch 0002 (patches/lab/0002-seeded-draws.patch), and logged in `StartedModel`'s data as
// `seed` (an added field: Lab's logs had none). The shell keeps the span's record (seed, template, settings, every
// rain change with its tick, a hash after each tick) by wrapping the model's own `step`, and gives it as
// `window.hazbotRun` {format, build, current(), modelState()}. A record outlives its model's frame until the next span
// starts (a Reset ends a span and replaces the frame), with the state the model had then. With `replayMode=true` in
// this page's URL the shell is a replay instance (`window.hazbotReplay` {ready, load, advance, ticks, checkpoint,
// restore}): it loads a record's model (its seed and template), steps it with the model's own animator step applying
// each rain change at its tick, and keeps checkpoints of everything the next tick depends on (plan 019 N2's members).
// In it Start/Stop, Reset, the rain slider and the pulldown are disabled; "Follow water droplet" stays usable (its
// droplet draws from patch 0002's separate generator); nothing is logged.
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
import { LAB_BUILD, LAB_RUN_FORMAT, createRecorder, createReplay, modelStateOf, recordProblem, recordWithState, withSeed } from "./run.js";

const iframePhone = window.iframePhone;
const params = new URLSearchParams(window.location.search);
const name = params.get("interactive");
// Plan 016, L6a: a replay instance (plan 019 N3's replayMode=true).
const replayMode = params.get("replayMode") === "true";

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
// A replay instance logs nothing (plan 005 R14: the replay is wired to nothing).
const log = (action, data) => {
  if (!replayMode) host.post("log", { action, data });
};

// ---- State ---------------------------------------------------------------------
const props = { ...def.initial };
let running = false;
let following = false;
let phone = null;
let modelFrame = null;
let loads = 0;
// Plan 016, L6a: this load's seed and record (live), the last started span's record with its state (kept across a
// reload until the next span starts), and the loaded replay (replay mode).
let seed = null;
let recorder = null;
let lastRecord = null;
let replay = null;
const modelApp = () => (modelFrame && modelFrame.contentWindow ? modelFrame.contentWindow.APP ?? null : null);
const freshSeed = () => crypto.getRandomValues(new Uint32Array(1))[0];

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
  // In a replay the droplet can be followed once a record is loaded (the model is stepped, never "running").
  const canFollow = replayMode ? replay !== null : running;
  followButton.disabled = !canFollow;
  followEl.classList.toggle("lab-disabled", !canFollow);
  if (replayMode) {
    // Plan 016, L6a (N3): every control that would change the run is disabled in a replay.
    playButton.disabled = true;
    resetButton.disabled = true;
    rainInput.disabled = true;
    if (pulldownSelect) pulldownSelect.disabled = true;
  }
  playButton.classList.toggle("playing", running);
  playButton.setAttribute("aria-label", running ? "Stop" : "Start");
  rainInput.value = String(props.rainProbability);
  if (pulldownSelect) {
    const i = def.pulldown.options.findIndex((o) => o.value === props.template);
    pulldownSelect.value = String(i);
  }
  root.dataset.running = running ? "true" : "false";
  if (replayMode) root.dataset.replayMode = "true";
}

// ---- The model ------------------------------------------------------------------
function loadModel(nextSeed = freshSeed()) {
  if (modelFrame) {
    // Plan 016, L6a: a started span's record outlives its frame, with the state the model reached.
    const app = modelApp();
    if (recorder && recorder.record.started !== null && app) lastRecord = recordWithState(recorder.view(app), modelStateOf(app));
    phone.disconnect();
    modelFrame.remove();
  }
  running = false;
  following = false;
  loads += 1;
  seed = nextSeed;
  const thisRecorder = replayMode ? null : createRecorder({ interactive: name, seed, template: props.template });
  recorder = thisRecorder;
  modelFrame = document.createElement("iframe");
  modelFrame.id = "iframe-model";
  modelFrame.title = def.title;
  modelFrame.src = withSeed(def.modelUrl, seed);
  modelFrame.dataset.load = String(loads);
  modelFrame.dataset.seed = String(seed);
  modelBox.appendChild(modelFrame);
  const thisFrame = modelFrame;
  const thisPhone = new iframePhone.ParentEndpoint(modelFrame, () => {
    root.dataset.connected = String(loads);
    // Plan 016, L6a: record every step of this load's model (the model's own `step`, which the animator calls;
    // patch 0002 has already put its generator around it).
    const app = thisFrame.contentWindow ? thisFrame.contentWindow.APP : null;
    if (thisRecorder && app && !app.hazbotRecorded) {
      app.hazbotRecorded = true;
      const step = app.step;
      app.step = function () {
        thisRecorder.beforeStep(app);
        const out = step.apply(this, arguments);
        thisRecorder.afterStep(app);
        return out;
      };
    }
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
      // Plan 016, L6a: the span's seed, after Lab's own payload.
      const data = { ...propertiesPayload(def.boundProperties, props), seed };
      if (thisRecorder) thisRecorder.start(data);
      log("StartedModel", data);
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
  if (replayMode) return;
  phone.post(running ? "stop" : "play");
});
resetButton.addEventListener("click", () => {
  if (!replayMode) reloadModel();
});

followButton.addEventListener("click", () => {
  if (replayMode ? replay === null : !running) return;
  log("ButtonClicked", buttonPayload(def.follow.id, followButton.textContent));
  following = !following;
  phone.post(following ? "addRainSpotlight" : "removeSpotlight");
  render();
});

if (pulldownSelect) {
  pulldownSelect.addEventListener("change", () => {
    if (replayMode) return;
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
  if (replayMode) return;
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

// ---- Plan 016, L6a: the run hook (run.js) ------------------------------------------
window.hazbotRun = {
  format: LAB_RUN_FORMAT,
  build: LAB_BUILD,
  // The span's record with the model state it reached: this load's once started, else the last started one (ended by
  // a reload); in a replay, what the replay has replayed. Null before the first span.
  current() {
    const app = modelApp();
    if (replayMode) return replay && app ? recordWithState(replay.own, modelStateOf(app)) : null;
    if (recorder && recorder.record.started !== null && app) return recordWithState(recorder.view(app), modelStateOf(app));
    return lastRecord;
  },
  modelState() {
    const app = modelApp();
    return app ? modelStateOf(app) : null;
  },
};

const LOAD_LIMIT_MS = 110_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
if (replayMode) {
  window.hazbotReplay = {
    ready: () => true,
    // Loads the record's model (its seed and template, in a new model frame) and puts its settings at tick 0 on it;
    // null, or why it cannot.
    async load(record) {
      const problem = recordProblem(record);
      if (problem) return problem;
      replay = null;
      props.template = record.template;
      props.rainProbability = record.rainProbability;
      loadModel(record.seed);
      const thisLoad = loads;
      const began = Date.now();
      for (;;) {
        if (loads !== thisLoad) return "the record was loaded again";
        const app = modelApp();
        const rnd = modelFrame.contentWindow ? modelFrame.contentWindow.hazbotRandom : null;
        const loaded = app && app.template === record.template && app.templateData && app.templateData[record.template];
        if (loaded && rnd && rnd.seed === record.seed && root.dataset.connected === String(thisLoad)) break;
        if (Date.now() - began > LOAD_LIMIT_MS) return "the replay's model did not load";
        await sleep(100);
      }
      const app = modelApp();
      const next = createReplay(record, thisLoad);
      const why = next.begin(app);
      if (why) return why;
      replay = next;
      render();
      app.anim.draw();
      return null;
    },
    advance(to, budgetMs) {
      const app = modelApp();
      if (!replay || !app) throw new Error("no record is loaded");
      const p = replay.advance(app, to, budgetMs, () => performance.now());
      props.rainProbability = app.rainProbability;
      render();
      app.anim.draw();
      return p;
    },
    ticks: () => (replay ? replay.ticks() : 0),
    checkpoint() {
      const app = modelApp();
      const rnd = modelFrame && modelFrame.contentWindow ? modelFrame.contentWindow.hazbotRandom : null;
      if (!replay || !app || !rnd) return null;
      return replay.checkpoint(app, rnd.state());
    },
    restore(cp) {
      const app = modelApp();
      const rnd = modelFrame && modelFrame.contentWindow ? modelFrame.contentWindow.hazbotRandom : null;
      if (!replay || !app || !rnd) return "no record is loaded";
      const why = replay.restore(app, cp, (s) => rnd.restore(s));
      if (why) return why;
      // The followed droplet was one of the agents put back: following stops.
      if (following) app.setSpotlight(null);
      following = false;
      props.rainProbability = app.rainProbability;
      render();
      app.anim.draw();
      return null;
    },
  };
  render();
} else {
  loadModel();
}
root.dataset.ready = "true";
