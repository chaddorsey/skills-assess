// Plan 029, unit DU4 (docs/plans/2026-12-10-029-feat-demo-users-and-shared-records-plan.md, DU-D13; the owner,
// 2026-12-11: "it's very important that anyone looking at a user ID can also see the dashboard for that user's evidence
// and ratings (both the summary dashboard and the researcher dashboard)"): the addresses of the three pages for one
// user, and the plain note a dashboard shows when the user has no record of the simulation asked for.
//
// Pure (no storage, no fetch, no registry): imported by the evidence signal's corner, the user control and the two
// dashboards. Without a user nothing here is called (users/seam.ts currentUser() is null), so those pages' links are
// byte-identical to before.
import type { UserId } from "./id";
import { USER_PARAM, USERS_PARAM } from "./switch";
import { userWord as w } from "./words";

export type UserPageKind = "activity" | "summary" | "dashboard";

const PATH: Record<UserPageKind, string> = { activity: "./", summary: "./summary.html", dashboard: "./dashboard.html" };

// The query that keeps `id` on a link between pages: `&user=<id>`, and `&users=local` when the current address forces
// this browser's backing (users/choose.ts), so a local user stays local on the next page.
export function userSuffix(id: UserId, search = ""): string {
  const local = new URLSearchParams(search).get(USERS_PARAM) === "local";
  return `&${USER_PARAM}=${encodeURIComponent(id)}${local ? `&${USERS_PARAM}=local` : ""}`;
}

// `./summary.html?sim=<sim>&user=<id>` (and the dashboard's, and the activity's: `./?sim=<sim>&user=<id>`, with no
// page, so the activity opens where the user was last, DU-D7).
export function userPageHref(kind: UserPageKind, sim: string, id: UserId, search = ""): string {
  return `${PATH[kind]}?sim=${encodeURIComponent(sim)}${userSuffix(id, search)}`;
}

// The links a page offers for its user: the two pages it is not. Each opens in a new tab, as the evidence corner does.
export const LINKS_FROM: Record<UserPageKind, readonly UserPageKind[]> = {
  activity: ["summary", "dashboard"],
  summary: ["dashboard", "activity"],
  dashboard: ["summary", "activity"],
};
const WORD = { activity: "W-DU4-activity", summary: "W-DU4-summary", dashboard: "W-DU4-dashboard" } as const;

export function userLinks(doc: Document, from: UserPageKind, sim: string, id: UserId, search = ""): HTMLElement {
  const box = doc.createElement("span");
  box.className = "hz-users-links";
  box.dataset.users = "links";
  for (const to of LINKS_FROM[from]) {
    const a = doc.createElement("a");
    a.href = userPageHref(to, sim, id, search);
    a.target = "_blank";
    a.rel = "noopener";
    a.title = w("W-DU4-new-tab");
    a.dataset.users = `to-${to}`;
    a.textContent = w(WORD[to]);
    box.append(a);
  }
  return box;
}

// A dashboard opened for a user with no record of `sim`: says so, and offers the simulations the user has records of.
// `others`: those simulations, each with its label, in the order to show.
export function noRecordNote(doc: Document, page: "summary" | "dashboard", id: UserId, simLabel: string, others: readonly { readonly sim: string; readonly label: string }[], search = ""): HTMLElement {
  const p = doc.createElement("p");
  p.className = "hz-users-no-record";
  p.dataset.users = "no-record";
  p.style.cssText = "margin:10px 0;padding:8px 12px;border-radius:8px;border:1px solid #e0b872;background:#fff5e6;color:#5b3a12;font:400 14px/1.4 system-ui,sans-serif";
  const [before, mid, after] = w("W-DU4-no-record").split(/\{id\}|\{sim\}/);
  const b = doc.createElement("b");
  b.textContent = id;
  p.append(before ?? "", b, mid ?? "", simLabel, after ?? "");
  if (others.length > 0) {
    p.append(" ", w("W-DU4-other-sims"), " ");
    others.forEach((o, i) => {
      const a = doc.createElement("a");
      a.href = userPageHref(page, o.sim, id, search);
      a.dataset.users = "other-sim";
      a.dataset.sim = o.sim;
      a.textContent = o.label;
      if (i > 0) p.append(", ");
      p.append(a);
    });
  }
  return p;
}
