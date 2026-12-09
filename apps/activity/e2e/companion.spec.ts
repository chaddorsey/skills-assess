// Plan 016, unit L2 (docs/plans/2026-12-05-016-feat-lab-water-model-linked-to-flood-explorer-plan.md, section 6b.3 L2,
// done-when): the Lab water model as the open flood page's companion (K15, features/companion.ts), and switching.
//
// On `page=open&open=1&companion=lab:a2p5&drafts=1`: no Lab iframe exists before the first tab press; after it exactly
// one Lab iframe is visible and the flood iframe has `display: none`; with the flood run `running` the Lab tab is
// `disabled` and its reason element is visible (owner answer O2b); a point at `lab:rain-slider` while the flood frame
// is shown is rejected `refused`, "that model is not in view". On page a2p6 the switch is refused
// (`window.__hazbot.companionRefused` set); without drafts=1 it was refused too (the tab labels were drafts, OL4) until
// plan 019 unit M2 approved them (the owner's G2 mark 5=A): now offered without drafts=1, unmarked.
//
// The spec plays the student only: it presses the flood model's Start/Pause button, the Lab shell's Start/Pause button
// and our tabs, as a student would. Hazbot's actions are dispatched from the `script` source. Pictures at 1440 x 900 and
// 1280 x 800 to docs/completion/016-L2-shots/.
//
// The Lab model never ends on its own (016-L0.md): it is paused by the spec, never waited on. Every wait has an explicit
// timeout; each test's timeout is at most 5 minutes.
import type { Frame, Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const LAB = '[data-testid="companion-frame"]';
const TAB = (id: string) => `[data-testid="companion-tab"][data-tab="${id}"]`;
const FLOOD_PATH = "/sim/flooding-model/index.html";
const OPEN = "/?sim=flooding-model&page=open&open=1";
const TEST_MS = 300_000;
const LOAD_MS = 200_000;
const STEP_MS = 60_000;
const ACTION_MS = 30_000;
const SHOTS = new URL("../../../docs/completion/016-L2-shots/", import.meta.url);

const floodFrame = (page: Page): Frame => {
  const frame = page.frames().find((f) => f.url().includes(FLOOD_PATH));
  if (!frame) throw new Error("flood frame not found");
  return frame;
};
const companion = (page: Page): Promise<any> => page.evaluate(() => (window as any).__hazbot.companion());
const phaseOf = async (page: Page, tab: string): Promise<string | null> => ((await companion(page)).frames as any[]).find((f) => f.tab === tab)?.phase ?? null;
const record = (page: Page): Promise<any[]> => page.evaluate(() => (window as any).__hazbot.record());
const labIframes = (page: Page): Promise<number> => page.evaluate(() => [...document.querySelectorAll("iframe")].filter((f) => f.src.includes("/sim/lab/")).length);
const displayOf = (page: Page, selector: string): Promise<string> => page.locator(selector).evaluate((el) => getComputedStyle(el).display);
// Dispatches from the `script` source; resolves with a timeout marker rather than hanging.
const dispatch = (page: Page, action: unknown): Promise<{ accepted: any; completed: any; timedOut?: true }> =>
  page.evaluate(
    ([a, ms]) =>
      Promise.race([
        (window as any).__hazbot.dispatch({ source: "script", action: a }),
        new Promise((resolve) => setTimeout(() => resolve({ accepted: null, completed: null, timedOut: true }), ms as number)),
      ]),
    [action, ACTION_MS] as const,
  ) as Promise<{ accepted: any; completed: any; timedOut?: true }>;

async function bootOpen(page: Page, query: string): Promise<void> {
  await page.goto(`${OPEN}${query}`, { timeout: LOAD_MS });
  const start = page.frameLocator(SIM).locator('[data-testid="start-stop-button"]');
  await expect(start).toBeVisible({ timeout: LOAD_MS });
  await expect
    .poll(() => floodFrame(page).evaluate(() => !!(window as any).sim?.dataReady), { timeout: LOAD_MS, intervals: [1000] })
    .toBe(true);
  await expect(start).toBeEnabled({ timeout: LOAD_MS });
  await expect.poll(() => page.evaluate(() => (window as any).__hazbot.hazbotReady()), { timeout: LOAD_MS, intervals: [500] }).toBe(true);
}

// The Lab shell inside the companion frame has loaded its water model.
async function labReady(page: Page): Promise<void> {
  await expect(page.frameLocator(LAB).locator("#interactive")).toHaveAttribute("data-connected", "1", { timeout: LOAD_MS });
  await expect
    .poll(
      async () =>
        (await page
          .frames()
          .filter((f) => f.url().includes("/sim/lab/water/lab-embeddable.html"))
          .at(-1)
          ?.evaluate(() => {
            const m = (window as any).APP;
            return Boolean(m && m.template && m.world && m.patches && m.patches.some((p: any) => p.type !== "sky"));
          })) ?? false,
      { timeout: LOAD_MS, intervals: [500] },
    )
    .toBe(true);
}

test.describe("refusals", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  // Unit M2 (owner's G2 marks, 2026-12-07, 5=A: the 45 draft rows approved; was: "... is refused on a2p6 (no companion declared there) and on the open page without
  // drafts=1", the second case `${OPEN}&companion=lab:a2p5` refused with "the words of W-CO-tab-flooding-model are not
  // approved (a draft shows only with drafts=1)"): the tab labels are approved, so without drafts=1 the switch is offered,
  // its tabs unmarked (asserted at the end of this test); only the a2p6 refusal remains.
  test("companion=lab:a2p5 is refused on a2p6 (no companion declared there); on the open page without drafts=1 it is offered, unmarked (unit M2)", async ({ page }) => {
    test.setTimeout(TEST_MS);
    // Plan 021, unit OX5 (named edit; OX-D1 (a), companion= read only on a page that hosts a companion, silent
    // elsewhere; was: reason 'the page "a2p6" of the simulation "flooding-model" hosts no companion (its curriculum
    // declares none for it)', polled on __hazbot.companionRefused): no reason, and nothing created.
    for (const [url, reason] of [
      ["/?sim=flooding-model&page=a2p6&drafts=1&companion=lab:a2p5", null],
    ] as const) {
      await page.goto(url, { timeout: LOAD_MS });
      await page.waitForFunction(() => !!(window as any).__hazbot?.record, undefined, { timeout: LOAD_MS });
      expect(await page.evaluate(() => (window as any).__hazbot?.companionRefused ?? null)).toBe(reason);
      expect(await page.evaluate(() => (window as any).__hazbot.companion)).toBeUndefined();
      await expect(page.getByTestId("companion-tabs")).toHaveCount(0);
      expect(await labIframes(page)).toBe(0);
      await expect(page.getByTestId("surface")).not.toHaveAttribute("data-companion", /.*/);
    }
    // Unit M2: without drafts=1 on the open page, the tab row is there, its labels unmarked; no Lab frame before a press.
    await page.goto(`${OPEN}&companion=lab:a2p5`, { timeout: LOAD_MS });
    await expect(page.getByTestId("companion-tab")).toHaveText(["Town model", "Water close-up: water table"], { timeout: LOAD_MS });
    expect(await page.evaluate(() => (window as any).__hazbot.companionRefused ?? null)).toBeNull();
    await expect(page.locator('[data-testid="companion-tab"][data-wording]')).toHaveCount(0);
    expect(await labIframes(page)).toBe(0);
  });
});

