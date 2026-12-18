// Plan 033, unit D1 (docs/completion/033-D1.md): which handler answers an `/api/...` request on the online host.
// `/api/guidance/...` goes to the guidance endpoints BEFORE the user store's catch-all sees it; everything else goes
// to the user store exactly as before (users/server/edge.ts answers its own routes and 404 for the rest).
// SERVER ONLY (imported by apps/activity/functions/api/[[route]].ts and by tests; never by the page).
import { createEdgeGuidanceApi, GUIDANCE_API_BASE, type GuidanceEnv, type GuidanceOptions } from "../guidance/server/edge";
import { chooserConfig, createChoose, type ChooseUpstream, type ChooserEnv } from "../guidance/server/choose";
import { createTurns, type UpstreamFetch } from "../guidance/server/turns";
import { createEdgeUsersApi, type EdgeOptions, type UsersEnv } from "../users/server/edge";

export type ApiEnv = UsersEnv & GuidanceEnv & ChooserEnv;

export function createApiRouter(o: { readonly users?: EdgeOptions; readonly guidance?: GuidanceOptions; readonly upstream?: UpstreamFetch; readonly chooserUpstream?: ChooseUpstream } = {}) {
  const users = createEdgeUsersApi(o.users);
  // Unit L1: `POST /api/guidance/turns` (guidance/server/turns.ts), the one route that can call ForeverLearning.
  // Unit C1: `POST /api/guidance/choose` (guidance/server/choose.ts), the one route that can call the stand-in's model.
  const turns = createTurns(o.upstream ? { fetch: o.upstream } : {});
  const choose = createChoose(o.chooserUpstream ? { fetch: o.chooserUpstream } : {});
  const guidance = createEdgeGuidanceApi({ ...o.guidance, chooser: chooserConfig, more: async (name, req, env, tools) => (await turns(name, req, env, tools)) ?? (await choose(name, req, env, tools)) });
  return (req: Request, env: ApiEnv): Promise<Response> => {
    const { pathname } = new URL(req.url);
    return pathname === GUIDANCE_API_BASE || pathname.startsWith(`${GUIDANCE_API_BASE}/`) ? guidance(req, env) : users(req, env);
  };
}
