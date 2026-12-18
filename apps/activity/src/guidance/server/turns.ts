// Plan 033, unit L1 (docs/completion/033-L1.md; docs/design/guidance-v1/learn-contract.md): one governed turn of
// ForeverLearning Learn, asked for by the page and made by the SERVER. `POST /api/guidance/turns`.
//
// The page sends only: the learner's alias, the ID of a catalog question, and the answer the reviewer typed. The
// server builds everything else: the upstream address (one reviewed origin), the headers, the task description (the
// catalog's own words for that question) and the posture (`feedback`). The page can supply no URL, no prompt
// template, no header and no posture.
//
// Gates, in this order; each refusal makes ZERO upstream calls:
//   1. the reviewer code (401, edge.ts requireReviewer)
//   2. the request's shape (400)
//   3. the live gate (503 `live-disabled`): FL_LIVE_ENABLED exactly `true`, a real key, exactly the reviewed origin
//   4. the budget (429 `budget`): the ledger's total plus this turn's price must not pass the limit
// Then the ledger row is written (BEFORE any call, so the count can only over-state spending), then the calls:
// `POST /v1/quest/sessions` (free; prepares a session) and `POST /v1/chat` (the one charged turn; a server-sent event
// stream). A redirect is refused, never followed. Nothing here logs, and no response carries a header, the key, or
// the upstream's raw body.
import { ASK_OWL_PREFIX, questionById } from "../questions";
import { FL_ORIGIN, GUIDANCE_CAPS, HttpError, TURN_PRICE_MICRO_USD, budgetLimit, isAlias, liveLearnProblem, readJson, requireReviewer, send, spent, type GuidanceEnv, type GuidanceTools } from "./edge";

export const FL_API_VERSION = "2026-12-01";
export const ANSWER_MAX_CHARS = 1000;
export const UPSTREAM_TIMEOUT_MS = 120_000;
export type UpstreamFetch = (url: string, init: { method: string; headers: Record<string, string>; body: string; redirect: "manual"; signal?: AbortSignal }) => Promise<Response>;

const isRecord = (x: unknown): x is Record<string, unknown> => x !== null && typeof x === "object" && !Array.isArray(x);
const SUBJECT: Record<string, string> = { "wildfire-model": "Wildfire science investigation", "flooding-model": "Flood science investigation" };

// The reply of one turn, read from the event stream (learn-contract.md): the text of the `content` events whose part
// is `display` (else `conversation`), the safety level, and whether `done` arrived (only then is the turn committed).
export interface TurnReply {
  readonly text: string;
  readonly safety: string | null;
  readonly done: boolean;
  readonly error: string | null;
  readonly requestId: string | null;
  readonly chargeMicroUsd: number | null;
}
export function readEventStream(body: string): TurnReply {
  const parts: Record<string, string[]> = { display: [], conversation: [] };
  let safety: string | null = null;
  let done = false;
  let error: string | null = null;
  let requestId: string | null = null;
  let charge: number | null = null;
  for (const line of body.split(/\r?\n/)) {
    if (!line.startsWith("data:")) continue;
    let e: unknown;
    try {
      e = JSON.parse(line.slice(5).trim());
    } catch {
      continue;
    }
    if (!isRecord(e)) continue;
    if (e.type === "metadata" && typeof e.request_id === "string") requestId = e.request_id;
    else if (e.type === "content" && typeof e.text === "string" && (e.part === "display" || e.part === "conversation")) parts[e.part]!.push(e.text);
    else if ((e.type === "safety_status" || e.type === "safety_update") && typeof e.level === "string") safety = e.level;
    else if (e.type === "error") error = typeof e.code === "string" ? e.code : "error";
    else if (e.type === "done") {
      done = true;
      const c = isRecord(e.commercial) && isRecord(e.commercial.charge) ? e.commercial.charge.amount_micro_usd : null;
      if (typeof c === "number") charge = c;
    }
  }
  const text = (parts.display!.length > 0 ? parts.display! : parts.conversation!).join("");
  return { text, safety, done, error, requestId, chargeMicroUsd: charge };
}

