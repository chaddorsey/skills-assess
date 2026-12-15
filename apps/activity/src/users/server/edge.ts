// Plan 032, unit CF1 (docs/plans/2026-12-15-032-feat-cloudflare-pages-deploy-and-shared-store-plan.md;
// docs/completion/032-CF.md): the SHARED backing's server for the online host, a Cloudflare Pages Function
// (apps/activity/functions/api/[[route]].ts) over D1 (users, records, marks, the place) and R2 (content pieces, and a
// mark too large for a D1 row). Same routes, request and response shapes and status codes as the dev server's
// (users/server/api.ts; docs/completion/029-DU2.md section 2), so the page (users/shared.ts, users/choose.ts) is
// unchanged. The names, caps and shape checks are users/server/rules.ts, shared with api.ts; the record's own
// validation is users/server/checks.ts (export.ts parseExport), the same module the dev server loads.
//
// Fetch API only (Request, Response, ReadableStream): no Node module, no Cloudflare import. The D1 and R2 bindings are
// typed structurally below (only what this file calls), so the tests can hand it Miniflare's local D1 and R2
// (users/server/edge.test.ts) and the page's tsconfig needs no Workers types.
//
// The tables (apps/activity/migrations/0001_users.sql): a user's rows are keyed by its SLOT, which is the id for the
// live user and `<id>.<n>` for the user before its n-th reset (the dev server's `<id>.<n>` folder; DU-D9). Every
// child table references users(slot) ON UPDATE CASCADE ON DELETE CASCADE, so a reset is one rename of the users row,
// and dropping an old backup drops its rows. Content pieces live in R2 under a fresh random key (`p/<uuid>`) named by
// a `pieces` row; a copy of a user shares the objects (its rows name the same keys), and an object is deleted only
// when no row names it any more.
import { API_BASE, DEMO_USERS_API, DEMO_USERS_API_VERSION } from "../api-shape";
import { isUserId } from "../id";
import { entryProblem } from "./checks";
import {
  CAPS,
  DEMO_USER_SIMS,
  SERVER_MAX_BACKUPS,
  entryShapeProblem,
  isDotSegment,
  isItemName,
  isMarkKey,
  isPiece,
  isPlace,
  isSimKey,
  pageOfLines,
  type EntryChecks,
  type UserPlace,
} from "./rules";

// ---- The bindings, structurally (a subset of @cloudflare/workers-types' D1Database and R2Bucket) ------------------

export interface D1Result<T = Record<string, unknown>> {
  readonly results: T[];
  readonly meta: { readonly changes?: number };
}
export interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<D1Result<T>>;
  run(): Promise<D1Result>;
}
export interface D1Database {
  prepare(sql: string): D1PreparedStatement;
  batch(statements: D1PreparedStatement[]): Promise<D1Result[]>;
}
export interface R2ObjectBody {
  readonly body: ReadableStream;
  text(): Promise<string>;
}
export interface R2Bucket {
  get(key: string): Promise<R2ObjectBody | null>;
  put(key: string, value: string | ArrayBuffer | ArrayBufferView, options?: { httpMetadata?: { contentType?: string } }): Promise<unknown>;
  delete(keys: string | string[]): Promise<void>;
}

// The binding names (apps/activity/wrangler.toml; docs/DEPLOY-CLOUDFLARE.md).
export interface UsersEnv {
  readonly DB: D1Database;
  readonly PIECES: R2Bucket;
}

export interface EdgeOptions {
  readonly checks?: EntryChecks;
  readonly now?: () => number;
  // A fresh R2 object key (tests may fix it).
  readonly newObjectKey?: () => string;
}

// A mark is kept in its D1 row while its UTF-8 size is at most this; above it, in R2 (`m/<uuid>`). D1's limit is
// 2,000,000 bytes per string, BLOB or row (developers.cloudflare.com/d1/platform/limits/, read 2026-12-15) and the
// mark cap is 2 MiB (2,097,152 bytes), so the largest marks cannot be D1 rows; 1,000,000 leaves room for the row's
// other columns with a wide margin. An entry (cap 512 KiB) always fits a row.
export const MARK_INLINE_MAX = 1_000_000;

class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly body: Record<string, unknown> = {},
  ) {
    super(message);
  }
}

