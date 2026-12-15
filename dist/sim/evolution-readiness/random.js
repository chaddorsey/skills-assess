// Plan 022 (K9), unit ER3: seeded draws for every Evolution Readiness incarnation, without touching the library.
//
// A classic script, loaded by index.html right after shell.js, so it runs once the head shell.js wrote has run
// (js/vendor.js, charts.js and the incarnation's scripts: the library's modules exist, the models' window.onload has
// not fired yet). `vendor.js` is never patched (K6); the library is wrapped here, at load.
//
// `?seed=<uint32>` (0 to 4294967295) picks the seed; without one (or with a malformed one) the shell picks one from
// the browser and writes it to `ErShell.seed`, so log.js's `ModelLoaded {seed}` reports the seed actually used.
// Two mulberry32 generators, as in patches/lab/0002-seeded-draws.patch: the MODEL's (state = seed) and the INPUT's
// (state = seed ^ 0x9e3779b9). `Math.random` draws
//  - from the model's while `Environment.prototype.step` runs (everything the model does per tick: rules, agents'
//    steps, the models' own environment-step listeners, all dispatched synchronously inside step);
//  - from the input's while a student's handler runs: a trusted press event (click, mousedown, mouseup, touchstart,
//    touchend, keydown, change, input, pointerdown, pointerup) on the toolbar, the field (`#environment`, which holds
//    the canvas and its message boxes) or a page control (button, input, select, `[data-testid]`), for as long as that
//    event is being dispatched (its `eventPhase` is not NONE): a scatter add button's positions and an added
//    organism's trait draws;
//  - from the model's while a model starts up: the callback a model's window.onload gives the library's preloader
//    (`helpers.preload(sources, callback)`), which builds the Interactive and, in seven incarnations, places the
//    starting organisms (`model.run()`: `env.randomLocation()` and the species' trait draws). Added 2026-12-10 by the
//    owner's decision (plan 022 section 13): K9 had left these draws to the browser, and those seven incarnations were
//    not reproducible under a seed;
//  - from the browser's own otherwise (jQuery, iframe-phone, pixi, the rest of a model's window.onload).
// A step inside a handler draws from the model's; a handler's event dispatched inside a step stays the model's.
//
// `window.hazbotRandom {seed, state(), restore(st), asInput(fn)}`: `state()` is `{model, input}` (the two generators'
// 32-bit states); `restore(state())` repeats the next draws. Plan 025 (K6), unit RP1: `asInput(fn)` runs `fn` (and
// returns what it returns) with `Math.random` drawing from the INPUT generator, exactly as a trusted press's handlers
// do (a step inside `fn` still draws from the model's). The replayer (RP3) dispatches a synthesized event inside it
// when `ErRandom.isPress(type, target)` says a trusted event of that type on that target would have been a press, so
// that a replay draws what the record drew. `ErRandom.PRESS_TYPES` and `ErRandom.STUDENT_TARGETS` are the two lists
// `isPress` reads.
//
// `create(options)` makes the generators without installing anything, for shell/random.test.ts.
(function (root) {
  "use strict";

  var INPUT_MIX = 0x9e3779b9;
  var PRESS_TYPES = ["click", "mousedown", "mouseup", "touchstart", "touchend", "keydown", "change", "input", "pointerdown", "pointerup"];
  var STUDENT_TARGETS = ".toolbar, #environment, button, input, select, [data-testid]";

  // mulberry32, exactly as patches/lab/0002-seeded-draws.patch.
  function next(g) {
    g.s = (g.s + 0x6d2b79f5) | 0;
    var t = g.s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  function seedOf(raw) {
    if (raw == null || !/^\d{1,10}$/.test(String(raw))) return null;
    var n = Number(raw);
    return n <= 4294967295 ? n : null;
  }

  // options: {seed (uint32), browserRandom () -> [0, 1)}
  function create(options) {
    var seed = options.seed >>> 0;
    var browserRandom = options.browserRandom;
    var model = { s: seed | 0 };
    var input = { s: (seed ^ INPUT_MIX) | 0 };
    var active = null;
    // The press event whose dispatch makes the input generator active (null: none).
    var pressEvent = null;

    function random() {
      if (active) return next(active);
      if (pressEvent) {
        if (pressEvent.eventPhase !== 0) return next(input);
        pressEvent = null;
      }
      return browserRandom();
    }

    function within(g, fn, self, args) {
      var was = active;
      active = g;
      try {
        return fn.apply(self, args);
      } finally {
        active = was;
      }
    }

    return {
      seed: seed,
      random: random,
      // fn run with the model's generator (a step) or the input's (a student's handler).
      inStep: function (fn, self, args) { return within(model, fn, self, args); },
      inInput: function (fn, self, args) { return within(input, fn, self, args); },
      // The input generator stays active while `event` is dispatched (eventPhase not NONE).
      beginPress: function (event) { if (!active) pressEvent = event; },
      state: function () { return { model: model.s, input: input.s }; },
      restore: function (st) {
        model.s = st.model | 0;
        input.s = st.input | 0;
      }
    };
  }

  function closest(el, selector) {
    while (el && el.nodeType === 1) {
      if (el.matches(selector)) return el;
      el = el.parentElement;
    }
    return null;
  }

  // Plan 025, unit RP1: true iff a TRUSTED event of `type` dispatched on `target` would make the input generator
  // active (listenForPresses below): its type is a press type and the target is, or is inside, a student target.
  function isPress(type, target) {
    if (PRESS_TYPES.indexOf(type) < 0) return false;
    if (target && target.nodeType === 3) target = target.parentElement;
    return Boolean(target && target.nodeType === 1 && closest(target, STUDENT_TARGETS));
  }

  // Wraps Environment.prototype.step (once) so that a step draws from the model's generator.
  function wrapStep(Environment, gen) {
    var proto = Environment && Environment.prototype;
    if (!proto || typeof proto.step !== "function" || proto.step.__erSeeded) return false;
    var step = proto.step;
    proto.step = function () { return gen.inStep(step, this, arguments); };
    proto.step.__erSeeded = true;
    return true;
  }

  // Wraps the library's preloader (once) so that the callback a model gives it, its start-up, draws from the model's
  // generator. The preloader's own work (loading pictures) is not wrapped.
  function wrapPreload(helpers, gen) {
    if (!helpers || typeof helpers.preload !== "function" || helpers.preload.__erSeeded) return false;
    var preload = helpers.preload;
    helpers.preload = function (sources, callback) {
      var args = Array.prototype.slice.call(arguments);
      if (typeof callback === "function") {
        args[1] = function () { return gen.inStep(callback, this, arguments); };
      }
      return preload.apply(this, args);
    };
    helpers.preload.__erSeeded = true;
    return true;
  }

  // options.acceptSynthetic: let an untrusted event stand for a press (shell/random.test.ts, jsdom).
  function listenForPresses(win, gen, acceptSynthetic) {
    PRESS_TYPES.forEach(function (type) {
      win.addEventListener(type, function (e) {
        if (e.isTrusted !== true && !acceptSynthetic) return;
        var target = e.target && e.target.nodeType === 1 ? e.target : null;
        if (!target || !isPress(type, target)) return;
        gen.beginPress(e);
      }, true);
    });
  }

  function pickSeed(win) {
    try {
      var a = new win.Uint32Array(1);
      win.crypto.getRandomValues(a);
      return a[0] >>> 0;
    } catch (e) {
      return Math.floor(Math.random() * 4294967296) >>> 0;
    }
  }

  // The page's generators: only on a page whose model is known (the shell wrote the library).
  function install(win, options) {
    var shell = win.ErShell;
    if (!shell || !shell.ok || typeof win.require !== "function") return null;
    var Environment;
    try {
      Environment = win.require("models/environment");
    } catch (e) {
      return null;
    }
    var seed = seedOf(shell.seed);
    if (seed === null) seed = pickSeed(win);
    shell.seed = String(seed);
    var browserRandom = win.Math.random;
    var gen = create({ seed: seed, browserRandom: function () { return browserRandom.call(win.Math); } });
    win.Math.random = gen.random;
    wrapStep(Environment, gen);
    try {
      wrapPreload(win.require("helpers"), gen);
    } catch (e) {
      // No such module: the model's start-up then draws from the browser, as before.
    }
    listenForPresses(win, gen, Boolean(options && options.acceptSynthetic));
    win.hazbotRandom = {
      seed: seed,
      state: gen.state,
      restore: gen.restore,
      asInput: function (fn) { return gen.inInput(fn, null, []); }
    };
    return gen;
  }

  root.ErRandom = { PRESS_TYPES: PRESS_TYPES.slice(), STUDENT_TARGETS: STUDENT_TARGETS, isPress: isPress, create: create, install: install, wrapStep: wrapStep, wrapPreload: wrapPreload, listenForPresses: listenForPresses, seedOf: seedOf, next: next };
  if (root.document && root.ErShell) root.ErRandom.generators = install(root);
})(window);
