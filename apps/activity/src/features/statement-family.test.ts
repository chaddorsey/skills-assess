// @vitest-environment jsdom
// Plan 007, unit T6: a sibling poses a statement on a sign, and the student's
// pick of that sign opens the statement card. A real record (memory store),
// the real card (T3's) in a real DOM, and a fake dispatcher here; the engine
// with the real dispatcher is in engine/statements-family.engine.test.ts.
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { WILDFIRE_STATEMENTS, type ActionRequest, type EvidenceEntry, type SiblingId, type StatementPosedBySiblingEntry } from "@hazbot/contracts";
import { beforeEach, describe, expect, it } from "vitest";
import { createRecord, type EvidenceRecord } from "../evidence/record";
import { recordSignPick } from "../evidence/sign-pick";
import { createMemoryStore } from "../evidence/store";
import { createStatementCard, mountStatement, posingForPick, restorablePosing } from "./statement";
import { createFamilyPoser, runOpen, siblingFor, signRequest } from "./statement-family";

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

const A = "ST-W-012";
const B = "ST-W-013";
const words = (id: string) => WILDFIRE_STATEMENTS.find((r) => r.id === id)!.words;

let region: HTMLElement;
let record: EvidenceRecord;
let clock = 1_000;

const fresh = (initial: readonly EvidenceEntry[] = []): EvidenceRecord => {
  const r = createRecord({ store: createMemoryStore(initial), now: () => (clock += 1000), sessionId: "s-test" });
  if (initial.length === 0) r.setRung("a2p5");
  return r;
};
const completeRun = (r: EvidenceRecord = record): void => {
  r.appendStreamEvent({ name: "SimulationStarted", data: STARTED, at: clock });
  r.appendStreamEvent({ name: "SimulationEnded", data: ENDED, at: clock });
};
const q = <T extends HTMLElement>(id: string): T => {
  const n = region.querySelector<T>(`[data-testid="${id}"]`);
  if (!n) throw new Error(`no ${id}`);
  return n;
};

// A sibling posing as the poser writes it: the sign's `action-dispatched`
// entry, then the posing naming it.
function siblingPosing(r: EvidenceRecord, id: string, sibling: SiblingId): StatementPosedBySiblingEntry {
  const shown = r.append({ kind: "action-dispatched", source: "rules", action: signRequest(sibling, { id, words: words(id) }).action });
  return r.append({ kind: "statement", statementId: id, presenter: "sibling", sibling, words: words(id), response: null, supportSeq: null, shownSeq: shown.seq }) as StatementPosedBySiblingEntry;
}
const pickOf = (p: StatementPosedBySiblingEntry, r: EvidenceRecord = record) =>
  recordSignPick(r, { sibling: p.sibling, slot: 0, idea: p.statementId, text: p.words, shownSeq: p.shownSeq });

beforeEach(() => {
  document.body.replaceChildren();
  region = document.createElement("div");
  region.append(Object.assign(document.createElement("textarea"), { id: "box" }));
  document.body.append(region);
  clock = 1_000;
  record = fresh();
});

