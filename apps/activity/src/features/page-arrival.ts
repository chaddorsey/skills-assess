// Plan 019, unit F6b: a page reached by "Next page" on a simulation with no engine (flood).
//
// On flood the change is a full page navigation: the control writes the one `rung` entry for the next page (as
// before), puts the next page in the address, and reloads the activity's page, so every feature mounts afresh on the
// next page (statements, situations, facts, glosses, resources, the open view, starters, the shelf, the tour). The
// record persists across the reload as it does across any reload (evidence/store.ts: one localStorage key per entry;
// evidence/record.ts rebuilds seq, rung and the open run from them).
//
// A load normally writes its own `rung` entry (features/actions.ts `mountActions`). After a page change that entry is
// already written, so the arrival is marked in sessionStorage (this tab only) with the rung entry's seq, and the load
// that finds the mark, with the record's latest `rung` entry being that very entry for this page, writes no second
// one. The mark is taken (removed) by the first load that reads it, so a later reload of the same page writes its
// `rung` entry as every reload does. Without sessionStorage nothing is marked and nothing is skipped.
import type { EvidenceEntry } from "@hazbot/contracts";
import { userTabMarks } from "../users/seam";

export const PAGE_ARRIVAL_PREFIX = "hazbot.page-arrival.";

export interface PageArrival {
  // The page the change went to, the seq of the `rung` entry the change wrote, and how many page changes this tab has
  // made through the control so far (the new page's control reports it as its `changes`).
  readonly page: string;
  readonly seq: number;
  readonly changes: number;
}

// Plan 029, unit DU1: the current user's tab marks (users/seam.ts userTabMarks); without users=1, sessionStorage as
// before.
const session = (): Storage | null => userTabMarks();

// Marks the arrival (before the navigation). False when it could not be marked.
export function markArrival(sim: string, arrival: PageArrival, storage: Storage | null = session()): boolean {
  if (storage === null) return false;
  try {
    storage.setItem(PAGE_ARRIVAL_PREFIX + sim, JSON.stringify(arrival));
    return true;
  } catch {
    return false;
  }
}

let taken: PageArrival | null = null;

// Takes the mark (it is removed whatever it says) and returns it when this load is that arrival: the mark names
// `page`, and the record's latest `rung` entry is the one the change wrote (its seq, for `page`). Otherwise null.
export function takeArrival(sim: string, page: string, entries: readonly EvidenceEntry[], storage: Storage | null = session()): PageArrival | null {
  taken = null;
  if (storage === null) return null;
  let raw: string | null = null;
  try {
    raw = storage.getItem(PAGE_ARRIVAL_PREFIX + sim);
    if (raw !== null) storage.removeItem(PAGE_ARRIVAL_PREFIX + sim);
  } catch {
    return null;
  }
  if (raw === null) return null;
  let mark: Partial<PageArrival>;
  try {
    mark = JSON.parse(raw) as Partial<PageArrival>;
  } catch {
    return null;
  }
  if (mark.page !== page || typeof mark.seq !== "number" || typeof mark.changes !== "number") return null;
  let latest: EvidenceEntry | undefined;
  for (let i = entries.length - 1; i >= 0; i--) {
    if (entries[i]!.kind === "rung") {
      latest = entries[i];
      break;
    }
  }
  if (latest === undefined || latest.kind !== "rung" || latest.seq !== mark.seq || latest.enteredRung !== page) return null;
  taken = { page: mark.page, seq: mark.seq, changes: mark.changes };
  return taken;
}

// The arrival this page load took, or null (read by the new page's control for its `changes`).
export function arrivalTaken(): PageArrival | null {
  return taken;
}
