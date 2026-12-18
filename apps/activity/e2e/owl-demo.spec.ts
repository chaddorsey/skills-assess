// The owl (docs/completion/034-OWL.md): the family member that asks, on the real page (wildfire, 1280 x 800).
//  1. `/?owl=1&script=owl-demo`: the script dispatches one `owlAsk` through the single gate as source `script`; the
//     owl flies down and perches; the question card hangs under it, whole and on screen. The student types a response
//     and presses Send: the record holds ONE `owl-response` naming the ask's seq, the card closes, the owl flies off,
//     and the script (which waited on the page predicate `owl.answered`) goes on.
//  2. `/?owl=1`, a question asked through the debug handle, then a reload: the owl and the card come back with the
//     same question and nothing new is written; the response then names the original ask.
//  3. Without `owl=1` nothing of the owl exists, and an `owlAsk` is refused: "this page has no owl".
// Pictures for the owner are written to docs/completion/034-OWL-shots/. One page load per test (two in the reload
// test); waits on conditions, polled at 500 ms.
import type { Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const QUESTION = "What did you notice about how the fire spread?";
const SHOTS = "../../docs/completion/034-OWL-shots";
const POLL = { intervals: [500], timeout: 120_000 };
const record = (page: Page): Promise<any[]> => page.evaluate(() => (window as any).__hazbot.record());
const status = (page: Page): Promise<any> => page.evaluate(() => (window as any).__hazbot.owl?.status() ?? null);

async function load(page: Page, url: string): Promise<void> {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(url, { waitUntil: "commit" });
  await page.waitForFunction(() => typeof (window as any).__hazbot?.script === "function", undefined, { timeout: 300_000, polling: 500 });
  await expect(page.frameLocator(SIM).locator('[data-testid="start-button"]')).toBeVisible({ timeout: 600_000 });
}
const owlReady = (page: Page) => page.waitForFunction(() => typeof (window as any).__hazbot?.owl?.status === "function", undefined, { timeout: 300_000, polling: 500 });

test("owl-demo: the owl flies down, holds the question, records the response and flies off", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await load(page, "/?owl=1&script=owl-demo");
  await owlReady(page);
  expect(await page.evaluate(() => (window as any).__hazbot.script())).toEqual({ name: "owl-demo", running: true, errors: [] });

  // On its way down, then perched with the card out.
  await expect.poll(async () => (await status(page)).phase, POLL).not.toBe("away");
  await expect.poll(async () => (await status(page)).question, POLL).toBe(QUESTION);
  const card = page.getByTestId("owl-card");
  await expect(card).toBeVisible();
  await expect(page.getByTestId("owl-question")).toHaveText(QUESTION);
  await expect(page.getByTestId("owl-send")).toBeDisabled();
  await page.waitForTimeout(1200); // the unroll and the head tilt
  await page.screenshot({ path: `${SHOTS}/02-perched-with-question.png` });

  const perched = await status(page);
  expect(perched.phase).toBe("perched");
  // The card hangs centred under the talons, whole and on screen.
  expect(perched.card.y).toBeGreaterThan(perched.perch.y);
  expect(Math.abs(perched.card.x + perched.card.width / 2 - perched.perch.x)).toBeLessThan(3);
  expect(perched.card.x).toBeGreaterThanOrEqual(0);
  expect(perched.card.x + perched.card.width).toBeLessThanOrEqual(1280);
  expect(perched.card.y + perched.card.height).toBeLessThanOrEqual(800);

  let entries = await record(page);
  const asked = entries.filter((e) => e.kind === "action-dispatched" && e.action.type === "owlAsk");
  expect(asked.map((e) => [e.source, e.action])).toEqual([["script", { type: "owlAsk", presenter: "sibling", text: QUESTION }]]);
  expect(perched.askedSeq).toBe(asked[0].seq);
  expect(entries.filter((e) => e.kind === "action-rejected")).toEqual([]);
  expect(entries.filter((e) => e.kind === "owl-response")).toEqual([]);

  // The student answers.
  await page.getByTestId("owl-response").fill("  It moved fastest uphill, where the brush was dry.  ");
  await expect(page.getByTestId("owl-send")).toBeEnabled();
  await page.screenshot({ path: `${SHOTS}/03-response-typed.png` });
  await page.getByTestId("owl-send").click();
  await expect(card).toHaveCount(0);

  entries = await record(page);
  const responses = entries.filter((e) => e.kind === "owl-response");
  expect(responses).toHaveLength(1);
  expect(responses[0]).toMatchObject({ actor: "student", askedSeq: asked[0].seq, question: QUESTION, text: "It moved fastest uphill, where the brush was dry." });

  // The owl flies off by itself; the script, which waited for owl.answered, goes on to Hazbot's emote.
  await expect.poll(async () => (await status(page)).phase, POLL).toBe("leaving");
  await page.waitForTimeout(900);
  await page.screenshot({ path: `${SHOTS}/04-flying-off.png` });
  await expect.poll(async () => (await status(page)).phase, POLL).toBe("away");
  await expect.poll(async () => (await record(page)).some((e) => e.kind === "action-dispatched" && e.action.type === "emote"), POLL).toBe(true);
  expect((await status(page)).responses).toBe(1);
  expect(errors).toEqual([]);
});

