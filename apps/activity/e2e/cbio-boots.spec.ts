// Plan 004, unit S12: Connected Bio loads by key and page, completes the LARA
// handshake with the existing host, and the student's moves reach the
// evidence record as student events named "<store>.<action>", with their
// arguments, `actor: "student"`. The student's moves come from patch
// `patches/connected-bio-spaces/0002-log-student-actions.patch` (an
// allow-list of state-tree actions); this spec is the first check that they
// arrive in a host page (docs/completion/S11.md, "Not verified").
//
// The test presses Connected Bio's controls as the student would; Hazbot
// presses nothing (plan 004, Boundaries). Every wait is on a rendered element
// or on the record, never on a time alone: the population page was
// unresponsive for about 30 s after load under machine load (CBIO §A.4). The
// one fixed duration is the metric's own 30 s of a running population.
//
// The network guard (tools/e2e/fixtures) fails a test on any request beyond
// localhost and Google Fonts.
//
// With HAZBOT_CBIO_FIXTURE=<path>, the breeding test writes the page's log
// stream (`window.__hazbot.events()`) there as JSONL, one `{name, data, at}`
// per line: that is how `fixtures/connected-bio-spaces/log-stream-breeding.jsonl`
// is captured from the local build.
import { writeFileSync } from "node:fs";
import type { Frame, Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const FRAME_PATH = "/sim/connected-bio-spaces/index.html";
const LOAD_MS = 600_000;
const FIXTURE_OUT = process.env.HAZBOT_CBIO_FIXTURE;

interface Entry {
  readonly seq: number;
  readonly kind: string;
  readonly name?: string;
  readonly data?: any;
  readonly actor?: string;
  readonly causeSeq?: number | null;
  readonly sim?: string;
}

const cbioFrame = (page: Page): Frame => {
  const frame = page.frames().find((f) => f.url().includes(FRAME_PATH));
  if (!frame) throw new Error("Connected Bio frame not found");
  return frame;
};

const record = (page: Page): Promise<Entry[]> => page.evaluate(() => (window as any).__hazbot.record());
const studentEvents = async (page: Page): Promise<Entry[]> =>
  (await record(page)).filter((e) => e.kind === "student-event");

// Waits until the record holds `count` student events named `name`, and returns them.
async function waitForEvents(page: Page, name: string, count = 1): Promise<Entry[]> {
  await expect
    .poll(async () => (await studentEvents(page)).filter((e) => e.name === name).length, { timeout: 300_000, intervals: [500] })
    .toBeGreaterThanOrEqual(count);
  return (await studentEvents(page)).filter((e) => e.name === name);
}

// Loads a page by key and page id and waits for a rendered control of the
// simulation (`ready`, a CSS selector inside the frame).
async function boot(page: Page, pageId: string, ready: string, extra = ""): Promise<void> {
  await page.goto(`/?sim=connected-bio-spaces&page=${pageId}${extra}`);
  const iframe = page.locator(SIM);
  await expect(iframe).toHaveCount(1);
  expect(await iframe.getAttribute("src")).toMatch(/^\/sim\/connected-bio-spaces\/index\.html\?%7B/);
  await expect(page.frameLocator(SIM).locator(ready)).toBeVisible({ timeout: LOAD_MS });
}

test("A2P1 (population) loads by key and page; Run then Pause records a play and a pause; 30 s of running adds no chart tick; Reset abandons nothing", async ({ page }) => {
  test.setTimeout(1_500_000);
  await boot(page, "a2p1", '[data-test="run-button"]');

  // The page's own parameters reach the simulation: A2P1 shows the population
  // space only and opens on it, so the population toolbar is rendered and the
  // breeding toolbar is not (CURRICULUM.md §1b: "P...", opens on populations).
  const frame = cbioFrame(page);
  await expect(page.frameLocator(SIM).locator('[data-test="pop-toolbar"]')).toHaveCount(1);
  await expect(page.frameLocator(SIM).locator('[data-test="breed-toolbar"]')).toHaveCount(0);

  // The existing LARA host completes the handshake: every hello answered.
  const messages = (await page.evaluate(() => (window as any).__hazbot.messages())) as { direction: string; type: string }[];
  const hellos = messages.filter((m) => m.direction === "in" && m.type === "hello");
  const inits = messages.filter((m) => m.direction === "out" && m.type === "initInteractive");
  expect(hellos.length).toBeGreaterThanOrEqual(1);
  expect(inits.length).toBe(hellos.length);

  // Run, as the student: one `populations.togglePlay`.
  const run = page.frameLocator(SIM).locator('[data-test="run-button"]');
  await run.click();
  const [play] = await waitForEvents(page, "populations.togglePlay", 1);
  expect(play).toMatchObject({ kind: "student-event", actor: "student", causeSeq: null, data: { path: "", args: [] } });

  // 30 s of a running population. Steps are counted from populations.js's own
  // DOM events (CBIO §4, option 2), read-only, to show the model really ran.
  await frame.evaluate(() => {
    (window as any).__s12steps = 0;
    document.addEventListener("environment-step", () => (window as any).__s12steps++);
  });
  const before = (await record(page)).length;
  const t0 = Date.now();
  await page.waitForTimeout(30_000);
  const during = (await record(page)).slice(before);
  const steps = await frame.evaluate(() => (window as any).__s12steps as number);
  const ranMs = Date.now() - t0;

  // Pause, as the student: a second `populations.togglePlay`.
  await run.click();
  const toggles = await waitForEvents(page, "populations.togglePlay", 2);
  expect(toggles.length).toBe(2);
  for (const e of toggles) expect(e).toMatchObject({ actor: "student", data: { path: "", args: [] } });

  // Reset, as the student: `populations.reset`, and no `abandoned` entry
  // (Connected Bio has no run lifecycle, K6).
  await page.frameLocator(SIM).locator('[data-test="reset-button"]').click();
  const [reset] = await waitForEvents(page, "populations.reset", 1);
  expect(reset).toMatchObject({ actor: "student", data: { path: "" } });

  const entries = await record(page);
  const session = entries.find((e) => e.kind === "session");
  expect(session?.sim).toBe("connected-bio-spaces");
  expect(entries.filter((e) => e.kind === "abandoned")).toEqual([]);
  // Stored under Connected Bio's own prefix, nothing under wildfire's.
  const keys = await page.evaluate(() => Object.keys(localStorage));
  expect(keys.some((k) => k.startsWith("hazbot.evidence.connected-bio-spaces.v1."))).toBe(true);
  expect(keys.some((k) => k.startsWith("hazbot.evidence.v1."))).toBe(false);

  const names = (list: readonly Entry[]) => list.filter((e) => e.kind === "student-event").map((e) => e.name);
  console.log(
    "S12-MEASURE",
    JSON.stringify({ hellos: hellos.length, inits: inits.length, ranMs, steps, duringEntries: during.length, duringNames: names(during), all: names(entries) }),
  );
  expect(steps, "the population model stepped while it ran").toBeGreaterThan(0);
  expect(during.filter((e) => e.name === "populations.addDataPoint" || (e.name ?? "").endsWith(".addDataPoint"))).toEqual([]);
  expect(during.length, "entries added during 30 s of a running population").toBeLessThan(20);
});

test("A11P2 (breeding): selecting a nest pair and pressing Breed records two student events with their arguments", async ({ page }) => {
  test.setTimeout(1_500_000);
  await boot(page, "a11p2", '[data-test="breed-button"]');
  await expect(page.frameLocator(SIM).locator('[data-test="nest-pair-background-image"]')).toHaveCount(6);
  const sim = page.frameLocator(SIM);
  await expect(sim.locator('[data-test="breed-toolbar"]')).toHaveCount(1);

  // A nest pair, as the student. A stacked-organism layer sits over the
  // pair's image and intercepts a real click (CBIO §2.3), hence `force`.
  await sim.locator('[data-test="nest-pair-background-image"]').first().click({ force: true });
  const [opened] = await waitForEvents(page, "breeding.setNestPairCurrentBreeding", 1);
  // Breed, inside the pair, as the student (its data-test is the wrong
  // `inspect-button`, so it is found by its container: CBIO §2.3).
  const breed = sim.locator(".breed-button-container button");
  await expect(breed).toBeVisible({ timeout: 120_000 });
  await breed.click();
  const [bred] = await waitForEvents(page, "breeding.breedLitter", 1);

  expect(opened).toMatchObject({ kind: "student-event", actor: "student", causeSeq: null, data: { path: "" } });
  expect(Array.isArray(opened!.data.args)).toBe(true);
  expect(opened!.data.args).toHaveLength(1);
  expect(typeof opened!.data.args[0]).toBe("string");
  expect(bred).toMatchObject({ kind: "student-event", actor: "student", causeSeq: null, data: { path: "", args: [] } });
  expect(bred!.seq).toBeGreaterThan(opened!.seq);

  const events = (await page.evaluate(() => (window as any).__hazbot.events())) as { name: string; data?: unknown; at: number }[];
  console.log("S12-BREEDING", JSON.stringify({ events: events.map((e) => e.name), opened: opened!.data, bred: bred!.data }));
  if (FIXTURE_OUT) writeFileSync(FIXTURE_OUT, events.map((e) => JSON.stringify(e)).join("\n") + "\n");
});

test("the inspector's Runs tab shows the empty-state line, and engine=causal is refused", async ({ page }) => {
  test.setTimeout(1_500_000);
  await boot(page, "a2p1", '[data-test="run-button"]', "&inspect=1&engine=causal");
  const refused = await page.evaluate(() => (window as any).__hazbot.engineRefused);
  expect(refused).toBe('engine=causal is refused: the simulation "connected-bio-spaces" has no engine');
  await expect(page.getByTestId("thinking-save-think")).toHaveCount(0);
  await expect(page.getByTestId("inspector")).toBeVisible({ timeout: 60_000 });
  for (const tab of ["learner", "policy", "ladder"]) await expect(page.getByTestId(`inspector-tab-${tab}`)).toBeHidden();
  await page.getByTestId("inspector-tab-runs").click();
  await expect(page.getByTestId("inspector-runs-empty")).toHaveText("This simulation has no run lifecycle, so no runs are derived.");
});
