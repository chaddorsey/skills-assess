// Plan 020, unit CQ1 (docs/completion/020-CQ1.md; the owner: "The question should stay at the top center of the
// screen."): the central question, `question=1`, in a browser. The spec plays the student where the student acts (it
// types, presses Enter, clicks the link and a question button); it reads the record through __hazbot.record().
//
//  1. Flood A2P1 at 1440x900 and 1280x800: Activity 2's approved question at the top centre, in a band of its own: no
//     control of ours and not the simulation's frame lies under any sample point of the band (hit tests); the band ends
//     above the frame and our left column; one `question-set` entry (source activity, a2). Pictures 01, 02.
//  2. Flood A5P4: Activity 5's question. Picture 03.
//  3. The open page: the field, prompted "What question are you exploring?", and the link "Not sure? Choose a question
//     to investigate"; typing and Enter records a written question and shows it; Change question, the link, a click on
//     Activity 3's question records a chosen one and shows it. Pictures 04-06.
//  4. Without the switch (flood A2P1, the open page): no question element, no style, no band; and with the switch on
//     wildfire A2P5 and the Lab A2P5 (no questions member) nothing is shown and the frame's box is the same as without
//     it (measured at 1440x900 and 1280x800).
//
// Pictures to docs/completion/020-CQ1-shots/ (synthetic only).
import type { Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const LOAD_MS = 900_000;
const SHOTS = new URL("../../../docs/completion/020-CQ1-shots/", import.meta.url);
const COLUMN = "&statements=1&facts=1&drafts=1";
const FLOOD = (page: string, q = "&question=1") => `/?sim=flooding-model&page=${page}${COLUMN}${q}`;
const OPEN = `/?sim=flooding-model&page=open&open=1${COLUMN}&question=1`;
const WILDFIRE = (q: string) => `/?page=a2p5&engine=causal${q}`;
const LAB = (q: string) => `/?sim=lab&page=a2p5${q}`;
const A2 = "What causes floods to be different sizes?";
const A3 = "What makes floods change as a town grows into a city?";
const A5 = "How might flood risk for Silver City's people change in the next 100 years?";

const record = (page: Page): Promise<any[]> => page.evaluate(() => (window as any).__hazbot.record());
const sets = async (page: Page) => (await record(page)).filter((e) => e.kind === "question-set");
const band = (page: Page) => page.getByTestId("central-question");

async function bootFlood(page: Page, url: string): Promise<void> {
  await page.goto(url);
  await expect(page.frameLocator(SIM).locator('[data-testid="start-stop-button"]')).toBeVisible({ timeout: LOAD_MS });
}

// What lies under the band: our interactive elements (other than the band's own) and the simulation's frame, at a grid
// of points across the band's box.
async function underBand(page: Page): Promise<string[]> {
  const b = (await band(page).boundingBox())!;
  const pts: [number, number][] = [];
  for (const fx of [0.02, 0.25, 0.5, 0.75, 0.98]) for (const fy of [0.1, 0.5, 0.9]) pts.push([b.x + b.width * fx, b.y + b.height * fy]);
  return page.evaluate((points) => {
    const SEL = "button,input,select,textarea,a,[role=slider],[role=button],[role=tab],[tabindex],iframe";
    const out = new Set<string>();
    for (const [x, y] of points) {
      for (const e of document.elementsFromPoint(x, y)) {
        if (e.closest('[data-testid="central-question"]')) continue;
        const hit = e.closest(SEL) as HTMLElement | null;
        if (hit) out.add(`${hit.tagName}${hit.dataset?.testid ? `[${hit.dataset.testid}]` : ""}`);
        const col = e.closest('[data-testid="left-column"],[data-testid="hazbot-home"]') as HTMLElement | null;
        if (col) out.add(`REGION[${col.dataset.testid}]`);
      }
    }
    return [...out];
  }, pts);
}

test.use({ viewport: { width: 1440, height: 900 } });

for (const vp of [{ width: 1440, height: 900 }, { width: 1280, height: 800 }]) {
  test(`1. flood A2P1 at ${vp.width}x${vp.height}: Activity 2's question at the top centre, covering nothing`, async ({ page }) => {
    test.setTimeout(LOAD_MS + 120_000);
    await page.setViewportSize(vp);
    await bootFlood(page, FLOOD("a2p1"));
    await expect(page.getByTestId("cq-text")).toHaveText(A2);
    await page.waitForTimeout(2_000);
    const b = (await band(page).boundingBox())!;
    expect(Math.abs(b.x + b.width / 2 - vp.width / 2)).toBeLessThan(2);
    expect(b.y).toBeGreaterThanOrEqual(0);
    expect(b.y).toBeLessThan(20);
    const frame = (await page.locator(SIM).boundingBox())!;
    expect(b.y + b.height).toBeLessThanOrEqual(frame.y);
    const left = await page.getByTestId("left-column").boundingBox();
    if (left) expect(b.y + b.height).toBeLessThanOrEqual(left.y);
    expect(await underBand(page)).toEqual([]);
    expect(await page.getByTestId("cq-attached").count()).toBe(1);
    expect(await page.getByTestId("cq-attached").evaluate((e) => e.children.length)).toBe(0);
    // The plain font (system-ui), never a handwriting face.
    expect(await page.getByTestId("cq-text").evaluate((e) => getComputedStyle(e).fontFamily)).toMatch(/system-ui/);
    for (const id of ["cq-input", "cq-choose-link", "cq-change"]) expect(await page.getByTestId(id).count()).toBe(0);
    const s = await sets(page);
    expect(s).toEqual([expect.objectContaining({ kind: "question-set", source: "activity", activity: "a2", text: null, rung: "a2p1" })]);
    console.log(`CQ1 placement flood a2p1 ${vp.width}x${vp.height}: band ${JSON.stringify(b)}; frame ${JSON.stringify(frame)}; left ${JSON.stringify(left)}`);
    await page.screenshot({ path: new URL(`0${vp.width === 1440 ? 1 : 2}-flood-a2p1-${vp.width}x${vp.height}.png`, SHOTS).pathname });
  });
}

test("2. flood A5P4 shows Activity 5's question", async ({ page }) => {
  test.setTimeout(LOAD_MS + 60_000);
  await bootFlood(page, FLOOD("a5p4"));
  await expect(page.getByTestId("cq-text")).toHaveText(A5);
  expect(await underBand(page)).toEqual([]);
  // Plan 020, unit PA3 (named edit; was rung "a5p4"): a5p4 is retired into a5p5, so page=a5p4 loads a5p5 (the alias).
  expect(await sets(page)).toEqual([expect.objectContaining({ source: "activity", activity: "a5", rung: "a5p5" })]);
  await page.screenshot({ path: new URL("03-flood-a5p4-1440x900.png", SHOTS).pathname });
});

test("3. the open page: write a question (the default), then choose one from the list; each is recorded and shown", async ({ page }) => {
  test.setTimeout(LOAD_MS + 120_000);
  await bootFlood(page, OPEN);
  const input = page.getByTestId("cq-input");
  await expect(input).toBeVisible();
  await expect(input).toHaveAttribute("placeholder", "What question are you exploring?");
  await expect(page.getByTestId("cq-choose-link")).toHaveText("Not sure? Choose a question to investigate");
  await expect(page.getByTestId("cq-choices")).toBeHidden();
  expect(await sets(page)).toEqual([]);
  expect(await underBand(page)).toEqual([]);
  await page.screenshot({ path: new URL("04-open-field-1440x900.png", SHOTS).pathname });

  await input.click();
  await page.keyboard.type("Does more rain always make a bigger flood?");
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("cq-text")).toHaveText("Does more rain always make a bigger flood?");
  await expect(input).toBeHidden();
  expect(await sets(page)).toEqual([expect.objectContaining({ source: "written", activity: null, text: "Does more rain always make a bigger flood?", rung: "open" })]);
  await page.screenshot({ path: new URL("05-open-written-1440x900.png", SHOTS).pathname });

  await page.getByTestId("cq-change").click();
  await page.getByTestId("cq-choose-link").click();
  await expect(page.getByTestId("cq-choices")).toBeVisible();
  await expect(page.getByTestId("cq-choice")).toHaveCount(5);
  await page.screenshot({ path: new URL("06-open-list-1440x900.png", SHOTS).pathname });
  await page.getByTestId("cq-choice").filter({ hasText: A3 }).click();
  await expect(page.getByTestId("cq-text")).toHaveText(A3);
  const s = await sets(page);
  expect(s.map((e) => [e.source, e.activity, e.text])).toEqual([
    ["written", null, "Does more rain always make a bigger flood?"],
    ["chosen", "a3", null],
  ]);
  await page.screenshot({ path: new URL("07-open-chosen-1440x900.png", SHOTS).pathname });
  // A reload keeps the question in force and writes nothing.
  await bootFlood(page, OPEN);
  await expect(page.getByTestId("cq-text")).toHaveText(A3);
  expect(await sets(page)).toHaveLength(2);
});

