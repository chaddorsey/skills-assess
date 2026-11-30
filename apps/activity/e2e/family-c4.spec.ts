// Picking a sign on the real surface (task C4, docs/completion/FR-C4-proposal.md;
// owner decision FR-14: changeable; Hazbot silent). `?family=1` at 1280 x 800,
// signs up in the "stagger" layout (FR-12). Checked:
//  - openPick lays one button over each board: each hit area contains its
//    board's rectangle; buttons are named by the sign text (aria-label);
//  - while the pick is open, a click away from the boards still reaches the
//    simulation's frame (FR-9a);
//  - clicking a board picks it: the others lower a bit and fade (owner,
//    2026-11-30); hovering an unpicked board brightens and raises it and that
//    sibling holds still (no bob) until the pointer leaves;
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
  // a point inside the simulation frame but outside every hit area (the 3:2 boards are tall,
  // so a fixed point can land on one): scan down the frame's centre line
  const away = await page.evaluate((sim) => {
    const hits = (window as any).__hazbot.family.hitAreas() as ({ x: number; y: number; w: number; h: number } | null)[];
    const x = sim.x + sim.width / 2;
    for (let y = sim.y + 60; y < sim.y + sim.height - 60; y += 10)
      if (!hits.some((h) => h && x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h))
        return (document.elementFromPoint(x, y) as HTMLElement | null)?.dataset.testid ?? null;
    return "no free point";
  }, (await page.locator(SIM).boundingBox())!);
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
  expect(await fam<number>(page, "picked")).toBe(2);
  // owner 2026-11-30: the unpicked lower a bit and fade slightly; the picked is neutral
  type Look = { lift: number; opacity: number; bright: number };
  const UNPICKED = { lift: -14, opacity: 0.55, bright: 0.92 };
  const NEUTRAL = { lift: 0, opacity: 1, bright: 1 };
  const INVITE = { lift: 8, opacity: 1, bright: 1.15 };
  expect(await fam<Look[]>(page, "signLooks")).toEqual([UNPICKED, UNPICKED, NEUTRAL]);
  await page.mouse.move(5, 790); // off every board
  await page.waitForTimeout(1500);
  mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: new URL("picked.png", SHOTS).pathname });

  // hover an unpicked board: it brightens and rises (invite); that sibling holds still
  const c0 = await page.evaluate(() => {
    const r = (window as any).__hazbot.family.hitAreas()[0];
    return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
  });
  await page.mouse.move(c0.x, c0.y);
  await page.waitForTimeout(500);
  expect(await fam<Look[]>(page, "signLooks")).toEqual([INVITE, UNPICKED, NEUTRAL]);
  expect((await fam<boolean[]>(page, "stillness"))[0]).toBe(true);
  const b1 = (await fam<R[]>(page, "boards"))[0]!;
  await page.waitForTimeout(600);
  const b2 = (await fam<R[]>(page, "boards"))[0]!;
  expect(Math.hypot(b2.x - b1.x, b2.y - b1.y)).toBeLessThan(0.5); // frozen: no bob
  await page.screenshot({ path: new URL("hover-invite.png", SHOTS).pathname });
  // leaving: back to unpicked, bobbing again
  await page.mouse.move(5, 790);
  await page.waitForTimeout(300);
  expect(await fam<Look[]>(page, "signLooks")).toEqual([UNPICKED, UNPICKED, NEUTRAL]);
  expect((await fam<boolean[]>(page, "stillness"))[0]).toBe(false);

  // changeable, by keyboard: focus slot 0 and press Enter
  await buttons.nth(0).focus();
  await page.keyboard.press("Enter");
  await page.waitForFunction(() => (window as any).__hazbot.family.picked() === 0, undefined, { timeout: 30_000 });
  expect(await fam<Look[]>(page, "signLooks")).toEqual([NEUTRAL, UNPICKED, UNPICKED]);
  await page.waitForTimeout(1500);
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
