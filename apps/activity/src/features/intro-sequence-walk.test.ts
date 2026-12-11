// @vitest-environment jsdom
// Plan 029, units U7 and U8, end to end on the page's mounts (docs/plans/2026-12-10-029-intro-triads-investigation.md
// B7 U8 "Done when": "a `saved` entry for run 2 then a quiet interval with no run open -> one `showSigns` with IF-1's
// ideas, support `decisionKey` `intro:IF-1:run:<s>:<seq>`; not during a run; not twice; without `intro=1` nothing").
// The real flood card with its intro poser (mountFloodStatement), the real situations chooser (mountFloodChooser with
// situations=1: the situations, the scheduler, the source) and the real intro presenter (features/intro-sequence.ts),
// driven LIVE (the record grows after the mount; window timers under vi's fake clock), on a SYNTHETIC a1p7 record
// (unit F2's LiveRecord) with flood's PROPOSED row IF-1 (drafts=1). A gate records every action as the page's dispatcher
// does. The shelf is not mounted (main.ts mounts it); its "Save this run" control is stood in for by one enabled button
// with the shelf's test id, and a save is the `saved` entry the shelf appends.
//
// The walk: run 1 (a three-day storm: it shows ST-F-001 and ST-F-002) closes -> R-intro-runs points at Start; run 2 (a
// one-day storm: it shows ST-F-032, a TRUE sign of IF-1) closes -> R-intro-save is raised pointing at page:save-run;
// the student saves run 2 inside the quiet interval -> the save point drops; at the quiet moment, with no run open ->
// ONE showSigns with IF-1's three ideas, its support keyed "intro:IF-1:run:<session>:<run 2's start>", ahead of the run's
// R-card. In each run the student moves the time slider (an attention signal), so no display point takes the run's
// second move (see the budget test below for what happens when one does).
import { FLOOD_SIGN_WORDINGS, FLOOD_STATEMENTS, type ActionRequest, type EvidenceEntry } from "@hazbot/contracts";
// Plan 029 round 2 (named edit of this branch's own test; docs/completion/029-R2.md): the authored rows IF-1, IF-2,
// IF-3 are WITHDRAWN, so flood's K18 member is empty and intro=1 is refused on flood. The mechanism is tested here on a
// FIXTURE row put in the generated table's place (the curriculum reads INTRO_TRIADS at import): IF-X1, a1, signs
// ST-F-002 / ST-F-009 / ST-F-032 (the nearest a1p7 row of round 2's search: it would be achievable only if G3's
// short-storm hold on ST-F-009 and ST-F-032 were lifted; it is NOT in the authored file). Was: flood's PROPOSED IF-1.
vi.mock("@hazbot/contracts", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@hazbot/contracts")>()),
  INTRO_TRIADS: [{ id: "IF-X1", curriculum: "geo-flood-678", activity: "a1", signs: ["ST-F-002", "ST-F-009", "ST-F-032"], status: "PROPOSED", pages: ["a1p7"], truths: [false, false, true] }],
}));
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { EvidenceRecord } from "../evidence/record";
import { recordSignPick } from "../evidence/sign-pick";
import { HEAVY_LONG, LiveRecord, curveSeries } from "../engine/external/flood-situations.testkit";
import { floodAdapter } from "../sims/flooding-model/adapter";
import { createSurface } from "../surface";
import type { Actions } from "./actions";
import { mountFloodChooser } from "./engine";
import { mountFloodStatement } from "./flood-statement";
import type { StatementFamily } from "./statement";

const PAGE = "a1p7";
const LONG = curveSeries(HEAVY_LONG, 337);
const BASE = "?sim=flooding-model&page=a1p7&claims=1&statements=1&facts=1&tiers=1&situations=1&family=1&triads=1&drafts=1";
const INTRO = `${BASE}&intro=1`;
const IF1 = ["ST-F-002", "ST-F-009", "ST-F-032"];

function gate(record: EvidenceRecord) {
  const requests: ActionRequest[] = [];
  const dispatch = (request: ActionRequest) => {
    requests.push(request);
    const e = record.append({ kind: "action-dispatched", source: request.source, action: request.action } as never);
    const out = Promise.resolve({ ok: true as const, seq: e.seq });
    return { accepted: out, completed: out };
  };
  return { requests, dispatch, actions: { record, dispatcher: { dispatch } } as unknown as Pick<Actions, "record" | "dispatcher"> };
}
const flush = async () => {
  for (let i = 0; i < 20; i++) await Promise.resolve();
};

let app: HTMLElement;
beforeEach(() => {
  document.body.replaceChildren();
  app = document.createElement("div");
  document.body.append(app);
  // The shelf's "Save this run" (features/saved-runs.ts), enabled: the save window is open.
  const save = document.createElement("button");
  save.dataset.testid = "saved-runs-save-run";
  document.body.append(save);
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
});
afterEach(() => vi.useRealTimers());

