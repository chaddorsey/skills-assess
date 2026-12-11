// Plan 029, unit DU1 (docs/plans/2026-12-10-029-feat-demo-users-and-shared-records-plan.md, DU-D2, DU-D5, DU-D9):
// the LOCAL backing of the user seam (users/seam.ts). Users are per browser.
//
// Every key a user's state is kept under is today's key behind the user's namespace `hazbot.user.<id>/`:
//  - the record:            hazbot.user.<id>/hazbot.evidence.<sim>.v1.<seq>   (wildfire: hazbot.evidence.v1.<seq>)
//  - the storyboard copy:   hazbot.user.<id>/storyboard:<curriculum>
//  - the page-arrival mark: hazbot.user.<id>/hazbot.page-arrival.<sim>        (sessionStorage)
//  - the content (IndexedDB database name): hazbot.user.<id>/hazbot.content.<sim>.v1 (wildfire: hazbot.content.v1)
// so the stores themselves (evidence/store.ts, evidence/content.ts, storyboard/store.ts, features/page-arrival.ts)
// are unchanged and keep their own key names; they are handed a namespaced Storage or IDBFactory.
//
// Kept across users (not namespaced): the browser's list of users `hazbot.users.v1` (the current id and the ids used,
// each with where it was last) and each user's backup list `hazbot.user.<id>.backups`. The inspector's width
// (sessionStorage) is a UI preference and is not touched.
//
// The browser's existing, un-keyed state (from before `users=1`) is NOT migrated, read or touched: a namespaced key
// never starts with an un-keyed prefix (`hazbot.user.` vs `hazbot.evidence.` / `storyboard:`), and no un-keyed key
// starts with `hazbot.user.`.
//
// Reset (DU-D9) keeps the id: it moves the user's keys and content to the backup namespace `hazbot.user.<id>.<n>/`
// (n = 1, 2, ...), keeping at most MAX_BACKUPS (the oldest is deleted), so a reset can be undone by hand.
import type { EvidenceEntry } from "@hazbot/contracts";
import { contentDbName, openContentStore } from "../evidence/content";
import { openStore } from "../evidence/store";
import { isUserId, type UserId } from "./id";
import type { KnownUser, OpenUser, UserPlace, UserStore } from "./seam";

export const USER_NS_ROOT = "hazbot.user.";
export const USERS_DIRECTORY_KEY = "hazbot.users.v1";
export const MAX_BACKUPS = 3;
// The browser's list keeps this many users, most recent first.
export const MAX_KNOWN = 40;

// `hazbot.user.<id>/`, or a backup's `hazbot.user.<id>.<n>/`. Ids have no `.` or `/` (users/id.ts), so no user's
// namespace starts another's and no backup's starts its user's.
export const userNamespace = (id: UserId, backup?: number): string => `${USER_NS_ROOT}${id}${backup === undefined ? "" : `.${backup}`}/`;
export const backupsKey = (id: UserId): string => `${USER_NS_ROOT}${id}.backups`;

// ---- A Storage over one namespace of another ------------------------------------------------------------------------

// Every key of `base` that starts with `ns`, without it. Re-read whenever base's length changed or this view wrote.
export function namespacedStorage(base: Storage, ns: string): Storage {
  let keys: string[] | null = null;
  let seenLength = -1;
  const list = (): string[] => {
    if (keys === null || base.length !== seenLength) {
      const found: string[] = [];
      for (let i = 0; i < base.length; i++) {
        const k = base.key(i);
        if (k !== null && k.startsWith(ns)) found.push(k.slice(ns.length));
      }
      keys = found;
      seenLength = base.length;
    }
    return keys;
  };
  const view = {
    get length() {
      return list().length;
    },
    key: (i: number): string | null => list()[i] ?? null,
    getItem: (k: string): string | null => base.getItem(ns + k),
    setItem: (k: string, v: string): void => {
      base.setItem(ns + k, v);
      keys = null;
    },
    removeItem: (k: string): void => {
      base.removeItem(ns + k);
      keys = null;
    },
    clear: (): void => {
      for (const k of [...list()]) base.removeItem(ns + k);
      keys = null;
    },
  };
  return view as Storage;
}

// An IDBFactory whose databases are named `ns + name` (content.ts opens only by name).
export function namespacedIdb(base: IDBFactory, ns: string): IDBFactory {
  return {
    open: (name: string, version?: number) => base.open(ns + name, version),
    deleteDatabase: (name: string) => base.deleteDatabase(ns + name),
    cmp: (a: unknown, b: unknown) => base.cmp(a, b),
    databases: () => base.databases(),
  } as IDBFactory;
}

