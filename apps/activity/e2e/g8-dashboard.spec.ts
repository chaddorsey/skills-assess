// Plan 019, unit G8 (the owner's "Organize the dashboard so it's more apparent at a glance where the learner is with
// regard to critical thinking levels and the evidence is displayed more prominently when clicked",
// docs/completion/REVIEW-GUIDE-2026-12-08.md; docs/completion/019-G8.md): the dashboard's at-a-glance layout and its
// evidence panel.
//
// SYNTHETIC record only: fixtures/wildfire-model/evidence-statement.jsonl (a2p5, one statement posed and answered;
// it gives four provisional levels) is written into this origin's localStorage under wildfire's record prefix, exactly
// as the activity's store writes it (one key per entry, seq padded to 10 digits). No activity page is opened.
// Checks: the summary line, the subskill cards, the systems band with no level; an indicator opens the panel from the
// keyboard, the panel shows the rubric descriptor and evidence cards, survives a live refresh without moving the page
// or the panel, closes on Esc and gives focus back; the sheet is full width under 900 px. Pictures at 1440 and 700
// wide, light and dark, and the panel open: docs/completion/019-G8-shots/.
import { mkdirSync, readFileSync } from "node:fs";
import type { Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

const SHOTS = new URL("../../../docs/completion/019-G8-shots/", import.meta.url).pathname;
const FIXTURE = new URL("../../../fixtures/wildfire-model/evidence-statement.jsonl", import.meta.url).pathname;
const PREFIX = "hazbot.evidence.v1.";
const STEP_MS = 30_000;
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
  await page.goto("/dashboard.html?sim=wildfire-model");
  await expect(page.getByTestId("dash-summary")).toBeVisible({ timeout: STEP_MS });
}

