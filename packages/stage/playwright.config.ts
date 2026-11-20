import { defineConfig } from "@playwright/test";
import { CHROME_USE } from "../../tools/e2e/fixtures";

// Specs import `test` from tools/e2e/fixtures (the network guard is automatic).
export default defineConfig({
  testDir: "./e2e",
  timeout: 60_000,
  expect: { timeout: 15_000 },
  workers: 1,
  reporter: "list",
  use: { ...CHROME_USE, baseURL: "http://localhost:5174" },
  webServer: {
    command: "npx vite --config vite.config.ts",
    url: "http://localhost:5174/",
    reuseExistingServer: false,
    timeout: 60_000,
  },
});
