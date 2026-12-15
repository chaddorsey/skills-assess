// @vitest-environment jsdom
// Plan 022, unit ER5: the chrome the shell adds around and onto what the library builds.
//
//  - markup.js: every page has a toolbar table (TOOLBARS) whose buttons each have a data-testid
//    and a non-empty word; a known page's body is the frame (header with the label, the stage,
//    `#environment` first, everything after it in one .er-side); the page's own style is not
//    written; the stylesheets are the font, tokens.css and shell.css.
//  - shell.js: on a toolbar shaped as the library builds it (ui/toolbar in vendor.js: play and
//    pause as div.button > div.play|pause, an add button as div.button > img, its remove button as
//    div.button.no-button > img + div.no-sign, a tool as div.button > div.info-tool|carry-tool,
//    reset last) every button gets the table's data-testid and its word in span.er-label, once;
//    fitFrame scales the frame down to the window, never up, and centres it.
// The real library and a real layout are the browser's to show (er-shell); nothing here is a
// substitute for that.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";

const HERE = dirname(fileURLToPath(import.meta.url));

interface Incarnation {
  readonly id: string;
  readonly label: string;
  readonly domIds: readonly string[];
}
interface ToolbarButton {
  readonly testid: string;
  readonly label: string;
}
interface Page {
  readonly ok: boolean;
  readonly head: string;
  readonly body: string;
}
interface ErMarkup {
  readonly STYLESHEETS: readonly string[];
  readonly PAGES: readonly { id: string; style: string; body: string }[];
  readonly TOOLBARS: Readonly<Record<string, readonly (readonly [string, string])[]>>;
  ids(): string[];
  toolbar(id: string): ToolbarButton[];
  render(model: string | null): Page;
}
interface ErShell {
  readonly model: string;
  readonly ok: boolean;
  writeBody(): void;
  fit(): void;
}

const MANIFEST: readonly Incarnation[] = JSON.parse(readFileSync(join(HERE, "..", "incarnations.json"), "utf8")).incarnations;

const loadMarkup = (): ErMarkup => {
  const win: { ErMarkup?: ErMarkup } = {};
  new Function("window", readFileSync(join(HERE, "markup.js"), "utf8"))(win);
  return win.ErMarkup!;
};

const TESTID = /^(play|pause|reset|info|carry|(add|remove)-[a-z0-9]+(-[a-z0-9]+)*)$/;

describe("markup.js: the toolbar table", () => {
  const er = loadMarkup();

  it("has a toolbar for each of the 24 pages and for no other", () => {
    expect(Object.keys(er.TOOLBARS).sort()).toEqual(MANIFEST.map((m) => m.id).sort());
    expect(er.toolbar("no-such-model")).toEqual([]);
  });

  for (const m of MANIFEST) {
    it(`${m.id}: every toolbar button has a data-testid and a non-empty word`, () => {
      const bar = er.toolbar(m.id);
      expect(bar.length).toBeGreaterThanOrEqual(3);
      for (const b of bar) {
        expect(b.testid, JSON.stringify(b)).toMatch(TESTID);
        expect(b.label.trim().length, `${b.testid} of ${m.id}`).toBeGreaterThan(0);
        expect(b.label).toBe(b.label.trim());
        // A word must fit under a 52px button at 11px: short.
        expect(b.label.length, b.label).toBeLessThanOrEqual(8);
      }
      const ids = bar.map((b) => b.testid);
      expect(new Set(ids).size, "testids are unique in a toolbar").toBe(ids.length);
      expect(ids.slice(0, 2)).toEqual(["play", "pause"]);
      expect(ids[ids.length - 1]).toBe("reset");
      // A remove button follows the add button it belongs to.
      ids.forEach((id, i) => {
        if (id.startsWith("remove-")) expect(ids[i - 1]).toBe(id.replace("remove-", "add-"));
      });
    });
  }
});

