// Plan 011, unit F4 (decision D9): flood's facts and snapshot on the page's
// debug handle, behind a NEW page switch `facts=1` (off by default, in the
// style of `statements=1`, `tour=1` and `inspect=1`). Without the switch
// nothing of this exists: main.ts calls `mountFloodFacts`, which returns at
// once.
//
// With it, on a flood page, `window.__hazbot.flood` gets two readers:
//  - `facts()`: deriveFloodFacts(record entries, page) (unit F3);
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
// What this does not do: it adds no `engine` member to the flood adapter
// (`engine=causal` stays refused on flood), calls no policy, dispatches
// nothing, creates no element and sends nothing anywhere. The only entries it
// appends are the time-course entries above. Nothing reads the snapshot to
// act: there is no proposer. On another simulation the switch is refused with
// a stated reason (`window.__hazbot.factsRefused`), as `statements=1` is, and
// nothing is read or written.
import { FLOOD_CLAIM_MAP, FLOOD_CLAIM_PATHS, type EvidenceEntry, type FloodFacts, type FloodSnapshot, type MenuInterest, type StreamEvent } from "@hazbot/contracts";
import { createReachIn } from "@hazbot/sim-host";
import { readFloodTimeCourse, type FloodTimeCourseRead } from "@hazbot/sim-host/sims/flooding-model";
import type { EvidenceRecord } from "../evidence/record";
import { expectedPointsOf, timeCourseDraft, timeCourseWanted } from "../evidence/time-course";
import { deriveFloodFacts } from "../sims/flooding-model/facts/fold";
import { buildFloodSnapshot } from "../sims/flooding-model/facts/snapshot";
import { floodRunLifecycle } from "../sims/flooding-model/run-lifecycle";
import type { FeatureContext } from "../main";

export const FLOOD_FACTS_PARAM = "facts";
export const floodFactsOn = (search: string): boolean => new URLSearchParams(search).get(FLOOD_FACTS_PARAM) === "1";

const FLOOD_KEY = "flooding-model";

// One line of `timeCourseLog()`: an entry written, or why none was.
export type TimeCourseLogLine =
  | { readonly endedSeq: number; readonly written: number }
  | { readonly endedSeq: number | null; readonly notWritten: string };

export interface FloodFactsHandle {
  facts(): FloodFacts;
  // Plan 012, G11: `{ claims: true }` supplies flood's claim table.
  snapshot(options?: FloodSnapshotOptions): FloodSnapshot;
  // Plan 011, F7: every natural end the page handled, in order.
  timeCourseLog(): TimeCourseLogLine[];
}

export interface FloodSnapshotOptions {
  readonly claims?: boolean;
  readonly interest?: MenuInterest;
  // Plan 012, G12: the claim ids whose menus are carried.
  readonly menusFor?: readonly string[];
}

// The read of a finished run's series (the bridge's flood reader by default).
export type TimeCourseReader = (expectedPoints: number) => FloodTimeCourseRead;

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
): FloodFactsHandle | null {
  if (!floodFactsOn(search)) return null;
  if (ctx.sim.key !== FLOOD_KEY) {
    const reason = `facts=1 is refused: it is flood's switch, and the simulation is "${ctx.sim.key}"`;
    ctx.debug.factsRefused = reason;
    console.warn(reason);
    return null;
  }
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
  const handle: FloodFactsHandle = {
    facts: () => JSON.parse(JSON.stringify(deriveFloodFacts(record.entries(), page))) as FloodFacts,
    snapshot: (options?: FloodSnapshotOptions) =>
      options?.claims === true
        ? buildFloodSnapshot(record.entries(), page, {
            map: FLOOD_CLAIM_MAP,
            paths: FLOOD_CLAIM_PATHS,
            ...(options.interest ? { interest: options.interest } : {}),
            ...(options.menusFor ? { menusFor: options.menusFor } : {}),
          })
        : buildFloodSnapshot(record.entries(), page),
    timeCourseLog: () => log.map((l) => ({ ...l })),
  };
  ctx.debug.flood = handle;
  return handle;
}
