// The snapshot an external source reads (REQ §4.6, plan Unit E8): the same
// facts and learner state the policy reads, what is left of the budget, the
// open episode, the page and the recent decisions, as plain JSON meant to be
// sent to an outside model. Nothing here sends it anywhere.
//
// Rules, each checked by external/snapshot.test.ts:
//  - versioned (`schemaVersion`); the JSON Schema is snapshot.schema.json,
//    generated from the table in snapshot-schema.ts;
//  - no name or account identifier: the engine has none, and no key in the
//    snapshot is named like one;
//  - no string longer than SNAPSHOT_TEXT_MAX (280) characters anywhere: a
//    longer one (the student's own words in the thinking box, an answer to a
//    question) is cut to 280 and `<key>Truncated: true` is written beside it,
//    and its path is listed in `truncatedPaths`. The fact that the text exists
//    is never dropped;
//  - round-trips through JSON.stringify / JSON.parse unchanged.
//
// Pure: no DOM, no clock (the caller passes `now`).
import {
  ENGINE_BUDGET,
  ENGINE_TARGET_IDS,
  GRAPH_SERIES,
  INTENT_NAMES,
  LADDER_RUNGS,
  SNAPSHOT_RECENT_MAX,
  SNAPSHOT_TEXT_MAX,
  SNAPSHOT_VERSION,
  type EngineSnapshot,
  type EvidenceEntry,
  type Facts,
  type LadderRung,
  type LearnerState,
  type RecentDecision,
  type SnapshotState,
} from "@hazbot/contracts";
import type { LadderState } from "../ladder/index";
import { inquiryOf } from "../state/pages";
import { isEngineTargetId } from "../facts/supports";

export interface SnapshotInput {
  readonly now: number;
  readonly page: string | null;
  readonly supported: boolean;
  readonly facts: Facts | null;
  readonly state: LearnerState | null;
  readonly ladder: LadderState;
  readonly questionsAsked: number;
  readonly openQuestion: string | null;
  readonly entries: readonly EvidenceEntry[];
  // Plan 009, unit M1: true when the snapshot is taken with a statement table
  // (createExternal's `statements`); the state's `ideas` is then carried.
  // Absent or false (every caller before M1), the snapshot is what it was.
  readonly ideas?: boolean;
  // Overrides, for tests.
  readonly limits?: Partial<{ maxInterventions: number; minQuietIntervalMs: number }>;
}

// Cut `s` to at most `max` UTF-16 units without splitting a surrogate pair.
export function cut(s: string, max: number): string {
  if (s.length <= max) return s;
  const end = /[\ud800-\udbff]/.test(s[max - 1]!) ? max - 1 : max;
  return s.slice(0, end);
}

// Returns a deep copy of `value` with every string over `max` cut and marked.
// Objects get `<key>Truncated: true` beside the key; a long string inside an
// array is cut and the array's index is recorded in `<key>TruncatedAt` beside
// the array. `paths` collects every cut place, as `a.b[2].c`.
export function truncateStrings(value: unknown, max: number, paths: string[], at = "$"): unknown {
  if (typeof value === "string") return cut(value, max);
  if (Array.isArray(value)) return value.map((v, i) => truncateStrings(v, max, paths, `${at}[${i}]`));
  if (value !== null && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (typeof v === "string" && v.length > max) {
        out[k] = cut(v, max);
        out[`${k}Truncated`] = true;
        paths.push(`${at}.${k}`);
      } else if (Array.isArray(v) && v.some((x) => typeof x === "string" && x.length > max)) {
        const idx: number[] = [];
        out[k] = v.map((x, i) => {
          if (typeof x === "string" && x.length > max) {
            idx.push(i);
            paths.push(`${at}.${k}[${i}]`);
          }
          return truncateStrings(x, max, paths, `${at}.${k}[${i}]`);
        });
        out[`${k}TruncatedAt`] = idx;
      } else {
        out[k] = truncateStrings(v, max, paths, `${at}.${k}`);
      }
    }
    return out;
  }
  return value;
}

