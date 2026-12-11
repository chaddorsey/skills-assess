// Plan 020, unit RP1: the items of plan 020's new evidence (notebook.ts), on a synthetic record; and that a record
// without that evidence gives none (the repository's fixture records). Plan 020, unit RS3: the descriptors are approved
// (the owner's decisions review, round 2, 2026-12-09), so the items are rated or recorded ones, no longer drafts.
import { readdirSync, readFileSync } from "node:fs";
import type { EvidenceEntry } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import {
  DESCRIPTORS,
  DRAFT_DESCRIPTORS,
  RECORDED_DESCRIPTORS,
  descriptorById,
  groupIntoPackets,
  recordedDescriptorById,
  indicatorProblem,
  itemProblem,
  itemsFromDrafts,
  notebookDrafts,
  parseRecordJsonl,
  readRecord,
  type AttachmentsAt,
  type CompletedRunRef,
} from "./index";

const P = "a2p1";
let at = 1000;
const e = (seq: number, x: Record<string, unknown>, rung: string | null = P): EvidenceEntry => ({ seq, at: (at += 10), rung, ...x }) as unknown as EvidenceEntry;
const version = (seq: number, claim: string, v: number, prev: number | null, form: "think" | "claim", runs: number[] = []) =>
  e(seq, {
    kind: "thinking",
    box: "think",
    version: v,
    previousSeq: prev,
    text: "(not read)",
    because: "",
    frame: null,
    evidence: runs.map((run) => ({ kind: "run", run })),
    ideaSource: "own",
    kept: false,
    actor: "student",
    assistance: "unaided",
    supportSeq: null,
    claim,
    form,
  });
const ev = (seq: number, name: string) => e(seq, { kind: "student-event", name, actor: "student", data: null, assistance: "unaided", supportSeq: null });

const ENTRIES: EvidenceEntry[] = [
  e(1, { kind: "session", sessionId: "s", persisted: false, sim: "flooding-model" }, null),
  e(2, { kind: "question-set", source: "written", activity: null, text: "(not read)" }),
  e(3, { kind: "question-set", source: "chosen", activity: "a3", text: null }),
  e(4, { kind: "question-set", source: "activity", activity: "a2", text: null }),
  e(5, { kind: "sub-question", subQuestion: "subq-1", text: "(not read)" }),
  version(6, "claim-1", 1, null, "claim"),
  version(7, "claim-1", 2, 6, "think"), // Still investigating
  ev(8, "SimulationStarted"),
  ev(9, "SimulationEnded"), // run 1
  e(10, { kind: "attachment", op: "attach", item: "saved-1", stance: "supports", thinkingSeq: 7, actor: "student", assistance: "unaided", supportSeq: null }),
  version(11, "claim-1", 3, 7, "claim", [1]), // Make this a Claim
  e(12, { kind: "claim-attached", claim: "claim-1", target: "question", thinkingSeq: 11, runs: [1], items: [{ item: "saved-1", stance: "supports" }] }),
  e(13, { kind: "claim-attached", claim: "claim-1", target: "subq-1", thinkingSeq: 11, runs: [1], items: [] }),
  ev(14, "SimulationStarted"),
  ev(15, "SimulationEnded"), // run 2
  version(16, "claim-1", 4, 11, "claim", [2]), // an edit after run 2
  e(17, { kind: "claim-detached", claim: "claim-1", target: "question", thinkingSeq: 16, runs: [2], items: [] }),
  e(18, { kind: "support", intent: "rival", target: "ST-F-005", ladderRung: 6, source: "rules", presenter: "activity", decisionKey: "R-prove:15:ST-F-005" }),
  e(19, { kind: "statement", statementId: "ST-F-005", presenter: "activity", response: null, supportSeq: 18, actor: "activity", assistance: "unaided" }),
  e(20, { kind: "statement", statementId: "ST-F-005", response: "disagree", posedSeq: 19, evidence: [{ kind: "run", run: 2 }], prediction: null, actor: "student", assistance: "prompted-content", supportSeq: 18 }),
  e(21, { kind: "rationale", stanceSeq: 20, question: "Your reason", text: "(not read)", version: 1, previousSeq: null, actor: "student", assistance: "prompted-neutral", supportSeq: null }),
  // An ordinary posing and a disagree: no counterclaim item.
  e(22, { kind: "support", intent: "rival", target: "ST-F-009", ladderRung: 6, source: "rules", presenter: "activity", decisionKey: "R-card:15" }),
  e(23, { kind: "statement", statementId: "ST-F-009", presenter: "activity", response: null, supportSeq: 22, actor: "activity", assistance: "unaided" }),
  e(24, { kind: "statement", statementId: "ST-F-009", response: "disagree", posedSeq: 23, evidence: [{ kind: "run", run: 2 }], prediction: null, actor: "student", assistance: "prompted-content", supportSeq: 22 }),
  // An edit with nothing new in between: no revision item.
  version(25, "claim-2", 1, null, "claim"),
  version(26, "claim-2", 2, 25, "claim"),
  // The detach CL1 writes itself once a claim's last evidence is gone.
  e(27, { kind: "claim-detached", claim: "claim-1", target: "subq-1", thinkingSeq: 16, runs: [], items: [] }),
  // Another page's question: not this page's item.
  e(28, { kind: "question-set", source: "written", activity: null, text: "(not read)" }, "a3p4"),
];
const RUNS: CompletedRunRef[] = [
  { run: 1, startedSeq: 8, endedSeq: 9, page: P },
  { run: 2, startedSeq: 14, endedSeq: 15, page: P },
];
// The shape of apps/activity's `attachmentsOf`, simplified: every attach not since detached, any version.
const attachmentsAt: AttachmentsAt = (entries) => {
  const on = new Map<string, { item: string; stance: string; seq: number }>();
  for (const x of entries) {
    if (x.kind !== "attachment") continue;
    on.delete(x.item);
    if (x.op !== "detach") on.set(x.item, { item: x.item, stance: x.stance, seq: x.seq });
  }
  return [...on.values()];
};

