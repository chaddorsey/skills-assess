// The summary page's entry (apps/activity/summary.html, a third Vite entry; the activity page, index.html and
// src/main.ts, never imports or links to it). For teachers and families, never for the student.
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
import type { ContentStore } from "../../evidence/content";
import { evidencePrefix } from "../../evidence/store";
import { isDashboardSim } from "../dashboard/pipeline";
import { readRecordFrom, recordSignature } from "../dashboard/read";
import { DASHBOARD_CSS } from "../dashboard/style";
import { demoRecord, DEMO_SIM } from "./demo";
import { buildSummary } from "./model";
import { SUMMARY_CSS } from "./style";
import { renderChooser, renderSummary, SIM_LABEL, type RenderOptions } from "./view";
// Plan 029, unit DU1 (DU-D10): `summary.html?user=<id>` (or users=1) reads that user's record and pictures. Without the
// switch, exactly as before (users/seam.ts: openUserContent is openContentStore, userRecordStorage is localStorage).
import { DASHBOARD_SIMS } from "../dashboard/pipeline";
import { currentUser, openUserContent, userRecordStorage } from "../../users/seam";
import { usersOn } from "../../users/switch";

const POLL_MS = 2000;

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

  const draw = (entries: readonly EvidenceEntry[]): void => {
    renderSummary(root, buildSummary(entries, sim, ruleSet, Date.now()), options);
    root.dataset.entries = String(entries.length);
    root.dataset.renders = String(Number(root.dataset.renders ?? "0") + 1);
  };
  if (sample) {
    draw(demoRecord());
    return;
  }
  const prefix = evidencePrefix(sim);
  let signature: string | null = null;
  const refresh = (): void => {
    let storage: Storage;
    try {
      storage = userRecordStorage() ?? window.localStorage;
    } catch {
      root.replaceChildren(document.createTextNode("This browser's storage cannot be read, so there is no record to show."));
      return;
    }
    const s = recordSignature(storage, sim);
    if (s === signature) return;
    signature = s;
    draw(readRecordFrom(storage, sim));
  };
  window.addEventListener("storage", (e) => {
    if (e.key === null || e.key.startsWith(prefix) || currentUser() !== null) refresh();
  });
  window.setInterval(refresh, POLL_MS);
  refresh();
}

// Plan 029, unit DU1: with users on, the user is chosen and installed first, then the control (users/page.ts).
if (usersOn(location.search)) void import("../../users/page").then((u) => u.startUsers("summary", new URLSearchParams(location.search).get("sim") ?? DASHBOARD_SIMS[0], DASHBOARD_SIMS, boot));
else boot();
