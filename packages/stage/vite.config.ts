import { defineConfig, type Plugin } from "vite";
import { fileURLToPath } from "node:url";
import { createReadStream, statSync } from "node:fs";
import { extname, join, normalize, sep } from "node:path";

const ASSETS = fileURLToPath(new URL("../../assets/", import.meta.url));
const TYPES: Record<string, string> = {
  ".glb": "model/gltf-binary",
  ".json": "application/json",
  ".png": "image/png",
  ".jpg": "image/jpeg",
};

// Unit F2: the family test page (test-page/family.html) loads characters from
// the repository's assets/ folder, read-only, at /assets/... (GET and HEAD
// only, nothing outside assets/). Hazbot is served the same way, at
// /assets/hazbot/....
function repoAssets(): Plugin {
  return {
    name: "hazbot-repo-assets",
    configureServer(server) {
      server.middlewares.use("/assets", (req, res, next) => {
        if (req.method !== "GET" && req.method !== "HEAD") return next();
        const path = decodeURIComponent((req.url ?? "/").split("?")[0]!);
        const file = normalize(join(ASSETS, path));
        if (!file.startsWith(ASSETS) || file.includes(`${sep}..${sep}`)) return next();
        let size: number;
        try {
          const st = statSync(file);
          if (!st.isFile()) return next();
          size = st.size;
        } catch {
          return next();
        }
        res.setHeader("Content-Type", TYPES[extname(file)] ?? "application/octet-stream");
        res.setHeader("Content-Length", String(size));
        res.setHeader("Cache-Control", "no-store");
        if (req.method === "HEAD") return void res.end();
        createReadStream(file).pipe(res);
      });
    },
  };
}

// Serves the bare test pages (test-page/) with the stage's public assets
// (placeholder.glb, placeholder-clips.json, font.json) at the site root.
export default defineConfig({
  root: fileURLToPath(new URL("./test-page", import.meta.url)),
  publicDir: fileURLToPath(new URL("./public", import.meta.url)),
  server: { port: Number(process.env.STAGE_PORT ?? 5174), strictPort: true, host: "localhost" },
  logLevel: "warn",
  plugins: [repoAssets()],
});
