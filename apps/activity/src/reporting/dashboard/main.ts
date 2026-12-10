// Plan 019, unit G6: the researcher dashboard's entry (apps/activity/dashboard.html, a second Vite entry; the activity
// page, index.html and src/main.ts, never imports or links to it). Teachers and researchers only.
//
// Open it in a second tab of the same browser as the activity: /dashboard.html?sim=flooding-model or
// ?sim=wildfire-model. It reads that simulation's record from this origin's localStorage (read only), re-reads on the
// `storage` event (fired in this tab when the activity tab appends an entry) and checks every 2 s in case an event is
// missed, and re-runs the reporting pipeline over the whole record whenever it changed. It writes nothing, appends
// nothing and dispatches nothing; it makes no network request.
import { readCtRuleSet } from "@hazbot/reporting";
// Plan 020, unit RS3: rule set 3 (rule set 2 plus the rules the owner approved on 2026-12-09).
import rulesJson from "../../../../../packages/reporting/rules/ct-rules-3.json";
import { evidencePrefix } from "../../evidence/store";
import { buildDashboard } from "./model";
import { isDashboardSim } from "./pipeline";
import { readRecordFrom, recordSignature } from "./read";
import { DASHBOARD_CSS } from "./style";
import { renderChooser, renderDashboard, SIM_LABEL } from "./view";

const POLL_MS = 2000;

function boot(): void {
  const style = document.createElement("style");
  style.textContent = DASHBOARD_CSS;
  document.head.append(style);
  const root = document.createElement("main");
  root.id = "dashboard";
  document.body.append(root);

  const sim = new URLSearchParams(location.search).get("sim");
  if (sim === null || !isDashboardSim(sim)) {
    renderChooser(root, sim);
    return;
  }
  document.title = `Dashboard: ${SIM_LABEL[sim]}`;
  const ruleSet = readCtRuleSet(rulesJson);
  const prefix = evidencePrefix(sim);
  let signature: string | null = null;
  let renders = 0;

  const refresh = (why: string): void => {
    let storage: Storage;
    try {
      storage = window.localStorage;
    } catch {
      root.replaceChildren(document.createTextNode("This browser's storage cannot be read, so there is no record to show."));
      return;
    }
    const s = recordSignature(storage, sim);
    if (s === signature) return;
    signature = s;
    const entries = readRecordFrom(storage, sim);
    renderDashboard(root, buildDashboard(entries, sim, ruleSet, Date.now()), { updatedAt: Date.now(), why });
    root.dataset.renders = String(++renders);
    root.dataset.entries = String(entries.length);
  };

  window.addEventListener("storage", (e) => {
    if (e.key === null || e.key.startsWith(prefix)) refresh("the record changed");
  });
  window.setInterval(() => refresh("checked"), POLL_MS);
  refresh("opened");
}

boot();
