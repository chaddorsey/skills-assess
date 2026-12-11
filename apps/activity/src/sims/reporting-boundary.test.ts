// Plan 010, unit C4: the extractors and @hazbot/reporting are for reports
// only. No source file under apps/activity/src outside a `reporting/` folder
// may import @hazbot/reporting or anything in a `reporting/` folder; test files
// (*.test.ts) are exempt. (One named exception since 2026-12-10, not an import: features/evidence-signal.ts starts
// reporting/live/worker.ts as a separate script and gets counts back; see the test of it below.) So nothing in the page, the engine, the record or the
// learner state can reach an extractor, an item or a rating.
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const SRC = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
    const p = join(dir, d.name);
    if (d.isDirectory()) return sourceFiles(p);
    return /\.(ts|tsx|mts|cts|js|mjs)$/.test(d.name) ? [p] : [];
  });
}

// "Reports only" folders: each simulation's `reporting/` (extractors, offers) and
// `sims/reporting-replay/` (the offline replay, plan 010 unit C8).
const REPORTS_ONLY = ["reporting", "reporting-replay"];
const inReportingFolder = (file: string): boolean => relative(SRC, file).split(sep).some((part) => REPORTS_ONLY.includes(part));
const isTest = (file: string): boolean => /\.test\.[cm]?[jt]sx?$/.test(file);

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

function reachesReporting(file: string, spec: string): boolean {
  if (/^@hazbot\/reporting(\/|$)/.test(spec)) return true;
  if (spec.startsWith(".")) return inReportingFolder(resolve(dirname(file), spec));
  return false;
}

describe("only reports reach the extractors", () => {
  it("the scanner catches each form of import (so the next test can fail)", () => {
    const file = join(SRC, "engine", "x.ts");
    const pkg = "@hazbot/" + "reporting";
    const text = [
      `import { DESCRIPTORS } from "${pkg}";`,
      `import type { X } from "../sims/wildfire-model/report` + `ing/extractor";`,
      `const m = await import("../sims/flooding-model/report` + `ing/extractor");`,
      `export * from "${pkg}";`,
      `import { deriveFacts } from "./facts";`,
    ].join("\n");
    expect(specifiers(text).filter((s) => reachesReporting(file, s))).toHaveLength(4);
  });

  it("no non-test file outside a reporting/ folder imports @hazbot/reporting or a reporting/ folder", () => {
    const files = sourceFiles(SRC).filter((f) => !inReportingFolder(f) && !isTest(f));
    expect(files.length).toBeGreaterThan(50);
    const hits = files.flatMap((f) =>
      specifiers(readFileSync(f, "utf8"))
        .filter((s) => reachesReporting(f, s))
        .map((s) => `${relative(SRC, f)}: ${s}`),
    );
    expect(hits).toEqual([]);
  });

  // The owner, 2026-12-10 (the evidence signal, features/evidence-signal.ts): the page shows that the record gained a
  // piece of evidence. ONE page module starts the reporting layer's worker (reporting/live/worker.ts) as a separate
  // script, by URL, and gets back counts only. That is the one named exception; a `new URL(...)` is not an import, so
  // the test above does not see it, and this test keeps it to that one file and that one worker.
  it("only features/evidence-signal.ts starts a reporting worker, and only reporting/live/worker.ts", () => {
    const files = sourceFiles(SRC).filter((f) => !inReportingFolder(f) && !isTest(f));
    const urls = files.flatMap((f) =>
      [...readFileSync(f, "utf8").matchAll(/new\s+URL\(\s*(['"`])([^'"`]+)\1\s*,\s*import\.meta\.url\s*\)/g)]
        .filter((m) => reachesReporting(f, m[2]!))
        .map((m) => `${relative(SRC, f)}: ${m[2]}`),
    );
    expect(urls).toEqual([`${join("features", "evidence-signal.ts")}: ../reporting/live/worker.ts`]);
    // What crosses back is two counts (reporting/live/worker.ts SignalReply).
    const reply = /export interface SignalReply \{([^}]*)\}/.exec(readFileSync(join(SRC, "reporting", "live", "worker.ts"), "utf8"))![1]!;
    expect([...reply.matchAll(/readonly (\w+): (\w+);/g)].map((m) => `${m[1]}:${m[2]}`)).toEqual(["fresh:number", "total:number"]);
  });

  it("the extractors exist where this test looks for them", () => {
    const reporting = sourceFiles(SRC).filter((f) => inReportingFolder(f) && !isTest(f)).map((f) => relative(SRC, f));
    expect(reporting).toEqual(
      expect.arrayContaining([
        join("sims", "wildfire-model", "reporting", "extractor.ts"),
        join("sims", "flooding-model", "reporting", "extractor.ts"),
        join("sims", "wildfire-model", "reporting", "offers.ts"),
        join("sims", "flooding-model", "reporting", "offers.ts"),
        join("sims", "reporting-replay", "replay.ts"),
        join("sims", "reporting-replay", "fixtures.ts"),
      ]),
    );
  });

  it("a file in sims/reporting-replay/ is treated as reports only (so nothing outside can import it)", () => {
    const outside = join(SRC, "main.ts");
    expect(reachesReporting(outside, "./sims/reporting-replay/replay")).toBe(true);
    expect(reachesReporting(outside, "./sims/wildfire-model/reporting/offers")).toBe(true);
    expect(reachesReporting(outside, "./sims/wildfire-model/adapter")).toBe(false);
  });
});
