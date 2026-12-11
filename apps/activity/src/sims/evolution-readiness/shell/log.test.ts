// @vitest-environment jsdom
// Plan 022 (K8), unit ER2: the shell's event log (shell/log.js), with synthetic DOM events standing
// for the library's (dispatched on `document`, as vendor.js's `Events.dispatchEvent` does) and for
// the student's presses (`acceptSynthetic`: an untrusted event that is not inside another stands for
// a trusted press; in the browser only trusted events are presses).
//
// The plan's three: environment-start gives one ModelStarted; a stop not preceded by a press of
// play/pause gives ModelStopped {by: "model"}; 100 environment-step and 100 agent-added with no press
// give 0 posts. Also: a press of Pause gives {by: "student"}; the add, remove, tool, carry, control and
// message events; every name posted is in contracts' ER_EVENTS; `build` names the lock's pin and the
// patch count.
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { ER_EVENTS } from "@hazbot/contracts";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = join(HERE, "..", "..", "..", "..", "..", "..");

interface Logger {
  attach(): void;
  detach(): void;
  loaded(): void;
}
interface ErLogApi {
  readonly BUILD: string;
  readonly PIN: string;
  readonly PATCH_COUNT: number;
  create(options: Record<string, unknown>): Logger;
}

// log.js is a classic browser script that sets window.ErLog; run it against jsdom's window (no ErShell, so it
// installs nothing by itself).
new Function("window", readFileSync(join(HERE, "log.js"), "utf8"))(window);
const ErLog = (window as unknown as { ErLog: ErLogApi }).ErLog;

type Post = { action: string; data: Record<string, unknown> };

// A stand-in for the library's Environment: the members log.js reads.
interface FakeEnv {
  currentState: string;
  carriedAgent: FakeAgent | null;
  _agentOrigin?: { x: number; y: number };
  getAgentAt(x: number, y: number): FakeAgent | null;
}
interface FakeAgent {
  species: { speciesName: string };
  loc: { x: number; y: number };
  getLocation(): { x: number; y: number };
  getAllProperties(): Record<string, unknown>;
}
const agent = (speciesName: string, x = 10, y = 20, props: Record<string, unknown> = {}): FakeAgent => ({
  species: { speciesName },
  loc: { x, y },
  getLocation() {
    return this.loc;
  },
  getAllProperties: () => props,
});

const fire = (type: string, detail: unknown = {}): void => {
  document.dispatchEvent(new CustomEvent(type, { detail }));
};

let posts: Post[];
let env: FakeEnv;
// Plan 025 (K10), unit RP1: the tick the logger reads (getTick), as run.js's hook would give it.
let tick: number;
let logger: Logger;

// The page: a toolbar as ui/toolbar builds it (play, pause, an add button with a picture, a remove button, the
// info and carry tools, reset), the field's canvas, and two page controls as markup.js writes them.
const PAGE = `
<div id="environment">
  <canvas id="field"></canvas>
  <div class="toolbar">
    <div class="button" data-testid="play"><div class="play"></div></div>
    <div class="button" data-testid="pause" style="display: none"><div class="pause"></div></div>
    <div class="button" id="add-grass"><img src="images/agents/grass/tallgrass.png"></div>
    <div class="button modal" id="add-rabbit"><img src="images/agents/rabbits/rabbit2.png"></div>
    <div class="button no-button" id="remove-rabbit"><img src="images/agents/rabbits/rabbit2.png"><div class="no-sign"></div></div>
    <div class="button modal" id="info"><div class="info-tool"></div></div>
    <div class="button modal" id="carry"><div class="carry-tool"></div></div>
    <div class="button" data-testid="reset"><div class="reset"></div></div>
  </div>
</div>
<button id="build-button" data-testid="build-button">Build Dam</button>
<input id="highlight-big" data-testid="highlight-big" type="radio" name="highlight">
<input id="highlight-small" data-testid="highlight-small" type="radio" name="highlight">
<input id="speed-slider" type="hidden" value="50">`;

const $ = (sel: string): HTMLElement => document.querySelector(sel)!;
const click = (el: Element, init: MouseEventInit = {}): void => {
  el.dispatchEvent(new MouseEvent("click", { bubbles: true, ...init }));
};

