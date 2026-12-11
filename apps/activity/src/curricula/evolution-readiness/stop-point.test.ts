// @vitest-environment jsdom
// Plan 025, unit RP7 (docs/plans/2026-12-10-025-feat-evolution-readiness-replay-and-saved-runs-plan.md, K4, K13, K14;
// section 6's edit to features/flood-statement.ts): the statement card on an Evolution Readiness page accepts the open
// run's STOP POINT (the run as far as the student's latest Stop) where plan 007 amendment 11 asked for a completed run
// (plan 023 BG43's gap), and offers it in the picker as ONE choice cited `{kind: "runPoint", startedSeq, atSeq}`. The
// card is the real one, mounted by `mountFloodStatement` on the real adapter, so the curriculum's flag
// `statementAcceptsStopPoint` is read as the page reads it (`stopPointOf`; the contracts `Curriculum` type is unchanged). Without drafts=1 nothing of this curriculum is shown.
import { EVO_PROPOSED_STATEMENTS, EVO_SCAFFOLD_WORDS, type EvidenceEntry, type StreamEvent } from "@hazbot/contracts";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createRecord, type EvidenceRecord } from "../../evidence/record";
import { createMemoryStore } from "../../evidence/store";
import { floodPoseProblem, memberStopPointRun, mountFloodStatement, openStopPoint, stopPointOf, stopPointTime } from "../../features/flood-statement";
import { floodCurriculum } from "../geo-flood-678/index";
import { labFace } from "../geo-flood-678/lab";
import { wildfireCurriculum } from "../wildfire-830/index";
import { choiceValue, citationRefs } from "../../features/statement";
import { erAdapter } from "../../sims/evolution-readiness/adapter";
import { erRunLifecycle } from "../../sims/evolution-readiness/run-lifecycle";
import { erRunPhases } from "../../sims/evolution-readiness/run-phase";
import { ER_MS_PER_TICK } from "../../sims/evolution-readiness/run-record";
import { createSurface } from "../../surface";
import { ER_STOP_POINT, erCurriculum } from "./index";

const PAGE = "a1p3";
const ON = `?sim=evolution-readiness&page=${PAGE}&claims=1&statements=1&facts=1&tiers=1&situations=1&drafts=1`;
const NO_DRAFTS = `?sim=evolution-readiness&page=${PAGE}&claims=1&statements=1&facts=1&tiers=1&situations=1`;
const A1P1 = EVO_PROPOSED_STATEMENTS.filter((s) => (s.pages as readonly string[]).includes(PAGE)).map((s) => s.id);
const ev = (name: string, data: unknown = null): StreamEvent => ({ name, data, at: 0 });

let app: HTMLElement;
beforeEach(() => {
  document.body.innerHTML = "";
  app = document.createElement("div");
  document.body.append(app);
});
afterEach(() => {
  document.body.innerHTML = "";
});

const ctx = () => ({ sim: erAdapter as never, surface: createSurface(app), debug: {} as Record<string, unknown> as never });
function erRecord(): EvidenceRecord {
  let t = 1_796_700_000_000;
  const r = createRecord({ store: createMemoryStore([], "evolution-readiness"), now: () => ++t, sessionId: "rp7-test", runLifecycle: erRunLifecycle });
  r.setRung(PAGE);
  return r;
}
// One seed planted, Play, Pause (by the student, at tick 1200: 65.4 s of model time), never Reset: the run is open and
// paused. Returns the seqs of the start and the stop.
function pausedRun(r: EvidenceRecord, stopData: unknown = { by: "student", tick: 1200, phase: "running" }): { startedSeq: number; stopSeq: number } {
  r.appendStreamEvent(ev("ModelLoaded", { model: "five-sunlight-one-plant" }));
  r.appendStreamEvent(ev("OrganismsAdded", { species: "plants", count: 1, tick: 0, phase: "setup" }));
  const started = r.appendStreamEvent(ev("ModelStarted", { tick: 0, phase: "setup" }))!;
  const stop = r.appendStreamEvent(ev("ModelStopped", stopData))!;
  return { startedSeq: started.seq, stopSeq: stop.seq };
}

