// The Lab water model's run hook: the pure part (plan 016, unit L6a; section 6b.3 L6a). No DOM: shell.js puts it on
// the page as `window.hazbotRun` (every instance) and `window.hazbotReplay` (an instance with replayMode=true).
//
// What a Lab span depends on (read in the pinned `water/js/water-model.coffee` and `lib/agentscript/agentscript.js`):
//  - the template (its JSON sets every patch's type and any water already in the ground);
//  - the random draws, which patch 0002 (`patches/lab/0002-seeded-draws.patch`) takes from a seeded generator while the
//    model steps (rain's x, percolation, the direction of flow, evaporation, an evaporating drop's heading), so the
//    seed the shell put in the water page's URL decides them; the droplet "Follow water droplet" picks draws from a
//    separate generator, so following never changes the model;
//  - the rain probability (the rain slider, which a student may move mid-span) and the evaporation probability (the
//    definition's, 0 in both interactives);
//  - the surface flags every patch is given when the model starts (`WaterModel.start`), from the patch types alone;
//  - the number of ticks: each `APP.anim.step()` is one tick (016-L0.md: the model never ends by itself).
// So the record of a span is the seed, the template, the settings at its first tick, every rain change with the tick
// it took effect at (the ticks completed before it), the tick count, a hash of the model's state at tick 0, and a
// 32-bit hash of the state after each tick (to name the first tick a replay differs at). The model state (for the
// digest, contracts-side in apps/activity's member) is every water agent's position, breed by breed in each breed's
// own order, and the tick count.
//
// Tested by `../run-hook-shell.test.ts` with a fake model.

export const LAB_RUN_FORMAT = 1;
// The build's identity for a saved item (K12, V7): the replay is offered only on the build an item was saved on. The
// Lab is a static copy (no hashed script name), so the shell names it: bump this whenever the pinned model files, the
// patch series (patches/lab/) or this run hook change in a way that changes a run.
export const LAB_BUILD = "lab-water/1+0002-seeded-draws";
// The model's agent breeds (`agentBreeds "rain wellWater evap spray"`), in a fixed order.
export const LAB_BREEDS = ["rain", "evap", "wellWater", "spray"];

const breedOf = (app, name) => (app && app[name] && typeof app[name].length === "number" ? app[name] : []);

// The model state now: the tick count and every agent's position, breed by breed (x0, y0, x1, y1, ...).
export function modelStateOf(app) {
  const breeds = {};
  for (const name of LAB_BREEDS) {
    const set = breedOf(app, name);
    const xy = new Float64Array(set.length * 2);
    for (let i = 0; i < set.length; i++) {
      xy[2 * i] = set[i].x;
      xy[2 * i + 1] = set[i].y;
    }
    breeds[name] = xy;
  }
  return { format: LAB_RUN_FORMAT, ticks: app.anim.ticks, breeds };
}

// A 32-bit hash of the same state (FNV-1a over 32-bit words: each breed's count, then each position's two float64s).
const f64 = new Float64Array(1);
const words = new Uint32Array(f64.buffer);
export function stateHash(app) {
  let h = 0x811c9dc5;
  const mix = (w) => {
    h = Math.imul(h ^ w, 0x01000193) >>> 0;
  };
  for (const name of LAB_BREEDS) {
    const set = breedOf(app, name);
    mix(set.length >>> 0);
    for (let i = 0; i < set.length; i++) {
      f64[0] = set[i].x;
      mix(words[0]);
      mix(words[1]);
      f64[0] = set[i].y;
      mix(words[0]);
      mix(words[1]);
    }
  }
  return h >>> 0;
}

// Whether the model's template has loaded.
export function templateLoaded(app) {
  const t = app && app.template;
  return typeof t === "string" && t !== "" && !!app.templateData && app.templateData[t] !== undefined && app.templateData[t] !== null;
}

// The surface flags `WaterModel.start` sets on every patch: "set" (on every patch), "unset" (on none) or "mixed".
// A fresh model's FIRST start steps once before it sets them: `Model.start` -> `Animator.start` -> `animate` ->
// `animateDraws` calls `step()` synchronously (agentscript.js, Animator.prototype.animateDraws), and only then does
// `WaterModel.start` set the flags (water-model.coffee, `start`). So a span's first tick runs with them unset when the
// span is the model's first start, and set when the model was started before. The record keeps which
// (`readyAtStart`), and the replay does the same.
export function surfaceFlags(app) {
  let set = 0;
  let unset = 0;
  for (const p of app && app.patches ? app.patches : []) {
    if (p.isOnSurface === undefined && p.isOnAirSurface === undefined) unset += 1;
    else if (p.isOnSurface !== undefined && p.isOnAirSurface !== undefined) set += 1;
    else return "mixed";
  }
  if (set > 0 && unset > 0) return "mixed";
  return set > 0 ? "set" : "unset";
}

