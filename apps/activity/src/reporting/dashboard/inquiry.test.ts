// @vitest-environment jsdom
// Plan 021, unit OX7 (docs/plans/2026-12-09-021-feat-open-exploration-plan.md, sections 6.3 and 8; OX-D15 best guess
// (a); docs/completion/021-OX7.md): the dashboard's Inquiry section, display only. SYNTHETIC records only: an open-page
// record built with the record's own plans (evidence/claims.ts) plus a hand-made "Prove me wrong" posing and answer in
// PW1's shapes (as packages/reporting/src/notebook.test.ts builds them); an activity-page record; the empty record; the
// synthetic wildfire fixture the G8 spec uses.
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { FLOOD_QUESTIONS, type EvidenceEntry } from "@hazbot/contracts";
import { readCtRuleSet, redactNames } from "@hazbot/reporting";
import { createRecord, type EvidenceRecord } from "../../evidence/record";
import { createMemoryStore } from "../../evidence/store";
import { planClaimAttach, planClaimDetach, planClaimEdit, planMakeClaim, planNewClaim, planStillInvestigating, planSubQuestion } from "../../evidence/claims";
import { floodRunLifecycle } from "../../sims/flooding-model/run-lifecycle";
import { buildDashboard } from "./model";
import { renderDashboard } from "./view";
import { DASHBOARD_CSS } from "./style";
import { INQUIRY_NOTE, inquiryView } from "./inquiry";

const HERE = dirname(fileURLToPath(import.meta.url));
const RULES = readCtRuleSet(JSON.parse(readFileSync(resolve(HERE, "../../../../../packages/reporting/rules/ct-rules-2.json"), "utf8")));
const NOW = 1796090000000;

// The learner's words, each holding a name so the redaction shows.
const Q1 = "Does Maria's levee make floods worse downstream?";
const SUBQ = "Does the levee height matter to Tom Smith?";
const C1_V1 = "Levees push water downstream.";
const C1_V3 = "Levees push water downstream, says Maria.";
const C2 = "Higher levees hold more water.";
const C3 = "Pavement makes floods bigger.";
const C4 = "Rain alone floods the city.";
const REASON = "Because Maria's run showed it.";
const red = (s: string): string => redactNames(s).text;

let t = 1796084130000;
const newRecord = (page: string, sid: string): EvidenceRecord => {
  const r = createRecord({ store: createMemoryStore([], "flooding-model"), now: () => (t += 1000), sessionId: sid, runLifecycle: floodRunLifecycle });
  r.setRung(page);
  return r;
};
const run = (r: EvidenceRecord): void => {
  for (const name of ["SimulationStarted", "SimulationEnded", "SimulationRestarted"]) r.appendStreamEvent({ name, data: name === "SimulationEnded" ? { reason: "ByItself" } : {}, at: 0 });
};
const must = <T>(x: T | null): T => {
  expect(x).not.toBeNull();
  return x!;
};
const put = (r: EvidenceRecord, d: Parameters<EvidenceRecord["append"]>[0] | null) => must(r.append(must(d)));