test.describe("1440 x 900", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("the open page with companion=lab:a2p5: lazy Lab frame, switching, O2b, and actions at the model not in view", async ({ page }) => {
    test.setTimeout(TEST_MS);
    page.setDefaultTimeout(STEP_MS);
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    await bootOpen(page, "&drafts=1&companion=lab:a2p5");
    const flood = page.frameLocator(SIM);
    const floodStart = flood.locator('[data-testid="start-stop-button"]');

    // The tab row: the Town model, then the Lab setup; the Town model shown.
    // Unit M2 (owner's G2 marks, 2026-12-07, 5=A: the 45 draft rows approved; was: both marked "[draft]", the Lab tab data-wording "draft"): approved, unmarked.
    await expect(page.getByTestId("companion-tab")).toHaveText(["Town model", "Water close-up: water table"]);
    await expect(page.locator(TAB("host"))).toHaveAttribute("aria-selected", "true");
    await expect(page.locator(TAB("lab:a2p5"))).not.toHaveAttribute("data-wording", /.*/);
    await expect(page.getByTestId("companion-reason")).toBeHidden();
    // No Lab iframe before the first tab press.
    expect(await labIframes(page)).toBe(0);
    await expect(page.locator(LAB)).toHaveCount(0);

    // A point at a Lab anchor while the flood frame is shown: refused, "that model is not in view".
    const refused = await dispatch(page, { type: "pointAt", target: { kind: "anchor", id: "lab:rain-slider" } });
    expect(refused.accepted).toMatchObject({ ok: false, code: "refused", reason: expect.stringMatching(/^that model is not in view/) });
    // An id the union vocabulary does not have is still unknown-target.
    expect((await dispatch(page, { type: "pointAt", target: { kind: "anchor", id: "lab:not-an-anchor" } })).accepted).toMatchObject({ ok: false, code: "unknown-target" });
    await page.screenshot({ path: new URL("01-open-tabs-town-1440.png", SHOTS).pathname });

    // O2b: the student starts the flood run; while it runs the Lab tab is disabled and the reason is shown.
    await floodStart.click();
    await expect.poll(() => phaseOf(page, "host"), { timeout: STEP_MS, intervals: [250] }).toBe("running");
    await expect(page.locator(TAB("lab:a2p5"))).toBeDisabled({ timeout: STEP_MS });
    await expect(page.getByTestId("companion-reason")).toBeVisible({ timeout: STEP_MS });
    // Unit M2 (owner's G2 marks, 2026-12-07, 5=A: the 45 draft rows approved; was: "... models. [draft]").
    await expect(page.getByTestId("companion-reason")).toHaveText("Pause or finish the run to switch models.");
    await page.screenshot({ path: new URL("02-town-running-tab-disabled-1440.png", SHOTS).pathname });
    // A press on the disabled tab does nothing.
    await page.locator(TAB("lab:a2p5")).click({ force: true, timeout: STEP_MS });
    expect(await labIframes(page)).toBe(0);

    // The student pauses; the tab is offered again.
    await floodStart.click();
    await expect.poll(() => phaseOf(page, "host"), { timeout: STEP_MS, intervals: [250] }).toBe("paused");
    await expect(page.locator(TAB("lab:a2p5"))).toBeEnabled({ timeout: STEP_MS });
    await expect(page.getByTestId("companion-reason")).toBeHidden();

    // The first press creates the Lab frame: exactly one, visible; the flood frame display: none.
    await page.locator(TAB("lab:a2p5")).click();
    await expect(page.locator(LAB)).toHaveCount(1, { timeout: STEP_MS });
    expect(await labIframes(page)).toBe(1);
    expect(await page.locator(LAB).getAttribute("src")).toBe("/sim/lab/index.html?interactive=water-table");
    await expect(page.locator(LAB)).toBeVisible();
    expect(await displayOf(page, SIM)).toBe("none");
    await expect(page.locator(TAB("lab:a2p5"))).toHaveAttribute("aria-selected", "true");
    await labReady(page);
    await page.screenshot({ path: new URL("03-lab-shown-1440.png", SHOTS).pathname });

    // With the Lab shown: a point at its rain slider is carried out in its frame; a point at a flood anchor is refused.
    const before = (await record(page)).filter((e) => e.kind === "student-event").length;
    const move = await dispatch(page, { type: "moveTo", target: { kind: "anchor", id: "lab:rain-slider" } });
    expect(move.completed).toMatchObject({ ok: true });
    const look = await dispatch(page, { type: "pointAt", target: { kind: "anchor", id: "lab:rain-slider" } });
    expect(look.timedOut).toBeUndefined();
    expect(look.completed).toMatchObject({ ok: true });
    const slider = (await page.frameLocator(LAB).locator("#rainSlider input").boundingBox())!;
    const resolved = (await page.evaluate(() => (window as any).__hazbot.resolveTarget({ kind: "anchor", id: "lab:rain-slider" }))).point;
    await page.waitForTimeout(1500);
    const hz = await page.evaluate(() => (window as any).__hazbot.hazbot());
    const toRect = (p: { x: number; y: number }) => Math.hypot(Math.max(slider.x - p.x, 0, p.x - (slider.x + slider.width)), Math.max(slider.y - p.y, 0, p.y - (slider.y + slider.height)));
    const hand = Math.min(toRect(hz.handL), toRect(hz.handR));
    console.log("L2-POINT", JSON.stringify({ slider, resolved, handL: hz.handL, handR: hz.handR, hand }));
    // The point is the slider's centre, read in the Lab's frame (features/actions.ts: lookAt and pointAt's point).
    expect(Math.hypot(resolved.x - (slider.x + slider.width / 2), resolved.y - (slider.y + slider.height / 2))).toBeLessThanOrEqual(4);
    await page.screenshot({ path: new URL("04-lab-hazbot-points-rain-slider-1440.png", SHOTS).pathname });
    await dispatch(page, { type: "goHome" });
    const atFlood = await dispatch(page, { type: "pointAt", target: { kind: "anchor", id: "maps-tab" } });
    expect(atFlood.accepted).toMatchObject({ ok: false, code: "refused", reason: expect.stringMatching(/^that model is not in view/) });
    console.log("L2-FLOOD-ANCHOR-WHILE-LAB", JSON.stringify(atFlood.accepted));
    // Hazbot pressed nothing.
    expect((await record(page)).filter((e) => e.kind === "student-event").length).toBe(before);

    // O2b on the Lab: the student starts the Lab model; the Town tab is disabled while it runs; the student pauses it.
    const labPlay = page.frameLocator(LAB).locator("#playback .play-pause");
    await labPlay.click();
    await expect.poll(() => phaseOf(page, "lab:a2p5"), { timeout: STEP_MS, intervals: [250] }).toBe("running");
    await expect(page.locator(TAB("host"))).toBeDisabled({ timeout: STEP_MS });
    await expect(page.getByTestId("companion-reason")).toBeVisible();
    await labPlay.click();
    await expect.poll(() => phaseOf(page, "lab:a2p5"), { timeout: STEP_MS, intervals: [250] }).toBe("paused");
    await expect(page.locator(TAB("host"))).toBeEnabled({ timeout: STEP_MS });

    // Back to the Town model: the flood frame shown, the Lab frame kept and hidden.
    await page.locator(TAB("host")).click();
    await expect(page.locator(SIM)).toBeVisible({ timeout: STEP_MS });
    expect(await displayOf(page, LAB)).toBe("none");
    expect(await labIframes(page)).toBe(1);
    const state = await companion(page);
    console.log("L2-STATE", JSON.stringify(state));
    expect(state.shown).toBe("host");
    // Plan 016, unit L3 (named by the orchestrator, plan 016 6b.3 L3 amendment item 4): the Lab's events reach the one
    // record with frame "lab" (was: L2's placeholder "L3 is not built", expecting no StartedModel/StoppedModel).
    const labEvents = (await record(page)).filter((e) => e.kind === "student-event" && ["StartedModel", "StoppedModel"].includes(e.name));
    expect(labEvents.map((e) => [e.name, e.frame])).toEqual([["StartedModel", "lab"], ["StoppedModel", "lab"]]);
    await page.screenshot({ path: new URL("05-back-to-town-1440.png", SHOTS).pathname });
    expect(errors).toEqual([]);
  });
});

test.describe("1280 x 800", () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test("the tab row and both models at the smaller stage", async ({ page }) => {
    test.setTimeout(TEST_MS);
    page.setDefaultTimeout(STEP_MS);
    await bootOpen(page, "&drafts=1&companion=lab:a2p5,lab:a3p2");
    // Unit M2 (owner's G2 marks, 2026-12-07, 5=A: the 45 draft rows approved; was: each label ending " [draft]").
    await expect(page.getByTestId("companion-tab")).toHaveText(["Town model", "Water close-up: water table", "Water close-up: farm and pavement"]);
    await page.screenshot({ path: new URL("06-open-tabs-town-1280.png", SHOTS).pathname });
    await page.locator(TAB("lab:a3p2")).click();
    await expect(page.locator(LAB)).toHaveCount(1, { timeout: STEP_MS });
    expect(await page.locator(LAB).getAttribute("src")).toBe("/sim/lab/index.html?interactive=water-permeability");
    expect(await displayOf(page, SIM)).toBe("none");
    await labReady(page);
    await page.screenshot({ path: new URL("07-lab-a3p2-shown-1280.png", SHOTS).pathname });
  });
});
