// @vitest-environment jsdom
// Plan 007, unit T3: the statement card, against a real record (memory store)
// and a real DOM. Runs are written as the simulation's stream would write them,
// with the start and end payloads taken from T2's fixture.
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { TIERS, WILDFIRE_STATEMENTS, type EvidenceEntry } from "@hazbot/contracts";
import { beforeEach, describe, expect, it } from "vitest";
import { createRecord, type EvidenceRecord } from "../evidence/record";
import { createMemoryStore } from "../evidence/store";
import {
  createStatementCard,
  findStatement,
  mountStatement,
  predictionText,
  restorablePosing,
} from "./statement";
import { STATEMENT_CARD_WORDS as W } from "./statement-words";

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
const WORDS = WILDFIRE_STATEMENTS.find((r) => r.id === ST)!.words;

let region: HTMLElement;
let record: EvidenceRecord;
let clock = 1_000;

const fresh = (initial: readonly EvidenceEntry[] = []): EvidenceRecord => {
  const r = createRecord({ store: createMemoryStore(initial), now: () => (clock += 1000), sessionId: "s-test" });
  if (initial.length === 0) r.setRung("a2p5");
  return r;
};
const startRun = (r: EvidenceRecord = record) => r.appendStreamEvent({ name: "SimulationStarted", data: STARTED, at: clock });
const endRun = (r: EvidenceRecord = record) => r.appendStreamEvent({ name: "SimulationEnded", data: ENDED, at: clock });
const completeRun = (r: EvidenceRecord = record): void => {
  startRun(r);
  endRun(r);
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
const fill = (blanks: Record<"if" | "then" | "will" | "because", string>): void => {
  for (const [k, v] of Object.entries(blanks)) q<HTMLInputElement>(`statement-frame-${k}`).value = v;
};
const BLANKS = { if: "put the spark at the top", then: "the fire", will: "spread slower", because: "fire climbs uphill" };
const SENTENCE = "If I put the spark at the top, then the fire will spread slower because fire climbs uphill.";

beforeEach(() => {
  document.body.replaceChildren();
  region = document.createElement("div");
  // The thinking box is already there when the card mounts (main.ts).
  region.append(Object.assign(document.createElement("textarea"), { id: "box" }));
  document.body.append(region);
  clock = 1_000;
  record = fresh();
});

describe("pure parts", () => {
  it("finds a statement only by an id the table holds", () => {
    expect(findStatement(ST)).toMatchObject({ id: ST, words: WORDS });
    expect(findStatement("ST-W-999")).toBeNull();
    expect(findStatement(42)).toBeNull();
  });
  it("builds the prediction sentence from the four blanks, or nothing while one is empty", () => {
    expect(predictionText(BLANKS)).toBe(SENTENCE);
    expect(predictionText({ ...BLANKS, because: "  fire climbs   uphill!  " })).toBe(
      "If I put the spark at the top, then the fire will spread slower because fire climbs uphill!",
    );
    for (const k of ["if", "then", "will", "because"] as const) expect(predictionText({ ...BLANKS, [k]: "  " })).toBeNull();
  });
});

describe("posing", () => {
  it("appends the posing entry with the table's words and shows the card", () => {
    const card = createStatementCard(region, record);
    const before = record.entries().length;
    const posed = card.pose(ST);
    expect(posed).toEqual({ statementId: ST, posedSeq: before + 1 });
    expect(record.entries()).toHaveLength(before + 1);
    expect(record.entries().at(-1)).toEqual({
      seq: before + 1,
      at: expect.any(Number),
      rung: "a2p5",
      kind: "statement",
      statementId: ST,
      presenter: "activity",
      words: WORDS,
      response: null,
      supportSeq: null,
    });
    expect(q("statement-card-text").textContent).toBe(WORDS);
    // The card is the first child of the region, above the thinking box.
    expect(region.firstElementChild).toBe(q("statement-card"));
    expect([...region.querySelectorAll('[data-testid="statement-card"] button')].map((b) => b.textContent).slice(0, 3)).toEqual([
      "Agree",
      "Disagree",
      "Wonder",
    ]);
  });

  it("an unknown id poses nothing and shows nothing", () => {
    const card = createStatementCard(region, record);
    const before = record.entries().length;
    expect(card.pose("ST-W-999")).toBeNull();
    expect(card.pose("")).toBeNull();
    expect(record.entries()).toHaveLength(before);
    expect(region.querySelector('[data-testid="statement-card"]')).toBeNull();
    expect(card.shown()).toBeNull();
  });

  it("the debug handle poses and reads the card as plain data", () => {
    const debug: Record<string, unknown> = {};
    mountStatement({ surface: { thinking: region } as never, debug: debug as never }, record);
    const handle = debug.statement as { pose(id: unknown): unknown; card(): unknown };
    expect(handle.pose(123)).toBeNull();
    expect(handle.pose("nope")).toBeNull();
    const posed = handle.pose(ST) as { posedSeq: number };
    expect(handle.card()).toEqual({
      statementId: ST,
      posedSeq: posed.posedSeq,
      words: WORDS,
      mode: "ask",
      citing: null,
      answered: false,
      noRun: true,
      runs: [],
      note: null,
    });
  });
});

describe("with no completed run", () => {
  it("says so, offers Wonder, and offers no cite", () => {
    const card = createStatementCard(region, record);
    card.pose(ST);
    expect(visible("statement-no-run")).toBe(true);
    expect(q("statement-no-run").textContent).toBe(W.noRunYet);
    expect(q<HTMLButtonElement>("statement-agree").disabled).toBe(true);
    expect(q<HTMLButtonElement>("statement-disagree").disabled).toBe(true);
    expect(q<HTMLButtonElement>("statement-wonder").disabled).toBe(false);
    // Pressing a disabled button does nothing; the picker never opens.
    click("statement-agree");
    click("statement-disagree");
    expect(visible("statement-cite")).toBe(false);
    expect(card.shown()).toMatchObject({ mode: "ask", noRun: true, runs: [] });
    // An open run is not a completed one.
    startRun();
    expect(q<HTMLButtonElement>("statement-agree").disabled).toBe(true);
    // Wonder works.
    click("statement-wonder");
    expect(visible("statement-frame")).toBe(true);
    fill(BLANKS);
    click("statement-save-prediction");
    expect(statements().at(-1)).toMatchObject({ response: "wonder", evidence: [], prediction: { text: SENTENCE, frame: null } });
    // When the run completes, agree and disagree come on and the note goes.
    endRun();
    expect(q<HTMLButtonElement>("statement-agree").disabled).toBe(false);
    expect(visible("statement-no-run")).toBe(false);
    expect(card.shown()).toMatchObject({ noRun: false, runs: [1] });
  });
});

describe("answers", () => {
  it("wonder, then a run, then disagree citing it, then agree: each entry in order with its fields", () => {
    completeRun();
    const card = createStatementCard(region, record);
    const { posedSeq } = card.pose(ST)!;

    click("statement-wonder");
    expect(document.activeElement).toBe(q("statement-frame-if"));
    // Saving with a blank left empty saves nothing.
    fill({ ...BLANKS, because: "" });
    click("statement-save-prediction");
    expect(statements()).toHaveLength(1);
    expect(card.shown()!.note).toBe(W.fillBlanksFirst);
    fill(BLANKS);
    click("statement-save-prediction");
    expect(card.shown()).toMatchObject({ mode: "ask", answered: true, note: W.saved });
    expect(q("statement-card").classList.contains("statement-card-quiet")).toBe(true);
    expect(visible("statement-close")).toBe(true);

    completeRun(); // run 2

    click("statement-disagree");
    expect(visible("statement-cite")).toBe(true);
    expect(document.activeElement).toBe(q("statement-run"));
    const options = [...q<HTMLSelectElement>("statement-run").options].map((o) => o.value);
    expect(options).toEqual(["", "1", "2"]);
    // Confirming with no run chosen appends nothing.
    click("statement-use-run");
    expect(statements()).toHaveLength(2);
    expect(card.shown()!.note).toBe(W.chooseRunFirst);
    q<HTMLSelectElement>("statement-run").value = "2";
    click("statement-use-run");

    click("statement-agree");
    q<HTMLSelectElement>("statement-run").value = "1";
    click("statement-use-run");

    const s = statements();
    expect(s.map((e) => (e.kind === "statement" ? e.response : null))).toEqual([null, "wonder", "disagree", "agree"]);
    const [, wonder, disagree, agree] = s;
    expect(wonder).toEqual({
      seq: wonder!.seq,
      at: expect.any(Number),
      rung: "a2p5",
      kind: "statement",
      statementId: ST,
      posedSeq,
      response: "wonder",
      evidence: [],
      prediction: { text: SENTENCE, frame: null },
      assistance: "prompted-content",
      supportSeq: null,
    });
    expect(disagree).toEqual({
      seq: disagree!.seq,
      at: expect.any(Number),
      rung: "a2p5",
      kind: "statement",
      statementId: ST,
      posedSeq,
      response: "disagree",
      evidence: [{ kind: "run", run: 2 }],
      prediction: null,
      assistance: "prompted-content",
      supportSeq: null,
    });
    expect(agree).toMatchObject({ posedSeq, response: "agree", evidence: [{ kind: "run", run: 1 }], prediction: null });
    // Key order is fixed (T2's orderedStatement).
    expect(Object.keys(disagree!)).toEqual(["seq", "at", "rung", "kind", "statementId", "posedSeq", "response", "evidence", "prediction", "assistance", "supportSeq"]);
    expect(wonder!.seq).toBeLessThan(disagree!.seq);
    expect(disagree!.seq).toBeLessThan(agree!.seq);
  });

  it("Back leaves the picker or the frame without answering", () => {
    completeRun();
    const card = createStatementCard(region, record);
    card.pose(ST);
    click("statement-agree");
    click("statement-cite-back");
    expect(document.activeElement).toBe(q("statement-agree"));
    click("statement-wonder");
    fill(BLANKS);
    click("statement-frame-back");
    expect(statements()).toHaveLength(1);
    expect(card.shown()).toMatchObject({ mode: "ask", answered: false });
    // The close control appears only after an answer.
    expect(visible("statement-close")).toBe(false);
  });

  it("Close hides the card, records nothing, and hands the keyboard to the box", () => {
    completeRun();
    const card = createStatementCard(region, record);
    card.pose(ST);
    click("statement-wonder");
    fill(BLANKS);
    click("statement-save-prediction");
    const n = record.entries().length;
    q("statement-close").focus();
    click("statement-close");
    expect(region.querySelector('[data-testid="statement-card"]')).toBeNull();
    expect(card.shown()).toBeNull();
    expect(record.entries()).toHaveLength(n);
    expect(document.activeElement).toBe(region.querySelector("#box"));
  });
});

describe("amendment 16: a run starting while a prediction is unsaved", () => {
  it("discards the unsaved frame and says a prediction comes before a run; the run is not stopped", () => {
    completeRun();
    const card = createStatementCard(region, record);
    card.pose(ST);
    click("statement-wonder");
    fill(BLANKS);
    const before = record.entries().length;
    startRun();
    // The run's own entry is the only thing appended: nothing of ours.
    expect(record.entries()).toHaveLength(before + 1);
    expect(record.entries().at(-1)).toMatchObject({ kind: "student-event", name: "SimulationStarted" });
    expect(card.shown()).toMatchObject({ mode: "ask", note: W.predictionBeforeRun, answered: false });
    expect(visible("statement-frame")).toBe(false);
    // Opening the frame again starts empty: the discarded words are gone.
    click("statement-wonder");
    for (const k of ["if", "then", "will", "because"]) expect(q<HTMLInputElement>(`statement-frame-${k}`).value).toBe("");
    expect(statements()).toHaveLength(1);
  });

  it("a run starting with the picker open, or nothing open, changes nothing", () => {
    completeRun();
    const card = createStatementCard(region, record);
    card.pose(ST);
    startRun();
    expect(card.shown()).toMatchObject({ mode: "ask", note: null });
    endRun();
    click("statement-agree");
    startRun();
    expect(card.shown()).toMatchObject({ mode: "cite", citing: "agree", note: null });
  });
});

describe("nothing of the card acts on the simulation", () => {
  it("a whole session with the card appends only statement entries: no action of any tier", () => {
    const card = createStatementCard(region, record);
    card.pose(ST);
    click("statement-wonder");
    fill(BLANKS);
    click("statement-save-prediction");
    completeRun();
    click("statement-disagree");
    q<HTMLSelectElement>("statement-run").value = "1";
    click("statement-use-run");
    click("statement-close");
    card.pose(ST);
    const kinds = new Set(record.entries().map((e) => e.kind));
    expect([...kinds].sort()).toEqual(["rung", "session", "statement", "student-event"]);
    const studentEvents = record.entries().filter((e) => e.kind === "student-event");
    // Only the two stream events this test wrote, both the student's.
    expect(studentEvents.map((e) => (e.kind === "student-event" ? [e.name, e.actor] : null))).toEqual([
      ["SimulationStarted", "student"],
      ["SimulationEnded", "student"],
    ]);
    // The tiers the brief names exist, and no entry of ours carries any of them.
    for (const tier of ["operate", "gate", "edit"]) expect(TIERS).toContain(tier);
    expect(record.entries().some((e) => e.kind === "action-dispatched" || e.kind === "action-rejected")).toBe(false);
  });

  it("the card lives in its region only, and every control is a labelled button, select or input", () => {
    completeRun();
    const card = createStatementCard(region, record);
    card.pose(ST);
    const root = q("statement-card");
    expect(root.getAttribute("role")).toBe("group");
    expect(root.getAttribute("aria-label")).toBe(W.cardLabel);
    for (const input of root.querySelectorAll("input, select")) {
      const label = root.querySelector(`label[for="${input.id}"]`);
      expect(label?.textContent, input.id).toBeTruthy();
    }
    for (const b of root.querySelectorAll("button")) {
      expect(b.getAttribute("type")).toBe("button");
      expect(b.textContent).toBeTruthy();
    }
    expect([...root.querySelectorAll("input")].map((i) => root.querySelector(`label[for="${i.id}"]`)!.textContent)).toEqual([
      "If I",
      "then",
      "will",
      "because",
    ]);
    expect(root.querySelector("legend")!.textContent).toBe("If I ____, then ____ will ____ because ____");
    // No verdict words anywhere on the card.
    expect(root.textContent!.toLowerCase()).not.toMatch(/correct|wrong|right|score|well done|great/);
  });
});

describe("reload", () => {
  const reload = (r: EvidenceRecord): EvidenceRecord => {
    const next = createRecord({ store: createMemoryStore(r.entries()), now: () => (clock += 1000), sessionId: "s-test-2" });
    next.setRung("a2p5");
    return next;
  };

  it("restores the latest unanswered posing on this page from the record, writing nothing", () => {
    completeRun();
    createStatementCard(region, record).pose(ST);
    const again = reload(record);
    document.body.replaceChildren(region);
    region.replaceChildren();
    const n = again.entries().length;
    const card = createStatementCard(region, again);
    expect(card.shown()).toMatchObject({ statementId: ST, words: WORDS, mode: "ask", answered: false, noRun: false, runs: [1] });
    expect(again.entries()).toHaveLength(n);
    // And it can be answered, against the original posing.
    click("statement-agree");
    q<HTMLSelectElement>("statement-run").value = "1";
    click("statement-use-run");
    const posing = again.entries().find((e) => e.kind === "statement" && e.response === null)!;
    expect(statements(again).at(-1)).toMatchObject({ response: "agree", posedSeq: posing.seq });
  });

  it("does not restore an answered posing, one from another page, or one after another page was entered", () => {
    completeRun();
    const card = createStatementCard(region, record);
    card.pose(ST);
    click("statement-wonder");
    fill(BLANKS);
    click("statement-save-prediction");
    expect(restorablePosing(reload(record).entries())).toBeNull();

    const other = fresh();
    createStatementCard(document.createElement("div"), other).pose(ST);
    expect(restorablePosing(reload(other).entries())).not.toBeNull();
    const elsewhere = createRecord({ store: createMemoryStore(other.entries()), now: () => (clock += 1000) });
    elsewhere.setRung("a2p4");
    expect(restorablePosing(elsewhere.entries())).toBeNull();
    elsewhere.setRung("a2p5");
    expect(restorablePosing(elsewhere.entries())).toBeNull();
  });

  it("does not restore a posing whose id or words the table no longer holds", () => {
    createStatementCard(region, record).pose(ST);
    const entries = reload(record).entries();
    expect(restorablePosing(entries, [{ id: ST, words: "other words" }])).toBeNull();
    expect(restorablePosing(entries, [])).toBeNull();
    expect(restorablePosing(entries)).not.toBeNull();
  });
});

describe("posing again", () => {
  it("a second posing replaces the card and is answered on its own seq", () => {
    completeRun();
    const card = createStatementCard(region, record);
    const first = card.pose(ST)!;
    const second = card.pose("ST-W-013")!;
    expect(region.querySelectorAll('[data-testid="statement-card"]')).toHaveLength(1);
    expect(card.shown()).toMatchObject({ statementId: "ST-W-013", posedSeq: second.posedSeq });
    click("statement-agree");
    q<HTMLSelectElement>("statement-run").value = "1";
    click("statement-use-run");
    expect(statements().at(-1)).toMatchObject({ statementId: "ST-W-013", posedSeq: second.posedSeq });
    expect(first.posedSeq).toBeLessThan(second.posedSeq);
  });
});
