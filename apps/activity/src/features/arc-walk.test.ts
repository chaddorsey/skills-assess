// @vitest-environment jsdom
// Plan 030, Part C (docs/plans/2026-12-10-030-intro-triads-investigation.md C3; docs/completion/030-C.md): ONE synthetic
// flood student walked across FIVE model pages with intro=1, end to end on the page's mounts: the real flood card with
// its intro poser (mountFloodStatement), the real situations chooser (mountFloodChooser: situations, scheduler, source)
// with the real intro presenter and the real arc presenter (features/arc.ts), driven LIVE under vi's fake clock, on
// SYNTHETIC records (unit F2's LiveRecord curves, not captured runs). One record across the pages: at each page change
// the page's mounts are disposed, the record's rung moves on (as the page-change control's), and the next page's mounts
// replay the record so far (as a page load does).
//
// Stand-ins (as the intro walk's): the shelf's "Save this run", the card's "Test this" (features/claim-test.ts, mounted
// by main.ts with the notebook's claim cards) and the words box (features/words-box.ts, mounted by main.ts) are one
// element each with the real test id; a card answer is the record's posing + answer (the testkit's `cited`/`stance`),
// and an adaptation is "Test this"'s own plan (evidence/claims.ts planTestClaim), as its Save appends it.
//
// The walk (FLOOD_PAGE_ORDER: a1p7, a2p1, a2p6, a3p4, a4p5):
//  page 1 (a1p7, stage 1): two runs, a save, the intro triad IF-5 (APPROVED) put up: ONE showSigns.
//  page 2 (a2p1, stage 1): a run; the intro sequence of activity a2 (IF-8) may nudge; no adapt or author point.
//  page 3 (a2p6, stage 2): NOTHING of the intro sequence; answered ST-F-001 citing run 1, run 2 shows it again, answered
//          again -> the wordless point at "Test this" (page:test-this). The student adapts it (prompted), then adapts two
//          more statements answered without any point (unprompted).
//  page 4 (a3p4, stage 2): with two unprompted adaptations the page behaves as stage 3 (the early trigger): a run that
//          shows none of the student's statements -> the wordless point at the words box (page:words).
//  page 5 (a4p5, stage 3): the same point by page: a run that shows none of the student's statements, nothing written.
// Never a word: no `say`, no `setPrompt`.
import type { ActionRequest, EvidenceEntry } from "@hazbot/contracts";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { EvidenceRecord } from "../evidence/record";
import { planTestClaim } from "../evidence/claims";
import { HEAVY_LONG, LiveRecord, cited, curveSeries, stance } from "../engine/external/flood-situations.testkit";
import { floodAdapter } from "../sims/flooding-model/adapter";
import { createSurface } from "../surface";
import type { Actions } from "./actions";
import { mountFloodChooser } from "./engine";
import { mountFloodStatement } from "./flood-statement";
import type { StatementFamily } from "./statement";

const LONG = curveSeries(HEAVY_LONG, 337);
const DRY = curveSeries({ from: 0, peakHour: 1, until: 2, peak: 0 }, 337);
const search = (page: string, intro = true) => `?sim=flooding-model&page=${page}&claims=1&statements=1&facts=1&tiers=1&situations=1&family=1&triads=1${intro ? "&intro=1" : ""}`;
const IF5 = ["ST-FI-001", "ST-FI-003", "ST-F-009"];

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
const standIn = (tag: string, testid: string) => {
  const el = document.createElement(tag);
  el.dataset.testid = testid;
  document.body.append(el);
};

let app: HTMLElement;
beforeEach(() => {
  document.body.replaceChildren();
  app = document.createElement("div");
  document.body.append(app);
  standIn("button", "saved-runs-save-run");
  standIn("button", "statement-test");
  standIn("fieldset", "flood-words");
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
});
afterEach(() => vi.useRealTimers());

