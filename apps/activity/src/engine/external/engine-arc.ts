// Plan 030 WA (docs/completion/030-WA.md; the owner's round-10 answer R10-wf-arc = here; docs/pedagogy/review/
// answers-2026-12-14-intro-round-10/responses.json): the arc's SCHEDULE on a page whose causal engine chooses the moves
// (wildfire), family-neutral. The arc's two rows (R-adapt: a wordless point at "Test this"; R-author: a wordless point at
// the words box) are raised by the SAME shared raiser as the rows path (./arc-situations.ts createArcRaiser, over
// evidence/arc-close.ts and evidence/arc-stages.ts: the curriculum's stages, the family's per-run reader, R-adapt at the
// close of the run that shows again a statement answered before it, R-author at a run's close on a stage-3 page with
// nothing written there when the run showed none of the statements the student holds and the family can tell for each)
// and handed, when due, to the page's arc presenter (features/arc.ts createArcPresenter, the same presenter as flood's,
// Evolution Readiness's and the Lab's). Pure: no DOM, no clock, no timer of its own; time is `now()` and `schedule()`,
// the record is read through its port, the engine's state through `engineIdle`.
//
// HOW IT COOPERATES WITH THE ENGINE'S OWN MOVES, exactly as the intro points do on this page (./engine-intro.ts; the
// owner's round-10 WP-engine-turns = as-built):
//  - it never acts while the engine is in the middle of something (`engineIdle`: an episode open, its question card, the
//    page busy, or 2 s after the engine's last episode ended), nor while another point of the page is held
//    (`otherHolding`: the intro sequence's), nor while a run is open (the arc's points never come during a run);
//  - while one of its points is held (ARC_POINT_HOLD_MS, 10 s) `holding()` is true: the page gives the engine that as
//    `busy`, so the engine starts nothing over the point and evaluates again after;
//  - the engine's statement row (a card or an ordinary triad) WAITS on the page while an R-adapt is pending there and for
//    the point's hold after it is made (`statementHold`; the owner's round-6 EA-adapt-card-hold = wait: "the point first,
//    the card after its hold"), so a new card does not replace the card whose "Test this" Hazbot points at.
// The arc's points are outside the engine's per-visit episode count (the engine's budget counts its own episodes; nothing
// here is counted there or held back by it), as the intro points on this page (row WA-budget asks the owner).
// DROPS (the rows path's, ./flood-situations.ts FLOOD_ADAPT_ROW dropWhen "adapted", FLOOD_AUTHOR_ROW "authored"): a
// pending point is dropped when the student starts a run, at a page change, R-adapt when the student adapts that
// statement, R-author when the student writes on the page. A refusal (the presenter could not point: "Test this" not on
// that statement's card, the control hidden) is final, as on the rows path. Of the R-adapt points one run's close raises
// (latest answer first) at most one is made; the rest are dropped then.
import type { EvidenceEntry, SimRunLifecycle, SimRunTracker } from "@hazbot/contracts";
import { adaptedFrom, wroteOn } from "../../evidence/arc-stages";
import type { ArcRaiser } from "./arc-situations";
import type { FloodCandidate } from "./flood-situations";
import type { IntroClose } from "./intro-situations";

export type EngineArcRow = "R-adapt" | "R-author";

export interface EngineArcDecision {
  readonly row: EngineArcRow;
  readonly decisionKey: string;
  readonly page: string;
  // R-adapt: the statement whose card's "Test this" is pointed at.
  readonly statement: string | null;
  readonly outcome: "delivered" | "refused" | "dropped";
  readonly why?: string;
}

export interface EngineArcOptions {
  readonly raiser: ArcRaiser;
  readonly record: { entries(): readonly EvidenceEntry[]; subscribe(listener: (entry: EvidenceEntry) => void): () => void };
  readonly lifecycle: SimRunLifecycle;
  // The engine's state: idle now (null), or why not and, when known, the time it may next be idle.
  readonly engineIdle: () => { readonly why: string; readonly until?: number } | null;
  // Another point of the page held now (the intro sequence's); the arc waits for it.
  readonly otherHolding?: () => boolean;
  readonly runOpen: (entries: readonly EvidenceEntry[]) => boolean;
  // The presenter (features/arc.ts): true when it carried the row out (or held it behind "Why?"); false when it could not.
  readonly present: (row: EngineArcRow, decisionKey: string, anchor: string, statement: string | null) => boolean;
  // How long a point is held (the presenter's ARC_POINT_HOLD_MS); the engine waits for it.
  readonly holdMs: number;
  readonly now: () => number;
  readonly schedule: (fn: () => void, ms: number) => () => void;
  // How often to look again while something waits with no known end (a question, a tour, another point).
  readonly pollMs?: number;
}

export interface EngineArcSource {
  // Whether one of its points is held now (the engine's `busy`).
  holding(): boolean;
  // The engine's statement row's hold on page `page`, or null (EA-adapt-card-hold = wait).
  statementHold(page: string | null): string | null;
  decisions(): readonly EngineArcDecision[];
  pending(): readonly { readonly row: EngineArcRow; readonly decisionKey: string; readonly statement: string | null }[];
  dispose(): void;
}