describe("plan 025 RP7: the stop point on the statement card (a1p3, one run paused and never reset)", () => {
  it("the flag is the curriculum's, and its model time per step is the simulation's (K13)", () => {
    expect(erCurriculum.statementAcceptsStopPoint).toBe(ER_STOP_POINT);
    expect(stopPointOf(erCurriculum)).toEqual(ER_STOP_POINT);
    // Flood's, the Lab face's and wildfire's curricula carry no flag: their cards are as before.
    expect(stopPointOf(floodCurriculum)).toBeNull();
    expect(stopPointOf(labFace)).toBeNull();
    expect(stopPointOf(wildfireCurriculum)).toBeNull();
    // A malformed property is no flag.
    expect(stopPointOf({ statementAcceptsStopPoint: true })).toBeNull();
    expect(stopPointOf({ statementAcceptsStopPoint: { msPerTick: 54.5, rows: { timed: "x" } } })).toBeNull();
    expect(stopPointOf(null)).toBeNull();
    expect(ER_STOP_POINT.msPerTick).toBe(ER_MS_PER_TICK);
    // Plan 028, unit AP (named edit; was "draft"): W16-title-stopped and W16-stopped-no-time approved by the owner.
    for (const id of [ER_STOP_POINT.rows.timed, ER_STOP_POINT.rows.untimed]) expect([id, EVO_SCAFFOLD_WORDS.find((w) => w.id === id)?.status]).toEqual([id, "approved"]);
    expect(stopPointTime(1200, 54.5)).toBe("1:05");
    expect(stopPointTime(0, 54.5)).toBe("0:00");
    expect(stopPointTime(184, 54.5)).toBe("0:10");
  });

  it("the card is NOT refused, and its choices hold exactly one item, a runPoint at the Stop", () => {
    expect(A1P1.length).toBeGreaterThan(0);
    const r = erRecord();
    const c = ctx();
    const card = mountFloodStatement(c, r, PAGE, ON);
    expect(card).not.toBeNull();
    const id = A1P1[0]!;
    // Before any run: amendment 11 refuses, as before.
    expect(card!.whyNot(id)).toBe("no run has been completed yet (plan 007 amendment 11)");
    const { startedSeq, stopSeq } = pausedRun(r);
    expect(card!.whyNot(id)).toBeNull();
    const posed = card!.pose(id);
    expect(posed).not.toBeNull();
    const shown = card!.card.shown()!;
    expect(shown.noRun).toBe(false);
    expect(shown.runs).toEqual([]);
    expect(shown.points).toEqual([startedSeq]);
    // The choices exactly as the card builds them (completed runs: none; then the option `unfinishedRun`).
    const choices = memberStopPointRun(ON, erCurriculum, ER_STOP_POINT, erRunLifecycle, erRunPhases)(r.entries(), posed!.posedSeq);
    // Plan 028 AP: the label was "… [draft]" (W16-title-stopped is approved now).
    expect(choices).toEqual({ run: 1, number: 1, label: "Run 1, stopped at 1:05", description: "", point: { startedSeq, atSeq: stopSeq } });
    expect(citationRefs([choiceValue(choices!)], [choices!])).toEqual([{ kind: "runPoint", startedSeq, atSeq: stopSeq }]);
    // The label is on the card's picker.
    expect(app.textContent).toContain("Run 1, stopped at 1:05"); // plan 028 AP: was "… [draft]"
    expect(app.textContent).not.toContain("[draft]");
  });

  it("the latest Stop of the open run is the point; a resumed run keeps it; a Reset (the run completed) leaves no point", () => {
    const r = erRecord();
    const { startedSeq } = pausedRun(r);
    r.appendStreamEvent(ev("ModelStarted", { tick: 1200, phase: "paused" }));
    expect(openStopPoint(r.entries(), erRunPhases)?.startedSeq).toBe(startedSeq);
    const second = r.appendStreamEvent(ev("ModelStopped", { by: "student", tick: 2400, phase: "running" }))!;
    expect(openStopPoint(r.entries(), erRunPhases)).toEqual({ startedSeq, atSeq: second.seq });
    const at = memberStopPointRun(ON, erCurriculum, ER_STOP_POINT, erRunLifecycle, erRunPhases)(r.entries(), second.seq + 1);
    expect(at?.label).toBe("Run 1, stopped at 2:10"); // plan 028 AP: was "… [draft]"
    r.appendStreamEvent(ev("ModelReset", { tick: 2400, phase: "paused" }));
    expect(openStopPoint(r.entries(), erRunPhases)).toBeNull();
    expect(memberStopPointRun(ON, erCurriculum, ER_STOP_POINT, erRunLifecycle, erRunPhases)(r.entries(), second.seq + 1)).toBeNull();
  });

  it("a Stop with no tick (a stream logged before plan 025 RP1) is labelled with no time", () => {
    const r = erRecord();
    const { startedSeq, stopSeq } = pausedRun(r, { by: "student" });
    const c = memberStopPointRun(ON, erCurriculum, ER_STOP_POINT, erRunLifecycle, erRunPhases)(r.entries(), stopSeq + 1);
    // Plan 028 AP: the label was "… [draft]" (W16-stopped-no-time is approved now).
    expect(c).toEqual({ run: 1, number: 1, label: "Run 1, stopped", description: "", point: { startedSeq, atSeq: stopSeq } });
  });

  it("a run the model stopped is a completed run, not a stop point", () => {
    const r = erRecord();
    r.appendStreamEvent(ev("ModelLoaded", { model: "five-sunlight-one-plant" }));
    r.appendStreamEvent(ev("ModelStarted", { tick: 0, phase: "setup" }));
    const end = r.appendStreamEvent(ev("ModelStopped", { by: "model", tick: 367, phase: "running" }))!;
    expect(openStopPoint(r.entries(), erRunPhases)).toBeNull();
    expect(memberStopPointRun(ON, erCurriculum, ER_STOP_POINT, erRunLifecycle, erRunPhases)(r.entries(), end.seq + 1)).toBeNull();
  });

  it("without the curriculum's flag the same record is refused (the members without `stopPoint`, as flood's and the Lab's)", () => {
    const r = erRecord();
    pausedRun(r);
    const base = { table: EVO_PROPOSED_STATEMENTS, runOpen: () => false, runLifecycle: erRunLifecycle };
    expect(floodPoseProblem(r.entries() as EvidenceEntry[], A1P1[0], PAGE, { beforeFirstRun: false }, base)).toBe("no run has been completed yet (plan 007 amendment 11)");
    expect(floodPoseProblem(r.entries() as EvidenceEntry[], A1P1[0], PAGE, { beforeFirstRun: false }, { ...base, stopPoint: erRunPhases })).toBeNull();
  });
});

// Plan 028, unit AP (named edit; was "without drafts=1 no draft wording is shown": the card did not mount, refused
// "proposed, not approved", and no label): the statements are approved and out of `drafts`, and the W16 labels are
// approved, so without drafts=1 the card mounts and the stop point is labelled, unmarked.
describe("plan 025 RP7: without drafts=1 the approved card and label are shown (K14; plan 028 AP)", () => {
  it("the card mounts on this curriculum without drafts=1, and the stop point's label is given, unmarked", () => {
    const r = erRecord();
    const { stopSeq } = pausedRun(r);
    const c = ctx();
    expect(mountFloodStatement(c, r, PAGE, NO_DRAFTS)).not.toBeNull();
    expect((c.debug as Record<string, unknown>).statementsRefused).toBeUndefined();
    expect(memberStopPointRun(NO_DRAFTS, erCurriculum, ER_STOP_POINT, erRunLifecycle, erRunPhases)(r.entries(), stopSeq + 1)?.label).toBe("Run 1, stopped at 1:05");
    expect(app.textContent).not.toContain("[draft]");
  });
});
