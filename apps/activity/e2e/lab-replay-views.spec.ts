// Plan 016, unit L6a (section 6b.3 L6a, done-when; plan 019 N3's replay view for the Lab: sims/lab/replay-view.ts).
//
// On a2p5 with facts=1 (our column, so the shelf) a span is made and saved as a student makes and saves it (Start,
// Stop, the model advanced by its own animator step while stopped: `APP.anim.step()`, L0's method; the Lab never ends
// by itself), then opened in the replay viewer. In the replay frame (the shell with replayMode=true):
//  - the member lists the four run-changing controls (Start/Pause, Reset, the rain slider, the template pulldown) and
//    one viewing control (Follow water droplet); each run-changing control is disabled, and pressing each changes
//    nothing;
//  - following a droplet leaves the model's digest unchanged (its droplet is drawn from patch 0002's separate
//    generator), and a seek back and on to the last tick still ends "exact";
//  - the saved item's `replay` piece carries the page's display state (the Lab's: its interactive, the pulldown shown).
// Nothing the student does in the replay frame reaches the record (no student-event from it). Closing the viewer
// leaves no <dialog> in the page. Every wait is bounded; the test's timeout is 5 minutes.
import type { Frame, Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const REPLAY = '[data-testid="replay-frame"]';
const TEST_MS = 300_000;
const LOAD_MS = 150_000;
const SEEK_MS = 150_000;
const TICKS = 300;
const T0 = Date.now();
const step = (name: string): void => console.log(`L6-STEP ${Math.round((Date.now() - T0) / 1000)}s ${name}`);

const record = (page: Page): Promise<any[]> => page.evaluate(() => (window as any).__hazbot.record());
const named = async (page: Page, name: string): Promise<any[]> => (await record(page)).filter((e) => e.kind === "student-event" && e.name === name);
const viewer = (page: Page): Promise<any> => page.evaluate(() => (window as any).__hazbot.savedRuns.viewer());
// The live water page (not the replay's).
const liveModel = (page: Page): Frame | undefined =>
  page.frames().filter((f) => f.url().includes("/sim/lab/water/lab-embeddable.html") && f.parentFrame()?.url().includes("replayMode") !== true).at(-1);
const replayModel = (page: Page): Frame | undefined =>
  page.frames().filter((f) => f.url().includes("/sim/lab/water/lab-embeddable.html") && f.parentFrame()?.url().includes("replayMode") === true).at(-1);

async function waitModel(page: Page, template: string): Promise<void> {
  await expect(page.frameLocator(SIM).locator("#interactive")).toHaveAttribute("data-connected", "1", { timeout: LOAD_MS });
  await expect
    .poll(async () => (await liveModel(page)?.evaluate((t) => {
      const m = (window as any).APP;
      return Boolean(m && m.template === t && m.templateData && m.templateData[t]);
    }, template)) ?? false, { timeout: LOAD_MS, intervals: [500] })
    .toBe(true);
}

async function press(page: Page, name: "StartedModel" | "StoppedModel", selector: string): Promise<any> {
  const before = (await named(page, name)).length;
  await page.frameLocator(SIM).locator(selector).click({ timeout: 30_000 });
  await expect.poll(async () => (await named(page, name)).length, { timeout: 30_000, intervals: [250] }).toBe(before + 1);
  return (await named(page, name)).at(-1);
}

async function stepTo(page: Page, to: number): Promise<number> {
  const limit = Date.now() + LOAD_MS;
  for (;;) {
    const t = await liveModel(page)!.evaluate((target) => {
      const m = (window as any).APP;
      const stop = performance.now() + 2000;
      while (m.anim.ticks < target && performance.now() < stop) m.anim.step();
      return m.anim.ticks as number;
    }, to);
    if (t >= to) return t;
    if (Date.now() > limit) throw new Error(`the live model did not reach tick ${to}`);
  }
}

// The scrubber left at `to` as a drag leaves it; resolves once the viewer shows that tick, ready.
const seekTo = (page: Page, to: number): Promise<void> =>
  page.evaluate(async ([t, ms]) => {
    const dialog = document.querySelector('[data-testid="replay-viewer"]') as HTMLElement;
    const scrub = document.querySelector('[data-testid="replay-scrubber"]') as HTMLInputElement;
    scrub.value = String(t);
    scrub.dispatchEvent(new Event("input", { bubbles: true }));
    scrub.dispatchEvent(new Event("change", { bubbles: true }));
    const limit = performance.now() + ms;
    await new Promise<void>((resolve, reject) => {
      const poll = (): void => {
        if (dialog.dataset.phase === "ready" && dialog.dataset.tick === String(t)) return resolve();
        if (dialog.dataset.phase === "failed") return reject(new Error("the replay failed"));
        if (performance.now() > limit) return reject(new Error("the seek did not settle"));
        setTimeout(poll, 20);
      };
      poll();
    });
  }, [to, SEEK_MS] as const);

// The Lab member's digest of the replay instance's own `hazbotRun.modelState()`, and its tick.
const replayDigest = (page: Page): Promise<{ ticks: number; digest: string }> =>
  page.evaluate(async (sel) => {
    const path = "/src/sims/lab/run-record.ts";
    const m = await import(/* @vite-ignore */ path);
    const s = ((document.querySelector(sel) as HTMLIFrameElement).contentWindow as any).hazbotRun.modelState();
    return { ticks: s.ticks as number, digest: (await m.labDigestOf(s)) as string };
  }, REPLAY);

const memberLists = (page: Page): Promise<{ viewing: { id: string; selector: string }[]; runChanging: { id: string; selector: string }[] }> =>
  page.evaluate(async () => {
    const path = "/src/features/run-record.ts";
    const m = await import(/* @vite-ignore */ path);
    const v = m.runRecordOf({ key: "lab" }).replayView;
    return { viewing: v.viewing, runChanging: v.runChanging };
  });

const savedDisplay = (page: Page, item: string): Promise<any> =>
  page.evaluate(async (i) => {
    const path = "/src/evidence/content.ts";
    const m = await import(/* @vite-ignore */ path);
    const line = await m.openContentStore("lab").get(i, "replay");
    return line?.value?.display ?? null;
  }, item);

const controlStates = (frame: Frame, list: { id: string; selector: string }[]) =>
  frame.evaluate((l) => l.map(({ id, selector }) => {
    const el = document.querySelector(selector) as HTMLButtonElement | null;
    if (!el) return { id, state: "absent" };
    return { id, state: el.disabled === true ? "disabled" : "enabled" };
  }), list);

test.use({ viewport: { width: 1440, height: 900 } });

test("a2p5: the replay's four run-changing controls are disabled and change nothing; following a droplet leaves the digest unchanged", async ({ page }) => {
  test.setTimeout(TEST_MS);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto("/?sim=lab&page=a2p5&facts=1", { timeout: LOAD_MS });
  await waitModel(page, "state/low-res/water-table-low.json");
  await expect(page.locator(".saved-runs")).toBeVisible({ timeout: LOAD_MS });
  const started = await press(page, "StartedModel", "#playback .play-pause");
  await press(page, "StoppedModel", "#playback .play-pause");
  expect(await stepTo(page, TICKS)).toBe(TICKS);
  step(`live span at tick ${TICKS}`);

  const sessionId = (await record(page)).filter((e) => e.kind === "session" && e.seq < started.seq).at(-1).sessionId as string;
  const item = `run:${sessionId}:${started.seq}`;
  await page.getByTestId("saved-runs-save-run").click({ timeout: 30_000 });
  await expect.poll(async () => (await record(page)).find((e) => e.kind === "saved" && e.item === item) ?? null, { timeout: 60_000 }).not.toBeNull();
  await page.keyboard.press("Escape");
  const saved = (await record(page)).find((e) => e.kind === "saved" && e.item === item);
  console.log("L6-SAVED", JSON.stringify(saved));
  expect(saved.reproducible).toBe(true);

  const card = page.locator(`[data-testid="saved-card"][data-item="${item}"]`);
  await expect(card).toBeVisible({ timeout: 60_000 });
  if (!(await card.locator("details").evaluate((d) => (d as HTMLDetailsElement).open))) await card.locator("summary").click({ timeout: 30_000 });
  await expect(card.getByTestId("saved-card-replay")).toBeEnabled({ timeout: 60_000 });
  const before = (await record(page)).length;
  await card.getByTestId("saved-card-replay").click({ timeout: 30_000 });
  await expect(page.getByTestId("replay-viewer")).toBeVisible({ timeout: 30_000 });
  await expect.poll(async () => (await viewer(page)).phase, { timeout: LOAD_MS, intervals: [500] }).toBe("ready");
  const opened = (await record(page)).slice(before).find((e) => e.kind === "replay" && e.op === "opened");
  expect(opened).toBeTruthy();
  const last = (await viewer(page)).lastTick as number;
  expect(last).toBe(TICKS);
  step(`viewer ready; seek to ${last}`);
  await seekTo(page, last);

  // The member's lists.
  const lists = await memberLists(page);
  expect(lists.runChanging.map((c) => c.id)).toEqual(["start-pause", "reset", "rain-slider", "template-pulldown"]);
  expect(lists.viewing.map((c) => c.id)).toEqual(["follow-droplet"]);

  // Every run-changing control disabled; the follow button usable.
  const frame = (await (await page.locator(REPLAY).elementHandle())!.contentFrame())!;
  await expect(frame.locator("#interactive")).toHaveAttribute("data-replay-mode", "true", { timeout: 30_000 });
  const states = await controlStates(frame, lists.runChanging);
  console.log("L6-CONTROLS", JSON.stringify(states));
  expect(states).toEqual(lists.runChanging.map((c) => ({ id: c.id, state: "disabled" })));
  expect(await controlStates(frame, lists.viewing)).toEqual([{ id: "follow-droplet", state: "enabled" }]);

  const atLast = await replayDigest(page);
  expect(atLast.ticks).toBe(last);
  // Pressing each run-changing control (forced: a disabled control takes the press and does nothing).
  const replayFrame = page.frameLocator(REPLAY);
  for (const c of lists.runChanging) await replayFrame.locator(c.selector).first().click({ force: true, timeout: 10_000 }).catch(() => undefined);
  await replayFrame.locator("#rainSlider input").evaluate((el) => {
    const i = el as HTMLInputElement;
    i.dispatchEvent(new Event("input", { bubbles: true }));
    i.dispatchEvent(new Event("change", { bubbles: true }));
  });
  expect(await replayDigest(page)).toEqual(atLast);
  expect(await controlStates(frame, lists.runChanging)).toEqual(states);

  // Following a droplet: the model's state is unchanged.
  step("follow a droplet");
  await replayFrame.locator("#followRainButton button").click({ timeout: 30_000 });
  await expect.poll(async () => (await replayModel(page)?.evaluate(() => (window as any).APP?.spotlightAgent != null)) ?? false, { timeout: 30_000, intervals: [250] }).toBe(true);
  const following = await replayDigest(page);
  console.log("L6-FOLLOW", JSON.stringify({ before: atLast, following }));
  expect(following).toEqual(atLast);

  // A seek back and on to the last tick: "exact" still.
  step("seek back to 150 and on to the last tick");
  await seekTo(page, 150);
  await seekTo(page, last);
  expect(await replayDigest(page)).toEqual(atLast);

  // The display state kept with the saved run.
  const display = await savedDisplay(page, item);
  console.log("L6-DISPLAY", JSON.stringify(display));
  expect(display).toMatchObject({ tabs: { shown: [], hidden: [] }, controls: { shown: ["template-pulldown", "rain-slider", "reset", "start-pause", "follow-droplet"], hidden: [] }, settings: { interactive: "water-table" } });

  await page.getByTestId("replay-close").click({ timeout: 30_000 });
  await expect(page.getByTestId("replay-viewer")).toHaveCount(0);
  expect(await page.locator("dialog").count()).toBe(0);
  const after = (await record(page)).filter((e) => e.seq > opened.seq);
  expect(after.filter((e) => e.kind === "student-event"), "no simulation event from the replay").toEqual([]);
  const checks = after.filter((e) => e.kind === "replay" && e.op === "checked");
  console.log("L6-CHECKS", JSON.stringify(checks.map((e) => ({ tick: e.tick, result: e.result }))));
  expect(checks.length).toBeGreaterThanOrEqual(1);
  expect(checks.every((e) => e.result === "exact" && e.tick === last)).toBe(true);
  expect(errors).toEqual([]);
});
