// Plan 019, unit G2b (docs/completion/019-G2b.md, fault 1): wildfire's thinking region at 1440x900 with its defaults
// profile on. DF3 measured it taller than its box (scrollHeight 724 against clientHeight 584, 019-DF3.md). G2b's
// choice: the region scrolls inside itself, and its primary row ("That's what I think") is always in the region's view
// (index.html, the sticky rule on the think box's last row). Layout only.
//
// Asserted, on `/?page=a2p5&defaults=on` at 1440x900, with neither the window nor anything else scrolled by us except
// the region itself:
//  1. as loaded: the region scrolls inside itself (overflow-y auto, scrollHeight > clientHeight is recorded, not
//     required), the window does not scroll, and "That's what I think" lies inside the region's box and the window,
//     and the point at its centre is that button: at the region's top, middle and bottom scroll positions;
//  2. the student drags the idea box's resize handle down (the textarea is `resize: vertical`; the spec sets its height
//     to 320 px, as the handle does): the button is still inside the region and hit at its centre at the region's top,
//     middle and bottom. For the note, the same measurement with the sticky rule switched off in the page (then
//     restored) is recorded as an annotation: the button below the region's fold.
// A picture to docs/completion/019-G2b-shots/.
// Every wait has its own timeout; the test is at most 5 minutes.
import { mkdirSync } from "node:fs";
import type { Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const LOAD_MS = 200_000;
const SETTLE_MS = 8_000;
const SHOTS = new URL("../../../docs/completion/019-G2b-shots/", import.meta.url).pathname;

test.use({ viewport: { width: 1440, height: 900 } });

// The primary button's place against the region and the window, at the region's scroll position `at` (0 top, 1 bottom).
const measureAt = (page: Page, at: number) =>
  page.evaluate((frac) => {
    const region = document.querySelector('[data-testid="thinking-region"]') as HTMLElement;
    const save = document.querySelector('[data-testid="thinking-save-think"]') as HTMLElement;
    region.scrollTop = Math.round((region.scrollHeight - region.clientHeight) * frac);
    const s = save.getBoundingClientRect();
    const r = region.getBoundingClientRect();
    const hit = document.elementFromPoint(s.left + s.width / 2, s.top + s.height / 2);
    return {
      overflowY: getComputedStyle(region).overflowY,
      windowScrolled: window.scrollY,
      insideRegion: s.top >= r.top && s.bottom <= r.bottom,
      insideWindow: s.top >= 0 && s.bottom <= window.innerHeight,
      hit: hit !== null && (hit === save || save.contains(hit)),
      save: { top: Math.round(s.top), bottom: Math.round(s.bottom) },
      region: { top: Math.round(r.top), bottom: Math.round(r.bottom), scrollTop: region.scrollTop, scrollHeight: region.scrollHeight, clientHeight: region.clientHeight },
    };
  }, at);
const IN_VIEW = { overflowY: "auto", windowScrolled: 0, insideRegion: true, insideWindow: true, hit: true };

test("G2b: wildfire A2P5, profile on, 1440x900: the thinking region scrolls inside itself and 'That's what I think' is always in view", async ({ page }) => {
  test.setTimeout(300_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  // Plan 025, "Owner's answers after round 6" (unit SB-I, named edit; was "/?page=a2p5&defaults=on"): wildfire's
  // profile now carries notebook=1 ("go with B for wildfire"), and with it the claim cards replace wildfire's own
  // thinking box (plan 020 WF3), so `thinking-save-think` is not on the page. `notebook=` (off) is named so this spec
  // still measures the box it was written for, as the flood specs did after OX5 (e.g. run-notes.spec.ts).
  await page.goto("/?page=a2p5&defaults=on&notebook=", { waitUntil: "commit" });
  await page.waitForFunction(() => !!(window as any).__hazbot?.engine, undefined, { timeout: LOAD_MS });
  await expect(page.frameLocator(SIM).locator('[data-testid="start-button"]')).toBeVisible({ timeout: LOAD_MS });
  await expect(page.getByTestId("thinking-save-think")).toBeVisible({ timeout: 30_000 });
  await page.waitForTimeout(SETTLE_MS);

  const loaded = [];
  for (const at of [0, 0.5, 1]) loaded.push(await measureAt(page, at));
  test.info().annotations.push({ type: "as-loaded", description: JSON.stringify(loaded) });
  for (const m of loaded) expect(m).toMatchObject(IN_VIEW);
  await measureAt(page, 0);
  mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: `${SHOTS}01-wildfire-a2p5-defaults-on.png` });

  // The student's resize handle, dragged down: the idea box 320 px tall.
  await page.evaluate(() => {
    (document.querySelector('[data-testid="thinking-region"] .thinking-box[data-box="think"] textarea') as HTMLTextAreaElement).style.height = "320px";
  });
  const tall = [];
  for (const at of [0, 0.5, 1]) tall.push(await measureAt(page, at));
  test.info().annotations.push({ type: "tall-idea-box", description: JSON.stringify(tall) });
  for (const m of tall) expect(m).toMatchObject(IN_VIEW);
  expect(tall[0]!.region.scrollHeight).toBeGreaterThan(tall[0]!.region.clientHeight);

  // For the note: the same at the region's top with the sticky rule switched off (then restored).
  const without = await page.evaluate(() => {
    const row = document.querySelector('[data-testid="thinking-save-think"]')!.parentElement as HTMLElement;
    row.style.position = "static";
    return null;
  }).then(() => measureAt(page, 0));
  await page.evaluate(() => {
    (document.querySelector('[data-testid="thinking-save-think"]')!.parentElement as HTMLElement).style.position = "";
  });
  test.info().annotations.push({ type: "tall-idea-box-without-sticky", description: JSON.stringify(without) });
  await measureAt(page, 0);
  await page.screenshot({ path: `${SHOTS}02-wildfire-a2p5-tall-idea-box.png` });
  expect(errors).toEqual([]);
});
