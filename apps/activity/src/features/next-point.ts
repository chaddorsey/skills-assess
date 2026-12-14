// Plan 031 iteration 2, I2-P1 (docs/plans/2026-12-14-031-feat-pinned-claims-and-tour-refinement-plan.md, "iteration 2";
// docs/completion/031-T.md). The owner, 2026-12-14, verbatim: "We should figure out how and when to indicate the
// student should move to the next page. Let's set a reasonable gauge and have the robot point to the Next Page button
// and have the button ring glow when the student gets there."
//
// THE SWITCH: `next=1`, in every family's defaults profile (defaults.ts), so `next=0` turns it off. Without it nothing
// here exists. It needs the page's "Next page" control (features/page-change.ts: `nextpage=1` on flood and Evolution
// Readiness, `engine=causal` on wildfire; the Lab's own pages have no page order, so no control and no point there).
//
// THE GAUGE (`pageDone`, pure, family-neutral; its numbers are rows for the owner in docs/completion/031-T-rows.json,
// T-next-gauge). Read only from the record, with each family's own run lifecycle (contracts SimRunLifecycle), so it
// means the same on flood, Evolution Readiness, wildfire and the Lab. Counted over THIS page visit (from the visit's
// `rung` entry):
//   done when  (runs >= NEXT_RUNS_WITH_CLAIM  and  a claim with a run  and  minutes >= NEXT_MINUTES_WITH_CLAIM)
//         or   (runs >= NEXT_RUNS_ALONE  and  minutes >= NEXT_MINUTES_ALONE)
//   - runs: the page's runs completed in the visit (the simulation's run lifecycle, evidence/runs.ts deriveRunCores);
//   - a claim with a run: a statement answered Agree or Disagree citing a run, a `thinking` version that cites a
//     run (a claim card with "Attach saved runs"), or a claim posted to the question (`claim-attached`), in the visit;
//   - minutes: since the visit's `rung` entry.
//   Rejected: flood's seen-enough moments (flood only: Evolution Readiness, wildfire and the Lab have none); the arc's
//   stage (it exists only with intro on, and not on every page); the pinned-claim state (unit N's, not in the record
//   as one kind).
//
// THE POINT (`createNextPresenter`): wordless, through the single gate, source `rules`: lookAt, pointAt and `pulse` at
// the page anchor `page:next` (the button; the ring is the pulse ring, which glows), held NEXT_POINT_HOLD_MS, then
// clearPulse and goHome, as the arc's points (features/arc.ts). ONCE per page visit: never again in a visit once made
// (the record's own `pulse` of `page:next` after the visit's `rung` entry is the mark, so a reload does not repeat it),
// and it never repeats if the student stays. Never: on the last page (no next page); while the control is not enabled
// (a run open, the page loading, the statement card waiting: page-change.ts); while the page is busy (a tour, the
// opening, a re-opened deck: main.ts busyOf); while the family is on the stage (a triad's signs, a "Change my mind"
// table: a familyEnter, showSigns or changeMyMind since the last familyLeave of the visit); and while Hazbot has moved
// in the last NEXT_QUIET_MS (any dispatched action), so it takes its turn after the arc's and the intro's points
// rather than interrupting them. Checked at each record entry and every NEXT_CHECK_MS.
import type { EvidenceEntry, SimRunLifecycle } from "@hazbot/contracts";
import { deriveRunCores } from "../evidence/runs";

export const NEXT_PARAM = "next";
export const nextOn = (search: string): boolean => new URLSearchParams(search).get(NEXT_PARAM) === "1";
export const NEXT_ANCHOR = "page:next";
export const NEXT_SELECTOR = '[data-testid="page-change-next"]';

// The gauge's numbers (rows for the owner: T-next-gauge).
export const NEXT_RUNS_WITH_CLAIM = 2;
export const NEXT_MINUTES_WITH_CLAIM = 3;
export const NEXT_RUNS_ALONE = 3;
export const NEXT_MINUTES_ALONE = 6;
// Timing (as the arc's: features/arc.ts ARC_POINT_HOLD_MS is 10 s).
export const NEXT_POINT_HOLD_MS = 10_000;
export const NEXT_QUIET_MS = 12_000;
export const NEXT_CHECK_MS = 5_000;

export interface PageVisit {
  // The visit's `rung` entry, or null when the record has none for `page`.
  readonly rungSeq: number | null;
  readonly enteredAt: number | null;
  readonly runs: number;
  readonly claimWithRun: boolean;
}

// The visit to `page` the record ends in (from its last `rung` entry for `page`, if that is the last `rung` entry).
export function pageVisit(entries: readonly EvidenceEntry[], page: string, lifecycle: SimRunLifecycle | null | undefined): PageVisit {
  let start = -1;
  for (let i = entries.length - 1; i >= 0; i--) {
    const e = entries[i]!;
    if (e.kind === "rung") {
      if (e.enteredRung === page) start = i;
      break;
    }
  }
  if (start === -1) return { rungSeq: null, enteredAt: null, runs: 0, claimWithRun: false };
  const rung = entries[start]!;
  const after = entries.slice(start + 1);
  const runs = deriveRunCores(entries, lifecycle).filter((r) => r.core.rung === page && r.core.startedSeq > rung.seq).length;
  const claimWithRun = after.some((e) => {
    if (e.kind === "statement") return (e.response === "agree" || e.response === "disagree") && "evidence" in e && e.evidence.length > 0;
    if (e.kind === "thinking") return e.evidence.length > 0;
    return e.kind === "claim-attached";
  });
  return { rungSeq: rung.seq, enteredAt: rung.at, runs, claimWithRun };
}

