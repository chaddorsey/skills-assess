// Plan 029, unit DU4 (docs/plans/2026-12-10-029-feat-demo-users-and-shared-records-plan.md, DU-D13; the owner,
// 2026-12-11: "it's very important that anyone looking at a user ID can also see the dashboard for that user's evidence
// and ratings (both the summary dashboard and the researcher dashboard)"; docs/completion/029-DU4.md). One dev server
// whose users are kept where HAZBOT_DEMO_USERS says (run with a temporary folder; this spec reads it).
//
//  1. Without users: the evidence corner opens `./summary.html?sim=<key>` as before; the dashboard's links carry no user;
//     no request goes to /api.
//  2. A fixture user with known evidence: the summary's sample record (flood), sent to the server as a user through the
//     API. The same record loaded the old way (this browser's un-keyed storage) in another context. A third context
//     (a viewer: the user is not its own) opens both dashboards for the user: view mode, the compact bar, the SAME
//     ratings (the researcher dashboard's levels and statuses) and the SAME summary figures and skill levels as the old
//     way; each page links to the other and to the activity, for the user. Nothing is written: zero non-GET requests
//     from the viewer's context, and the user's files on the server byte-identical.
//  3. The user has no record of wildfire / the Lab: the dashboards say so and offer flood.
//  4. A live user on the activity: the corner opens that user's summary; the panel links to both dashboards.
//  5. A viewer on the activity: the bar links to both dashboards, opened from the bar (new tabs) they are views; a page
//     modal opened while viewing does not cover the bar (it is in the top layer, above the modal).
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import type { BrowserContext, Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

const ROOT = process.env.HAZBOT_DEMO_USERS;
const SIM = "flooding-model";
const PREFIX = "hazbot.evidence.flooding-model.v1.";

function serverFiles(id: string): Record<string, string> {
  const out: Record<string, string> = {};
  const base = path.join(ROOT!, id);
  const walk = (d: string): void => {
    for (const n of readdirSync(d).sort()) {
      const p = path.join(d, n);
      if (statSync(p).isDirectory()) walk(p);
      else out[path.relative(base, p)] = createHash("sha1").update(readFileSync(p)).digest("hex");
    }
  };
  walk(base);
  return out;
}
// Every request of a context that is not a GET (to anything), and every request to /api.
function watch(ctx: BrowserContext): { writes: string[]; api: string[] } {
  const w = { writes: [] as string[], api: [] as string[] };
  ctx.on("request", (r) => {
    const p = new URL(r.url()).pathname;
    if (r.method() !== "GET") w.writes.push(`${r.method()} ${p}`);
    if (p.startsWith("/api")) w.api.push(`${r.method()} ${p}`);
  });
  return w;
}
const texts = (page: Page, id: string): Promise<string[]> => page.locator(`[data-testid="${id}"]`).allInnerTexts();
async function dashboardReading(page: Page): Promise<{ levels: string[]; statuses: string[]; entries: string | null }> {
  await expect(page.getByTestId("dashboard-header")).toBeVisible({ timeout: 120_000 });
  await expect.poll(async () => (await texts(page, "dash-level")).length, { timeout: 60_000 }).toBeGreaterThan(0);
  return { levels: await texts(page, "dash-level"), statuses: await texts(page, "dash-status"), entries: await page.locator("#dashboard").getAttribute("data-entries") };
}
async function summaryReading(page: Page): Promise<{ levels: string[]; figures: string; headline: string; entries: string | null }> {
  await expect.poll(async () => (await texts(page, "sum-skill-level")).length, { timeout: 120_000 }).toBe(9);
  return { levels: await texts(page, "sum-skill-level"), figures: await page.locator(".sum-figures").innerText(), headline: await page.getByTestId("sum-headline").innerText(), entries: await page.locator("#summary").getAttribute("data-entries") };
}
const mode = (page: Page): Promise<string> => page.evaluate(() => (window as any).__hazbot.users.status().mode);
async function popup(ctx: BrowserContext, click: () => Promise<void>): Promise<Page> {
  const [p] = await Promise.all([ctx.waitForEvent("page"), click()]);
  await p.waitForLoadState("domcontentloaded");
  return p;
}

test.use({ viewport: { width: 1440, height: 900 } });

test("without users: the corner and the dashboards' links are as before, and nothing asks /api", async ({ page, context }) => {
  test.setTimeout(300_000);
  const seen = watch(context);
  await page.goto(`/?sim=${SIM}&page=a2p1&signal=1`, { waitUntil: "commit" });
  await expect(page.getByTestId("evidence-corner")).toHaveAttribute("href", `./summary.html?sim=${SIM}`, { timeout: 240_000 });
  await page.goto(`/dashboard.html?sim=${SIM}`);
  await expect(page.getByTestId("dashboard-header")).toBeVisible({ timeout: 60_000 });
  expect(await page.locator("nav.sims a").evaluateAll((as) => as.map((a) => a.getAttribute("href")))).toEqual(["?sim=wildfire-model", "?sim=flooding-model", "?sim=evolution-readiness"]);
  await expect(page.locator(".hz-users")).toHaveCount(0);
  expect(seen.api).toEqual([]);
});

test("a user id opens both dashboards: the user's evidence and ratings, as the old way shows them; a viewer writes nothing", async ({ page, browser }) => {
  test.setTimeout(300_000);
  expect(ROOT, "run with HAZBOT_DEMO_USERS set to a temporary folder").toBeTruthy();

  // The fixture: the summary's sample record (src/reporting/summary/demo.ts), built in the browser by the app's code.
  await page.goto("/dashboard.html");
  // (A string, so that the spec's own compiler leaves the dynamic import to the browser.)
  const record: any[] = await page.evaluate("import('/src/reporting/summary/demo.ts').then((m) => m.demoRecord())");
  expect(record.length).toBeGreaterThan(50);

  // As a user on the server, through the API (as the activity's own sends do).
  const id = "quiet-otter-lamp-42";
  expect((await page.request.put(`/api/users/${id}`)).status()).toBeLessThan(300);
  for (const e of record) expect((await page.request.post(`/api/users/${id}/records/${SIM}/entries`, { data: e })).status(), `entry ${e.seq}`).toBe(200);

  // The old way: the same record in this browser's un-keyed storage.
  await page.evaluate(([entries, prefix]) => {
    for (const e of entries as any[]) localStorage.setItem(`${prefix}${String(e.seq).padStart(10, "0")}`, JSON.stringify(e));
  }, [record, PREFIX] as const);
  await page.goto(`/dashboard.html?sim=${SIM}`);
  const oldDash = await dashboardReading(page);
  await page.goto(`/summary.html?sim=${SIM}`);
  const oldSum = await summaryReading(page);
  expect(oldDash.entries).toBe(String(record.length));

  // A viewer: another browser, given the id.
  const ctxV = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const seen = watch(ctxV);
  const before = serverFiles(id);
  const v = await ctxV.newPage();
  await v.goto(`/dashboard.html?sim=${SIM}&user=${id}`);
  const dash = await dashboardReading(v);
  expect(await mode(v)).toBe("view");
  await expect(v.locator('[data-users="view-bar"]')).toContainText(`Viewing ${id}. Not saved.`);
  expect(dash).toEqual(oldDash);
  // Its links: the summary and the activity, for this user, in new tabs.
  expect(await v.locator('[data-users="view-bar"] [data-users="links"] a').evaluateAll((as) => as.map((a) => [a.getAttribute("href"), a.getAttribute("target")]))).toEqual([
    [`./summary.html?sim=${SIM}&user=${id}`, "_blank"],
    [`./?sim=${SIM}&user=${id}`, "_blank"],
  ]);
  // Another simulation keeps the user.
  expect(await v.locator("nav.sims a").evaluateAll((as) => as.map((a) => a.getAttribute("href")))).toEqual([`?sim=wildfire-model&user=${id}`, `?sim=${SIM}&user=${id}`, `?sim=evolution-readiness&user=${id}`]);
  await v.screenshot({ path: new URL("../../../docs/completion/029-DU4-shots/e2e-dashboard-view-1440.png", import.meta.url).pathname });

  const s = await popup(ctxV, () => v.locator('[data-users="view-bar"] [data-users="to-summary"]').click());
  const sum = await summaryReading(s);
  expect(await mode(s)).toBe("view");
  expect(sum).toEqual(oldSum);
  expect(await s.locator('[data-users="view-bar"] [data-users="links"] a').evaluateAll((as) => as.map((a) => a.getAttribute("href")))).toEqual([`./dashboard.html?sim=${SIM}&user=${id}`, `./?sim=${SIM}&user=${id}`]);
  await expect(s.locator("a.researcher")).toHaveAttribute("href", `./dashboard.html?sim=${SIM}&user=${id}`);
  await s.screenshot({ path: new URL("../../../docs/completion/029-DU4-shots/e2e-summary-view-1440.png", import.meta.url).pathname });

  // 3. No record of wildfire, nor of the Lab: said, and flood offered.
  await v.goto(`/dashboard.html?sim=wildfire-model&user=${id}`);
  await expect(v.getByTestId("dash-empty")).toBeVisible({ timeout: 60_000 });
  await expect(v.locator('[data-users="no-record"]')).toHaveText(`${id} has no record of Wildfire yet. It has work in: Flood`);
  await expect(v.locator('[data-users="other-sim"]')).toHaveAttribute("href", `./dashboard.html?sim=${SIM}&user=${id}`);
  await s.goto(`/summary.html?sim=lab&user=${id}`);
  await expect(s.locator('[data-users="no-record"]')).toContainText(`${id} has no record of`, { timeout: 60_000 });
  await expect(s.locator('[data-users="other-sim"]')).toHaveAttribute("href", `./summary.html?sim=${SIM}&user=${id}`);

  await v.waitForTimeout(1000);
  expect(seen.writes).toEqual([]);
  expect(serverFiles(id)).toEqual(before);
  await ctxV.close();
});

test("the activity: the corner and the panel for a live user; the bar for a viewer, its dashboards views, the bar above a modal", async ({ page, browser }) => {
  test.setTimeout(300_000);
  expect(ROOT, "run with HAZBOT_DEMO_USERS set to a temporary folder").toBeTruthy();
  // 4. A live user (made here).
  await page.goto(`/?sim=${SIM}&page=a2p1&users=1&signal=1`, { waitUntil: "commit" });
  await page.waitForFunction(() => !!(window as any).__hazbot?.users, null, { timeout: 600_000 });
  const id: string = await page.evaluate(() => (window as any).__hazbot.users.current());
  expect(await mode(page)).toBe("live");
  await expect(page.getByTestId("evidence-corner")).toHaveAttribute("href", `./summary.html?sim=${SIM}&user=${id}`);
  await page.locator('[data-users="pill"]').click();
  expect(await page.locator('[data-users="panel"] [data-users="links"] a').evaluateAll((as) => as.map((a) => [a.textContent, a.getAttribute("href"), a.getAttribute("target")]))).toEqual([
    ["Summary", `./summary.html?sim=${SIM}&user=${id}`, "_blank"],
    ["Researcher dashboard", `./dashboard.html?sim=${SIM}&user=${id}`, "_blank"],
  ]);
  const own = await popup(page.context(), () => page.locator('[data-users="panel"] [data-users="to-dashboard"]').click());
  await expect(own.getByTestId("dashboard-header")).toBeVisible({ timeout: 120_000 });
  expect(await mode(own)).toBe("live");
  expect(await own.evaluate(() => (window as any).__hazbot.users.current())).toBe(id);
  await own.close();
  // The maker leaves (its page writes background entries while open), so the server's files are the viewer's to keep.
  await page.goto("about:blank");
  await page.waitForTimeout(1500);

  // 5. A viewer of that user, on the activity.
  const ctxV = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const seen = watch(ctxV);
  const before = serverFiles(id);
  const v = await ctxV.newPage();
  await v.goto(`/?sim=${SIM}&page=a2p1&user=${id}`, { waitUntil: "commit" });
  await expect(v.locator('[data-users="view-bar"]')).toBeVisible({ timeout: 600_000 });
  expect(await mode(v)).toBe("view");
  // A page modal: the bar stays on top of it. Checked by its pixels: the bar's region is the same with a full-screen
  // white modal open as without (a modal over the bar would paint it white and dim it with its backdrop). Not by
  // elementFromPoint: a modal makes the rest of the page inert, and hit testing skips inert elements, the bar included
  // (seen 2026-12-11: elementFromPoint gave the dialog while the bar was drawn above it).
  const bar = v.locator('[data-users="view-bar"]');
  await expect(v.locator(".hz-users")).toHaveAttribute("popover", "manual");
  await v.mouse.move(5, 5);
  const box = (await bar.boundingBox())!;
  // Inside the bar's rounded ends and border (its corners show what is behind it). Checked against a control in the
  // live look: with the bar taken out of the top layer the same region differs.
  const clip = { x: Math.ceil(box.x) + 16, y: Math.ceil(box.y) + 1, width: Math.floor(box.width) - 32, height: Math.floor(box.height) - 2 };
  const plain = await v.screenshot({ clip });
  await v.evaluate(() => {
    const d = document.createElement("dialog");
    d.id = "du4-modal";
    d.style.cssText = "width:100vw;height:100vh;max-width:none;max-height:none;margin:0;padding:0;border:0;background:#fff";
    d.textContent = "a page modal";
    document.body.append(d);
    d.showModal();
  });
  await v.waitForTimeout(300);
  expect(await v.evaluate(() => document.querySelectorAll("dialog:modal").length)).toBeGreaterThan(0);
  expect((await v.screenshot({ clip })).equals(plain), "the bar's pixels with the modal open").toBe(true);
  await v.screenshot({ path: new URL("../../../docs/completion/029-DU4-shots/e2e-bar-above-modal-1440.png", import.meta.url).pathname });
  await v.evaluate(() => (document.getElementById("du4-modal") as HTMLDialogElement).close());
  expect(await v.locator('[data-users="view-bar"] [data-users="links"] a').evaluateAll((as) => as.map((a) => a.getAttribute("href")))).toEqual([`./summary.html?sim=${SIM}&user=${id}`, `./dashboard.html?sim=${SIM}&user=${id}`]);
  // Both dashboards from the bar: views.
  const d = await popup(ctxV, () => v.locator('[data-users="view-bar"] [data-users="to-dashboard"]').click());
  await expect(d.getByTestId("dashboard-header")).toBeVisible({ timeout: 120_000 });
  expect(await mode(d)).toBe("view");
  const s = await popup(ctxV, () => v.locator('[data-users="view-bar"] [data-users="to-summary"]').click());
  await s.waitForFunction(() => !!(window as any).__hazbot?.users, null, { timeout: 120_000 });
  expect(await mode(s)).toBe("view");
  await v.waitForTimeout(1500);
  expect(seen.writes).toEqual([]);
  expect(serverFiles(id)).toEqual(before);
  await ctxV.close();
});
