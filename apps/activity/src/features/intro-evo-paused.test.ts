// @vitest-environment jsdom
// Plan 031, unit R (docs/completion/031-R.md; plan docs/plans/2026-12-14-031-feat-pinned-claims-and-tour-refinement-plan.md,
// "Iteration 7", "Unit R": "Check whether evo's intro presenter can lose a triad to a pointer move as flood's did").
//
// Flood's defect (fixed in 05a883a7; its test is in ./intro-sequence-walk.test.ts): flood allows a triad at a run PAUSED
// past its peak, which flood's run lifecycle counts as OPEN; the presenter took any student-event with a run open as a
// Start, so a pointer move over the simulation sent the unpicked family away.
//
// Evolution Readiness, wired exactly as features/engine.ts mountIntroPresenter wires it on the rows path
// (mountRowsSituations): runOpen = the simulation's facts member (engineFreeFacts: erFacts.runOpen = facts/runs.ts
// erRunOpen), pausedPastPeak = the curriculum's situations defaults' D8 (ER_SCAFFOLD_DEFAULTS = flood's: true),
// pausedNow = floodPausedPastPeak; and the intro poser as features/flood-statement.ts builds it for a non-flood
// curriculum (createIntroTriadPoser over the page's triad options: runOpen = facts.runOpen, pausedPastPeak =
// facts.pausedPastPeak ?? floodPausedPastPeak). Evo's facts member has no pausedPastPeak.
//
// What this shows: in Evolution Readiness a PAUSED run is CLOSED (erRunOpen is "running" only: facts/runs.ts, best guess
// EC7-2), so a triad shown at a pause has no open run under it, and no non-Start event (evo logs no pointer moves at all:
// contracts ER_EVENTS) takes it away; while a run is RUNNING the poser refuses to put a triad up (floodPausedPastPeak
// reads flood's events, so it is false on an evo record and lifts nothing). Only ModelStarted opens a run: the resume
// takes the family away, as the next Start should.
import { ER_PAGE_ORDER, EVO_PROPOSED_STATEMENTS, EVO_QUESTION_PAGES, EVO_SIGN_WORDINGS, INTRO_TRIADS, type ActionRequest } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { engineFreeFacts } from "../curricula/parts";
import { resolveSim } from "../curricula/index";
import { ER_SCAFFOLD_DEFAULTS } from "../curricula/evolution-readiness/situations";
import { introEligibleRows, introRowsOn } from "../evidence/intro-sequence";
import { createRecord, type EvidenceRecord } from "../evidence/record";
import { createMemoryStore } from "../evidence/store";
import { SIMS } from "../sims/index";
import { erRunOpen } from "../sims/evolution-readiness/facts/runs";
import { erRunLifecycle } from "../sims/evolution-readiness/run-lifecycle";
import { floodPausedPastPeak } from "../sims/flooding-model/paused-past-peak";
import { createIntroPresenter } from "./intro-sequence";
import { createIntroTriadPoser } from "./statement-family";

const PAGE = "a1p3";
const ROWS = introEligibleRows(INTRO_TRIADS.filter((r) => r.curriculum === "evolution-readiness-000"), { drafts: false });

function world() {
  let t = 1_000_000;
  const r: EvidenceRecord = createRecord({ store: createMemoryStore([], "evolution-readiness"), now: () => (t += 1000), sessionId: "r031", runLifecycle: erRunLifecycle });
  r.setRung(PAGE);
  const requests: ActionRequest[] = [];
  const dispatch = (request: ActionRequest) => {
    requests.push(request);
    const e = r.append({ kind: "action-dispatched", source: request.source, action: request.action } as never);
    const out = Promise.resolve({ ok: true as const, seq: e.seq });
    return { accepted: out, completed: out };
  };
  const facts = engineFreeFacts(resolveSim(SIMS["evolution-readiness"]!)).facts!;
  const poser = createIntroTriadPoser({
    record: r,
    dispatch,
    siblings: ["chick", "crocodile", "rabbit"],
    table: EVO_PROPOSED_STATEMENTS,
    signWordings: EVO_SIGN_WORDINGS,
    runOpen: facts.runOpen,
    pausedPastPeak: facts.pausedPastPeak ?? floodPausedPastPeak,
    whyNot: () => null,
    rivalWhyNot: () => null,
  });
  const presenter = createIntroPresenter({
    record: r,
    dispatch: dispatch as never,
    poser,
    page: () => PAGE,
    rows: (p) => introRowsOn(ROWS, p, ER_PAGE_ORDER, EVO_QUESTION_PAGES),
    reader: () => [],
    targetOk: () => true,
    nodeKindOf: () => null,
    pausedPastPeak: ER_SCAFFOLD_DEFAULTS.d8.pausedPastPeak,
    pausedNow: floodPausedPastPeak,
    runOpen: (entries) => facts.runOpen(entries),
    startAnchor: "play",
    timers: { set: () => undefined },
  });
  const ev = (name: string, data: Record<string, unknown> = {}) => r.appendStreamEvent({ name, data, at: (t += 1000) });
  const starts = () => r.entries().filter((e) => e.kind === "student-event" && e.name === "ModelStarted").map((e) => e.seq);
  const save = (startedSeq: number) =>
    r.append({ kind: "saved", item: `run:r031:${startedSeq}`, itemKind: "run", sessionId: "r031", startedSeq, pausedSeq: null, page: PAGE, pieces: ["picture"], reproducible: false, reason: "fixture", assistance: "unaided", supportSeq: null } as never);
  const leaves = () => requests.filter((q) => q.action.type === "familyLeave" || q.action.type === "lowerSigns").length;
  const uptakes = () => r.entries().filter((e) => e.kind === "uptake").map((e) => (e as { outcome?: string }).outcome);
  return { r, requests, facts, poser, presenter, ev, starts, save, leaves, uptakes };
}