interface Pending {
  readonly c: FloodCandidate;
  readonly key: string;
}

const isRun = (e: EvidenceEntry): boolean => e.kind === "student-event" && (e as { frame?: unknown }).frame === undefined;

export function createEngineArcSource(o: EngineArcOptions): EngineArcSource {
  const tracker: SimRunTracker = o.lifecycle.create();
  const starts = new Map<number, string | null>();
  const log: EngineArcDecision[] = [];
  let pending: Pending[] = [];
  let heldUntil = 0;
  // The page whose R-adapt point was made last, and until when its hold lasts (the statement row waits that long).
  let adaptHeld: { readonly page: string; readonly until: number } | null = null;
  let timer: (() => void) | null = null;
  let disposed = false;
  const pollMs = o.pollMs ?? 1000;

  const row = (p: Pending): EngineArcRow => p.c.row as EngineArcRow;
  const record = (p: Pending, outcome: EngineArcDecision["outcome"], why?: string) =>
    log.push({ row: row(p), decisionKey: p.key, page: p.c.page, statement: p.c.claim, outcome, ...(why !== undefined ? { why } : {}) });
  const drop = (keep: (p: Pending) => boolean, why: string) => {
    for (const p of pending) if (!keep(p)) record(p, "dropped", why);
    pending = pending.filter(keep);
  };

  // One entry through the run tracker and the raiser; the candidates it raises.
  const observe = (e: EvidenceEntry): { raised: FloodCandidate[]; started: boolean } => {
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
    return { raised: o.raiser.observe(e, closes), started };
  };

  const wake = (ms: number) => {
    if (disposed) return;
    timer?.();
    timer = o.schedule(() => {
      timer = null;
      tick();
    }, Math.max(0, ms));
  };

  function tick(): void {
    if (disposed || pending.length === 0) return;
    const now = o.now();
    if (now < heldUntil) return wake(heldUntil - now);
    const busy = o.engineIdle();
    if (busy !== null) return wake(busy.until !== undefined && busy.until > now ? busy.until - now : pollMs);
    if (o.otherHolding?.() === true) return wake(pollMs);
    const entries = o.record.entries();
    if (o.runOpen(entries)) {
      // Raised at a close and dropped at the next Start: a run open here means the point is stale.
      return drop(() => false, "a run is open");
    }
    for (const p of [...pending]) {
      pending = pending.filter((x) => x !== p);
      const ok = o.present(row(p), p.key, p.c.points[0]!, p.c.claim);
      record(p, ok ? "delivered" : "refused");
      if (!ok) continue;
      if (row(p) === "R-adapt") {
        adaptHeld = { page: p.c.page, until: o.now() + o.holdMs };
        drop((x) => !(row(x) === "R-adapt" && x.c.triggerSeq === p.c.triggerSeq), "another R-adapt point of the same run's close was made");
      }
      heldUntil = o.now() + o.holdMs;
      return wake(o.holdMs);
    }
  }

  // History (a load): the raiser's state is rebuilt from the record; nothing older is made (the arc's points are made
  // only at a close seen live, as on the rows path).
  for (const e of o.record.entries()) observe(e);

  const unsubscribe = o.record.subscribe((e) => {
    const { raised, started } = observe(e);
    if (e.kind === "rung") drop(() => false, "the page changed");
    if (started) drop(() => false, "the student started a run");
    if (e.kind === "thinking") {
      const entries = o.record.entries();
      drop((p) => !(row(p) === "R-adapt" && p.c.claim !== null && adaptedFrom(entries, p.c.claim)), "the student adapted the statement");
      drop((p) => !(row(p) === "R-author" && wroteOn(entries, p.c.page)), "the student wrote on the page");
    }
    for (const c of raised) {
      const key = c.row === "R-adapt" ? `${c.row}:${c.triggerSeq}:${c.claim}` : `${c.row}:${c.triggerSeq}`;
      pending.push({ c, key });
    }
    if (pending.length > 0 && timer === null) wake(0);
  });

  return {
    holding: () => o.now() < heldUntil,
    statementHold(page) {
      if (page === null) return null;
      if (pending.some((p) => row(p) === "R-adapt" && p.c.page === page)) return "an adapt point is pending on this page: statement cards wait (plan 030 EA-adapt-card-hold = wait)";
      if (adaptHeld !== null && adaptHeld.page === page && o.now() < adaptHeld.until) return "an adapt point is held on this page: statement cards wait for its hold (plan 030 EA-adapt-card-hold = wait)";
      return null;
    },
    decisions: () => log.map((d) => ({ ...d })),
    pending: () => pending.map((p) => ({ row: row(p), decisionKey: p.key, statement: p.c.claim })),
    dispose() {
      disposed = true;
      timer?.();
      timer = null;
      unsubscribe();
    },
  };
}
