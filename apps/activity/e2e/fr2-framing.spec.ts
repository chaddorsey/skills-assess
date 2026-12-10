// Plan 020, unit FR2 (docs/completion/020-FR2.md; plan 020, "Owner's decisions review, round 3 (2026-12-09, verbatim)";
// the F1 sheet docs/pedagogy/review/framing-flood-2026-12-09.md): the framing lines, on real pages, each behind its
// existing switch.
//
// (a) a2p1 with context=1: Activity 2's question card shows the owner's combined frame under the question (G-1 A).
// (b) a4p5 with tour=1: the page tour's Levees step shows the caption W-FR-a4p5-aff-1 beside the Levees button (G-2 B);
//     the tour plays to its end; the caption is gone after it; nothing was rejected; no record entry names a caption.
// (c) a3p4 with context=1&glosses=1: the question card carries the frame and the invitation line; after a present-map
//     run ends by itself, the invitation shows beside the Maps tab (G-3 A), overlapping no control; opening the Maps
//     tab (the student's next act) ends it; nothing of ours is written.
// (d) the open page with context=1: slide 2's first sentence is the owner's approved "To explore your question, ..."
//     form, then the two lines; the Lab tab line only with companion=.
//
// The spec plays the student only (tools/e2e/pointer.ts clickAsStudent for the simulation's controls). Pictures go to
// docs/completion/020-FR2-shots/.
import { mkdirSync } from "node:fs";
import type { Frame, Locator, Page } from "@playwright/test";
import { FLOOD_ANCHORS } from "@hazbot/contracts";
import { expect, test } from "../../../tools/e2e/fixtures";
import { clickAsStudent } from "../../../tools/e2e/pointer";

const SIM = '[data-testid="sim-frame"]';
const FRAME_PATH = "/sim/flooding-model/index.html";
const LOAD_MS = 600_000;
const RUN_MS = 300_000;
const SHOTS = new URL("../../../docs/completion/020-FR2-shots/", import.meta.url);

const record = (page: Page): Promise<any[]> => page.evaluate(() => (window as any).__hazbot.record());
const note = (type: string, value: unknown) => test.info().annotations.push({ type, description: JSON.stringify(value) });
const countEv = async (page: Page, name: string): Promise<number> => (await record(page)).filter((e) => e.kind === "student-event" && e.name === name).length;
const shot = async (page: Page, name: string): Promise<void> => {
  mkdirSync(SHOTS, { recursive: true });
  await page.waitForTimeout(150);
  await page.screenshot({ path: new URL(`${name}.png`, SHOTS).pathname });
};
const floodFrame = (page: Page): Frame => {
  const f = page.frames().find((x) => x.url().includes(FRAME_PATH));
  if (!f) throw new Error("flood frame not found");
  return f;
};
async function fresh(page: Page, url: string): Promise<void> {
  await page.goto("/?sim=flooding-model&page=a2p1", { waitUntil: "commit" });
  await page.evaluate(() => localStorage.clear());
  await page.goto(url, { waitUntil: "commit" });
  await page.waitForFunction(() => !!(window as any).__hazbot?.record, null, { timeout: LOAD_MS });
}
async function simReady(page: Page): Promise<void> {
  const sim = page.frameLocator(SIM);
  const start = sim.locator('[data-testid="start-stop-button"]');
  await expect(start).toBeVisible({ timeout: LOAD_MS });
  await expect.poll(() => floodFrame(page).evaluate(() => !!(window as any).sim?.dataReady), { timeout: LOAD_MS, intervals: [1000] }).toBe(true);
  await expect(start).toBeEnabled({ timeout: LOAD_MS });
  await page.waitForFunction(() => (window as any).__hazbot?.bridge?.ready(), undefined, { timeout: LOAD_MS, polling: 1000 });
}
async function clickCentre(page: Page, l: Locator): Promise<void> {
  await l.click({ trial: true, timeout: 30_000 });
  const b = (await l.boundingBox())!;
  await clickAsStudent(page, b.x + b.width / 2, b.y + b.height / 2);
}
const overlaps = (a: { x: number; y: number; width: number; height: number }, b: { x: number; y: number; width: number; height: number }): boolean =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

test.use({ viewport: { width: 1440, height: 900 } });

