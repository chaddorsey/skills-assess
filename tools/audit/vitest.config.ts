// Plan 020, unit PA0 (the path audit): a vitest configuration for the audit scripts under tools/audit/. They are
// REPORTS, not tests of the product: each prints what it measures to stdout (and to a JSON file under
// tools/audit/out/), and asserts nothing about the product's behaviour. Run from the repo root:
//   npx vitest run --config tools/audit/vitest.config.ts
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  root: fileURLToPath(new URL("../../apps/activity", import.meta.url)),
  test: { include: ["../../tools/audit/*.audit.ts"], testTimeout: 600_000 },
});
