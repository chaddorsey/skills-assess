// Plan 008, unit A6: the inspector shows the family. With `?family=1&inspect=1`,
// a dispatched `showSigns` appears in the Record view as a family action
// (actor "a sibling", the sign words in the row), and a sign picked by the
// student appears as a `sign-pick` row: "picked <sibling>'s sign: <text>".
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const SIGNS = [
  { sibling: "chick", idea: "ST-W-001", text: "Fire spreads faster uphill." },
  { sibling: "crocodile", idea: "idea-2", text: "Dry grass burns faster than forest." },
  { sibling: "rabbit", idea: "idea-3", text: "Wind pushes the fire along." },
];

test.use({ viewport: { width: 1440, height: 900 } });

test("A6: the inspector shows family actions and a student's pick", async ({ page }) => {
  await page.goto("/?engine=causal&inspect=1&family=1", { waitUntil: "commit" });
  await expect(page.frameLocator(SIM).locator('[data-testid="start-button"]')).toBeVisible({ timeout: 600_000 });
  await page.waitForFunction(() => !!(window as any).__hazbot?.family, undefined, { timeout: 300_000 });
  await expect(page.getByTestId("inspector")).toBeVisible();
  await page.getByTestId("inspector-tab-record").click();

  const dispatch = (action: unknown) => page.evaluate((a) => (window as any).__hazbot.dispatch({ source: "script", action: a }), action);
  expect((await dispatch({ type: "familyEnter", siblings: ["chick", "crocodile", "rabbit"] })).accepted).toMatchObject({ ok: true });
  expect((await dispatch({ type: "showSigns", presenter: "sibling", signs: SIGNS, layout: "stagger" })).accepted).toMatchObject({ ok: true });

  const shown = page.locator('[data-testid="inspector-record-row"][data-kind="action-dispatched"][data-actor="sibling"]', { hasText: "showSigns" });
  await expect(shown).toHaveCount(1);
  await expect(shown).toContainText('family: showSigns chick: "Fire spreads faster uphill."');
  await expect(shown).toContainText("a sibling");

  expect(await page.evaluate(() => (window as any).__hazbot.family.openPick())).toBe(3);
  await page.waitForTimeout(300);
  // The boards bob, so Playwright's stability check never passes: click the hit area's live centre.
  const at = await page.evaluate(() => {
    const r = (window as any).__hazbot.family.hitAreas()[2];
    return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
  });
  await page.mouse.click(at.x, at.y);
  await page.waitForFunction(() => (window as any).__hazbot.family.picked() === 2, undefined, { timeout: 30_000 });

  const pick = page.locator('[data-testid="inspector-record-row"][data-kind="sign-pick"]');
  await expect(pick).toHaveCount(1);
  await expect(pick).toContainText("picked rabbit's sign: \"Wind pushes the fire along.\" (idea-3)");
  await expect(pick).toHaveAttribute("data-actor", "student");
});
