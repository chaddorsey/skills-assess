// @vitest-environment jsdom
// Plan 018, unit I2 (docs/completion/018-I2.md): on the flood card, behind `ask=1`, the evidence request's two new
// choices (D1), no picker for a statement no run can bear on (M3, D6), and "Why?" after every answer (e2), every new
// string only through scaffoldWords (TD5). Against a real record and a real DOM, as flood-statement.test.ts does.
import { type EvidenceEntry, type StreamEvent } from "@hazbot/contracts";
import { beforeEach, describe, expect, it } from "vitest";
import { createRecord, type EvidenceRecord } from "../evidence/record";
import { createMemoryStore } from "../evidence/store";
import { floodRunLifecycle } from "../sims/flooding-model/run-lifecycle";
import { createSurface } from "../surface";
import { floodAskOn, floodBearsOnRuns, mountFloodStatement } from "./flood-statement";

const ev = (name: string, data: unknown = null): StreamEvent => ({ name, data, at: 0 });
const started = (): StreamEvent =>
  ev("SimulationStarted", { rainIntensity: "heavy", stormDuration: 3, startingWaterLevel: "medium", simulationLength: 14, presetName: "past", activeTimePeriod: "past", levees: [] });
const ended = ev("SimulationEnded", { reason: "ByItself", outcome: { timeInDays: 14, floodAreaAcres: 0, baselineGaugeReadings: [], finalGaugeReadings: [] } });

let t = 1_000;
let app: HTMLElement;
beforeEach(() => {
  document.body.replaceChildren();
  app = document.createElement("div");
  document.body.append(app);
});
const newRecord = (page: string): EvidenceRecord => {
  const r = createRecord({ store: createMemoryStore([], "flooding-model"), now: () => ++t, sessionId: "i2-test", runLifecycle: floodRunLifecycle });
  r.setRung(page);
  return r;
};
function mount(page: string, search: string, runs = 1) {
  const r = newRecord(page);
  for (let i = 0; i < runs; i++) for (const e of [started(), ended, ev("SimulationRestarted")]) r.appendStreamEvent(e);
  const ctx = { sim: { key: "flooding-model" } as never, surface: createSurface(app), debug: {} as Record<string, unknown> as never };
  const fs = mountFloodStatement(ctx, r, page, `?sim=flooding-model&page=${page}&statements=1&opening=beside${search}`)!;
  const q = <E extends HTMLElement>(id: string) => app.querySelector<E>(`[data-testid="${id}"]`);
  const click = (id: string) => q<HTMLButtonElement>(id)!.click();
  const of = (k: string) => r.entries().filter((e) => e.kind === k) as EvidenceEntry[];
  return { r, fs, q, click, of };
}
const answers = (r: EvidenceRecord) => r.entries().filter((e) => e.kind === "statement" && e.response !== null) as Extract<EvidenceEntry, { kind: "statement" }>[];

describe("the switch and the claim rule", () => {
  it("ask=1 only", () => {
    expect(floodAskOn("")).toBe(false);
    expect(floodAskOn("?ask=true")).toBe(false);
    expect(floodAskOn("?statements=1&ask=1")).toBe(true);
  });
  it("a run can bear on a revealable claim, on a misconception through its counterpart, never on a cannot-show claim or an about statement", () => {
    expect(floodBearsOnRuns("ST-F-008")).toBe(true);
    expect(floodBearsOnRuns("ST-F-002")).toBe(true);
    expect(floodBearsOnRuns("ST-F-034")).toBe(true);
    expect(floodBearsOnRuns("ST-F-035")).toBe(false);
    expect(floodBearsOnRuns("ST-F-036")).toBe(false);
    // Unit CG2 (plan 020, 2026-12-09, CG1's best guess CG-12; docs/completion/020-CG2.md; was false, an about
    // statement): ST-F-012 is now a misconception claim record that reads ST-F-013's reveal, so a run bears on it.
    // ST-F-022 (still about: risk-and-consequence, CG-06 "stays") takes its place as the about example.
    expect(floodBearsOnRuns("ST-F-012")).toBe(true);
    expect(floodBearsOnRuns("ST-F-022")).toBe(false);
    expect(floodBearsOnRuns("ST-F-007")).toBe(false);
  });
});

