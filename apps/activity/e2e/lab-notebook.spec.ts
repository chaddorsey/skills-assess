// Plan 029 BR (docs/completion/029-BR.md; the owner, 2026-12-11: "Yes, add the notebook to the Lab's profile"): a Lab
// page with NO switch in the address, only the defaults profile turned on (`defaults=on`: the Playwright build has the
// profile off, as er-boots.spec.ts and defaults-on.spec.ts do), shows the notebook (its Claims and Runs tabs), with no
// `*Refused` key for it. A picture goes to docs/completion/029-BR-shots/.
import { mkdirSync } from "node:fs";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const LOAD_MS = 300_000;
const SHOTS = new URL("../../../docs/completion/029-BR-shots/", import.meta.url);

test.use({ viewport: { width: 1440, height: 900 } });

test("lab a2p5 with the profile on: notebook=1 is added and the notebook is shown; nothing about it refused", async ({ page }) => {
  test.setTimeout(LOAD_MS + 60_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto("/?sim=lab&page=a2p5&defaults=on");
  await expect(page.frameLocator(SIM).locator("#interactive")).toHaveAttribute("data-connected", "1", { timeout: LOAD_MS });
  await page.waitForFunction(() => !!(window as any).__hazbot?.notebook, undefined, { timeout: LOAD_MS, polling: 500 });
  const added = (await page.evaluate(() => (window as any).__hazbot.defaults)).added as string[];
  expect(added).toContain("notebook=1");
  const refused = await page.evaluate(() => Object.keys((window as any).__hazbot).filter((k) => /^(notebook|claimCards|savedRuns|claimTest)Refused$/.test(k)));
  expect(refused).toEqual([]);
  await expect(page.getByTestId("notebook")).toBeVisible();
  mkdirSync(SHOTS, { recursive: true });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: new URL("20-lab-a2p5-notebook.png", SHOTS).pathname });
  expect(errors).toEqual([]);
});
