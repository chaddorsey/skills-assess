// Plan 020, unit CX1: the configuration that runs the one-off capture of the context slides' model pictures
// (e2e/cx1-capture.skip.ts; docs/completion/020-CX1.md, "How the model pictures were captured"). Not part of any
// default run. From apps/activity, with a dev server on HAZBOT_PORT (default 5291):
//   npx vite --port 5291 --strictPort &   then   npx playwright test --config=cx1-capture.config.ts
import { defineConfig } from "@playwright/test";
import { CHROME_USE } from "../../tools/e2e/fixtures";

const PORT = Number(process.env.HAZBOT_PORT ?? 5291);
export default defineConfig({
  testDir: "./e2e",
  testMatch: process.env.CAP_MATCH ?? "cx1-capture.skip.ts",
  timeout: 900_000,
  workers: 1,
  reporter: "list",
  use: { ...CHROME_USE, baseURL: `http://localhost:${PORT}` },
});
