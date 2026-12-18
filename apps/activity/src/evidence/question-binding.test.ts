// @vitest-environment jsdom
// Plan 021, unit OX2, "the question in force" (docs/plans/2026-12-09-021-feat-open-exploration-plan.md, section 3.2 G4,
// OX-D3 best guess (a), section 8 OX2; docs/completion/021-OX2.md). Each attachment to the question and each
// sub-question belongs to the question in force at its seq on its page; the band shows only the current question's
// claims; earlier questions keep theirs in a collapsed "Earlier questions" section; no record change.
import { EVIDENCE_KINDS, type EvidenceEntry, type QuestionSetEntry } from "@hazbot/contracts";
import { beforeEach, describe, expect, it } from "vitest";
import { createRecord, type EvidenceRecord } from "./record";
import { createMemoryStore } from "./store";
import { questionBoundAt, questionInForceAt, questionKey } from "./question";
import { QUESTION_TARGET, attachedTo, earlierQuestionOf, planClaimAttach, planClaimRun, planMakeClaim, questionHistory } from "./claims";
import { floodRunLifecycle } from "../sims/flooding-model/run-lifecycle";
import { createSurface } from "../surface";
import { SIMS } from "../sims/index";
import { mountFloodWords } from "../features/flood-words";

const OPEN = "?sim=flooding-model&page=open&open=1&facts=1&attach=1&notebook=1&drafts=1&question=1";
const A2 = "?sim=flooding-model&page=a2p1&facts=1&attach=1&notebook=1&drafts=1&question=1";
const WRITTEN = "Why does the city flood more?";

let t = 90_000;
const newRecord = (page: string): EvidenceRecord => {
  const r = createRecord({ store: createMemoryStore([], "flooding-model"), now: () => ++t, sessionId: "ox2", runLifecycle: floodRunLifecycle });
  r.setRung(page);
  return r;
};
const ev = (r: EvidenceRecord, name: string, data: unknown = {}) => r.appendStreamEvent({ name, data, at: 0 })!;
const run = (r: EvidenceRecord): void => {
  ev(r, "SimulationStarted");
  ev(r, "SimulationEnded", { reason: "ByItself" });
  ev(r, "SimulationRestarted");
};
const written = (r: EvidenceRecord, text: string) => r.append({ kind: "question-set", source: "written", activity: null, text });
const chosen = (r: EvidenceRecord, activity: string) => r.append({ kind: "question-set", source: "chosen", activity, text: null });
const kinds = (r: EvidenceRecord, kind: string): EvidenceEntry[] => r.entries().filter((e) => e.kind === kind);

let app: HTMLElement;
beforeEach(() => {
  document.head.replaceChildren();
  document.body.replaceChildren();
  app = document.createElement("div");
  document.body.append(app);
});
const ctxFor = () => ({ sim: SIMS["flooding-model"] as never, surface: createSurface(app), debug: {} as any });
const q = (sel: string, root: ParentNode = app): HTMLElement => root.querySelector<HTMLElement>(sel)!;
const qa = (sel: string, root: ParentNode = app): HTMLElement[] => [...root.querySelectorAll<HTMLElement>(sel)];
const tid = (id: string, root: ParentNode = app) => q(`[data-testid="${id}"]`, root);
const card = (claim: string) => q(`[data-testid="claim-card"][data-claim="${claim}"]`);
// Plan 031 unit N (named edit): the words box's "Investigate my claim" now pins a new statement in the think form; this
// file's records are about claims ON the question, so each statement written here is then made a claim at the record
// (planMakeClaim, the form change "Post My Claim" starts with), as the box's Save made one before. Was: the box's Save
// alone, which wrote the claim form.
let cur: EvidenceRecord | null = null;
const write = (text: string, runNo = ""): void => {
  // Plan 031 iteration 2 (named edit): card mode has no run slot (I2-N5); the run is cited at the record (planClaimRun),
  // as the box's run slot cited it before. Was: the box's run pulldown set to `runNo`.
  (tid("flood-words-text") as HTMLTextAreaElement).value = text;
  tid("flood-words-save").click();
  const r = cur!;
  const id = ([...r.entries()].reverse().find((e) => e.kind === "thinking" && typeof e.claim === "string") as { claim: string }).claim;
  if (runNo !== "") r.append(planClaimRun(r.entries(), id, Number(runNo))!);
  const d = planMakeClaim(r.entries(), id);
  if (d) r.append(d);
};
const mount = (r: EvidenceRecord, search: string, page: string) => {
  cur = r;
  const ctx = ctxFor();
  const w = mountFloodWords(ctx, r, page, search)!;
  const band = document.createElement("section");
  const slot = document.createElement("div");
  slot.dataset.testid = "cq-attached";
  band.append(slot);
  w.cards!.bindQuestion(band);
  return { ctx, w, slot };
};
const subq = (text: string): void => {
  tid("claim-subq-add").click();
  (tid("claim-subq-input") as HTMLInputElement).value = text;
  tid("claim-subq-form").dispatchEvent(new Event("submit", { cancelable: true }));
};

