// Plan 025, unit RD1 (round 6, SBR-dash, the owner's change: "Now"; docs/completion/025-RD1.md): the dashboard's
// Storyboard section in a real browser.
//
// SYNTHETIC record only: the page's own modules (served by the dev server) build the record of the committed fixture
// fixtures/storyboard/flood-a2p1-storyboard.jsonl (src/reporting/dashboard/storyboard.testkit.ts: two runs saved, a
// claim, and a two-page storyboard written through the storyboard's one writer), and write it into this origin's
// localStorage under flood's record prefix, one key per entry, as the activity's store writes it (the OX7 spec's way).
// No activity page is opened. Checks: the section and its facts, the content in page order, the edits, a link into the
// evidence log, and that the critical-thinking levels are the same with and without the storyboard entries. No pictures.
import type { Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

const STEP_MS = 30_000;

async function seed(page: Page, withStoryboard: boolean): Promise<void> {
  await page.goto("/dashboard.html");
  await page.evaluate(async (withSb) => {
    const load = (p: string) => import(/* @vite-ignore */ p);
    const { storyboardFixtureRecord } = await load("/src/reporting/dashboard/storyboard.testkit.ts");
    const { evidencePrefix } = await load("/src/evidence/store.ts");
    const entries = (storyboardFixtureRecord() as { seq: number; kind: string }[]).filter((e) => withSb || e.kind !== "storyboard");
    localStorage.clear();
    const prefix = evidencePrefix("flooding-model");
    for (const e of entries) localStorage.setItem(prefix + String(e.seq).padStart(10, "0"), JSON.stringify(e));
  }, withStoryboard);
  await page.goto("/dashboard.html?sim=flooding-model");
  await expect(page.getByTestId("dashboard-header")).toBeVisible({ timeout: STEP_MS });
}

const levels = (page: Page) =>
  page.locator('[data-testid="dash-indicator"][data-framework="critical-thinking"]').evaluateAll((bs) => bs.map((b) => `${b.getAttribute("data-ind")} ${b.getAttribute("data-state")} ${b.getAttribute("data-level") ?? ""}`));

test("RD1: the dashboard's Storyboard section, recorded and not rated", async ({ page }) => {
  test.setTimeout(300_000);
  await seed(page, false);
  await expect(page.getByTestId("dash-storyboard")).toHaveCount(0);
  const without = await levels(page);

  await seed(page, true);
  const sec = page.getByTestId("dash-storyboard");
  await expect(sec).toBeVisible({ timeout: STEP_MS });
  expect(await levels(page)).toEqual(without);
  await expect(page.getByTestId("dash-problems")).toHaveCount(0);

  await expect(sec.getByTestId("dash-sb-built")).toHaveText(/^yes: created #\d+ .* on page a2p1; .*; 18 edits recorded$/);
  await expect(sec.getByTestId("dash-sb-pages")).toHaveText("2: “What I found”, “Why”");
  await expect(sec.getByTestId("dash-sb-counts")).toHaveText("2 text statements · 1 claim card · 2 run cards · 2 artifact cards");
  await expect(sec.getByTestId("dash-sb-drawings")).toHaveText(/^1 /);
  await expect(sec.getByTestId("dash-sb-moments")).toHaveText(/^1 card made from a replay moment/);
  await expect(sec.getByTestId("dash-sb-run")).toHaveCount(2);
  await expect(sec.getByTestId("dash-sb-claim")).toHaveCount(1);
  await expect(sec.getByTestId("dash-sb-page")).toHaveCount(2);
  const lines = await sec.getByTestId("dash-sb-line").allTextContents();
  expect(lines[0]).toBe("statement “Heavy rain floods the town faster.”");
  expect(lines).toContain("artifact card run 2, page a2p1 · views picture:moment:6 + graph:area · moment 6");
  expect(lines.at(-1)).toBe("statement “The river cannot hold it.”");

  // The edits, folded until opened.
  await expect(sec.getByTestId("dash-sb-edit").first()).toBeHidden();
  await sec.getByTestId("dash-sb-edits-section").locator("summary").click();
  await expect(sec.getByTestId("dash-sb-edit")).toHaveCount(18);

  // A link to an evidence item opens the evidence log at it.
  const link = sec.getByTestId("dash-sb-goto-item").first();
  const id = await link.getAttribute("data-goto-item");
  await link.click();
  await expect(page.getByTestId("dash-evidence-log")).toHaveJSProperty("open", true);
  await expect(page.locator(`[data-testid="dash-evidence-log"] [data-testid="dash-item"][data-item-id="${id}"]`)).toBeInViewport();
});
