// Plan 029, unit DU2 (docs/plans/2026-12-10-029-feat-demo-users-and-shared-records-plan.md, DU-D6): the shared
// backing's server, as part of the DEV server. A Vite plugin (vite.config.ts) that mounts users/server/api.ts on
// `/api/users`. `apply: "serve"`: it is not part of `vite build`, and nothing of it reaches a client bundle (the page
// speaks to it over HTTP only). `vite preview` and a static host have no API; the page's probe then fails and users
// fall back to this browser (users/choose.ts). The online host (plan 029 DU3) implements the same API.
//
// Where users are kept: `$HAZBOT_DEMO_USERS`, else `~/hazbot-data/demo-users/` (outside the repo; plan 029 boundary).
import type { Plugin, ViteDevServer } from "vite";
import { createDemoUsersApi, defaultDemoUsersRoot, type EntryChecks } from "./api";

export function demoUsersPlugin(): Plugin {
  return {
    name: "hazbot-demo-users",
    apply: "serve",
    configureServer(server: ViteDevServer) {
      const root = defaultDemoUsersRoot();
      let checks: Promise<EntryChecks> | null = null;
      const api = createDemoUsersApi({
        root,
        checks: () =>
          (checks ??= server.ssrLoadModule("/src/users/server/checks.ts").then((m) => m as unknown as EntryChecks).catch((e: unknown) => {
            checks = null;
            throw e;
          })),
      });
      server.config.logger.info(`  demo users (plan 029 DU2): /api/users, kept in ${root}`);
      server.middlewares.use((req, res, next) => void api(req, res, next));
    },
  };
}
