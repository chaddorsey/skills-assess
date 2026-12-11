// Plan 029, unit DU1 (docs/plans/2026-12-10-029-feat-demo-users-and-shared-records-plan.md): starting a page with
// users on. Loaded on demand (users/switch.ts usersOn), by main.ts, the dashboard's entry and the summary's entry.
// Chooses and installs the user (users/boot.ts), THEN runs the page's own start (so every store the page creates is the
// user's), then puts the control on the page and `users` on the debug handle (`window.__hazbot.users`).
//
// Plan 029, unit DU2: first the backing (users/choose.ts): the shared one (users/shared.ts) when this server has the
// API, else this browser's (DU1); `users=local` forces this browser's.
import { bootUsers, type UsersPage, type UsersSession } from "./boot";
import { chooseBacking } from "./choose";
import { mountUserControl } from "./control";
import { createSharedUserStore } from "./shared";

const sessionOrNull = (): Storage | null => {
  try {
    return globalThis.sessionStorage ?? null;
  } catch {
    return null;
  }
};

export async function startUsers(page: UsersPage, sim: string, sims: readonly string[], begin: () => void): Promise<UsersSession | null> {
  const backing = await chooseBacking(window.location.search);
  const store =
    backing === "shared" ? createSharedUserStore({ local: window.localStorage, session: sessionOrNull(), idb: globalThis.indexedDB, sims }) : undefined;
  const session = await bootUsers({ page, sim, sims, store, localWhy: backing === "local-forced" ? "forced" : backing === "local-no-api" ? "no-api" : null });
  if (session === null) return null;
  begin();
  const w = window as unknown as { __hazbot?: Record<string, unknown> };
  w.__hazbot ??= {};
  w.__hazbot.users = session.debug;
  mountUserControl(session, document.body, page === "activity" ? "activity" : "report");
  return session;
}
