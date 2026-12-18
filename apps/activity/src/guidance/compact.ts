// Plan 033, unit F1 (docs/completion/033-F1.md): compact evidence. Two SEMANTIC reductions of a student's
// interaction history, each with a report of what it lost. Neither is file compression, and the full native history
// always stays local.
//
//  - `apWindow`: the compatibility profile. It mirrors Activity Player's log forwarder (pinned reference:
//    concord-consortium/activity-player@63aa3637, src/components/chat/chat-log-forwarder.ts): repeated actions of the
//    same name from one interactive and visit keep the LATEST payload in a fixed three-second window measured from the
//    FIRST event; a later event does not move the deadline; distinct action names stay separate. Under a burst this
//    can fold two completed runs into one.
//  - `scopedWindow`: the Hazbot profile (a proposed extension, not a provider contract). Only replaceable SETTINGS are
//    coalesced, keyed by run, actor, action, zone and field; every other event is a boundary that first seals what is
//    pending, so distinct runs, completions and commitments are never merged, and source order is kept.
//
//  - `fitInterval`: the service's bounded interval (pinned reference: concord-consortium/report-service@a766973b,
//    functions/src/chat/fl/activity-buffer.ts): at most twelve events, folding the oldest settings first, then other
//    logs, then run completions, with the system opportunity observation always last; and a byte limit measured in
//    UTF-8. When it cannot fit, the turn is not grounded: null.
//  - `advanceAck`: an acknowledged cursor moves only on a matched acceptance in the same capture epoch.
//
// All pure. Nothing here sends anything.
import type { EvidenceEntry } from "@hazbot/contracts";

export const AP_WINDOW_MS = 3000;
export const INTERVAL_MAX_EVENTS = 12;
export const CONTEXT_MAX_BYTES = 24_576;

export interface Observation {
  // The native seq it came from, and milliseconds since the first entry.
  readonly seq: number;
  readonly ms: number;
  readonly name: string;
  readonly actor: "student" | "hazbot" | "unknown";
  // A scoped alias of the run it belongs to ("A", "B", ...), or null before the first run.
  readonly run: string | null;
  readonly zone: string | null;
  readonly field: string | null;
  readonly value: string | number | boolean | null;
}
// An observation that survived a reduction, with the seqs it stands for.
export interface Kept extends Observation {
  readonly source: readonly number[];
  readonly first: Observation["value"];
}

export const SETTING_EVENTS: readonly string[] = ["WindUpdated", "ZoneUpdated", "ZonesCountChanged", "RainIntensityUpdated", "StormDurationUpdated", "StartingWaterLevelUpdated"];
// Motion noise the forwarder filters: never a domain event.
export const NOISE_EVENTS: readonly string[] = ["MouseEnter", "MouseLeave", "mouseenter", "mouseleave", "ViewportVisibilityChanged"];
export const isSetting = (name: string): boolean => SETTING_EVENTS.includes(name);

export const utf8Bytes = (x: unknown): number => new TextEncoder().encode(typeof x === "string" ? x : JSON.stringify(x)).length;

const scalar = (v: unknown): Observation["value"] => (typeof v === "string" || typeof v === "number" || typeof v === "boolean" ? v : null);

// Native entries of one page, as observations: the student's and the system's simulation events, with run aliases.
// A setting event with several fields becomes one observation per field. Learner writing is never read.
export function normalize(prefix: readonly EvidenceEntry[], page: string): Observation[] {
  const out: Observation[] = [];
  const t0 = prefix[0]?.at ?? 0;
  let runs = 0;
  let inRun = false;
  for (const e of prefix) {
    if (e.kind !== "student-event" || e.rung !== page || NOISE_EVENTS.includes(e.name)) continue;
    if (e.name === "SimulationStarted") {
      runs++;
      inRun = true;
    }
    // A setting changed between runs belongs to the run it prepares.
    const run = String.fromCharCode(64 + (inRun || runs === 0 ? Math.max(runs, 1) : runs + 1));
    const base = { seq: e.seq, ms: e.at - t0, name: e.name, actor: e.actor === "student" ? ("student" as const) : e.actor === "hazbot" ? ("hazbot" as const) : ("unknown" as const), run };
    const data = (e.data !== null && typeof e.data === "object" ? e.data : {}) as Record<string, unknown>;
    if (isSetting(e.name)) {
      const zone = scalar(data.zone);
      const fields = Object.keys(data).filter((k) => k !== "zone");
      if (fields.length === 0) out.push({ ...base, zone: zone === null ? null : String(zone), field: null, value: null });
      for (const f of fields) out.push({ ...base, zone: zone === null ? null : String(zone), field: f, value: scalar(data[f]) });
    } else out.push({ ...base, zone: null, field: null, value: null });
    if (e.name === "SimulationEnded" || e.name === "SimulationRestarted") inRun = false;
  }
  return out;
}