describe("OX2's completion metric: a question changed on the open page", () => {
  it("claim-1 stays with the written question; claim-2 is under the chosen a3; status as the plan states", () => {
    const r = newRecord("open");
    run(r);
    written(r, WRITTEN);
    const { w, slot } = mount(r, OPEN, "open");
    write("Rain makes it flood more.", "1");
    tid("claim-attach-question", card("claim-1")).click();
    expect(kinds(r, "claim-attached")).toEqual([expect.objectContaining({ claim: "claim-1", target: "question" })]);
    chosen(r, "a3");
    write("Pavement makes it flood more.", "1");
    tid("claim-attach-question", card("claim-2")).click();
    const st = w.cards!.status();
    expect(st.underQuestion).toEqual(["claim-2"]);
    expect(st.earlierQuestions).toEqual([{ source: "written", text: WRITTEN, claims: ["claim-1"], subQuestions: [] }]);
    // The band: only claim-2.
    expect([...slot.children].map((x) => (x as HTMLElement).dataset.claim)).toEqual(["claim-2"]);
    // No entry was written by the change: two attaches, no detach.
    expect(kinds(r, "claim-attached")).toHaveLength(2);
    expect(kinds(r, "claim-detached")).toHaveLength(0);
  });

  // Named edit (plan 020 unit AP2): W-CQ-earlier is approved (the owner's round 2, 2026-12-09); was "the draft words",
  // "Earlier questions [draft]" and dataset.wording "draft".
  it("the Earlier questions section: collapsed, the approved words, the question with its claim; claim-1's mark names it", () => {
    const r = newRecord("open");
    run(r);
    written(r, WRITTEN);
    mount(r, OPEN, "open");
    write("Rain makes it flood more.", "1");
    tid("claim-attach-question", card("claim-1")).click();
    expect(tid("claim-earlier").hidden).toBe(true);
    chosen(r, "a3");
    const earlier = tid("claim-earlier") as HTMLDetailsElement;
    expect(earlier.hidden).toBe(false);
    expect(earlier.open).toBe(false);
    expect(tid("claim-earlier-summary").textContent).toBe("Earlier questions");
    expect(tid("claim-earlier-summary").dataset.wording).toBeUndefined();
    expect(qa('[data-testid="claim-earlier-text"]').map((x) => x.textContent)).toEqual([WRITTEN]);
    expect(qa('[data-testid="claim-earlier-claim"]').map((x) => x.dataset.claim)).toEqual(["claim-1"]);
    expect(qa('[data-testid="claim-earlier"] button')).toEqual([]);
    // The card stays in the list, marked with the earlier question (W-CL-on and the question's words), Detach kept.
    expect(tid("claim-mark", card("claim-1")).textContent).toContain(`On: ${WRITTEN}`);
    expect(tid("claim-detach", card("claim-1"))).not.toBeNull();
  });

  // Named edit (plan 020 unit AP2): W-CQ-earlier is approved (the owner's round 2), so without drafts=1 the section is
  // shown, unmarked; was "is not shown (its row is a draft)" and expect(...hidden).toBe(true).
  it("without drafts=1 the section is shown, unmarked (its row is approved, AP2); the status still reports the history", () => {
    const r = newRecord("open");
    run(r);
    written(r, WRITTEN);
    const { w } = mount(r, OPEN.replace("&drafts=1", ""), "open");
    write("Rain makes it flood more.", "1");
    tid("claim-attach-question", card("claim-1")).click();
    chosen(r, "a3");
    expect(tid("claim-earlier").hidden).toBe(false);
    expect(tid("claim-earlier-summary").textContent).toBe("Earlier questions");
    expect(w.cards!.status().earlierQuestions).toEqual([{ source: "written", text: WRITTEN, claims: ["claim-1"], subQuestions: [] }]);
  });

  it("sub-questions belong to the question in force when written; an earlier one moves with its question", () => {
    const r = newRecord("open");
    run(r);
    written(r, WRITTEN);
    const { w } = mount(r, OPEN, "open");
    write("Rain makes it flood more.", "1");
    subq("Does more rain mean more water?");
    const sel = tid("claim-attach-target", card("claim-1")) as HTMLSelectElement;
    sel.value = "subq-1";
    sel.dispatchEvent(new Event("change"));
    tid("claim-attach", card("claim-1")).click();
    chosen(r, "a3");
    // Plan 031 iteration 2 (I2-N4 d; named edit): sub-questions are listed once, in My Questions, every one (any
    // question); the question in force's own list under the control is gone. Was: no `claim-subq` here (none in force).
    expect(qa('[data-question-kind="sub"]').map((x) => x.dataset.question)).toEqual(["subq-1"]);
    // With no sub-question in force, the card offers the one button for the question again.
    expect(tid("claim-attach-question", card("claim-1")).hidden).toBe(false);
    expect(w.cards!.status().earlierQuestions).toEqual([
      { source: "written", text: WRITTEN, claims: [], subQuestions: [{ id: "subq-1", text: "Does more rain mean more water?", claims: ["claim-1"] }] },
    ]);
    expect(qa('[data-testid="claim-earlier-subq"]').map((x) => x.dataset.subq)).toEqual(["subq-1"]);
    subq("Does pavement matter?");
    expect(qa('[data-question-kind="sub"]').map((x) => x.dataset.question)).toEqual(["subq-1", "subq-2"]); // was claim-subq ["subq-2"]
  });

  it("the same question set again brings its claims back to the band (a question is its words, or its activity)", () => {
    const r = newRecord("open");
    run(r);
    written(r, WRITTEN);
    const { w } = mount(r, OPEN, "open");
    write("Rain makes it flood more.", "1");
    tid("claim-attach-question", card("claim-1")).click();
    chosen(r, "a3");
    written(r, WRITTEN);
    expect(w.cards!.status().underQuestion).toEqual(["claim-1"]);
    expect(w.cards!.status().earlierQuestions).toEqual([{ source: "chosen", text: expect.any(String), claims: [], subQuestions: [] }]);
  });

  it("an attachment made before any question belongs to the page's first question", () => {
    const r = newRecord("open");
    run(r);
    const { w } = mount(r, OPEN, "open");
    write("Rain makes it flood more.", "1");
    tid("claim-attach-question", card("claim-1")).click();
    expect(w.cards!.status().underQuestion).toEqual(["claim-1"]);
    written(r, WRITTEN);
    expect(w.cards!.status().underQuestion).toEqual(["claim-1"]);
    chosen(r, "a3");
    expect(w.cards!.status()).toMatchObject({ underQuestion: [], earlierQuestions: [{ source: "written", text: WRITTEN, claims: ["claim-1"] }] });
  });
});

