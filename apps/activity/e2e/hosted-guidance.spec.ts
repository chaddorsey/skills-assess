// Plan 033, unit D2 (docs/completion/033-D2.md): a smoke check of the BUILT experimental site, as Cloudflare Pages
// will serve it. It runs only when asked for (HAZBOT_HOSTED=1) against a server already serving the built output:
//   local Pages runtime:  HAZBOT_HOSTED=1 HAZBOT_REUSE_SERVER=1 HAZBOT_PORT=8791 npx playwright test e2e/hosted-guidance.spec.ts
//   the hosted preview:   HAZBOT_HOSTED=1 HAZBOT_HOSTED_URL=https://<preview host> npx playwright test e2e/hosted-guidance.spec.ts
// The built site has the default profile ON (opening slides, notebook, tours), unlike the dev server the other specs
// use, so this one waits for the page's debug handle, not for a simulation control the opening may cover.
// It writes nothing but what loading a page writes, and never to the original site.
import type { Page } from "@playwright/test";
import { expect, test } from "@playwright/test";

const BASE = process.env.HAZBOT_HOSTED_URL ?? `http://localhost:${process.env.HAZBOT_PORT ?? 8791}`;
test.skip(process.env.HAZBOT_HOSTED !== "1", "the built-site smoke check runs only with HAZBOT_HOSTED=1");
test.describe.configure({ timeout: 180_000 });

const ready = (page: Page) => page.waitForFunction(() => typeof (window as any).__hazbot?.record === "function", undefined, { timeout: 120_000, polling: 500 });

test("the landing page, the store and the guidance config answer", async ({ request }) => {
  expect((await request.get(`${BASE}/alpha/sims/`)).status()).toBe(200);
  expect((await request.get(`${BASE}/api/users`)).status()).toBe(200);
  // Plan 033, unit D1 (a named edit: was `toBe(404)`, "no guidance endpoint exists yet"): the config endpoint answers.
  expect((await request.get(`${BASE}/api/guidance/config`)).status()).toBe(200);
  expect((await request.get(`${BASE}/`, { maxRedirects: 0 })).status()).toBe(302);
});

for (const [name, query, fixture, decision] of [
  ["Wildfire", "page=a2p3&guidance-goal=causal:drought", "wildfire-a2p3-base", "pick:glance-graph-tab"],
  ["Flood", "sim=flooding-model&page=a2p1", "flood-storyboard-drawer-only", "wait:drawer-only"],
] as const) {
  test(`${name}: the guidance panel on the built site, a replay in the browser, and nothing delivered`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(`${BASE}/?${query}&guidance=shadow&inspect=1&guidance-replay=${fixture}`, { waitUntil: "commit" });
    await ready(page);
    await page.waitForFunction(() => typeof (window as any).__hazbot?.guidance?.status === "function", undefined, { timeout: 120_000, polling: 500 });
    await expect(page.locator('[data-guidance="panel"]')).toHaveCount(1);
    await expect(page.locator('[data-guidance="panel"]')).toContainText("delivery off (nothing is shown to the learner)");
    await expect(page.locator('[data-guidance="replay-trace"]')).toContainText(`decision      ${decision}`, { timeout: 60_000 });
    const status = await page.evaluate(() => (window as any).__hazbot.guidance.status());
    expect(status).toMatchObject({ mode: "shadow", delivery: false, coordinated: true, reservations: 0, problem: null });
    const journal: any[] = await page.evaluate(() => (window as any).__hazbot.guidance.journal());
    expect(journal.filter((r) => r.payload.type === "reservation" || (r.payload.type === "decision" && !r.payload.passive))).toEqual([]);
    expect(errors).toEqual([]);
  });
}

test("without a guidance parameter the built site has nothing of guidance", async ({ page }) => {
  await page.goto(`${BASE}/?page=a2p3`, { waitUntil: "commit" });
  await ready(page);
  expect(await page.locator("[data-guidance]").count()).toBe(0);
  expect(await page.evaluate(() => (window as any).__hazbot.guidance === undefined)).toBe(true);
});
