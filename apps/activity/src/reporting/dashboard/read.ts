// Plan 019, unit G6: reading the activity page's record from this browser's storage, read only.
//
// The page keeps one record per simulation in localStorage, one key per entry (evidence/store.ts
// `createBrowserStore`, prefix `evidencePrefix(sim)`). The same store's `load()` is used here: it only reads
// (getItem, key, length). `openStore` is NOT used: it probes storage by writing a key. Nothing here writes, appends or
// dispatches.
import type { EvidenceEntry } from "@hazbot/contracts";
import { createBrowserStore, evidencePrefix } from "../../evidence/store";

export function readRecordFrom(storage: Storage, sim: string): EvidenceEntry[] {
  return [...createBrowserStore(storage, evidencePrefix(sim), sim).load()];
}

// A cheap fingerprint of one simulation's record in storage: how many entry keys it has and the last one. The record
// is append-only (a "Start over" removes keys), so a change in either means the record changed.
export function recordSignature(storage: Storage, sim: string): string {
  const prefix = evidencePrefix(sim);
  let n = 0;
  let last = "";
  for (let i = 0; i < storage.length; i++) {
    const k = storage.key(i);
    if (k === null || !k.startsWith(prefix)) continue;
    n++;
    if (k > last) last = k;
  }
  return `${n}|${last}`;
}
