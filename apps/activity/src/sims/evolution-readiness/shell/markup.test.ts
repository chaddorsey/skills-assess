// @vitest-environment jsdom
// Plan 022 (K5), unit ER1: the shell's markup (shell/markup.js) against the manifest
// (incarnations.json, itself checked against upstream's Jade pages by
// scripts/er-incarnations.test.mjs). For each of the 24 ids the markup holds every id of that
// incarnation's `domIds` exactly once; an unknown or missing `model` gives the stated message and
// no canvas. Also: no shell file names a host the network guard refuses or an icon-font class.
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const HERE = dirname(fileURLToPath(import.meta.url));

interface Incarnation {
  readonly id: string;
  readonly label: string;
  readonly scripts: readonly string[];
  readonly domIds: readonly string[];
}
interface Page {
  readonly ok: boolean;
  readonly id: string;
  readonly title: string;
  readonly resize: boolean;
  readonly head: string;
  readonly body: string;
  readonly text?: string;
}
interface ErMarkup {
  readonly STYLESHEETS: readonly string[];
  readonly LIBRARY: readonly string[];
  readonly PAGES: readonly { id: string; label: string; scripts: string[]; body: string }[];
  ids(): string[];
  render(model: string | null): Page;
}

const MANIFEST: readonly Incarnation[] = JSON.parse(readFileSync(join(HERE, "..", "incarnations.json"), "utf8")).incarnations;

// markup.js is a classic browser script that sets window.ErMarkup; run it against a bare object.
const loadMarkup = (): ErMarkup => {
  const win: { ErMarkup?: ErMarkup } = {};
  new Function("window", readFileSync(join(HERE, "markup.js"), "utf8"))(win);
  return win.ErMarkup!;
};

const parse = (html: string): HTMLElement => {
  const root = document.createElement("div");
  root.innerHTML = html;
  return root;
};

const KNOWN = MANIFEST.map((m) => m.id);

describe("the shell's markup for each of the 24 incarnations", () => {
  const er = loadMarkup();

  it("has the manifest's 24 ids in its order, with the manifest's labels and scripts", () => {
    expect(MANIFEST).toHaveLength(24);
    expect(er.ids()).toEqual(KNOWN);
    for (const m of MANIFEST) {
      const p = er.PAGES.find((x) => x.id === m.id)!;
      expect(p.label, m.id).toBe(m.label);
      expect(p.scripts, m.id).toEqual(m.scripts);
    }
  });

  for (const m of MANIFEST) {
    it(`${m.id}: every id of domIds is in the markup exactly once; the scripts are written in order after the library`, () => {
      const page = er.render(m.id);
      expect(page.ok).toBe(true);
      expect(page.id).toBe(m.id);
      const body = parse(page.body);
      expect(m.domIds.length).toBeGreaterThan(0);
      for (const id of m.domIds) {
        expect(body.querySelectorAll(`[id="${id}"]`).length, `#${id} in ${m.id}`).toBe(1);
      }
      expect(page.body).not.toContain("<canvas");
      const srcs = [...page.head.matchAll(/<script src="([^"]+)"><\/script>/g)].map((x) => x[1]);
      expect(srcs).toEqual(["js/vendor.js", "charts.js", ...m.scripts]);
      for (const href of er.STYLESHEETS) expect(page.head).toContain(`<link rel="stylesheet" href="${href}">`);
      // Every control written carries a data-testid.
      for (const el of body.querySelectorAll("button, input, select")) {
        expect(el.getAttribute("data-testid"), `${el.outerHTML.slice(0, 60)} in ${m.id}`).toBeTruthy();
      }
    });
  }

  it("an unknown model gives the stated message, no script and no canvas", () => {
    const page = er.render("no-such-model");
    expect(page.ok).toBe(false);
    const body = parse(page.body);
    expect(body.textContent).toBe(`Unknown model "no-such-model". Known models: ${KNOWN.join(", ")}.`);
    expect(body.querySelector("canvas")).toBeNull();
    expect(page.head + page.body).not.toContain("<canvas");
    expect(page.head).not.toContain("<script");
  });

  it("a missing model gives the stated message with an empty name, and no canvas", () => {
    const page = er.render(null);
    expect(page.ok).toBe(false);
    expect(parse(page.body).textContent).toBe(`Unknown model "". Known models: ${KNOWN.join(", ")}.`);
    expect(page.head + page.body).not.toContain("<canvas");
    expect(page.head).not.toContain("<script");
  });

  it("a model name is written as text, never as markup", () => {
    const page = er.render('<img src=x onerror="1">');
    expect(parse(page.body).querySelector("img")).toBeNull();
    expect(parse(page.body).textContent).toContain('Unknown model "<img src=x onerror="1">".');
  });
});

describe("the shell's files", () => {
  // Spelled in pieces so that this file, which is in the shell folder too, does not contain them.
  const BANNED = ["google" + ".com", "bootstrap" + "cdn", "cd" + "njs", "f" + "a-"];

  it("the five ER1 files exist", () => {
    for (const f of ["charts.js", "index.html", "markup.js", "shell.css", "shell.js"]) {
      expect(readdirSync(HERE), f).toContain(f);
    }
  });

  it("no file in the shell folder (tests included) names a refused host or an icon-font class", () => {
    for (const f of readdirSync(HERE)) {
      const text = readFileSync(join(HERE, f), "utf8");
      for (const banned of BANNED) {
        expect(text.includes(banned), `${f} contains ${banned}`).toBe(false);
      }
    }
  });
});
