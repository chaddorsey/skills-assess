// @vitest-environment jsdom
// Plan 021, unit OX3 (docs/completion/021-OX3.md; plan 021 section 4.3 item 2 (b), OX-D4 (b)): the variable chips under
// a written question on the open page, and the optional `variables` field of the `question-set` entry (checked on
// append and on import; an entry without it reads exactly as before).
import { FLOOD_QUESTION_WORDS, type EvidenceEntry } from "@hazbot/contracts";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { floodCurriculum } from "../curricula/geo-flood-678/index";
import { createRecord, type EvidenceRecord } from "../evidence/record";
import { exportJsonl, parseJsonl } from "../evidence/export";
import type { EvidenceStore } from "../evidence/store";
import { orderedQuestion, questionChanges, questionOf, questionProblem, sameQuestion } from "../evidence/question";
import { mountQuestion } from "./question";

let record: EvidenceRecord;
let root: HTMLElement;
const store = (): EvidenceStore => ({ persisted: true, load: () => [], append: () => undefined });
const newRecord = (rung: string): EvidenceRecord => {
  let clock = 1_000;
  const r = createRecord({ store: store(), now: () => (clock += 1000), sessionId: "s1" });
  r.setRung(rung);
  return r;
};
const mount = (page = "open", search = "?question=1&drafts=1") => {
  record ??= newRecord(page);
  return mountQuestion({ root, curriculum: floodCurriculum, record, page, search, debug: {} })!;
};
const sets = (): EvidenceEntry[] => record.entries().filter((e) => e.kind === "question-set");
const q = (id: string): HTMLElement | null => document.querySelector(`[data-testid="${id}"]`);
const chips = (): HTMLButtonElement[] => [...document.querySelectorAll<HTMLButtonElement>('[data-testid="cq-var"]')];
const pressed = (): string[] => chips().filter((b) => b.getAttribute("aria-pressed") === "true").map((b) => b.dataset.variable!);

beforeEach(() => {
  root = document.createElement("div");
  root.className = "surface";
  document.body.append(root);
  record = undefined as unknown as EvidenceRecord;
});
afterEach(() => {
  document.body.innerHTML = "";
  document.head.innerHTML = "";
});

describe("the wording rows", () => {
  // Named edit (plan 020, "Owner's decisions review, round 3 (2026-12-09, verbatim)", item W-CQ-vars-prompt: approved
  // with the owner's text, "What will you do to investigate?"; was the draft "What will you change to find out?").
  it("one approved prompt (the owner's text), five approved-reuse chips in the starter's approved words, and an approved-reuse Save; no place confirmed", () => {
    const rows = FLOOD_QUESTION_WORDS.filter((r) => r.id.startsWith("W-CQ-vars-"));
    expect(rows.map((r) => [r.id, r.status, r.text, r.placeConfirmed])).toEqual([
      ["W-CQ-vars-prompt", "approved", "What will you do to investigate?", false],
      ["W-CQ-vars-rain-amount", "approved-reuse", "the amount of rain", false],
      ["W-CQ-vars-storm-length", "approved-reuse", "how long the storm lasts", false],
      ["W-CQ-vars-starting-water-level", "approved-reuse", "the starting water level", false],
      ["W-CQ-vars-levees", "approved-reuse", "levees", false],
      ["W-CQ-vars-time-period", "approved-reuse", "the time period", false],
      ["W-CQ-vars-save", "approved-reuse", "Save", false],
    ]);
  });
});

describe("the chips (drafts=1, while their rows are not approved)", () => {
  it("after a written question: the chips show, pre-selected by the keyword table; Save records the same question with variables", () => {
    const view = mount();
    expect(q("cq-vars")!.hidden).toBe(true);
    view.write("Do levees make floods worse downstream?");
    expect(q("cq-vars")!.hidden).toBe(false);
    // Named edit (plan 020, round 3, item W-CQ-vars-prompt approved with the owner's text): the prompt is the owner's
    // words, unmarked (was: "What will you change to find out? [draft]"). The chips are still approved-reuse rows whose
    // place is not confirmed, so they stay marked and need drafts=1.
    expect(q("cq-vars-prompt")!.textContent).toBe("What will you do to investigate?");
    expect(q("cq-vars-prompt")!.dataset.wording).toBeUndefined();
    expect(chips().map((b) => b.textContent)).toEqual([
      "the amount of rain [draft]",
      "how long the storm lasts [draft]",
      "the starting water level [draft]",
      "levees [draft]",
      "the time period [draft]",
    ]);
    expect(pressed()).toEqual(["levees"]);
    expect(view.status()).toMatchObject({ source: "written", variables: null, chips: ["levees"] });
    // The student adds the amount of rain and confirms.
    chips()[0]!.click();
    expect(pressed()).toEqual(["rain-amount", "levees"]);
    q("cq-vars-save")!.click();
    expect(sets().map((e) => ({ ...e, seq: 0, at: 0 }))).toEqual([
      { kind: "question-set", source: "written", activity: null, text: "Do levees make floods worse downstream?", seq: 0, at: 0, rung: "open" },
      { kind: "question-set", source: "written", activity: null, text: "Do levees make floods worse downstream?", variables: ["rain-amount", "levees"], seq: 0, at: 0, rung: "open" },
    ]);
    expect(q("cq-vars")!.hidden).toBe(true);
    expect(view.status()).toMatchObject({ variables: ["rain-amount", "levees"], chips: null });
    // The two entries are the same question.
    const [a, b] = sets() as never as [never, never];
    expect(sameQuestion(a, b)).toBe(true);
  });
  it("a question naming nothing starts with no chip pressed; Save with none records an empty list", () => {
    const view = mount();
    view.write("What do people do in a flood?");
    expect(pressed()).toEqual([]);
    expect(view.confirmVariables()).toBe(true);
    expect((questionOf(record.entries(), "open") as { variables?: string[] }).variables).toEqual([]);
  });
  it("a chosen question shows no chips; neither does the field while it is open", () => {
    const view = mount();
    view.choose("a2");
    expect(q("cq-vars")!.hidden).toBe(true);
    expect(view.confirmVariables(["levees"])).toBe(false);
    q("cq-change")!.click();
    expect(q("cq-vars")!.hidden).toBe(true);
    view.write("Does rain matter?");
    expect(q("cq-vars")!.hidden).toBe(false);
    q("cq-change")!.click();
    expect(q("cq-vars")!.hidden).toBe(true);
  });
  it("a reload of a written question with no variables shows the chips again; once confirmed it does not; writing the same words again appends nothing", () => {
    mount().write("Does more rain always make a bigger flood?");
    document.body.innerHTML = "";
    document.body.append(root);
    const view = mount();
    expect(q("cq-vars")!.hidden).toBe(false);
    expect(pressed()).toEqual(["rain-amount"]);
    view.confirmVariables();
    document.body.innerHTML = "";
    document.body.append(root);
    const again = mount();
    expect(q("cq-vars")!.hidden).toBe(true);
    q("cq-change")!.click();
    again.write("Does more rain always make a bigger flood?");
    expect(sets()).toHaveLength(2);
    expect(q("cq-vars")!.hidden).toBe(true);
  });
  it("confirmVariables refuses an id that is not a chip", () => {
    const view = mount();
    view.write("Where does the water go?");
    expect(view.confirmVariables(["wind"])).toBe(false);
    expect(sets()).toHaveLength(1);
  });
});

