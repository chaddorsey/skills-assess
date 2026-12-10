// Plan 022, unit ER5: the shell's colour tokens (shell/tokens.css) and the rule that shell.css
// holds no colour of its own.
//
//  - tokens.css defines exactly the 13 names of plan section 7.2, with those values;
//  - the WCAG 2 contrast ratio of --er-label on --er-button is >= 4.5 and of --er-white on
//    --er-button-on >= 3, computed here from the values in tokens.css;
//  - shell.css contains no colour literal: every `#rgb`, `rgb(`, `hsl(` or colour name in it is
//    inside the fallback of a `var(--er-..., fallback)` or absent, and every custom property it
//    reads with an --er- name is one of the 13 or a series token ER8 is to define
//    (--er-series-*), which must then carry a fallback.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const HERE = dirname(fileURLToPath(import.meta.url));
const read = (name: string): string => readFileSync(join(HERE, name), "utf8");
const noComments = (css: string): string => css.replace(/\/\*[\s\S]*?\*\//g, "");

// Plan 022 section 7.2, "Tokens": exactly these names, exactly these values.
const TOKENS: Readonly<Record<string, string>> = {
  "--er-ground": "#d49600",
  "--er-header": "#ebb93e",
  "--er-panel": "#ffecc0",
  "--er-panel-light": "#fff8e6",
  "--er-button": "#ffecc0",
  "--er-button-hover": "#ffd56d",
  "--er-button-on": "#c08700", // plan 022 section 13: the owner's decision (7.2 had #d49600: 2.57 with white)
  "--er-icon": "#ebb93e",
  "--er-label": "#6d4d00",
  "--er-text": "#434e56",
  "--er-chrome": "#dde2e5",
  "--er-accent": "#0caadd",
  "--er-white": "#ffffff"
};

const declared = (css: string): [string, string][] =>
  [...noComments(css).matchAll(/(--[a-z0-9-]+)\s*:\s*([^;}]+)[;}]/gi)].map((m) => [m[1]!, m[2]!.trim()]);