export function createTurns(o: { readonly fetch?: UpstreamFetch; readonly newKey?: () => string } = {}) {
  const upstream: UpstreamFetch = o.fetch ?? ((url, init) => fetch(url, init));
  const newKey = o.newKey ?? (() => crypto.randomUUID());

  return async function turns(name: string, req: Request, env: GuidanceEnv, tools: GuidanceTools): Promise<Response | null> {
    if (name !== "turns") return null;
    if (req.method !== "POST") throw new HttpError(405, "turns takes POST");
    requireReviewer(req, env);
    const body = await readJson(req, GUIDANCE_CAPS.smallBody * 2);
    if (!isRecord(body) || !isAlias(body.learner) || typeof body.question !== "string" || typeof body.answer !== "string") throw new HttpError(400, "the body is not { learner, question, answer }");
    const extra = Object.keys(body).filter((k) => !["learner", "question", "answer"].includes(k));
    if (extra.length > 0) throw new HttpError(400, "the body carries a field this endpoint does not take", { error: "unknown-field" });
    const question = questionById(body.question.startsWith(ASK_OWL_PREFIX) ? body.question.slice(ASK_OWL_PREFIX.length) : body.question);
    if (question === null) throw new HttpError(400, "unknown question", { error: "unknown-question" });
    const answer = body.answer.trim();
    if (answer === "" || answer.length > ANSWER_MAX_CHARS) throw new HttpError(400, `the answer is empty or over ${ANSWER_MAX_CHARS} characters`);

    const why = liveLearnProblem(env);
    if (why !== null) throw new HttpError(503, "live turns are disabled on this server", { error: "live-disabled", why });
    const limit = budgetLimit(env);
    const used = await spent(env.DB);
    if (used + TURN_PRICE_MICRO_USD > limit) throw new HttpError(429, "the spending limit is reached", { error: "budget", limitMicroUsd: limit, spentMicroUsd: used });
    // Counted BEFORE the call.
    const operation = newKey();
    await env.DB.prepare("INSERT INTO guidance_ledger (learner, operation, micro_usd, at, status) VALUES (?, ?, ?, ?, 'reserved')").bind(body.learner, operation, TURN_PRICE_MICRO_USD, tools.now()).run();
    // The provider's request ID is kept with the row when there is one (migration 0003). A database that has not had
    // that migration yet has no such column: the status is then written alone, and the turn still succeeds.
    const settle = async (status: string, requestId: string | null = null): Promise<void> => {
      if (requestId !== null) {
        try {
          await env.DB.prepare("UPDATE guidance_ledger SET status = ?, request_id = ? WHERE operation = ?").bind(status, requestId, operation).run();
          return;
        } catch {
          /* no request_id column yet */
        }
      }
      await env.DB.prepare("UPDATE guidance_ledger SET status = ? WHERE operation = ?").bind(status, operation).run();
    };

    const headers = (key: string): Record<string, string> => ({
      Authorization: `Bearer ${env.FL_API_KEY!}`,
      "FL-API-Version": FL_API_VERSION,
      "X-User-Id": body.learner as string,
      "Content-Type": "application/json",
      "Idempotency-Key": key,
      "User-Agent": "hazbot-experimental/1",
    });
    const call = async (path: string, key: string, payload: unknown): Promise<Response> => {
      const ac = new AbortController();
      const t = setTimeout(() => ac.abort(), UPSTREAM_TIMEOUT_MS);
      try {
        const res = await upstream(`${FL_ORIGIN}${path}`, { method: "POST", headers: headers(key), body: JSON.stringify(payload), redirect: "manual", signal: ac.signal });
        if (res.status >= 300 && res.status < 400) throw new HttpError(502, "the provider answered with a redirect, which is refused", { error: "upstream", stage: path === "/v1/chat" ? "turn" : "session", upstreamStatus: res.status });
        return res;
      } finally {
        clearTimeout(t);
      }
    };
    const refusal = async (res: Response, stage: string): Promise<never> => {
      let code: string | null = null;
      let requestId: string | null = null;
      try {
        const j = (await res.json()) as unknown;
        if (isRecord(j)) {
          code = typeof j.code === "string" ? j.code : null;
          requestId = typeof j.request_id === "string" ? j.request_id : null;
        }
      } catch {
        /* not JSON: nothing of it is passed on */
      }
      throw new HttpError(502, "the provider refused", { error: "upstream", stage, upstreamStatus: res.status, upstreamCode: code, requestId });
    };
    try {
      const prepared = await call("/v1/quest/sessions", `${operation}-s`, { setup: { task: { kind: "practice", subject: SUBJECT[question.sim] ?? "Science investigation", assignment: question.text } } });
      if (prepared.status !== 200 && prepared.status !== 201) await refusal(prepared, "session");
      const session = (await prepared.json()) as unknown;
      const sessionId = isRecord(session) && typeof session.session_id === "string" ? session.session_id : null;
      if (sessionId === null) throw new HttpError(502, "the provider's session had no id", { error: "upstream", stage: "session", upstreamStatus: prepared.status });
      const turn = await call("/v1/chat", `${operation}-t`, { session_id: sessionId, prompt: answer, posture: "feedback", quest: { operation: "turn", requested_support: "auto", team_dialog: false } });
      if (turn.status !== 200) await refusal(turn, "turn");
      const reply = readEventStream(await turn.text());
      if (reply.error !== null || !reply.done || reply.text.trim() === "") {
        await settle("failed", reply.requestId);
        throw new HttpError(502, "the provider's reply did not complete", { error: "upstream", stage: "stream", upstreamCode: reply.error, requestId: reply.requestId });
      }
      await settle("settled", reply.requestId);
      return send(200, { ok: true, question: question.id, text: reply.text, safety: reply.safety, requestId: reply.requestId, chargeMicroUsd: reply.chargeMicroUsd, spentMicroUsd: used + TURN_PRICE_MICRO_USD, limitMicroUsd: limit });
    } catch (e) {
      if (e instanceof HttpError) {
        if (e.body.stage !== "stream") await settle("failed");
        throw e;
      }
      await settle("failed");
      throw new HttpError(502, "the provider could not be reached", { error: "upstream", stage: "network" });
    }
  };
}
