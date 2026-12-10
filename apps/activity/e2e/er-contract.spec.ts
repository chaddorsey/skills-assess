// Plan 022, unit ER1: the tripwire for a moved Evolution Readiness pin (as
// upstream-contract.spec.ts is for wildfire). On `hawk-rabbit-evolution`, in our shell, everything
// the later units rely on in the library and the model must be there: the environment's event
// names (the shell's event log, K8), its step delay (K10's ticks), pixi's version (the sprites,
// 7.1), the model's fields, and iframe-phone's endpoint (the host handshake, K8). Each check is
// soft and names what it looked for, so one run lists everything that moved. One page load; no
// press.
import { expect, test } from "../../../tools/e2e/fixtures";

const ID = "hawk-rabbit-evolution";
const EVENTS = ["START", "STOP", "STEP", "RESET", "AGENT_ADDED", "AGENT_EATEN", "SEASON_CHANGED", "USER_REMOVED_AGENTS"];
const MODEL_FIELDS = ["env", "interactive", "rabbitSpecies", "hawkSpecies", "plantSpecies"];

test(`upstream contract: the library's and the model's surface on ${ID}`, async ({ page, networkGuard }) => {
  await page.goto(`/sim/evolution-readiness/index.html?model=${ID}&seed=7`);
  await page.waitForFunction(() => Boolean((window as any).model?.env), null, { timeout: 60_000 });

  const facts = await page.evaluate(() => {
    const w = window as any;
    const Environment = w.require("models/environment");
    return {
      eventKeys: Object.keys(Environment?.EVENTS ?? {}),
      delay: Environment?.DEFAULT_RUN_LOOP_DELAY,
      pixi: w.PIXI?.VERSION,
      modelKeys: Object.keys(w.model ?? {}).filter((k) => w.model[k] !== undefined && w.model[k] !== null),
      endpoint: typeof w.iframePhone?.getIFrameEndpoint,
    };
  });

  for (const key of EVENTS) {
    expect.soft(facts.eventKeys, `require('models/environment').EVENTS has ${key}`).toContain(key);
  }
  expect.soft(facts.delay, "Environment.DEFAULT_RUN_LOOP_DELAY === 54.5").toBe(54.5);
  expect.soft(facts.pixi, 'PIXI.VERSION === "v2.2.9"').toBe("v2.2.9");
  for (const field of MODEL_FIELDS) {
    expect.soft(facts.modelKeys, `window.model has ${field}`).toContain(field);
  }
  expect.soft(facts.endpoint, "iframePhone.getIFrameEndpoint is a function").toBe("function");
  expect(networkGuard.violations, "requests outside localhost and Google Fonts").toEqual([]);
});
