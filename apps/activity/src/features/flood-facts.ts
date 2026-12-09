// Plan 011, unit F4 (decision D9): flood's facts and snapshot on the page's
// debug handle, behind a NEW page switch `facts=1` (off by default, in the
// style of `statements=1`, `tour=1` and `inspect=1`). Without the switch
// nothing of this exists: main.ts calls `mountFloodFacts`, which returns at
// once.
//
// With it, on a flood page, `window.__hazbot.flood` gets two readers:
//  - `facts()`: deriveFloodFacts(record entries, page) (unit F3), through the facts member `fold` (plan 019 A6);
//  - `snapshot()`: buildFloodSnapshot(record entries, page) (this unit).
// Each is computed on demand from the record and returned as plain JSON.
// Plan 012, unit G11: `snapshot({ claims: true })` (optionally with
// `interest`, an input never derived) supplies flood's claim table, and the
// snapshot then also carries `claims` (states, experiences, what is within
// reach, the menus). `snapshot()` with no argument is what it was.
// Plan 012, unit G12: menus are carried only for the claims named in
// `menusFor` (the owner's decision on G11's size question); with none named,
// none is carried.
//
// Plan 011, unit F7 (decisions D6, D8, D10): with the switch on, the page
// also records each run's time course. In its handler of the simulation's own
// `SimulationEnded` log message with reason `ByItself` (a LARA host
// subscriber, called after the record has appended that event), it reads the
// simulation's own datasets through the bridge's flood reader
// (`readFloodTimeCourse`, @hazbot/sim-host/sims/flooding-model; through
// `reach-in.ts` only) and appends ONE `time-course` entry tied to the run's
// end entry by seq (evidence/time-course.ts). The read presses nothing, opens
// nothing and writes nothing into the simulation (unit F6 measured it has no
// effect). Nothing is written, and the fold keeps `timeCourse.inRecord: false`,
// when: the end is not a completed run's end (a second end, a reload, a
// handshake), the run already has an entry, the end entry is not in the record
// (held), the read is unavailable or a guard fails. Never a made-up series.
// `window.__hazbot.flood.timeCourseLog()` lists what was written and why
// anything was not.
//
// Plan 018, unit F2 (the plan's "Amendment 2026-12-05 (M0 and F2)"): with a
// SECOND switch, `tiers=1` (beside `facts=1`; alone it does nothing), the page
// also keeps the series of unfinished runs, so that what a student saw in a
// paused or cut run can be judged (sims/flooding-model/facts/seen-enough.ts):
//  - while a run is running, once a second, it reads ONLY the points added
//    since its last read (`readFloodTimeCourseSince`, the same read of the same
//    datasets as `readFloodTimeCourse`; nothing is pressed, set, called or
//    listened to inside the simulation's frame) and appends them to its own
//    copy, which it keeps until the next run starts (M0's "incremental" reader:
//    0 to 14 simulated hours stale at a cut, 36 of 36 cuts judged right, reads
//    under 0.1 ms);
//  - at a pause (the simulation's `SimulationStopped` while a run is open) it
//    reads the series whole, as at a natural end (M0: exact at every pause),
//    and appends a `time-course` entry with `readAt: "pause"` tied to the pause
//    entry (not again at a pause that adds no hour);
//  - at a cut (the entry that abandons the open run: `SimulationEnded` with
//    another reason, or Restart / Reload), whose series the simulation has
//    already emptied (M0), it appends the KEPT series as a `time-course` entry
//    with `readAt: "cut"` tied to that entry, if it holds a point;
//  - at a natural end it reads the last points and notes whether the kept
//    series equals the `time-course` entry F7 wrote (`liveReadLog()`).
// Without `tiers=1` none of this exists: no timer, no read, no entry.
//
// What this does not do: it adds no `engine` member to the flood adapter
// (`engine=causal` stays refused on flood), calls no policy, dispatches
// nothing, creates no element and sends nothing anywhere. The only entries it
// appends are the time-course entries above. Nothing reads the snapshot to
// act: there is no proposer. On another simulation the switch is refused with
// a stated reason (`window.__hazbot.factsRefused`), as `statements=1` is, and
// nothing is read or written.
import { FLOOD_CLAIM_MAP, FLOOD_CLAIM_PATHS, type EvidenceEntry, type FloodFacts, type FloodSnapshot, type MenuInterest, type StreamEvent } from "@hazbot/contracts";
import { createReachIn } from "@hazbot/sim-host";
import { readFloodTimeCourse, readFloodTimeCourseSince, type FloodTimeCourseRead, type FloodTimeCourseSinceRead } from "@hazbot/sim-host/sims/flooding-model";
import type { FloodSeenEnough, SimRunTracker } from "@hazbot/contracts";
import type { EvidenceRecord } from "../evidence/record";
import { expectedPointsOf, isSeriesTimeCourse, timeCourseDraft, timeCourseWanted, type TimeCourseSeries } from "../evidence/time-course";
import type { FloodFactsMember } from "../sims/flooding-model/facts/index";
import { resolveSim } from "../curricula/index";
import { engineFreeFacts } from "../curricula/parts";
import { buildFloodSnapshot } from "../sims/flooding-model/facts/snapshot";
import { createFloodRunTracker, floodRunLifecycle } from "../sims/flooding-model/run-lifecycle";
import type { FeatureContext } from "../main";
import { isStateReadFacts } from "./lab-facts";
import { impliedSwitchOn, situationsImplied } from "./situations-implies";

