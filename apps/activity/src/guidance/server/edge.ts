// Plan 033, unit D1 (docs/completion/033-D1.md): the guidance endpoints, a Fetch-only handler for the online host
// (apps/activity/functions/api/[[route]].ts sends it every `/api/guidance/...` request before the user store sees it).
// SERVER ONLY: nothing under apps/activity/src outside this folder imports it (server/boundary.test.ts), so no part of
// it, and no name of a secret, reaches the page's bundle.
//
// A strictly enumerated namespace; anything else under it is 404:
//   GET  /api/guidance/config      what this server allows. Nothing secret: no key, no code, no upstream address.
//   POST /api/guidance/journal     append rows of one interaction journal (interaction.v1, codes only)
//   GET  /api/guidance/journal?generation=&visit=   that journal's rows, in order (unit G5: a reloaded page restores
//                                  its own journal, so the visit's allowance survives a reload)
//   POST /api/guidance/assignment  the pilot arm of a learner, assigned once and the same ever after
// (unit L1 adds POST /api/guidance/turns, in ./turns.ts.)
//
// THE REVIEWER GATE. The experimental site is public, so every POST needs the reviewer code: the server secret
// GUIDANCE_REVIEW_CODE, sent in the header `X-Guidance-Review-Code`. A wrong or missing code, or a server with no code
// set, is 401 and nothing is read, written or called.
//
// DELIVERY is a server decision: `config.delivery` is true only when the variable GUIDANCE_DELIVERY is exactly `true`.
// Nothing in a page's URL can turn it on (guidance/mode.ts).
//
// The journal: rows are accepted only in order (j is the stored last + 1 for that generation and visit), each checked
// with the journal's own rule (guidance/journal.ts journalRowProblem, which refuses any string that is not a code).
// An identical resend of rows the server already holds is answered 200 (`already`), a different row at a held index
// is 409 with the stored length, so a client whose answer was lost can resend safely.
import { GUIDANCE_MODES, INTERACTION_SCHEMA, type JournalRow } from "@hazbot/contracts";
import { JOURNAL_CODE, journalRowProblem } from "../journal";
import type { D1Database } from "../../users/server/edge";

export const GUIDANCE_API_BASE = "/api/guidance";
export const GUIDANCE_API = "hazbot-guidance";
export const GUIDANCE_API_VERSION = 1;
export const REVIEW_CODE_HEADER = "X-Guidance-Review-Code";
export const ARMS = ["wait", "glance"] as const;
export type Arm = (typeof ARMS)[number];
// The default ceiling on spending, in micro-USD (US$10.00): the owner's authorization of 2026-12-18 named no ceiling;
// this is the governing document's best guess. FL_BUDGET_MICRO_USD may set a smaller or larger one.
export const DEFAULT_BUDGET_MICRO_USD = 10_000_000;
// The price of one governed turn as the Learn catalog stated it on 2026-12-18 (50000 micro-USD).
export const TURN_PRICE_MICRO_USD = 50_000;
export const GUIDANCE_CAPS = { journalBody: 256 * 1024, journalRows: 200, journalStored: 5000, smallBody: 4 * 1024 } as const;

// The bindings and variables (apps/activity/wrangler.toml; docs/DEPLOY-FOREVERLEARNING.md). Every one but DB may be
// absent, and an absent one always means the more closed behaviour.
export interface GuidanceEnv {
  readonly DB: D1Database;
  readonly GUIDANCE_REVIEW_CODE?: string;
  readonly GUIDANCE_DELIVERY?: string;
  // Forces the arm of NEW assignments (`wait` or `glance`), for a reviewer build; absent, the arm is drawn at random.
  readonly GUIDANCE_ARM?: string;
  readonly FL_LIVE_ENABLED?: string;
  readonly FL_API_KEY?: string;
  readonly FL_BASE_URL?: string;
  readonly FL_BUDGET_MICRO_USD?: string;
}

export interface GuidanceOptions {
  readonly now?: () => number;
  // A number in [0, 1) for drawing an arm (tests fix it).
  readonly random?: () => number;
  // Further routes under the namespace (unit L1's turns), tried after the three above: (name, request, env) -> a
  // response, or null for "not mine".
  readonly more?: (name: string, req: Request, env: GuidanceEnv, tools: GuidanceTools) => Promise<Response | null>;
  // Unit C1: what the config endpoint says about the chooser (nothing secret); absent, it says nothing.
  readonly chooser?: (env: GuidanceEnv) => { readonly standin: string; readonly available: boolean; readonly chooser: string };
}

export class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly body: Record<string, unknown> = {},
  ) {
    super(message);
  }
}

const JSON_HEADERS = { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" };
export const send = (status: number, body: unknown): Response => new Response(JSON.stringify(body), { status, headers: JSON_HEADERS });

export async function readJson(req: Request, cap: number): Promise<unknown> {
  const declared = Number(req.headers.get("content-length") ?? "NaN");
  if (Number.isFinite(declared) && declared > cap) throw new HttpError(413, `body over ${cap} bytes`);
  const text = await req.text();
  if (new TextEncoder().encode(text).byteLength > cap) throw new HttpError(413, `body over ${cap} bytes`);
  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw new HttpError(400, "the body is not JSON");
  }
}

