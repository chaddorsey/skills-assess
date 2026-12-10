// @vitest-environment jsdom
// Plan 025 (K2, K6, K7, BG5, BG7), unit RP1: the shell's episode recorder (shell/record.js), against a stand-in for
// the library's Environment (its prototype's `step`, wrapped by random.js and run.js as on the page) and synthetic
// events (`acceptSynthetic`: in the browser only trusted events are inputs).
//
// The plan's four: a scripted sequence yields the expected inputs with their ticks; a reset starts a new record at
// tick 0 (via "reset", the rng and settings of the Reset press's opening); two moves in one tick keep the last (and a
// press between two moves keeps both); a press made while paused carries the paused tick. Also: hashes after ticks 10,
// 20, … (uint32 numbers, the documented FNV-1a); the speed slider is never an input; every non-field target selector
// finds the same element again; field points are environment coordinates; install wires record() and hash() into
// window.hazbotRun.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

const HERE = dirname(fileURLToPath(import.meta.url));

interface Rng {
  model: number;
  input: number;
}
interface Input {
  tick: number;
  type: string;
  target: string;
  x?: number;
  y?: number;
  value?: unknown;
  running: boolean;
}
interface ErRecordShape {
  format: string;
  model: string;
  seed: number | null;
  build: string | null;
  episode: number;
  start: { via: "load" | "reset"; rng: Rng | null; settings: Record<string, unknown> } | null;
  inputs: Input[];
  ticks: number;
  hashEvery: number;
  hashes: number[];
  startHash: number | null;
  running: boolean;
  speed: number | null;
}
interface Recorder {
  attach(): void;
  detach(): void;
  beforeStep(): void;
  afterStep(tick: number): void;
  record(): ErRecordShape;
  hash(): number;
}
interface Run {
  hook: { current(): { tick: number }; modelState(): { settings: Record<string, unknown> }; record(): ErRecordShape | null; hash(): number | null };
  afterStep(): void;
  reset(): void;
  onStep(fn: (tick: number) => void): void;
  onBeforeStep(fn: () => void): void;
  setRecorder(r: unknown): void;
}
interface Gen {
  random(): number;
  state(): Rng;
  restore(st: Rng): void;
  inInput<T>(fn: () => T, self: unknown, args: unknown[]): T;
}

const w = window as unknown as {
  ErRandom: { create(o: unknown): Gen; wrapStep(E: unknown, g: Gen): boolean; listenForPresses(win: unknown, g: Gen, a: boolean): void };
  ErRun: { create(o: unknown): Run; wrapStep(E: unknown, r: Run): boolean; install(win: unknown): Run | null };
  ErRecord: {
    FORMAT: string;
    HASH_EVERY: number;
    create(o: unknown): Recorder;
    install(win: unknown, o?: unknown): Recorder | null;
    hashState(env: unknown, rng: Rng | null): number;
    selectorOf(doc: Document, el: Element): string;
    closeInfoPopup(env: unknown, InfoView: unknown): boolean;
    closeMessageBoxes(doc: unknown): number;
    watchReset(win: unknown): boolean;
    gaussianOf(win: unknown): { have: boolean; next: unknown } | null;
  };
};
for (const f of ["random.js", "run.js", "record.js"]) new Function("window", readFileSync(join(HERE, f), "utf8"))(window);
const { ErRandom, ErRun, ErRecord } = w;

// ---- a stand-in for the library ------------------------------------------------------------------------------------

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

interface FakeEnv {
  agents: FakeAgent[];
  width: number;
  _isRunning: boolean;
  currentState: string;
  _states: Record<string, Record<string, unknown>>;
  carriedAgent: FakeAgent | null;
  getView(): { view: Element };
  step(): void;
}

