// Plan 028, unit FX, fix 1 (the owner's D-fix-triads = yes, 2026-12-10; docs/completion/028-FX.md): triads on an
// Evolution Readiness page. Before the fix (docs/completion/028-BR.md, "Triads"), with `family=1&triads=1` on a1p3 every
// triad was refused ("proposal-sign: ST-E-001 is in no statement table of this page") and R-er-card's statement card was
// refused too, so the page showed no card at all.
//
// The student, on a1p3 with the EC9 review switches plus family=1 and triads=1: plants one seed, presses Play, waits
// until the model's date passes 10 and presses Pause (as ec-notebook.spec.ts). R-er-card then poses a statement of a1p3:
// the card appears (it is in the thinking region; no notebook here). The student answers Wonder with a prediction.
// Then a triad of a1p3 whose target is not the statement just posed is posed through the debug handle
// `__hazbot.triads.pose(id)`: evo has no situations row that poses a triad (its only row is R-er-card), and the handle is
// pose:triad's listed channel ("debug-handle", contracts POSE_TRIAD_MOVE), as flood-triads.spec.ts poses flood's. Three
// signs go up, the student clicks the first sign (the target), and the card opens with the target's words.
// Waits are on conditions. Pictures to docs/completion/028-FX-shots/ (ec-triads-*.png).
import type { Frame, Page } from "@playwright/test";
import { EVO_PROPOSED_STATEMENTS, EVO_TRIADS } from "@hazbot/contracts";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const FRAME_PATH = "/sim/evolution-readiness/index.html";
const LOAD_MS = 180_000;
const SHOTS = new URL("../../../docs/completion/028-FX-shots/", import.meta.url);
const URL_ON =
  "/?sim=evolution-readiness&page=a1p3&drafts=1&question=1&starters=1&glosses=1&claims=1&statements=1&facts=1&tiers=1&situations=1&family=1&triads=1";
const words = (id: string) => EVO_PROPOSED_STATEMENTS.find((s) => s.id === id)!.words;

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
  await page.screenshot({ path: new URL(`ec-triads-${name}.png`, SHOTS).pathname });
};

// Click sign `slot`'s hit area at its live centre (the boards bob; flood-triads.spec.ts).
async function pickSign(page: Page, slot: number) {
  await page.waitForFunction((s) => {
    const a = (window as any).__hazbot.family.hitAreas();
    return !!a && !!a[s];
  }, slot, { timeout: 120_000 });
  await page.waitForTimeout(300);
  const centre = await page.evaluate((s) => {
    const r = (window as any).__hazbot.family.hitAreas()[s];
    const x = r.x + r.w / 2;
    const y = r.y + r.h / 2;
    return { x, y, slot: (document.elementFromPoint(x, y) as HTMLElement | null)?.dataset.slot ?? null };
  }, slot);
  expect(centre.slot).toBe(String(slot));
  await page.mouse.click(centre.x, centre.y);
  await page.waitForFunction((s) => (window as any).__hazbot.family.picked() === s, slot, { timeout: 30_000 });
}

test.use({ viewport: { width: 1440, height: 900 } });

test("a1p3 with family=1&triads=1: R-er-card's card still appears, and a triad is posed, its target picked, its card opened", async ({ page, networkGuard }) => {
  test.setTimeout(LOAD_MS + 300_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(URL_ON);
  const sim = page.frameLocator(SIM);
  await expect(sim.locator('[data-testid="reset"]')).toHaveCount(1, { timeout: LOAD_MS });
  const frame = erFrame(page);
  await frame.waitForFunction(() => Boolean((window as any).model?.env), null, { timeout: LOAD_MS });
  expect(await page.evaluate(() => (window as any).__hazbot.triadsRefused ?? null)).toBeNull();
  await expect.poll(() => page.evaluate(() => Boolean((window as any).__hazbot.triads)), { timeout: 30_000 }).toBe(true);

  // 1. A seed, Play, Pause: R-er-card poses a statement of a1p3 and the card appears (was: refused with triads=1).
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
  const card = page.getByTestId("statement-card");
  await expect(card).toBeVisible();
  await expect(card.getByTestId("statement-card-text")).toHaveText(words(posed.statementId));
  await shot(page, "1-card");

  // 2. Wonder, with a prediction.
  await card.getByTestId("statement-wonder").click();
  for (const k of ["if", "then", "will", "because"]) await card.getByTestId(`statement-frame-${k}`).fill("more light");
  await card.getByTestId("statement-save-prediction").click();
  await expect.poll(async () => (await record(page)).find((e) => e.kind === "statement" && e.posedSeq === posed.seq)?.response ?? null, { timeout: 30_000 }).toBe("wonder");

  // 3. A triad of a1p3 whose target is not the statement just posed (TR-E-01: ST-E-001; TR-E-02: ST-E-002).
  const triad = EVO_TRIADS.find((t) => (t.id === "TR-E-01" || t.id === "TR-E-02") && t.target !== posed.statementId)!;
  expect(await page.evaluate((id) => (window as any).__hazbot.triads.whyNot(id), triad.id)).toBeNull();
  const res = await page.evaluate((id) => (window as any).__hazbot.triads.pose(id), triad.id);
  expect(res).toMatchObject({ ok: true, showing: { triad: triad.id } });
  expect(res.showing.signs.map((x: { statementId: string }) => x.statementId)).toEqual(triad.signs.map((x) => x.ref));
  await page.waitForFunction(() => ((window as any).__hazbot.family.hitAreas() ?? []).length === 3, null, { timeout: 120_000 });
  await shot(page, "2-signs");

  // 4. The student picks the first sign (the target): the card opens with its words.
  await pickSign(page, 0);
  await expect.poll(async () => (await record(page)).filter((e) => e.kind === "statement" && e.response === null && e.statementId === triad.target).length, { timeout: 30_000 }).toBe(1);
  await expect(page.getByTestId("statement-card-text")).toHaveText(words(triad.target));
  const support = (await record(page)).find((e) => e.kind === "support" && typeof e.decisionKey === "string" && e.decisionKey.startsWith(`${triad.id}:`));
  expect(support).toBeDefined();
  await shot(page, "3-target-card");

  expect(errors).toEqual([]);
  expect(networkGuard.violations).toEqual([]);
});
