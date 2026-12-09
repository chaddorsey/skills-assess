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
  env = { currentState: "None", carriedAgent: null, getAgentAt: () => null };
  logger = ErLog.create({
    window,
    model: "hawk-rabbit-evolution",
    seed: "7",
    acceptSynthetic: true,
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
    expect(posts).toEqual([{ action: "ModelStarted", data: {} }]);
  });

  it("a stop not preceded by a press of play or pause gives ModelStopped {by: \"model\"}", () => {
    fire("environment-start");
    fire("environment-stop");
    expect(posts).toEqual([
      { action: "ModelStarted", data: {} },
      { action: "ModelStopped", data: { by: "model" } },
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
      { action: "ModelStarted", data: {} },
      { action: "ModelStopped", data: { by: "student" } },
    ]);
  });

  it("a stop while not running is not logged; Reset while running stops (by the student) and resets", () => {
    fire("environment-stop");
    expect(posts).toEqual([]);
    click($('[data-testid="play"]'));
    click($('[data-testid="reset"]'));
    expect(names()).toEqual(["ModelStarted", "ModelStopped", "ModelReset"]);
    expect(posts[1]!.data).toEqual({ by: "student" });
  });

  it("a scatter add button: one OrganismsAdded with the species, the count and the button", () => {
    click($("#add-grass"));
    expect(posts).toEqual([{ action: "OrganismsAdded", data: { species: "fast plants", count: 3, button: "add-1" } }]);
  });

  it("a modal add button, then a click on the field: OrganismsAdded for that click, naming the button", () => {
    click($("#add-rabbit"));
    expect(posts).toEqual([]);
    click($("#field"), { clientX: 30, clientY: 40 });
    expect(posts).toEqual([{ action: "OrganismsAdded", data: { species: "rabbits", count: 1, button: "add-2" } }]);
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
        { action: "ModelStarted", data: {} },
        { action: "ModelStopped", data: { by: "model" } },
        { action: "ModelStarted", data: {} },
      ]);
    } finally {
      strict.detach();
    }
  });

  it("a remove button: OrganismsRemoved with the species", () => {
    click($("#remove-rabbit"));
    expect(posts).toEqual([{ action: "OrganismsRemoved", data: { species: "rabbits" } }]);
  });

  it("the tools: ToolSelected info, then carry, then none on Reset; the same tool again logs nothing", () => {
    click($("#info"));
    click($("#info"));
    click($("#carry"));
    click($('[data-testid="reset"]'));
    expect(posts.filter((p) => p.action === "ToolSelected")).toEqual([
      { action: "ToolSelected", data: { tool: "info" } },
      { action: "ToolSelected", data: { tool: "carry" } },
      { action: "ToolSelected", data: { tool: "none" } },
    ]);
  });

  it("the info tool on an organism: AgentInspected with its species and plain properties; on empty ground nothing", () => {
    const a = agent("rabbits", 30, 40, { color: "white", size: 2, "is immortal": false, prey: { x: 1 }, age: NaN });
    env.getAgentAt = (x, y) => (x === 30 && y === 40 ? a : null);
    click($("#info"));
    posts = [];
    click($("#field"), { clientX: 5, clientY: 5 });
    expect(posts).toEqual([]);
    click($("#field"), { clientX: 30, clientY: 40 });
    expect(posts).toEqual([{ action: "AgentInspected", data: { species: "rabbits", properties: { color: "white", size: 2, "is immortal": false, age: null } } }]);
  });

  it("the carry tool: AgentCarried from where it was picked up to where it was dropped; the drop adds no organisms", () => {
    const a = agent("varied plants", 30, 40);
    env.getAgentAt = (x, y) => (x === 30 && y === 40 ? a : null);
    click($("#carry"));
    posts = [];
    $("#field").dispatchEvent(new MouseEvent("mousedown", { bubbles: true, clientX: 30, clientY: 40 }));
    $("#field").dispatchEvent(new MouseEvent("mouseup", { bubbles: true, clientX: 200.4, clientY: 99.6 }));
    expect(posts).toEqual([{ action: "AgentCarried", data: { species: "varied plants", from: { x: 30, y: 40 }, to: { x: 200, y: 100 } } }]);
  });

  it("a page button: exactly one ControlChanged with its data-testid and label, before what it causes", () => {
    $("#build-button").addEventListener("click", () => fire("environment-start"));
    click($("#build-button"));
    expect(posts).toEqual([
      { action: "ControlChanged", data: { id: "build-button", value: "Build Dam" } },
      { action: "ModelStarted", data: {} },
    ]);
  });

  it("a radio pressed: ControlChanged when it becomes checked", () => {
    click($("#highlight-big"));
    expect(($("#highlight-big") as HTMLInputElement).checked).toBe(true);
    expect(posts).toEqual([{ action: "ControlChanged", data: { id: "highlight-big", value: true } }]);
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
    expect(posts).toEqual([{ action: "ControlChanged", data: { id: "speed-slider", value: 80 } }]);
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
      { action: "MessageShown", data: { text: "All the snow is gone. Look at the graph.\nHow many white and brown rabbits are left in the field?" } },
      { action: "MessageClosed", data: {} },
    ]);
  });

  it("ModelLoaded once, with the model, the seed as a number and the build", () => {
    logger.loaded();
    logger.loaded();
    expect(posts).toEqual([{ action: "ModelLoaded", data: { model: "hawk-rabbit-evolution", seed: 7, build: ErLog.BUILD } }]);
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
