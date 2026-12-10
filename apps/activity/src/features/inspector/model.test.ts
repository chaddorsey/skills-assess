// The inspector's pure part: row formatting, runs, episodes from the record,
// evaluation points, and loading a file. The policy explanation itself is
// tested beside `decide` (engine/policy/explain.test.ts).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { WILDFIRE_STATEMENTS, type EvidenceEntry, type StatementRow } from "@hazbot/contracts";
import { FIXTURE_NAMES, STATE_FIXTURE_NAMES } from "../../../../../fixtures/wildfire-model/engine/generate";
import { exportJsonl, parseJsonl } from "../../evidence/export";
import {
  ASSISTANCE_STYLE,
  ACTOR_LABEL,
  actorOf,
  assistanceOf,
  budgetFromRecord,
  defaultEvaluation,
  derive,
  deriveFor,
  elapsed,
  episodesFromRecord,
  evaluationPoints,
  explainAt,
  explainBefore,
  genericRuns,
  hasEngine,
  ideasView,
  IDEAS_NO_TABLE,
  parseFile,
  recordRow,
  runRow,
  sourceOf,
  summaryOf,
  RUNS_EMPTY_NO_LIFECYCLE,
  RUNS_EMPTY_NONE_YET,
  tabAvailable,
  savedView,
  SAVED_NONE,
} from "./model";
import { createRequire } from "node:module";
import { floodAdapter } from "../../sims/flooding-model/adapter";
import { wildfireAdapter } from "../../sims/wildfire-model/adapter";
import { renderGenericRuns, renderRuns } from "./views";

const DIR = new URL("../../../../../fixtures/wildfire-model/engine/", import.meta.url);
const fixture = (name: string): EvidenceEntry[] => parseJsonl(readFileSync(new URL(`${name}.jsonl`, DIR), "utf8"));
const ALL = [...FIXTURE_NAMES, ...STATE_FIXTURE_NAMES];

const base = { seq: 1, at: 1_000, rung: "a2p3" } as const;
const ev = (e: object): EvidenceEntry => ({ ...base, ...e }) as EvidenceEntry;