describe("pure parts", () => {
  it("siblingFor: the family takes turns, in its order, by the sibling posings already in the record", () => {
    const fam: SiblingId[] = ["rabbit", "chick"];
    expect(siblingFor(record.entries(), [])).toBeNull();
    expect(siblingFor(record.entries(), fam)).toBe("rabbit");
    siblingPosing(record, A, "rabbit");
    expect(siblingFor(record.entries(), fam)).toBe("chick");
    // A page posing is no sibling's turn.
    record.append({ kind: "statement", statementId: B, presenter: "activity", words: words(B), response: null, supportSeq: null });
    expect(siblingFor(record.entries(), fam)).toBe("chick");
    siblingPosing(record, B, "chick");
    expect(siblingFor(record.entries(), fam)).toBe("rabbit");
  });

  it("runOpen: a started run is open until it ends", () => {
    expect(runOpen(record.entries())).toBe(false);
    record.appendStreamEvent({ name: "SimulationStarted", data: STARTED, at: clock });
    expect(runOpen(record.entries())).toBe(true);
    record.appendStreamEvent({ name: "SimulationEnded", data: ENDED, at: clock });
    expect(runOpen(record.entries())).toBe(false);
  });

  it("signRequest: one sign, source rules, the statement's id as idea and the table's words as text", () => {
    expect(signRequest("crocodile", { id: A, words: words(A) })).toEqual({
      source: "rules",
      action: { type: "showSigns", presenter: "sibling", signs: [{ sibling: "crocodile", idea: A, text: words(A) }], layout: "stagger" },
    });
  });

  it("posingForPick: only a pick naming the posing's statement, sibling and sign entry", () => {
    const p = siblingPosing(record, A, "chick");
    const base = { sibling: "chick" as SiblingId, idea: A, shownSeq: p.shownSeq };
    expect(posingForPick(record.entries(), base)?.seq).toBe(p.seq);
    expect(posingForPick(record.entries(), { ...base, sibling: "rabbit" })).toBeNull();
    expect(posingForPick(record.entries(), { ...base, idea: B })).toBeNull();
    expect(posingForPick(record.entries(), { ...base, shownSeq: p.shownSeq + 100 })).toBeNull();
    // A sign the debug handle put up (no idea, no shownSeq) opens nothing.
    expect(posingForPick(record.entries(), { ...base, idea: null, shownSeq: null })).toBeNull();
  });
});

describe("the pick opens the card (the statement response's opening)", () => {
  it("a sibling's posing shows no card; picking its sign opens T3's card for it; a pick is not an answer", () => {
    completeRun();
    const card = createStatementCard(region, record);
    const p = siblingPosing(record, A, "chick");
    expect(card.shown()).toBeNull();
    expect(region.querySelector('[data-testid="statement-card"]')).toBeNull();
    pickOf(p);
    expect(card.shown()).toMatchObject({ statementId: A, posedSeq: p.seq, words: words(A), mode: "ask", answered: false, noRun: false });
    expect(q("statement-card-text").textContent).toBe(words(A));
    expect(record.entries().filter((e) => e.kind === "statement" && e.response !== null)).toEqual([]);
    // Answering is exactly T3's: cite a run, tied to the posing.
    q<HTMLButtonElement>("statement-agree").click();
    q<HTMLSelectElement>("statement-run").value = "1";
    q<HTMLButtonElement>("statement-use-run").click();
    expect(record.entries().at(-1)).toMatchObject({ kind: "statement", statementId: A, posedSeq: p.seq, response: "agree", evidence: [{ kind: "run", run: 1 }], assistance: "prompted-content", supportSeq: null });
  });

  it("a pick of a sign that holds no posed statement (a script's sign, even one naming a statement id) leaves the card as it is", () => {
    const card = createStatementCard(region, record);
    const p = siblingPosing(record, A, "chick");
    pickOf(p);
    const script = record.append({ kind: "action-dispatched", source: "script", action: { type: "showSigns", presenter: "sibling", signs: [{ sibling: "rabbit", idea: B, text: "A script's words." }], layout: "plain" } });
    recordSignPick(record, { sibling: "rabbit", slot: 2, idea: B, text: "A script's words.", shownSeq: script.seq });
    expect(card.shown()).toMatchObject({ statementId: A, posedSeq: p.seq });
    // With no card open, such a pick opens none.
    card.close();
    recordSignPick(record, { sibling: "rabbit", slot: 2, idea: B, text: "A script's words.", shownSeq: script.seq });
    expect(card.shown()).toBeNull();
  });

  it("a changed pick opens the newly picked statement's card: the unanswered card for the earlier pick is replaced, its unsaved frame discarded, nothing recorded; picking the earlier sign again reopens it", () => {
    const card = createStatementCard(region, record);
    const a = siblingPosing(record, A, "chick");
    const b = siblingPosing(record, B, "crocodile");
    pickOf(a);
    q<HTMLButtonElement>("statement-wonder").click();
    q<HTMLInputElement>("statement-frame-if").value = "typed but not saved";
    const before = record.entries().length;
    pickOf(b);
    expect(card.shown()).toMatchObject({ statementId: B, posedSeq: b.seq, mode: "ask", answered: false });
    expect(region.querySelectorAll('[data-testid="statement-card"]')).toHaveLength(1);
    // Only the pick itself was recorded.
    expect(record.entries().slice(before).map((e) => e.kind)).toEqual(["sign-pick"]);
    pickOf(a);
    expect(card.shown()).toMatchObject({ statementId: A, posedSeq: a.seq, mode: "ask", answered: false });
    expect(q<HTMLInputElement>("statement-frame-if").value).toBe("");
    expect(record.entries().filter((e) => e.kind === "statement" && e.response !== null)).toEqual([]);
  });

  it("picking the sign of the card already open leaves it as it is (an open frame keeps its text)", () => {
    const card = createStatementCard(region, record);
    const a = siblingPosing(record, A, "chick");
    pickOf(a);
    q<HTMLButtonElement>("statement-wonder").click();
    q<HTMLInputElement>("statement-frame-if").value = "half written";
    pickOf(a);
    expect(card.shown()).toMatchObject({ statementId: A, mode: "wonder" });
    expect(q<HTMLInputElement>("statement-frame-if").value).toBe("half written");
  });

  it("an answered posing's sign picked again opens its card quiet, for a further answer, as T3's card stays", () => {
    completeRun();
    const card = createStatementCard(region, record);
    const a = siblingPosing(record, A, "chick");
    pickOf(a);
    q<HTMLButtonElement>("statement-disagree").click();
    q<HTMLSelectElement>("statement-run").value = "1";
    q<HTMLButtonElement>("statement-use-run").click();
    card.close();
    pickOf(a);
    expect(card.shown()).toMatchObject({ statementId: A, answered: true });
  });

  it("open(posedSeq) refuses a seq that is no posing", () => {
    const card = createStatementCard(region, record);
    completeRun();
    expect(card.open(1)).toBe(false);
    expect(card.shown()).toBeNull();
  });
});

