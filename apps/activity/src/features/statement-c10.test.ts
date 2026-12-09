// @vitest-environment jsdom
// Plan 010, unit C10: the statement card's two changes. (1) An agree or
// disagree may cite one or two completed runs, in the order chosen (the
// owner: "a must"). (2) Behind the page switch `certainty=1` (off by
// default), a certainty question beside the Wonder prediction and beside an
// agree or disagree, skippable, recorded as the answer's optional `certainty`.
// Against a real record (memory store) and a real DOM, as statement.test.ts.
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { CERTAINTIES, type EvidenceEntry } from "@hazbot/contracts";
import { beforeEach, describe, expect, it } from "vitest";
import { createRecord, type EvidenceRecord } from "../evidence/record";
import { createMemoryStore } from "../evidence/store";
import { CERTAINTY_PARAM, certaintyOn, citationRuns, citedDraft, createStatementCard, MAX_CITED_RUNS, mountStatement, wonderDraft } from "./statement";
import { STATEMENT_CARD_WORDS as W, STATEMENT_CARD_WORDS_UNREVIEWED as W10 } from "./statement-words";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../..");
const FIXTURE = readFileSync(path.join(ROOT, "fixtures/wildfire-model/evidence-statement.jsonl"), "utf8")
  .trim()
  .split("\n")
  .map((l) => JSON.parse(l) as EvidenceEntry);
const payload = (name: string): unknown => {
  const e = FIXTURE.find((x) => x.kind === "student-event" && x.name === name);
  if (!e || e.kind !== "student-event") throw new Error(`no ${name} in the fixture`);
  return e.data;
};
const STARTED = payload("SimulationStarted");
const ENDED = payload("SimulationEnded");
const ST = "ST-W-012";
const FORBIDDEN = ["correct", "incorrect", "wrong", "failed", "mistake", "properly"];
const ANSWER_KEYS = ["seq", "at", "rung", "kind", "statementId", "posedSeq", "response", "evidence", "prediction", "assistance", "supportSeq"];

let region: HTMLElement;
let record: EvidenceRecord;
let clock = 1_000;

const completeRun = (r: EvidenceRecord = record): void => {
  r.appendStreamEvent({ name: "SimulationStarted", data: STARTED, at: clock });
  r.appendStreamEvent({ name: "SimulationEnded", data: ENDED, at: clock });
};
const statements = (r: EvidenceRecord = record) => r.entries().filter((e) => e.kind === "statement");
const q = <T extends HTMLElement>(id: string): T => {
  const n = region.querySelector<T>(`[data-testid="${id}"]`);
  if (!n) throw new Error(`no ${id}`);
  return n;
};
const visible = (id: string): boolean => {
  const n = region.querySelector<HTMLElement>(`[data-testid="${id}"]`);
  return !!n && !n.hidden && !n.closest("[hidden]");
};
const click = (id: string): void => q<HTMLButtonElement>(id).click();
const choose = (id: string, value: string): void => {
  const s = q<HTMLSelectElement>(id);
  s.value = value;
  s.dispatchEvent(new Event("change", { bubbles: true }));
};
const options = (id: string): string[] => [...q<HTMLSelectElement>(id).options].map((o) => o.value);
const fill = (): void => {
  for (const [k, v] of Object.entries({ if: "put the spark at the top", then: "the fire", will: "spread slower", because: "fire climbs uphill" })) {
    q<HTMLInputElement>(`statement-frame-${k}`).value = v;
  }
};

beforeEach(() => {
  document.body.replaceChildren();
  region = document.createElement("div");
  region.append(Object.assign(document.createElement("textarea"), { id: "box" }));
  document.body.append(region);
  clock = 1_000;
  record = createRecord({ store: createMemoryStore(), now: () => (clock += 1000), sessionId: "s-c10" });
  record.setRung("a2p5");
});