// Whether the model steps as a run that has been started before does: its template loaded, the surface flags set.
export function readyToStep(app) {
  return templateLoaded(app) && surfaceFlags(app) === "set";
}

// The surface flags, as `WaterModel.start` sets them (its own two methods), for a replay instance that never starts.
export function setSurfaceFlags(app) {
  for (const p of app.patches) {
    p.isOnSurface = app.isOnSurface(p);
    p.isOnAirSurface = app.isOnAirSurface(p);
  }
}

// A model's patches as before its first start: no surface flags.
export function clearSurfaceFlags(app) {
  for (const p of app.patches) {
    delete p.isOnSurface;
    delete p.isOnAirSurface;
  }
}

// ---- The live record ----------------------------------------------------------------------------------------------

// One model load's record. `beforeStep(app)` and `afterStep(app)` are called around every step of the model (the
// shell wraps the model's own `step`); `start(data)` at the span's first `StartedModel`.
export function createRecorder(o) {
  const r = {
    format: LAB_RUN_FORMAT,
    interactive: o.interactive,
    seed: o.seed,
    template: o.template,
    rainProbability: null,
    evapProbability: null,
    started: null,
    readyAtStart: null,
    startHash: null,
    ticks: 0,
    hashes: [],
    inputs: [],
    // False once a step was seen whose tick count is not the record's (a step outside the animator), or when the first
    // tick ran before the template loaded or with the surface flags on some patches only.
    consistent: true,
  };
  let rain = null;
  return {
    record: r,
    start(data) {
      if (r.started === null) r.started = JSON.parse(JSON.stringify(data));
    },
    beforeStep(app) {
      if (r.ticks === 0 && r.startHash === null) {
        r.startHash = stateHash(app);
        r.rainProbability = app.rainProbability;
        r.evapProbability = app.evapProbability;
        r.readyAtStart = readyToStep(app);
        // A first tick with no template, or with surface flags on some patches only, is not one a replay can repeat.
        if (!templateLoaded(app) || surfaceFlags(app) === "mixed") r.consistent = false;
        rain = app.rainProbability;
      } else if (app.rainProbability !== rain) {
        r.inputs.push({ kind: "rain", tick: r.ticks, value: app.rainProbability });
        rain = app.rainProbability;
      }
      if (app.evapProbability !== r.evapProbability) r.consistent = false;
    },
    // The record as read now: before the first step, the start fields are read from the model as it is.
    view(app) {
      const out = JSON.parse(JSON.stringify(r));
      if (out.startHash === null && app) {
        out.startHash = stateHash(app);
        out.rainProbability = app.rainProbability;
        out.evapProbability = app.evapProbability;
        out.readyAtStart = readyToStep(app);
      }
      return out;
    },
    afterStep(app) {
      r.ticks += 1;
      if (app.anim.ticks !== r.ticks) r.consistent = false;
      r.hashes.push(stateHash(app));
    },
  };
}

// The record as `hazbotRun.current()` gives it: plain data, with the model state it reached.
export function recordWithState(record, state) {
  return { ...JSON.parse(JSON.stringify(record)), state };
}

// ---- The replay ---------------------------------------------------------------------------------------------------

// Why a record cannot be replayed, or null.
export function recordProblem(x) {
  if (!x || typeof x !== "object") return "the record is not an object";
  if (x.format !== LAB_RUN_FORMAT) return `the record's format is ${JSON.stringify(x.format)}, not ${LAB_RUN_FORMAT}`;
  if (!Number.isInteger(x.seed) || x.seed < 0 || x.seed > 4294967295) return "the record has no seed";
  if (typeof x.template !== "string" || x.template === "") return "the record has no template";
  if (!Number.isInteger(x.ticks) || x.ticks < 0) return "the record has no tick count";
  if (!Array.isArray(x.hashes) || x.hashes.length !== x.ticks) return "the record's hashes are not one per tick";
  if (!Array.isArray(x.inputs) || !x.inputs.every((i) => i && i.kind === "rain" && Number.isInteger(i.tick) && i.tick >= 0 && i.tick <= x.ticks && typeof i.value === "number")) {
    return "the record's inputs are not rain changes within the run";
  }
  if (typeof x.rainProbability !== "number" || typeof x.evapProbability !== "number") return "the record has no settings at its first tick";
  if (!Number.isInteger(x.startHash)) return "the record has no start state";
  if (typeof x.readyAtStart !== "boolean") return "the record does not say how its first tick found the surface flags";
  return null;
}

