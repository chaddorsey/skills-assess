// Frameworks and their indicators as data (design rule 1), checked against the
// generated rubric and the authored stores they were copied from.
import { readFileSync } from "node:fs";
import { CRITICAL_THINKING_RUBRIC } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import {
  ABOUT_LABELS,
  CLAIM_KINDS,
  CRITICAL_THINKING,
  EVIDENCE_ITEM_KINDS,
  FRAMEWORKS,
  SYSTEMS_REASONING,
  allIndicators,
  indicatorProblem,
  type Indicator,
} from "./index";

const STORE = new URL("../../../docs/pedagogy/store/authored/", import.meta.url);
const ctEvidence = JSON.parse(readFileSync(new URL("ct-evidence.json", STORE), "utf8")) as {
  frameworks: Record<string, { has_levels: boolean; entries: { id: string; name: string }[] }>;
  evidence_kinds: { id: string; name: string }[];
};
const claimKinds = JSON.parse(readFileSync(new URL("claim-kinds.json", STORE), "utf8")) as {
  kinds: Record<string, unknown>;
  unclassified_about: Record<string, unknown>;
};

describe("frameworks are data", () => {
  it("every indicator carries its framework's id", () => {
    for (const f of FRAMEWORKS) {
      for (const i of f.indicators as readonly Indicator[]) expect(i.framework).toBe(f.id);
    }
    for (const ref of allIndicators()) expect(indicatorProblem(ref)).toBeNull();
  });

  it("critical thinking has 9 indicators and levels; systems reasoning has 6 and none", () => {
    expect(CRITICAL_THINKING.indicators).toHaveLength(9);
    expect(SYSTEMS_REASONING.indicators).toHaveLength(6);
    expect(CRITICAL_THINKING.hasLevels).toBe(true);
    expect(CRITICAL_THINKING.levels).toEqual(["Exploring", "Analyzing", "Integrating", "Extending"]);
    expect(SYSTEMS_REASONING.hasLevels).toBe(false);
    expect(SYSTEMS_REASONING.levels).toEqual([]);
    expect(allIndicators()).toHaveLength(15);
  });

  it("framework ids are unique and a framework has levels exactly when its level list is not empty", () => {
    expect(new Set(FRAMEWORKS.map((f) => f.id)).size).toBe(FRAMEWORKS.length);
    for (const f of FRAMEWORKS) expect(f.hasLevels).toBe(f.levels.length > 0);
  });

  it("critical thinking's indicators and levels are the generated rubric's", () => {
    expect(CRITICAL_THINKING.id).toBe(CRITICAL_THINKING_RUBRIC.framework);
    expect(CRITICAL_THINKING.levels).toBe(CRITICAL_THINKING_RUBRIC.levels);
    expect(CRITICAL_THINKING.indicators.map((i) => [i.id, i.name])).toEqual(CRITICAL_THINKING_RUBRIC.indicators.map((i) => [i.id, i.title]));
  });

  it("both frameworks match ct-evidence.json (ids, has_levels; systems names as written there)", () => {
    for (const f of FRAMEWORKS) {
      const stored = ctEvidence.frameworks[f.id]!;
      expect(stored, f.id).toBeDefined();
      expect(f.hasLevels).toBe(stored.has_levels);
      expect((f.indicators as readonly Indicator[]).map((i) => i.id)).toEqual(stored.entries.map((e) => e.id));
    }
    expect(SYSTEMS_REASONING.indicators.map((i) => [i.id, i.name])).toEqual(
      ctEvidence.frameworks["systems-reasoning"]!.entries.map((e) => [e.id, e.name]),
    );
    expect(Object.keys(ctEvidence.frameworks).sort()).toEqual(FRAMEWORKS.map((f) => f.id).sort());
  });

  it("evidence kinds E1 to E15 are ct-evidence.json's", () => {
    expect(EVIDENCE_ITEM_KINDS.map((k) => [k.id, k.name])).toEqual(ctEvidence.evidence_kinds.map((k) => [k.id, k.name]));
  });

  it("claim kinds and about labels are claim-kinds.json's", () => {
    expect([...CLAIM_KINDS]).toEqual(Object.keys(claimKinds.kinds));
    expect([...ABOUT_LABELS]).toEqual(Object.keys(claimKinds.unclassified_about));
  });
});