// The page: the card, the chooser, the record, the gate; `clock` keeps the fake Date and the record's clock together.
function page(search: string) {
  const r = new LiveRecord(PAGE, "walk");
  const clock = r as unknown as { t: number };
  vi.setSystemTime(clock.t);
  const ctx = { sim: floodAdapter as never, surface: createSurface(app), debug: {} as Record<string, any> as never };
  const g = gate(r.record);
  const card = mountFloodStatement(ctx, r.record, PAGE, search, { siblings: ["chick", "crocodile", "rabbit"], dispatch: g.dispatch } as StatementFamily);
  const chooser = mountFloodChooser(ctx, g.actions, PAGE, search, card)!;
  const sync = () => vi.setSystemTime(clock.t);
  // The student does nothing for `ms`: timers fire, and the record's clock follows.
  const quiet = async (ms: number) => {
    sync();
    for (let k = 0; k < ms / 1000; k++) {
      vi.advanceTimersByTime(1000);
      await flush();
    }
    clock.t = Date.now();
  };
  const debug = ctx.debug as Record<string, any>;
  const decisions = (): string[] => (debug.floodChooser.decisions() as { decisionKey: string; outcome: string; why: string | null }[]).map((d) => `${d.decisionKey} ${d.outcome}${d.why ? `: ${d.why}` : ""}`);
  const starts = () => r.entries().filter((e) => e.kind === "student-event" && e.name === "SimulationStarted").map((e) => e.seq);
  const closes = () => r.entries().filter((e) => e.kind === "student-event" && e.name === "SimulationEnded").map((e) => e.seq);
  const save = (startedSeq: number) => {
    sync();
    return r.record.append({ kind: "saved", item: `run:walk:${startedSeq}`, itemKind: "run", sessionId: "walk", startedSeq, pausedSeq: null, page: PAGE, pieces: ["picture"], reproducible: false, reason: "fixture", assistance: "unaided", supportSeq: null } as never);
  };
  // A run the student watches (a time-slider move during it: an attention signal), then its natural end.
  const run = (storm: number, restart = true) => {
    sync();
    if (restart && starts().length > 0) r.restart();
    r.start({ storm });
    r.ev("TimeSliderChanged", { value: 10 });
    r.end(LONG);
    sync();
  };
  return { r, g, ctx, card, chooser, debug, decisions, starts, closes, save, run, quiet, sync };
}
const showSigns = (g: ReturnType<typeof gate>) => g.requests.filter((q) => q.action.type === "showSigns").map((q) => (q.action as unknown as { signs: { idea: string }[] }).signs.map((s) => s.idea));
const pointsAt = (es: readonly EvidenceEntry[]) => es.filter((e) => e.kind === "action-dispatched" && e.action.type === "pointAt").map((e) => ((e as { action: unknown }).action as { target: { id: string } }).target.id);

