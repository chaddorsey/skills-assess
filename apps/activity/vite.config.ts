import { defineConfig } from "vite";
import { fileURLToPath } from "node:url";
import { demoUsersPlugin } from "./src/users/server/plugin";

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
  // Plan 019, unit G6: the researcher dashboard is a second, separate entry (dashboard.html). The activity page
  // (index.html) neither imports nor links to it; only the dashboard reaches the reporting layer.
  // (Since 2026-12-10, on the owner's instruction: the activity page's turned-up corner links to summary.html, and the
  // page starts the reporting layer's worker for a count of new evidence; docs/completion/evidence-signal.md.)
  build: {
    rollupOptions: {
      input: {
        main: fileURLToPath(new URL("./index.html", import.meta.url)),
        dashboard: fileURLToPath(new URL("./dashboard.html", import.meta.url)),
        // The summary view of the dashboard, for teachers and families (src/reporting/summary/).
        summary: fileURLToPath(new URL("./summary.html", import.meta.url)),
      },
    },
  },
  // Plan 019, unit AM1 (the plan's amendment "(the owner, 2026-12-11): the "About this model" modals"; the owner cleared
  // the module's pictures for product use, 2026-12-08; docs/completion/019-AM1.md): public/resource-media/ is committed
  // (its SOURCES.md lists every file) and a production build now carries it. The plugin "no-resource-media-in-build"
  // (R2), which deleted dist/resource-media after a build, is removed. Was: "public/resource-media/ holds the module
  // pictures copied for INTERNAL TESTING ONLY (scripts/copy-resource-media.mjs; gitignored; their licences are not
  // established). The dev server serves them; a production build never carries them."
  plugins: [
    // Plan 029, unit DU2: the demo users' shared backing (/api/users), on the dev server only (apply: "serve"; kept
    // in $HAZBOT_DEMO_USERS, else ~/hazbot-data/demo-users/, outside the repo). docs/completion/029-DU2.md.
    demoUsersPlugin(),
  ],
});
