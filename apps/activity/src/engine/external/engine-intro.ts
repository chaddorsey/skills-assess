// Plan 030 WP (docs/completion/030-WP.md; the owner's round-9 answers, docs/pedagogy/review/answers-2026-12-12-intro-round-9/
// responses.json; plan B3.4: "wildfire: no situations in its profile, so a small mounted feature reading the same pure
// predicates"): the intro sequence's SCHEDULE on a page whose causal engine chooses the moves (wildfire), family-neutral.
// It raises the three intro rows by the SAME shared raiser as the rows path (./intro-situations.ts createIntroRaiser,
// over evidence/intro-sequence.ts's rules: N = 3 runs, the save nudge only for a run that supports a TRUE sign, the
// fallback after run N + 1, one intro triad per activity, chosen by the saved run), and hands each one, when it is due,
// to the page's intro presenter (features/intro-sequence.ts createIntroPresenter, the same presenter as flood's and
// Evolution Readiness's). Pure: no DOM, no clock, no timer of its own; time is `now()` and `schedule()`, the record is
// read through its port, the engine's state through `engineIdle`.
//
// HOW IT COOPERATES WITH THE ENGINE'S OWN MOVES (the thinking-box invitation, the graph prompt, the statement card or
// triad, cards=1, the starter):
//  - It never acts while the engine is in the middle of something: a ladder episode open, a question card open, the
//    page busy (a tour, the opening, the replay viewer), or the engine's last episode ended only a moment ago
//    (`engineIdle` says until when: features/engine.ts INTRO_ENGINE_SETTLE_MS, 2 s; NOT the engine's own 20 s quiet
//    interval, which measured in the browser kept the runs point waiting until the student's next Start dropped it).
//    It retries when that ends, or at the next record entry.
//  - While one of its points is held (lookAt, pointAt, a ring, home after INTRO_POINT_HOLD_MS), `holding()` is true:
//    the page gives the engine that as `busy`, so the engine starts nothing over it and evaluates again after.
//  - The engine's statement row (a card or an ordinary triad) is HELD on a page where the intro sequence is live (rows
//    offered, not faded, the intro triad not yet answered) and while the intro triad's signs are up (`statementHold`;
//    the owner's BR2 "ordinary statement cards wait until the intro triad is answered" and round-4 R4-card-over-signs
//    "wait", as on flood and Evolution Readiness). Every other engine move is untouched, so nothing of the engine is
//    starved: it waits at most for one held point.
// THE OWNER'S STANDING INTRO ANSWERS, as on flood and Evolution Readiness: one intro triad per activity (EP-scope-per-
// page = once); the signs leave at the next Start after the answer (EP-signs-clear = next-start, the presenter's
// familyLeave); fallback (i) (B9 Q5, EP-E-fallback = keep-fallback); the intro moves are outside the engine's visit cap
// (BR3-budget = follow: the engine's budget counts only its own episodes and questions, so nothing here is counted
// there, and the cap never holds these back); the intro triad is never suppressed by a budget (IF-budget = exempt) and
// takes the run's card (IT-budget: the engine's statement row is held until it is answered).
// DROPS: a nudge is dropped when the student starts a run (R-intro-runs and R-intro-save, as flood's `dropWhen`), the
// save nudge also when the page has a save; every pending row at a page change (the raiser raises the triad again on
// the next entry of its page). The intro triad waits while a run is open (the presenter's poser refuses it then).
import type { EvidenceEntry, SimRunLifecycle, SimRunTracker } from "@hazbot/contracts";
import { createIntroRaiser, type IntroClose, type IntroRowsOptions } from "./intro-situations";
import type { FloodCandidate } from "./flood-situations";

export type EngineIntroRow = "R-intro-runs" | "R-intro-save" | "R-intro-triad";

export interface EngineIntroDecision {
  readonly row: EngineIntroRow;
  readonly decisionKey: string;
  readonly page: string;
  readonly outcome: "delivered" | "refused" | "dropped";
  readonly why?: string;
}

export interface EngineIntroOptions extends IntroRowsOptions {
  readonly record: { entries(): readonly EvidenceEntry[]; subscribe(listener: (entry: EvidenceEntry) => void): () => void };
  readonly lifecycle: SimRunLifecycle;
  // The engine's state: idle now (null), or why not and, when known, the time it may next be idle.
  readonly engineIdle: () => { readonly why: string; readonly until?: number } | null;
  readonly runOpen: (entries: readonly EvidenceEntry[]) => boolean;
  // The presenter (features/intro-sequence.ts): true when it carried the row out; false when it could not now.
  readonly present: (row: EngineIntroRow, decisionKey: string, point?: string) => boolean;
  // How long a point is held (the presenter's INTRO_POINT_HOLD_MS); the engine waits for it.
  readonly holdMs: number;
  readonly now: () => number;
  readonly schedule: (fn: () => void, ms: number) => () => void;
  // How often to look again while something waits on the engine with no known end (a question, a tour).
  readonly pollMs?: number;
}

export interface EngineIntroSource {
  // Whether one of its points is held now (the engine's `busy`).
  holding(): boolean;
  decisions(): readonly EngineIntroDecision[];
  pending(): readonly { readonly row: EngineIntroRow; readonly decisionKey: string }[];
  dispose(): void;
}

interface Pending {
  readonly c: FloodCandidate;
  readonly key: string;
}

const isRun = (e: EvidenceEntry): boolean => e.kind === "student-event" && (e as { frame?: unknown }).frame === undefined;

