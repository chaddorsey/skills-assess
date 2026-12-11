// Plan 029, unit DU2 (docs/completion/029-DU2.md, "Which backing"): which backing a page with users on uses.
//  - `users=local`: this browser's (DU1's local backing), always. For tests and DU1's spec.
//  - Otherwise (`users=1`, or a `user=` link): the shared backing when the API answers a quick probe
//    (`GET /api/users`, at most PROBE_MS), else this browser's, and the control says users are kept in this browser
//    only (a static host or `vite preview`: no API).
// Loaded only with users on (users/page.ts); without them no request to /api is ever made.
import { API_BASE, DEMO_USERS_API } from "./api-shape";
import { USERS_PARAM } from "./switch";

export const USERS_LOCAL = "local";
export const PROBE_MS = 1500;

export type Backing = "shared" | "local-forced" | "local-no-api";

export async function chooseBacking(search: string, doFetch: typeof fetch = (i, init) => globalThis.fetch(i, init), ms = PROBE_MS): Promise<Backing> {
  if (new URLSearchParams(search).get(USERS_PARAM) === USERS_LOCAL) return "local-forced";
  const ctl = typeof AbortController === "function" ? new AbortController() : null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<Backing>((resolve) => {
    timer = setTimeout(() => {
      ctl?.abort();
      resolve("local-no-api");
    }, ms);
  });
  const probe = (async (): Promise<Backing> => {
    try {
      const r = await doFetch(API_BASE, { cache: "no-store", signal: ctl?.signal });
      if (!r.ok) return "local-no-api";
      const body = (await r.json()) as { api?: unknown };
      return body?.api === DEMO_USERS_API ? "shared" : "local-no-api";
    } catch {
      return "local-no-api";
    }
  })();
  try {
    return await Promise.race([probe, late]);
  } finally {
    clearTimeout(timer);
  }
}