describe("C10 pure parts: which runs an answer cites", () => {
  it("one pick or two, in the order of the selects; the cap is two", () => {
    expect(MAX_CITED_RUNS).toBe(2);
    expect(citationRuns(["2"], [1, 2])).toEqual([2]);
    expect(citationRuns(["2", ""], [1, 2])).toEqual([2]);
    expect(citationRuns(["2", "1"], [1, 2])).toEqual([2, 1]);
    expect(citationRuns(["1", "2"], [1, 2])).toEqual([1, 2]);
    // The same run twice counts once.
    expect(citationRuns(["1", "1"], [1, 2])).toEqual([1]);
    // The first must be chosen, and every pick must be a completed run.
    expect(citationRuns(["", "1"], [1, 2])).toBeNull();
    expect(citationRuns([], [1])).toBeNull();
    expect(citationRuns(["3"], [1, 2])).toBeNull();
    expect(citationRuns(["1", "x"], [1, 2])).toBeNull();
    // More than two distinct runs is refused (the card has only two selects).
    expect(citationRuns(["1", "2", "3"], [1, 2, 3])).toBeNull();
  });

  it("the drafts: one run as before, two in order, certainty only when given", () => {
    const posing = { seq: 3, statementId: ST, supportSeq: null };
    expect(citedDraft(posing, "agree", 2)).toEqual({ kind: "statement", statementId: ST, posedSeq: 3, response: "agree", evidence: [{ kind: "run", run: 2 }], prediction: null, assistance: "prompted-content", supportSeq: null });
    expect(citedDraft(posing, "agree", [2])).toEqual(citedDraft(posing, "agree", 2));
    expect((citedDraft(posing, "disagree", [2, 1]) as { evidence?: unknown }).evidence).toEqual([{ kind: "run", run: 2 }, { kind: "run", run: 1 }]);
    expect("certainty" in citedDraft(posing, "agree", 2)).toBe(false);
    expect("certainty" in citedDraft(posing, "agree", 2, null)).toBe(false);
    expect(citedDraft(posing, "agree", 2, "fairly-sure")).toMatchObject({ certainty: "fairly-sure" });
    expect("certainty" in wonderDraft(posing, "If I a, then b will c because d.")).toBe(false);
    expect(wonderDraft(posing, "If I a, then b will c because d.", "not-sure")).toMatchObject({ certainty: "not-sure" });
    expect(() => citedDraft(posing, "agree", [])).toThrow(/at least one run/);
  });
});

describe("C10: two runs in one answer on the card", () => {
  it("with one completed run there is no second select, and the answer is recorded exactly as before", () => {
    completeRun();
    const card = createStatementCard(region, record);
    const { posedSeq } = card.pose(ST)!;
    click("statement-disagree");
    expect(visible("statement-run-2-row")).toBe(false);
    choose("statement-run", "1");
    expect(q("statement-use-run").textContent).toBe(W.useRun);
    click("statement-use-run");
    const a = statements().at(-1)!;
    expect(a).toEqual({ seq: a.seq, at: expect.any(Number), rung: "a2p5", kind: "statement", statementId: ST, posedSeq, response: "disagree", evidence: [{ kind: "run", run: 1 }], prediction: null, assistance: "prompted-content", supportSeq: null });
    expect(Object.keys(a)).toEqual(ANSWER_KEYS);
  });

  it("with three runs: the second select offers every run but the first choice; both are cited in the order chosen", () => {
    completeRun();
    completeRun();
    completeRun();
    const card = createStatementCard(region, record);
    const { posedSeq } = card.pose(ST)!;
    click("statement-disagree");
    expect(visible("statement-run-2-row")).toBe(true);
    // Labelled, as every control on the card.
    const second = q<HTMLSelectElement>("statement-run-2");
    expect(region.querySelector(`label[for="${second.id}"]`)!.textContent).toBe(W10.pickSecondRun);
    expect(options("statement-run-2")).toEqual(["", "1", "2", "3"]);
    expect(second.options[0]!.textContent).toBe(W10.pickSecondRunNone);
    choose("statement-run", "2");
    expect(options("statement-run-2")).toEqual(["", "1", "3"]);
    choose("statement-run-2", "1");
    expect(q("statement-use-run").textContent).toBe(W10.useRuns);
    click("statement-use-run");
    const a = statements().at(-1)!;
    expect(a).toMatchObject({ posedSeq, response: "disagree", evidence: [{ kind: "run", run: 2 }, { kind: "run", run: 1 }], prediction: null });
    expect(Object.keys(a)).toEqual(ANSWER_KEYS);
    // After the answer the picker is reset for a further answer.
    click("statement-agree");
    expect(q<HTMLSelectElement>("statement-run").value).toBe("");
    expect(q<HTMLSelectElement>("statement-run-2").value).toBe("");
    expect(q("statement-use-run").textContent).toBe(W.useRun);
  });

  it("choosing as the first run the run already chosen second clears the second; a second with no first appends nothing", () => {
    completeRun();
    completeRun();
    const card = createStatementCard(region, record);
    card.pose(ST);
    click("statement-agree");
    choose("statement-run-2", "2");
    // No first run: nothing appended, the reviewed "Choose a run first." note.
    const n = statements().length;
    click("statement-use-run");
    expect(statements()).toHaveLength(n);
    expect(card.shown()!.note).toBe(W.chooseRunFirst);
    choose("statement-run", "2");
    expect(q<HTMLSelectElement>("statement-run-2").value).toBe("");
    expect(options("statement-run-2")).toEqual(["", "1"]);
    click("statement-use-run");
    expect(statements().at(-1)).toMatchObject({ response: "agree", evidence: [{ kind: "run", run: 2 }] });
  });

  it("a run completing while the picker is open adds it to both selects, keeping the choices made", () => {
    completeRun();
    completeRun();
    const card = createStatementCard(region, record);
    card.pose(ST);
    click("statement-agree");
    choose("statement-run", "1");
    choose("statement-run-2", "2");
    completeRun();
    expect(options("statement-run")).toEqual(["", "1", "2", "3"]);
    expect(options("statement-run-2")).toEqual(["", "2", "3"]);
    expect(q<HTMLSelectElement>("statement-run").value).toBe("1");
    expect(q<HTMLSelectElement>("statement-run-2").value).toBe("2");
  });

  it("the card's view (CardView) is unchanged in shape", () => {
    completeRun();
    completeRun();
    const card = createStatementCard(region, record);
    card.pose(ST);
    click("statement-agree");
    expect(Object.keys(card.shown()!).sort()).toEqual(["answered", "citing", "mode", "noRun", "note", "posedSeq", "runs", "statementId", "words"]);
  });
});

