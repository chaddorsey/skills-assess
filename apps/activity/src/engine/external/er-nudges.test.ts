// Plan 028, unit SI: the Evolution Readiness nudges (curricula/evolution-readiness/situations.ts ER_SITUATION_ROWS beyond
// R-er-card; ./er-situations-reader.ts), each trigger driven through the common source (./rows-situations.ts) on the
// app's evidence record with the real adapter's run lifecycle and a fake clock. Events are appended as the page appends
// them (evidence/record.ts `appendStreamEvent`), the model's state in the DATA of `ModelStarted`, `ModelStopped` and
// `ModelReset` (the shell's shape; facts/shown.test.ts). The readings are hand-built: no browser-captured record with
// `data.state` is on disk (docs/completion/028-FS.md).
//
// Most tests mount the rows WITHOUT R-er-card, so what is measured is the nudge's own trigger; the last block mounts
// every row and measures how the card and the nudges share a run's budget.
import { ER_PAGE_TABLE, EVO_PROPOSED_STATEMENTS, EVO_SCAFFOLD_WORDS, type Action, type EvidenceEntry } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { ER_CONTROL_NUDGES, ER_GRAPH_BUTTONS, ER_QUESTION_NUDGE_PAGES, ER_SCAFFOLD_DEFAULTS, ER_SITUATION_ROWS, type ErSituationRow } from "../../curricula/evolution-readiness/situations";
import { createRecord, type EvidenceRecord } from "../../evidence/record";
import { createMemoryStore } from "../../evidence/store";
import { ER_ANCHORS_BY_MODEL } from "../../sims/evolution-readiness/layout";
import { erRunLifecycle } from "../../sims/evolution-readiness/run-lifecycle";
import { ER_NUDGE_HOLD_MS, ER_REVISIT_STATEMENT_MS, checkErNudge, createErSituationsReader, erNudgeAnchor, erNudgeWordsRow, type ErReaderOptions } from "./er-situations-reader";
import { createRowsSituationsSource } from "./rows-situations";
import { ER_SHOWN_CLAIMS } from "../../sims/evolution-readiness/facts/shown";

const MODEL_OF = new Map<string, string>(ER_PAGE_TABLE.map((r) => [r.id, r.incarnation]));
const TEXT_OF = new Map<string, string>(EVO_PROPOSED_STATEMENTS.map((s) => [s.id, s.words]));
const NUDGES = ER_SITUATION_ROWS.filter((r) => r.id !== "R-er-card");
// The page's words as features/engine.ts gives them with drafts=1 (every W17 row is a draft).
const WORDS: ErReaderOptions["words"] = (row) => {
  const w = EVO_SCAFFOLD_WORDS.find((r) => r.id === row);
  return w === undefined ? null : `${w.text} [draft]`;
};
const words = (row: string) => `${EVO_SCAFFOLD_WORDS.find((r) => r.id === row)!.text} [draft]`;

type Counts = Record<string, { total: number; by: Record<string, Record<string, number>> }>;
const grass = (roots: Record<string, number>): Counts => ({ "fast plants": { total: Object.values(roots).reduce((a, b) => a + b, 0), by: { roots } } });
const plants = (n: number): Counts => ({ "varied plants": { total: n, by: { size: { 1: n } } } });

