// @vitest-environment jsdom
// Plan 016, unit L6c (b) (docs/plans/2026-12-05-016-feat-lab-water-model-linked-to-flood-explorer-plan.md, 6b.3 L7,
// "Owner's answers, 2026-12-07 (verbatim)"; docs/completion/016-L6d.md): on the companion page the statement card's
// evidence choices are flood's completed runs, exactly as before, then one choice per saved, completed Lab run, labelled
// by the Lab member's draft row W-CH-lab-run ("Water close-up, run {n} [draft]", drafts=1 only) and cited as
// `{kind: "item", item}`. Without drafts=1 no Lab choice is offered. Without companions the picker is flood's own.
import { FLOOD_STATEMENTS, LAB_CHOICE_WORDS, type EvidenceDraft, type EvidenceEntry, type SavedEntry, type StreamEvent } from "@hazbot/contracts";
import { beforeEach, describe, expect, it } from "vitest";
import { createRecord, type EvidenceRecord } from "../evidence/record";
import { itemIdOf } from "../evidence/saved";
import { createMemoryStore } from "../evidence/store";
import { floodRunLifecycle } from "../sims/flooding-model/run-lifecycle";
import { labAdapter } from "../sims/lab/adapter";
import { labRunLifecycle } from "../sims/lab/run-lifecycle";
import { labChoiceLabel } from "../sims/lab/run-record";
import { linkedPieces } from "../claims/linked";
import { FLOOD_LAB_LINKS } from "../curricula/geo-flood-678/lab";
import { ideasView } from "./inspector/model";
import { companionItemChoices, floodRunChoices, withCompanionChoices } from "./flood-statement";
import { choiceText, choiceValue, citationRefs, createStatementCard, type RunChoice } from "./statement";

const ST = "ST-F-011";
const ev = (name: string, data: unknown = {}): StreamEvent => ({ name, data, at: 0 });
const started = ev("SimulationStarted", { rainIntensity: "heavy", stormDuration: 3, startingWaterLevel: "medium", simulationLength: 14, presetName: "past", activeTimePeriod: "past", levees: [] });
const ended = ev("SimulationEnded", { reason: "ByItself", outcome: { timeInDays: 14, floodAreaAcres: 0, baselineGaugeReadings: [], finalGaugeReadings: [] } });
const COMPANIONS = [{ sim: "lab", adapter: labAdapter }];

let t = 1_000;
function newRecord(): EvidenceRecord {
  const r = createRecord({ store: createMemoryStore([], "flooding-model"), now: () => ++t, sessionId: "s", runLifecycle: floodRunLifecycle });
  r.addFrame("lab", labRunLifecycle);
  r.setRung("open");
  return r;
}
const saveLab = (r: EvidenceRecord, startedSeq: number): SavedEntry =>
  r.append({ kind: "saved", item: itemIdOf({ sessionId: "s", startedSeq, pausedSeq: null }), itemKind: "run", sessionId: "s", startedSeq, pausedSeq: null, page: "open", pieces: [], reproducible: false, reason: "test", frame: "lab" } as EvidenceDraft) as SavedEntry;
function labSpan(r: EvidenceRecord, complete = true): SavedEntry {
  const s = r.appendStreamEvent(ev("StartedModel"), "lab")!;
  r.appendStreamEvent(ev("StoppedModel"), "lab");
  const saved = saveLab(r, s.seq);
  if (complete) r.appendStreamEvent(ev("ReloadedModel"), "lab");
  return saved;
}

beforeEach(() => {
  document.body.replaceChildren();
  window.history.replaceState(null, "", "/?sim=flooding-model&page=open&companion=lab:a2p5&drafts=1&statements=1");
});

