// @vitest-environment jsdom
// Plan 022 (K10), unit ER3: the shell's state hook (shell/run.js), against a stand-in for the library's Environment.
// modelState() is plain data of K10's shape; digests() is the sha-256 of the canonical state right after ticks 50 and
// 100 (checked against node's own sha-256); a reset clears the ticks and the digests; the step wrapper counts ticks.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { beforeEach, describe, expect, it } from "vitest";

const HERE = dirname(fileURLToPath(import.meta.url));

interface Hook {
  readonly format: string;
  readonly build: string | null;
  current(): { model: string; seed: number | null; tick: number; running: boolean };
  modelState(): any;
  digests(): Record<string, string | null>;
}
interface ErRunApi {
  readonly FORMAT: string;
  sha256(s: string): string;
  canonical(v: unknown): string;
  create(options: Record<string, unknown>): { hook: Hook; afterStep(): void; reset(): void };
  install(win: unknown): { hook: Hook } | null;
}

new Function("window", readFileSync(join(HERE, "run.js"), "utf8"))(window);
const ErRun = (window as unknown as { ErRun: ErRunApi }).ErRun;

const nodeSha = (s: string): string => createHash("sha256").update(s, "utf8").digest("hex");

const agent = (speciesName: string, props: Record<string, unknown>) => ({ species: { speciesName }, getAllProperties: () => props });

function fakeEnv() {
  return {
    date: 0,
    season: "spring",
    _isRunning: true,
    agents: [
      agent("rabbits", { color: "white", health: 1, age: 3 }),
      agent("rabbits", { color: "brown", health: 0.5 }),
      agent("fast plants", { roots: 2, "chance of survival": 1, health: 1 }),
      agent("varied plants", { size: 5, "root size": 5, "has flowers": false, health: 0.99 }),
    ] as unknown[],
  };
}

beforeEach(() => {
  document.body.innerHTML =
    '<input type="range" data-testid="speed-slider" value="50">' +
    '<input type="radio" name="h" data-testid="highlight-none" checked><input type="radio" name="h" data-testid="highlight-big">' +
    '<select data-testid="rain"><option value="1">1</option><option value="2" selected>2</option></select>';
});

describe("shell/run.js (plan 022 K10)", () => {
  it("sha256 equals node's for ASCII, multi-byte text and lengths around a block boundary", () => {
    for (const s of ["", "abc", "é漢字🐇", "a".repeat(55), "a".repeat(56), "a".repeat(64), "a".repeat(1000)]) expect(ErRun.sha256(s), s.slice(0, 10)).toBe(nodeSha(s));
  });

  it("canonical JSON sorts every object's keys and keeps array order", () => {
    expect(ErRun.canonical({ b: 1, a: { d: [2, 1], c: null } })).toBe('{"a":{"c":null,"d":[2,1]},"b":1}');
  });

  it("modelState() is plain data of K10's shape: counts by the image traits and the health bands, settings without the speed slider", () => {
    const env = fakeEnv();
    const { hook } = ErRun.create({ document, model: "m", seed: () => 7, getEnv: () => env, build: () => "er/x" });
    const s = hook.modelState();
    expect(s).toEqual({
      model: "m",
      date: 0,
      season: "spring",
      running: true,
      counts: {
        rabbits: { total: 2, by: { color: { white: 1, brown: 1 }, "health band": { high: 1, low: 1 } } },
        "fast plants": { total: 1, by: { roots: { "2": 1 }, "health band": { high: 1 }, "survival band": { high: 1 } } },
        "varied plants": { total: 1, by: { size: { "5": 1 }, "root size": { "5": 1 }, "has flowers": { false: 1 }, "health band": { low: 1 } } },
      },
      settings: { "highlight-none": true, "highlight-big": false, rain: "2" },
    });
    expect(structuredClone(s)).toEqual(s);
    expect(hook.format).toBe("er-run/1");
    expect(hook.build).toBe("er/x");
    // No environment yet: an empty state, not a throw.
    expect(ErRun.create({ document, model: "m", seed: () => null, getEnv: () => null, build: () => null }).hook.modelState()).toMatchObject({ date: null, running: false, counts: {} });
  });

  it("digests() gives the sha-256 of the canonical state right after ticks 50 and 100, null before; a reset clears them", () => {
    const env = fakeEnv();
    const run = ErRun.create({ document, model: "m", seed: () => 7, getEnv: () => env, build: () => "er/x" });
    const expected: Record<number, string> = {};
    for (let t = 1; t <= 120; t++) {
      env.date = t;
      if (t === 70) env.agents.pop();
      run.afterStep();
      if (t === 50 || t === 100) expected[t] = nodeSha(ErRun.canonical(run.hook.modelState()));
      if (t === 49) expect(run.hook.digests()).toEqual({ "50": null, "100": null });
    }
    expect(run.hook.digests()).toEqual({ "50": expected[50], "100": expected[100] });
    expect(expected[50]).not.toBe(expected[100]);
    expect(run.hook.current()).toEqual({ model: "m", seed: 7, tick: 120, running: true });
    run.reset();
    expect(run.hook.digests()).toEqual({ "50": null, "100": null });
    expect(run.hook.current().tick).toBe(0);
  });

  it("install wraps Environment.prototype.step once to count ticks, and a document reset event clears them", () => {
    function Environment(this: unknown) {}
    Environment.prototype.step = function () {
      return "stepped";
    };
    const env = Object.assign(new (Environment as unknown as new () => object)(), fakeEnv());
    const win = {
      ErShell: { ok: true, model: "hawk-rabbit-evolution" },
      require: () => Environment,
      document,
      model: { env },
      hazbotRandom: { seed: 7 },
      ErLog: { BUILD: "er/867018e+1+022-ER2" },
      hazbotRun: undefined as Hook | undefined,
    };
    expect(ErRun.install(win)).not.toBeNull();
    expect(ErRun.install({ ...win, ErShell: { ok: false } })).toBeNull();
    for (let i = 0; i < 3; i++) expect((env as unknown as { step(): string }).step()).toBe("stepped");
    expect(win.hazbotRun!.current()).toEqual({ model: "hawk-rabbit-evolution", seed: 7, tick: 3, running: true });
    expect(win.hazbotRun!.build).toBe("er/867018e+1+022-ER2");
    document.dispatchEvent(new CustomEvent("environment-reset"));
    expect(win.hazbotRun!.current().tick).toBe(0);
  });
});