function student(intro = true) {
  const r = new LiveRecord("a1p7", "walk");
  const clock = r as unknown as { t: number };
  const g = gate(r.record);
  const sync = () => vi.setSystemTime(clock.t);
  let page = "a1p7";
  let debug: Record<string, any> = {};
  let chooser: { dispose(): void } | null = null;
  const mount = () => {
    sync();
    debug = {};
    const ctx = { sim: floodAdapter as never, surface: createSurface(app), debug: debug as never };
    const card = mountFloodStatement(ctx, r.record, page, search(page, intro), { siblings: ["chick", "crocodile", "rabbit"], dispatch: g.dispatch } as StatementFamily);
    chooser = mountFloodChooser(ctx, g.actions, page, search(page, intro), card)!;
  };
  mount();
  const go = (next: string) => {
    chooser?.dispose();
    app.replaceChildren();
    page = next;
    r.rung(next);
    mount();
  };
  const quiet = async (ms: number) => {
    sync();
    for (let k = 0; k < ms / 1000; k++) {
      vi.advanceTimersByTime(1000);
      await flush();
    }
    clock.t = Date.now();
  };
  const startsHere = () => r.entries().filter((e) => e.kind === "student-event" && e.name === "SimulationStarted" && e.rung === page).map((e) => e.seq);
  // The run's ordinal in the record (the card's evidence names runs by ordinal).
  const ordinal = () => r.entries().filter((e) => e.kind === "student-event" && e.name === "SimulationEnded").length;
  const run = (series = LONG) => {
    sync();
    if (r.entries().some((e) => e.kind === "student-event" && e.name === "SimulationStarted")) r.restart();
    r.start({ storm: 3 });
    r.ev("TimeSliderChanged", { value: 10 });
    r.end(series);
    sync();
  };
  const save = (startedSeq: number) => {
    sync();
    r.record.append({ kind: "saved", item: `run:walk:${startedSeq}`, itemKind: "run", sessionId: "walk", startedSeq, pausedSeq: null, page, pieces: ["picture"], reproducible: false, reason: "fixture", assistance: "unaided", supportSeq: null } as never);
  };
  const adapt = (from: string) => {
    sync();
    return r.record.append(planTestClaim(r.entries(), { text: `In my words: ${from}.`, from })!);
  };
  const decisions = (): string[] => (debug.floodChooser.decisions() as { decisionKey: string; outcome: string; why: string | null }[]).map((d) => `${d.decisionKey} ${d.outcome}${d.why ? `: ${d.why}` : ""}`);
  return { r, g, go, quiet, run, save, adapt, ordinal, startsHere, decisions, debug: () => debug, sync, dispose: () => chooser?.dispose() };
}
const pointsAt = (es: readonly EvidenceEntry[]) => es.filter((e) => e.kind === "action-dispatched" && e.action.type === "pointAt").map((e) => ((e as { action: unknown }).action as { target: { id: string } }).target.id);
const showSigns = (g: ReturnType<typeof gate>) => g.requests.filter((q) => q.action.type === "showSigns").map((q) => (q.action as unknown as { signs: { idea: string }[] }).signs.map((s) => s.idea));
const after = (es: readonly EvidenceEntry[], seq: number) => es.filter((e) => e.seq > seq);