describe("activity pages: nothing changes", () => {
  it("each page of an activity writes its own entry for the same question: claims attached on a2p1 show on a2p6; nothing is earlier", () => {
    const r = newRecord("a2p1");
    run(r);
    r.append({ kind: "question-set", source: "activity", activity: "a2", text: null });
    mount(r, A2, "a2p1");
    write("Rain makes it flood more.", "1");
    tid("claim-attach-question", card("claim-1")).click();
    r.setRung("a2p6");
    r.append({ kind: "question-set", source: "activity", activity: "a2", text: null });
    document.body.replaceChildren();
    app = document.createElement("div");
    document.body.append(app);
    const { w } = mount(r, A2.replace("a2p1", "a2p6"), "a2p6");
    expect(w.cards!.status()).toMatchObject({ underQuestion: ["claim-1"], earlierQuestions: [] });
    expect(tid("claim-earlier").hidden).toBe(true);
  });

  it("a record with no question-set entry reads as attachedTo does", () => {
    const r = newRecord("a2p1");
    run(r);
    const { w } = mount(r, A2, "a2p1");
    write("Rain makes it flood more.", "1");
    tid("claim-attach-question", card("claim-1")).click();
    expect(w.cards!.status().underQuestion).toEqual(attachedTo(r.entries(), QUESTION_TARGET));
    expect(w.cards!.status().earlierQuestions).toEqual([]);
  });

  // Plan 024, unit CM1 (CM-D8; a named edit): the base length is 30 since CM1 added `cmm-turn` (a "Change my mind" turn,
  // written only under cmm=1). Was: "has its base length, 29" and `toHaveLength(29)`.
  // Plan 025, round 5, SB-record (unit SB-R; a named edit): the base length is 31 since SB-R added `storyboard` (one
  // edit op of the storyboard, written only under storyboard=1). Was: "has its base length, 30" and `toHaveLength(30)`.
  // Plan 031, unit Q (a named edit): the base length is 32 since unit Q added `tour-words` (words a page tour showed
  // beside a control, written only while a tour plays, tour=1). Was: "has its base length, 31" and `toHaveLength(31)`.
  // The owl (docs/completion/034-OWL.md, ported in 033-O1; a named edit): the base length is 33 since the owl added
  // `owl-response` (the student's response to the owl's question, written only under owl=1). Was: "has its base length, 32" and `toHaveLength(32)`.
  it("no new evidence kind (EVIDENCE_KINDS has its base length, 33)", () => {
    expect(EVIDENCE_KINDS).toHaveLength(33);
  });
});