// The gauge (see the header).
export function pageDone(v: PageVisit, now: number): boolean {
  if (v.enteredAt === null) return false;
  const minutes = (now - v.enteredAt) / 60_000;
  return (v.runs >= NEXT_RUNS_WITH_CLAIM && v.claimWithRun && minutes >= NEXT_MINUTES_WITH_CLAIM) || (v.runs >= NEXT_RUNS_ALONE && minutes >= NEXT_MINUTES_ALONE);
}

const FAMILY_ON = new Set(["familyEnter", "showSigns", "changeMyMind"]);

// Why the point may not be made now (null: it may), given the visit and the page's state.
export function nextBlocked(
  entries: readonly EvidenceEntry[],
  v: PageVisit,
  now: number,
  page: { readonly next: string | null; readonly enabled: boolean; readonly busy: boolean },
): string | null {
  if (v.rungSeq === null) return "no visit to this page in the record";
  if (page.next === null) return "the last page";
  const visit = entries.filter((e) => e.seq > v.rungSeq!);
  if (visit.some((e) => e.kind === "action-dispatched" && e.action.type === "pulse" && (e.action as { anchor?: string }).anchor === NEXT_ANCHOR)) return "already pointed in this visit";
  if (!pageDone(v, now)) return "the gauge is not met";
  if (!page.enabled) return "the Next page control is not enabled (a run open, the page loading, or the card waiting)";
  if (page.busy) return "the page is busy (a tour, the opening or a re-opened deck)";
  let family = false;
  for (const e of visit) {
    if (e.kind !== "action-dispatched") continue;
    if (FAMILY_ON.has(e.action.type)) family = true;
    else if (e.action.type === "familyLeave") family = false;
  }
  if (family) return "the family is on the stage";
  const lastMove = [...visit].reverse().find((e) => e.kind === "action-dispatched");
  if (lastMove !== undefined && now - lastMove.at < NEXT_QUIET_MS) return "Hazbot moved less than NEXT_QUIET_MS ago";
  return null;
}

type Dispatch = (request: { readonly source: "rules"; readonly action: unknown }) => { readonly completed: Promise<unknown> };

export interface NextPresenter {
  // Looks now; true when the point was started.
  check(): boolean;
  // Debug only (__hazbot.next.point(), the smoke spec's picture): makes the point now, whatever the gauge and the
  // blockers say. The page never calls it.
  point(): void;
  status(): { readonly pointed: boolean; readonly why: string | null; readonly visit: PageVisit };
  dispose(): void;
}

export function createNextPresenter(o: {
  readonly record: { entries(): readonly EvidenceEntry[]; subscribe(listener: (e: EvidenceEntry) => void): () => void };
  readonly page: string;
  readonly lifecycle: SimRunLifecycle | null | undefined;
  readonly control: () => { readonly next: string | null; readonly enabled: boolean };
  readonly busy: () => boolean;
  readonly dispatch: Dispatch;
  readonly now?: () => number;
  readonly timers?: { set(fn: () => void, ms: number): unknown; every(fn: () => void, ms: number): () => void };
}): NextPresenter {
  const now = o.now ?? Date.now;
  const timers = o.timers ?? { set: (fn: () => void, ms: number) => setTimeout(fn, ms), every: (fn: () => void, ms: number) => { const t = setInterval(fn, ms); return () => clearInterval(t); } };
  let pointing = false;
  let pointed = false;
  let why: string | null = null;
  const visit = () => pageVisit(o.record.entries(), o.page, o.lifecycle);
  const check = (): boolean => {
    if (pointing || pointed) return false;
    const entries = o.record.entries();
    const v = pageVisit(entries, o.page, o.lifecycle);
    const c = o.control();
    why = nextBlocked(entries, v, now(), { next: c.next, enabled: c.enabled, busy: o.busy() });
    if (why === "already pointed in this visit") pointed = true;
    if (why !== null) return false;
    point();
    return true;
  };
  function point(): void {
    pointing = true;
    const target = { kind: "anchor", id: NEXT_ANCHOR } as const;
    void (async () => {
      try {
        await o.dispatch({ source: "rules", action: { type: "lookAt", target } }).completed;
        await o.dispatch({ source: "rules", action: { type: "pointAt", target } }).completed;
        await o.dispatch({ source: "rules", action: { type: "pulse", anchor: NEXT_ANCHOR } }).completed;
      } finally {
        pointed = true;
        timers.set(() => {
          void (async () => {
            await o.dispatch({ source: "rules", action: { type: "clearPulse" } }).completed;
            await o.dispatch({ source: "rules", action: { type: "goHome" } }).completed;
            pointing = false;
          })();
        }, NEXT_POINT_HOLD_MS);
      }
    })();
  }
  let queued = false;
  const unsub = o.record.subscribe(() => {
    if (queued) return;
    queued = true;
    queueMicrotask(() => {
      queued = false;
      check();
    });
  });
  const stop = timers.every(() => void check(), NEXT_CHECK_MS);
  return {
    check,
    point,
    status: () => ({ pointed, why, visit: visit() }),
    dispose() {
      unsub();
      stop();
    },
  };
}
