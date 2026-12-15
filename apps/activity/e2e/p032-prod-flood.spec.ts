// Plan 032, unit P (docs/completion/032-P.md): the owner's two reports on the deployed flood page, walked as a tester
// walks them, against whatever server HAZBOT_PORT names (the production build under `wrangler pages dev`, or the dev
// server). Not a regression spec: it LOGS (lines starting "P032 ") what happens and when, with bounded waits.
//  1. A new user at /?sim=flooding-model&defaults=on&users=1: the opening and the deck dismissed, the tour watched
//     (status and captions), a run, the save, the triad, then a WAIT without choosing, sampled every second.
//  2. The returning user: a new user, the opening dismissed, the tour watched; the page reloaded as the same user and
//     the tour watched again.
import { mkdirSync } from "node:fs";
import type { FrameLocator, Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";
import { clickAsStudent } from "../../../tools/e2e/pointer";

const SIM = '[data-testid="sim-frame"]';
const URL0 = "/?sim=flooding-model&defaults=on&users=1";
const LOAD_MS = 180_000;
// P032_SLOW=1: the page's network throttled (Chrome DevTools Protocol), roughly a remote host over a home connection.
const SLOW = process.env.P032_SLOW === "1";
// P032_REFUSE_HASH=1: the store answers a content piece whose item name holds '#' as the deployed store did before the
// fix of d1c3d198 (400, "not an item name"), to walk the owner's first report's conditions.
const REFUSE_HASH = process.env.P032_REFUSE_HASH === "1";
const SHOTS = "/tmp/hazbot-e2e/p032-shots";
const T0 = Date.now();
const note = (label: string, v: unknown) => console.log(`P032 +${((Date.now() - T0) / 1000).toFixed(1)}s ${label} ${JSON.stringify(v)}`);
const hz = <T>(page: Page, expr: string): Promise<T> => page.evaluate((e) => { try { return new Function(`return (${e})`)(); } catch (err) { return `THREW ${String(err)}`; } }, expr) as Promise<T>;
const record = (page: Page): Promise<any[]> => hz<any[]>(page, "window.__hazbot.record()");
const brief = (e: any) => `${e.seq} ${e.kind}${e.action ? ` ${e.action.type}${e.action.anchor ? ` ${e.action.anchor}` : ""}${e.action.target?.id ? ` ${e.action.target.id}` : ""}` : ""}${e.name ? ` ${e.name}` : ""}${e.outcome ? ` ${e.outcome}` : ""}${e.enteredRung ? ` ${e.enteredRung}` : ""}${e.reason ? ` (${e.reason})` : ""}`;

async function throttle(page: Page): Promise<void> {
  if (!SLOW) return;
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Network.enable");
  await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 120, downloadThroughput: (8 * 1024 * 1024) / 8, uploadThroughput: (2 * 1024 * 1024) / 8 });
  note("throttled", { latencyMs: 120, downMbps: 8, upMbps: 2 });
}
function watch(page: Page, tag: string): void {
  page.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") note(`${tag} console.${m.type()}`, m.text().slice(0, 400)); });
  page.on("pageerror", (e) => note(`${tag} pageerror`, String(e).slice(0, 400)));
  page.on("requestfailed", (r) => note(`${tag} requestfailed`, `${r.method()} ${r.url().slice(0, 200)} ${r.failure()?.errorText}`));
  page.on("response", (r) => {
    const u = new URL(r.url());
    if (r.status() >= 400) note(`${tag} http ${r.status()}`, `${r.request().method()} ${u.pathname}${u.search}`.slice(0, 200));
    else if (u.pathname.startsWith("/api/") && r.request().method() !== "GET") note(`${tag} api ${r.status()}`, `${r.request().method()} ${u.pathname}`.slice(0, 200));
  });
  page.on("framenavigated", (f) => { if (f === page.mainFrame()) note(`${tag} main frame navigated`, f.url()); });
}

async function ready(page: Page): Promise<FrameLocator> {
  const sim = page.frameLocator(SIM);
  await expect(sim.locator('[data-testid="start-stop-button"]')).toBeVisible({ timeout: LOAD_MS });
  await page.waitForFunction(() => (window as any).__hazbot?.bridge?.ready() && !!(window as any).__hazbot?.users, undefined, { timeout: LOAD_MS, polling: 500 });
  return sim;
}
const tourState = (page: Page) =>
  hz<any>(page, "({ tour: window.__hazbot.tour?.status?.() ?? null, captions: window.__hazbot.tour?.captions?.() ?? null, showing: window.__hazbot.tour?.captionShowing?.() ?? null, refused: window.__hazbot.tourRefused ?? null })");
