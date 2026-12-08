// Plan 016, unit L0: the Lab water model boots by key and page in our host,
// inside our shell (option A: the AgentScript water page driven over its own
// iframe-phone channel; docs/completion/016-L0.md). The shell completes the
// LARA handshake with the existing host, and the student's moves reach the
// evidence record as student events with Lab's names and payloads,
// `actor: "student"`.
//
// The test presses the shell's controls as the student would; Hazbot presses
// nothing. Every wait is on a rendered element, on the shell's own data
// attributes, or on the record, never on a time alone.
//
// The network guard (tools/e2e/fixtures) fails a test on any request beyond
// localhost and Google Fonts.
//
// With HAZBOT_LAB_FIXTURE_DIR=<dir>, each test writes the page's log stream
// (`window.__hazbot.events()`) to <dir>/log-stream-<page>.jsonl, one
// `{name, data, at}` per line: that is how `fixtures/lab/` is captured from the
// local build.
import { writeFileSync } from "node:fs";
import path from "node:path";
import type { Frame, Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const LOAD_MS = 300_000;
const FIXTURE_DIR = process.env.HAZBOT_LAB_FIXTURE_DIR;

interface Entry {
  readonly seq: number;
  readonly kind: string;
  readonly name?: string;
  readonly data?: any;
  readonly actor?: string;
  readonly sim?: string;
}

const record = (page: Page): Promise<Entry[]> => page.evaluate(() => (window as any).__hazbot.record());
const studentEvents = async (page: Page): Promise<Entry[]> => (await record(page)).filter((e) => e.kind === "student-event");

async function waitForEvents(page: Page, name: string, count = 1): Promise<Entry[]> {
  await expect
    .poll(async () => (await studentEvents(page)).filter((e) => e.name === name).length, { timeout: 120_000, intervals: [250] })
    .toBeGreaterThanOrEqual(count);
  return (await studentEvents(page)).filter((e) => e.name === name);
}

// The water page's frame inside the shell (the newest, after a reload).
const modelFrame = (page: Page): Frame | undefined => page.frames().filter((f) => f.url().includes("/sim/lab/water/lab-embeddable.html")).at(-1);

// Waits until the shell's current model frame has said hello and loaded its template.
async function waitForModel(page: Page, load: number): Promise<void> {
  const shell = page.frameLocator(SIM);
  await expect(shell.locator("#interactive")).toHaveAttribute("data-connected", String(load), { timeout: LOAD_MS });
  await expect
    .poll(
      async () =>
        (await modelFrame(page)?.evaluate(() => {
          const m = (window as any).APP;
          return Boolean(m && m.template && m.patches && m.patches.some((p: any) => p.type !== "sky"));
        })) ?? false,
      { timeout: LOAD_MS, intervals: [250] },
    )
    .toBe(true);
}

async function boot(page: Page, pageId: string, interactive: string): Promise<void> {
  await page.goto(`/?sim=lab&page=${pageId}`);
  const iframe = page.locator(SIM);
  await expect(iframe).toHaveCount(1);
  expect(await iframe.getAttribute("src")).toBe(`/sim/lab/index.html?interactive=${interactive}`);
  await waitForModel(page, 1);
  // The existing LARA host completes the handshake: every hello answered with the interactive's name.
  const messages = (await page.evaluate(() => (window as any).__hazbot.messages())) as { direction: string; type: string; content?: any }[];
  const hellos = messages.filter((m) => m.direction === "in" && m.type === "hello");
  const inits = messages.filter((m) => m.direction === "out" && m.type === "initInteractive");
  expect(hellos.length).toBeGreaterThanOrEqual(1);
  expect(inits.length).toBe(hellos.length);
}

function saveFixture(page: Page, pageId: string): Promise<void> {
  if (!FIXTURE_DIR) return Promise.resolve();
  return page.evaluate(() => (window as any).__hazbot.events()).then((events: unknown[]) => {
    writeFileSync(path.join(FIXTURE_DIR, `log-stream-${pageId}.jsonl`), events.map((e) => JSON.stringify(e)).join("\n") + "\n");
  });
}

test("a2p5 (water table): Start, follow, Stop, the starting water level, the rain slider and Reset are recorded with Lab's names and payloads", async ({ page }) => {
  test.setTimeout(900_000);
  await boot(page, "a2p5", "water-table");
  const shell = page.frameLocator(SIM);
  const follow = shell.locator("#followRainButton button");
  const play = shell.locator("#playback .play-pause");

  // Before the first Start, "Follow water droplet" is disabled (the interactive's onLoad script).
  await expect(follow).toHaveText("Follow water droplet");
  await expect(follow).toBeDisabled();
  await expect(shell.locator("#templatePulldown select")).toHaveValue("0");

  // Start, as the student.
  await play.click();
  const [started] = await waitForEvents(page, "StartedModel");
  expect(started).toMatchObject({
    kind: "student-event",
    actor: "student",
    data: { rainProbability: 0.5, template: "state/low-res/water-table-low.json" },
  });
  await expect(follow).toBeEnabled();
  // The model really runs: its tick count rises.
  const ticks = () => modelFrame(page)!.evaluate(() => (window as any).APP.anim.ticks as number);
  const t0 = await ticks();
  await expect.poll(ticks, { timeout: 60_000 }).toBeGreaterThan(t0 + 10);

  // Follow a droplet and stop following, as the student.
  await follow.click();
  const [followed] = await waitForEvents(page, "ButtonClicked");
  expect(followed).toMatchObject({ actor: "student", data: { id: "followRainButton", label: "Follow water droplet" } });
  await expect(follow).toHaveText("Stop following");
  await expect.poll(() => modelFrame(page)!.evaluate(() => Boolean((window as any).APP.spotlightAgent))).toBe(true);
  await follow.click();
  const clicks = await waitForEvents(page, "ButtonClicked", 2);
  expect(clicks[1]).toMatchObject({ data: { id: "followRainButton", label: "Stop following" } });

  // Stop, as the student.
  await play.click();
  const [stopped] = await waitForEvents(page, "StoppedModel");
  expect(stopped).toMatchObject({ actor: "student", data: { rainProbability: 0.5, template: "state/low-res/water-table-low.json" } });
  await expect(follow).toBeDisabled();

  // The starting water level: High. The model reloads (ReloadedModel with the new
  // template), then PulldownChanged, as Lab logged them.
  await shell.locator("#templatePulldown select").selectOption({ label: "High" });
  const [reloaded] = await waitForEvents(page, "ReloadedModel");
  const [changed] = await waitForEvents(page, "PulldownChanged");
  expect(reloaded).toMatchObject({ actor: "student", data: { rainProbability: 0.5, template: "state/low-res/water-table-high.json" } });
  expect(changed).toMatchObject({
    actor: "student",
    data: { id: "templatePulldown", selected: "High", label: "Starting Water Level", property: "template", value: "state/low-res/water-table-high.json" },
  });
  expect(changed!.seq).toBeGreaterThan(reloaded!.seq);
  await waitForModel(page, 2);
  expect(await modelFrame(page)!.evaluate(() => (window as any).APP.template)).toBe("state/low-res/water-table-high.json");

  // The rain slider, dragged to its right end with the mouse.
  const slider = shell.locator("#rainSlider input");
  const box = (await slider.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.75, box.y + box.height / 2, { steps: 5 });
  await page.mouse.move(box.x + box.width + 20, box.y + box.height / 2, { steps: 5 });
  await page.mouse.up();
  const [slid] = await waitForEvents(page, "SliderChanged");
  expect(slid).toMatchObject({ actor: "student", data: { id: "rainSlider", property: "rainProbability", startVal: 0.5, minVal: 0.5, maxVal: 1, endVal: 1 } });
  expect(Object.keys(slid!.data).sort()).toEqual(["endVal", "id", "maxVal", "minVal", "property", "startVal", "time"]);
  await expect.poll(() => modelFrame(page)!.evaluate(() => (window as any).APP.rainProbability)).toBe(1);

  // Start again, then Reset while running: ReloadedModel and no StoppedModel (Lab's reload).
  await play.click();
  await waitForEvents(page, "StartedModel", 2);
  await shell.locator("#playback .reset").click();
  const reloads = await waitForEvents(page, "ReloadedModel", 2);
  expect(reloads[1]).toMatchObject({ actor: "student", data: { rainProbability: 1, template: "state/low-res/water-table-high.json" } });
  await waitForModel(page, 3);
  expect((await studentEvents(page)).filter((e) => e.name === "StoppedModel")).toHaveLength(1);
  await expect(follow).toBeDisabled();
  await expect(follow).toHaveText("Follow water droplet");

  const entries = await record(page);
  expect(entries.find((e) => e.kind === "session")?.sim).toBe("lab");
  expect(entries.filter((e) => e.kind === "student-event" && e.actor !== "student")).toEqual([]);
  const keys = await page.evaluate(() => Object.keys(localStorage));
  expect(keys.some((k) => k.startsWith("hazbot.evidence.lab.v1."))).toBe(true);
  console.log("L0-BOOT a2p5", JSON.stringify((await studentEvents(page)).map((e) => [e.name, e.data])));
  await saveFixture(page, "a2p5");
});

test("a3p2 (permeability): no pulldown; Start, follow and Stop are recorded with rain only", async ({ page }) => {
  test.setTimeout(600_000);
  await boot(page, "a3p2", "water-permeability");
  const shell = page.frameLocator(SIM);
  await expect(shell.locator("#templatePulldown")).toHaveCount(0);
  const follow = shell.locator("#followRainButton button");
  const play = shell.locator("#playback .play-pause");
  await expect(follow).toBeDisabled();
  expect(await modelFrame(page)!.evaluate(() => (window as any).APP.template)).toBe("state/low-res/permeability.json");

  await play.click();
  const [started] = await waitForEvents(page, "StartedModel");
  expect(started).toMatchObject({ kind: "student-event", actor: "student", data: { rainProbability: 0.5 } });
  // Plan 016, unit L6 (named by the orchestrator after L6's bail-out, 2026-12-07): L6a logs the span's seed
  // (was: ["rainProbability"]).
  expect(Object.keys(started!.data)).toEqual(["rainProbability", "seed"]);
  // Rain must have fallen before a droplet can be followed.
  await expect.poll(() => modelFrame(page)!.evaluate(() => (window as any).APP.rain.length as number), { timeout: 60_000 }).toBeGreaterThan(20);
  await follow.click();
  const [followed] = await waitForEvents(page, "ButtonClicked");
  expect(followed).toMatchObject({ actor: "student", data: { id: "followRainButton", label: "Follow water droplet" } });
  await play.click();
  const [stopped] = await waitForEvents(page, "StoppedModel");
  expect(stopped).toMatchObject({ actor: "student", data: { rainProbability: 0.5 } });
  expect((await record(page)).find((e) => e.kind === "session")?.sim).toBe("lab");
  console.log("L0-BOOT a3p2", JSON.stringify((await studentEvents(page)).map((e) => [e.name, e.data])));
  await saveFixture(page, "a3p2");
});