// The open-page record. Seqs are read back from the record, never assumed.
function openRecord(): { entries: EvidenceEntry[]; seq: Record<string, number> } {
  const r = newRecord("open", "synthetic-ox7");
  const seq: Record<string, number> = {};
  run(r); // run 1
  seq.q1 = put(r, { kind: "question-set", source: "written", activity: null, text: Q1 }).seq;
  seq.q1vars = put(r, { kind: "question-set", source: "written", activity: null, text: Q1, variables: ["levees"] }).seq;
  // claim-1: "I claim" with no evidence, "Still investigating" -> "I think", an edit citing run 1, "Make this a Claim".
  seq.c1v1 = put(r, planNewClaim(r.entries(), { text: C1_V1, evidence: [] })).seq;
  seq.c1v2 = put(r, planStillInvestigating(r.entries(), "claim-1")).seq;
  run(r); // run 2
  seq.c1v3 = put(r, planClaimEdit(r.entries(), "claim-1", { text: C1_V3, evidence: [{ kind: "run", run: 2 }] })).seq;
  seq.c1v4 = put(r, planMakeClaim(r.entries(), "claim-1")).seq;
  put(r, planClaimAttach(r.entries(), "claim-1", "question"));
  // A sub-question with claim-2 under it.
  seq.subq = put(r, planSubQuestion(r.entries(), SUBQ)).seq;
  put(r, planNewClaim(r.entries(), { text: C2, evidence: [{ kind: "run", run: 1 }] }));
  put(r, planClaimAttach(r.entries(), "claim-2", "subq-1"));
  // Change question: the learner chooses activity 3's question; claim-3 under it; claim-4 attached, then detached.
  seq.q2 = put(r, { kind: "question-set", source: "chosen", activity: "a3", text: null }).seq;
  put(r, planNewClaim(r.entries(), { text: C3, evidence: [{ kind: "run", run: 2 }] }));
  put(r, planClaimAttach(r.entries(), "claim-3", "question"));
  put(r, planNewClaim(r.entries(), { text: C4, evidence: [{ kind: "run", run: 1 }] }));
  seq.c4att = put(r, planClaimAttach(r.entries(), "claim-4", "question")).seq;
  seq.c4det = put(r, planClaimDetach(r.entries(), "claim-4", "question")).seq;
  // "Prove me wrong": support, posing, a disagree citing run 2, its reason (PW1's shapes).
  const entries = [...r.entries()];
  const last = entries.at(-1)!;
  const n = last.seq;
  const at = last.at;
  const base = (k: number) => ({ seq: n + k, at: at + k * 1000, rung: "open" });
  seq.support = n + 1;
  seq.posing = n + 2;
  seq.answer = n + 3;
  entries.push(
    { ...base(1), kind: "support", intent: "rival", target: "ST-F-005", ladderRung: 6, source: "rules", presenter: "activity", decisionKey: `R-prove:${n}:ST-F-005` } as unknown as EvidenceEntry,
    { ...base(2), kind: "statement", statementId: "ST-F-005", words: "(the posed words)", presenter: "activity", response: null, supportSeq: n + 1 } as unknown as EvidenceEntry,
    { ...base(3), kind: "statement", statementId: "ST-F-005", response: "disagree", posedSeq: n + 2, evidence: [{ kind: "run", run: 2 }], prediction: null, assistance: "prompted-content", supportSeq: n + 1 } as unknown as EvidenceEntry,
    { ...base(4), kind: "rationale", stanceSeq: n + 3, question: "Your reason", text: REASON, version: 1, previousSeq: null, assistance: "prompted-neutral", supportSeq: null } as unknown as EvidenceEntry,
  );
  return { entries, seq };
}

function render(entries: readonly EvidenceEntry[], sim: "flooding-model" | "wildfire-model" = "flooding-model"): HTMLElement {
  const root = document.createElement("div");
  document.body.replaceChildren(root);
  renderDashboard(root, buildDashboard(entries, sim, RULES, NOW), { updatedAt: NOW, why: "test" });
  return root;
}
const texts = (root: ParentNode, testid: string): string[] => [...root.querySelectorAll(`[data-testid="${testid}"]`)].map((x) => x.textContent ?? "");

