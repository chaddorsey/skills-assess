// @vitest-environment jsdom
// Plan 030 LB (docs/completion/030-LB.md; the owner's C-lab-pages = stage-2): the adapt point on a Lab page, end to end on
// the page's REAL mounts and the REAL rows path: the Lab card (mountFloodStatement over the Lab face), the words box and
// claim cards (mountFloodWords, notebook=1), the card's "Test this" (mountClaimTest), and the Lab's situations chooser
// (mountSituations -> engine/external/rows-situations.ts with the Lab's reader and the `arc` option, its arc reader
// sims/lab/facts/arc-reader.ts), driven under vi's fake clock on SYNTHETIC Lab records (every value invented; the reads
// pass evidence/time-course.ts as the page's).
//
// Plan 030 LB2 (docs/completion/030-LB2.md; the owner's round-8 answers LB-bring-back = run-end, LB-default =
// after-bring-back, LB-budget = exempt). Named edits: LB's walks put the card up a second time by the card's debug
// `pose` and answered twice; that handle is gone from every walk here. Now:
//  - the moment is the Lab run's END: a run that shows again a statement the student answered before it, at its span's
//    close (Reset), with ONE answer, the one the student gave to the card the rules (R-lab-card) posed;
//  - the switches are the Lab's DEFAULTS PROFILE as main.ts merges it (defaults.ts mergeDefaults, profile on, nothing in
//    the address): intro=1 is in it; `intro=0` in the address turns it off; with the profile off and no intro, nothing.
//
// a3p2 walk: run 1 shows ST-F-035 (a moment read), Reset -> R-lab-card poses ST-F-035; the student agrees citing run 1;
// run 2 shows it again; Reset ends run 2 -> R-adapt: Hazbot's wordless point at "Test this" on ST-F-035's card (lookAt,
// pointAt, pulse at page:test-this, then clearPulse, goHome). Run 2 NOT showing it: nothing. intro=0: nothing.
import { LAB_TEMPLATE_HIGH, type ActionRequest, type LabStateRead, type StreamEvent } from "@hazbot/contracts";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createRecord, type EvidenceRecord } from "../evidence/record";
import { createMemoryStore } from "../evidence/store";
import { labTimeCourseDraft } from "../evidence/time-course";
import { labAdapter } from "../sims/lab/adapter";
import { labRunLifecycle } from "../sims/lab/run-lifecycle";
import { createSurface } from "../surface";
import type { Actions } from "./actions";
import { mountClaimTest } from "./claim-test";
import { mountFloodChooser } from "./engine";
import { mountFloodStatement } from "./flood-statement";
import { mountFloodWords } from "./flood-words";
import { citedDraft } from "./statement";
import { mergeDefaults } from "../defaults";

const PERM = "state/low-res/permeability.json";
const ev = (name: string, data: unknown = null): StreamEvent => ({ name, data, at: 0 });
const perm = (ticks: number, farm: number, pavement: number): LabStateRead => ({ ticks, template: PERM, bankColumns: null, saturatedBankColumns: null, standingBankColumns: null, riverTopY: null, farmStanding: farm, pavementStanding: pavement, bankRainInRiver: null });
const SETUP = { rainProbability: 0.5 };
const HIGH_SETUP = { rainProbability: 0.5, template: LAB_TEMPLATE_HIGH };
const wt = (ticks: number, standing: number): LabStateRead => ({ ticks, template: LAB_TEMPLATE_HIGH, bankColumns: 253, saturatedBankColumns: standing + 3, standingBankColumns: standing, riverTopY: -21, farmStanding: null, pavementStanding: null, bankRainInRiver: 0 });
// "default": the Lab's defaults profile merged into a bare address (profile on, as a student's page); "0": the same with
// intro=0 in the address; "off": the profile off and the switches by hand without intro (LB's intro-absent case).
type Intro = "default" | "0" | "off";
const search = (intro: Intro, page = "a3p2"): string =>
  intro === "off" ? `?sim=lab&page=${page}&claims=1&statements=1&facts=1&tiers=1&situations=1&notebook=1` : mergeDefaults(`?sim=lab&page=${page}${intro === "0" ? "&intro=0" : ""}`, "lab", { on: true, source: "build" }).search;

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
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
  vi.setSystemTime(1_796_700_000_000);
});
afterEach(() => vi.useRealTimers());