export const FLOOD_FACTS_PARAM = "facts";
// Plan 020, unit PA2 (fix 5): on with `facts=1`, or implied by `situations=1` when the URL does not name `facts`
// (./situations-implies.ts). Was: `facts=1` only.
export const floodFactsOn = (search: string): boolean => impliedSwitchOn(search, FLOOD_FACTS_PARAM);
// Plan 018, F2: the live reads' switch (needs facts=1). Plan 020, unit PA2: implied by situations=1 as facts is.
export const FLOOD_TIERS_PARAM = "tiers";
export const floodTiersOn = (search: string): boolean => impliedSwitchOn(search, FLOOD_TIERS_PARAM);
// Plan 018, F2: the interval of the incremental read (the amendment's "once a second").
export const LIVE_READ_INTERVAL_MS = 1000;

// One line of `timeCourseLog()`: an entry written, or why none was.
export type TimeCourseLogLine =
  | { readonly endedSeq: number; readonly written: number }
  | { readonly endedSeq: number | null; readonly notWritten: string };

// Plan 018, F2: one line of `liveReadLog()` (only with tiers=1).
export type LiveReadLogLine =
  | { readonly at: "pause" | "cut"; readonly eventSeq: number | null; readonly written: number; readonly points: number }
  | { readonly at: "pause" | "cut"; readonly eventSeq: number | null; readonly notWritten: string }
  | { readonly at: "natural end"; readonly eventSeq: number | null; readonly keptPoints: number; readonly keptEqualsEntry: boolean | null; readonly why?: string };

export interface LiveReadStatus {
  readonly reading: boolean;
  readonly reads: number;
  readonly refused: number;
  readonly keptPoints: number;
}

export interface FloodFactsHandle {
  facts(): FloodFacts;
  // Plan 012, G11: `{ claims: true }` supplies flood's claim table.
  // Plan 018, F2: `{ tiers: true }` adds the `seenEnough` part; X1: `{ claimTiers: true }` adds the `claimTiers` part.
  snapshot(options?: FloodSnapshotOptions): FloodSnapshot;
  // Plan 011, F7: every natural end the page handled, in order.
  timeCourseLog(): TimeCourseLogLine[];
  // Plan 018, F2: the snapshot's `seenEnough` part (built with tiers), as plain JSON.
  seenEnough(): FloodSeenEnough;
  // Plan 018, F2 (tiers=1 only; empty / not reading otherwise).
  liveReadLog(): LiveReadLogLine[];
  liveStatus(): LiveReadStatus;
}

export interface FloodSnapshotOptions {
  readonly claims?: boolean;
  readonly interest?: MenuInterest;
  // Plan 012, G12: the claim ids whose menus are carried.
  readonly menusFor?: readonly string[];
  // Plan 018, F2: adds the `seenEnough` part.
  readonly tiers?: boolean;
  // Plan 018, X1 (finding 2 of docs/completion/018-X1.md): adds F4's `claimTiers` part (buildFloodSnapshot's own
  // `claimTiers` option). Read-only, like every option here.
  readonly claimTiers?: boolean;
}

// The read of a finished run's series (the bridge's flood reader by default).
export type TimeCourseReader = (expectedPoints: number) => FloodTimeCourseRead;
// Plan 018, F2: the incremental read (the bridge's by default) and the timer.
export type TimeCourseSinceReader = (from: number) => FloodTimeCourseSinceRead;
export interface LiveReadOptions {
  readonly readSince?: TimeCourseSinceReader;
  // Calls `fn` every `ms` until the returned function is called.
  readonly every?: (fn: () => void, ms: number) => () => void;
}

