// Plan 031, unit K (docs/plans/2026-12-14-031-feat-pinned-claims-and-tour-refinement-plan.md, "Iteration 4" and
// "Testing mode"; docs/completion/031-K.md): ONE short smoke spec, pictures for the owner. Not a regression spec: each
// step's wait is bounded, a step that cannot be reached is noted (console, notes.json) and the walk goes on; each test is
// held to 4 minutes. Pictures to docs/completion/031-K-shots/.
//   1. flood a1p7 by default: a tour stop with its caption and NO gloss (K1); then a first-use gloss (the Maps tab's
//      round-12 gloss, at the student's press of the Maps tab).
//   2. flood a1p7 with the tour off: Hazbot's Next page point made from his home (K3: the arm turned down, the head down).
//   3. Evolution Readiness a5p2 (five-water-three-plants): a first-use gloss (Seeds, at the student's first planting),
//      then the Information Tool's card on a grown plant (K4).
//   4. the Lab a2p5 by default: its page tour plays (K1: tour=1 in the Lab's profile); what it shows.
import { mkdirSync, writeFileSync } from "node:fs";
import type { Frame, FrameLocator, Locator, Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";
import { clickAsStudent } from "../../../tools/e2e/pointer";

const SIM = '[data-testid="sim-frame"]';
const TEST_MS = 240_000;
const LOAD_MS = 90_000;
const STEP_MS = 30_000;
const SHOTS = new URL("../../../docs/completion/031-K-shots/", import.meta.url);
const notes: Record<string, unknown> = {};
const note = (label: string, v: unknown) => {
  notes[label] = v;
  console.log(`K031 ${label} ${JSON.stringify(v)}`);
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
const pulses = async (page: Page): Promise<string[]> => (await record(page)).filter((e) => e.kind === "action-dispatched" && e.action.type === "pulse").map((e) => String(e.action.anchor));
const glossShowing = (page: Page): Promise<{ glosses: string[]; anchor: string } | null> => page.evaluate(() => (window as any).__hazbot.glosses?.showing?.() ?? null);
async function clickCentre(page: Page, l: Locator): Promise<void> {
  await l.click({ trial: true, timeout: STEP_MS });
  const b = (await l.boundingBox())!;
  await clickAsStudent(page, b.x + b.width / 2, b.y + b.height / 2);
}
const hazbot = (page: Page): Promise<unknown> => page.evaluate(() => (window as any).__hazbot.hazbot?.() ?? null);

test.use({ actionTimeout: STEP_MS });
test.afterAll(() => {
  mkdirSync(SHOTS, { recursive: true });
  writeFileSync(new URL("notes.json", SHOTS).pathname, JSON.stringify(notes, null, 2) + "\n");
});

test("k031 flood a1p7 by default: a tour stop shows its caption and no gloss; then a first-use gloss", async ({ page }) => {
  test.setTimeout(TEST_MS);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/?sim=flooding-model&page=a1p7&defaults=on&opening=0&context=0&intro=0", { waitUntil: "commit" });
  await expect(page.locator(SIM)).toBeVisible({ timeout: LOAD_MS });
  await step("tour caption, no gloss", async () => {
    await expect.poll(async () => (await page.evaluate(() => (window as any).__hazbot.tour?.captionShowing?.() ?? null)) !== null, { timeout: 120_000, intervals: [250] }).toBe(true);
    await page.waitForTimeout(900);
    note("flood tour stop", {
      pulses: await pulses(page),
      caption: await page.getByTestId("tour-caption").first().innerText().catch(() => null),
      tourGlossBoxes: await page.locator('[data-testid="tour-gloss"]').count(),
      glossBoxes: await page.locator('[data-testid="gloss"]').count(),
    });
    await shot(page, "k01-flood-tour-caption-no-gloss.png");
  });
  await step("tour ends", async () => {
    await expect.poll(async () => (await pulses(page)).includes("start-stop-button"), { timeout: 120_000, intervals: [500] }).toBe(true);
    await page.waitForTimeout(1_500);
    note("flood tour glosses log (expect only 'no approved gloss')", await page.evaluate(() => (window as any).__hazbot.tour?.glosses?.() ?? null));
  });
  const sim: FrameLocator = page.frameLocator(SIM);
  await step("first-use gloss: the Maps tab", async () => {
    await clickCentre(page, sim.getByRole("tab", { name: "Graph" }));
    await page.waitForTimeout(800);
    await clickCentre(page, sim.getByRole("tab", { name: "Maps" }));
    await expect.poll(async () => (await glossShowing(page))?.glosses ?? [], { timeout: STEP_MS, intervals: [250] }).toContain("tour-maps");
    await page.waitForTimeout(700);
    note("flood first-use gloss", { showing: await glossShowing(page), text: await page.getByTestId("gloss").first().innerText().catch(() => null) });
    await shot(page, "k02-flood-first-use-gloss-maps.png");
  });
});

test("k031 flood a1p7, tour off: Hazbot points down at Next page from home", async ({ page }) => {
  test.setTimeout(TEST_MS);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/?sim=flooding-model&page=a1p7&defaults=on&opening=0&context=0&intro=0&tour=0", { waitUntil: "commit" });
  await expect(page.locator(SIM)).toBeVisible({ timeout: LOAD_MS });
  await page.waitForFunction(() => (window as any).__hazbot?.bridge?.ready?.() && (window as any).__hazbot?.next, undefined, { timeout: LOAD_MS, polling: 1000 });
  await page.waitForTimeout(3_000);
  await step("next point from home", async () => {
    note("hazbot before", await hazbot(page));
    await page.evaluate(() => (window as any).__hazbot.next.point());
    await expect.poll(async () => (await pulses(page)).includes("page:next"), { timeout: STEP_MS, intervals: [200] }).toBe(true);
    await page.waitForTimeout(1_800);
    const next = await page.getByTestId("page-change-next").boundingBox();
    note("next point", { hazbot: await hazbot(page), nextButton: next });
    await shot(page, "k03-hazbot-points-down-at-next.png");
  });
});

// Evolution Readiness a5p2's field (environments/water-flowerboxes.js): 520 x 580, five boxes, x 18..100, 118..200, ...,
// y 35..465 open. The page point of an environment point.
const erFrame = (page: Page): Frame => page.frames().find((f) => f.url().includes("/sim/evolution-readiness/"))!;
async function fieldAt(page: Page, ex: number, ey: number): Promise<{ x: number; y: number }> {
  const box = (await page.locator(SIM).boundingBox())!;
  const p = await erFrame(page).evaluate(([x, y]) => {
    const env = (window as any).model.env;
    const r = env.getView().view.getBoundingClientRect();
    const s = r.width / env.width;
    return { x: r.x + x * s, y: r.y + y * s };
  }, [ex, ey] as const);
  return { x: box.x + p.x, y: box.y + p.y };
}

test("k031 Evolution Readiness a5p2: a first-use gloss, then the Information Tool's card", async ({ page }) => {
  test.setTimeout(TEST_MS);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/?sim=evolution-readiness&page=a5p2&defaults=on&opening=0&context=0&intro=0&tour=0", { waitUntil: "commit" });
  await expect(page.locator(SIM)).toBeVisible({ timeout: 120_000 });
  const sim = page.frameLocator(SIM);
  await expect(sim.locator('[data-testid="add-seeds-x"]')).toBeVisible({ timeout: 120_000 });
  await page.waitForFunction(() => (window as any).__hazbot?.bridge?.ready?.(), undefined, { timeout: LOAD_MS, polling: 1000 });
  await page.waitForTimeout(1_500);
  await step("first-use gloss: Seeds", async () => {
    await clickCentre(page, sim.locator('[data-testid="add-seeds-x"]'));
    const at = await fieldAt(page, 59, 300);
    await clickAsStudent(page, at.x, at.y);
    await expect.poll(async () => (await record(page)).some((e) => e.kind === "student-event" && e.name === "OrganismsAdded"), { timeout: STEP_MS, intervals: [250] }).toBe(true);
    await expect.poll(async () => (await glossShowing(page))?.glosses ?? [], { timeout: STEP_MS, intervals: [250] }).toContain("tour-seeds");
    await page.waitForTimeout(700);
    note("evo first-use gloss", { showing: await glossShowing(page), text: await page.getByTestId("gloss").first().innerText().catch(() => null) });
    await shot(page, "k04-evo-first-use-gloss-seeds.png");
  });
  await step("grow the plant", async () => {
    await clickCentre(page, sim.locator('[data-testid="play"]'));
    await expect.poll(() => erFrame(page).evaluate(() => Math.max(0, ...((window as any).model.env.agents as any[]).map((a) => a.get("age")))), { timeout: 60_000, intervals: [500] }).toBeGreaterThan(30);
    await clickCentre(page, sim.locator('[data-testid="pause"]'));
    await page.waitForTimeout(800);
  });
  await step("the info card", async () => {
    await clickCentre(page, sim.locator('[data-testid="info"]'));
    const hit = await erFrame(page).evaluate(() => {
      const env = (window as any).model.env;
      for (const a of env.agents as any[]) {
        const l = a.getLocation();
        for (let dy = -40; dy <= 4; dy += 4) for (let dx = -12; dx <= 12; dx += 4) if (env.getAgentAt(l.x + dx, l.y + dy) === a) return { x: l.x + dx, y: l.y + dy };
      }
      return null;
    });
    expect(hit).not.toBeNull();
    const at = await fieldAt(page, hit!.x, hit!.y);
    await clickAsStudent(page, at.x, at.y);
    await expect(sim.locator(".bubble").first()).toBeVisible({ timeout: STEP_MS });
    await page.waitForTimeout(800);
    note("info card", await erFrame(page).evaluate(() => {
      const b = document.querySelector(".bubble")!;
      const r = (el: Element | null) => (el ? (({ x, y, width, height }) => ({ x: Math.round(x), y: Math.round(y), width: Math.round(width), height: Math.round(height) }))(el.getBoundingClientRect()) : null);
      const before = (el: Element | null) => (el ? getComputedStyle(el, "::before").content : null);
      return {
        text: (b as HTMLElement).innerText,
        bubble: r(b),
        titleBar: r(b.querySelector(".title-bar")),
        content: r(b.querySelector(".content")),
        canvas: r(b.querySelector(".agent canvas")),
        details: r(b.querySelector(".details")),
        titleBefore: before(b.querySelector(".title-bar")),
        contentBefore: before(b.querySelector(".content")),
        centred: Boolean((window as any).require?.("ui/info-view")?.prototype?._erCentred),
      };
    }));
    note("evo info-tool gloss", await glossShowing(page));
    await shot(page, "k05-evo-info-card-page.png");
    await sim.locator(".bubble").first().screenshot({ path: new URL("k06-evo-info-card.png", SHOTS).pathname });
  });
});

test("k031 the Lab a2p5 by default: its page tour plays", async ({ page }) => {
  test.setTimeout(TEST_MS);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/?sim=lab&page=a2p5&defaults=on&opening=0&context=0&intro=0", { waitUntil: "commit" });
  await expect(page.locator(SIM)).toBeVisible({ timeout: LOAD_MS });
  await step("lab tour stop", async () => {
    await expect.poll(async () => (await pulses(page)).length, { timeout: 120_000, intervals: [500] }).toBeGreaterThan(0);
    await page.waitForTimeout(1_200);
    note("lab tour", {
      pulses: await pulses(page),
      status: await page.evaluate(() => (window as any).__hazbot.tour?.status?.() ?? null),
      refused: await page.evaluate(() => (window as any).__hazbot.tourRefused ?? null),
      captionBoxes: await page.locator('[data-testid="tour-caption"]').count(),
      tourGlossBoxes: await page.locator('[data-testid="tour-gloss"]').count(),
    });
    await shot(page, "k07-lab-tour-by-default.png");
  });
  await step("lab tour later stop", async () => {
    await page.waitForTimeout(6_000);
    note("lab tour later", { pulses: await pulses(page), hazbot: await hazbot(page) });
    await shot(page, "k08-lab-tour-later.png");
  });
});