describe("the Inquiry section's reader (pure)", () => {
  it("lists the questions in record order, with their claims, sub-questions, evidence and form history", () => {
    const { entries, seq } = openRecord();
    const iq = buildDashboard(entries, "flooding-model", RULES, NOW).inquiry;
    expect(iq.any).toBe(true);
    expect(iq.questions.map((q) => [q.source, q.page, q.text, q.activity, q.approved, q.variables, q.seqs])).toEqual([
      ["written", "open", red(Q1), null, null, ["levees"], [seq.q1, seq.q1vars]],
      ["chosen", "open", null, "a3", FLOOD_QUESTIONS.find((r) => r.activity === "a3")!.text, null, [seq.q2]],
    ]);
    expect(red(Q1)).toBe("Does [name withheld] levee make floods worse downstream?");
    const [q1, q2] = iq.questions;
    expect(q1!.claims.map((c) => c.claim)).toEqual(["claim-1"]);
    expect(q1!.subQuestions.map((s) => [s.id, s.text, s.claims.map((c) => c.claim)])).toEqual([["subq-1", red(SUBQ), ["claim-2"]]]);
    expect(q2!.claims.map((c) => c.claim)).toEqual(["claim-3"]);
    const c1 = q1!.claims[0]!;
    expect(c1.form).toBe("claim");
    expect(c1.text).toBe(red(C1_V3));
    expect(c1.forms).toEqual(["claim", "think", "claim"]);
    expect(c1.versions.map((v) => [v.seq, v.form, v.evidence])).toEqual([
      [seq.c1v1, "claim", []],
      [seq.c1v2, "think", []],
      [seq.c1v3, "think", ["run 2"]],
      [seq.c1v4, "claim", ["run 2"]],
    ]);
    expect(c1.runs).toEqual([2]);
    expect(iq.unattached.map((c) => c.claim)).toEqual(["claim-4"]);
  });

  it("gives the answers to \"Prove me wrong\" and the revisions, in record order", () => {
    const { entries, seq } = openRecord();
    const iq = buildDashboard(entries, "flooding-model", RULES, NOW).inquiry;
    expect(iq.refutations).toEqual([
      {
        posedSeq: seq.posing,
        at: expect.any(Number),
        page: "open",
        statement: "ST-F-005",
        words: "(the posed words)",
        answers: [{ seq: seq.answer, at: expect.any(Number), page: "open", response: "disagree", evidence: ["run 2"], noEvidence: null, reason: red(REASON) }],
      },
    ]);
    expect(red(REASON)).not.toContain("Maria");
    expect(iq.revisions.map((r) => [r.claim, r.kind, r.seq, r.fromSeq, r.runsBetween, r.target])).toEqual([
      ["claim-1", "to-think", seq.c1v2, seq.c1v1, [], null],
      ["claim-1", "edit", seq.c1v3, seq.c1v2, [2], null],
      ["claim-1", "to-claim", seq.c1v4, seq.c1v3, [], null],
      ["claim-4", "detached", seq.c4det, seq.c4att, [], "the question"],
    ]);
    expect(iq.revisions[1]!.before).toBe(C1_V1);
    expect(iq.revisions[1]!.after).toBe(red(C1_V3));
  });

  it("is the same for any simulation: without a curriculum, a page is its own group and an activity's question has no words", () => {
    const { entries } = openRecord();
    const iq = inquiryView(entries);
    expect(iq.questions.map((q) => [q.source, q.approved, q.claims.map((c) => c.claim)])).toEqual([
      ["written", null, ["claim-1"]],
      ["chosen", null, ["claim-3"]],
    ]);
  });

  it("shows an activity page's own question only as the parent of what the learner attached or wrote", () => {
    const bare = newRecord("a2p1", "synthetic-ox7-a2");
    bare.append({ kind: "question-set", source: "activity", activity: "a2", text: null });
    expect(buildDashboard([...bare.entries()], "flooding-model", RULES, NOW).inquiry.any).toBe(false);

    const r = newRecord("a2p1", "synthetic-ox7-a2b");
    r.append({ kind: "question-set", source: "activity", activity: "a2", text: null });
    run(r);
    put(r, planNewClaim(r.entries(), { text: "Rain makes it bigger.", evidence: [{ kind: "run", run: 1 }] }));
    put(r, planClaimAttach(r.entries(), "claim-1", "question"));
    const iq = buildDashboard([...r.entries()], "flooding-model", RULES, NOW).inquiry;
    expect(iq.questions.map((q) => [q.source, q.page, q.activity, q.approved, q.claims.map((c) => c.claim)])).toEqual([
      ["activity", "a2p1", "a2", FLOOD_QUESTIONS.find((x) => x.activity === "a2")!.text, ["claim-1"]],
    ]);
  });
});