async function dismissOpening(page: Page): Promise<void> {
  const op = page.getByTestId("opening-start");
  if (await op.isVisible({ timeout: 10_000 }).catch(() => false)) { await op.click(); note("opening dismissed", true); } else note("no opening", true);
  const deck = page.getByRole("button", { name: "Start Exploring" });
  if (await deck.isVisible({ timeout: 5_000 }).catch(() => false)) { await deck.click(); note("deck dismissed", true); } else note("no deck", true);
}
async function watchTour(page: Page, ms: number): Promise<any> {
  const until = Date.now() + ms;
  let last = "";
  let s: any = null;
  while (Date.now() < until) {
    s = await tourState(page);
    const v = s.tour?.visits?.at(-1);
    const key = JSON.stringify([s.tour?.state, v?.end, s.showing?.row ?? null]);
    if (key !== last) { note("tour", { state: s.tour?.state, visit: v, showing: s.showing ? { anchor: s.showing.anchor, row: s.showing.row, text: s.showing.text } : null, readiness: s.tour?.readiness }); last = key; }
    if (s.tour === null || (s.tour.state === "idle" && v?.end)) break;
    await page.waitForTimeout(500);
  }
  note("tour end", { tour: s?.tour, captions: s?.captions, refused: s?.refused });
  const rung = s?.tour?.visits?.at(-1)?.rungSeq ?? 0;
  note("student events since the tour's rung", (await record(page)).filter((e) => e.seq > rung && e.kind === "student-event").map(brief));
  return s;
}
async function clickCentre(page: Page, l: ReturnType<FrameLocator["locator"]>): Promise<void> {
  await l.click({ trial: true, timeout: 30_000 });
  const b = (await l.boundingBox())!;
  await clickAsStudent(page, b.x + b.width / 2, b.y + b.height / 2);
}

test.use({ viewport: { width: 1440, height: 900 } });

test("p032-1 new user: tour, run, save, triad, then wait without choosing", async ({ page }) => {
  test.setTimeout(480_000);
  watch(page, "t1");
  await throttle(page);
  if (REFUSE_HASH) {
    await page.route("**/api/users/**", (route) => {
      const r = route.request();
      if (r.method() === "PUT" && r.url().includes("/content/") && r.url().includes("%23")) {
        note("refused as the old store did", r.url().split("/content/")[1]);
        return route.fulfill({ status: 400, contentType: "application/json", body: JSON.stringify({ error: "bad-item", message: "not an item name" }) });
      }
      return route.fallback();
    });
  }
  await page.goto(URL0, { waitUntil: "commit" });
  const sim = await ready(page);
  note("user", await hz(page, "window.__hazbot.users.status()"));
  note("flow at load", await hz(page, "window.__hazbot.intro?.flow?.status?.() ?? null"));
  await dismissOpening(page);
  await watchTour(page, 50_000);
  const runs0 = (await record(page)).filter((e) => e.kind === "student-event" && e.name === "SimulationEnded").length;
  await clickCentre(page, sim.locator('[data-testid="start-stop-button"]'));
  await expect.poll(async () => (await record(page)).filter((e) => e.kind === "student-event" && e.name === "SimulationEnded").length, { timeout: 90_000, intervals: [2000] }).toBe(runs0 + 1);
  note("run ended", true);
  const save = page.getByTestId("saved-runs-save-run");
  await expect(save).toBeVisible({ timeout: 30_000 });
  await page.waitForTimeout(1500);
  const before = (await record(page)).at(-1)?.seq ?? 0;
  await save.click();
  note("save clicked; seq", before);
  await expect.poll(async () => (await record(page)).some((e) => e.kind === "action-dispatched" && e.action.type === "showSigns"), { timeout: 90_000, intervals: [1000] }).toBe(true);
  const shown = (await record(page)).filter((e) => e.kind === "action-dispatched" && e.action.type === "showSigns").at(-1);
  note("showSigns", { seq: shown.seq, signs: shown.action.signs.map((s: any) => s.idea) });
  note("sync at triad", await hz(page, "document.querySelector('.hz-users')?.dataset.sync ?? null"));
  // The wait without choosing: sample every second for 75 s.
  let seen = shown.seq;
  let lastOff = "";
  mkdirSync(SHOTS, { recursive: true });
  for (let i = 0; i < 75; i++) {
    if ([0, 5, 15, 30, 60].includes(i)) await page.screenshot({ path: `${SHOTS}/t1${REFUSE_HASH ? "-refused" : ""}-${i}s.png` });
    const s = await hz<any>(page, "({ off: window.__hazbot.family?.offstage?.() ?? null, hit: (window.__hazbot.family?.hitAreas?.() ?? []).length, sync: document.querySelector('.hz-users')?.dataset.sync ?? null, intro: window.__hazbot.intro?.showing?.() ?? null, flow: window.__hazbot.intro?.flow?.status?.() ?? null, tour: window.__hazbot.tour?.status?.().state ?? null, msg: document.querySelector('.hz-users')?.textContent?.slice(0, 200) ?? null })");
    const rec = await record(page);
    const fresh = rec.filter((e) => e.seq > seen);
    if (fresh.length) { note(`t=${i}s new entries`, fresh.map(brief)); seen = rec.at(-1).seq; }
    const key = JSON.stringify([s.off, s.hit, s.sync, s.intro?.shownSeq ?? null, s.flow?.need ?? null, s.tour, s.msg]);
    if (key !== lastOff) { note(`t=${i}s state`, s); lastOff = key; }
    await page.waitForTimeout(1000);
  }
  note("users status at end", await hz(page, "window.__hazbot.users.status()"));
});