describe("markup.js: the frame around a page", () => {
  const er = loadMarkup();
  const parse = (html: string): HTMLElement => {
    const root = document.createElement("div");
    root.innerHTML = html;
    return root;
  };

  it("links the font, tokens.css and shell.css, in that order, and writes no page style", () => {
    expect(er.STYLESHEETS).toHaveLength(3);
    expect(er.STYLESHEETS[0]).toMatch(/^https:\/\/fonts\.googleapis\.com\/css\?family=Ubuntu:400,500,700/);
    expect(er.STYLESHEETS.slice(1)).toEqual(["tokens.css", "shell.css"]);
    for (const m of MANIFEST) expect(er.render(m.id).head, m.id).not.toContain("<style");
    // The pages' own styles are kept as a record, and are what ER1 wrote.
    expect(er.PAGES.filter((p) => p.style !== "").length).toBeGreaterThan(0);
  });

  for (const m of MANIFEST) {
    it(`${m.id}: frame > header (the label) + stage > #environment, then one .er-side or none`, () => {
      const page = er.render(m.id);
      const root = parse(page.body);
      expect(root.children).toHaveLength(1);
      const frame = root.firstElementChild!;
      expect(frame.className).toBe("er-frame");
      expect(frame.getAttribute("data-er-model")).toBe(m.id);
      expect([...frame.children].map((c) => c.className)).toEqual(["er-header", "er-stage"]);
      expect(frame.querySelector(".er-header .er-title")!.textContent).toBe(m.label);
      const stage = frame.querySelector(".er-stage")!;
      const holder = stage.firstElementChild!.id === "wrapper" ? stage.firstElementChild! : stage;
      expect(stage.children.length).toBe(holder === stage ? holder.children.length : 1);
      const kids = [...holder.children];
      expect(kids[0]!.id).toBe("environment");
      expect(kids[0]!.children).toHaveLength(0);
      expect(kids.length).toBeLessThanOrEqual(2);
      // The page's own markup is all there, in upstream's order: the source body, less the frame.
      const source = er.PAGES.find((p) => p.id === m.id)!.body;
      const side = kids[1];
      if (side) {
        expect(side.className).toBe("er-side");
        expect(side.children.length).toBeGreaterThan(0);
        side.replaceWith(...side.childNodes);
      }
      expect(stage.innerHTML).toBe(parse(source).innerHTML);
      expect(source === '<div id="environment"></div>' || source === '<div id="wrapper"><div id="environment"></div></div>').toBe(!side);
    });
  }
});

// shell.js is a classic script that reads `window` and `document` and writes the page with
// document.write while it parses. Here it runs against jsdom's document through a thin stand-in:
// `write` appends to the body (the head's links and scripts are not loaded), the window has a
// fixed size and query.
const runShell = (model: string, size: { w: number; h: number }): { shell: ErShell; win: Record<string, unknown> } => {
  const er = loadMarkup();
  const written: string[] = [];
  const doc = new Proxy(document, {
    get(target, key) {
      if (key === "write") return (html: string) => { written.push(html); };
      const value = Reflect.get(target, key, target) as unknown;
      return typeof value === "function" ? (value as (...a: unknown[]) => unknown).bind(target) : value;
    },
    set(target, key, value) {
      return Reflect.set(target, key, value, target);
    }
  });
  const win: Record<string, unknown> = {
    ErMarkup: er,
    location: { search: `?model=${model}&seed=7` },
    innerWidth: size.w,
    innerHeight: size.h,
    MutationObserver: window.MutationObserver,
    requestAnimationFrame: (fn: () => void) => setTimeout(fn, 0),
    setTimeout: window.setTimeout.bind(window),
    addEventListener: () => undefined
  };
  new Function("window", "document", readFileSync(join(HERE, "shell.js"), "utf8"))(win, doc);
  const shell = win.ErShell as ErShell;
  // What index.html does: the head was written at load (one write); the body's script then calls
  // writeBody, whose one write is the page's body. The stand-in records it; put it in the body.
  expect(written).toHaveLength(1);
  const body = er.render(model).body;
  document.body.insertAdjacentHTML("beforeend", body);
  shell.writeBody();
  expect(written).toEqual([er.render(model).head, body]);
  return { shell, win };
};

// A toolbar as the library builds it for `bar`, appended to #environment inside a pane.
const buildLibraryToolbar = (bar: readonly ToolbarButton[]): HTMLElement => {
  const pane = document.createElement("div");
  pane.appendChild(document.createElement("canvas"));
  const toolbar = document.createElement("div");
  toolbar.className = "toolbar";
  for (const b of bar) {
    const button = document.createElement("div");
    button.classList.add("button");
    if (b.testid.startsWith("add-") || b.testid.startsWith("remove-")) {
      const img = document.createElement("img");
      img.setAttribute("src", "images/agents/some.png");
      button.appendChild(img);
      if (b.testid.startsWith("remove-")) {
        button.classList.add("no-button");
        const no = document.createElement("div");
        no.classList.add("no-sign");
        button.appendChild(no);
      } else button.classList.add("modal");
    } else {
      const inner = document.createElement("div");
      inner.classList.add(b.testid === "info" ? "info-tool" : b.testid === "carry" ? "carry-tool" : b.testid);
      button.appendChild(inner);
    }
    if (b.testid === "pause") button.style.display = "none";
    toolbar.appendChild(button);
  }
  pane.appendChild(toolbar);
  document.getElementById("environment")!.appendChild(pane);
  return toolbar;
};