// Plan 019, unit F2b: whether a facts member is of flood's record-fold shape (sims/flooding-model/facts/index.ts
// `FloodFactsMember`), the shape this mount's `facts()` and its readers assume: `fold` and `runOpen` (S8), with flood's
// own `pausedPastPeak` (D8), `consulted` and `seenEnough.liveReads`. Wildfire's member (no pause past the peak, its
// seen-enough moments by OD9) and the Lab's (its state read in the frame) are not.
export const FLOOD_FOLD_SHAPE = "fold, runOpen, pausedPastPeak, consulted, seenEnough.liveReads";
export function isFloodFoldFacts(f: unknown): f is FloodFactsMember {
  const m = f as { fold?: unknown; runOpen?: unknown; pausedPastPeak?: unknown; consulted?: unknown; seenEnough?: { liveReads?: unknown } } | null | undefined;
  const fn = (x: unknown): boolean => typeof x === "function";
  return m != null && fn(m.fold) && fn(m.runOpen) && fn(m.pausedPastPeak) && fn(m.consulted) && fn(m.seenEnough?.liveReads);
}

const isNaturalEnd = (e: StreamEvent): boolean =>
  e.name === "SimulationEnded" && (e.data as { reason?: unknown } | null | undefined)?.reason === "ByItself";

// Called from main.ts on every page. Returns null, and creates nothing, unless
// the URL carries `facts=1` on a flood page. `ctx.host` (to hear the natural
// end) and `ctx.frame` (for the bridge's read) are needed only for the time
// course; without the host nothing is heard and nothing is written.
export function mountFloodFacts(
  ctx: Pick<FeatureContext, "sim" | "debug"> & Partial<Pick<FeatureContext, "host" | "frame">>,
  record: Pick<EvidenceRecord, "entries"> & Partial<Pick<EvidenceRecord, "append">>,
  page: string,
  search: string,
  readTimeCourse?: TimeCourseReader,
  live?: LiveReadOptions,
): FloodFactsHandle | null {
  if (!floodFactsOn(search)) return null;
  // Plan 019, unit A6: decided by the simulation's facts member (sims/flooding-model/facts/index.ts), not by its key.
  // Unit F2b: by what this mount reads, never by the member's presence alone. The member must be read on a page whose
  // curriculum names no engine (curricula/parts.ts `engineFreeFacts`: wildfire's engine has its own facts, and its facts
  // member is its engine card's), and be of flood's record-fold shape (`isFloodFoldFacts`, below; it replaces A6's cast).
  // A simulation with no facts member (Connected Bio's) is refused in the words it had, which name flood's switch.
  const adapter = resolveSim(ctx.sim);
  const engineFree = engineFreeFacts(adapter);
  // Plan 016, unit L4: a facts member that reads its state in the frame (`series.read`; the Lab's) is mounted by
  // features/lab-facts.ts, not here: nothing of this mount is created, and nothing is refused.
  if (isStateReadFacts(engineFree.facts)) return null;
  if (!isFloodFoldFacts(engineFree.facts)) {
    // Plan 020, unit PA2: facts implied by situations=1 (not named in the URL) is silent where it does not apply.
    if (situationsImplied(search, FLOOD_FACTS_PARAM) === "implied") return null;
    const reason =
      engineFree.missing === "facts"
        ? `facts=1 is refused: it is flood's switch, and the simulation is "${ctx.sim.key}"`
        : engineFree.why !== null
          ? `facts=1 is refused: ${engineFree.why}`
          : `facts=1 is refused: the simulation "${ctx.sim.key}" has a facts member that is not of flood's record-fold shape (${FLOOD_FOLD_SHAPE})`;
    ctx.debug.factsRefused = reason;
    console.warn(reason);
    return null;
  }
  const simFacts: FloodFactsMember = engineFree.facts;
  const log: TimeCourseLogLine[] = [];
  const frame = ctx.frame;
  const read: TimeCourseReader | null = readTimeCourse ?? (frame ? (n) => readFloodTimeCourse(createReachIn(frame), n) : null);
  const append = record.append;
  // Plan 011, F7: the natural end, heard after the record appended it.
  ctx.host?.subscribe((event) => {
    if (!isNaturalEnd(event)) return;
    const entries = record.entries();
    let end: EvidenceEntry | undefined;
    for (let i = entries.length - 1; i >= 0; i--) {
      const e = entries[i]!;
      if (e.kind === "student-event" && e.data === event.data && e.name === event.name) {
        end = e;
        break;
      }
    }
    const not = (endedSeq: number | null, why: string): void => void log.push({ endedSeq, notWritten: why });
    if (end === undefined) return not(null, "the end is not in the record (held or refused)");
    const wanted = timeCourseWanted(entries, end, floodRunLifecycle);
    if (!wanted.ok) return not(end.seq, wanted.reason);
    if (read === null || append === undefined) return not(end.seq, "no bridge read on this page");
    const expected = expectedPointsOf(event.data);
    if (expected === null) return not(end.seq, "the end message gives no timeInHours");
    let got: FloodTimeCourseRead;
    try {
      got = read(expected);
    } catch (error) {
      return not(end.seq, `the read threw: ${String(error)}`);
    }
    if (!got.ok) return not(end.seq, `${got.reason}: ${got.detail}`);
    try {
      const entry = append(timeCourseDraft(end.seq, got));
      log.push({ endedSeq: end.seq, written: entry.seq });
    } catch (error) {
      not(end.seq, String(error instanceof Error ? error.message : error));
    }
  });
  const liveLog: LiveReadLogLine[] = [];
  const liveReads = floodTiersOn(search) ? mountLiveReads(ctx, record, read, frame, liveLog, live) : null;
  const handle: FloodFactsHandle = {
    facts: () => JSON.parse(JSON.stringify(simFacts.fold(record.entries(), page))) as FloodFacts,
    snapshot: (options?: FloodSnapshotOptions) => {
      const claims =
        options?.claims === true
          ? {
              map: FLOOD_CLAIM_MAP,
              paths: FLOOD_CLAIM_PATHS,
              ...(options.interest ? { interest: options.interest } : {}),
              ...(options.menusFor ? { menusFor: options.menusFor } : {}),
            }
          : undefined;
      // Plan 018, F2 and X1: without `tiers` or `claimTiers` the call is exactly as before.
      const tiers = options?.tiers === true;
      const claimTiers = options?.claimTiers === true;
      if (tiers || claimTiers) return buildFloodSnapshot(record.entries(), page, claims, { ...(tiers ? { tiers } : {}), ...(claimTiers ? { claimTiers } : {}) });
      return claims ? buildFloodSnapshot(record.entries(), page, claims) : buildFloodSnapshot(record.entries(), page);
    },
    timeCourseLog: () => log.map((l) => ({ ...l })),
    seenEnough: () => JSON.parse(JSON.stringify(buildFloodSnapshot(record.entries(), page, undefined, { tiers: true }).seenEnough)) as FloodSeenEnough,
    liveReadLog: () => liveLog.map((l) => ({ ...l })),
    liveStatus: () => liveReads?.status() ?? { reading: false, reads: 0, refused: 0, keptPoints: 0 },
  };
  ctx.debug.flood = handle;
  return handle;
}

