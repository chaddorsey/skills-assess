// Plan 020, unit CL1 (claims as cards; docs/completion/020-CL1.md): the record's CL1 fields and kinds, their checks on
// append and on import, the folds the cards read, and the plans they append. Pure (no DOM).
import { EVIDENCE_KINDS, type EvidenceEntry, type SavedEntry, type ThinkingEntry } from "@hazbot/contracts";
import { beforeEach, describe, expect, it } from "vitest";
import { createRecord, type EvidenceRecord } from "./record";
import { createMemoryStore } from "./store";
import { exportJsonl, parseExport } from "./export";
import { attachmentsOf, currentAttachments, itemOf, NOT_REPRODUCIBLE_BEFORE_REPLAY, wordingOf } from "./saved";
import { floodRunLifecycle } from "../sims/flooding-model/run-lifecycle";
import { floodThinkingFact } from "../sims/flooding-model/facts/thinking";
import {
  QUESTION_TARGET,
  attachedTargets,
  attachedTo,
  canAttach,
  canMakeClaim,
  canStillInvestigate,
  claimEvidence,
  claimView,
  claimsOf,
  nextClaimId,
  planClaimAttach,
  planClaimDetach,
  planClaimEdit,
  planMakeClaim,
  planNewClaim,
  planStillInvestigating,
  planSubQuestion,
  planTestClaim,
  claimFrom,
  statementAnswered,
  subQuestionsOf,
} from "./claims";
import { planAttach } from "../features/thinking";
import { FLOOD_STATEMENTS, type StatementPosedEntry } from "@hazbot/contracts";
import { opinionDraft, posingDraft, wonderDraft } from "../features/statement";

let t = 50_000;
let r: EvidenceRecord;
beforeEach(() => {
  r = createRecord({ store: createMemoryStore([], "flooding-model"), now: () => ++t, sessionId: "cl1", runLifecycle: floodRunLifecycle });
  r.setRung("a2p1");
});
const ev = (name: string, data: unknown = {}) => r.appendStreamEvent({ name, data, at: 0 })!;
const run = (): void => {
  ev("SimulationStarted");
  ev("SimulationEnded", { reason: "ByItself" });
  ev("SimulationRestarted");
};
const savedRun = (): SavedEntry => {
  const start = ev("SimulationStarted");
  ev("SimulationEnded", { reason: "ByItself" });
  ev("SimulationRestarted");
  const id = itemOf(r.entries(), start.seq, null)!;
  return r.append({ kind: "saved", ...id, pieces: ["picture"], reproducible: false, reason: NOT_REPRODUCIBLE_BEFORE_REPLAY }) as SavedEntry;
};
const add = (text: string, runNo: number | null = null): ThinkingEntry => r.append(planNewClaim(r.entries(), { text, evidence: runNo === null ? [] : [{ kind: "run", run: runNo }] })!) as ThinkingEntry;
const thinking = (): ThinkingEntry[] => r.entries().filter((e): e is ThinkingEntry => e.kind === "thinking");