// Moves every key under `from` to `to` (same rest), in `storage`. Returns how many.
export function moveNamespace(storage: Storage, from: string, to: string): number {
  const keys: string[] = [];
  for (let i = 0; i < storage.length; i++) {
    const k = storage.key(i);
    if (k !== null && k.startsWith(from)) keys.push(k);
  }
  for (const k of keys) {
    const v = storage.getItem(k);
    if (v !== null) storage.setItem(to + k.slice(from.length), v);
    storage.removeItem(k);
  }
  return keys.length;
}

// Plan 029 DU2: copies every key under `from` to `to` (same rest), in `storage`, leaving `from` as it was.
export function copyNamespace(storage: Storage, from: string, to: string): number {
  const keys: string[] = [];
  for (let i = 0; i < storage.length; i++) {
    const k = storage.key(i);
    if (k !== null && k.startsWith(from)) keys.push(k);
  }
  for (const k of keys) {
    const v = storage.getItem(k);
    if (v !== null) storage.setItem(to + k.slice(from.length), v);
  }
  return keys.length;
}

export function dropNamespace(storage: Storage, ns: string): number {
  const keys: string[] = [];
  for (let i = 0; i < storage.length; i++) {
    const k = storage.key(i);
    if (k !== null && k.startsWith(ns)) keys.push(k);
  }
  for (const k of keys) storage.removeItem(k);
  return keys.length;
}

// ---- The browser's list of users ------------------------------------------------------------------------------------

export interface UsersDirectory {
  readonly current: UserId | null;
  readonly users: readonly KnownUser[];
}

const isPlace = (p: unknown): p is UserPlace => {
  if (typeof p !== "object" || p === null) return false;
  const o = p as Record<string, unknown>;
  return typeof o.sim === "string" && (o.page === null || typeof o.page === "string") && typeof o.at === "number";
};

export function readDirectory(storage: Storage): UsersDirectory {
  let raw: string | null = null;
  try {
    raw = storage.getItem(USERS_DIRECTORY_KEY);
  } catch {
    raw = null;
  }
  if (raw === null) return { current: null, users: [] };
  try {
    const v = JSON.parse(raw) as { current?: unknown; users?: unknown };
    const users = Array.isArray(v.users)
      ? (v.users as unknown[]).flatMap((u) => {
          const o = u as { id?: unknown; place?: unknown };
          return isUserId(o?.id) ? [{ id: o.id, place: isPlace(o.place) ? o.place : null }] : [];
        })
      : [];
    return { current: isUserId(v.current) ? v.current : null, users };
  } catch {
    return { current: null, users: [] };
  }
}

export function writeDirectory(storage: Storage, d: UsersDirectory): void {
  try {
    storage.setItem(USERS_DIRECTORY_KEY, JSON.stringify({ current: d.current, users: d.users.slice(0, MAX_KNOWN) }));
  } catch {
    // A full or refused storage leaves the list as it was; the page still works as the user in its address.
  }
}

// The list with `id` at the front (most recent), its place replaced when one is given, and `id` current if asked.
export function noteUser(storage: Storage, id: UserId, o: { readonly place?: UserPlace | null; readonly current?: boolean } = {}): UsersDirectory {
  const d = readDirectory(storage);
  const was = d.users.find((u) => u.id === id);
  const place = o.place === undefined ? (was?.place ?? null) : o.place;
  const next: UsersDirectory = {
    current: o.current ? id : d.current,
    users: [{ id, place }, ...d.users.filter((u) => u.id !== id)],
  };
  writeDirectory(storage, next);
  return next;
}

// Where a record was left: the latest `rung` entry's page, or null.
export function pageOfRecord(entries: readonly EvidenceEntry[]): string | null {
  for (let i = entries.length - 1; i >= 0; i--) {
    const e = entries[i]!;
    if (e.kind === "rung") return e.enteredRung;
  }
  return null;
}

// ---- The local backing ----------------------------------------------------------------------------------------------

export interface LocalUserStoreOptions {
  readonly local: Storage;
  readonly session: Storage | null;
  readonly idb: IDBFactory | undefined;
  // Every simulation key (sims/index.ts SIM_KEYS), for the content databases a reset moves when the browser cannot
  // list its databases.
  readonly sims: readonly string[];
}

