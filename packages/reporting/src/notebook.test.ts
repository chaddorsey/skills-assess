// Plan 020, unit RP1: the draft descriptors' items from plan 020's new evidence (notebook.ts), on a synthetic record;
// and that a record without that evidence gives none (the repository's fixture records).
import { readdirSync, readFileSync } from "node:fs";
import type { EvidenceEntry } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import {
  DESCRIPTORS,
  DRAFT_DESCRIPTORS,
  RECORDED_DESCRIPTORS,
  draftDescriptorById,
  groupIntoPackets,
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

describe("plan 020 RP1: draft descriptors", () => {
  it("are their own list: ids unique and in no other list, bearing on nothing, each proposal a real indicator", () => {
    const ids = DRAFT_DESCRIPTORS.map((d) => d.id);
    expect(new Set(ids).size).toBe(ids.length);
    const others = new Set<string>([...DESCRIPTORS.map((d) => d.id), ...RECORDED_DESCRIPTORS.map((d) => d.id)]);
    expect(ids.filter((id) => others.has(id))).toEqual([]);
    for (const d of DRAFT_DESCRIPTORS) {
      expect(d.bearsOn).toEqual([]);
      expect(d.status).toBe("draft");
      for (const ref of d.proposed) expect(indicatorProblem(ref)).toBeNull();
    }
    // The rated list is unchanged by RP1: 44 descriptors, the last plan 019 G2c's.
    expect(DESCRIPTORS.length).toBe(44);
    expect(DESCRIPTORS.at(-1)!.id).toBe("linked-mechanism-and-effect-with-evidence");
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
      ["detached-a-claim", [12, 17], 17, { target: ["question"], evidenceThen: ["run"], since: ["new-version", "run-completed"] }],
      ["disagreed-with-a-counterclaim-citing-a-run", [18, 19, 14, 15, 20, 21], 20, { statement: ["ST-F-005"], reason: ["given"] }],
      ["detached-a-claim", [13, 27], 27, { target: ["sub-question"], evidenceThen: ["none"], since: ["new-version", "run-completed"] }],
    ]);
  });

  it("makes items marked draft that bear on nothing, are well formed, and enter no packet", () => {
    const items = itemsFromDrafts(record(), notebookDrafts(ENTRIES, { page: P, runs: RUNS, attachmentsAt }));
    expect(items.length).toBe(12);
    for (const i of items) {
      expect(itemProblem(i)).toBeNull();
      expect(i.bearsOn).toEqual([]);
      expect((i as { draft?: unknown }).draft).toBe(true);
      expect(draftDescriptorById(i.descriptor)).toBeDefined();
      expect(Object.keys(i).at(-1)).toBe("draft");
    }
    // The stamps are the acts' own: unaided where the entry carries none, the answer's for the counterclaim.
    expect(items.find((i) => i.descriptor === "disagreed-with-a-counterclaim-citing-a-run")!.assistance).toBe("prompted-content");
    expect(items.find((i) => i.descriptor === "wrote-own-question")!.assistance).toBe("unaided");
    expect(groupIntoPackets(items, "activity")).toEqual([]);
    expect(groupIntoPackets(items, "simulation")).toEqual([]);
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

  it("a record without plan 020's evidence gives no draft item (every fixture record, every page)", () => {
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