describe("without drafts=1 (the chip rows are not yet shown to students)", () => {
  it("no panel exists, and a written question is recorded exactly as before (no variables)", () => {
    const view = mount("open", "?question=1");
    view.write("Do levees make floods worse downstream?");
    expect(q("cq-vars")).toBeNull();
    expect(view.confirmVariables(["levees"])).toBe(false);
    expect(Object.keys(sets()[0]!).sort()).toEqual(["activity", "at", "kind", "rung", "seq", "source", "text"]);
  });
  it("an activity page has no chips", () => {
    const view = mount("a4p5");
    expect(q("cq-vars")).toBeNull();
    expect(view.confirmVariables(["levees"])).toBe(false);
  });
});

describe("the record field: checked on append and on import", () => {
  const base = { kind: "question-set", source: "written", activity: null, text: "Why?" };
  it("accepts a list of unique ids (possibly empty) on a written question; refuses the rest", () => {
    expect(questionProblem(base)).toBeNull();
    expect(questionProblem({ ...base, variables: [] })).toBeNull();
    expect(questionProblem({ ...base, variables: ["levees", "rain-amount"] })).toBeNull();
    expect(questionProblem({ ...base, variables: "levees" })).toBe("variables is not a list");
    expect(questionProblem({ ...base, variables: ["levees", "levees"] })).toBe("a variable is repeated");
    expect(questionProblem({ ...base, variables: ["Levees"] })).toBe("a variable is not an id");
    expect(questionProblem({ ...base, variables: [3] })).toBe("a variable is not an id");
    expect(questionProblem({ ...base, variables: Array.from({ length: 17 }, (_, i) => `v${i}`) })).toBe("more than 16 variables");
    expect(questionProblem({ kind: "question-set", source: "chosen", activity: "a2", text: null, variables: [] })).toBe("only a written question carries variables");
    expect(questionProblem({ ...base, vars: [] })).toBe('field "vars" is not part of a question-set entry');
  });
  it("orders the keys with variables last, and writes no key when the draft has none", () => {
    expect(JSON.stringify(orderedQuestion({ variables: ["levees"], text: "Why?", activity: null, source: "written", kind: "question-set" } as never))).toBe(
      '{"kind":"question-set","source":"written","activity":null,"text":"Why?","variables":["levees"]}',
    );
    expect(JSON.stringify(orderedQuestion(base as never))).toBe('{"kind":"question-set","source":"written","activity":null,"text":"Why?"}');
  });
  it("append refuses a malformed field; an exported record with the field reads back the same", () => {
    record = newRecord("open");
    expect(() => record.append({ ...base, variables: ["x", "x"] } as never)).toThrow(/question-set entry refused: a variable is repeated/);
    record.append({ ...base, variables: ["levees"] } as never);
    const text = exportJsonl(record.entries());
    expect(text).toContain('"text":"Why?","variables":["levees"]');
    expect(parseJsonl(text)).toEqual(record.entries());
    const bad = text.replace('"variables":["levees"]', '"variables":["levees","levees"]');
    expect(() => parseJsonl(bad)).toThrow(/question-set entry refused: a variable is repeated/);
  });
  it("questionChanges: a draft without variables compares as before; with variables, a different list is a change", () => {
    const now = { ...base, seq: 1, at: 1, rung: "open", variables: ["levees"] } as never;
    expect(questionChanges(now, base as never)).toBe(false);
    expect(questionChanges(now, { ...base, variables: ["levees"] } as never)).toBe(false);
    expect(questionChanges(now, { ...base, variables: [] } as never)).toBe(true);
    expect(questionChanges(now, { ...base, text: "How?" } as never)).toBe(true);
  });
});
