// The summary page's entry (apps/activity/summary.html, a third Vite entry; the activity page, index.html and
// src/main.ts, never imports it). For teachers and families. Since 2026-12-10 the activity page links to it from its
// turned-up lower-right corner (features/evidence-signal.ts; docs/completion/evidence-signal.md), on the owner's
// instruction, for demonstrations; `signal=0` on the activity page removes the link.
//
// Open it in a second tab of the same browser as the activity: /summary.html?sim=flooding-model or
// ?sim=wildfire-model. Like the researcher dashboard (../dashboard/main.ts) it reads that simulation's record from
// this origin's localStorage (read only), re-reads when the record changes, writes nothing and makes no network
// request. Saved runs' pictures are read (read only) from the browser's content store.
//
// ?demo=1 shows a built-in SAMPLE record instead of this browser's (./demo.ts; flood only), under a banner that says
// so, so the page can be looked at without first doing the activities.
import { readCtRuleSet } from "@hazbot/reporting";
import rulesJson from "../../../../../packages/reporting/rules/ct-rules-3.json";
import type { EvidenceEntry } from "@hazbot/contracts";
import { openContentStore, type ContentStore } from "../../evidence/content";
import { evidencePrefix } from "../../evidence/store";
import { isDashboardSim } from "../dashboard/pipeline";
import { pageRecordStorage, readRecordFrom, recordSignature } from "../dashboard/read";
import { DASHBOARD_CSS } from "../dashboard/style";
import { demoRecord, DEMO_SIM } from "./demo";
import { simByKey, SIM_KEYS } from "../../sims/index";
import { liveEvidence } from "../live/items";
import { buildSummary, justNowOf, JUST_NOW_MS } from "./model";
import { SUMMARY_CSS } from "./style";
// Plan 029, unit DU1 (DU-D10): `summary.html?user=<id>` (or users=1) reads that user's record and pictures. Without the
// switch, exactly as before (users/seam.ts: openUserContent is openContentStore, userRecordStorage is localStorage).
import { DASHBOARD_SIMS } from "../dashboard/pipeline";
import { currentUser, openUserContent } from "../../users/seam";
// Plan 029, unit DU4 (DU-D13): a user with no record of this simulation is told so, with the user's other simulations.
import { noRecordNote } from "../../users/links";
import { usersOn } from "../../users/switch";
import { renderChooser, renderLiveOnly, renderSummary, SIM_LABEL, type RenderOptions } from "./view";

const POLL_MS = 2000;
// "Just now" (the owner, 2026-12-10): a highlighted piece of evidence counts as viewed once most of it has been on
// screen for this long; it then fades, and is not highlighted again in this tab.
const VIEWED_AFTER_MS = 2500;
const SEEN_KEY = "hazbot.summary.just-now.seen";

// Record changes, read from this browser's storage (read only), as the dashboard reads them.
function watchRecord(sim: string, onChange: (entries: EvidenceEntry[]) => void, onNoStorage: () => void): void {
  const prefix = evidencePrefix(sim);
  let signature: string | null = null;
  const refresh = (): void => {
    let storage: Storage;
    try {
      storage = pageRecordStorage();
    } catch {
      onNoStorage();
      return;
    }
    const s = recordSignature(storage, sim);
    if (s === signature) return;
    signature = s;
    onChange(readRecordFrom(storage, sim));
  };
  window.addEventListener("storage", (e) => {
    if (e.key === null || e.key.startsWith(prefix) || currentUser() !== null) refresh();
  });
  window.setInterval(refresh, POLL_MS);
  refresh();
}

// Plan 029, unit DU4: with a demo user whose record of `sim` is empty, a note under the page's existing empty state:
// which user, and the simulations it has work in (each a link to this page for that simulation and user).
function noRecordForUser(root: HTMLElement, sim: string, label: string, entries: readonly EvidenceEntry[]): void {
  const user = currentUser();
  if (user === null || entries.length > 0) return;
  let storage: Storage;
  try {
    storage = pageRecordStorage();
  } catch {
    return;
  }
  const nameOf = (s: string): string => {
    if (isDashboardSim(s)) return SIM_LABEL[s];
    const l = simByKey(s);
    return l.ok ? l.adapter.interactiveName : s;
  };
  const others = SIM_KEYS.filter((s) => s !== sim && readRecordFrom(storage, s).length > 0).map((s) => ({ sim: s, label: nameOf(s) }));
  const note = noRecordNote(document, "summary", user.id, label, others, location.search);
  const anchor = root.querySelector('[data-testid="sum-headline"]') ?? root.querySelector('[data-testid="sum-just-now"]');
  if (anchor) anchor.after(note);
  else root.append(note);
}