// The page: the frame, the field's canvas, the toolbar (as shell.js tags it), a message box, page controls, the speed
// slider as ui/ppslider wraps it, and things outside the frame.
const PAGE = `
<div class="er-frame">
  <div id="environment">
    <canvas id="field-canvas"></canvas>
    <div class="toolbar">
      <div class="button" data-testid="play"><div class="play"></div><span class="er-label">Play</span></div>
      <div class="button" data-testid="pause"><div class="pause"></div></div>
      <div class="button" data-testid="add-grass"><img><span class="er-label">Add grass</span></div>
      <div class="button" data-testid="reset"><div class="reset"></div></div>
    </div>
    <div class="message-box">Hello<div class="button">Ok</div></div>
  </div>
  <div class="controls">
    <input type="radio" name="h" data-testid="highlight-none" checked><input type="radio" name="h" data-testid="highlight-big">
    <select data-testid="rain"><option value="1">1</option><option value="2">2</option></select>
    <div><p><b class="plain">x</b></p></div>
    <span data-testid="dup">a</span><span data-testid="dup">b</span>
  </div>
  <div style="height: 20px;"><div class="pp-slider"><input id="speed-slider" type="hidden" value="50"><div class="pp-slider-min">-</div><div class="pp-slider-scale"><div class="pp-slider-button moveable"><div class="pp-slider-divies"></div></div><div class="pp-slider-tooltip"></div></div><div class="pp-slider-max">+</div></div></div>
</div>
<p id="outside-text">outside</p>
<button id="outside-button">outside</button>`;

const $ = (sel: string): HTMLElement => document.querySelector(sel)!;

let env: FakeEnv;
let gen: Gen;
let run: Run;
let rec: Recorder;
let draws: number;

function setup() {
  document.body.innerHTML = PAGE;
  // The canvas sits at (10, 20), drawn at half the environment's width (800 wide, 400 on screen).
  $("#field-canvas").getBoundingClientRect = () => ({ x: 10, y: 20, left: 10, top: 20, width: 400, height: 300, right: 410, bottom: 320, toJSON() {} }) as DOMRect;
  $('[data-testid="add-grass"]').getBoundingClientRect = () => ({ x: 100, y: 0, left: 100, top: 0, width: 40, height: 20, right: 140, bottom: 20, toJSON() {} }) as DOMRect;
  function Environment(this: FakeEnv) {}
  // A step moves every agent and draws once per agent from Math.random (the seeded generator: gen.random).
  Environment.prototype.step = function (this: FakeEnv) {
    for (const a of this.agents) a.loc = { x: a.loc.x + gen.random(), y: a.loc.y + 1 };
  };
  env = Object.assign(new (Environment as unknown as new () => FakeEnv)(), {
    agents: [agent("rabbits", 1, 2, { color: "white", age: 3, prey: { x: 1 } }), agent("grass", 5, 6)],
    width: 800,
    _isRunning: false,
    currentState: "None",
    _states: {
      None: {},
      "hawk-follow-mouse": { mousemove: () => {} },
      "carry-tool": { mousedown: () => {}, mousemove: () => {}, mouseup: () => {}, touchmove: () => {} },
    },
    carriedAgent: null,
    getView: () => ({ view: $("#field-canvas") }),
  });
  gen = ErRandom.create({ seed: 7, browserRandom: () => 0.5 });
  ErRandom.wrapStep(Environment, gen);
  run = ErRun.create({ document, model: "hawk-controllable", seed: () => 7, getEnv: () => env, build: () => "er/test" });
  ErRun.wrapStep(Environment, run);
  rec = ErRecord.create({
    window,
    model: "hawk-controllable",
    acceptSynthetic: true,
    getEnv: () => env,
    getTick: () => run.hook.current().tick,
    rngState: () => gen.state(),
    settings: () => run.hook.modelState().settings,
    seed: () => 7,
    build: () => "er/test",
  });
  rec.attach();
  run.onBeforeStep(rec.beforeStep);
  run.onStep(rec.afterStep);
  run.setRecorder(rec);
  document.addEventListener("environment-reset", run.reset);
  // The library's handlers: Play and Pause start and stop; a scatter add draws from the generator (as a press's
  // handler does, from the input generator); Reset stops, empties the field, sets a radio, re-populates (drawing).
  draws = 0;
  $('[data-testid="play"]').addEventListener("click", () => (env._isRunning = true));
  $('[data-testid="pause"]').addEventListener("click", () => (env._isRunning = false));
  $('[data-testid="add-grass"]').addEventListener("click", () => {
    gen.inInput(() => env.agents.push(agent("grass", gen.random() * 100, gen.random() * 100)), null, []);
  });
  $('[data-testid="reset"]').addEventListener("click", () => {
    env._isRunning = false;
    env.agents = [];
    (document.querySelector('[data-testid="highlight-big"]') as HTMLInputElement).checked = true;
    gen.inInput(() => {
      draws += 1;
      env.agents.push(agent("rabbits", gen.random() * 100, 0));
    }, null, []);
    document.dispatchEvent(new CustomEvent("environment-reset"));
    // The models' own reset listeners run after the event: here, one more organism after the dispatch.
    env.agents.push(agent("grass", 9, 9));
  });
}