const JSON_HEADERS = { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" };
const send = (status: number, body: unknown): Response => new Response(JSON.stringify(body), { status, headers: JSON_HEADERS });
const sendRaw = (status: number, body: BodyInit): Response => new Response(body, { status, headers: JSON_HEADERS });

const utf8 = new TextEncoder();
const byteLength = (s: string): number => utf8.encode(s).byteLength;

// The body as text, refused with 413 past `cap` bytes (the declared length first, then as it is read).
async function readBody(req: Request, cap: number): Promise<string> {
  const declared = Number(req.headers.get("content-length") ?? "NaN");
  if (Number.isFinite(declared) && declared > cap) {
    await req.body?.cancel().catch(() => undefined);
    throw new HttpError(413, `body over ${cap} bytes`);
  }
  if (!req.body) return "";
  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > cap) {
      await reader.cancel().catch(() => undefined);
      throw new HttpError(413, `body over ${cap} bytes`);
    }
    chunks.push(value);
  }
  const all = new Uint8Array(size);
  let at = 0;
  for (const c of chunks) {
    all.set(c, at);
    at += c.byteLength;
  }
  return new TextDecoder().decode(all);
}
async function readJson(req: Request, cap: number): Promise<unknown> {
  const text = await readBody(req, cap);
  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw new HttpError(400, "the body is not JSON");
  }
}

const randomKey = (): string => crypto.randomUUID();

