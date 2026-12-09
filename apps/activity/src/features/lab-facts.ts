// Plan 016, unit L4 (section 6b.3): the `facts=1` mount for a simulation whose facts member READS ITS STATE in the
// frame (`facts.series.read`) instead of receiving a series from the simulation (flood's: features/flood-facts.ts,
// which steps aside for such a member). The Lab water model's is the one today (sims/lab/facts/index.ts). Decided by
// the members, never by the key (plan 019 A7): `facts` with `series.read`, `series.draft` and
// `seenEnough.holding`, and `runPhase`.
//
// With `facts=1` on such a page, the page:
//  - while a span RUNS (the simulation's own run phase, `adapter.runPhase`), reads the model's state once a second
//    (`series.read` through `reach-in.ts`: nothing is pressed, set, called or listened to inside the frame) and keeps
//    the last read; at the FIRST read of a span at which a seen-enough condition of the page holds
//    (`seenEnough.holding`), appends a `time-course` entry `readAt: "moment"` tied to the student-event that last set
//    the span running (Start, or a Start that resumed it);
//  - at a pause (the phase becomes `paused` at a new student-event), reads the state whole (the model is stopped) and
//    appends a `readAt: "pause"` entry tied to that event;
//  - when a span ends by a student-event (the phase becomes `ended`: the Lab's Reset or template change), appends the
//    KEPT read of the span, if there is one, as a `readAt: "cut"` entry tied to that event (the model's frame is being
//    replaced; the read may lag the cut by up to one interval).
// Every entry is the activity's (`actor: "activity"`), checked by evidence/time-course.ts (the Lab's variant). Nothing
// is written when the event is not in the record, the read fails or a check refuses; `readLog()` says why.
// The debug handle `window.__hazbot.labFacts` gives `facts()` (the member's fold of the record on this page, with its
// seen-enough moments), `readLog()` and `status()`. Without `facts=1`, or on a simulation without such a member,
// nothing of it exists: no timer, no read, no entry.
//
// Companion frames (plan 016 L2, L3) are not read here: the mount reads the page's own simulation frame only.
import type { EvidenceDraft, EvidenceEntry, LabReadPoint, LabSeenEnoughRule, LabStateRead, SimFacts, SimRunPhaseTracker, StreamEvent } from "@hazbot/contracts";
import { createReachIn, type ReachIn } from "@hazbot/sim-host";
import type { EvidenceRecord } from "../evidence/record";
import { resolveSim } from "../curricula/index";
import type { FeatureContext } from "../main";
import { impliedSwitchOn } from "./situations-implies";

export const LAB_READ_INTERVAL_MS = 1000;

type ReadResult = { readonly ok: true; readonly read: LabStateRead } | { readonly ok: false; readonly reason: string };

// The members this mount reads (sims/lab/facts/index.ts `LabFactsMember` has this shape).
export interface StateReadFacts extends SimFacts {
  readonly seenEnough: { holding(read: LabStateRead, page: string): readonly LabSeenEnoughRule[] };
  readonly series: { read(reach: ReachIn): ReadResult; draft(endedSeq: number, read: LabStateRead, readAt: LabReadPoint): EvidenceDraft };
}

const isFn = (x: unknown): boolean => typeof x === "function";
// Whether a facts member reads its state in the frame (this mount's), not flood's.
export function isStateReadFacts(f: unknown): f is StateReadFacts {
  const m = f as { series?: { read?: unknown; draft?: unknown }; seenEnough?: { holding?: unknown } } | null | undefined;
  return m != null && isFn(m.series?.read) && isFn(m.series?.draft) && isFn(m.seenEnough?.holding);
}

export type LabReadLogLine =
  | { readonly at: LabReadPoint; readonly eventSeq: number | null; readonly written: number; readonly ticks: number }
  | { readonly at: LabReadPoint; readonly eventSeq: number | null; readonly notWritten: string };

export interface LabFactsStatus {
  readonly reading: boolean;
  readonly reads: number;
  readonly refused: number;
  readonly kept: LabStateRead | null;
}

export interface LabFactsHandle {
  facts(): unknown;
  readLog(): LabReadLogLine[];
  status(): LabFactsStatus;
}

export interface LabFactsOptions {
  // The read (the member's through the page's frame by default).
  readonly read?: () => ReadResult;
  // Calls `fn` every `ms` until the returned function is called.
  readonly every?: (fn: () => void, ms: number) => () => void;
}

const lastEntryOf = (entries: readonly EvidenceEntry[], event: StreamEvent): EvidenceEntry | undefined => {
  for (let i = entries.length - 1; i >= 0; i--) {
    const e = entries[i]!;
    if (e.kind === "student-event" && e.data === event.data && e.name === event.name) return e;
  }
  return undefined;
};

