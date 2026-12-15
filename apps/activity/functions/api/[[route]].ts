// Plan 032, unit CF1 (docs/completion/032-CF.md): the Pages Function answering /api/users (and, by this file's place,
// every other /api/... path, which it answers 404). The work is users/server/edge.ts; the bindings DB (D1) and PIECES
// (R2) are the Pages project's (docs/DEPLOY-CLOUDFLARE.md). Local: `npx wrangler pages dev` in apps/activity
// (apps/activity/wrangler.toml). Deployed: compiled into _worker.js by scripts/build-deploy.mjs.
import { createEdgeUsersApi, type UsersEnv } from "../../src/users/server/edge";

const api = createEdgeUsersApi();

export const onRequest = (context: { request: Request; env: UsersEnv }): Promise<Response> => api(context.request, context.env);
