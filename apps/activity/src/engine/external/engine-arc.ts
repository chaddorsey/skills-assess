// Plan 030 WA (docs/completion/030-WA.md; the owner's round-10 answer R10-wf-arc = here; docs/pedagogy/review/
// answers-2026-12-14-intro-round-10/responses.json): the arc's SCHEDULE on a page whose causal engine chooses the moves
// (wildfire), family-neutral. The arc's row (R-author: a wordless point at the words box) is raised by the SAME shared
// raiser as the rows path (./arc-situations.ts createArcRaiser, over evidence/arc-close.ts and evidence/arc-stages.ts: the
// curriculum's stages, the family's per-run reader, R-author at a run's close on a stage-3 page with nothing written
// there when the run showed none of the statements the student holds and the family can tell for each)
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
//    `busy`, so the engine starts nothing over the point and evaluates again after.
// The arc's points are outside the engine's per-visit episode count (the engine's budget counts its own episodes; nothing
// here is counted there or held back by it), as the intro points on this page (row WA-budget asks the owner).
// DROPS (the rows path's, ./flood-situations.ts FLOOD_AUTHOR_ROW dropWhen "authored"): a pending point is dropped when
// the student starts a run, at a page change, and when the student writes on the page. A refusal (the presenter could
// not point: the control hidden) is final, as on the rows path.
// Plan 031 unit M (M2; the owner, 2026-12-15, verbatim: "2) Retire the nudge"; docs/completion/031-M.md): R-adapt (the
// point at "Test this") is RETIRED: removed here with what served it only: `statementHold` (the engine's statement row
// waiting while an adapt point was pending or held, EA-adapt-card-hold = wait), the drop "the student adapted the
// statement", and "at most one R-adapt point of a run's close".
import type { EvidenceEntry, SimRunLifecycle, SimRunTracker } from "@hazbot/contracts";
import { wroteOn } from "../../evidence/arc-stages";
import type { ArcRaiser } from "./arc-situations";
import type { FloodCandidate } from "./flood-situations";
import type { IntroClose } from "./intro-situations";

export type EngineArcRow = "R-author";

export interface EngineArcDecision {
  readonly row: EngineArcRow;
  readonly decisionKey: string;
  readonly page: string;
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
  readonly present: (row: EngineArcRow, decisionKey: string, anchor: string) => boolean;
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
  decisions(): readonly EngineArcDecision[];
  pending(): readonly { readonly row: EngineArcRow; readonly decisionKey: string }[];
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
  let timer: (() => void) | null = null;
  let disposed = false;
  const pollMs = o.pollMs ?? 1000;

  const row = (p: Pending): EngineArcRow => p.c.row as EngineArcRow;
  const record = (p: Pending, outcome: EngineArcDecision["outcome"], why?: string) =>
    log.push({ row: row(p), decisionKey: p.key, page: p.c.page, outcome, ...(why !== undefined ? { why } : {}) });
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
      const ok = o.present(row(p), p.key, p.c.points[0]!);
      record(p, ok ? "delivered" : "refused");
      if (!ok) continue;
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
      drop((p) => !(row(p) === "R-author" && wroteOn(entries, p.c.page)), "the student wrote on the page");
    }
    for (const c of raised) pending.push({ c, key: `${c.row}:${c.triggerSeq}` });
    if (pending.length > 0 && timer === null) wake(0);
  });

  return {
    holding: () => o.now() < heldUntil,
    decisions: () => log.map((d) => ({ ...d })),
    pending: () => pending.map((p) => ({ row: row(p), decisionKey: p.key })),
    dispose() {
      disposed = true;
      timer?.();
      timer = null;
      unsubscribe();
    },
  };
}
