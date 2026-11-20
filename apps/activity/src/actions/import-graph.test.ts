// "The single gate" as a fact about the import graph: under apps/activity/src,
// only actions/dispatcher.ts may import a module from realisers/. Anything
// else that could reach a realiser could act toward the student without being
// validated, permitted or recorded.
//
// Excluded from the walk: the realisers/ directory itself (its modules import
// one another) and *.test.ts(x) files.

import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, describe, expect, it } from "vitest";

const SRC = fileURLToPath(new URL("..", import.meta.url));
const ALLOWED = "actions/dispatcher.ts";

interface SourceFile {
  // Relative to the src root, with forward slashes.
  readonly path: string;
  readonly source: string;
}
interface RealiserImport {
  readonly file: string;
  readonly specifier: string;
}

// Every module specifier a file imports, statically or dynamically, including
// type-only imports and re-exports. Deliberately does not strip comments: an
// import written in a comment is flagged too, which errs on the safe side.
function specifiersOf(source: string): string[] {
  const found: string[] = [];
  const patterns = [
    /\b(?:import|export)\s+(?:type\s+)?(?:[^'";]*?\bfrom\s*)?["']([^"']+)["']/g,
    /\b(?:import|require)\s*\(\s*["']([^"']+)["']/g,
  ];
  for (const pattern of patterns) {
    for (const m of source.matchAll(pattern)) found.push(m[1]!);
  }
  return found;
}

const posix = (p: string) => p.split(path.sep).join("/");

// True when `specifier`, written in `file`, names a module inside realisers/.
function pointsIntoRealisers(file: string, specifier: string): boolean {
  if (specifier.startsWith(".")) {
    const resolved = posix(path.posix.normalize(path.posix.join(path.posix.dirname(file), specifier)));
    return resolved === "realisers" || resolved.startsWith("realisers/");
  }
  // A bare or aliased specifier that walks into a realisers directory.
  return /(^|\/)realisers(\/|$)/.test(specifier);
}

function realiserImports(files: readonly SourceFile[]): RealiserImport[] {
  const out: RealiserImport[] = [];
  for (const f of files) {
    if (f.path.startsWith("realisers/")) continue;
    if (/\.test\.tsx?$/.test(f.path)) continue;
    for (const specifier of specifiersOf(f.source)) {
      if (pointsIntoRealisers(f.path, specifier)) out.push({ file: f.path, specifier });
    }
  }
  return out;
}

const offenders = (files: readonly SourceFile[]): RealiserImport[] =>
  realiserImports(files).filter((i) => i.file !== ALLOWED);

function walk(root: string, dir = root, out: SourceFile[] = []): SourceFile[] {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name !== "node_modules") walk(root, full, out);
    } else if (/\.(ts|tsx|mts|js|jsx|mjs)$/.test(entry.name)) {
      out.push({ path: posix(path.relative(root, full)), source: readFileSync(full, "utf8") });
    }
  }
  return out;
}

describe("the import graph of apps/activity/src", () => {
  const files = walk(SRC);

  it("walked the real tree", () => {
    const paths = files.map((f) => f.path);
    expect(paths).toContain("actions/dispatcher.ts");
    expect(paths).toContain("realisers/index.ts");
    expect(paths).toContain("realisers/types.ts");
    expect(paths).toContain("evidence/record.ts");
  });

  it("no module other than actions/dispatcher.ts imports a realiser module", () => {
    expect(offenders(files)).toEqual([]);
  });

  it("the check can see the one permitted import, so an empty result is not blindness", () => {
    const seen = realiserImports(files);
    expect(seen.length).toBeGreaterThan(0);
    expect(new Set(seen.map((i) => i.file))).toEqual(new Set([ALLOWED]));
    expect(seen.map((i) => i.specifier)).toContain("../realisers/index");
  });
});

describe("the check bites", () => {
  const dispatcher: SourceFile = {
    path: "actions/dispatcher.ts",
    source: 'import { createRealisers } from "../realisers/index";\n',
  };
  const realiser: SourceFile = {
    path: "realisers/index.ts",
    source: 'import type { Realiser } from "./types";\nexport * from "./highlight";\n',
  };

  it("a clean synthetic tree has no offenders", () => {
    const clean: SourceFile = {
      path: "sources/script/runner.ts",
      source: 'import { createDispatcher } from "../../actions/dispatcher";\nconst s = "realisers";\n',
    };
    expect(offenders([dispatcher, realiser, clean])).toEqual([]);
  });

  const forms: [string, string, string][] = [
    ["a named import", "sources/script/runner.ts", 'import { createRealisers } from "../../realisers/index";'],
    ["a type-only import", "surface.ts", "import type { CharacterPort } from './realisers/types';"],
    ["a default import of a sibling realiser", "main.ts", 'import highlight from "./realisers/highlight";'],
    ["a multi-line import", "actions/holds.ts", 'import {\n  createRealisers,\n  type X,\n} from "../realisers";'],
    ["a side-effect import", "main.ts", 'import "./realisers/index";'],
    ["a re-export", "actions/validate.ts", 'export * from "../realisers/types";'],
    ["a named re-export", "actions/validate.ts", 'export { createRealisers } from "../realisers/index";'],
    ["a dynamic import", "sources/rules/engine.ts", 'const m = await import("../../realisers/view");'],
    ["a require", "legacy.js", 'const r = require("./realisers/index");'],
    ["an aliased specifier", "main.ts", 'import { createRealisers } from "@hazbot/activity/src/realisers/index";'],
    ["a path that leaves and re-enters", "actions/permissions.ts", 'import x from "../actions/../realisers/index";'],
  ];
  for (const [name, file, source] of forms) {
    it(`detects ${name} from ${file}`, () => {
      const found = offenders([dispatcher, realiser, { path: file, source }]);
      expect(found).toHaveLength(1);
      expect(found[0]!.file).toBe(file);
    });
  }

  it("does not excuse a second file in actions/, nor a file merely named dispatcher.ts elsewhere", () => {
    const found = offenders([
      dispatcher,
      { path: "sources/dispatcher.ts", source: 'import { createRealisers } from "../realisers/index";' },
      { path: "actions/dispatcher-helpers.ts", source: 'import { createRealisers } from "../realisers/index";' },
    ]);
    expect(found.map((i) => i.file)).toEqual(["sources/dispatcher.ts", "actions/dispatcher-helpers.ts"]);
  });

  it("ignores test files and the realisers directory's own imports", () => {
    expect(
      offenders([
        dispatcher,
        realiser,
        { path: "realisers/highlight.ts", source: 'import type { Realiser } from "./types";' },
        { path: "realisers/highlight.test.ts", source: 'import { highlight } from "./highlight";' },
        { path: "actions/dispatcher.test.ts", source: 'import { createRealisers } from "../realisers/index";' },
      ]),
    ).toEqual([]);
  });

  // The same detection, end to end over real files on disk.
  const tmp = mkdtempSync(path.join(tmpdir(), "hazbot-import-graph-"));
  afterAll(() => rmSync(tmp, { recursive: true, force: true }));

  it("finds an offending file written into a real directory tree", () => {
    const write = (rel: string, source: string) => {
      const full = path.join(tmp, rel);
      mkdirSync(path.dirname(full), { recursive: true });
      writeFileSync(full, source);
    };
    write("actions/dispatcher.ts", dispatcher.source);
    write("realisers/index.ts", "export const createRealisers = () => ({});\n");
    write("realisers/types.ts", "export type Realiser = () => void;\n");
    write("evidence/record.ts", 'import type { X } from "@hazbot/contracts";\n');
    expect(offenders(walk(tmp))).toEqual([]);

    write("sources/model/shortcut.ts", 'import { createRealisers } from "../../realisers/index";\ncreateRealisers();\n');
    expect(offenders(walk(tmp))).toEqual([
      { file: "sources/model/shortcut.ts", specifier: "../../realisers/index" },
    ]);
  });
});