describe("a reload brings back a sibling's posing only once its sign was picked", () => {
  it("unpicked: no card (the sign is gone and the student never opened it); picked and unanswered: the card", () => {
    const a = siblingPosing(record, A, "chick");
    expect(restorablePosing(record.entries())).toBeNull();
    createStatementCard(region, fresh(record.entries()));
    expect(region.querySelector('[data-testid="statement-card"]')).toBeNull();
    pickOf(a);
    expect(restorablePosing(record.entries())?.seq).toBe(a.seq);
    document.body.replaceChildren();
    region = document.createElement("div");
    document.body.append(region);
    const card = createStatementCard(region, fresh(record.entries()));
    expect(card.shown()).toMatchObject({ statementId: A, posedSeq: a.seq });
  });

  it("a page posing restores as T3 built it", () => {
    const p = record.append({ kind: "statement", statementId: A, presenter: "activity", words: words(A), response: null, supportSeq: null });
    expect(restorablePosing(record.entries())?.seq).toBe(p.seq);
  });
});

describe("the family poser", () => {
  function fakeDispatch(refuse: string[] = []) {
    const requests: ActionRequest[] = [];
    const dispatch = (request: ActionRequest) => {
      requests.push(request);
      const e = refuse.includes(request.action.type)
        ? record.append({ kind: "action-rejected", source: request.source, action: request.action, code: "refused", reason: "test" })
        : record.append({ kind: "action-dispatched", source: request.source, action: request.action });
      const p = Promise.resolve({ ok: e.kind === "action-dispatched", seq: e.seq });
      return { accepted: p, completed: p };
    };
    return { requests, dispatch };
  }

  it("poses through familyEnter and showSigns, source rules, and appends the posing naming the sibling and the sign's entry", async () => {
    const d = fakeDispatch();
    const poser = createFamilyPoser({ record, dispatch: d.dispatch, siblings: ["rabbit", "chick"] });
    const out = await poser.pose(A, 7);
    expect(d.requests).toEqual([
      { source: "rules", action: { type: "familyEnter", siblings: ["rabbit"] } },
      { source: "rules", action: { type: "showSigns", presenter: "sibling", signs: [{ sibling: "rabbit", idea: A, text: words(A) }], layout: "stagger" } },
    ]);
    const shown = record.entries().find((e) => e.kind === "action-dispatched" && e.action.type === "showSigns")!;
    expect(out).toEqual({ statementId: A, posedSeq: shown.seq + 1, sibling: "rabbit", shownSeq: shown.seq });
    expect(Object.keys(record.entries().at(-1)!)).toEqual(["seq", "at", "rung", "kind", "statementId", "presenter", "sibling", "words", "response", "supportSeq", "shownSeq"]);
    expect(record.entries().at(-1)).toMatchObject({ presenter: "sibling", sibling: "rabbit", words: words(A), supportSeq: 7, shownSeq: shown.seq });
  });

  it("an id the table does not hold: nothing dispatched, nothing posed", async () => {
    const d = fakeDispatch();
    const poser = createFamilyPoser({ record, dispatch: d.dispatch, siblings: ["chick"] });
    expect(await poser.pose("ST-TEST-1", null)).toBeNull();
    expect(await poser.pose("ST-W-999", null)).toBeNull();
    expect(d.requests).toEqual([]);
    expect(record.entries().filter((e) => e.kind === "statement" || e.kind.startsWith("action-"))).toEqual([]);
  });

  it("a refused sign: nothing posed", async () => {
    const d = fakeDispatch(["showSigns"]);
    const poser = createFamilyPoser({ record, dispatch: d.dispatch, siblings: ["chick"] });
    expect(await poser.pose(A, null)).toBeNull();
    expect(record.entries().filter((e) => e.kind === "statement")).toEqual([]);
  });
});

