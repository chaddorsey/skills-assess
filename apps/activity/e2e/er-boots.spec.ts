// Plan 022, unit ER2: the Evolution Readiness simulations load by key and page in our host, inside
// our shell, complete the LARA handshake with the existing host, and the student's moves reach the
// evidence record as the shell's events (contracts ER_EVENTS, K8), `actor: "student"`.
//
// Measured (plan 022, ER2 "Done when"):
//  - at ?sim=evolution-readiness&page=hawk-rabbit-evolution the frame's src matches
//    ^/sim/evolution-readiness/index\.html\?model=hawk-rabbit-evolution; every hello is answered; the
//    session entry has sim "evolution-readiness"; storage is under hazbot.evidence.evolution-readiness.v1.;
//    pressing Play as the student records ModelStarted with actor "student"; 30 s of running adds 0
//    entries; each anchor that page's layout lists resolves to exactly one element;
//  - at page=dam-plants-rabbits, pressing Build Dam records exactly one ControlChanged with id
//    "build-button", and no entry named "Build Dam" (upstream's own log, removed by patch 0001).
// The third page, five-sunlight-one-plant (one seed planted, Play, Pause), is the third captured stream.
// Each page's anchors (the layout's `anchorsByModel`) are checked on all three.
//
// The test presses the simulation's controls as the student would; Hazbot presses nothing. Every wait
// is on a rendered element, the model's own state or the record, never on a time alone; the one fixed
// duration is the metric's own 30 s of a running model.
//
// With HAZBOT_ER_FIXTURE_DIR=<dir> (absolute, or relative to the repository root) each test writes the
// page's log stream (`window.__hazbot.events()`) to <dir>/log-stream-<page>.jsonl, one {name, data, at}
// per line: that is how fixtures/evolution-readiness/ is captured from the local build.
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { Frame, Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";
import { ER_ANCHORS_BY_MODEL } from "../src/sims/evolution-readiness/layout";

const REPO = fileURLToPath(new URL("../../../", import.meta.url));
const SIM = '[data-testid="sim-frame"]';
const FRAME_PATH = "/sim/evolution-readiness/index.html";
const LOAD_MS = 120_000;
const FIXTURE_DIR = process.env.HAZBOT_ER_FIXTURE_DIR ? path.resolve(REPO, process.env.HAZBOT_ER_FIXTURE_DIR) : null;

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
    .poll(async () => (await studentEvents(page)).filter((e) => e.name === name).length, { timeout: LOAD_MS, intervals: [250, 500] })
    .toBeGreaterThanOrEqual(count);
  return (await studentEvents(page)).filter((e) => e.name === name);
}

const erFrame = (page: Page): Frame => {
  const frame = page.frames().find((f) => f.url().includes(FRAME_PATH));
  if (!frame) throw new Error("Evolution Readiness frame not found");
  return frame;
};

// Loads a page by key and page id; checks the frame's src, the model's load (ModelLoaded in the record) and
// the handshake (every hello answered with initInteractive).
async function boot(page: Page, model: string): Promise<Frame> {
  await page.goto(`/?sim=evolution-readiness&page=${model}`);
  const iframe = page.locator(SIM);
  await expect(iframe).toHaveCount(1);
  expect(await iframe.getAttribute("src")).toMatch(new RegExp(`^/sim/evolution-readiness/index\\.html\\?model=${model}(&|$)`));
  const [loaded] = await waitForEvents(page, "ModelLoaded");
  expect(loaded).toMatchObject({ kind: "student-event", actor: "student", data: { model } });
  expect(typeof loaded!.data.build).toBe("string");
  const messages = (await page.evaluate(() => (window as any).__hazbot.messages())) as { direction: string; type: string; content?: any }[];
  const hellos = messages.filter((m) => m.direction === "in" && m.type === "hello");
  const inits = messages.filter((m) => m.direction === "out" && m.type === "initInteractive");
  expect(hellos.length).toBeGreaterThanOrEqual(1);
  expect(inits.length, "every hello answered").toBe(hellos.length);
  const frame = erFrame(page);
  await frame.waitForFunction(() => Boolean((window as any).model?.env), null, { timeout: LOAD_MS });
  return frame;
}

// Each anchor the page's layout lists resolves to exactly one element in the frame's document.
async function anchorsResolve(page: Page, model: keyof typeof ER_ANCHORS_BY_MODEL): Promise<void> {
  const sim = page.frameLocator(SIM);
  // The toolbar is built by the model's window.onload; its buttons are tagged by the shell.
  await expect(sim.locator('[data-testid="reset"]')).toHaveCount(1, { timeout: LOAD_MS });
  for (const id of ER_ANCHORS_BY_MODEL[model]) {
    await expect(sim.locator(`[data-testid="${id}"]`), `anchor ${id} on ${model}`).toHaveCount(1);
  }
}

async function sessionAndStorage(page: Page): Promise<void> {
  const session = (await record(page)).find((e) => e.kind === "session");
  expect(session?.sim).toBe("evolution-readiness");
  const keys = await page.evaluate(() => Object.keys(localStorage));
  expect(keys.some((k) => k.startsWith("hazbot.evidence.evolution-readiness.v1.")), keys.join(", ")).toBe(true);
}