function boot(): void {
  const style = document.createElement("style");
  style.textContent = DASHBOARD_CSS + SUMMARY_CSS;
  document.head.append(style);
  const root = document.createElement("main");
  root.id = "summary";
  document.body.append(root);

  const params = new URLSearchParams(location.search);
  const demo = params.get("demo") === "1";
  const sim = params.get("sim") ?? (demo ? DEMO_SIM : null);
  const keep = demo ? "&demo=1" : "";
  if (sim !== null && !isDashboardSim(sim) && simByKey(sim).ok) {
    // A simulation the reporting layer has no summary for yet (Evolution Readiness, Connected Bio, the Lab): the
    // evidence signal's own list (../live/items.ts), the last five minutes of it, so the activity's corner opens on
    // something true for every simulation.
    const lookup = simByKey(sim);
    const name = lookup.ok ? lookup.adapter.interactiveName : sim;
    document.title = `Learning summary: ${name}`;
    let held: EvidenceEntry[] = [];
    const drawLive = (): void => {
      const all = liveEvidence(held, sim);
      const now = Date.now();
      const recent = all.filter((x) => x.at <= now && x.at > now - JUST_NOW_MS).reverse();
      renderLiveOnly(root, name, recent, all.length, { sample: false, keep });
      root.dataset.entries = String(held.length);
      noRecordForUser(root, sim, name, held);
    };
    watchRecord(
      sim,
      (entries) => {
        held = entries;
        drawLive();
      },
      () => root.replaceChildren(document.createTextNode("This browser's storage cannot be read, so there is no record to show.")),
    );
    window.setInterval(drawLive, 30_000);
    return;
  }
  if (sim === null || !isDashboardSim(sim)) {
    renderChooser(root, sim, { sample: demo, keep });
    return;
  }
  document.title = `Learning summary: ${SIM_LABEL[sim]}`;
  const ruleSet = readCtRuleSet(rulesJson);
  const sample = demo && sim === DEMO_SIM;

  let content: ContentStore | null = null;
  if (!sample) {
    try {
      content = openUserContent(sim);
    } catch {
      content = null;
    }
  }
  const pictures = new Map<string, Promise<string | null>>();
  const options: RenderOptions = {
    sample,
    keep,
    pictureOf: (item) => {
      if (content === null) return Promise.resolve(null);
      let p = pictures.get(item);
      if (!p) {
        p = content.get(item, "picture").then(
          (line) => (typeof line?.value === "string" && line.value.startsWith("data:image/") ? line.value : null),
          () => null,
        );
        pictures.set(item, p);
      }
      return p;
    },
  };

  // "Just now": which evidence has been viewed in this tab, and the watcher that says so.
  const seen = new Set<string>();
  try {
    for (const id of JSON.parse(window.sessionStorage.getItem(SEEN_KEY) ?? "[]") as string[]) seen.add(id);
  } catch {
    // No session storage: viewed evidence is remembered until the tab reloads.
  }
  const dwell = new Map<Element, number>();
  const markViewed = (el: Element): void => {
    const id = (el as HTMLElement).dataset.freshId;
    if (id === undefined) return;
    seen.add(id);
    try {
      window.sessionStorage.setItem(SEEN_KEY, JSON.stringify([...seen].slice(-500)));
    } catch {
      // As above.
    }
    el.classList.add("viewed");
    for (const row of root.querySelectorAll<HTMLElement>(".sum-just-now [data-fresh-id]")) if (row.dataset.freshId === id) row.classList.add("viewed");
    const strip = root.querySelector(".sum-just-now");
    if (strip && !strip.querySelector("[data-fresh-id]:not(.viewed)")) strip.classList.add("viewed");
  };
  const watcher =
    typeof IntersectionObserver === "undefined"
      ? null
      : new IntersectionObserver(
          (changes) => {
            for (const c of changes) {
              window.clearTimeout(dwell.get(c.target));
              if (c.isIntersecting) dwell.set(c.target, window.setTimeout(() => markViewed(c.target), VIEWED_AFTER_MS));
            }
          },
          { threshold: 0.5 },
        );
  const live: RenderOptions = { ...options, seen, onFresh: (el) => watcher?.observe(el) };

  let held: readonly EvidenceEntry[] = [];
  let expiry = 0;
  const draw = (entries: readonly EvidenceEntry[]): void => {
    held = entries;
    watcher?.disconnect();
    for (const t of dwell.values()) window.clearTimeout(t);
    dwell.clear();
    const now = sample ? demoNow(entries) : Date.now();
    const view = buildSummary(entries, sim, ruleSet, now);
    renderSummary(root, view, { ...live, now });
    root.dataset.entries = String(entries.length);
    if (!sample) noRecordForUser(root, sim, SIM_LABEL[sim], entries);
    root.dataset.renders = String(Number(root.dataset.renders ?? "0") + 1);
    // Draw again when the oldest "just now" evidence turns five minutes old, so that it stops being highlighted.
    window.clearTimeout(expiry);
    const next = sample ? null : justNowOf(view, now, seen).nextExpiry;
    if (next !== null) expiry = window.setTimeout(() => draw(held), Math.max(1000, next - Date.now() + 250));
  };
  if (sample) {
    draw(demoRecord());
    return;
  }
  watchRecord(sim, draw, () => root.replaceChildren(document.createTextNode("This browser's storage cannot be read, so there is no record to show.")));
}

// The sample record is dated in the past; with ?demo=1&justnow=1 the page is drawn as of one minute after its last
// entry, so that the "Just now" section can be looked at without doing an activity.
function demoNow(entries: readonly EvidenceEntry[]): number {
  if (new URLSearchParams(location.search).get("justnow") !== "1") return Date.now();
  return Math.max(0, ...entries.map((e) => e.at)) + 60_000;
}

// Plan 029, unit DU1: with users on, the user is chosen and installed first, then the control (users/page.ts).
if (usersOn(location.search)) void import("../../users/page").then((u) => u.startUsers("summary", new URLSearchParams(location.search).get("sim") ?? DASHBOARD_SIMS[0], DASHBOARD_SIMS, boot));
else boot();
