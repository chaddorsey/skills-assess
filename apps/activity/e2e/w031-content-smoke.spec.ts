// Plan 031, unit W (docs/plans/2026-12-14-031-feat-pinned-claims-and-tour-refinement-plan.md, last section and "Testing
// mode"; docs/completion/031-W.md): ONE short smoke spec, pictures for the owner at 1280x800 (`defaults=on`). Not a
// regression spec: it asserts what it needs to reach each picture; a step that fails is noted (console) and the walk goes
// on. Each test is held to 3 minutes; every wait is bounded. Pictures to docs/completion/031-W-shots/.
//   1. wildfire a2p3 with drafts=1: the Activity 2 deck (first slide, the question card), the question band above the
//      model, and a posted claim's pill under it (a completed run and its save are seeded into the record).
//   2. wildfire a2p3 by default: the page tour plays (tour=1 from the profile); after the student's Spark and a spark,
//      no prediction invitation (row 1 off without predict=1).
//   3. Evolution Readiness a1p3: the storyboard button, and "Replay" on a saved run's card (a seed, Play, Pause, Save).
//   4. The Lab a2p5: its question band (flood's CQ-F-a2) and "Back to the Activity"; the press opens flood's a2p6.
import { mkdirSync, writeFileSync } from "node:fs";
import type { Frame, Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

const TEST_MS = 180_000;
const LOAD_MS = 60_000;
const STEP_MS = 15_000;
const SHOTS = new URL("../../../docs/completion/031-W-shots/", import.meta.url);
const SIM = '[data-testid="sim-frame"]';
const notes: Record<string, unknown> = {};
const note = (label: string, v: unknown) => {
  notes[label] = v;
  console.log(`W031 ${label} ${JSON.stringify(v)}`);
};
const shot = async (page: Page, name: string) => {
  mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: new URL(name, SHOTS).pathname });
};
async function step(label: string, fn: () => Promise<void>): Promise<boolean> {
  try {
    await fn();
    return true;
  } catch (e) {
    note(`${label} FAILED`, String(e).split("\n")[0]);
    return false;
  }
}
const record = (page: Page): Promise<any[]> => page.evaluate(() => (window as any).__hazbot.record());
test.use({ actionTimeout: STEP_MS });
test.afterAll(() => {
  mkdirSync(SHOTS, { recursive: true });
  writeFileSync(new URL("notes.json", SHOTS).pathname, JSON.stringify(notes, null, 2) + "\n");
});

// Wildfire keeps the original, unkeyed prefix (evidence/store.ts storagePrefix). Run 1 used
// "hazbot.evidence.wildfire-model.v1.", so the seed was never read and the pill step found no saved run.
const WF_PREFIX = "hazbot.evidence.v1.";
const WF_START = {
  zones: [
    { vegetation: "Grass", terrainType: "Plains", droughtLevel: "Severe Drought" },
    { vegetation: "Grass", terrainType: "Plains", droughtLevel: "No Drought" },
  ],
  wind: { speed: 0, direction: 0, scaleFactor: 0.2 },
  sparks: [
    { x: 0.24, y: 0.42, zoneIdx: 0 },
    { x: 0.78, y: 0.42, zoneIdx: 1 },
  ],
};
const WF_END = { reason: "ByItself", outcome: { durationMinutes: 600, durationHours: 10, zones: [{ zoneIndex: 0, burnPercentage: 40, burnedAcres: 40000, burnRates: [0.1], maxBurnRate: 0.1, timeOfMaxBurnRate: 1 }, { zoneIndex: 1, burnPercentage: 5, burnedAcres: 5000, burnRates: [0.1], maxBurnRate: 0.1, timeOfMaxBurnRate: 1 }], towns: [] } };

