// Plan 032, unit P (docs/completion/032-P.md): the flood a1p7 tour's captions as a NEW user sees them, at several
// window sizes, on whatever server HAZBOT_PORT names (the production build under `wrangler pages dev`, or the dev
// server). Not a regression spec: it LOGS (lines starting "P032C ") each caption the tour shows or does not show (and
// why), whether the caption element is the topmost element at its centre, its computed style, and a picture.
// P032C_QUERY adds to the address (e.g. "&users=1"); P032C_VIEWPORTS is a list like "1440x900,1280x720".
import { mkdirSync } from "node:fs";
import type { Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const QUERY = process.env.P032C_QUERY ?? "&users=1";
const VIEWPORTS = (process.env.P032C_VIEWPORTS ?? "1440x900,1280x720,1366x768,1512x800").split(",").map((s) => s.split("x").map(Number) as [number, number]);
const SHOTS = process.env.P032C_SHOTS ?? "/tmp/hazbot-e2e/p032c-shots";
const LOAD_MS = 120_000;
const T0 = Date.now();
const note = (label: string, v: unknown) => console.log(`P032C +${((Date.now() - T0) / 1000).toFixed(1)}s ${label} ${JSON.stringify(v)}`);

for (const [w, h] of VIEWPORTS) {
  test(`p032c captions at ${w}x${h}`, async ({ browser }) => {
    test.setTimeout(290_000);
    const ctx = await browser.newContext({ viewport: { width: w, height: h } });
    const page: Page = await ctx.newPage();
    const tag = `${w}x${h}`;
    page.on("pageerror", (e) => note(`${tag} pageerror`, String(e).slice(0, 300)));
    page.on("console", (m) => { if (m.type() === "error") note(`${tag} console.error`, m.text().slice(0, 300)); });
    await page.goto(`/?sim=flooding-model&defaults=on${QUERY}`, { waitUntil: "commit" });
    await expect(page.frameLocator(SIM).locator('[data-testid="start-stop-button"]')).toBeVisible({ timeout: LOAD_MS });
    await page.waitForFunction(() => (window as any).__hazbot?.bridge?.ready() && !!(window as any).__hazbot?.tour, undefined, { timeout: LOAD_MS, polling: 500 });
    note(`${tag} url`, page.url());
    const op = page.getByTestId("opening-start");
    if (await op.isVisible({ timeout: 15_000 }).catch(() => false)) await op.click();
    const deck = page.getByRole("button", { name: "Start Exploring" });
    if (await deck.isVisible({ timeout: 4_000 }).catch(() => false)) await deck.click();
    mkdirSync(SHOTS, { recursive: true });
    const until = Date.now() + 90_000;
    let lastRow = "";
    while (Date.now() < until) {
      const s = await page.evaluate(() => {
        const hz = (window as any).__hazbot;
        const el = document.querySelector('[data-testid="tour-caption"]') as HTMLElement | null;
        let top: string | null = null;
        let style: Record<string, string> | null = null;
        if (el) {
          const r = el.getBoundingClientRect();
          const t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) as HTMLElement | null;
          top = t ? `${t.tagName.toLowerCase()}${t.id ? `#${t.id}` : ""}${t.className && typeof t.className === "string" ? `.${t.className.split(" ").join(".")}` : ""}${t.dataset.testid ? `[${t.dataset.testid}]` : ""}${el.contains(t) ? " (the caption)" : ""}` : null;
          const cs = getComputedStyle(el);
          style = { display: cs.display, visibility: cs.visibility, opacity: cs.opacity, zIndex: cs.zIndex, left: cs.left, top: cs.top, width: cs.width, height: cs.height };
        }
        return { tour: hz.tour.status(), showing: hz.tour.captionShowing?.() ?? null, n: document.querySelectorAll('[data-testid="tour-caption"]').length, top, style, text: el?.textContent ?? null };
      });
      const row = s.showing?.row ?? "";
      if (row !== lastRow) {
        note(`${tag} caption`, { row, n: s.n, text: s.text, top: s.top, style: s.style });
        if (row) await page.screenshot({ path: `${SHOTS}/${tag}-${row}.png` });
        lastRow = row;
      }
      const v = s.tour.visits.at(-1);
      if (s.tour.state === "idle" && v?.end) break;
      if (s.tour.state === "playing" && s.tour.lingering === false && v?.end === null && Date.now() > until - 1000) break;
      await page.waitForTimeout(400);
    }
    note(`${tag} log`, await page.evaluate(() => (window as any).__hazbot.tour.captions?.() ?? null));
    note(`${tag} status`, await page.evaluate(() => (window as any).__hazbot.tour.status()));
    await ctx.close();
  });
}
