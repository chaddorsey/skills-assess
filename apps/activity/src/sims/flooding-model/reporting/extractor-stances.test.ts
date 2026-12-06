// Plan 018, unit R1 (partial; docs/completion/018-R1.md): flood's extractor on
// records holding unit I1's entries (the uncited stance, the "Why?" reply) and
// the new facets `tier` and `noEvidence` read from the snapshot's claimTiers
// part (units F3 and F4). The fixture is unit F3's synthetic record
// fixtures/claims-map/tiers-a2p1.entries.json, reused unchanged.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { FLOOD_STATEMENTS, type EvidenceEntry } from "@hazbot/contracts";
import { itemProblem, readRecord, type EvidenceItem } from "@hazbot/reporting";
import { createRecord, type EvidenceRecord } from "../../../evidence/record";
import { createMemoryStore } from "../../../evidence/store";
import { floodRunLifecycle } from "../run-lifecycle";
import { FLOOD_TIER_FACET, floodExtractor } from "./extractor";

const ROOT = new URL("../../../../../../fixtures/claims-map/", import.meta.url);
const TIERS_SID = "fixture-f3-tiers-a2p1";
const tiersEntries = (): EvidenceEntry[] => JSON.parse(readFileSync(new URL("tiers-a2p1.entries.json", ROOT), "utf8")) as EvidenceEntry[];
const extractOn = (entries: readonly EvidenceEntry[], sid: string, page: string): readonly EvidenceItem[] =>
  floodExtractor.extract(readRecord(entries, sid, { sim: "flooding-model", page }, { [sid]: "learner-1" }));
// One line per item: descriptor @ seqs, kind, stamp, statement, facets.
const line = (i: EvidenceItem): string =>
  `${i.descriptor}@${i.seqs.join(".")} ${i.kind} ${i.assistance}${i.claim ? ` ${i.claim.statementId}` : ""}${i.facets ? ` ${JSON.stringify(i.facets)}` : ""}`;

describe("R1: the literal items of tiers-a2p1.entries.json", () => {
  it("on a2p1", () => {
    const items = extractOn(tiersEntries(), TIERS_SID, "a2p1");
    for (const i of items) expect(itemProblem(i)).toBeNull();
    expect(items.map(line)).toEqual([
      'opened-the-graph@4 E11 unaided {"dimension":["time"]}',
      "ran-a-set-up@3.5 E1 unaided",
      'cited-run-bearing-on-claim@3.5.7.8 E4 prompted-content ST-F-042 {"tier":["attested"]}',
      'cited-runs-for-a-statement@3.5.7.8 E4 prompted-content ST-F-042 {"tier":["attested"]}',
      'opened-a-gauge@10 E10 unaided {"dimension":["space"],"gauge":["gauge1"]}',
      'opened-the-graph@11 E11 unaided {"dimension":["time"]}',
      "paused-a-run-midway@12.13 E11 unaided",
      'opened-a-gauge@15 E10 unaided {"dimension":["space"],"gauge":["gauge1"]}',
      'opened-the-graph@16 E11 unaided {"dimension":["time"]}',
      'ran-pair-differing-in-one-variable@3.5.12.18 E1 unaided {"differsIn":["storm-length"]}',
      'touched-time-by-varying-a-setting@3.5.12.18 E1 unaided {"dimension":["time"],"settings":["storm-length"]}',
      "ran-a-set-up@12.18 E1 unaided",
      'moved-the-time-slider@20 E11 unaided {"dimension":["time"]}',
      'cited-runs-for-a-statement@12.18.21.22 E4 prompted-content ST-F-001 {"tier":["attested"]}',
      'cited-an-earlier-run@3.5.23.24 E4 prompted-content ST-F-005 {"tier":["attested"]}',
      'cited-runs-for-a-statement@3.5.23.24 E4 prompted-content ST-F-005 {"tier":["attested"]}',
      'disagreed-with-a-misconception-citing-a-run@3.5.23.24 E4 prompted-content ST-F-005 {"tier":["attested"]}',
      "answered-competing-statements@7.8.23.24 E3 prompted-content",
      'cited-an-earlier-run@3.5.25.26 E4 prompted-content ST-F-032 {"tier":["cited-does-not-match-exposed"]}',
      'cited-runs-for-a-statement@3.5.25.26 E4 prompted-content ST-F-032 {"tier":["cited-does-not-match-exposed"]}',
      "answered-competing-statements@23.24.25.26 E3 prompted-content",
      "answered-competing-statements@7.8.27.28 E3 prompted-content",
      "answered-competing-statements@25.26.27.28 E3 prompted-content",
      'moved-the-time-slider@35 E11 unaided {"dimension":["time"]}',
    ]);
  });

  it("on a2p6 (visited, nothing done there): no item", () => {
    expect(extractOn(tiersEntries(), TIERS_SID, "a2p6")).toEqual([]);
  });

  it("the tier facet agrees with the claimTiers part: attested seqs 8, 22, 24; mismatch seq 26", () => {
    const items = extractOn(tiersEntries(), TIERS_SID, "a2p1");
    const actOf = (i: EvidenceItem) => i.seqs.at(-1)!;
    const by = (v: string) => [...new Set(items.filter((i) => i.facets?.tier?.includes(v)).map(actOf))];
    expect(by(FLOOD_TIER_FACET.attested)).toEqual([8, 22, 24]);
    expect(by(FLOOD_TIER_FACET.mismatch)).toEqual([26]);
  });

  it("the uncited stance (seq 28, not-seen-yet) is an item of its own nowhere: no descriptor exists for it (R1 bail-out)", () => {
    const items = extractOn(tiersEntries(), TIERS_SID, "a2p1");
    expect(items.filter((i) => i.seqs.includes(28)).map((i) => i.descriptor)).toEqual(["answered-competing-statements", "answered-competing-statements"]);
  });

  it("two derivations give identical bytes", () => {
    expect(JSON.stringify(extractOn(tiersEntries(), TIERS_SID, "a2p1"))).toBe(JSON.stringify(extractOn(tiersEntries(), TIERS_SID, "a2p1")));
  });
});

