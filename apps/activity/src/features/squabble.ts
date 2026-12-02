// The silent squabble's turn-taking plan (owner decision FR-16, plan
// docs/plans/2026-11-20-002-feat-hazbot-family-rig-plan.md, "Family-ready
// pass"). Pure and seeded, so Node tests can hold it to the decision; the
// activity's family (family.ts `deliberate`) plays it.
//
// A plan is a run of SEGMENTS, each 0.6-1.3 s, covering the whole squabble.
// In each segment one sibling talks (sometimes two at once: it is heated) at
// another; everyone else listens. On top of the segments come two kinds of
// moment:
// - interject: a listener cuts in with a sharp "but-!" (squabble-interject);
// - evidence (owner, 2026-11-30: "One or another should occasionally gesture
//   or look toward the elements on the screen as they argue, making clear that
//   they're taking the evidence from the simulation and student artifacts into
//   consideration"): a talker points at, or sweeps a hand over, the simulation
//   or the student's thinking box, and the others look where it gestures.

export const SQUABBLE_MIN_SECONDS = 3;
export const SQUABBLE_MAX_SECONDS = 5;
export const SQUABBLE_DEFAULT_SECONDS = 4;
export const SEGMENT_MIN = 0.6;
export const SEGMENT_MAX = 1.3;
/** Chance that a segment has a second talker (needs three or more siblings). */
export const OVERLAP_CHANCE = 0.3;
/** Chance that a segment has a listener cutting in. */
export const INTERJECT_CHANCE = 0.4;
/** About one evidence gesture per this many seconds; never fewer than one. */
export const EVIDENCE_EVERY = 1.6;
/** How long the others follow an evidence gesture with their eyes. */
export const EVIDENCE_LOOK = 0.9;

export type EvidenceTarget = "sim" | "thinking";

export interface SquabbleSegment {
  readonly start: number;
  readonly end: number;
  /** talker -> the sibling it argues with */
  readonly talk: readonly { readonly who: number; readonly at: number }[];
}
export interface SquabbleMoment {
  readonly t: number;
  readonly kind: "interject" | "evidence";
  readonly who: number;
  /** interject: whom it cuts in on */
  readonly at?: number;
  /** evidence: where it gestures, and how ("point" holds a pointing arm; "indicate" sweeps a hand over a region) */
  readonly target?: EvidenceTarget;
  readonly gesture?: "point" | "indicate";
}
export interface SquabblePlan {
  readonly seconds: number;
  readonly segments: readonly SquabbleSegment[];
  readonly moments: readonly SquabbleMoment[];
}

/** mulberry32: a small seeded generator, 0 <= x < 1. */
export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function clampSeconds(s: number | undefined): number {
  const v = s ?? SQUABBLE_DEFAULT_SECONDS;
  return Math.min(SQUABBLE_MAX_SECONDS, Math.max(SQUABBLE_MIN_SECONDS, Number.isFinite(v) ? v : SQUABBLE_DEFAULT_SECONDS));
}

export function planSquabble(n: number, seconds: number | undefined, rng: () => number, { thinking = false } = {}): SquabblePlan {
  const total = clampSeconds(seconds);
  const pick = (k: number) => Math.floor(rng() * k);
  const other = (who: number, prefer?: number): number => {
    if (n < 2) return who;
    if (prefer !== undefined && prefer !== who && rng() < 0.7) return prefer; // answer the one who just spoke
    let o = pick(n - 1);
    if (o >= who) o++;
    return o;
  };

  // segments: lengths 0.6-1.3 s; the last is stretched or merged so none is short
  const segments: SquabbleSegment[] = [];
  let t = 0;
  let last = -1;
  while (t < total - 1e-9) {
    let len = SEGMENT_MIN + rng() * (SEGMENT_MAX - SEGMENT_MIN);
    if (total - (t + len) < SEGMENT_MIN) len = total - t; // fold the remainder into this one
    let who = n < 2 ? 0 : pick(n);
    if (n >= 2 && who === last) who = (who + 1 + pick(n - 1)) % n;
    const talk = [{ who, at: other(who, last >= 0 ? last : undefined) }];
    if (n >= 3 && rng() < OVERLAP_CHANCE) {
      const second = talk[0]!.at; // the one being argued at argues back over it
      talk.push({ who: second, at: who });
    }
    segments.push({ start: t, end: t + len, talk });
    last = who;
    t += len;
  }
  // with two or more siblings, at least two of them talk
  if (n >= 2 && new Set(segments.flatMap((s) => s.talk.map((x) => x.who))).size < 2 && segments.length > 1) {
    const s = segments[1]!;
    const a = segments[0]!.talk[0]!.who;
    const b = (a + 1) % n;
    segments[1] = { ...s, talk: [{ who: b, at: a }] };
  }

  const moments: SquabbleMoment[] = [];
  for (const s of segments) {
    const talkers = new Set(s.talk.map((x) => x.who));
    const listeners = Array.from({ length: n }, (_, i) => i).filter((i) => !talkers.has(i));
    if (listeners.length && s.end - s.start > 0.7 && rng() < INTERJECT_CHANCE) {
      const who = listeners[pick(listeners.length)]!;
      moments.push({ t: s.start + 0.25 + rng() * (s.end - s.start - 0.55), kind: "interject", who, at: s.talk[0]!.who });
    }
  }
  // evidence gestures: spread over the squabble, by a talker of the segment
  // they fall in, never in the last 0.6 s (it must finish before emerging)
  const count = Math.max(1, Math.round(total / EVIDENCE_EVERY));
  const span = total - 0.6 - 0.3;
  for (let k = 0; k < count; k++) {
    const at = 0.3 + span * ((k + 0.25 + 0.5 * rng()) / count);
    const seg = segments.find((s) => at >= s.start && at < s.end) ?? segments[segments.length - 1]!;
    const who = seg.talk[pick(seg.talk.length)]!.who;
    // when the thinking box is on screen, the first gesture goes to it, so
    // the student's own artifact is always taken into consideration
    const target: EvidenceTarget = thinking && (k === 0 || rng() < 0.4) ? "thinking" : "sim";
    moments.push({ t: at, kind: "evidence", who, target, gesture: rng() < 0.5 ? "point" : "indicate" });
  }
  // an interject never lands on the gesturer during its gesture
  const clean = moments.filter(
    (m) => m.kind === "evidence" || !moments.some((e) => e.kind === "evidence" && e.who === m.who && Math.abs(e.t - m.t) < 1.0),
  );
  clean.sort((a, b) => a.t - b.t);
  return { seconds: total, segments, moments: clean };
}

/** Who talks at time t (for tests and the debug handle). */
export function talkersAt(plan: SquabblePlan, t: number): number[] {
  const s = plan.segments.find((x) => t >= x.start && t < x.end) ?? plan.segments[plan.segments.length - 1];
  return s ? s.talk.map((x) => x.who) : [];
}
