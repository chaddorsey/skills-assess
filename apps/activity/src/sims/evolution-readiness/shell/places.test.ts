// @vitest-environment jsdom
// Plan 030 (unit EP): the per-box places the shell records (shell/run.js `places()`, shell/log.js getState), and that
// modelState() and digests() are unchanged by them.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const HERE = dirname(fileURLToPath(import.meta.url));
new Function("window", readFileSync(join(HERE, "run.js"), "utf8"))(window);
const ErRun = (window as any).ErRun;

const plant = (sunlight: unknown, size: unknown, props: Record<string, unknown>, maturity = 25) => ({
  species: { speciesName: "varied plants", defs: { MATURITY_AGE: maturity } },
  getAllProperties: () => ({ size, ...props }),
  get: (k: string) => {
    if (k !== "sunlight") throw new Error("no such property");
    return sunlight;
  },
});
const agents = () => [
  plant(8, 1, { age: 40, health: 0.9, "has flowers": false }),
  plant(10, 5, { age: 40, health: 1, "has flowers": true }),
  plant(10, 1, { age: 40, health: 1, "has flowers": true }),
  plant(10, 1, { age: 3, health: 1, "has flowers": false }),
  plant(10, 9, { age: 25, health: 0.5, "has flowers": false }),
  plant(undefined, 1, { age: 40, health: 1 }),
  plant(Number.NaN, 1, { age: 40, health: 1 }),
  { species: { speciesName: "x" }, getAllProperties: () => ({ size: 1 }), get: () => { throw new Error("boom"); } },
];
const make = (model: string, env: unknown) => ErRun.create({ document, model, seed: () => 7, getEnv: () => env, build: () => "er/x" });

describe("shell/run.js places() (plan 030 EP)", () => {
  it("counts per (place, kind), sorted by place descending then kind ascending, numerically", () => {
    const env = { date: 1, season: null, _isRunning: true, agents: agents() };
    const p = make("five-sunlight-three-plants-graph", env).hook.places();
    expect(p).toEqual({
      by: "sunlight",
      kind: "size",
      cells: [
        { place: 10, kind: "1", total: 2, flowers: 1, mature: 1, healthy: 2 },
        { place: 10, kind: "5", total: 1, flowers: 1, mature: 1, healthy: 1 },
        { place: 10, kind: "9", total: 1, flowers: 0, mature: 0, healthy: 0 },
        { place: 8, kind: "1", total: 1, flowers: 0, mature: 1, healthy: 0 },
      ],
    });
    // Plan 030 ER2 (EA-E-places-three = fund): three-sunlight (a2p7, a3p2) too.
    for (const m of ["five-sunlight-one-plant", "five-sunlight-three-plants", "three-sunlight"]) expect(make(m, env).hook.places()).not.toBeNull();
  });
  it("is null for another model and for no environment", () => {
    const env = { date: 1, season: null, _isRunning: false, agents: agents() };
    expect(make("hawk-rabbit-evolution", env).hook.places()).toBeNull();
    expect(make("five-sunlight-one-plant", null).hook.places()).toBeNull();
  });
  it("modelState() has no places and digests() are the sha-256 of that state, as before", () => {
    const env = { date: 1, season: null, _isRunning: false, agents: agents() };
    const run = make("five-sunlight-one-plant", env);
    expect(Object.keys(run.hook.modelState()).sort()).toEqual(["counts", "date", "model", "running", "season", "settings"]);
    for (let i = 0; i < 50; i++) run.afterStep();
    expect(run.hook.digests()["50"]).toBe(ErRun.sha256(ErRun.canonical(run.hook.modelState())));
    expect(JSON.stringify(run.hook.modelState())).not.toContain("places");
  });
});

describe("shell/log.js getState carries state.places", () => {
  it("adds places to a copy of the state when the hook has them, leaving modelState() unchanged", () => {
    const env = { date: 1, season: null, _isRunning: false, agents: agents() };
    const hook = make("five-sunlight-one-plant", env).hook;
    const src = readFileSync(join(HERE, "log.js"), "utf8");
    const m = /getState: (function \(\) \{[\s\S]*?\n      \}),\n      \/\/ Plan 028, unit SB/.exec(src);
    expect(m).not.toBeNull();
    const fn = new Function("win", `return (${m![1]}).call(null);`);
    const withPlaces = fn({ hazbotRun: hook });
    expect(withPlaces.places.cells.length).toBeGreaterThan(0);
    expect(hook.modelState()).not.toHaveProperty("places");
    expect(withPlaces.counts).toEqual(hook.modelState().counts);
    const other = fn({ hazbotRun: make("hawk-rabbit-evolution", env).hook });
    expect(other).not.toHaveProperty("places");
    expect(fn({})).toBeNull();
  });
});
