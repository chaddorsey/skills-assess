// Covers and holds (R18, OD2, K3, K8). Both go through one Shield. A hold has
// a reason, a way out the student can reach (a registered predicate over the
// event stream) and a maximum duration. It ends in exactly one of three ways:
//   released  — its predicate was satisfied by the stream  → `hold-released`
//   expired   — its maximum was reached first              → `hold-expired`
//   cancelled — its owner was cancelled (a script stopped) → no evidence entry;
//               the contracts have no kind for it (see docs/completion/U9.md)
// Release is decided only here, by code reading the stream.
//
// This module is driven by the dispatcher. Nothing else should start a hold.

import { PREDICATE_NEEDS } from "@hazbot/contracts";
import type {
  AnchorId,
  EvidenceDraft,
  EvidenceEntry,
  HoldAction,
  PredicateName,
  Shield,
  ShieldEndReason,
  ShieldSpec,
  ShieldState,
  StreamEvent,
} from "@hazbot/contracts";
import { createMatcher, createRunningTracker } from "./predicates";
import type { Matcher } from "./predicates";
import type { Rejection } from "./validate";

// ---- Ports ------------------------------------------------------------------

// Injectable timers, so nothing here touches the wall clock directly.
export interface Timers {
  set(fn: () => void, ms: number): unknown;
  clear(handle: unknown): void;
}
export const defaultTimers: Timers = {
  set: (fn, ms) => setTimeout(fn, ms),
  clear: (handle) => clearTimeout(handle as ReturnType<typeof setTimeout>),
};

// The simulation's event stream, as the LARA host delivers it.
export interface EventStreamPort {
  subscribe(listener: (event: StreamEvent) => void): () => void;
}

// The part of the evidence record the dispatcher and holds use.
export interface RecordPort {
  append(draft: EvidenceDraft): EvidenceEntry;
  entries(): readonly EvidenceEntry[];
}

// ---- The default shield -------------------------------------------------------

// An optional extension of the contracts' Shield. A hold is "passable" when
// every step its predicate still needs is on the held control itself, so the
// presentation must let the student through or the hold could only expire
// (the Start-hold tension recorded in docs/completion/U2.md). A Shield that
// implements `setPassable` is told; one that does not is simply not told.
export interface PassableShield extends Shield {
  setPassable?(id: number, passable: boolean): void;
}

export interface CountingShield extends Shield {
  setPassable(id: number, passable: boolean): void;
  // True when the anchor is blocked and every shield on it is a passable hold.
  isPassable(anchor: AnchorId): boolean;
  active(): readonly { readonly id: number; readonly spec: ShieldSpec; readonly passable: boolean }[];
  // Every shield that has ended, in order, with why.
  ended(): readonly { readonly id: number; readonly spec: ShieldSpec; readonly why: ShieldEndReason }[];
}

// A minimal in-memory Shield with no DOM (Unit 13 builds the presentation).
// `isBlocked` follows the contract exactly: blocked while the count is above zero.
export function createCountingShield(): CountingShield {
  const up = new Map<number, { spec: ShieldSpec; passable: boolean }>();
  const done: { id: number; spec: ShieldSpec; why: ShieldEndReason }[] = [];
  let nextId = 1;
  const on = (anchor: AnchorId) => [...up.values()].filter((s) => s.spec.anchor === anchor);
  return {
    put(spec) {
      const id = nextId++;
      up.set(id, { spec, passable: false });
      return id;
    },
    end(id, why) {
      const s = up.get(id);
      if (!s) return;
      up.delete(id);
      done.push({ id, spec: s.spec, why });
    },
    isBlocked: (anchor) => on(anchor).length > 0,
    state(): ShieldState {
      const counts: { [A in AnchorId]?: number } = {};
      for (const s of up.values()) counts[s.spec.anchor] = (counts[s.spec.anchor] ?? 0) + 1;
      return { counts };
    },
    setPassable(id, passable) {
      const s = up.get(id);
      if (s) s.passable = passable;
    },
    isPassable(anchor) {
      const all = on(anchor);
      return all.length > 0 && all.every((s) => s.spec.kind === "hold" && s.passable);
    },
    active: () => [...up.entries()].map(([id, s]) => ({ id, spec: s.spec, passable: s.passable })),
    ended: () => done,
  };
}