describe("record rows", () => {
  it("formats time since the first entry", () => {
    expect(elapsed(0)).toBe("0:00.0");
    expect(elapsed(1_250)).toBe("0:01.3");
    expect(elapsed(61_000)).toBe("1:01.0");
    expect(elapsed(-5)).toBe("0:00.0");
  });

  it("names the actor of every kind", () => {
    expect(actorOf(ev({ kind: "student-event", name: "SparkPlaced", data: {}, actor: "student", causeSeq: null, assistance: "unaided", supportSeq: null }))).toBe("student");
    expect(actorOf(ev({ kind: "student-event", name: "ChartTabShown", data: {}, actor: "hazbot", causeSeq: 4, assistance: "revealed", supportSeq: 3 }))).toBe("hazbot");
    expect(actorOf(ev({ kind: "thinking", box: "think", version: 1, previousSeq: null, text: "x", because: "", frame: null, evidence: [], ideaSource: "student", kept: false, assistance: "unaided", supportSeq: null }))).toBe("student");
    expect(actorOf(ev({ kind: "elicitation", questionId: "q", format: "statements", question: "?", response: null, assistance: "prompted-neutral", supportSeq: null }))).toBe("activity");
    expect(actorOf(ev({ kind: "elicitation", questionId: "q", format: "statements", question: "?", response: { choice: "a", text: null }, assistance: "prompted-neutral", supportSeq: null }))).toBe("student");
    expect(actorOf(ev({ kind: "support", intent: "notice", target: "graph-tab", ladderRung: 2, source: "rules" }))).toBe("hazbot");
    expect(actorOf(ev({ kind: "support", intent: "predict", target: "thinking-box", ladderRung: 6, source: "rules", words: "w" }))).toBe("activity");
    expect(actorOf(ev({ kind: "support", intent: "holdBack", target: "thinking-box", ladderRung: 0, source: "rules" }))).toBe("activity");
    // A presenter written on the entry wins over the rung's table value.
    expect(actorOf(ev({ kind: "support", intent: "notice", target: "graph-tab", ladderRung: 2, presenter: "activity", source: "rules" }))).toBe("activity");
    expect(actorOf(ev({ kind: "action-dispatched", source: "rules", action: { type: "lookAt", target: { kind: "surface", id: "thinking" } } }))).toBe("hazbot");
    expect(actorOf(ev({ kind: "action-dispatched", source: "rules", action: { type: "setPrompt", presenter: "activity", text: "hi" } }))).toBe("activity");
    expect(actorOf(ev({ kind: "action-rejected", source: "model", action: 42, code: "unknown-type", reason: "x" }))).toBe("activity");
    // Plan 009, M5: the page change is the page's own act.
    expect(actorOf(ev({ kind: "action-dispatched", source: "script", action: { type: "nextPage" } }))).toBe("activity");
    expect(actorOf(ev({ kind: "uptake", supportSeq: 1, outcome: "taken" }))).toBe("activity");
    expect(actorOf(ev({ kind: "rung", enteredRung: "a2p3" }))).toBe("activity");
  });

  it("summarises, sources and stamps entries", () => {
    const s = ev({ kind: "support", intent: "notice", target: "graph-tab", ladderRung: 4, source: "rules", decisionKey: "4:12" });
    expect(summaryOf(s)).toBe("notice → graph-tab @ rung 4 reveal");
    expect(sourceOf(s)).toBe("rules");
    expect(assistanceOf(s)).toBeNull();
    const a = ev({ kind: "action-dispatched", source: "rules", action: { type: "highlightGraph", series: "zone2", stretch: "whole" } });
    expect(summaryOf(a)).toBe("highlightGraph zone2");
    const asked = ev({ kind: "elicitation", questionId: "q", format: "statements", question: "What were you trying to find out?", response: null, assistance: "prompted-neutral", supportSeq: null });
    expect(assistanceOf(asked)).toBeNull();
    expect(summaryOf(asked)).toBe('asked: "What were you trying to find out?"');
    const dismissed = ev({ kind: "elicitation", questionId: "q", format: "statements", question: "?", response: { choice: null, text: null }, assistance: "prompted-neutral", supportSeq: null });
    expect(summaryOf(dismissed)).toBe("answered: dismissed");
    expect(recordRow(ev({ kind: "rung", enteredRung: "a2p5", seq: 7, at: 3_500 }), 1_000)).toEqual({ seq: 7, t: "0:02.5", kind: "rung", what: "page a2p5", actor: "activity", assistance: null, source: null });
  });

  it("shows a companion's frame and the page's ModelShown in the Record tab (plan 016, L3)", () => {
    const lab = ev({ kind: "student-event", name: "StartedModel", data: {}, frame: "lab", actor: "student", causeSeq: null, assistance: "unaided", supportSeq: null });
    expect(summaryOf(lab)).toBe("[lab] StartedModel");
    const own = ev({ kind: "student-event", name: "SimulationStarted", data: {}, actor: "student", causeSeq: null, assistance: "unaided", supportSeq: null });
    expect(summaryOf(own)).toBe("SimulationStarted");
    const shown = ev({ kind: "student-event", name: "ModelShown", data: { from: "flooding-model", to: "lab:a2p5" }, frame: "lab", actor: "student", causeSeq: null, assistance: "unaided", supportSeq: null });
    expect(summaryOf(shown)).toBe("[lab] ModelShown: flooding-model → lab:a2p5");
    const back = ev({ kind: "student-event", name: "ModelShown", data: { from: "lab:a2p5", to: "flooding-model" }, actor: "student", causeSeq: null, assistance: "unaided", supportSeq: null });
    expect(summaryOf(back)).toBe("ModelShown: lab:a2p5 → flooding-model");
    const saved = ev({ kind: "saved", item: "moment:s:3:5", itemKind: "moment", sessionId: "s", startedSeq: 3, pausedSeq: 5, page: "open", pieces: [], reproducible: false, reason: "r", frame: "lab", assistance: "unaided", supportSeq: null });
    expect(summaryOf(saved)).toBe("[lab] saved the moment started at #3, paused at #5 (page open)");
  });

  it("labels the family's actions, picks and sibling supports (plan 008, A6)", () => {
    const show = ev({ kind: "action-dispatched", source: "script", action: { type: "showSigns", presenter: "sibling", layout: "stagger", signs: [{ sibling: "chick", idea: "i1", text: "Uphill is faster." }, { sibling: "rabbit", idea: "i2", text: "Wind." }] } });
    expect(actorOf(show)).toBe("sibling");
    expect(summaryOf(show)).toBe('family: showSigns chick: "Uphill is faster."; rabbit: "Wind."');
    const enter = ev({ kind: "action-dispatched", source: "script", action: { type: "familyEnter", siblings: ["chick", "rabbit"] } });
    expect(actorOf(enter)).toBe("sibling");
    expect(summaryOf(enter)).toBe("family: familyEnter chick, rabbit");
    const react = ev({ kind: "action-dispatched", source: "script", action: { type: "siblingReact", sibling: "chick", emote: "cheer" } });
    expect(actorOf(react)).toBe("sibling");
    expect(summaryOf(react)).toBe("family: siblingReact chick");
    const pick = ev({ kind: "sign-pick", actor: "student", sibling: "rabbit", slot: 2, idea: "ST-W-001", text: "Wind pushes the fire.", shownSeq: 4, assistance: "unaided", supportSeq: null });
    expect(summaryOf(pick)).toBe('picked rabbit\'s sign: "Wind pushes the fire." (ST-W-001)');
    expect(actorOf(pick)).toBe("student");
    const sup = ev({ kind: "support", intent: "notice", target: "graph-tab", ladderRung: 2, presenter: "sibling", source: "rules" });
    expect(actorOf(sup)).toBe("sibling");
    expect(ACTOR_LABEL.sibling).toBe("a sibling");
    // The activity's own actions are unchanged.
    expect(actorOf(ev({ kind: "action-dispatched", source: "rules", action: { type: "setPrompt", presenter: "activity", text: "hi" } }))).toBe("activity");
  });

  it("every fixture entry gets a non-empty row, and every assistance state has a text label", () => {
    for (const name of ALL) for (const e of fixture(name)) expect(recordRow(e, 0).what.length, `${name} #${e.seq}`).toBeGreaterThan(2);
    for (const s of Object.values(ASSISTANCE_STYLE)) expect(s.label.length).toBeGreaterThan(3);
  });
});

