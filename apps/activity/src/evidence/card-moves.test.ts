// Plan 020, unit WF5 (docs/completion/020-WF5.md; the review sheet docs/pedagogy/review/wildfire-engine-claim-cards-2026-12-11.md,
// "Recommended package", step 1): the common card-move fold (evidence/claims.ts `cardMoves`), which names each move on
// a claim card as the approved reporting descriptors do (plan 020 RP1/RS3; packages/reporting/src/notebook.ts). The
// definitions live in ONE place, packages/reporting/src/card-moves.ts, which both reporting's `notebookDrafts` and this
// fold import.
//  1. One test per move.
//  2. Reporting's results are unchanged by the factoring: `notebookDrafts` over the repository's record fixtures that
//     hold claim cards or thinking, and over WF5's scenario records, equals card-moves.reporting-baseline.json, which was
//     written by the code BEFORE the factoring (WF5_WRITE_BASELINE=1, at the worktree's base 167ff667).
//  3. (added with the fold) The fold and reporting agree on the same records.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { notebookDrafts, parseRecordJsonl, type CompletedRunRef } from "@hazbot/reporting";
import type { EvidenceEntry } from "@hazbot/contracts";
import { attachmentsOf } from "./saved";
import { SCENARIOS } from "../engine/wf5.testkit";

const BASELINE = new URL("./card-moves.reporting-baseline.json", import.meta.url);
const FIXTURES = ["fixtures/storyboard/flood-a2p1-storyboard.jsonl", "fixtures/evolution-readiness/evidence-dashboard.jsonl"];
const fixture = (p: string): EvidenceEntry[] => parseRecordJsonl(readFileSync(new URL(`../../../../${p}`, import.meta.url), "utf8"));

// Completed runs by their start and end events (wildfire and flood: SimulationStarted/Ended; evo: ModelStarted/Stopped),
// numbered in record order. The same input is given before and after the factoring, so only its being fixed matters.
function runsOf(entries: readonly EvidenceEntry[]): CompletedRunRef[] {
  const out: CompletedRunRef[] = [];
  let open: EvidenceEntry | null = null;
  for (const e of entries) {
    if (e.kind !== "student-event") continue;
    if (e.name === "SimulationStarted" || e.name === "ModelStarted") open = e;
    else if ((e.name === "SimulationEnded" || e.name === "ModelStopped") && open !== null) {
      out.push({ run: out.length + 1, startedSeq: open.seq, endedSeq: e.seq, page: open.rung });
      open = null;
    }
  }
  return out;
}

function reportingOn(entries: readonly EvidenceEntry[]): Record<string, unknown> {
  const runs = runsOf(entries);
  const pages = [...new Set(entries.map((e) => e.rung).filter((r): r is string => r !== null))].sort();
  return Object.fromEntries(pages.map((page) => [page, notebookDrafts(entries, { page, runs, attachmentsAt: attachmentsOf })]));
}

function allRecords(): [string, readonly EvidenceEntry[]][] {
  return [...FIXTURES.map((p): [string, readonly EvidenceEntry[]] => [p, fixture(p)]), ...SCENARIOS.map((f): [string, readonly EvidenceEntry[]] => { const s = f(); return [`wf5:${s.name}`, s.entries]; })];
}

describe("WF5: reporting's descriptor results are unchanged by factoring the card-move definitions out", () => {
  it("notebookDrafts over the fixtures and the scenario records equals the baseline written before the factoring", () => {
    const now = Object.fromEntries(allRecords().map(([name, entries]) => [name, reportingOn(entries)]));
    const text = `${JSON.stringify(now, null, 1)}\n`;
    if (process.env.WF5_WRITE_BASELINE === "1" || !existsSync(BASELINE)) {
      if (process.env.WF5_WRITE_BASELINE !== "1") throw new Error("no baseline on disk: write it with WF5_WRITE_BASELINE=1 from the code BEFORE the factoring");
      writeFileSync(BASELINE, text);
    }
    expect(text).toBe(readFileSync(BASELINE, "utf8"));
    // The baseline is not empty: the scenarios hold every card move reporting names.
    const names = new Set(JSON.stringify(now).match(/"descriptor":"[a-z-]+"/g));
    for (const d of ["made-a-claim-after-investigating", "marked-a-claim-still-investigating", "revised-a-claim-after-new-evidence"]) expect(names).toContain(`"descriptor":"${d}"`);
  });
});
