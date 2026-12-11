// Plan 019, unit G6: reading the activity page's record from this browser's storage, read only.
//
// The page keeps one record per simulation in localStorage, one key per entry (evidence/store.ts
// `createBrowserStore`, prefix `evidencePrefix(sim)`). The same store's `load()` is used here: it only reads
// (getItem, key, length). `openStore` is NOT used: it probes storage by writing a key. Nothing here writes, appends or
// dispatches.
import type { EvidenceEntry } from "@hazbot/contracts";
import { createBrowserStore, evidencePrefix } from "../../evidence/store";
import { currentUser, userRecordStorage } from "../../users/seam";
import { userSuffix } from "../../users/links";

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

// Plan 029, unit DU4 (DU-D13): the storage both dashboards read the record from, in one place, so a test can read
// through the same line the pages do (reporting/dashboard/user-record.test.ts). With a demo user installed
// (users/seam.ts), that user's record storage; else this browser's localStorage, exactly as before. (Was written out in
// dashboard/main.ts and summary/main.ts by plan 029 DU1.)
export const pageRecordStorage = (): Storage => userRecordStorage() ?? window.localStorage;

// Plan 029, unit DU4: what a link from one dashboard page to another (another simulation, the other dashboard) adds so
// that it keeps the demo user: `&user=<id>` (users/links.ts); "" without a user, so those links are as before.
export const userLinkSuffix = (): string => {
  const u = currentUser();
  return u === null ? "" : userSuffix(u.id, location.search);
};
