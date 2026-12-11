// Plan 029, "Owner's answers (2026-12-11, verbatim), and a bug report", unit NB3 (docs/completion/029-NB3.md): "On
// wildfire (maybe others??) the expanded runs filter now puts the contract arrow behind the notebook/storyboard, so
// it's not possible to contract again." Measured cause: the storyboard toggle (storyboard/shell.ts `.sb-toggle`, fixed
// at top 10px, right 14px, 44x44, z-index 2147483000) sat exactly over the wide notebook's contract control
// (`notebook-expand`), so a click at the control's centre opened the storyboard.
//
// On wildfire a2p4 and flood a2p1 with the defaults profile on (`defaults=on`: the Playwright build has it off), at
// 1440x900 and 1280x800, on My runs: expand; the contract control is the element at its own centre and is inside the
// viewport; a click there (a real pointer click at the centre, no force) makes the notebook narrow again. And with the
// notebook wide, the storyboard toggle is the element at its centre and a click on it opens the storyboard; the toggle
// closes it again. The spec plays the student only; it writes nothing to the record.
import type { Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

const LOAD_MS = 600_000;
const PAGES = [
  ["wildfire a2p4", "/?page=a2p4&defaults=on"],
  ["flood a2p1", "/?sim=flooding-model&page=a2p1&defaults=on"],
] as const;
const SIZES = [
  [1440, 900],
  [1280, 800],
] as const;

interface Hit {
  readonly x: number;
  readonly y: number;
  readonly self: boolean;
  readonly inView: boolean;
  readonly covering: string;
}
const hitOf = (page: Page, testid: string): Promise<Hit> =>
  page.evaluate((id) => {
    const el = document.querySelector<HTMLElement>(`[data-testid="${id}"]`)!;
    const r = el.getBoundingClientRect();
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    const hit = document.elementFromPoint(x, y);
    let o: Element | null = hit;
    while (o && !(o as HTMLElement).dataset?.testid && o !== document.body) o = o.parentElement;
    return {
      x,
      y,
      self: hit === el || el.contains(hit),
      inView: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight,
      covering: (o as HTMLElement | null)?.dataset?.testid ?? String(o?.className ?? null),
    };
  }, testid);

// The page's modals (the context deck, the opening) are dismissed as a student would; then any tour is given time.
async function ready(page: Page, url: string): Promise<void> {
  await page.goto(url, { waitUntil: "commit", timeout: LOAD_MS });
  await expect(page.getByTestId("notebook-expand")).toBeVisible({ timeout: LOAD_MS });
  await expect(page.getByTestId("storyboard-toggle")).toBeAttached({ timeout: LOAD_MS });
  for (let i = 0; i < 20; i++) {
    for (const id of ["context-start", "opening-start"]) {
      const b = page.getByTestId(id);
      if (await b.isVisible().catch(() => false)) await b.click().catch(() => undefined);
    }
    if (!(await page.evaluate(() => !!document.querySelector("dialog:modal")))) break;
    await page.waitForTimeout(500);
  }
  await expect.poll(() => page.evaluate(() => !!document.querySelector("dialog:modal")), { timeout: 60_000 }).toBe(false);
  await page.waitForTimeout(1500);
  await page.mouse.move(0, 0);
}

const storyboardOpen = (page: Page) => page.getByTestId("storyboard").getAttribute("data-open");

for (const [label, url] of PAGES) {
  test(`NB3 ${label}: the wide notebook's contract control is uncovered and contracts it; the storyboard toggle still works`, async ({ page }) => {
    test.setTimeout(LOAD_MS + 300_000);
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    await page.setViewportSize({ width: 1440, height: 900 });
    await ready(page, url);
    const expand = page.getByTestId("notebook-expand");
    for (const [w, h] of SIZES) {
      await page.setViewportSize({ width: w, height: h });
      await page.waitForTimeout(500);
      await page.getByTestId("notebook-tab-runs").click();

      // Expand; the contract control is itself at its centre, in the viewport; a click there contracts.
      await expand.click();
      await expect(expand).toHaveAttribute("aria-expanded", "true");
      await page.waitForTimeout(300);
      const c = await hitOf(page, "notebook-expand");
      expect(c, `${label} ${w}x${h}: what is at the contract control's centre`).toMatchObject({ self: true, inView: true });
      await page.mouse.click(c.x, c.y);
      await expect(expand).toHaveAttribute("aria-expanded", "false");
      expect(await storyboardOpen(page)).toBe("false");

      // With the notebook wide, the storyboard toggle is itself at its centre and opens the storyboard; it closes it.
      await expand.click();
      await expect(expand).toHaveAttribute("aria-expanded", "true");
      await page.waitForTimeout(300);
      const t = await hitOf(page, "storyboard-toggle");
      expect(t, `${label} ${w}x${h}: what is at the storyboard toggle's centre`).toMatchObject({ self: true, inView: true });
      await page.mouse.click(t.x, t.y);
      await expect.poll(() => storyboardOpen(page)).toBe("true");
      await page.waitForTimeout(500);
      await page.mouse.click(t.x, t.y);
      await expect.poll(() => storyboardOpen(page)).toBe("false");
      await page.waitForTimeout(500);
      // The notebook is still wide, and still contracts.
      await expect(expand).toHaveAttribute("aria-expanded", "true");
      const c2 = await hitOf(page, "notebook-expand");
      expect(c2.self, `${label} ${w}x${h}: after the storyboard closed`).toBe(true);
      await page.mouse.click(c2.x, c2.y);
      await expect(expand).toHaveAttribute("aria-expanded", "false");
    }
    expect(errors).toEqual([]);
  });
}