// The simulations whose content database exists in namespace `ns` (every simulation when the browser cannot list its
// databases; opening an absent one only creates it empty).
const contentSims = async (idb: IDBFactory, ns: string, sims: readonly string[]): Promise<string[]> => {
  try {
    if (typeof idb.databases === "function") {
      const names = new Set((await idb.databases()).map((d) => d.name));
      return sims.filter((s) => names.has(ns + contentDbName(s)));
    }
  } catch {
    // Fall through: every simulation.
  }
  return [...sims];
};

export function createLocalUserStore(o: LocalUserStoreOptions): UserStore & { readonly openUser: (id: UserId) => OpenUser } {
  const openUser = (id: UserId): OpenUser => {
    const ns = userNamespace(id);
    const local = namespacedStorage(o.local, ns);
    const session = o.session ? namespacedStorage(o.session, ns) : null;
    const idb = o.idb ? namespacedIdb(o.idb, ns) : undefined;
    return {
      id,
      record: (sim) => openStore(() => local, sim),
      content: (sim) => openContentStore(sim, idb),
      marks: () => local,
      tabMarks: () => session,
      recordStorage: () => local,
    };
  };

  const readBackups = (id: UserId): number[] => {
    try {
      const v = JSON.parse(o.local.getItem(backupsKey(id)) ?? "[]") as unknown;
      return Array.isArray(v) ? v.filter((n): n is number => Number.isInteger(n) && n > 0) : [];
    } catch {
      return [];
    }
  };

  const store: UserStore & { readonly openUser: (id: UserId) => OpenUser } = {
    backing: "local",
    openUser,
    async open(id) {
      if (!isUserId(id)) throw new Error(`not a user id: ${JSON.stringify(id)}`);
      return openUser(id);
    },
    async reset(id) {
      if (!isUserId(id)) throw new Error(`not a user id: ${JSON.stringify(id)}`);
      const backups = readBackups(id);
      const n = (backups.length ? Math.max(...backups) : 0) + 1;
      const ns = userNamespace(id);
      const to = userNamespace(id, n);
      // The content first (copied, then cleared), and only once it is copied the record and the marks: if a piece
      // cannot be copied, nothing is emptied and this rejects (as content.ts startOver).
      if (o.idb) {
        const sims = await contentSims(o.idb, ns, o.sims);
        const from = namespacedIdb(o.idb, ns);
        const dest = namespacedIdb(o.idb, to);
        const moved: string[] = [];
        for (const sim of sims) {
          const src = openContentStore(sim, from);
          const lines = await src.list();
          if (lines.length === 0) continue;
          const dst = openContentStore(sim, dest);
          for (const line of lines) await dst.put(line.content, line.piece, line.value);
          moved.push(sim);
        }
        for (const sim of moved) await openContentStore(sim, from).clear();
      }
      moveNamespace(o.local, ns, to);
      if (o.session) dropNamespace(o.session, ns);
      const kept = [...backups, n];
      while (kept.length > MAX_BACKUPS) {
        const old = kept.shift()!;
        const oldNs = userNamespace(id, old);
        dropNamespace(o.local, oldNs);
        if (o.idb) for (const sim of o.sims) {
          try {
            o.idb.deleteDatabase(oldNs + contentDbName(sim));
          } catch {
            // A backup's content that cannot be deleted stays; nothing reads it.
          }
        }
      }
      o.local.setItem(backupsKey(id), JSON.stringify(kept));
      return { backup: n };
    },
    async place(id) {
      return readDirectory(o.local).users.find((u) => u.id === id)?.place ?? null;
    },
    async remember(id, place) {
      noteUser(o.local, id, { place });
    },
    async known() {
      return readDirectory(o.local).users;
    },
    // Plan 029 DU2, "Make my own copy": the record, the storyboard copy and the content, to a new namespace. The
    // tab marks are this tab's and are not copied.
    async copy(from, to) {
      if (!isUserId(from) || !isUserId(to) || from === to) throw new Error(`not a new user id: ${JSON.stringify(to)}`);
      const fromNs = userNamespace(from);
      const toNs = userNamespace(to);
      if (namespacedStorage(o.local, toNs).length > 0) throw new Error(`the user ${to} exists`);
      if (o.idb) {
        const src = namespacedIdb(o.idb, fromNs);
        const dest = namespacedIdb(o.idb, toNs);
        for (const sim of await contentSims(o.idb, fromNs, o.sims)) {
          const lines = await openContentStore(sim, src).list();
          if (lines.length === 0) continue;
          const dst = openContentStore(sim, dest);
          for (const line of lines) await dst.put(line.content, line.piece, line.value);
        }
      }
      copyNamespace(o.local, fromNs, toNs);
    },
    async exists() {
      return true;
    },
    async create() {
      return true;
    },
  };
  return store;
}