function world(page: string, rows: readonly ErSituationRow[], opts: ErReaderOptions = { words: WORDS }) {
  let t = 1_000_000;
  const timers: { at: number; fn: () => void; live: boolean }[] = [];
  const r = createRecord({ store: createMemoryStore([], "evolution-readiness"), now: () => t, sessionId: "er-nudges-test", runLifecycle: erRunLifecycle });
  r.setRung(page);
  const sent: { at: number; action: Action }[] = [];
  const posed: string[] = [];
  const poser = {
    whyNot: () => null,
    pose: (id: string, supportSeq: number) => {
      posed.push(id);
      const e = r.append({ kind: "statement", statementId: id, presenter: "activity", words: TEXT_OF.get(id) ?? id, response: null, supportSeq } as never);
      return { statementId: id, posedSeq: e.seq };
    },
  };
  const schedule = (fn: () => void, ms: number) => {
    const x = { at: t + ms, fn, live: true };
    timers.push(x);
    return () => {
      x.live = false;
    };
  };
  const src = createRowsSituationsSource({ record: r, reader: createErSituationsReader(rows, opts), defaults: ER_SCAFFOLD_DEFAULTS, poser, dispatch: (d) => sent.push({ at: t, action: d.action as Action }), schedule, now: () => t });
  const model = MODEL_OF.get(page)!;
  const state = (counts: Counts, running = true) => ({ model, date: t, season: null, running, counts, settings: {} });
  const until = (to: number) => {
    for (;;) {
      const due = timers.filter((x) => x.live && x.at <= to).sort((a, b) => a.at - b.at)[0];
      if (!due) break;
      due.live = false;
      t = Math.max(t, due.at);
      due.fn();
    }
    t = Math.max(t, to);
  };
  // Each act 1 s after the last (timers due before it run first).
  const ev = (name: string, data: Record<string, unknown> = {}) => {
    until(t + 1000);
    r.appendStreamEvent({ name, data, at: t });
  };
  return {
    r,
    sent,
    posed,
    ev,
    start: (c: Counts) => ev("ModelStarted", { tick: 0, phase: "setup", state: state(c) }),
    pause: (c: Counts) => ev("ModelStopped", { by: "student", tick: 1, phase: "running", state: state(c) }),
    control: (id: string, value: unknown = true) => ev("ControlChanged", { id, value }),
    answer(claim: string) {
      until(t + 1000);
      const p = r.append({ kind: "statement", statementId: claim, presenter: "activity", words: TEXT_OF.get(claim)!, response: null, supportSeq: null } as never);
      r.append({ kind: "statement", statementId: claim, posedSeq: p.seq, response: "agree", evidence: [], noEvidence: "not-seen-yet", prediction: null, assistance: "unaided", supportSeq: null } as never);
    },
    // Let 60 s pass with no act.
    quiet: (ms = 60_000) => until(t + ms),
    decisions: () => src.decisions(),
    delivered: () => src.decisions().filter((d) => d.outcome === "delivered").map((d) => [d.row, d.claim]),
    says: () => sent.flatMap((s) => (s.action.type === "say" ? [(s.action as { text: string }).text] : [])),
    points: () => sent.flatMap((s) => (s.action.type === "pointAt" ? [(s.action as { target: { id: string } }).target.id] : [])),
    // Plan 028 FIN: the anchors rung (pulse) and the number of clearPulse sent.
    pulses: () => sent.flatMap((s) => (s.action.type === "pulse" ? [(s.action as { anchor: string }).anchor] : [])),
    clears: () => sent.filter((s) => s.action.type === "clearPulse").length,
  };
}

describe("the rows' tables", () => {
  it("every anchor a nudge points at is an anchor of its page's model (sims/evolution-readiness/layout.ts)", () => {
    for (const n of ER_CONTROL_NUDGES) expect([n.page, ER_ANCHORS_BY_MODEL[MODEL_OF.get(n.page)! as keyof typeof ER_ANCHORS_BY_MODEL].includes(n.anchor)]).toEqual([n.page, true]);
    for (const [page, b] of Object.entries(ER_GRAPH_BUTTONS)) expect([page, ER_ANCHORS_BY_MODEL[MODEL_OF.get(page)! as keyof typeof ER_ANCHORS_BY_MODEL].includes(b)]).toEqual([page, true]);
    for (const r of ER_PAGE_TABLE) expect(ER_ANCHORS_BY_MODEL[r.incarnation as keyof typeof ER_ANCHORS_BY_MODEL]).toContain("play");
    expect(ER_QUESTION_NUDGE_PAGES).toEqual(ER_PAGE_TABLE.filter((r) => r.open).map((r) => r.id)); // plan 028 SQ (was `r.investigation === "open"`)
  });
  // Plan 028, unit AP2 (named edit; was "is a draft row", status "draft"): the owner approved the eleven W17 rows in round 2.
  it("every words row a nudge names is an approved row of the curriculum's table; at most 25 words and 118 characters; no `evolve` or `adapt`", () => {
    const named = [...NUDGES.flatMap((r) => (r.words === null ? [] : [r.words])), ...ER_CONTROL_NUDGES.map((n) => n.words)];
    expect(new Set(named).size).toBe(11);
    for (const id of named) {
      const w = EVO_SCAFFOLD_WORDS.find((r) => r.id === id);
      expect([id, w?.status]).toEqual([id, "approved"]);
      const text = w!.text ?? "";
      expect(text).not.toBe("");
      expect(text.split(/\s+/).length).toBeLessThanOrEqual(25);
      expect(text.length).toBeLessThanOrEqual(118);
      expect(text).not.toMatch(/evolv|adapt|species|offspring|extinct|environment|population|trait|predator|prey/i);
    }
    expect(erNudgeWordsRow(ER_SITUATION_ROWS, "R-er-control", "a7p3")).toBe("W17-control-rain");
    // R-er-revisit's second bubble: the statement's own words, quoted; each of the 14 within the bar too.
    for (const c of ER_SHOWN_CLAIMS) {
      const t = TEXT_OF.get(c)!;
      expect([c, t.split(/\s+/).length <= 25, t.length + 2 <= 118]).toEqual([c, true, true]);
    }
    expect(erNudgeAnchor("R-er-question", "a10p5")).toBeNull();
  });
});

