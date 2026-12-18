// Plan 033, unit G4: the plan's regression checklist (docs/plans/2026-12-17-033-feat-pedagogical-opportunities-plan.md,
// "Regression checklist"), one named test per row, in the plan's order.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { EvidenceEntry, JournalRow } from "@hazbot/contracts";
import { cmmMoveProblem, CMM_MAX_REPLY_MOVES } from "../engine/external/cmm-responder";
import { fakeClock, load } from "../engine/external/world.testkit";
import { createMemoryStore } from "../evidence/store";
import { floodReading } from "./adapters/flood";
import { wildfireReading } from "./adapters/wildfire";
import { buildAdvisorPacket } from "./advisor";
import { offerFor } from "./capabilities";
import { createCoordinator, type StepInput } from "./coordinator";
import { foldHistory, interveningExposures } from "./history";
import { createMemorySink } from "./journal";
import { createObserver } from "./observe";
import { detect } from "./opportunities";
import { ownerOf } from "./ownership";
import { readInvestigation, UI_AT_REST, type StatedGoal, type UiState } from "./read";
import { replayFixture, sessionFor, type ReplayFixture } from "./replay";
import { hardChecks, selectLocal } from "./selection";
import { boundary, cut, delivery, evidence, header } from "./testkit";

const DIR = new URL("../../../../fixtures/guidance/", import.meta.url);
const fixture = (id: string): ReplayFixture => JSON.parse(readFileSync(new URL(`${id}.json`, DIR), "utf8")) as ReplayFixture;
const last = (id: string) => replayFixture(fixture(id)).steps.at(-1)!.code;

// A coordinator over a fixture's simulation, with helpers to step it by hand.
function world(id: string, mode: ReplayFixture["mode"] = "local", restored: readonly JournalRow[] = [], generation = "gen-1") {
  const f = fixture(id);
  const session = sessionFor(mode);
  const sink = createMemorySink(header({ session, sim: f.sim, task: f.page, generation }), restored);
  const c = createCoordinator({ sink, session, adapter: f.sim === "wildfire-model" ? wildfireReading : floodReading, page: f.page, capabilities: f.capabilities });
  const step = (i: number, over: { ui?: Partial<UiState>; goal?: StatedGoal | null; entries?: readonly EvidenceEntry[]; elapsedMs?: number } = {}): StepInput => {
    const s = f.steps[i]!;
    return { prefix: over.entries ?? f.entries.filter((e) => e.seq <= s.throughSeq), ui: { ...s.ui, ...over.ui }, goal: over.goal === undefined ? s.goal : over.goal, elapsedMs: over.elapsedMs ?? 0 };
  };
  return { f, sink, c, step };
}
const append = (f: ReplayFixture, extra: Record<string, unknown>): EvidenceEntry[] => {
  const end = f.entries.at(-1)!;
  return [...f.entries, { seq: end.seq + 1, at: end.at + 1000, rung: f.page, ...extra } as unknown as EvidenceEntry];
};
const studentEvent = (name: string, actor = "student") => ({ kind: "student-event", name, data: {}, actor, causeSeq: null, assistance: "unaided", supportSeq: null });

