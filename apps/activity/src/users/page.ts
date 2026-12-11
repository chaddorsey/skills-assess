// Plan 029, unit DU1 (docs/plans/2026-12-10-029-feat-demo-users-and-shared-records-plan.md): starting a page with
// users on. Loaded on demand (users/switch.ts usersOn), by main.ts, the dashboard's entry and the summary's entry.
// Chooses and installs the user (users/boot.ts), THEN runs the page's own start (so every store the page creates is the
// user's), then puts the control on the page and `users` on the debug handle (`window.__hazbot.users`).
import { bootUsers, type UsersPage, type UsersSession } from "./boot";
import { mountUserControl } from "./control";

export async function startUsers(page: UsersPage, sim: string, sims: readonly string[], begin: () => void): Promise<UsersSession | null> {
  const session = await bootUsers({ page, sim, sims });
  if (session === null) return null;
  begin();
  const w = window as unknown as { __hazbot?: Record<string, unknown> };
  w.__hazbot ??= {};
  w.__hazbot.users = session.debug;
  mountUserControl(session, document.body, page === "activity" ? "activity" : "report");
  return session;
}