function teardown() {
  rec.detach();
  document.removeEventListener("environment-reset", run.reset);
  document.body.innerHTML = "";
}

beforeEach(setup);
afterEach(teardown);

const click = (el: Element, init: MouseEventInit = {}): void => {
  el.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, ...init }));
};
const mouse = (type: string, el: Element, init: MouseEventInit = {}): void => {
  el.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, ...init }));
};
const change = (el: HTMLInputElement | HTMLSelectElement): void => {
  el.dispatchEvent(new Event("change", { bubbles: true }));
};
const steps = (n: number): void => {
  for (let i = 0; i < n; i++) env.step();
};
const canvas = (): HTMLElement => $("#field-canvas");

describe("shell/record.js (plan 025, RP1)", () => {
  it("a scripted sequence yields the expected inputs, each with the tick it landed on and the running flag before it", () => {
    click($('[data-testid="add-grass"]'), { clientX: 110, clientY: 5 }); // setup, tick 0
    const rain = $('[data-testid="rain"]') as HTMLSelectElement;
    rain.value = "2";
    change(rain); // setup, tick 0
    click($('[data-testid="play"] .er-label')); // a click on the button's label: Start at tick 0
    steps(3);
    click(canvas(), { clientX: 110, clientY: 70 }); // the hawk's strike at tick 3: environment point (200, 100)
    steps(2);
    click($('[data-testid="pause"]')); // tick 5
    const big = $('[data-testid="highlight-big"]') as HTMLInputElement;
    big.checked = true;
    change(big); // while paused: the paused tick, 5
    document.body.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, key: "ArrowUp", code: "ArrowUp" }));
    const r = rec.record();
    expect(r.inputs).toEqual([
      { tick: 0, type: "click", target: '[data-testid="add-grass"]', x: 0.25, y: 0.25, running: false },
      { tick: 0, type: "change", target: '[data-testid="rain"]', value: "2", running: false },
      { tick: 0, type: "click", target: '[data-testid="play"] > span:nth-child(2)', running: false },
      { tick: 3, type: "click", target: "field", x: 200, y: 100, running: true },
      { tick: 5, type: "click", target: '[data-testid="pause"]', running: true },
      { tick: 5, type: "change", target: '[data-testid="highlight-big"]', value: true, running: false },
      { tick: 5, type: "keydown", target: "body", value: { key: "ArrowUp", code: "ArrowUp" }, running: false },
    ]);
    expect(r).toMatchObject({ format: "er-record/1", model: "hawk-controllable", seed: 7, build: "er/test", episode: 0, ticks: 5, hashEvery: 10, hashes: [], running: false, speed: 50 });
    expect(r.start).toEqual({ via: "load", rng: { model: 7, input: (7 ^ 0x9e3779b9) | 0 }, settings: { "highlight-none": true, "highlight-big": false, rain: "1" } });
    expect(typeof r.startHash).toBe("number");
    // Plain data, a copy.
    expect(JSON.parse(JSON.stringify(r))).toEqual(r);
    r.inputs.pop();
    expect(rec.record().inputs).toHaveLength(7);
  });

  it("a press made while paused carries the paused tick, however long the pause", () => {
    click($('[data-testid="play"]'));
    steps(17);
    click($('[data-testid="pause"]'));
    click($('[data-testid="add-grass"]'));
    click($('[data-testid="add-grass"]'));
    expect(rec.record().inputs.map((i) => [i.tick, i.target, i.running])).toEqual([
      [0, '[data-testid="play"]', false],
      [17, '[data-testid="pause"]', true],
      [17, '[data-testid="add-grass"]', false],
      [17, '[data-testid="add-grass"]', false],
    ]);
  });

  it("a reset starts a new record at tick 0: via reset, the rng and settings at the Reset press's opening, no Reset input; startHash after the press", () => {
    click($('[data-testid="play"]'));
    steps(12);
    click($('[data-testid="add-grass"]'));
    const before = gen.state();
    const settingsBefore = run.hook.modelState().settings;
    click($('[data-testid="reset"]'));
    expect(draws).toBe(1);
    expect(gen.state()).not.toEqual(before); // the reset drew
    const hashAfterPress = rec.hash();
    const r = rec.record();
    expect(r.episode).toBe(1);
    expect(r.ticks).toBe(0);
    expect(r.inputs).toEqual([]);
    expect(r.hashes).toEqual([]);
    expect(r.start).toEqual({ via: "reset", rng: before, settings: settingsBefore });
    expect(settingsBefore["highlight-big"]).toBe(false); // read before the Reset's handler set the radio
    // startHash: once the press is over, so it counts the organism the models add after the reset event.
    expect(r.startHash).toBe(hashAfterPress);
    expect(r.startHash).toBe(ErRecord.hashState(env, gen.state()));
    // A later change to the field does not move it.
    env.agents.push(agent("rabbits", 0, 0));
    expect(rec.record().startHash).toBe(hashAfterPress);
    // The episode goes on from tick 0.
    click($('[data-testid="play"]'));
    steps(2);
    click(canvas(), { clientX: 10, clientY: 20 });
    expect(rec.record().inputs).toEqual([
      { tick: 0, type: "click", target: '[data-testid="play"]', running: false },
      { tick: 2, type: "click", target: "field", x: 0, y: 0, running: true },
    ]);
  });

  // ---- plan 027, unit AR3 -----------------------------------------------------------------------------------------

  // The info tool's popup as the library builds it (ui/info-view): a div.bubble appended to #environment whose
  // picture is a canvas of its own.
  function openPopup(): { popup: { view: HTMLElement; _showing: boolean; hide(): void; hidden: number }; picture: HTMLElement } {
    const view = document.createElement("div");
    view.className = "bubble right top";
    view.innerHTML = '<div class="title-bar"><span class="title">Plant</span><span class="close">x</span></div><div class="content"><div class="agent"><canvas></canvas></div><div class="details"></div></div>';
    $("#environment").appendChild(view);
    const popup = { view, _showing: true, hidden: 0, hide() { this.hidden += 1; this._showing = false; view.classList.add("hidden"); } };
    (env as unknown as { infoPopup: unknown }).infoPopup = popup;
    return { popup, picture: view.querySelector("canvas") as HTMLElement };
  }

  it("plan 027: a press on the info popup's picture (a canvas inside #environment) is not a field press", () => {
    const { picture } = openPopup();
    picture.getBoundingClientRect = () => ({ x: 200, y: 100, left: 200, top: 100, width: 125, height: 160, right: 325, bottom: 260, toJSON() {} }) as DOMRect;
    click(picture, { clientX: 225, clientY: 180 });
    click(canvas(), { clientX: 10, clientY: 20 });
    const inputs = rec.record().inputs;
    // The popup's picture: a selector that finds it again and the offset inside it, not "field" at a field point.
    expect(inputs[0]!.target).not.toBe("field");
    expect(document.querySelector(inputs[0]!.target)).toBe(picture);
    expect(inputs[0]).toMatchObject({ type: "click", x: 0.2, y: 0.5 });
    // The field's own canvas is still the field.
    expect(inputs[1]).toMatchObject({ type: "click", target: "field", x: 0, y: 0 });
  });

  it("plan 027 (D7): closeInfoPopup hides the popup, takes it out of the page, forgets it on the environment and in the library's list", () => {
    const { popup } = openPopup();
    const other = { view: document.createElement("div") };
    const InfoView = { _instances: [other, popup] as unknown[] };
    expect(document.querySelectorAll("#environment > .bubble").length).toBe(1);
    expect(ErRecord.closeInfoPopup(env, InfoView)).toBe(true);
    expect(popup.hidden).toBe(1);
    expect(popup._showing).toBe(false);
    expect(document.querySelectorAll("#environment .bubble").length).toBe(0);
    expect("infoPopup" in env).toBe(false);
    expect(InfoView._instances).toEqual([other]);
    // Nothing open: nothing to do, and no error without the library's class.
    expect(ErRecord.closeInfoPopup(env, null)).toBe(false);
    expect(ErRecord.closeInfoPopup(null, null)).toBe(false);
  });

  it("plan 027 (D7): watchReset closes the popup at every environment-reset, so the next press on the field reaches the field", () => {
    const win = window as unknown as { model?: unknown; __erResetWatched?: boolean };
    win.model = { env };
    delete win.__erResetWatched;
    expect(ErRecord.watchReset(window)).toBe(true);
    expect(ErRecord.watchReset(window)).toBe(false); // once per page
    openPopup();
    click($('[data-testid="reset"]'));
    expect(document.querySelectorAll("#environment .bubble").length).toBe(0);
    expect("infoPopup" in env).toBe(false);
    // The #environment of the episode after the Reset has the children a fresh page has.
    expect(Array.from($("#environment").children).map((c) => c.tagName + "." + c.className)).toEqual(["CANVAS.", "DIV.toolbar"]);
    delete win.model;
  });

  it("plan 027 (owner, 2026-12-10): closeMessageBoxes removes every open message box and does not press its Ok", () => {
    let oks = 0;
    const box = document.createElement("div");
    box.className = "message-box";
    const ok = document.createElement("div");
    ok.className = "button";
    ok.addEventListener("click", () => oks++);
    box.appendChild(ok);
    $("#environment").appendChild(box);
    const open = document.querySelectorAll(".message-box").length;
    expect(open).toBeGreaterThanOrEqual(1);
    expect(ErRecord.closeMessageBoxes(document)).toBe(open);
    expect(document.querySelectorAll(".message-box").length).toBe(0);
    expect(oks).toBe(0);
    expect(ErRecord.closeMessageBoxes(document)).toBe(0);
    expect(ErRecord.closeMessageBoxes(null)).toBe(0);
  });

  it("plan 027 (owner, 2026-12-10): watchReset removes an open message box at every environment-reset", () => {
    const win = window as unknown as { model?: unknown; __erResetWatched?: boolean };
    win.model = { env };
    delete win.__erResetWatched;
    ErRecord.watchReset(window);
    const box = document.createElement("div");
    box.className = "message-box";
    $("#environment").appendChild(box);
    click($('[data-testid="reset"]'));
    expect(document.querySelectorAll(".message-box").length).toBe(0);
    delete win.model;
  });

  it("plan 027: the library's cached Gaussian draw at the Reset press's opening is `start.gaussian`; none cached, no key", () => {
    const cache = { have: true, next: 0.25 };
    rec.detach();
    rec = ErRecord.create({
      window,
      model: "hawk-controllable",
      acceptSynthetic: true,
      getEnv: () => env,
      getTick: () => run.hook.current().tick,
      rngState: () => gen.state(),
      settings: () => run.hook.modelState().settings,
      seed: () => 7,
      build: () => "er/test",
      gaussian: () => cache,
    });
    rec.attach();
    run.setRecorder(rec);
    steps(2);
    // The Reset's own handler uses the cached number up: the record keeps what the press FOUND.
    $('[data-testid="reset"]').addEventListener("click", () => { cache.have = false; }, { once: true });
    click($('[data-testid="reset"]'));
    expect(rec.record().start).toMatchObject({ via: "reset", gaussian: 0.25 });
    // The next Reset finds none cached.
    click($('[data-testid="reset"]'));
    expect("gaussian" in rec.record().start!).toBe(false);
    // The page's reader: the library's two properties.
    expect(ErRecord.gaussianOf({ ExtMath: { _haveNextNextGaussian: true, _nextNextGaussian: -1.5 } })).toEqual({ have: true, next: -1.5 });
    expect(ErRecord.gaussianOf({ ExtMath: {} })).toEqual({ have: false, next: undefined });
    expect(ErRecord.gaussianOf({})).toBeNull();
  });

  it("a reset from no press takes the rng and settings at the reset event; its startHash on the next step at the latest", () => {
    steps(3);
    const st = gen.state();
    document.dispatchEvent(new CustomEvent("environment-reset"));
    env.agents.push(agent("grass", 1, 1));
    const expected = ErRecord.hashState(env, gen.state());
    steps(1);
    const r = rec.record();
    expect(r.start!.via).toBe("reset");
    expect(r.start!.rng).toEqual(st);
    expect(r.startHash).toBe(expected);
    expect(r.ticks).toBe(1);
  });

  it("K7: moves over the field only where they act; two moves in one tick keep the last; a press between two moves keeps both", () => {
    // No mousemove handler in the current state: not recorded.
    click($('[data-testid="play"]'));
    mouse("mousemove", canvas(), { clientX: 20, clientY: 30 });
    expect(rec.record().inputs).toHaveLength(1);
    env.currentState = "hawk-follow-mouse";
    steps(4);
    mouse("mousemove", canvas(), { clientX: 20, clientY: 30 });
    mouse("mousemove", canvas(), { clientX: 30, clientY: 40 }); // same tick: replaces
    // Off the field: never.
    mouse("mousemove", $('[data-testid="rain"]'), { clientX: 30, clientY: 40 });
    steps(1);
    mouse("mousemove", canvas(), { clientX: 50, clientY: 60 }); // tick 5
    click(canvas(), { clientX: 50, clientY: 60 });
    mouse("mousemove", canvas(), { clientX: 52, clientY: 62 }); // same tick, after a press: kept
    mouse("mousemove", canvas(), { clientX: 54, clientY: 64 }); // replaces the one before
    expect(rec.record().inputs.slice(1)).toEqual([
      { tick: 4, type: "mousemove", target: "field", x: 40, y: 40, running: true },
      { tick: 5, type: "mousemove", target: "field", x: 80, y: 80, running: true },
      { tick: 5, type: "click", target: "field", x: 80, y: 80, running: true },
      { tick: 5, type: "mousemove", target: "field", x: 88, y: 88, running: true },
    ]);
    // Paused (plan 025 RP4 correction): the hawk's move still moves the hawk (hawk-controllable.coffee's
    // 'hawk-follow-mouse' mousemove has no running check), so it is recorded; the carry tool's move acts only while it
    // holds an organism. Moves in one paused tick keep the last.
    click($('[data-testid="pause"]'));
    mouse("mousemove", canvas(), { clientX: 60, clientY: 60 });
    env.currentState = "carry-tool";
    mouse("mousemove", canvas(), { clientX: 65, clientY: 65 }); // nothing carried: not recorded
    env.carriedAgent = env.agents[0]!;
    mouse("mousemove", canvas(), { clientX: 70, clientY: 70 }); // replaces the hawk's paused move (same tick)
    const tail = rec.record().inputs.slice(-2);
    expect(tail).toEqual([
      { tick: 5, type: "click", target: '[data-testid="pause"]', running: true },
      { tick: 5, type: "mousemove", target: "field", x: 120, y: 100, running: false },
    ]);
    env.currentState = "hawk-follow-mouse";
    env.carriedAgent = null;
    click($('[data-testid="play"]'));
    mouse("mousemove", canvas(), { clientX: 30, clientY: 30 });
    expect(rec.record().inputs.slice(-1)).toEqual([{ tick: 5, type: "mousemove", target: "field", x: 40, y: 20, running: true }]);
  });

  it("hashes: a uint32 after every 10th tick, the documented FNV-1a over the agents and the two generators", () => {
    const seen: Record<number, number> = {};
    run.onStep((t) => {
      if (t % 10 === 0) seen[t] = ErRecord.hashState(env, gen.state());
    });
    click($('[data-testid="play"]'));
    steps(9);
    expect(rec.record().hashes).toEqual([]);
    steps(16);
    const r = rec.record();
    expect(ErRecord.HASH_EVERY).toBe(10);
    expect(r.hashes).toEqual([seen[10], seen[20]]);
    for (const h of r.hashes) expect(Number.isInteger(h) && h >= 0 && h <= 0xffffffff).toBe(true);
    expect(seen[10]).not.toBe(seen[20]);
    expect(rec.hash()).toBe(ErRecord.hashState(env, gen.state()));
    // The definition, written out independently: FNV-1a over UTF-16 code units of the canonical text.
    const fnv = (s: string): number => {
      let h = 2166136261 | 0;
      for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
      return h >>> 0;
    };
    const small = { agents: [agent("rabbits", 1.5, 2, { size: 2, color: "white", ok: true, gone: null, nan: NaN, o: {}, f: () => 1 })] };
    expect(ErRecord.hashState(small, { model: 3, input: -4 })).toBe(fnv('rabbits|1.5|2|color=s:white|gone=null|ok=b:true|size=n:2\n#3,-4'));
    // Plan 025, RP4: the season, the date and the cells' primitive properties (a cell with none adds nothing).
    const withCells = { ...small, season: "winter", date: 12, cells: [[{ food: 100, "num agents": -1, o: {} }, { "num agents": 0, x: null }], [{ water: 8.5 }]] };
    expect(ErRecord.hashState(withCells, { model: 3, input: -4 })).toBe(
      fnv('rabbits|1.5|2|color=s:white|gone=null|ok=b:true|size=n:2\n%season=winter%date=12~cells\n0,0|food=n:100|num agents=n:-1\n1,0|water=n:8.5\n#3,-4'),
    );
  });

  it("the speed slider is never an input: its widget, its drag's moves and its release; its value is `speed`", () => {
    env.currentState = "hawk-follow-mouse";
    click($('[data-testid="play"]'));
    mouse("mousedown", $(".pp-slider-button"));
    mouse("mousemove", canvas(), { clientX: 30, clientY: 30 }); // the drag, over the field
    ($("#speed-slider") as HTMLInputElement).value = "80";
    mouse("mouseup", canvas()); // the drag's release, wherever it lands
    change($("#speed-slider") as HTMLInputElement);
    click($(".pp-slider-scale"));
    mouse("mouseup", canvas(), { clientX: 10, clientY: 20 }); // a release after the drag is an input again
    const r = rec.record();
    expect(r.inputs.map((i) => i.type + " " + i.target)).toEqual(['click [data-testid="play"]', "mouseup field"]);
    expect(r.speed).toBe(80);
  });

  it("outside the frame only controls and keys are recorded", () => {
    click($("#outside-text"));
    click($("#outside-button"));
    $("#outside-text").dispatchEvent(new KeyboardEvent("keyup", { bubbles: true, key: "a", code: "KeyA" }));
    expect(rec.record().inputs.map((i) => i.type + " " + i.target)).toEqual(['click [id="outside-button"]', 'keyup [id="outside-text"]']);
  });

  it("every non-field target selector finds the same element again", () => {
    const els = [
      $('[data-testid="add-grass"]'),
      $('[data-testid="play"] .er-label'),
      $('[data-testid="play"] .play'),
      $(".message-box .button"),
      $(".message-box"),
      $('[data-testid="rain"]'),
      $(".plain"),
      document.querySelectorAll('[data-testid="dup"]')[1] as HTMLElement,
      $("#outside-button"),
      $(".controls"),
    ];
    for (const el of els) click(el);
    const targets = rec.record().inputs.map((i) => i.target);
    expect(targets).toHaveLength(els.length);
    targets.forEach((t, i) => expect(document.querySelector(t), t).toBe(els[i]));
    expect(targets[3]).toBe('[id="environment"] > div:nth-child(3) > div:nth-child(1)');
    expect(targets[6]).toBe("body > div:nth-child(1) > div:nth-child(2) > div:nth-child(4) > p:nth-child(1) > b:nth-child(1)");
    // And on a fresh copy of the page (a new load), the same selector finds the same place.
    const html = document.body.innerHTML;
    document.body.innerHTML = html;
    expect(document.querySelector(targets[3]!)!.textContent).toBe("Ok");
  });
});

