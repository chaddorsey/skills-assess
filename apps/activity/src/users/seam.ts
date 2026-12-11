// Plan 029, unit DU1 (docs/plans/2026-12-10-029-feat-demo-users-and-shared-records-plan.md, DU-D2, DU-D5): the ONE
// seam through which the activity page obtains a student's state: the record store, the content store and the small
// marks. docs/completion/029-DU1.md has the inventory of every place that state is kept and the API DU2 needs.
//
// Two layers:
//  - `UserStore`: a backing (DU-D5). DU1 builds the local one (users/local.ts: this browser, every key namespaced by
//    the user id). DU2 builds the shared one (an HTTP API on the dev server) against the SAME interface. Every
//    method that may need the network is async.
//  - `OpenUser`: one user, loaded whole by `UserStore.open` (async), then used synchronously by the page, as the
//    record store is today (EvidenceStore.load is synchronous). A shared backing serves it from what `open` fetched
//    and writes appends through.
//
// The page installs the open user here (`useUser`) BEFORE any store is created (main.ts, plan 029 DU1 boot); the
// openers below then route to it. With no user installed (no `users=1`) every opener returns exactly what the page
// used before this unit: the same functions, the same storage, the same keys (users/seam.test.ts pins them).
//
// Not imported here: the registry (sims/index.ts), for the same reason evidence/store.ts does not import it.
import { openContentStore, type ContentStore } from "../evidence/content";
import { openStore, type EvidenceStore } from "../evidence/store";
import type { UserId } from "./id";

// Where a user was last: the simulation, its page (the enteredRung of the record's latest `rung` entry; null when the
// record has none) and when (ms since the epoch). Shown by "Switch user"; a link without a page opens it (DU-D7).
export interface UserPlace {
  readonly sim: string;
  readonly page: string | null;
  readonly at: number;
}

export interface KnownUser {
  readonly id: UserId;
  readonly place: UserPlace | null;
}

// The minimal Storage the marks need (the storyboard copy, the page-arrival mark). The local backing gives a full
// Storage over a namespace; a shared backing may give an in-memory one filled by `open`.
export type MarksStorage = Storage;

// One user, open for this page.
export interface OpenUser {
  readonly id: UserId;
  // The user's record of one simulation (one store per simulation, as today: evidence/store.ts evidencePrefix).
  record(sim: string): EvidenceStore;
  // The user's content (pictures, replay pieces) of one simulation (evidence/content.ts).
  content(sim: string): ContentStore;
  // Small marks kept across loads: the storyboard's working copy `storyboard:<curriculum>`.
  marks(): MarksStorage | null;
  // Small marks kept for this tab only (sessionStorage today): the page-arrival mark.
  tabMarks(): MarksStorage | null;
  // The record's own storage, for the inspector's "Start over" of one simulation (content.ts startOver). The local
  // backing returns the namespaced localStorage; a shared backing may return null (then the inspector's Start over is
  // refused there; "Start this user over" is the reset).
  recordStorage(): Storage | null;
  // Plan 029 DU2: how this user's changes are being sent to the shared place (users/shared.ts). Absent on the local
  // backing.
  readonly sync?: SharedSync;
  // Plan 029 DU2b (DU-D12): present when this user is open in VIEW mode (users/overlay.ts): the page reads the user as
  // loaded, and every write goes to memory only and is gone at reload. Nothing is sent, nothing is queued, and the
  // browser's working copy is not touched. Absent: the user is live.
  readonly view?: ViewState;
}

// Plan 029 DU2b: a user open in view mode.
export interface ViewState {
  // False when the user could not be loaded (no answer from the shared place): the view is empty.
  readonly loaded: boolean;
  // Whether the viewer did something beyond what a page load writes by itself (an entry of a kind other than
  // what a page load writes, users/overlay.ts LOAD_KINDS, or a content piece put or removed). "Continue as this user"
  // asks first then.
  changed(): boolean;
}

// Plan 029 DU2 (docs/completion/029-DU2.md, "Sync and conflict"): the state of sending one user's changes.
//  saved:    everything this browser wrote is on the server.
//  saving:   changes are being sent.
//  offline:  the server did not answer; the page goes on from its copy here and tries again.
//  conflict: the server's record of this user changed elsewhere (409); nothing more is sent until the user is
//            reloaded; what was not sent is kept in this browser and listed.
//  unknown:  the server has no user with this id; nothing is sent unless it is started as a new user.
//  refused:  the server refused a change (400); nothing more is sent; this browser keeps it.
export type SyncState = "saved" | "saving" | "offline" | "conflict" | "unknown" | "refused";

