// Unit E4: the thinking box. Without `engine=causal` its region has no children;
// with it, versions, the frame, restore on reload, keyboard reach, accessible
// names and the layout metric. Screenshots land in $HAZBOT_SHOTS when set.
import type { Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

const SHOTS = process.env.HAZBOT_SHOTS;
const REGION = '[data-testid="thinking-region"]';

const record = (page: Page): Promise<any[]> => page.evaluate(() => (window as any).__hazbot.record());
const thinkingEntries = async (page: Page): Promise<any[]> => (await record(page)).filter((e) => e.kind === "thinking");

test("without engine=causal the thinking region has no children", async ({ page }) => {
  test.setTimeout(1_500_000);
  await page.goto("/", { waitUntil: "commit" });
  await page.waitForFunction(() => !!(window as any).__hazbot, undefined, { timeout: 600_000 });
  await expect(page.locator(REGION)).toHaveCount(1);
  expect(await page.locator(REGION).evaluate((el) => el.childElementCount)).toBe(0);
  expect(await page.locator(REGION).evaluate((el) => el.textContent)).toBe("");
  expect(await page.evaluate(() => (window as any).__hazbot.thinking)).toBeUndefined();
  // The prompt area is untouched either way.
  expect(await page.locator('[data-testid="prompt-area"] > *').count()).toBe(0);
});

test("with engine=causal: versions, the frame, restore on reload, keyboard, names, layout", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  test.setTimeout(1_500_000);
  // The simulation inside the page can take minutes to finish loading on a busy
  // machine; the box does not depend on it, so wait for our own script only.
  await page.goto("/?engine=causal", { waitUntil: "commit" });
  await page.waitForFunction(() => !!(window as any).__hazbot?.thinking, undefined, { timeout: 600_000 });
  await expect(page.locator(`${REGION} > *`).first()).toBeVisible();
  // The prompt area is still empty: the box has its own region.
  expect(await page.locator('[data-testid="prompt-area"] > *').count()).toBe(0);
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/box-empty.png`, timeout: 180_000 });

  // ---- accessible names: every control, by role and name
  const region = page.locator(REGION);
  await expect(region).toHaveAttribute("role", "region");
  const names: [Parameters<typeof region.getByRole>[0], string][] = [
    ["textbox", "Right now, I think…"],
    ["combobox", "If I increase"],
    ["combobox", "then"],
    ["combobox", "will"],
    ["textbox", "because…"],
    ["group", "Saved runs attached to this idea"],
    ["button", "Attach saved runs"],
    ["button", "That's what I think"],
    ["textbox", "Maybe…"],
    ["button", "Keep it as a maybe"],
    ["group", "Other kinds of evidence, not available yet"],
  ];
  for (const [role, name] of names) await expect(region.getByRole(role, { name, exact: true })).toHaveCount(1);
  // Plan 005 V3: the slot is now the picker over saved items; with no idea saved yet it cannot open, and says why.
  await expect(region.getByRole("button", { name: "Attach saved runs", exact: true })).toBeDisabled();
  await expect(page.getByTestId("thinking-attach-hint")).toHaveText("Save what you think first, then attach saved runs to it.");
  // The other evidence kinds are disabled, labelled placeholders.
  const placeholders = region.getByRole("group", { name: "Other kinds of evidence, not available yet" }).getByRole("button");
  await expect(placeholders).toHaveCount(3);
  for (const b of await placeholders.all()) await expect(b).toBeDisabled();
  await expect(placeholders.nth(0)).toHaveText("A point in a finished run (soon)");

  // ---- keyboard: from the first box, Tab visits every enabled control, in order
  await page.getByTestId("thinking-text").focus();
  const visited: string[] = [];
  for (let i = 0; i < 8; i++) {
    await page.keyboard.press("Tab");
    visited.push(await page.evaluate(() => (document.activeElement as HTMLElement).dataset.testid ?? document.activeElement!.tagName));
  }
  expect(visited).toEqual([
    "thinking-frame-variable",
    "thinking-frame-outcome",
    "thinking-frame-direction",
    "thinking-because",
    "thinking-save-think",
    "thinking-maybe",
    "thinking-save-maybe",
    "SUMMARY",
  ]);
  const enabled = await region.evaluate(
    (r) => [...r.querySelectorAll<HTMLElement>("textarea, select, button, summary")].filter((e) => !(e as HTMLButtonElement).disabled).length,
  );
  expect(enabled).toBe(visited.length + 1); // the first textarea, plus everything Tab reached
  // Nothing was saved by only moving through empty boxes.
  expect(await thinkingEntries(page)).toHaveLength(0);

  // ---- the frame: drought / spread / increase
  await page.getByTestId("thinking-frame-variable").selectOption("drought");
  await page.getByTestId("thinking-frame-outcome").selectOption("spread");
  await page.getByTestId("thinking-frame-direction").selectOption("increase");
  await expect(page.getByTestId("thinking-text")).toHaveValue("If I increase drought, then the fire's spread will increase.");
  await page.getByTestId("thinking-because").fill("dry plants catch fire more easily");
  await page.getByTestId("thinking-save-think").click();
  await expect(page.getByTestId("thinking-think-status")).toHaveText("Saved.");
  let t = await thinkingEntries(page);
  expect(t).toHaveLength(1);
  expect(t[0]).toMatchObject({
    box: "think",
    version: 1,
    previousSeq: null,
    because: "dry plants catch fire more easily",
    frame: { variable: "drought", outcome: "spread", direction: "increase" },
    ideaSource: "student",
    assistance: "unaided",
    supportSeq: null,
  });

  // Saving again with nothing new writes nothing.
  await page.getByTestId("thinking-save-think").click();
  await expect(page.getByTestId("thinking-think-status")).toHaveText("Already saved.");
  expect(await thinkingEntries(page)).toHaveLength(1);

  // ---- second save: editing by hand clears the frame; versions 1 and 2
  await page.getByTestId("thinking-text").fill("More drought makes the fire spread faster, but only on plains.");
  await expect(page.getByTestId("thinking-frame-variable")).toHaveValue("");
  await page.getByTestId("thinking-save-think").click();
  t = await thinkingEntries(page);
  expect(t).toHaveLength(2);
  expect(t.map((e) => e.version)).toEqual([1, 2]);
  expect(t[1].previousSeq).toBe(t[0].seq);
  expect(t[1].frame).toBeNull();
  expect(t[1].text).toBe("More drought makes the fire spread faster, but only on plains.");

  // ---- the maybe box, saved on blur, counts its own versions
  await page.getByTestId("thinking-maybe").fill("maybe wind matters more");
  await page.getByTestId("thinking-save-maybe").focus();
  expect(await thinkingEntries(page)).toHaveLength(2); // moving within the box did not save
  await page.getByTestId("thinking-text").focus(); // leaving the box: save on blur
  t = await thinkingEntries(page);
  expect(t).toHaveLength(3);
  expect(t[2]).toMatchObject({ box: "maybe", version: 1, previousSeq: null, text: "maybe wind matters more", because: "", frame: null });

  // ---- history: the earlier version, read-only
  await page.locator('[data-testid="thinking-history"] summary').click();
  const items = page.locator('[data-testid="thinking-history-list"] li');
  await expect(items).toHaveCount(1);
  await expect(items.first()).toContainText("version 1");
  await expect(items.first()).toContainText("If I increase drought");
  expect(await page.locator('[data-testid="thinking-history-list"] textarea, [data-testid="thinking-history-list"] button').count()).toBe(0);
  if (SHOTS) await items.first().scrollIntoViewIfNeeded();
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/box-history.png`, timeout: 180_000 });

  // ---- layout, with the switch on
  const rects = await page.evaluate(() => ({
    sim: (window as any).__hazbot.rectOf("sim"),
    home: (window as any).__hazbot.rectOf("home"),
    box: (window as any).__hazbot.thinking.rect(),
    viaSurface: (window as any).__hazbot.rectOf("thinking"),
  }));
  expect(rects.box).toEqual(rects.viaSurface);
  expect(rects.sim.height).toBeGreaterThanOrEqual(0.7 * 800);
  expect(rects.sim.width).toBeGreaterThanOrEqual(0.7 * 1280);
  expect(rects.box.width).toBeGreaterThan(200);
  // It does not touch the simulation, nor Hazbot's resting place.
  expect(rects.box.x + rects.box.width).toBeLessThanOrEqual(rects.sim.x);
  expect(rects.box.y + rects.box.height).toBeLessThanOrEqual(rects.home.y);
  expect(rects.box.y).toBeGreaterThanOrEqual(0);

  // ---- reload restores the latest version of each box
  await page.reload({ waitUntil: "commit" });
  await page.waitForFunction(() => !!(window as any).__hazbot?.thinking, undefined, { timeout: 600_000 });
  await expect(page.getByTestId("thinking-text")).toBeVisible();
  const restored = await page.evaluate(() => (window as any).__hazbot.thinking.values());
  expect(restored.think.text).toBe("More drought makes the fire spread faster, but only on plains.");
  expect(restored.think.because).toBe("dry plants catch fire more easily");
  expect(restored.think.frame).toBeNull();
  expect(restored.maybe.text).toBe("maybe wind matters more");
  // Restoring writes nothing, and the next save continues the count.
  expect(await thinkingEntries(page)).toHaveLength(3);
  await page.getByTestId("thinking-because").fill("dry plants catch fire more easily, I saw it in the run");
  await page.getByTestId("thinking-save-think").click();
  t = await thinkingEntries(page);
  expect(t.filter((e) => e.box === "think").map((e) => [e.version, e.previousSeq])).toEqual([
    [1, null],
    [2, t[0].seq],
    [3, t[1].seq],
  ]);
  if (SHOTS) {
    await page.getByTestId("thinking-frame-variable").selectOption("wind-speed");
    await page.getByTestId("thinking-frame-outcome").selectOption("burned-area");
    await page.getByTestId("thinking-frame-direction").selectOption("increase");
    await page.screenshot({ path: `${SHOTS}/box-filled.png`, timeout: 180_000 });
  }
  expect(errors).toEqual([]);
});