beforeEach(() => {
  document.body.innerHTML = PAGE;
  posts = [];
  tick = 0;
  env = { currentState: "None", carriedAgent: null, getAgentAt: () => null };
  logger = ErLog.create({
    window,
    model: "hawk-rabbit-evolution",
    seed: "7",
    acceptSynthetic: true,
    getTick: () => tick,
    getEnv: () => env,
    post: (action: string, data: Record<string, unknown>) => posts.push({ action, data }),
  });
  logger.attach();
  // The library's own handlers, as vendor.js attaches them (ui/toolbar, ui/add-organism-button, the canvas).
  $('[data-testid="play"]').addEventListener("click", () => fire("environment-start"));
  $('[data-testid="pause"]').addEventListener("click", () => fire("environment-stop"));
  $('[data-testid="reset"]').addEventListener("click", () => {
    env.currentState = "None";
    fire("environment-stop");
    fire("environment-reset");
  });
  $("#add-grass").addEventListener("click", () => {
    for (let i = 0; i < 3; i++) fire("agent-added", { agent: agent("fast plants") });
  });
  $("#add-rabbit").addEventListener("click", () => {
    $("#add-rabbit").classList.add("modal-active");
    env.currentState = "Add Agents";
  });
  $("#remove-rabbit").addEventListener("click", () => fire("user-removed-agents", { species: { speciesName: "rabbits" } }));
  $("#info").addEventListener("click", () => (env.currentState = "info-tool"));
  $("#carry").addEventListener("click", () => (env.currentState = "carry-tool"));
  for (const type of ["click", "mousedown", "mouseup"]) {
    $("#field").addEventListener(type, (e) => {
      const evt = e as MouseEvent & { envX: number; envY: number };
      evt.envX = evt.clientX;
      evt.envY = evt.clientY;
      if (type === "click" && env.currentState === "Add Agents") fire("agent-added", { agent: agent("rabbits", evt.envX, evt.envY) });
      if (type === "mousedown" && env.currentState === "carry-tool") {
        const a = env.getAgentAt(evt.envX, evt.envY);
        if (a) {
          env.carriedAgent = a;
          env._agentOrigin = { ...a.loc };
        }
      }
      if (type === "mousemove" || type === "mouseup") {
        if (env.carriedAgent) {
          env.carriedAgent.loc = { x: evt.envX, y: evt.envY };
          fire("agent-added", { agent: env.carriedAgent });
          env.carriedAgent = null;
        }
      }
    });
  }
});

afterEach(() => {
  logger.detach();
  document.body.innerHTML = "";
});

const names = (): string[] => posts.map((p) => p.action);

describe("the plan's three (plan 022, ER2 Done when)", () => {
  it("environment-start gives one ModelStarted", () => {
    fire("environment-start");
    expect(posts).toEqual([{ action: "ModelStarted", data: { tick: 0, phase: "setup" } }]);
  });

  it("a stop not preceded by a press of play or pause gives ModelStopped {by: \"model\"}", () => {
    fire("environment-start");
    fire("environment-stop");
    expect(posts).toEqual([
      { action: "ModelStarted", data: { tick: 0, phase: "setup" } },
      { action: "ModelStopped", data: { by: "model", tick: 0, phase: "running" } },
    ]);
  });

  it("100 environment-step and 100 agent-added events with no press give 0 log posts", () => {
    for (let i = 0; i < 100; i++) {
      fire("environment-step");
      fire("agent-added", { agent: agent("rabbits") });
    }
    expect(posts).toEqual([]);
  });
});

