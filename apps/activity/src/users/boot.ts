// Plan 029, unit DU1 (docs/plans/2026-12-10-029-feat-demo-users-and-shared-records-plan.md, DU-D2..D4, D7, D9, D10):
// choosing the page's user, before any store is created. Loaded only with the switch (users/switch.ts usersOn), by
// main.ts, the dashboard and the summary.
//
// Which user:
//  1. `user=<id>` in the address (DU-D4): that user; one this browser has never seen is created, empty. A `user=` that
//     is not the shape of an id is refused (status().refused) and the page goes on as rule 2.
//  2. Otherwise the browser's current user (`hazbot.users.v1`); with none yet, a new id is made (users/id.ts).
// The user becomes the browser's current one, and the address is given `user=<id>` (history.replaceState), so the
// address can be copied and shared as it is.
//
// Where (DU-D7, activity page only): an address that names no `page` opens the page the user was last on (its
// simulation too, unless the address names another simulation), by a location.replace before anything is created.
// The place is remembered on `pagehide` and before a switch: the simulation, the record's latest `rung` page, the time.
//
// The browser's state from before `users=1` (un-keyed) is not migrated, read or touched; with users=1 the first user
// starts empty. "Bring my existing work in" is NOT offered (rejected: the old record has no user, may mix testers, and
// a copy would need entry rewriting the record does not allow).
import { makeUserId, parseUserId, type UserId } from "./id";
import { createLocalUserStore, noteUser, pageOfRecord, readDirectory, userNamespace, MAX_BACKUPS } from "./local";
import { useUser, type KnownUser, type OpenUser, type UserPlace, type UserStore } from "./seam";
import { USER_PARAM } from "./switch";

export type UsersPage = "activity" | "dashboard" | "summary";

// How the page leaves: assign (switch, new user) and reload (reset). Injected in tests.
export interface Navigator {
  assign(url: string): void;
  replace(url: string): void;
  reload(): void;
  replaceAddress(url: string): void;
}

export const browserNavigator = (): Navigator => ({
  assign: (url) => window.location.assign(url),
  replace: (url) => window.location.replace(url),
  reload: () => window.location.reload(),
  replaceAddress: (url) => window.history.replaceState(window.history.state, "", url),
});

export interface UsersStatus {
  readonly backing: UserStore["backing"];
  readonly id: UserId;
  readonly page: UsersPage;
  readonly sim: string;
  // The `user=` value the address carried that is not an id, or null.
  readonly refused: string | null;
  // Made at this load (no `user=`, no current user).
  readonly made: boolean;
  readonly namespace: string;
  readonly known: number;
  readonly maxBackups: number;
}

export interface UsersDebug {
  current(): UserId;
  list(): Promise<readonly KnownUser[]>;
  // A new user, then the page reloads as it (on the same page). Returns the new id.
  create(): UserId;
  // Reloads the page as `id`, on the page it was last on (DU-D7). False when `id` is not an id.
  switchTo(id: string): Promise<boolean>;
  // Empties the current user, keeping its id (DU-D9), then reloads.
  reset(): Promise<{ readonly backup: number }>;
  status(): UsersStatus;
}

export interface UsersSession {
  readonly user: OpenUser;
  readonly store: UserStore;
  readonly debug: UsersDebug;
  // The address with `user=<id>` (and `sim`, `page` when given), from `href`.
  readonly linkFor: (id: UserId, place?: UserPlace | null) => string;
}

export interface BootUsersOptions {
  readonly page: UsersPage;
  // The page's simulation key (resolved; the default simulation when the address names none).
  readonly sim: string;
  // Every simulation key (for a reset's content when the browser cannot list its databases).
  readonly sims: readonly string[];
  readonly href?: string;
  readonly local?: Storage;
  readonly session?: Storage | null;
  readonly idb?: IDBFactory | undefined;
  readonly nav?: Navigator;
  readonly now?: () => number;
  readonly makeId?: () => UserId;
}

const sessionOrNull = (): Storage | null => {
  try {
    return globalThis.sessionStorage ?? null;
  } catch {
    return null;
  }
};

// Chooses the user and installs it (users/seam.ts useUser). Null when the page is leaving (a D7 redirect).
export async function bootUsers(o: BootUsersOptions): Promise<UsersSession | null> {
  const local = o.local ?? globalThis.localStorage;
  const nav = o.nav ?? browserNavigator();
  const now = o.now ?? (() => Date.now());
  const makeId = o.makeId ?? (() => makeUserId());
  const href = o.href ?? window.location.href;
  const store = createLocalUserStore({ local, session: o.session === undefined ? sessionOrNull() : o.session, idb: o.idb === undefined ? globalThis.indexedDB : o.idb, sims: o.sims });

  const url = new URL(href);
  const given = url.searchParams.get(USER_PARAM);
  const named = parseUserId(given);
  const refused = given !== null && named === null ? given : null;
  let made = false;
  let id = named ?? readDirectory(local).current;
  if (id === null) {
    id = makeId();
    made = true;
  }
  noteUser(local, id, { current: true });

  const linkFor = (target: UserId, place?: UserPlace | null): string => {
    const u = new URL(href);
    u.searchParams.set(USER_PARAM, target);
    if (place) {
      if (o.page === "activity") {
        u.searchParams.set("sim", place.sim);
        if (place.page !== null) u.searchParams.set("page", place.page);
        else u.searchParams.delete("page");
      }
    }
    return u.toString();
  };

  // DU-D7: a link that names no page opens the page the user was last on.
  if (o.page === "activity" && !url.searchParams.has("page")) {
    const place = await store.place(id);
    const simNamed = url.searchParams.get("sim");
    if (place && place.page !== null && (simNamed === null || simNamed === place.sim)) {
      nav.replace(linkFor(id, place));
      return null;
    }
  }
  if (given !== id) {
    url.searchParams.set(USER_PARAM, id);
    nav.replaceAddress(url.toString());
  }

  const user = await store.open(id);
  useUser(user);

  const placeNow = (): UserPlace => {
    let page: string | null = null;
    try {
      page = pageOfRecord(user.record(o.sim).load());
    } catch {
      page = null;
    }
    return { sim: o.sim, page, at: now() };
  };
  const rememberHere = (): void => {
    if (o.page !== "activity") return;
    noteUser(local, user.id, { place: placeNow() });
  };
  if (o.page === "activity" && typeof window !== "undefined") window.addEventListener("pagehide", rememberHere);

  const switchTo = async (target: string): Promise<boolean> => {
    const t = parseUserId(target);
    if (t === null) return false;
    rememberHere();
    const place = await store.place(t);
    noteUser(local, t, { current: true });
    nav.assign(linkFor(t, place));
    return true;
  };

  const debug: UsersDebug = {
    current: () => user.id,
    list: () => store.known(),
    create: () => {
      const fresh = makeId();
      rememberHere();
      noteUser(local, fresh, { current: true, place: null });
      nav.assign(linkFor(fresh));
      return fresh;
    },
    switchTo,
    reset: async () => {
      const r = await store.reset(user.id);
      nav.reload();
      return r;
    },
    status: () => ({
      backing: store.backing,
      id: user.id,
      page: o.page,
      sim: o.sim,
      refused,
      made,
      namespace: userNamespace(user.id),
      known: readDirectory(local).users.length,
      maxBackups: MAX_BACKUPS,
    }),
  };
  return { user, store, debug, linkFor };
}