test("wildfire a2p3 with drafts=1: the Activity 2 deck, the question band, a posted claim's pill", async ({ page }) => {
  test.setTimeout(TEST_MS);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.addInitScript(
    ([prefix, start, end]) => {
      if (window !== window.top) return;
      for (let i = 0; i < localStorage.length; i++) if (localStorage.key(i)?.startsWith(prefix)) return;
      const at = Date.now() - 120_000;
      const put = (e: Record<string, unknown>) => localStorage.setItem(prefix + String(e.seq).padStart(10, "0"), JSON.stringify(e));
      const base = { actor: "student", causeSeq: null, assistance: "unaided", supportSeq: null };
      put({ seq: 1, at, rung: null, kind: "session", sessionId: "w031-seed", persisted: true, sim: "wildfire-model" });
      put({ seq: 2, at, rung: "a2p3", kind: "rung", enteredRung: "a2p3" });
      put({ seq: 3, at: at + 1000, rung: "a2p3", kind: "student-event", name: "SimulationStarted", data: start, ...base });
      put({ seq: 4, at: at + 30_000, rung: "a2p3", kind: "student-event", name: "SimulationEnded", data: end, ...base });
      put({ seq: 5, at: at + 31_000, rung: "a2p3", kind: "saved", item: "run:w031-seed:3", itemKind: "run", sessionId: "w031-seed", startedSeq: 3, pausedSeq: null, page: "a2p3", pieces: ["picture"], reproducible: false, reason: "saved before replay existed", assistance: "unaided", supportSeq: null });
    },
    [WF_PREFIX, WF_START, WF_END] as const,
  );
  await page.goto("/?page=a2p3&defaults=on&drafts=1&intro=0&tour=0", { waitUntil: "commit" });
  await expect(page.locator(SIM)).toBeVisible({ timeout: LOAD_MS });

  await step("wf-deck", async () => {
    // The deck is in the opening's modal; the clip may come first: Next until a slide shows.
    for (let i = 0; i < 6 && !(await page.getByTestId("context-slide").first().isVisible().catch(() => false)); i++) {
      if (await page.getByTestId("context-next").isVisible().catch(() => false)) await page.getByTestId("context-next").click();
      else await page.waitForTimeout(1_500);
    }
    await expect(page.getByTestId("context-slide").first()).toBeVisible({ timeout: STEP_MS });
    note("wf-deck slide 1", await page.locator('[data-testid="context-slide"]:visible').first().innerText());
    await shot(page, "wf-01-deck-slide1.png");
    for (let i = 0; i < 6 && !(await page.getByTestId("context-question").isVisible().catch(() => false)); i++) await page.getByTestId("context-next").click();
    await expect(page.getByTestId("context-question")).toBeVisible({ timeout: STEP_MS });
    note("wf-deck question card", await page.getByTestId("context-question").innerText());
    await shot(page, "wf-02-deck-question.png");
  });
  await step("wf-close-opening", async () => {
    for (let i = 0; i < 4; i++) {
      const start = page.getByRole("button", { name: "Start Exploring" });
      if (!(await start.first().isVisible().catch(() => false))) break;
      await start.first().click();
      await page.waitForTimeout(800);
    }
  });
  await step("wf-band", async () => {
    await expect(page.getByTestId("central-question")).toBeVisible({ timeout: STEP_MS });
    note("wf-band text", await page.getByTestId("cq-text").innerText());
    const band = await page.getByTestId("central-question").boundingBox();
    const sim = await page.locator(SIM).boundingBox();
    note("wf-band box vs sim frame", { band, sim });
    await page.waitForTimeout(1_500);
    await shot(page, "wf-03-band.png");
  });
  note("wf seeded record", (await record(page)).slice(0, 6).map((e) => e.kind));
  await step("wf-pill", async () => {
    await page.getByTestId("wildfire-words-text").fill("Dry grass makes a fire spread faster.");
    await page.getByTestId("wildfire-words-save").click();
    await page.getByTestId("claim-1-attach-open").click();
    const box = page.locator('[data-testid="claim-1-picker-check"]').first();
    await box.check();
    await page.locator('[data-testid="claim-1-picker-stance"]').first().selectOption("supports");
    await page.getByTestId("claim-1-picker-attach").click();
    await page.locator('[data-testid="claim-make"]:visible').first().click();
    await expect(page.locator('[data-testid="central-question"] [data-testid="cq-claim"]')).toBeVisible({ timeout: STEP_MS });
    note("wf-pill", await page.locator('[data-testid="cq-claim"]').first().innerText());
    await page.waitForTimeout(800);
    await shot(page, "wf-04-pill.png");
  });
  note("wf-drafts errors", errors);
});

test("wildfire a2p3 by default: the page tour plays; no prediction invitation after a spark", async ({ page }) => {
  test.setTimeout(TEST_MS);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/?page=a2p3&defaults=on&opening=0&intro=0", { waitUntil: "commit" });
  await expect(page.locator(SIM)).toBeVisible({ timeout: LOAD_MS });
  await step("wf-tour", async () => {
    await expect.poll(() => page.evaluate(() => (window as any).__hazbot.tour?.status().state ?? "none"), { timeout: LOAD_MS }).toBe("playing");
    await page.waitForTimeout(2_500);
    note("wf-tour status", await page.evaluate(() => (window as any).__hazbot.tour.status()));
    await shot(page, "wf-05-tour-default.png");
    await expect.poll(() => page.evaluate(() => (window as any).__hazbot.tour.status().state), { timeout: 60_000 }).not.toBe("playing");
  });
  await step("wf-no-predict", async () => {
    const sim = page.frameLocator(SIM);
    const frame = page.frames().find((f) => f.url().includes("/sim/wildfire-model/index.html")) as Frame;
    await sim.locator('[data-testid="spark-button"]').click();
    const box = (await page.locator(SIM).boundingBox())!;
    let placed = 0;
    for (const [fx, fy] of [[0.3, 0.55], [0.25, 0.5], [0.35, 0.6], [0.3, 0.45]] as const) {
      await page.mouse.click(box.x + box.width * fx, box.y + box.height * fy);
      placed = await frame.evaluate(() => (window as any).sim.sparks.length as number);
      if (placed > 0) break;
    }
    note("wf sparks placed", placed);
    await page.waitForTimeout(6_000);
    const supports = (await record(page)).filter((e) => e.kind === "support").map((e) => e.intent);
    note("wf supports after the spark", supports);
    expect(supports).not.toContain("predict");
    await shot(page, "wf-06-no-prediction.png");
  });
});