describe("presses", () => {
  it("pressing Play then Pause: ModelStarted, then ModelStopped {by: \"student\"}", () => {
    click($('[data-testid="play"]'));
    click($('[data-testid="pause"]'));
    expect(posts).toEqual([
      { action: "ModelStarted", data: { tick: 0, phase: "setup" } },
      { action: "ModelStopped", data: { by: "student", tick: 0, phase: "running" } },
    ]);
  });

  it("a stop while not running is not logged; Reset while running stops (by the student) and resets", () => {
    fire("environment-stop");
    expect(posts).toEqual([]);
    click($('[data-testid="play"]'));
    click($('[data-testid="reset"]'));
    expect(names()).toEqual(["ModelStarted", "ModelStopped", "ModelReset"]);
    expect(posts[1]!.data).toEqual({ by: "student", tick: 0, phase: "running" });
    // The Reset press stopped the model first, so the phase just before the reset is "paused".
    expect(posts[2]!.data).toEqual({ tick: 0, phase: "paused" });
  });

  it("a scatter add button: one OrganismsAdded with the species, the count and the button", () => {
    click($("#add-grass"));
    expect(posts).toEqual([{ action: "OrganismsAdded", data: { species: "fast plants", count: 3, button: "add-1", tick: 0, phase: "setup" } }]);
  });

  it("a modal add button, then a click on the field: OrganismsAdded for that click, naming the button", () => {
    click($("#add-rabbit"));
    expect(posts).toEqual([]);
    click($("#field"), { clientX: 30, clientY: 40 });
    expect(posts).toEqual([{ action: "OrganismsAdded", data: { species: "rabbits", count: 1, button: "add-2", tick: 0, phase: "setup" } }]);
  });

  it("a script's click inside a press belongs to the press; a script's click outside one is no press", () => {
    // Inside: the add button's handler clicks Play (as a model clicks a radio on reset): one press.
    $("#add-grass").addEventListener("click", () => click($('[data-testid="play"]')));
    click($("#add-grass"));
    expect(names()).toEqual(["ModelStarted", "OrganismsAdded"]);
    // Outside, without acceptSynthetic: an untrusted click is no press. Its stop is the model's; the add button's
    // organisms are not logged (no press), and the start its handler's click causes is logged as any start is.
    logger.detach();
    posts = [];
    const strict = ErLog.create({ window, getEnv: () => env, post: (action: string, data: Record<string, unknown>) => posts.push({ action, data }) });
    strict.attach();
    try {
      fire("environment-start");
      click($('[data-testid="pause"]'));
      click($("#add-grass"));
      expect(posts).toEqual([
        { action: "ModelStarted", data: { tick: 0, phase: "setup" } },
        { action: "ModelStopped", data: { by: "model", tick: 0, phase: "running" } },
        { action: "ModelStarted", data: { tick: 0, phase: "paused" } },
      ]);
    } finally {
      strict.detach();
    }
  });

  it("a remove button: OrganismsRemoved with the species", () => {
    click($("#remove-rabbit"));
    expect(posts).toEqual([{ action: "OrganismsRemoved", data: { species: "rabbits", tick: 0, phase: "setup" } }]);
  });

  it("the tools: ToolSelected info, then carry, then none on Reset; the same tool again logs nothing", () => {
    click($("#info"));
    click($("#info"));
    click($("#carry"));
    click($('[data-testid="reset"]'));
    expect(posts.filter((p) => p.action === "ToolSelected")).toEqual([
      { action: "ToolSelected", data: { tool: "info", tick: 0, phase: "setup" } },
      { action: "ToolSelected", data: { tool: "carry", tick: 0, phase: "setup" } },
      { action: "ToolSelected", data: { tool: "none", tick: 0, phase: "setup" } },
    ]);
  });

  it("the info tool on an organism: AgentInspected with its species and plain properties; on empty ground no AgentInspected (FieldPressed, plan 025)", () => {
    const a = agent("rabbits", 30, 40, { color: "white", size: 2, "is immortal": false, prey: { x: 1 }, age: NaN });
    env.getAgentAt = (x, y) => (x === 30 && y === 40 ? a : null);
    click($("#info"));
    posts = [];
    click($("#field"), { clientX: 5, clientY: 5 });
    // Plan 025 (K10): a press on the field that posted nothing else is a FieldPressed.
    expect(posts).toEqual([{ action: "FieldPressed", data: { x: 5, y: 5, tick: 0, phase: "setup" } }]);
    posts = [];
    click($("#field"), { clientX: 30, clientY: 40 });
    expect(posts).toEqual([{ action: "AgentInspected", data: { species: "rabbits", properties: { color: "white", size: 2, "is immortal": false, age: null }, tick: 0, phase: "setup" } }]);
  });

  it("plan 030 ER2: on three-sunlight (only) AgentInspected also carries `at`, the organism's own location, rounded like AgentCarried's points", () => {
    logger.detach();
    const three = ErLog.create({ window, model: "three-sunlight", seed: "7", acceptSynthetic: true, getTick: () => tick, getEnv: () => env, post: (action: string, data: Record<string, unknown>) => posts.push({ action, data }) });
    three.attach();
    try {
      const a = agent("varied plants", 30.4, 39.6, { size: 4, "root size": 5, age: 70, health: 0.95 });
      env.getAgentAt = (x, y) => (x === 30 && y === 40 ? a : null);
      click($("#info"));
      posts = [];
      click($("#field"), { clientX: 30, clientY: 40 });
      expect(posts).toEqual([{ action: "AgentInspected", data: { species: "varied plants", properties: { size: 4, "root size": 5, age: 70, health: 0.95 }, at: { x: 30, y: 40 }, tick: 0, phase: "setup" } }]);
    } finally {
      three.detach();
      logger.attach();
    }
  });

  it("the carry tool: AgentCarried from where it was picked up to where it was dropped; the drop adds no organisms", () => {
    const a = agent("varied plants", 30, 40);
    env.getAgentAt = (x, y) => (x === 30 && y === 40 ? a : null);
    click($("#carry"));
    posts = [];
    $("#field").dispatchEvent(new MouseEvent("mousedown", { bubbles: true, clientX: 30, clientY: 40 }));
    $("#field").dispatchEvent(new MouseEvent("mouseup", { bubbles: true, clientX: 200.4, clientY: 99.6 }));
    expect(posts).toEqual([{ action: "AgentCarried", data: { species: "varied plants", from: { x: 30, y: 40 }, to: { x: 200, y: 100 }, tick: 0, phase: "setup" } }]);
  });

  it("a page button: exactly one ControlChanged with its data-testid and label, before what it causes", () => {
    $("#build-button").addEventListener("click", () => fire("environment-start"));
    click($("#build-button"));
    expect(posts).toEqual([
      { action: "ControlChanged", data: { id: "build-button", value: "Build Dam", tick: 0, phase: "setup" } },
      { action: "ModelStarted", data: { tick: 0, phase: "setup" } },
    ]);
  });

  it("a radio pressed: ControlChanged when it becomes checked", () => {
    click($("#highlight-big"));
    expect(($("#highlight-big") as HTMLInputElement).checked).toBe(true);
    expect(posts).toEqual([{ action: "ControlChanged", data: { id: "highlight-big", value: true, tick: 0, phase: "setup" } }]);
  });

  it("a radio a model clicks inside the student's Reset (as the dam models do) is not the student's; nor a change with no press on it", () => {
    $('[data-testid="reset"]').addEventListener("click", () => ($("#highlight-small") as HTMLInputElement).click());
    click($('[data-testid="reset"]'));
    expect(($("#highlight-small") as HTMLInputElement).checked).toBe(true);
    expect(names()).toEqual(["ModelReset"]);
    const big = $("#highlight-big") as HTMLInputElement;
    big.checked = true;
    big.dispatchEvent(new Event("change", { bubbles: true }));
    expect(names()).toEqual(["ModelReset"]);
  });

  it("the speed slider: ControlChanged with its number when a press changed it", () => {
    logger.loaded();
    posts = [];
    ($("#speed-slider") as HTMLInputElement).value = "80";
    $("#environment").dispatchEvent(new MouseEvent("mouseup", { bubbles: true }));
    expect(posts).toEqual([{ action: "ControlChanged", data: { id: "speed-slider", value: 80, tick: 0, phase: "setup" } }]);
  });
});

