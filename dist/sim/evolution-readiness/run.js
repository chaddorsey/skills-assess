// Plan 022 (K10), unit ER3: the state hook of every Evolution Readiness incarnation, the shell's (no patch).
//
// A classic script, loaded by index.html right after random.js (so after the library and the incarnation's scripts,
// before the models' window.onload). On a page whose model is known it puts on the page
//
//   window.hazbotRun = {format: "er-run/1", build, current(), modelState(), digests(), record(), hash()}
//
//  - `build`: ErLog's build string, "er/<pin sha, 7>+<patch count>+<shell version>" (log.js, which holds it to the
//    lock and the patch folder). log.js loads after this file, so `build` is read from it when first asked for.
//  - `modelState()`: plain data, `{model, date, season, running, counts, settings}`:
//      counts:   {<speciesName>: {total, by: {<trait>: {<value>: n}}}} over the environment's agents, the traits being
//                those that pick an image (TRAITS below) and the health bands (HEALTH_BANDS);
//      settings: {<data-testid>: value} of the page's own controls (input, select): a radio or a checkbox its
//                `checked`, anything else its `value`; the speed slider is left out (it changes the delay between
//                ticks, not what a tick does).
//  - `current()`: `{model, seed, tick, running}`; `tick` is the number of `Environment.prototype.step` calls completed
//    since the page loaded or the environment was last reset (`environment-reset`).
//  - `digests()`: `{"50": <sha-256 hex>|null, "100": <sha-256 hex>|null}`, the sha-256 of `canonical(modelState())`
//    taken right after tick 50 and tick 100 (null until that tick is reached; a reset clears both).
//    `canonical` is JSON with every object's keys sorted.
//  - Plan 025, unit RP1: `record()` and `hash()` delegate to the episode recorder (shell/record.js, loaded right after
//    this file, which calls `setRecorder`); both are null until it is installed. The step wrapper also calls the
//    recorder's listeners: `onBeforeStep(fn)` before each step, `onStep(fn(tick))` after it, once the tick has been
//    counted (and the digest taken): step completes -> tick++ -> listeners (record.js hashes there).
//    `format`, `current()`, `modelState()` and `digests()` are unchanged (fixtures pin the digests).
//  - Plan 025, unit RP5: `ErRun.run.position()` / `setPosition(p)` (the installed object, not `hazbotRun`): the tick
//    count and the digests, kept and put back by the replayer's checkpoint (shell/replay.js).
//
// `create(options)` makes the hook without installing it, for shell/run.test.ts.
(function (root) {
  "use strict";

  var FORMAT = "er-run/1";
  var DIGEST_TICKS = [50, 100];
  // The agent traits whose values pick an image in the species files (interactives/species/*.coffee: imageRules).
  var TRAITS = ["color", "size", "roots", "root size", "has flowers"];
  // Health bands, as the image rules draw them: varied plants wilt at health <= 0.99; the fast plants dry at
  // chance of survival <= 0.999.
  var HEALTH_BANDS = [
    { trait: "health", band: "health band", above: 0.99 },
    { trait: "chance of survival", band: "survival band", above: 0.999 }
  ];
  var SPEED_SLIDER = "speed-slider";

  // ---- sha-256 (FIPS 180-4), synchronous, over the UTF-8 bytes of a string ----------------------------------------

  var K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ];

  function utf8(str) {
    var out = [];
    for (var i = 0; i < str.length; i++) {
      var c = str.charCodeAt(i);
      if (c >= 0xd800 && c <= 0xdbff && i + 1 < str.length) {
        var d = str.charCodeAt(i + 1);
        if (d >= 0xdc00 && d <= 0xdfff) {
          c = 0x10000 + ((c - 0xd800) << 10) + (d - 0xdc00);
          i++;
        }
      }
      if (c < 0x80) out.push(c);
      else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 63));
      else if (c < 0x10000) out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
      else out.push(0xf0 | (c >> 18), 0x80 | ((c >> 12) & 63), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
    }
    return out;
  }

  function sha256(str) {
    var bytes = utf8(str);
    var bitLength = bytes.length * 8;
    bytes.push(0x80);
    while (bytes.length % 64 !== 56) bytes.push(0);
    var hi = Math.floor(bitLength / 4294967296);
    var lo = bitLength >>> 0;
    bytes.push((hi >>> 24) & 255, (hi >>> 16) & 255, (hi >>> 8) & 255, hi & 255);
    bytes.push((lo >>> 24) & 255, (lo >>> 16) & 255, (lo >>> 8) & 255, lo & 255);
    var h = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    var w = new Array(64);
    for (var off = 0; off < bytes.length; off += 64) {
      for (var t = 0; t < 16; t++) {
        var j = off + 4 * t;
        w[t] = ((bytes[j] << 24) | (bytes[j + 1] << 16) | (bytes[j + 2] << 8) | bytes[j + 3]) | 0;
      }
      for (t = 16; t < 64; t++) {
        var x = w[t - 15], y = w[t - 2];
        var s0 = ((x >>> 7) | (x << 25)) ^ ((x >>> 18) | (x << 14)) ^ (x >>> 3);
        var s1 = ((y >>> 17) | (y << 15)) ^ ((y >>> 19) | (y << 13)) ^ (y >>> 10);
        w[t] = (w[t - 16] + s0 + w[t - 7] + s1) | 0;
      }
      var a = h[0], b = h[1], c = h[2], d = h[3], e = h[4], f = h[5], g = h[6], k = h[7];
      for (t = 0; t < 64; t++) {
        var S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
        var ch = (e & f) ^ (~e & g);
        var t1 = (k + S1 + ch + K[t] + w[t]) | 0;
        var S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
        var maj = (a & b) ^ (a & c) ^ (b & c);
        var t2 = (S0 + maj) | 0;
        k = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      h[0] = (h[0] + a) | 0; h[1] = (h[1] + b) | 0; h[2] = (h[2] + c) | 0; h[3] = (h[3] + d) | 0;
      h[4] = (h[4] + e) | 0; h[5] = (h[5] + f) | 0; h[6] = (h[6] + g) | 0; h[7] = (h[7] + k) | 0;
    }
    var hex = "";
    for (var i = 0; i < 8; i++) hex += ("00000000" + (h[i] >>> 0).toString(16)).slice(-8);
    return hex;
  }

  // JSON with every object's keys sorted (arrays keep their order).
  function canonical(v) {
    if (v === null || typeof v !== "object") return JSON.stringify(v === undefined ? null : v);
    if (Array.isArray(v)) return "[" + v.map(canonical).join(",") + "]";
    return "{" + Object.keys(v).sort().map(function (key) { return JSON.stringify(key) + ":" + canonical(v[key]); }).join(",") + "}";
  }

  // ---- the model's state ------------------------------------------------------------------------------------------

  function valueKey(v) {
    return typeof v === "string" ? v : JSON.stringify(v);
  }

  function countAgents(agents) {
    var counts = {};
    for (var i = 0; i < agents.length; i++) {
      var agent = agents[i];
      var name = agent && agent.species && typeof agent.species.speciesName === "string" ? agent.species.speciesName : "?";
      var props = agent && typeof agent.getAllProperties === "function" ? agent.getAllProperties() : (agent && agent._props) || {};
      var entry = counts[name] || (counts[name] = { total: 0, by: {} });
      entry.total += 1;
      var tally = function (trait, value) {
        var by = entry.by[trait] || (entry.by[trait] = {});
        var key = valueKey(value);
        by[key] = (by[key] || 0) + 1;
      };
      for (var t = 0; t < TRAITS.length; t++) {
        var v = props[TRAITS[t]];
        if (v !== undefined && v !== null && (typeof v !== "number" || isFinite(v))) tally(TRAITS[t], v);
      }
      for (var b = 0; b < HEALTH_BANDS.length; b++) {
        var hb = HEALTH_BANDS[b];
        var n = props[hb.trait];
        if (typeof n === "number" && isFinite(n)) tally(hb.band, n > hb.above ? "high" : "low");
      }
    }
    return counts;
  }

  // The models whose organisms sit in boxes of different light, and the trait that names the kind of plant in a box.
  var PLACE_MODELS = {
    "five-sunlight-one-plant": { by: "sunlight", kind: "size" },
    "five-sunlight-three-plants": { by: "sunlight", kind: "size" },
    "five-sunlight-three-plants-graph": { by: "sunlight", kind: "size" },
    // Plan 030 ER2 (the owner's round-6 EA-E-places-three = fund): the three flower boxes of a2p7 and a3p2 (light 7, 6, 5;
    // environments/sunlight-3-flowerboxes sets `sunlight` per row).
    "three-sunlight": { by: "sunlight", kind: "size" }
  };

  function compareKinds(a, b) {
    var na = Number(a), nb = Number(b);
    if (isFinite(na) && isFinite(nb) && a !== "" && b !== "") return na - nb;
    return a < b ? -1 : a > b ? 1 : 0;
  }

  // Per (place, kind): how many organisms, how many with flowers, mature, healthy. Null for a model with no places
  // or no environment. Kept OUT of modelState() (its digests are pinned).
  function placesOf(model, env) {
    var spec = Object.prototype.hasOwnProperty.call(PLACE_MODELS, model) ? PLACE_MODELS[model] : null;
    if (!spec || !env || !env.agents) return null;
    var cells = {};
    for (var i = 0; i < env.agents.length; i++) {
      var agent = env.agents[i];
      if (!agent) continue;
      var place;
      try { place = agent.get(spec.by); } catch (e) { continue; }
      if (typeof place !== "number" || !isFinite(place)) continue;
      var props = typeof agent.getAllProperties === "function" ? agent.getAllProperties() : agent._props || {};
      var kv = props[spec.kind];
      if (kv === undefined || kv === null) continue;
      var kind = valueKey(kv);
      var key = place + "|" + kind;
      var cell = cells[key] || (cells[key] = { place: place, kind: kind, total: 0, flowers: 0, mature: 0, healthy: 0 });
      cell.total += 1;
      if (props["has flowers"] === true) cell.flowers += 1;
      var maturity = agent.species && agent.species.defs ? agent.species.defs.MATURITY_AGE : undefined;
      if (typeof props.age === "number" && typeof maturity === "number" && props.age > maturity) cell.mature += 1;
      if (typeof props.health === "number" && props.health > 0.99) cell.healthy += 1;
    }
    var list = Object.keys(cells).map(function (k) { return cells[k]; });
    list.sort(function (a, b) { return b.place - a.place || compareKinds(a.kind, b.kind); });
    return { by: spec.by, kind: spec.kind, cells: list };
  }

  function readSettings(doc) {
    var settings = {};
    var controls = doc.querySelectorAll("input[data-testid], select[data-testid]");
    for (var i = 0; i < controls.length; i++) {
      var c = controls[i];
      var id = c.getAttribute("data-testid");
      if (id === SPEED_SLIDER) continue;
      settings[id] = c.type === "radio" || c.type === "checkbox" ? Boolean(c.checked) : String(c.value);
    }
    return settings;
  }

  function stateOf(model, env, doc) {
    return {
      model: model,
      date: env && typeof env.date === "number" ? env.date : null,
      season: env && typeof env.season === "string" ? env.season : null,
      running: Boolean(env && env._isRunning),
      counts: countAgents(env && env.agents ? env.agents : []),
      settings: readSettings(doc)
    };
  }

  // options: {document, model, seed () -> number|null, getEnv () -> Environment|null, build () -> string}
  function create(options) {
    var tick = 0;
    var digests = {};
    var stepListeners = [];
    var beforeListeners = [];
    var recorder = null;
    var reset = function () {
      tick = 0;
      digests = {};
    };
    var modelState = function () { return stateOf(options.model, options.getEnv(), options.document); };
    var afterStep = function () {
      tick += 1;
      if (DIGEST_TICKS.indexOf(tick) >= 0) digests[tick] = sha256(canonical(modelState()));
      for (var i = 0; i < stepListeners.length; i++) stepListeners[i](tick);
    };
    var beforeStep = function () {
      for (var i = 0; i < beforeListeners.length; i++) beforeListeners[i]();
    };
    var hook = {
      format: FORMAT,
      get build() { return options.build(); },
      current: function () {
        var env = options.getEnv();
        return { model: options.model, seed: options.seed(), tick: tick, running: Boolean(env && env._isRunning) };
      },
      modelState: modelState,
      places: function () { return placesOf(options.model, options.getEnv()); },
      digests: function () {
        var out = {};
        DIGEST_TICKS.forEach(function (t) { out[String(t)] = Object.prototype.hasOwnProperty.call(digests, t) ? digests[t] : null; });
        return out;
      },
      record: function (which) { return recorder ? recorder.record(which) : null; },
      hash: function () { return recorder ? recorder.hash() : null; }
    };
    return {
      hook: hook,
      afterStep: afterStep,
      beforeStep: beforeStep,
      reset: reset,
      onStep: function (fn) { stepListeners.push(fn); },
      onBeforeStep: function (fn) { beforeListeners.push(fn); },
      setRecorder: function (r) { recorder = r; },
      // Plan 025, unit RP5: the tick count and the digests taken, as plain data, and put back (the replayer's
      // checkpoint; not on `hazbotRun`).
      position: function () { return { tick: tick, digests: JSON.parse(JSON.stringify(digests)) }; },
      setPosition: function (p) {
        tick = p.tick;
        digests = JSON.parse(JSON.stringify(p.digests || {}));
      }
    };
  }

  // Wraps Environment.prototype.step (once) so that each completed step counts a tick.
  function wrapStep(Environment, run) {
    var proto = Environment && Environment.prototype;
    if (!proto || typeof proto.step !== "function" || proto.step.__erCounted) return false;
    var step = proto.step;
    proto.step = function () {
      if (run.beforeStep) run.beforeStep();
      var out = step.apply(this, arguments);
      run.afterStep();
      return out;
    };
    proto.step.__erCounted = true;
    return true;
  }

  function install(win) {
    var shell = win.ErShell;
    if (!shell || !shell.ok || typeof win.require !== "function") return null;
    var Environment;
    try {
      Environment = win.require("models/environment");
    } catch (e) {
      return null;
    }
    var run = create({
      document: win.document,
      model: shell.model,
      seed: function () { return win.hazbotRandom ? win.hazbotRandom.seed : null; },
      getEnv: function () { return win.model && win.model.env ? win.model.env : null; },
      build: function () { return win.ErLog ? win.ErLog.BUILD : null; }
    });
    wrapStep(Environment, run);
    win.document.addEventListener("environment-reset", run.reset, false);
    win.hazbotRun = run.hook;
    return run;
  }

  root.ErRun = { FORMAT: FORMAT, DIGEST_TICKS: DIGEST_TICKS, TRAITS: TRAITS, create: create, install: install, wrapStep: wrapStep, sha256: sha256, canonical: canonical, stateOf: stateOf, placesOf: placesOf, PLACE_MODELS: PLACE_MODELS };
  if (root.document && root.ErShell) root.ErRun.run = install(root);
})(window);