// Each run of shell.js leaves a MutationObserver on the body it saw. A new body per test keeps
// one test's shell from labelling the next test's buttons.
const freshBody = (): void => {
  document.body = document.createElement("body");
};

const tick = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 5));

describe("shell.js: the library's toolbar buttons get their data-testid and word", () => {
  afterEach(freshBody);

  for (const m of MANIFEST) {
    it(`${m.id}`, async () => {
      const { win } = runShell(m.id, { w: 1280, h: 800 });
      const bar = (win.ErMarkup as ErMarkup).toolbar(m.id);
      const toolbar = buildLibraryToolbar(bar);
      await tick();
      const buttons = [...toolbar.children] as HTMLElement[];
      expect(buttons.map((b) => b.getAttribute("data-testid"))).toEqual(bar.map((b) => b.testid));
      expect(buttons.map((b) => b.querySelector(":scope > .er-label")?.textContent)).toEqual(bar.map((b) => b.label));
      for (const b of buttons) {
        expect(b.querySelectorAll(".er-label")).toHaveLength(1);
        expect(b.lastElementChild!.className).toBe("er-label");
        // Nothing else about the button changes: no role, and the library's inline display stays.
        expect(b.hasAttribute("role")).toBe(false);
      }
      expect(buttons[1]!.style.display).toBe("none");
      // A later change of the page does not label a button twice.
      document.getElementById("environment")!.appendChild(document.createElement("div"));
      await tick();
      for (const b of buttons) expect(b.querySelectorAll(".er-label")).toHaveLength(1);
      for (const b of bar) expect(document.querySelectorAll(`[data-testid="${b.testid}"]`), b.testid).toHaveLength(1);
    });
  }
});

describe("shell.js: fitFrame", () => {
  afterEach(freshBody);

  const sized = (el: Element, w: number, h: number): void => {
    Object.defineProperty(el, "offsetWidth", { value: w, configurable: true });
    Object.defineProperty(el, "offsetHeight", { value: h, configurable: true });
  };

  it("scales a frame larger than the window down to fit, by the tighter side", () => {
    const { shell } = runShell("field-water-one-plant-variation", { w: 1280, h: 800 });
    const frame = document.querySelector<HTMLElement>(".er-frame")!;
    sized(frame, 1246, 874);
    shell.fit();
    const scale = Math.floor((800 / 874) * 10000) / 10000;
    expect(scale).toBe(0.9153);
    expect(frame.getAttribute("data-er-scale")).toBe(String(scale));
    expect(frame.style.transform).toBe(`translateX(${Math.round((1280 - 1246 * scale) / 2)}px) scale(${scale})`);
    sized(frame, 2560, 800);
    shell.fit();
    expect(frame.getAttribute("data-er-scale")).toBe("0.5");
    expect(frame.style.transform).toBe("translateX(0px) scale(0.5)");
  });

  it("never enlarges a frame smaller than the window; it centres it", () => {
    const { shell } = runShell("five-sunlight-one-plant", { w: 1280, h: 800 });
    const frame = document.querySelector<HTMLElement>(".er-frame")!;
    sized(frame, 598, 632);
    shell.fit();
    expect(frame.getAttribute("data-er-scale")).toBe("1");
    expect(frame.style.transform).toBe("translateX(341px) scale(1)");
  });

  it("does nothing while the frame has no size (as in jsdom, or a hidden frame)", () => {
    const { shell } = runShell("five-sunlight-one-plant", { w: 1280, h: 800 });
    const frame = document.querySelector<HTMLElement>(".er-frame")!;
    shell.fit();
    expect(frame.style.transform).toBe("");
    expect(frame.hasAttribute("data-er-scale")).toBe(false);
  });

  it("an unknown model has no frame and fit is harmless", () => {
    const { shell } = runShell("no-such-model", { w: 1280, h: 800 });
    expect(shell.ok).toBe(false);
    expect(document.querySelector(".er-frame")).toBeNull();
    expect(document.querySelector('[data-testid="er-error"]')).not.toBeNull();
    shell.fit();
  });
});