describe("messages, load, vocabulary", () => {
  it("a message box shown by the model: MessageShown with its words; its Ok pressed: MessageClosed", async () => {
    const box = document.createElement("div");
    box.className = "message-box";
    box.innerHTML = "All the snow is gone. Look at the graph.<br>How many white and brown rabbits are left in the field?";
    const ok = document.createElement("div");
    ok.className = "button";
    ok.textContent = "Ok";
    ok.addEventListener("click", () => box.remove());
    box.appendChild(ok);
    $("#environment").appendChild(box);
    await new Promise((r) => setTimeout(r, 0));
    click(ok);
    expect(posts).toEqual([
      { action: "MessageShown", data: { text: "All the snow is gone. Look at the graph.\nHow many white and brown rabbits are left in the field?", tick: 0, phase: "setup" } },
      { action: "MessageClosed", data: { tick: 0, phase: "setup" } },
    ]);
  });

  it("ModelLoaded once, with the model, the seed as a number and the build", () => {
    logger.loaded();
    logger.loaded();
    expect(posts).toEqual([{ action: "ModelLoaded", data: { model: "hawk-rabbit-evolution", seed: 7, build: ErLog.BUILD, tick: 0, phase: "setup" } }]);
  });

  it("build names the lock's pin (7) and the number of patches in patches/evolution-readiness/", () => {
    const lock = JSON.parse(readFileSync(join(REPO, "upstream.lock.json"), "utf8"));
    const pin: string = lock["evolution-readiness"].commit;
    const patches = readdirSync(join(REPO, "patches", "evolution-readiness")).filter((f) => f.endsWith(".patch"));
    expect(ErLog.PIN).toBe(pin.slice(0, 7));
    expect(ErLog.PATCH_COUNT).toBe(patches.length);
    expect(ErLog.BUILD).toMatch(new RegExp(`^er/${pin.slice(0, 7)}\\+${patches.length}\\+\\S+$`));
  });

  it("every name posted in this file's presses is in ER_EVENTS", () => {
    logger.loaded();
    click($('[data-testid="play"]'));
    click($("#add-grass"));
    click($("#remove-rabbit"));
    click($("#info"));
    click($("#build-button"));
    click($('[data-testid="reset"]'));
    expect(posts.length).toBeGreaterThan(5);
    for (const p of posts) expect(ER_EVENTS as readonly string[]).toContain(p.action);
  });
});

