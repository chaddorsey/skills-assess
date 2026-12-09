// @vitest-environment jsdom
// Plan 010, unit C13: plan 007's statement card on flood pages, behind
// `statements=1`. Against a real record (memory store, flood's run lifecycle)
// and a real DOM, as statement.test.ts does for wildfire.
import { FLOOD_STATEMENTS, WILDFIRE_STATEMENTS, type EvidenceEntry, type StreamEvent } from "@hazbot/contracts";
import { beforeEach, describe, expect, it } from "vitest";
import { createRecord, type EvidenceRecord } from "../evidence/record";
import { statementLinkProblem, statementProblem } from "../evidence/statement";
import { createMemoryStore } from "../evidence/store";
import { ideaState } from "../engine/state/ideas";
import { floodRunLifecycle } from "../sims/flooding-model/run-lifecycle";
import { createSurface } from "../surface";
import {
  FLOOD_STATEMENTS_PARAM,
  floodIdeas,
  floodPoseProblem,
  floodRunChoices,
  floodRunOpen,
  floodStatementsOn,
  mountFloodStatement,
} from "./flood-statement";
import { citedDraft, posingDraft, wonderDraft } from "./statement";
import { STATEMENT_CARD_WORDS as W } from "./statement-words";

const PAGE = "a2p1";
// ST-F-005: an a2p1 statement (misconception); ST-F-001: an a1p7 one.
const ST = "ST-F-005";
const OTHER_PAGE_ST = "ST-F-001";
const row = (id: string) => FLOOD_STATEMENTS.find((s) => s.id === id)!;

const ev = (name: string, data: unknown = null): StreamEvent => ({ name, data, at: 0 });
const started = (rain = "medium"): StreamEvent =>
  ev("SimulationStarted", { rainIntensity: rain, stormDuration: 3, startingWaterLevel: "medium", simulationLength: 14, presetName: "past", activeTimePeriod: "past", levees: [] });
const ended = ev("SimulationEnded", { reason: "ByItself", outcome: { timeInDays: 14, floodAreaAcres: 0, baselineGaugeReadings: [], finalGaugeReadings: [] } });
const restart = ev("SimulationRestarted");

let t = 1_000;
const newRecord = (page = PAGE): EvidenceRecord => {
  const r = createRecord({ store: createMemoryStore([], "flooding-model"), now: () => ++t, sessionId: "c13-test", runLifecycle: floodRunLifecycle });
  r.setRung(page);
  return r;
};
const stream = (r: EvidenceRecord, ...events: StreamEvent[]): void => {
  for (const e of events) r.appendStreamEvent(e);
};

describe("the switch", () => {
  it("is on only for statements=1", () => {
    expect(FLOOD_STATEMENTS_PARAM).toBe("statements");
    expect(floodStatementsOn("")).toBe(false);
    expect(floodStatementsOn("?sim=flooding-model&page=a2p1")).toBe(false);
    expect(floodStatementsOn("?statements=0")).toBe(false);
    expect(floodStatementsOn("?statements=true")).toBe(false);
    expect(floodStatementsOn("?sim=flooding-model&statements=1")).toBe(true);
  });
});

describe("flood's completed runs, from the existing lifecycle", () => {
  it("a run to its natural end is offered, numbered as the record numbers runs, described by its set-up", () => {
    const r = newRecord();
    expect(floodRunChoices(r.entries())).toEqual([]);
    stream(r, started("heavy"), ended);
    expect(floodRunChoices(r.entries())).toEqual([
      // Plan 020, unit PA4 (named edit): `number`, the started number its label shows.
      { run: 1, label: "Run 1", description: "rain heavy, storm 3 days, starting water level medium, time period past, levees at start 0", number: 1 },
    ]);
    stream(r, restart, started(), ended);
    expect(floodRunChoices(r.entries()).map((c) => c.run)).toEqual([1, 2]);
  });

  it("an open run, a run restarted before its end, and a Start after a natural end are not offered", () => {
    const r = newRecord();
    stream(r, started());
    expect(floodRunOpen(r.entries())).toBe(true);
    expect(floodRunChoices(r.entries())).toEqual([]);
    stream(r, ev("SimulationEnded", { reason: "SimulationRestarted" }), restart);
    expect(floodRunOpen(r.entries())).toBe(false);
    expect(floodRunChoices(r.entries())).toEqual([]);
    stream(r, started(), ended, started());
    expect(floodRunOpen(r.entries())).toBe(false);
    expect(floodRunChoices(r.entries()).map((c) => c.run)).toEqual([1]);
  });
});

