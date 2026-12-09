// @vitest-environment jsdom
// Plan 020, unit PA4 (the owner's answer of 2026-12-08, "1) agree", on the PA0 path audit's browser finding 1; plan 018
// D2, approved): a card posed at a pause past the peak (D8) offers, in its picker, the run that raised it, labelled
// unfinished with the approved W15 rows, and cites it as `runPoint` (contracts engine.ts). SYNTHETIC records (unit F2's
// LiveRecord), the real flood card and the record's own append checks.
import { beforeEach, describe, expect, it } from "vitest";
import type { EvidenceEntry } from "@hazbot/contracts";
import { HEAVY_LONG, LiveRecord, curveSeries } from "../engine/external/flood-situations.testkit";
import { floodAdapter } from "../sims/flooding-model/adapter";
import { createSurface } from "../surface";
import { floodUnfinishedRun, mountFloodStatement } from "./flood-statement";
import { floodCurriculum } from "../curricula/geo-flood-678/index";

const LONG = curveSeries(HEAVY_LONG, 337);
const PAGE = "a2p1";
const ST = "ST-F-042";
const SEARCH = "?sim=flooding-model&page=a2p1&claims=1&statements=1&facts=1&tiers=1&situations=1";
const SETUP = "rain heavy, storm 3 days, starting water level medium, time period past, levees at start 0";

let app: HTMLElement;
beforeEach(() => {
  document.body.replaceChildren();
  app = document.createElement("div");
  document.body.append(app);
});
const ctxFor = () => ({ sim: floodAdapter as never, surface: createSurface(app), debug: {} as Record<string, unknown> as never });
const seqOf = (r: LiveRecord, name: string, nth = 0) => r.entries().filter((e) => e.kind === "student-event" && e.name === name)[nth]!.seq;
const options = () => [...app.querySelectorAll<HTMLOptionElement>("[data-testid=statement-run] option")].map((o) => [o.value, o.textContent]);
const click = (id: string) => app.querySelector<HTMLButtonElement>(`[data-testid=${id}]`)!.click();
const answers = (r: LiveRecord) => r.entries().filter((e): e is Extract<EvidenceEntry, { kind: "statement" }> => e.kind === "statement" && e.response !== null);

function posedAtPause(name: string) {
  const r = new LiveRecord(PAGE, name);
  r.tab("graph");
  r.start({ storm: 3 }).pause(101, LONG);
  const card = mountFloodStatement(ctxFor(), r.record, PAGE, SEARCH)!;
  const posed = card.pose(ST, null, { pausedPastPeak: true });
  if (posed === null) throw new Error(String(card.whyNot(ST, { pausedPastPeak: true })));
  return { r, card, posed };
}

