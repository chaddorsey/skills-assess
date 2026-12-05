// The `test` every Playwright spec in this repository imports instead of
// Playwright's own. It installs the network guard automatically (plan K10) and
// fails any test that made a request outside localhost and Google Fonts.
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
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

// ---- the browser ---------------------------------------------------------------------------
// System Google Chrome: Playwright's bundled Chromium is not installed on this
// machine. Conventions and measurements: tools/e2e/README.md and
// docs/completion/E2E-SPEED-2026-12-05.md.

// Apple silicon, asked of the hardware (not of this process, which may run under Rosetta).
const APPLE_SILICON = (() => {
  if (process.platform !== "darwin") return false;
  try {
    return execFileSync("/usr/sbin/sysctl", ["-n", "hw.optional.arm64"], { encoding: "utf8" }).trim() === "1";
  } catch {
    return false;
  }
})();

// The two renderers. Software (SwiftShader) draws the same pixels whatever the
// GPU; the GPU (ANGLE on Metal) is faster.
export const GL_ARGS = {
  software: "--use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist",
  gpu: "--use-angle=metal --ignore-gpu-blocklist",
} as const;
export type Renderer = keyof typeof GL_ARGS;

// Default: the GPU on Apple silicon (Metal is always there), software anywhere
// else. HAZBOT_RENDERER=software|gpu chooses for every spec; HAZBOT_GL (raw
// Chrome flags) overrides everything, as before.
const envRenderer = process.env.HAZBOT_RENDERER;
export const DEFAULT_RENDERER: Renderer = envRenderer === "software" || envRenderer === "gpu" ? envRenderer : APPLE_SILICON ? "gpu" : "software";

// On Apple silicon, Chrome is started through chrome-native.sh so that it runs
// as arm64 even when the shell that started the tests runs under Rosetta (a
// translated Chrome loaded a flood page 12 times slower). HAZBOT_NATIVE=0 turns
// this off.
const NATIVE_CHROME = APPLE_SILICON && process.env.HAZBOT_NATIVE !== "0" ? fileURLToPath(new URL("./chrome-native.sh", import.meta.url)) : undefined;

export function launchOptionsFor(renderer: Renderer): { args: string[]; executablePath?: string } {
  const args = (process.env.HAZBOT_GL ?? GL_ARGS[renderer]).split(" ");
  return NATIVE_CHROME ? { args, executablePath: NATIVE_CHROME } : { args };
}

export const CHROME_USE = {
  channel: "chrome" as const,
  viewport: { width: 1280, height: 800 },
  launchOptions: launchOptionsFor(DEFAULT_RENDERER),
};

// For a spec whose result depends on the exact pixels drawn: put
// `test.use(SOFTWARE_RENDERING);` near the top of the file, with the reason.
// HAZBOT_GL still overrides it.
export const SOFTWARE_RENDERING = { launchOptions: launchOptionsFor("software") };