describe("C10: the certainty switch", () => {
  // Plan 020, unit PA2 (named edit; was "is on only for certainty=1", these three URLs true): certainty=1 is RETIRED
  // (the owner's fix 5; features/statement.ts CERTAINTY_PARAM is an inert no-op). The card's `certainty` option and
  // the answer's optional field are unchanged (the cases below that pass `certainty: true` to the card still run).
  it("is retired: off for every URL, certainty=1 included", () => {
    expect(CERTAINTY_PARAM).toBe("certainty");
    for (const on of ["?certainty=1", "?page=a2p5&engine=causal&certainty=1", "?certainty=1&family=1"]) expect(certaintyOn(on), on).toBe(false);
    for (const off of ["", "?", "?page=a2p5&engine=causal", "?certainty=0", "?certainty=", "?certainty", "?certainty=true", "?certainty=on", "?Certainty=1", "?certainty=2", "?engine=causal&tour=1&opening=modal"]) {
      expect(certaintyOn(off), off).toBe(false);
    }
  });

  const OFF_URLS = ["", "?page=a2p5&engine=causal", "?page=a2p5&engine=causal&certainty=0", "?engine=causal&family=1", "?engine=causal&certainty=yes", "?engine=causal&tour=1&opening=beside"];
  for (const search of OFF_URLS) {
    it(`off (${search || "no query"}): no certainty control is mounted and no answer carries the field`, () => {
      document.body.replaceChildren();
      region = document.createElement("div");
      document.body.append(region);
      const debug: Record<string, unknown> = {};
      const poser = mountStatement({ surface: { thinking: region } as never, debug: debug as never }, record, undefined, search);
      completeRun();
      completeRun();
      poser.card.pose(ST);
      click("statement-wonder");
      expect(region.querySelector(".statement-card-certainty, input[type=radio]")).toBeNull();
      fill();
      click("statement-save-prediction");
      click("statement-disagree");
      expect(region.querySelector(".statement-card-certainty, input[type=radio]")).toBeNull();
      choose("statement-run", "2");
      choose("statement-run-2", "1");
      click("statement-use-run");
      const answers = statements().slice(1);
      expect(answers.map((e) => (e.kind === "statement" ? e.response : null))).toEqual(["wonder", "disagree"]);
      for (const a of answers) {
        expect("certainty" in a).toBe(false);
        expect(Object.keys(a)).toEqual(ANSWER_KEYS);
      }
      expect(region.textContent).not.toContain(W10.certaintyQuestion);
    });
  }

  it("on: the question sits beside the prediction and beside the picker, four labelled options, nothing chosen", () => {
    completeRun();
    const card = createStatementCard(region, record, undefined, { certainty: true });
    card.pose(ST);
    // Hidden with its panel until Wonder or Agree/Disagree is pressed.
    expect(visible("statement-frame-certainty")).toBe(false);
    expect(visible("statement-cite-certainty")).toBe(false);
    click("statement-wonder");
    expect(visible("statement-frame-certainty")).toBe(true);
    const group = q("statement-frame-certainty");
    expect(group.querySelector("legend")!.textContent).toBe(W10.certaintyQuestion);
    expect(group.textContent).toContain(W10.certaintySkip);
    const radios = [...group.querySelectorAll<HTMLInputElement>("input[type=radio]")];
    expect(radios.map((r) => r.value)).toEqual([...CERTAINTIES]);
    expect(radios.map((r) => region.querySelector(`label[for="${r.id}"]`)!.textContent)).toEqual(CERTAINTIES.map((c) => W10.certainty[c]));
    expect(radios.some((r) => r.checked)).toBe(false);
    click("statement-frame-back");
    click("statement-agree");
    expect(visible("statement-cite-certainty")).toBe(true);
    expect([...q("statement-cite-certainty").querySelectorAll<HTMLInputElement>("input[type=radio]")].map((r) => r.value)).toEqual([...CERTAINTIES]);
  });

  it("on: a choice is written with the entry it qualifies (wonder before a run, disagree after it); a skip writes no field and never blocks", () => {
    const card = createStatementCard(region, record, undefined, { certainty: true });
    card.pose(ST);
    // Before any run: Wonder with a certainty.
    click("statement-wonder");
    fill();
    click("statement-frame-certainty-a-little-sure");
    click("statement-save-prediction");
    completeRun();
    completeRun();
    // After the runs: Disagree citing both, with a certainty.
    click("statement-disagree");
    choose("statement-run", "1");
    choose("statement-run-2", "2");
    click("statement-cite-certainty-fairly-sure");
    click("statement-use-run");
    // Skipped: agree with nothing chosen saves at once, with no field.
    click("statement-agree");
    expect(q<HTMLInputElement>("statement-cite-certainty-fairly-sure").checked).toBe(false);
    choose("statement-run", "2");
    click("statement-use-run");
    // Skipped on a Wonder too.
    click("statement-wonder");
    expect(q<HTMLInputElement>("statement-frame-certainty-a-little-sure").checked).toBe(false);
    fill();
    click("statement-save-prediction");
    const [, wonder, disagree, agree, wonder2] = statements();
    expect(wonder).toMatchObject({ response: "wonder", certainty: "a-little-sure" });
    expect(Object.keys(wonder!)).toEqual([...ANSWER_KEYS, "certainty"]);
    expect(disagree).toMatchObject({ response: "disagree", evidence: [{ kind: "run", run: 1 }, { kind: "run", run: 2 }], certainty: "fairly-sure" });
    expect(Object.keys(disagree!)).toEqual([...ANSWER_KEYS, "certainty"]);
    expect(agree).toMatchObject({ response: "agree", evidence: [{ kind: "run", run: 2 }] });
    expect(Object.keys(agree!)).toEqual(ANSWER_KEYS);
    expect(Object.keys(wonder2!)).toEqual(ANSWER_KEYS);
    // Each save said only the reviewed "Saved." line: nothing about the certainty.
    expect(card.shown()!.note).toBe(W.saved);
  });

  it("on: Back or a run starting clears an unsaved choice", () => {
    completeRun();
    const card = createStatementCard(region, record, undefined, { certainty: true });
    card.pose(ST);
    click("statement-agree");
    click("statement-cite-certainty-very-sure");
    click("statement-cite-back");
    click("statement-agree");
    expect(q<HTMLInputElement>("statement-cite-certainty-very-sure").checked).toBe(false);
    click("statement-cite-back");
    click("statement-wonder");
    click("statement-frame-certainty-not-sure");
    record.appendStreamEvent({ name: "SimulationStarted", data: STARTED, at: clock });
    click("statement-wonder");
    expect(q<HTMLInputElement>("statement-frame-certainty-not-sure").checked).toBe(false);
    expect(statements()).toHaveLength(1);
  });

  it("every C10 string avoids the forbidden words and says nothing of right or wrong", () => {
    const strings = [W10.pickSecondRun, W10.pickSecondRunNone, W10.useRuns, W10.certaintyQuestion, W10.certaintySkip, ...Object.values(W10.certainty)];
    expect(Object.keys(W10.certainty)).toEqual([...CERTAINTIES]);
    for (const s of strings) {
      for (const w of FORBIDDEN) expect(s.toLowerCase(), s).not.toContain(w);
      expect(s.toLowerCase(), s).not.toMatch(/right|score|well done|great/);
    }
    // The reviewed card strings are untouched by C10 (plan 007 amendment 20).
    expect(Object.keys(W)).toHaveLength(21);
  });
});
