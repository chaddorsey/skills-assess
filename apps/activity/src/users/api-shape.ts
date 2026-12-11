// Plan 029, unit DU2 (docs/completion/029-DU2.md, "The API"): what the page and the shared backing's server agree on.
// Imported by both sides (users/shared.ts, users/choose.ts in the page; users/server/api.ts on the dev server); it has
// no imports, so the page never loads anything of the server.
export const DEMO_USERS_API = "hazbot-demo-users";
export const DEMO_USERS_API_VERSION = 1;
// Every route is under this; `GET /api/users` is the health probe.
export const API_BASE = "/api/users";