describe("R-er-first-run (P0): a first act with no run on the page", () => {
  it("a seed planted, then 20 s of quiet: Hazbot looks and points at Play and says the draft words; then goes home", () => {
    const w = world("a1p3", NUDGES);
    w.ev("OrganismsAdded", { species: "varied plants" });
    w.quiet();
    expect(w.delivered()).toEqual([["R-er-first-run", null]]);
    expect(w.points()).toEqual(["play"]);
    expect(w.says()).toEqual([words("W17-first-run")]);
    // Plan 028 FIN: the point rings Play (pulse) right after it; the ring is cleared with goHome after the hold.
    expect(w.sent.map((s) => s.action.type)).toEqual(["lookAt", "pointAt", "pulse", "say", "clearPulse", "goHome"]);
    expect((w.sent[2]!.action as { anchor: string }).anchor).toBe("play");
    expect(w.sent[2]!.at).toBe(w.sent[1]!.at);
    expect(w.sent[4]!.at - w.sent[0]!.at).toBe(ER_NUDGE_HOLD_MS);
    expect(w.sent[5]!.at - w.sent[0]!.at).toBe(ER_NUDGE_HOLD_MS);
  });
  it("dropped when the student starts the model first; never raised when the page already had a run", () => {
    const w = world("a1p3", NUDGES);
    w.ev("OrganismsAdded", { species: "varied plants" });
    w.start(plants(1));
    w.quiet();
    expect(w.decisions().filter((d) => d.row === "R-er-first-run").map((d) => [d.outcome, d.why])).toEqual([["suppressed", "did it unaided first (a run started)"]]);
    expect(w.says()).toEqual([]);
    const v = world("a1p3", NUDGES);
    v.start(plants(1));
    v.pause(plants(1));
    v.ev("OrganismsAdded", { species: "varied plants" });
    v.quiet();
    expect(v.decisions().filter((d) => d.row === "R-er-first-run")).toEqual([]);
  });
  it("without words (no drafts=1): a wordless point at Play", () => {
    const w = world("a1p3", NUDGES, {});
    w.ev("OrganismsAdded", { species: "varied plants" });
    w.quiet();
    expect(w.points()).toEqual(["play"]);
    expect(w.says()).toEqual([]);
  });
});

describe("R-er-control (S1): a run closed and the page's control never changed", () => {
  it("a4p3: points at the middle mountain height and says to try a new height", () => {
    const w = world("a4p3", NUDGES);
    w.start(plants(4));
    w.pause(plants(4));
    w.quiet();
    expect(w.delivered()).toEqual([["R-er-control", null]]);
    expect(w.points()).toEqual(["mountains3"]);
    expect(w.pulses()).toEqual(["mountains3"]); // plan 028 FIN: the point rings its control
    expect(w.says()).toEqual([words("W17-control-mountains")]);
  });
  it("a4p3: not raised when the student changed the height first; held stale when changed after the close", () => {
    const w = world("a4p3", NUDGES);
    w.control("mountains5");
    w.start(plants(4));
    w.pause(plants(4));
    w.quiet();
    expect(w.decisions().filter((d) => d.row === "R-er-control")).toEqual([]);
    const v = world("a4p3", NUDGES);
    v.start(plants(4));
    v.pause(plants(4));
    v.control("mountains2");
    v.quiet();
    const d = v.decisions().find((x) => x.row === "R-er-control")!;
    expect([d.outcome, d.result?.ok === false ? d.result.reason : null]).toEqual(["refused", "pick-not-available: did it unaided first (changed the control)"]);
    expect(v.says()).toEqual([]);
  });
  it("a10p5: a removal counts as the change; without one, points at Remove hawks", () => {
    const w = world("a10p5", NUDGES);
    w.start(plants(1));
    w.pause(plants(1));
    w.quiet();
    expect(w.points()).toEqual(["remove-hawks"]);
    expect(w.pulses()).toEqual(["remove-hawks"]); // plan 028 FIN: the point rings its control
    expect(w.says()).toEqual([words("W17-control-remove")]);
    const v = world("a10p5", NUDGES);
    v.ev("OrganismsRemoved", { species: "hawks" });
    v.start(plants(1));
    v.pause(plants(1));
    v.quiet();
    expect(v.decisions().filter((d) => d.row === "R-er-control")).toEqual([]);
  });
  it("once per visit: a second run's close raises nothing more", () => {
    const w = world("a8p4", NUDGES);
    w.start(plants(1));
    w.pause(plants(1));
    w.quiet();
    w.start(plants(1));
    w.pause(plants(1));
    w.quiet();
    expect(w.decisions().filter((d) => d.row === "R-er-control")).toHaveLength(1);
    expect(w.points()).toEqual(["build-button"]);
    expect(w.pulses()).toEqual(["build-button"]); // plan 028 FIN: the point rings its control
  });
  it("a page with no such control (a1p3) raises none", () => {
    const w = world("a1p3", NUDGES);
    w.start(plants(1));
    w.pause(plants(1));
    w.quiet();
    expect(w.decisions().filter((d) => d.row === "R-er-control")).toEqual([]);
  });
});

