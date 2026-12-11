// Plan 020, unit WF4: runs only the WF4 evidence script (not a product test). From apps/activity:
//   npx vitest run --config ../../docs/completion/020-WF4-data/vitest.config.mts
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const here = fileURLToPath(new URL(".", import.meta.url));
export default defineConfig({ root: here, test: { include: ["wf4-demo.test.ts"] }, server: { fs: { strict: false } } });
