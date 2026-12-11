// @vitest-environment jsdom
// Plan 025 (K6, K9, BG8), unit RP3: the shell's replayer (shell/replay.js), against a stand-in for the library's
// Environment (its prototype's `step` wrapped by random.js and run.js as on the page; `start` wrapped by replay.js) and
// a stand-in model that places organisms at start-up and again on Reset (drawing from Math.random, i.e. the page's
// seeded generator), whose add button and field clicks draw too.
//
// The plan's three (RP3 "Done when"): inputs are applied in recorded order before the step after their tick; a hash
// that differs stops the advance and reports the tick; `advance` returns within its budget and resumes. Also: the
// running flag is set per input; the change/input skip rule; `load` refuses a wrong model, seed, build or format; a
// record made by shell/record.js replays with every hash equal (first episode, and an episode that began at a Reset,
// BG8); the wrapped `start` runs no loop. BG9 (RP5): a used page refuses a second `load` (the in-page rewind is
// gone; the host reloads the frame); `reloadPage` turns `ready` false and reloads. RP5: the checkpoint pair (offered
// only with `checkpoints: true`): a restore gives back the straight advance's hashes and final state, in place.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";

const HERE = dirname(fileURLToPath(import.meta.url));

interface Rng {
  model: number;
  input: number;
}
interface Gen {
  random(): number;
  state(): Rng;
  restore(st: Rng): void;
  inStep<T>(fn: () => T, self: unknown, args: unknown[]): T;
  inInput<T>(fn: () => T, self: unknown, args: unknown[]): T;
}
interface Input {
  tick: number;
  type: string;
  target: string;
  x?: number;
  y?: number;
  value?: unknown;
  running: boolean;
  skipped?: boolean;
}
interface ErRecordShape {
  format: string;
  model: string;
  seed: number | null;
  build: string | null;
  episode: number;
  start: { via: "load" | "reset"; rng: Rng; settings: Record<string, unknown> };
  inputs: Input[];
  ticks: number;
  hashEvery: number;
  hashes: (number | null)[];
  startHash: number | null;
  running: boolean;
  speed: number | null;
}
interface Progress {
  ticks: number;
  firstDifference: { tick: number; recorded: number; replayed: number } | null;
  reason: string | null;
}
interface ReplayApi {
  id: string;
  ready(): boolean;
  used(): boolean;
  reloadPage(): null;
  checkpoint?(): { ticks: number; bytes: number } | null;
  restore?(cp: unknown): string | null;
  load(r: unknown): Promise<string | null>;
  advance(to: number, budgetMs: number): Progress;
  ticks(): number;
  read(): { ticks: number; hashes: number[]; startHash: number; inputs: Input[]; firstDifference: Progress["firstDifference"]; reason: string | null };
}
interface Recorder {
  attach(): void;
  detach(): void;
  beforeStep(): void;
  afterStep(tick: number): void;
  record(): ErRecordShape;
  hash(): number;
}

const w = window as unknown as {
  ErRandom: { create(o: unknown): Gen; wrapStep(E: unknown, g: Gen): boolean; listenForPresses(win: unknown, g: Gen, a: boolean): void; isPress(type: string, el: unknown): boolean };
  ErRun: { create(o: unknown): any; wrapStep(E: unknown, r: unknown): boolean };
  ErRecord: {
    create(o: unknown): Recorder;
    hashState(env: unknown, rng: Rng | null): number;
    snapshotState(env: unknown, model: unknown): unknown;
    restoreState(env: unknown, model: unknown, fresh: unknown, leftover: unknown): void;
  };
  ErReplay: {
    create(o: unknown): { attach(): void; detach(): void; api: ReplayApi; probe: { checkpoint(): unknown; restore(cp: unknown): string | null; whyNot(): string | null } };
    snapshotGraph(roots: unknown[], isOpaque: ((v: unknown) => boolean) | null, win: unknown, limit?: number): { records: unknown[]; objects: number; bytes: number } | { reason: string };
    restoreGraph(records: unknown[]): void;
    wrapStart(E: unknown, Events: unknown): boolean;
  };
};
for (const f of ["random.js", "run.js", "record.js", "replay.js"]) new Function("window", readFileSync(join(HERE, f), "utf8"))(window);
const { ErRandom, ErRun, ErRecord, ErReplay } = w;

const MODEL = "test-model";
const BUILD = "er/test";

const PAGE = `
<div class="er-frame">
  <div id="environment">
    <canvas id="field-canvas"></canvas>
    <div class="toolbar">
      <div class="button" data-testid="play"><div class="play"></div></div>
      <div class="button" data-testid="pause"><div class="pause"></div></div>
      <div class="button" data-testid="add-grass"><img></div>
      <div class="button" data-testid="reset"><div class="reset"></div></div>
    </div>
  </div>
  <div class="controls">
    <input type="radio" name="h" data-testid="highlight-none" checked><input type="radio" name="h" data-testid="highlight-big">
    <select data-testid="rain"><option value="1">1</option><option value="2">2</option></select>
  </div>
</div>`;

