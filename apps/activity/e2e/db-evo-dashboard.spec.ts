// Plan 028, unit DB (the owner's D-dashboard = "first: a first version now", docs/completion/028-OWNER-ANSWERS-2026-12-10.md;
// docs/completion/028-DB.md): the researcher dashboard for Evolution Readiness, first version. The evo equivalents of
// g8-dashboard.spec.ts (a seeded synthetic record) and g6-dashboard.spec.ts (the live record of an activity tab).
//
// Test 1, SYNTHETIC record only: fixtures/evolution-readiness/evidence-dashboard.jsonl (written by
// src/reporting/dashboard/evo.test.ts) is put in this origin's localStorage under Evolution Readiness's record prefix,
// one key per entry, as the activity's store writes it. No activity page is opened. Checks: the draft note; no level,
// ladder, tile or chance anywhere; each unmeasured section a dashed box with its reason; the per-indicator counts all
// "not weighed"; the inputs per run; the pages all unrated; the evidence log's 11 items. Pictures at 1440 light, full
// page and dark, and at 700: docs/completion/028-DB-shots/.
//
// Test 2, live: tab 1 is the activity, a10p5 with drafts=1 (super-model-no-foxes); tab 2 is
// /dashboard.html?sim=evolution-readiness in the same context. The student adds grass and rabbits, Starts and Stops
// (a pause): the dashboard shows the page, a run open, and the item `paused-a-run-midway` naming the start and the pause
// by their seqs (read from the activity's own record). The dashboard writes no storage key.
import { mkdirSync, readFileSync } from "node:fs";
import { dirname } from "node:path";
import type { Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

// Plan 028, unit SB (named edit; was docs/completion/028-DB-shots/, the first version's pictures, kept as they were):
// the weighed page's pictures go to 028-SB-shots/, prefixed "db-".
// Plan 028, unit SB2 (named edit; was 028-SB-shots/db-, kept as they were): the page after round 3 (27 more descriptors
// applied, docs/completion/028-SB2.md) goes to 028-SB2-shots/, prefixed "db-".
const SHOTS = new URL("../../../docs/completion/028-SB2-shots/db-", import.meta.url).pathname;
const FIXTURE = new URL("../../../fixtures/evolution-readiness/evidence-dashboard.jsonl", import.meta.url).pathname;
// evidence/store.ts evidencePrefix("evolution-readiness").
const PREFIX = "hazbot.evidence.evolution-readiness.v1.";
const STEP_MS = 30_000;
const LOAD_MS = 180_000;
const SIM = '[data-testid="sim-frame"]';
const A10P1 = "/?sim=evolution-readiness&page=a10p5&drafts=1";
// Plan 028, unit SB (named edit; removed): NOT_WEIGHED, pipeline.ts ER_NOT_WEIGHED's words, which no page shows now.
const entries = readFileSync(FIXTURE, "utf8")
  .split("\n")
  .filter((l) => l.trim() !== "")
  .map((l) => JSON.parse(l) as { seq: number; at: number });

async function seed(page: Page): Promise<void> {
  await page.goto("/dashboard.html");
  await page.evaluate(
    ([prefix, list]) => {
      localStorage.clear();
      for (const e of list as { seq: number }[]) localStorage.setItem(prefix + String(e.seq).padStart(10, "0"), JSON.stringify(e));
    },
    [PREFIX, entries] as const,
  );
  await page.goto("/dashboard.html?sim=evolution-readiness");
  await expect(page.getByTestId("dash-evo-note")).toBeVisible({ timeout: STEP_MS });
}

// Plan 028, unit SB (named edit; was "...: what the extractor makes, nothing weighed", which checked the rule-set cell
// for ER_NOT_WEIGHED, no ladder/level/tile/glance/systems band, five not-measured boxes, 15 per-indicator rows all
// "not weighed"): the evo dashboard offer. The page is wildfire's and flood's, weighed by the six descriptors the
// owner applied (DB-2), with Evolution Readiness's own sections after it; src/reporting/dashboard/evo.test.ts pins the
// same values.
test("DB and SB: Evolution Readiness on the dashboard, a seeded synthetic record: weighed through its offer", async ({ page }) => {
  test.setTimeout(300_000);
  mkdirSync(dirname(SHOTS), { recursive: true });
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.emulateMedia({ colorScheme: "light" });

  // The chooser lists the three simulations.
  await page.goto("/dashboard.html");
  await expect(page.locator("main li a")).toHaveText(["Wildfire (wildfire-model)", "Flood (flooding-model)", "Evolution Readiness (evolution-readiness)"]);

  await seed(page);
  await expect(page.locator("h1")).toHaveText("Researcher dashboard: Evolution Readiness (evolution-readiness)");
  await expect(page.getByTestId("dash-evo-note")).toContainText("Evolution Readiness is weighed by the rules");
  await expect(page.getByTestId("dash-pages")).toHaveText("a7p3, a1p4");
  await expect(page.getByTestId("dash-completed-runs")).toHaveText("1");
  await expect(page.getByTestId("dash-rules")).toContainText("ct-rules version 3");
  // The levels, as on wildfire's and flood's pages.
  await expect(page.getByTestId("dash-glance")).toBeVisible();
  await expect(page.getByTestId("dash-systems")).toBeVisible();
  // Still not measured: claims seen enough, linked pieces.
  const nm = page.getByTestId("dash-not-measured");
  await expect(nm).toHaveCount(2);
  for (let i = 0; i < 2; i++) await expect(nm.nth(i)).toContainText("Not measured for Evolution Readiness yet");
  await expect(page.getByTestId("dash-evo-indicator")).toHaveCount(0);
  await expect(page.getByTestId("dash-evo-input")).toHaveCount(3);
  await expect(page.getByTestId("dash-inquiry")).toBeVisible();
  await page.screenshot({ path: `${SHOTS}01-1440-light.png` });

  // The folds: pages all unrated; every item once.
  for (const k of ["dash-pages-section", "dash-evidence-log", "dash-linked"]) await page.getByTestId(k).locator("summary").click();
  // Plan 028, unit SB (named edit; was "no", "no" and the note ER_NOT_WEIGHED; the linked fold held a not-measured box):
  // both pages rated; the linked fold is wildfire's and flood's, and the not-measured box is in Evolution Readiness's own
  // section.
  await expect(page.locator('[data-testid="dash-page-table"] tbody tr td:nth-child(2)')).toHaveText(["yes", "yes"]);
  await expect(page.locator('[data-testid="dash-evidence-log"] [data-testid="dash-item"]')).toHaveCount(8);
  await expect(page.getByTestId("dash-linked-none")).toBeVisible();
  await page.screenshot({ path: `${SHOTS}02-1440-light-full.png`, fullPage: true });

  await page.emulateMedia({ colorScheme: "dark" });
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: `${SHOTS}03-1440-dark.png` });

  await page.setViewportSize({ width: 700, height: 1000 });
  await page.emulateMedia({ colorScheme: "light" });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(700);
  await page.screenshot({ path: `${SHOTS}04-700-light.png` });
  expect(errors).toEqual([]);
});