describe("with drafts=1 (the owner's review and tests)", () => {
  it("Agree citing a run, then a Why? reply: one rationale following the answer, prompted-neutral, the question as shown", () => {
    const m = mount("a2p1", "&ask=1&drafts=1");
    m.fs.pose("ST-F-008");
    m.click("statement-agree");
    m.q<HTMLSelectElement>("statement-run")!.value = "1";
    m.click("statement-use-run");
    expect(m.q("statement-why")!.hidden).toBe(false);
    // Plan 018 unit W1: changed by the owner's wording marks (docs/completion/018-W1-marks.md): W1-why-prompt approved, so unmarked (was "Why? [draft]", data-wording "draft").
    expect(m.q("statement-why-prompt")!.textContent).toBe("Why?");
    expect(m.q("statement-why-prompt")!.dataset.wording).toBeUndefined();
    m.q<HTMLTextAreaElement>("statement-why-text")!.value = "  invented  ";
    m.click("statement-why-save");
    const [a] = answers(m.r);
    expect(m.of("rationale")).toMatchObject([{ kind: "rationale", stanceSeq: a!.seq, question: "Why?", text: "invented", version: 1, previousSeq: null, assistance: "prompted-neutral", supportSeq: null }]);
    expect(m.q("statement-why")!.hidden).toBe(true);
    // The reply is never shown back.
    expect(app.textContent).not.toContain("invented");
  });

  // Plan 018 unit W1: changed by the owner's wording marks (docs/completion/018-W1-marks.md): W2-not-seen approved with choice b, "I haven't seen this happen" (was "I haven't seen it yet",
  // marked "[draft]").
  it("\"I haven't seen this happen\": one uncited answer, not-seen-yet, prompted-content; a skipped Why? writes nothing", () => {
    const m = mount("a2p1", "&ask=1&drafts=1");
    m.fs.pose("ST-F-008");
    m.click("statement-disagree");
    expect(m.q("statement-not-seen")!.textContent).toBe("I haven't seen this happen");
    m.click("statement-not-seen");
    expect(answers(m.r)).toMatchObject([{ response: "disagree", evidence: [], noEvidence: "not-seen-yet", prediction: null, assistance: "prompted-content", supportSeq: null }]);
    m.q<HTMLTextAreaElement>("statement-why-text")!.value = "a reason not saved";
    m.click("statement-why-skip");
    expect(m.of("rationale")).toEqual([]);
  });

  it("\"None of these\" with a run; with no run only \"I haven't seen it yet\" is offered and Agree is on", () => {
    const m = mount("a2p1", "&ask=1&drafts=1");
    m.fs.pose("ST-F-008");
    m.click("statement-agree");
    m.click("statement-none-of-these");
    expect(answers(m.r)).toMatchObject([{ response: "agree", noEvidence: "none-of-these" }]);
    const n = mount("a2p1", "&ask=1&drafts=1", 0);
    n.fs.pose("ST-F-008");
    expect(n.q<HTMLButtonElement>("statement-agree")!.disabled).toBe(false);
    n.click("statement-agree");
    expect(n.q("statement-none-of-these")!.hidden).toBe(true);
    expect(n.q("statement-not-seen")!.hidden).toBe(false);
  });

  // Plan 018 unit W1: changed by the owner's wording marks (docs/completion/018-W1-marks.md): W1-why-after-wonder B, "Do not ask "Why?" after Wonder", so the Why? box stays hidden after
  // Wonder and no rationale follows it (was: "Wonder and the opinion answer are followed by Why? too", the box shown
  // after Wonder, a reply "because x" saved as a rationale following the Wonder answer).
  it("Wonder is not followed by Why? (W1-why-after-wonder B); the opinion answer is; an empty reply writes nothing", () => {
    const m = mount("a2p1", "&ask=1&drafts=1");
    m.fs.pose("ST-F-008");
    m.click("statement-wonder");
    for (const k of ["if", "then", "will", "because"]) m.q<HTMLInputElement>(`statement-frame-${k}`)!.value = "x";
    m.click("statement-save-prediction");
    expect(m.q("statement-why")!.hidden).toBe(true);
    const o = mount("a2p1", "&ask=1&drafts=1");
    o.fs.card.pose("ST-F-008", null, ["agree", "disagree", "wonder", "opinion"]);
    o.click("statement-opinion");
    expect(o.q("statement-why")!.hidden).toBe(false);
    o.q<HTMLTextAreaElement>("statement-why-text")!.value = "   ";
    o.click("statement-why-save");
    expect(o.of("rationale")).toEqual([]);
    expect(answers(m.r)).toMatchObject([{ response: "wonder" }]);
    expect(m.of("rationale")).toEqual([]);
  });

  it("a statement whose claim no run can show: no picker, the stance saved as cannot-show, then Why?", () => {
    const m = mount("a3p4", "&ask=1&drafts=1");
    m.fs.pose("ST-F-035");
    m.click("statement-agree");
    expect(m.q("statement-cite")!.hidden).toBe(true);
    expect(answers(m.r)).toMatchObject([{ statementId: "ST-F-035", response: "agree", evidence: [], noEvidence: "cannot-show" }]);
    expect(m.q("statement-why")!.hidden).toBe(false);
    expect(m.q("statement-none-of-these")).toBeNull();
  });
});