// ---- The manager --------------------------------------------------------------

export type HoldEnd = "released" | "expired" | "cancelled";

export interface ActiveHold {
  // The `seq` of the hold's `action-dispatched` entry; null only in the
  // instant between the shield going up and the entry being written.
  readonly holdSeq: number | null;
  readonly shieldId: number;
  readonly anchor: AnchorId;
  readonly reason: string;
  readonly until: PredicateName;
  readonly maxMs: number;
  readonly startedAt: number;
  readonly expiresAt: number;
  readonly owner: string | undefined;
  // See PassableShield.
  readonly passable: boolean;
  // The controls the student still has to reach for the hold to release.
  readonly remaining: readonly AnchorId[];
}

export type GateOutcome = { readonly ok: true } | { readonly ok: false; readonly reason: string };

export type HoldStart =
  | {
      readonly ok: true;
      // Called once with the `seq` of the hold's `action-dispatched` entry.
      bind(seq: number): void;
      // Resolves when the hold ends, with how.
      readonly ended: Promise<HoldEnd>;
    }
  | { readonly ok: false; readonly reason: string };

export interface HoldManager {
  // Would this hold be reachable? `hold-unreachable` when not.
  check(action: HoldAction): { readonly ok: true } | Rejection;
  start(action: HoldAction, owner?: string): HoldStart;
  cover(anchor: AnchorId): GateOutcome;
  uncover(anchor: AnchorId): GateOutcome;
  // End every hold started for this owner, as cancelled. Returns how many.
  cancelOwner(owner: string): number;
  cancelAll(): number;
  active(): readonly ActiveHold[];
  covered(): readonly AnchorId[];
  // Called after any change to holds or covers (start, end, passable flip).
  subscribe(listener: () => void): () => void;
  // Stops reading the stream and cancels every hold. Covers stay.
  dispose(): void;
}

export interface HoldManagerOptions {
  readonly shield: PassableShield;
  readonly record: RecordPort;
  readonly stream: EventStreamPort;
  readonly now: () => number;
  readonly timers: Timers;
}

interface Hold {
  seq: number | null;
  readonly shieldId: number;
  readonly action: HoldAction;
  readonly owner: string | undefined;
  readonly matcher: Matcher;
  readonly startedAt: number;
  timer: unknown;
  passable: boolean;
  // Set if the hold ended before its dispatched entry was written.
  endedUnbound: HoldEnd | null;
  resolve: (how: HoldEnd) => void;
}

