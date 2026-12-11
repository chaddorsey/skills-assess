// Plan 029, unit DU1 (docs/plans/2026-12-10-029-feat-demo-users-and-shared-records-plan.md, DU-D3, DU-D4): the
// switch's parsing only. Users are on when the address carries `users=1`, or names a user (`user=<id>`, a shared link,
// which implies the switch). Neither is in any defaults profile. Without them main.ts, the dashboard and the summary
// do exactly what they did before this unit: users/boot.ts is never loaded, no user is installed in users/seam.ts, and
// every store keeps its un-keyed key.
export const USERS_PARAM = "users";
export const USER_PARAM = "user";

// Plan 029 DU2: `users=local` also turns users on, kept in this browser only (users/choose.ts).
export function usersOn(search: string): boolean {
  const p = new URLSearchParams(search);
  return p.get(USERS_PARAM) === "1" || p.get(USERS_PARAM) === "local" || p.has(USER_PARAM);
}
