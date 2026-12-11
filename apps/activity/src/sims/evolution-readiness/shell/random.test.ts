// @vitest-environment jsdom
// Plan 022 (K9), unit ER3: the shell's seeded draws (shell/random.js), against a stand-in for the library's
// Environment (its prototype's `step`) and synthetic presses (`acceptSynthetic`: in the browser only trusted events
// are presses).
//
// The plan's three: with seed=7 the first five draws inside a wrapped step equal the first five of mulberry32(7); a
// draw outside a step or a handler advances neither generator; restore(state()) repeats the next draw. Also: a
// student's handler draws from the input generator (mulberry32(7 ^ 0x9e3779b9)); the seed is picked and written to
// ErShell.seed when absent or malformed; nothing is installed on an unknown model.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { beforeEach, describe, expect, it } from "vitest";

const HERE = dirname(fileURLToPath(import.meta.url));

interface Generators {
  readonly seed: number;
  state(): { model: number; input: number };
  restore(st: { model: number; input: number }): void;
  asInput?<T>(fn: () => T): T;
}
interface ErRandomApi {
  readonly PRESS_TYPES: readonly string[];
  readonly STUDENT_TARGETS: string;
  isPress(type: string, target: unknown): boolean;
  wrapPreload(helpers: unknown, gen: unknown): boolean;
  install(win: unknown, options?: { acceptSynthetic?: boolean }): Generators | null;
}

// random.js is a classic browser script that sets window.ErRandom; run it against jsdom's window (no ErShell, so it
// installs nothing by itself).
new Function("window", readFileSync(join(HERE, "random.js"), "utf8"))(window);
const ErRandom = (window as unknown as { ErRandom: ErRandomApi }).ErRandom;