const record = (page: Page): Promise<any[]> => page.evaluate(() => (window as any).__hazbot.record());
const events = async (page: Page, name: string): Promise<any[]> => (await record(page)).filter((e) => e.kind === "student-event" && e.name === name);
async function press(page: Page, testid: string, name: string): Promise<any> {
  const before = (await events(page, name)).length;
  await page.frameLocator(SIM).locator(`[data-testid="${testid}"]`).first().click({ timeout: 30_000 });
  await expect.poll(async () => (await events(page, name)).length, { timeout: 30_000, intervals: [250] }).toBe(before + 1);
  return (await events(page, name)).at(-1);
}
const nonEvidenceKeys = (page: Page): Promise<string[]> => page.evaluate(() => Object.keys(localStorage).filter((k) => !k.startsWith("hazbot.evidence.")).sort());

test("DB: the Evolution Readiness dashboard in a second tab follows the activity's record live", async ({ page, context }) => {
  test.setTimeout(LOAD_MS + 300_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(`activity: ${String(e)}`));
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(A10P1);
  await expect(page.frameLocator(SIM).locator('[data-testid="reset"]')).toHaveCount(1, { timeout: LOAD_MS });
  await expect(page.frameLocator(SIM).locator('[data-testid="play"]')).toBeEnabled({ timeout: LOAD_MS });

  const dash = await context.newPage();
  dash.on("pageerror", (e) => errors.push(`dashboard: ${String(e)}`));
  const keysBefore = await nonEvidenceKeys(page);
  await dash.goto("/dashboard.html?sim=evolution-readiness");
  await expect(dash.getByTestId("dashboard-header")).toBeVisible({ timeout: STEP_MS });
  await expect(dash.getByTestId("dash-pages")).toContainText("a10p5", { timeout: STEP_MS });
  await expect(dash.getByTestId("dash-run-open")).toHaveText("no");

  await press(page, "add-grass", "OrganismsAdded");
  await press(page, "add-rabbits", "OrganismsAdded");
  const started = await press(page, "play", "ModelStarted");
  await expect(dash.getByTestId("dash-run-open")).toHaveText(`yes, started at #${started.seq}`, { timeout: STEP_MS });
  await page.waitForTimeout(1500);
  const stopped = await press(page, "pause", "ModelStopped");
  expect(stopped.data.by).toBe("student");
  await dash.getByTestId("dash-evidence-log").locator("summary").click();
  const item = dash.locator('[data-testid="dash-evidence-log"] [data-testid="dash-item"][data-descriptor="paused-a-run-midway"]');
  await expect(item).toHaveCount(1, { timeout: STEP_MS });
  await expect(item).toHaveAttribute("data-seqs", `${started.seq},${stopped.seq}`);
  await expect(item).toHaveAttribute("data-page", "a10p5");
  await expect(dash.locator('[data-testid="dash-evo-input"][data-page="a10p5"]')).toHaveCount(1);
  // Plan 028, unit SB (named edit; was: no ladder, level or `data-level` anywhere): weighed now, the levels band is shown.
  await expect(dash.getByTestId("dash-glance")).toBeVisible();
  expect(await nonEvidenceKeys(page)).toEqual(keysBefore);
  expect(errors).toEqual([]);
});