export function createEdgeUsersApi(o: EdgeOptions = {}) {
  const checks: EntryChecks = o.checks ?? { entryProblem };
  const now = o.now ?? (() => Date.now());
  const newKey = o.newObjectKey ?? randomKey;

  const unknownUser = (): HttpError => new HttpError(404, "unknown user", { error: "unknown-user" });

  const userRow = (db: D1Database, slot: string) => db.prepare("SELECT made, place FROM users WHERE slot = ?").bind(slot);
  const needUser = async (db: D1Database, id: string): Promise<{ made: number; place: string | null }> => {
    const row = await userRow(db, id).first<{ made: number; place: string | null }>();
    if (!row) throw unknownUser();
    return row;
  };
  const placeOf = (text: string | null): UserPlace | null => {
    if (text === null) return null;
    try {
      const p = JSON.parse(text) as unknown;
      return isPlace(p) ? { sim: p.sim, page: p.page, at: p.at } : null;
    } catch {
      return null;
    }
  };

  // Delete the R2 objects among `keys` that no row names any more (pieces or marks).
  const dropUnreferenced = async (env: UsersEnv, keys: readonly string[]): Promise<void> => {
    const unique = [...new Set(keys)];
    if (unique.length === 0) return;
    const list = JSON.stringify(unique);
    const still = await env.DB.prepare(
      "SELECT object FROM pieces WHERE object IN (SELECT value FROM json_each(?1)) UNION SELECT object FROM marks WHERE object IN (SELECT value FROM json_each(?1))",
    )
      .bind(list)
      .all<{ object: string }>();
    const kept = new Set(still.results.map((r) => r.object));
    const gone = unique.filter((k) => !kept.has(k));
    // R2 deletes at most 1000 keys per call.
    for (let i = 0; i < gone.length; i += 1000) await env.PIECES.delete(gone.slice(i, i + 1000));
  };

  // ---- Route handlers --------------------------------------------------------------------------------------------

  const getUser = async (env: UsersEnv, id: string): Promise<Response> => {
    const [u, entries, marks, pieces] = await env.DB.batch([
      userRow(env.DB, id),
      env.DB.prepare("SELECT sim, line FROM entries WHERE slot = ? ORDER BY sim, seq").bind(id),
      env.DB.prepare("SELECT mkey, value, object FROM marks WHERE slot = ? ORDER BY mkey").bind(id),
      env.DB.prepare("SELECT sim, item, piece FROM pieces WHERE slot = ? ORDER BY sim, item, piece").bind(id),
    ]);
    const row = u!.results[0] as { made: number; place: string | null } | undefined;
    if (!row) throw unknownUser();
    // The records are written out from the stored lines without parsing them again (each line is the entry as
    // JSON.stringify wrote it at append time): the order of simulations is DEMO_USER_SIMS', as the dev server's.
    const bySim = new Map<string, string[]>();
    for (const r of entries!.results as { sim: string; line: string }[]) {
      const l = bySim.get(r.sim) ?? [];
      l.push(r.line);
      bySim.set(r.sim, l);
    }
    const records = DEMO_USER_SIMS.filter((s) => bySim.has(s))
      .map((s) => `${JSON.stringify(s)}:[${bySim.get(s)!.join(",")}]`)
      .join(",");
    const markOut: Record<string, string> = {};
    for (const m of marks!.results as { mkey: string; value: string | null; object: string | null }[]) {
      if (m.value !== null) markOut[m.mkey] = m.value;
      else if (m.object !== null) {
        const obj = await env.PIECES.get(m.object);
        if (obj) markOut[m.mkey] = await obj.text();
      }
    }
    const simOrder = (s: string): number => DEMO_USER_SIMS.indexOf(s);
    const content = (pieces!.results as { sim: string; item: string; piece: string }[])
      .slice()
      .sort((a, b) => simOrder(a.sim) - simOrder(b.sim) || (a.item < b.item ? -1 : a.item > b.item ? 1 : 0) || (a.piece < b.piece ? -1 : a.piece > b.piece ? 1 : 0));
    const text = `{"id":${JSON.stringify(id)},"place":${JSON.stringify(placeOf(row.place))},"records":{${records}},"marks":${JSON.stringify(markOut)},"content":${JSON.stringify(content)}}`;
    return sendRaw(200, text);
  };

  const createUser = async (env: UsersEnv, id: string): Promise<boolean> => {
    const r = await env.DB.prepare("INSERT INTO users (slot, made, place) VALUES (?, ?, NULL) ON CONFLICT (slot) DO NOTHING").bind(id, now()).run();
    return (r.meta.changes ?? 0) > 0;
  };

  const append = async (env: UsersEnv, id: string, sim: string, body: unknown): Promise<Response> => {
    const shape = entryShapeProblem(body);
    if (shape !== null) throw new HttpError(400, shape);
    const e = body as Record<string, unknown> & { seq: number };
    const line = JSON.stringify(e);
    const [u, stored] = await env.DB.batch([
      userRow(env.DB, id),
      env.DB.prepare("SELECT seq, line FROM entries WHERE slot = ? AND sim = ? ORDER BY seq").bind(id, sim),
    ]);
    if (!u!.results[0]) throw unknownUser();
    const rows = stored!.results as { seq: number; line: string }[];
    const last = rows.length > 0 ? rows[rows.length - 1]!.seq : 0;
    const refuse = (held: readonly { seq: number; line: string }[], lastNow: number): Response =>
      e.seq <= lastNow && held.some((r) => r.line === line) ? send(200, { last: lastNow, already: true }) : send(409, { error: "seq", last: lastNow });
    if (e.seq !== last + 1) return refuse(rows, last);
    const lines = rows.map((r) => r.line);
    const prior = lines.length > 0 ? `${lines.join("\n")}\n` : "";
    const problem = checks.entryProblem(prior, line);
    if (problem !== null) throw new HttpError(400, `entry refused: ${problem}`);
    // One transaction: the entry goes in only if its seq is still the stored last + 1 (someone else may have
    // appended since the read); the place follows only if this very entry is there. The primary key
    // (slot, sim, seq) makes a second entry with the same seq impossible whatever happens.
    const place: UserPlace = { sim, page: pageOfLines([...lines, line]), at: now() };
    const [ins] = await env.DB.batch([
      env.DB.prepare(
        "INSERT INTO entries (slot, sim, seq, line) SELECT ?1, ?2, ?3, ?4 WHERE (SELECT COALESCE(MAX(seq), 0) FROM entries WHERE slot = ?1 AND sim = ?2) = ?3 - 1 AND EXISTS (SELECT 1 FROM users WHERE slot = ?1)",
      ).bind(id, sim, e.seq, line),
      env.DB.prepare("UPDATE users SET place = ?1 WHERE slot = ?2 AND EXISTS (SELECT 1 FROM entries WHERE slot = ?2 AND sim = ?3 AND seq = ?4 AND line = ?5)").bind(
        JSON.stringify(place),
        id,
        sim,
        e.seq,
        line,
      ),
    ]);
    if ((ins!.meta.changes ?? 0) > 0) return send(200, { last: e.seq });
    // Lost a race: answer from what is held now.
    const now2 = await env.DB.prepare("SELECT seq, line FROM entries WHERE slot = ? AND sim = ? ORDER BY seq").bind(id, sim).all<{ seq: number; line: string }>();
    if (!(await userRow(env.DB, id).first())) throw unknownUser();
    const held = now2.results;
    return refuse(held, held.length > 0 ? held[held.length - 1]!.seq : 0);
  };

  const backupsOf = async (env: UsersEnv, id: string): Promise<number[]> => {
    // Slots `<id>.<n>`: between `<id>.` and `<id>/` (`/` follows `.` in code order), digits after the dot.
    const r = await env.DB.prepare("SELECT slot FROM users WHERE slot > ? AND slot < ?").bind(`${id}.`, `${id}/`).all<{ slot: string }>();
    const prefix = `${id}.`;
    return r.results
      .map((x) => x.slot.slice(prefix.length))
      .filter((n) => /^[0-9]+$/.test(n))
      .map(Number)
      .sort((a, b) => a - b);
  };

  const reset = async (env: UsersEnv, id: string): Promise<number> => {
    await needUser(env.DB, id);
    const backups = await backupsOf(env, id);
    const n = (backups.length ? Math.max(...backups) : 0) + 1;
    const kept = [...backups, n];
    const dropped: number[] = [];
    while (kept.length > SERVER_MAX_BACKUPS) dropped.push(kept.shift()!);
    const droppedSlots = dropped.map((d) => `${id}.${d}`);
    // The R2 objects the dropped backups name (deleted after the transaction, when no other row names them).
    const objects =
      droppedSlots.length === 0
        ? []
        : (
            await env.DB.prepare(
              "SELECT object FROM pieces WHERE slot IN (SELECT value FROM json_each(?1)) UNION SELECT object FROM marks WHERE object IS NOT NULL AND slot IN (SELECT value FROM json_each(?1))",
            )
              .bind(JSON.stringify(droppedSlots))
              .all<{ object: string }>()
          ).results.map((r) => r.object);
    try {
      await env.DB.batch([
        // The live user becomes `<id>.<n>` (its rows follow: ON UPDATE CASCADE).
        env.DB.prepare("UPDATE users SET slot = ? WHERE slot = ?").bind(`${id}.${n}`, id),
        env.DB.prepare("INSERT INTO users (slot, made, place) VALUES (?, ?, NULL)").bind(id, now()),
        env.DB.prepare("DELETE FROM users WHERE slot IN (SELECT value FROM json_each(?))").bind(JSON.stringify(droppedSlots)),
      ]);
    } catch (err) {
      // A reset racing another reset of the same user (both chose the same n): nothing was changed.
      throw new HttpError(409, `the user is being reset elsewhere (${String((err as Error)?.message ?? err)})`, { error: "busy" });
    }
    await dropUnreferenced(env, objects);
    return n;
  };

  const copy = async (env: UsersEnv, id: string, to: string): Promise<void> => {
    await needUser(env.DB, id);
    if (await userRow(env.DB, to).first()) throw new HttpError(409, "that id is taken", { error: "exists" });
    try {
      // One transaction; the R2 objects are shared, not copied (each row names its object).
      await env.DB.batch([
        env.DB.prepare("INSERT INTO users (slot, made, place) SELECT ?1, ?2, place FROM users WHERE slot = ?3").bind(to, now(), id),
        env.DB.prepare("INSERT INTO entries (slot, sim, seq, line) SELECT ?1, sim, seq, line FROM entries WHERE slot = ?2").bind(to, id),
        env.DB.prepare("INSERT INTO marks (slot, mkey, value, object) SELECT ?1, mkey, value, object FROM marks WHERE slot = ?2").bind(to, id),
        env.DB.prepare("INSERT INTO pieces (slot, sim, item, piece, object) SELECT ?1, sim, item, piece, object FROM pieces WHERE slot = ?2").bind(to, id),
      ]);
    } catch {
      // The id was taken between the check and the copy (the primary key refused it): nothing was written.
      throw new HttpError(409, "that id is taken", { error: "exists" });
    }
  };

  const putPiece = async (env: UsersEnv, id: string, sim: string, item: string, piece: string, text: string): Promise<void> => {
    const old = await env.DB.prepare("SELECT object FROM pieces WHERE slot = ? AND sim = ? AND item = ? AND piece = ?").bind(id, sim, item, piece).first<{ object: string }>();
    const key = `p/${newKey()}`;
    await env.PIECES.put(key, text, { httpMetadata: { contentType: "application/json; charset=utf-8" } });
    let changes = 0;
    try {
      const r = await env.DB.prepare(
        "INSERT INTO pieces (slot, sim, item, piece, object) SELECT ?1, ?2, ?3, ?4, ?5 WHERE EXISTS (SELECT 1 FROM users WHERE slot = ?1) ON CONFLICT (slot, sim, item, piece) DO UPDATE SET object = excluded.object",
      )
        .bind(id, sim, item, piece, key)
        .run();
      changes = r.meta.changes ?? 0;
    } catch (err) {
      await env.PIECES.delete(key);
      throw err;
    }
    if (changes === 0) {
      // The user went away between the check and the write.
      await env.PIECES.delete(key);
      throw unknownUser();
    }
    if (old) await dropUnreferenced(env, [old.object]);
  };

  const deletePieces = async (env: UsersEnv, id: string, sim: string, item: string | null): Promise<number> => {
    const where = item === null ? "slot = ?1 AND sim = ?2" : "slot = ?1 AND sim = ?2 AND item = ?3";
    const binds = item === null ? [id, sim] : [id, sim, item];
    const [had] = await env.DB.batch([
      env.DB.prepare(`SELECT object FROM pieces WHERE ${where}`).bind(...binds),
      env.DB.prepare(`DELETE FROM pieces WHERE ${where}`).bind(...binds),
    ]);
    const objects = (had!.results as { object: string }[]).map((r) => r.object);
    await dropUnreferenced(env, objects);
    return objects.length;
  };

  const putMark = async (env: UsersEnv, id: string, k: string, value: string | null): Promise<void> => {
    const old = await env.DB.prepare("SELECT object FROM marks WHERE slot = ? AND mkey = ?").bind(id, k).first<{ object: string | null }>();
    if (value === null) {
      await env.DB.prepare("DELETE FROM marks WHERE slot = ? AND mkey = ?").bind(id, k).run();
    } else {
      let inline: string | null = value;
      let object: string | null = null;
      if (byteLength(value) > MARK_INLINE_MAX) {
        object = `m/${newKey()}`;
        inline = null;
        await env.PIECES.put(object, value, { httpMetadata: { contentType: "text/plain; charset=utf-8" } });
      }
      const r = await env.DB.prepare(
        "INSERT INTO marks (slot, mkey, value, object) SELECT ?1, ?2, ?3, ?4 WHERE EXISTS (SELECT 1 FROM users WHERE slot = ?1) ON CONFLICT (slot, mkey) DO UPDATE SET value = excluded.value, object = excluded.object",
      )
        .bind(id, k, inline, object)
        .run();
      if ((r.meta.changes ?? 0) === 0) {
        if (object) await env.PIECES.delete(object);
        throw unknownUser();
      }
    }
    if (old?.object) await dropUnreferenced(env, [old.object]);
  };

  // ---- The router ------------------------------------------------------------------------------------------------

  const route = async (req: Request, env: UsersEnv): Promise<Response> => {
    const url = new URL(req.url);
    // The platform's URL parser has already resolved `.` / `..` segments (raw and %2e); refused anyway if one is left.
    if (url.pathname.split("/").some(isDotSegment)) throw new HttpError(400, "a bad path");
    if (url.pathname !== API_BASE && !url.pathname.startsWith(`${API_BASE}/`)) throw new HttpError(404, "not an API route");
    let parts: string[];
    try {
      parts = url.pathname
        .slice(API_BASE.length)
        .split("/")
        .filter((p) => p !== "")
        .map(decodeURIComponent);
    } catch {
      throw new HttpError(400, "a bad path");
    }
    const method = req.method;
    if (parts.length === 0) {
      if (method !== "GET") throw new HttpError(405, "method not allowed");
      return send(200, { api: DEMO_USERS_API, version: DEMO_USERS_API_VERSION });
    }
    const id = parts[0]!;
    if (!isUserId(id)) throw new HttpError(400, "not a user id", { error: "bad-id" });
    const rest = parts.slice(1);
    const key = `${method} ${rest.map((p, i) => (i === 0 ? p : "*")).join("/")}`;

    if (rest.length === 0) {
      if (method === "GET") return getUser(env, id);
      if (method === "PUT") {
        const made = await createUser(env, id);
        return send(made ? 201 : 200, { id, made });
      }
      throw new HttpError(405, "method not allowed");
    }
    const sim = rest[1];
    const checkSim = (): string => {
      if (sim === undefined || !isSimKey(sim)) throw new HttpError(400, "not a simulation key", { error: "bad-sim" });
      return sim;
    };
    const checkItem = (s: string | undefined): string => {
      if (s === undefined || !isItemName(s)) throw new HttpError(400, "not an item name", { error: "bad-item" });
      return s;
    };
    switch (key) {
      case "POST records/*/*": {
        if (rest.length !== 3 || rest[2] !== "entries") break;
        const s = checkSim();
        const body = await readJson(req, CAPS.entry);
        return append(env, id, s, body);
      }
      case "GET content/*/*/*":
      case "PUT content/*/*/*": {
        if (rest.length !== 4) break;
        const s = checkSim();
        const item = checkItem(rest[2]);
        const piece = rest[3]!;
        if (!isPiece(piece)) throw new HttpError(400, "not a content piece", { error: "bad-piece" });
        await needUser(env.DB, id);
        if (method === "GET") {
          const row = await env.DB.prepare("SELECT object FROM pieces WHERE slot = ? AND sim = ? AND item = ? AND piece = ?").bind(id, s, item, piece).first<{ object: string }>();
          const obj = row ? await env.PIECES.get(row.object) : null;
          if (!obj) throw new HttpError(404, "no such piece", { error: "no-piece" });
          return sendRaw(200, obj.body);
        }
        const text = await readBody(req, CAPS.content);
        try {
          JSON.parse(text);
        } catch {
          throw new HttpError(400, "the body is not JSON");
        }
        await putPiece(env, id, s, item, piece, text);
        return send(200, { ok: true });
      }
      case "DELETE content/*/*":
      case "DELETE content/*": {
        if (rest.length > 3) break;
        const s = checkSim();
        const item = rest.length === 3 ? checkItem(rest[2]) : null;
        await needUser(env.DB, id);
        const removed = await deletePieces(env, id, s, item);
        return send(200, item === null ? { removed } : { ok: true });
      }
      case "PUT marks/*":
      case "DELETE marks/*": {
        if (rest.length !== 2) break;
        const k = rest[1]!;
        if (!isMarkKey(k)) throw new HttpError(400, "not a mark key", { error: "bad-mark" });
        const body = method === "PUT" ? await readJson(req, CAPS.mark) : null;
        if (method === "PUT" && (typeof body !== "object" || body === null || typeof (body as { value?: unknown }).value !== "string")) {
          throw new HttpError(400, "a mark is { value: <string> }");
        }
        await needUser(env.DB, id);
        await putMark(env, id, k, method === "PUT" ? (body as { value: string }).value : null);
        return send(200, { ok: true });
      }
      case "GET place":
      case "PUT place": {
        if (rest.length !== 1) break;
        if (method === "GET") return send(200, { place: placeOf((await needUser(env.DB, id)).place) });
        const body = await readJson(req, CAPS.small);
        if (!isPlace(body)) throw new HttpError(400, "a place is { sim, page, at }");
        const r = await env.DB.prepare("UPDATE users SET place = ? WHERE slot = ?").bind(JSON.stringify({ sim: body.sim, page: body.page, at: body.at }), id).run();
        if ((r.meta.changes ?? 0) === 0) throw unknownUser();
        return send(200, { ok: true });
      }
      case "POST reset":
        if (rest.length !== 1) break;
        return send(200, { backup: await reset(env, id) });
      case "POST copy": {
        if (rest.length !== 1) break;
        const body = (await readJson(req, CAPS.small)) as { to?: unknown } | null;
        const to = body && typeof body === "object" ? body.to : undefined;
        if (!isUserId(to) || to === id) throw new HttpError(400, "not a new user id", { error: "bad-id" });
        await copy(env, id, to);
        return send(201, { id: to });
      }
      default:
        break;
    }
    throw new HttpError(404, "no such route");
  };

  // Answers every request under /api/users (anything else: 404 `not-found`, as the dev server's without a `next`).
  return async function edgeUsersApi(req: Request, env: UsersEnv): Promise<Response> {
    const pathname = new URL(req.url).pathname;
    if (pathname !== API_BASE && !pathname.startsWith(`${API_BASE}/`)) return send(404, { error: "not-found" });
    try {
      return await route(req, env);
    } catch (e) {
      if (e instanceof HttpError) return send(e.status, { error: e.message, message: e.message, ...e.body });
      return send(500, { error: String((e as Error)?.message ?? e) });
    }
  };
}