function reduce(obs: readonly Observation[], scoped: boolean): Kept[] {
  const pending = new Map<string, Kept & { deadline: number }>();
  const out: Kept[] = [];
  const flush = (ms: number): void => {
    const due = [...pending.entries()].filter(([, v]) => v.deadline <= ms).sort(([, a], [, b]) => (scoped ? a.seq - b.seq : a.deadline - b.deadline || a.seq - b.seq));
    for (const [k, v] of due) {
      const { deadline: _deadline, ...kept } = v;
      out.push(kept);
      pending.delete(k);
    }
  };
  for (const o of obs) {
    flush(o.ms);
    if (scoped && !isSetting(o.name)) {
      // A boundary: seal every pending setting BEFORE it, then keep it whole.
      flush(Infinity);
      out.push({ ...o, source: [o.seq], first: o.value });
      continue;
    }
    const key = JSON.stringify(scoped ? [o.run, o.actor, o.name, o.zone, o.field] : [o.name]);
    const old = pending.get(key);
    pending.set(key, old ? { ...o, source: [...old.source, o.seq], first: old.first, deadline: old.deadline } : { ...o, source: [o.seq], first: o.value, deadline: o.ms + AP_WINDOW_MS });
  }
  flush(Infinity);
  return scoped ? out.sort((a, b) => a.seq - b.seq) : out;
}
export const apWindow = (obs: readonly Observation[]): Kept[] => reduce(obs, false);
export const scopedWindow = (obs: readonly Observation[]): Kept[] => reduce(obs, true);

export interface LossReport {
  readonly profile: "ap-window" | "hazbot-scoped";
  readonly source: number;
  readonly kept: number;
  // Source observations that a kept one replaced.
  readonly replaced: number;
  readonly runCompletionsSource: number;
  readonly runCompletionsKept: number;
  // Seqs that no longer appear on their own.
  readonly foldedSeqs: readonly number[];
}
export function lossOf(profile: LossReport["profile"], source: readonly Observation[], kept: readonly Kept[]): LossReport {
  const survive = new Set(kept.map((k) => k.seq));
  const ends = (xs: readonly { name: string }[]) => xs.filter((x) => x.name === "SimulationEnded").length;
  return { profile, source: source.length, kept: kept.length, replaced: source.length - kept.length, runCompletionsSource: ends(source), runCompletionsKept: ends(kept), foldedSeqs: source.map((s) => s.seq).filter((s) => !survive.has(s)) };
}

// The bounded interval. `events` are in order with the opportunity observation LAST; it is never folded.
export function fitInterval<T extends { readonly name: string }>(events: readonly T[], maxBytes: number = CONTEXT_MAX_BYTES, maxEvents: number = INTERVAL_MAX_EVENTS): { readonly keep: T[]; readonly folded: T[] } | null {
  const keep = [...events];
  const folded: T[] = [];
  const priority = (x: T): number => (isSetting(x.name) ? 0 : x.name === "SimulationEnded" ? 2 : 1);
  while (keep.length > maxEvents || utf8Bytes(keep) > maxBytes) {
    if (keep.length <= 1) return null;
    let first = 0;
    for (let i = 1; i < keep.length - 1; i++) if (priority(keep[i]!) < priority(keep[first]!)) first = i;
    folded.push(keep.splice(first, 1)[0]!);
  }
  return { keep, folded };
}

export const ACCEPTING_OUTCOMES = ["reply", "no_reply", "suppressed"] as const;
// The acknowledged cursor after a receipt: it advances only for a matched acceptance in the same epoch, forward, and
// never beyond what was sent. A failure, an unknown status, another epoch or a backward cursor leave it where it was.
export function advanceAck(epoch: string, ack: number, sentTo: number, receipt: { readonly epoch: string; readonly to: number; readonly outcome: string } | null | undefined): number {
  if (!receipt || receipt.epoch !== epoch || !Number.isSafeInteger(receipt.to) || receipt.to <= ack || receipt.to > sentTo || !(ACCEPTING_OUTCOMES as readonly string[]).includes(receipt.outcome)) return ack;
  return receipt.to;
}