// Synthetic records built as the live page builds them.
let t = 5_000;
const words = (id: string) => FLOOD_STATEMENTS.find((s) => s.id === id)!.words;
function newRecord(sid: string, page: string): EvidenceRecord {
  const r = createRecord({ store: createMemoryStore([], "flooding-model"), now: () => ++t, sessionId: sid, runLifecycle: floodRunLifecycle });
  r.setRung(page);
  return r;
}
const pose = (r: EvidenceRecord, id: string) =>
  r.append({ kind: "statement", statementId: id, presenter: "activity", words: words(id), response: null, supportSeq: null });
const uncited = (r: EvidenceRecord, posedSeq: number, id: string, response: "agree" | "disagree", noEvidence: "not-seen-yet" | "none-of-these" | "cannot-show") =>
  r.append({ kind: "statement", statementId: id, posedSeq, response, evidence: [], noEvidence, prediction: null, assistance: "prompted-content", supportSeq: null } as never);
const why = (r: EvidenceRecord, stanceSeq: number, text: string) =>
  r.append({ kind: "rationale", stanceSeq, question: "Why?", text, version: 1, previousSeq: null, assistance: "prompted-neutral", supportSeq: null } as never);

describe("R1: uncited stances and \"Why?\" replies", () => {
  it("an uncited answer to a model-limits statement (ST-F-025, a4p7) carries its reason as the facet noEvidence", () => {
    const r = newRecord("r1-limits", "a4p7");
    const p = pose(r, "ST-F-025");
    const a = uncited(r, p.seq, "ST-F-025", "agree", "cannot-show");
    const items = extractOn(r.entries(), "r1-limits", "a4p7");
    expect(items.map(line)).toEqual([`answered-a-statement-about-model-limits@${p.seq}.${a.seq} E3 prompted-content ST-F-025 {"noEvidence":["cannot-show"]}`]);
    for (const i of items) expect(itemProblem(i)).toBeNull();
  });

  it("a \"Why?\" reply makes no item, and its words change nothing (never read)", () => {
    const base = newRecord("r1-why", "a4p7");
    const p = pose(base, "ST-F-025");
    const a = uncited(base, p.seq, "ST-F-025", "disagree", "cannot-show");
    const before = extractOn(base.entries(), "r1-why", "a4p7");
    why(base, a.seq, "invented reason one");
    const withReply = extractOn(base.entries(), "r1-why", "a4p7");
    expect(withReply).toEqual(before);
    const other = newRecord("r1-why", "a4p7");
    const p2 = pose(other, "ST-F-025");
    const a2 = uncited(other, p2.seq, "ST-F-025", "disagree", "cannot-show");
    why(other, a2.seq, "a different invented reason, longer");
    expect(extractOn(other.entries(), "r1-why", "a4p7").map((i) => ({ ...i, at: 0 }))).toEqual(withReply.map((i) => ({ ...i, at: 0 })));
  });

  it("a skipped \"Why?\" writes nothing, so the items equal those of the same record with no reply", () => {
    const r = newRecord("r1-skip", "a4p7");
    const p = pose(r, "ST-F-025");
    uncited(r, p.seq, "ST-F-025", "agree", "cannot-show");
    expect(r.entries().some((e) => e.kind === "rationale")).toBe(false);
    expect(extractOn(r.entries(), "r1-skip", "a4p7").map((i) => i.descriptor)).toEqual(["answered-a-statement-about-model-limits"]);
  });

  it("no facet value is a number, a score or a verdict word", () => {
    const items = extractOn(tiersEntries(), TIERS_SID, "a2p1");
    const values = items.flatMap((i) => [...(i.facets?.tier ?? []), ...(i.facets?.noEvidence ?? [])]);
    expect(values.length).toBeGreaterThan(0);
    for (const v of values) expect(v).toMatch(/^(attested|cited-does-not-match-exposed|not-seen-yet|none-of-these|cannot-show)$/);
  });

  it("the extractor runs on the open page with a cited answer (no claim map there)", () => {
    const entries = tiersEntries().map((e) => (e.rung !== "a2p1" ? e : e.kind === "rung" ? { ...e, rung: "open", enteredRung: "open" } : { ...e, rung: "open" })) as EvidenceEntry[];
    const items = extractOn(entries, TIERS_SID, "open");
    expect(items.length).toBeGreaterThan(0);
    for (const i of items) expect(itemProblem(i)).toBeNull();
  });
});
