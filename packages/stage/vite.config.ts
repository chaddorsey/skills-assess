import { defineConfig } from "vite";
import { fileURLToPath } from "node:url";

// Serves the bare test page (test-page/) with the stage's public assets
// (placeholder.glb, placeholder-clips.json, font.json) at the site root.
export default defineConfig({
  root: fileURLToPath(new URL("./test-page", import.meta.url)),
  publicDir: fileURLToPath(new URL("./public", import.meta.url)),
  server: { port: 5174, strictPort: true, host: "localhost" },
  logLevel: "warn",
});
