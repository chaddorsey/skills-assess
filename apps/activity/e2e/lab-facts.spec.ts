// Plan 016, unit L4 (section 6b.3, done-when): the Lab's facts member on a guided Lab page, with `facts=1`.
//
//  1. a3p2: the student (this spec, pressing the shell's own Start/Pause) starts the model and pauses it; the model is
//     then advanced by its own animator's step (`APP.anim.step()`, as L0's `lab-measure` did) 295 times while stopped;
//     the student starts it again, and the page's periodic read records the ST-F-035 moment; the student pauses it, and
//     the page records a pause read. Asserted: a `time-course` entry with `sim: "lab"` whose pavement standing count is
//     greater than its farm standing count, and `window.__hazbot.labFacts.facts()` reports the ST-F-035 moment. The
//     numbers are printed (`L4-READ` lines) for the completion note.
//  2. a2p5 with `facts=1` (and the starter's switches, drafts shown): the page mounts with no `pageerror`, the Lab's
//     facts mount exists, flood's refuses nothing, and the words box offers the Lab's draft starter words.
//
// The model never ends on its own (016-L0.md); nothing waits for it to. Every wait has an explicit timeout; each
// test's timeout is at most 5 minutes.
import type { Frame, Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const TEST_MS = 300_000;
const LOAD_MS = 180_000;
const READ_MS = 60_000;

const modelFrame = (page: Page): Frame | undefined => page.frames().filter((f) => f.url().includes("/sim/lab/water/lab-embeddable.html")).at(-1);
const record = (page: Page): Promise<any[]> => page.evaluate(() => (window as any).__hazbot.record());
const labReads = async (page: Page): Promise<any[]> => (await record(page)).filter((e) => e.kind === "time-course" && e.sim === "lab");
const named = async (page: Page, name: string): Promise<number> => (await record(page)).filter((e) => e.kind === "student-event" && e.name === name).length;

async function boot(page: Page, query: string): Promise<void> {
  await page.goto(`/?${query}`, { timeout: LOAD_MS });
  await expect(page.locator(SIM)).toHaveCount(1, { timeout: LOAD_MS });
  await expect(page.frameLocator(SIM).locator("#interactive")).toHaveAttribute("data-connected", "1", { timeout: LOAD_MS });
  await expect
    .poll(
      async () =>
        (await modelFrame(page)?.evaluate(() => {
          const m = (window as any).APP;
          return Boolean(m && m.template && m.patches && m.patches.some((p: any) => p.type !== "sky"));
        })) ?? false,
      { timeout: LOAD_MS, intervals: [500] },
    )
    .toBe(true);
}

// The student's Start/Pause (the shell's own control), then the event in the record.
async function press(page: Page, name: "StartedModel" | "StoppedModel"): Promise<void> {
  const before = await named(page, name);
  await page.frameLocator(SIM).locator("#playback .play-pause").click({ timeout: 30_000 });
  await expect.poll(() => named(page, name), { timeout: 30_000, intervals: [250] }).toBe(before + 1);
}

test.use({ viewport: { width: 1440, height: 900 } });

test("a3p2: after 295 model steps, a Lab read with more water standing on the pavement than on the farm, and the ST-F-035 moment", async ({ page }) => {
  test.setTimeout(TEST_MS);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await boot(page, "sim=lab&page=a3p2&facts=1");
  expect(await page.evaluate(() => typeof (window as any).__hazbot.labFacts)).toBe("object");
  await press(page, "StartedModel");
  await press(page, "StoppedModel");
  // The pause read (the model barely ran: a few ticks).
  await expect.poll(async () => (await labReads(page)).filter((e) => e.readAt === "pause").length, { timeout: READ_MS, intervals: [250] }).toBe(1);
  // Advance the model by its own step while it is stopped, in five evaluations of 59 steps.
  const t0 = await modelFrame(page)!.evaluate(() => (window as any).APP.anim.ticks as number);
  for (let i = 0; i < 5; i++) {
    await modelFrame(page)!.evaluate(() => {
      const m = (window as any).APP;
      for (let k = 0; k < 59; k++) m.anim.step();
    });
  }
  const t1 = await modelFrame(page)!.evaluate(() => (window as any).APP.anim.ticks as number);
  console.log("L4-STEPS", JSON.stringify({ before: t0, after: t1 }));
  expect(t1 - t0).toBe(295);
  await press(page, "StartedModel");
  await expect.poll(async () => (await labReads(page)).filter((e) => e.readAt === "moment").length, { timeout: READ_MS, intervals: [250] }).toBe(1);
  await press(page, "StoppedModel");
  await expect.poll(async () => (await labReads(page)).filter((e) => e.readAt === "pause").length, { timeout: READ_MS, intervals: [250] }).toBe(2);
  const reads = await labReads(page);
  for (const e of reads) console.log("L4-READ", JSON.stringify(e));
  expect(reads.every((e) => e.actor === "activity")).toBe(true);
  expect(reads.some((e) => e.pavementStanding > e.farmStanding)).toBe(true);
  const facts = await page.evaluate(() => (window as any).__hazbot.labFacts.facts());
  console.log("L4-MOMENTS", JSON.stringify(facts.moments));
  expect(facts.moments.map((m: any) => [m.claim, m.condition, m.how, m.run])).toEqual([["ST-F-035", "pavement-standing-over-farm", "state-read", 1]]);
  console.log("L4-LOG", JSON.stringify(await page.evaluate(() => (window as any).__hazbot.labFacts.readLog())));
  expect(errors).toEqual([]);
});

test("a2p5: facts=1 mounts with no pageerror; the words box offers the Lab's draft starter words", async ({ page }) => {
  test.setTimeout(TEST_MS);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await boot(page, "sim=lab&page=a2p5&facts=1&starters=1&drafts=1");
  const state = await page.evaluate(() => ({
    labFacts: typeof (window as any).__hazbot.labFacts,
    factsRefused: (window as any).__hazbot.factsRefused ?? null,
    facts: (window as any).__hazbot.labFacts?.facts(),
  }));
  expect(state).toEqual({ labFacts: "object", factsRefused: null, facts: { sim: "lab", page: "a2p5", spans: [], moments: [] } });
  for (const words of ["the starting water level", "how much it rains", "the water table", "water standing on the ground"]) {
    await expect(page.locator("option", { hasText: words }), words).toHaveCount(1, { timeout: 30_000 });
  }
  await page.screenshot({ path: test.info().outputPath("lab-facts-a2p5-starter.png") });
  expect(errors).toEqual([]);
});
