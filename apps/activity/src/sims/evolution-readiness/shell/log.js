// Plan 022 (K8), unit ER2: the shell logs every Evolution Readiness incarnation with one vocabulary.
//
// A classic script, loaded by index.html after the page's markup (so after js/vendor.js, charts.js
// and the incarnation's scripts). It defines `window.ErLog` and, on a page whose model is known,
// installs one logger. Events are posted as LARA `log {action, data}` through the iframe-phone
// endpoint the library already opens (`iframePhone.getIFrameEndpoint()` is a singleton; the
// library's `ui/interactive` initialises it; a post before the handshake is queued by iframe-phone
// and sent on it). This file never initialises the endpoint itself.
//
// The vocabulary is contracts' ER_EVENTS (packages/contracts/src/sims/evolution-readiness.ts, where
// each event's data is listed). Sources:
//  - the library's DOM events, dispatched on `document`: environment-start, -stop, -reset,
//    agent-added, user-removed-agents. environment-step, season-changed and agent-eaten are never
//    logged (nothing per step, per offspring or per pointer move; births, deaths and a model's
//    silent top-ups are state, read in ER3 through the state hook);
//  - the student's presses: a press is a trusted input event (click, mousedown, mouseup,
//    touchstart, touchend, keydown) that is not dispatched while another press's event is (its
//    `eventPhase` is not NONE). An event a script dispatches outside a press (the library's
//    `Interactive.play()` answering the host's `play`) is not a press; an event dispatched inside a
//    press (a model clicking a radio on reset) belongs to that press. A control's `change` is
//    logged only when the student's last press was on that control (see onChange).
//    Everything the library and the models do synchronously while a press is dispatched is that
//    press's: an environment-stop inside a press is `ModelStopped {by: "student"}`, outside one
//    `{by: "model"}`; agent-added inside the press of an add button (or a click on the field in an
//    add button's mode) is `OrganismsAdded`, and outside such a press nothing;
//  - the model's message boxes (helpers.showMessage writes `div.message-box`), seen by a
//    MutationObserver: `MessageShown`.
//
// Plan 025 (K10), unit RP1: every posted event's data also carries
//  - `tick`: the step counter's tick when the event is posted (`hazbotRun.current().tick`, run.js: completed steps
//    since the load or the last reset), a number;
//  - `phase`: "setup" (no ModelStarted yet in this episode, i.e. since the load or the last ModelReset), "running"
//    (the environment runs: between a ModelStarted and the next ModelStopped/ModelReset), or "paused" (started at
//    least once in this episode, not running).
//  With three exceptions: `ModelStarted` carries the phase BEFORE the start ("setup" or "paused"); `ModelStopped`
//  carries "running" (the phase it ends); `ModelReset` carries the phase and the tick from just BEFORE the reset (the
//  tick is read by a capture listener on `window`, which runs before run.js's listener on `document` zeroes it).
//  `ModelLoaded` is tick 0, "setup". Both fields are additive: a stream without them stays valid.
//  One event is added: `FieldPressed {x, y}` (environment coordinates, rounded like `point()`), posted at the close
//  of a press whose event is a `click` or a `touchstart` on the field (the library set `envX`/`envY` on it) when that
//  press posted NO other event (no OrganismsAdded, AgentInspected, AgentCarried, ToolSelected, MessageClosed,
//  ControlChanged, ModelStarted, …): the hawk's strike, and any other press on the field that changed nothing logged.
//  SHELL_VERSION stays "022-ER2" (fixtures pin it).
//
// Plan 025 (BG3, BG2), unit RP8: a state reading. `ModelStarted`, `ModelStopped` (student or model) and `ModelReset`
// data also carry `state`, the shell's `hazbotRun.modelState()` (run.js: `{model, date, season, running, counts,
// settings}`, about 400 bytes) at that moment, so a run's card can say what was on the field and the controls' values
// at the first Start (BG2's setup line, features/saved-runs.ts reads the run's ModelStarted data) and what was on the
// field at each stop (its outcome line reads the stop's data; run-record.ts `erReadingOf`). For `ModelReset` it is the
// state BEFORE the reset: the library's `Environment.prototype.reset` stops the model, removes every agent and sets the
// date to 0 BEFORE it dispatches `environment-reset`, so `install` wraps that method (once) and the logger reads the
// state on entry (`beforeReset`); a reset that did not come through the method carries no `state`. ModelStopped's
// reading is taken when `environment-stop` is dispatched, which `reset` does first, before any agent is removed.
// Additive: with no `options.getState` (shell/log.test.ts's older cases) no event carries `state`. Nothing per step.
//
// Plan 028, unit SB (docs/completion/028-SB.md; the storyboard's views for Evolution Readiness, docs/handoff/
// 025-storyboard-for-evolution-readiness.md): a graph history. `ModelStopped` and `ModelReset` data also carry `graph`,
// what the page's charts (charts.js, `window.hazbotGraph.get()`) held at each whole second of model time since the
// episode began (`graphHistory` below; reset with the episode), so a saved run's storyboard card can draw each chart
// at any moment of the run. A reset's is read on entry to the library's reset, with its `state`. Additive: with no
// `options.getGraph` no event carries `graph`; a page with no chart gives none. Read-only: nothing it does touches
// the model, its random draws or its hashes.
//
// `create(options)` makes a logger without installing it, for shell/log.test.ts (jsdom, synthetic
// events: `acceptSynthetic: true` lets an untrusted event that is not inside another stand for a
// trusted press). `options.getTick () -> number` gives the tick (0 without it); `install` reads
// `window.hazbotRun.current().tick`.
(function (root) {
  "use strict";

  // `build` (plan 022 K10): "er/<pin sha, 7>+<patch count>+<shell version>". shell/log.test.ts holds
  // the pin to upstream.lock.json and the count to patches/evolution-readiness/; a unit that adds a
  // patch changes PATCH_COUNT here.
  var PIN = "867018e";
  var PATCH_COUNT = 5; // ER6 added 0002, ER7 0003 (was 1); 0004 (the rabbit models' arrow press, 2026-12-10, at the owner's word) made it 4 (was 3); 0005 (the hawk's timers by step, plan 025 RP2) made it 5 (was 4); the fixtures captured before it keep "+1": they are records, compared with nothing live
  var SHELL_VERSION = "022-ER2";
  var BUILD = "er/" + PIN + "+" + PATCH_COUNT + "+" + SHELL_VERSION;

  var PRESS_TYPES = ["click", "mousedown", "mouseup", "touchstart", "touchend", "keydown", "change"];
  var ENV = {
    start: "environment-start",
    stop: "environment-stop",
    reset: "environment-reset",
    added: "agent-added",
    removed: "user-removed-agents"
  };

  function speciesName(species) {
    return species && typeof species.speciesName === "string" ? species.speciesName : null;
  }

  function point(loc) {
    return loc ? { x: Math.round(loc.x), y: Math.round(loc.y) } : null;
  }

  // Plan 030 ER2 (the owner's round-6 EA-E-inspect = fund): on these models `AgentInspected` also carries `at`, the
  // organism's own location (`point(agent.getLocation())`, rounded like AgentCarried's `from` and `to`), so a reader can
  // tell the same plant across two inspections (the library gives an organism no id; a plant moves only when carried,
  // and AgentCarried names where from and where to). Nothing else changes; no other model's record changes.
  var INSPECT_AT_MODELS = ["three-sunlight"];

  // An agent's properties as plain data: strings, booleans, finite numbers, null.
  function plainProperties(props) {
    var out = {};
    if (!props) return out;
    Object.keys(props).forEach(function (k) {
      var v = props[k];
      if (v === null || typeof v === "string" || typeof v === "boolean") out[k] = v;
      else if (typeof v === "number") out[k] = isFinite(v) ? v : null;
    });
    return out;
  }

  // The words of a message box, without its Ok button; a <br> is a line break.
  function messageText(box) {
    var copy = box.cloneNode(true);
    var buttons = copy.querySelectorAll(".button");
    for (var i = 0; i < buttons.length; i++) buttons[i].parentNode.removeChild(buttons[i]);
    var brs = copy.querySelectorAll("br");
    for (var j = 0; j < brs.length; j++) brs[j].parentNode.replaceChild(copy.ownerDocument.createTextNode("\n"), brs[j]);
    return copy.textContent.trim();
  }

  function seedOf(raw) {
    if (raw == null || !/^\d{1,10}$/.test(String(raw))) return null;
    var n = Number(raw);
    return n <= 4294967295 ? n : null;
  }

  function closest(el, selector) {
    while (el && el.nodeType === 1) {
      if (el.matches(selector)) return el;
      el = el.parentElement;
    }
    return null;
  }

  // The library's add buttons (ui/add-organism-button: div.button with an <img>, not a remove button), in toolbar order.
  function addButtons(doc) {
    var all = doc.querySelectorAll(".toolbar > .button");
    var out = [];
    for (var i = 0; i < all.length; i++) {
      var b = all[i];
      if (b.classList.contains("no-button")) continue;
      for (var c = b.firstElementChild; c; c = c.nextElementSibling) {
        if (c.tagName === "IMG") {
          out.push(b);
          break;
        }
      }
    }
    return out;
  }

  function toolOf(state) {
    if (state === "info-tool") return "info";
    if (state === "carry-tool") return "carry";
    return "none";
  }

  // options: {window, post(action, data), getEnv() -> the model's Environment or null, model, seed,
  //           acceptSynthetic}
  function create(options) {
    var win = options.window;
    var doc = win.document;
    var post = options.post;
    var getEnv = options.getEnv || function () { return win.model && win.model.env ? win.model.env : null; };
    var acceptSynthetic = Boolean(options.acceptSynthetic);
    var getTick = options.getTick || function () { return 0; };
    // Plan 025 (BG3), unit RP8: the state reading, or null (no `state` field) without the option.
    var getState = typeof options.getState === "function" ? options.getState : null;
    var resetState = null;
    // Plan 028, unit SB: the graph history, or null (no `graph` field) without the option.
    var getGraph = typeof options.getGraph === "function" ? options.getGraph : null;
    var resetGraph = null;

    var running = false;
    var press = null;
    var carrying = null;
    var lastPressTarget = null;
    var speedKnown = null;
    var observer = null;
    var loadedSent = false;
    var listeners = [];
    // Plan 025 (K10): started at least once in this episode; the press being closed (it counts what it posts); the
    // tick and phase just before a reset.
    var started = false;
    var closing = null;
    var beforeReset = null;
    // Plan 025, unit RP3: a carry drop (the release that logged AgentCarried) was the last press; the browser's `click`
    // that follows it on the field is part of that drag, not a FieldPressed.
    var afterDrop = false;

    function tickNow() {
      var t = Number(getTick());
      return isFinite(t) ? t : 0;
    }

    function phaseNow() {
      return running ? "running" : started ? "paused" : "setup";
    }

    // Plan 025 (BG3): `data` with `state` added when there is a reading (never throws: a failed read adds nothing).
    function withState(data, state) {
      if (state === undefined) {
        if (!getState) return data;
        try {
          state = getState();
        } catch (e) {
          state = null;
        }
      }
      if (state === null || state === undefined || typeof state !== "object") return data;
      var out = {};
      Object.keys(data).forEach(function (k) { out[k] = data[k]; });
      out.state = state;
      return out;
    }

    // Plan 028, unit SB: `data` with `graph` added when there is a history (never throws: a failed read adds nothing).
    function withGraph(data, graph) {
      if (graph === undefined) {
        if (!getGraph) return data;
        try {
          graph = getGraph();
        } catch (e) {
          graph = null;
        }
      }
      if (graph === null || graph === undefined || typeof graph !== "object") return data;
      var out = {};
      Object.keys(data).forEach(function (k) { out[k] = data[k]; });
      out.graph = graph;
      return out;
    }

    // Called by the reset wrapper (install) on entry to Environment.prototype.reset, before the field is cleared.
    function readBeforeReset() {
      if (getGraph) {
        try {
          resetGraph = getGraph();
        } catch (e) {
          resetGraph = null;
        }
      }
      if (!getState) return;
      try {
        resetState = getState();
      } catch (e) {
        resetState = null;
      }
    }

    // `stamp`: {tick, phase} to use instead of the current ones.
    function log(action, data, stamp) {
      var out = {};
      var d = data || {};
      Object.keys(d).forEach(function (k) { out[k] = d[k]; });
      out.tick = stamp ? stamp.tick : tickNow();
      out.phase = stamp ? stamp.phase : phaseNow();
      if (press) press.logged += 1;
      if (closing) closing.logged += 1;
      post(action, out);
    }

    function listen(target, type, fn, capture) {
      target.addEventListener(type, fn, capture);
      listeners.push([target, type, fn, capture]);
    }

    function envState(env) {
      return env && typeof env.currentState === "string" ? env.currentState : null;
    }

    function speedSlider() {
      return doc.getElementById("speed-slider");
    }

    // ---- presses ---------------------------------------------------------------------------------

    function addButtonIndex(button) {
      var list = addButtons(doc);
      var i = list.indexOf(button);
      return i < 0 ? null : "add-" + (i + 1);
    }

    function openPress(e) {
      var env = getEnv();
      // The speed slider's value as the press finds it, the first time there is one (the library builds it in the
      // model's window.onload, which may come after ModelLoaded).
      var slider = speedSlider();
      if (slider && speedKnown === null) speedKnown = slider.value;
      var target = e.target && e.target.nodeType === 1 ? e.target : null;
      var toolbarButton = target ? closest(target, ".toolbar > .button") : null;
      press = {
        event: e,
        type: e.type,
        state: envState(env),
        addButton: e.type === "click" && toolbarButton ? addButtonIndex(toolbarButton) : null,
        modalButton: e.type === "click" && envState(env) === "Add Agents" ? addButtonIndex(doc.querySelector(".toolbar > .button.modal-active")) : null,
        added: [],
        logged: 0,
        afterDrop: e.type === "click" && afterDrop
      };
      // Only the click right after the drop's release is the drag's (a later press starts a new gesture).
      if (e.type !== "mouseup" && e.type !== "touchend") afterDrop = false;
      if (!target) return;
      if (e.type === "click") {
        var message = closest(target, ".message-box .button");
        if (message) log("MessageClosed", {});
        var control = closest(target, 'button[data-testid], [role="button"][data-testid]');
        if (control && !closest(control, ".toolbar")) {
          var label = control.getAttribute("aria-label") || control.textContent.trim();
          log("ControlChanged", { id: control.getAttribute("data-testid"), value: label });
        }
      }
    }

    // A control's `change` is the browser's answer to a press, not a press: the browser fires it, trusted, even when
    // a script clicked the control (a model clicks a radio on reset). It is the student's only when the student's
    // last press was on that control (or, for a radio, on one of its group: the arrow keys move the choice).
    function onChange(e) {
      var input = e.target && e.target.nodeType === 1 ? closest(e.target, "input[data-testid], select[data-testid]") : null;
      var last = lastPressTarget;
      if (!input || !last || last.nodeType !== 1) return;
      var label = closest(last, "label");
      var same = input === last || input.contains(last) || (label !== null && label.control === input);
      var group = input.type === "radio" && input.name && last.name === input.name;
      if (!same && !group) return;
      var id = input.getAttribute("data-testid");
      if (input.type === "radio") {
        if (input.checked) log("ControlChanged", { id: id, value: true });
      } else if (input.type === "checkbox") {
        log("ControlChanged", { id: id, value: input.checked });
      } else {
        log("ControlChanged", { id: id, value: input.value });
      }
    }

    function closePress() {
      var p = press;
      press = null;
      if (!p) return;
      closing = p;
      try {
        closePressNow(p);
      } finally {
        closing = null;
      }
      // Plan 025 (K10): a press on the field that posted nothing else; never the click that ends a carry drag (RP3).
      var ev = p.event;
      var dropClick = p.type === "click" && p.afterDrop;
      if (!dropClick && (p.type === "click" || p.type === "touchstart") && p.logged === 0 && typeof ev.envX === "number" && typeof ev.envY === "number") {
        log("FieldPressed", point({ x: ev.envX, y: ev.envY }));
      }
    }

    function closePressNow(p) {
      var env = getEnv();
      var e = p.event;
      // Agents the student added: a scatter button's press, or a click on the field in an add button's mode.
      var button = p.addButton || (typeof e.envX === "number" && p.state === "Add Agents" ? p.modalButton : null);
      if (button && p.added.length > 0) {
        var bySpecies = [];
        var counts = {};
        p.added.forEach(function (name) {
          if (!Object.prototype.hasOwnProperty.call(counts, name)) {
            counts[name] = 0;
            bySpecies.push(name);
          }
          counts[name] += 1;
        });
        bySpecies.forEach(function (name) {
          log("OrganismsAdded", { species: name, count: counts[name], button: button });
        });
      }
      if (env) {
        // The info tool on an organism: the library's own hit test, at the point it computed (envX, envY).
        if ((p.type === "click" || p.type === "touchstart") && p.state === "info-tool" && typeof e.envX === "number" && typeof env.getAgentAt === "function") {
          var agent = env.getAgentAt(e.envX, e.envY);
          if (agent) {
            var inspected = {
              species: speciesName(agent.species),
              properties: plainProperties(typeof agent.getAllProperties === "function" ? agent.getAllProperties() : null)
            };
            if (INSPECT_AT_MODELS.indexOf(options.model) >= 0 && typeof agent.getLocation === "function") inspected.at = point(agent.getLocation());
            log("AgentInspected", inspected);
          }
        }
        // The carry tool: picked up on a press, dropped on a later one.
        if ((p.type === "mousedown" || p.type === "touchstart") && p.state === "carry-tool" && env.carriedAgent && !carrying) {
          carrying = { agent: env.carriedAgent, from: point(env._agentOrigin || env.carriedAgent.getLocation()) };
        } else if ((p.type === "mouseup" || p.type === "touchend") && carrying && !env.carriedAgent) {
          log("AgentCarried", { species: speciesName(carrying.agent.species), from: carrying.from, to: point(carrying.agent.getLocation()) });
          carrying = null;
          afterDrop = true;
        }
        var before = toolOf(p.state);
        var after = toolOf(envState(env));
        if (before !== after) log("ToolSelected", { tool: after });
      }
      // The speed slider (ui/ppslider sets its hidden input on release, through jQuery, which fires no native event).
      var slider = speedSlider();
      if (slider && speedKnown !== null && slider.value !== speedKnown) {
        speedKnown = slider.value;
        var n = Number(slider.value);
        log("ControlChanged", { id: "speed-slider", value: isFinite(n) ? n : slider.value });
      }
    }

    function onCapture(e) {
      // The press's own event, or any event dispatched while the press's event is still being dispatched (a script's
      // click inside a handler, and the trusted `change` that click makes the browser fire): it belongs to the press.
      if (press && (e === press.event || press.event.eventPhase !== 0)) return;
      // Otherwise whatever press was open has ended (its dispatch is over; a handler may have stopped its propagation).
      if (press) closePress();
      // Dispatched by a script outside any press: no press (unless a test lets it stand for one).
      if (e.isTrusted !== true && !acceptSynthetic) return;
      if (e.type === "change") return onChange(e);
      lastPressTarget = e.target;
      openPress(e);
      var opened = press;
      win.setTimeout(function () {
        if (press === opened) closePress();
      }, 0);
    }

    function onBubble(e) {
      if (press && e === press.event) closePress();
    }

    // ---- the library's events ----------------------------------------------------------------------

    function onStart() {
      if (running) return;
      var stamp = { tick: tickNow(), phase: phaseNow() };
      running = true;
      started = true;
      log("ModelStarted", withState({}), stamp);
    }

    function onStop() {
      if (!running) return;
      running = false;
      log("ModelStopped", withGraph(withState({ by: press ? "student" : "model" })), { tick: tickNow(), phase: "running" });
    }

    // Capture on `window`: before any listener on `document` (run.js's, which zeroes the tick) sees the reset.
    function onResetCapture() {
      beforeReset = { tick: tickNow(), phase: phaseNow() };
    }

    function onReset() {
      var stamp = beforeReset || { tick: tickNow(), phase: phaseNow() };
      beforeReset = null;
      // Plan 025 (BG3): the reading taken on entry to the library's reset (null: none, no `state`).
      var state = resetState;
      resetState = null;
      // Plan 028, unit SB: the graph history taken with it (null: none, no `graph`).
      var graph = resetGraph;
      resetGraph = null;
      running = false;
      started = false;
      carrying = null;
      afterDrop = false;
      var resetData = getState ? withState({}, state) : {};
      log("ModelReset", getGraph ? withGraph(resetData, graph) : resetData, stamp);
    }

    function onAdded(e) {
      if (!press) return;
      var agent = e.detail && e.detail.agent;
      press.added.push(speciesName(agent && agent.species));
    }

    function onRemoved(e) {
      log("OrganismsRemoved", { species: speciesName(e.detail && e.detail.species) });
    }

    function watchMessages() {
      if (typeof win.MutationObserver !== "function" || !doc.body) return;
      observer = new win.MutationObserver(function (records) {
        records.forEach(function (r) {
          for (var i = 0; i < r.addedNodes.length; i++) {
            var node = r.addedNodes[i];
            if (node.nodeType === 1 && node.classList.contains("message-box")) log("MessageShown", { text: messageText(node) });
          }
        });
      });
      observer.observe(doc.body, { childList: true, subtree: true });
    }

    function loaded() {
      if (loadedSent) return;
      loadedSent = true;
      var slider = speedSlider();
      speedKnown = slider ? slider.value : null;
      log("ModelLoaded", { model: options.model, seed: seedOf(options.seed), build: BUILD }, { tick: 0, phase: "setup" });
    }

    // Posts ModelLoaded once the model's environment exists (the models build it in their window.onload,
    // after their images preload), checking every 100 ms for at most 60 s.
    function whenLoaded() {
      var tries = 0;
      (function check() {
        if (loadedSent) return;
        if (getEnv()) return loaded();
        if (++tries <= 600) win.setTimeout(check, 100);
      })();
    }

    function attach() {
      PRESS_TYPES.forEach(function (type) {
        listen(win, type, onCapture, true);
        listen(win, type, onBubble, false);
      });
      listen(doc, ENV.start, onStart, false);
      listen(doc, ENV.stop, onStop, false);
      listen(win, ENV.reset, onResetCapture, true);
      listen(doc, ENV.reset, onReset, false);
      listen(doc, ENV.added, onAdded, false);
      listen(doc, ENV.removed, onRemoved, false);
      watchMessages();
    }

    function detach() {
      listeners.forEach(function (l) { l[0].removeEventListener(l[1], l[2], l[3]); });
      listeners = [];
      if (observer) observer.disconnect();
      observer = null;
    }

    return { attach: attach, detach: detach, loaded: loaded, whenLoaded: whenLoaded, beforeReset: readBeforeReset };
  }

  // ---- Plan 028, unit SB: the graph history ------------------------------------------------------------------------
  //
  // `graphHistory(read)`: `read()` gives the charts as charts.js's hook does (`er-charts/1`: {charts: [{id, kind,
  // region, title, xTitle, yTitle, axis, categories, series: [{name, label, token, values, bars}]}]}) or null.
  // `sample(tick)` after each completed step takes one sample per whole second of model time (the second of tick t is
  // floor(t * 54.5 / 1000), run-record.ts ER_MS_PER_TICK; tick 1 is second 0): per chart, per series, a line's latest
  // finite value (null when none) or a bar chart's row values. `reset()` empties it (a new episode). `read()` gives
  //   {format: "er-graph-history/1", charts: [{id, kind, region, title, xTitle, yTitle, categories,
  //    series: [{name, label, token, bars}]}], samples: [[second, [[value per series] per chart]], ...]}
  // or null before the first sample. The chart descriptions are the latest sample's. Past MAX_SAMPLES samples, every
  // other one is dropped (the stride doubles), so a long episode stays small; a reader takes the latest sample at or
  // before a second.
  var MS_PER_TICK_X10 = 545;
  var MAX_SAMPLES = 400;
  function secondOfTick(tick) {
    return Math.floor((tick * MS_PER_TICK_X10) / 10000);
  }
  function graphHistory(read) {
    var charts = null;
    var samples = [];
    var stride = 1;
    var last = -1;
    function lastFinite(values) {
      for (var i = values.length - 1; i >= 0; i--) if (typeof values[i] === "number" && isFinite(values[i])) return values[i];
      return null;
    }
    function num(v) {
      return typeof v === "number" && isFinite(v) ? v : null;
    }
    return {
      reset: function () {
        charts = null;
        samples = [];
        stride = 1;
        last = -1;
      },
      sample: function (tick) {
        var s = secondOfTick(tick);
        if (s === last || s % stride !== 0) return;
        var snap = null;
        try {
          snap = read();
        } catch (e) {
          snap = null;
        }
        if (!snap || !Array.isArray(snap.charts) || snap.charts.length === 0) return;
        last = s;
        charts = snap.charts.map(function (c) {
          return {
            id: String(c.id),
            kind: c.kind === "line" ? "line" : "bars",
            region: c.region === "top" || c.region === "bottom" ? c.region : null,
            title: typeof c.title === "string" ? c.title : "",
            xTitle: typeof c.xTitle === "string" ? c.xTitle : "",
            yTitle: typeof c.yTitle === "string" ? c.yTitle : "",
            categories: Array.isArray(c.categories) ? c.categories.map(String) : [],
            series: (Array.isArray(c.series) ? c.series : []).map(function (x) {
              return { name: String(x.name), label: typeof x.label === "string" ? x.label : "", token: typeof x.token === "string" ? x.token : null, bars: Array.isArray(x.bars) ? JSON.parse(JSON.stringify(x.bars)) : null };
            })
          };
        });
        samples.push([s, snap.charts.map(function (c) {
          return (Array.isArray(c.series) ? c.series : []).map(function (x) {
            var values = Array.isArray(x.values) ? x.values : [];
            return c.kind === "line" ? lastFinite(values) : values.map(num);
          });
        })]);
        if (samples.length > MAX_SAMPLES) {
          stride *= 2;
          samples = samples.filter(function (x) { return x[0] % stride === 0; });
        }
      },
      read: function () {
        if (charts === null) return null;
        return JSON.parse(JSON.stringify({ format: "er-graph-history/1", charts: charts, samples: samples }));
      }
    };
  }

  // The page's logger: only on a page whose model is known (the shell wrote the library), through the
  // library's iframe-phone endpoint.
  function install(win) {
    var shell = win.ErShell;
    if (!shell || !shell.ok || !win.iframePhone || typeof win.iframePhone.getIFrameEndpoint !== "function") return null;
    // Plan 025, unit RP3: a replay instance (`replayMode=true`) posts nothing.
    if (shell.replayMode) return null;
    var endpoint = win.iframePhone.getIFrameEndpoint();
    // Plan 028, unit SB: the graph history, sampled after each counted step (run.js `onStep`) and emptied at a reset
    // (as run.js zeroes its tick). Only where run.js installed its hook and charts.js its reader.
    var run = win.ErRun && win.ErRun.run;
    var history = run && typeof run.onStep === "function" ? graphHistory(function () { return win.hazbotGraph && typeof win.hazbotGraph.get === "function" ? win.hazbotGraph.get() : null; }) : null;
    if (history) {
      run.onStep(history.sample);
      win.document.addEventListener("environment-reset", history.reset, false);
    }
    var logger = create({
      window: win,
      model: shell.model,
      seed: shell.seed,
      getTick: function () { return win.hazbotRun && typeof win.hazbotRun.current === "function" ? win.hazbotRun.current().tick : 0; },
      // Plan 025 (BG3), unit RP8: the state reading at a start, a stop and (taken on entry to the library's reset) a reset.
      getState: function () {
        if (!(win.hazbotRun && typeof win.hazbotRun.modelState === "function")) return null;
        var st = win.hazbotRun.modelState();
        // Per-box places (run.js `places()`), beside the state; modelState() itself is unchanged (its digests are pinned).
        var pl = st && typeof win.hazbotRun.places === "function" ? win.hazbotRun.places() : null;
        if (pl) { var copy = {}; for (var k in st) if (Object.prototype.hasOwnProperty.call(st, k)) copy[k] = st[k]; copy.places = pl; return copy; }
        return st;
      },
      // Plan 028, unit SB: the graph history (below), when the page has the state hook's step listeners.
      getGraph: history ? history.read : undefined,
      post: function (action, data) { endpoint.post("log", { action: action, data: data }); }
    });
    logger.attach();
    logger.whenLoaded();
    wrapReset(win, logger);
    return logger;
  }

  // Plan 025 (BG3), unit RP8: wraps the library's Environment.prototype.reset (once) so that the logger reads the state
  // before the method clears the field. The method's behaviour is unchanged (same arguments, same return).
  function wrapReset(win, logger) {
    var Environment;
    try {
      Environment = typeof win.require === "function" ? win.require("models/environment") : null;
    } catch (e) {
      return false;
    }
    var proto = Environment && Environment.prototype;
    if (!proto || typeof proto.reset !== "function" || proto.reset.__erLogged) return false;
    var reset = proto.reset;
    proto.reset = function () {
      logger.beforeReset();
      return reset.apply(this, arguments);
    };
    proto.reset.__erLogged = true;
    return true;
  }

  root.ErLog = { BUILD: BUILD, PIN: PIN, PATCH_COUNT: PATCH_COUNT, SHELL_VERSION: SHELL_VERSION, create: create, install: install, wrapReset: wrapReset, graphHistory: graphHistory, secondOfTick: secondOfTick };
  if (root.document && root.ErShell) root.ErLog.logger = install(root);
})(window);