// The decisions on the page, newest last, from the record: ladder supports
// (a climb is one per rung), refusals, and questions asked.
export function recentDecisions(entries: readonly EvidenceEntry[], page: string | null): RecentDecision[] {
  const out: RecentDecision[] = [];
  for (const e of entries) {
    if (page !== null && e.rung !== page) continue;
    if (e.kind === "support") {
      // A statement posed at the ask rung (plan 007, T5) is a support about an
      // idea; idea targets are not emitted (plan 007 amendment 13, 15).
      if (!isEngineTargetId(e.target)) continue;
      out.push({ seq: e.seq, kind: "support", intent: e.intent, target: e.target, ladderRung: e.ladderRung, source: e.source, reason: null });
    } else if (e.kind === "intent-refused") {
      out.push({ seq: e.seq, kind: "refused", intent: e.intent, target: e.target, ladderRung: null, source: null, reason: e.reason });
    } else if (e.kind === "elicitation" && e.response === null) {
      out.push({ seq: e.seq, kind: "question", intent: "elicit", target: null, ladderRung: null, source: null, reason: null });
    }
  }
  return out.slice(-SNAPSHOT_RECENT_MAX);
}

// The learner state with each evidence item's `name` written as `event`.
// `ideas` (plan 007, T4) is dropped unless `withIdeas` (plan 009, unit M1:
// the snapshot was taken with a statement table), and then written last. It
// holds ids, statuses, seqs, pages, stamps, kinds and polarities: no
// student's words (a Wonder's prediction text stays in the record).
export function snapshotState(state: LearnerState, withIdeas = false): SnapshotState {
  const { ideas, ...kept } = state;
  const out = { ...kept, evidence: state.evidence.map(({ name, ...rest }) => ({ ...rest, event: name })) };
  return withIdeas && ideas !== undefined ? { ...out, ideas } : out;
}

export function buildSnapshot(input: SnapshotInput): EngineSnapshot {
  const maxInterventions = input.limits?.maxInterventions ?? ENGINE_BUDGET.maxInterventionsPerPageVisit;
  const minQuiet = input.limits?.minQuietIntervalMs ?? ENGINE_BUDGET.minQuietIntervalMs;
  const b = input.ladder.budget;
  const started = b.started + input.questionsAsked;
  const open = input.ladder.open;
  const raw: EngineSnapshot = {
    schemaVersion: SNAPSHOT_VERSION,
    takenAt: input.now,
    page: { rung: input.page, inquiry: inquiryOf(input.page), supported: input.supported },
    facts: input.facts,
    state: input.state === null ? null : snapshotState(input.state, input.ideas === true),
    budget: {
      interventionsRemaining: Math.max(0, maxInterventions - started),
      interventionsStarted: started,
      maxInterventions,
      minQuietIntervalMs: minQuiet,
      lastEpisodeEndedAt: b.lastEndedAt,
      runInProgress: input.ladder.runInProgress,
    },
    // An open episode on an idea (a statement posed, plan 007 T5) is not
    // emitted: the snapshot's targets are the engine's only (amendment 15).
    openEpisode: open && isEngineTargetId(open.target)
      ? {
          id: open.id,
          intent: open.intent,
          target: open.target,
          source: open.source,
          startRung: open.startRung,
          ceiling: open.ceiling,
          rung: open.rung,
          phase: open.phase,
        }
      : null,
    openQuestion: input.openQuestion,
    recentDecisions: recentDecisions(input.entries, input.page),
    menu: {
      intents: [...INTENT_NAMES],
      targets: [...ENGINE_TARGET_IDS],
      rungs: LADDER_RUNGS.map((r) => r.rung as LadderRung),
      series: [...GRAPH_SERIES],
    },
    truncatedPaths: [],
  };
  const paths: string[] = [];
  const cutSnapshot = truncateStrings(raw, SNAPSHOT_TEXT_MAX, paths) as EngineSnapshot;
  // Plain JSON, however it was built (drops undefined, copies everything).
  return JSON.parse(JSON.stringify({ ...cutSnapshot, truncatedPaths: paths })) as EngineSnapshot;
}