test("(a) a2p1, context=1: the question card shows the owner's frame under Activity 2's question", async ({ page }) => {
  test.setTimeout(LOAD_MS + 120_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await fresh(page, "/?sim=flooding-model&page=a2p1&context=1");
  await expect(page.getByTestId("context")).toBeVisible({ timeout: LOAD_MS });
  await page.getByTestId("context-dot").last().click();
  const card = page.getByTestId("context-question");
  await expect(card).toBeVisible();
  await expect(card.locator("p").first()).toHaveText("What causes floods to be different sizes?");
  const frame = card.getByTestId("context-frame");
  await expect(frame).toHaveText("Every storm is different. What changes how big the flood gets?");
  await expect(frame).toHaveAttribute("data-row", "W-FR-a2p1-frame");
  expect(await page.locator('[data-wording="draft"]').count()).toBe(0);
  await shot(page, "a-a2p1-question-card");
  await page.getByTestId("context-start").click();
  expect(errors).toEqual([]);
});

test("(b) a4p5, tour=1: the Levees step shows its captions (plan 024 AP4: two lines); the tour plays to its end; nothing rejected, nothing written for it", async ({ page }) => {
  test.setTimeout(LOAD_MS + 300_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await fresh(page, "/?sim=flooding-model&page=a4p5&tour=1");
  const caption = page.getByTestId("tour-caption");
  await expect(caption).toBeVisible({ timeout: LOAD_MS });
  // Plan 024, round 4, FR-a4p7 (unit AP4, named edit; was toHaveText of the a4p5 line alone): the box holds two lines,
  // a4p5's then a4p7's (the owner: "Put it on the Levees caption"); data-row is still the first row, data-rows both.
  await expect(caption.locator("p")).toHaveText(["To protect a place, press Levees, then click a river bank.", "To try another plan, press Restart and move your levees."]);
  await expect(caption).toHaveAttribute("data-rows", "W-FR-a4p5-aff-1 W-FR-a4p7-aff-1");
  await expect(caption).toHaveAttribute("data-row", "W-FR-a4p5-aff-1");
  await expect(caption).toHaveAttribute("data-anchor", "levees-button");
  expect(await caption.evaluate((e) => getComputedStyle(e).pointerEvents)).toBe("none");
  await shot(page, "b-a4p5-tour-caption");
  // Beside the Levees button, not over it.
  const box = (await caption.boundingBox())!;
  const levees = (await page.frameLocator(SIM).locator('[data-testid="levees-button"]').boundingBox())!;
  expect(overlaps(box, levees)).toBe(false);
  const tour = (): Promise<any> => page.evaluate(() => (window as any).__hazbot.tour.status());
  await expect.poll(async () => (await tour()).visits[0]?.end ?? null, { timeout: 120_000, intervals: [500] }).toBe("finished");
  await expect(caption).toHaveCount(0);
  const log = await page.evaluate(() => (window as any).__hazbot.tour.captions());
  note("caption log", log);
  expect(log.map((l: any) => ("shown" in l ? [l.row, l.shown] : [l.row, l.ended]))).toEqual([
    // Plan 024, round 4, FR-a4p7 (unit AP4, named edit; was the a4p5 row's two lines alone): both rows shown, both ended.
    ["W-FR-a4p5-aff-1", true],
    ["W-FR-a4p7-aff-1", true],
    ["W-FR-a4p5-aff-1", "the tour finished"],
    ["W-FR-a4p7-aff-1", "the tour finished"],
  ]);
  const rec = await record(page);
  expect(rec.filter((e) => e.kind === "action-rejected")).toEqual([]);
  expect(rec.some((e) => e.kind?.startsWith("action") && e.action?.type === "caption")).toBe(false);
  expect(JSON.stringify(rec)).not.toContain("W-FR-");
  note("tour", (await tour()).visits);
  expect(errors).toEqual([]);
});

test("(c) a3p4, context=1&glosses=1: the card carries the invitation; after a present-map run ends it shows beside the Maps tab, and goes at the next act", async ({ page }) => {
  test.setTimeout(LOAD_MS + RUN_MS + 300_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await fresh(page, "/?sim=flooding-model&page=a3p4&context=1&glosses=1");
  await expect(page.getByTestId("context")).toBeVisible({ timeout: LOAD_MS });
  await page.getByTestId("context-dot").last().click();
  await expect(page.getByTestId("context-frame")).toHaveText([
    "Silverton grew into Silver City. Does the same storm flood it the same way?",
    "To compare, open the Maps tab and press Past to run the same storm on Silverton.",
  ]);
  await shot(page, "c1-a3p4-question-card");
  await page.getByTestId("context-start").click();
  await expect(page.getByTestId("context")).toHaveCount(0);
  await simReady(page);
  expect(await floodFrame(page).evaluate(() => (window as any).stores.simulation.config.timePeriod)).toBe("present");
  const sim = page.frameLocator(SIM);
  const before = await countEv(page, "SimulationStarted");
  await clickCentre(page, sim.locator('[data-testid="start-stop-button"]'));
  await expect.poll(() => countEv(page, "SimulationStarted"), { timeout: 60_000 }).toBe(before + 1);
  const invite = page.locator('[data-testid="gloss"][data-gloss="invite-past"]');
  expect(await invite.count()).toBe(0);
  await expect.poll(() => countEv(page, "SimulationEnded"), { timeout: RUN_MS, intervals: [500] }).toBe(1);
  const ended = (await record(page)).filter((e) => e.kind === "student-event" && e.name === "SimulationEnded");
  expect(ended[0].data.reason).toBe("ByItself");
  await expect(invite).toBeVisible({ timeout: 30_000 });
  await expect(invite).toHaveText("To compare, open the Maps tab and press Past to run the same storm on Silverton.");
  await expect(invite).toHaveAttribute("data-anchor", "maps-tab");
  await shot(page, "c2-a3p4-invitation");
  // Overlapping no control: every anchor the bridge finds now.
  const anchors: [string, any][] = await page.evaluate((ids) => ids.map((id) => [id, (window as any).__hazbot.bridge.anchorRect(id)] as [string, any]), Object.keys(FLOOD_ANCHORS));
  const rect = (await page.evaluate(() => (window as any).__hazbot.glosses.showing()))?.rect;
  note("invitation rect", rect);
  const found = anchors.filter(([, a]) => a?.found && a.rect.width > 0);
  expect(found.map(([id]) => id)).toContain("maps-tab");
  for (const [id, a] of found) expect(overlaps(rect, a.rect), id).toBe(false);
  // The student's next act: opening the Maps tab, where the Past button is.
  const tabs = await floodFrame(page).evaluate(() => (window as any).stores.simulation.config.tabs as string[]);
  await clickCentre(page, sim.getByRole("tab").nth(tabs.indexOf("maps")));
  await expect(invite).toHaveCount(0);
  await shot(page, "c3-a3p4-after-maps-tab");
  const log = await page.evaluate(() => (window as any).__hazbot.glosses.log());
  note("gloss log", log);
  expect(log.filter((l: any) => l.glosses?.includes("invite-past")).map((l: any) => ("shown" in l ? l.shown : l.ended))).toEqual([true, "the student's SidePanelTabChanged"]);
  // Nothing of ours in the record but the context entries: no gloss or caption entry exists.
  expect(JSON.stringify(await record(page))).not.toContain("W-FR-");
  expect(errors).toEqual([]);
});

test("(d) the open page, context=1: slide 2's approved first sentence, then the two lines; the Lab tab line only with companion=", async ({ page }) => {
  test.setTimeout(2 * LOAD_MS);
  const slide2 = page.locator('[data-slide="open-2"]');
  const LAB = "To see what happens under the ground, try the Lab tab.";
  for (const [name, extra] of [["without-companion", ""], ["with-companion", "&companion=lab:a2p5,lab:a3p2"]] as const) {
    await fresh(page, `/?sim=flooding-model&page=open&open=1&context=1${extra}`);
    await expect(page.getByTestId("context")).toBeVisible({ timeout: LOAD_MS });
    await page.getByTestId("context-next").click();
    await expect(slide2).toBeVisible();
    const lines = await slide2.locator(".context-words p").allTextContents();
    note(`open-2 ${name}`, lines);
    expect(lines.slice(0, 5)).toEqual([
      "To explore your question, you can change the storm, how wet the ground is at the start, the map, and where levees go.",
      "This model shows where water goes.",
      "It does not show damage to homes, roads or people.",
      "To compare times, open the Maps tab and press Past, Present or Future.",
      "To keep track, save your ideas and your runs in your notebook.",
    ]);
    expect(lines.slice(5)).toEqual(extra === "" ? [] : [LAB]);
    await shot(page, `d-open-slide2-${name}`);
    await page.getByTestId("context-start").click();
  }
});