test("G8: the dashboard at a glance, and the evidence panel", async ({ page }) => {
  test.setTimeout(300_000);
  mkdirSync(SHOTS, { recursive: true });
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));

  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.emulateMedia({ colorScheme: "light" });
  await seed(page);

  // The summary band.
  await expect(page.getByTestId("dash-summary")).toHaveText("4 of 9 indicators have a provisional level; highest: Analyzing (1.1, 1.3, 4.1)");
  await expect(page.getByTestId("dash-glance-rules")).toContainText("reviewed rules (12 approved by the owner on 2026-12-09, the others not)");
  await expect(page.getByTestId("dash-rules")).toHaveText("ct-rules version 3: reviewed rules (12 approved by the owner on 2026-12-09, the others not)");
  await expect(page.getByTestId("dash-subskill")).toHaveCount(4);
  await expect(page.locator('[data-testid="dash-subskill"][data-subskill="1"] [data-testid="dash-subskill-highest"]')).toHaveText("highest: Analyzing");
  await expect(page.locator('[data-testid="dash-subskill"][data-subskill="2"] [data-testid="dash-subskill-highest"]')).toHaveText("no level yet");
  await expect(page.locator('[data-testid="dash-indicator"][data-framework="critical-thinking"]')).toHaveCount(9);
  await expect(page.locator('[data-testid="dash-indicator"][data-state="level"]')).toHaveCount(4);
  await expect(page.locator('[data-ind="1.1"] .seg.fill')).toHaveCount(2);
  await expect(page.locator('[data-ind="1.2"] .seg.fill')).toHaveCount(1);
  // Systems reasoning: six cards, no ladder, no level chip (ruling S5).
  const sys = page.locator('[data-testid="dash-indicator"][data-framework="systems-reasoning"]');
  await expect(sys).toHaveCount(6);
  await expect(page.locator('[data-testid="dash-systems"] .ladder, [data-testid="dash-systems"] .lvl, [data-testid="dash-systems"] [data-level]')).toHaveCount(0);
  // Below the levels, collapsed: the reasoning (the policy's eight rows) and the pages table.
  await expect(page.getByTestId("dash-policy-row")).toHaveCount(8);
  await expect(page.getByTestId("dash-reasoning")).not.toHaveAttribute("open", "");
  await page.screenshot({ path: `${SHOTS}01-1440-light.png` });
  await page.screenshot({ path: `${SHOTS}02-1440-light-full.png`, fullPage: true });

  // The panel, from the keyboard.
  const tile = page.locator('[data-testid="dash-indicator"][data-ind="1.1"]');
  await tile.focus();
  await page.keyboard.press("Enter");
  const drawer = page.getByTestId("dash-drawer");
  await expect(drawer).toBeVisible();
  await expect(tile).toHaveAttribute("aria-expanded", "true");
  await expect(page.getByTestId("dash-drawer-title")).toBeFocused();
  await expect(page.getByTestId("dash-drawer-title")).toContainText("1.1");
  await expect(page.getByTestId("dash-drawer-level")).toContainText("Provisional level reached: Analyzing");
  await expect(page.getByTestId("dash-rubric-cell").first()).toContainText("Ask questions to clarify or confirm pre-existing information.");
  const cards = page.getByTestId("dash-drawer-item");
  expect(await cards.count()).toBeGreaterThan(0);
  await expect(cards.first()).toContainText("Record seq");
  await page.screenshot({ path: `${SHOTS}04-1440-light-drawer.png` });

  // A live refresh: a new entry, written as the activity would. The panel stays open on the same indicator, its scroll
  // and the page's scroll stay where they were.
  await page.evaluate(() => window.scrollTo(0, 200));
  await page.locator(".drawer-scroll").evaluate((el) => (el.scrollTop = 120));
  const y0 = await page.evaluate(() => window.scrollY);
  const d0 = await page.locator(".drawer-scroll").evaluate((el) => el.scrollTop);
  const renders = Number(await page.locator("#dashboard").getAttribute("data-renders"));
  const last = entries.at(-1)!;
  await page.evaluate(
    ([prefix, seq, at]) => localStorage.setItem(prefix + String(seq).padStart(10, "0"), JSON.stringify({ seq, at, rung: "a2p5", kind: "rung", enteredRung: "a2p5" })),
    [PREFIX, last.seq + 1, last.at + 1000] as const,
  );
  await expect(page.locator("#dashboard")).toHaveAttribute("data-renders", String(renders + 1), { timeout: STEP_MS });
  await expect(drawer).toBeVisible();
  await expect(drawer).toHaveAttribute("data-key", "critical-thinking/1.1");
  expect(await page.evaluate(() => window.scrollY)).toBe(y0);
  expect(await page.locator(".drawer-scroll").evaluate((el) => el.scrollTop)).toBe(d0);
  console.log(`G8-REFRESH renders ${renders}->${renders + 1}; page scroll ${y0}; panel scroll ${d0}`);

  // Esc closes and gives focus back to the indicator.
  await page.keyboard.press("Escape");
  await expect(drawer).toBeHidden();
  await expect(tile).toBeFocused();
  await expect(tile).toHaveAttribute("aria-expanded", "false");

  // A systems card opens the panel with evidence and no level.
  await sys.first().click();
  await expect(page.getByTestId("dash-drawer-level")).toContainText("Evidence only, no level (ruling S5)");
  await expect(page.locator('[data-testid="dash-drawer"] .lvl, [data-testid="dash-drawer"] .ladder')).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(drawer).toBeHidden();

  // Dark, 1440.
  await page.emulateMedia({ colorScheme: "dark" });
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: `${SHOTS}03-1440-dark.png` });
  await tile.click();
  await page.screenshot({ path: `${SHOTS}05-1440-dark-drawer.png` });
  await page.keyboard.press("Escape");

  // 700 wide: one column; the panel is a full-width sheet.
  await page.setViewportSize({ width: 700, height: 1000 });
  await page.emulateMedia({ colorScheme: "light" });
  await page.evaluate(() => window.scrollTo(0, 0));
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(700);
  await page.screenshot({ path: `${SHOTS}06-700-light.png` });
  await page.screenshot({ path: `${SHOTS}07-700-light-full.png`, fullPage: true });
  await page.locator('[data-testid="dash-indicator"][data-ind="4.1"]').click();
  const box = await drawer.boundingBox();
  expect(box!.x).toBe(0);
  expect(box!.width).toBe(700);
  await page.screenshot({ path: `${SHOTS}08-700-light-sheet.png` });
  await page.keyboard.press("Escape");
  await page.emulateMedia({ colorScheme: "dark" });
  await page.screenshot({ path: `${SHOTS}09-700-dark.png` });

  expect(errors).toEqual([]);
});