describe("R-er-display (S4): a run whose counts changed, the page's graph never opened", () => {
  it("a1p4: points at Make graph and says to open it", () => {
    const w = world("a1p4", NUDGES);
    w.start(plants(3));
    w.pause(plants(5));
    w.quiet();
    expect(w.delivered()).toEqual([["R-er-display", null]]);
    expect(w.points()).toEqual(["make-graph"]);
    expect(w.pulses()).toEqual(["make-graph"]); // plan 028 FIN: the point rings its control
    expect(w.says()).toEqual([words("W17-display")]);
  });
  it("not raised when the counts did not change, when the graph was opened first, or on a page with no graph button", () => {
    const same = world("a1p4", NUDGES);
    same.start(plants(3));
    same.pause(plants(3));
    same.quiet();
    expect(same.decisions().filter((d) => d.row === "R-er-display")).toEqual([]);
    const looked = world("a1p4", NUDGES);
    looked.control("make-graph", "Make graph");
    looked.start(plants(3));
    looked.pause(plants(5));
    looked.quiet();
    expect(looked.decisions().filter((d) => d.row === "R-er-display")).toEqual([]);
    // Plan 028 INT2 (was provisional a1p2, the dropped page, which the rename's text rule re-homed to a1p4, a page WITH a graph
    // button): a1p3 (five-sunlight-one-plant), a page of the same activity with no graph button, as provisional a1p2 was.
    const none = world("a1p3", NUDGES);
    none.start(plants(3));
    none.pause(plants(5));
    none.quiet();
    expect(none.decisions().filter((d) => d.row === "R-er-display")).toEqual([]);
  });
  it("an old record (no state readings): not raised (the trigger is state-based)", () => {
    const w = world("a1p4", NUDGES);
    w.ev("ModelStarted", {});
    w.ev("ModelStopped", { by: "student" });
    w.quiet();
    expect(w.decisions()).toEqual([]);
  });
});

