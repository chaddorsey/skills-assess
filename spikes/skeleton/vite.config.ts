import { defineConfig } from "vite";
import { fileURLToPath } from "node:url";

// The built simulation is served from the host's own origin at /sim/.
export default defineConfig({
  root: fileURLToPath(new URL(".", import.meta.url)),
  publicDir: fileURLToPath(new URL("../../apps/activity/public", import.meta.url)),
  server: { strictPort: true, host: "localhost" },
  logLevel: "warn",
});