interface FakeAgent {
  species: { speciesName: string };
  loc: { x: number; y: number };
  props: Record<string, unknown>;
  getLocation(): { x: number; y: number };
  getAllProperties(): Record<string, unknown>;
}
const agent = (speciesName: string, x: number, y: number, props: Record<string, unknown> = {}): FakeAgent => ({
  species: { speciesName },
  loc: { x, y },
  props,
  getLocation() {
    return this.loc;
  },
  getAllProperties() {
    return this.props;
  },
});

interface Env {
  agents: FakeAgent[];
  width: number;
  _isRunning: boolean;
  currentState: string;
  _states: Record<string, Record<string, unknown>>;
  carriedAgent: null;
  rain: string;
  cells: { food: number }[][];
  getView(): { view: Element };
  step(): void;
  start(): void;
  stop(): void;
}

// What the stand-in model's handlers saw: [what, the steps completed then, env._isRunning then].
type Seen = [string, number, boolean];

interface Page {
  env: Env;
  gen: Gen;
  steps: () => number;
  seen: Seen[];
  starts: number;
  timers: number;
  rec: Recorder | null;
  // The stand-in model object (window.model): a counter its steps keep and a Reset does not clear.
  model: { steps: number; label: string };
  // The stand-in for the library's Gaussian cache (ExtMath._haveNextNextGaussian / _nextNextGaussian).
  gauss: { have: boolean; next: number };
  // run.js's hook object for this page (its tick count).
  run: any;
}

const $ = (sel: string): HTMLElement => document.querySelector(sel)!;
let cleanups: (() => void)[] = [];

// A fresh page with `seed`: the model starts up (two organisms placed with the model's generator, as random.js's
// wrapped preload callback does). `record`: a recorder is attached (synthetic events stand for trusted presses, as in
// record.test.ts); otherwise the page is a replay page (synthetic events are not presses: only asInput makes a draw an
// input's). `resetPlacesLikeStartUp`: the model's Reset places what its start-up placed (else: one fixed organism).
// `gaussian` (plan 027, AR3): every step also makes one Gaussian call the way the library's ExtMath.randomGaussianJava
// does (two numbers from two uniform draws, the second kept in `page.gauss` for the next call), and the Reset restores
// the cells and the model's counter, so that the kept number is the only thing a Reset leaves behind.
function makePage(seed: number, o: { record?: boolean; resetPlacesLikeStartUp?: boolean; resetRestoresCells?: boolean; gaussian?: boolean } = {}): Page {
  cleanups.forEach((f) => f());
  cleanups = [];
  document.body.innerHTML = PAGE;
  $("#field-canvas").getBoundingClientRect = () => ({ x: 10, y: 20, left: 10, top: 20, width: 400, height: 300, right: 410, bottom: 320, toJSON() {} }) as DOMRect;
  for (const b of document.querySelectorAll(".toolbar .button")) {
    (b as HTMLElement).getBoundingClientRect = () => ({ x: 100, y: 0, left: 100, top: 0, width: 40, height: 20, right: 140, bottom: 20, toJSON() {} }) as DOMRect;
  }
  const gen = ErRandom.create({ seed, browserRandom: () => 0.5 });
  const page = { gen, seen: [] as Seen[], starts: 0, timers: 0, rec: null as Recorder | null, model: { steps: 0, label: "m" }, gauss: { have: false, next: 0 } } as Page;
  const gaussian = (): number => {
    if (page.gauss.have) {
      page.gauss.have = false;
      return page.gauss.next;
    }
    const v1 = gen.random();
    page.gauss = { have: true, next: gen.random() };
    return v1;
  };
  const Events = { dispatchEvent: (name: string) => { if (name === "start") page.starts += 1; } };
  function Environment(this: Env) {}
  (Environment as any).EVENTS = { START: "start" };
  Environment.prototype.step = function (this: Env) {
    for (const a of this.agents) a.loc = { x: a.loc.x + gen.random(), y: a.loc.y + (this.rain === "2" ? 2 : 1) };
    // The cells' food is eaten and, as in the library, not restored by a Reset; the model's counter steers the
    // first organism every 3rd step and is not cleared by a Reset either (as `_plantsExist`, `numRabbits` are not).
    if (o.gaussian && this.agents[0]) this.agents[0].loc = { x: this.agents[0].loc.x, y: this.agents[0].loc.y + gaussian() };
    this.cells[0]![0]!.food -= 1;
    page.model.steps += 1;
    if (page.model.steps % 3 === 0 && this.agents[0]) this.agents[0].loc = { x: this.agents[0].loc.x + 5, y: this.agents[0].loc.y };
  };
  // The library's start: a setTimeout run loop (never runs here once replay.js wraps it).
  Environment.prototype.start = function (this: Env) {
    this._isRunning = true;
    page.timers += 1;
    setTimeout(() => {}, 0);
    Events.dispatchEvent("start");
  };
  Environment.prototype.stop = function (this: Env) {
    this._isRunning = false;
  };
  if (!o.record) ErReplay.wrapStart(Environment, Events);
  ErRandom.wrapStep(Environment, gen);
  const run = ErRun.create({ document, model: MODEL, seed: () => seed, getEnv: () => page.env, build: () => BUILD });
  ErRun.wrapStep(Environment, run);
  page.run = run;
  const onReset = () => run.reset();
  document.addEventListener("environment-reset", onReset);
  cleanups.push(() => document.removeEventListener("environment-reset", onReset));
  let stepsDone = 0;
  run.onStep(() => (stepsDone += 1));
  page.steps = () => stepsDone;
  const env = Object.assign(new (Environment as unknown as new () => Env)(), {
    agents: [] as FakeAgent[],
    width: 800,
    _isRunning: false,
    currentState: "None",
    _states: { None: {} },
    carriedAgent: null,
    rain: "1",
    cells: [[{ food: 100 }]],
    getView: () => ({ view: $("#field-canvas") }),
  });
  page.env = env;
  const place = () => {
    env.agents.push(agent("grass", gen.random() * 100, gen.random() * 100), agent("rabbits", gen.random() * 100, 0, { color: "white" }));
  };
  gen.inStep(place, null, []); // the start-up, with the model's generator
  const saw = (what: string) => page.seen.push([what, stepsDone, env._isRunning]);
  // The stand-in model's handlers (the library's toolbar, the field's canvas, the page's controls).
  $('[data-testid="play"]').addEventListener("click", () => {
    saw("play");
    env.start();
  });
  $('[data-testid="pause"]').addEventListener("click", () => {
    saw("pause");
    env.stop();
  });
  $('[data-testid="add-grass"]').addEventListener("click", () => {
    saw("add");
    env.agents.push(agent("grass", gen.random() * 100, gen.random() * 100));
  });
  $('[data-testid="reset"]').addEventListener("click", () => {
    saw("reset");
    env._isRunning = false;
    env.agents = [];
    if (o.resetPlacesLikeStartUp !== false) place();
    else env.agents.push(agent("grass", 1, 1));
    if (o.resetRestoresCells || o.gaussian) env.cells[0]![0]!.food = 100;
    if (o.gaussian) page.model.steps = 0;
    document.dispatchEvent(new CustomEvent("environment-reset"));
  });
  $("#field-canvas").addEventListener("click", (e) => {
    const rect = $("#field-canvas").getBoundingClientRect();
    const scale = rect.width / env.width;
    const envX = ((e as MouseEvent).pageX - rect.x) / scale;
    const envY = ((e as MouseEvent).pageY - rect.y) / scale;
    saw(`field ${envX},${envY}`);
    // A strike: the organism nearest the point jumps there, plus a draw (only while running, like the rabbit's arrows).
    if (env._isRunning) env.agents[0]!.loc = { x: envX + gen.random(), y: envY };
  });
  for (const radio of document.querySelectorAll('input[name="h"]')) {
    radio.addEventListener("change", (e) => {
      saw(`change ${(e.target as HTMLElement).getAttribute("data-testid")}`);
      env.agents.forEach((a) => (a.props.highlight = (e.target as HTMLElement).getAttribute("data-testid")));
    });
  }
  $('[data-testid="rain"]').addEventListener("change", (e) => {
    saw(`rain ${(e.target as HTMLSelectElement).value}`);
    env.rain = (e.target as HTMLSelectElement).value;
  });
  if (o.record) {
    ErRandom.listenForPresses(window, gen, true);
    const rec = ErRecord.create({
      window,
      model: MODEL,
      acceptSynthetic: true,
      getEnv: () => env,
      getTick: () => run.hook.current().tick,
      rngState: () => gen.state(),
      settings: () => run.hook.modelState().settings,
      seed: () => seed,
      build: () => BUILD,
      getModel: () => page.model,
      gaussian: () => page.gauss,
    });
    rec.attach();
    run.onBeforeStep(rec.beforeStep);
    run.onStep(rec.afterStep);
    run.setRecorder(rec);
    cleanups.push(() => rec.detach());
    page.rec = rec;
  }
  return page;
}