describe("the record (plan 020, CL1)", () => {
  // The merge with CX1 (2026-12-08): CX1's `context` sits between these and `note` (was: [..., "sub-question", "note"]).
  it("three kinds after question-set, before context and note; note stays just before rationale, which stays last", () => {
    const i = EVIDENCE_KINDS.indexOf("question-set");
    expect(EVIDENCE_KINDS.slice(i, i + 6)).toEqual(["question-set", "claim-attached", "claim-detached", "sub-question", "context", "note"]);
    expect(EVIDENCE_KINDS.at(-1)).toBe("rationale");
  });

  it("a new statement: version 1 of claim-<n>, in the claim form; ids are unique per record", () => {
    const a = add("More rain makes a bigger flood.");
    const b = add("A longer storm floods more land.");
    expect(a).toMatchObject({ kind: "thinking", box: "think", version: 1, previousSeq: null, claim: "claim-1", form: "claim", text: "More rain makes a bigger flood.", evidence: [], kept: false });
    expect(b).toMatchObject({ claim: "claim-2", version: 1, previousSeq: null });
    expect(nextClaimId(r.entries())).toBe("claim-3");
    expect(planNewClaim(r.entries(), { text: "   ", evidence: [] })).toBeNull();
    // Key order: the CL1 fields after the version's own, before kept and the stamp.
    expect(Object.keys(a)).toEqual(["seq", "at", "rung", "kind", "box", "version", "previousSeq", "text", "because", "frame", "evidence", "ideaSource", "claim", "form", "kept", "assistance", "supportSeq"]);
  });

  it("an edit in place is a new version of the same statement; versions count within it", () => {
    const a = add("Rain floods.");
    add("Other.");
    expect(planClaimEdit(r.entries(), "claim-1", { text: "Rain floods.", evidence: [] })).toBeNull();
    const v2 = r.append(planClaimEdit(r.entries(), "claim-1", { text: "Heavy rain floods more.", evidence: [] })!) as ThinkingEntry;
    expect(v2).toMatchObject({ claim: "claim-1", version: 2, previousSeq: a.seq, form: "claim", text: "Heavy rain floods more." });
    expect(claimsOf(r.entries()).map((c) => [c.claim, c.versions, c.latest.text])).toEqual([
      ["claim-1", 2, "Heavy rain floods more."],
      ["claim-2", 1, "Other."],
    ]);
  });

  it("Still investigating: only on an I claim with no evidence; it makes an I think version, same words", () => {
    run();
    add("With a run.", 1);
    const b = add("No run yet.");
    expect(canStillInvestigate(r.entries(), "claim-1")).toBe(false);
    expect(canStillInvestigate(r.entries(), "claim-2")).toBe(true);
    const v = r.append(planStillInvestigating(r.entries(), "claim-2")!) as ThinkingEntry;
    expect(v).toMatchObject({ claim: "claim-2", form: "think", version: 2, previousSeq: b.seq, text: "No run yet." });
    expect(canStillInvestigate(r.entries(), "claim-2")).toBe(false);
    expect(planStillInvestigating(r.entries(), "claim-2")).toBeNull();
  });

  it("Make this a Claim: offered only once an I think has evidence, and only the press converts it", () => {
    const item = savedRun();
    const a = add("Still checking.");
    r.append(planStillInvestigating(r.entries(), "claim-1")!);
    expect(canMakeClaim(r.entries(), "claim-1")).toBe(false);
    expect(planMakeClaim(r.entries(), "claim-1")).toBeNull();
    // Attaching a saved run (the attach control's entry, per statement) gives it evidence but does not convert it.
    const view = claimView(r.entries(), "claim-1");
    const latest = claimsOf(r.entries())[0]!.latest;
    for (const d of planAttach(view, { text: latest.text, because: "", frame: null, evidence: [] }, [{ item: item.item, stance: "supports" }])!) r.append(d);
    expect(claimsOf(r.entries())[0]!.form).toBe("think");
    expect(canMakeClaim(r.entries(), "claim-1")).toBe(true);
    const v = r.append(planMakeClaim(r.entries(), "claim-1")!) as ThinkingEntry;
    expect(v).toMatchObject({ form: "claim", version: 3, text: "Still checking." });
    // The I think versions stay as earlier versions; the attachment stays with the statement (a change of form is not
    // a new wording).
    expect(thinking().filter((e) => e.claim === "claim-1").map((e) => e.form)).toEqual(["claim", "think", "claim"]);
    expect(wordingOf(r.entries(), v.seq)).toBe(a.seq);
    expect(claimEvidence(r.entries(), "claim-1")).toEqual({ runs: [], items: [{ item: item.item, stance: "supports" }] });
  });

  it("attach requires the claim form and evidence; attach and detach record the target and the evidence then", () => {
    run();
    add("No evidence.");
    const b = add("Rain shows it.", 1);
    expect(canAttach(r.entries(), "claim-1", QUESTION_TARGET)).toBe(false);
    expect(planClaimAttach(r.entries(), "claim-1", QUESTION_TARGET)).toBeNull();
    expect(() => r.append({ kind: "claim-attached", claim: "claim-1", target: "question", thinkingSeq: claimsOf(r.entries())[0]!.latest.seq, runs: [], items: [] })).toThrow(/claim-1 has no evidence/);
    const att = r.append(planClaimAttach(r.entries(), "claim-2", QUESTION_TARGET)!);
    expect(att).toEqual({ seq: att.seq, at: att.at, rung: "a2p1", kind: "claim-attached", claim: "claim-2", target: "question", thinkingSeq: b.seq, runs: [1], items: [] });
    expect(attachedTargets(r.entries(), "claim-2")).toEqual(["question"]);
    expect(attachedTo(r.entries(), "question")).toEqual(["claim-2"]);
    expect(planClaimAttach(r.entries(), "claim-2", QUESTION_TARGET)).toBeNull();
    // An I think cannot be attached, even with evidence.
    r.append(planStillInvestigating(r.entries(), "claim-1")!);
    r.append(planClaimEdit(r.entries(), "claim-1", { text: "No evidence.", evidence: [{ kind: "run", run: 1 }] })!);
    expect(claimsOf(r.entries())[0]).toMatchObject({ form: "think" });
    expect(canAttach(r.entries(), "claim-1", QUESTION_TARGET)).toBe(false);
    const det = r.append(planClaimDetach(r.entries(), "claim-2", QUESTION_TARGET)!);
    expect(det).toMatchObject({ kind: "claim-detached", claim: "claim-2", target: "question", thinkingSeq: b.seq, runs: [1], items: [] });
    expect(attachedTo(r.entries(), "question")).toEqual([]);
    expect(planClaimDetach(r.entries(), "claim-2", QUESTION_TARGET)).toBeNull();
    expect(() => r.append({ kind: "claim-detached", claim: "claim-2", target: "question", thinkingSeq: b.seq, runs: [1], items: [] })).toThrow(/not attached/);
  });

  it("sub-questions: entries of their own; a claim can be attached to one that exists", () => {
    run();
    add("Rain shows it.", 1);
    expect(planSubQuestion(r.entries(), "  ")).toBeNull();
    const s = r.append(planSubQuestion(r.entries(), "  Does   a longer storm matter? ")!);
    expect(s).toEqual({ seq: s.seq, at: s.at, rung: "a2p1", kind: "sub-question", subQuestion: "subq-1", text: "Does a longer storm matter?" });
    expect(subQuestionsOf(r.entries())).toEqual([{ subQuestion: "subq-1", text: "Does a longer storm matter?", page: "a2p1", seq: s.seq }]);
    expect(canAttach(r.entries(), "claim-1", "subq-2")).toBe(false);
    r.append(planClaimAttach(r.entries(), "claim-1", "subq-1")!);
    r.append(planClaimAttach(r.entries(), "claim-1", QUESTION_TARGET)!);
    expect(attachedTargets(r.entries(), "claim-1")).toEqual(["subq-1", "question"]);
    expect(() => r.append({ kind: "sub-question", subQuestion: "subq-x", text: "x" })).toThrow(/subq-<n>/);
  });

  it("refuses malformed or unlinked claim fields on append", () => {
    const base = { kind: "thinking", box: "think", version: 1, previousSeq: null, text: "x", because: "", frame: null, evidence: [], ideaSource: "student", kept: false } as const;
    expect(() => r.append({ ...base, claim: "claim-1" } as never)).toThrow(/a claim has no form/);
    expect(() => r.append({ ...base, form: "claim" } as never)).toThrow(/a form names no claim/);
    expect(() => r.append({ ...base, claim: "c1", form: "claim" } as never)).toThrow(/claim-<n>/);
    expect(() => r.append({ ...base, claim: "claim-1", form: "maybe" } as never)).toThrow(/form "maybe"/);
    expect(() => r.append({ ...base, version: 2, claim: "claim-1", form: "claim" } as never)).toThrow(/no earlier version/);
    const a = add("x");
    expect(() => r.append({ ...base, version: 1, claim: "claim-1", form: "claim" } as never)).toThrow(/does not follow/);
    expect(() => r.append({ ...base, version: 3, previousSeq: a.seq, claim: "claim-1", form: "claim" } as never)).toThrow(/does not follow/);
    expect(() => r.append({ ...base, box: "maybe", claim: "claim-2", form: "claim" } as never)).toThrow(/version of the think box/);
    expect(r.append({ ...base, version: 2, previousSeq: a.seq, claim: "claim-1", form: "think" } as never)).toMatchObject({ claim: "claim-1", version: 2 });
  });
});

