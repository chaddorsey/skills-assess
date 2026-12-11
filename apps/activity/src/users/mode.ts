// Plan 029, unit DU2b (docs/plans/2026-12-10-029-feat-demo-users-and-shared-records-plan.md, DU-D12;
// docs/completion/029-DU2b.md): which users this browser opens LIVE. On the shared backing a user opened from a link
// or a typed id opens in VIEW mode (users/overlay.ts: nothing is written) unless this browser created it or chose to
// continue it ("Continue as this user"). This file keeps that choice, per id, in the browser:
//
//   localStorage `hazbot.users.live.v1`: `{ "ids": [<id>, ...] }`, most recent first, at most MAX_LIVE.
//
// The local backing (DU1) has no view mode: its users are this browser's own, nobody else can open them.
//
// **Seeding.** A browser that has never run DU2b has no such key. Its users list (`hazbot.users.v1`) then names the
// users it used under DU1 and DU2, which opened every user live; they are seeded as live once, so the owner's own users
// do not suddenly open as views. Rejected: seeding nothing (the owner's own users would all ask "Continue" once) and
// re-seeding at every load (a user only viewed here would become live at the next load).
import { isUserId, type UserId } from "./id";

export const LIVE_KEY = "hazbot.users.live.v1";
export const MAX_LIVE = 200;

// The live ids, or null when this browser has no record of them yet (then `seedLive`).
export function readLive(storage: Storage): UserId[] | null {
  let raw: string | null;
  try {
    raw = storage.getItem(LIVE_KEY);
  } catch {
    return null;
  }
  if (raw === null) return null;
  try {
    const v = JSON.parse(raw) as { ids?: unknown };
    return Array.isArray(v?.ids) ? (v.ids as unknown[]).filter((x): x is UserId => isUserId(x)) : [];
  } catch {
    return [];
  }
}

function writeLive(storage: Storage, ids: readonly UserId[]): void {
  try {
    storage.setItem(LIVE_KEY, JSON.stringify({ ids: ids.slice(0, MAX_LIVE) }));
  } catch {
    // A full storage: the choice holds for this page only.
  }
}

// The live ids, seeding them from `used` (the ids of the browser's users list) the first time.
export function liveIds(storage: Storage, used: readonly UserId[]): UserId[] {
  const have = readLive(storage);
  if (have !== null) return have;
  const seeded = [...new Set(used)];
  writeLive(storage, seeded);
  return seeded;
}

// Marks `id` live (it was made here, copied here, or "Continue as this user" was chosen).
export function markLive(storage: Storage, id: UserId): void {
  const have = readLive(storage) ?? [];
  writeLive(storage, [id, ...have.filter((x) => x !== id)]);
}

export const isLive = (storage: Storage, id: UserId): boolean => (readLive(storage) ?? []).includes(id);
