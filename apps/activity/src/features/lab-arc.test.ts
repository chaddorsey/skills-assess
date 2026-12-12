// @vitest-environment jsdom
// Plan 030 LB (docs/completion/030-LB.md; the owner's C-lab-pages = stage-2, C-adapt-when = as-built): the adapt point on a
// Lab page, end to end on the page's REAL mounts and the REAL rows path: the Lab card (mountFloodStatement over the Lab
// face), the words box and claim cards (mountFloodWords, notebook=1), the card's "Test this" (mountClaimTest), and the
// Lab's situations chooser (mountSituations -> engine/external/rows-situations.ts with the Lab's reader and the `arc`
// option, its arc reader sims/lab/facts/arc-reader.ts, R-adapt at the student's second answer: flood's rule), driven under
// vi's fake clock on SYNTHETIC Lab records (every value invented; the reads pass evidence/time-course.ts as the page's).
//
// The Lab has no row that brings an answered statement back (R-lab-card poses a claim only at the page's FIRST moment
// for it, and only before any answer; no row calls the card's revisit). So the second answer is made possible here as
// the browser spec makes it: the card's own `pose` (its debug handle) puts the statement up again. Row LB-bring-back in
// docs/completion/030-LB-rows.json asks the owner how the Lab should bring it back.
//
// a3p2 walk: run 1 shows ST-F-035 (a moment read), Reset -> R-lab-card poses ST-F-035; the student agrees citing run 1;
// run 2 shows it again, Reset; the card puts it up again; the student agrees citing run 2 -> R-adapt: Hazbot's wordless
// point at "Test this" on ST-F-035's card (lookAt, pointAt, pulse at page:test-this). With intro=0: nothing of it. With
// run 2 NOT showing it: nothing.
import type { ActionRequest, LabStateRead, StreamEvent } from "@hazbot/contracts";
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

const PERM = "state/low-res/permeability.json";
const ev = (name: string, data: unknown = null): StreamEvent => ({ name, data, at: 0 });
const perm = (ticks: number, farm: number, pavement: number): LabStateRead => ({ ticks, template: PERM, bankColumns: null, saturatedBankColumns: null, standingBankColumns: null, riverTopY: null, farmStanding: farm, pavementStanding: pavement, bankRainInRiver: null });
const SETUP = { rainProbability: 0.5 };
const search = (intro: "1" | "0" | null) => `?sim=lab&page=a3p2&claims=1&statements=1&facts=1&tiers=1&situations=1&notebook=1${intro === null ? "" : `&intro=${intro}`}`;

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

function labStudent(intro: "1" | "0" | null) {
  const r = createRecord({ store: createMemoryStore([], "lab"), now: () => Date.now(), sessionId: "lab-arc", runLifecycle: labRunLifecycle });
  r.setRung("a3p2");
  const g = gate(r);
  const debug: Record<string, any> = {};
  const surface = createSurface(app);
  const ctx = { sim: labAdapter as never, surface, debug: debug as never, frame: null, host: null };
  const words = mountFloodWords(ctx as never, r, "a3p2", search(intro));
  const card = mountFloodStatement(ctx as never, r, "a3p2", search(intro))!;
  if (card.card && words?.cards) mountClaimTest({ search: search(intro), card: card.card, cards: words.cards, notebook: null, debug });
  const chooser = mountFloodChooser(ctx as never, g.actions, "a3p2", search(intro), card);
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
  // The student's Agree on the card, citing run `n` (the card's own controls).
  const agree = async (n: number) => {
    const root = document.querySelector<HTMLElement>('[data-testid="statement-card"]')!;
    root.querySelector<HTMLButtonElement>('[data-testid="statement-agree"]')!.click();
    const select = root.querySelector<HTMLSelectElement>('[data-testid="statement-run"]')!;
    const option = [...select.options].find((o) => o.value !== "" && o.textContent?.includes(String(n)));
    select.value = option!.value;
    select.dispatchEvent(new Event("change"));
    root.querySelector<HTMLButtonElement>('[data-testid="statement-use-run"]')!.click();
    await flush();
  };
  const decisions = (): string[] => ((debug.floodChooser?.decisions() ?? []) as { row: string; claim: string | null; outcome: string }[]).map((d) => `${d.row} ${d.claim} ${d.outcome}`);
  const answers = () => r.entries().filter((e) => e.kind === "statement" && e.response !== null) as unknown as { statementId: string; response: string; evidence: unknown[] }[];
  return { r, g, card, debug, quiet, run, agree, decisions, answers, chooser };
}
const arcActions = (g: ReturnType<typeof gate>) => g.requests.map((q) => [q.action.type, (q.action as { target?: { id?: string }; anchor?: string }).target?.id ?? (q.action as { anchor?: string }).anchor ?? null]);