describe("old records read unchanged (plan 020, CL1)", () => {
  it("a page's single idea (no claim): its entries carry no claim or form; the per-page readers read it as before", () => {
    const item = savedRun();
    const v1 = r.append({ kind: "thinking", box: "think", version: 1, previousSeq: null, text: "idea", because: "", frame: null, evidence: [], ideaSource: "student", kept: false }) as ThinkingEntry;
    r.append({ kind: "attachment", op: "attach", item: item.item, stance: "supports", thinkingSeq: v1.seq });
    const v2 = r.append({ kind: "thinking", box: "think", version: 2, previousSeq: v1.seq, text: "idea", because: "", frame: null, evidence: [], ideaSource: "student", kept: true }) as ThinkingEntry;
    const v3 = r.append({ kind: "thinking", box: "think", version: 3, previousSeq: v2.seq, text: "idea", because: "", frame: null, evidence: [], ideaSource: "student", kept: false }) as ThinkingEntry;
    for (const e of [v1, v2, v3]) expect("claim" in e || "form" in e).toBe(false);
    // wordingOf: "kept" follows, a same-text unkept version does not (exactly as before CL1).
    expect([wordingOf(r.entries(), v2.seq), wordingOf(r.entries(), v3.seq)]).toEqual([v1.seq, v3.seq]);
    expect(attachmentsOf(r.entries(), v2.seq).map((a) => a.item)).toEqual([item.item]);
    expect(currentAttachments(r.entries())).toEqual([]);
    expect(claimsOf(r.entries())).toEqual([]);
    expect(floodThinkingFact(r.entries(), "a2p1")).toEqual({ versionSeqs: [v1.seq, v2.seq, v3.seq], latestSeq: v3.seq, latestVersion: 3 });
    // Export and import: identical bytes.
    const text = exportJsonl(r.entries());
    expect(exportJsonl(parseExport(text).entries)).toBe(text);
  });

  it("a record with statements round-trips through export and import; a tampered one is refused naming its line", () => {
    run();
    add("Rain shows it.", 1);
    r.append(planSubQuestion(r.entries(), "Why?")!);
    r.append(planClaimAttach(r.entries(), "claim-1", "question")!);
    const text = exportJsonl(r.entries());
    expect(exportJsonl(parseExport(text).entries)).toBe(text);
    const bad = text.replace('"runs":[1]', '"runs":[2]');
    expect(() => parseExport(bad)).toThrow(/claim-attached entry refused: runs and items are not claim-1's evidence/);
    const bad2 = text.replace('"form":"claim"', '"form":"maybe"');
    expect(() => parseExport(bad2)).toThrow(/thinking entry refused/);
  });
});

// Plan 021, unit OX9 ("Test this" on pushed cards; docs/completion/021-OX9.md): a new "I think" statement linked to an
// answered pushed card by `from` on its version 1; the statement's approved words are never written.
describe('"Test this" (plan 021, OX9)', () => {
  const row = FLOOD_STATEMENTS.find((x) => x.id === "ST-F-026")!;
  const pose = (): StatementPosedEntry => r.append(posingDraft(row)) as StatementPosedEntry;

  it("an answer of any kind makes the statement answered; a posing alone does not", () => {
    const p = pose();
    expect(statementAnswered(r.entries(), "ST-F-026")).toBe(false);
    r.append(wonderDraft(p, "If I add rain, then the flood will grow because water."));
    expect(statementAnswered(r.entries(), "ST-F-026")).toBe(true);
    expect(statementAnswered(r.entries(), "ST-F-005")).toBe(false);
  });

  it("the plan: version 1 of a new id, think form, from, no evidence, no starter; the statement's words are not in it", () => {
    const p = pose();
    r.append(opinionDraft(p));
    add("Other.");
    expect(planTestClaim(r.entries(), { text: "   ", from: "ST-F-026" })).toBeNull();
    expect(planTestClaim(r.entries(), { text: "x", from: "" })).toBeNull();
    const e = r.append(planTestClaim(r.entries(), { text: "  More rain, more flooding.  ", from: "ST-F-026" })!) as ThinkingEntry;
    expect(e).toMatchObject({ kind: "thinking", box: "think", version: 1, previousSeq: null, claim: "claim-2", form: "think", from: "ST-F-026", text: "More rain, more flooding.", evidence: [] });
    expect("starter" in e).toBe(false);
    expect(Object.keys(e)).toEqual(["seq", "at", "rung", "kind", "box", "version", "previousSeq", "text", "because", "frame", "evidence", "ideaSource", "claim", "form", "from", "kept", "assistance", "supportSeq"]);
    expect(JSON.stringify(e)).not.toContain(row.words);
    expect(claimFrom(r.entries(), "claim-2")).toBe("ST-F-026");
    expect(claimFrom(r.entries(), "claim-1")).toBeNull();
    // It is an ordinary "I think" from then on: Make this a Claim once it has evidence; later versions carry no from.
    run();
    const v2 = r.append(planClaimEdit(r.entries(), "claim-2", { text: "More rain, more flooding.", evidence: [{ kind: "run", run: 1 }] })!) as ThinkingEntry;
    expect("from" in v2).toBe(false);
    expect(canMakeClaim(r.entries(), "claim-2")).toBe(true);
    const v3 = r.append(planMakeClaim(r.entries(), "claim-2")!) as ThinkingEntry;
    expect(v3).toMatchObject({ form: "claim", version: 3 });
    expect("from" in v3).toBe(false);
    expect(claimFrom(r.entries(), "claim-2")).toBe("ST-F-026");
  });

  it("refuses a malformed or unlinked from on append and on import", () => {
    const base = { kind: "thinking", box: "think", version: 1, previousSeq: null, text: "x", because: "", frame: null, evidence: [], ideaSource: "student", kept: false } as const;
    expect(() => r.append({ ...base, from: "ST-F-026" } as never)).toThrow(/from names no claim/);
    expect(() => r.append({ ...base, claim: "claim-1", form: "think", from: "" } as never)).toThrow(/from is not claim-<n>/);
    expect(() => r.append({ ...base, claim: "claim-1", form: "think", from: 7 } as never)).toThrow(/from is not claim-<n>/);
    // Not a statement of the approved tables (merged with OX6's `from: claim-<n>`: a value that is neither is refused).
    expect(() => r.append({ ...base, claim: "claim-1", form: "think", from: "ST-F-999" } as never)).toThrow(/from is not claim-<n>/);
    expect(planTestClaim(r.entries(), { text: "x", from: "ST-F-999" })).toBeNull();
    expect(() => r.append({ ...base, claim: "claim-1", form: "think", from: "ST-F-026", evidence: [{ kind: "run", run: 1 }] } as never)).toThrow(/carries no evidence/);
    expect(() => r.append({ ...base, claim: "claim-1", form: "claim", from: "ST-F-026" } as never)).toThrow(/in the think form/);
    // Not answered yet: a posing alone is not enough.
    const p = pose();
    expect(() => r.append({ ...base, claim: "claim-1", form: "think", from: "ST-F-026" } as never)).toThrow(/from: ST-F-026 has no answer in the record/);
    r.append(wonderDraft(p, "a"));
    const a = r.append({ ...base, claim: "claim-1", form: "think", from: "ST-F-026" } as never) as ThinkingEntry;
    expect(() => r.append({ ...base, version: 2, previousSeq: a.seq, claim: "claim-1", form: "think", from: "ST-F-026" } as never)).toThrow(/first version/);
    // Export and import: identical bytes; a tampered from is refused naming its line.
    const text = exportJsonl(r.entries());
    expect(exportJsonl(parseExport(text).entries)).toBe(text);
    expect(() => parseExport(text.replace('"from":"ST-F-026"', '"from":"ST-F-005"'))).toThrow(/thinking entry refused: from: ST-F-005 has no answer/);
  });

  it("a record with no from reads exactly as before: claimsOf, the checks and the export are unchanged", () => {
    add("Rain floods.");
    expect(claimFrom(r.entries(), "claim-1")).toBeNull();
    expect(thinking().every((e) => !("from" in e))).toBe(true);
    const text = exportJsonl(r.entries());
    expect(text).not.toContain('"from"');
    expect(exportJsonl(parseExport(text).entries)).toBe(text);
  });
});

export type { EvidenceEntry };
