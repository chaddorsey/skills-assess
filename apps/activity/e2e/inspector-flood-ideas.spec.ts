// Plan 019, unit F8 (OD15, proceeding on the best guess "yes"): on flood the inspector's Ideas tab reads the flood
// curriculum's statements member. Flood has no engine, so Learner, Policy and Ladder stay absent; Ideas is offered.
// The spec loads the committed synthetic flood record fixtures/claims-map/claims-flood-synthetic.jsonl (ST-F-014 posed
// and answered "wonder" on a3p4, ST-F-027 posed and answered "agree" citing run 1 on a5p4) into the inspector and
// checks the Ideas tab lists both flood statements and files each answer under its flood node (K-LP-F-C7, K-LP-F-R4).
// The simulation is not run: the inspector mounts before the flood model's data is ready.
import { expect, test } from "../../../tools/e2e/fixtures";

const FIXTURE = new URL("../../../fixtures/claims-map/claims-flood-synthetic.jsonl", import.meta.url).pathname;

test.use({ viewport: { width: 1440, height: 900 } });

test("on flood the inspector offers the Ideas tab, which lists the flood statements of a loaded record", async ({ page }) => {
  test.setTimeout(300_000);
  await page.goto("/?sim=flooding-model&page=a3p4&inspect=1");
  await expect(page.getByTestId("inspector")).toBeVisible({ timeout: 240_000 });
  for (const t of ["learner", "policy", "ladder"]) await expect(page.getByTestId(`inspector-tab-${t}`)).toBeHidden();
  for (const t of ["record", "runs", "ideas"]) await expect(page.getByTestId(`inspector-tab-${t}`)).toBeVisible();

  await page.getByTestId("inspector-load-input").setInputFiles(FIXTURE);
  await expect(page.getByTestId("inspector-loaded-banner")).toContainText("claims-flood-synthetic.jsonl");
  await page.getByTestId("inspector-tab-ideas").click();
  const panel = page.getByTestId("inspector-panel-ideas");
  const posings = panel.getByTestId("inspector-ideas-posing");
  await expect(posings).toHaveCount(2);
  await expect(posings.nth(0)).toHaveAttribute("data-statement", "ST-F-014");
  await expect(posings.nth(1)).toHaveAttribute("data-statement", "ST-F-027");
  await expect(panel.getByTestId("inspector-ideas-note")).toHaveCount(0);
  const observed = panel.locator('[data-testid="inspector-ideas-node"][data-observed="true"]');
  await expect(observed).toHaveCount(2);
  await expect(observed.nth(0)).toHaveAttribute("data-node", "K-LP-F-C7");
  await expect(observed.nth(0)).toContainText("page a3p4; response; prediction; ST-F-014");
  await expect(observed.nth(1)).toHaveAttribute("data-node", "K-LP-F-R4");
  await expect(observed.nth(1)).toContainText("page a5p4; response; supports; ST-F-027");
});
