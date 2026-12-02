// The family on the real surface (task D1, plan
// docs/plans/2026-11-20-002-feat-hazbot-family-rig-plan.md, "Family-ready
// pass", decisions FR-9, FR-9a, FR-10f, FR-11).
//  1. Without `family=` nothing of the family exists (`__hazbot.family` undefined).
//  2. With `?family=1` at 1280 x 800: three siblings load (contracts pass),
//     start off-stage, enter onto their slots (feet within 1 px), slots inside
//     the simulation frame (centre stage, FR-9); each shows a sign with a long
//     answer (text >= 14 px, task C1); a click at each board's centre reaches
//     the simulation's frame (FR-9a: the family takes no pointer events); all
//     leave and end off-stage.
//  3. `?family=chick,crocodile,rabbit,chick,rabbit` (FR-11 stand-ins): five
//     slots inside the simulation frame, five signs; screenshot for C2.
// Screenshots: docs/completion/FR-shots/D1/.
import { mkdirSync } from "node:fs";
import type { Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const SHOTS = new URL("../../../docs/completion/FR-shots/D1/", import.meta.url);
const ANSWERS = [
  "The heavier ball falls faster because gravity pulls harder on things that weigh more.",
  "Both land together: without air, the pull per kilogram is the same.",
  "The light one wins, it has less to carry.",
  "It depends on the wind.",
  "I think the fire spreads uphill faster.",
];

const fam = <T>(page: Page, fn: string, ...args: unknown[]): Promise<T> =>
  page.evaluate(([f, a]) => (window as any).__hazbot.family[f as string](...(a as unknown[])), [fn, args] as const) as Promise<T>;

async function boot(page: Page, url: string): Promise<void> {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(url, { waitUntil: "commit" });
  await expect(page.frameLocator(SIM).locator('[data-testid="start-button"]')).toBeVisible({ timeout: 600_000 });
}

test("without family= nothing of the family exists", async ({ page }) => {
  await boot(page, "/");
  await page.waitForFunction(() => (window as any).__hazbot?.hazbotReady !== undefined, undefined, { timeout: 120_000 });
  await page.waitForTimeout(2000);
  expect(await page.evaluate(() => (window as any).__hazbot.family)).toBeUndefined();
});

for (const k of [
  { url: "/?family=1", n: 3, name: "three" },
  { url: "/?family=chick,crocodile,rabbit,chick,rabbit", n: 5, name: "five-standins" },
]) {
  test(`family centre stage: ${k.name}`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    await boot(page, k.url);
    await page.waitForFunction(() => !!(window as any).__hazbot?.family, undefined, { timeout: 300_000 });
    expect(await fam<string[]>(page, "ids")).toHaveLength(k.n);
    expect(await fam<boolean[]>(page, "offstage")).toEqual(Array(k.n).fill(true));

    const sim = (await page.locator(SIM).boundingBox())!;
    const slots = await fam<{ x: number; y: number }[]>(page, "slots");
    for (const s of slots) {
      expect(s.x).toBeGreaterThan(sim.x);
      expect(s.x).toBeLessThan(sim.x + sim.width);
      expect(s.y).toBeGreaterThan(sim.y);
      expect(s.y).toBeLessThan(sim.y + sim.height);
    }

    expect(await fam<boolean[]>(page, "enter")).toEqual(Array(k.n).fill(true));
    const feet = await fam<{ x: number; y: number }[]>(page, "feet");
    feet.forEach((f, i) => expect(Math.hypot(f.x - slots[i]!.x, f.y - slots[i]!.y)).toBeLessThan(1));
    expect(await fam<boolean[]>(page, "offstage")).toEqual(Array(k.n).fill(false));

    const layouts = await fam<{ px: number; overflow: boolean }[]>(page, "showSigns", ANSWERS.slice(0, k.n));
    expect(layouts).toHaveLength(k.n);
    for (const l of layouts) expect(l.px).toBeGreaterThanOrEqual(14);
    const boards = await fam<({ x: number; y: number; w: number; h: number } | null)[]>(page, "boards");
    expect(boards.every((b) => b !== null)).toBe(true);
    console.log(`[family ${k.name}] sim`, JSON.stringify(sim), "boards", JSON.stringify(boards), "layouts", JSON.stringify(layouts));
    mkdirSync(SHOTS, { recursive: true });
    await page.waitForTimeout(800);
    await page.screenshot({ path: new URL(`${k.name}-signs.png`, SHOTS).pathname });

    // FR-9a: the simulation stays live; the family takes no pointer events, so
    // a click at the centre of every board reaches the simulation's frame
    const hits = await page.evaluate(
      (bs) => bs.map((b) => (document.elementFromPoint(b!.x + b!.w / 2, b!.y + b!.h / 2) as HTMLElement | null)?.dataset.testid ?? null),
      boards,
    );
    expect(hits).toEqual(Array(k.n).fill("sim-frame"));

    expect(await fam<boolean[]>(page, "leave")).toEqual(Array(k.n).fill(true));
    expect(await fam<boolean[]>(page, "offstage")).toEqual(Array(k.n).fill(true));
    expect(errors).toEqual([]);
  });
}
