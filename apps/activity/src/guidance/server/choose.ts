// Plan 033, unit C1 (docs/completion/033-C1.md): the chooser slot's server side. `POST /api/guidance/choose`.
//
// The page sends `{ learner, state, menu }` and nothing else: no prompt, no URL, no model, no header. The server
// takes from it only FACTS and IDS. The state packet is checked (its version, its weight, no claim text, every string
// a short plain value); each menu option is REBUILT from the catalog by its move id (guidance/menu.ts catalogOption),
// so the purposes and words a stand-in reads are our own catalog's and never text a page supplied.
//
// Which stand-in answers is the server's: CHOOSER_STANDIN is `openai`, or anything else for the scripted table
// (guidance/chooser.ts; no network, no ledger row).
//
// Gates for the OpenAI stand-in, in this order; each refusal makes ZERO upstream calls and writes NO ledger row:
//   1. the reviewer code (401, edge.ts requireReviewer)
//   2. the request's shape (400), its weight (413)
//   3. the live gate (503 `live-disabled`): CHOOSER_LIVE_ENABLED exactly `true`, a real key, exactly the one origin
//   4. the limits (429): the number of calls already counted, and a token limit already passed
// Then the ledger row (BEFORE the call), then ONE call: `POST /v1/chat/completions` with a strict JSON schema whose
// `choice` can only be an option id of this menu. A redirect is refused, never followed. The answer is checked against
// the menu again here (guidance/chooser.ts checkAnswer); anything else is `invalid`. Nothing here logs, and no
// response carries a header, the key, or the upstream's raw text.
//
// The stand-in is not the partner and is never called one.
import { CHOOSER_REASONS, SCRIPTED_CHOOSER, checkAnswer, scriptedChoice } from "../chooser";
import { MENU_VERSION, WAIT_OPTION, catalogOption, type Menu, type MenuOption } from "../menu";
import { STATE_MAX_BYTES, STATE_VERSION, type InvestigationState } from "../state";
import { HttpError, isAlias, readJson, requireReviewer, send, type GuidanceEnv, type GuidanceTools } from "./edge";

export const OPENAI_ORIGIN = "https://api.openai.com";
// Pinned from the key's own model list (GET /v1/models, 2026-12-18; docs/completion/033-C1.md): the current small
// "mini" chat model, by its dated id.
export const OPENAI_MODEL = "gpt-5.4-mini-2026-03-17";
export const OPENAI_CHOOSER = `openai-${OPENAI_MODEL}`;
// The owner named no ceiling (2026-12-18). Best guess, enforced here: at most 400 model calls in the goal, each at most
// 4,000 input and 600 output tokens. This route's share is 360 at the very most (the other 40 are unit N1's script's),
// and 20 unless CHOOSER_CALL_CAP says otherwise.
export const CHOOSER_CALL_CAP_DEFAULT = 20;
export const CHOOSER_CALL_CAP_MAX = 360;
export const MAX_INPUT_TOKENS = 4000;
export const MAX_OUTPUT_TOKENS = 600;
export const CHOOSE_BODY_CAP = 24 * 1024;
export const MENU_MAX_OPTIONS = 12;
export const CHOOSE_TIMEOUT_MS = 30_000;
export type ChooseUpstream = (url: string, init: { method: string; headers: Record<string, string>; body: string; redirect: "manual"; signal?: AbortSignal }) => Promise<Response>;

export interface ChooserEnv extends GuidanceEnv {
  readonly CHOOSER_STANDIN?: string;
  readonly CHOOSER_LIVE_ENABLED?: string;
  readonly OPENAI_API_KEY?: string;
  readonly OPENAI_BASE_URL?: string;
  readonly CHOOSER_CALL_CAP?: string;
}

const isRecord = (x: unknown): x is Record<string, unknown> => x !== null && typeof x === "object" && !Array.isArray(x);
const bytes = (s: string): number => new TextEncoder().encode(s).byteLength;