describe("PA4: the picker offers the paused run that raised the card", () => {
  it("before: no completed run; now: the paused run, labelled W15-stopped, and no 'No run has finished yet'", () => {
    const { r, card } = posedAtPause("pa4-paused");
    const start = seqOf(r, "SimulationStarted");
    const view = card.card.shown()!;
    expect(view.noRun).toBe(false);
    expect(view.runs).toEqual([]);
    expect(view.points).toEqual([start]);
    expect(app.querySelector<HTMLElement>("[data-testid=statement-no-run]")!.hidden).toBe(true);
    expect(options()).toEqual([
      ["", expect.any(String)],
      [`point:${start}`, `Run 1, stopped at day 4.2 of 14: ${SETUP}`],
    ]);
  });

  it("citing it writes one answer with a runPoint (startedSeq, the pause's seq), accepted by the record", () => {
    const { r } = posedAtPause("pa4-cite");
    const start = seqOf(r, "SimulationStarted");
    const stop = seqOf(r, "SimulationStopped");
    click("statement-agree");
    const select = app.querySelector<HTMLSelectElement>("[data-testid=statement-run]")!;
    select.value = `point:${start}`;
    select.dispatchEvent(new Event("change"));
    click("statement-use-run");
    const a = answers(r);
    expect(a).toHaveLength(1);
    expect(a[0]!.response).toBe("agree");
    expect((a[0] as { evidence: unknown }).evidence).toEqual([{ kind: "runPoint", startedSeq: start, atSeq: stop }]);
  });

  it("cut by Restart after the posing: the same run, now W15-ended-early at the cut's day, cited at the cut's seq", () => {
    const { r } = posedAtPause("pa4-cut");
    const start = seqOf(r, "SimulationStarted");
    r.cut("restart", 130);
    const end = r.entries().find((e) => e.kind === "student-event" && e.name === "SimulationEnded")!.seq;
    expect(options()).toEqual([
      ["", expect.any(String)],
      [`point:${start}`, `Run 1, ended at day 5.4 of 14: ${SETUP}`],
    ]);
    click("statement-disagree");
    const select = app.querySelector<HTMLSelectElement>("[data-testid=statement-run]")!;
    select.value = `point:${start}`;
    click("statement-use-run");
    expect((answers(r)[0] as { evidence: unknown }).evidence).toEqual([{ kind: "runPoint", startedSeq: start, atSeq: end }]);
  });

  it("the paused run then completes: it is offered as Run 1 (a completed run, cited by number), and no unfinished entry", () => {
    const { r, card } = posedAtPause("pa4-complete");
    r.resume().end(LONG);
    const view = card.card.shown()!;
    expect(view.runs).toEqual([1]);
    expect(view.points).toBeUndefined();
    expect(options().map(([v]) => v)).toEqual(["", "1"]);
  });

  it("a card posed with no run open (after a completed run): exactly the completed runs, as before", () => {
    const r = new LiveRecord(PAGE, "pa4-none");
    r.tab("graph");
    r.start({ storm: 3 }).end(LONG);
    r.restart();
    const card = mountFloodStatement(ctxFor(), r.record, PAGE, SEARCH)!;
    expect(card.pose(ST)).not.toBeNull();
    expect(card.card.shown()!.points).toBeUndefined();
    expect(options().map(([v]) => v)).toEqual(["", "1"]);
  });
});

describe("PA4: the reader alone (floodUnfinishedRun)", () => {
  const read = floodUnfinishedRun(SEARCH, floodCurriculum);
  it("a run already completed before the posing, or a run running with no pause: null", () => {
    const r = new LiveRecord(PAGE, "pa4-reader");
    r.start({ storm: 3 });
    const running = r.entries().at(-1)!.seq + 1;
    expect(read(r.entries(), running)).toBeNull();
  });
  it("a load of the page after the posing cuts the run: ended early at the pause's day (a load carries none)", () => {
    const r = new LiveRecord(PAGE, "pa4-load");
    r.start({ storm: 3 }).pause(101, LONG);
    const posedSeq = r.entries().at(-1)!.seq + 1;
    r.record.append({ kind: "statement", statementId: ST, presenter: "activity", words: "x", response: null, supportSeq: null } as never);
    r.record.append({ kind: "session", sessionId: "pa4-load-2", sim: "flooding-model" } as never);
    const c = read(r.entries(), posedSeq)!;
    expect(c.label).toBe(`Run 1, ended at day 4.2 of 14: ${SETUP}`);
    expect(c.point!.atSeq).toBe(r.entries().at(-1)!.seq);
  });
});

describe("PA4: the record's checks on a runPoint", () => {
  it("refuses a runPoint on a completed run, a missing start, or an atSeq before the start", () => {
    const r = new LiveRecord(PAGE, "pa4-checks");
    r.tab("graph");
    r.start({ storm: 3 }).end(LONG);
    const start = seqOf(r, "SimulationStarted");
    const card = mountFloodStatement(ctxFor(), r.record, PAGE, SEARCH)!;
    const posed = card.pose(ST)!;
    const answer = (evidence: unknown) => ({ kind: "statement", statementId: ST, posedSeq: posed.posedSeq, response: "agree", evidence, prediction: null, assistance: "prompted-content", supportSeq: null }) as never;
    expect(() => r.record.append(answer([{ kind: "runPoint", startedSeq: start, atSeq: start + 1 }]))).toThrow(/completed run/);
    expect(() => r.record.append(answer([{ kind: "runPoint", startedSeq: 9999, atSeq: 9999 }]))).toThrow(/startedSeq 9999/);
    expect(() => r.record.append(answer([{ kind: "runPoint", startedSeq: start, atSeq: start - 1 }]))).toThrow(/before its startedSeq/);
    expect(() => r.record.append(answer([{ kind: "runPoint" }]))).toThrow(/without startedSeq and atSeq/);
  });
});