describe("shell/record.js: install (plan 025, RP1)", () => {
  it("puts record() and hash() on window.hazbotRun; tick order is step -> tick -> hash; the load's start once the environment exists", () => {
    teardown();
    document.body.innerHTML = PAGE;
    function Environment(this: unknown) {}
    Environment.prototype.step = function (this: { agents: FakeAgent[] }) {
      for (const a of this.agents) a.loc = { x: a.loc.x + 1, y: a.loc.y };
    };
    const e = Object.assign(new (Environment as unknown as new () => { step(): void; agents: FakeAgent[]; _isRunning: boolean })(), {
      agents: [agent("rabbits", 0, 0)],
      _isRunning: true,
    });
    const page = {
      ErShell: { ok: true, model: "hawk-controllable" },
      require: () => Environment,
      document,
      addEventListener: window.addEventListener.bind(window),
      removeEventListener: window.removeEventListener.bind(window),
      setTimeout: window.setTimeout.bind(window),
      clearTimeout: window.clearTimeout.bind(window),
      model: { env: e },
      hazbotRandom: { seed: 7, state: () => ({ model: 1, input: 2 }) },
      ErLog: { BUILD: "er/x" },
      hazbotRun: undefined as Run["hook"] | undefined,
      ErRun: { run: null as Run | null },
    };
    page.ErRun.run = ErRun.install(page);
    const installed = ErRecord.install(page, { acceptSynthetic: true })!;
    expect(installed).not.toBeNull();
    try {
      for (let i = 0; i < 10; i++) e.step();
      const r = page.hazbotRun!.record()!;
      expect(r.ticks).toBe(10);
      expect(r.hashes).toEqual([ErRecord.hashState(e, { model: 1, input: 2 })]);
      expect(r.start).toEqual({ via: "load", rng: { model: 1, input: 2 }, settings: { "highlight-none": true, "highlight-big": false, rain: "1" } });
      expect(r.startHash).toBe(ErRecord.hashState({ agents: [agent("rabbits", 0, 0)] }, { model: 1, input: 2 }));
      expect(r.build).toBe("er/x");
      expect(page.hazbotRun!.hash()).toBe(ErRecord.hashState(e, { model: 1, input: 2 }));
      expect(ErRecord.install({ ...page, ErRun: undefined })).toBeNull();
    } finally {
      installed.detach();
      document.dispatchEvent(new CustomEvent("environment-reset")); // leaves run.js's listener harmless
      setup();
    }
  });
});
