// Picking a sign on the real surface (task C4, docs/completion/FR-C4-proposal.md;
// owner decision FR-14: changeable; Hazbot silent). `?family=1` at 1280 x 800,
// signs up in the "stagger" layout (FR-12). Checked:
//  - openPick lays one button over each board: each hit area contains its
//    board's rectangle; buttons are named by the sign text (aria-label);
//  - while the pick is open, a click away from the boards still reaches the
//    simulation's frame (FR-9a);
//  - clicking a board picks it: that sibling's sign is held, the others rest;
//    a `family:signpicked` event carries { sibling, slot, text };
//  - changeable: picking another board (keyboard: Tab to it, Enter) moves the
//    pick; the first sibling lowers, the new one holds;
//  - Hazbot's bubble does not open on a pick;
//  - closePick removes the hit areas.
// Screenshot: docs/completion/FR-shots/C4/picked.png.
import { mkdirSync } from "node:fs";
import type { Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const SHOTS = new URL("../../../docs/completion/FR-shots/C4/", import.meta.url);
const ANSWERS = [
  "The heavier ball falls faster because gravity pulls harder on things that weigh more.",
  "Both land together: without air, the pull per kilogram is the same.",
  "The light one wins, it has less to carry.",
];
type R = { x: number; y: number; w: number; h: number };
const fam = <T>(page: Page, fn: string, ...args: unknown[]): Promise<T> =>
  page.evaluate(([f, a]) => (window as any).__hazbot.family[f as string](...(a as unknown[])), [fn, args] as const) as Promise<T>;

test("C4: changeable sign pick over the live simulation", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/?family=1", { waitUntil: "commit" });
  await expect(page.frameLocator(SIM).locator('[data-testid="start-button"]')).toBeVisible({ timeout: 600_000 });
  await page.waitForFunction(() => !!(window as any).__hazbot?.family, undefined, { timeout: 300_000 });
  expect(await fam<boolean[]>(page, "enter")).toEqual([true, true, true]);
  await fam(page, "showSigns", ANSWERS, "stagger");
  await page.evaluate(() => {
    (window as any).__picks = [];
    window.addEventListener("family:signpicked", (e) => (window as any).__picks.push((e as CustomEvent).detail));
  });

  expect(await fam<number>(page, "openPick")).toBe(3);
  await page.waitForTimeout(300);
  const boards = await fam<R[]>(page, "boards");
  const hits = (await fam<R[]>(page, "hitAreas"))!;
  hits.forEach((h, i) => {
    const b = boards[i]!;
    expect(h.x).toBeLessThanOrEqual(b.x + 2);
    expect(h.y).toBeLessThanOrEqual(b.y + 2);
    expect(h.x + h.w).toBeGreaterThanOrEqual(b.x + b.w - 2);
    expect(h.y + h.h).toBeGreaterThanOrEqual(b.y + b.h - 2);
  });
  const buttons = page.locator('[data-testid="family-pick"] button');
  for (let i = 0; i < 3; i++) await expect(buttons.nth(i)).toHaveAttribute("aria-label", new RegExp(ANSWERS[i]!.slice(0, 20)));

  // away from the boards the simulation still takes the pointer
  const away = await page.evaluate(() => (document.elementFromPoint(640, 250) as HTMLElement | null)?.dataset.testid ?? null);
  expect(away).toBe("sim-frame");

  // click the rabbit's board (slot 2). The hit areas move with the boards every
  // frame (the characters bob), so Playwright's "stable" check never passes:
  // click with the mouse at the hit area's live centre, after checking that
  // the button is what is under it.
  const centre = await page.evaluate(() => {
    const r = (window as any).__hazbot.family.hitAreas()[2];
    const x = r.x + r.w / 2;
    const y = r.y + r.h / 2;
    return { x, y, slot: (document.elementFromPoint(x, y) as HTMLElement | null)?.dataset.slot ?? null };
  });
  expect(centre.slot).toBe("2");
  await page.mouse.click(centre.x, centre.y);
  await page.waitForFunction(() => (window as any).__hazbot.family.signStates().join() === "rest,rest,hold", undefined, { timeout: 30_000 });
  expect(await fam<number>(page, "picked")).toBe(2);
  mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: new URL("picked.png", SHOTS).pathname });

  // changeable, by keyboard: focus slot 0 and press Enter
  await buttons.nth(0).focus();
  await page.keyboard.press("Enter");
  await page.waitForFunction(() => (window as any).__hazbot.family.signStates().join() === "hold,rest,rest", undefined, { timeout: 30_000 });
  expect(await fam<number>(page, "picked")).toBe(0);
  await page.screenshot({ path: new URL("picked-changed.png", SHOTS).pathname });

  const picks = await page.evaluate(() => (window as any).__picks);
  expect(picks.map((p: any) => [p.sibling, p.slot])).toEqual([["rabbit", 2], ["chick", 0]]);
  expect(picks[0].text).toBe(ANSWERS[2]);

  // Hazbot stays silent (FR-14): no speech bubble text appeared
  const bubble = await page.evaluate(() => [...document.querySelectorAll(".hazbot-speech")].map((e) => (e as HTMLElement).innerText.trim()).filter(Boolean));
  expect(bubble).toEqual([]);

  await fam(page, "closePick");
  expect(await fam(page, "hitAreas")).toBeNull();
  expect(await buttons.count()).toBe(0);
  expect(errors).toEqual([]);
});