test("Evolution Readiness a1p3: the storyboard button and Replay on a saved run's card", async ({ page }) => {
  test.setTimeout(TEST_MS);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/?sim=evolution-readiness&page=a1p3&defaults=on&opening=0&context=0&tour=0&intro=0", { waitUntil: "commit" });
  const sim = page.frameLocator(SIM);
  await expect(sim.locator('[data-testid="reset"]')).toHaveCount(1, { timeout: 120_000 });
  const frame = page.frames().find((f) => f.url().includes("/sim/evolution-readiness/index.html")) as Frame;
  await frame.waitForFunction(() => Boolean((window as any).model?.env), null, { timeout: LOAD_MS });
  await step("evo-storyboard", async () => {
    await expect(page.locator('[data-anchor="storyboard:open"]')).toBeVisible({ timeout: STEP_MS });
    note("evo storyboard button box", await page.locator('[data-anchor="storyboard:open"]').boundingBox());
    await shot(page, "evo-01-storyboard-button.png");
  });
  await step("evo-replay", async () => {
    await sim.locator('[data-testid="add-seeds"]').click();
    const canvas = sim.locator("#environment canvas").first();
    const cb = (await canvas.boundingBox())!;
    const width = await frame.evaluate(() => (window as any).model.env.width as number);
    await canvas.click({ position: { x: 320 * (cb.width / width), y: 82 * (cb.width / width) } });
    await sim.locator('[data-testid="play"]').click();
    await expect.poll(() => frame.evaluate(() => (window as any).model.env.date as number), { timeout: 60_000 }).toBeGreaterThan(10);
    await sim.locator('[data-testid="pause"]').click();
    await page.waitForTimeout(1_000);
    await page.getByTestId("saved-runs-save-run").click();
    await expect.poll(async () => (await record(page)).filter((e) => e.kind === "saved").length, { timeout: 30_000 }).toBe(1);
    const card = page.locator('[data-testid="saved-card"]').first();
    await expect(card).toBeVisible({ timeout: STEP_MS });
    await card.locator("summary").first().click();
    await expect(card.getByTestId("saved-card-replay")).toBeVisible({ timeout: 30_000 });
    note("evo replay button", { text: await card.getByTestId("saved-card-replay").innerText(), disabled: await card.getByTestId("saved-card-replay").isDisabled() });
    await page.waitForTimeout(800);
    await shot(page, "evo-02-saved-replay.png");
  });
});

test("the Lab a2p5: its question band and Back to the Activity, which opens flood's a2p6", async ({ page }) => {
  test.setTimeout(TEST_MS);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/?sim=lab&page=a2p5&defaults=on&opening=0&intro=0", { waitUntil: "commit" });
  await expect(page.locator(SIM)).toBeVisible({ timeout: LOAD_MS });
  await step("lab-band-back", async () => {
    await expect(page.getByTestId("central-question")).toBeVisible({ timeout: LOAD_MS });
    await expect(page.getByTestId("lab-back-button")).toBeVisible({ timeout: STEP_MS });
    note("lab band", await page.getByTestId("cq-text").innerText());
    note("lab back", { text: await page.getByTestId("lab-back-button").innerText(), box: await page.getByTestId("lab-back-button").boundingBox() });
    await page.waitForTimeout(2_000);
    await shot(page, "lab-01-band-back.png");
  });
  await step("lab-back-press", async () => {
    await page.getByTestId("lab-back-button").click();
    await page.waitForURL(/sim=flooding-model/, { timeout: STEP_MS });
    note("lab back went to", page.url());
    await expect(page.locator(SIM)).toBeVisible({ timeout: LOAD_MS });
    await page.waitForTimeout(3_000);
    await shot(page, "lab-02-after-back.png");
  });
});