async function saveFixture(page: Page, model: string): Promise<void> {
  if (!FIXTURE_DIR) return;
  const events = (await page.evaluate(() => (window as any).__hazbot.events())) as unknown[];
  mkdirSync(FIXTURE_DIR, { recursive: true });
  writeFileSync(path.join(FIXTURE_DIR, `log-stream-${model}.jsonl`), events.map((e) => JSON.stringify(e)).join("\n") + "\n");
}

test("hawk-rabbit-evolution loads by key and page; Play as the student records ModelStarted; 30 s of running adds no entry", async ({ page, networkGuard }) => {
  test.setTimeout(600_000);
  const frame = await boot(page, "hawk-rabbit-evolution");
  await sessionAndStorage(page);
  await anchorsResolve(page, "hawk-rabbit-evolution");

  // Play, as the student.
  await page.frameLocator(SIM).locator('[data-testid="play"]').click();
  const [started] = await waitForEvents(page, "ModelStarted");
  expect(started).toMatchObject({ kind: "student-event", actor: "student" });

  // 30 s of a running model: the model steps (its date rises) and the record gains nothing.
  const before = (await record(page)).length;
  const d0 = await frame.evaluate(() => (window as any).model.env.date as number);
  await page.waitForTimeout(30_000);
  const during = (await record(page)).slice(before);
  const d1 = await frame.evaluate(() => (window as any).model.env.date as number);
  console.log("ER2-RUN", JSON.stringify({ d0, d1, duringEntries: during.length, during: during.map((e) => [e.kind, e.name]) }));
  expect(d1, "the model stepped while it ran").toBeGreaterThan(d0);
  expect(during, "entries added during 30 s of running").toEqual([]);

  // Pause, as the student: ModelStopped by the student.
  await page.frameLocator(SIM).locator('[data-testid="pause"]').click();
  const [stopped] = await waitForEvents(page, "ModelStopped");
  expect(stopped).toMatchObject({ actor: "student", data: { by: "student" } });

  expect(networkGuard.violations, "requests outside localhost and Google Fonts").toEqual([]);
  await saveFixture(page, "hawk-rabbit-evolution");
});

test("dam-plants-rabbits: pressing Build Dam records exactly one ControlChanged build-button and no upstream 'Build Dam' entry", async ({ page, networkGuard }) => {
  test.setTimeout(600_000);
  await boot(page, "dam-plants-rabbits");
  await sessionAndStorage(page);
  await anchorsResolve(page, "dam-plants-rabbits");

  await page.frameLocator(SIM).locator('[data-testid="build-button"]').click();
  await waitForEvents(page, "ControlChanged");
  // Let anything else the press causes arrive: the dam sets the date to 182 synchronously in its handler.
  await expect.poll(() => erFrame(page).evaluate(() => (window as any).model.env.date as number), { timeout: 30_000 }).toBeGreaterThan(0);
  const entries = await record(page);
  const changed = entries.filter((e) => e.kind === "student-event" && e.name === "ControlChanged");
  expect(changed).toHaveLength(1);
  expect(changed[0]).toMatchObject({ actor: "student", data: { id: "build-button", value: "Build Dam" } });
  expect(entries.filter((e) => e.name === "Build Dam")).toEqual([]);
  console.log("ER2-DAM", JSON.stringify(entries.map((e) => [e.kind, e.name])));

  expect(networkGuard.violations, "requests outside localhost and Google Fonts").toEqual([]);
  await saveFixture(page, "dam-plants-rabbits");
});

test("five-sunlight-one-plant: one seed planted, Play, Pause, as the student", async ({ page, networkGuard }) => {
  test.setTimeout(600_000);
  const frame = await boot(page, "five-sunlight-one-plant");
  await sessionAndStorage(page);
  await anchorsResolve(page, "five-sunlight-one-plant");
  const sim = page.frameLocator(SIM);

  // The seed-pack button (the toolbar's button holding a picture) enters "add" mode; a click inside the top
  // flowerbox plants one seed. sunlight-flowerboxes leaves x 95..540, y 60..105 open (environments.json barriers);
  // (320, 82) in the model's coordinates, scaled to the canvas as drawn.
  await sim.locator("#environment .toolbar .button").filter({ has: sim.locator(":scope > img") }).first().click();
  const canvas = sim.locator("#environment canvas").first();
  const box = (await canvas.boundingBox())!;
  const width = await frame.evaluate(() => (window as any).model.env.width as number);
  const s = box.width / width;
  await canvas.click({ position: { x: 320 * s, y: 82 * s } });
  const [added] = await waitForEvents(page, "OrganismsAdded");
  expect(added).toMatchObject({ actor: "student", data: { species: expect.any(String), count: 1, button: "add-1" } });

  await sim.locator('[data-testid="play"]').click();
  await waitForEvents(page, "ModelStarted");
  await expect.poll(() => frame.evaluate(() => (window as any).model.env.date as number), { timeout: 30_000 }).toBeGreaterThan(10);
  await sim.locator('[data-testid="pause"]').click();
  const [stopped] = await waitForEvents(page, "ModelStopped");
  expect(stopped).toMatchObject({ actor: "student", data: { by: "student" } });

  expect(networkGuard.violations, "requests outside localhost and Google Fonts").toEqual([]);
  await saveFixture(page, "five-sunlight-one-plant");
});