// Plan 025 (K10), unit RP1: `tick` and `phase` on every event; FieldPressed.
describe("tick and phase (plan 025, K10)", () => {
  it("all thirteen events carry the tick and the phase by the header's rules", async () => {
    // As run.js: its listener on `document` zeroes the tick on a reset before log.js's own listener there runs (here a
    // capture listener at the target, which runs first); log.js reads the tick before the reset on `window`.
    const zero = () => (tick = 0);
    document.addEventListener("environment-reset", zero, true);
    try {
      const a = agent("rabbits", 30, 40, { color: "white" });
      env.getAgentAt = (x, y) => (x === 30 && y === 40 ? a : null);
      logger.loaded();
      click($("#add-grass"));
      click($("#remove-rabbit"));
      click($("#build-button"));
      click($('[data-testid="play"]'));
      tick = 12;
      click($("#info"));
      click($("#field"), { clientX: 30, clientY: 40 });
      click($("#carry"));
      $("#field").dispatchEvent(new MouseEvent("mousedown", { bubbles: true, clientX: 30, clientY: 40 }));
      $("#field").dispatchEvent(new MouseEvent("mouseup", { bubbles: true, clientX: 60, clientY: 70 }));
      const box = document.createElement("div");
      box.className = "message-box";
      box.textContent = "Look";
      const ok = document.createElement("div");
      ok.className = "button";
      ok.addEventListener("click", () => box.remove());
      box.appendChild(ok);
      $("#environment").appendChild(box);
      await new Promise((r) => setTimeout(r, 0));
      click(ok);
      tick = 20;
      click($('[data-testid="pause"]'));
      click($("#field"), { clientX: 100.4, clientY: 50.6 });
      click($('[data-testid="reset"]'));
      fire("environment-start");
      tick = 5;
      fire("environment-stop");
      expect(posts).toEqual([
        { action: "ModelLoaded", data: { model: "hawk-rabbit-evolution", seed: 7, build: ErLog.BUILD, tick: 0, phase: "setup" } },
        { action: "OrganismsAdded", data: { species: "fast plants", count: 3, button: "add-1", tick: 0, phase: "setup" } },
        { action: "OrganismsRemoved", data: { species: "rabbits", tick: 0, phase: "setup" } },
        { action: "ControlChanged", data: { id: "build-button", value: "Build Dam", tick: 0, phase: "setup" } },
        { action: "ModelStarted", data: { tick: 0, phase: "setup" } },
        { action: "ToolSelected", data: { tool: "info", tick: 12, phase: "running" } },
        { action: "AgentInspected", data: { species: "rabbits", properties: { color: "white" }, tick: 12, phase: "running" } },
        { action: "ToolSelected", data: { tool: "carry", tick: 12, phase: "running" } },
        { action: "AgentCarried", data: { species: "rabbits", from: { x: 30, y: 40 }, to: { x: 60, y: 70 }, tick: 12, phase: "running" } },
        { action: "MessageShown", data: { text: "Look", tick: 12, phase: "running" } },
        { action: "MessageClosed", data: { tick: 12, phase: "running" } },
        { action: "ModelStopped", data: { by: "student", tick: 20, phase: "running" } },
        { action: "FieldPressed", data: { x: 100, y: 51, tick: 20, phase: "paused" } },
        { action: "ModelReset", data: { tick: 20, phase: "paused" } },
        { action: "ToolSelected", data: { tool: "none", tick: 0, phase: "setup" } },
        { action: "ModelStarted", data: { tick: 0, phase: "setup" } },
        { action: "ModelStopped", data: { by: "model", tick: 5, phase: "running" } },
      ]);
      expect(new Set(names())).toEqual(new Set(ER_EVENTS));
      expect(ER_EVENTS).toHaveLength(13);
      for (const p of posts) {
        expect(typeof p.data.tick, p.action).toBe("number");
        expect(["setup", "running", "paused"], p.action).toContain(p.data.phase);
      }
    } finally {
      document.removeEventListener("environment-reset", zero, true);
    }
  });

  it("FieldPressed: the hawk's strike (a click or a touchstart on the field that posts nothing else), rounded environment coordinates", () => {
    $("#field").addEventListener("touchstart", (e) => {
      Object.assign(e, { envX: 7.6, envY: 8.2 });
    });
    click($('[data-testid="play"]'));
    tick = 3;
    click($("#field"), { clientX: 12.5, clientY: 40.49 });
    $("#field").dispatchEvent(new Event("touchstart", { bubbles: true }));
    expect(posts.slice(1)).toEqual([
      { action: "FieldPressed", data: { x: 13, y: 40, tick: 3, phase: "running" } },
      { action: "FieldPressed", data: { x: 8, y: 8, tick: 3, phase: "running" } },
    ]);
  });

  it("no FieldPressed for a field press that posted another event, for a mousedown or mouseup, or off the field", () => {
    click($("#add-rabbit"));
    click($("#field"), { clientX: 30, clientY: 40 }); // adds a rabbit: OrganismsAdded only
    $("#field").dispatchEvent(new MouseEvent("mousedown", { bubbles: true, clientX: 1, clientY: 1 }));
    $("#field").dispatchEvent(new MouseEvent("mouseup", { bubbles: true, clientX: 1, clientY: 1 }));
    click($("#environment"));
    expect(names()).toEqual(["OrganismsAdded"]);
  });

  // Plan 025, unit RP3: the browser's click after a carry drop is the drag's end, not a FieldPressed; a later click on
  // empty ground with the carry tool still is one.
  it("no FieldPressed for the click that follows a carry drop; a later field click is one", () => {
    const a = agent("varied plants", 30, 40);
    env.getAgentAt = (x, y) => (x === 30 && y === 40 ? a : null);
    click($("#carry"));
    posts = [];
    $("#field").dispatchEvent(new MouseEvent("mousedown", { bubbles: true, clientX: 30, clientY: 40 }));
    $("#field").dispatchEvent(new MouseEvent("mouseup", { bubbles: true, clientX: 200, clientY: 100 }));
    click($("#field"), { clientX: 200, clientY: 100 });
    expect(names()).toEqual(["AgentCarried"]);
    $("#field").dispatchEvent(new MouseEvent("mousedown", { bubbles: true, clientX: 5, clientY: 5 }));
    $("#field").dispatchEvent(new MouseEvent("mouseup", { bubbles: true, clientX: 5, clientY: 5 }));
    click($("#field"), { clientX: 5, clientY: 5 });
    expect(posts.slice(1)).toEqual([{ action: "FieldPressed", data: { x: 5, y: 5, tick: 0, phase: "setup" } }]);
  });
});

