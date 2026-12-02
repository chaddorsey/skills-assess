import { defineConfig } from "vitest/config";

// Only the replay runner (src/sims/reporting-replay/replay.run.ts); `npm run replay`.
export default defineConfig({ test: { include: ["src/sims/reporting-replay/replay.run.ts"], reporters: ["dot"] } });