function labStudent(intro: Intro, page = "a3p2") {
  const r = createRecord({ store: createMemoryStore([], "lab"), now: () => Date.now(), sessionId: "lab-arc", runLifecycle: labRunLifecycle });
  r.setRung(page);
  const g = gate(r);
  const debug: Record<string, any> = {};
  const surface = createSurface(app);
  const ctx = { sim: labAdapter as never, surface, debug: debug as never, frame: null, host: null };
  const words = mountFloodWords(ctx as never, r, page, search(intro, page));
  const card = mountFloodStatement(ctx as never, r, page, search(intro, page))!;
  if (card.card && words?.cards) mountClaimTest({ search: search(intro, page), card: card.card, cards: words.cards, notebook: null, debug });
  const chooser = mountFloodChooser(ctx as never, g.actions, page, search(intro, page), card);
  const quiet = async (ms: number) => {
    for (let k = 0; k < ms / 1000; k++) {
      vi.advanceTimersByTime(1000);
      await flush();
    }
  };
  // One span: Start, a moment read (when `shows`), Stop and a pause read, Reset.
  const run = (shows: boolean) => {
    vi.advanceTimersByTime(1000);
    const start = r.appendStreamEvent(ev("StartedModel", SETUP))!;
    if (shows) r.append(labTimeCourseDraft(start.seq, perm(295, 33, 170), "moment"));
    vi.advanceTimersByTime(1000);
    const stop = r.appendStreamEvent(ev("StoppedModel", SETUP))!;
    r.append(labTimeCourseDraft(stop.seq, shows ? perm(320, 30, 160) : perm(20, 1, 1), "pause"));
    vi.advanceTimersByTime(1000);
    r.appendStreamEvent(ev("ReloadedModel", SETUP));
  };
  // Plan 030 LB2: an a2p5 span at High (the template the student chose), with a read where water stands on a bank
  // (ST-F-034's and ST-F-044's condition); no menu event, so the Starting Water Level tour has something to show.
  const highRun = () => {
    vi.advanceTimersByTime(1000);
    const start = r.appendStreamEvent(ev("StartedModel", HIGH_SETUP))!;
    r.append(labTimeCourseDraft(start.seq, wt(1040, 2), "moment"));
    vi.advanceTimersByTime(1000);
    const stop = r.appendStreamEvent(ev("StoppedModel", HIGH_SETUP))!;
    r.append(labTimeCourseDraft(stop.seq, wt(1100, 4), "pause"));
    vi.advanceTimersByTime(1000);
    r.appendStreamEvent(ev("ReloadedModel", HIGH_SETUP));
  };
  // The student's Agree on the card, citing run `n` (the card's own controls).
  // Plan 031 unit H (H1, named edit): in the notebook's card flow the card's own Agree cites no run, and R-adapt reads only
  // an answer citing a run (evidence/arc-close.ts; flood-situations.ts adaptAt), so the cited Agree is written to the
  // record as a Change my mind session or an older record writes one (statement.ts citedDraft). Was: the card's picker
  // and "Use this run". The card-flow Agree itself raises no adapt point (docs/completion/031-H.md, an open decision).
  const agree = async (n: number) => {
    const root = document.querySelector<HTMLElement>('[data-testid="statement-card"]')!;
    const shown = card.card!.shown()!;
    expect(shown.runs).toContain(n);
    r.append(citedDraft(r.entries().find((e) => e.seq === shown.posedSeq)! as never, "agree", n));
    await flush();
    // Plan 030 LB2: with the Lab's profile (ask=1) "Why?" opens after the answer; the student skips it, as the browser
    // spec does (the point is held while "Why?" is open: features/arc.ts).
    root.querySelector<HTMLButtonElement>('[data-testid="statement-why-skip"]')?.click();
    await flush();
  };
  const decisions = (): string[] => ((debug.floodChooser?.decisions() ?? []) as { row: string; claim: string | null; outcome: string }[]).map((d) => `${d.row} ${d.claim} ${d.outcome}`);
  const answers = () => r.entries().filter((e) => e.kind === "statement" && e.response !== null) as unknown as { statementId: string; response: string; evidence: unknown[] }[];
  return { r, g, card, debug, quiet, run, highRun, agree, decisions, answers, chooser };
}
const arcActions = (g: ReturnType<typeof gate>) => g.requests.map((q) => [q.action.type, (q.action as { target?: { id?: string }; anchor?: string }).target?.id ?? (q.action as { anchor?: string }).anchor ?? null]);

