// Plan 028 (unit BR, docs/completion/028-BR.md): the notebook (plan 020 NB1, `notebook=1`) and the claim dock (plan 020
// CC1) on an Evolution Readiness activity page, a1p1 (five-sunlight-one-plant), with every switch the EC9 review URL
// carries plus notebook=1 and attach=1 (evo has no defaults profile, so each is in the URL; drafts=1 for its words).
//
// The student: sees the notebook with "My claims" open, turns to "My runs" and back; writes a claim and presses Save
// (a claim card, claim-1, in the list; one `thinking` entry); plants one seed in the top box, presses Play, waits until
// the model's date passes 10 and presses Pause (as ec-statements.spec.ts). The situations row R-er-card then poses one of
// a1p1's statements: the statement card is in the claim dock (not in the thinking region). The student answers Wonder
// with a prediction;
// then saves the run from the notebook's footer, and the notebook turns to "My runs" with one card on the shelf.
// Waits are on conditions; the spec reads the record and debug handles, never calls one to make anything happen.
// Pictures to docs/completion/028-BR-shots/ (ec-notebook-*.png).
import type { Frame, Page } from "@playwright/test";
import { EVO_PROPOSED_STATEMENTS } from "@hazbot/contracts";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const FRAME_PATH = "/sim/evolution-readiness/index.html";
const LOAD_MS = 180_000;
const SHOTS = new URL("../../../docs/completion/028-BR-shots/", import.meta.url);
const URL_ON =
  "/?sim=evolution-readiness&page=a1p1&drafts=1&question=1&starters=1&glosses=1&claims=1&statements=1&facts=1&tiers=1&situations=1&notebook=1&attach=1";
const TEXT = "The plant in the brightest box grows the most flowers.";
const A1P1 = EVO_PROPOSED_STATEMENTS.filter((s) => (s.pages as readonly string[]).includes("a1p1"));

const record = (page: Page): Promise<any[]> => page.evaluate(() => (window as any).__hazbot.record());
const erFrame = (page: Page): Frame => {
  const f = page.frames().find((x) => x.url().includes(FRAME_PATH));
  if (!f) throw new Error("Evolution Readiness frame not found");
  return f;
};
const eventSeq = async (page: Page, name: string): Promise<number | null> =>
  (await record(page)).find((e) => e.kind === "student-event" && e.name === name)?.seq ?? null;
const shot = async (page: Page, name: string) => {
  await page.mouse.move(2, 2);
  await page.screenshot({ path: new URL(`ec-notebook-${name}.png`, SHOTS).pathname });
};

test.use({ viewport: { width: 1440, height: 900 } });

