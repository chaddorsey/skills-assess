// Plan 020, unit WF5 (docs/completion/020-WF5.md; the review sheet docs/pedagogy/review/wildfire-engine-claim-cards-2026-12-11.md,
// "Recommended package", step 1): the common card-move fold (evidence/card-moves.ts `cardMoves`, re-exported by
// evidence/claims.ts), which names each move on a claim card as the approved reporting descriptors do (plan 020 RP1/RS3;
// packages/reporting/src/notebook.ts). The definition lives in ONE place, the data CARD_FORM_MOVES and CARD_REVISION in
// @hazbot/contracts (evidence.ts), which reporting (packages/reporting/src/card-moves.ts) and this fold both read: the
// activity may not import @hazbot/reporting outside a reporting/ folder (sims/reporting-boundary.test.ts), and
// contracts may export no function (contracts.test.ts "the package").
//  1. One test per move.
//  2. Reporting's results are unchanged by the factoring: `notebookDrafts` over the repository's record fixtures that
//     hold claim cards or thinking, and over WF5's scenario records, equals card-moves.reporting-baseline.json, which was
//     written by the code BEFORE the factoring (WF5_WRITE_BASELINE=1, at the worktree's base 167ff667).
//  3. (added with the fold) The fold and reporting agree on the same records.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { notebookDrafts, parseRecordJsonl, type CompletedRunRef } from "@hazbot/reporting";
import type { EvidenceEntry } from "@hazbot/contracts";
import { attachmentsOf, itemOf } from "./saved";
import { cardMoves, planClaimEdit, planNewClaim } from "./claims";
import { A2P4, add, attach, CONTROL, EDIT_AFTER_ATTACH, M1, M2A, M2B, save, SCENARIOS, upTo, windRuns } from "../engine/wf5.testkit";
import { Session } from "../../../../fixtures/wildfire-model/engine/generate";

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

// ---- 1. One test per move -------------------------------------------------------------------------------------------

const movesOf = (entries: readonly EvidenceEntry[]) => cardMoves(entries, runsOf(entries)).map((m) => [m.claim, m.kind, m.descriptor] as const);