describe("plan 030 LB: the adapt point on the Lab's a3p2 (stage 2), on the real rows path", () => {
  it("intro=1: answered citing run 1, run 2 shows ST-F-035 again, answered again citing run 2 -> the point at Test this on ST-F-035's card", async () => {
    const s = labStudent("1");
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
    // One answer only: no point yet.
    expect(s.decisions().filter((d) => d.startsWith("R-adapt"))).toEqual([]);
    s.run(true);
    await s.quiet(30_000);
    // The Lab has no row that brings it back: the card's own pose puts it up again (see the header).
    expect(s.card.pose("ST-F-035")).not.toBeNull();
    await s.agree(2);
    expect(s.answers().map((a) => a.evidence)).toEqual([[{ kind: "run", run: 1 }], [{ kind: "run", run: 2 }]]);
    await s.quiet(30_000);
    expect(s.decisions()).toEqual(["R-lab-card ST-F-035 delivered", "R-adapt ST-F-035 delivered"]);
    // The wordless point, then (after its 10 s hold) home.
    expect(arcActions(s.g).slice(-5)).toEqual([["lookAt", "page:test-this"], ["pointAt", "page:test-this"], ["pulse", "page:test-this"], ["clearPulse", null], ["goHome", null]]);
    expect(s.debug.arc.carried().map((c: { row: string; statement?: string }) => c.row)).toEqual(["R-adapt"]);
    // Never a word.
    expect(s.g.requests.filter((q) => q.action.type === "say" || q.action.type === "setPrompt")).toEqual([]);
    s.chooser?.dispose();
  });

  it("intro=1, but run 2 does NOT show it (no moment, equal counts): answered twice, no point", async () => {
    const s = labStudent("1");
    s.run(true);
    await s.quiet(30_000);
    await s.agree(1);
    s.run(false);
    await s.quiet(30_000);
    s.card.pose("ST-F-035");
    await s.agree(2);
    await s.quiet(30_000);
    expect(s.decisions()).toEqual(["R-lab-card ST-F-035 delivered"]);
    expect(s.g.requests.filter((q) => (q.action as { target?: { id?: string } }).target?.id === "page:test-this")).toEqual([]);
    s.chooser?.dispose();
  });

  for (const intro of ["0", null] as const) {
    it(`intro=${intro ?? "(absent)"}: the same walk, nothing of the arc (no arc handle, no R-adapt, no point)`, async () => {
      const s = labStudent(intro);
      expect(s.debug.arc).toBeUndefined();
      expect(s.debug.introRefused).toBeUndefined();
      s.run(true);
      await s.quiet(30_000);
      await s.agree(1);
      s.run(true);
      await s.quiet(30_000);
      s.card.pose("ST-F-035");
      await s.agree(2);
      await s.quiet(30_000);
      expect(s.decisions()).toEqual(["R-lab-card ST-F-035 delivered"]);
      expect(s.g.requests.filter((q) => (q.action as { target?: { id?: string } }).target?.id === "page:test-this")).toEqual([]);
      s.chooser?.dispose();
    });
  }
});