describe("L6c (b): the Lab's choices on the companion page", () => {
  it("the draft label row: one draft row, 'Water close-up, run {n}', shown only with drafts=1 and marked", () => {
    // Unit M2 (owner's G2 marks, 2026-12-07, 5=A: the 45 draft rows approved; was: status "draft", "Water close-up, run 2 [draft]" with drafts=1 and null without): approved,
    // unmarked, with or without drafts=1.
    expect(LAB_CHOICE_WORDS.map((r) => [r.id, r.status, r.text])).toEqual([["W-CH-lab-run", "approved", "Water close-up, run {n}"]]);
    expect(labChoiceLabel(2, "?drafts=1")).toBe("Water close-up, run 2");
    expect(labChoiceLabel(2, "?sim=flooding-model")).toBe("Water close-up, run 2");
  });

  it("flood's choices come first, unchanged; then one per saved, completed Lab run; none for an unsaved or open span", () => {
    const r = newRecord();
    for (const e of [started, ended]) r.appendStreamEvent(e);
    labSpan(r, true); // saved, completed: Lab run 1
    r.appendStreamEvent(ev("StartedModel"), "lab"); // Lab run 2: completed, not saved
    r.appendStreamEvent(ev("ReloadedModel"), "lab");
    const third = labSpan(r, false); // saved, still open
    const choices = withCompanionChoices(floodRunChoices, COMPANIONS)(r.entries());
    expect(choices.slice(0, 1)).toEqual(floodRunChoices(r.entries()));
    // Unit M2 (owner's G2 marks, 2026-12-07, 5=A: the 45 draft rows approved; was: "Water close-up, run 1 [draft]").
    expect(choices.slice(1).map((c) => [c.run, c.label, c.description])).toEqual([[1, "Water close-up, run 1", ""]]);
    expect(choices.some((c) => c.item === third.item)).toBe(false);
    expect(withCompanionChoices(floodRunChoices, undefined)).toBe(floodRunChoices);
  });

  // Unit M2 (owner's G2 marks, 2026-12-07, 5=A: the 45 draft rows approved; was: "without drafts=1 no Lab choice is offered", toEqual([])): the label is approved, so the
  // saved, completed Lab run is offered without drafts=1, unmarked.
  it("without drafts=1 the Lab choice is offered, unmarked (its label approved, unit M2)", () => {
    window.history.replaceState(null, "", "/?sim=flooding-model&page=open&statements=1");
    const r = newRecord();
    labSpan(r, true);
    expect(companionItemChoices(r.entries(), COMPANIONS).map((c) => [c.run, c.label])).toEqual([[1, "Water close-up, run 1"]]);
  });

  it("a choice's value and text; the picks as references", () => {
    const run: RunChoice = { run: 1, label: "Run 1", description: "rain heavy" };
    const item: RunChoice = { run: 1, label: "Water close-up, run 1 [draft]", description: "", item: "run:s:9" };
    expect([choiceValue(run), choiceValue(item)]).toEqual(["1", "item:run:s:9"]);
    expect([choiceText(run), choiceText(item)]).toEqual(["Run 1 — rain heavy", "Water close-up, run 1 [draft]"]);
    expect(citationRefs(["item:run:s:9", "1"], [run, item])).toEqual([{ kind: "item", item: "run:s:9" }, { kind: "run", run: 1 }]);
    expect(citationRefs(["1", "1"], [run, item])).toEqual([{ kind: "run", run: 1 }]);
    expect(citationRefs(["item:run:s:8"], [run, item])).toBeNull();
    expect(citationRefs([""], [run, item])).toBeNull();
  });

  it("the card: a Lab span completed after posing turns Agree on; the student cites it; the answer holds {kind: item}", () => {
    const r = newRecord();
    const region = document.createElement("div");
    document.body.append(region);
    const card = createStatementCard(region, r, FLOOD_STATEMENTS, { runChoices: withCompanionChoices(floodRunChoices, COMPANIONS) });
    const posed = card.pose(ST)!;
    const q = <T extends HTMLElement>(id: string) => region.querySelector<T>(`[data-testid="${id}"]`)!;
    expect(q<HTMLButtonElement>("statement-agree").disabled).toBe(true);
    const saved = labSpan(r, false);
    expect(q<HTMLButtonElement>("statement-agree").disabled).toBe(true);
    r.appendStreamEvent(ev("ReloadedModel"), "lab");
    expect(q<HTMLButtonElement>("statement-agree").disabled).toBe(false);
    expect(card.shown()).toMatchObject({ noRun: false, runs: [], items: [saved.item] });
    q<HTMLButtonElement>("statement-agree").click();
    const select = q<HTMLSelectElement>("statement-run");
    expect([...select.options].map((o) => [o.value, o.textContent])).toEqual([
      ["", select.options[0]!.textContent],
      // Unit M2 (owner's G2 marks, 2026-12-07, 5=A: the 45 draft rows approved; was: "Water close-up, run 1 [draft]").
      [`item:${saved.item}`, "Water close-up, run 1"],
    ]);
    select.value = `item:${saved.item}`;
    q<HTMLButtonElement>("statement-use-run").click();
    const answer = r.entries().at(-1) as EvidenceEntry;
    expect(answer).toMatchObject({ kind: "statement", statementId: ST, posedSeq: posed.posedSeq, response: "agree", evidence: [{ kind: "item", item: saved.item }] });
    // The inspector lists the item; the claims fold reads it as the Lab's saved item.
    const view = ideasView(r.entries(), []);
    expect(view.posings[0]!.answers[0]).toMatchObject({ runs: [], items: [saved.item] });
  });

  it("a card answer citing a flood run and a Lab item is read by the linked fold as the Lab's saved item", () => {
    const r = newRecord();
    for (const e of [started, ended]) r.appendStreamEvent(e);
    const saved = labSpan(r, true);
    const posing = r.append({ kind: "statement", statementId: ST, presenter: "activity", words: FLOOD_STATEMENTS.find((s) => s.id === ST)!.words, response: null, supportSeq: null });
    r.append({ kind: "statement", statementId: ST, posedSeq: posing.seq, response: "agree", evidence: [{ kind: "run", run: 1 }, { kind: "item", item: saved.item }], prediction: null, assistance: "prompted-content", supportSeq: null } as EvidenceDraft);
    const items = linkedPiecesItems(r.entries());
    expect(items).toContainEqual(expect.objectContaining({ frame: "lab", kind: "saved", ref: saved.item }));
  });
});

function linkedPiecesItems(entries: readonly EvidenceEntry[]): unknown[] {
  return linkedPieces(entries, FLOOD_LAB_LINKS).flatMap((p) => [...p.mechanismItems, ...p.effectItems]);
}
