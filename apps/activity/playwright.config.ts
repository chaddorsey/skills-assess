import { defineConfig } from "@playwright/test";
import { CHROME_USE } from "../../tools/e2e/fixtures";

// Specs import `test` from tools/e2e/fixtures (the network guard is automatic).
// A load of the simulation takes about a minute in headless Chrome
// (docs/spikes/2026-walking-skeleton.md), hence the long timeouts.
// HAZBOT_PORT lets parallel worktrees run their own server (default 5173).
const PORT = Number(process.env.HAZBOT_PORT ?? 5173);

export default defineConfig({
  testDir: "./e2e",
  timeout: 600_000,
  expect: { timeout: 15_000 },
  workers: 2,
  reporter: "list",
  use: { ...CHROME_USE, baseURL: `http://localhost:${PORT}` },
  webServer: {
    command: `npx vite --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}/`,
    // Default: start a fresh server. HAZBOT_REUSE_SERVER=1 uses one already on the port
    // (for example the owner's own `npm run dev`).
    reuseExistingServer: process.env.HAZBOT_REUSE_SERVER === "1",
    timeout: 60_000,
  },
});
