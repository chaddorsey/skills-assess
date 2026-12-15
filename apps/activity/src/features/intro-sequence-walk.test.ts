// @vitest-environment jsdom
// Plan 030, units U7 and U8, end to end on the page's mounts (docs/plans/2026-12-10-030-intro-triads-investigation.md
// B7 U8 "Done when": "a `saved` entry for run 2 then a quiet interval with no run open -> one `showSigns` with IF-1's
// ideas, support `decisionKey` `intro:IF-1:run:<s>:<seq>`; not during a run; not twice; without `intro=1` nothing").
// The real flood card with its intro poser (mountFloodStatement), the real situations chooser (mountFloodChooser with
// situations=1: the situations, the scheduler, the source) and the real intro presenter (features/intro-sequence.ts),
// driven LIVE (the record grows after the mount; window timers under vi's fake clock), on a SYNTHETIC a1p7 record
// (unit F2's LiveRecord) with flood's PROPOSED row IF-1 (drafts=1). A gate records every action as the page's dispatcher
// does. The shelf is not mounted (main.ts mounts it); its "Save this run" control is stood in for by one enabled button
// with the shelf's test id, and a save is the `saved` entry the shelf appends.
//
// The walk (round 3): run 1 (a Long storm, the page's run: it shows ST-F-002, ST-F-009, ST-F-032) closes -> R-intro-runs
// points at Start (the run flooded); run 2 (the same: ST-F-032 is a TRUE sign of IF-4) closes -> R-intro-save is raised
// pointing at page:save-run;
// the student saves run 2 inside the quiet interval -> the save point drops; at the quiet moment, with no run open ->
// ONE showSigns with IF-1's three ideas, its support keyed "intro:IF-1:run:<session>:<run 2's start>", ahead of the run's
// R-card. In each run the student moves the time slider (an attention signal), so no display point takes the run's
// second move (see the budget test below for what happens when one does).
import { FLOOD_STATEMENTS, INTRO_STATEMENTS, type ActionRequest, type EvidenceEntry } from "@hazbot/contracts";
// Plan 030 round 3 (named edit of this branch's own test; docs/completion/030-R3.md Q1): the walk runs on the REAL row,
// flood's authored IF-4 (PROPOSED: ST-F-002 / ST-F-009 / ST-F-032, a1), read from the generated INTRO_TRIADS, with no
// fixture row: the owner's R2-Q1 lifted the short-storm hold on ST-F-009 and ST-F-032, so both runs are the run a1p7
// tells the student to make, a Long (three-day) storm. Was (round 2): a vi.mock of INTRO_TRIADS with fixture row IF-X1
// (the same signs), run 2 a one-day storm. Round 3, Q3: one case for the runs point at a prescribed setting.
// Plan 030 round 4 (named edit of this branch's own test; docs/completion/030-R4.md Part 3): IF-4 is WITHDRAWN (the
// owner: "still a pretty weak triad"); the walk runs on round 4's TOP-RANKED real row IF-5 (PROPOSED: ST-FI-001 /
// ST-FI-003 / ST-F-009; two intro-only statements, approved by the owner as Q2-M1 and Q2-G1, and ST-F-009 under its
// intro-only condition, hold none), the first of flood's a1 rows in the generated INTRO_TRIADS (IF-5, IF-6, IF-7 on
// a1p7; IF-8 on a2p1). Run 2 (heavy, Long) shows ST-FI-001 and ST-FI-003 (true) and ST-F-009 (false): the selection's
// target is ST-FI-001, the first true sign it settles. Was: IF-4, target ST-F-032. The pick now opens the card on an
// intro-only statement.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { EvidenceRecord } from "../evidence/record";
import { recordSignPick } from "../evidence/sign-pick";
import { HEAVY_LONG, LiveRecord, curveSeries } from "../engine/external/flood-situations.testkit";
import { INTRO_TRIADS } from "@hazbot/contracts";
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
// Round 4: the top-ranked row (the name IF1 is kept for the cases below).
const IF1 = ["ST-FI-001", "ST-FI-003", "ST-F-009"];
const ROW_ID = "IF-5";
const introWords = (id: string) => INTRO_STATEMENTS.find((s) => s.id === id)!.words;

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
  // Plan 031 iteration 3 (named edit): the stable anchor unit N gives it (features/saved-runs.ts).
  save.dataset.anchor = "runs:save";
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
  const run = (storm: number, restart = true, setup: { rain?: string } = {}, series = LONG) => {
    sync();
    if (restart && starts().length > 0) r.restart();
    r.start({ storm, ...setup });
    r.ev("TimeSliderChanged", { value: 10 });
    r.end(series);
    sync();
  };
  return { r, g, ctx, card, chooser, debug, decisions, starts, closes, save, run, quiet, sync };
}
const showSigns = (g: ReturnType<typeof gate>) => g.requests.filter((q) => q.action.type === "showSigns").map((q) => (q.action as unknown as { signs: { idea: string }[] }).signs.map((s) => s.idea));
const pointsAt = (es: readonly EvidenceEntry[]) => es.filter((e) => e.kind === "action-dispatched" && e.action.type === "pointAt").map((e) => ((e as { action: unknown }).action as { target: { id: string } }).target.id);

