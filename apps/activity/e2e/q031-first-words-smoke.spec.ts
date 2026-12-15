// Plan 031, unit Q (Q1-Q3; docs/completion/031-Q.md): ONE smoke, not a regression spec. The Lab a2p5 page tour on a
// fresh record at 1440x900 (`tour=1`, no defaults profile, so no opening or deck holds it): each rung control shows its
// first-encounter words (the Lab's approved first-use gloss wording), each written to the record as `tour-words`; after
// a reload of the same record the tour plays again and rings the same controls WITHOUT words (read from the record).
// Logs lines starting "Q031S " and takes pictures into Q031S_SHOTS. Run only through tools/e2e/run-queue.sh.
import { mkdirSync } from "node:fs";
import type { Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

const SHOTS = process.env.Q031S_SHOTS ?? "/tmp/hazbot-e2e/q031s-shots";
const LOAD_MS = 120_000;
const note = (label: string, v: unknown) => console.log(`Q031S ${label} ${JSON.stringify(v)}`);
const hz = (page: Page, expr: string): Promise<any> => page.evaluate(`JSON.parse(JSON.stringify(${expr}))`);

async function tourToEnd(page: Page, tag: string): Promise<void> {
  await page.waitForFunction(() => !!(window as any).__hazbot?.tour, null, { timeout: LOAD_MS });
  const until = Date.now() + 120_000;
  let last = "";
  while (Date.now() < until) {
    const s = await hz(page, "({ st: window.__hazbot.tour.status(), cap: window.__hazbot.tour.captionShowing() })");
    const row = s.cap?.row ?? "";
    if (row !== last) {
      last = row;
      if (row) await page.screenshot({ path: `${SHOTS}/${tag}-${row}.png` });
    }
    const v = s.st.visits.at(-1);
    if (v?.end) break;
    await page.waitForTimeout(300);
  }
}

test("q031 smoke: the Lab a2p5 tour's first-encounter words, recorded, then none after a reload", async ({ page }) => {
  test.setTimeout(400_000);
  mkdirSync(SHOTS, { recursive: true });
  await page.setViewportSize({ width: 1440, height: 900 });
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e).slice(0, 300)));
  await page.goto("/?sim=lab&page=a2p5", { waitUntil: "commit" });
  await page.waitForFunction(() => !!(window as any).__hazbot?.record, null, { timeout: LOAD_MS });
  await page.evaluate(() => localStorage.clear());
  await page.goto("/?sim=lab&page=a2p5&tour=1", { waitUntil: "commit" });
  await tourToEnd(page, "first");
  const first = await hz(page, "({ status: window.__hazbot.tour.status(), captions: window.__hazbot.tour.captions(), skipped: window.__hazbot.tour.firstSkipped(), words: window.__hazbot.record().filter((e) => e.kind === 'tour-words') })");
  note("first", first);
  await page.reload({ waitUntil: "commit" });
  await tourToEnd(page, "reload");
  const second = await hz(page, "({ status: window.__hazbot.tour.status(), captions: window.__hazbot.tour.captions(), skipped: window.__hazbot.tour.firstSkipped(), words: window.__hazbot.record().filter((e) => e.kind === 'tour-words') })");
  note("second", second);
  note("errors", errors);
  // Logged above for the note; the few checks that make it a smoke:
  expect(first.words.map((e: any) => e.anchor).length).toBeGreaterThan(0);
  expect(second.words.length).toBe(first.words.length);
  expect(second.skipped.map((s: any) => s.anchor)).toEqual(first.words.map((e: any) => e.anchor));
});