describe("the page's posing rules", () => {
  const rules = { beforeFirstRun: false };
  it("an id that is no approved flood statement (unknown, or wildfire's) is refused", () => {
    const r = newRecord();
    stream(r, started(), ended);
    expect(floodPoseProblem(r.entries(), "ST-F-999", PAGE, rules)).toBe("ST-F-999 is not an approved flood statement");
    expect(floodPoseProblem(r.entries(), WILDFIRE_STATEMENTS[0]!.id, PAGE, rules)).toMatch(/is not an approved flood statement$/);
    expect(floodPoseProblem(r.entries(), 7, PAGE, rules)).toBe("7 is not an approved flood statement");
  });

  it("a flood statement of another page is refused", () => {
    const r = newRecord();
    stream(r, started(), ended);
    expect(row(OTHER_PAGE_ST).pages).not.toContain(PAGE);
    expect(floodPoseProblem(r.entries(), OTHER_PAGE_ST, PAGE, rules)).toBe(`${OTHER_PAGE_ST} is not a statement of this page (${PAGE})`);
  });

  it("nothing is posed while a run is open", () => {
    const r = newRecord();
    stream(r, started(), ended, restart, started());
    expect(floodPoseProblem(r.entries(), ST, PAGE, rules)).toBe("a run is in progress");
    expect(floodPoseProblem(r.entries(), ST, PAGE, { beforeFirstRun: true })).toBe("a run is in progress");
  });

  it("amendment 11: nothing before the session's first completed run, unless amendment 19's switch is on", () => {
    const r = newRecord();
    expect(floodPoseProblem(r.entries(), ST, PAGE, rules)).toBe("no run has been completed yet (plan 007 amendment 11)");
    expect(floodPoseProblem(r.entries(), ST, PAGE, { beforeFirstRun: true })).toBeNull();
    stream(r, started(), ended);
    expect(floodPoseProblem(r.entries(), ST, PAGE, rules)).toBeNull();
  });
});

describe("the record: the same statement entries, flood ids accepted", () => {
  it("a flood posing, a cited answer (one and two runs) and a wonder pass the statement check and its link check", () => {
    const r = newRecord();
    stream(r, started(), ended, restart, started("heavy"), ended);
    const posing = r.append(posingDraft(row(ST))) as Extract<EvidenceEntry, { kind: "statement"; response: null }>;
    expect(statementProblem(posing)).toBeNull();
    for (const draft of [citedDraft(posing, "disagree", 2), citedDraft(posing, "agree", [1, 2]), wonderDraft(posing, "If I ...")]) {
      expect(statementProblem(draft)).toBeNull();
      expect(statementLinkProblem(draft, r.entries())).toBeNull();
      r.append(draft);
    }
    expect(r.entries().filter((e) => e.kind === "statement").map((e) => (e as { response: string | null }).response)).toEqual([null, "disagree", "agree", "wonder"]);
  });
});

describe("the idea state for flood (plan 007's `ideas`, with the flood table)", () => {
  it("an answer gives an item under its node; a posing alone gives none; another page's answers are not this page's", () => {
    const r = newRecord();
    stream(r, started(), ended);
    const posing = r.append(posingDraft(row(ST))) as Extract<EvidenceEntry, { kind: "statement"; response: null }>;
    let ideas = floodIdeas(r.entries(), PAGE);
    expect(Object.keys(ideas)).toEqual([...new Set(FLOOD_STATEMENTS.map((s) => s.nodeId))]);
    expect(ideas[row(ST).nodeId]).toEqual({ status: "not-observed" });
    const answer = r.append(citedDraft(posing, "disagree", 1));
    ideas = floodIdeas(r.entries(), PAGE);
    expect(ideas[row(ST).nodeId]).toEqual({
      status: "observed",
      items: [{ seq: answer.seq, page: PAGE, assistance: "prompted-content", kind: "response", polarity: "refutes", statementId: ST }],
    });
    expect(floodIdeas(r.entries(), "a1p7")[row(ST).nodeId]).toEqual({ status: "not-observed" });
  });

  it("amendment 13: no table, no ideas; wildfire's table reads no flood answer", () => {
    const r = newRecord();
    stream(r, started(), ended);
    const posing = r.append(posingDraft(row(ST))) as Extract<EvidenceEntry, { kind: "statement"; response: null }>;
    r.append(citedDraft(posing, "agree", 1));
    const wf = ideaState(r.entries(), WILDFIRE_STATEMENTS);
    expect(Object.values(wf).every((s) => s.status === "not-observed")).toBe(true);
  });
});