describe("Plan 033 regression checklist", () => {
  it("1. no active claim, several plausible goals: wait, and the ambiguity is recorded", () => {
    expect(last("wildfire-a2p3-goal-uncertain")).toBe("wait:goal-uncertain");
    expect(last("flood-storyboard-no-claim")).toBe("wait:no-claim");
    const t = replayFixture(fixture("wildfire-a2p3-goal-uncertain"));
    const decision = t.journal.find((r) => r.payload.type === "decision")!;
    expect(decision.payload).toMatchObject({ code: "wait:goal-uncertain", passive: false });
    expect(t.reservations).toBe(0);
  });

  it("2. two variables change: optimization is permitted; isolation is offered only in the confirmed causal case", () => {
    expect(last("wind-slope-optimization")).toBe("wait:goal-optimization");
    expect(last("wind-slope-goal-uncertain")).toBe("wait:goal-uncertain");
    expect(replayFixture(fixture("wind-slope-isolation")).steps[0]!.code).toBe("pick:identify-extra-difference");
  });

  it("3. the learner opens the graph while a decision is pending: the stale pick is cancelled and nothing is offered again", () => {
    const w = world("wildfire-a2p3-base");
    expect(w.c.decide(w.step(0)).code).toBe("pick:glance-graph-tab");
    const opened = append(w.f, studentEvent("ChartTabShown"));
    expect(w.c.recheck(w.step(1, { entries: opened }))).toEqual({ code: "cancel:student-acted", reserved: false });
    expect(w.c.reservations()).toBe(0);
    // The next look at the same state finds the graph inspected: no second prompt.
    expect(w.c.decide(w.step(0, { entries: opened })).code).toBe("wait:already-inspected");
    expect(w.c.pending()).toBeNull();
  });

  it("4. a graph a support opened is a reveal, not the student's inspection or uptake", () => {
    const f = fixture("wildfire-a2p3-base");
    const revealed = append(f, studentEvent("ChartTabShown", "hazbot"));
    const inv = readInvestigation(revealed, { page: f.page, adapter: wildfireReading, ui: UI_AT_REST, capabilities: f.capabilities, goal: f.steps[0]!.goal! });
    expect(inv.graph).toMatchObject({ studentInspected: false, systemRevealed: true });
    // The observer writes no learner row for it.
    const store = createMemoryStore();
    const rec = load({ shared: { store, clock: fakeClock() } });
    const sink = createMemorySink(header());
    const observer = createObserver(rec.record, sink);
    const s = rec.record.append({ kind: "support", intent: "notice", target: "graph-tab", ladderRung: 4, source: "rules", presenter: "hazbot" } as never);
    rec.record.expectEcho("ChartTabShown", s.seq, 3000);
    rec.ev("ChartTabShown");
    observer.flush();
    expect(sink.rows().filter((r) => r.payload.type === "learner")).toEqual([]);
  });

  it("5. two nearly simultaneous commits: one opportunity per progress key and at most one reservation", () => {
    const w = world("wildfire-a2p3-base");
    const a = w.c.decide(w.step(0, { ui: { revision: "ui-commit-1" } }));
    const rows = w.sink.rows().length;
    const b = w.c.decide(w.step(0, { ui: { revision: "ui-commit-2" } }));
    expect(b.opportunityId).toBe(a.opportunityId);
    expect(b.code).toBe(a.code);
    expect(w.sink.rows()).toHaveLength(rows);
    expect(w.c.recheck(w.step(1))).toMatchObject({ reserved: true });
    expect(w.c.recheck(w.step(1))).toBeNull();
    expect(w.c.reservations()).toBe(1);
    expect(new Set(w.sink.rows().map((r) => r.opportunityId)).size).toBe(1);
  });

  it("6. the learner removes a run or switches views: the target is invalidated, and the host visit is kept", () => {
    expect(last("flood-storyboard-evidence-detached")).toBe("cancel:evidence-detached");
    const w = world("wildfire-a2p3-base");
    w.c.decide(w.step(0));
    const visit = w.sink.header.visit;
    // A switch to another view of the result, in the same visit.
    expect(w.c.recheck(w.step(1, { ui: { revision: "ui-view-2", alternativeView: "map" } }))).toEqual({ code: "cancel:student-acted", reserved: false });
    expect(w.sink.header.visit).toBe(visit);
    expect(w.sink.rows().every((r) => r.visit === visit)).toBe(true);
  });

  it("7. Next removes the current anchor: the click and the loss are kept; it is not a learner rejection", () => {
    const rec = load({ shared: { store: createMemoryStore(), clock: fakeClock() } });
    const sink = createMemorySink(header());
    const observer = createObserver(rec.record, sink);
    rec.record.append({ kind: "support", intent: "notice", target: "graph-tab", ladderRung: 1, source: "rules", presenter: "hazbot" } as never);
    const click = rec.ev("NextPageButtonClicked");
    rec.record.setRung("a2p4");
    observer.flush();
    expect(rec.record.entries().some((e) => e.seq === click.seq)).toBe(true);
    const closure = sink.rows().find((r) => r.payload.type === "closure")!;
    expect(closure.payload).toEqual({ type: "closure", cause: "target-removed" });
    expect(JSON.stringify(sink.rows())).not.toContain("declined");
  });

  it("8. the student begins typing, replaying or another trial: the pending action is cancelled and their work is untouched", () => {
    for (const [how, code] of [
      [{ ui: { revision: "ui-typing", editing: true } }, "cancel:editing"],
      [{ ui: { revision: "ui-replay", alternativeView: "replay" } }, "cancel:student-acted"],
    ] as const) {
      const w = world("wildfire-a2p3-base");
      const before = JSON.stringify(w.f.entries);
      w.c.decide(w.step(0));
      expect(w.c.recheck(w.step(1, how))).toEqual({ code, reserved: false });
      expect(w.c.reservations()).toBe(0);
      expect(JSON.stringify(w.f.entries)).toBe(before);
    }
    expect(last("wildfire-a2p3-new-run")).toBe("cancel:new-run");
    expect(last("flood-storyboard-editing")).toBe("cancel:editing");
  });

  it("9. an explicit opt-out, a reload or a different user: nothing resurfaces and no history leaks", () => {
    // Quiet at the boundary: no decision to act. Quiet while one is pending: it is withdrawn.
    const q = world("wildfire-a2p3-base");
    expect(q.c.decide(q.step(0, { ui: { quiet: true } })).code).toBe("wait:quiet");
    const p = world("wildfire-a2p3-base");
    p.c.decide(p.step(0));
    expect(p.c.recheck(p.step(1, { ui: { quiet: true } }))).toEqual({ code: "cancel:superseded", reserved: false });
    // Turning suggestions back on does not drain it: the same state was decided on.
    expect(p.c.decide(p.step(0)).code).toBe("cancel:superseded");
    expect(p.c.pending()).toBeNull();
    // A reload that restores the journal: the decided state is not offered again and nothing is written.
    const first = world("wildfire-a2p3-base");
    first.c.decide(first.step(0));
    first.c.recheck(first.step(1));
    const again = world("wildfire-a2p3-base", "local", first.sink.rows());
    const rows = again.sink.rows().length;
    expect(again.c.decide(again.step(0)).code).toBe("pick:glance-graph-tab");
    expect(again.c.pending()).toBeNull();
    expect(again.sink.rows()).toHaveLength(rows);
    // The allowance spent before the reload is still spent.
    expect(foldHistory(again.sink.rows(), again.f.entries, cut(999, 999)).accepted).toBe(1);
    // A different user: another generation. Their journal starts empty, and the first user's rows cannot be put in it.
    expect(world("wildfire-a2p3-base", "local", [], "gen-other").sink.rows()).toEqual([]);
    expect(() => world("wildfire-a2p3-base", "local", first.sink.rows(), "gen-other")).toThrow(/another generation or visit/);
  });

  it("10. no external service, or an empty menu: nothing is asked of anyone and ordinary inquiry goes on", () => {
    // The partner mode with no transport owns nothing and routes nothing; the local selector is only a comparator.
    expect(ownerOf({ mode: "partner", transport: "none" }, "run-end")).toMatchObject({ owner: "none", reason: "no-transport" });
    // A rule whose every move is unreviewed leaves only wait on the local menu.
    expect(offerFor("connect", "flooding-model", "local").offered.map((x) => x.move)).toEqual(["wait"]);
    // With nothing found there is no advisor request at all.
    const f = fixture("flood-storyboard-drawer-only");
    const inv = readInvestigation(f.entries, { page: f.page, adapter: floodReading, ui: UI_AT_REST, capabilities: f.capabilities });
    const history = foldHistory([], f.entries, cut(999, -1));
    const local = selectLocal(inv, detect(inv), (x) => hardChecks(inv, history, sessionFor("local"), 0, x));
    expect(buildAdvisorPacket(inv, local, history, 0, 1)).toBeNull();
    expect(replayFixture(f).dispatched).toEqual([]);
  });

  it("11. a sibling that has already replied twice: the existing move validator refuses another reply", () => {
    expect(CMM_MAX_REPLY_MOVES).toBe(2);
    const turn = (who: "student" | "sibling", move: string | null) => ({ who, move, text: null, runs: [] }) as never;
    const twice = { claim: "ST-F-009", page: "a2p1", turns: [turn("student", null), turn("sibling", "not-yet"), turn("sibling", "ask-for-run")] };
    expect(cmmMoveProblem(twice, "ask-which")).toBe("the sibling has already made 2 moves since the student's last turn");
    expect(cmmMoveProblem({ ...twice, turns: twice.turns.slice(0, 2) }, "ask-for-run")).toBeNull();
  });

  it("12. an explanation that follows several interventions is linked to each of them, not credited to one", () => {
    const sink = createMemorySink(header());
    sink.append(boundary(4, 0, "opp-a"));
    sink.append(delivery(4, "ep-a", "unknown", "opp-a"));
    sink.append(boundary(9, 2, "opp-b"));
    sink.append(delivery(9, "ep-b", "confirmed", "opp-b"));
    sink.append(boundary(12, 4, "opp-c"));
    sink.append(delivery(12, "ep-c", "absent", "opp-c"));
    const h = foldHistory(sink.rows(), evidence(20), cut(20, 99));
    // A claim explained at seq 15: both exposures before it are linked; the one known not to have rendered is not.
    expect(interveningExposures(h, 15).map((x) => x.episodeId)).toEqual(["ep-a", "ep-b"]);
    expect(interveningExposures(h, 6).map((x) => x.episodeId)).toEqual(["ep-a"]);
    expect(interveningExposures(h, 3)).toEqual([]);
  });
});
