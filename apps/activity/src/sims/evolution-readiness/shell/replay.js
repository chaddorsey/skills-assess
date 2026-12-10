// Plan 025 (K6, K9, BG8), unit RP3: the replayer of every Evolution Readiness incarnation, the shell's (no patch;
// vendor.js is never touched: the library is wrapped here, at load, as random.js and run.js wrap it).
//
// A classic script, loaded by index.html right after record.js. It does something only in a frame opened with
// `replayMode=true` (shell.js: `ErShell.replayMode`); there it puts on the page
//
//   window.hazbotReplay = {ready(), load(record), advance(to, budgetMs), ticks(), read()}
//
// and changes the page so that only the replayer moves the model:
//  - the library's run loop never runs: `Environment.prototype.start` is wrapped to set `_isRunning = true` and
//    dispatch the START event exactly as the original does, and to schedule no `setTimeout` loop. Ticks advance only
//    through `advance`, which calls `env.step()` itself (random.js and run.js have wrapped the prototype's step, so a
//    replayed step draws from the model's generator and counts a tick, as a live one does);
//  - a student's own presses do not reach the model: a capture listener on `window` stops (stopImmediatePropagation
//    and preventDefault) every TRUSTED press, key, move, change or input event whose target is on the toolbar, the
//    field (`#environment`), the speed slider or a page control (button, input, select, label, `[data-testid]`),
//    unless the replayer is dispatching (the browser's own `input`/`change` after a synthesized click on a radio are
//    let through). Viewing controls that touch no model state stay usable: `chart-visibility` (shows or hides the
//    chart) and `fullscreen-button`. Everything else is blocked (`make-graph` is not a viewing control: it sets
//    `model.startData`). The page also gets `data-er-replay="true"` on <html>;
//  - log.js posts nothing and record.js records nothing (both check `ErShell.replayMode` at install).
//
// The API (the host's contract: packages/sim-host/src/bridge/run.ts, `SimRunHook.replay`):
//  - `ready()`: true once the model's environment, its view and the toolbar's Reset button exist.
//  - `load(record)` -> Promise<null | reason>. The record is shell/record.js's `{format: "er-record/1", model, seed,
//    build, start: {via, rng, settings}, inputs, ticks, hashEvery, hashes, startHash, ...}`. Refused (a reason
//    string) when the format, the model (this page's), the seed (this page's `hazbotRandom.seed`: the host opens the
//    frame with `seed=<record.seed>`) or the build (ErLog.BUILD) differs, or the record is malformed. Then it brings
//    the page to the record's tick 0:
//      via "load", on a fresh instance: nothing to do (the page IS a fresh load with the seed);
//      via "reset" (BG8): the controls are set to `start.settings`, the generators restored to `start.rng`, and the
//        Reset press is synthesized (a click on the toolbar's Reset, inside `hazbotRandom.asInput`, as a trusted press
//        draws);
//      on an instance that has already loaded and advanced (the shared viewer's backward seek, features/replay.ts
//        `driveTo`, calls `load` again on the SAME instance): a rewind. via "reset" is the BG8 path above. via "load":
//        the controls are set to `start.settings`, the generators are set to {model: anything, input: the model
//        generator's state at page start-up} and the Reset press is synthesized inside `asInput`, so that a model
//        whose reset re-runs its start-up placement draws what the start-up drew; then the generators are restored to
//        `start.rng`, and the state a Reset leaves behind (record.js snapshotState: the season, the date, the cells'
//        primitive properties, the model object's primitive flags) is put back as the fresh page had it (taken at
//        the first load; a Reset does not clear the cells' `num agents` or `food`, nor a model's own flags).
//      via "reset" with `start.leftover` (record.js: what the live Reset left behind that a fresh page lacks): after
//        the synthesized Reset the same fresh state is put back and `leftover` laid over it.
//    In every case the state hash (record.js's FNV-1a over every organism and both generator states) must then equal
//    the record's `startHash`, else `load` answers why ("... is not the record's ...") and the replay is not used. A
//    rewind is therefore exact as far as the hash sees, or refused: never faked.
//  - `advance(to, budgetMs)` -> `{ticks, firstDifference: {tick, recorded, replayed} | null, reason: string | null}`.
//    `to` is clamped to `record.ticks`. For each tick: every input whose `tick` equals the current tick is applied in
//    recorded order, THEN the environment steps; it stops when `ticks === to`, when `budgetMs` is used (always at
//    least one tick when one is due), or at the first recorded hash that differs (`firstDifference`; the replay then
//    stays stopped for good). Inputs stamped with tick `to` are applied only when going on past `to`, except those
//    stamped `record.ticks` (made after the last step), which are applied when `to === record.ticks` is reached. A
//    target that does not resolve stops the replay for good with a `reason` (also in `read()`).
//  - Before a field input the field's picture is drawn up to the model (syncView: the library's hit test reads it).
//  - Applying an input: its target is resolved (`"field"`: the library's view element, `env.getView().view`; else
//    `document.querySelector(target)`); `env._isRunning` is set to the input's recorded `running`; the event is built
//    with `bubbles: true, cancelable: true`:
//      mouse (mousedown, mouseup, click, mousemove): on the field, `pageX`/`pageY` are given as own properties of the
//        event so that the library's `(pageX - rect.x) / scale` (EnvironmentView.addMouseHandlers) gives back the
//        recorded environment point exactly (fieldPage below; clientX/Y = page - scroll); elsewhere the point at the
//        recorded fractions of the target's rectangle;
//      touch (touchstart, touchend, touchmove): a TouchEvent with one Touch at that point when the browser can
//        construct both (Chrome can), else the replay stops with a reason;
//      key (keydown, keyup): a KeyboardEvent with the recorded `key` and `code` (no model or library handler reads
//        keyCode or which: checked in upstream/evolution-readiness/interactives and vendor.js);
//      change, input: the SKIP RULE: if the browser itself already fired that event type on that control while the
//        replayer dispatched the current press (a synthesized click on a radio or checkbox makes the browser fire its
//        own input and change), the recorded one is skipped (RP1's open risk 1). Otherwise the control is set to the
//        recorded value (a radio's or checkbox's `checked`, else `value`) when it differs, and the event dispatched.
//    and dispatched inside `hazbotRandom.asInput` iff `ErRandom.isPress(type, target)` (so its handlers draw what a
//    trusted press drew), otherwise bare.
//  - `ticks()`: the ticks this replay has completed since its record's start.
//  - `read()`: this instance's own record of what it did: `{format, model, seed, build, ticks, hashEvery, hashes,
//    startHash, inputs (the inputs applied, each as recorded plus `skipped: true` for one the skip rule skipped),
//    firstDifference, reason}`, plain data, for the saved-runs member's sameRecord check.
//
// `create(options)` makes a replayer without installing anything, for shell/replay.test.ts.
(function (root) {
  "use strict";

  var FORMAT = "er-record/1";
  var GUARDED_TYPES = ["click", "dblclick", "mousedown", "mouseup", "mousemove", "touchstart", "touchend", "touchmove", "pointerdown", "pointerup", "keydown", "keyup", "keypress", "change", "input", "contextmenu"];
  var GUARDED = ".toolbar, #environment, .pp-slider, button, input, select, label, textarea, [data-testid], [role=\"button\"]";
  var VIEWING = '[data-testid="chart-visibility"], [data-testid="fullscreen-button"]';
  var MOUSE = { mousedown: true, mouseup: true, click: true, mousemove: true, dblclick: true };
  var TOUCH = { touchstart: true, touchend: true, touchmove: true };
  var KEYS = { keydown: true, keyup: true };
  var VALUES = { change: true, input: true };

  function closest(el, selector) {
    while (el && el.nodeType === 1) {
      if (el.matches(selector)) return el;
      el = el.parentElement;
    }
    return null;
  }

  function isObj(x) {
    return typeof x === "object" && x !== null && !Array.isArray(x);
  }

  function nonNegInt(x) {
    return typeof x === "number" && isFinite(x) && x >= 0 && Math.floor(x) === x;
  }

  function copy(x) {
    return x === undefined ? null : JSON.parse(JSON.stringify(x));
  }

  // A page coordinate P with (P - origin) / scale === v exactly (the library's arithmetic), when one is found: the
  // nearest whole pixel first (a trusted pointer's page point is a whole pixel, so on the recording's own geometry
  // that is the recorded one), then the exact product, then its neighbours in the last place.
  function fieldPage(v, origin, scale) {
    var p = origin + v * scale;
    var tries = [Math.round(p), p];
    for (var k = 1; k <= 64; k++) {
      tries.push(p + k * Math.abs(p) * 1.1102230246251565e-16);
      tries.push(p - k * Math.abs(p) * 1.1102230246251565e-16);
    }
    for (var i = 0; i < tries.length; i++) {
      if ((tries[i] - origin) / scale === v) return { page: tries[i], exact: true };
    }
    return { page: p, exact: false };
  }

  function validRecord(r) {
    if (!isObj(r)) return "the record is not an object";
    if (!Array.isArray(r.inputs)) return "the record has no inputs list";
    if (!nonNegInt(r.ticks)) return "the record's ticks is not a whole number";
    if (!Array.isArray(r.hashes)) return "the record has no hashes list";
    if (!nonNegInt(r.hashEvery) || r.hashEvery === 0) return "the record's hashEvery is not a positive whole number";
    if (!isObj(r.start) || (r.start.via !== "load" && r.start.via !== "reset")) return "the record has no start";
    if (!isObj(r.start.rng) || typeof r.start.rng.model !== "number" || typeof r.start.rng.input !== "number") return "the record's start has no generator states";
    for (var i = 0; i < r.inputs.length; i++) {
      var input = r.inputs[i];
      if (!isObj(input) || !nonNegInt(input.tick) || typeof input.type !== "string" || typeof input.target !== "string") return "input " + i + " is malformed";
      if (input.tick > r.ticks) return "input " + i + " is stamped after the record's last tick";
      if (i > 0 && input.tick < r.inputs[i - 1].tick) return "the inputs are not in tick order (input " + i + ")";
    }
    return null;
  }

  // options: {window, model, seed () -> number|null, build () -> string|null, getEnv () -> Environment|null,
  //           rng: {state () -> {model, input}, restore (st), asInput (fn)}, startState: {model, input} (the
  //           generators at page start-up), isPress (type, el) -> boolean, hash () -> uint32, now () -> ms,
  //           getModel () -> window.model|null, snapshotState, restoreState (record.js's)}
  function create(options) {
    var win = options.window;
    var doc = win.document;
    var getEnv = options.getEnv;
    var rng = options.rng;
    var now = options.now || function () { return Date.now(); };

    var record = null;
    var used = false; // the page has left its fresh start (a load that pressed Reset, a step or an applied input)
    var applied = 0; // index of the next record input
    var own = null;
    var firstDifference = null;
    var reason = null;
    var dispatching = 0; // > 0 while the replayer dispatches an event
    var autoFired = []; // [{el, type}]: input/change events the browser fired during the current press's dispatch
    var listeners = [];
    var fresh = null; // record.js snapshotState of the fresh page, taken at the first load
    var getModel = options.getModel || function () { return null; };

    function listen(target, type, fn, capture) {
      target.addEventListener(type, fn, capture);
      listeners.push([target, type, fn, capture]);
    }

    function fieldView(env) {
      return env && typeof env.getView === "function" && env.getView() ? env.getView().view : null;
    }

    function ready() {
      var env = getEnv();
      return Boolean(env && fieldView(env) && doc.querySelector('.toolbar [data-testid="reset"]'));
    }

    // ---- dispatching ------------------------------------------------------------------------------------------------

    function dispatch(el, ev) {
      dispatching += 1;
      try {
        if (options.isPress(ev.type, el)) return rng.asInput(function () { return el.dispatchEvent(ev); });
        return el.dispatchEvent(ev);
      } finally {
        dispatching -= 1;
      }
    }

    // While the replayer dispatches, the browser's own input/change events (a click's activation) are noted.
    function onAutoFired(e) {
      if (dispatching > 0 && e.isTrusted === true) autoFired.push({ el: e.target, type: e.type });
    }

    function onGuard(e) {
      if (dispatching > 0 || e.isTrusted !== true) return;
      var el = e.target && e.target.nodeType === 1 ? e.target : e.target && e.target.nodeType === 3 ? e.target.parentElement : null;
      if (!el || !closest(el, GUARDED) || closest(el, VIEWING)) return;
      e.stopImmediatePropagation();
      if (e.cancelable) e.preventDefault();
    }

    function pointFor(input, el, env) {
      var rect = el.getBoundingClientRect();
      var sx = win.pageXOffset || 0;
      var sy = win.pageYOffset || 0;
      if (input.target === "field") {
        if (typeof input.x !== "number" || typeof input.y !== "number" || !env || !(env.width > 0)) return null;
        var scale = rect.width / env.width;
        var px = fieldPage(input.x, rect.x, scale);
        var py = fieldPage(input.y, rect.y, scale);
        return { pageX: px.page, pageY: py.page, clientX: px.page - sx, clientY: py.page - sy };
      }
      if (typeof input.x !== "number" || typeof input.y !== "number" || !(rect.width > 0 && rect.height > 0)) {
        var cx = rect.left + rect.width / 2;
        var cy = rect.top + rect.height / 2;
        return { pageX: cx + sx, pageY: cy + sy, clientX: cx, clientY: cy };
      }
      var x = rect.left + input.x * rect.width;
      var y = rect.top + input.y * rect.height;
      return { pageX: x + sx, pageY: y + sy, clientX: x, clientY: y };
    }

    function own_(ev, name, value) {
      Object.defineProperty(ev, name, { value: value, configurable: true, enumerable: true });
    }

    // The event for `input` on `el`; {event} or {reason}.
    function eventFor(input, el, env) {
      var type = input.type;
      var init = { bubbles: true, cancelable: true };
      if (MOUSE[type]) {
        var p = pointFor(input, el, env);
        if (!p) return { reason: "input at tick " + input.tick + " (" + type + " on the field) has no point" };
        init.clientX = p.clientX;
        init.clientY = p.clientY;
        init.button = 0;
        init.buttons = type === "mousedown" || (type === "mousemove" && env && env.carriedAgent) ? 1 : 0;
        init.detail = type === "click" || type === "mousedown" || type === "mouseup" ? 1 : 0;
        var me = new win.MouseEvent(type, init);
        own_(me, "pageX", p.pageX);
        own_(me, "pageY", p.pageY);
        return { event: me };
      }
      if (TOUCH[type]) {
        if (typeof win.TouchEvent !== "function" || typeof win.Touch !== "function") {
          return { reason: "input at tick " + input.tick + " is a " + type + ", and this browser cannot construct a TouchEvent" };
        }
        var q = pointFor(input, el, env);
        if (!q) return { reason: "input at tick " + input.tick + " (" + type + ") has no point" };
        var touch = new win.Touch({ identifier: 1, target: el, clientX: q.clientX, clientY: q.clientY, pageX: q.pageX, pageY: q.pageY });
        var list = type === "touchend" ? [] : [touch];
        return { event: new win.TouchEvent(type, { bubbles: true, cancelable: true, touches: list, targetTouches: list, changedTouches: [touch] }) };
      }
      if (KEYS[type]) {
        var v = isObj(input.value) ? input.value : {};
        return { event: new win.KeyboardEvent(type, { bubbles: true, cancelable: true, key: String(v.key || ""), code: String(v.code || "") }) };
      }
      return { event: new win.Event(type, { bubbles: true, cancelable: true }) };
    }

    function resolve(target, env) {
      if (target === "field") return fieldView(env);
      try {
        return doc.querySelector(target);
      } catch (e) {
        return null;
      }
    }

    function valueOf(el) {
      return el.type === "radio" || el.type === "checkbox" ? Boolean(el.checked) : String(el.value != null ? el.value : "");
    }

    function setValue(el, value) {
      if (el.type === "radio" || el.type === "checkbox") el.checked = Boolean(value);
      else el.value = String(value);
    }

    // Brings the field's picture up to the model, as the library's own animation frame does (EnvironmentView.render's
    // `animate`: every agent's view `rerender`ed on its layer, the carried one on layer 100, the stage sorted and
    // drawn), with no frame scheduled. The library's hit test (`env.getAgentAt`: the info tool, the carry tool's
    // pick-up) reads the sprites, which only a drawn frame places; in a live run a frame is drawn every ~16 ms between
    // steps of ~55 ms, while the replayer steps with no frame between, so without this a field press would hit
    // sprites where the organisms were frames ago (or none yet: a sprite not yet made throws in the hit test).
    function syncView(env) {
      var view = env && typeof env.getView === "function" ? env.getView() : null;
      if (!view || !view.renderer || !view.stage || typeof view._getOrCreateLayer !== "function") return;
      try {
        for (var i = 0; i < env.agents.length; i++) {
          var a = env.agents[i];
          a.getView().rerender(view._getOrCreateLayer(a._viewLayer));
        }
        if (env.carriedAgent) env.carriedAgent.getView().rerender(view._getOrCreateLayer(100), "carry-tool");
        if (view.barrierGraphics) view.barrierGraphics.visible = view.showingBarriers;
        if (typeof view._sortStage === "function") view._sortStage();
        view.renderer.render(view.stage);
      } catch (e) {
        // A picture that cannot be drawn leaves the hit test as it was.
      }
    }

    // Applies one recorded input; null, or why it could not be.
    function apply(input) {
      var env = getEnv();
      var el = resolve(input.target, env);
      if (!el) return "input at tick " + input.tick + " (" + input.type + "): its target " + input.target + " is not on the page";
      used = true;
      var entry = copy(input);
      if (VALUES[input.type]) {
        for (var i = 0; i < autoFired.length; i++) {
          if (autoFired[i].el === el && autoFired[i].type === input.type) {
            autoFired.splice(i, 1);
            entry.skipped = true;
            own.inputs.push(entry);
            return null;
          }
        }
        if (input.value !== undefined && valueOf(el) !== input.value) setValue(el, input.value);
      } else {
        autoFired = [];
      }
      if (env) env._isRunning = Boolean(input.running);
      if (input.target === "field") syncView(env);
      var built = eventFor(input, el, env);
      if (built.reason) return built.reason;
      dispatch(el, built.event);
      own.inputs.push(entry);
      return null;
    }

    function applyDue(tick) {
      while (record && applied < record.inputs.length && record.inputs[applied].tick === tick) {
        var why = apply(record.inputs[applied]);
        if (why) {
          reason = why;
          return false;
        }
        applied += 1;
      }
      return true;
    }

    // ---- getting to the record's tick 0 -----------------------------------------------------------------------------

    // The controls to `settings` ({<data-testid>: value}), as presses would: a radio or checkbox that differs is
    // clicked (the browser fires its input and change); any other control is set and gets input and change.
    function applySettings(settings) {
      if (!isObj(settings)) return;
      Object.keys(settings).forEach(function (id) {
        var el = doc.querySelector('[data-testid="' + id.replace(/"/g, '\\"') + '"]');
        if (!el || el.type === "hidden" || el.id === "speed-slider") return;
        var want = settings[id];
        if (el.type === "radio" || el.type === "checkbox") {
          if (Boolean(el.checked) === Boolean(want)) return;
          if (el.type === "radio" && !want) return; // a radio is unchecked by checking another of its group
          dispatch(el, new win.MouseEvent("click", { bubbles: true, cancelable: true, detail: 1 }));
          return;
        }
        if (String(el.value) === String(want)) return;
        el.value = String(want);
        dispatch(el, new win.Event("input", { bubbles: true, cancelable: true }));
        dispatch(el, new win.Event("change", { bubbles: true, cancelable: true }));
      });
    }

    function pressReset() {
      var button = doc.querySelector('.toolbar [data-testid="reset"]');
      if (!button) return false;
      var env = getEnv();
      if (env) env._isRunning = false;
      dispatch(button, new win.MouseEvent("click", { bubbles: true, cancelable: true, detail: 1 }));
      return true;
    }

    function toStart(r) {
      var env = getEnv();
      if (!env) return "the replay page's model has no environment";
      if (r.start.via === "reset" || used) {
        used = true;
        autoFired = [];
        if (env._isRunning) env._isRunning = false;
        applySettings(r.start.settings);
        if (r.start.via === "reset") rng.restore(r.start.rng);
        else rng.restore({ model: r.start.rng.model, input: options.startState.model });
        if (!pressReset()) return "the replay page has no Reset button";
        // The state a Reset leaves behind (record.js snapshotState: season, date, cells, the model's flags): a load's
        // start is the fresh page's; a reset's start is the fresh page's with the record's `leftover` laid over it
        // (an older record without `leftover`: left as the synthesized Reset made it).
        if (r.start.via === "load") options.restoreState(env, getModel(), fresh, null);
        else if (isObj(r.start.leftover)) options.restoreState(env, getModel(), fresh, r.start.leftover);
        // A load's start: the generators as the fresh load had them (the Reset's draws stood in for the start-up's).
        // A reset's start: the Reset press's draws are the record's own, so the generators stay where they went.
        if (r.start.via === "load") rng.restore(r.start.rng);
      }
      var h = options.hash();
      if (h !== r.startHash) {
        var what = r.start.via === "reset" ? "after the synthesized Reset" : used ? "after going back to the start (a Reset)" : "on load";
        return "the replay's state at tick 0 " + what + " (hash " + h + ") is not the record's (" + r.startHash + ")";
      }
      return null;
    }

    function load(r) {
      var bad = validRecord(r);
      if (bad) return Promise.resolve(bad);
      if (r.format !== FORMAT) return Promise.resolve("the record's format is " + JSON.stringify(r.format) + ", not " + FORMAT);
      if (r.model !== options.model) return Promise.resolve("the record is of model " + JSON.stringify(r.model) + ", this replay page is " + JSON.stringify(options.model));
      var seed = options.seed();
      if (r.seed !== seed) return Promise.resolve("the record's seed is " + r.seed + ", this replay page's is " + seed + " (open it with seed=" + r.seed + ")");
      var build = options.build();
      if (r.build !== build) return Promise.resolve("the record was made by build " + r.build + ", this replay page is " + build);
      if (!ready()) return Promise.resolve("the replay page is not ready");
      record = null;
      firstDifference = null;
      reason = null;
      applied = 0;
      if (!used && !fresh && getEnv()) fresh = options.snapshotState(getEnv(), getModel());
      var why = toStart(r);
      own = { ticks: 0, hashes: [], inputs: [], startHash: options.hash() };
      if (why) {
        reason = why;
        return Promise.resolve(why);
      }
      record = copy(r);
      return Promise.resolve(null);
    }

    function progress() {
      return { ticks: own ? own.ticks : 0, firstDifference: firstDifference ? copy(firstDifference) : null, reason: reason };
    }

    function advance(to, budgetMs) {
      if (!record) return progress();
      if (firstDifference || reason) return progress();
      var end = Math.min(Math.max(0, Math.floor(Number(to) || 0)), record.ticks);
      var budget = Number(budgetMs);
      var t0 = now();
      var stepped = 0;
      var env = getEnv();
      while (own.ticks < end && (stepped === 0 || !(now() - t0 >= budget))) {
        if (!applyDue(own.ticks)) return progress();
        used = true;
        env.step();
        own.ticks += 1;
        stepped += 1;
        if (own.ticks % record.hashEvery === 0) {
          var h = options.hash();
          own.hashes.push(h);
          var recorded = record.hashes[own.ticks / record.hashEvery - 1];
          if (recorded !== null && recorded !== undefined && recorded !== h) {
            firstDifference = { tick: own.ticks, recorded: recorded, replayed: h };
            return progress();
          }
        }
      }
      if (own.ticks === record.ticks && end === record.ticks) applyDue(own.ticks);
      return progress();
    }

    function read() {
      return {
        format: FORMAT,
        model: options.model,
        seed: options.seed(),
        build: options.build(),
        ticks: own ? own.ticks : 0,
        hashEvery: record ? record.hashEvery : null,
        hashes: own ? own.hashes.slice() : [],
        startHash: own ? own.startHash : null,
        inputs: own ? copy(own.inputs) : [],
        firstDifference: firstDifference ? copy(firstDifference) : null,
        reason: reason
      };
    }

    function attach() {
      GUARDED_TYPES.forEach(function (type) { listen(win, type, onGuard, true); });
      listen(win, "input", onAutoFired, true);
      listen(win, "change", onAutoFired, true);
    }

    function detach() {
      listeners.forEach(function (l) { l[0].removeEventListener(l[1], l[2], l[3]); });
      listeners = [];
    }

    return {
      attach: attach,
      detach: detach,
      api: {
        ready: ready,
        load: load,
        advance: advance,
        ticks: function () { return own ? own.ticks : 0; },
        read: read
      }
    };
  }

  // Wraps Environment.prototype.start (once): running, and the START event, as the original; no run loop.
  function wrapStart(Environment, Events) {
    var proto = Environment && Environment.prototype;
    if (!proto || typeof proto.start !== "function" || proto.start.__erReplay) return false;
    proto.start = function () {
      this._isRunning = true;
      return Events.dispatchEvent(Environment.EVENTS.START, {});
    };
    proto.start.__erReplay = true;
    return true;
  }

  function install(win) {
    var shell = win.ErShell;
    if (!shell || !shell.ok || !shell.replayMode || typeof win.require !== "function" || !win.hazbotRandom) return null;
    var Environment, Events;
    try {
      Environment = win.require("models/environment");
      Events = win.require("events");
    } catch (e) {
      return null;
    }
    wrapStart(Environment, Events);
    var hr = win.hazbotRandom;
    var startState = hr.state();
    var getEnv = function () { return win.model && win.model.env ? win.model.env : null; };
    var replay = create({
      window: win,
      model: shell.model,
      seed: function () { return hr.seed; },
      build: function () { return win.ErLog ? win.ErLog.BUILD : null; },
      getEnv: getEnv,
      rng: hr,
      startState: startState,
      isPress: function (type, el) { return win.ErRandom ? win.ErRandom.isPress(type, el) : false; },
      hash: function () { return win.ErRecord.hashState(getEnv(), hr.state()); },
      getModel: function () { return win.model || null; },
      snapshotState: win.ErRecord.snapshotState,
      restoreState: win.ErRecord.restoreState
    });
    replay.attach();
    win.document.documentElement.setAttribute("data-er-replay", "true");
    win.hazbotReplay = replay.api;
    return replay;
  }

  root.ErReplay = { FORMAT: FORMAT, GUARDED: GUARDED, VIEWING: VIEWING, create: create, install: install, wrapStart: wrapStart, fieldPage: fieldPage };
  if (root.document && root.ErShell) root.ErReplay.replay = install(root);
})(window);