describe("the Inquiry section on the dashboard (jsdom)", () => {
  it("renders the questions in record order with their claims and sub-questions, the answers and the revisions", () => {
    const { entries } = openRecord();
    const root = render(entries);
    const sec = root.querySelector('[data-testid="dash-inquiry"]')!;
    expect(sec).not.toBeNull();
    expect(sec.querySelector('[data-testid="dash-inquiry-note"]')!.textContent).toBe(INQUIRY_NOTE);
    expect(texts(sec, "dash-inq-question-text")).toEqual([`“${red(Q1)}”`, `Activity a3: “${FLOOD_QUESTIONS.find((r) => r.activity === "a3")!.text}”`]);
    expect(texts(sec, "dash-inq-source")).toEqual(["written", "chosen"]);
    expect(texts(sec, "dash-inq-variables")).toEqual(["Variables confirmed: levees"]);
    const qs = [...sec.querySelectorAll('[data-testid="dash-inq-question"]')];
    expect(qs.map((q) => [...q.querySelectorAll(':scope > ul > [data-testid="dash-inq-claim"]')].map((c) => c.getAttribute("data-claim")))).toEqual([["claim-1"], ["claim-3"]]);
    expect(texts(qs[0]!, "dash-inq-subq-text")).toEqual([`“${red(SUBQ)}”`]);
    expect([...qs[0]!.querySelectorAll('[data-testid="dash-inq-subq"] [data-testid="dash-inq-claim"]')].map((c) => c.getAttribute("data-claim"))).toEqual(["claim-2"]);
    const c1 = sec.querySelector('[data-testid="dash-inq-claim"][data-claim="claim-1"]')!;
    expect(c1.querySelector('[data-testid="dash-inq-claim-text"]')!.textContent).toBe(`“${red(C1_V3)}”`);
    expect(c1.querySelector('[data-testid="dash-inq-forms"]')!.textContent).toBe("Form: I claim → I think → I claim");
    expect(c1.querySelector('[data-testid="dash-inq-evidence"]')!.textContent).toBe("Evidence now: run 2");
    expect(c1.querySelectorAll('[data-testid="dash-inq-version"]')).toHaveLength(4);
    expect([...sec.querySelectorAll('[data-testid="dash-inq-unattached"] [data-testid="dash-inq-claim"]')].map((c) => c.getAttribute("data-claim"))).toEqual(["claim-4"]);
    const ans = sec.querySelector('[data-testid="dash-inq-answer"]')!;
    expect(ans.getAttribute("data-response")).toBe("disagree");
    expect(ans.textContent).toContain("cites run 2");
    expect(sec.querySelector('[data-testid="dash-inq-reason"]')!.textContent).toBe(`Reason (names withheld): “${red(REASON)}”`);
    expect([...sec.querySelectorAll('[data-testid="dash-inq-revision"]')].map((x) => x.getAttribute("data-kind"))).toEqual(["to-think", "edit", "to-claim", "detached"]);
    // No learner's name reaches the section.
    expect(sec.textContent).not.toMatch(/Maria|Tom Smith/);
  });

  it("shows no level, no ladder and no ramp colour (as G8's systems band)", () => {
    const root = render(openRecord().entries);
    const sec = root.querySelector('[data-testid="dash-inquiry"]')!;
    expect(sec.querySelectorAll(".lvl, .ladder, .seg, [data-level], [data-state], .badge-model")).toHaveLength(0);
    for (const el of sec.querySelectorAll("*")) expect(el.getAttribute("class") ?? "").not.toMatch(/(^|\s)(l[1-4]|st-[a-z-]+|fill|reached)(\s|$)/);
    // The section's own CSS uses only neutral tokens.
    const rules = DASHBOARD_CSS.split("\n").filter((l) => /\.inq/.test(l));
    expect(rules.length).toBeGreaterThan(10);
    for (const l of rules) expect(l).not.toMatch(/var\(--(l[1-4]|seen|accent|select|model|warn|wash|unknown|hatch)/);
    // Nothing in it is a level word.
    expect(sec.textContent).not.toMatch(/\b(Exploring|Analyzing|Integrating|Extending|provisional)\b/);
  });

  it("is left out when the record holds no question, claim or counterclaim", () => {
    const fixture = readFileSync(resolve(HERE, "../../../../../fixtures/wildfire-model/evidence-statement.jsonl"), "utf8")
      .split("\n")
      .filter((l) => l.trim() !== "")
      .map((l) => JSON.parse(l) as EvidenceEntry);
    expect(render(fixture, "wildfire-model").querySelector('[data-testid="dash-inquiry"]')).toBeNull();
    expect(render([]).querySelector('[data-testid="dash-inquiry"]')).toBeNull();
  });
});

// Plan 020, unit RS3 (docs/completion/020-RS3.md): the same open-page record, rated. The offer the dashboard infers
// from the record (pipeline.ts `plan020Switches`) opens the new evidence, and rule set 3 weighs it.
describe("the open-page record under rule set 3 (RS3)", () => {
  const RULES3 = readCtRuleSet(JSON.parse(readFileSync(resolve(HERE, "../../../../../packages/reporting/rules/ct-rules-3.json"), "utf8")));
  it("infers the question, the notebook and the counterclaim card from the record", async () => {
    const { plan020Switches } = await import("./pipeline");
    expect(plan020Switches("open", openRecord().entries)).toEqual({ question: "open", notebook: true, counterclaims: ["ST-F-005"] });
    expect(plan020Switches("a2p1", openRecord().entries)).toEqual({});
  });

  it("rates it with no problem; the counterclaim answer gives 3.1 Exploring; a written question with an unaided sub-question 1.1 Analyzing", () => {
    const view = buildDashboard(openRecord().entries, "flooding-model", RULES3, NOW);
    expect(view.problems).toEqual([]);
    const ct = view.frameworks.find((f) => f.id === "critical-thinking")!;
    const lv = (id: string) => ct.indicators.find((i) => i.id === id)!;
    expect([lv("3.1").level?.level, lv("3.1").level?.rule]).toEqual(["Exploring", "3.1-exploring-disagreed-with-a-counterclaim-citing-a-run"]);
    expect([lv("1.1").level?.level, lv("1.1").level?.rule]).toEqual(["Analyzing", "1.1-analyzing-wrote-a-sub-question-unaided"]);
  });
});
