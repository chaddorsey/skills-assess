import { defineConfig } from "@playwright/test";

const vite = (port: number) => ({
  command: `npx vite --config spikes/skeleton/vite.config.ts --port ${port}`,
  cwd: "../..",
  url: `http://localhost:${port}/index.html`,
  reuseExistingServer: false,
  timeout: 60_000,
});

export default defineConfig({
  testDir: ".",
  testMatch: "skeleton.spec.ts",
  timeout: 600_000,
  workers: 1,
  reporter: "list",
  use: {
    channel: "chrome",
    viewport: { width: 1280, height: 800 },
    launchOptions: { args: (process.env.HAZBOT_GL ?? "--use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist").split(" ") },
  },
  // 5180 hosts the page; 5181 serves the same files as a second origin.
  webServer: [vite(5180), vite(5181)],
});