// Entries this browser wrote that never reached the server, kept here when the user was reloaded after a conflict.
export interface KeptEntries {
  readonly at: number;
  readonly sim: string;
  readonly entries: readonly unknown[];
}

export interface SharedSync {
  state(): SyncState;
  // Changes not yet on the server.
  pending(): number;
  // The server's refusal (state "refused"), or null.
  detail(): string | null;
  subscribe(fn: (state: SyncState) => void): () => void;
  kept(): readonly KeptEntries[];
  // Resolves true once nothing is waiting (false after `ms`, or when sending is stopped).
  flush(ms: number): Promise<boolean>;
  // State "unknown": creates the user on the server and starts sending. True when it now exists.
  startAsNew(): Promise<boolean>;
}

// A backing (DU-D5). The local one (users/local.ts) and DU2's shared one implement it.
export interface UserStore {
  readonly backing: "local" | "shared";
  // Loads the whole user (records, content index, marks) and returns it open. An id the backing has never seen is
  // created, empty (DU-D4: "creating it locally if unknown").
  // Plan 029 DU2: `create` false (a link or a typed id this browser has never used) leaves an id the shared backing
  // does not know uncreated (its sync state "unknown"); the local backing always creates.
  // Plan 029 DU2b (DU-D12): `view` true opens it in VIEW mode (OpenUser.view) when the backing has the user; the
  // local backing ignores it (its users are this browser's own). A shared user the server does not know opens as
  // DU2 made it (state "unknown"); there is nothing to view.
  open(id: UserId, opts?: { readonly create?: boolean; readonly view?: boolean }): Promise<OpenUser>;
  // Empties the user and keeps its id (DU-D9); the old state is kept under a backup `<id>.<n>` (at most a few).
  reset(id: UserId): Promise<{ readonly backup: number }>;
  // Where the user was last (null when unknown); `remember` sets it.
  place(id: UserId): Promise<UserPlace | null>;
  remember(id: UserId, place: UserPlace): Promise<void>;
  // The users this backing knows, most recent first. Local: the ids this browser has used. Shared (DU2): best guess,
  // the same browser list with each place read from the server (a list of every user on the server is NOT offered:
  // ids are not secret, but there is no reason to show strangers' ids).
  known(): Promise<readonly KnownUser[]>;
  // Plan 029 DU2, "Make my own copy" (DU-Q3's best guess): copies the user's record, content and marks to the NEW id
  // `to` (on the server, for the shared backing). Rejects when `to` exists or the copy cannot be made.
  copy(from: UserId, to: UserId): Promise<void>;
  // Plan 029 DU2: whether the backing holds `id` (null: cannot tell). The local backing: always true.
  exists(id: UserId): Promise<boolean | null>;
  // Plan 029 DU2: creates `id`, empty, if it is not there (the shared backing: on the server). True when it exists.
  create(id: UserId): Promise<boolean>;
}

let current: OpenUser | null = null;

// Installs the page's user (once, at boot, before any store is created). Null uninstalls (tests).
export function useUser(user: OpenUser | null): void {
  current = user;
}
export const currentUser = (): OpenUser | null => current;

// ---- The openers the app uses ----------------------------------------------------------------------------------------

// The record store of `sim` for the current user; without one, evidence/store.ts openStore as before.
export const openRecordStore = (sim: string): EvidenceStore => (current ? current.record(sim) : openStore(undefined, sim));

// The content store of `sim` for the current user; without one, evidence/content.ts openContentStore as before.
export const openUserContent = (sim: string): ContentStore => (current ? current.content(sim) : openContentStore(sim));

// The storage of the small marks kept across loads; without a user, the browser's localStorage as before.
export function userMarks(): MarksStorage | null {
  if (current) return current.marks();
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

// The storage of this tab's marks; without a user, the browser's sessionStorage as before.
export function userTabMarks(): MarksStorage | null {
  if (current) return current.tabMarks();
  try {
    return globalThis.sessionStorage ?? null;
  } catch {
    return null;
  }
}

// The record's storage for the inspector's Start over; without a user, the browser's localStorage as before.
export const userRecordStorage = (): Storage | null => (current ? current.recordStorage() : globalThis.localStorage);