// Plan 025 (BG3), unit RP8: a state reading on ModelStarted, ModelStopped and ModelReset; for a reset, the reading
// taken on entry to the library's Environment.prototype.reset (`beforeReset`, called by the wrapper `wrapReset`), i.e.
// before the field is cleared. Without `getState` (every case above) no event carries `state`.
describe("plan 025 BG3: a state reading at every start, stop and reset", () => {
  interface StatefulLogger extends Logger {
    beforeReset(): void;
  }
  type WrapReset = (win: unknown, logger: { beforeReset(): void }) => boolean;
  let field: number;
  let stateful: StatefulLogger;
  const reading = () => ({ model: "hawk-rabbit-evolution", date: tick, season: null, running: false, counts: { rabbits: { total: field, by: {} } }, settings: { "highlight-big": false } });

  beforeEach(() => {
    logger.detach();
    field = 4;
    stateful = ErLog.create({
      window,
      model: "hawk-rabbit-evolution",
      seed: "7",
      acceptSynthetic: true,
      getTick: () => tick,
      getEnv: () => env,
      getState: reading,
      post: (action: string, data: Record<string, unknown>) => posts.push({ action, data }),
    }) as StatefulLogger;
    stateful.attach();
    logger = stateful;
  });

  it("Play, Pause (student) and a model's stop each carry the state at that moment", () => {
    click($('[data-testid="play"]'));
    tick = 30;
    field = 9;
    click($('[data-testid="pause"]'));
    click($('[data-testid="play"]'));
    field = 2;
    fire("environment-stop");
    expect(posts.map((p) => [p.action, p.data.by ?? null, (p.data.state as any)?.counts.rabbits.total])).toEqual([
      ["ModelStarted", null, 4],
      ["ModelStopped", "student", 9],
      ["ModelStarted", null, 9],
      ["ModelStopped", "model", 2],
    ]);
    expect(posts[1]!.data).toEqual({ by: "student", tick: 30, phase: "running", state: { ...reading(), counts: { rabbits: { total: 9, by: {} } }, date: 30 } });
  });

  it("ModelReset carries the reading taken on entry to the library's reset, before the field is cleared", () => {
    // A stand-in for the library's Environment.prototype.reset: stop, clear the field, dispatch environment-reset.
    class Environment {
      reset(): string {
        fire("environment-stop");
        field = 0;
        fire("environment-reset");
        return "done";
      }
    }
    const win = { require: (name: string) => (name === "models/environment" ? { prototype: Environment.prototype } : null) };
    const wrapReset = (ErLog as unknown as { wrapReset: WrapReset }).wrapReset;
    expect(wrapReset(win, stateful)).toBe(true);
    // Once only.
    expect(wrapReset(win, stateful)).toBe(false);
    const envObj = new Environment();
    click($('[data-testid="play"]'));
    field = 7;
    expect(envObj.reset()).toBe("done");
    expect(posts.map((p) => [p.action, (p.data.state as any)?.counts.rabbits.total])).toEqual([
      ["ModelStarted", 4],
      ["ModelStopped", 7],
      ["ModelReset", 7],
    ]);
    // A reset that did not come through the method has no reading taken before it: no `state`.
    posts = [];
    fire("environment-reset");
    expect(posts).toEqual([{ action: "ModelReset", data: { tick: 0, phase: "setup" } }]);
  });
});