test("a1p1: the notebook holds the student's claim and saved run, and the posed statement card sits in the claim dock", async ({ page, networkGuard }) => {
  test.setTimeout(LOAD_MS + 300_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(URL_ON);
  const sim = page.frameLocator(SIM);
  await expect(sim.locator('[data-testid="reset"]')).toHaveCount(1, { timeout: LOAD_MS });
  const frame = erFrame(page);
  await frame.waitForFunction(() => Boolean((window as any).model?.env), null, { timeout: LOAD_MS });

  // 1. The notebook, Claims open; Runs and back.
  const notebook = page.getByTestId("notebook");
  await expect(notebook).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId("claim-dock")).toHaveCount(1);
  expect(await page.evaluate(() => (window as any).__hazbot.notebookRefused ?? null)).toBeNull();
  expect(await page.evaluate(() => (window as any).__hazbot.claimCardsRefused ?? null)).toBeNull();
  await expect.poll(() => page.evaluate(() => (window as any).__hazbot.notebook.status().tab)).toBe("claims");
  await page.getByTestId("notebook-tab-runs").click();
  await expect.poll(() => page.evaluate(() => (window as any).__hazbot.notebook.status().tab)).toBe("runs");
  await page.getByTestId("notebook-tab-claims").click();
  await expect.poll(() => page.evaluate(() => (window as any).__hazbot.notebook.status().tab)).toBe("claims");
  await shot(page, "01-open");

  // 2. A claim, saved: a card in the list, one thinking entry.
  await page.getByTestId("flood-words-text").fill(TEXT);
  await page.getByTestId("flood-words-save").click();
  const card = page.locator('[data-testid="claim-card"][data-claim="claim-1"]');
  await expect(card).toBeVisible();
  await expect(card.getByTestId("claim-text")).toHaveText(TEXT);
  await expect(page.getByTestId("flood-words-text")).toHaveValue("");
  const thinking = (await record(page)).filter((e) => e.kind === "thinking" && e.claim === "claim-1");
  expect(thinking).toHaveLength(1);
  expect(thinking[0]).toMatchObject({ rung: "a1p1", text: TEXT, version: 1 });
  await shot(page, "02-claim");

  // 3. A seed, Play, Pause: the posed statement card is in the dock.
  await sim.locator('[data-testid="add-seeds"]').click();
  const canvas = sim.locator("#environment canvas").first();
  const box = (await canvas.boundingBox())!;
  const width = await frame.evaluate(() => (window as any).model.env.width as number);
  const s = box.width / width;
  await canvas.click({ position: { x: 320 * s, y: 82 * s } });
  await expect.poll(() => eventSeq(page, "OrganismsAdded"), { timeout: 30_000 }).not.toBeNull();
  await sim.locator('[data-testid="play"]').click();
  await expect.poll(() => eventSeq(page, "ModelStarted"), { timeout: 30_000 }).not.toBeNull();
  await expect.poll(() => frame.evaluate(() => (window as any).model.env.date as number), { timeout: 60_000 }).toBeGreaterThan(10);
  await sim.locator('[data-testid="pause"]').click();
  await expect.poll(() => eventSeq(page, "ModelStopped"), { timeout: 30_000 }).not.toBeNull();
  await expect.poll(async () => (await record(page)).filter((e) => e.kind === "statement" && e.response === null).length, { timeout: 60_000, intervals: [500] }).toBe(1);
  const posed = (await record(page)).find((e) => e.kind === "statement" && e.response === null)!;
  const words = A1P1.find((r) => r.id === posed.statementId)?.words;
  expect(words).toBeDefined();
  const docked = page.locator('[data-testid="claim-dock"] > [data-testid="statement-card"]');
  await expect(docked).toBeVisible();
  await expect(docked.getByTestId("statement-card-text")).toHaveText(words!);
  expect(await page.getByTestId("thinking-region").locator('[data-testid="statement-card"]').count()).toBe(0);
  await shot(page, "03-docked");

  // 4. Wonder, with a prediction in the card's sentence frame (as flood-signs.spec.ts).
  await docked.getByTestId("statement-wonder").click();
  for (const k of ["if", "then", "will", "because"]) await docked.getByTestId(`statement-frame-${k}`).fill("more light");
  await docked.getByTestId("statement-save-prediction").click();
  await expect.poll(async () => (await record(page)).find((e) => e.kind === "statement" && e.posedSeq === posed.seq)?.response ?? null, { timeout: 30_000 }).toBe("wonder");
  await shot(page, "04-answered");

  // 5. The run saved from the footer: the notebook turns to My runs, one card on the shelf.
  await page.getByTestId("saved-runs-save-run").click();
  await expect.poll(async () => (await record(page)).filter((e) => e.kind === "saved").length, { timeout: 30_000 }).toBe(1);
  await expect.poll(() => page.evaluate(() => (window as any).__hazbot.notebook.status().tab)).toBe("runs");
  await expect(page.getByTestId("saved-runs-shelf").locator('[data-testid="saved-card"]')).toHaveCount(1);
  await shot(page, "05-saved");

  expect(errors).toEqual([]);
  expect(networkGuard.violations).toEqual([]);
});
