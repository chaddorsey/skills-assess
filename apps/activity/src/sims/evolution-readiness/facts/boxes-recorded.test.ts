// Plan 030 EP: the per-box readers (./boxes.ts) on REAL recorded runs: the records e2e/ie1-evo-intro.spec.ts wrote from
// the browser (fixtures/evolution-readiness/intro-ep-<page>.json; the model's own per-box state in the data of each
// ModelStarted / ModelStopped / ModelReset). Read only: no test writes them.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { EvidenceEntry } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { deriveErFacts } from "./fold";
import { erBoxesIntroReader, erBoxesOnPage } from "./boxes";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..", "..", "..", "..");
const load = (page: string): readonly EvidenceEntry[] => JSON.parse(readFileSync(join(ROOT, "fixtures", "evolution-readiness", `intro-ep-${page}.json`), "utf8")).entries;
const startsOn = (es: readonly EvidenceEntry[], page: string) => deriveErFacts(es, page).runs.map((r) => r.startedSeq);

describe("plan 030 EP: the per-box readers on the browser's recorded runs", () => {
  it("a1p4, run 2 (leaf size 1 in box 1, size 5 in box 3, size 9 in boxes 5 and 1; paused at tick 140): each size flowers in its own box, size 9 is gone from box 1 -> 001, 002, 005, 006 supported; 007, 008 discounted; 004 not", () => {
    const es = load("a1p4");
    const [run1, run2] = startsOn(es, "a1p4");
    // Run 1: one young plant, nothing settled.
    expect(erBoxesIntroReader(es, "a1p4", run1!, null)).toEqual([]);
    expect(erBoxesIntroReader(es, "a1p4", run2!, null)).toEqual(["ST-E-001", "ST-E-002", "ST-E-005", "ST-E-006", "ST-E-007", "ST-E-008"]);
    const pieces = erBoxesOnPage(deriveErFacts(es, "a1p4")).filter((p) => p.run === 2);
    expect(pieces.find((p) => p.claim === "ST-E-007")!.detail.join(" ")).toMatch(/size 9/);
  });

  it("a1p3, run 2 (two seeds each in boxes 1, 2 and 3; paused at tick 140): box 1 flowering, box 2 grown without flowers, box 3 gone (no cell left) -> 001, 002 supported, 004 discounted; the intro triad IE-1 was chosen by this saved run", () => {
    const es = load("a1p3");
    const [run1, run2] = startsOn(es, "a1p3");
    expect(erBoxesIntroReader(es, "a1p3", run1!, null)).toEqual([]);
    expect(erBoxesIntroReader(es, "a1p3", run2!, null)).toEqual(["ST-E-001", "ST-E-002", "ST-E-004"]);
    const support = es.find((e) => e.kind === "support" && (e as { decisionKey?: string }).decisionKey?.startsWith("intro:"));
    expect((support as { decisionKey: string }).decisionKey).toMatch(new RegExp(`^intro:IE-1:run:[^:]+:${run2}$`));
  });
});

