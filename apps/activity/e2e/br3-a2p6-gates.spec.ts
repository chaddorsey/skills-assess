// Plan 030 BR3 (docs/completion/030-BR3.md): a DIAGNOSTIC spec. On a2p6 in the browser (BR2's runs br2a, br2b) the
// flood situations held six candidates pending and decided none, where jsdom (src/features/arc-a2p6-reach.test.ts)
// decides them. This runs the same page twice, intro off and intro=1, with Heavy/Long runs alternating Low and High
// water, and logs after each run the chooser's per-candidate gates (`__hazbot.floodChooser.gates()`, read-only:
// engine/external/flood-scheduler.ts `gates`), its status and decisions. Bounded: 5 minutes a test, every wait bounded.
import { mkdirSync } from "node:fs";
import type { FrameLocator, Locator, Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";
import { clickAsStudent } from "../../../tools/e2e/pointer";

const SIM = '[data-testid="sim-frame"]';
const TEST_MS = 300_000;
const LOAD_MS = 90_000;
const STEP_MS = 10_000;
const RUN_POLL_MS = 75_000;
const SHOTS = new URL("../../../docs/completion/030-BR3-shots/", import.meta.url);
const url = (p: string, intro = true) => `/?sim=flooding-model&page=${p}&defaults=on${intro ? "&intro=1" : ""}`;
const note = (label: string, v: unknown) => console.log(`BR3 ${label} ${JSON.stringify(v)}`);

const h = <T>(page: Page, fn: string, ...args: unknown[]): Promise<T> =>
  page.evaluate(([f, a]) => {
    const path = (f as string).split(".");
    let target: any = (window as any).__hazbot;
    for (const p of path.slice(0, -1)) target = target?.[p];
    const fnv = target?.[path.at(-1)!];
    return typeof fnv === "function" ? fnv(...(a as unknown[])) : null;
  }, [fn, args] as const) as Promise<T>;
const record = async (page: Page): Promise<any[]> => (await h<any[]>(page, "record")) ?? [];
const events = async (page: Page, name: string) => (await record(page)).filter((e) => e.kind === "student-event" && e.name === name);
const decisions = async (page: Page): Promise<string[]> => ((await h<any[]>(page, "floodChooser.decisions")) ?? []).map((d) => `${d.decisionKey} ${d.outcome}${d.why ? `: ${d.why}` : ""}`);
const pointsSince = async (page: Page, seq: number): Promise<string[]> =>
  (await record(page)).filter((e) => e.seq > seq && e.kind === "action-dispatched" && e.action.type === "pointAt").map((e) => e.action.target.id);
const lastSeq = async (page: Page): Promise<number> => (await record(page)).at(-1)?.seq ?? 0;

async function clickCentre(page: Page, l: Locator): Promise<void> {
  await l.click({ trial: true, timeout: STEP_MS });
  const b = (await l.boundingBox({ timeout: STEP_MS }))!;
  await clickAsStudent(page, b.x + b.width / 2, b.y + b.height / 2);
}
async function slideTo(page: Page, sim: FrameLocator, testId: string, label: string): Promise<void> {
  const root = sim.locator(`[data-testid="${testId}"]`);
  const mark = (await root.locator(".MuiSlider-markLabel").filter({ hasText: new RegExp(`^${label}$`) }).first().boundingBox({ timeout: STEP_MS }))!;
  const rail = (await root.locator(".MuiSlider-rail").boundingBox({ timeout: STEP_MS }))!;
  await clickAsStudent(page, mark.x + mark.width / 2, rail.y + rail.height / 2);
}
async function pickStorm(page: Page, sim: FrameLocator, word: string): Promise<void> {
  await clickCentre(page, sim.locator('[data-testid="rain-duration-select"]'));
  await clickCentre(page, sim.getByRole("option", { name: word, exact: true }));
  await expect(sim.getByRole("option")).toHaveCount(0, { timeout: STEP_MS });
  await expect(sim.locator(".MuiBackdrop-root, .MuiPopover-root, .MuiMenu-root")).toHaveCount(0, { timeout: STEP_MS });
}
async function runToEnd(page: Page, sim: FrameLocator, rain: string, storm: string, water?: string): Promise<any> {
  if ((await events(page, "SimulationStarted")).length > 0) await clickCentre(page, sim.locator('[data-testid="restart-button"]'));
  await slideTo(page, sim, "rain-intensity", rain);
  if (water !== undefined) await slideTo(page, sim, "starting-water-level", water);
  await pickStorm(page, sim, storm);
  const before = (await events(page, "SimulationStarted")).length;
  await clickCentre(page, sim.locator('[data-testid="start-stop-button"]'));
  await expect.poll(async () => (await events(page, "SimulationStarted")).length, { timeout: STEP_MS * 3 }).toBe(before + 1);
  const start = (await events(page, "SimulationStarted")).at(-1)!;
  await expect.poll(async () => (await events(page, "SimulationEnded")).some((e) => e.seq > start.seq && e.data?.reason === "ByItself"), { timeout: RUN_POLL_MS, intervals: [1000] }).toBe(true);
  return start;
}
async function ready(page: Page, to: string, intro = true): Promise<FrameLocator> {
  await page.goto(url(to, intro), { timeout: LOAD_MS });
  const sim = page.frameLocator(SIM);
  await expect(sim.locator('[data-testid="start-stop-button"]')).toBeVisible({ timeout: LOAD_MS });
  await page.waitForFunction(() => (window as any).__hazbot?.bridge?.ready(), undefined, { timeout: LOAD_MS, polling: 1000 });
  const deck = page.getByTestId("context");
  if (await deck.waitFor({ state: "visible", timeout: 5_000 }).then(() => true, () => false)) {
    await page.getByTestId("context-start").click({ timeout: STEP_MS });
    await expect(deck).toHaveCount(0, { timeout: STEP_MS });
  }
  return sim;
}
// Answer the card on screen Agree; cite the latest run when the card offers its run picker (bounded throughout).
async function agreeOnCard(page: Page): Promise<string> {
  const card = page.getByTestId("statement-card");
  const agree = card.getByTestId("statement-agree");
  if (!(await agree.isVisible().catch(() => false)) || !(await agree.isEnabled().catch(() => false))) return "no card to answer";
  const id = (await record(page)).filter((e) => e.kind === "statement" && e.response === null).at(-1)?.statementId ?? null;
  await agree.click({ timeout: STEP_MS });
  const picker = card.getByTestId("statement-run");
  if (await picker.isVisible().catch(() => false)) {
    const values = await picker.locator("option").evaluateAll((os) => os.map((o) => (o as HTMLOptionElement).value).filter((v) => v !== ""));
    await picker.selectOption(values.at(-1)!, { timeout: STEP_MS });
    await card.getByTestId("statement-use-run").click({ timeout: STEP_MS });
    return `agreed ${id}, cited run ${values.at(-1)}`;
  }
  return `agreed ${id}, no picker`;
}

test.use({ viewport: { width: 1440, height: 900 } });

for (const intro of [false, true]) {
  test(`BR3 a2p6 gates, intro ${intro ? "on" : "off"}: four Heavy/Long runs, Low/High water`, async ({ page }) => {
    test.setTimeout(TEST_MS);
    mkdirSync(SHOTS, { recursive: true });
    const sim = await ready(page, "a2p6", intro);
    const tag = intro ? "on" : "off";
    note(`${tag} at load`, await page.evaluate(() => (window as any).__hazbot.floodChooser?.gates?.() ?? null));
    const waters = ["Low", "High", "Low", "High"];
    for (let k = 0; k < waters.length; k++) {
      await runToEnd(page, sim, "Heavy", "Long", waters[k]);
      await page.waitForTimeout(8_000);
      note(`${tag} run ${k + 1} gates`, await page.evaluate(() => (window as any).__hazbot.floodChooser?.gates?.() ?? null));
      note(`${tag} run ${k + 1} status`, await page.evaluate(() => (window as any).__hazbot.floodChooser?.status?.() ?? null));
      note(`${tag} run ${k + 1} decisions`, await decisions(page));
      note(`${tag} run ${k + 1} answer`, await agreeOnCard(page));
      await page.waitForTimeout(4_000);
    }
    await page.screenshot({ path: new URL(`01-a2p6-intro-${tag}.png`, SHOTS).pathname });
    expect(true).toBe(true);
  });
}
