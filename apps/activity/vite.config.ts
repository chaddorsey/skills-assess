import { defineConfig } from "vite";
import { fileURLToPath } from "node:url";

// The surface. The built simulation (scripts/build-sim.mjs) lives in
// public/sim/ and is served from this same origin at /sim/ (plan K1).
export default defineConfig({
  root: fileURLToPath(new URL(".", import.meta.url)),
  publicDir: "public",
  server: { host: "localhost", port: 5173, strictPort: true },
  preview: { host: "localhost", port: 5173, strictPort: true },
  // iframe-phone is CommonJS. Pre-bundle it up front so the dev server never
  // re-optimises and reloads the page while a test is mid-run.
  optimizeDeps: { include: ["iframe-phone"] },
});