describe("the pure folds", () => {
  const qs = (seq: number, rung: string, source: QuestionSetEntry["source"], activity: string | null, text: string | null): QuestionSetEntry =>
    ({ seq, at: seq, rung, kind: "question-set", source, activity, text }) as QuestionSetEntry;
  const entries: EvidenceEntry[] = [qs(2, "open", "written", null, "A?"), qs(5, "open", "chosen", "a3", null), qs(7, "a2p1", "activity", "a2", null)];

  it("questionInForceAt: the latest question-set before the seq on that page", () => {
    expect(questionInForceAt(entries, "open", 1)).toBeNull();
    expect(questionInForceAt(entries, "open", 2)).toBeNull();
    expect(questionInForceAt(entries, "open", 3)?.seq).toBe(2);
    expect(questionInForceAt(entries, "open", 6)?.seq).toBe(5);
    expect(questionInForceAt(entries, "open", 99)?.seq).toBe(5);
    expect(questionInForceAt(entries, "a2p1", 6)).toBeNull();
    expect(questionInForceAt(entries, "a2p1", 8)?.seq).toBe(7);
  });
  it("questionBoundAt: before the page's first question, that first question; a page with none, null", () => {
    expect(questionBoundAt(entries, "open", 1)?.seq).toBe(2);
    expect(questionBoundAt(entries, "open", 4)?.seq).toBe(2);
    expect(questionBoundAt(entries, "a3p4", 4)).toBeNull();
  });
  it("questionKey: an activity's question by its activity, a written one by its words", () => {
    expect(questionKey(null)).toBeNull();
    expect(questionKey(entries[0] as QuestionSetEntry)).toBe("written:A?");
    expect(questionKey(entries[1] as QuestionSetEntry)).toBe(questionKey(qs(9, "a3p4", "activity", "a3", null)));
  });
  it("questionHistory and earlierQuestionOf on the plan's record, built by the plans", () => {
    const r = newRecord("open");
    run(r);
    written(r, WRITTEN);
    mount(r, OPEN, "open");
    write("Rain makes it flood more.", "1");
    r.append(planClaimAttach(r.entries(), "claim-1", QUESTION_TARGET)!);
    chosen(r, "a3");
    const h = questionHistory(r.entries(), "open", (p) => p);
    expect(h.current).toMatchObject({ source: "chosen", activity: "a3" });
    expect(h.underQuestion).toEqual([]);
    expect(h.earlier.map((g) => [g.key, g.claims])).toEqual([[`written:${WRITTEN}`, ["claim-1"]]]);
    expect(earlierQuestionOf(r.entries(), "open", "claim-1")).toMatchObject({ source: "written", text: WRITTEN });
  });
});
