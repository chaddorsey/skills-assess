// The `test` every Playwright spec in this repository imports instead of
// Playwright's own. It installs the network guard automatically (plan K10) and
// fails any test that made a request outside localhost and Google Fonts.
import { expect, test as base } from "@playwright/test";
import { installNetworkGuard, type NetworkGuard } from "./network-guard";

export const test = base.extend<{ networkGuard: NetworkGuard }>({
  networkGuard: [
    async ({ context }, use) => {
      const guard = await installNetworkGuard(context);
      await use(guard);
      expect(guard.violations, "requests outside localhost and Google Fonts").toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };

// System Google Chrome: Playwright's bundled Chromium is not installed on this
// machine. SwiftShader keeps pixel tests independent of the GPU.
export const CHROME_USE = {
  channel: "chrome" as const,
  viewport: { width: 1280, height: 800 },
  launchOptions: {
    args: (process.env.HAZBOT_GL ?? "--use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist").split(" "),
  },
};