// A loaded replay: `advance(app, to, budgetMs, now)` steps the model with its own animator step, applying each rain
// change at the tick it took effect, and compares each tick's hash with the record's. Its own record (what it
// replayed) is `own`.
export function createReplay(record, load) {
  const own = { ...JSON.parse(JSON.stringify(record)), ticks: 0, hashes: [], inputs: [] };
  let firstDifference = null;
  let applied = 0;
  const api = {
    load,
    record,
    own,
    ticks: () => own.ticks,
    firstDifference: () => firstDifference,
    // Puts the record's settings at tick 0 on a freshly loaded model, with the surface flags as the span's first tick
    // had them (`readyAtStart`); null, or why it is not the record's start.
    begin(app) {
      app.rainProbability = record.rainProbability;
      app.evapProbability = record.evapProbability;
      if (record.readyAtStart) setSurfaceFlags(app);
      else clearSurfaceFlags(app);
      const h = stateHash(app);
      if (h !== record.startHash) return `the replay's state at tick 0 (hash ${h}) is not the record's (${record.startHash})`;
      if (app.anim.ticks !== 0) return `the replay's model is at tick ${app.anim.ticks}, not 0`;
      return null;
    },
    advance(app, to, budgetMs, now) {
      const end = Math.min(Math.max(0, Math.floor(to)), record.ticks);
      const t0 = now();
      let stepped = 0;
      while (own.ticks < end && (stepped === 0 || now() - t0 < budgetMs)) {
        while (applied < record.inputs.length && record.inputs[applied].tick === own.ticks) {
          const i = record.inputs[applied++];
          app.rainProbability = i.value;
          own.inputs.push({ ...i });
        }
        app.anim.step();
        // The span started the model for the first time: `WaterModel.start` set the flags after its first step.
        if (own.ticks === 0 && !record.readyAtStart) setSurfaceFlags(app);
        own.ticks += 1;
        stepped += 1;
        const h = stateHash(app);
        own.hashes.push(h);
        if (firstDifference === null && h !== record.hashes[own.ticks - 1]) {
          firstDifference = { tick: own.ticks, recorded: record.hashes[own.ticks - 1], replayed: h };
        }
      }
      return { ticks: own.ticks, firstDifference };
    },
    // Plan 019 N2's members: everything the next tick depends on, and putting the replay back to it.
    checkpoint(app, rng) {
      const breeds = {};
      let floats = 0;
      for (const name of LAB_BREEDS) {
        const set = breedOf(app, name);
        const xy = new Float64Array(set.length * 2);
        const heading = new Float64Array(set.length);
        for (let i = 0; i < set.length; i++) {
          xy[2 * i] = set[i].x;
          xy[2 * i + 1] = set[i].y;
          heading[i] = set[i].heading;
        }
        breeds[name] = { xy, heading };
        floats += xy.length + heading.length;
      }
      return {
        load,
        ticks: own.ticks,
        bytes: floats * 8 + own.hashes.length * 4,
        animTicks: app.anim.ticks,
        rng,
        rainProbability: app.rainProbability,
        evapProbability: app.evapProbability,
        breeds,
        applied,
        hashes: own.hashes.slice(),
        inputs: own.inputs.map((i) => ({ ...i })),
        firstDifference,
      };
    },
    // Null, or why the checkpoint cannot be put back. `restoreRng` puts the generators back.
    restore(app, cp, restoreRng) {
      if (!cp || typeof cp !== "object" || !cp.breeds) return "not a checkpoint of this replay";
      if (cp.load !== load) return "the checkpoint was taken before the record was loaded again";
      for (const name of LAB_BREEDS) {
        const set = breedOf(app, name);
        while (set.length > 0) set[set.length - 1].die();
      }
      for (const name of LAB_BREEDS) {
        const b = cp.breeds[name];
        const n = b ? b.heading.length : 0;
        if (n === 0) continue;
        let i = 0;
        app[name].create(n, (a) => {
          a.setXY(b.xy[2 * i], b.xy[2 * i + 1]);
          a.heading = b.heading[i];
          i += 1;
        });
      }
      if (cp.ticks === 0 && !record.readyAtStart) clearSurfaceFlags(app);
      else setSurfaceFlags(app);
      app.anim.ticks = cp.animTicks;
      app.rainProbability = cp.rainProbability;
      app.evapProbability = cp.evapProbability;
      restoreRng(cp.rng);
      applied = cp.applied;
      own.ticks = cp.ticks;
      own.hashes = cp.hashes.slice();
      own.inputs = cp.inputs.map((i) => ({ ...i }));
      firstDifference = cp.firstDifference;
      return null;
    },
  };
  return api;
}

// The water page's URL with the seed patch 0002 reads (`?seed=<n>`), before any hash the definition gives.
export function withSeed(url, seed) {
  const at = url.indexOf("#");
  const path = at < 0 ? url : url.slice(0, at);
  const hash = at < 0 ? "" : url.slice(at);
  return `${path}${path.includes("?") ? "&" : "?"}seed=${seed}${hash}`;
}
