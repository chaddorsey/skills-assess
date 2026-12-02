// Reading a record (plan 010 "Design": the layer reads records as data, the
// exported JSONL). Nothing here imports from apps/: the record's own reader
// (apps/activity/src/evidence/export.ts `parseJsonl`, which also upgrades
// entries written before KE4 and checks statement entries) stays in the app.

import type { EvidenceEntry } from "@hazbot/contracts";
import { DEFAULT_SIM, learnerOf, type ActivityRef, type LearnerRef, type SessionMap, type SimKey } from "./refs";

// A minimal JSONL reader: one JSON object per non-blank line, each with a
// numeric `seq` and `at` and a string `kind`. It does NOT upgrade entries
// written before KE4 (those lack `assistance` on stream events) and does not
// check statement entries; an extractor that needs either must do it itself.
export function parseRecordJsonl(text: string): EvidenceEntry[] {
  const out: EvidenceEntry[] = [];
  const lines = text.split("\n");
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!;
    if (line.trim() === "") continue;
    let value: unknown;
    try {
      value = JSON.parse(line);
    } catch (e) {
      throw new Error(`line ${i + 1}: not JSON (${(e as Error).message})`);
    }
    const v = value as { seq?: unknown; at?: unknown; kind?: unknown } | null;
    if (v === null || typeof v !== "object" || Array.isArray(v)) throw new Error(`line ${i + 1}: not an object`);
    if (typeof v.seq !== "number" || typeof v.at !== "number" || typeof v.kind !== "string") {
      throw new Error(`line ${i + 1}: an entry needs a numeric seq and at and a string kind`);
    }
    out.push(value as EvidenceEntry);
  }
  return out;
}

// The simulation named by a record's first session entry (absence of `sim`
// names the default), or null when the record has no session entry.
export function simOfRecord(entries: readonly EvidenceEntry[]): SimKey | null {
  for (const e of entries) if (e.kind === "session") return e.sim ?? DEFAULT_SIM;
  return null;
}

// One record, read: its entries, whose it is, which activity, and the span of
// time its entries cover. The input to an extractor and to report assembly.
export interface RecordRead {
  readonly sessionId: string;
  readonly learner: LearnerRef;
  readonly activity: ActivityRef;
  readonly entries: readonly EvidenceEntry[];
  // The earliest and latest `at` among the entries (milliseconds since the epoch).
  readonly from: number;
  readonly to: number;
}

// Reads a record given as entries plus its session id and activity, with the
// learner taken from the session map. Refuses (throws) a record that is empty;
// whose seqs are not 1, 2, 3, ... with no gap (the record's own invariant);
// with no session entry for `sessionId`; whose sessions name a different
// simulation from `activity.sim`; or with no entry on `activity.page`.
export function readRecord(
  entries: readonly EvidenceEntry[],
  sessionId: string,
  activity: ActivityRef,
  sessions: SessionMap,
): RecordRead {
  if (entries.length === 0) throw new Error(`record "${sessionId}" is empty`);
  entries.forEach((e, i) => {
    if (e.seq !== i + 1) throw new Error(`record "${sessionId}": entry ${i + 1} has seq ${e.seq}; seqs run 1, 2, 3, ... with no gap`);
  });
  const own = entries.filter((e) => e.kind === "session");
  if (!own.some((e) => e.sessionId === sessionId)) throw new Error(`record "${sessionId}" has no session entry for that session id`);
  for (const s of own) {
    const sim = s.sim ?? DEFAULT_SIM;
    if (sim !== activity.sim) throw new Error(`record "${sessionId}" is of simulation "${sim}", not "${activity.sim}"`);
  }
  if (!entries.some((e) => e.rung === activity.page)) throw new Error(`record "${sessionId}" has no entry on page "${activity.page}"`);
  let from = Infinity;
  let to = -Infinity;
  for (const e of entries) {
    from = Math.min(from, e.at);
    to = Math.max(to, e.at);
  }
  return { sessionId, learner: learnerOf(sessions, sessionId), activity, entries, from, to };
}
