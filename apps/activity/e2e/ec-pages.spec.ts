// Plan 023, unit EC9 (section 8 EC9; section 9 item 7; queue submission Q1): the 21 curriculum pages of Evolution
// Readiness load by key and page id in our host, now that the adapter carries them (plan 023 section 6.3, edit 2:
// pages.json's last 21 rows) and names the curriculum (edit 1).
//
// Per page, at /?sim=evolution-readiness&page=<id>&drafts=1: the frame loads the page's incarnation (its src carries
// model=<incarnation>, plan 023 section 2.1); the record holds the page's `rung` entry and the model's ModelLoaded with
// that model, actor "student"; the toolbar's Reset is drawn. Without question=1 no question band exists (the switches
// are off). The spec presses nothing: it waits on the frame's own elements and on the record, never on a time alone.
import type { Page } from "@playwright/test";
import { ER_PAGE_TABLE } from "@hazbot/contracts";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const LOAD_MS = 180_000;

const record = (page: Page): Promise<any[]> => page.evaluate(() => (window as any).__hazbot.record());

test.describe("Evolution Readiness: the 21 curriculum pages load (plan 023 EC9)", () => {
  for (const row of ER_PAGE_TABLE) {
    test(`${row.id} loads ${row.incarnation}`, async ({ page, networkGuard }) => {
      test.setTimeout(LOAD_MS + 60_000);
      await page.goto(`/?sim=evolution-readiness&page=${row.id}&drafts=1`);
      const iframe = page.locator(SIM);
      await expect(iframe).toHaveCount(1);
      expect(await iframe.getAttribute("src")).toMatch(new RegExp(`^/sim/evolution-readiness/index\\.html\\?model=${row.incarnation}(&|$)`));
      await expect(page.frameLocator(SIM).locator('[data-testid="reset"]')).toHaveCount(1, { timeout: LOAD_MS });
      await expect
        .poll(async () => (await record(page)).some((e) => e.kind === "student-event" && e.name === "ModelLoaded" && e.data?.model === row.incarnation), { timeout: LOAD_MS, intervals: [250, 500] })
        .toBe(true);
      const rec = await record(page);
      expect(rec.find((e) => e.kind === "rung")?.enteredRung).toBe(row.id);
      expect(rec.find((e) => e.kind === "session")?.sim).toBe("evolution-readiness");
      expect(rec.filter((e) => e.kind === "student-event" && e.actor === "hazbot")).toEqual([]);
      await expect(page.getByTestId("central-question")).toHaveCount(0);
      expect(networkGuard.violations, "requests outside localhost and Google Fonts").toEqual([]);
    });
  }
});