describe("plan 030 Part C: the arc, one student across five model pages (intro=1)", () => {
  // Plan 031 unit M (M2, named edit; the owner, 2026-12-15: "Retire the nudge"): page 3 no longer raises the adapt point
  // (was: R-adapt delivered, a point at page:test-this); the student's adaptation there is therefore unprompted too.
  it("page 1 intro triad; page 3 nothing (R-adapt retired); page 4 the early author point after unprompted adaptations; page 5 the author point", async () => {
    const s = student();
    // ---- Page 1, a1p7 (stage 1): the intro triad.
    expect(s.debug().arc.stages).toEqual({ introPages: 2, adaptUntilPage: 4 });
    s.run();
    await s.quiet(30_000);
    s.run();
    s.save(s.startsHere()[1]!);
    await s.quiet(30_000);
    expect(showSigns(s.g)).toEqual([IF5]);
    expect(s.decisions().some((d) => /^R-(adapt|author):/.test(d))).toBe(false);

    // ---- Page 2, a2p1 (stage 1): no arc point.
    s.go("a2p1");
    s.run(DRY);
    await s.quiet(30_000);
    expect(s.decisions().some((d) => /^R-(adapt|author):/.test(d))).toBe(false);

    // ---- Page 3, a2p6 (stage 2): nothing of the intro sequence; the adapt point after a run that shows an answered statement.
    s.go("a2p6");
    const enter3 = s.r.entries().at(-1)!.seq;
    s.run();
    await s.quiet(30_000);
    cited(s.r, "ST-F-001", "agree", [s.ordinal()]);
    s.run();
    await s.quiet(30_000);
    const answer = cited(s.r, "ST-F-001", "agree", [s.ordinal()]);
    await s.quiet(30_000);
    expect(s.decisions().some((d) => d.startsWith(`R-adapt:${answer.seq}`))).toBe(false);
    expect(pointsAt(after(s.r.entries(), enter3))).toEqual([]);
    // Nothing intro on page 3: no intro decision, no intro support, no second showSigns.
    // (Decisions on earlier pages are replayed in this page's log: only those raised on page 3 count.)
    expect(s.decisions().filter((d) => d.startsWith("R-intro") && Number(/^[^:]+:(\d+)/.exec(d)![1]) > enter3)).toEqual([]);
    expect(after(s.r.entries(), enter3).some((e) => e.kind === "support" && (e.decisionKey ?? "").startsWith("intro:"))).toBe(false);
    expect(showSigns(s.g)).toEqual([IF5]);
    // The student adapts it, then two more statements answered (all unprompted: no point since plan 031 M2).
    s.adapt("ST-F-001");
    stance(s.r, "ST-F-009", "disagree");
    s.adapt("ST-F-009");
    stance(s.r, "ST-F-032", "agree");
    s.adapt("ST-F-032");

    // ---- Page 4, a3p4 (stage 2, early trigger): a run showing none of the student's statements -> the words box point.
    s.go("a3p4");
    const enter4 = s.r.entries().at(-1)!.seq;
    s.run(DRY);
    await s.quiet(30_000);
    const close4 = s.r.entries().filter((e) => e.kind === "student-event" && e.name === "SimulationEnded").at(-1)!.seq;
    expect(s.decisions()).toContain(`R-author:${close4} delivered`);
    expect(pointsAt(after(s.r.entries(), enter4))).toEqual(["page:words"]);

    // ---- Page 5, a4p5 (stage 3 by page): the same point, after a run that shows none of the student's statements.
    s.go("a4p5");
    const enter5 = s.r.entries().at(-1)!.seq;
    s.run(DRY);
    await s.quiet(30_000);
    const close5 = s.r.entries().filter((e) => e.kind === "student-event" && e.name === "SimulationEnded").at(-1)!.seq;
    expect(s.decisions()).toContain(`R-author:${close5} delivered`);
    expect(pointsAt(after(s.r.entries(), enter5))).toEqual(["page:words"]);

    // Wordless throughout.
    expect(s.g.requests.some((q) => q.action.type === "say" || q.action.type === "setPrompt")).toBe(false);
    s.dispose();
  });

  // Plan 031 M2 (named edit): no point is made on a2p6 now, so the one adaptation is unprompted; one is below the two the
  // early trigger needs. (The prompted reading of an older record is pinned in engine/external/flood-arc.test.ts.)
  it("the early trigger needs two adaptations: with only one, page 4 raises no author point", async () => {
    const s = student();
    s.go("a2p6");
    s.run();
    await s.quiet(30_000);
    cited(s.r, "ST-F-001", "agree", [s.ordinal()]);
    s.run();
    await s.quiet(30_000);
    cited(s.r, "ST-F-001", "agree", [s.ordinal()]);
    await s.quiet(30_000);
    s.adapt("ST-F-001");
    s.go("a3p4");
    s.run(DRY);
    await s.quiet(30_000);
    expect(s.decisions().filter((d) => d.startsWith("R-author"))).toEqual([]);
    s.dispose();
  });

  it("without intro=1: no arc presenter and no arc point on any of the pages", async () => {
    const s = student(false);
    expect(s.debug().arc).toBeUndefined();
    for (const p of ["a2p6", "a4p5"]) {
      s.go(p);
      s.run(DRY);
      await s.quiet(30_000);
    }
    expect(s.decisions().some((d) => /^R-(adapt|author):/.test(d))).toBe(false);
    expect(pointsAt(s.r.entries()).filter((t) => t === "page:test-this" || t === "page:words")).toEqual([]);
    s.dispose();
  });
});
