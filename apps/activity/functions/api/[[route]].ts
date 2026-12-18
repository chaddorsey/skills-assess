// Plan 032, unit CF1 (docs/completion/032-CF.md): the Pages Function answering /api/users (and, by this file's place,
// every other /api/... path). Plan 033, unit D1 (docs/completion/033-D1.md): `/api/guidance/...` is answered by the
// guidance endpoints first (src/server/route.ts); every other path goes to the user store as before, which answers
// 404 for what it does not know. The bindings DB (D1) and PIECES (R2) are the Pages project's
// (docs/DEPLOY-CLOUDFLARE.md); the guidance variables and secrets are docs/DEPLOY-FOREVERLEARNING.md's. Local:
// `npx wrangler pages dev` in apps/activity (apps/activity/wrangler.toml). Deployed: compiled into _worker.js by
// scripts/build-deploy.mjs.
import { createApiRouter, type ApiEnv } from "../../src/server/route";

const api = createApiRouter();

export const onRequest = (context: { request: Request; env: ApiEnv }): Promise<Response> => api(context.request, context.env);