describe("R-er-suggest (S2) and R-er-revisit (S9b): the student's answer, and what the next run showed (unit CR)", () => {
  // a7p3 (grass-variation): ST-E-035 is shown by a reading with two or more root sizes (facts/shown.ts). The rain is
  // changed first, so R-er-control stays out.
  it("suggest: answered ST-E-035, then a run with one root size: points at Play and suggests a run that changes one thing", () => {
    const w = world("a7p3", NUDGES);
    w.control("water-level-select", "Most");
    w.answer("ST-E-035");
    w.start(grass({ 1: 4 }));
    w.pause(grass({ 1: 6 }));
    w.quiet();
    expect(w.delivered()).toEqual([["R-er-suggest", "ST-E-035"]]);
    expect(w.points()).toEqual(["play"]);
    expect([w.pulses(), w.clears()]).toEqual([["play"], 1]); // plan 028 FIN: the point rings Play
    expect(w.says()).toEqual([words("W17-suggest")]);
  });
  it("revisit: answered ST-E-035, then a run that showed it: the question, then the statement in a second bubble", () => {
    const w = world("a7p3", NUDGES);
    w.control("water-level-select", "Most");
    w.answer("ST-E-035");
    w.start(grass({ 1: 4, 3: 2 }));
    w.pause(grass({ 1: 4, 3: 5 }));
    w.quiet();
    expect(w.delivered()).toEqual([["R-er-revisit", "ST-E-035"]]);
    expect(w.points()).toEqual([]);
    expect([w.pulses(), w.clears()]).toEqual([[], 0]); // plan 028 FIN: no point, no ring
    expect(w.says()).toEqual([words("W17-revisit"), `\u201c${TEXT_OF.get("ST-E-035")!}\u201d [draft]`]);
    const at = (type: string) => w.sent.filter((x) => x.action.type === type).map((x) => x.at);
    expect(at("say")[1]! - at("say")[0]!).toBe(ER_REVISIT_STATEMENT_MS);
    expect(at("goHome")[0]! - at("say")[1]!).toBe(ER_NUDGE_HOLD_MS);
  });
  it("a run resumed after the answer, which showed it only BEFORE the answer: suggest, not revisit (measured in the browser on a7p5)", () => {
    const w = world("a7p3", NUDGES);
    w.control("water-level-select", "Most");
    w.start(grass({ 1: 4, 3: 2 }));
    w.pause(grass({ 1: 4, 3: 2 }));
    w.answer("ST-E-035");
    w.start(grass({ 1: 6 }));
    w.pause(grass({ 1: 7 }));
    w.quiet();
    expect(w.delivered()).toEqual([["R-er-suggest", "ST-E-035"]]);
  });
  it("neither without an answer, nor for a run that started before the answer; revisit not without words", () => {
    const none = world("a7p3", NUDGES);
    none.control("water-level-select", "Most");
    none.start(grass({ 1: 4, 3: 2 }));
    none.pause(grass({ 1: 4, 3: 5 }));
    none.quiet();
    expect(none.decisions().filter((d) => d.row !== "R-er-first-run")).toEqual([]);
    const before = world("a7p3", NUDGES);
    before.control("water-level-select", "Most");
    before.start(grass({ 1: 4, 3: 2 }));
    before.answer("ST-E-035");
    before.pause(grass({ 1: 4, 3: 5 }));
    before.quiet();
    expect(before.decisions().filter((d) => d.row !== "R-er-first-run")).toEqual([]);
    const wordless = world("a7p3", NUDGES, {});
    wordless.control("water-level-select", "Most");
    wordless.answer("ST-E-035");
    wordless.start(grass({ 1: 4, 3: 2 }));
    wordless.pause(grass({ 1: 4, 3: 5 }));
    wordless.quiet();
    expect(wordless.decisions().filter((d) => d.row !== "R-er-first-run")).toEqual([]);
  });
  it("a claim no reader of unit CR reads (ST-E-033 on a7p3): no suggestion", () => {
    const w = world("a7p3", NUDGES);
    w.control("water-level-select", "Most");
    w.answer("ST-E-033");
    w.start(grass({ 1: 4 }));
    w.pause(grass({ 1: 6 }));
    w.quiet();
    expect(w.decisions().filter((d) => d.row !== "R-er-first-run")).toEqual([]);
  });
  it("the row check: a claim of the map with an answer; refused otherwise", () => {
    const e = [{ seq: 1, at: 1, rung: "a7p3", kind: "statement", statementId: "ST-E-035", response: "agree", posedSeq: 0 }] as unknown as EvidenceEntry[];
    expect(checkErNudge(e, { row: "R-er-suggest" as never, page: "a7p3", claim: "ST-E-035", move: "nudge:er" })).toEqual({ ok: true });
    expect(checkErNudge([], { row: "R-er-suggest" as never, page: "a7p3", claim: "ST-E-035", move: "nudge:er" }).ok).toBe(false);
    expect(checkErNudge(e, { row: "R-er-control" as never, page: "a1p3", claim: null, move: "nudge:er" }).ok).toBe(false);
    expect(checkErNudge(e, { row: "R-er-control" as never, page: "a4p3", claim: null, move: "pose:flood-card" }).ok).toBe(false);
  });
});

