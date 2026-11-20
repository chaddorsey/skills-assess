import { defineConfig } from "@playwright/test";
import { CHROME_USE } from "../../tools/e2e/fixtures";

// Specs import `test` from tools/e2e/fixtures (the network guard is automatic).
// A load of the simulation takes about a minute in headless Chrome
// (docs/spikes/2026-walking-skeleton.md), hence the long timeouts.
export default defineConfig({
  testDir: "./e2e",
  timeout: 600_000,
  expect: { timeout: 15_000 },
  workers: 2,
  reporter: "list",
  use: { ...CHROME_USE, baseURL: "http://localhost:5173" },
  webServer: {
    command: "npx vite --port 5173 --strictPort",
    url: "http://localhost:5173/",
    // Default: start a fresh server. HAZBOT_REUSE_SERVER=1 uses one already on 5173
    // (for example the owner's own `npm run dev`).
    reuseExistingServer: process.env.HAZBOT_REUSE_SERVER === "1",
    timeout: 60_000,
  },
});
