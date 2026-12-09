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
}
interface ErRandomApi {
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