// Plan 028, unit SQ (docs/completion/028-SQ.md; was a10p5, which carries activity 10's fixed question since SQ): the
// open page a10p8 (same events: hawks can be removed there too). Plan 028, unit AP (named edit; was a10p8, which carries
// CQ-E-a10 since AP, the real page's fixed challenge): the open page a10p9 (the same model).
describe("R-er-question (OQ): a run started on an open page with no question", () => {
  it("a10p9 with the question band: says the draft words, points at nothing", () => {
    const w = world("a10p9", NUDGES, { words: WORDS, questionBand: true });
    w.ev("OrganismsRemoved", { species: "hawks" });
    w.start(plants(1));
    w.quiet();
    expect(w.delivered()).toEqual([["R-er-question", null]]);
    expect(w.points()).toEqual([]);
    expect(w.says()).toEqual([words("W17-question")]);
  });
  it("not raised without the band (question=1), with a question in force, or on a page that is not open; dropped when a question is set first", () => {
    const off = world("a10p9", NUDGES);
    off.ev("OrganismsRemoved", { species: "hawks" });
    off.start(plants(1));
    off.quiet();
    expect(off.decisions().filter((d) => d.row === "R-er-question")).toEqual([]);
    const asked = world("a10p9", NUDGES, { words: WORDS, questionBand: true });
    asked.r.append({ kind: "question-set", source: "written", activity: null, text: "What if the hawks go?" } as never);
    asked.ev("OrganismsRemoved", { species: "hawks" });
    asked.start(plants(1));
    asked.quiet();
    expect(asked.decisions().filter((d) => d.row === "R-er-question")).toEqual([]);
    const guided = world("a1p3", NUDGES, { words: WORDS, questionBand: true });
    guided.start(plants(1));
    guided.quiet();
    expect(guided.decisions().filter((d) => d.row === "R-er-question")).toEqual([]);
    const later = world("a10p9", NUDGES, { words: WORDS, questionBand: true });
    later.ev("OrganismsRemoved", { species: "hawks" });
    later.start(plants(1));
    later.r.append({ kind: "question-set", source: "written", activity: null, text: "What if the hawks go?" } as never);
    later.quiet();
    expect(later.decisions().filter((d) => d.row === "R-er-question").map((d) => [d.row, d.outcome, d.why])).toEqual([["R-er-question", "suppressed", "did it unaided first (a question set)"]]);
  });
});

describe("with every row: the card and the nudges share a run's budget (one card, two moves)", () => {
  it("a4p3, first close: the statement card (priority 2) and the control nudge (5) both go; the card first", () => {
    const w = world("a4p3", ER_SITUATION_ROWS);
    w.start(plants(4));
    w.pause(plants(4));
    w.quiet();
    expect(w.delivered().map((d) => d[0])).toEqual(["R-er-card", "R-er-control"]);
    expect(w.posed).toHaveLength(1);
  });
  it("a7p3: while a statement of the page is unanswered, the card takes the run's one card and the suggestion is suppressed", () => {
    const w = world("a7p3", ER_SITUATION_ROWS);
    w.control("water-level-select", "Most");
    w.answer("ST-E-035");
    w.start(grass({ 1: 4 }));
    w.pause(grass({ 1: 6 }));
    w.quiet();
    const rows = w.decisions().map((d) => [d.row, d.outcome]);
    expect(rows).toContainEqual(["R-er-card", "delivered"]);
    expect(rows).toContainEqual(["R-er-suggest", "suppressed"]);
  });
  it("a7p3: revisit (priority 1) goes before the card; the card waits for the next run", () => {
    const w = world("a7p3", ER_SITUATION_ROWS);
    w.control("water-level-select", "Most");
    w.answer("ST-E-035");
    w.start(grass({ 1: 4, 3: 2 }));
    w.pause(grass({ 1: 4, 3: 5 }));
    w.quiet();
    expect(w.delivered().map((d) => d[0])).toEqual(["R-er-revisit"]);
    expect(w.posed).toEqual([]);
  });
  it("a4p2, nothing planted (the browser spec's suggest case): the card poses ST-E-010, then after a Reset ST-E-012; after both answers and a Reset, an empty run raises the suggestion", () => {
    const w = world("a4p2", ER_SITUATION_ROWS);
    const empty: Counts = {};
    const reset = () => w.ev("ModelReset", { tick: 1, phase: "running", state: { model: "field-one-plant-one-sunlight", date: 0, season: null, running: false, counts: empty, settings: {} } });
    w.start(empty);
    w.pause(empty);
    w.quiet();
    expect(w.posed).toEqual(["ST-E-010"]);
    w.answer("ST-E-010");
    reset();
    w.start(empty);
    w.pause(empty);
    w.quiet();
    expect(w.posed).toEqual(["ST-E-010", "ST-E-012"]);
    w.answer("ST-E-012");
    reset();
    w.start(empty);
    w.pause(empty);
    w.quiet();
    expect(w.delivered().filter((d) => d[0] === "R-er-suggest")).toEqual([["R-er-suggest", "ST-E-012"]]);
  });
});