// Plan 018 unit W1: changed by the owner's wording marks (docs/completion/018-W1-marks.md): every W row the card draws is approved (or its place
// confirmed), so without drafts=1 the card draws them as drafts=1 does, unmarked; it is no longer today's card. Was:
// "without drafts=1 (every W row still a draft)": with ask=1 the DOM exactly today's (no ask=1) before and after a
// cited answer; with no run Agree off for ST-F-008 and ST-F-007; ST-F-007 with a run: today's DOM and picker, no answer.
describe("without drafts=1 (the card's W rows approved)", () => {
  const html = () => app.innerHTML;
  it("with ask=1 the card's DOM is exactly the drafts=1 card's, before and after a cited answer; nothing marked", () => {
    const a = mount("a2p1", "&ask=1&drafts=1");
    a.fs.pose("ST-F-008");
    const before = html();
    a.click("statement-agree");
    a.q<HTMLSelectElement>("statement-run")!.value = "1";
    a.click("statement-use-run");
    const after = html();
    document.body.replaceChildren((app = document.createElement("div")));
    const b = mount("a2p1", "&ask=1");
    b.fs.pose("ST-F-008");
    expect(html()).toBe(before);
    b.click("statement-agree");
    b.q<HTMLSelectElement>("statement-run")!.value = "1";
    b.click("statement-use-run");
    expect(html()).toBe(after);
    expect(app.querySelector("[data-wording]")).toBeNull();
    expect(b.of("rationale")).toEqual([]);
  });
  it("with no run, Agree is on, as with drafts=1, for a claim and for a statement no run can bear on", () => {
    const m = mount("a2p1", "&ask=1", 0);
    m.fs.pose("ST-F-008");
    expect(m.q<HTMLButtonElement>("statement-agree")!.disabled).toBe(false);
    m.fs.pose("ST-F-007");
    expect(m.q<HTMLButtonElement>("statement-agree")!.disabled).toBe(false);
  });
  it("a statement no run can bear on, with a run: no picker, the stance saved as cannot-show, then Why?, as with drafts=1", () => {
    const a = mount("a2p1", "&ask=1&drafts=1");
    a.fs.pose("ST-F-007");
    a.click("statement-agree");
    const withDrafts = html();
    document.body.replaceChildren((app = document.createElement("div")));
    const b = mount("a2p1", "&ask=1");
    b.fs.pose("ST-F-007");
    b.click("statement-agree");
    expect(html()).toBe(withDrafts);
    expect(b.q("statement-cite")!.hidden).toBe(true);
    expect(answers(b.r)).toMatchObject([{ statementId: "ST-F-007", response: "agree", evidence: [], noEvidence: "cannot-show" }]);
    expect(b.q("statement-why")!.hidden).toBe(false);
  });
  it("without ask=1, nothing new even with drafts=1", () => {
    const m = mount("a2p1", "&drafts=1");
    m.fs.pose("ST-F-008");
    m.click("statement-agree");
    expect(m.q("statement-not-seen")).toBeNull();
    expect(m.q("statement-why")).toBeNull();
  });
});
