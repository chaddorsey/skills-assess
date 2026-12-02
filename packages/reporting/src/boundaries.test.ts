// The package's boundaries, from its source files (plan 010 unit C3; goal two's
// metric "a test fails if packages/reporting/src imports from apps/"; design
// rule 4's word list).
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const SRC = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(SRC, "../../..");
const APPS = join(REPO, "apps");

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
    const p = join(dir, d.name);
    if (d.isDirectory()) return sourceFiles(p);
    return /\.(ts|tsx|mts|cts|js|mjs|cjs|json)$/.test(d.name) ? [p] : [];
  });
}

// Every module specifier in a source text: static and dynamic imports,
// re-exports, side-effect imports, require, and `import x = require()`.
function specifiers(text: string): string[] {
  const out: string[] = [];
  const patterns = [
    /\b(?:import|export)\s[^;'"]*?\bfrom\s*(['"`])([^'"`]+)\1/g,
    /\bimport\s*(['"`])([^'"`]+)\1/g,
    /\bimport\s*\(\s*(['"`])([^'"`]+)\1\s*\)/g,
    /\brequire\s*\(\s*(['"`])([^'"`]+)\1\s*\)/g,
  ];
  for (const re of patterns) for (const m of text.matchAll(re)) out.push(m[2]!);
  return out;
}

// Why a specifier, in the file at `file`, reaches into apps/ (null when it does not).
function appsImport(file: string, spec: string): string | null {
  if (/^@hazbot\/activity(\/|$)/.test(spec)) return `${spec} is the app's package`;
  if (/^\/?apps\//.test(spec)) return `${spec} names apps/`;
  if (spec.startsWith(".") || spec.startsWith("/")) {
    const target = resolve(dirname(file), spec);
    if (target === APPS || target.startsWith(APPS + sep)) return `${spec} resolves into ${relative(REPO, target)}`;
  }
  return null;
}

describe("packages/reporting/src imports nothing from apps/", () => {
  it("the scanner finds an import into apps/ (so the next test can fail)", () => {
    const file = join(SRC, "x.ts");
    // Built from pieces so that this file's own text holds no such import.
    const up = "../../../" + "ap" + "ps/activity/src/";
    const app = "@hazbot/" + "activity";
    const text = [
      `import { parseJsonl } from "${up}evidence/export";`,
      `export * from "${app}/src/main";`,
      `const m = await import("${up}evidence/runs");`,
      `import "${up}main";`,
      'import { a } from "@hazbot/contracts";',
    ].join("\n");
    const found = specifiers(text).filter((s) => appsImport(file, s) !== null);
    expect([...found].sort()).toEqual([`${up}evidence/export`, `${up}evidence/runs`, `${up}main`, `${app}/src/main`].sort());
  });

  it("no source file's import specifier reaches apps/", () => {
    const files = sourceFiles(SRC);
    expect(files.length).toBeGreaterThan(5);
    const hits = files.flatMap((f) =>
      specifiers(readFileSync(f, "utf8"))
        .map((s) => appsImport(f, s))
        .filter((x): x is string => x !== null)
        .map((x) => `${relative(REPO, f)}: ${x}`),
    );
    expect(hits).toEqual([]);
  });
});

// Design rule 4 and the goal's word list: none of these in any identifier,
// descriptor id or user-facing string of this package. Checked over every
// source file but this one (which has to name them).
const FORBIDDEN = ["correct", "incorrect", "wrong", "failed", "mistake", "properly", "fair", "confounded"];

describe("design rule 4's words appear nowhere in the package's source", () => {
  it("no source file contains a forbidden word", () => {
    const self = fileURLToPath(import.meta.url);
    const hits: string[] = [];
    for (const f of sourceFiles(SRC)) {
      if (f === self) continue;
      const text = readFileSync(f, "utf8").toLowerCase();
      for (const w of FORBIDDEN) if (text.includes(w)) hits.push(`${relative(REPO, f)}: ${w}`);
    }
    expect(hits).toEqual([]);
  });
});