describe("plan 029 U7 + U8: the intro sequence, end to end on a1p7", () => {
  it("run 1 -> R-intro-runs at Start; run 2 -> R-intro-save at page:save-run; a save drops it; quiet -> ONE showSigns with IF-1's ideas, keyed by the saved run; not twice", async () => {
    const p = page(INTRO);
    expect(p.debug.introRefused).toBeUndefined();
    expect(p.debug.intro.rows).toEqual(["IF-X1"]);

    // Run 1 closes: the runs point, delivered at the quiet moment (a wordless lookAt + pointAt at Start).
    p.run(3);
    await p.quiet(30_000);
    expect(p.decisions()).toContain(`R-intro-runs:${p.closes()[0]} delivered`);
    expect(pointsAt(p.r.entries())).toContain("start-stop-button");

    // Run 2 closes having shown ST-F-032: the save point is raised (pending: the quiet interval has not passed) ...
    p.run(1);
    const pending = (p.debug.floodChooser.status() as { pending: number }).pending;
    expect(pending).toBeGreaterThan(0);
    // ... and the student saves run 2 inside the quiet interval: dropped.
    const run2 = p.starts()[1]!;
    p.save(run2);
    expect(p.decisions()).toContain(`R-intro-save:${p.closes()[1]} suppressed: did it unaided first (a save)`);
    expect(pointsAt(p.r.entries())).not.toContain("page:save-run");

    // The quiet moment: ONE showSigns with IF-1's three ideas, in order, the intro triad ahead of the run's R-card.
    await p.quiet(30_000);
    expect(showSigns(p.g)).toEqual([IF1]);
    const support = p.r.entries().find((e) => e.kind === "support" && (e.decisionKey ?? "").startsWith("intro:"))!;
    expect(support).toMatchObject({ kind: "support", decisionKey: `intro:IF-X1:run:walk:${run2}`, target: "ST-F-032", intent: "compare", ladderRung: 6, source: "rules", presenter: "sibling" });
    const show = p.g.requests.find((q) => q.action.type === "showSigns")!.action as unknown as { signs: { idea: string; text: string }[] };
    expect(show.signs.map((s) => s.text)).toEqual([FLOOD_SIGN_WORDINGS["ST-F-002"], FLOOD_STATEMENTS.find((s) => s.id === "ST-F-009")!.words, FLOOD_STATEMENTS.find((s) => s.id === "ST-F-032")!.words]);
    expect(p.decisions().some((d) => /^R-intro-triad:\d+ delivered$/.test(d))).toBe(true);
    expect(p.decisions().some((d) => /^R-card:\d+ suppressed: budget: one card already this run$/.test(d))).toBe(true);

    // The pick opens the card with the support; the answer takes the support up.
    const shownSeq = p.r.entries().filter((e) => e.kind === "action-dispatched" && e.action.type === "showSigns").at(-1)!.seq;
    recordSignPick(p.r.record, { sibling: "rabbit", slot: 2, idea: "ST-F-032", text: FLOOD_STATEMENTS.find((s) => s.id === "ST-F-032")!.words, shownSeq });
    expect(p.r.entries().filter((e) => e.kind === "statement").at(-1)).toMatchObject({ statementId: "ST-F-032", supportSeq: support.seq, response: null });

    // Not twice: a further run and a further save: no second showSigns of IF-1.
    p.run(1);
    p.save(p.starts()[2]!);
    await p.quiet(60_000);
    expect(showSigns(p.g)).toEqual([IF1]);
    p.chooser.dispose();
  });

  it("not during a run: a save, then a Start at once -> nothing while the run plays; the triad comes at its close's quiet moment", async () => {
    const p = page(INTRO);
    p.run(3);
    await p.quiet(30_000);
    p.run(1);
    p.save(p.starts()[1]!);
    // Run 3 starts at once and plays (the triad is due only once no run blocks a card).
    p.r.restart().start({ storm: 1 });
    p.r.ev("TimeSliderChanged", { value: 10 });
    await p.quiet(40_000);
    expect(showSigns(p.g)).toEqual([]);
    p.r.end(LONG);
    await p.quiet(30_000);
    expect(showSigns(p.g)).toEqual([IF1]);
    p.chooser.dispose();
  });

  it("without intro=1: nothing of the sequence (no intro decision, no point at page:save-run, no intro support, no intro showSigns)", async () => {
    const p = page(BASE);
    expect(p.debug.intro).toBeUndefined();
    p.run(3);
    await p.quiet(30_000);
    p.run(1);
    p.save(p.starts()[1]!);
    await p.quiet(30_000);
    expect(p.decisions().filter((d) => d.startsWith("R-intro"))).toEqual([]);
    expect(pointsAt(p.r.entries())).not.toContain("page:save-run");
    expect(p.r.entries().some((e) => e.kind === "support" && (e.decisionKey ?? "").startsWith("intro:"))).toBe(false);
    expect(showSigns(p.g)).toEqual([]);
    p.chooser.dispose();
  });

  it("refusals: intro=1 without drafts=1 (every row PROPOSED), or without triads=1", () => {
    expect(page(INTRO.replace("&drafts=1", "")).debug.introRefused).toBe('intro=1 is refused: the curriculum "geo-flood-678" has its intro triads proposed, not approved (shown only with drafts=1)');
    document.body.replaceChildren((app = document.createElement("div")));
    expect(page(INTRO.replace("&triads=1", "")).debug.introRefused).toBe("intro=1 is refused: the intro triad is put up by the family: it needs triads=1 with family= (and statements=1)");
  });

  it("BUDGET (the owner's round-2 answers IT-budget yes and IF-budget exempt): the run's card and both points delivered before the save fill the visit's cap of four moves; the intro triad goes through anyway at the quiet moment after the save", async () => {
    const p = page(INTRO);
    p.run(3);
    await p.quiet(30_000);
    p.run(1);
    // The student waits: run 2's card and the save point are delivered (the save point at page:save-run).
    await p.quiet(30_000);
    expect(pointsAt(p.r.entries())).toContain("page:save-run");
    p.save(p.starts()[1]!);
    await p.quiet(30_000);
    // Moves this visit: run 1's card and runs point, run 2's card and save point = D4 maxVisitMoves (4). Round 1 held
    // the triad here ("budget: the visit's cap of moves already reached") until the next visit; the owner chose
    // "Let the intro triad through anyway" (IF-budget), so it is delivered on this visit.
    expect(p.decisions().filter((d) => d.startsWith("R-intro"))).toEqual([
      `R-intro-runs:${p.closes()[0]} delivered`,
      `R-intro-save:${p.closes()[1]} delivered`,
      expect.stringMatching(/^R-intro-triad:\d+ delivered$/),
    ]);
    expect(showSigns(p.g)).toEqual([IF1]);
    p.chooser.dispose();
  });
});