const record = () => readRecord(ENTRIES, "s", { sim: "flooding-model", page: P }, { s: "learner-1" });

describe("plan 020 RP1 and RS3: the descriptors of plan 020's evidence", () => {
  it("are approved (RS3): eight rated rows added last to DESCRIPTORS with the sheet's indicators, two recorded only, no draft left", () => {
    expect(DRAFT_DESCRIPTORS).toEqual([]);
    const ct = (...xs: string[]) => xs.map((indicator) => ({ framework: "critical-thinking", indicator }));
    expect(DESCRIPTORS.length).toBe(53);
    expect(DESCRIPTORS.slice(44).map((d) => [d.id, d.kind, d.bearsOn])).toEqual([
      ["wrote-own-question", "E5", ct("1.1")],
      ["wrote-a-sub-question", "E5", ct("1.1")],
      ["attached-a-claim-with-evidence", "E4", ct("3.2", "2.2")],
      ["attached-a-claim-resting-on-two-or-more-pieces", "E4", ct("2.1")],
      ["detached-a-claim-after-new-evidence", "E6", ct("1.3")],
      ["made-a-claim-after-investigating", "E6", ct("3.2", "1.3")],
      ["marked-a-claim-still-investigating", "E6", ct("1.1")],
      ["revised-a-claim-after-new-evidence", "E6", ct("1.3")],
      ["disagreed-with-a-counterclaim-citing-a-run", "E4", ct("3.1")],
    ]);
    for (const d of DESCRIPTORS.slice(44)) {
      // Plan 028, unit SB2 (named edit; was ["flooding-model"]): the owner's round-3 DB1-* rows apply all nine to
      // Evolution Readiness as they are (docs/pedagogy/review/answers-2026-12-11-evo-round-3/responses.json).
      expect(d.sims).toEqual(["flooding-model", "evolution-readiness"]);
      for (const ref of d.bearsOn) expect(indicatorProblem(ref)).toBeNull();
    }
    expect(RECORDED_DESCRIPTORS.slice(2).map((d) => [d.id, d.kind, d.bearsOn, d.asWritten])).toEqual([
      ["chose-a-question-to-investigate", "E1", [], false],
      ["detached-a-claim", "E6", [], false],
    ]);
    const ids = [...DESCRIPTORS, ...RECORDED_DESCRIPTORS].map((d) => d.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("finds each new kind of evidence on the page, and nothing else", () => {
    const drafts = notebookDrafts(ENTRIES, { page: P, runs: RUNS, attachmentsAt });
    expect(drafts.map((d) => [d.descriptor, d.seqs, d.act, d.facets ?? null])).toEqual([
      ["wrote-own-question", [2], 2, null],
      ["chose-a-question-to-investigate", [3], 3, { activity: ["a3"] }],
      ["wrote-a-sub-question", [5], 5, null],
      ["marked-a-claim-still-investigating", [6, 7], 7, null],
      ["made-a-claim-after-investigating", [7, 11, 8, 9, 10], 11, { evidence: ["run", "saved-item"] }],
      ["attached-a-claim-with-evidence", [12, 11, 8, 9, 10], 12, { target: ["question"], evidence: ["run", "saved-item"], stance: ["supports"] }],
      ["attached-a-claim-resting-on-two-or-more-pieces", [12, 11, 8, 9, 10], 12, { target: ["question"], evidence: ["run", "saved-item"], stance: ["supports"] }],
      ["attached-a-claim-with-evidence", [13, 11, 8, 9], 13, { target: ["sub-question"], evidence: ["run"] }],
      ["revised-a-claim-after-new-evidence", [11, 16, 14, 15], 16, { after: ["run-completed"], form: ["claim"] }],
      ["detached-a-claim-after-new-evidence", [12, 17], 17, { target: ["question"], evidenceThen: ["run"], since: ["new-version", "run-completed"] }],
      ["disagreed-with-a-counterclaim-citing-a-run", [18, 19, 14, 15, 20, 21], 20, { statement: ["ST-F-005"], reason: ["given"] }],
      ["detached-a-claim-after-new-evidence", [13, 27], 27, { target: ["sub-question"], evidenceThen: ["none"], since: ["new-version", "run-completed"] }],
    ]);
  });

  it("RP-6 split: a detach with a completed run or evidence against in between is rated; any other is recorded only", () => {
    const base: EvidenceEntry[] = [
      e(1, { kind: "session", sessionId: "s", persisted: false, sim: "flooding-model" }, null),
      version(2, "claim-1", 1, null, "claim", [1]),
      e(3, { kind: "claim-attached", claim: "claim-1", target: "question", thinkingSeq: 2, runs: [1], items: [] }),
    ];
    const detach = (seq: number) => e(seq, { kind: "claim-detached", claim: "claim-1", target: "question", thinkingSeq: 2, runs: [1], items: [] });
    const runs: CompletedRunRef[] = [{ run: 1, startedSeq: 4, endedSeq: 5, page: P }];
    const of = (entries: EvidenceEntry[], rs: CompletedRunRef[] = []) =>
      notebookDrafts(entries, { page: P, runs: rs }).filter((d) => d.descriptor.startsWith("detached")).map((d) => [d.descriptor, d.facets!.since ?? null]);
    // Nothing between: recorded only.
    expect(of([...base, detach(4)])).toEqual([["detached-a-claim", null]]);
    // Only a new version between: recorded only.
    expect(of([...base, version(4, "claim-1", 2, 2, "claim", [1]), detach(5)])).toEqual([["detached-a-claim", ["new-version"]]]);
    // A completed run of the page between: rated.
    expect(of([...base, ev(4, "SimulationStarted"), ev(5, "SimulationEnded"), detach(6)], runs)).toEqual([["detached-a-claim-after-new-evidence", ["run-completed"]]]);
    // Evidence attached against the claim between: rated.
    const against = e(4, { kind: "attachment", op: "attach", item: "saved-9", stance: "against", thinkingSeq: 2, actor: "student", assistance: "unaided", supportSeq: null });
    expect(of([...base, against, detach(5)])).toEqual([["detached-a-claim-after-new-evidence", ["evidence-against"]]]);
    // Evidence attached in support between: recorded only.
    const supports = e(4, { kind: "attachment", op: "attach", item: "saved-9", stance: "supports", thinkingSeq: 2, actor: "student", assistance: "unaided", supportSeq: null });
    expect(of([...base, supports, detach(5)])).toEqual([["detached-a-claim", null]]);
  });

  it("makes well-formed items: rated ones bear on their descriptor's indicators and enter packets; recorded ones bear on none", () => {
    const items = itemsFromDrafts(record(), notebookDrafts(ENTRIES, { page: P, runs: RUNS, attachmentsAt }));
    expect(items.length).toBe(12);
    for (const i of items) {
      expect(itemProblem(i)).toBeNull();
      expect("draft" in i).toBe(false);
      const rated = descriptorById(i.descriptor);
      if (rated !== undefined) expect(i.bearsOn).toEqual(rated.bearsOn);
      else {
        expect(recordedDescriptorById(i.descriptor)).toBeDefined();
        expect(i.bearsOn).toEqual([]);
      }
    }
    expect(items.filter((i) => i.bearsOn.length === 0).map((i) => i.descriptor)).toEqual(["chose-a-question-to-investigate"]);
    // The stamps are the acts' own: unaided where the entry carries none, the answer's for the counterclaim.
    expect(items.find((i) => i.descriptor === "disagreed-with-a-counterclaim-citing-a-run")!.assistance).toBe("prompted-content");
    expect(items.find((i) => i.descriptor === "wrote-own-question")!.assistance).toBe("unaided");
    expect(groupIntoPackets(items, "activity").map((p) => `${p.indicator.indicator}:${p.items.length}`).sort()).toEqual(["1.1:3", "1.3:4", "2.1:1", "2.2:2", "3.1:1", "3.2:3"]);
  });

  it("an unfinished run cited on the counterclaim card counts, marked unfinished; no run cited gives no item", () => {
    const withPoint = ENTRIES.map((x) =>
      x.seq === 20 ? ({ ...x, evidence: [{ kind: "runPoint", startedSeq: 14, atSeq: 15 }] } as unknown as EvidenceEntry) : x,
    );
    const d = notebookDrafts(withPoint, { page: P, runs: RUNS }).find((x) => x.descriptor === "disagreed-with-a-counterclaim-citing-a-run")!;
    expect(d.facets).toEqual({ statement: ["ST-F-005"], reason: ["given"], runs: ["unfinished"] });
    const noRun = ENTRIES.map((x) => (x.seq === 20 ? ({ ...x, evidence: [{ kind: "item", item: "lab-1" }] } as unknown as EvidenceEntry) : x));
    expect(notebookDrafts(noRun, { page: P, runs: RUNS }).some((x) => x.descriptor === "disagreed-with-a-counterclaim-citing-a-run")).toBe(false);
  });

  it("without attachmentsAt, items rest on no attachment entry", () => {
    const d = notebookDrafts(ENTRIES, { page: P, runs: RUNS }).find((x) => x.descriptor === "attached-a-claim-with-evidence")!;
    expect(d.seqs).toEqual([12, 11, 8, 9]);
  });

  it("a record without plan 020's evidence gives no item here (every fixture record, every page)", () => {
    const files: string[] = [];
    const walk = (dir: URL) => {
      for (const d of readdirSync(dir, { withFileTypes: true })) {
        if (d.isDirectory()) walk(new URL(`${d.name}/`, dir));
        else if (d.name.endsWith(".jsonl")) files.push(new URL(d.name, dir).pathname);
      }
    };
    walk(new URL("../../../fixtures/", import.meta.url));
    let read = 0;
    for (const f of files) {
      let entries: EvidenceEntry[];
      try {
        entries = parseRecordJsonl(readFileSync(f, "utf8"));
      } catch {
        continue; // a stream, not a record
      }
      if (!entries.some((x) => x.kind === "session")) continue;
      read++;
      const pages = [...new Set(entries.map((x) => x.rung).filter((r): r is string => typeof r === "string"))];
      for (const page of pages) expect(notebookDrafts(entries, { page, runs: [], attachmentsAt })).toEqual([]);
    }
    expect(read).toBeGreaterThan(10);
  });
});
