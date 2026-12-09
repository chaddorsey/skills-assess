// @vitest-environment jsdom
// Plan 007, unit T6: a sibling poses a statement on a sign, and the student's
// pick of that sign opens the statement card. A real record (memory store),
// the real card (T3's) in a real DOM, and a fake dispatcher here; the engine
// with the real dispatcher is in engine/statements-family.engine.test.ts.
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  FLOOD_SIGN_WORDINGS,
  FLOOD_STATEMENTS,
  WILDFIRE_SIGN_WORDINGS,
  WILDFIRE_STATEMENTS,
  type ActionRequest,
  type EvidenceEntry,
  type SiblingId,
  type StatementPosedBySiblingEntry,
} from "@hazbot/contracts";
import { beforeEach, describe, expect, it } from "vitest";
import { exportJsonl, parseJsonl } from "../evidence/export";
import { createRecord, type EvidenceRecord } from "../evidence/record";
import { recordSignPick } from "../evidence/sign-pick";
import { createMemoryStore } from "../evidence/store";
import { createStatementCard, mountStatement, posingForPick, restorablePosing } from "./statement";
import { createFamilyPoser, runOpen, siblingFor, signRequest, signWordsFor } from "./statement-family";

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

  // Plan 020, unit PA2 (named edit): signs=1 is RETIRED (the owner's fix 5; features/statement-family.ts SIGNS_PARAM is an inert no-op), so the one-sign poser cannot be mounted from a page's URL; skipped, its code kept for a later removal.
  it.skip("with the family: a sibling poses; `poseByFamily(id)` takes the same path with no support, and the card waits for the pick", async () => {
    const debug: Record<string, unknown> = {};
    const requests: ActionRequest[] = [];
    const dispatch = (request: ActionRequest) => {
      requests.push(request);
      const e = record.append({ kind: "action-dispatched", source: request.source, action: request.action });
      const p = Promise.resolve({ ok: true, seq: e.seq });
      return { accepted: p, completed: p };
    };
    // Plan 018 FT2 (changed in the open; the owner, 2026-12-06, "yes retire it"): the single sign is behind the test
    // switch `signs=1`; this case passes it (the next case is the family without it).
    const poser = mountStatement(ctx(debug), record, { siblings: ["chick", "rabbit"], dispatch }, "?engine=causal&family=1&signs=1");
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

// Plan 012 G13c (the owner, 2026-12-03, "2) yes"): a statement with an approved sign wording is shown
// on the sibling's sign in that wording; the card that opens on the pick shows the card wording.
describe("plan 012 G13c: the approved sign wording on the sign, the card wording on the card", () => {
  const SPARK = "ST-W-003";
  const SPARK_CARD = "Where I put the spark in a zone does not change how the fire spreads.";
  const SPARK_SIGN = "Where the spark is put in a zone does not change how the fire spreads.";
  // I, me, my, we, our, us as whole words ("I" only as a capital): the triad check's rule (scripts/pedagogy-triads.mjs).
  const firstPerson = (t: string): string[] => [...new Set([...t.matchAll(/\b(I|[Mm][Ee]|[Mm][Yy]|[Ww][Ee]|[Oo][Uu][Rr]|[Uu][Ss])\b/g)].map((m) => m[1]!))];

  function fakeDispatch(r: EvidenceRecord = record) {
    const requests: ActionRequest[] = [];
    const dispatch = (request: ActionRequest) => {
      requests.push(request);
      const e = r.append({ kind: "action-dispatched", source: request.source, action: request.action });
      const p = Promise.resolve({ ok: true, seq: e.seq });
      return { accepted: p, completed: p };
    };
    return { requests, dispatch };
  }

  it("the data: ST-W-003's card wording is first person, its approved sign wording is not", () => {
    expect(words(SPARK)).toBe(SPARK_CARD);
    expect(WILDFIRE_SIGN_WORDINGS[SPARK]).toBe(SPARK_SIGN);
    expect(signWordsFor({ id: SPARK, words: words(SPARK) })).toBe(SPARK_SIGN);
  });

  it("ST-W-003 posed by a sibling: the sign reads the sign wording; the posing records the sign's words; the pick opens the card in the card wording", async () => {
    completeRun();
    const card = createStatementCard(region, record);
    const d = fakeDispatch();
    const poser = createFamilyPoser({ record, dispatch: d.dispatch, siblings: ["crocodile"] });
    const out = (await poser.pose(SPARK, 4))!;
    expect(d.requests[1]).toEqual({
      source: "rules",
      action: { type: "showSigns", presenter: "sibling", signs: [{ sibling: "crocodile", idea: SPARK, text: SPARK_SIGN }], layout: "stagger" },
    });
    const shown = record.entries().find((e) => e.seq === out.shownSeq)!;
    const posing = record.entries().find((e) => e.seq === out.posedSeq)!;
    // The record: the sign's action carries the sign wording as its text; the posing names the statement
    // and holds the words shown on the sign (the validator requires them to equal the sign's text).
    expect(shown).toMatchObject({ kind: "action-dispatched", source: "rules", action: { type: "showSigns", signs: [{ sibling: "crocodile", idea: SPARK, text: SPARK_SIGN }] } });
    expect(posing).toEqual({ seq: out.posedSeq, at: posing.at, rung: "a2p5", kind: "statement", statementId: SPARK, presenter: "sibling", sibling: "crocodile", words: SPARK_SIGN, response: null, supportSeq: 4, shownSeq: out.shownSeq });
    expect(card.shown()).toBeNull();
    // The pick records what the sign showed; the card opens in the CARD wording.
    const pick = recordSignPick(record, { sibling: "crocodile", slot: 0, idea: SPARK, text: SPARK_SIGN, shownSeq: out.shownSeq });
    expect(pick).toMatchObject({ kind: "sign-pick", idea: SPARK, text: SPARK_SIGN, shownSeq: out.shownSeq });
    expect(card.shown()).toMatchObject({ statementId: SPARK, posedSeq: out.posedSeq, words: SPARK_CARD, mode: "ask", answered: false });
    expect(q("statement-card-text").textContent).toBe(SPARK_CARD);
    // Answering is unchanged: tied to the posing by posedSeq, carrying the posing's support.
    q<HTMLButtonElement>("statement-disagree").click();
    q<HTMLSelectElement>("statement-run").value = "1";
    q<HTMLButtonElement>("statement-use-run").click();
    expect(record.entries().at(-1)).toMatchObject({ kind: "statement", statementId: SPARK, posedSeq: out.posedSeq, response: "disagree", evidence: [{ kind: "run", run: 1 }], supportSeq: 4 });
    // The record reads back through the validators unchanged (parseJsonl checks every statement entry and its sign link).
    expect(parseJsonl(exportJsonl(record.entries()))).toEqual(record.entries());
  });

  it("a reload brings the picked, unanswered ST-W-003 posing back, in the card wording", async () => {
    const d = fakeDispatch();
    const out = (await createFamilyPoser({ record, dispatch: d.dispatch, siblings: ["chick"] }).pose(SPARK, null))!;
    recordSignPick(record, { sibling: "chick", slot: 0, idea: SPARK, text: SPARK_SIGN, shownSeq: out.shownSeq });
    expect(restorablePosing(record.entries())?.seq).toBe(out.posedSeq);
    const card = createStatementCard(region, fresh(record.entries()));
    expect(card.shown()).toMatchObject({ statementId: SPARK, posedSeq: out.posedSeq, words: SPARK_CARD });
  });

  it("a sibling's posing recorded before G13c (the card wording on the sign) still opens and restores", () => {
    // As T6 wrote it: the table's words on the sign and in the posing (no sign wordings then).
    const shown = record.append({ kind: "action-dispatched", source: "rules", action: signRequest("chick", { id: SPARK, words: SPARK_CARD }, {}).action });
    const p = record.append({ kind: "statement", statementId: SPARK, presenter: "sibling", sibling: "chick", words: SPARK_CARD, response: null, supportSeq: null, shownSeq: shown.seq }) as StatementPosedBySiblingEntry;
    pickOf(p);
    expect(restorablePosing(record.entries())?.seq).toBe(p.seq);
    expect(createStatementCard(region, fresh(record.entries())).shown()).toMatchObject({ statementId: SPARK, words: SPARK_CARD });
  });

  it("a page posing whose words are a sign wording is no posing of the table's words (only a sibling's sign shows a sign wording)", () => {
    record.append({ kind: "statement", statementId: SPARK, presenter: "activity", words: SPARK_SIGN, response: null, supportSeq: null });
    expect(restorablePosing(record.entries())).toBeNull();
  });

  it("a statement with no sign wording is shown exactly as before: the table's words on the sign, in the posing and on the card", async () => {
    expect(A in WILDFIRE_SIGN_WORDINGS).toBe(false);
    const card = createStatementCard(region, record);
    const d = fakeDispatch();
    const out = (await createFamilyPoser({ record, dispatch: d.dispatch, siblings: ["rabbit"] }).pose(A, null))!;
    expect(d.requests[1]).toEqual(signRequest("rabbit", { id: A, words: words(A) }));
    expect((d.requests[1]!.action as unknown as { signs: { text: string }[] }).signs[0]!.text).toBe(words(A));
    expect(record.entries().find((e) => e.seq === out.posedSeq)).toMatchObject({ statementId: A, words: words(A) });
    recordSignPick(record, { sibling: "rabbit", slot: 0, idea: A, text: words(A), shownSeq: out.shownSeq });
    expect(card.shown()).toMatchObject({ statementId: A, words: words(A) });
  });

  // Every statement of both tables, posed by a sibling through the poser: the sign is never in the first
  // person, except for a first-person statement with no approved sign wording. Those are pinned here so
  // the gap stays visible: the first-person approved statements on no triad's sign (the triad bank gave a
  // sign wording to every first-person statement it puts on a sign; docs/completion/012-G13c.md drafts
  // a sign wording for each, PROPOSED, for the owner).
  it("no sign the poser shows is in the first person, but for the pinned first-person statements still without a sign wording", async () => {
    const stillFirstPerson: string[] = [];
    const cases = [
      { table: WILDFIRE_STATEMENTS, signWordings: WILDFIRE_SIGN_WORDINGS },
      { table: FLOOD_STATEMENTS, signWordings: FLOOD_SIGN_WORDINGS },
    ];
    for (const { table, signWordings } of cases)
      for (const row of table) {
        const r = fresh();
        const d = fakeDispatch(r);
        const out = await createFamilyPoser({ record: r, dispatch: d.dispatch, siblings: ["chick"], table, signWordings }).pose(row.id, null);
        expect(out, row.id).not.toBeNull();
        const text = (d.requests[1]!.action as unknown as { signs: { text: string }[] }).signs[0]!.text;
        expect(text, row.id).toBe(signWordings[row.id] ?? row.words);
        if (firstPerson(text).length === 0) continue;
        expect(row.id in signWordings, row.id).toBe(false);
        stillFirstPerson.push(row.id);
      }
    // Plan 012 G13d: the owner approved sign wordings for all eight on 2026-12-03 ("3) accept the wordings."); the pinned list is empty.
    expect(stillFirstPerson).toEqual([]);
  });
});