export function createEngineIntroSource(o: EngineIntroOptions): EngineIntroSource {
  const raiser = createIntroRaiser(o);
  const tracker: SimRunTracker = o.lifecycle.create();
  const starts = new Map<number, string | null>();
  const log: EngineIntroDecision[] = [];
  let pending: Pending[] = [];
  let heldUntil = 0;
  let page: string | null = null;
  let timer: (() => void) | null = null;
  let disposed = false;
  const pollMs = o.pollMs ?? 1000;

  // One entry through the run tracker and the raiser; the candidates it raises.
  const observe = (e: EvidenceEntry, entering = false): { raised: FloodCandidate[]; started: boolean; pageChanged: boolean } => {
    let started = false;
    const closes: IntroClose[] = [];
    if (e.kind === "session") tracker.observeSession?.(e.seq);
    if (isRun(e)) {
      const t = tracker.observe((e as { name: string }).name, (e as { data: unknown }).data, e.seq);
      if (t.kind === "started") {
        starts.set(t.startedSeq, e.rung);
        started = true;
      } else if (t.kind === "completed" || t.kind === "abandoned") {
        const p = starts.get(t.startedSeq) ?? e.rung;
        if (p !== null) closes.push({ page: p, startedSeq: t.startedSeq, run: String(t.startedSeq) });
      }
    }
    const pageChanged = e.kind === "rung";
    if (pageChanged) page = e.enteredRung;
    const raised = raiser.observe(e, { closes, pageEntered: pageChanged || (entering && page !== null), page });
    return { raised, started, pageChanged };
  };

  const drop = (p: Pending, why: string) => log.push({ row: p.c.row as EngineIntroRow, decisionKey: p.key, page: p.c.page, outcome: "dropped", why });

  const wake = (ms: number) => {
    if (disposed) return;
    timer?.();
    timer = o.schedule(() => {
      timer = null;
      tick();
    }, Math.max(0, ms));
  };

  // Deliver what is due, first first: the intro triad (a card's rank), then the save nudge, then the runs nudge.
  const ORDER: readonly string[] = ["R-intro-triad", "R-intro-save", "R-intro-runs"];
  function tick(): void {
    if (disposed || pending.length === 0) return;
    const now = o.now();
    if (now < heldUntil) return wake(heldUntil - now);
    const busy = o.engineIdle();
    if (busy !== null) return wake(busy.until !== undefined && busy.until > now ? busy.until - now : pollMs);
    const entries = o.record.entries();
    const open = o.runOpen(entries);
    pending.sort((a, b) => ORDER.indexOf(a.c.row) - ORDER.indexOf(b.c.row));
    for (const p of [...pending]) {
      const row = p.c.row as EngineIntroRow;
      // The triad waits for the run to be over (never during a run, B3.3); a nudge is raised at a close and dropped at
      // the next Start, so a run open here means it is stale.
      if (open) {
        if (row === "R-intro-triad") continue;
        pending = pending.filter((x) => x !== p);
        drop(p, "a run is open");
        continue;
      }
      pending = pending.filter((x) => x !== p);
      const ok = o.present(row, p.key, row === "R-intro-runs" ? p.c.points[0] : undefined);
      log.push({ row, decisionKey: p.key, page: p.c.page, outcome: ok ? "delivered" : "refused" });
      if (ok && row !== "R-intro-triad") {
        heldUntil = o.now() + o.holdMs;
        return wake(o.holdMs);
      }
      if (ok) return;
    }
    if (pending.length > 0) wake(pollMs);
  }

  // History (a load): the raiser's state is rebuilt from the record; only what the LAST entry raises is kept, read as an
  // entry of the page (a load writes a `session` entry, not a `rung` one): the intro triad still owed there ("also
  // offered on a later visit to the page if it was never posed", B3.3), nothing older.
  const history = o.record.entries();
  history.forEach((e, i) => {
    const last = i === history.length - 1;
    const { raised } = observe(e, last);
    if (last) for (const c of raised) if (c.row === "R-intro-triad") pending.push({ c, key: `${c.row}:${c.triggerSeq}` });
  });

  const unsubscribe = o.record.subscribe((e) => {
    const { raised, started, pageChanged } = observe(e);
    if (pageChanged) {
      for (const p of pending) drop(p, "the page changed");
      pending = [];
    }
    if (started) {
      for (const p of pending.filter((x) => x.c.row !== "R-intro-triad")) drop(p, "the student started a run");
      pending = pending.filter((x) => x.c.row === "R-intro-triad");
    }
    if (e.kind === "saved") {
      for (const p of pending.filter((x) => x.c.row === "R-intro-save" && x.c.page === e.page)) drop(p, "the student saved a run of the page");
      pending = pending.filter((x) => !(x.c.row === "R-intro-save" && x.c.page === e.page));
    }
    for (const c of raised) {
      // One intro triad pending at a time (a later raising of it replaces none: the first still owes the same choice).
      if (c.row === "R-intro-triad" && pending.some((p) => p.c.row === "R-intro-triad")) continue;
      pending.push({ c, key: `${c.row}:${c.triggerSeq}` });
    }
    if (pending.length > 0 && timer === null) wake(0);
  });
  if (pending.length > 0) wake(0);

  return {
    holding: () => o.now() < heldUntil,
    decisions: () => log.map((d) => ({ ...d })),
    pending: () => pending.map((p) => ({ row: p.c.row as EngineIntroRow, decisionKey: p.key })),
    dispose() {
      disposed = true;
      timer?.();
      timer = null;
      unsubscribe();
    },
  };
}