describe("plan 031 R: Evolution Readiness's intro triad and non-Start events while a run is paused", () => {
  it("the wiring under test is the page's: evo's facts runOpen is erRunOpen, D8 is on, and floodPausedPastPeak reads nothing on an evo record", () => {
    const w = world();
    expect(w.facts.runOpen).toBe(erRunOpen);
    expect(w.facts.pausedPastPeak).toBeUndefined();
    expect(ER_SCAFFOLD_DEFAULTS.d8.pausedPastPeak).toBe(true);
    expect(ROWS.map((r) => r.id)).toEqual(["IE-1", "IE-2", "IE-3"]);
    w.ev("ModelStarted", { tick: 0, phase: "setup" });
    expect(erRunOpen(w.r.entries())).toBe(true);
    w.ev("ModelStopped", { by: "student", tick: 80, phase: "running" });
    // A student's pause CLOSES an evo run (facts/runs.ts): no run is open under a triad shown at a pause.
    expect(erRunOpen(w.r.entries())).toBe(false);
    expect(floodPausedPastPeak(w.r.entries())).toBe(false);
  });

  it("a triad shown at a pause stays through every non-Start event the model logs; the resume (ModelStarted) takes it away", async () => {
    const w = world();
    w.ev("ModelStarted", { tick: 0, phase: "setup" });
    w.ev("ModelStopped", { by: "student", tick: 80, phase: "running" });
    w.save(w.starts()[0]!);
    expect(w.presenter.present("R-intro-triad", "k")).toBe(true);
    await w.presenter.idle();
    expect(w.requests.filter((q) => q.action.type === "showSigns")).toHaveLength(1);
    expect(w.presenter.showing()).not.toBeNull();
    const [l0, u0] = [w.leaves(), w.uptakes().length];
    // Every ER_EVENTS name but ModelStarted (which opens a run), ModelReset and ModelLoaded (which end the run and are a
    // new start of the page's model) is a student-event that is not a Start.
    w.ev("ControlChanged", { control: "mountains", value: 2 });
    w.ev("ToolSelected", { tool: "add-seeds" });
    w.ev("FieldPressed", { x: 10, y: 20 });
    w.ev("OrganismsAdded", { kind: "plants", count: 1 });
    w.ev("OrganismsRemoved", { kind: "plants", count: 1 });
    w.ev("AgentInspected", { kind: "plant" });
    w.ev("AgentCarried", { kind: "plant" });
    w.ev("MessageShown", { text: "x" });
    w.ev("MessageClosed", {});
    await w.presenter.idle();
    expect(w.leaves()).toBe(l0);
    expect(w.uptakes()).toHaveLength(u0);
    expect(w.presenter.showing()).not.toBeNull();
    // The resume: the run is open again, the next Start, and the unpicked family is sent away.
    w.ev("ModelStarted", { tick: 80, phase: "paused" });
    await w.presenter.idle();
    expect(w.uptakes()).toEqual(["superseded"]);
    expect(w.leaves()).toBeGreaterThan(l0);
  });

  it("while a run is RUNNING the poser refuses to put a triad up (so no triad can be standing under an open run)", () => {
    const w = world();
    w.ev("ModelStarted", { tick: 0, phase: "setup" });
    w.ev("ModelStopped", { by: "student", tick: 80, phase: "running" });
    w.save(w.starts()[0]!);
    w.ev("ModelStarted", { tick: 80, phase: "paused" });
    expect(erRunOpen(w.r.entries())).toBe(true);
    const row = ROWS[0]!;
    expect(w.poser.whyNot(row, row.signs[0]!, { pausedPastPeak: true })?.code).toBe("run-open");
    expect(w.presenter.present("R-intro-triad", "k")).toBe(false);
    expect(w.requests.filter((q) => q.action.type === "showSigns")).toHaveLength(0);
  });
});