describe("plan 030 LB2: the adapt point on the Lab's a3p2 (stage 2), by default, at the end of a run that shows an answered statement again", () => {
  it("the profile's switches: intro=1 is merged by default; intro=0 keeps it out", () => {
    expect(search("default")).toContain("&intro=1");
    expect(search("default")).toContain("&notebook=1");
    expect(search("0")).not.toContain("intro=1");
  });

  it("by default: answered once citing run 1, run 2 shows ST-F-035 again and ENDS (Reset) -> the point at Test this on ST-F-035's card; no second posing, no debug handle", async () => {
    const s = labStudent("default");
    expect(s.debug.arc.stages).toEqual({ introPages: 2, adaptUntilPage: 4, places: { a2p5: "a2p6", a3p2: "a3p4" } });
    expect(s.debug.introRefused).toMatch(/has no intro triads \(K18\); nothing of the intro sequence is mounted \(the arc's points are/);
    expect(s.debug.arcRefused).toBeUndefined();
    s.run(true);
    await s.quiet(30_000);
    expect(s.decisions()).toEqual(["R-lab-card ST-F-035 delivered"]);
    expect(document.querySelector<HTMLElement>('[data-testid="statement-card"]')!.dataset.statement).toBe("ST-F-035");
    await s.agree(1);
    expect(s.answers().map((a) => [a.statementId, a.response, a.evidence])).toEqual([["ST-F-035", "agree", [{ kind: "run", run: 1 }]]]);
    // "Test this" is on the answered card.
    expect(document.querySelector('[data-testid="statement-card"] [data-testid="statement-test"]')).not.toBeNull();
    await s.quiet(30_000);
    // Answered, no later run yet: no point.
    expect(s.decisions().filter((d) => d.startsWith("R-adapt"))).toEqual([]);
    s.run(true);
    await s.quiet(30_000);
    expect(s.decisions()).toEqual(["R-lab-card ST-F-035 delivered", "R-adapt ST-F-035 delivered"]);
    // Exactly one answer, and one posing (the rules'): nothing put the statement up again.
    expect(s.answers()).toHaveLength(1);
    expect(s.r.entries().filter((e) => e.kind === "statement" && e.response === null)).toHaveLength(1);
    // Raised at run 2's close (its Reset), not at an answer.
    const key = (s.debug.floodChooser.decisions() as { row: string; decisionKey: string }[]).find((d) => d.row === "R-adapt")!.decisionKey;
    expect(s.r.entries().find((e) => e.seq === Number(key.split(":")[1]))).toMatchObject({ kind: "student-event", name: "ReloadedModel" });
    // The wordless point, then (after its 10 s hold) home.
    expect(arcActions(s.g).slice(-5)).toEqual([["lookAt", "page:test-this"], ["pointAt", "page:test-this"], ["pulse", "page:test-this"], ["clearPulse", null], ["goHome", null]]);
    expect(s.debug.arc.carried().map((c: { row: string; statement?: string }) => c.row)).toEqual(["R-adapt"]);
    // The card whose "Test this" it rang is still ST-F-035's.
    expect(document.querySelector<HTMLElement>('[data-testid="statement-card"]')!.dataset.statement).toBe("ST-F-035");
    // Never a word.
    expect(s.g.requests.filter((q) => q.action.type === "say" || q.action.type === "setPrompt")).toEqual([]);
    s.chooser?.dispose();
  });

  it("by default, but run 2 does NOT show it (no moment, equal counts): no point", async () => {
    const s = labStudent("default");
    s.run(true);
    await s.quiet(30_000);
    await s.agree(1);
    s.run(false);
    await s.quiet(30_000);
    expect(s.decisions()).toEqual(["R-lab-card ST-F-035 delivered"]);
    expect(s.g.requests.filter((q) => (q.action as { target?: { id?: string } }).target?.id === "page:test-this")).toEqual([]);
    s.chooser?.dispose();
  });

  for (const intro of ["0", "off"] as const) {
    it(`${intro === "0" ? "intro=0 in the address" : "the profile off, no intro"}: the same walk, nothing of the arc (no arc handle, no R-adapt, no point)`, async () => {
      const s = labStudent(intro);
      expect(s.debug.arc).toBeUndefined();
      expect(s.debug.introRefused).toBeUndefined();
      s.run(true);
      await s.quiet(30_000);
      await s.agree(1);
      s.run(true);
      await s.quiet(30_000);
      expect(s.decisions()).toEqual(["R-lab-card ST-F-035 delivered"]);
      expect(s.g.requests.filter((q) => (q.action as { target?: { id?: string } }).target?.id === "page:test-this")).toEqual([]);
      s.chooser?.dispose();
    });
  }
});

describe("plan 030 LB2: on a2p5 through the page's real mount, the adapt point is outside the Lab's per-visit move budget (LB-budget = exempt)", () => {
  it("by default: run 1 at High (no menu) -> R-lab-card ST-F-034 and the Starting Water Level tour take the visit's two moves; answered; run 2 shows it again and ends -> R-adapt still delivered, its ring on ST-F-034's Test this", async () => {
    const s = labStudent("default", "a2p5");
    s.highRun();
    await s.quiet(60_000);
    expect(document.querySelector<HTMLElement>('[data-testid="statement-card"]')!.dataset.statement).toBe("ST-F-034");
    await s.agree(1);
    await s.quiet(30_000);
    s.highRun();
    await s.quiet(30_000);
    const d = s.decisions();
    // The visit's two moves (the card and the tour) were delivered before the point (LB's walk suppressed it here:
    // "budget: two moves already this visit").
    expect(d.filter((x) => x.endsWith("delivered"))).toEqual(["R-lab-card ST-F-034 delivered", "R-lab-tour ST-F-010 delivered", "R-adapt ST-F-034 delivered"]);
    expect(d.some((x) => x.startsWith("R-adapt") && x.includes("suppressed"))).toBe(false);
    expect(arcActions(s.g).filter(([, at]) => at === "page:test-this")).toEqual([["lookAt", "page:test-this"], ["pointAt", "page:test-this"], ["pulse", "page:test-this"]]);
    expect(s.answers()).toHaveLength(1);
    s.chooser?.dispose();
  });
});
