// Plan 018, unit S2 ("Amendment 2026-12-05 (S1 and I4 reviews)", item 5): D6 in S1 is a predicate only
// (engine/external/flood-situations.ts evidenceRequestAsked); the live card follows unit I2's floodBearsOnRuns
// (features/flood-statement.ts). They must agree on every flood fixture: every statement id posed or answered in a
// flood record under fixtures/flooding-model and fixtures/claims-map, and, beyond that, every statement and claim id
// of the flood tables.
import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { FLOOD_CLAIM_MAP, FLOOD_STATEMENTS, type EvidenceEntry } from "@hazbot/contracts";
import { parseJsonl } from "../evidence/export";
import { evidenceRequestAsked } from "../engine/external/flood-situations";
import { floodBearsOnRuns } from "./flood-statement";

// ---- D6 (plan 018 "Amendment 2026-12-05 (S1 and I4 reviews)", item 5): S1's predicate and I2's live rule agree.
describe("D6: evidenceRequestAsked (S1) and floodBearsOnRuns (I2) agree on every flood fixture", () => {
  const ROOT = new URL("../../../../", import.meta.url);
  const statementIds = (entries: readonly EvidenceEntry[]): string[] => entries.flatMap((e) => (e.kind === "statement" ? [e.statementId] : []));
  const fixtureIds = (): { readonly file: string; readonly ids: readonly string[] }[] => {
    const out: { file: string; ids: string[] }[] = [];
    for (const dir of ["fixtures/flooding-model/", "fixtures/claims-map/"]) {
      for (const f of readdirSync(new URL(dir, ROOT)).sort()) {
        if (!f.endsWith(".jsonl") && !f.endsWith(".entries.json")) continue;
        const text = readFileSync(new URL(dir + f, ROOT), "utf8");
        if (f.endsWith(".jsonl") && text.includes('"flooding-model"') && text.includes('"kind":"statement"')) out.push({ file: dir + f, ids: statementIds(parseJsonl(text)) });
        else if (f.endsWith(".entries.json")) out.push({ file: dir + f, ids: statementIds(JSON.parse(text) as EvidenceEntry[]) });
      }
    }
    return out;
  };
  it("on every statement and claim id of the flood tables", () => {
    const ids = [...new Set([...FLOOD_STATEMENTS.map((s) => s.id), ...FLOOD_CLAIM_MAP.claims.map((c) => c.id)])].sort();
    const differ = ids.filter((id) => evidenceRequestAsked(id, "run-can-bear") !== floodBearsOnRuns(id));
    expect(differ).toEqual([]);
    // Both say "no" for some (the request is not asked) and "yes" for others.
    expect(ids.filter((id) => !floodBearsOnRuns(id)).length).toBeGreaterThan(0);
    expect(ids.filter((id) => floodBearsOnRuns(id)).length).toBeGreaterThan(0);
  });
  it("on every statement id answered or posed in a flood fixture", () => {
    const files = fixtureIds();
    expect(files.length).toBeGreaterThan(0);
    const all = [...new Set(files.flatMap((f) => f.ids))].sort();
    expect(all.length).toBeGreaterThan(0);
    expect(all.filter((id) => evidenceRequestAsked(id, "run-can-bear") !== floodBearsOnRuns(id))).toEqual([]);
  });
});