function replayer(page: Page, o: { seed?: number; now?: () => number; checkpoints?: boolean; reload?: () => void } = {}): ReplayApi {
  return replayerOf(page, o).api;
}

function replayerOf(page: Page, o: { seed?: number; now?: () => number; checkpoints?: boolean; reload?: () => void } = {}) {
  const seed = o.seed ?? 7;
  const r = ErReplay.create({
    window,
    model: MODEL,
    seed: () => seed,
    build: () => BUILD,
    getEnv: () => page.env,
    rng: { state: page.gen.state, restore: page.gen.restore, asInput: (fn: () => unknown) => page.gen.inInput(fn, null, []) },
    isPress: ErRandom.isPress,
    hash: () => ErRecord.hashState(page.env, page.gen.state()),
    now: o.now,
    getModel: () => page.model,
    snapshotState: ErRecord.snapshotState,
    restoreState: ErRecord.restoreState,
    setGaussian: (next: number) => {
      page.gauss = { have: true, next };
      return true;
    },
    run: page.run,
    checkpoints: o.checkpoints,
    reload: o.reload,
  });
  r.attach();
  cleanups.push(() => r.detach());
  return r;
}

afterEach(() => {
  cleanups.forEach((f) => f());
  cleanups = [];
  document.body.innerHTML = "";
});

const click = (el: Element, init: MouseEventInit = {}): void => {
  el.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, ...init }));
};
const stepN = (page: Page, n: number): void => {
  for (let i = 0; i < n; i++) page.env.step();
};