describe("plan 030 U7 + U8: the intro sequence, end to end on a1p7", () => {
  // Plan 031 iteration 3, I3-F2 (named edit): run 1's close brings the save point at runs:save (not the runs point at Start); run 2's
  // close the save point again; a save drops it. Was: R-intro-runs at Start after run 1, the save point after run 2.
  it("I3-F2: run 1 -> R-intro-save at runs:save; run 2 -> R-intro-save again; a save drops it; quiet -> ONE showSigns with IF-1's ideas, keyed by the saved run; not twice", async () => {
    const p = page(INTRO);
    expect(p.debug.introRefused).toBeUndefined();
    expect(p.debug.intro.rows).toEqual(["IF-5", "IF-6", "IF-7", "IF-8"]);

    // Run 1 closes: the runs point, delivered at the quiet moment (a wordless lookAt + pointAt at Start).
    p.run(3);
    await p.quiet(30_000);
    expect(p.decisions()).toContain(`R-intro-save:${p.closes()[0]} delivered`);
    expect(pointsAt(p.r.entries())).toEqual(["runs:save"]);

    // Run 2 closes having shown ST-FI-001 and ST-FI-003 (true signs of IF-5): the save point is raised (pending: the quiet interval has not passed) ...
    p.run(3);
    const pending = (p.debug.floodChooser.status() as { pending: number }).pending;
    expect(pending).toBeGreaterThan(0);
    // ... and the student saves run 2 inside the quiet interval: dropped.
    const run2 = p.starts()[1]!;
    p.save(run2);
    expect(p.decisions()).toContain(`R-intro-save:${p.closes()[1]} suppressed: did it unaided first (a save)`);
    expect(pointsAt(p.r.entries())).toEqual(["runs:save"]);

    // The quiet moment: ONE showSigns with IF-1's three ideas, in order, the intro triad ahead of the run's R-card.
    await p.quiet(30_000);
    expect(showSigns(p.g)).toEqual([IF1]);
    const support = p.r.entries().find((e) => e.kind === "support" && (e.decisionKey ?? "").startsWith("intro:"))!;
    expect(support).toMatchObject({ kind: "support", decisionKey: `intro:${ROW_ID}:run:walk:${run2}`, target: "ST-FI-001", intent: "compare", ladderRung: 6, source: "rules", presenter: "sibling" });
    const show = p.g.requests.find((q) => q.action.type === "showSigns")!.action as unknown as { signs: { idea: string; text: string }[] };
    expect(show.signs.map((s) => s.text)).toEqual([introWords("ST-FI-001"), introWords("ST-FI-003"), FLOOD_STATEMENTS.find((s) => s.id === "ST-F-009")!.words]);
    expect(p.decisions().some((d) => /^R-intro-triad:\d+ delivered$/.test(d))).toBe(true);
    // Plan 030 BR2 (named edit; was: an R-card "suppressed: budget: one card already this run"): ordinary cards are held
    // while the intro sequence is live, so no R-card is decided at all before the intro triad is answered.
    expect(p.decisions().filter((d) => /^R-(card|revisit|triad|prove):/.test(d))).toEqual([]);

    // The pick opens the card with the support; the answer takes the support up.
    const shownSeq = p.r.entries().filter((e) => e.kind === "action-dispatched" && e.action.type === "showSigns").at(-1)!.seq;
    // Round 4: the pick of an intro-only statement's sign (ST-FI-001, chick's) opens the card on it, in its approved words.
    recordSignPick(p.r.record, { sibling: "chick", slot: 0, idea: "ST-FI-001", text: introWords("ST-FI-001"), shownSeq });
    expect(p.r.entries().filter((e) => e.kind === "statement").at(-1)).toMatchObject({ statementId: "ST-FI-001", words: introWords("ST-FI-001"), supportSeq: support.seq, response: null });
    expect(JSON.stringify(p.debug.statement.card())).toContain(introWords("ST-FI-001"));

    // Not twice: a further run and a further save: no second showSigns of IF-1.
    p.run(3);
    p.save(p.starts()[2]!);
    await p.quiet(60_000);
    expect(showSigns(p.g)).toEqual([IF1]);
    p.chooser.dispose();
  });

  // Plan 030 BR (new case; the first browser run found it): with ask=1 (flood's profile), the card of an intro-only
  // statement picked from the intro triad offers the run picker, so the student can cite the saved run. Before: the card
  // took ST-FI-001 for a statement no run can bear on (it is in no claims map) and recorded Agree at once as uncited,
  // "cannot-show", with no picker.
  it("BR: with ask=1, Agree on the picked intro-only statement opens the run picker; citing the saved run records it", async () => {
    const p = page(`${INTRO}&ask=1`);
    p.run(3);
    await p.quiet(30_000);
    p.run(3);
    const run2 = p.starts()[1]!;
    p.save(run2);
    await p.quiet(30_000);
    expect(showSigns(p.g)).toEqual([IF1]);
    const shownSeq = p.r.entries().filter((e) => e.kind === "action-dispatched" && e.action.type === "showSigns").at(-1)!.seq;
    recordSignPick(p.r.record, { sibling: "chick", slot: 0, idea: "ST-FI-001", text: introWords("ST-FI-001"), shownSeq });
    const card = document.querySelector<HTMLElement>('[data-testid="statement-card"]')!;
    expect(card.querySelector('[data-testid="statement-card-text"]')!.textContent).toBe(introWords("ST-FI-001"));
    card.querySelector<HTMLButtonElement>('[data-testid="statement-agree"]')!.click();
    // No uncited answer; the picker is shown, and it offers the saved run 2.
    expect(p.r.entries().filter((e) => e.kind === "statement" && e.statementId === "ST-FI-001" && e.response !== null)).toEqual([]);
    const cite = card.querySelector<HTMLElement>('[data-testid="statement-cite"]')!;
    expect(cite.hidden).toBe(false);
    const select = card.querySelector<HTMLSelectElement>('[data-testid="statement-run"]')!;
    const values = [...select.options].map((o) => o.value).filter((v) => v !== "");
    expect(values.length).toBeGreaterThan(0);
    select.value = values.at(-1)!;
    select.dispatchEvent(new Event("change"));
    card.querySelector<HTMLButtonElement>('[data-testid="statement-use-run"]')!.click();
    const answer = p.r.entries().filter((e) => e.kind === "statement" && e.statementId === "ST-FI-001" && e.response === "agree").at(-1) as unknown as Record<string, unknown>;
    expect(answer).toBeDefined();
    expect(JSON.stringify(answer)).not.toContain("cannot-show");
    // Run 2 (the saved run) is the student's second run on the page: cited as run 2.
    expect(answer).toMatchObject({ response: "agree", evidence: [{ kind: "run", run: 2 }], supportSeq: expect.any(Number) });
    p.chooser.dispose();
  });

  // Plan 030 BR2 (new cases; the owner on the first browser run: ordinary cards wait until the intro triad is answered;
  // the counterclaim's hold is pinned in engine/external/flood-intro-br2.test.ts).
  it("BR2: while the intro sequence is live no ordinary card is decided; after the intro triad is answered, the next run's card is", async () => {
    const p = page(`${INTRO}&ask=1`);
    p.run(3);
    await p.quiet(30_000);
    p.run(3);
    await p.quiet(5_000);
    const run2 = p.starts()[1]!;
    p.save(run2);
    await p.quiet(30_000);
    expect(showSigns(p.g)).toEqual([IF1]);
    const held = () => p.decisions().filter((d) => /^R-(card|revisit|triad|prove):/.test(d));
    expect(held()).toEqual([]);
    // The pick and the answer (Agree citing run 2).
    const shownSeq = p.r.entries().filter((e) => e.kind === "action-dispatched" && e.action.type === "showSigns").at(-1)!.seq;
    recordSignPick(p.r.record, { sibling: "chick", slot: 0, idea: "ST-FI-001", text: introWords("ST-FI-001"), shownSeq });
    const card = document.querySelector<HTMLElement>('[data-testid="statement-card"]')!;
    card.querySelector<HTMLButtonElement>('[data-testid="statement-agree"]')!.click();
    const select = card.querySelector<HTMLSelectElement>('[data-testid="statement-run"]')!;
    select.value = [...select.options].map((o) => o.value).filter((v) => v !== "").at(-1)!;
    select.dispatchEvent(new Event("change"));
    card.querySelector<HTMLButtonElement>('[data-testid="statement-use-run"]')!.click();
    await p.quiet(5_000);
    expect(held()).toEqual([]);
    // Run 3 after the answer: the prior paradigm resumes (an ordinary card is decided at its moment).
    p.run(3);
    await p.quiet(30_000);
    expect(p.decisions().some((d) => /^R-card:\d+ /.test(d))).toBe(true);
    p.chooser.dispose();
  });

  // Plan 030 BR4 (new case; the owner's BR3-budget "follow", "Yes: intro moves do not count against the limit";
  // evidence/intro-sequence.ts INTRO_MOVES_USE_VISIT_CAP): the runs point, the save point and the intro triad are outside
  // the visit's cap of moves, so the card that follows the answered intro triad on the same visit is DELIVERED. Runs
  // here are not watched (no time-slider move), so display points take moves too, as in the browser (030-BR2-shots/07:
  // run 3's card "suppressed: budget: the visit's cap of moves already reached" before this answer).
  it("BR4: after the intro triad is answered, the next run's ordinary card is delivered on the same visit (intro moves are outside the visit's cap)", async () => {
    const p = page(`${INTRO}&ask=1`);
    const unwatched = () => {
      p.sync();
      if (p.starts().length > 0) p.r.restart();
      p.r.start({ storm: 3 });
      p.r.end(LONG);
      p.sync();
    };
    unwatched();
    await p.quiet(30_000);
    unwatched();
    // The student waits before saving: the save point is delivered too.
    await p.quiet(30_000);
    expect(pointsAt(p.r.entries())).toContain("runs:save");
    p.save(p.starts()[1]!);
    await p.quiet(30_000);
    expect(showSigns(p.g)).toEqual([IF1]);
    const shownSeq = p.r.entries().filter((e) => e.kind === "action-dispatched" && e.action.type === "showSigns").at(-1)!.seq;
    recordSignPick(p.r.record, { sibling: "chick", slot: 0, idea: "ST-FI-001", text: introWords("ST-FI-001"), shownSeq });
    const card = document.querySelector<HTMLElement>('[data-testid="statement-card"]')!;
    card.querySelector<HTMLButtonElement>('[data-testid="statement-agree"]')!.click();
    const select = card.querySelector<HTMLSelectElement>('[data-testid="statement-run"]')!;
    select.value = [...select.options].map((o) => o.value).filter((v) => v !== "").at(-1)!;
    select.dispatchEvent(new Event("change"));
    card.querySelector<HTMLButtonElement>('[data-testid="statement-use-run"]')!.click();
    await p.quiet(5_000);
    unwatched();
    const run3 = p.starts()[2]!;
    await p.quiet(30_000);
    const after = p.decisions().filter((d) => /^R-card:(\d+) /.test(d) && Number(/^R-card:(\d+)/.exec(d)![1]) > run3);
    // Before the answer the visit delivered four moves (a display point, the runs point, the save point, the intro
    // triad: D4 maxVisitMoves); only the display point is under the cap now. Run 3's first card is delivered (the run's
    // one card; a second claim's card of the same run is still suppressed by the run's budget, unchanged).
    expect(p.decisions().filter((d) => / delivered$/.test(d) && !d.startsWith("R-card")).map((d) => d.replace(/:\d+/, ""))).toEqual(["R-display delivered", "R-intro-save delivered", "R-intro-save delivered", "R-intro-triad delivered"]);
    expect(after[0]).toMatch(/^R-card:\d+ delivered$/);
    expect(p.decisions().filter((d) => d.endsWith("budget: the visit's cap of moves already reached"))).toEqual([]);
    p.chooser.dispose();
  });

  it("BR2: with intro off, the same first run decides the ordinary card (unchanged)", async () => {
    const p = page(`${BASE}&ask=1`);
    p.run(3);
    await p.quiet(30_000);
    expect(p.decisions().some((d) => /^R-card:\d+ /.test(d))).toBe(true);
    p.chooser.dispose();
  });

  // Plan 030 BR2 (new case; BR-save-point-aim): the intro point rings its control and clears the ring before going home.
  // Plan 031 iteration 3, I3-F2 (named edit): the point after run 1 is the save point; the shape (look, point, ring, hold, clear, home) is
  // unchanged. Was: the runs point at Start.
  it("BR2 / I3-F2: the save point is lookAt, pointAt and a ring (pulse) on runs:save; after the hold, clearPulse then goHome", async () => {
    const p = page(INTRO);
    p.run(3);
    await p.quiet(30_000);
    const acts = () => p.g.requests.map((q) => { const a = q.action as { type: string; target?: { id?: string }; anchor?: string }; return `${a.type}${a.target?.id ? ` ${a.target.id}` : ""}${a.anchor ? ` ${a.anchor}` : ""}`; });
    const i = acts().indexOf("pointAt runs:save");
    expect(acts().slice(i - 1, i + 2)).toEqual(["lookAt runs:save", "pointAt runs:save", "pulse runs:save"]);
    await p.quiet(15_000);
    const j = acts().indexOf("clearPulse");
    expect(acts().slice(j, j + 2)).toEqual(["clearPulse", "goHome"]);
    p.chooser.dispose();
  });

  it("not during a run: a save, then a Start at once -> nothing while the run plays; the triad comes at its close's quiet moment", async () => {
    const p = page(INTRO);
    p.run(3);
    await p.quiet(30_000);
    p.run(3);
    p.save(p.starts()[1]!);
    // Run 3 starts at once and plays (the triad is due only once no run blocks a card).
    p.r.restart().start({ storm: 3 });
    p.r.ev("TimeSliderChanged", { value: 10 });
    await p.quiet(40_000);
    expect(showSigns(p.g)).toEqual([]);
    p.r.end(LONG);
    await p.quiet(30_000);
    expect(showSigns(p.g)).toEqual([IF1]);
    p.chooser.dispose();
  });

  // Plan 031 iteration 7 (the owner's live report, 2026-12-15: "Family still leaves very quickly, before I have a chance to
  // click a sign"; the record of that visit: showSigns, then 2.9 s later a SimulationMouseEnter, and at the same
  // millisecond uptake "superseded" and familyLeave, the run being PAUSED past its peak, not ended).
  it("a triad shown at a pause past the peak stays through pointer moves over the simulation; the resume takes it away", async () => {
    const p = page(INTRO);
    p.run(3);
    await p.quiet(30_000);
    p.sync();
    p.r.restart();
    p.r.start({ storm: 3 }).pause(138, LONG);
    p.save(p.starts()[1]!);
    await p.quiet(40_000);
    expect(showSigns(p.g)).toEqual([IF1]);
    const leaves = () => p.g.requests.filter((q) => q.action.type === "familyLeave" || q.action.type === "lowerSigns").length;
    const uptakes = () => p.r.entries().filter((e) => e.kind === "uptake").length;
    const [l0, u0] = [leaves(), uptakes()];
    p.r.ev("SimulationMouseEnter", { clientX: 110, clientY: 8 });
    p.r.ev("SimulationMouseLeave", { clientX: 208, clientY: -27 });
    await p.quiet(5_000);
    expect(leaves()).toBe(l0);
    expect(uptakes()).toBe(u0);
    expect(p.debug.intro.showing()).not.toBeNull();
    p.r.resume();
    await p.quiet(2_000);
    expect(leaves()).toBeGreaterThan(l0);
    p.chooser.dispose();
  });

  it("without intro=1: nothing of the sequence (no intro decision, no point at page:save-run, no intro support, no intro showSigns)", async () => {
    const p = page(BASE);
    expect(p.debug.intro).toBeUndefined();
    p.run(3);
    await p.quiet(30_000);
    p.run(3);
    p.save(p.starts()[1]!);
    await p.quiet(30_000);
    expect(p.decisions().filter((d) => d.startsWith("R-intro"))).toEqual([]);
    expect(pointsAt(p.r.entries())).not.toContain("runs:save");
    expect(p.r.entries().some((e) => e.kind === "support" && (e.decisionKey ?? "").startsWith("intro:"))).toBe(false);
    expect(showSigns(p.g)).toEqual([]);
    p.chooser.dispose();
  });

  // Plan 030 round 3, Q1: the row is the real authored one (no fixture), and intro=1 is no longer refused on flood.
  // Round 4 (named edit; was: [IF-4] only): IF-4 is withdrawn; IF-5 (ranked first), IF-6, IF-7 on a1p7 and IF-8 on a2p1.
  // Plan 030, "Owner's answers on round 4" (named edit; was: all four PROPOSED): IF-5 to IF-8 are APPROVED.
  it("the rows are flood's authored round-4 rows from the generated table (IF-5 first), and intro=1 with drafts=1 mounts on a1p7", () => {
    // Plan 030 EP (named edit; was over every generated row): flood's rows (evo's IE-1 to IE-3 follow them in the table).
    expect(INTRO_TRIADS.filter((r) => r.curriculum === "geo-flood-678").map((r) => [r.id, r.status, r.pages])).toEqual([["IF-5", "APPROVED", ["a1p7"]], ["IF-6", "APPROVED", ["a1p7"]], ["IF-7", "APPROVED", ["a1p7"]], ["IF-8", "APPROVED", ["a2p1"]]]);
    expect(INTRO_TRIADS[0]!.signs).toEqual(IF1);
    const p = page(INTRO);
    expect(p.debug.introRefused).toBeUndefined();
    expect(p.debug.intro.rows).toEqual(["IF-5", "IF-6", "IF-7", "IF-8"]);
  });

  // Plan 030 round 3, Q3 (the owner's R2-Q3): a run at the load values that floods nothing -> the runs point is at the
  // Amount of Rain control (a1p7 prescribes heavy rain), wordless, not at Start.
  // Plan 031 iteration 3, I3-F2 (named edit): a run that flooded nothing brings the save point too (R-intro-runs and its point at a
  // prescribed setting are retired). Was: the runs point at Amount of Rain.
  it("I3-F2: a run that flooded nothing (medium rain, medium storm): the save point, not a point at Amount of Rain or Start", async () => {
    const p = page(INTRO);
    p.run(2, true, { rain: "medium" }, curveSeries({ from: 0, peakHour: 1, until: 2, peak: 0 }, 337));
    await p.quiet(30_000);
    expect(p.decisions()).toContain(`R-intro-save:${p.closes()[0]} delivered`);
    expect(pointsAt(p.r.entries())).toEqual(["runs:save"]);
    expect(p.g.requests.some((q) => q.action.type === "say" || q.action.type === "setPrompt")).toBe(false);
    p.chooser.dispose();
  });

  // Plan 030, "Owner's answers on round 4" (named edit; was: without drafts=1 refused, "every row PROPOSED"): the four
  // rows are APPROVED, so intro=1 now mounts without drafts=1; the drafts refusal itself is pinned on fixture rows
  // (evidence/intro-sequence.test.ts introEligibleRows).
  it("refusals: intro=1 without drafts=1 now mounts (the rows are APPROVED); without triads=1 it is refused", () => {
    const nd = page(INTRO.replace("&drafts=1", ""));
    expect(nd.debug.introRefused).toBeUndefined();
    expect(nd.debug.intro.rows).toEqual(["IF-5", "IF-6", "IF-7", "IF-8"]);
    nd.chooser.dispose();
    document.body.replaceChildren((app = document.createElement("div")));
    expect(page(INTRO.replace("&triads=1", "")).debug.introRefused).toBe("intro=1 is refused: the intro triad is put up by the family: it needs triads=1 with family= (and statements=1)");
  });

  it("BUDGET (the owner's round-2 answers IT-budget yes and IF-budget exempt): the run's card and both points delivered before the save fill the visit's cap of four moves; the intro triad goes through anyway at the quiet moment after the save", async () => {
    const p = page(INTRO);
    p.run(3);
    await p.quiet(30_000);
    p.run(3);
    // The student waits: run 2's card and the save point are delivered (the save point at page:save-run).
    await p.quiet(30_000);
    expect(pointsAt(p.r.entries())).toContain("runs:save");
    p.save(p.starts()[1]!);
    await p.quiet(30_000);
    // Moves this visit: run 1's card and runs point, run 2's card and save point = D4 maxVisitMoves (4). Round 1 held
    // the triad here ("budget: the visit's cap of moves already reached") until the next visit; the owner chose
    // "Let the intro triad through anyway" (IF-budget), so it is delivered on this visit.
    expect(p.decisions().filter((d) => d.startsWith("R-intro"))).toEqual([
      // I3-F2 (named edit): the first nudge is the save point (was R-intro-runs).
      `R-intro-save:${p.closes()[0]} delivered`,
      `R-intro-save:${p.closes()[1]} delivered`,
      expect.stringMatching(/^R-intro-triad:\d+ delivered$/),
    ]);
    expect(showSigns(p.g)).toEqual([IF1]);
    p.chooser.dispose();
  });
});