// mulberry32, written out independently of random.js (the reference the metric names).
function mulberry32(seed: number): () => number {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const BROWSER = 0.123456789;

// A page stand-in: the shell's state, the library's require (an Environment whose step draws `n` numbers), its own
// Math (so the test process's Math.random is never replaced), and the real jsdom window's events and document.
function page(seed: string | null, ok = true) {
  const drawn: number[] = [];
  let drawsPerStep = 5;
  function Environment(this: unknown) {}
  Environment.prototype.step = function () {
    for (let i = 0; i < drawsPerStep; i++) drawn.push(win.Math.random());
    return "stepped";
  };
  const win = {
    ErShell: { ok, model: "hawk-rabbit-evolution", seed },
    require: (name: string) => {
      if (name !== "models/environment") throw new Error(name);
      return Environment;
    },
    Math: { random: () => BROWSER },
    document,
    addEventListener: window.addEventListener.bind(window),
    crypto: window.crypto,
    Uint32Array,
    hazbotRandom: undefined as Generators | undefined,
  };
  return {
    win,
    env: new (Environment as unknown as new () => { step(): string })(),
    drawn,
    setDraws: (n: number) => (drawsPerStep = n),
  };
}

beforeEach(() => {
  document.body.innerHTML = '<div class="toolbar"><div class="button" id="add"><img></div></div><p id="text">text</p>';
});

describe("shell/random.js (plan 022 K9)", () => {
  it("seed=7: the first five draws inside a wrapped step equal the first five of mulberry32(7)", () => {
    const p = page("7");
    const gen = ErRandom.install(p.win, { acceptSynthetic: true })!;
    expect(gen.seed).toBe(7);
    expect(p.win.hazbotRandom!.seed).toBe(7);
    expect(p.env.step()).toBe("stepped");
    const ref = mulberry32(7);
    expect(p.drawn).toEqual([ref(), ref(), ref(), ref(), ref()]);
    // And the next step goes on with the same sequence.
    p.env.step();
    expect(p.drawn.slice(5)).toEqual([ref(), ref(), ref(), ref(), ref()]);
  });

  it("a draw outside a step or a handler advances neither generator (it is the browser's)", () => {
    const p = page("7");
    const gen = ErRandom.install(p.win, { acceptSynthetic: true })!;
    const before = gen.state();
    expect(p.win.Math.random()).toBe(BROWSER);
    expect(gen.state()).toEqual(before);
    // A press that is not on the toolbar, the field or a control is not a student's handler either.
    const text = document.getElementById("text")!;
    let inside: number | null = null;
    text.addEventListener("click", () => (inside = p.win.Math.random()));
    text.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    expect(inside).toBe(BROWSER);
    expect(gen.state()).toEqual(before);
    // After a press's dispatch is over, a draw is the browser's again.
    document.getElementById("add")!.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    expect(p.win.Math.random()).toBe(BROWSER);
    expect(gen.state()).toEqual(before);
    // And after a step.
    p.env.step();
    const afterStep = gen.state();
    expect(p.win.Math.random()).toBe(BROWSER);
    expect(gen.state()).toEqual(afterStep);
  });

  it("restore(state()) repeats the next draw", () => {
    const p = page("7");
    const gen = ErRandom.install(p.win, { acceptSynthetic: true })!;
    p.env.step();
    const st = gen.state();
    p.setDraws(3);
    p.env.step();
    const next = p.drawn.slice(-3);
    p.win.hazbotRandom!.restore(st);
    expect(gen.state()).toEqual(st);
    p.env.step();
    expect(p.drawn.slice(-3)).toEqual(next);
  });

  it("a student's handler on the toolbar draws from the input generator, mulberry32(7 ^ 0x9e3779b9), not the model's", () => {
    const p = page("7");
    const gen = ErRandom.install(p.win, { acceptSynthetic: true })!;
    const add = document.getElementById("add")!;
    const got: number[] = [];
    add.addEventListener("click", () => {
      got.push(p.win.Math.random(), p.win.Math.random());
      // A step inside the handler draws from the model's generator.
      p.setDraws(1);
      p.env.step();
      got.push(p.win.Math.random());
    });
    add.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    const input = mulberry32((7 ^ 0x9e3779b9) | 0);
    expect(got).toEqual([input(), input(), input()]);
    expect(p.drawn).toEqual([mulberry32(7)()]);
    expect(gen.state().model).not.toBe(7);
  });

  it("picks a seed when ?seed= is absent or malformed, and writes it to ErShell.seed for ModelLoaded", () => {
    for (const raw of [null, "", "abc", "4294967296", "-1"]) {
      const p = page(raw);
      const gen = ErRandom.install(p.win, { acceptSynthetic: true })!;
      expect(Number.isInteger(gen.seed) && gen.seed >= 0 && gen.seed <= 4294967295, String(raw)).toBe(true);
      expect(p.win.ErShell.seed).toBe(String(gen.seed));
    }
    const p = page("4294967295");
    expect(ErRandom.install(p.win)!.seed).toBe(4294967295);
  });

  it("installs nothing on an unknown model (the shell wrote no library)", () => {
    const p = page("7", false);
    expect(ErRandom.install(p.win)).toBeNull();
    expect(p.win.hazbotRandom).toBeUndefined();
    expect(p.win.Math.random()).toBe(BROWSER);
  });
});

// Added 2026-12-10 (the owner's decision, plan 022 section 13): a model's start-up draws from the model's generator.
describe("shell/random.js: a model's start-up (the preloader's callback)", () => {
  function helpersPage(seed: string) {
    const p = page(seed);
    const calls: unknown[][] = [];
    let held: ((...a: unknown[]) => unknown) | null = null;
    const helpers = {
      // As the library's: loads, then calls back later (here: when the test says so).
      preload(sources: unknown, callback: (...a: unknown[]) => unknown) {
        calls.push([sources, p.win.Math.random()]); // the preloader's own draw
        held = callback;
        return "loading";
      },
    };
    const require = p.win.require;
    p.win.require = (name: string) => (name === "helpers" ? (helpers as never) : require(name));
    return { ...p, helpers, calls, finish: (...a: unknown[]) => held!(...a) };
  }

  it("the callback's draws are the model's, from the seed's first draw on; the preloader's own are the browser's", () => {
    const p = helpersPage("7");
    const gen = ErRandom.install(p.win, { acceptSynthetic: true })!;
    const start: number[] = [];
    const sources = [{}];
    expect(p.helpers.preload(sources, () => { start.push(p.win.Math.random(), p.win.Math.random()); return "started"; })).toBe("loading");
    expect(p.calls).toEqual([[sources, BROWSER]]);
    expect(gen.state().model).toBe(7); // nothing drawn from the model's generator yet
    expect(p.finish()).toBe("started");
    const ref = mulberry32(7);
    expect(start).toEqual([ref(), ref()]);
    // The first step goes on from there, and a draw after the callback is the browser's again.
    expect(p.win.Math.random()).toBe(BROWSER);
    p.setDraws(1);
    p.env.step();
    expect(p.drawn).toEqual([ref()]);
  });

  it("is wrapped once, passes arguments and `this` through, and leaves a call with no callback alone", () => {
    const p = helpersPage("7");
    const gen = ErRandom.install(p.win, { acceptSynthetic: true })!;
    expect(ErRandom.wrapPreload(p.helpers, gen)).toBe(false);
    const seen: unknown[] = [];
    p.helpers.preload([], function (this: unknown, ...a: unknown[]) { seen.push(this, ...a); });
    const self = {};
    (p.finish as any).call(self, 1, 2);
    expect(seen.slice(1)).toEqual([1, 2]);
    expect(() => (p.helpers.preload as any)([])).not.toThrow();
    expect(ErRandom.wrapPreload(null, gen)).toBe(false);
    expect(ErRandom.wrapPreload({}, gen)).toBe(false);
  });

  it("a page whose library has no helpers module installs as before", () => {
    const p = page("7");
    expect(ErRandom.install(p.win, { acceptSynthetic: true })).not.toBeNull();
  });
});

// Plan 025 (K6), unit RP1: asInput(fn) and isPress(type, target), for the replayer's synthesized events.
describe("shell/random.js: asInput and isPress (plan 025, K6)", () => {
  it("asInput(fn) draws from the input generator, returns fn's value, and a step inside it draws from the model's", () => {
    const p = page("7");
    const gen = ErRandom.install(p.win, { acceptSynthetic: true })!;
    const hr = p.win.hazbotRandom!;
    expect(Object.keys(hr.state()).sort()).toEqual(["input", "model"]);
    const got: number[] = [];
    const out = hr.asInput!(() => {
      got.push(p.win.Math.random(), p.win.Math.random());
      p.setDraws(1);
      p.env.step();
      got.push(p.win.Math.random());
      return "done";
    });
    expect(out).toBe("done");
    const input = mulberry32((7 ^ 0x9e3779b9) | 0);
    expect(got).toEqual([input(), input(), input()]);
    expect(p.drawn).toEqual([mulberry32(7)()]);
    // Outside it, the browser's again; and its draws equal a trusted press's (here a synthetic one standing for it).
    expect(p.win.Math.random()).toBe(BROWSER);
    const st = gen.state();
    const viaPress: number[] = [];
    const add = document.getElementById("add")!;
    const h = () => viaPress.push(p.win.Math.random(), p.win.Math.random());
    add.addEventListener("click", h);
    add.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    add.removeEventListener("click", h);
    hr.restore(st);
    const viaAsInput = hr.asInput!(() => [p.win.Math.random(), p.win.Math.random()]);
    expect(viaAsInput).toEqual(viaPress);
  });

  it("isPress: true iff the type is a press type and the target is (inside) a student target", () => {
    document.body.innerHTML =
      '<div id="environment"><canvas id="c"></canvas></div><div class="toolbar"><div class="button" id="b"><span id="s">x</span></div></div>' +
      '<p id="text">t</p><button id="btn">B</button><div data-testid="ctl" id="ctl"></div>';
    const el = (id: string) => document.getElementById(id);
    expect(ErRandom.PRESS_TYPES).toContain("click");
    expect(ErRandom.STUDENT_TARGETS).toContain("#environment");
    for (const id of ["c", "b", "s", "btn", "ctl"]) expect(ErRandom.isPress("click", el(id)), id).toBe(true);
    expect(ErRandom.isPress("click", el("s")!.firstChild)).toBe(true); // a text node: its element
    expect(ErRandom.isPress("click", el("text"))).toBe(false);
    expect(ErRandom.isPress("click", document.body)).toBe(false);
    expect(ErRandom.isPress("mousemove", el("c"))).toBe(false);
    expect(ErRandom.isPress("keyup", el("btn"))).toBe(false);
    expect(ErRandom.isPress("keydown", el("btn"))).toBe(true);
    expect(ErRandom.isPress("click", null)).toBe(false);
  });
});