describe("WF5: the card-move fold names each move as reporting does", () => {
  it("a new card: version 1, no descriptor", () => {
    expect(movesOf(upTo(M1(), "runs"))).toEqual([["claim-1", "new-card", null]]);
  });
  it("Still investigating: marked-a-claim-still-investigating", () => {
    expect(movesOf(upTo(M2A(), "still investigating")).at(-1)).toEqual(["claim-1", "still-investigating", "marked-a-claim-still-investigating"]);
  });
  it("Make this a Claim: made-a-claim-after-investigating", () => {
    expect(movesOf(upTo(M2B(), "make this a claim")).at(-1)).toEqual(["claim-1", "make-claim", "made-a-claim-after-investigating"]);
  });
  it("an edit after a completed run of its page: revised-a-claim-after-new-evidence, with the run ends", () => {
    const entries = upTo(M1(), "first card edited");
    const m = cardMoves(entries, runsOf(entries)).at(-1)!;
    expect([m.kind, m.descriptor]).toEqual(["edit", "revised-a-claim-after-new-evidence"]);
    expect(m.evidenceSeqs).toEqual(runsOf(entries).map((r) => r.endedSeq));
  });
  it("an edit after a saved item was attached to the card: revised-a-claim-after-new-evidence, with the attachment", () => {
    const sc = EDIT_AFTER_ATTACH();
    const entries = upTo(sc, "edited");
    const m = cardMoves(entries, runsOf(entries)).at(-1)!;
    expect([m.kind, m.descriptor, m.evidenceSeqs]).toEqual(["edit", "revised-a-claim-after-new-evidence", [upTo(sc, "fair run attached").at(-1)!.seq]]);
  });
  it("an edit with no new evidence between: an edit, no descriptor (the control's second fix)", () => {
    expect(movesOf(upTo(CONTROL(), "typo made and fixed")).slice(-2)).toEqual([
      ["claim-1", "edit", "revised-a-claim-after-new-evidence"],
      ["claim-1", "edit", null],
    ]);
  });
  it("attached: the item's run when it is a whole run of the page's own simulation; a paused moment names none", () => {
    const s = new Session("wf5-fold-attached", A2P4);
    add(s, planNewClaim(s.entries(), { text: "Wind matters.", evidence: [] }));
    const { run1Start, run2Start } = windRuns(s);
    attach(s, "claim-1", save(s, run2Start).item, "supports");
    // A paused moment (itemKind "moment") and a companion's run (`frame`), written as entries directly (the fold reads
    // only the saved entry's fields).
    const base = s.entries().at(-1)!;
    const v = s.entries().filter((e) => e.kind === "thinking").at(-1)!.seq;
    const extra = (seq: number, x: Record<string, unknown>) => ({ seq, at: base.at + seq, rung: A2P4, assistance: "unaided", supportSeq: null, ...x }) as unknown as EvidenceEntry;
    const run1 = itemOf(s.entries(), run1Start)!;
    const entries = [
      ...s.entries(),
      extra(base.seq + 1, { kind: "saved", ...run1, item: "moment-1", itemKind: "moment", pausedSeq: run1Start + 1, pieces: ["picture"], reproducible: false, reason: "x" }),
      extra(base.seq + 2, { kind: "attachment", op: "attach", item: "moment-1", stance: "against", thinkingSeq: v }),
      extra(base.seq + 3, { kind: "saved", ...run1, item: "lab-1", frame: "lab", pieces: ["picture"], reproducible: false, reason: "x" }),
      extra(base.seq + 4, { kind: "attachment", op: "attach", item: "lab-1", stance: "supports", thinkingSeq: v }),
    ];
    const attached = cardMoves(entries, runsOf(entries)).filter((m) => m.kind === "attached");
    expect(attached.map((m) => [m.item, m.runStartedSeq])).toEqual([[attached[0]!.item, run2Start], ["moment-1", null], ["lab-1", null]]);
    expect(attached[0]).toMatchObject({ claim: "claim-1", stance: "supports", runPage: A2P4, cardPage: A2P4, descriptor: null });
  });
  it("the card's first page is kept on every move (WE-6 reads it)", () => {
    const s = new Session("wf5-fold-page", "a2p3");
    add(s, planNewClaim(s.entries(), { text: "Dry land burns.", evidence: [] }));
    s.record.setRung(A2P4);
    add(s, planClaimEdit(s.entries(), "claim-1", { text: "Dry land burns more.", evidence: [] }));
    expect(cardMoves(s.entries(), []).map((m) => [m.page, m.cardPage])).toEqual([["a2p3", "a2p3"], [A2P4, "a2p3"]]);
  });
  it("a version whose previous is not a version of the same card is left out (reporting gives no item for it)", () => {
    const s = new Session("wf5-fold-unlinked", A2P4);
    add(s, planNewClaim(s.entries(), { text: "One.", evidence: [] }));
    const second = add(s, planNewClaim(s.entries(), { text: "Two.", evidence: [] }));
    const forged = { ...(second as object), seq: second.seq + 1, version: 2, previousSeq: 1, claim: "claim-2" } as EvidenceEntry;
    expect(cardMoves([...s.entries(), forged], []).map((m) => m.seq)).toEqual(s.entries().filter((e) => e.kind === "thinking").map((e) => e.seq));
  });
});

// ---- 3. The fold and reporting agree ----------------------------------------------------------------------------------

describe("WF5: every move the fold names with a descriptor is an item reporting gives on that page, and back", () => {
  it("on every scenario record and fixture", () => {
    for (const [name, entries] of allRecords()) {
      const runs = runsOf(entries);
      const fold = cardMoves(entries, runs).filter((m) => m.descriptor !== null).map((m) => `${m.page} ${m.descriptor} ${m.seq}`).sort();
      const reporting = Object.entries(reportingOn(entries))
        .flatMap(([page, items]) => (items as { descriptor: string; act: number }[]).filter((i) => /claim/.test(i.descriptor) && !/attached|detached|counterclaim/.test(i.descriptor)).map((i) => `${page} ${i.descriptor} ${i.act}`))
        .sort();
      expect(fold, name).toEqual(reporting);
    }
  });
});