test("p032-2 returning user: tour on the first load and again after a reload", async ({ page }) => {
  test.setTimeout(300_000);
  watch(page, "t2");
  await throttle(page);
  await page.goto(URL0, { waitUntil: "commit" });
  await ready(page);
  note("user", await hz(page, "window.__hazbot.users.status()"));
  await dismissOpening(page);
  await watchTour(page, 50_000);
  await page.waitForTimeout(3000);
  note("sync before reload", await hz(page, "document.querySelector('.hz-users')?.dataset.sync ?? null"));
  await page.reload({ waitUntil: "commit" });
  await ready(page);
  note("user after reload", await hz(page, "window.__hazbot.users.status()"));
  note("rungs after reload", (await record(page)).filter((e) => e.kind === "rung" || e.kind === "session").map(brief));
  await dismissOpening(page);
  await watchTour(page, 50_000);
});

test("p032-3 new user: the triad up, then the page reloaded: is the triad brought back?", async ({ page }) => {
  test.setTimeout(300_000);
  watch(page, "t3");
  await page.goto(URL0, { waitUntil: "commit" });
  const sim = await ready(page);
  await dismissOpening(page);
  // The Start press stops the tour (features/tour.ts: the student's first act); this test is about the triad.
  await clickCentre(page, sim.locator('[data-testid="start-stop-button"]'));
  await expect.poll(async () => (await record(page)).some((e) => e.kind === "student-event" && e.name === "SimulationEnded"), { timeout: 120_000, intervals: [2000] }).toBe(true);
  const save = page.getByTestId("saved-runs-save-run");
  await expect(save).toBeVisible({ timeout: 30_000 });
  await page.waitForTimeout(1500);
  await save.click();
  await expect.poll(async () => (await record(page)).some((e) => e.kind === "action-dispatched" && e.action.type === "showSigns"), { timeout: 90_000, intervals: [1000] }).toBe(true);
  note("t3 triad up; showing", await hz(page, "window.__hazbot.intro?.showing?.() ?? null"));
  await expect.poll(() => hz(page, "document.querySelector('.hz-users')?.dataset.sync ?? null"), { timeout: 30_000 }).toBe("saved");
  await page.reload({ waitUntil: "commit" });
  await ready(page);
  await page.waitForTimeout(45_000);
  const rec = await record(page);
  const lastSession = rec.filter((e) => e.kind === "session").at(-1).seq;
  note("t3 after reload", {
    showing: await hz(page, "window.__hazbot.intro?.showing?.() ?? null"),
    offstage: await hz(page, "window.__hazbot.family?.offstage?.() ?? null"),
    sinceLoad: rec.filter((e) => e.seq >= lastSession).map(brief),
  });
  mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: `${SHOTS}/t3-after-reload.png` });
});
