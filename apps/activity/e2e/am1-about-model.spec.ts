// Plan 019, unit AM1 (docs/plans/2026-12-06-019-feat-affordances-across-simulations-plan.md, its last section,
// "Amendment (the owner, 2026-12-11): the "About this model" modals"; the owner, verbatim: "Also, the About this model
// modals can be smaller but they need images."; docs/completion/019-AM1.md).
//
// The spec plays the student only: it clicks the tray's "About this model" note and closes the view. With the defaults
// profile on (`defaults=on`; the Playwright build has it off), each simulation's profile now holds `pictures=1`:
//  1. Every file in public/resource-media/{flood,wildfire}/ is served as a picture or a video (not the page's HTML
//     fallback): the committed pictures exist wherever the app runs.
//  2. At 1280x800 and 1440x900, wildfire a2p4 and flood a2p1: the note's view is marked a note, at most 600 px wide and
//     inside the window (48 px clear in each direction), its picture of the model loaded under the title and above the
//     lines, the lines at 23 px as before; if taller than it may be, it scrolls inside. Screenshots to
//     docs/completion/019-AM1-shots/ (only our own captures of the models are in them).
//  3. `pictures=0` in the URL still turns the pictures off: the note has no picture.
// The context deck and the page tours, which the flood profile opens on entering a page, are named off in the URL
// (`context=`, `tour=`) so the note can be opened at once; nothing else of the profile is changed.
import { mkdirSync, readdirSync } from "node:fs";
import type { Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

const LOAD_MS = 180_000;
const STEP_MS = 30_000;
const SHOTS = new URL("../../../docs/completion/019-AM1-shots/", import.meta.url).pathname;
const MEDIA = new URL("../public/resource-media/", import.meta.url).pathname;

const PAGES = [
  { sim: "wildfire", url: "/?page=a2p4&defaults=on&context=&tour=", picture: "/resource-media/wildfire/model-fire-spreading.jpg", lines: 5 },
  { sim: "flood", url: "/?sim=flooding-model&page=a2p1&defaults=on&context=&tour=", picture: "/resource-media/flood/model-flood-band.jpg", lines: 5 },
] as const;

async function boot(page: Page, url: string): Promise<void> {
  await page.goto(url, { waitUntil: "commit" });
  await page.waitForFunction(() => !!(window as any).__hazbot?.resources, undefined, { timeout: LOAD_MS });
  await expect(page.getByTestId("resource-note")).toBeVisible({ timeout: LOAD_MS });
}

test("every committed picture and video is served as itself", async ({ page }) => {
  test.setTimeout(LOAD_MS);
  await page.goto("/sim/wildfire-model/index.html", { waitUntil: "commit" }).catch(() => undefined);
  for (const dir of ["flood", "wildfire"]) {
    for (const f of readdirSync(`${MEDIA}${dir}`)) {
      const res = await page.request.get(`/resource-media/${dir}/${f}`);
      expect(res.status(), f).toBe(200);
      expect(res.headers()["content-type"] ?? "", f).toMatch(/^(image|video)\//);
    }
  }
});

for (const vp of [{ width: 1280, height: 800 }, { width: 1440, height: 900 }]) {
  for (const p of PAGES) {
    test(`${p.sim} at ${vp.width}x${vp.height}: the note's view is the smaller modal, with the model's picture above its lines`, async ({ page }) => {
      test.setTimeout(LOAD_MS + 120_000);
      mkdirSync(SHOTS, { recursive: true });
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(String(e)));
      await page.setViewportSize(vp);
      await boot(page, p.url);
      const defaults = await page.evaluate(() => (window as any).__hazbot.defaults);
      expect(defaults.added).toContain("pictures=1");
      await expect(page.getByTestId("resource-note").locator("img")).toHaveCount(0);
      await page.getByTestId("resource-note").click({ timeout: STEP_MS });
      const view = page.getByTestId("resource-view");
      await expect(view).toBeVisible({ timeout: STEP_MS });
      await expect(view).toHaveAttribute("data-kind", "note");
      const pic = view.getByTestId("resource-view-picture");
      await expect(pic).toHaveAttribute("src", p.picture);
      await expect(pic).toHaveAttribute("data-loaded", "", { timeout: STEP_MS });
      expect(await pic.evaluate((i) => (i as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
      // The title, the picture, then the lines.
      expect(await view.locator(".resource-view-body > *").evaluateAll((els) => els.map((e) => e.tagName))).toEqual(["H2", "DIV", ...Array(p.lines).fill("P")]);
      const m = await view.evaluate((d) => {
        const r = d.getBoundingClientRect();
        const line = d.querySelector(".resource-view-body > p")!;
        return { x: r.x, y: r.y, w: r.width, h: r.height, scrollH: d.scrollHeight, clientH: d.clientHeight, overflowY: getComputedStyle(d).overflowY, font: getComputedStyle(line).fontSize };
      });
      console.log(`AM1 ${p.sim} ${vp.width}x${vp.height}: ${JSON.stringify(m)}`);
      expect(m.w).toBeLessThanOrEqual(600);
      expect(m.x).toBeGreaterThanOrEqual(24);
      expect(m.y).toBeGreaterThanOrEqual(24);
      expect(m.y + m.h).toBeLessThanOrEqual(vp.height - 24);
      expect(m.font).toBe("23px");
      // Taller content scrolls inside the view.
      if (m.scrollH > m.clientH) expect(m.overflowY).toBe("auto");
      await page.screenshot({ path: `${SHOTS}after-${vp.width}-${p.sim}-note.png` });
      await page.keyboard.press("Escape");
      await expect(view).toHaveCount(0, { timeout: STEP_MS });
      expect(errors).toEqual([]);
    });
  }
}

test("pictures=0 in the URL still turns the pictures off: wildfire's note has no picture", async ({ page }) => {
  test.setTimeout(LOAD_MS + 60_000);
  await boot(page, "/?page=a2p4&defaults=on&pictures=0");
  await page.getByTestId("resource-note").click({ timeout: STEP_MS });
  const view = page.getByTestId("resource-view");
  await expect(view).toBeVisible({ timeout: STEP_MS });
  await expect(view.locator("p")).toHaveCount(5);
  await expect(view.locator("img, video")).toHaveCount(0);
});