// WCAG 2.x relative luminance and contrast ratio of two #rrggbb colours.
const luminance = (hex: string): number => {
  const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex);
  if (!m) throw new Error(`not #rrggbb: ${hex}`);
  const [r, g, b] = [m[1]!, m[2]!, m[3]!].map((h) => {
    const v = parseInt(h, 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
};
const contrast = (a: string, b: string): number => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
};

// Removes every `var(--er-name, fallback)`'s fallback (parentheses balanced), leaving `var(--er-name)`.
const withoutErFallbacks = (css: string): string => {
  let out = "";
  let i = 0;
  for (;;) {
    const at = css.indexOf("var(--er-", i);
    if (at < 0) return out + css.slice(i);
    let depth = 0;
    let comma = -1;
    let end = -1;
    for (let j = at + 3; j < css.length; j += 1) {
      const c = css[j];
      if (c === "(") depth += 1;
      else if (c === ")") {
        depth -= 1;
        if (depth === 0) {
          end = j;
          break;
        }
      } else if (c === "," && depth === 1 && comma < 0) comma = j;
    }
    if (end < 0) throw new Error(`unclosed var( at ${at}`);
    out += css.slice(i, comma < 0 ? end : comma) + ")";
    i = end + 1;
  }
};

// The values of every declaration of a stylesheet (what follows the first colon, inside a block).
const declarationValues = (css: string): string[] => {
  const values: string[] = [];
  for (const block of noComments(css).matchAll(/\{([^{}]*)\}/g)) {
    for (const decl of block[1]!.split(";")) {
      const colon = decl.indexOf(":");
      if (colon > 0) values.push(decl.slice(colon + 1).trim());
    }
  }
  return values;
};

// CSS colour keywords a stylesheet might plausibly use (the CSS named colours that are common
// words; `transparent` and `currentColor` name no colour and are allowed).
const COLOUR_NAMES = [
  "black", "white", "red", "green", "blue", "yellow", "orange", "purple", "pink", "brown", "gray", "grey",
  "silver", "gold", "navy", "teal", "aqua", "cyan", "magenta", "maroon", "olive", "lime", "fuchsia", "beige",
  "ivory", "khaki", "tan", "coral", "salmon", "crimson", "indigo", "violet", "orchid", "plum", "tomato",
  "wheat", "snow", "linen", "azure", "lavender", "turquoise", "chocolate", "sienna", "peru", "goldenrod",
  "lightgray", "lightgrey", "darkgray", "darkgrey", "dimgray", "dimgrey", "gainsboro", "whitesmoke"
];
const literalsIn = (value: string): string[] => {
  const found: string[] = [];
  for (const m of value.matchAll(/#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(/gi)) found.push(m[0]);
  // A colour name as a whole word, not inside a url(...) or a quoted string.
  const bare = value.replace(/url\([^)]*\)/gi, "").replace(/"[^"]*"|'[^']*'/g, "");
  for (const name of COLOUR_NAMES) if (new RegExp(`(^|[^a-z-])${name}([^a-z-]|$)`, "i").test(bare)) found.push(name);
  return found;
};

describe("tokens.css", () => {
  const css = read("tokens.css");

  it("defines exactly the 13 names of plan section 7.2 with those values, each once", () => {
    const got = declared(css);
    expect(got.map(([name]) => name).sort()).toEqual(Object.keys(TOKENS).sort());
    expect(Object.keys(TOKENS)).toHaveLength(13);
    for (const [name, value] of got) expect(value.toLowerCase(), name).toBe(TOKENS[name]);
  });

  it("--er-label on --er-button has a WCAG contrast ratio of at least 4.5", () => {
    const t = Object.fromEntries(declared(css));
    expect(contrast(t["--er-label"]!, t["--er-button"]!)).toBeGreaterThanOrEqual(4.5);
  });

  it("--er-white on --er-button-on has a WCAG contrast ratio of at least 3", () => {
    const t = Object.fromEntries(declared(css));
    expect(contrast(t["--er-white"]!, t["--er-button-on"]!)).toBeGreaterThanOrEqual(3);
  });

  it("the contrast function is the WCAG one (black on white 21, a colour on itself 1)", () => {
    expect(contrast("#000000", "#ffffff")).toBeCloseTo(21, 10);
    expect(contrast("#777777", "#777777")).toBe(1);
    expect(contrast("#ffffff", "#767676")).toBeGreaterThanOrEqual(4.5);
    expect(contrast("#ffffff", "#777777")).toBeLessThan(4.5);
  });
});

describe("shell.css", () => {
  const css = read("shell.css");

  it("contains no colour literal outside a var(--er-..., fallback)", () => {
    const stripped = withoutErFallbacks(noComments(css));
    const offending = declarationValues(stripped).flatMap((value) => literalsIn(value).map((lit) => `${lit} in "${value}"`));
    expect(offending).toEqual([]);
  });

  it("the literal check finds a literal, a function and a name, and passes a fallback", () => {
    expect(literalsIn("1px solid #b00020")).toEqual(["#b00020"]);
    expect(literalsIn("rgba(0, 0, 0, 0.1)")).toEqual(["rgba("]);
    expect(literalsIn("0 0 5px black")).toEqual(["black"]);
    expect(literalsIn("nowrap")).toEqual([]);
    expect(literalsIn("url(icons/play.svg) center / contain no-repeat")).toEqual([]);
    expect(declarationValues(withoutErFallbacks(".a { color: var(--er-series-grass, #00aa00); }")).flatMap(literalsIn)).toEqual([]);
    expect(declarationValues(withoutErFallbacks(".a { color: var(--other, #00aa00); }")).flatMap(literalsIn)).toEqual(["#00aa00"]);
    expect(declarationValues(withoutErFallbacks(".a { color: var(--er-x, rgb(1, 2, 3)); b: red }")).flatMap(literalsIn)).toEqual(["red"]);
  });

  it("reads only the 13 tokens, or a series token (ER8's) with a fallback", () => {
    const text = noComments(css);
    const used = new Set([...text.matchAll(/var\(\s*(--er-[a-z0-9-]+)/gi)].map((m) => m[1]!));
    expect(used.size).toBeGreaterThan(0);
    for (const name of used) {
      if (name in TOKENS) continue;
      expect(name, "an --er- name that is not one of the 13").toMatch(/^--er-series-[a-z-]+$/);
      const bare = new RegExp(`var\\(\\s*${name}\\s*\\)`);
      expect(bare.test(text), `${name} read without a fallback`).toBe(false);
    }
    // And it defines no --er- property of its own.
    expect(declared(css).filter(([name]) => name.startsWith("--er-"))).toEqual([]);
  });

  it("every icon it names is one of the 12 of plan section 7.3 D", () => {
    const ICONS = ["play", "pause", "reset", "info", "carry", "remove", "close", "arrow-up", "arrow-down", "arrow-left", "arrow-right", "carry-cursor"];
    const urls = [...noComments(css).matchAll(/url\(([^)]+)\)/g)].map((m) => m[1]!.replace(/["']/g, ""));
    expect(urls.length).toBeGreaterThan(0);
    for (const url of urls) expect(ICONS.map((i) => `icons/${i}.svg`), url).toContain(url);
    for (const icon of ICONS) expect(urls, icon).toContain(`icons/${icon}.svg`);
  });
});
