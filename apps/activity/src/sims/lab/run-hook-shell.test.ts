// Plan 016, unit L6a: the pure part of the Lab shell's run hook (`./shell/run.js`) with a fake water model: the live
// record (rain changes at their ticks, a hash per tick, the start), the replay (same hashes, the first differing tick
// named), the checkpoints (a restore continues exactly), and the seeded model URL. The real model's determinism is
// measured in the browser (e2e/lab-saved-runs.spec.ts).
import { describe, expect, it } from "vitest";
import { LAB_RUN_FORMAT, createRecorder, createReplay, modelStateOf, recordProblem, stateHash, surfaceFlags, withSeed } from "./shell/run.js";

// A fake model: while it steps, a new drop appears with the rain probability at an x drawn
// from its own seeded generator (as patch 0002 draws the real model's); then every drop falls a patch (two before the
// surface flags are set) and sometimes moves sideways.
function fakeApp(seed: number) {
  const rng = { s: seed };
  const rnd = (): number => {
    rng.s = (Math.imul(rng.s, 1103515245) + 12345) & 0x7fffffff;
    return rng.s / 0x80000000;
  };
  const breed = (): any[] => {
    const set: any[] = [];
    (set as any).create = (n: number, init: (a: any) => void) => {
      for (let i = 0; i < n; i++) {
        const a = {
          x: 0,
          y: 0,
          heading: 4.71,
          setXY(x: number, y: number) {
            a.x = x;
            a.y = y;
          },
          die() {
            set.splice(set.indexOf(a), 1);
          },
        };
        set.push(a);
        init(a);
      }
    };
    return set;
  };
  const app: any = {
    rain: breed(),
    evap: breed(),
    wellWater: breed(),
    spray: breed(),
    rainProbability: 0.5,
    evapProbability: 0,
    template: "t.json",
    templateData: { "t.json": {} },
    patches: [{ type: "sky" }, { type: "soil" }],
    isOnSurface: (p: any) => p.type === "soil",
    isOnAirSurface: () => false,
    anim: {
      ticks: 0,
      step() {
        app.anim.ticks += 1;
        app.step();
      },
    },
    step() {
      // As the real model's resistance does, a drop moves on a surface patch only once the flags are set.
      const soil = app.patches[1];
      if (rnd() < app.rainProbability) app.rain.create(1, (a: any) => a.setXY(Math.floor(rnd() * 10), 64));
      for (const d of app.rain) {
        d.y -= soil.isOnSurface === true ? 1 : 2;
        if (rnd() < 0.25) d.x += 1;
      }
    },
  };
  return { app, rng };
}

// A live span: started, then stepped `ticks` times through the recorder, the rain changed at the ticks given.
// With `firstStart`, the span is the model's first start: its first tick runs before the surface flags are set (as
// `WaterModel.start` does after `Animator.start`'s synchronous first step).
function liveSpan(seed: number, ticks: number, rain: Record<number, number> = {}, firstStart = false) {
  const { app } = fakeApp(seed);
  const rec = createRecorder({ interactive: "water-table", seed, template: "t.json" });
  const flag = (): void => {
    for (const p of app.patches) {
      p.isOnSurface = app.isOnSurface(p);
      p.isOnAirSurface = app.isOnAirSurface(p);
    }
  };
  if (!firstStart) flag();
  rec.start({ rainProbability: 0.5, template: "t.json", seed });
  const step = app.step;
  app.step = function () {
    rec.beforeStep(app);
    step.apply(this);
    rec.afterStep(app);
  };
  for (let t = 0; t < ticks; t++) {
    if (rain[t] !== undefined) app.rainProbability = rain[t];
    app.anim.step();
    if (t === 0 && firstStart) flag();
  }
  return { app, record: rec.record, view: rec.view(app) };
}

const now = (): number => 0;

describe("the live record", () => {
  it("records the seed, the settings at the first tick, a hash per tick and each rain change at the ticks completed before it", () => {
    const { app, record } = liveSpan(7, 30, { 0: 0.6, 12: 0.9, 20: 0.9 });
    expect(record).toMatchObject({ format: LAB_RUN_FORMAT, interactive: "water-table", seed: 7, template: "t.json", rainProbability: 0.6, evapProbability: 0, readyAtStart: true, ticks: 30, consistent: true });
    expect(record.started).toEqual({ rainProbability: 0.5, template: "t.json", seed: 7 });
    expect(record.inputs).toEqual([{ kind: "rain", tick: 12, value: 0.9 }]);
    expect(record.hashes).toHaveLength(30);
    expect(record.hashes.at(-1)).toBe(stateHash(app));
    expect(recordProblem(record)).toBeNull();
  });

  it("before its first step a span's view reads its start from the model; a model never started is not ready", () => {
    const { app } = fakeApp(3);
    const rec = createRecorder({ interactive: "water-permeability", seed: 3, template: "t.json" });
    const v = rec.view(app);
    expect([v.ticks, v.startHash, v.readyAtStart, v.rainProbability]).toEqual([0, stateHash(app), false, 0.5]);
    expect(rec.record.startHash).toBeNull();
  });

  it("the model state is the tick count and every agent's position, breed by breed", () => {
    const { app } = liveSpan(5, 10);
    const s = modelStateOf(app);
    expect(s.ticks).toBe(10);
    expect(Array.from(s.breeds.rain!)).toEqual(app.rain.flatMap((a: any) => [a.x, a.y]));
    expect(Object.keys(s.breeds)).toEqual(["rain", "evap", "wellWater", "spray"]);
  });
});

