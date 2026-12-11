// @vitest-environment jsdom
// Plan 029, unit DU4 (DU-D13; the owner, 2026-12-11: "anyone looking at a user ID can also see the dashboard for that
// user's evidence and ratings (both the summary dashboard and the researcher dashboard)"): a record loaded as a demo
// user, through the seam (users/seam.ts), renders the SAME ratings on both dashboards as the same record loaded the old
// way (this browser's un-keyed localStorage). The record is read through `pageRecordStorage` (./read.ts), the line both
// pages' entries (./main.ts, ../summary/main.ts) read through.
//
// Fixtures with known evidence: the summary's sample record (flood, ../summary/demo.ts) and the generated wildfire
// engine fixture `fixtures/wildfire-model/engine/fair-test-drought.jsonl` (as ./model.test.ts uses it; read from the working directory, apps/activity, because under jsdom import.meta.url
// is not a file URL). Three ways to
// hold the user: the local backing (users/local.ts, namespaced localStorage), a view (users/overlay.ts, memory over a
// loaded user, as the shared backing opens someone's link) and the old un-keyed storage.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import type { EvidenceEntry } from "@hazbot/contracts";
import { parseRecordJsonl, readCtRuleSet } from "@hazbot/reporting";
import rulesJson from "../../../../../packages/reporting/rules/ct-rules-3.json";
import { evidencePrefix } from "../../evidence/store";
import { createLocalUserStore } from "../../users/local";
import { openViewUser } from "../../users/overlay";
import { useUser } from "../../users/seam";
import type { UserId } from "../../users/id";
import { demoRecord } from "../summary/demo";
import { buildSummary } from "../summary/model";
import { renderSummary } from "../summary/view";
import { buildDashboard } from "./model";
import type { DashboardSim } from "./pipeline";
import { pageRecordStorage, readRecordFrom } from "./read";
import { renderDashboard } from "./view";

const RULES = readCtRuleSet(rulesJson);
const ID = "quiet-otter-lamp-42" as UserId;
const NOW = Date.UTC(2026, 11, 11, 12);
const WILDFIRE = parseRecordJsonl(readFileSync(resolve(process.cwd(), "../../fixtures/wildfire-model/engine/fair-test-drought.jsonl"), "utf8"));
const FIXTURES: readonly (readonly [DashboardSim, readonly EvidenceEntry[]])[] = [
  ["flooding-model", demoRecord()],
  ["wildfire-model", WILDFIRE],
];

const put = (s: Storage, sim: string, entries: readonly EvidenceEntry[]): void => {
  for (const e of entries) s.setItem(evidencePrefix(sim) + String(e.seq).padStart(10, "0"), JSON.stringify(e));
};

// What both pages show, read through the pages' own line.
function rendered(sim: DashboardSim): { entries: number; dashText: string; levels: string[]; statuses: string[]; sumText: string; sumLevels: string[]; figures: string; hrefs: string[] } {
  const entries = readRecordFrom(pageRecordStorage(), sim);
  const dash = document.createElement("main");
  renderDashboard(dash, buildDashboard(entries, sim, RULES, NOW), { updatedAt: NOW, why: "opened" });
  const sum = document.createElement("main");
  renderSummary(sum, buildSummary(entries, sim, RULES, NOW), { sample: false, keep: "", now: NOW });
  const texts = (root: Element, id: string): string[] => [...root.querySelectorAll(`[data-testid="${id}"]`)].map((e) => e.textContent ?? "");
  return {
    entries: entries.length,
    dashText: dash.textContent ?? "",
    levels: texts(dash, "dash-level"),
    statuses: texts(dash, "dash-status"),
    sumText: sum.textContent ?? "",
    sumLevels: texts(sum, "sum-skill-level"),
    figures: sum.querySelector(".sum-figures")?.textContent ?? "",
    hrefs: [...dash.querySelectorAll("a[href]"), ...sum.querySelectorAll("a[href]")].map((a) => a.getAttribute("href")!),
  };
}

afterEach(() => {
  useUser(null);
  localStorage.clear();
});

describe("both dashboards for a user id show the user's evidence and ratings (plan 029 DU4)", () => {
  for (const [sim, record] of FIXTURES) {
    it(`${sim}: the same ratings and figures as the old way, for a local user and for a view`, () => {
      // The old way: this browser's un-keyed record.
      put(localStorage, sim, record);
      const old = rendered(sim);
      expect(old.entries).toBe(record.length);
      // Not vacuous: ratings and figures are there.
      expect(old.levels.length).toBeGreaterThan(0);
      expect(old.statuses.length).toBeGreaterThan(0);
      expect(old.sumLevels.length).toBe(9);
      expect(old.figures).not.toBe("");
      localStorage.clear();

      // A local user (DU1): the record under the user's namespace only.
      const store = createLocalUserStore({ local: localStorage, session: null, idb: undefined, sims: [sim] });
      const local = store.openUser(ID);
      put(local.recordStorage()!, sim, record);
      expect(readRecordFrom(localStorage, sim)).toEqual([]);
      useUser(local);
      const mine = rendered(sim);

      // A view (DU2b) over the same user as loaded from the server.
      useUser(null);
      localStorage.clear();
      useUser(openViewUser(ID, { records: { [sim]: record }, marks: {}, content: [], fetchPiece: async () => null, loaded: true }));
      const viewed = rendered(sim);

      for (const got of [mine, viewed]) {
        expect(got.entries).toBe(record.length);
        expect(got.levels).toEqual(old.levels);
        expect(got.statuses).toEqual(old.statuses);
        expect(got.sumLevels).toEqual(old.sumLevels);
        expect(got.figures).toBe(old.figures);
        expect(got.dashText).toBe(old.dashText);
        expect(got.sumText).toBe(old.sumText);
        // The only difference: links to another simulation or page keep the user.
        expect(got.hrefs).toEqual(old.hrefs.map((h) => (h.includes("?sim=") ? `${h}&user=${ID}` : h)));
      }
    });
  }

  it("without a user the pages read this browser's localStorage, as before", () => {
    expect(pageRecordStorage()).toBe(window.localStorage);
  });
});
