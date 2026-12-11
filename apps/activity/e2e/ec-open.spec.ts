// Plan 023, unit EC9 (section 8 EC9; section 9 item 7; queue submission Q1): an open page of Evolution Readiness
// (a10p8, super-model-foxes-open) with the question written by the student (question=1, drafts=1; the form of
// cq1-question.spec.ts and ox3-relevance.spec.ts).
//
// The student types "What happens to the rabbits if I take away the foxes?" and presses Enter: the record holds one
// `question-set`, source "written"; the chips start pressed from the PROPOSED keyword table (rabbits, foxes, removed,
// as members.test.ts measures in Node); the student confirms them, and the latest entry carries those variables.
// Then the student adds foxes with the toolbar's own button and the record holds OrganismsAdded, actor "student".
import type { Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const LOAD_MS = 180_000;
// Plan 028, unit AP (named edit; was page=a10p8, ordered since AP): the open page a10p9 (the same model). NOT RUN.
const OPEN = "/?sim=evolution-readiness&page=a10p9&question=1&drafts=1";
const QUESTION = "What happens to the rabbits if I take away the foxes?";

const record = (page: Page): Promise<any[]> => page.evaluate(() => (window as any).__hazbot.record());
const sets = async (page: Page) => (await record(page)).filter((e) => e.kind === "question-set");

test.use({ viewport: { width: 1440, height: 900 } });

test("a10p9: a written question is recorded, its chips start from the keyword table, and the confirmation records them", async ({ page, networkGuard }) => {
  test.setTimeout(LOAD_MS + 60_000);
  await page.goto(OPEN);
  const sim = page.frameLocator(SIM);
  await expect(sim.locator('[data-testid="reset"]')).toHaveCount(1, { timeout: LOAD_MS });
  await expect(page.getByTestId("central-question")).toHaveAttribute("data-kind", "open", { timeout: 30_000 });
  const input = page.getByTestId("cq-input");
  await input.click();
  await input.fill(QUESTION);
  await input.press("Enter");
  await expect.poll(async () => (await sets(page)).length, { timeout: 30_000 }).toBe(1);
  expect((await sets(page))[0]).toMatchObject({ source: "written", text: QUESTION });
  const pressed = page.locator('[data-testid="cq-var"][aria-pressed="true"]');
  await expect.poll(async () => (await pressed.evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.variable))).sort(), { timeout: 30_000 }).toEqual(["foxes", "rabbits", "removed"]);
  await page.getByTestId("cq-vars-save").click();
  await expect.poll(async () => (await sets(page)).at(-1)?.variables, { timeout: 30_000 }).toEqual(["rabbits", "foxes", "removed"]);

  await sim.locator('[data-testid="add-foxes"]').click();
  await expect
    .poll(async () => (await record(page)).some((e) => e.kind === "student-event" && e.name === "OrganismsAdded" && e.actor === "student"), { timeout: 60_000 })
    .toBe(true);
  expect(networkGuard.violations).toEqual([]);
});