// Plan 028, unit SB (docs/completion/028-SB.md): the graph history. `graphHistory(read)` samples the charts once per
// whole second of model time; ModelStopped and ModelReset carry it as `graph` when the logger has `getGraph`. Without
// `getGraph` (every case above) no event carries `graph`.
describe("plan 028 SB: a graph history on every stop and reset", () => {
  interface History {
    reset(): void;
    sample(tick: number): void;
    read(): { format: string; charts: { id: string; kind: string; series: { name: string }[] }[]; samples: [number, unknown[][]][] } | null;
  }
  type Api = { graphHistory(read: () => unknown): History; secondOfTick(t: number): number; wrapReset: (win: unknown, logger: { beforeReset(): void }) => boolean };
  const api = ErLog as unknown as Api;
  let rabbits: number[];
  let bars: number[];
  const charts = () => ({
    format: "er-charts/1",
    charts: [
      { id: "graph", kind: "line", region: null, title: "Number of rabbits", xTitle: "Time (s)", yTitle: "Number of rabbits", categories: [], series: [{ name: "rabbits", label: "Rabbits", token: "--er-series-rabbits", values: [...rabbits], bars: null }] },
      { id: "chart", kind: "bars", region: null, title: "Number of Flowers", xTitle: "", yTitle: "", categories: ["1", "2"], series: [{ name: "flowers-by-leaf-size", label: "Flowers", token: null, values: [...bars], bars: null }] },
    ],
  });

  beforeEach(() => {
    rabbits = [];
    bars = [0, 0];
  });

  it("second of a tick: floor(t * 54.5 / 1000)", () => {
    expect([0, 1, 18, 19, 36, 37, 1835].map(api.secondOfTick)).toEqual([0, 0, 0, 1, 1, 2, 100]);
  });

  it("one sample per whole second: a line's latest value, a bar chart's rows", () => {
    const h = api.graphHistory(charts);
    expect(h.read()).toBeNull();
    for (let t = 1; t <= 40; t++) {
      rabbits.push(t);
      bars = [t, 2 * t];
      h.sample(t);
    }
    const r = h.read()!;
    expect(r.format).toBe("er-graph-history/1");
    expect(r.charts.map((c) => [c.id, c.kind, c.series.map((s) => s.name)])).toEqual([
      ["graph", "line", ["rabbits"]],
      ["chart", "bars", ["flowers-by-leaf-size"]],
    ]);
    // Second 0 at tick 1, second 1 at tick 19, second 2 at tick 37.
    expect(r.samples).toEqual([
      [0, [[1], [[1, 2]]]],
      [1, [[19], [[19, 38]]]],
      [2, [[37], [[37, 74]]]],
    ]);
    h.reset();
    expect(h.read()).toBeNull();
  });

  it("past 400 samples every other one is dropped, so the history stays small", () => {
    const h = api.graphHistory(charts);
    rabbits = [5];
    for (let t = 1; api.secondOfTick(t) <= 450; t++) h.sample(t);
    const r = h.read()!;
    expect(r.samples.length).toBeLessThanOrEqual(400);
    expect(r.samples[0]![0]).toBe(0);
    expect(r.samples.every(([s]) => s % 2 === 0)).toBe(true);
    expect(r.samples.at(-1)![0]).toBe(450);
  });

  it("a page with no chart, or a hook that throws, gives no history", () => {
    const none = api.graphHistory(() => ({ format: "er-charts/1", charts: [] }));
    none.sample(1);
    expect(none.read()).toBeNull();
    const throws = api.graphHistory(() => {
      throw new Error("no hook");
    });
    throws.sample(1);
    expect(throws.read()).toBeNull();
  });

  it("ModelStopped and ModelReset carry `graph`; ModelStarted does not", () => {
    logger.detach();
    const h = api.graphHistory(charts);
    const withGraph = ErLog.create({
      window,
      model: "hawk-rabbit-evolution",
      seed: "7",
      acceptSynthetic: true,
      getTick: () => tick,
      getEnv: () => env,
      getGraph: h.read,
      post: (action: string, data: Record<string, unknown>) => posts.push({ action, data }),
    }) as Logger & { beforeReset(): void };
    withGraph.attach();
    logger = withGraph;
    click($('[data-testid="play"]'));
    rabbits = [3];
    h.sample(1);
    tick = 1;
    click($('[data-testid="pause"]'));
    class Environment {
      reset(): void {
        fire("environment-stop");
        fire("environment-reset");
      }
    }
    api.wrapReset({ require: (n: string) => (n === "models/environment" ? { prototype: Environment.prototype } : null) }, withGraph);
    new Environment().reset();
    expect(posts.map((p) => [p.action, (p.data.graph as any)?.samples ?? null])).toEqual([
      ["ModelStarted", null],
      ["ModelStopped", [[0, [[3], [[0, 0]]]]]],
      ["ModelReset", [[0, [[3], [[0, 0]]]]]],
    ]);
  });
});
