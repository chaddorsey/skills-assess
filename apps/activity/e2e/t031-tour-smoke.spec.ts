// Plan 031, unit T (testing mode: ONE new smoke spec, at most two short runs; docs/completion/031-T.md): a page tour on
// flood a1p7, Evolution Readiness a1p3, the Lab a2p5 and wildfire a2p3, each with tour=1 alone. For each it saves
// pictures to docs/completion/031-T-shots/: a ringed stop (its ring, its gloss where the control has an approved one,
// Hazbot at the stop pointing), and the last stop (Play/Start, on the three families with a `playControl`), with the
// geometry beside them (Hazbot's foot, head and hands, the ring, the gloss, the caption) in a JSON file. It asserts only
// that the tour played and finished; what the pictures show is judged by eye (031-T.md). Bounded: 3 minutes a test.
// Plan 031 iteration 2 (I2-T1, I2-T2, I2-P1): one more flood a1p7 test with the defaults profile on (opening=0): Start is
// rung once, at the tour's end, with the caption in its new words; then Hazbot's Next page point (made through the debug
// handle, since the gauge needs three runs and six minutes; next-point.test.ts tests the gauge).
import { mkdirSync, writeFileSync } from "node:fs";
import type { Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

const SHOTS = new URL("../../../docs/completion/031-T-shots/", import.meta.url);
const TEST_MS = 180_000;

const record = (page: Page): Promise<any[]> => page.evaluate(() => (window as any).__hazbot.record());
const tourStatus = (page: Page): Promise<any> => page.evaluate(() => (window as any).__hazbot.tour.status());

// Where everything is now: Hazbot, the rings, the tour's gloss and caption boxes.
async function geometry(page: Page): Promise<unknown> {
  return page.evaluate(() => {
    const h = (window as any).__hazbot;
    const box = (el: Element) => {
      const r = el.getBoundingClientRect();
      return { x: Math.round(r.x), y: Math.round(r.y), width: Math.round(r.width), height: Math.round(r.height) };
    };
    return {
      hazbot: h.hazbot?.() ?? null,
      rings: [...document.querySelectorAll(".pulse-ring")].map(box),
      gloss: [...document.querySelectorAll('[data-testid="tour-gloss"]')].map((e) => ({ ...box(e), text: e.textContent })),
      caption: [...document.querySelectorAll('[data-testid="tour-caption"]')].map((e) => ({ ...box(e), text: e.textContent })),
      glossLog: h.tour?.glosses?.() ?? null,
      endOnPlay: h.tour?.endOnPlay?.() ?? null,
    };
  });
}

// Waits until the tour has dispatched `pointAt anchor:<anchor>` (after its pulse and moveTo), then a moment for Hazbot's
// point pose, and saves the picture and the geometry.
async function shootAt(page: Page, anchor: string, name: string, notes: Record<string, unknown>): Promise<void> {
  await expect
    .poll(async () => (await record(page)).some((e) => e.kind === "action-dispatched" && e.source === "script" && e.action.type === "pointAt" && e.action.target?.id === anchor), { timeout: 120_000, intervals: [200] })
    .toBe(true);
  await page.waitForTimeout(900);
  await page.screenshot({ path: new URL(`${name}.png`, SHOTS).pathname });
  notes[name] = await geometry(page);
}

async function tourOf(page: Page, url: string, stop: string, play: string | null, prefix: string): Promise<void> {
  mkdirSync(SHOTS, { recursive: true });
  const notes: Record<string, unknown> = { url };
  await page.goto(url, { waitUntil: "commit" });
  await page.waitForFunction(() => !!(window as any).__hazbot?.tour && !!(window as any).__hazbot?.record, undefined, { timeout: 120_000 });
  await expect.poll(async () => (await tourStatus(page)).visits[0]?.startSeq ?? null, { timeout: 120_000, intervals: [500] }).not.toBeNull();
  await shootAt(page, stop, `${prefix}-stop`, notes);
  if (play !== null) await shootAt(page, play, `${prefix}-play`, notes);
  await expect.poll(async () => (await tourStatus(page)).visits[0]?.end ?? null, { timeout: 60_000, intervals: [250] }).toBe("finished");
  await page.waitForTimeout(1500);
  await page.screenshot({ path: new URL(`${prefix}-home.png`, SHOTS).pathname });
  notes.home = await geometry(page);
  const rec = await record(page);
  notes.rejected = rec.filter((e) => e.kind === "action-rejected").map((e) => ({ type: e.action?.type, reason: e.reason }));
  notes.dispatched = rec.filter((e) => e.kind === "action-dispatched" && e.source === "script").map((e) => `${e.action.type} ${e.action.anchor ?? e.action.target?.id ?? JSON.stringify(e.action.target?.region ?? "")}`);
  writeFileSync(new URL(`${prefix}.json`, SHOTS).pathname, `${JSON.stringify(notes, null, 1)}\n`);
}

test.describe("1280 x 800", () => {
  test.use({ viewport: { width: 1280, height: 800 } });
  test("flood a1p7: the rain stop (ring, gloss, Hazbot pointing) and the closing Start stop", async ({ page, networkGuard }) => {
    test.setTimeout(TEST_MS);
    await tourOf(page, "/?sim=flooding-model&page=a1p7&tour=1", "rain-intensity", "start-stop-button", "flood-a1p7");
    expect(networkGuard.violations).toEqual([]);
  });
  test("wildfire a2p3: the Spark stop (ring, gloss, Hazbot pointing); no Play stop (wildfire has no playControl)", async ({ page, networkGuard }) => {
    test.setTimeout(TEST_MS);
    await tourOf(page, "/?sim=wildfire-model&page=a2p3&tour=1", "spark-button", null, "wildfire-a2p3");
    expect(networkGuard.violations).toEqual([]);
  });
});

test.describe("iteration 2, flood a1p7 with the defaults profile", () => {
  test.use({ viewport: { width: 1440, height: 900 } });
  test("Start rung once, at the end, with the new caption words; then the Next page point", async ({ page, networkGuard }) => {
    test.setTimeout(TEST_MS);
    mkdirSync(SHOTS, { recursive: true });
    const notes: Record<string, unknown> = {};
    await page.goto("/?sim=flooding-model&page=a1p7&defaults=on&opening=0", { waitUntil: "commit" });
    await page.waitForFunction(() => !!(window as any).__hazbot?.tour && !!(window as any).__hazbot?.record, undefined, { timeout: 120_000 });
    // The profile's context deck (context=1) opens in the modal even with opening=0 (run 3 found the tour waiting on it):
    // dismiss it as a student does; the tour waits for that, as the owner saw it.
    const explore = page.getByRole("button", { name: "Start Exploring" });
    await explore.waitFor({ state: "visible", timeout: 60_000 });
    await explore.click();
    await expect.poll(async () => (await tourStatus(page)).visits[0]?.startSeq ?? null, { timeout: 120_000, intervals: [500] }).not.toBeNull();
    await shootAt(page, "maps-tab", "i2-flood-a1p7-maps", notes);
    await shootAt(page, "start-stop-button", "i2-flood-a1p7-start", notes);
    await page.waitForTimeout(1200);
    await page.screenshot({ path: new URL("i2-flood-a1p7-start-caption.png", SHOTS).pathname });
    notes["i2-flood-a1p7-start-caption"] = await geometry(page);
    await expect.poll(async () => (await tourStatus(page)).visits[0]?.end ?? null, { timeout: 60_000, intervals: [250] }).toBe("finished");
    const v = (await tourStatus(page)).visits[0];
    const rec = await record(page);
    const startRings = rec.filter((e) => e.kind === "action-dispatched" && e.action.type === "pulse" && e.action.anchor === "start-stop-button" && e.seq > v.startSeq && e.seq <= v.endSeq + 2);
    notes.startRings = startRings.map((e) => ({ seq: e.seq, source: e.source }));
    notes.tourWindow = { startSeq: v.startSeq, endSeq: v.endSeq };
    notes.rulesDuringTour = rec.filter((e) => e.kind === "action-dispatched" && e.source === "rules" && e.seq > v.startSeq && e.seq <= v.endSeq).map((e) => `${e.seq} ${e.action.type} ${e.action.anchor ?? e.action.target?.id ?? ""}`);
    expect(startRings.map((e) => e.source)).toEqual(["script"]);
    await page.waitForTimeout(1500);
    const hasNext = await page.evaluate(() => !!(window as any).__hazbot.next);
    notes.nextMounted = hasNext;
    if (hasNext) {
      notes.nextStatus = await page.evaluate(() => (window as any).__hazbot.next.status());
      await page.evaluate(() => (window as any).__hazbot.next.point());
      await expect
        .poll(async () => (await record(page)).some((e) => e.kind === "action-dispatched" && e.action.type === "pulse" && e.action.anchor === "page:next"), { timeout: 30_000, intervals: [200] })
        .toBe(true);
      await page.waitForTimeout(1500);
      await page.screenshot({ path: new URL("i2-flood-a1p7-next.png", SHOTS).pathname });
      notes.next = await geometry(page);
    }
    notes.rejected = (await record(page)).filter((e) => e.kind === "action-rejected").map((e) => ({ type: e.action?.type, reason: e.reason }));
    writeFileSync(new URL("i2-flood-a1p7.json", SHOTS).pathname, `${JSON.stringify(notes, null, 1)}\n`);
    expect(hasNext).toBe(true);
    expect(networkGuard.violations).toEqual([]);
  });
});

// Plan 031 iteration 3 (I3-T1, I3-T2, I3-T4, I3-T6): flood a1p7 with the opening ON (defaults on): the clip with no
// scenario caption beside it; "Start Exploring"; the tour's end (Start rung and pointed at, no Maps ring); the rain at
// Heavy; Start pressed (the ring cleared, Hazbot home facing forward). Then Evolution Readiness's flower boxes ringed in
// turn at the first press of Seeds.
test.describe("iteration 3", () => {
  test.use({ viewport: { width: 1440, height: 900 } });
  test("flood a1p7, opening on: no caption over the clip; after the tour only Start rings; rain at Heavy; Start pressed: cleared", async ({ page, networkGuard }) => {
    test.setTimeout(TEST_MS);
    mkdirSync(SHOTS, { recursive: true });
    const notes: Record<string, unknown> = {};
    await page.goto("/?sim=flooding-model&page=a1p7&defaults=on", { waitUntil: "commit" });
    const video = page.getByTestId("opening-video");
    await video.waitFor({ state: "visible", timeout: 90_000 });
    await page.waitForTimeout(1500);
    await page.screenshot({ path: new URL("i3-flood-opening-clip.png", SHOTS).pathname });
    notes.captionInClip = await page.locator('[data-testid="opening-clip"] [data-testid="opening-caption"]').count();
    notes.captionVisibleDuringClip = await page.getByTestId("opening-caption").isVisible().catch(() => false);
    await page.getByRole("button", { name: "Start Exploring" }).click();
    await page.waitForFunction(() => !!(window as any).__hazbot?.tour, undefined, { timeout: 60_000 });
    await expect.poll(async () => (await tourStatus(page)).visits[0]?.end ?? null, { timeout: 150_000, intervals: [500] }).toBe("finished");
    await page.waitForTimeout(1500);
    await page.screenshot({ path: new URL("i3-flood-after-tour.png", SHOTS).pathname });
    notes.afterTour = await geometry(page);
    notes.lingering = (await tourStatus(page)).lingering;
    notes.marks = await page.evaluate(() => (window as any).__hazbot.marks?.log?.() ?? null);
    notes.ringsAfterTour = await page.evaluate(() => [...document.querySelectorAll(".pulse-ring, .mark-ring")].map((e) => (e as HTMLElement).dataset.anchor ?? (e as HTMLElement).dataset.mark));
    const sim = page.frameLocator('[data-testid="sim-frame"]');
    await sim.locator('[data-testid="start-stop-button"]').click();
    await expect
      .poll(async () => (await record(page)).find((e) => e.kind === "student-event" && e.name === "SimulationStarted")?.data?.rainIntensity ?? null, { timeout: 30_000, intervals: [250] })
      .not.toBeNull();
    notes.rainAtStart = (await record(page)).find((e) => e.kind === "student-event" && e.name === "SimulationStarted")?.data?.rainIntensity;
    await page.waitForTimeout(3000);
    await page.screenshot({ path: new URL("i3-flood-after-start.png", SHOTS).pathname });
    notes.afterStart = await geometry(page);
    notes.ringsAfterStart = await page.evaluate(() => [...document.querySelectorAll(".pulse-ring, .mark-ring")].map((e) => (e as HTMLElement).dataset.anchor ?? (e as HTMLElement).dataset.mark));
    notes.rejected = (await record(page)).filter((e) => e.kind === "action-rejected").map((e) => ({ type: e.action?.type, reason: e.reason }));
    writeFileSync(new URL("i3-flood-a1p7.json", SHOTS).pathname, `${JSON.stringify(notes, null, 1)}\n`);
    expect(notes.captionInClip).toBe(0);
    expect(notes.rainAtStart).toBe("heavy");
    expect(networkGuard.violations).toEqual([]);
  });
  test("Evolution Readiness a1p3: the first press of Seeds rings the flower boxes in turn", async ({ page, networkGuard }) => {
    test.setTimeout(TEST_MS);
    mkdirSync(SHOTS, { recursive: true });
    await page.goto("/?sim=evolution-readiness&page=a1p3", { waitUntil: "commit" });
    const sim = page.frameLocator('[data-testid="sim-frame"]');
    await expect(sim.locator('[data-testid="reset"]')).toHaveCount(1, { timeout: 120_000 });
    await page.waitForFunction(() => !!(window as any).__hazbot?.seedPots, undefined, { timeout: 60_000 });
    await sim.locator('[data-testid^="add-seeds"]').first().click();
    await page.waitForTimeout(250);
    await page.screenshot({ path: new URL("i3-evo-pots-1.png", SHOTS).pathname });
    await page.waitForTimeout(1700);
    await page.screenshot({ path: new URL("i3-evo-pots-3.png", SHOTS).pathname });
    await page.waitForTimeout(3000);
    const status = await page.evaluate(() => (window as any).__hazbot.seedPots.status());
    writeFileSync(new URL("i3-evo-pots.json", SHOTS).pathname, `${JSON.stringify(status, null, 1)}\n`);
    expect(status.ran).toBe(true);
    expect(networkGuard.violations).toEqual([]);
  });
});

test.describe("1440 x 900", () => {
  test.use({ viewport: { width: 1440, height: 900 } });
  test("Evolution Readiness a1p3: the seed stop (ring, no gloss, Hazbot pointing) and the closing Play stop", async ({ page, networkGuard }) => {
    test.setTimeout(TEST_MS);
    await tourOf(page, "/?sim=evolution-readiness&page=a1p3&tour=1", "add-seeds", "play", "evo-a1p3");
    expect(networkGuard.violations).toEqual([]);
  });
  test("the Lab a2p5: the template stop (ring, no gloss, Hazbot pointing) and the closing Start stop", async ({ page, networkGuard }) => {
    test.setTimeout(TEST_MS);
    await tourOf(page, "/?sim=lab&page=a2p5&tour=1", "template-pulldown", "start-pause", "lab-a2p5");
    expect(networkGuard.violations).toEqual([]);
  });
});
