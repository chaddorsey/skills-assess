// Plan 011, F2 (and F3, which added the fold): flood's page-side facts module is page code. Every non-test
// file in this folder, and every module reachable from them by relative
// imports, imports nothing from @hazbot/reporting or a reporting/ folder
// (sims/reporting-boundary.test.ts states the same for all page code), nothing
// from realisers/, features/, the bridge, @hazbot/sim-host or @hazbot/stage,
// and touches no page global and no clock.
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const HERE = dirname(fileURLToPath(import.meta.url));
const SRC = resolve(HERE, "..", "..", "..");

const isTest = (f: string) => /\.test\.[cm]?[jt]sx?$/.test(f);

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

const FORBIDDEN_PATH = /(^|[\\/])(reporting|reporting-replay|realisers|features|bridge)([\\/]|$)/;
const FORBIDDEN_PACKAGE = /^@hazbot\/(reporting|sim-host|stage)(\/|$)/;
const PAGE_GLOBAL_OR_CLOCK =
  /\b(window|document|navigator|localStorage|sessionStorage|HTMLElement|requestAnimationFrame|performance\.now|Date\.now|Math\.random)\b|new Date\(/;

const resolveFile = (p: string): string | null => {
  for (const c of [p, `${p}.ts`, join(p, "index.ts")]) {
    try {
      readFileSync(c);
      return c;
    } catch {
      // not this one
    }
  }
  return null;
};

function offences(): { reached: string[]; found: string[] } {
  const queue = readdirSync(HERE)
    .filter((n) => /\.ts$/.test(n) && !isTest(n))
    .map((n) => join(HERE, n));
  const reached = new Set(queue);
  const found: string[] = [];
  while (queue.length > 0) {
    const file = queue.shift()!;
    const source = readFileSync(file, "utf8");
    const code = source.replace(/\/\*[^]*?\*\//g, "").replace(/(^|[^:"'])\/\/.*$/gm, "$1");
    const m = PAGE_GLOBAL_OR_CLOCK.exec(code);
    if (m) found.push(`${relative(SRC, file)} uses ${m[0]}`);
    for (const spec of specifiers(source)) {
      if (FORBIDDEN_PACKAGE.test(spec)) found.push(`${relative(SRC, file)} imports ${spec}`);
      if (!spec.startsWith(".")) continue;
      const target = resolve(dirname(file), spec);
      if (FORBIDDEN_PATH.test(relative(SRC, target).split(sep).join("/"))) found.push(`${relative(SRC, file)} imports ${spec}`);
      const f = resolveFile(target);
      if (f && !reached.has(f)) {
        reached.add(f);
        queue.push(f);
      }
    }
  }
  return { reached: [...reached].map((f) => relative(SRC, f).split(sep).join("/")).sort(), found };
}

describe("flood's facts module is page code", () => {
  it("walks the module's files and what they reach", () => {
    const { reached } = offences();
    expect(reached).toEqual(
      expect.arrayContaining([
        "sims/flooding-model/facts/settings.ts",
        "sims/flooding-model/facts/difference.ts",
        "sims/flooding-model/run-data.ts",
        // Plan 011, F3: the fold and the displays fold, and what they reach.
        "sims/flooding-model/facts/fold.ts",
        "sims/flooding-model/facts/consulted.ts",
        "sims/flooding-model/run-lifecycle.ts",
        "evidence/runs.ts",
        "evidence/upgrade.ts",
        // Plan 011, F4: the snapshot, its schema table, and the wildfire
        // helpers it reuses (truncateStrings; ideaState).
        "sims/flooding-model/facts/snapshot.ts",
        "sims/flooding-model/facts/snapshot-schema.ts",
        "engine/truncate.ts",
        "engine/state/ideas.ts",
      ]),
    );
  });

  it("imports nothing from @hazbot/reporting, a reporting/ folder, realisers/, features/, the bridge, sim-host or stage, and uses no page global or clock", () => {
    expect(offences().found).toEqual([]);
  });

  it("the scan catches what it looks for (so the test above can fail)", () => {
    const pkg = "@hazbot/" + "reporting";
    const text = [`import type { Dimension } from "${pkg}";`, `export * from "../report` + `ing/dimensions";`].join("\n");
    const specs = specifiers(text);
    expect(specs.filter((s) => FORBIDDEN_PACKAGE.test(s))).toHaveLength(1);
    expect(specs.filter((s) => s.startsWith(".") && FORBIDDEN_PATH.test(relative(SRC, resolve(HERE, s)).split(sep).join("/")))).toHaveLength(1);
    expect(PAGE_GLOBAL_OR_CLOCK.test("const t = Date.now();")).toBe(true);
  });
});
