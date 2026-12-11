// Plan 025 (K2, K6, K7, BG5, BG7), unit RP1: the episode recorder of every Evolution Readiness incarnation, the
// shell's (no patch; vendor.js is never touched).
//
// A classic script, loaded by index.html right after run.js (so after random.js; before log.js and before the models'
// window.onload). On a page whose model is known it records one EPISODE at a time (K2: from the load, or from an
// `environment-reset`, to the next reset) and answers `window.hazbotRun.record()` (through run.js's `setRecorder`) and
// `window.hazbotRun.hash()`.
//
//   {format: "er-record/1", model, seed, build, episode,
//    start: {via: "load"|"reset", rng: {model, input}, settings: {<data-testid>: value}},
//    inputs: [{tick, type, target, x?, y?, value?, running}],
//    ticks, hashEvery: 10, hashes: [uint32, ...], startHash: uint32|null, running, speed}
//
// `record()` is a deep plain-data copy (JSON-safe). Each field:
//  - `model`: ErShell's model id; `seed`: `hazbotRandom.seed` (a number); `build`: ErLog's build string (read when
//    asked; log.js loads after this file); `episode`: 0 for the load's episode, +1 at every reset.
//  - `start` (how a replay reaches the episode's tick 0):
//      via "load":  a fresh load with `seed` IS the start. `rng` and `settings` are read when the environment first
//                   exists: the first of (a) a poll every 100 ms for `window.model.env`, (b) the opening of the first
//                   recorded input, (c) just before the first step, (d) a call to `record()` or `hash()`.
//      via "reset": the generators are NOT re-seeded on reset, so the replayer must load fresh, `restore(start.rng)`,
//                   set the controls to `start.settings` and re-synthesize the Reset press. `rng` and `settings` are
//                   read at the OPENING of the press during which the reset happened (before any of its handlers
//                   ran: this file's capture listener on `window` runs before any page handler); if the reset came
//                   from no press (a model's own reset, the host), they are read when the reset event arrives.
//                   The Reset press itself is in the previous episode's inputs, never in the new one's.
//                   Plan 025, unit RP4: `start.leftover` (only when not empty): what the Reset left behind that a fresh
//                   page lacks, taken with `startHash`: diffState(the load's snapshotState, snapshotState now), i.e.
//                   the season, the date, the cells' primitive properties and the model object's primitive flags that
//                   differ ({season?, date?, cells?: [[x, y, {key: value|null}]], model?: {key: value|null}}). The
//                   replayer puts its fresh state back after its synthesized Reset and lays `leftover` over it.
//                   Plan 027, unit AR3: `start.gaussian` (a number; only when there is one): the library's cached
//                   second Gaussian draw (`ExtMath._nextNextGaussian` while `ExtMath._haveNextNextGaussian` is true;
//                   `ExtMath.randomGaussianJava` makes two numbers from one pair of uniform draws and keeps the
//                   second), read with `rng` at the opening of the Reset press. A Reset does not clear it, the
//                   generators' states do not include it and a fresh page has none, so without it an episode whose
//                   predecessor made an odd number of Gaussian calls replays one draw out of step (measured:
//                   docs/completion/027-AR2.md, cause 1). The replayer puts it back before its synthesized Reset.
//                   Optional and additive: a record made before plan 027 has none and replays as it did.
//  - `inputs`: every TRUSTED event (or, with `acceptSynthetic`, any event not dispatched inside another recorded
//    event's dispatch) of RECORDED_TYPES, in the order they arrived, captured on `window` before the page's handlers:
//      tick     `hazbotRun.current().tick` at that moment (a press while paused carries the paused tick; inputs before
//               the first Start carry 0);
//      running  `env._isRunning` before the event's handlers ran;
//      target   "field" for any event on the field's canvas (the library's view element, `env.getView().view`, or a
//               canvas inside `#environment` that is not inside the info tool's popup, `.bubble`: plan 027, AR3 — the
//               popup's picture is a canvas too, and a press on it was recorded as a field press at a wrong point,
//               docs/completion/027-AR2.md, cause 2); otherwise a document-level CSS selector that finds the same element on a
//               fresh load of the same page (selectorOf below):
//                 `[data-testid="<id>"]` when the element has a data-testid unique in the document;
//                 else `<anchor> > <tag>:nth-child(<n>) > ...`, the anchor being the nearest ancestor with a unique
//                 data-testid (`[data-testid="…"]`) or a unique id (`[id="…"]`);
//                 else the same path from `body` (`body > div:nth-child(2) > ...`); `body` and `html` stand for
//                 themselves;
//      x, y     for a field event: ENVIRONMENT coordinates, as the library computes them
//               (EnvironmentView.addMouseHandlers: `(pageX - rect.x) / scale`, `scale = rect.width / env.width`,
//               a touch from `changedTouches[0]`), so a replay at another frame scale lands on the same model point;
//               for a pointer event elsewhere: the offset inside the target's bounding rect as fractions 0..1 of its
//               width and height (omitted when the rect has no size); omitted for key, change and input events;
//      value    `change`/`input`: a radio's or checkbox's `checked`, else the control's `value` (a string);
//               `keydown`/`keyup`: `{key, code}`; omitted otherwise.
//    Not recorded: anything on the speed slider (`#speed-slider`, `[data-testid="speed-slider"]` and the PPSlider
//    widget ui/ppslider builds around it, `.pp-slider` with its `.pp-slider-min/-scale/-button/-tooltip/-max`), nor the
//    moves and the one release (mouseup/touchend, wherever it lands: the widget listens on `document`) that follow a
//    press on it; its value is `speed` only (BG7). A non-key event outside the page's frame (`.er-frame`) that is on
//    no student target (ErRandom.STUDENT_TARGETS) is not recorded. A pointer move (mousemove, touchmove) is recorded
//    only over the field and only when it can act (K7): the environment's current UI state (`env._states[
//    env.currentState]`, the library's StateMachine mixin; `env.send(type)` calls that state's handler of the same
//    name) has a handler for that move type, AND that state is not the carry tool's or `env.carriedAgent` is set (the
//    carry tool holds an organism). (RP4 correction: RP1 also required the model to run; the hawk's handler acts while
//    paused and before Start, see moveCanAct.) Moves are kept one per tick without reordering: a move replaces the immediately
//    preceding input iff that input is also a move with the same tick; otherwise it is appended.
//  - `ticks`: `hazbotRun.current().tick` (completed steps in this episode).
//  - `hashes`: `hashes[i]` is the state hash taken right after tick `(i + 1) * hashEvery` completed (run.js counts the
//    tick first, then calls this file). `startHash`: the hash at the episode's tick 0:
//      load:  when `start` is read (above);
//      reset: once the reset's synchronous work is done, i.e. the first of: the end of the press that caused it (its
//             event's bubble listener on `window`, or the next captured event once its dispatch is over, or a 0 ms
//             timer), the opening of the next recorded input, just before the next step, a call to `record()` or
//             `hash()`. A reset from no press: the first of the 0 ms timer, the next input, the next step, a call.
//  - The hash (BG5): 32-bit FNV-1a (offset 2166136261, prime 16777619), a uint32 NUMBER, over a canonical text fed one
//    UTF-16 code unit at a time: for every agent of `env.agents`, in order, `<species name>|<x>|<y>` (String(number):
//    full precision) then, for each own property of `getAllProperties()` sorted by key whose value is a string, a
//    boolean, a finite number or null, `|<key>=<s:…|b:…|n:…|null>`, then `\n`; after all agents
//    then (plan 025 RP4, added: state a Reset does not clear and the agents do not carry, measured to differ between a
//    recording's after-Reset start and a fresh page's: the cells' `num agents`, `food`, the season) `%season=<s>` when
//    `env.season` is a string, `%date=<n>` when `env.date` is a finite number, and, when `env.cells` is an array,
//    `~cells\n` then for every cell with a primitive property other than null and 0 (those count as absent: the library
//    reads an absent `num agents` as 0) `<x>,<y>` and its sorted `|key=<s:…|b:…|n:…>` then `\n`; then `#<model state>,<input state>` (hazbotRandom.state()). Objects, functions, undefined and non-finite
//    numbers are skipped.
//  - `running`: `env._isRunning` now. `speed`: the speed slider's value now, a number (null when absent).
//
// `create(options)` makes a recorder without installing it, for shell/record.test.ts.
(function (root) {
  "use strict";

  var FORMAT = "er-record/1";
  var HASH_EVERY = 10;
  var RECORDED_TYPES = ["mousedown", "mouseup", "click", "touchstart", "touchend", "keydown", "keyup", "change", "input", "mousemove", "touchmove"];
  var MOVES = { mousemove: true, touchmove: true };
  var KEYS = { keydown: true, keyup: true };
  var RELEASES = { mouseup: true, touchend: true };
  var SLIDER = '#speed-slider, [data-testid="speed-slider"], .pp-slider';
  var STUDENT_TARGETS = ".toolbar, #environment, button, input, select, [data-testid]";
  var FNV_OFFSET = 2166136261;
  var FNV_PRIME = 16777619;

  function closest(el, selector) {
    while (el && el.nodeType === 1) {
      if (el.matches(selector)) return el;
      el = el.parentElement;
    }
    return null;
  }

  function elementOf(t) {
    if (!t) return null;
    if (t.nodeType === 1) return t;
    if (t.nodeType === 3) return t.parentElement;
    return null;
  }

  // ---- the hash --------------------------------------------------------------------------------------------------

  function fnv(h, str) {
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, FNV_PRIME);
    }
    return h;
  }

  function primitive(v) {
    if (v === null) return "null";
    if (typeof v === "string") return "s:" + v;
    if (typeof v === "boolean") return "b:" + v;
    if (typeof v === "number" && isFinite(v)) return "n:" + String(v);
    return undefined;
  }

  function hashState(env, rng) {
    var h = FNV_OFFSET | 0;
    var agents = env && env.agents ? env.agents : [];
    for (var i = 0; i < agents.length; i++) {
      var a = agents[i];
      var name = a && a.species && typeof a.species.speciesName === "string" ? a.species.speciesName : "?";
      var loc = a && typeof a.getLocation === "function" ? a.getLocation() : null;
      h = fnv(h, name + "|" + String(loc ? loc.x : null) + "|" + String(loc ? loc.y : null));
      var props = a && typeof a.getAllProperties === "function" ? a.getAllProperties() : (a && a._props) || null;
      if (props) {
        var keys = Object.keys(props).sort();
        for (var k = 0; k < keys.length; k++) {
          var p = primitive(props[keys[k]]);
          if (p !== undefined) h = fnv(h, "|" + keys[k] + "=" + p);
        }
      }
      h = fnv(h, "\n");
    }
    // Plan 025, unit RP4 (added; see the header): the environment's own state the agents do not carry.
    if (env && typeof env.season === "string") h = fnv(h, "%season=" + env.season);
    if (env && typeof env.date === "number" && isFinite(env.date)) h = fnv(h, "%date=" + String(env.date));
    var cells = env && Array.isArray(env.cells) ? env.cells : null;
    if (cells) {
      h = fnv(h, "~cells\n");
      for (var x = 0; x < cells.length; x++) {
        var col = cells[x];
        if (!col) continue;
        for (var y = 0; y < col.length; y++) {
          var cell = col[y];
          if (!cell || typeof cell !== "object") continue;
          var ck = Object.keys(cell).sort();
          var line = "";
          for (var c = 0; c < ck.length; c++) {
            // A cell property that is null or 0 counts as absent: the library reads an absent `num agents` as 0
            // (`agents == null` in Environment addAgent/removeAgent), and a fresh page's cells have no such key.
            if (cell[ck[c]] === null || cell[ck[c]] === 0) continue;
            var cp = primitive(cell[ck[c]]);
            if (cp !== undefined) line += "|" + ck[c] + "=" + cp;
          }
          if (line) h = fnv(h, x + "," + y + line + "\n");
        }
      }
    }
    h = fnv(h, "#" + (rng ? rng.model + "," + rng.input : "-"));
    return h >>> 0;
  }


  // ---- state a Reset leaves behind (plan 025, RP4) ---------------------------------------------------------------
  //
  // The environment's season and date, every cell's primitive properties, and the model object's (`window.model`)
  // primitive own properties: state the agents do not carry and the library's Reset does not clear (measured: the
  // cells' `num agents`, which goes negative, and `food`; the season; flags such as `_plantsExist`, `addedRabbits`,
  // `numRabbits`). `snapshotState` reads it as plain data; `diffState(fresh, now)` is the sparse difference
  // ({season?, date?, cells?: [[x, y, {key: value|null}]], model?: {key: value|null}}, null for "absent"; null when
  // nothing differs); `restoreState(env, model, fresh, leftover)` puts `fresh` back and lays `leftover` over it.
  // `env.defaultTraits` (left by an add button's mode) is not included: it holds the library's Trait objects, and the
  // library sets it again whenever an add mode starts, before it is read.

  function isPrim(v) {
    return v === null || typeof v === "string" || typeof v === "boolean" || (typeof v === "number" && isFinite(v));
  }

  function primsOf(o) {
    var out = {};
    if (!o || typeof o !== "object") return out;
    Object.keys(o).forEach(function (k) {
      if (isPrim(o[k])) out[k] = o[k];
    });
    return out;
  }

  function snapshotState(env, model) {
    var snap = { season: env && typeof env.season === "string" ? env.season : null, date: env && typeof env.date === "number" ? env.date : null, cells: null, model: primsOf(model) };
    if (env && Array.isArray(env.cells)) {
      snap.cells = env.cells.map(function (col) {
        return (col || []).map(primsOf);
      });
    }
    return snap;
  }

  // The props of `now` that differ from `was` (a key gone from `now`: null), or null.
  function diffProps(was, now) {
    var out = null;
    Object.keys(now).forEach(function (k) {
      if (!Object.prototype.hasOwnProperty.call(was, k) || was[k] !== now[k]) (out = out || {})[k] = now[k];
    });
    Object.keys(was).forEach(function (k) {
      if (!Object.prototype.hasOwnProperty.call(now, k)) (out = out || {})[k] = null;
    });
    return out;
  }

  function diffState(fresh, now) {
    if (!fresh || !now) return null;
    var out = {};
    var any = false;
    if (fresh.season !== now.season) { out.season = now.season; any = true; }
    if (fresh.date !== now.date) { out.date = now.date; any = true; }
    if (fresh.cells && now.cells) {
      var cells = [];
      for (var x = 0; x < now.cells.length; x++) {
        for (var y = 0; y < (now.cells[x] || []).length; y++) {
          var d = diffProps((fresh.cells[x] && fresh.cells[x][y]) || {}, now.cells[x][y] || {});
          if (d) cells.push([x, y, d]);
        }
      }
      if (cells.length) { out.cells = cells; any = true; }
    }
    var m = diffProps(fresh.model || {}, now.model || {});
    if (m) { out.model = m; any = true; }
    return any ? out : null;
  }

  function setProps(target, props) {
    Object.keys(props).forEach(function (k) {
      if (props[k] === null && !isPrim(target[k])) return; // never clobber an object with "absent"
      target[k] = props[k];
    });
  }

  // Puts `fresh` back (removing primitive properties `fresh` lacks) and lays `leftover` over it.
  function restoreState(env, model, fresh, leftover) {
    if (!env || !fresh) return;
    if (fresh.season !== null) env.season = fresh.season;
    if (fresh.date !== null) env.date = fresh.date;
    if (fresh.cells && Array.isArray(env.cells)) {
      for (var x = 0; x < env.cells.length; x++) {
        for (var y = 0; y < (env.cells[x] || []).length; y++) {
          var cell = env.cells[x][y];
          if (!cell || typeof cell !== "object") continue;
          var want = (fresh.cells[x] && fresh.cells[x][y]) || {};
          Object.keys(cell).forEach(function (k) {
            if (isPrim(cell[k]) && !Object.prototype.hasOwnProperty.call(want, k)) delete cell[k];
          });
          setProps(cell, want);
        }
      }
    }
    if (model && fresh.model) setProps(model, fresh.model);
    if (!leftover) return;
    if (Object.prototype.hasOwnProperty.call(leftover, "season")) env.season = leftover.season;
    if (Object.prototype.hasOwnProperty.call(leftover, "date")) env.date = leftover.date;
    (leftover.cells || []).forEach(function (c) {
      var cell = env.cells && env.cells[c[0]] ? env.cells[c[0]][c[1]] : null;
      if (cell && typeof cell === "object") setProps(cell, c[2] || {});
    });
    if (model && leftover.model) setProps(model, leftover.model);
  }

  // ---- targets ---------------------------------------------------------------------------------------------------

  function attrSelector(name, value) {
    return "[" + name + '="' + String(value).replace(/\\/g, "\\\\").replace(/"/g, '\\"') + '"]';
  }

  function uniqueAnchor(doc, el) {
    var testid = el.getAttribute("data-testid");
    if (testid) {
      var s = attrSelector("data-testid", testid);
      if (doc.querySelectorAll(s).length === 1) return s;
    }
    var id = el.getAttribute("id");
    if (id) {
      var t = attrSelector("id", id);
      if (doc.querySelectorAll(t).length === 1) return t;
    }
    return null;
  }

  function step(el) {
    var n = 1;
    for (var s = el.previousElementSibling; s; s = s.previousElementSibling) n++;
    return el.tagName.toLowerCase() + ":nth-child(" + n + ")";
  }

  // A document-level selector that finds `el` on a fresh load of the same page.
  function selectorOf(doc, el) {
    if (el === doc.body) return "body";
    if (el === doc.documentElement) return "html";
    var own = uniqueAnchor(doc, el);
    if (own) return own;
    var steps = [];
    var cur = el;
    while (cur && cur.nodeType === 1) {
      if (cur === doc.body) return ["body"].concat(steps).join(" > ");
      if (cur !== el) {
        var anchor = uniqueAnchor(doc, cur);
        if (anchor) return [anchor].concat(steps).join(" > ");
      }
      steps.unshift(step(cur));
      cur = cur.parentElement;
    }
    return steps.join(" > ");
  }

  // ---- the recorder ----------------------------------------------------------------------------------------------

  // options: {window, getEnv () -> Environment|null, getTick () -> number, rngState () -> {model, input}|null,
  //           settings () -> {..}, model, seed () -> number|null, build () -> string|null, acceptSynthetic}
  function create(options) {
    var win = options.window;
    var doc = win.document;
    var getEnv = options.getEnv;
    var getTick = options.getTick;
    var rngState = options.rngState || function () { return null; };
    var settingsNow = options.settings || function () { return {}; };
    var gaussianNow = options.gaussian || function () { return null; };
    var acceptSynthetic = Boolean(options.acceptSynthetic);

    var episode = 0;
    var start = null; // null until the load's start is read
    var inputs = [];
    var hashes = [];
    var startHash = null;
    var pendingStartHash = false; // a reset happened and its startHash is not taken yet
    var press = null; // {event, rng, settings}: the recorded non-move event being dispatched
    var resetPress = null; // the press whose dispatch a reset happened in
    var sliderDrag = false;
    var listeners = [];
    var pollTimer = null;
    var getModel = options.getModel || function () { return null; };
    var fresh = null; // snapshotState at the load's start

    function listen(target, type, fn, capture) {
      target.addEventListener(type, fn, capture);
      listeners.push([target, type, fn, capture]);
    }

    function rngCopy() {
      var st = rngState();
      return st ? { model: st.model, input: st.input } : null;
    }

    // The library's cached second Gaussian draw, or null when it holds none (plan 027, AR3; see the header).
    function gaussianCopy() {
      var g = gaussianNow();
      return g && g.have === true && typeof g.next === "number" && isFinite(g.next) ? g.next : null;
    }

    function hashNow() {
      return hashState(getEnv(), rngState());
    }

    // The load's start: once, when the environment first exists.
    function ensureLoadStart() {
      if (start || episode !== 0 || !getEnv()) return;
      start = { via: "load", rng: rngCopy(), settings: settingsNow() };
      startHash = hashNow();
      fresh = snapshotState(getEnv(), getModel());
    }

    function takePendingStartHash() {
      if (!pendingStartHash) return;
      pendingStartHash = false;
      resetPress = null;
      startHash = hashNow();
      // What the Reset left behind that a fresh page lacks (RP4): the replayer lays it over its own Reset.
      var left = diffState(fresh, snapshotState(getEnv(), getModel()));
      if (start && left) start.leftover = left;
    }

    function settle() {
      ensureLoadStart();
      takePendingStartHash();
    }

    function inField(el, env) {
      var view = env && typeof env.getView === "function" && env.getView() ? env.getView().view : null;
      if (view && (el === view || (typeof view.contains === "function" && view.contains(el)))) return true;
      return el.tagName === "CANVAS" && Boolean(closest(el, "#environment")) && !closest(el, ".bubble");
    }

    function pointOf(e) {
      if (e.changedTouches && e.changedTouches.length) return e.changedTouches[0];
      if (e.touches && e.touches.length) return e.touches[0];
      return typeof e.clientX === "number" ? e : null;
    }

    function fieldPoint(e, el, env) {
      var p = pointOf(e);
      if (!p || !env) return null;
      var rect = el.getBoundingClientRect();
      var scale = rect.width / env.width;
      var pageX = typeof p.pageX === "number" ? p.pageX : p.clientX + (win.pageXOffset || 0);
      var pageY = typeof p.pageY === "number" ? p.pageY : p.clientY + (win.pageYOffset || 0);
      var x = (pageX - rect.x) / scale;
      var y = (pageY - rect.y) / scale;
      return isFinite(x) && isFinite(y) ? { x: x, y: y } : null;
    }

    function offsetPoint(e, el) {
      var p = pointOf(e);
      if (!p) return null;
      var rect = el.getBoundingClientRect();
      if (!(rect.width > 0 && rect.height > 0)) return null;
      return { x: (p.clientX - rect.left) / rect.width, y: (p.clientY - rect.top) / rect.height };
    }

    // Plan 025, unit RP4 (corrected; was `env._isRunning || env.carriedAgent`): the hawk's move handler
    // (hawk-controllable.coffee, state 'hawk-follow-mouse': `mousemove: @hawk.setLocation {x: evt.envX, y: evt.envY}`)
    // moves the hawk whether or not the model runs, so a move made before Start or while paused acts too and is
    // recorded. The carry tool's (vendor.js ui/tool-button 'carry-tool') does nothing unless an organism is carried.
    function moveCanAct(type, env) {
      if (!env || !env._states || env.currentState == null) return false;
      var state = env._states[env.currentState];
      if (!state || typeof state[type] !== "function") return false;
      return env.currentState !== "carry-tool" || Boolean(env.carriedAgent);
    }

    function onCapture(e) {
      // An event dispatched while the open press's event is still being dispatched belongs to that press.
      if (press && e !== press.event && press.event.eventPhase !== 0) return;
      if (press && press.event.eventPhase === 0) closePress();
      if (e.isTrusted !== true && !acceptSynthetic) return;
      var el = elementOf(e.target);
      var type = e.type;
      if (!el) {
        // An event on the document or the window itself: only keys are recorded there.
        if (!KEYS[type]) return;
        el = doc.body;
      }
      // The speed slider (BG7): never an input. A press on it starts a drag whose moves and release are its own.
      if (closest(el, SLIDER)) {
        if (type === "mousedown" || type === "touchstart") sliderDrag = true;
        if (RELEASES[type]) sliderDrag = false;
        return;
      }
      if (sliderDrag) {
        if (MOVES[type]) return;
        if (RELEASES[type]) {
          sliderDrag = false;
          return;
        }
      }
      var env = getEnv();
      var field = inField(el, env);
      if (MOVES[type]) {
        if (!field || !moveCanAct(type, env)) return;
      } else if (!KEYS[type]) {
        var frame = doc.querySelector(".er-frame");
        if (frame && !frame.contains(el) && !closest(el, STUDENT_TARGETS)) return;
      }
      settle();
      var entry = { tick: getTick(), type: type, target: field ? "field" : selectorOf(doc, el) };
      var pt = field ? fieldPoint(e, el, env) : KEYS[type] || type === "change" || type === "input" ? null : offsetPoint(e, el);
      if (pt) {
        entry.x = pt.x;
        entry.y = pt.y;
      }
      if (type === "change" || type === "input") {
        entry.value = el.type === "radio" || el.type === "checkbox" ? Boolean(el.checked) : String(el.value != null ? el.value : "");
      } else if (KEYS[type]) {
        entry.value = { key: String(e.key), code: String(e.code) };
      }
      entry.running = Boolean(env && env._isRunning);
      if (MOVES[type]) {
        var last = inputs[inputs.length - 1];
        if (last && MOVES[last.type] && last.tick === entry.tick) inputs[inputs.length - 1] = entry;
        else inputs.push(entry);
        return;
      }
      inputs.push(entry);
      press = { event: e, rng: rngCopy(), settings: settingsNow(), gaussian: gaussianCopy() };
      var opened = press;
      win.setTimeout(function () {
        if (press === opened) closePress();
      }, 0);
    }

    function closePress() {
      var p = press;
      press = null;
      if (p && resetPress === p) takePendingStartHash();
    }

    function onBubble(e) {
      if (press && e === press.event) closePress();
    }

    function onReset() {
      var during = press && press.event.eventPhase !== 0 ? press : null;
      if (!start && episode === 0) ensureLoadStart();
      episode += 1;
      start = {
        via: "reset",
        rng: during ? during.rng : rngCopy(),
        settings: during ? during.settings : settingsNow()
      };
      var gaussian = during ? during.gaussian : gaussianCopy();
      if (gaussian !== null) start.gaussian = gaussian;
      inputs = [];
      hashes = [];
      startHash = null;
      pendingStartHash = true;
      resetPress = during;
      if (!during) {
        win.setTimeout(function () {
          if (resetPress === null) takePendingStartHash();
        }, 0);
      }
    }

    function beforeStep() {
      settle();
    }

    function afterStep(tick) {
      if (tick > 0 && tick % HASH_EVERY === 0) hashes[tick / HASH_EVERY - 1] = hashNow();
    }

    function speedNow() {
      var slider = doc.getElementById("speed-slider");
      if (!slider) return null;
      var n = Number(slider.value);
      return isFinite(n) ? n : null;
    }

    function record() {
      settle();
      var env = getEnv();
      var out = {
        format: FORMAT,
        model: options.model,
        seed: options.seed ? options.seed() : null,
        build: options.build ? options.build() : null,
        episode: episode,
        start: start,
        inputs: inputs,
        ticks: getTick(),
        hashEvery: HASH_EVERY,
        hashes: hashes.map(function (h) { return h === undefined ? null : h; }),
        startHash: startHash,
        running: Boolean(env && env._isRunning),
        speed: speedNow()
      };
      return JSON.parse(JSON.stringify(out));
    }

    function hash() {
      settle();
      return hashNow();
    }

    // Reads the load's start once the environment exists, checking every 100 ms for at most 60 s.
    function whenLoaded() {
      var tries = 0;
      (function check() {
        pollTimer = null;
        if (start || episode !== 0) return;
        if (getEnv()) return ensureLoadStart();
        if (++tries <= 600) pollTimer = win.setTimeout(check, 100);
      })();
    }

    function attach() {
      RECORDED_TYPES.forEach(function (type) {
        listen(win, type, onCapture, true);
        listen(win, type, onBubble, false);
      });
      listen(doc, "environment-reset", onReset, false);
    }

    function detach() {
      listeners.forEach(function (l) { l[0].removeEventListener(l[1], l[2], l[3]); });
      listeners = [];
      if (pollTimer !== null) win.clearTimeout(pollTimer);
      pollTimer = null;
    }

    return { attach: attach, detach: detach, whenLoaded: whenLoaded, beforeStep: beforeStep, afterStep: afterStep, record: record, hash: hash };
  }

  // ---- what a Reset leaves that the shell removes or the record carries (plan 027, AR3) -------------------------
  //
  // The info tool's popup (the library's ui/info-view: `env.infoPopup`, its `view` a `div.bubble` appended to
  // `#environment`) stays open after a Reset, showing an organism the Reset has just removed, and takes the next press
  // on that part of the field; a fresh page has no such element, so the episode after the Reset could not be replayed
  // (docs/completion/027-AR2.md, cause 2). Decided by the owner (plan 027, D7): the shell closes it when Reset is
  // pressed. `closeInfoPopup(env, InfoView)` hides it, takes its element out of the page, forgets it on the
  // environment (the info tool makes a new one at its next use, as on a fresh page) and drops it from the library's
  // list of popups to repaint. -> true when there was one. `watchReset(win)` does that at every `environment-reset`,
  // on the live page and on a replay page alike (the replayer's synthesized Reset goes the same way).
  function closeInfoPopup(env, InfoView) {
    var popup = env && env.infoPopup;
    if (!popup || typeof popup !== "object") return false;
    try {
      if (popup.view && typeof popup.hide === "function") popup.hide();
    } catch (e) {
      // The library's hide failed: the element is removed below all the same.
    }
    popup._showing = false;
    if (popup.view && popup.view.parentNode) popup.view.parentNode.removeChild(popup.view);
    delete env.infoPopup;
    var list = InfoView && Array.isArray(InfoView._instances) ? InfoView._instances : null;
    var at = list ? list.indexOf(popup) : -1;
    if (at >= 0) list.splice(at, 1);
    return true;
  }

  // A message box of the model's (the library's helpers.showMessage: a `div.message-box` appended beside the field)
  // is taken away by the library only at its own Ok or when the next box is shown; a Reset leaves it, so the episode
  // after the Reset began with an element a fresh page does not have and its first press could be that box's Ok
  // (docs/completion/027-AR2.md, cause 3: field-three-plants-breed-true, 19 of 20). Decided by the owner on
  // 2026-12-10 (docs/completion/027-FINAL.md, "Owner's answer"): the shell removes an open message box at a Reset, as
  // it does the info popup. The box's Ok callback is NOT called (in some models it restarts the run, which a Reset
  // must not do). -> how many were removed.
  function closeMessageBoxes(doc) {
    if (!doc || typeof doc.querySelectorAll !== "function") return 0;
    var boxes = Array.prototype.slice.call(doc.querySelectorAll(".message-box"));
    for (var i = 0; i < boxes.length; i++) if (boxes[i].parentNode) boxes[i].parentNode.removeChild(boxes[i]);
    return boxes.length;
  }

  function watchReset(win) {
    if (!win.document || win.__erResetWatched) return false;
    win.__erResetWatched = true;
    win.document.addEventListener("environment-reset", function () {
      var InfoView = null;
      try {
        InfoView = typeof win.require === "function" ? win.require("ui/info-view") : null;
      } catch (e) {
        InfoView = null;
      }
      closeInfoPopup(win.model && win.model.env ? win.model.env : null, InfoView);
      closeMessageBoxes(win.document);
    }, false);
    return true;
  }

  // The library's Gaussian cache as {have, next}, or null where the page has no `ExtMath`.
  function gaussianOf(win) {
    var E = win.ExtMath;
    return E ? { have: E._haveNextNextGaussian === true, next: E._nextNextGaussian } : null;
  }

  // The page's recorder: only where run.js installed the hook (a page whose model is known).
  function install(win, options) {
    var shell = win.ErShell;
    var run = win.ErRun && win.ErRun.run;
    if (!shell || !shell.ok || !run || !run.hook) return null;
    // Plan 025, unit RP3: a replay instance (`replayMode=true`) records nothing.
    if (shell.replayMode) return null;
    var rec = create({
      window: win,
      model: shell.model,
      acceptSynthetic: Boolean(options && options.acceptSynthetic),
      getEnv: function () { return win.model && win.model.env ? win.model.env : null; },
      getModel: function () { return win.model || null; },
      getTick: function () { return run.hook.current().tick; },
      rngState: function () { return win.hazbotRandom ? win.hazbotRandom.state() : null; },
      gaussian: function () { return gaussianOf(win); },
      settings: function () { return run.hook.modelState().settings; },
      seed: function () { return win.hazbotRandom ? win.hazbotRandom.seed : null; },
      build: function () { return win.ErLog ? win.ErLog.BUILD : null; }
    });
    rec.attach();
    if (typeof run.onBeforeStep === "function") run.onBeforeStep(rec.beforeStep);
    if (typeof run.onStep === "function") run.onStep(rec.afterStep);
    if (typeof run.setRecorder === "function") run.setRecorder(rec);
    rec.whenLoaded();
    return rec;
  }

  root.ErRecord = { FORMAT: FORMAT, HASH_EVERY: HASH_EVERY, RECORDED_TYPES: RECORDED_TYPES, create: create, install: install, hashState: hashState, selectorOf: selectorOf, snapshotState: snapshotState, diffState: diffState, restoreState: restoreState, closeInfoPopup: closeInfoPopup, closeMessageBoxes: closeMessageBoxes, watchReset: watchReset, gaussianOf: gaussianOf };
  if (root.document && root.ErShell) {
    // Plan 027 (D7): on every page of a known model, a replay page too (where `install` records nothing).
    if (root.ErShell.ok) watchReset(root);
    root.ErRecord.recorder = install(root);
  }
})(window);