describe("mountFloodStatement", () => {
  let app: HTMLElement;
  beforeEach(() => {
    document.body.replaceChildren();
    app = document.createElement("div");
    document.body.append(app);
  });
  const ctxFor = (key: string) => ({ sim: { key } as never, surface: createSurface(app), debug: {} as Record<string, unknown> as never });

  it("switch off: nothing is created (no element, no debug entry, no column change)", () => {
    const ctx = ctxFor("flooding-model");
    const r = newRecord();
    const before = app.outerHTML;
    expect(mountFloodStatement(ctx, r, PAGE, "?sim=flooding-model&page=a2p1")).toBeNull();
    expect(app.outerHTML).toBe(before);
    expect(ctx.surface.root.dataset.statements).toBeUndefined();
    expect(Object.keys(ctx.debug)).toEqual([]);
    expect(r.entries().map((e) => e.kind)).toEqual(["session", "rung"]);
  });

  it("switch on another simulation: refused with a stated reason, nothing created", () => {
    const ctx = ctxFor("wildfire-model");
    expect(mountFloodStatement(ctx, newRecord(), "a2p5", "?statements=1")).toBeNull();
    expect((ctx.debug as Record<string, unknown>).statementsRefused).toMatch(/^statements=1 is refused/);
    expect((ctx.debug as Record<string, unknown>).statement).toBeUndefined();
    expect(ctx.surface.thinking.children).toHaveLength(0);
  });

  it("switch on: a posing waits for a completed run; then it shows T3's card with the table's words, in the thinking region, and an answer cites a flood run", () => {
    const ctx = ctxFor("flooding-model");
    const r = newRecord();
    const fs = mountFloodStatement(ctx, r, PAGE, "?sim=flooding-model&page=a2p1&statements=1")!;
    expect(ctx.surface.root.dataset.statements).toBe("flood");
    const debug = (ctx.debug as Record<string, any>).statement;
    expect(debug.pose(ST)).toBeNull();
    expect(debug.whyNot(ST)).toBe("no run has been completed yet (plan 007 amendment 11)");
    expect(r.entries().some((e) => e.kind === "statement")).toBe(false);
    expect(ctx.surface.thinking.children).toHaveLength(0);

    stream(r, started("heavy"), ended);
    expect(debug.pose(OTHER_PAGE_ST)).toBeNull();
    const posed = fs.pose(ST)!;
    expect(posed.statementId).toBe(ST);
    const card = ctx.surface.thinking.querySelector<HTMLElement>('[data-testid="statement-card"]')!;
    expect(card.parentElement).toBe(ctx.surface.thinking);
    expect(card.querySelector('[data-testid="statement-card-text"]')!.textContent).toBe(row(ST).words);
    expect(card.getAttribute("aria-label")).toBe(W.cardLabel);
    expect(debug.card()).toMatchObject({ statementId: ST, posedSeq: posed.posedSeq, noRun: false, runs: [1] });

    card.querySelector<HTMLButtonElement>('[data-testid="statement-disagree"]')!.click();
    const select = card.querySelector<HTMLSelectElement>('[data-testid="statement-run"]')!;
    expect([...select.options].map((o) => o.textContent)).toEqual([W.pickRunNone, "Run 1 — rain heavy, storm 3 days, starting water level medium, time period past, levees at start 0"]);
    select.value = "1";
    card.querySelector<HTMLButtonElement>('[data-testid="statement-use-run"]')!.click();
    const statements = r.entries().filter((e) => e.kind === "statement");
    expect(statements).toHaveLength(2);
    expect(statements[1]).toMatchObject({ statementId: ST, posedSeq: posed.posedSeq, response: "disagree", evidence: [{ kind: "run", run: 1 }], prediction: null, assistance: "prompted-content", supportSeq: null, rung: PAGE });
    expect(debug.ideas()[row(ST).nodeId].status).toBe("observed");
    // Nothing operates the simulation: the card dispatches no action.
    expect(r.entries().some((e) => e.kind === "action-dispatched")).toBe(false);

    // A second posing while a run is open is refused.
    stream(r, restart, started());
    expect(debug.whyNot("ST-F-006")).toBe("a run is in progress");
  });

  it("with opening=modal or opening=beside (amendment 19), a posing before any run is allowed and Wonder is the way in", () => {
    for (const form of ["modal", "beside"]) {
      document.body.replaceChildren((app = document.createElement("div")));
      const ctx = ctxFor("flooding-model");
      const r = newRecord();
      mountFloodStatement(ctx, r, PAGE, `?statements=1&opening=${form}`);
      const debug = (ctx.debug as Record<string, any>).statement;
      expect(debug.pose(ST)).not.toBeNull();
      expect(debug.card()).toMatchObject({ noRun: true, runs: [] });
    }
    document.body.replaceChildren((app = document.createElement("div")));
    const ctx = ctxFor("flooding-model");
    mountFloodStatement(ctx, newRecord(), PAGE, "?statements=1&opening=other");
    expect((ctx.debug as Record<string, any>).statement.pose(ST)).toBeNull();
  });
});
