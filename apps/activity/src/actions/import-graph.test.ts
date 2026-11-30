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

// ---- engine/facts/ (plan Unit E3, KE5): facts are pure folds over the record.
// Every module reachable from a non-test file under engine/facts/ by relative
// imports must import nothing from realisers/ or features/, nothing from the
// bridge (@hazbot/sim-host, or any path through a `bridge` directory), and
// must not touch the DOM or a clock.

const FACTS_DIR = "engine/facts/";
const FORBIDDEN_FOR_FACTS = [
  /(^|\/)realisers(\/|$)/,
  /(^|\/)features(\/|$)/,
  /(^|\/)bridge(\/|$)/,
  /^@hazbot\/sim-host(\/|$)/,
  /^@hazbot\/stage(\/|$)/,
];
const DOM_OR_CLOCK =
  /\b(window|document|navigator|localStorage|sessionStorage|HTMLElement|requestAnimationFrame|performance\.now|Date\.now|Math\.random)\b|new Date\(/;
const isTest = (p: string) => /\.test\.tsx?$/.test(p);

interface ResolvedImport {
  readonly file: string;
  readonly specifier: string;
  // Relative specifiers resolved against src; others as written.
  readonly resolved: string;
}

// The imports of every file reachable from engine/facts/ (non-test) through
// relative imports.
function factsClosure(files: readonly SourceFile[]): { reached: Set<string>; imports: ResolvedImport[] } {
  const byPath = new Map(files.map((f) => [f.path, f]));
  const find = (p: string) => byPath.get(p) ?? byPath.get(`${p}.ts`) ?? byPath.get(`${p}/index.ts`);
  const queue = files.filter((f) => f.path.startsWith(FACTS_DIR) && !isTest(f.path)).map((f) => f.path);
  const reached = new Set(queue);
  const imports: ResolvedImport[] = [];
  while (queue.length > 0) {
    const file = queue.shift()!;
    for (const specifier of specifiersOf(byPath.get(file)!.source)) {
      const relative = specifier.startsWith(".");
      const resolved = relative
        ? posix(path.posix.normalize(path.posix.join(path.posix.dirname(file), specifier)))
        : specifier;
      imports.push({ file, specifier, resolved });
      const target = relative ? find(resolved) : undefined;
      if (target && !reached.has(target.path)) {
        reached.add(target.path);
        queue.push(target.path);
      }
    }
  }
  return { reached, imports };
}

function factsOffences(files: readonly SourceFile[]): string[] {
  const { reached, imports } = factsClosure(files);
  const offences = imports
    .filter((i) => FORBIDDEN_FOR_FACTS.some((re) => re.test(i.resolved)))
    .map((i) => `${i.file} imports ${i.specifier}`);
  for (const p of reached) {
    const source = files.find((f) => f.path === p)?.source ?? "";
    // Comments may name these words; code may not.
    const code = source.replace(/\/\*[^]*?\*\//g, "").replace(/(^|[^:"'])\/\/.*$/gm, "$1");
    const m = DOM_OR_CLOCK.exec(code);
    if (m) offences.push(`${p} uses ${m[0]}`);
  }
  return offences;
}

describe("engine/facts imports nothing from realisers/, features/, the bridge or the DOM", () => {
  const files = walk(SRC);

  it("walked the facts modules and what they import", () => {
    const { reached } = factsClosure(files);
    expect(reached).toContain("engine/facts/index.ts");
    expect(reached).toContain("engine/facts/coding.ts");
    // The fold shares the record's run tracker and entry upgrade.
    expect(reached).toContain("evidence/runs.ts");
    expect(reached).toContain("evidence/upgrade.ts");
  });

  it("no offence in the real tree", () => {
    expect(factsOffences(files)).toEqual([]);
  });

  describe("the check bites", () => {
    const base: SourceFile[] = [
      { path: "engine/facts/index.ts", source: 'import { x } from "./helper";\n' },
      { path: "engine/facts/helper.ts", source: 'import { upgradeEntry } from "../../evidence/upgrade";\n' },
      { path: "evidence/upgrade.ts", source: "export const upgradeEntry = 1; // window is mentioned in a comment\n" },
    ];

    it("a clean synthetic tree has no offence", () => {
      expect(factsOffences(base)).toEqual([]);
    });

    const bad: [string, string, string][] = [
      ["a realiser", "engine/facts/helper.ts", 'import { createRealisers } from "../../realisers/index";'],
      ["a feature", "engine/facts/helper.ts", 'import { mountThinking } from "../../features/thinking";'],
      ["the sim-host package", "engine/facts/helper.ts", 'import type { Bridge } from "@hazbot/sim-host";'],
      ["a bridge directory", "engine/facts/helper.ts", 'import { graph } from "../../bridge/graph";'],
      ["the DOM", "engine/facts/helper.ts", "const w = window.innerWidth;"],
      ["a clock", "engine/facts/helper.ts", "const t = Date.now();"],
      ["a feature, one hop away", "evidence/upgrade.ts", 'export * from "../features/actions";'],
      ["the DOM, one hop away", "evidence/upgrade.ts", "export const el = document.body;"],
    ];
    for (const [name, p, source] of bad) {
      it(`catches ${name}`, () => {
        const tree = base.map((f) => (f.path === p ? { path: p, source: f.source + source + "\n" } : f));
        expect(factsOffences(tree)).toHaveLength(1);
      });
    }
  });
});

// ---- engine/state/ (plan Unit E5): the learner state is a pure fold over the
// record and the facts, under the same rule as facts. The same walk and the
// same forbidden list, started from engine/state/ (which reaches engine/facts/
// through its imports, so both are checked again on the way).

const STATE_DIR = "engine/state/";

function closureFrom(dir: string, files: readonly SourceFile[]): { reached: Set<string>; imports: ResolvedImport[] } {
  const byPath = new Map(files.map((f) => [f.path, f]));
  const find = (p: string) => byPath.get(p) ?? byPath.get(`${p}.ts`) ?? byPath.get(`${p}/index.ts`);
  const queue = files.filter((f) => f.path.startsWith(dir) && !isTest(f.path)).map((f) => f.path);
  const reached = new Set(queue);
  const imports: ResolvedImport[] = [];
  while (queue.length > 0) {
    const file = queue.shift()!;
    for (const specifier of specifiersOf(byPath.get(file)!.source)) {
      const relative = specifier.startsWith(".");
      const resolved = relative
        ? posix(path.posix.normalize(path.posix.join(path.posix.dirname(file), specifier)))
        : specifier;
      imports.push({ file, specifier, resolved });
      const target = relative ? find(resolved) : undefined;
      if (target && !reached.has(target.path)) {
        reached.add(target.path);
        queue.push(target.path);
      }
    }
  }
  return { reached, imports };
}

function offencesFrom(dir: string, files: readonly SourceFile[]): string[] {
  const { reached, imports } = closureFrom(dir, files);
  const offences = imports
    .filter((i) => FORBIDDEN_FOR_FACTS.some((re) => re.test(i.resolved)))
    .map((i) => `${i.file} imports ${i.specifier}`);
  for (const p of reached) {
    const source = files.find((f) => f.path === p)?.source ?? "";
    const code = source.replace(/\/\*[^]*?\*\//g, "").replace(/(^|[^:"'])\/\/.*$/gm, "$1");
    const m = DOM_OR_CLOCK.exec(code);
    if (m) offences.push(`${p} uses ${m[0]}`);
  }
  return offences;
}

describe("engine/state imports nothing from realisers/, features/, the bridge or the DOM", () => {
  const files = walk(SRC);

  it("walked the state modules and what they import", () => {
    const { reached } = closureFrom(STATE_DIR, files);
    for (const p of ["index", "process", "reasoning", "claim", "noticing", "evidence", "merge", "pages", "seqs"]) {
      expect(reached).toContain(`engine/state/${p}.ts`);
    }
    // It reads facts' bearing and the record's entry upgrade.
    expect(reached).toContain("engine/facts/thinking.ts");
    expect(reached).toContain("evidence/upgrade.ts");
  });

  it("no offence in the real tree", () => {
    expect(offencesFrom(STATE_DIR, files)).toEqual([]);
  });

  describe("the check bites", () => {
    const base: SourceFile[] = [
      { path: "engine/state/index.ts", source: 'import { x } from "./helper";\n' },
      { path: "engine/state/helper.ts", source: 'import { bearingOf } from "../facts/thinking";\n' },
      { path: "engine/facts/thinking.ts", source: "export const bearingOf = 1; // document is mentioned in a comment\n" },
    ];

    it("a clean synthetic tree has no offence", () => {
      expect(offencesFrom(STATE_DIR, base)).toEqual([]);
    });

    const bad: [string, string, string][] = [
      ["a realiser", "engine/state/helper.ts", 'import { createRealisers } from "../../realisers/index";'],
      ["a feature", "engine/state/helper.ts", 'import { mountThinking } from "../../features/thinking";'],
      ["the sim-host package", "engine/state/helper.ts", 'import type { Bridge } from "@hazbot/sim-host";'],
      ["the stage package", "engine/state/helper.ts", 'import { createStage } from "@hazbot/stage";'],
      ["a bridge directory", "engine/state/helper.ts", 'import { graph } from "../../bridge/graph";'],
      ["the DOM", "engine/state/helper.ts", "const w = window.innerWidth;"],
      ["a clock", "engine/state/helper.ts", "const t = new Date();"],
      ["a feature, one hop away in facts", "engine/facts/thinking.ts", 'export * from "../../features/actions";'],
      ["a clock, one hop away in facts", "engine/facts/thinking.ts", "export const t = Date.now();"],
    ];
    for (const [name, p, source] of bad) {
      it(`catches ${name}`, () => {
        const tree = base.map((f) => (f.path === p ? { path: p, source: f.source + source + "\n" } : f));
        expect(offencesFrom(STATE_DIR, tree)).toHaveLength(1);
      });
    }
  });
});

// ---- engine/ladder/ (plan Unit E6): the ladder talks to the world only
// through injected ports (dispatch, append, subscribe, now, schedule). The same
// walk and forbidden list as facts and state, and in addition: no import from
// actions/ (the dispatcher reaches the realisers; the ladder is handed
// `dispatch`) and no timer of its own (setTimeout / setInterval — time is the
// injected scheduler, so the ladder is deterministic under a fake clock).

const LADDER_DIR = "engine/ladder/";
const FORBIDDEN_FOR_LADDER = [...FORBIDDEN_FOR_FACTS, /(^|\/)actions(\/|$)/];
const TIMERS = /\b(setTimeout|setInterval|clearTimeout|clearInterval|setImmediate|queueMicrotask)\b/;

function ladderOffences(files: readonly SourceFile[]): string[] {
  const { reached, imports } = closureFrom(LADDER_DIR, files);
  const offences = imports
    .filter((i) => FORBIDDEN_FOR_LADDER.some((re) => re.test(i.resolved)))
    .map((i) => `${i.file} imports ${i.specifier}`);
  for (const p of reached) {
    const source = files.find((f) => f.path === p)?.source ?? "";
    const code = source.replace(/\/\*[^]*?\*\//g, "").replace(/(^|[^:"'])\/\/.*$/gm, "$1");
    const m = DOM_OR_CLOCK.exec(code) ?? TIMERS.exec(code);
    if (m) offences.push(`${p} uses ${m[0]}`);
  }
  return offences;
}

describe("engine/ladder imports nothing from realisers/, features/, actions/, the bridge, the DOM or a clock", () => {
  const files = walk(SRC);

  it("walked the ladder modules and what they import", () => {
    const { reached } = closureFrom(LADDER_DIR, files);
    for (const p of ["index", "ports", "targets", "episode", "assist", "fade", "budget"]) {
      expect(reached).toContain(`engine/ladder/${p}.ts`);
    }
    // It shares the record's run tracker.
    expect(reached).toContain("evidence/runs.ts");
  });

  it("no offence in the real tree", () => {
    expect(ladderOffences(files)).toEqual([]);
  });

  describe("the check bites", () => {
    const base: SourceFile[] = [
      { path: "engine/ladder/index.ts", source: 'import { x } from "./episode";\n' },
      { path: "engine/ladder/episode.ts", source: 'import { createRunTracker } from "../../evidence/runs";\n' },
      { path: "evidence/runs.ts", source: "export const createRunTracker = 1; // setTimeout is mentioned in a comment\n" },
    ];

    it("a clean synthetic tree has no offence", () => {
      expect(ladderOffences(base)).toEqual([]);
    });

    const bad: [string, string, string][] = [
      ["a realiser", "engine/ladder/episode.ts", 'import { createRealisers } from "../../realisers/index";'],
      ["a feature", "engine/ladder/episode.ts", 'import { mountThinking } from "../../features/thinking";'],
      ["the dispatcher", "engine/ladder/episode.ts", 'import type { DispatchHandle } from "../../actions/dispatcher";'],
      ["the sim-host package", "engine/ladder/episode.ts", 'import type { Bridge } from "@hazbot/sim-host";'],
      ["the stage package", "engine/ladder/episode.ts", 'import { createStage } from "@hazbot/stage";'],
      ["a bridge directory", "engine/ladder/episode.ts", 'import { graph } from "../../bridge/graph";'],
      ["the DOM", "engine/ladder/episode.ts", "const w = document.body;"],
      ["a clock", "engine/ladder/episode.ts", "const t = Date.now();"],
      ["a timer", "engine/ladder/episode.ts", "setTimeout(() => {}, 10);"],
      ["a timer, one hop away", "evidence/runs.ts", "export const i = setInterval(() => {}, 10);"],
    ];
    for (const [name, p, source] of bad) {
      it(`catches ${name}`, () => {
        const tree = base.map((f) => (f.path === p ? { path: p, source: f.source + source + "\n" } : f));
        expect(ladderOffences(tree)).toHaveLength(1);
      });
    }
  });
});

// ---- engine/policy/ and engine/index.ts (plan Unit E7) ---------------------------
// The policy is PURE: the facts-and-state rule (nothing from realisers/,
// features/, the bridge, the DOM or a clock) and, beyond it, nothing from the
// ladder or actions/ and no timer — it only decides. engine/index.ts assembles
// the engine and may import the ladder, facts, state and policy, but never
// realisers/ (the single gate), features/ (the DOM), actions/ (it is handed
// `dispatch`), the bridge, the DOM, a clock or a timer: time and the world are
// injected, so it runs under a fake clock.

const POLICY_DIR = "engine/policy/";
const ENGINE_INDEX = "engine/index.ts";
const FORBIDDEN_FOR_POLICY = [...FORBIDDEN_FOR_LADDER, /(^|\/)ladder(\/|$)/];

function closureOf(start: (p: string) => boolean, files: readonly SourceFile[]): { reached: Set<string>; imports: ResolvedImport[] } {
  const byPath = new Map(files.map((f) => [f.path, f]));
  const find = (p: string) => byPath.get(p) ?? byPath.get(`${p}.ts`) ?? byPath.get(`${p}/index.ts`);
  const queue = files.filter((f) => start(f.path) && !isTest(f.path)).map((f) => f.path);
  const reached = new Set(queue);
  const imports: ResolvedImport[] = [];
  while (queue.length > 0) {
    const file = queue.shift()!;
    for (const specifier of specifiersOf(byPath.get(file)!.source)) {
      const relative = specifier.startsWith(".");
      const resolved = relative
        ? posix(path.posix.normalize(path.posix.join(path.posix.dirname(file), specifier)))
        : specifier;
      imports.push({ file, specifier, resolved });
      const target = relative ? find(resolved) : undefined;
      if (target && !reached.has(target.path)) {
        reached.add(target.path);
        queue.push(target.path);
      }
    }
  }
  return { reached, imports };
}

function engineOffences(start: (p: string) => boolean, forbidden: readonly RegExp[], files: readonly SourceFile[]): string[] {
  const { reached, imports } = closureOf(start, files);
  const offences = imports.filter((i) => forbidden.some((re) => re.test(i.resolved))).map((i) => `${i.file} imports ${i.specifier}`);
  for (const p of reached) {
    const source = files.find((f) => f.path === p)?.source ?? "";
    const code = source.replace(/\/\*[^]*?\*\//g, "").replace(/(^|[^:"'])\/\/.*$/gm, "$1");
    const m = DOM_OR_CLOCK.exec(code) ?? TIMERS.exec(code);
    if (m) offences.push(`${p} uses ${m[0]}`);
  }
  return offences;
}
const policyOffences = (files: readonly SourceFile[]) => engineOffences((p) => p.startsWith(POLICY_DIR), FORBIDDEN_FOR_POLICY, files);
const indexOffences = (files: readonly SourceFile[]) => engineOffences((p) => p === ENGINE_INDEX, FORBIDDEN_FOR_LADDER, files);

describe("engine/policy is pure: nothing from realisers/, features/, actions/, the ladder, the bridge, the DOM, a clock or a timer", () => {
  const files = walk(SRC);

  it("walked the policy modules", () => {
    const { reached } = closureOf((p) => p.startsWith(POLICY_DIR), files);
    expect(reached).toContain("engine/policy/causal.ts");
    expect(reached).toContain("engine/policy/words.ts");
    // It reaches nothing else in the app: only the contracts package.
    expect([...reached].sort()).toEqual(["engine/policy/causal.ts", "engine/policy/words.ts"]);
  });

  it("no offence in the real tree", () => {
    expect(policyOffences(files)).toEqual([]);
  });

  describe("the check bites", () => {
    const base: SourceFile[] = [
      { path: "engine/policy/causal.ts", source: 'import { WORDS } from "./words";\n' },
      { path: "engine/policy/words.ts", source: "export const WORDS = 1; // Date.now is mentioned in a comment\n" },
    ];
    it("a clean synthetic tree has no offence", () => {
      expect(policyOffences(base)).toEqual([]);
    });
    const bad: [string, string, string][] = [
      ["a realiser", "engine/policy/causal.ts", 'import { createRealisers } from "../../realisers/index";'],
      ["a feature", "engine/policy/causal.ts", 'import { mountThinking } from "../../features/thinking";'],
      ["the dispatcher", "engine/policy/causal.ts", 'import type { DispatchHandle } from "../../actions/dispatcher";'],
      ["the ladder", "engine/policy/causal.ts", 'import { createLadder } from "../ladder/index";'],
      ["the sim-host package", "engine/policy/causal.ts", 'import type { Bridge } from "@hazbot/sim-host";'],
      ["the DOM", "engine/policy/causal.ts", "const w = document.body;"],
      ["a clock", "engine/policy/causal.ts", "const t = Date.now();"],
      ["a timer", "engine/policy/causal.ts", "setTimeout(() => {}, 10);"],
      ["a clock, one hop away", "engine/policy/words.ts", "export const t = new Date();"],
    ];
    for (const [name, p, source] of bad) {
      it(`catches ${name}`, () => {
        const tree = base.map((f) => (f.path === p ? { path: p, source: f.source + source + "\n" } : f));
        expect(policyOffences(tree)).toHaveLength(1);
      });
    }
  });
});

describe("engine/index.ts imports nothing from realisers/, features/, actions/, the bridge, the DOM, a clock or a timer", () => {
  const files = walk(SRC);

  it("walked the engine: ladder, facts, state and policy are all reached from it", () => {
    const { reached } = closureOf((p) => p === ENGINE_INDEX, files);
    for (const p of ["engine/index.ts", "engine/ladder/index.ts", "engine/facts/index.ts", "engine/state/index.ts", "engine/policy/causal.ts", "engine/policy/words.ts"]) {
      expect(reached).toContain(p);
    }
  });

  it("no offence in the real tree", () => {
    expect(indexOffences(files)).toEqual([]);
  });

  it("the one module that mounts the engine on the DOM is features/engine.ts", () => {
    const importers = files
      .filter((f) => !isTest(f.path) && !f.path.startsWith("engine/"))
      .filter((f) => specifiersOf(f.source).some((s) => /(^|\/)engine\/index$/.test(posix(path.posix.normalize(path.posix.join(path.posix.dirname(f.path), s))))))
      .map((f) => f.path);
    expect(importers).toEqual(["features/engine.ts"]);
  });

  describe("the check bites", () => {
    const base: SourceFile[] = [
      { path: "engine/index.ts", source: 'import { createLadder } from "./ladder/index";\nimport { decide } from "./policy/causal";\n' },
      { path: "engine/ladder/index.ts", source: "export const createLadder = 1;\n" },
      { path: "engine/policy/causal.ts", source: "export const decide = 1; // window is mentioned in a comment\n" },
    ];
    it("a clean synthetic tree has no offence", () => {
      expect(indexOffences(base)).toEqual([]);
    });
    const bad: [string, string, string][] = [
      ["a realiser", "engine/index.ts", 'import { createRealisers } from "../realisers/index";'],
      ["a feature", "engine/index.ts", 'import { mountThinking } from "../features/thinking";'],
      ["the dispatcher", "engine/index.ts", 'import { createDispatcher } from "../actions/dispatcher";'],
      ["the sim-host package", "engine/index.ts", 'import type { Bridge } from "@hazbot/sim-host";'],
      ["the DOM", "engine/index.ts", "const w = window.innerWidth;"],
      ["a clock", "engine/index.ts", "const t = Date.now();"],
      ["a timer", "engine/index.ts", "const t = setTimeout(() => {}, 10);"],
      ["a realiser, one hop away", "engine/ladder/index.ts", 'export * from "../../realisers/index";'],
    ];
    for (const [name, p, source] of bad) {
      it(`catches ${name}`, () => {
        const tree = base.map((f) => (f.path === p ? { path: p, source: f.source + source + "\n" } : f));
        expect(indexOffences(tree)).toHaveLength(1);
      });
    }
  });
});

// ---- engine/external/ (plan Unit E8, KE10): the external source reads the
// snapshot and answers with a proposal. Everything it does toward the student
// goes through the dispatcher it is handed, so: nothing from realisers/,
// features/ (the DOM is mounted only by features/engine.ts, which imports
// this), the bridge or the other packages; of actions/ only the pure
// validate.ts and permissions.ts (never the dispatcher); no DOM, no clock, no
// timer; and no way to reach a network (fetch, XMLHttpRequest, WebSocket,
// EventSource, sendBeacon, a dynamic import). Test support (*.testkit.ts) is
// not walked; it is imported only by tests.

const EXTERNAL_DIR = "engine/external/";
const isTestkit = (p: string) => /\.testkit\.tsx?$/.test(p);
const NETWORK = /\b(fetch|XMLHttpRequest|WebSocket|EventSource|sendBeacon|importScripts)\b|\bimport\s*\(/;
const PURE_ACTIONS = /(^|\/)actions\/(validate|permissions)$/;

function externalOffences(files: readonly SourceFile[]): string[] {
  const live = files.filter((f) => !isTestkit(f.path));
  const { reached, imports } = closureOf((p) => p.startsWith(EXTERNAL_DIR), live);
  const offences = imports
    .filter((i) => FORBIDDEN_FOR_FACTS.some((re) => re.test(i.resolved)) || (/(^|\/)actions(\/|$)/.test(i.resolved) && !PURE_ACTIONS.test(i.resolved)))
    .map((i) => `${i.file} imports ${i.specifier}`);
  for (const p of reached) {
    const source = live.find((f) => f.path === p)?.source ?? "";
    const code = source.replace(/\/\*[^]*?\*\//g, "").replace(/(^|[^:"'])\/\/.*$/gm, "$1");
    const m = DOM_OR_CLOCK.exec(code) ?? TIMERS.exec(code) ?? NETWORK.exec(code);
    if (m) offences.push(`${p} uses ${m[0]}`);
  }
  return offences;
}

describe("engine/external imports no realiser, feature, bridge or dispatcher, and touches no DOM, clock, timer or network", () => {
  const files = walk(SRC);

  it("walked the external modules, and the pure validators it reuses", () => {
    const { reached } = closureOf((p) => p.startsWith(EXTERNAL_DIR) && !isTestkit(p), files.filter((f) => !isTestkit(f.path)));
    for (const p of ["propose", "snapshot", "snapshot-schema", "rules", "recorded", "library", "index"]) {
      expect(reached).toContain(`engine/external/${p}.ts`);
    }
    expect(reached).toContain("actions/validate.ts");
    expect(reached).toContain("actions/permissions.ts");
    expect(reached).not.toContain("actions/dispatcher.ts");
  });

  it("no offence in the real tree", () => {
    expect(externalOffences(files)).toEqual([]);
  });

  it("only features/engine.ts mounts the external interface", () => {
    const importers = files
      .filter((f) => !isTest(f.path) && !isTestkit(f.path) && !f.path.startsWith("engine/"))
      .filter((f) => specifiersOf(f.source).some((s) => /(^|\/)engine\/external\//.test(posix(path.posix.normalize(path.posix.join(path.posix.dirname(f.path), s))))))
      .map((f) => f.path);
    expect(importers).toEqual(["features/engine.ts"]);
  });

  describe("the check bites", () => {
    const base: SourceFile[] = [
      { path: "engine/external/propose.ts", source: 'import { validateAction } from "../../actions/validate";\nimport { x } from "./rules";\n' },
      { path: "engine/external/rules.ts", source: "export const x = 1; // fetch and window are mentioned in a comment\n" },
      { path: "actions/validate.ts", source: "export const validateAction = 1;\n" },
    ];
    it("a clean synthetic tree has no offence", () => {
      expect(externalOffences(base)).toEqual([]);
    });
    const bad: [string, string, string][] = [
      ["a realiser", "engine/external/propose.ts", 'import { createRealisers } from "../../realisers/index";'],
      ["a feature", "engine/external/propose.ts", 'import { mountEngine } from "../../features/engine";'],
      ["the dispatcher", "engine/external/propose.ts", 'import { createDispatcher } from "../../actions/dispatcher";'],
      ["the sim-host package", "engine/external/propose.ts", 'import type { Bridge } from "@hazbot/sim-host";'],
      ["the DOM", "engine/external/rules.ts", "const w = window.location;"],
      ["a clock", "engine/external/rules.ts", "const t = Date.now();"],
      ["a timer", "engine/external/rules.ts", "setTimeout(() => {}, 10);"],
      ["fetch", "engine/external/rules.ts", 'const r = fetch("https://example.com");'],
      ["XMLHttpRequest", "engine/external/rules.ts", "const x = new XMLHttpRequest();"],
      ["a WebSocket", "engine/external/rules.ts", 'const s = new WebSocket("wss://example.com");'],
      ["a dynamic import", "engine/external/rules.ts", 'const m = await import("https://example.com/x.js");'],
      ["the DOM, one hop away", "actions/validate.ts", "export const el = document.body;"],
    ];
    for (const [name, p, source] of bad) {
      it(`catches ${name}`, () => {
        const tree = base.map((f) => (f.path === p ? { path: p, source: f.source + source + "\n" } : f));
        expect(externalOffences(tree)).toHaveLength(1);
      });
    }
  });
});

// ---- sims/ (plan 004, unit S1): nothing under sims/ realises an action. An
// adapter is tables and readers that consumers are handed; it must not reach
// the code that acts toward the student. So every module reachable from a
// non-test file under sims/ by relative imports imports nothing from
// realisers/ (the realisers), actions/dispatcher (which calls them),
// features/ (where realiser ports are built and the DOM is mounted), or the
// stage package (the character itself).

const SIMS_DIR = "sims/";
const FORBIDDEN_FOR_SIMS = [
  /(^|\/)realisers(\/|$)/,
  /(^|\/)actions\/dispatcher$/,
  /(^|\/)features(\/|$)/,
  /^@hazbot\/stage(\/|$)/,
];

const simsOffences = (files: readonly SourceFile[]): string[] =>
  closureOf((p) => p.startsWith(SIMS_DIR), files)
    .imports.filter((i) => FORBIDDEN_FOR_SIMS.some((re) => re.test(i.resolved)))
    .map((i) => `${i.file} imports ${i.specifier}`);

describe("nothing under sims/ realises an action", () => {
  const files = walk(SRC);

  it("walked the sims modules and what they import", () => {
    const { reached } = closureOf((p) => p.startsWith(SIMS_DIR), files);
    expect(reached).toContain("sims/index.ts");
    expect(reached).toContain("sims/wildfire-model/adapter.ts");
    expect(reached).toContain("evidence/runs.ts");
    expect(reached).toContain("actions/predicates.ts");
  });

  it("no offence in the real tree", () => {
    expect(simsOffences(files)).toEqual([]);
  });

  describe("the check bites", () => {
    const base: SourceFile[] = [
      { path: "sims/index.ts", source: 'import { wildfireAdapter } from "./wildfire-model/adapter";\n' },
      { path: "sims/wildfire-model/adapter.ts", source: 'import { createRunTracker } from "../../evidence/runs";\n' },
      { path: "evidence/runs.ts", source: 'import type { RunRecord } from "@hazbot/contracts";\n' },
    ];
    it("a clean synthetic tree has no offence", () => {
      expect(simsOffences(base)).toEqual([]);
    });
    const bad: [string, string, string][] = [
      ["a realiser", "sims/wildfire-model/adapter.ts", 'import { createRealisers } from "../../realisers/index";'],
      ["the dispatcher", "sims/wildfire-model/adapter.ts", 'import type { Dispatcher } from "../../actions/dispatcher";'],
      ["a feature", "sims/wildfire-model/adapter.ts", 'import { mountActions } from "../../features/actions";'],
      ["the stage package", "sims/index.ts", 'import { createStage } from "@hazbot/stage";'],
      ["a dynamic import of a feature", "sims/index.ts", 'const m = await import("../features/engine");'],
      ["a realiser, one hop away", "evidence/runs.ts", 'export * from "../realisers/index";'],
    ];
    for (const [name, p, source] of bad) {
      it(`catches ${name}`, () => {
        const tree = base.map((f) => (f.path === p ? { path: p, source: f.source + source + "\n" } : f));
        expect(simsOffences(tree)).toHaveLength(1);
      });
    }
    it("does not walk test files under sims/", () => {
      const tree = [...base, { path: "sims/wildfire-model/adapter.test.ts", source: 'import { mountActions } from "../../features/actions";\n' }];
      expect(simsOffences(tree)).toEqual([]);
    });
  });
});
