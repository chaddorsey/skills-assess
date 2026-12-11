// Plan 028, unit PIC: the configuration that runs the one-off capture of the Evolution Readiness context slides'
// pictures (e2e/er-context-capture.skip.ts; docs/completion/028-PIC.md). Not part of any default run. From
// apps/activity, with a dev server on HAZBOT_PORT (default 5517) and the built simulation in
// public/sim/evolution-readiness (git-ignored; built by `npm run build:sim` or copied from a worktree that has it):
//   npx vite --port 5517 --strictPort &   then   npx playwright test --config=er-context-capture.config.ts
// One slide only: add `--grep "i2-3"` (the slide id). ER_CX_OUT=<dir> writes the pictures elsewhere.
// The decks seen in the app (docs/completion/028-PIC-shots/): CAP_MATCH=er-context-app-shots.skip.ts, same command.
import { defineConfig } from "@playwright/test";
import { CHROME_USE } from "../../tools/e2e/fixtures";

const PORT = Number(process.env.HAZBOT_PORT ?? 5517);
export default defineConfig({
  testDir: "./e2e",
  testMatch: process.env.CAP_MATCH ?? "er-context-capture.skip.ts",
  timeout: 300_000,
  workers: 1,
  reporter: "list",
  use: { ...CHROME_USE, baseURL: `http://localhost:${PORT}` },
});