// A recording on a seed-7 page: add grass, set rain, Start; at tick 3 a strike on the field; a radio clicked while
// running at tick 12 (the browser fires its input and change: recorded too); at tick 25 Stop; resume; on to tick 40.
function recordOne(): ErRecordShape {
  const page = makePage(7, { record: true });
  click($('[data-testid="add-grass"]'), { clientX: 110, clientY: 5 });
  const rain = $('[data-testid="rain"]') as HTMLSelectElement;
  rain.value = "2";
  rain.dispatchEvent(new Event("input", { bubbles: true }));
  rain.dispatchEvent(new Event("change", { bubbles: true }));
  click($('[data-testid="play"]'));
  stepN(page, 3);
  click($("#field-canvas"), { clientX: 111, clientY: 71 });
  stepN(page, 9);
  click($('[data-testid="highlight-big"]'));
  stepN(page, 13);
  click($('[data-testid="pause"]'));
  click($('[data-testid="play"]'));
  stepN(page, 15);
  return page.rec!.record();
}

describe("shell/replay.js (plan 025, RP3)", () => {
  it("a record made by record.js replays exactly: every hash equal, the same final state; two replays read the same", async () => {
    const rec = recordOne();
    expect(rec.ticks).toBe(40);
    expect(rec.hashes).toHaveLength(4);
    expect(rec.inputs.map((i) => `${i.tick} ${i.type} ${i.target}`)).toEqual([
      '0 click [data-testid="add-grass"]',
      '0 input [data-testid="rain"]',
      '0 change [data-testid="rain"]',
      '0 click [data-testid="play"]',
      "3 click field",
      '12 click [data-testid="highlight-big"]',
      '12 input [data-testid="highlight-big"]',
      '12 change [data-testid="highlight-big"]',
      '25 click [data-testid="pause"]',
      '25 click [data-testid="play"]',
    ]);
    const reads = [];
    const finals = [];
    for (let k = 0; k < 2; k++) {
      const page = makePage(7);
      const r = replayer(page);
      expect(r.ready()).toBe(true);
      expect(await r.load(rec)).toBeNull();
      const p = r.advance(rec.ticks, Number.POSITIVE_INFINITY);
      expect(p).toEqual({ ticks: 40, firstDifference: null, reason: null });
      expect(r.read().hashes).toEqual(rec.hashes);
      reads.push(r.read());
      finals.push(ErRecord.hashState(page.env, page.gen.state()));
    }
    expect(reads[0]).toEqual(reads[1]);
    expect(finals[0]).toBe(finals[1]);
    // The skip rule: the synthesized radio click made the browser fire its own input and change.
    expect(reads[0]!.inputs.filter((i) => i.skipped).map((i) => `${i.tick} ${i.type}`)).toEqual(["12 input", "12 change"]);
  });

  it("inputs are applied in recorded order before the step after their tick; inputs stamped `to` wait unless to is the record's end", async () => {
    const page = makePage(7);
    const startHash = ErRecord.hashState(page.env, page.gen.state());
    const r = replayer(page);
    const rec = {
      format: "er-record/1", model: MODEL, seed: 7, build: BUILD, episode: 0,
      start: { via: "load", rng: page.gen.state(), settings: {} },
      inputs: [
        { tick: 0, type: "click", target: '[data-testid="add-grass"]', x: 0.5, y: 0.5, running: false },
        { tick: 0, type: "click", target: '[data-testid="play"]', x: 0.5, y: 0.5, running: false },
        { tick: 3, type: "click", target: "field", x: 200, y: 100, running: true },
        { tick: 3, type: "click", target: '[data-testid="pause"]', x: 0.5, y: 0.5, running: true },
        { tick: 5, type: "click", target: '[data-testid="play"]', x: 0.5, y: 0.5, running: false },
        { tick: 8, type: "click", target: '[data-testid="pause"]', x: 0.5, y: 0.5, running: true },
      ],
      ticks: 8, hashEvery: 10, hashes: [], startHash, running: false, speed: null,
    };
    expect(await r.load(rec)).toBeNull();
    expect(r.advance(3, Infinity).ticks).toBe(3);
    // Up to tick 3: the two tick-0 inputs, in order, before the first step; the tick-3 inputs not yet.
    expect(page.seen).toEqual([["add", 0, false], ["play", 0, false]]);
    expect(r.advance(8, Infinity).ticks).toBe(8);
    expect(page.seen.slice(2)).toEqual([
      ["field 200,100", 3, true],
      ["pause", 3, true],
      ["play", 5, false],
      ["pause", 8, true], // stamped with the record's last tick: applied once `to` is the record's end
    ]);
    expect(r.read().inputs.map((i) => i.tick)).toEqual([0, 0, 3, 3, 5, 8]);
    // `to` beyond the record is clamped.
    expect(r.advance(100, Infinity).ticks).toBe(8);
  });

  it("the running flag is set to each input's recorded one before it is dispatched", async () => {
    const page = makePage(7);
    const r = replayer(page);
    const base = { format: "er-record/1", model: MODEL, seed: 7, build: BUILD, episode: 0, start: { via: "load", rng: page.gen.state(), settings: {} }, hashEvery: 10, hashes: [], startHash: ErRecord.hashState(page.env, page.gen.state()), running: false, speed: null };
    const before = page.env.agents[0]!.loc;
    expect(await r.load({ ...base, ticks: 2, inputs: [
      { tick: 1, type: "click", target: "field", x: 40, y: 50, running: true },
      { tick: 2, type: "click", target: "field", x: 60, y: 70, running: false },
    ] })).toBeNull();
    r.advance(2, Infinity);
    expect(page.seen).toEqual([["field 40,50", 1, true], ["field 60,70", 2, false]]);
    // The strike moved the organism only while the recorded flag said running.
    expect(page.env.agents[0]!.loc.y).toBe(50 + 1);
    expect(before).not.toEqual(page.env.agents[0]!.loc);
  });

  it("a recorded hash that differs stops the advance at that tick and for good", async () => {
    const rec = recordOne();
    const tampered = { ...rec, hashes: rec.hashes.map((h, i) => (i === 1 ? ((h as number) ^ 1) >>> 0 : h)) };
    const page = makePage(7);
    const r = replayer(page);
    expect(await r.load(tampered)).toBeNull();
    const p = r.advance(40, Infinity);
    expect(p.ticks).toBe(20);
    expect(p.firstDifference).toEqual({ tick: 20, recorded: tampered.hashes[1], replayed: rec.hashes[1] });
    expect(r.advance(40, Infinity)).toEqual(p);
    expect(r.ticks()).toBe(20);
    expect(r.read().firstDifference).toEqual(p.firstDifference);
  });

  it("advance returns within its budget (at least one tick), and resumes where it stopped", async () => {
    const rec = recordOne();
    let clock = 0;
    const page = makePage(7);
    const r = replayer(page, { now: () => (clock += 1) });
    expect(await r.load(rec)).toBeNull();
    // Each read of the clock advances it by 1 ms: a 5 ms budget allows a few ticks, never all 40.
    const first = r.advance(40, 5);
    expect(first.ticks).toBeGreaterThan(0);
    expect(first.ticks).toBeLessThan(40);
    const zero = r.advance(40, 0);
    expect(zero.ticks).toBe(first.ticks + 1);
    let p = zero;
    for (let i = 0; i < 100 && p.ticks < 40; i++) p = r.advance(40, 5);
    expect(p).toEqual({ ticks: 40, firstDifference: null, reason: null });
    expect(r.read().hashes).toEqual(rec.hashes);
  });

  it("the skip rule: a change the browser already fired is skipped; one it did not fire sets the control and is dispatched", async () => {
    const page = makePage(7);
    const r = replayer(page);
    const base = { format: "er-record/1", model: MODEL, seed: 7, build: BUILD, episode: 0, start: { via: "load", rng: page.gen.state(), settings: {} }, hashEvery: 10, hashes: [], startHash: ErRecord.hashState(page.env, page.gen.state()), running: false, speed: null };
    expect(await r.load({ ...base, ticks: 0, inputs: [
      { tick: 0, type: "click", target: '[data-testid="highlight-big"]', x: 0.5, y: 0.5, running: false },
      { tick: 0, type: "input", target: '[data-testid="highlight-big"]', value: true, running: false },
      { tick: 0, type: "change", target: '[data-testid="highlight-big"]', value: true, running: false },
      // A select changed from the keyboard: a keydown (no default action when synthesized), then input and change.
      { tick: 0, type: "keydown", target: '[data-testid="rain"]', value: { key: "ArrowDown", code: "ArrowDown" }, running: false },
      { tick: 0, type: "input", target: '[data-testid="rain"]', value: "2", running: false },
      { tick: 0, type: "change", target: '[data-testid="rain"]', value: "2", running: false },
    ] })).toBeNull();
    r.advance(0, Infinity);
    expect(page.seen.map((s) => s[0])).toEqual(["change highlight-big", "rain 2"]);
    expect(($('[data-testid="rain"]') as HTMLSelectElement).value).toBe("2");
    expect(r.read().inputs.map((i) => `${i.type}${i.skipped ? " skipped" : ""}`)).toEqual(["click", "input skipped", "change skipped", "keydown", "input", "change"]);
  });

  it("load refuses a wrong format, model, seed or build, a malformed record, and a start state that is not the record's", async () => {
    const rec = recordOne();
    const page = makePage(7);
    const r = replayer(page);
    expect(await r.load({ ...rec, format: "er-record/0" })).toMatch(/format/);
    expect(await r.load({ ...rec, model: "other" })).toMatch(/model "other"/);
    expect(await r.load({ ...rec, seed: 8 })).toMatch(/seed is 8.*seed=8/);
    expect(await r.load({ ...rec, build: "er/old" })).toMatch(/build er\/old/);
    expect(await r.load({ ...rec, inputs: [{ tick: 99, type: "click", target: "field", running: false }] })).toMatch(/after the record's last tick/);
    expect(await r.load(null)).toMatch(/not an object/);
    expect(await r.load({ ...rec, startHash: 1 })).toMatch(/state at tick 0 on load \(hash \d+\) is not the record's \(1\)/);
    // Refused: nothing advances.
    expect(r.advance(40, Infinity).ticks).toBe(0);
    // A seed-8 page refuses a seed-7 record.
    const r8 = replayer(makePage(8), { seed: 8 });
    expect(await r8.load(rec)).toMatch(/seed is 7, this replay page's is 8/);
  });

  it("a target that is not on the page stops the replay with a reason", async () => {
    const page = makePage(7);
    const r = replayer(page);
    const base = { format: "er-record/1", model: MODEL, seed: 7, build: BUILD, episode: 0, start: { via: "load", rng: page.gen.state(), settings: {} }, hashEvery: 10, hashes: [], startHash: ErRecord.hashState(page.env, page.gen.state()), running: false, speed: null };
    expect(await r.load({ ...base, ticks: 4, inputs: [{ tick: 2, type: "click", target: '[data-testid="nowhere"]', running: false }] })).toBeNull();
    const p = r.advance(4, Infinity);
    expect(p.ticks).toBe(2);
    expect(p.reason).toMatch(/nowhere.*not on the page/);
    expect(r.read().reason).toBe(p.reason);
  });

  it("BG8: an episode that began at a Reset replays exactly in a fresh page (settings, generators, the synthesized Reset)", async () => {
    // A model whose Reset also restores its cells (the library's does not: the next test).
    const page0 = makePage(7, { record: true, resetRestoresCells: true });
    click($('[data-testid="add-grass"]'));
    click($('[data-testid="play"]'));
    stepN(page0, 7);
    const rain = $('[data-testid="rain"]') as HTMLSelectElement;
    rain.value = "2";
    rain.dispatchEvent(new Event("change", { bubbles: true }));
    click($('[data-testid="reset"]'));
    click($('[data-testid="add-grass"]'));
    click($('[data-testid="play"]'));
    stepN(page0, 21);
    const second = page0.rec!.record();
    expect(second.start.via).toBe("reset");
    expect(second.start.settings).toMatchObject({ rain: "2" });
    expect(second.ticks).toBe(21);
    const page = makePage(7, { resetRestoresCells: true });
    const r = replayer(page);
    expect(await r.load(second)).toBeNull();
    expect(page.env.rain).toBe("2");
    expect(r.advance(21, Infinity)).toEqual({ ticks: 21, firstDifference: null, reason: null });
    expect(r.read().hashes).toEqual(second.hashes);
  });

  it("BG8: what a Reset leaves behind (the cells' food, the model's counter) is the record's `leftover`; laid over the replay's own Reset it replays exactly; without it the start is refused", async () => {
    const page0 = makePage(7, { record: true });
    click($('[data-testid="play"]'));
    stepN(page0, 7);
    click($('[data-testid="reset"]'));
    click($('[data-testid="play"]'));
    stepN(page0, 12);
    const second = page0.rec!.record() as ErRecordShape & { start: { leftover?: unknown } };
    expect(second.start.leftover).toEqual({ cells: [[0, 0, { food: 93 }]], model: { steps: 7 } });
    const r = replayer(makePage(7));
    expect(await r.load(second)).toBeNull();
    expect(r.advance(12, Infinity)).toEqual({ ticks: 12, firstDifference: null, reason: null });
    expect(r.read().hashes).toEqual(second.hashes);
    // An older record (no leftover): the fresh page cannot reach the start, and says so.
    const old = { ...second, start: { ...second.start, leftover: undefined } };
    const r2 = replayer(makePage(7));
    expect(await r2.load(old)).toMatch(/after the synthesized Reset \(hash \d+\) is not the record's/);
  });

  it("plan 027: the library's cached Gaussian draw at the Reset press is the record's `start.gaussian`, put back before the replay's Reset; without it the replay is one draw out of step", async () => {
    const page0 = makePage(7, { record: true, gaussian: true });
    click($('[data-testid="play"]'));
    stepN(page0, 7); // an odd number of Gaussian calls: one number is kept
    expect(page0.gauss.have).toBe(true);
    const kept = page0.gauss.next;
    click($('[data-testid="reset"]'));
    click($('[data-testid="play"]'));
    stepN(page0, 21);
    const second = page0.rec!.record() as ErRecordShape & { start: { gaussian?: number; leftover?: unknown } };
    expect(second.start.via).toBe("reset");
    expect(second.start.gaussian).toBe(kept);
    expect(second.start.leftover).toBeUndefined(); // nothing else is left: the kept number is outside `leftover`
    const page = makePage(7, { gaussian: true });
    const r = replayer(page);
    expect(await r.load(second)).toBeNull();
    expect(r.advance(21, Infinity)).toEqual({ ticks: 21, firstDifference: null, reason: null });
    expect(r.read().hashes).toEqual(second.hashes);
    // The record as plan 025 wrote it (no `gaussian`): the start's hash is equal and the first compared hash is not.
    const { gaussian: _dropped, ...startBefore } = second.start;
    const r2 = replayer(makePage(7, { gaussian: true }));
    expect(await r2.load({ ...second, start: startBefore })).toBeNull();
    expect(r2.advance(21, Infinity)).toMatchObject({ ticks: 10, firstDifference: { tick: 10, recorded: second.hashes[0] } });
    // An even number of calls keeps nothing, and the record says nothing.
    const page1 = makePage(7, { record: true, gaussian: true });
    click($('[data-testid="play"]'));
    stepN(page1, 8);
    click($('[data-testid="reset"]'));
    const even = page1.rec!.record() as ErRecordShape & { start: { gaussian?: number } };
    expect("gaussian" in even.start).toBe(false);
  });

  it("plan 027: a record of the shape plan 025 saved (an after-Reset start with `leftover` and no `gaussian`) still loads and replays", async () => {
    const page0 = makePage(7, { record: true });
    click($('[data-testid="play"]'));
    stepN(page0, 7);
    click($('[data-testid="reset"]'));
    click($('[data-testid="play"]'));
    stepN(page0, 12);
    const made = page0.rec!.record();
    // Exactly the keys of an er-record/1 record of plan 025, nothing of plan 027's.
    expect(Object.keys(made).sort()).toEqual(["build", "episode", "format", "hashEvery", "hashes", "inputs", "model", "running", "seed", "speed", "start", "startHash", "ticks"]);
    expect(Object.keys(made.start).sort()).toEqual(["leftover", "rng", "settings", "via"]);
    expect(made.format).toBe("er-record/1");
    const r = replayer(makePage(7));
    expect(await r.load(JSON.parse(JSON.stringify(made)))).toBeNull();
    expect(r.advance(12, Infinity)).toEqual({ ticks: 12, firstDifference: null, reason: null });
  });

  it("BG9: a used page refuses another load with a reason (no in-page rewind); a fresh page loads; reloadPage turns ready false and reloads", async () => {
    const rec = recordOne();
    const page = makePage(7);
    let reloads = 0;
    const r = replayer(page, { reload: () => (reloads += 1) });
    expect(r.id).toMatch(/^er-replay-/);
    expect(r.used()).toBe(false);
    expect(await r.load(rec)).toBeNull();
    // A load alone makes the page used.
    expect(r.used()).toBe(true);
    expect(await r.load(rec)).toMatch(/has been used .*fresh page/);
    r.advance(40, Infinity);
    const once = r.read();
    expect(await r.load(rec)).toMatch(/has been used/);
    // The refusal leaves the replay where it was.
    expect(r.ticks()).toBe(40);
    expect(r.read()).toEqual(once);
    // A refused record on a fresh page does not use it.
    const fresh = replayer(makePage(7));
    expect(await fresh.load({ ...rec, model: "other" })).toMatch(/model "other"/);
    expect(fresh.used()).toBe(false);
    expect(await fresh.load(rec)).toBeNull();
    expect(fresh.advance(40, Infinity)).toEqual({ ticks: 40, firstDifference: null, reason: null });
    expect(fresh.read().hashes).toEqual(once.hashes);
    // Going away: not ready from the call on, and the frame's own reload was asked for once.
    expect(r.ready()).toBe(true);
    expect(r.reloadPage()).toBeNull();
    expect(reloads).toBe(1);
    expect(r.ready()).toBe(false);
    // Each instance has its own id.
    expect(fresh.id).not.toBe(r.id);
  });

  it("RP5: the pair is on the api only with checkpoints: true; the probe has it always", () => {
    const page = makePage(7);
    expect(replayer(page).checkpoint).toBeUndefined();
    expect(replayer(page).restore).toBeUndefined();
    const on = replayerOf(page, { checkpoints: true });
    expect(on.api.checkpoint).toBeTypeOf("function");
    expect(on.api.restore).toBeTypeOf("function");
    expect(replayerOf(page).probe.checkpoint).toBeTypeOf("function");
    // No record loaded: no checkpoint, and why.
    expect(on.api.checkpoint!()).toBeNull();
    expect(on.probe.whyNot()).toMatch(/no loaded replay/);
  });

  it("RP5: restore at tick 20 then advance to 40 gives the straight advance's hashes, final state, run.js tick and read; the objects are the same ones, in order", async () => {
    const rec = recordOne();
    const page = makePage(7);
    const r = replayer(page, { checkpoints: true });
    expect(await r.load(rec)).toBeNull();
    expect(r.advance(20, Infinity).ticks).toBe(20);
    const agentsAt20 = page.env.agents.slice();
    const cp = r.checkpoint!() as { ticks: number; bytes: number };
    expect(cp.ticks).toBe(20);
    expect(cp.bytes).toBeGreaterThan(0);
    expect(r.advance(40, Infinity)).toEqual({ ticks: 40, firstDifference: null, reason: null });
    const straight = r.read();
    const straightHash = ErRecord.hashState(page.env, page.gen.state());
    const straightTick = page.run.hook.current().tick;
    expect(straight.hashes).toEqual(rec.hashes);
    expect(r.restore!(cp)).toBeNull();
    expect(r.ticks()).toBe(20);
    expect(page.run.hook.current().tick).toBe(20);
    expect(page.env.agents).toEqual(agentsAt20);
    page.env.agents.forEach((a, i) => expect(a).toBe(agentsAt20[i]));
    expect(r.advance(40, Infinity)).toEqual({ ticks: 40, firstDifference: null, reason: null });
    expect(r.read()).toEqual(straight);
    expect(ErRecord.hashState(page.env, page.gen.state())).toBe(straightHash);
    expect(page.run.hook.current().tick).toBe(straightTick);
    // Restored twice: the same again.
    expect(r.restore!(cp)).toBeNull();
    expect(r.advance(40, Infinity).ticks).toBe(40);
    expect(r.read()).toEqual(straight);
  });

  it("RP5: a checkpoint of another instance, or of an earlier load, is refused; state outside the roots shows in the hash check", async () => {
    const rec = recordOne();
    const page = makePage(7);
    const r = replayer(page, { checkpoints: true });
    expect(await r.load(rec)).toBeNull();
    r.advance(10, Infinity);
    const cp = r.checkpoint!();
    const other = replayer(makePage(7), { checkpoints: true });
    expect(await other.load(rec)).toBeNull();
    expect(other.restore!(cp)).toMatch(/another replay page/);
    expect(r.restore!({ ticks: 3 })).toMatch(/not a checkpoint/);
    // State a restore does not put back (here: a checkpoint tampered to carry the generators' state of tick 30) shows
    // in the hash check after the restore.
    r.advance(30, Infinity);
    const rng = page.gen.state();
    const broken = { ...(cp as object), rng };
    expect(r.restore!(broken)).toMatch(/not the one it was taken with/);
  });

  it("RP5: snapshotGraph/restoreGraph put objects back in place: added keys deleted, arrays' length and order, shared references kept; opaque objects not walked", () => {
    const shared = { n: 1 };
    const fn = () => 1;
    const el = document.createElement("div");
    const a: any = { x: 1, list: [shared, { m: 2 }], also: shared, fn, el };
    a.list.named = "kept";
    const snap = ErReplay.snapshotGraph([a], null, window) as { records: unknown[] };
    a.x = 5;
    a.added = true;
    a.list.push({ m: 3 });
    a.list.reverse();
    shared.n = 9;
    a.also = { n: 1 };
    (el as any).foo = "bar";
    ErReplay.restoreGraph(snap.records);
    expect(a.x).toBe(1);
    expect("added" in a).toBe(false);
    expect(a.list.length).toBe(2);
    expect(a.list[0]).toBe(shared);
    expect(a.list.named).toBe("kept");
    expect(a.also).toBe(shared);
    expect(shared.n).toBe(1);
    expect(a.fn).toBe(fn);
    expect(a.el).toBe(el);
    // A DOM node is kept by reference only: its own properties are not touched.
    expect((el as any).foo).toBe("bar");
    expect(ErReplay.snapshotGraph([{ m: new Map() }], null, window)).toEqual({ reason: expect.stringMatching(/Map/) });
    expect(ErReplay.snapshotGraph([{ a: [1, 2, 3] }], null, window, 1)).toEqual({ reason: expect.stringMatching(/more than 1 objects/) });
  });

  it("in a replay page a trusted event on a control is stopped before the model's handlers; the replayer's own pass", async () => {
    const page = makePage(7);
    replayer(page);
    // jsdom fires a radio's input and change as trusted events when a script clicks it (as a browser does).
    ($('[data-testid="highlight-big"]') as HTMLInputElement).click();
    expect(page.seen).toEqual([]);
  });

  it("the wrapped start sets running and dispatches START, and schedules no run loop", () => {
    const page = makePage(7);
    page.env.start();
    expect(page.env._isRunning).toBe(true);
    expect(page.starts).toBe(1);
    expect(page.timers).toBe(0);
    expect(page.steps()).toBe(0);
  });

  it("a field input lands on the recorded environment point exactly when the replay page's geometry is not the recording's", async () => {
    // RP8's open finding (docs/completion/025-RP8.md), measured in the browser: a2p2 recorded in the activity page's
    // frame (the shell's scale 0.8407: field rect x 70.56629943847656, width 504.41998291015625, env width 600, a
    // trusted click at pageX 171) and replayed in a frame at scale 0.958 (rect x 98.62200164794922, width
    // 574.7999877929688). The recorded point is the library's (171 - 70.56629943847656) / (504.41998291015625 / 600).
    const v = (171 - 70.56629943847656) / (504.41998291015625 / 600);
    expect(v).toBe(119.46437964105635);
    const page = makePage(7);
    page.env.width = 600;
    const stub = () => ({ x: 98.62200164794922, y: 43.11000061035156, left: 98.62200164794922, top: 43.11000061035156, width: 574.7999877929688, height: 431.1, right: 673.4219894409180, bottom: 474.21, toJSON() {} }) as DOMRect;
    $("#field-canvas").getBoundingClientRect = stub;
    // The cause: at the replay's geometry no page point P near v's gives v through the library's arithmetic (measured
    // in the browser: the old search's fallback gave 119.46437964105637), so a replay that dispatched at the page's
    // own geometry planted the seed an ulp away.
    const scale = 574.7999877929688 / 600;
    const near = 98.62200164794922 + v * scale;
    let found = false;
    for (let k = -64; k <= 64 && !found; k++) {
      const P = near + k * Math.abs(near) * 1.1102230246251565e-16;
      if ((P - 98.62200164794922) / scale === v) found = true;
    }
    expect(found).toBe(false);
    const r = replayer(page);
    const base = { format: "er-record/1", model: MODEL, seed: 7, build: BUILD, episode: 0, start: { via: "load", rng: page.gen.state(), settings: {} }, hashEvery: 10, hashes: [], startHash: ErRecord.hashState(page.env, page.gen.state()), running: false, speed: null };
    expect(await r.load({ ...base, ticks: 1, inputs: [{ tick: 0, type: "click", target: "field", x: v, y: 349.9090195956956, running: false }] })).toBeNull();
    r.advance(1, Infinity);
    expect(page.seen).toEqual([[`field ${v},349.9090195956956`, 0, false]]);
    // The page's own rectangle is back after the dispatch.
    expect($("#field-canvas").getBoundingClientRect).toBe(stub);
  });
});