// Plan 031, unit K (K4; docs/completion/031-K.md): the info popup (the library's ui/info-view: div.bubble appended to
// #environment, title bar and content inside) is styled by its own rules only. Before K4 the speed strip's rule
// (`#environment > div > div:not(.toolbar):not(.message-box)`, with a "Speed" ::before) also matched the popup's title
// bar and content: "Speed Plant", "Speed" over the properties, and the content cut to the strip's 22px.
describe("shell.css and shell.js: the info popup (plan 031 K4)", () => {
  afterEach(freshBody);

  const rules = (): string[] => {
    const css = readFileSync(join(HERE, "shell.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
    const out: string[] = [];
    for (const m of css.matchAll(/([^{}]+)\{[^{}]*\}/g)) for (const sel of m[1]!.split(",")) out.push(sel.trim());
    return out.filter((s) => s.length > 0 && !s.startsWith("@") && !/^(from|to|\d+%)$/.test(s));
  };

  it("no rule that does not name the popup reaches inside it; the speed strip still matches its holder", () => {
    document.body.innerHTML = `<div id="environment"><div class="pane"><canvas></canvas><div class="speed"></div><div class="toolbar"></div></div><div class="bubble left top"><div class="title-bar"><span class="title">Plant</span><span class="close"></span></div><div class="content"><div class="agent"><canvas></canvas></div><div class="details"><div><div class="agent-property">Leaf Size: </div><div class="agent-property-value">5</div></div></div></div></div></div>`;
    const inside = [...document.querySelectorAll(".bubble *")];
    const hits: string[] = [];
    for (const sel of rules()) {
      if (sel.includes("bubble")) continue;
      const plain = sel.replace(/::?(before|after|hover|active|focus|focus-visible|placeholder|-webkit-[a-z-]+|-moz-[a-z-]+)(\([^)]*\))?/g, "");
      if (!plain) continue;
      let matched: Element[] = [];
      try {
        matched = inside.filter((el) => el.matches(plain));
      } catch {
        continue;
      }
      for (const el of matched) hits.push(`${sel} -> ${el.className || el.tagName}`);
    }
    expect(hits).toEqual([]);
    const strip = rules().find((s) => s.includes(":not(.toolbar):not(.message-box)") && !s.includes("::before"))!;
    expect(strip).toBe("#environment > div:not(.bubble) > div:not(.toolbar):not(.message-box)");
    expect(document.querySelector(".speed")!.matches(strip)).toBe(true);
  });

  it("infoAgentPosition centres the drawn organism in the canvas from its bounds and scale; no size: no change", () => {
    const { shell } = runShell("five-water-three-plants", { w: 1280, h: 800 });
    const pos = (shell as unknown as { infoAgentPosition: (b: unknown, s: unknown, w: number, h: number) => unknown }).infoAgentPosition;
    // A plant as varied-plants.js draws it at scale 0.4 inside the popup: leaves 232 x 177 anchored at their foot,
    // roots 214 x 120 hanging from y -2: local bounds x -46.4..46.4, y -70.8..46.
    const plant = { x: -46.4, y: -70.8, width: 92.8, height: 116.8 };
    expect(pos(plant, 1.25, 125, 160)).toEqual({ x: 63, y: 96 });
    // the library's own place, (52, 70), put the plant's middle at y 55 and its leaf tips at y -18.5 (cut off)
    expect(Math.round(70 + 1.25 * (plant.y + plant.height / 2))).toBe(55);
    expect(pos({ x: 0, y: 0, width: 1, height: 1 }, 1.25, 125, 160)).toBeNull();
    expect(pos(null, 1.25, 125, 160)).toBeNull();
  });

  it("centreInfoAgents wraps the library's _rescaleAgent once: after it, the container is centred", () => {
    function FakeInfoView(this: Record<string, unknown>) {}
    const calls: string[] = [];
    FakeInfoView.prototype._rescaleAgent = function (this: { _container: { scale: { x: number } } }) {
      calls.push("rescale");
      this._container.scale.x = 1.25;
    };
    const { shell, win } = runShell("five-water-three-plants", { w: 1280, h: 800 });
    win.require = (name: string) => {
      if (name !== "ui/info-view") throw new Error("no module " + name);
      return FakeInfoView;
    };
    const centre = (shell as unknown as { centreInfoAgents: () => boolean }).centreInfoAgents;
    expect(centre()).toBe(true);
    expect(centre()).toBe(false); // once
    const view = {
      _container: { scale: { x: 1 }, position: { x: 52, y: 70 }, getLocalBounds: () => ({ x: -46.4, y: -70.8, width: 92.8, height: 116.8 }) },
      _renderer: { width: 125, height: 160 },
    };
    FakeInfoView.prototype._rescaleAgent.call(view);
    expect(calls).toEqual(["rescale"]);
    expect(view._container.position).toEqual({ x: 63, y: 96 });
    // pictures not loaded yet (no size): the library's place stays
    const early = { ...view, _container: { ...view._container, position: { x: 52, y: 70 }, getLocalBounds: () => ({ x: 0, y: 0, width: 1, height: 1 }) } };
    FakeInfoView.prototype._rescaleAgent.call(early);
    expect(early._container.position).toEqual({ x: 52, y: 70 });
  });
});