test("a question still open comes back after a reload, and its response names the original ask", async ({ page }) => {
  await load(page, "/?owl=1");
  await owlReady(page);
  // Asked through the debug handle (the page's gate, source script); a picture of the owl in the air on its way down.
  await page.evaluate(() => void ((window as any).__owlAsked = (window as any).__hazbot.owl.ask("Which zone would you test next, and why?")));
  await expect.poll(async () => (await status(page)).phase, { intervals: [100], timeout: 60_000 }).toBe("arriving");
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${SHOTS}/01-flying-in.png` });
  expect(await page.evaluate(() => (window as any).__owlAsked)).toMatchObject({ ok: true });
  await expect.poll(async () => (await status(page)).question, POLL).toBe("Which zone would you test next, and why?");
  const before = await record(page);
  const asked = before.filter((e) => e.kind === "action-dispatched" && e.action.type === "owlAsk");
  expect(asked).toHaveLength(1);

  await page.reload({ waitUntil: "commit" });
  await owlReady(page);
  await expect.poll(async () => (await status(page)).question, POLL).toBe("Which zone would you test next, and why?");
  const back = await status(page);
  expect(back).toMatchObject({ phase: "perched", askedSeq: asked[0].seq });
  // Nothing new was asked or answered by the reload.
  const after = await record(page);
  expect(after.filter((e) => e.kind === "action-dispatched" && e.action.type === "owlAsk")).toHaveLength(1);
  expect(after.filter((e) => e.kind === "owl-response")).toEqual([]);

  await page.getByTestId("owl-response").fill("Zone 2, because it has the steepest slope.");
  await page.getByTestId("owl-response").press("Control+Enter");
  await expect(page.getByTestId("owl-card")).toHaveCount(0);
  const responses = (await record(page)).filter((e) => e.kind === "owl-response");
  expect(responses).toHaveLength(1);
  expect(responses[0]).toMatchObject({ askedSeq: asked[0].seq, text: "Zone 2, because it has the steepest slope." });
});

test("without owl=1 nothing of the owl exists, and an owlAsk is refused", async ({ page }) => {
  await load(page, "/");
  expect(await page.evaluate(() => (window as any).__hazbot.owl === undefined)).toBe(true);
  expect(await page.locator("#hazbot-owl-style").count()).toBe(0);
  const out = await page.evaluate(() => (window as any).__hazbot.dispatch({ source: "script", action: { type: "owlAsk", presenter: "sibling", text: "Why?" } }));
  expect(out.accepted).toMatchObject({ ok: false, code: "refused", reason: "this page has no owl" });
});
