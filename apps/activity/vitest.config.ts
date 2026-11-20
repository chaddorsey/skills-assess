import { defineConfig } from "vitest/config";

// Unit tests live beside the source; the Playwright specs under e2e/ are not vitest's.
export default defineConfig({ test: { include: ["src/**/*.test.ts"] } });
