// Plan 025, unit SB-E (docs/plans/2026-12-10-025-feat-storyboard-plan.md; docs/completion/025-SBE.md): the storyboard
// end to end in a browser, on flood A2P1 with the defaults profile and storyboard=1, at 1440x900. The spec plays the
// student (the simulation's buttons, the notebook's buttons, the pointer and the keyboard); it reads the stored
// storyboard through __hazbot.storyboard.doc() and never calls a handle to make anything happen.
//
//  1. Two runs (the second with heavy rain), each paused and saved; a claim citing both.
//  2. "Add to storyboard" on the claim card and on both run cards: three drawer tiles.
//  3. The storyboard opens; the claim and run 2 tiles are dragged onto the paper (copies; the tiles stay).
//  4. The T tool: a statement typed between the cards, in the hand; a card moved by its grip; the rows reflow.
//  5. The claim expanded, run 1 checked: its run card follows the claim; unchecked: it goes.
//  6. Create Card on run 2's card: an artifact card (two views); one view / two views; flip; the moment slider marks
//     the graph.
//  7. The pencil: a rectangle and a callout with text, Undo once (the callout goes), Save. SB-D17: the drawing hides
//     when the slot shows another view and is back when the slot returns to its view.
//  8. Replay on run 2's card: the storyboard slides out; paused; "Create a card from this moment": a moment card
//     (its picture and the graph, at that hour) after the run card, and the storyboard is back.
//  9. A second page with the plus icon; both pages titled; the drawer is the same; after a reload everything is there.
// 10. Plan 025, round 5, SB-record (unit SB-R; a named edit, an addition; docs/completion/025-SBR.md): the record holds
//     the session's `storyboard` entries, a `create` first and each kind of edit made above, and they fold back to
//     the document shown after the reload.
//
// Plan 025 round 5, unit SB-G (named edits, each marked "SB-G"; docs/completion/025-SBG.md): the URL no longer names
// storyboard=1 (it is in flood's profile); step 3 checks a run tile shows the graph beside the map; step 6 the hour
// ticks and "Hours"; step 8 that the slider keeps a moment card on its (only) captured picture; step 9 reorders the
// tabs with Alt+Arrow and back.
//
// Pictures to docs/completion/025-SBE-shots/.
import { mkdirSync } from "node:fs";
import type { Frame, FrameLocator, Locator, Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const LOAD_MS = 900_000;
// SB-G (named edit; was "...&defaults=on&storyboard=1"): storyboard=1 comes from flood's profile.
const URL_A2P1 = "/?sim=flooding-model&page=a2p1&defaults=on";
const SHOTS = new URL("../../../docs/completion/025-SBE-shots/", import.meta.url);

const shot = async (page: Page, name: string): Promise<void> => {
  mkdirSync(SHOTS, { recursive: true });
  await page.waitForTimeout(400);
  await page.screenshot({ path: new URL(`${name}.png`, SHOTS).pathname });
};
const doc = (page: Page): Promise<any> => page.evaluate(() => (window as any).__hazbot.storyboard.doc());
const kinds = async (page: Page): Promise<string[]> => {
  const d = await doc(page);
  return (d.pages.find((p: any) => p.id === d.active).blocks as any[]).map((b) => b.kind);
};
const record = (page: Page): Promise<any[]> => page.evaluate(() => (window as any).__hazbot.record());

async function liveFrame(page: Page): Promise<Frame> {
  const f = await (await page.locator(SIM).elementHandle())!.contentFrame();
  if (!f) throw new Error("live flood frame not found");
  return f;
}
async function boot(page: Page): Promise<FrameLocator> {
  await page.goto(URL_A2P1, { waitUntil: "commit" });
  const sim = page.frameLocator(SIM);
  await expect(sim.locator('[data-testid="start-stop-button"]')).toBeVisible({ timeout: LOAD_MS });
  await expect.poll(async () => (await liveFrame(page)).evaluate(() => !!(window as any).sim?.dataReady), { timeout: LOAD_MS, intervals: [1000] }).toBe(true);
  await page.waitForFunction(() => !!(window as any).__hazbot?.storyboard && (window as any).__hazbot.bridge.ready(), undefined, { timeout: LOAD_MS });
  const startEx = page.getByRole("button", { name: /Start Exploring/i });
  if (await startEx.isVisible().catch(() => false)) await startEx.click();
  await page.waitForTimeout(800);
  return sim;
}
async function runAndSave(page: Page, sim: FrameLocator, ticks: number, heavy: boolean): Promise<void> {
  const before = (await record(page)).filter((e) => e.kind === "saved").length;
  const btn = sim.locator('[data-testid="start-stop-button"]');
  if (heavy) {
    await sim.locator('[data-testid="restart-button"]').click();
    await page.waitForTimeout(1500);
    const root = sim.locator('[data-testid="rain-intensity"]');
    const mark = (await root.locator(".MuiSlider-markLabel", { hasText: "Heavy" }).first().boundingBox())!;
    const rail = (await root.locator(".MuiSlider-rail").boundingBox())!;
    await page.mouse.click(mark.x + mark.width / 2, rail.y + rail.height / 2);
    await page.waitForTimeout(500);
  }
  await btn.click();
  await expect.poll(async () => (await liveFrame(page)).evaluate(() => (window as any).hazbotRun?.current()?.ticks ?? 0), { timeout: 600_000, intervals: [500] }).toBeGreaterThanOrEqual(ticks);
  await btn.click();
  const save = page.locator('[data-testid="saved-runs-save-run"]').first();
  await expect(save).toBeVisible({ timeout: 60_000 });
  await save.click();
  await expect.poll(async () => (await record(page)).filter((e) => e.kind === "saved").length, { timeout: 60_000 }).toBe(before + 1);
  await page.keyboard.press("Escape");
}
async function drag(page: Page, from: Locator, x: number, y: number): Promise<void> {
  const b = (await from.boundingBox())!;
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.down();
  for (let i = 1; i <= 8; i++) await page.mouse.move(b.x + b.width / 2 + ((x - b.x - b.width / 2) * i) / 8, b.y + b.height / 2 + ((y - b.y - b.height / 2) * i) / 8);
  await page.waitForTimeout(150);
  await page.mouse.up();
  await page.waitForTimeout(300);
}
async function dragIn(page: Page, box: { x: number; y: number; width: number; height: number }, a: [number, number], b: [number, number]): Promise<void> {
  await page.mouse.move(box.x + box.width * a[0], box.y + box.height * a[1]);
  await page.mouse.down();
  for (let i = 1; i <= 6; i++) await page.mouse.move(box.x + box.width * (a[0] + ((b[0] - a[0]) * i) / 6), box.y + box.height * (a[1] + ((b[1] - a[1]) * i) / 6));
  await page.mouse.up();
  await page.waitForTimeout(200);
}

test.use({ viewport: { width: 1440, height: 900 } });

test("the storyboard: add, arrange, type, claim runs, artifact cards, drawings per view, a moment from the replay, pages", async ({ page }) => {
  test.setTimeout(LOAD_MS + 1_800_000);
  const sim = await boot(page);

  // 1. Two runs and a claim citing both.
  await runAndSave(page, sim, 150, false);
  await runAndSave(page, sim, 300, true);
  const items = (await record(page)).filter((e) => e.kind === "saved").map((e) => e.item as string);
  expect(items).toHaveLength(2);
  await page.getByTestId("notebook-tab-claims").click();
  await page.getByTestId("flood-words-text").fill("Heavier rain makes a bigger flood, and it peaks later.");
  await page.getByTestId("flood-words-save").click();
  const claimCard = page.locator('[data-testid="claim-card"][data-claim="claim-1"]');
  await expect(claimCard).toBeVisible();
  await claimCard.getByTestId("claim-1-attach-open").click();
  for (const it of items) {
    await claimCard.locator(`[data-testid="claim-1-picker-check"][data-item="${it}"]`).check();
    await claimCard.locator(`[data-testid="claim-1-picker-stance"][data-item="${it}"]`).selectOption("supports");
  }
  await claimCard.getByTestId("claim-1-picker-attach").click();

  // 2. Add to storyboard: the claim, then both runs.
  await claimCard.locator('[data-testid="story-add"][data-story-kind="claim"]').click();
  await page.getByTestId("notebook-tab-runs").click();
  const runAdds = page.locator('[data-testid="story-add"][data-story-kind="run"]');
  await expect(runAdds).toHaveCount(2);
  await shot(page, "1-add-buttons");
  await runAdds.nth(0).click();
  await runAdds.nth(1).click();
  expect((await doc(page)).drawer).toHaveLength(3);

  // 3. Open; drag the claim and run 2 onto the paper.
  await page.getByTestId("storyboard-toggle").click();
  await expect(page.getByTestId("storyboard-panel")).toBeVisible();
  // The panel slides in (about 0.4 s); a drag started during the slide lands on a moving paper.
  await page.waitForTimeout(1200);
  const tiles = page.getByTestId("storyboard-drawer-tile");
  await expect(tiles).toHaveCount(3);
  await drag(page, tiles.nth(0), 400, 200);
  await expect.poll(() => kinds(page)).toEqual(["claim"]);
  await drag(page, tiles.nth(1), 1200, 200);
  await expect(tiles).toHaveCount(3);
  await expect.poll(() => kinds(page)).toEqual(["claim", "run"]);
  // SB-G (added, SB-tile): a run's tile shows its graph beside its map picture.
  await expect(page.locator('[data-testid="sbc-tile"][data-tile="run"]').first()).toHaveAttribute("data-split", "two");
  await expect(page.locator('[data-testid="sbc-tile"][data-tile="run"]').first().locator(".sbc-tile-split > .sbc-view")).toHaveCount(2);

  // 4. Type a statement between them; move run 2 to the front by its grip.
  await page.getByTestId("storyboard-tools").locator("button").nth(1).click();
  await page.mouse.click(700, 650);
  await page.keyboard.type("Heavier rain gave a bigger flood. Here is how I know.");
  await page.getByTestId("storyboard-tools").locator("button").nth(0).click();
  await expect.poll(() => kinds(page)).toEqual(["claim", "text", "run"]);
  const font = await page.getByTestId("storyboard-text-edit").first().evaluate((e) => getComputedStyle(e).fontSize);
  expect(parseFloat(font)).toBeGreaterThanOrEqual(24);
  const runCard = page.locator('[data-testid="storyboard-card"][data-kind="run"]').first();
  await runCard.hover();
  await drag(page, runCard.locator(".sb-grip").first(), 180, 160);
  await expect.poll(() => kinds(page)).toEqual(["run", "claim", "text"]);

  // 5. Expand the claim; check run 1 (a run card follows the claim); uncheck (it goes).
  const claim = page.getByTestId("sbc-claim").first();
  await claim.locator('[data-action="expand"]').click();
  const run1 = claim.locator(`input[type="checkbox"][data-item="${items[0]}"]`);
  await run1.check();
  await expect.poll(() => kinds(page)).toEqual(["run", "claim", "run", "text"]);
  await shot(page, "2-claim-runs");
  await run1.uncheck();
  await expect.poll(() => kinds(page)).toEqual(["run", "claim", "text"]);

  // 6. Create Card on run 2's card; one view / two views; flip; the moment slider.
  await page.getByTestId("sbc-run").first().locator('[data-action="create-card"]').click();
  await expect.poll(() => kinds(page)).toEqual(["run", "artifact", "claim", "text"]);
  const art = page.getByTestId("sbc-artifact").first();
  const artBlock = async (): Promise<any> => (await doc(page)).pages[0].blocks.find((b: any) => b.kind === "artifact");
  expect((await artBlock()).views).toHaveLength(2);
  await art.locator('[data-action="one-view"]').click();
  await expect.poll(async () => (await artBlock()).views.length).toBe(1);
  await art.locator('[data-action="two-views"]').click();
  await expect.poll(async () => (await artBlock()).views.length).toBe(2);
  const range = art.locator('[data-action="moment"]');
  await range.fill("60");
  await range.dispatchEvent("change");
  await expect.poll(async () => (await artBlock()).moment).toBe(60);
  await expect.poll(() => art.getByTestId("story-graph-moment").count()).toBeGreaterThan(0);
  // SB-G (added, SB-axis): hour ticks along the bottom from 0, and the axis word.
  await expect(art.getByTestId("story-graph-hour-tick").first()).toHaveText("0");
  await expect(art.getByTestId("story-graph-axis-word").first()).toHaveText("Hours");
  await art.locator('[data-action="flip"]').first().click();
  await expect.poll(async () => (await artBlock()).flipped).toBe(true);
  await shot(page, "3-flipped");
  await art.locator(".sbc-back [data-action='flip']").click();
  await expect.poll(async () => (await artBlock()).flipped).toBe(false);

  // 7. Draw on slot 1 (the picture): a rectangle and a callout; Undo once; Save. Then SB-D17.
  const viewOf1 = (await artBlock()).views[1] as string;
  await art.locator('[data-action="draw"]').nth(1).click();
  const host = art.locator(".sbc-slot-view").nth(1);
  const box = (await host.boundingBox())!;
  const tool = (k: string) => page.locator(`[data-key="${k}"]`).first().click();
  await tool("tool-rect");
  await dragIn(page, box, [0.2, 0.3], [0.5, 0.6]);
  await tool("tool-callout");
  await page.mouse.click(box.x + box.width * 0.4, box.y + box.height * 0.45);
  await page.mouse.click(box.x + box.width * 0.55, box.y + box.height * 0.12);
  await page.keyboard.type("The river spills here");
  await page.keyboard.press("Enter");
  await tool("tool-arrow");
  await dragIn(page, box, [0.8, 0.2], [0.55, 0.45]);
  await tool("undo");
  await shot(page, "4-drawing");
  await tool("save");
  await expect.poll(async () => ((await artBlock()).drawings?.[viewOf1] ?? []).map((s: any) => s.tool)).toEqual(["rect", "callout"]);
  const shapesShown = () => host.locator("svg[data-sb-annotations] > *").count();
  expect(await shapesShown()).toBeGreaterThan(0);
  const pick = art.locator('[data-action="view"]').nth(1);
  await pick.selectOption(viewOf1 === "graph:area" ? "picture:end" : "graph:area");
  await expect.poll(shapesShown).toBe(0);
  await pick.selectOption(viewOf1);
  await expect.poll(shapesShown).toBeGreaterThan(0);

  // 8. Replay from run 2's card; pause; Create a card from this moment.
  await page.getByTestId("sbc-run").first().locator('[data-action="replay"]').click();
  await expect(page.getByTestId("replay-viewer")).toBeVisible({ timeout: 120_000 });
  await expect(page.getByTestId("storyboard-panel")).toBeHidden();
  const momentButton = page.getByTestId("replay-create-from-moment");
  await expect(momentButton).toBeVisible({ timeout: 240_000 });
  await page.getByTestId("replay-play").click();
  await page.waitForTimeout(4000);
  await page.getByTestId("replay-play").click();
  await expect(momentButton).toBeVisible({ timeout: 120_000 });
  await shot(page, "5-replay-paused");
  await momentButton.click();
  await expect(page.getByTestId("replay-viewer")).toBeHidden({ timeout: 30_000 });
  await expect(page.getByTestId("storyboard-panel")).toBeVisible();
  await expect.poll(() => kinds(page)).toEqual(["run", "artifact", "artifact", "claim", "text"]);
  const moment = (await doc(page)).pages[0].blocks[1];
  expect(moment.views[0]).toMatch(/^picture:moment:\d+$/);
  expect(moment.moment).toBe(Number(moment.views[0].split(":")[2]));
  await expect(page.getByTestId("sbc-artifact").first().locator(".sbc-slot-view img")).toBeVisible();
  await shot(page, "6-moment-card");
  // SB-G (added, SB-moment-pic): the slider moved to the start keeps the slot on the run's only captured picture.
  const momentRange = page.getByTestId("sbc-artifact").first().locator('[data-action="moment"]');
  await momentRange.fill("0");
  await momentRange.dispatchEvent("change");
  await expect.poll(async () => (await doc(page)).pages[0].blocks[1].moment).toBe(0);
  expect((await doc(page)).pages[0].blocks[1].views[0]).toBe(moment.views[0]);

  // 9. A second page; titles; the drawer stays; reload.
  await page.getByTestId("storyboard-tab-title").fill("How rain changes a flood");
  await page.keyboard.press("Enter");
  await page.getByTestId("storyboard-add-page").click();
  await page.getByTestId("storyboard-tab-title").fill("What the gauges show");
  await page.keyboard.press("Enter");
  await expect(tiles).toHaveCount(3);
  // SB-G (added, SB-reorder): Alt+ArrowLeft on the focused second tab moves it first; Alt+ArrowRight moves it back.
  const pageTitles = async (): Promise<string[]> => (await doc(page)).pages.map((p: any) => p.title);
  await page.getByTestId("storyboard-tab-title").focus();
  await page.keyboard.press("Alt+ArrowLeft");
  await expect.poll(pageTitles).toEqual(["What the gauges show", "How rain changes a flood"]);
  await page.getByTestId("storyboard-tab-title").focus();
  await page.keyboard.press("Alt+ArrowRight");
  await expect.poll(pageTitles).toEqual(["How rain changes a flood", "What the gauges show"]);
  await page.reload({ waitUntil: "commit" });
  await page.waitForFunction(() => !!(window as any).__hazbot?.storyboard, undefined, { timeout: LOAD_MS });
  const after = await doc(page);
  expect(after.pages.map((p: any) => p.title)).toEqual(["How rain changes a flood", "What the gauges show"]);
  expect(after.pages[0].blocks.map((b: any) => b.kind)).toEqual(["run", "artifact", "artifact", "claim", "text"]);
  expect(after.drawer).toHaveLength(3);

  // 10. Plan 025, round 5, SB-record (unit SB-R; a named edit, an addition): the record holds the session's storyboard
  //     entries, and they rebuild the document.
  const story = (await record(page)).filter((e) => e.kind === "storyboard");
  const ops = story.map((e) => e.op as string);
  expect(ops[0]).toBe("create");
  expect(ops.filter((o) => o === "create")).toHaveLength(1);
  for (const op of ["drawer-add", "block-insert", "block-move", "block-remove", "text", "claim", "artifact", "drawing", "page-add", "page-rename", "page-select"]) {
    expect(ops, op).toContain(op);
  }
  expect(ops).not.toContain("replace");
  expect(story.filter((e) => e.op === "drawer-add")).toHaveLength(3);
  expect(story.filter((e) => e.op === "text").at(-1).text).toContain("Heavier rain gave a bigger flood.");
  expect(story.filter((e) => e.op === "block-insert").map((e) => e.via)).toEqual(expect.arrayContaining(["drawer", "typing", "claim", "run-card", "moment"]));
  expect(story.find((e) => e.op === "drawing" && e.view === viewOf1).shapes.map((s: any) => s.tool)).toEqual(["rect", "callout"]);
  expect(story.filter((e) => e.op === "page-rename").map((e) => e.title)).toEqual(["How rain changes a flood", "What the gauges show"]);
  expect(await page.evaluate(() => (window as any).__hazbot.storyboardRecord.fold())).toEqual(after);
});