describe("mountStatement", () => {
  const ctx = (debug: Record<string, unknown>) => ({ surface: { thinking: region } as never, debug: debug as never });

  it("without the family: the page poses, on its card, and the debug handle is T3's", () => {
    const debug: Record<string, unknown> = {};
    const poser = mountStatement(ctx(debug), record);
    expect(poser.presenter).toBe("activity");
    expect(Object.keys(debug.statement as object)).toEqual(["pose", "card"]);
    expect(poser.pose(A, null)).toBe(true);
    expect(poser.card.shown()).toMatchObject({ statementId: A });
  });

  it("with the family: a sibling poses; `poseByFamily(id)` takes the same path with no support, and the card waits for the pick", async () => {
    const debug: Record<string, unknown> = {};
    const requests: ActionRequest[] = [];
    const dispatch = (request: ActionRequest) => {
      requests.push(request);
      const e = record.append({ kind: "action-dispatched", source: request.source, action: request.action });
      const p = Promise.resolve({ ok: true, seq: e.seq });
      return { accepted: p, completed: p };
    };
    const poser = mountStatement(ctx(debug), record, { siblings: ["chick", "rabbit"], dispatch });
    expect(poser.presenter).toBe("sibling");
    const handle = debug.statement as { poseByFamily(id: unknown): Promise<{ statementId: string; posedSeq: number; sibling: SiblingId; shownSeq: number } | null> };
    const out = (await handle.poseByFamily(A))!;
    expect(out).toMatchObject({ statementId: A, sibling: "chick" });
    expect(record.entries().find((e) => e.seq === out.posedSeq)).toMatchObject({ presenter: "sibling", sibling: "chick", supportSeq: null, shownSeq: out.shownSeq });
    expect(requests.map((r) => r.source)).toEqual(["rules", "rules"]);
    expect(poser.card.shown()).toBeNull();
    recordSignPick(record, { sibling: "chick", slot: 0, idea: A, text: words(A), shownSeq: out.shownSeq });
    expect(poser.card.shown()).toMatchObject({ statementId: A, posedSeq: out.posedSeq });
    // The engine's path: `pose` sets it going and says so; an unknown id is refused at once.
    expect(poser.pose(B, 3)).toBe(true);
    expect(poser.pose("ST-W-999", 3)).toBe(false);
  });
});
