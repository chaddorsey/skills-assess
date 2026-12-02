// C2 prototypes on the real surface (task C2, plan
// docs/plans/2026-11-20-002-feat-hazbot-family-rig-plan.md, "Family-ready
// pass"; FR-9 centre stage, FR-11 stand-ins). For each of 3, 4 and 5 siblings
// at 1280 x 800, with long answers: "plain", "stagger", "focus", and "focus"
// with the middle sibling addressed. Writes a screenshot of each to
// docs/completion/FR-shots/C2/ and logs board overlaps; the owner judges.
// Checked: text >= 14 px on every board; no page errors. Overlaps are
// reported, not asserted (judging the layouts is the owner's call).
import { mkdirSync } from "node:fs";
import type { Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const SHOTS = new URL("../../../docs/completion/FR-shots/C2/", import.meta.url);
const ANSWERS = [
  "The heavier ball falls faster because gravity pulls harder on things that weigh more.",
  "Both land together: without air, the pull per kilogram is the same.",
  "The light one wins, it has less to carry.",
  "It depends on the wind.",
  "I think the fire spreads uphill faster.",
];
const IDS = ["chick", "crocodile", "rabbit", "chick", "rabbit"];

const fam = <T>(page: Page, fn: string, ...args: unknown[]): Promise<T> =>
  page.evaluate(([f, a]) => (window as any).__hazbot.family[f as string](...(a as unknown[])), [fn, args] as const) as Promise<T>;

for (const n of [3, 4, 5]) {
  test(`C2 layouts with ${n} boards`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(`/?family=${IDS.slice(0, n).join(",")}`, { waitUntil: "commit" });
    await expect(page.frameLocator(SIM).locator('[data-testid="start-button"]')).toBeVisible({ timeout: 600_000 });
    await page.waitForFunction(() => !!(window as any).__hazbot?.family, undefined, { timeout: 300_000 });
    expect(await fam<boolean[]>(page, "enter")).toEqual(Array(n).fill(true));
    mkdirSync(SHOTS, { recursive: true });
    const report: Record<string, unknown> = {};
    const shot = async (name: string) => {
      await page.waitForTimeout(800);
      report[name] = { overlaps: await fam(page, "overlaps"), boards: await fam(page, "boards") };
      await page.screenshot({ path: new URL(`${n}-${name}.png`, SHOTS).pathname });
    };
    for (const layout of ["plain", "stagger", "focus"]) {
      const l = await fam<({ px: number } | null)[]>(page, "showSigns", ANSWERS.slice(0, n), layout);
      for (const x of l) if (x) expect(x.px).toBeGreaterThanOrEqual(14);
      report[`${layout}-layouts`] = l;
      await shot(layout);
    }
    const mid = Math.floor((n - 1) / 2);
    const a = await fam<({ px: number } | null)[]>(page, "address", mid);
    expect(a[mid]!.px).toBeGreaterThanOrEqual(14);
    await shot("focus-addressed");
    await fam(page, "address", null);
    await shot("focus-back");
    console.log(`[C2 ${n}]`, JSON.stringify(report));
    expect(errors).toEqual([]);
  });
}