describe("the replay", () => {
  it("replays a span to the same hashes and state; a model of another seed is named at its first differing tick", () => {
    const { app: live, record } = liveSpan(11, 40, { 15: 1 });
    const { app } = fakeApp(11);
    const r = createReplay(record, 1);
    expect(r.begin(app)).toBeNull();
    expect(app.patches.map((p: any) => p.isOnSurface)).toEqual([false, true]);
    expect(r.advance(app, 25, 0, now)).toEqual({ ticks: 1, firstDifference: null });
    expect(r.advance(app, 40, Number.POSITIVE_INFINITY, now)).toEqual({ ticks: 40, firstDifference: null });
    expect(r.advance(app, 99, Number.POSITIVE_INFINITY, now).ticks).toBe(40);
    expect(stateHash(app)).toBe(stateHash(live));
    expect(r.own.hashes).toEqual(record.hashes);
    expect(r.own.inputs).toEqual(record.inputs);

    const { app: other } = fakeApp(12);
    const wrong = createReplay(record, 1);
    expect(wrong.begin(other)).toBeNull();
    const p = wrong.advance(other, 40, Number.POSITIVE_INFINITY, now);
    expect(p.firstDifference).not.toBeNull();
    expect(p.firstDifference!.tick).toBeGreaterThan(0);
  });

  it("a span that was the model's first start (its first tick before the surface flags) replays exactly: the replay sets them after its first tick", () => {
    const { app: live, record } = liveSpan(31, 20, { 0: 1 }, true);
    expect([record.readyAtStart, record.consistent]).toEqual([false, true]);
    expect(recordProblem(record)).toBeNull();
    const { app } = fakeApp(31);
    const r = createReplay(record, 1);
    expect(r.begin(app)).toBeNull();
    expect(surfaceFlags(app)).toBe("unset");
    expect(r.advance(app, 20, Number.POSITIVE_INFINITY, now)).toEqual({ ticks: 20, firstDifference: null });
    expect(surfaceFlags(app)).toBe("set");
    expect(stateHash(app)).toBe(stateHash(live));
    // Had the replay set the flags before the first tick, the drops of that tick would move otherwise.
    const { app: wrong } = fakeApp(31);
    const w = createReplay({ ...record, readyAtStart: true }, 1);
    expect(w.begin(wrong)).toBeNull();
    expect(w.advance(wrong, 20, Number.POSITIVE_INFINITY, now).firstDifference).not.toBeNull();
  });

  it("a first tick with the surface flags on some patches only is not consistent", () => {
    const { app } = fakeApp(5);
    app.patches[0].isOnSurface = false;
    app.patches[0].isOnAirSurface = false;
    const rec = createRecorder({ interactive: "water-table", seed: 5, template: "t.json" });
    rec.beforeStep(app);
    app.step();
    app.anim.ticks += 1;
    rec.afterStep(app);
    expect(rec.record.consistent).toBe(false);
  });

  it("refuses a model whose tick-0 state is not the record's", () => {
    const { record } = liveSpan(11, 5);
    const { app } = fakeApp(11);
    app.rain.create(1, (a: any) => a.setXY(1, 1));
    expect(createReplay(record, 1).begin(app)).toMatch(/state at tick 0/);
  });

  it("a checkpoint put back continues exactly as the replay from tick 0 (backward and forward); a checkpoint of an earlier load is refused", () => {
    const { record } = liveSpan(21, 60, { 30: 0.8 });
    const { app, rng } = fakeApp(21);
    const r = createReplay(record, 4);
    r.begin(app);
    r.advance(app, 25, Number.POSITIVE_INFINITY, now);
    const at25 = stateHash(app);
    const cp = r.checkpoint(app, { s: rng.s });
    expect(cp.ticks).toBe(25);
    expect(cp.bytes).toBeGreaterThan(0);
    r.advance(app, 60, Number.POSITIVE_INFINITY, now);
    const at60 = stateHash(app);
    expect(r.restore(app, cp, (s: { s: number }) => (rng.s = s.s))).toBeNull();
    expect([r.ticks(), app.anim.ticks, stateHash(app)]).toEqual([25, 25, at25]);
    expect(r.advance(app, 60, Number.POSITIVE_INFINITY, now)).toEqual({ ticks: 60, firstDifference: null });
    expect(stateHash(app)).toBe(at60);
    expect(r.own.inputs).toEqual(record.inputs);
    expect(r.restore(app, { ...cp, load: 3 }, () => undefined)).toMatch(/loaded again/);
  });

  it("names what makes a record unreplayable", () => {
    const { record } = liveSpan(2, 3);
    expect(recordProblem({ ...record, seed: 2 ** 32 })).toMatch(/seed/);
    expect(recordProblem({ ...record, hashes: [] })).toMatch(/hashes/);
    expect(recordProblem({ ...record, inputs: [{ kind: "rain", tick: 9, value: 1 }] })).toMatch(/inputs/);
    expect(recordProblem({ ...record, format: 2 })).toMatch(/format/);
    expect(recordProblem({ ...record, readyAtStart: null })).toMatch(/surface flags/);
  });
});

describe("the seeded model URL", () => {
  it("puts ?seed=<n> before the definition's hash", () => {
    expect(withSeed("water/lab-embeddable.html#greenSoil=true", 42)).toBe("water/lab-embeddable.html?seed=42#greenSoil=true");
    expect(withSeed("water/lab-embeddable.html", 0)).toBe("water/lab-embeddable.html?seed=0");
    expect(withSeed("water/x.html?a=1", 5)).toBe("water/x.html?a=1&seed=5");
  });
});