const isRecord = (x: unknown): x is Record<string, unknown> => x !== null && typeof x === "object" && !Array.isArray(x);
// An opaque alias: a code of 1 to 80 characters (the journal's own alphabet), so no free text can ride in an ID.
export const isAlias = (x: unknown): x is string => typeof x === "string" && x.length >= 1 && x.length <= 80 && JOURNAL_CODE.test(x);

// Equal without stopping at the first difference.
function sameCode(a: string, b: string): boolean {
  const x = new TextEncoder().encode(a);
  const y = new TextEncoder().encode(b);
  let diff = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) diff |= (x[i] ?? 0) ^ (y[i] ?? 0);
  return diff === 0;
}
// A set code is at least 8 characters; a shorter or absent one is "no code set", and the gate is then shut.
export const reviewCodeSet = (env: GuidanceEnv): boolean => typeof env.GUIDANCE_REVIEW_CODE === "string" && env.GUIDANCE_REVIEW_CODE.length >= 8;
export function requireReviewer(req: Request, env: GuidanceEnv): void {
  const given = req.headers.get(REVIEW_CODE_HEADER);
  if (!reviewCodeSet(env) || given === null || !sameCode(given, env.GUIDANCE_REVIEW_CODE!)) throw new HttpError(401, "the reviewer code is missing or wrong", { error: "review-code" });
}

export const budgetLimit = (env: GuidanceEnv): number => {
  const n = Number(env.FL_BUDGET_MICRO_USD);
  return env.FL_BUDGET_MICRO_USD !== undefined && Number.isInteger(n) && n >= 0 ? n : DEFAULT_BUDGET_MICRO_USD;
};
export async function spent(db: D1Database): Promise<number> {
  const row = await db.prepare("SELECT COALESCE(SUM(micro_usd), 0) AS total FROM guidance_ledger").first<{ total: number }>();
  return row?.total ?? 0;
}

export interface GuidanceTools {
  readonly now: () => number;
}