export function createHoldManager(opts: HoldManagerOptions): HoldManager {
  const { shield, record, stream, now, timers } = opts;
  const holds = new Map<number, Hold>();
  const covers = new Map<AnchorId, number>();
  const listeners = new Set<() => void>();
  // Folded from every event since creation, so a hold started mid-run knows it.
  const run = createRunningTracker();

  const notify = (): void => {
    for (const l of [...listeners]) {
      try {
        l();
      } catch {
        // A listener must not break a hold.
      }
    }
  };

  const writeEnding = (h: Hold, how: HoldEnd): void => {
    if (h.seq === null) return;
    const { anchor, until, maxMs } = h.action;
    if (how === "released") record.append({ kind: "hold-released", holdSeq: h.seq, anchor, until });
    else if (how === "expired") record.append({ kind: "hold-expired", holdSeq: h.seq, anchor, maxMs });
  };

  const end = (h: Hold, how: HoldEnd): void => {
    if (!holds.delete(h.shieldId)) return;
    timers.clear(h.timer);
    try {
      shield.end(h.shieldId, how);
    } catch {
      // A failing presentation must not keep the record from saying how the hold ended.
    }
    if (h.seq === null) h.endedUnbound = how;
    else writeEnding(h, how);
    h.resolve(how);
    notify();
  };

  // A hold is passable when something is still needed and all of it is the
  // held control itself.
  const computePassable = (h: Hold): boolean => {
    const remaining = h.matcher.remaining();
    return remaining.length > 0 && remaining.every((a) => a === h.action.anchor);
  };
  const refreshPassable = (h: Hold): boolean => {
    const passable = computePassable(h);
    if (passable === h.passable) return false;
    h.passable = passable;
    try {
      shield.setPassable?.(h.shieldId, passable);
    } catch {
      // As above.
    }
    return true;
  };

  const unsubscribe = stream.subscribe((event) => {
    run.observe(event);
    let changed = false;
    for (const h of [...holds.values()]) {
      if (h.matcher(event)) end(h, "released");
      else if (refreshPassable(h)) changed = true;
    }
    if (changed) notify();
  });

  const describe = (h: Hold): string => `the hold on ${h.action.anchor} (until ${h.action.until})`;

  const check = (action: HoldAction): { readonly ok: true } | Rejection => {
    const unreachable = (reason: string): Rejection => ({ ok: false, code: "hold-unreachable", reason });
    for (const need of PREDICATE_NEEDS[action.until]) {
      if (need === action.anchor) {
        // The hold's own anchor is exempt from "held" (the hold itself is the
        // thing holding it), but a cover on it is not the hold.
        if (covers.has(need)) {
          return unreachable(`${action.until} needs ${need}, which is covered; the hold could only expire`);
        }
        continue;
      }
      if (shield.isBlocked(need)) {
        return unreachable(
          `${action.until} needs ${need}, which is currently covered or held; the hold could only expire`,
        );
      }
    }
    // The other direction: this hold must not block what an active hold still needs.
    for (const h of holds.values()) {
      if (h.action.anchor !== action.anchor && h.matcher.remaining().includes(action.anchor)) {
        return unreachable(`a hold on ${action.anchor} would block a control that ${describe(h)} still needs`);
      }
    }
    return { ok: true };
  };

  return {
    check,
    start(action, owner) {
      const c = check(action);
      if (!c.ok) return { ok: false, reason: c.reason };
      const { anchor, reason, until, maxMs } = action;
      const shieldId = shield.put({ kind: "hold", anchor, reason, until, maxMs });
      let resolve!: (how: HoldEnd) => void;
      const ended = new Promise<HoldEnd>((r) => {
        resolve = r;
      });
      const h: Hold = {
        seq: null,
        shieldId,
        action,
        owner,
        matcher: createMatcher(until, { running: run.running }),
        startedAt: now(),
        timer: undefined,
        passable: false,
        endedUnbound: null,
        resolve,
      };
      holds.set(shieldId, h);
      h.timer = timers.set(() => end(h, "expired"), maxMs);
      refreshPassable(h);
      notify();
      return {
        ok: true,
        ended,
        bind(seq) {
          if (h.seq !== null) return;
          h.seq = seq;
          if (h.endedUnbound !== null) writeEnding(h, h.endedUnbound);
        },
      };
    },
    cover(anchor) {
      if (covers.has(anchor)) return { ok: false, reason: `${anchor} is already covered` };
      for (const h of holds.values()) {
        if (h.matcher.remaining().includes(anchor)) {
          return { ok: false, reason: `covering ${anchor} would block a control that ${describe(h)} still needs` };
        }
      }
      covers.set(anchor, shield.put({ kind: "cover", anchor }));
      notify();
      return { ok: true };
    },
    uncover(anchor) {
      const id = covers.get(anchor);
      if (id === undefined) return { ok: false, reason: `${anchor} is not covered` };
      shield.end(id, "uncovered");
      covers.delete(anchor);
      notify();
      return { ok: true };
    },
    cancelOwner(owner) {
      const mine = [...holds.values()].filter((h) => h.owner === owner);
      for (const h of mine) end(h, "cancelled");
      return mine.length;
    },
    cancelAll() {
      const all = [...holds.values()];
      for (const h of all) end(h, "cancelled");
      return all.length;
    },
    active: () =>
      [...holds.values()].map((h) => ({
        holdSeq: h.seq,
        shieldId: h.shieldId,
        anchor: h.action.anchor,
        reason: h.action.reason,
        until: h.action.until,
        maxMs: h.action.maxMs,
        startedAt: h.startedAt,
        expiresAt: h.startedAt + h.action.maxMs,
        owner: h.owner,
        passable: h.passable,
        remaining: h.matcher.remaining(),
      })),
    covered: () => [...covers.keys()],
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    dispose() {
      unsubscribe();
      for (const h of [...holds.values()]) end(h, "cancelled");
    },
  };
}