test("4. without the switch there is no question element; wildfire and the Lab (no member) show nothing and keep their layout", async ({ page }) => {
  test.setTimeout(4 * LOAD_MS);
  for (const url of [FLOOD("a2p1", ""), `/?sim=flooding-model&page=open&open=1${COLUMN}`]) {
    await bootFlood(page, url);
    await page.waitForTimeout(1_000);
    expect(await page.getByTestId("central-question").count()).toBe(0);
    expect(await page.evaluate(() => document.querySelectorAll("#central-question-style, #central-question-feature-style").length)).toBe(0);
    expect(await page.getByTestId("surface").evaluate((e) => (e as HTMLElement).dataset.question ?? null)).toBeNull();
    expect(await page.evaluate(() => "question" in (window as any).__hazbot)).toBe(false);
    expect(await sets(page)).toEqual([]);
  }
  const boxes: Record<string, unknown> = {};
  for (const vp of [{ width: 1440, height: 900 }, { width: 1280, height: 800 }]) {
    await page.setViewportSize(vp);
    for (const [name, url, ready] of [
      ["wildfire", WILDFIRE, '[data-testid="start-button"]'],
      ["lab", LAB, "#interactive[data-connected='1']"],
    ] as const) {
      const box: Record<string, unknown> = {};
      for (const q of ["", "&question=1"]) {
        await page.goto(url(q), { waitUntil: "commit" });
        await expect(page.frameLocator(SIM).locator(ready)).toBeVisible({ timeout: LOAD_MS });
        await page.waitForTimeout(1_500);
        box[q === "" ? "off" : "on"] = await page.locator(SIM).boundingBox();
        expect(await page.getByTestId("central-question").count()).toBe(0);
        if (q !== "") expect(await page.evaluate(() => (window as any).__hazbot.questionRefused)).toMatch(/^question=1 is refused: the curriculum "[^"]+" has no questions member$/);
      }
      expect(box.on).toEqual(box.off);
      boxes[`${name}-${vp.width}x${vp.height}`] = box.off;
    }
  }
  console.log(`CQ1 frames without a question (wildfire, Lab): ${JSON.stringify(boxes)}`);
});