export function createEdgeGuidanceApi(o: GuidanceOptions = {}) {
  const now = o.now ?? (() => Date.now());
  const random = o.random ?? (() => crypto.getRandomValues(new Uint32Array(1))[0]! / 2 ** 32);

  async function config(env: GuidanceEnv): Promise<Response> {
    // A database without the guidance tables (the migration not applied) reports no budget; nothing can then be spent
    // (the turn endpoint counts before it calls and fails closed).
    let budget: { limitMicroUsd: number; spentMicroUsd: number; remainingMicroUsd: number } | null = null;
    try {
      const limit = budgetLimit(env);
      const used = await spent(env.DB);
      budget = { limitMicroUsd: limit, spentMicroUsd: used, remainingMicroUsd: Math.max(0, limit - used) };
    } catch {
      budget = null;
    }
    return send(200, {
      api: GUIDANCE_API,
      version: GUIDANCE_API_VERSION,
      modes: GUIDANCE_MODES,
      delivery: env.GUIDANCE_DELIVERY === "true",
      reviewCode: reviewCodeSet(env) ? "required" : "unset",
      arms: ARMS,
      live: { learn: liveLearnProblem(env) === null },
      // Unit C1: which stand-in answers `POST /api/guidance/choose` and whether it can (GuidanceOptions.chooser).
      ...(o.chooser ? { chooser: o.chooser(env) } : {}),
      turnPriceMicroUsd: TURN_PRICE_MICRO_USD,
      budget,
    });
  }

  async function journal(req: Request, env: GuidanceEnv): Promise<Response> {
    const body = await readJson(req, GUIDANCE_CAPS.journalBody);
    if (!isRecord(body) || !Array.isArray(body.rows)) throw new HttpError(400, "the body is not { rows: [...] }");
    const rows = body.rows as unknown[];
    if (rows.length === 0 || rows.length > GUIDANCE_CAPS.journalRows) throw new HttpError(400, `1 to ${GUIDANCE_CAPS.journalRows} rows at a time`);
    const first = rows[0];
    if (!isRecord(first) || !isAlias(first.generation) || !isAlias(first.visit)) throw new HttpError(400, "a row names no generation or visit");
    const { generation, visit } = first as { generation: string; visit: string };
    for (const r of rows) {
      if (!isRecord(r) || r.schema !== INTERACTION_SCHEMA || r.generation !== generation || r.visit !== visit || !Number.isInteger(r.j)) throw new HttpError(400, "the rows are not one journal's interaction.v1 rows");
    }
    const stored = await env.DB.prepare("SELECT j, line FROM guidance_journal WHERE generation = ? AND visit = ? ORDER BY j").bind(generation, visit).all<{ j: number; line: string }>();
    const held = stored.results.map((r) => JSON.parse(r.line) as JournalRow);
    const lines = stored.results.map((r) => r.line);
    const fresh: JournalRow[] = [];
    let already = 0;
    for (const r of rows as unknown as JournalRow[]) {
      const line = JSON.stringify(r);
      if (r.j < held.length + fresh.length) {
        // A row at an index the server holds: the same bytes are a resend, anything else is a divergence.
        const mine = r.j < held.length ? lines[r.j]! : JSON.stringify(fresh[r.j - held.length]);
        if (mine !== line) throw new HttpError(409, `row ${r.j} differs from the row held at that index`, { error: "diverged", length: held.length });
        already++;
        continue;
      }
      const problem = journalRowProblem(r, [...held, ...fresh]);
      if (problem !== null) throw new HttpError(r.j > held.length + fresh.length ? 409 : 400, `row ${r.j} refused: ${problem}`, { error: r.j > held.length + fresh.length ? "gap" : "bad-row", length: held.length });
      fresh.push(r);
    }
    if (held.length + fresh.length > GUIDANCE_CAPS.journalStored) throw new HttpError(413, `a journal holds at most ${GUIDANCE_CAPS.journalStored} rows`);
    if (fresh.length > 0) {
      const at = now();
      try {
        await env.DB.batch(fresh.map((r) => env.DB.prepare("INSERT INTO guidance_journal (generation, visit, j, line, at) VALUES (?, ?, ?, ?, ?)").bind(generation, visit, r.j, JSON.stringify(r), at)));
      } catch {
        // Two writers at once: the other's rows took these indexes first.
        throw new HttpError(409, "another writer appended first", { error: "diverged", length: held.length });
      }
    }
    return send(200, { ok: true, appended: fresh.length, already, length: held.length + fresh.length });
  }

  async function assignment(req: Request, env: GuidanceEnv): Promise<Response> {
    const body = await readJson(req, GUIDANCE_CAPS.smallBody);
    if (!isRecord(body) || !isAlias(body.learner)) throw new HttpError(400, "the body names no learner alias");
    const learner = body.learner;
    const forced = (ARMS as readonly string[]).includes(env.GUIDANCE_ARM ?? "") ? (env.GUIDANCE_ARM as Arm) : null;
    const drawn: Arm = forced ?? (random() < 0.5 ? "wait" : "glance");
    // The first writer's arm stands: the insert does nothing when the learner already has one, and the read gives it.
    await env.DB.prepare("INSERT INTO guidance_assignments (learner, arm, at) VALUES (?, ?, ?) ON CONFLICT (learner) DO NOTHING").bind(learner, drawn, now()).run();
    const row = await env.DB.prepare("SELECT arm, at FROM guidance_assignments WHERE learner = ?").bind(learner).first<{ arm: Arm; at: number }>();
    if (!row) throw new HttpError(500, "the assignment could not be read back");
    return send(200, { ok: true, learner, arm: row.arm, at: row.at });
  }

  return async function edgeGuidanceApi(req: Request, env: GuidanceEnv): Promise<Response> {
    try {
      const { pathname } = new URL(req.url);
      if (!pathname.startsWith(`${GUIDANCE_API_BASE}/`)) return send(404, { error: "not-found" });
      const name = pathname.slice(GUIDANCE_API_BASE.length + 1);
      if (name === "config") {
        if (req.method !== "GET") throw new HttpError(405, "config is read with GET");
        return await config(env);
      }
      if (name === "journal" && req.method === "GET") {
        requireReviewer(req, env);
        const q = new URL(req.url).searchParams;
        const [generation, visit] = [q.get("generation"), q.get("visit")];
        if (!isAlias(generation) || !isAlias(visit)) throw new HttpError(400, "generation and visit are needed, as aliases");
        const stored = await env.DB.prepare("SELECT line FROM guidance_journal WHERE generation = ? AND visit = ? ORDER BY j").bind(generation, visit).all<{ line: string }>();
        return send(200, { ok: true, rows: stored.results.map((r) => JSON.parse(r.line) as JournalRow) });
      }
      if (name === "journal" || name === "assignment") {
        if (req.method !== "POST") throw new HttpError(405, `${name} takes POST`);
        requireReviewer(req, env);
        return name === "journal" ? await journal(req, env) : await assignment(req, env);
      }
      const other = o.more ? await o.more(name, req, env, { now }) : null;
      return other ?? send(404, { error: "not-found" });
    } catch (e) {
      if (e instanceof HttpError) return send(e.status, { error: "refused", message: e.message, ...e.body });
      // Never the error's own text: it could name a binding or a statement.
      return send(500, { error: "server" });
    }
  };
}

// Why this server may not call ForeverLearning Learn now, or null when it may. A code, never a secret: it is safe in a
// response. The live gate of the governing document: the flag exactly `true`, a key that is present and no
// placeholder, and exactly the reviewed origin.
export const FL_ORIGIN = "https://developers-api.foreverlearning.ai";
export function liveLearnProblem(env: GuidanceEnv): "flag" | "key" | "origin" | null {
  if (env.FL_LIVE_ENABLED !== "true") return "flag";
  const key = env.FL_API_KEY ?? "";
  if (key.length < 20 || /your|placeholder|paste|example|xxxx|<|>|\s/i.test(key)) return "key";
  if ((env.FL_BASE_URL ?? "") !== FL_ORIGIN) return "origin";
  return null;
}