export const standinOf = (env: ChooserEnv): "scripted" | "openai" => (env.CHOOSER_STANDIN === "openai" ? "openai" : "scripted");
// Why this server may not call the model now, or null. A code, never a secret.
export function liveChooserProblem(env: ChooserEnv): "flag" | "key" | "origin" | null {
  if (env.CHOOSER_LIVE_ENABLED !== "true") return "flag";
  const key = env.OPENAI_API_KEY ?? "";
  if (key.length < 20 || !key.startsWith("sk-") || /your|placeholder|paste|example|xxxx|<|>|\s/i.test(key)) return "key";
  if ((env.OPENAI_BASE_URL ?? "") !== OPENAI_ORIGIN) return "origin";
  return null;
}
export const callCap = (env: ChooserEnv): number => {
  const n = Number(env.CHOOSER_CALL_CAP);
  return env.CHOOSER_CALL_CAP !== undefined && Number.isInteger(n) && n >= 0 ? Math.min(n, CHOOSER_CALL_CAP_MAX) : CHOOSER_CALL_CAP_DEFAULT;
};
// What the config endpoint may say about the chooser: nothing secret.
export const chooserConfig = (env: ChooserEnv): { standin: "scripted" | "openai"; available: boolean; chooser: string } => {
  const standin = standinOf(env);
  return { standin, available: standin === "scripted" || liveChooserProblem(env) === null, chooser: standin === "scripted" ? SCRIPTED_CHOOSER : OPENAI_CHOOSER };
};