// The owner's answers of 2026-12-08 after PA4 (plan 020, last section): "2) agree - count and unfinished; 3) number
// every started".
describe("PA4 follow-up: every started run has its own number", () => {
  it("a cut run that raised a card, then a completed run: the picker reads Run 1 (ended early) and Run 2, never two Run 1s or two Run 2s", () => {
    const { r } = posedAtPause("pa4-numbers");
    r.cut("restart", 130);
    r.start({ storm: 3 }).end(LONG);
    expect(options()).toEqual([
      ["", expect.any(String)],
      // The completed run keeps its record number (1) as the cited value, and shows its started number (2).
      ["1", `Run 2 — ${SETUP}`],
      [`point:${seqOf(r, "SimulationStarted")}`, `Run 1, ended at day 5.4 of 14: ${SETUP}`],
    ]);
  });

  it("choosing a run shows its whole label, wrapped, under the closed select; nothing chosen, no line", () => {
    const { r } = posedAtPause("pa4-chosen");
    click("statement-agree");
    expect(app.querySelector("[data-testid=statement-run-chosen]")).toBeNull();
    const select = app.querySelector<HTMLSelectElement>("[data-testid=statement-run]")!;
    select.value = `point:${seqOf(r, "SimulationStarted")}`;
    select.dispatchEvent(new Event("change"));
    expect(app.querySelector("[data-testid=statement-run-chosen]")!.textContent).toBe(`Run 1, stopped at day 4.2 of 14: ${SETUP}`);
  });
});

describe("PA4 follow-up: reporting counts an unfinished run cited, and marks it", () => {
  it("an agree citing the paused run: cited-runs-for-a-statement with the facet runs: unfinished", async () => {
    const { r } = posedAtPause("pa4-report");
    click("statement-agree");
    const select = app.querySelector<HTMLSelectElement>("[data-testid=statement-run]")!;
    select.value = `point:${seqOf(r, "SimulationStarted")}`;
    click("statement-use-run");
    const { floodExtractor } = await import("../sims/flooding-model/reporting/extractor");
    const { readRecord } = await import("@hazbot/reporting");
    const items = floodExtractor.extract(readRecord(r.entries(), "pa4-report", { sim: "flooding-model", page: PAGE }, { "pa4-report": "learner-1" }));
    const cited = items.filter((i) => i.descriptor === "cited-runs-for-a-statement");
    expect(cited).toHaveLength(1);
    expect(cited[0]!.facets).toEqual({ runs: ["unfinished"] });
    expect(cited[0]!.seqs).toContain(seqOf(r, "SimulationStarted"));
    expect(cited[0]!.seqs).toContain(seqOf(r, "SimulationStopped"));
  });

  it("the claim tiers read it: attested (the paused run met ST-F-042's moment) and marked unfinished", async () => {
    const { r } = posedAtPause("pa4-tiers");
    click("statement-agree");
    const select = app.querySelector<HTMLSelectElement>("[data-testid=statement-run]")!;
    select.value = `point:${seqOf(r, "SimulationStarted")}`;
    click("statement-use-run");
    const { deriveClaimTiers } = await import("../claims/tiers");
    const t = deriveClaimTiers(r.entries()) as unknown as { claims: { id: string; attested: unknown[]; mismatches: unknown[] }[] };
    const row = t.claims.find((c) => c.id === ST)!;
    expect([...row.attested, ...row.mismatches]).toEqual([expect.objectContaining({ unfinished: true, citedStartedSeq: seqOf(r, "SimulationStarted"), citedAtSeq: seqOf(r, "SimulationStopped") })]);
  });
});