export function mountLabFacts(
  ctx: Pick<FeatureContext, "sim" | "debug"> & Partial<Pick<FeatureContext, "host" | "frame">>,
  record: Pick<EvidenceRecord, "entries" | "append">,
  page: string,
  search: string,
  options: LabFactsOptions = {},
): LabFactsHandle | null {
  // The same switch as flood's facts mount (features/flood-facts.ts, FLOOD_FACTS_PARAM), read here to keep the two files
  // free of each other's imports. Plan 020, unit PA2 (fix 5): implied by situations=1 unless the URL names `facts`
  // (./situations-implies.ts). Was: `facts=1` only.
  if (!impliedSwitchOn(search, "facts")) return null;
  const adapter = resolveSim(ctx.sim);
  const member = adapter?.facts;
  if (!adapter || !isStateReadFacts(member) || !adapter.runPhase) return null;
  const frame = ctx.frame;
  const read: (() => ReadResult) | null = options.read ?? (frame ? () => member.series.read(createReachIn(frame)) : null);
  const every =
    options.every ??
    ((fn: () => void, ms: number) => {
      const id = setInterval(fn, ms);
      return () => clearInterval(id);
    });
  const log: LabReadLogLine[] = [];
  const phase: SimRunPhaseTracker = adapter.runPhase.create();
  let stop: (() => void) | null = null;
  let kept: LabStateRead | null = null;
  let reads = 0;
  let refused = 0;
  // The student-event that last set the span running, and the claims whose moment this span has had.
  let runningSeq: number | null = null;
  let spanSeq: number | null = null;
  const momented = new Set<string>();

  const write = (at: LabReadPoint, eventSeq: number, r: LabStateRead): void => {
    try {
      const entry = record.append(member.series.draft(eventSeq, r, at));
      log.push({ at, eventSeq, written: entry.seq, ticks: r.ticks });
    } catch (error) {
      log.push({ at, eventSeq, notWritten: String(error instanceof Error ? error.message : error) });
    }
  };
  const readNow = (): LabStateRead | null => {
    if (read === null) return null;
    let r: ReadResult;
    try {
      r = read();
    } catch {
      refused++;
      return null;
    }
    if (!r.ok) {
      refused++;
      return null;
    }
    reads++;
    kept = r.read;
    return r.read;
  };
  const tick = (): void => {
    const r = readNow();
    if (r === null || runningSeq === null) return;
    const fresh = member.seenEnough.holding(r, page).filter((rule) => !momented.has(rule.claim));
    if (fresh.length === 0) return;
    for (const rule of fresh) momented.add(rule.claim);
    write("moment", runningSeq, r);
  };
  const halt = (): void => {
    stop?.();
    stop = null;
  };

  ctx.host?.subscribe((event) => {
    const before = phase.current;
    const entry = lastEntryOf(record.entries(), event);
    const now = phase.observe(event.name, event.data, entry?.seq ?? -1);
    if (now.phase === "running") {
      if (now.startedSeq !== spanSeq) {
        spanSeq = now.startedSeq;
        kept = null;
        momented.clear();
      }
      if (before.phase !== "running" || before.startedSeq !== now.startedSeq) runningSeq = entry?.seq ?? null;
      if (stop === null) stop = every(tick, LAB_READ_INTERVAL_MS);
      return;
    }
    if (now.phase === "paused" && (before.phase !== "paused" || before.pausedSeq !== now.pausedSeq)) {
      halt();
      runningSeq = null;
      if (entry === undefined) return void log.push({ at: "pause", eventSeq: null, notWritten: "the pause is not in the record (held or refused)" });
      const r = readNow();
      if (r === null) return void log.push({ at: "pause", eventSeq: entry.seq, notWritten: read === null ? "no frame read on this page" : "the read failed" });
      return write("pause", entry.seq, r);
    }
    if (now.phase === "ended" && before.phase !== "ended") {
      halt();
      runningSeq = null;
      const r = kept;
      kept = null;
      if (entry === undefined) return void log.push({ at: "cut", eventSeq: null, notWritten: "the cut is not in the record (held or refused)" });
      if (r === null) return void log.push({ at: "cut", eventSeq: entry.seq, notWritten: "no read was kept for the span" });
      return write("cut", entry.seq, r);
    }
    if (now.phase === "idle") {
      halt();
      runningSeq = null;
    }
  });

  const handle: LabFactsHandle = {
    facts: () => JSON.parse(JSON.stringify(member.fold(record.entries(), page))) as unknown,
    readLog: () => log.map((l) => ({ ...l })),
    status: () => ({ reading: stop !== null, reads, refused, kept: kept === null ? null : { ...kept } }),
  };
  ctx.debug.labFacts = handle;
  return handle;
}