// ---- Plan 018, unit F2: the live reads (tiers=1). See the header.

const lastEntryOf = (entries: readonly EvidenceEntry[], event: StreamEvent): EvidenceEntry | undefined => {
  for (let i = entries.length - 1; i >= 0; i--) {
    const e = entries[i]!;
    if (e.kind === "student-event" && e.data === event.data && e.name === event.name) return e;
  }
  return undefined;
};

function mountLiveReads(
  ctx: Partial<Pick<FeatureContext, "host">>,
  record: Pick<EvidenceRecord, "entries"> & Partial<Pick<EvidenceRecord, "append">>,
  read: TimeCourseReader | null,
  frame: FeatureContext["frame"] | undefined,
  log: LiveReadLogLine[],
  live: LiveReadOptions | undefined,
): { status(): LiveReadStatus } {
  const readSince: TimeCourseSinceReader | null = live?.readSince ?? (frame ? (from) => readFloodTimeCourseSince(createReachIn(frame), from) : null);
  const every =
    live?.every ??
    ((fn: () => void, ms: number) => {
      const id = setInterval(fn, ms);
      return () => clearInterval(id);
    });
  const append = record.append;
  // The page's own copy of the running run's series.
  let kept = { area: [] as (number | null)[], gauges: [] as (number | null)[][], holes: 0, nonFinite: 0 };
  let reads = 0;
  let refused = 0;
  let stop: (() => void) | null = null;
  let lastPausePoints = -1;
  const tracker: SimRunTracker = createFloodRunTracker();
  let n = 0;

  const readOnce = (): void => {
    if (readSince === null) return;
    let r: FloodTimeCourseSinceRead;
    try {
      r = readSince(kept.area.length);
    } catch {
      refused++;
      return;
    }
    if (!r.ok) {
      refused++;
      return;
    }
    reads++;
    if (r.area.length === 0) return;
    if (kept.gauges.length === 0) kept.gauges = r.gauges.map(() => []);
    if (r.gauges.length !== kept.gauges.length) {
      refused++;
      return;
    }
    kept.area.push(...r.area);
    r.gauges.forEach((g, k) => kept.gauges[k]!.push(...g));
    kept.holes += r.holes;
    kept.nonFinite += r.nonFinite;
  };
  const keptSeries = (): TimeCourseSeries => ({ points: kept.area.length, holes: kept.holes, nonFinite: kept.nonFinite, area: kept.area, gauges: kept.gauges });
  const halt = (): void => {
    stop?.();
    stop = null;
  };
  const write = (at: "pause" | "cut", eventSeq: number, s: TimeCourseSeries): void => {
    if (append === undefined) return void log.push({ at, eventSeq, notWritten: "no record append on this page" });
    try {
      const entry = append(timeCourseDraft(eventSeq, s, at));
      log.push({ at, eventSeq, written: entry.seq, points: s.points });
    } catch (error) {
      log.push({ at, eventSeq, notWritten: String(error instanceof Error ? error.message : error) });
    }
  };

  ctx.host?.subscribe((event) => {
    const t = tracker.observe(event.name, event.data, ++n);
    if (t.kind === "started") {
      kept = { area: [], gauges: [], holes: 0, nonFinite: 0 };
      lastPausePoints = -1;
      halt();
      stop = every(readOnce, LIVE_READ_INTERVAL_MS);
      return;
    }
    if (t.kind === "completed") {
      readOnce();
      halt();
      const entries = record.entries();
      const end = lastEntryOf(entries, event);
      const tc = end === undefined ? undefined : entries.find((e) => isSeriesTimeCourse(e) && e.readAt === undefined && e.endedSeq === end.seq);
      if (end === undefined || tc === undefined || !isSeriesTimeCourse(tc)) {
        return void log.push({ at: "natural end", eventSeq: end?.seq ?? null, keptPoints: kept.area.length, keptEqualsEntry: null, why: "no time-course entry for this end" });
      }
      const mine = timeCourseDraft(end.seq, keptSeries());
      const same = JSON.stringify([mine.points, mine.holes, mine.nonFinite, mine.area, mine.gauges]) === JSON.stringify([tc.points, tc.holes, tc.nonFinite, tc.area, tc.gauges]);
      return void log.push({ at: "natural end", eventSeq: end.seq, keptPoints: kept.area.length, keptEqualsEntry: same });
    }
    if (t.kind === "abandoned") {
      halt();
      const cut = lastEntryOf(record.entries(), event);
      if (cut === undefined) return void log.push({ at: "cut", eventSeq: null, notWritten: "the cut is not in the record (held or refused)" });
      if (kept.area.length === 0) return void log.push({ at: "cut", eventSeq: cut.seq, notWritten: "the kept series holds no point" });
      return write("cut", cut.seq, keptSeries());
    }
    if (event.name === "SimulationStopped" && tracker.openSeq !== null) {
      readOnce();
      const pause = lastEntryOf(record.entries(), event);
      if (pause === undefined) return void log.push({ at: "pause", eventSeq: null, notWritten: "the pause is not in the record (held or refused)" });
      if (read === null) return void log.push({ at: "pause", eventSeq: pause.seq, notWritten: "no bridge read on this page" });
      const expected = expectedPointsOf(event.data);
      if (expected === null) return void log.push({ at: "pause", eventSeq: pause.seq, notWritten: "the pause message gives no timeInHours" });
      if (expected === lastPausePoints) return void log.push({ at: "pause", eventSeq: pause.seq, notWritten: "no hour added since the last pause read" });
      let got: FloodTimeCourseRead;
      try {
        got = read(expected);
      } catch (error) {
        return void log.push({ at: "pause", eventSeq: pause.seq, notWritten: `the read threw: ${String(error)}` });
      }
      if (!got.ok) return void log.push({ at: "pause", eventSeq: pause.seq, notWritten: `${got.reason}: ${got.detail}` });
      lastPausePoints = expected;
      write("pause", pause.seq, got);
    }
  });
  return { status: () => ({ reading: stop !== null, reads, refused, keptPoints: kept.area.length }) };
}