// A string a state packet may hold: a short plain value (a setting such as "Medium Drought", an id, a code).
const PLAIN = /^[A-Za-z0-9 :_.#@/+=-]{0,80}$/;
function badString(x: unknown): string | null {
  if (typeof x === "string") return PLAIN.test(x) ? null : x;
  if (Array.isArray(x)) {
    for (const v of x) {
      const b = badString(v);
      if (b !== null) return b;
    }
    return null;
  }
  if (isRecord(x)) {
    for (const [k, v] of Object.entries(x)) {
      if (!PLAIN.test(k)) return k;
      const b = badString(v);
      if (b !== null) return b;
    }
  }
  return null;
}

// The state as it may be passed on, or the refusal.
function checkedState(x: unknown): InvestigationState {
  if (!isRecord(x) || x.version !== STATE_VERSION || !isRecord(x.task) || typeof x.task.simulation !== "string") throw new HttpError(400, "the state is not an investigation.state.v1 packet", { error: "state" });
  if (bytes(JSON.stringify(x)) > STATE_MAX_BYTES) throw new HttpError(413, `the state is over ${STATE_MAX_BYTES} bytes`, { error: "state-size" });
  // Learner words never go through this route: the claim-text opt-in is refused outright.
  if (Array.isArray(x.claims) && x.claims.some((c) => isRecord(c) && "text" in c)) throw new HttpError(400, "claim text is not accepted by this route", { error: "claim-text" });
  if (badString(x) !== null) throw new HttpError(400, "the state holds a string that is not a short plain value", { error: "state-text" });
  return x as unknown as InvestigationState;
}
// The menu REBUILT from the catalog: only each option's id, move and target are taken from the page.
function rebuiltMenu(x: unknown, sim: string): Menu {
  if (!isRecord(x) || x.version !== MENU_VERSION || !isAlias(x.request) || !Array.isArray(x.options)) throw new HttpError(400, "the menu is not a move-choice.v1 menu", { error: "menu" });
  if (x.options.length < 1 || x.options.length > MENU_MAX_OPTIONS) throw new HttpError(400, `a menu holds 1 to ${MENU_MAX_OPTIONS} options`, { error: "menu" });
  const options: MenuOption[] = [];
  const seen = new Set<string>();
  for (const [i, o] of x.options.entries()) {
    if (!isRecord(o) || typeof o.id !== "string" || typeof o.move !== "string") throw new HttpError(400, "a menu option has no id or move", { error: "menu" });
    if (seen.has(o.id)) throw new HttpError(400, "two options share an id", { error: "menu" });
    seen.add(o.id);
    if (i === 0) {
      if (o.id !== WAIT_OPTION.id || o.move !== "wait") throw new HttpError(400, "the first option is not wait", { error: "menu" });
      options.push(WAIT_OPTION);
      continue;
    }
    if (!/^o[a-z0-9]{1,16}$/.test(o.id)) throw new HttpError(400, "an option id is not an opaque id", { error: "menu" });
    const c = catalogOption(o.move, sim);
    if (c === null || (o.target ?? null) !== c.target) throw new HttpError(400, "a menu option is not a move of the catalog", { error: "unknown-move" });
    options.push({ id: o.id, move: c.entry.move, presenter: c.presenter, form: c.entry.form, purpose: c.purpose, target: c.target, ...(c.words ? { words: c.words } : {}) });
  }
  return { version: MENU_VERSION, request: x.request, options };
}

// The stand-in's standing instructions. Our own words; no taxonomy code, nothing about any partner.
export const CHOOSER_INSTRUCTIONS = [
  "You are standing in for a tutor beside a middle-school student who is running their own investigation in a science simulation.",
  "You are given `state`: plain facts about what the student has done so far on this page (runs and their settings, what was looked at, claims by id only, saved runs, a storyboard, help already given, and what could not be read). You are never given the student's own words.",
  "You are given `menu`: every move that could be put in front of the student right now. Each option has an id, who presents it, its form, a plain purpose, and for a worded move the exact words that would be shown.",
  "Decide what a good tutor would do at this moment. Choose exactly ONE option, or choose `wait`. Waiting is a full teaching decision, not a failure: the student leads the investigation, and most moments need nothing.",
  "Do not choose a move only because it is available. Prefer the least help that would serve the student's own purpose. Never try to give the student the answer.",
  "Reply with one JSON object and nothing else: `choice` is the id of one option exactly as written in the menu (or `wait`), and `reason` is the one category that best fits why.",
].join("\n");

// The request body the server builds. Exported so a test can see exactly what would be sent.
export function openAiBody(state: InvestigationState, menu: Menu): Record<string, unknown> {
  return {
    model: OPENAI_MODEL,
    store: false,
    reasoning_effort: "none",
    max_completion_tokens: MAX_OUTPUT_TOKENS,
    messages: [
      { role: "system", content: CHOOSER_INSTRUCTIONS },
      { role: "user", content: JSON.stringify({ state, menu }) },
    ],
    response_format: {
      type: "json_schema",
      json_schema: {
        name: "move_choice",
        strict: true,
        schema: {
          type: "object",
          additionalProperties: false,
          required: ["choice", "reason"],
          properties: { choice: { type: "string", enum: menu.options.map((o) => o.id) }, reason: { type: "string", enum: [...CHOOSER_REASONS] } },
        },
      },
    },
  };
}
// A deliberately high estimate of input tokens (two bytes a token), so the limit is refused before a call, not after.
export const estimatedInputTokens = (body: Record<string, unknown>): number => Math.ceil(bytes(JSON.stringify((body.messages as unknown[]) ?? [])) / 2);

export function createChoose(o: { readonly fetch?: ChooseUpstream; readonly newKey?: () => string } = {}) {
  const upstream: ChooseUpstream = o.fetch ?? ((url, init) => fetch(url, init));
  const newKey = o.newKey ?? (() => crypto.randomUUID());

  return async function choose(name: string, req: Request, env: ChooserEnv, tools: GuidanceTools): Promise<Response | null> {
    if (name !== "choose") return null;
    if (req.method !== "POST") throw new HttpError(405, "choose takes POST");
    requireReviewer(req, env);
    const body = await readJson(req, CHOOSE_BODY_CAP);
    if (!isRecord(body) || !isAlias(body.learner)) throw new HttpError(400, "the body is not { learner, state, menu }");
    const extra = Object.keys(body).filter((k) => !["learner", "state", "menu"].includes(k));
    if (extra.length > 0) throw new HttpError(400, "the body carries a field this endpoint does not take", { error: "unknown-field" });
    const state = checkedState(body.state);
    const menu = rebuiltMenu(body.menu, state.task.simulation);

    if (standinOf(env) === "scripted") {
      const a = scriptedChoice({ state, menu });
      return send(200, { ok: true, chooser: SCRIPTED_CHOOSER, outcome: "choice", choice: a.choice, reason: a.reason, requestId: null });
    }

    const why = liveChooserProblem(env);
    if (why !== null) throw new HttpError(503, "the live chooser is disabled on this server", { error: "live-disabled", why });
    const request = openAiBody(state, menu);
    if (estimatedInputTokens(request) > MAX_INPUT_TOKENS) throw new HttpError(413, "the request would pass the input token limit", { error: "token-limit", limit: MAX_INPUT_TOKENS });
    // The limits, from the ledger. A database without the chooser's columns cannot count: closed.
    let used: number;
    let over: number;
    try {
      used = (await env.DB.prepare("SELECT COUNT(*) AS n FROM guidance_ledger WHERE provider = 'openai'").first<{ n: number }>())?.n ?? 0;
      over = (await env.DB.prepare("SELECT COUNT(*) AS n FROM guidance_ledger WHERE provider = 'openai' AND (input_tokens > ? OR output_tokens > ?)").bind(MAX_INPUT_TOKENS, MAX_OUTPUT_TOKENS).first<{ n: number }>())?.n ?? 0;
    } catch {
      throw new HttpError(503, "the ledger cannot count chooser calls", { error: "live-disabled", why: "ledger" });
    }
    const cap = callCap(env);
    if (used >= cap) throw new HttpError(429, "the call limit is reached", { error: "call-cap", cap, used });
    if (over > 0) throw new HttpError(429, "a token limit was passed; no further call is made", { error: "token-limit" });
    // Counted BEFORE the call.
    const operation = `openai:${newKey()}`;
    await env.DB.prepare("INSERT INTO guidance_ledger (learner, operation, micro_usd, at, status, provider) VALUES (?, ?, 0, ?, 'reserved', 'openai')").bind(body.learner, operation, tools.now()).run();
    const settle = (status: string, http: number | null, requestId: string | null, input: number | null, output: number | null) =>
      env.DB.prepare("UPDATE guidance_ledger SET status = ?, http_status = ?, request_id = ?, input_tokens = ?, output_tokens = ? WHERE operation = ?").bind(status, http, requestId, input, output, operation).run();

    const ac = new AbortController();
    const timer = setTimeout(() => ac.abort(), CHOOSE_TIMEOUT_MS);
    let res: Response;
    try {
      res = await upstream(`${OPENAI_ORIGIN}/v1/chat/completions`, {
        method: "POST",
        headers: { Authorization: `Bearer ${env.OPENAI_API_KEY!}`, "Content-Type": "application/json", "User-Agent": "hazbot-experimental/1" },
        body: JSON.stringify(request),
        redirect: "manual",
        signal: ac.signal,
      });
    } catch {
      await settle("failed", null, null, null, null);
      throw new HttpError(502, "the model provider could not be reached", { error: "upstream", stage: "network" });
    } finally {
      clearTimeout(timer);
    }
    const requestId = res.headers.get("x-request-id");
    if (res.status >= 300 && res.status < 400) {
      await settle("failed", res.status, requestId, null, null);
      throw new HttpError(502, "the model provider answered with a redirect, which is refused", { error: "upstream", stage: "redirect", upstreamStatus: res.status, requestId });
    }
    let json: unknown = null;
    try {
      json = await res.json();
    } catch {
      /* not JSON: nothing of it is passed on */
    }
    if (res.status !== 200) {
      const code = isRecord(json) && isRecord(json.error) && typeof json.error.code === "string" ? json.error.code : null;
      await settle("failed", res.status, requestId, null, null);
      throw new HttpError(502, "the model provider refused", { error: "upstream", stage: "call", upstreamStatus: res.status, upstreamCode: code, requestId });
    }
    const usage = isRecord(json) && isRecord(json.usage) ? json.usage : {};
    const input = typeof usage.prompt_tokens === "number" ? usage.prompt_tokens : null;
    const output = typeof usage.completion_tokens === "number" ? usage.completion_tokens : null;
    const message = isRecord(json) && Array.isArray(json.choices) && isRecord(json.choices[0]) && isRecord(json.choices[0].message) ? json.choices[0].message : null;
    const content = message && typeof message.content === "string" ? message.content : null;
    // Checked against the menu the server itself built. Prose, two options, an unknown id, a refusal: invalid.
    const checked = content === null ? ({ ok: false, why: message && typeof message.refusal === "string" ? "refused" : "no-content" } as const) : checkAnswer(content, menu);
    await settle(checked.ok ? "settled" : "invalid", res.status, requestId, input, output);
    if (!checked.ok) return send(200, { ok: true, chooser: OPENAI_CHOOSER, outcome: "invalid", why: checked.why, requestId });
    return send(200, { ok: true, chooser: OPENAI_CHOOSER, outcome: "choice", choice: checked.answer.choice, reason: checked.answer.reason, requestId });
  };
}