describe("runs", () => {
  it("confounded: the run is confounded, with both zones' setups and acres", () => {
    const d = derive(fixture("confounded"));
    const r = runRow(d.facts.runs.at(-1)!);
    expect(r.testKind).toBe("confounded");
    expect(r.test).toMatch(/^confounded: drought varied with /);
    expect(r.zones).toHaveLength(2);
    expect(r.burned).toHaveLength(2);
    expect(r.burned[0]).toMatch(/^zone 1: [\d,]+ ac$/);
  });
  it("fair-test-drought has a fair run with the graph seen after it", () => {
    const d = derive(fixture("fair-test-drought"));
    const fair = d.facts.runs.map(runRow).find((r) => r.testKind === "fair")!;
    expect(fair.test).toBe("fair test of drought");
    expect(fair.graphAfter).toMatch(/^seen, first by (hazbot|student) \(#\d+\)$/);
  });
  it("ran-defaults: the run is at the starting state", () => {
    const r = runRow(derive(fixture("ran-defaults")).facts.runs[0]!);
    expect(r.testKind).toBe("starting-state");
    expect(r.differBetweenZones).toBe("nothing");
    expect(r.differFromPrevious).toBe("first run");
  });
});

describe("episodes from the record", () => {
  it("groups a climb 1 → 4 into one episode ending taken", () => {
    const eps = episodesFromRecord(fixture("fair-test-drought"));
    expect(eps).toHaveLength(1);
    expect(eps[0]).toMatchObject({ intent: "notice", target: "graph-tab", rungs: [1, 2, 3, 4], supportSeqs: [15, 17, 19, 21], outcome: "taken", holdBack: false });
  });
  it("a new support after a taken uptake is a new episode; a holdBack stands alone; an unanswered support is open", () => {
    const es: EvidenceEntry[] = [
      ev({ seq: 1, kind: "support", intent: "notice", target: "graph-tab", ladderRung: 1, source: "rules", decisionKey: "4:1" }),
      ev({ seq: 2, kind: "uptake", supportSeq: 1, outcome: "taken" }),
      ev({ seq: 3, kind: "support", intent: "notice", target: "graph-tab", ladderRung: 2, source: "rules", decisionKey: "4:1" }),
      ev({ seq: 4, kind: "support", intent: "holdBack", target: "thinking-box", ladderRung: 0, source: "rules" }),
    ];
    const eps = episodesFromRecord(es);
    expect(eps.map((e) => [e.rungs, e.outcome, e.holdBack])).toEqual([
      [[1], "taken", false],
      [[2], null, false],
      [[0], null, true],
    ]);
    expect(evaluationPoints(es).map((p) => p.seq)).toEqual([1, 3, 4]);
  });
  it("budget from the record counts episodes that showed something and questions on the last page visit", () => {
    const es = fixture("fair-test-drought");
    const b = budgetFromRecord(es, derive(es).facts);
    expect(b).toMatchObject({ page: "a2p3", episodesShown: 1, questionsAsked: 0, max: 6 });
  });
});

describe("policy evaluation points", () => {
  it("the evaluation before the engine's first support shows its row fired", () => {
    const es = fixture("fair-test-drought");
    const points = evaluationPoints(es);
    expect(points.map((p) => p.seq)).toEqual([15]);
    const ex = explainBefore(es, 15)!;
    const row4 = ex.explanation.rows[3]!;
    expect(row4.status).toBe("fired");
    expect(row4.decisions[0]).toMatchObject({ intent: "notice", target: "graph-tab" });
    expect(ex.firedFrom).toBe("record");
  });
  it("defaults to 'now' when a trigger came after the latest action; to the action otherwise", () => {
    const es = fixture("fair-test-drought");
    expect(defaultEvaluation(es)).toBe("now");
    expect(defaultEvaluation(es.slice(0, 15))).toBe(15);
    expect(defaultEvaluation(fixture("confounded"))).toBe("now");
  });
  it("explainAt uses the live fired set when given", () => {
    const es = fixture("confounded");
    const live = explainAt(es, es.at(-1)!.at, ["3:" + derive(es).facts.runs.at(-1)!.endedSeq]);
    expect(live.firedFrom).toBe("live");
    expect(live.explanation.rows[2]!.status).toBe("would-fire");
    expect(explainAt(es, es.at(-1)!.at, null).explanation.rows[2]!.status).toBe("fired");
  });
});

describe("loading a file", () => {
  it("round-trips an exported record", () => {
    for (const name of ALL) {
      const es = fixture(name);
      const r = parseFile(exportJsonl(es));
      expect(r.ok && r.entries.length).toBe(es.length);
    }
  });
  it("names the first bad line", () => {
    expect(parseFile('{"seq":1,"at":1,"kind":"session"}\nnot json\n')).toEqual({ ok: false, error: "line 2 is not JSON" });
    expect(parseFile('{"a":1}\n')).toEqual({ ok: false, error: "line 1 is not a record entry (needs seq, at and kind)" });
    expect(parseFile("\n\n")).toEqual({ ok: false, error: "the file has no entries" });
  });
});

// Plan 004, unit S4 (K5, K9): runs without the engine, and the engine forked
// by whether the adapter has one.
describe("the inspector with and without an engine on the adapter", () => {
  const twoRuns = parseJsonl(readFileSync(new URL("../../../../../fixtures/wildfire-model/evidence-two-runs.jsonl", import.meta.url), "utf8"));
  const loaded = (es: readonly EvidenceEntry[]): EvidenceEntry[] => {
    const r = parseFile(exportJsonl(es));
    if (!r.ok) throw new Error(r.error);
    return r.entries;
  };
  const engineTabs = ["learner", "policy", "ladder"] as const;

  it("an engine-less adapter derives no facts or state, for a live record and for a loaded file", () => {
    expect(deriveFor(twoRuns, floodAdapter)).toBeNull();
    expect(deriveFor(loaded(twoRuns), floodAdapter)).toBeNull();
    expect(deriveFor(twoRuns, null)).toBeNull();
    expect(deriveFor(twoRuns, wildfireAdapter)).toEqual(derive(twoRuns));
  });

  it("an engine-less adapter offers no Learner, Policy or Ladder tab, live or loaded", () => {
    for (const t of engineTabs) {
      for (const live of [true, false]) for (const liveEngine of [true, false]) expect(tabAvailable(t, floodAdapter, live, liveEngine), `${t} ${live} ${liveEngine}`).toBe(false);
    }
    expect(tabAvailable("record", floodAdapter, true, false)).toBe(true);
    expect(tabAvailable("runs", floodAdapter, false, false)).toBe(true);
  });

  it("wildfire keeps the rule it had: engine tabs live only with engine=causal, always for a loaded file", () => {
    for (const t of engineTabs) {
      expect(tabAvailable(t, wildfireAdapter, true, true)).toBe(true);
      expect(tabAvailable(t, wildfireAdapter, true, false)).toBe(false);
      expect(tabAvailable(t, wildfireAdapter, false, false)).toBe(true);
    }
    expect(hasEngine(wildfireAdapter)).toBe(true);
    expect(hasEngine(floodAdapter)).toBe(false);
  });

  it("no lifecycle: zero runs and the no-lifecycle empty state", () => {
    // Amendment 87: flood has a run lifecycle since S5; a stand-in without one.
    const { runLifecycle: _l, runData: _d, ...rest } = floodAdapter;
    const noLifecycle: typeof floodAdapter = rest;
    const v = genericRuns(twoRuns, noLifecycle);
    expect(v).toEqual({ lifecycle: false, runs: [], inProgress: null, abandoned: [] });
  });

  it("with a lifecycle and run data: the core fields and the formatter's lines", () => {
    const v = genericRuns(twoRuns, wildfireAdapter);
    expect(v.lifecycle).toBe(true);
    expect(v.runs.map((r) => r.core.run)).toEqual([1, 2]);
    expect(v.runs.flatMap((r) => r.core.supports.map((s) => s.seq))).toEqual([6, 7, 21]);
    expect(v.runs[0]!.lines.length).toBeGreaterThan(0);
    expect(genericRuns(twoRuns.slice(0, 1), wildfireAdapter).runs).toEqual([]);
  });

  it("the generic Runs view for zero runs shows the empty-state line", () => {
    // Amendment 87: flood has a run lifecycle since S5; a stand-in without one.
    const { runLifecycle: _l, runData: _d, ...rest } = floodAdapter;
    const noLifecycle: typeof floodAdapter = rest;
    // jsdom ships no types; only its window is used here.
    const { JSDOM } = createRequire(import.meta.url)("jsdom") as { JSDOM: new (html: string) => { window: Window & typeof globalThis } };
    const { window } = new JSDOM("<!doctype html><body></body>");
    const g = globalThis as { document?: Document };
    const before = g.document;
    g.document = window.document;
    try {
      const ctx = { entries: [], derived: () => { throw new Error("no derive"); }, now: 0, live: true, engine: null, seqLink: (s: number) => window.document.createElement("span").appendChild(window.document.createTextNode(`#${s}`)).parentElement!, waitSince: () => null };
      const panel = window.document.createElement("div");
      renderGenericRuns(panel, ctx, genericRuns([], noLifecycle));
      expect(panel.querySelector('[data-testid="inspector-runs-empty"]')?.textContent).toBe(RUNS_EMPTY_NO_LIFECYCLE);
      expect(panel.querySelectorAll('[data-testid="inspector-run"]')).toHaveLength(0);
      renderGenericRuns(panel, ctx, genericRuns(twoRuns.slice(0, 1), wildfireAdapter));
      expect(panel.querySelector('[data-testid="inspector-runs-empty"]')?.textContent).toBe(RUNS_EMPTY_NONE_YET);
      renderGenericRuns(panel, ctx, genericRuns(twoRuns, wildfireAdapter));
      expect(panel.querySelector('[data-testid="inspector-runs-empty"]')).toBeNull();
      expect(panel.querySelectorAll('[data-testid="inspector-run"]')).toHaveLength(2);
    } finally {
      g.document = before;
    }
  });
});

// ---- The Ideas tab (plan 007, unit T7) ----------------------------------------
describe("ideasView", () => {
  const stFile = parseJsonl(readFileSync(new URL("../../../../../fixtures/wildfire-model/evidence-statement.jsonl", import.meta.url), "utf8"));
  const row: StatementRow = { id: "ST-TEST-1", words: "Test wording, never shown to a student.", nodeId: "TEST-NODE-A", nodeKind: "misconception", pages: ["a2p5"], responses: ["agree", "disagree", "wonder"] };
  const other: StatementRow = { id: "ST-TEST-2", words: "Other.", nodeId: "TEST-NODE-B", nodeKind: "knowledge", pages: ["a2p5"], responses: ["agree"] };
  const posing = {
    seq: 3,
    statementId: "ST-TEST-1",
    presenter: "activity",
    words: "Test wording, never shown to a student.",
    supportSeq: null,
    answers: [
      { seq: 4, response: "wonder", runs: [], predicted: true, assistance: "prompted-content" },
      { seq: 11, response: "agree", runs: [1], predicted: false, assistance: "prompted-content" },
      { seq: 12, response: "disagree", runs: [1], predicted: false, assistance: "prompted-content" },
    ],
  };

  it("with a one-row table: the node with its three items by seq, an untouched node not observed, the posing with its answers", () => {
    expect(ideasView(stFile, [row, other])).toStrictEqual({
      nodes: [
        {
          nodeId: "TEST-NODE-A",
          nodeKind: "misconception",
          items: [
            { seq: 4, page: "a2p5", kind: "response", polarity: "prediction", statementId: "ST-TEST-1", assistance: "prompted-content" },
            { seq: 11, page: "a2p5", kind: "response", polarity: "supports", statementId: "ST-TEST-1", assistance: "prompted-content" },
            { seq: 12, page: "a2p5", kind: "response", polarity: "refutes", statementId: "ST-TEST-1", assistance: "prompted-content" },
          ],
        },
        { nodeId: "TEST-NODE-B", nodeKind: "knowledge", items: [] },
      ],
      nodesNote: null,
      posings: [posing],
    });
  });

  it("with no table: the posed-and-answered list is the same, no nodes, one explanatory line", () => {
    expect(ideasView(stFile, [])).toStrictEqual({ nodes: [], nodesNote: IDEAS_NO_TABLE, posings: [posing] });
  });

  it("with a table that does not know the file's statement: the list stays, the nodes are the table's, one line names the statement", () => {
    const v = ideasView(stFile, [other]);
    expect(v.posings).toStrictEqual([posing]);
    expect(v.nodes).toStrictEqual([{ nodeId: "TEST-NODE-B", nodeKind: "knowledge", items: [] }]);
    expect(v.nodesNote).toBe("Only nodes this page's statement table knows are listed; this statement is not in it, so no answer to it is filed under a node: ST-TEST-1.");
  });

  it("a posing with no answer lists no answers and adds no item; an empty record is empty", () => {
    const posedOnly = stFile.filter((e) => e.seq <= 3);
    const v = ideasView(posedOnly, [row]);
    expect(v.posings).toStrictEqual([{ ...posing, answers: [] }]);
    expect(v.nodes).toStrictEqual([{ nodeId: "TEST-NODE-A", nodeKind: "misconception", items: [] }]);
    expect(ideasView([], [row])).toStrictEqual({ nodes: [{ nodeId: "TEST-NODE-A", nodeKind: "misconception", items: [] }], nodesNote: null, posings: [] });
  });

  it("a shown-by item is shown with polarity neither and no statement id", () => {
    // The confounded fixture: zones differing on two or more settings (MC-X-confounded-comparison, from the generated node table).
    const run = fixture("confounded");
    const wildfire = ideasView(run, WILDFIRE_STATEMENTS);
    const shown = wildfire.nodes.flatMap((n) => n.items.filter((i) => i.kind === "shown-by"));
    expect(shown.length).toBeGreaterThan(0);
    for (const i of shown) expect(i).toMatchObject({ kind: "shown-by", polarity: "neither", statementId: null });
  });

  it("a misconception node with a supports item is shown as exactly that, and nothing carries a number but seq", () => {
    const v = ideasView(stFile, [row]);
    expect(v.nodes[0]!.items.find((i) => i.polarity === "supports")).toMatchObject({ polarity: "supports", kind: "response" });
    expect(JSON.stringify(v)).not.toMatch(/holds|score|correct|wrong|level/i);
  });
});

// Plan 005, unit V1 (K14; assessment A4): the three new kinds as rows, and a
// file whose content lines follow its entries.
describe("saved runs in the inspector (plan 005, V1)", () => {
  const base = { at: 5, rung: "a2p3", assistance: "unaided", supportSeq: null } as const;
  const saved = { ...base, seq: 10, kind: "saved", item: "moment:s1:3:4", itemKind: "moment", sessionId: "s1", startedSeq: 3, pausedSeq: 4, page: "a2p3", pieces: ["picture"], reproducible: false, reason: "saved before replay existed" } as EvidenceEntry;
  const unsaved = { ...base, seq: 11, kind: "unsaved", item: "moment:s1:3:4" } as EvidenceEntry;
  const attachment = { ...base, seq: 12, kind: "attachment", op: "attach", item: "moment:s1:3:4", stance: "against", thinkingSeq: 9 } as EvidenceEntry;

  it("shows each as the student's, unaided, with no source, in one line", () => {
    for (const e of [saved, unsaved, attachment]) {
      expect(actorOf(e)).toBe("student");
      expect(sourceOf(e)).toBeNull();
      expect(assistanceOf(e)).toBe("unaided");
    }
    expect(summaryOf(saved)).toBe("saved the moment started at #3, paused at #4 (page a2p3)");
    expect(summaryOf(unsaved)).toBe("removed moment:s1:3:4 from the saved items");
    expect(summaryOf(attachment)).toBe("attach moment:s1:3:4 as against (idea #9)");
  });

  it("loads a file with content lines after its entries, and holds them apart", () => {
    const es = parseJsonl(readFileSync(new URL("../../../../../fixtures/wildfire-model/evidence-two-runs.jsonl", import.meta.url), "utf8"));
    const text = exportJsonl(es) + '{"content":"run:s1:3","piece":"picture","value":"data:image/jpeg;base64,AA"}\n';
    const r = parseFile(text);
    expect(r.ok && r.entries).toEqual(es);
    expect(r.ok && r.content).toEqual([{ content: "run:s1:3", piece: "picture", value: "data:image/jpeg;base64,AA" }]);
    // A file before this plan: no content.
    const old = parseFile(exportJsonl(es));
    expect(old.ok && old.content).toEqual([]);
    // Content alone is not a record.
    expect(parseFile('{"content":"run:s1:3","piece":"picture","value":1}\n')).toEqual({ ok: false, error: "the file has no entries" });
  });
});

// Plan 005, unit V4: the saved items and, per wording of the idea, its
// attachments, from the saved facts; shown at the foot of the Runs view.
describe("saved items and attachments in the inspector (plan 005, V4)", () => {
  const savedFile = parseJsonl(readFileSync(new URL("../../../../../fixtures/wildfire-model/engine/saved-and-attached.jsonl", import.meta.url), "utf8"));
  const twoRunsOld = parseJsonl(readFileSync(new URL("../../../../../fixtures/wildfire-model/evidence-two-runs.jsonl", import.meta.url), "utf8"));
  const RUN1 = "run:fixture-saved-and-attached:12";
  const MOMENT = "moment:fixture-saved-and-attached:22:23";
  const RUN3 = "run:fixture-saved-and-attached:41";

  // jsdom ships no types; only its window is used here.
  function withDom<T>(f: (window: Window & typeof globalThis) => T): T {
    const { JSDOM } = createRequire(import.meta.url)("jsdom") as { JSDOM: new (html: string) => { window: Window & typeof globalThis } };
    const { window } = new JSDOM("<!doctype html><body></body>");
    const g = globalThis as { document?: Document };
    const before = g.document;
    g.document = window.document;
    try {
      return f(window);
    } finally {
      g.document = before;
    }
  }
  const runsPanel = (entries: readonly EvidenceEntry[]) =>
    withDom((window) => {
      const ctx = { entries, derived: () => derive(entries), now: entries.at(-1)!.at, live: false, engine: null, seqLink: (s: number) => window.document.createElement("span").appendChild(window.document.createTextNode(`#${s}`)).parentElement!, waitSince: () => null };
      const panel = window.document.createElement("div");
      renderRuns(panel, ctx);
      const q = (id: string) => [...panel.querySelectorAll(`[data-testid="${id}"]`)];
      return {
        text: panel.textContent ?? "",
        items: q("inspector-saved-item").map((r) => [r.getAttribute("data-item"), r.getAttribute("data-on-shelf"), [...r.querySelectorAll("td")].map((td) => td.textContent)]),
        wordings: q("inspector-saved-wording").map((w) => [
          w.getAttribute("data-seq"),
          w.getAttribute("data-current"),
          [...w.querySelectorAll('[data-testid="inspector-saved-attachment"]')].map((a) => [a.getAttribute("data-item"), a.getAttribute("data-stance"), a.getAttribute("data-bears")]),
        ]),
        none: q("inspector-saved-none").map((p) => p.textContent),
        current: q("inspector-saved-current").map((p) => p.textContent),
        runCards: q("inspector-run").length,
      };
    });

  it("lists the saved items (id, page, shelf, reproducible or the reason) and, per wording, its attachments with stance", () => {
    const v = savedView(savedFile);
    expect(v.items).toStrictEqual([
      { item: RUN1, kind: "run", page: "a2p3", savedSeq: 14, onShelf: false, reproducible: "not reproducible: saved before replay existed", attached: true },
      { item: MOMENT, kind: "moment", page: "a2p3", savedSeq: 24, onShelf: true, reproducible: "not reproducible: saved before replay existed", attached: true },
      { item: RUN3, kind: "run", page: "a2p3", savedSeq: 43, onShelf: true, reproducible: "not reproducible: saved before replay existed", attached: false },
    ]);
    expect(v.neverAttached).toEqual([RUN3]);
    expect(v.wordings.map((w) => [w.seq, w.version, w.frame, w.current, w.attachments.map((a) => [a.item, a.stance, a.bears])])).toStrictEqual([
      [27, 1, "drought → spread will increase", false, [[RUN1, "supports", true], [MOMENT, "against", false]]],
      [44, 2, "drought → burned-area will increase", false, [[RUN1, "supports", true]]],
      [48, 3, "free text (no frame)", true, [[MOMENT, "against", null]]],
    ]);
    const [v1, , v3] = v.wordings;
    expect(v1!.attachments[0]).toStrictEqual({
      item: RUN1,
      kind: "run",
      stance: "supports",
      seq: 28,
      page: "a2p3",
      fromAnotherPage: false,
      onShelf: false,
      run: "run 1 on a2p3 (#12–#13)",
      bears: true,
      bearing: "bears on drought: observed increase",
    });
    expect(v1!.attachments[1]!.bearing).toBe("does not bear on drought: its zones do not differ in it");
    expect(v3!.attachments[0]!.bearing).toBe("no bearing: the idea has no frame, so it names no variable");
    expect(v.current).toBe("The current idea (#48, wording of #48): an item attached as supporting it: no; an item attached as against it: yes.");
  });

  it("marks an item from another page", () => {
    const moved = savedFile.map((e) => (e.kind === "thinking" && e.seq === 27 ? { ...e, rung: "a2p4" } : e));
    const [a] = savedView(moved).wordings[0]!.attachments;
    expect([a!.page, a!.fromAnotherPage]).toEqual(["a2p3 (another page)", true]);
  });

  it("the Runs view shows the rows: three items, three wordings, the current idea's line", () => {
    const p = runsPanel(savedFile);
    expect(p.items.map(([id, shelf]) => [id, shelf])).toEqual([
      [RUN1, "false"],
      [MOMENT, "true"],
      [RUN3, "true"],
    ]);
    expect(p.items[2]![2]).toEqual([RUN3, "run", "a2p3", "#43", "on the shelf", "not reproducible: saved before replay existed", "never attached"]);
    expect(p.wordings).toEqual([
      ["27", "false", [[RUN1, "supports", "true"], [MOMENT, "against", "false"]]],
      ["44", "false", [[RUN1, "supports", "true"]]],
      ["48", "true", [[MOMENT, "against", "absent"]]],
    ]);
    expect(p.current).toHaveLength(1);
    expect(p.none).toEqual([]);
    // The page's own runs are still there (three completed on A2P3).
    expect(p.runCards).toBe(3);
  });

  it("an old export loads unchanged and shows no saved item; nothing is counted as quality", () => {
    const r = parseFile(exportJsonl(twoRunsOld));
    expect(r.ok && r.entries).toEqual(twoRunsOld);
    expect(savedView(twoRunsOld)).toStrictEqual({ items: [], wordings: [], current: null, neverAttached: [] });
    for (const name of ALL) {
      const v = savedView(fixture(name));
      expect([v.items, v.wordings, v.neverAttached], name).toEqual([[], [], []]);
    }
    const p = runsPanel(fixture("fair-test-drought"));
    expect(p.none).toEqual([SAVED_NONE]);
    expect(p.items).toEqual([]);
    expect(p.wordings).toEqual([]);
    expect(JSON.stringify(savedView(savedFile))).not.toMatch(/score|correct|wrong|level|quality/i);
  });
});

// Plan 024, unit CM2 (round 4, CM-Q3): a sibling's "Change my mind" turn with its responder's own words shows them,
// clipped as a student's are; a turn without them shows the move alone, as CM1 built.
describe("plan 024 CM2: the cmm-turn summary", () => {
  it("the move, then the own words when there are any", () => {
    const base = { seq: 9, at: 0, rung: "a2p1", kind: "cmm-turn", posedSeq: 4, statementId: "ST-F-009", who: "chick", move: "not-yet", text: null, cited: [] } as const;
    expect(summaryOf(base as unknown as EvidenceEntry)).toBe("change my mind ST-F-009 (#4) chick: not-yet");
    expect(summaryOf({ ...base, said: "I am not sure yet." } as unknown as EvidenceEntry)).toBe('change my mind ST-F-009 (#4) chick: not-yet (own words): "I am not sure yet."');
    expect(summaryOf({ ...base, said: "w".repeat(80) } as unknown as EvidenceEntry)).toBe(`change my mind ST-F-009 (#4) chick: not-yet (own words): "${"w".repeat(49)}…"`);
  });
});
