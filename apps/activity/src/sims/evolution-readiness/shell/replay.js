// Plan 025 (K6, K9, BG8), unit RP3: the replayer of every Evolution Readiness incarnation, the shell's (no patch;
// vendor.js is never touched: the library is wrapped here, at load, as random.js and run.js wrap it).
//
// A classic script, loaded by index.html right after record.js. It does something only in a frame opened with
// `replayMode=true` (shell.js: `ErShell.replayMode`); there it puts on the page
//
//   window.hazbotReplay = {id, ready(), used(), load(record), advance(to, budgetMs), ticks(), read(), reloadPage()
//                          [, checkpoint(), restore(cp)]}
//
// (plan 025: `id`, `used`, `reloadPage` are BG9's; the checkpoint pair is unit RP5's, offered only where proven.)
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
//  - `id`: this instance's own id (random, chosen at install), so that the host, waiting for the page it reloaded,
//    never takes the old instance for the new one (BG9).
//  - `ready()`: true once the model's environment, its view and the toolbar's Reset button exist; false from the
//    moment `reloadPage()` is called (the page is going away).
//  - `used()` (BG9): true once a record has been loaded, or the replay advanced or an input applied, in this page. A
//    used page takes no other record: going back in the film is a fresh page.
//  - `reloadPage()` (BG9): `ready()` turns false and the frame's own document is reloaded (`location.reload()`). The
//    host's hook (packages/sim-host/src/sims/evolution-readiness/run-hook.ts, `erRunHook.replay.load`) calls it when
//    the page is used, and waits for a NEW instance (another `id`, `ready()`, not `used()`) to load the record into.
//  - `load(record)` -> Promise<null | reason>. The record is shell/record.js's `{format: "er-record/1", model, seed,
//    build, start: {via, rng, settings}, inputs, ticks, hashEvery, hashes, startHash, ...}`. Refused (a reason
//    string) when the format, the model (this page's), the seed (this page's `hazbotRandom.seed`: the host opens the
//    frame with `seed=<record.seed>`) or the build (ErLog.BUILD) differs, when the record is malformed, or when the
//    page is `used()`. (BG9: RP3 built an in-page rewind here, a synthesized Reset with the fresh page's snapshot put
//    back; RP4 measured it `none` on up to 10 of the 24 models, while a fresh page replays all 24 exactly. It is
//    removed: a load on a used page is refused with a reason, never faked.) Then it brings the page to tick 0:
//      via "load": nothing to do (the page IS a fresh load with the seed);
//      via "reset" (BG8): the controls are set to `start.settings`, the generators restored to `start.rng`, and the
//        Reset press is synthesized (a click on the toolbar's Reset, inside `hazbotRandom.asInput`, as a trusted press
//        draws). With `start.leftover` (record.js: what the live Reset left behind that a fresh page lacks), the fresh
//        page's state (record.js snapshotState, taken by this load before its Reset) is put back after the
//        synthesized Reset and `leftover` laid over it.
//        Plan 027, unit AR3: with `start.gaussian` (record.js: the library's cached second Gaussian draw at the Reset
//        press), `ExtMath`'s cache is set to it before the synthesized Reset (`options.setGaussian`).
//    In every case the state hash (record.js's FNV-1a over every organism and both generator states) must then equal
//    the record's `startHash`, else `load` answers why ("... is not the record's ...") and the replay is not used.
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
//      mouse (mousedown, mouseup, click, mousemove): on the field, the event is dispatched with the field's
//        rectangle put at scale 1 (withFieldRect below: for that dispatch only, the view element's own
//        `getBoundingClientRect` answers {x: 0, y: 0, width: env.width, height: env.height}) and `pageX`/`pageY`
//        (own properties of the event) and `clientX`/`clientY` equal to the recorded environment point, so that the
//        library's `(pageX - rect.x) / scale` (EnvironmentView.addMouseHandlers, `scale = rect.width / env.width`)
//        is `(v - 0) / 1`, the recorded point EXACTLY, whatever this page's geometry. (Corrected after RP8's open
//        finding: RP3 searched for a page point P on the replay page's own geometry with (P - rect.x) / scale === v.
//        When the replay frame is scaled differently from the recording frame such a P often does not exist (the
//        library's arithmetic at the other scale skips over v), and the organism was planted an ulp or two away:
//        measured, a2p1 recorded at the activity page's scale 0.8407, replayed at 0.958: x 119.46437964105635
//        replayed as 119.46437964105637, every hash from tick 10 on different. docs/completion/025-RP8.md.)
//        Elsewhere the point at the recorded fractions of the target's rectangle;
//      touch (touchstart, touchend, touchmove): a TouchEvent with one Touch at that point (on the field: the recorded
//        environment point, dispatched at scale 1 as above) when the browser can construct both (Chrome can), else
//        the replay stops with a reason;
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
//  - `checkpoint()` -> `{ticks, bytes, ...}` | null and `restore(cp)` -> null | reason (plan 025, unit RP5; plan 019
//    N2's pair, which the host reaches through sim-host's `replayCheckpoints("hazbotReplay")`). ONE generic snapshot,
//    no per-model code (snapshotGraph below): every object reachable from the roots — the environment, the model
//    object (`window.model`), the library's `ExtMath` (its cached second Gaussian draw) and the charts' store
//    (`ErCharts.store`, plain data) — is walked, and each one's own enumerable data properties are kept (the value,
//    or a reference to the live object it holds); arrays keep their length too. Not walked, kept by reference only:
//    functions, the window and DOM nodes, events, jQuery objects, PIXI's objects and the library's two views
//    (`views/agent-view`, `views/environment-view`): the picture, not the model. Every organism is therefore kept
//    whole (its `_props`, `_x/_y`, `_viewLayer`, `isDead`, `bred`, `age` and any reference to another organism, a
//    mate, a prey or the carried one), as are the cells, `date`, `season`, `_isRunning`, `carriedAgent`, the UI state
//    (`currentState`, the info and carry tools' state objects), `defaultTraits`, the barriers, the add buttons'
//    counts and the model object's own flags and counters. Also kept: the page's own controls (an input's or select's
//    checked or value, put back with no event), both generator states, the replayer's position
//    (tick, next input, its own hashes and inputs) and run.js's tick count. `restore(cp)` puts every kept object's
//    properties back IN PLACE (the same objects: references between them hold, and the organisms keep their array
//    order), deletes the own properties added since, brings the picture along (an organism no longer in the field is
//    taken off the stage, the winter picture and the barriers redrawn, the field redrawn; the line charts' drawing
//    is dropped so that their next sample draws them whole from the restored store), and then checks that the state
//    hash is the one the checkpoint was taken with (else a reason). What it cannot keep is said here: a model's own
//    closure variables (none is known to hold state), DOM the model made (an open message box, the info popup), and
//    timers. Where that matters a model's restore does not replay the hashes of a straight advance, and the matrix
//    (fixtures/evolution-readiness/replay-matrix.json, er-replay-checkpoints.spec.ts) says `checkpoints: false`.
//    A checkpoint belongs to one instance and one load: another's is refused.
//    The pair is on `hazbotReplay` only for a model whose `checkpoints` is proven (`window.ErReplayCheckpoints[model]
//    === true`, shell/replay-checkpoints.js, held to incarnations.json's `replayCheckpoints` by replay-matrix.test.ts);
//    elsewhere the host finds no `checkpoint` function and keeps none (the viewer then loads the record again, BG9).
//    `ErReplay.replay.probe` holds the pair on every replay page, for the spec that measures it.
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

  // ---- the generic snapshot (RP5) ---------------------------------------------------------------------------------

  // The most objects one checkpoint walks; past it the checkpoint is refused (the page is not what this was built for).
  var GRAPH_LIMIT = 400000;

  // Kept by reference and never walked, whatever `isOpaque` adds: functions, the window, DOM nodes, events, jQuery.
  function baseOpaque(v, win) {
    if (typeof v === "function") return true;
    if (win && (v === win || v === win.document)) return true;
    try {
      if (v.window === v) return true;
      if (typeof v.nodeType === "number" && typeof v.nodeName === "string") return true;
      if (typeof v.jquery === "string") return true;
      if (win && typeof win.Event === "function" && v instanceof win.Event) return true;
    } catch (e) {
      return true;
    }
    var tag = Object.prototype.toString.call(v);
    return tag === "[object Date]" || tag === "[object RegExp]" || tag === "[object Promise]" || tag === "[object WeakMap]" || tag === "[object WeakSet]";
  }

  // Walks every object reachable from `roots` through own enumerable data properties, keeping, for each, its property
  // names and values (a value that is an object is the live object itself). -> {records, objects, bytes} or {reason}.
  function snapshotGraph(roots, isOpaque, win, limit) {
    var max = limit || GRAPH_LIMIT;
    var seen = new Map();
    var records = [];
    var slots = 0;
    var stack = roots.filter(function (r) { return r && typeof r === "object"; });
    while (stack.length) {
      var o = stack.pop();
      if (seen.has(o)) continue;
      seen.set(o, true);
      if (baseOpaque(o, win) || (isOpaque && isOpaque(o))) continue;
      var tag = Object.prototype.toString.call(o);
      if (tag === "[object Map]" || tag === "[object Set]") return { reason: "the model holds a " + tag.slice(8, -1) + ", which this snapshot does not keep" };
      if (ArrayBuffer.isView(o)) {
        if (typeof o.slice === "function") records.push({ o: o, typed: o.slice() });
        slots += o.length || 0;
        continue;
      }
      if (Object.isFrozen(o)) continue;
      var names = Object.keys(o);
      var k = [];
      var v = [];
      for (var i = 0; i < names.length; i++) {
        var d = Object.getOwnPropertyDescriptor(o, names[i]);
        if (!d || !("value" in d) || !d.writable) continue;
        k.push(names[i]);
        v.push(d.value);
        if (d.value && typeof d.value === "object" && !seen.has(d.value)) stack.push(d.value);
      }
      records.push({ o: o, k: k, v: v, len: Array.isArray(o) ? o.length : -1 });
      slots += k.length;
      if (records.length > max) return { reason: "the model's state is more than " + max + " objects" };
    }
    return { records: records, objects: records.length, bytes: records.length * 48 + slots * 16 };
  }

  // Puts every kept object's properties back in place: own enumerable data properties added since are deleted, an
  // array's length set, then every kept property set to its kept value.
  function restoreGraph(records) {
    for (var r = 0; r < records.length; r++) {
      var rec = records[r];
      var o = rec.o;
      if (rec.typed) {
        o.set(rec.typed);
        continue;
      }
      var keep = Object.create(null);
      for (var i = 0; i < rec.k.length; i++) keep[rec.k[i]] = true;
      if (rec.len >= 0) o.length = rec.len;
      var now = Object.keys(o);
      for (var j = 0; j < now.length; j++) {
        if (keep[now[j]]) continue;
        var d = Object.getOwnPropertyDescriptor(o, now[j]);
        if (d && "value" in d && d.configurable) delete o[now[j]];
      }
      for (var n = 0; n < rec.k.length; n++) {
        if (o[rec.k[n]] !== rec.v[n]) o[rec.k[n]] = rec.v[n];
      }
    }
  }

  // ---- the snapshot as data, and its diff (plan 027, unit AR2) -------------------------------------------------------
  //
  // A diagnostic, not part of a replay: it answers "what differs between two pages' states", which the state hash and
  // `start.leftover` (fixed lists) cannot. `describeGraph(roots, isOpaque, win)` walks what `snapshotGraph` walks (the
  // same opaque rule, own enumerable writable data properties) from NAMED roots (`{env: ..., model: ...}`), breadth
  // first, and returns plain JSON-safe data: `{nodes: {<path>: {<key>: <value text>}}, objects}` or `{reason}`. An
  // object's path is the first one the walk reached it by (root name, then `.key` per step; an array's index is its
  // key, and its `length` is listed), so the shortest; a value's text is `s:<string>`, `n:<String(number)>` (so NaN,
  // -0 as "0", and Infinity are told apart from absent), `b:true|false`, `null`, `undefined`, `fn` (a function),
  // `opaque:<tag>` (an object kept by reference only: a DOM node, a view) or `ref:<path>` (another walked object).
  // `diffGraphs(a, b, max)` compares two such descriptions (of two pages): `{equal, count, differences: [{path, key,
  // a, b}]}`, in a's walk order then b's own nodes, `a`/`b` the two value texts (`absent` where the key or the whole
  // node is missing on that side), at most `max` (default 200) listed of `count`. A node missing on one side is one
  // difference (key `*`), not one per property. `describePage(win)` is the description of a page: the checkpoint's
  // roots (the environment, `window.model`, `ExtMath`, the charts' store) plus what the snapshot cannot keep and a
  // Reset may leave: the element children of `#environment` (`dom`: tag, id, class, display, child count, two deep),
  // the open message boxes (`messages`) and both generator states (`rng`).

  function valueText(v, pathOf) {
    if (v === null) return "null";
    if (v === undefined) return "undefined";
    var t = typeof v;
    if (t === "string") return "s:" + v;
    if (t === "number") return "n:" + String(v);
    if (t === "boolean") return "b:" + v;
    if (t === "function") return "fn";
    if (t === "object") {
      var p = pathOf.get(v);
      if (p !== undefined) return "ref:" + p;
      return "opaque:" + Object.prototype.toString.call(v).slice(8, -1);
    }
    return t;
  }

  function describeGraph(roots, isOpaque, win, limit) {
    var max = limit || GRAPH_LIMIT;
    var pathOf = new Map();
    var queue = [];
    var walked = function (o) {
      if (!o || typeof o !== "object") return false;
      if (baseOpaque(o, win) || (isOpaque && isOpaque(o))) return false;
      var tag = Object.prototype.toString.call(o);
      return tag !== "[object Map]" && tag !== "[object Set]";
    };
    Object.keys(roots).forEach(function (name) {
      var r = roots[name];
      if (walked(r) && !pathOf.has(r)) {
        pathOf.set(r, name);
        queue.push(r);
      }
    });
    var pending = []; // [path, keys, values]: texts are made once every path is known
    for (var q = 0; q < queue.length; q++) {
      var o = queue[q];
      var path = pathOf.get(o);
      var keys = [];
      var values = [];
      if (ArrayBuffer.isView(o)) {
        keys.push("typed");
        values.push(Array.prototype.join.call(o, ","));
      } else {
        var names = Object.keys(o);
        for (var i = 0; i < names.length; i++) {
          var d = Object.getOwnPropertyDescriptor(o, names[i]);
          if (!d || !("value" in d)) continue;
          keys.push(names[i]);
          values.push(d.value);
          if (walked(d.value) && !pathOf.has(d.value)) {
            pathOf.set(d.value, path + "." + names[i]);
            queue.push(d.value);
          }
        }
        if (Array.isArray(o)) {
          keys.push("length");
          values.push(o.length);
        }
      }
      pending.push([path, keys, values]);
      if (pending.length > max) return { reason: "the model's state is more than " + max + " objects" };
    }
    var nodes = {};
    for (var n = 0; n < pending.length; n++) {
      var node = {};
      for (var k = 0; k < pending[n][1].length; k++) node[pending[n][1][k]] = valueText(pending[n][2][k], pathOf);
      nodes[pending[n][0]] = node;
    }
    return { nodes: nodes, objects: pending.length };
  }

  function diffGraphs(a, b, max) {
    var cap = max == null ? 200 : max;
    var out = [];
    var count = 0;
    var add = function (path, key, x, y) {
      count += 1;
      if (out.length < cap) out.push({ path: path, key: key, a: x, b: y });
    };
    var an = (a && a.nodes) || {};
    var bn = (b && b.nodes) || {};
    var has = Object.prototype.hasOwnProperty;
    Object.keys(an).forEach(function (path) {
      if (!has.call(bn, path)) return add(path, "*", "present", "absent");
      var x = an[path];
      var y = bn[path];
      Object.keys(x).forEach(function (key) {
        if (!has.call(y, key)) add(path, key, x[key], "absent");
        else if (x[key] !== y[key]) add(path, key, x[key], y[key]);
      });
      Object.keys(y).forEach(function (key) {
        if (!has.call(x, key)) add(path, key, "absent", y[key]);
      });
    });
    Object.keys(bn).forEach(function (path) {
      if (!has.call(an, path)) add(path, "*", "absent", "present");
    });
    return { equal: count === 0, count: count, differences: out };
  }

  function describeDom(el, depth) {
    var out = [];
    if (!el) return out;
    for (var c = el.firstElementChild; c; c = c.nextElementSibling) {
      var item = { tag: c.tagName.toLowerCase(), id: c.id || "", cls: typeof c.className === "string" ? c.className : "", display: c.style ? c.style.display || "" : "", children: c.childElementCount };
      if (depth > 1 && c.childElementCount) item.inside = describeDom(c, depth - 1);
      out.push(item);
    }
    return out;
  }

  function describePage(win) {
    var env = win.model && win.model.env ? win.model.env : null;
    var d = describeGraph({ env: env, model: win.model || null, ExtMath: win.ExtMath || null, charts: win.ErCharts ? win.ErCharts.store : null }, libraryViews(win), win);
    var doc = win.document;
    d.dom = describeDom(doc.getElementById("environment"), 2);
    d.messages = Array.prototype.map.call(doc.querySelectorAll(".message-box, .modal-dialog"), function (m) { return String(m.textContent || "").slice(0, 120); });
    d.rng = win.hazbotRandom ? win.hazbotRandom.state() : null;
    d.hash = win.ErRecord && env ? win.ErRecord.hashState(env, d.rng) : null;
    return d;
  }

  function newId(win) {
    try {
      var a = new win.Uint32Array(2);
      win.crypto.getRandomValues(a);
      return "er-replay-" + a[0].toString(36) + a[1].toString(36);
    } catch (e) {
      return "er-replay-" + Date.now().toString(36) + "-" + String(Math.floor((win && win.performance ? win.performance.now() : 0) * 1000));
    }
  }

  // options: {window, model, seed () -> number|null, build () -> string|null, getEnv () -> Environment|null,
  //           rng: {state () -> {model, input}, restore (st), asInput (fn)}, isPress (type, el) -> boolean,
  //           hash () -> uint32, now () -> ms, getModel () -> window.model|null, snapshotState, restoreState
  //           (record.js's); BG9: id (string), reload () (the frame's own reload); RP5: roots () -> [object] (the
  //           snapshot's roots), isOpaque (v) -> boolean (more objects kept by reference only), run: {position (),
  //           setPosition (p)} (run.js's tick count), checkpoints: boolean (the pair goes on the api)}
  function create(options) {
    var win = options.window;
    var doc = win.document;
    var getEnv = options.getEnv;
    var rng = options.rng;
    var now = options.now || function () { return Date.now(); };
    var id = options.id || newId(win);

    var record = null;
    var used = false; // BG9: a record was loaded, a step taken or an input applied in this page
    var reloading = false; // BG9: reloadPage() was called
    var loads = 0; // the loads accepted in this page (a checkpoint belongs to one)
    var applied = 0; // index of the next record input
    var own = null;
    var firstDifference = null;
    var reason = null;
    var dispatching = 0; // > 0 while the replayer dispatches an event
    var autoFired = []; // [{el, type}]: input/change events the browser fired during the current press's dispatch
    var listeners = [];
    var getModel = options.getModel || function () { return null; };

    function listen(target, type, fn, capture) {
      target.addEventListener(type, fn, capture);
      listeners.push([target, type, fn, capture]);
    }

    function fieldView(env) {
      return env && typeof env.getView === "function" && env.getView() ? env.getView().view : null;
    }

    // Runs `fn` with `el.getBoundingClientRect()` answering the field at scale 1 at the origin ({x: 0, y: 0, width:
    // env.width, height: env.height}), then puts back what was there (an own property, as a test stand-in sets, or the
    // prototype's). The library reads the rectangle inside its own listener, during the dispatch.
    function withFieldRect(el, env, fn) {
      var had = Object.prototype.hasOwnProperty.call(el, "getBoundingClientRect");
      var prev = had ? Object.getOwnPropertyDescriptor(el, "getBoundingClientRect") : null;
      var w = env.width;
      var h = env.height > 0 ? env.height : w;
      var rect = typeof win.DOMRect === "function" ? new win.DOMRect(0, 0, w, h) : { x: 0, y: 0, left: 0, top: 0, width: w, height: h, right: w, bottom: h };
      Object.defineProperty(el, "getBoundingClientRect", { value: function () { return rect; }, configurable: true, writable: true });
      try {
        return fn();
      } finally {
        if (prev) Object.defineProperty(el, "getBoundingClientRect", prev);
        else delete el.getBoundingClientRect;
      }
    }

    function ready() {
      if (reloading) return false;
      var env = getEnv();
      return Boolean(env && fieldView(env) && doc.querySelector('.toolbar [data-testid="reset"]'));
    }

    // BG9: the frame's own document is reloaded; this instance is never ready again.
    function reloadPage() {
      reloading = true;
      if (typeof options.reload === "function") options.reload();
      return null;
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
        // The recorded environment point itself: dispatched inside withFieldRect (the field at scale 1 at the origin).
        if (typeof input.x !== "number" || typeof input.y !== "number" || !env || !(env.width > 0)) return null;
        return { pageX: input.x, pageY: input.y, clientX: input.x, clientY: input.y };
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
      if (input.target === "field") withFieldRect(el, env, function () { return dispatch(el, built.event); });
      else dispatch(el, built.event);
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

    // A fresh page to the record's tick 0 (see the header); null, or why not.
    function toStart(r) {
      var env = getEnv();
      if (!env) return "the replay page's model has no environment";
      if (r.start.via === "reset") {
        // The fresh page's state a Reset does not clear (record.js snapshotState), taken before the Reset.
        var fresh = options.snapshotState(env, getModel());
        autoFired = [];
        if (env._isRunning) env._isRunning = false;
        applySettings(r.start.settings);
        rng.restore(r.start.rng);
        // Plan 027, unit AR3: the library's cached second Gaussian draw as the Reset press found it (record.js header,
        // `start.gaussian`), put back before the Reset so that the Reset's own draws and the episode's go as recorded.
        // A record without one (none was cached, or a record from before plan 027): the fresh page's, which is none.
        if (typeof r.start.gaussian === "number") {
          if (typeof options.setGaussian !== "function" || options.setGaussian(r.start.gaussian) !== true) return "the record carries the library's cached Gaussian draw and this replay page cannot put it back";
        }
        if (!pressReset()) return "the replay page has no Reset button";
        // The Reset press's draws are the record's own, so the generators stay where they went. An older record
        // without `leftover`: left as the synthesized Reset made it.
        if (isObj(r.start.leftover)) options.restoreState(env, getModel(), fresh, r.start.leftover);
      }
      var h = options.hash();
      if (h !== r.startHash) {
        var what = r.start.via === "reset" ? "after the synthesized Reset" : "on load";
        return "the replay's state at tick 0 " + what + " (hash " + h + ") is not the record's (" + r.startHash + ")";
      }
      return null;
    }

    function load(r) {
      if (used) return Promise.resolve("this replay page has been used (a record was loaded or advanced here): a record loads only into a fresh page (reloadPage())");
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
      used = true;
      var why = toStart(r);
      own = { ticks: 0, hashes: [], inputs: [], startHash: options.hash() };
      if (why) {
        reason = why;
        return Promise.resolve(why);
      }
      record = copy(r);
      loads += 1;
      return Promise.resolve(null);
    }

    // ---- checkpoints (RP5; see the header) ---------------------------------------------------------------------------

    var lastCheckpointReason = null;

    function checkpoint() {
      lastCheckpointReason = null;
      var env = getEnv();
      if (!record || !own || firstDifference || reason || !env) {
        lastCheckpointReason = "no loaded replay that is still exact";
        return null;
      }
      var roots = typeof options.roots === "function" ? options.roots() : [env, getModel()];
      var snap = snapshotGraph(roots, options.isOpaque, win);
      if (snap.reason) {
        lastCheckpointReason = snap.reason;
        return null;
      }
      var view = env.getView && env.getView();
      return {
        ticks: own.ticks,
        bytes: snap.bytes,
        objects: snap.objects,
        instance: id,
        load: loads,
        hash: options.hash(),
        graph: snap.records,
        rng: rng.state(),
        replayer: { applied: applied, hashes: own.hashes.slice(), inputs: copy(own.inputs) },
        run: options.run && typeof options.run.position === "function" ? options.run.position() : null,
        view: view ? { showingWinter: view.showingWinter, showingBarriers: view.showingBarriers } : null,
        controls: readControls()
      };
    }

    // The page's own controls (every input and select with a data-testid: a radio's or checkbox's `checked`, else its
    // `value`), kept and put back silently (no event): a handler reads them, and the browser fires a radio's change
    // only when its click changes it (the skip rule).
    function readControls() {
      var out = [];
      var els = doc.querySelectorAll("input[data-testid], select[data-testid]");
      for (var i = 0; i < els.length; i++) {
        var el = els[i];
        out.push({ el: el, checked: Boolean(el.checked), value: String(el.value != null ? el.value : "") });
      }
      return out;
    }

    function restoreControls(list) {
      (list || []).forEach(function (c) {
        if (c.el.type === "radio" || c.el.type === "checkbox") {
          if (Boolean(c.el.checked) !== c.checked) c.el.checked = c.checked;
        } else if (String(c.el.value) !== c.value) c.el.value = c.value;
      });
    }

    // Brings the picture to the restored model: organisms that were drawn and are no longer where they were drawn
    // (in the field, or carried) are taken off the stage (the next redraw puts each where it now is), the winter
    // picture and the barriers as they were, the line charts' drawing dropped (their next sample draws them whole).
    function restoreView(env, drawnAgents, drawnCarried, was) {
      var view = env.getView && env.getView();
      if (!view) return;
      try {
        var nowIn = new Set(env.agents);
        drawnAgents.forEach(function (a) {
          if (!nowIn.has(a) && typeof view.removeAgent === "function") view.removeAgent(a);
        });
        if (drawnCarried && drawnCarried !== env.carriedAgent && typeof view.removeCarriedAgent === "function") view.removeCarriedAgent(drawnCarried);
        if (was) {
          if (was.showingWinter !== view.showingWinter) {
            if (was.showingWinter && typeof view.addWinterImage === "function") view.addWinterImage();
            else if (!was.showingWinter && typeof view.removeWinterImage === "function") view.removeWinterImage();
          }
          view.showingBarriers = was.showingBarriers;
        }
        if (view.barrierGraphics && typeof view.rerenderBarriers === "function") view.rerenderBarriers();
      } catch (e) {
        // The picture only.
      }
      var lines = doc.querySelectorAll("polyline.er-line");
      for (var i = 0; i < lines.length; i++) lines[i].parentNode.removeChild(lines[i]);
      syncView(env);
    }

    function restore(cp) {
      if (!isObj(cp) || !Array.isArray(cp.graph) || !isObj(cp.replayer)) return "not a checkpoint of this replayer";
      if (cp.instance !== id) return "the checkpoint was taken in another replay page";
      if (!record || cp.load !== loads) return "the checkpoint was taken before the record now loaded was loaded";
      var env = getEnv();
      if (!env) return "the replay page's model has no environment";
      var drawnAgents = env.agents.slice();
      var drawnCarried = env.carriedAgent || null;
      restoreGraph(cp.graph);
      rng.restore(cp.rng);
      applied = cp.replayer.applied;
      own.ticks = cp.ticks;
      own.hashes = cp.replayer.hashes.slice();
      own.inputs = copy(cp.replayer.inputs);
      firstDifference = null;
      reason = null;
      autoFired = [];
      if (cp.run && options.run && typeof options.run.setPosition === "function") options.run.setPosition(cp.run);
      restoreControls(cp.controls);
      restoreView(getEnv(), drawnAgents, drawnCarried, cp.view);
      var h = options.hash();
      if (h !== cp.hash) {
        reason = "the state restored from the checkpoint at tick " + cp.ticks + " (hash " + h + ") is not the one it was taken with (" + cp.hash + ")";
        return reason;
      }
      return null;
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

    var api = {
      id: id,
      ready: ready,
      used: function () { return used; },
      load: load,
      advance: advance,
      ticks: function () { return own ? own.ticks : 0; },
      read: read,
      reloadPage: reloadPage
    };
    if (options.checkpoints === true) {
      api.checkpoint = checkpoint;
      api.restore = restore;
    }
    return {
      attach: attach,
      detach: detach,
      api: api,
      // The pair on every page, for the spec that measures it (er-replay-checkpoints.spec.ts), with why the last
      // checkpoint was not given.
      probe: { checkpoint: checkpoint, restore: restore, whyNot: function () { return lastCheckpointReason; } }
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

  // The picture's objects, kept by reference by a checkpoint: anything whose prototype chain holds the prototype of
  // one of PIXI's classes, or of the library's two views.
  function libraryViews(win) {
    var protos = new Set();
    var add = function (C) {
      if (typeof C === "function" && C.prototype && C.prototype !== Object.prototype && C.prototype !== Function.prototype) protos.add(C.prototype);
    };
    try {
      add(win.require("views/agent-view"));
      add(win.require("views/environment-view"));
    } catch (e) {
      // No such module: nothing to add.
    }
    if (win.PIXI && typeof win.PIXI === "object") Object.keys(win.PIXI).forEach(function (k) { add(win.PIXI[k]); });
    return function (v) {
      var p = Object.getPrototypeOf(v);
      for (var depth = 0; p && p !== Object.prototype && depth < 12; depth++) {
        if (protos.has(p)) return true;
        p = Object.getPrototypeOf(p);
      }
      return false;
    };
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
    var getEnv = function () { return win.model && win.model.env ? win.model.env : null; };
    var replay = create({
      window: win,
      model: shell.model,
      seed: function () { return hr.seed; },
      build: function () { return win.ErLog ? win.ErLog.BUILD : null; },
      getEnv: getEnv,
      rng: hr,
      isPress: function (type, el) { return win.ErRandom ? win.ErRandom.isPress(type, el) : false; },
      hash: function () { return win.ErRecord.hashState(getEnv(), hr.state()); },
      getModel: function () { return win.model || null; },
      snapshotState: win.ErRecord.snapshotState,
      restoreState: win.ErRecord.restoreState,
      setGaussian: function (next) {
        var E = win.ExtMath;
        if (!E) return false;
        E._nextNextGaussian = next;
        E._haveNextNextGaussian = true;
        return true;
      },
      reload: function () { win.location.reload(); },
      roots: function () {
        return [getEnv(), win.model || null, win.ExtMath || null, win.ErCharts ? win.ErCharts.store : null];
      },
      isOpaque: libraryViews(win),
      run: win.ErRun && win.ErRun.run && typeof win.ErRun.run.position === "function" ? win.ErRun.run : null,
      checkpoints: Boolean(win.ErReplayCheckpoints && win.ErReplayCheckpoints[shell.model] === true)
    });
    replay.attach();
    win.document.documentElement.setAttribute("data-er-replay", "true");
    win.hazbotReplay = replay.api;
    return replay;
  }

  root.ErReplay = { FORMAT: FORMAT, GUARDED: GUARDED, VIEWING: VIEWING, create: create, install: install, wrapStart: wrapStart, snapshotGraph: snapshotGraph, restoreGraph: restoreGraph, describeGraph: describeGraph, diffGraphs: diffGraphs, describePage: describePage };
  if (root.document && root.ErShell) root.ErReplay.replay = install(root);
})(window);
