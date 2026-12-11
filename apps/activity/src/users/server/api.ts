// Plan 029, unit DU2 (docs/plans/2026-12-10-029-feat-demo-users-and-shared-records-plan.md, DU-D5, D6, D8, D9, D11;
// docs/completion/029-DU2.md): the SHARED backing's server. NODE ONLY: it is mounted on the dev server by
// users/server/plugin.ts (vite.config.ts) and is never imported by the page, the dashboard or the summary (the client
// side is users/shared.ts, which speaks to it over HTTP).
//
// Storage: files under `$HAZBOT_DEMO_USERS`, else `~/hazbot-data/demo-users/`, OUTSIDE the repo. One folder per user:
//   <root>/<id>/state.json                       { made, marks: { <key>: <string> }, place: { sim, page, at } | null }
//   <root>/<id>/records/<sim>.jsonl               the record of one simulation, one entry per line, appended to
//   <root>/<id>/content/<sim>/<item>/<piece>.json one content piece (its value as JSON); `:` in an item id is `~`
//   <root>/<id>.<n>/                              the user before its n-th reset (DU-D9); at most MAX_BACKUPS kept
//
// Every name taken from a request is checked before it is used: the id by its shape (users/id.ts isUserId), the
// simulation against the known keys, the item, the piece and the mark key against a strict character set (no `/`,
// no `\`, no `..`); and every path is resolved and asserted to lie inside the root. Bodies are capped per route.
// An appended entry is parsed, checked for the record's shape (kind, seq, at), and checked with the record's own
// validation (users/server/checks.ts, export.ts parseExport, run over the stored record plus the new line).
//
// Appends (DU-D8): accepted only when the entry's seq is the stored last + 1; otherwise 409 with the stored last seq.
// A resend of an entry the server already holds, byte for byte, is answered 200 (`already: true`), so a client whose
// answer was lost can resend safely.
//
// No route lists the users on the server: ids are the only key (DU-D11; DU1 note section 4).
import { promises as fs } from "node:fs";
import type { IncomingMessage, ServerResponse } from "node:http";
import os from "node:os";
import path from "node:path";
import { API_BASE, DEMO_USERS_API, DEMO_USERS_API_VERSION } from "../api-shape";
import { isUserId } from "../id";

export { API_BASE, DEMO_USERS_API, DEMO_USERS_API_VERSION };

// The simulation keys (sims/index.ts SIM_KEYS; users/server/api.test.ts checks the two agree). Not imported from the
// registry: it pulls in every adapter, which this Node module must not load.
export const DEMO_USER_SIMS: readonly string[] = ["wildfire-model", "flooding-model", "connected-bio-spaces", "evolution-readiness", "lab"];
// contracts CONTENT_PIECES (api.test.ts checks the two agree).
export const DEMO_USER_PIECES: readonly string[] = ["picture", "state", "replay"];
// users/local.ts MAX_BACKUPS (api.test.ts checks the two agree).
export const SERVER_MAX_BACKUPS = 3;

// Request body caps, in bytes.
export const CAPS = {
  entry: 512 * 1024, // one record entry (a storyboard entry is at most 131072 characters)
  content: 16 * 1024 * 1024, // one content piece (a picture, an end state, a replay piece)
  mark: 2 * 1024 * 1024, // one mark (the storyboard's working copy)
  small: 4 * 1024, // place, copy
} as const;

// An item id (evidence/saved.ts itemIdOf: `run:<session>:<seq>`, `moment:<session>:<seq>:<seq>`) and a mark key
// (`storyboard:<curriculum>`): letters, digits, `:`, `.`, `_`, `-`; starting with a letter or digit; no `..`.
const ITEM_SHAPE = /^[A-Za-z0-9][A-Za-z0-9:._-]{0,199}$/;
const MARK_SHAPE = /^[A-Za-z0-9][A-Za-z0-9:._-]{0,119}$/;
const PAGE_SHAPE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,59}$/;
export const isItemName = (s: string): boolean => ITEM_SHAPE.test(s) && !s.includes("..");
export const isMarkKey = (s: string): boolean => MARK_SHAPE.test(s) && !s.includes("..");
export const isSimKey = (s: string): boolean => DEMO_USER_SIMS.includes(s);
export const isPiece = (s: string): boolean => DEMO_USER_PIECES.includes(s);
// The item's folder name: `:` is not a safe file-name character everywhere; `~` is not in ITEM_SHAPE.
const itemDir = (item: string): string => item.replace(/:/g, "~");
const itemOfDir = (dir: string): string => dir.replace(/~/g, ":");

export const defaultDemoUsersRoot = (): string => process.env.HAZBOT_DEMO_USERS || path.join(os.homedir(), "hazbot-data", "demo-users");

export interface UserPlace {
  readonly sim: string;
  readonly page: string | null;
  readonly at: number;
}
interface UserState {
  made: number;
  marks: Record<string, string>;
  place: UserPlace | null;
}

// The record's own validation of one more entry, given the stored record's text (users/server/checks.ts). Null: fine.
export interface EntryChecks {
  entryProblem(priorText: string, line: string): string | null;
}

export interface DemoUsersApiOptions {
  readonly root: string;
  // Loaded lazily (the dev server loads checks.ts through its own module graph).
  readonly checks: () => Promise<EntryChecks>;
  readonly now?: () => number;
}

class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly body: Record<string, unknown> = {},
  ) {
    super(message);
  }
}

const isPlace = (p: unknown): p is UserPlace => {
  if (typeof p !== "object" || p === null || Array.isArray(p)) return false;
  const o = p as Record<string, unknown>;
  return (
    typeof o.sim === "string" &&
    isSimKey(o.sim) &&
    (o.page === null || (typeof o.page === "string" && PAGE_SHAPE.test(o.page))) &&
    typeof o.at === "number" &&
    Number.isFinite(o.at)
  );
};

// The page of a record's latest `rung` entry (users/local.ts pageOfRecord, on parsed lines).
const pageOfLines = (lines: readonly string[]): string | null => {
  for (let i = lines.length - 1; i >= 0; i--) {
    try {
      const e = JSON.parse(lines[i]!) as { kind?: unknown; enteredRung?: unknown };
      if (e.kind === "rung" && typeof e.enteredRung === "string") return e.enteredRung;
    } catch {
      // A corrupt line is skipped, as the browser store skips one.
    }
  }
  return null;
};

const linesOf = (text: string): string[] => text.split("\n").filter((l) => l.trim() !== "");

export function createDemoUsersApi(o: DemoUsersApiOptions) {
  const root = path.resolve(o.root);
  const now = o.now ?? (() => Date.now());

  // Every path is resolved and asserted to lie inside the root (after the names were checked; this is the second wall).
  const inside = (...parts: string[]): string => {
    const p = path.resolve(root, ...parts);
    if (p !== root && !p.startsWith(root + path.sep)) throw new HttpError(400, "path outside the demo-users folder");
    return p;
  };
  const userDir = (id: string): string => inside(id);
  const statePath = (id: string): string => inside(id, "state.json");
  const recordPath = (id: string, sim: string): string => inside(id, "records", `${sim}.jsonl`);
  const simContentDir = (id: string, sim: string): string => inside(id, "content", sim);
  const piecePath = (id: string, sim: string, item: string, piece: string): string => inside(id, "content", sim, itemDir(item), `${piece}.json`);

  // One write at a time per user (appends read the last seq and then write).
  const locks = new Map<string, Promise<unknown>>();
  const locked = <T>(id: string, body: () => Promise<T>): Promise<T> => {
    const prev = locks.get(id) ?? Promise.resolve();
    const next = prev.then(body, body);
    const tail = next.catch(() => undefined);
    locks.set(id, tail);
    void tail.then(() => {
      if (locks.get(id) === tail) locks.delete(id);
    });
    return next;
  };

  const exists = async (p: string): Promise<boolean> => {
    try {
      await fs.stat(p);
      return true;
    } catch {
      return false;
    }
  };
  const writeAtomic = async (p: string, text: string): Promise<void> => {
    await fs.mkdir(path.dirname(p), { recursive: true });
    const tmp = `${p}.tmp-${process.pid}-${Math.random().toString(36).slice(2)}`;
    await fs.writeFile(tmp, text);
    await fs.rename(tmp, p);
  };
  const readState = async (id: string): Promise<UserState> => {
    let text: string;
    try {
      text = await fs.readFile(statePath(id), "utf8");
    } catch {
      throw new HttpError(404, "unknown user", { error: "unknown-user" });
    }
    try {
      const v = JSON.parse(text) as Partial<UserState>;
      const marks: Record<string, string> = {};
      if (v.marks && typeof v.marks === "object") for (const [k, s] of Object.entries(v.marks)) if (isMarkKey(k) && typeof s === "string") marks[k] = s;
      return { made: typeof v.made === "number" ? v.made : 0, marks, place: isPlace(v.place) ? v.place : null };
    } catch {
      return { made: 0, marks: {}, place: null };
    }
  };
  const writeState = (id: string, s: UserState): Promise<void> => writeAtomic(statePath(id), JSON.stringify(s));
  const readRecordText = async (id: string, sim: string): Promise<string> => {
    try {
      return await fs.readFile(recordPath(id, sim), "utf8");
    } catch {
      return "";
    }
  };

  const listContent = async (id: string): Promise<{ sim: string; item: string; piece: string }[]> => {
    const out: { sim: string; item: string; piece: string }[] = [];
    for (const sim of DEMO_USER_SIMS) {
      let items: string[];
      try {
        items = await fs.readdir(simContentDir(id, sim));
      } catch {
        continue;
      }
      for (const d of items.sort()) {
        const item = itemOfDir(d);
        if (!isItemName(item)) continue;
        let files: string[];
        try {
          files = await fs.readdir(inside(id, "content", sim, d));
        } catch {
          continue;
        }
        for (const f of files.sort()) {
          const piece = f.endsWith(".json") ? f.slice(0, -5) : "";
          if (isPiece(piece)) out.push({ sim, item, piece });
        }
      }
    }
    return out;
  };

  const backupsOf = async (id: string): Promise<number[]> => {
    const names = await fs.readdir(root).catch(() => [] as string[]);
    const prefix = `${id}.`;
    return names
      .filter((n) => n.startsWith(prefix) && /^[0-9]+$/.test(n.slice(prefix.length)))
      .map((n) => Number(n.slice(prefix.length)))
      .sort((a, b) => a - b);
  };

  const readBody = (req: IncomingMessage, cap: number): Promise<string> =>
    new Promise((resolve, reject) => {
      const declared = Number(req.headers["content-length"] ?? "NaN");
      if (Number.isFinite(declared) && declared > cap) {
        reject(new HttpError(413, `body over ${cap} bytes`));
        req.resume();
        return;
      }
      const chunks: Buffer[] = [];
      let size = 0;
      let failed = false;
      req.on("data", (c: Buffer) => {
        if (failed) return;
        size += c.length;
        if (size > cap) {
          failed = true;
          reject(new HttpError(413, `body over ${cap} bytes`));
          return;
        }
        chunks.push(c);
      });
      req.on("end", () => {
        if (!failed) resolve(Buffer.concat(chunks).toString("utf8"));
      });
      req.on("error", (e) => {
        if (!failed) reject(e);
      });
    });
  const readJson = async (req: IncomingMessage, cap: number): Promise<unknown> => {
    const text = await readBody(req, cap);
    try {
      return JSON.parse(text) as unknown;
    } catch {
      throw new HttpError(400, "the body is not JSON");
    }
  };

  const send = (res: ServerResponse, status: number, body: unknown, raw = false): void => {
    res.statusCode = status;
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.setHeader("Cache-Control", "no-store");
    res.end(raw ? (body as string) : JSON.stringify(body));
  };

  const needUser = async (id: string): Promise<void> => {
    if (!(await exists(statePath(id)))) throw new HttpError(404, "unknown user", { error: "unknown-user" });
  };

  // ---- Route handlers --------------------------------------------------------------------------------------------

  const getUser = async (id: string) => {
    const state = await readState(id);
    const records: Record<string, unknown[]> = {};
    for (const sim of DEMO_USER_SIMS) {
      const text = await readRecordText(id, sim);
      if (text === "") continue;
      const entries: unknown[] = [];
      for (const l of linesOf(text)) {
        try {
          entries.push(JSON.parse(l));
        } catch {
          // skipped, as the browser store skips a corrupt value
        }
      }
      records[sim] = entries;
    }
    return { id, place: state.place, records, marks: state.marks, content: await listContent(id) };
  };

  const createUser = async (id: string): Promise<boolean> =>
    locked(id, async () => {
      if (await exists(statePath(id))) return false;
      await fs.mkdir(userDir(id), { recursive: true });
      await writeState(id, { made: now(), marks: {}, place: null });
      return true;
    });

  const append = async (id: string, sim: string, body: unknown): Promise<{ status: number; body: Record<string, unknown> }> => {
    if (typeof body !== "object" || body === null || Array.isArray(body)) throw new HttpError(400, "an entry is a JSON object");
    const e = body as Record<string, unknown>;
    if (typeof e.kind !== "string" || e.kind === "") throw new HttpError(400, "the entry has no kind");
    if (typeof e.seq !== "number" || !Number.isInteger(e.seq) || e.seq < 1) throw new HttpError(400, "the entry's seq is not a positive integer");
    if (typeof e.at !== "number" || !Number.isFinite(e.at)) throw new HttpError(400, "the entry's at is not a number");
    const line = JSON.stringify(e);
    const checks = await o.checks();
    return locked(id, async () => {
      await needUser(id);
      const text = await readRecordText(id, sim);
      const lines = linesOf(text);
      let last = 0;
      const seqOf = (l: string): number => {
        try {
          const s = (JSON.parse(l) as { seq?: unknown }).seq;
          return typeof s === "number" ? s : 0;
        } catch {
          return 0;
        }
      };
      if (lines.length > 0) last = seqOf(lines[lines.length - 1]!);
      if (e.seq !== last + 1) {
        // A resend of what is already held, byte for byte: done.
        if ((e.seq as number) <= last && lines.some((l) => l === line)) return { status: 200, body: { last, already: true } };
        return { status: 409, body: { error: "seq", last } };
      }
      const problem = checks.entryProblem(text === "" || text.endsWith("\n") ? text : `${text}\n`, line);
      if (problem !== null) throw new HttpError(400, `entry refused: ${problem}`);
      await fs.mkdir(path.dirname(recordPath(id, sim)), { recursive: true });
      await fs.appendFile(recordPath(id, sim), `${line}\n`);
      // Where the user is (DU-D7): this simulation, its record's latest page, now.
      const state = await readState(id);
      state.place = { sim, page: pageOfLines([...lines, line]), at: now() };
      await writeState(id, state);
      return { status: 200, body: { last: e.seq } };
    });
  };

  const reset = async (id: string): Promise<number> =>
    locked(id, async () => {
      await needUser(id);
      const backups = await backupsOf(id);
      const n = (backups.length ? Math.max(...backups) : 0) + 1;
      await fs.rename(userDir(id), inside(`${id}.${n}`));
      await fs.mkdir(userDir(id), { recursive: true });
      await writeState(id, { made: now(), marks: {}, place: null });
      const kept = [...backups, n];
      while (kept.length > SERVER_MAX_BACKUPS) await fs.rm(inside(`${id}.${kept.shift()!}`), { recursive: true, force: true });
      return n;
    });

  const copy = async (id: string, to: string): Promise<void> =>
    locked(id, () =>
      locked(to, async () => {
        await needUser(id);
        if (await exists(userDir(to))) throw new HttpError(409, "that id is taken", { error: "exists" });
        const tmp = inside(`${to}.copying-${process.pid}-${Math.random().toString(36).slice(2, 8)}`);
        await fs.cp(userDir(id), tmp, { recursive: true });
        const state = await readState(id);
        await writeAtomic(path.join(tmp, "state.json"), JSON.stringify({ ...state, made: now() }));
        await fs.rename(tmp, userDir(to));
      }),
    );

  // ---- The router ------------------------------------------------------------------------------------------------

  const route = async (req: IncomingMessage, res: ServerResponse): Promise<void> => {
    // A `.` or `..` segment (raw or encoded) is refused before the URL is parsed (parsing would resolve it).
    const rawPath = (req.url ?? "/").split("?")[0]!;
    if (rawPath.split("/").some((seg) => /^(\.|%2e){1,2}$/i.test(seg))) throw new HttpError(400, "a bad path");
    const url = new URL(req.url ?? "/", "http://localhost");
    if (url.pathname !== API_BASE && !url.pathname.startsWith(`${API_BASE}/`)) throw new HttpError(404, "not an API route");
    let parts: string[];
    try {
      parts = url.pathname.slice(API_BASE.length).split("/").filter((p) => p !== "").map(decodeURIComponent);
    } catch {
      throw new HttpError(400, "a bad path");
    }
    const method = req.method ?? "GET";
    // Health (the client's probe): GET /api/users.
    if (parts.length === 0) {
      if (method !== "GET") throw new HttpError(405, "method not allowed");
      return send(res, 200, { api: DEMO_USERS_API, version: DEMO_USERS_API_VERSION });
    }
    const id = parts[0]!;
    if (!isUserId(id)) throw new HttpError(400, "not a user id", { error: "bad-id" });
    const rest = parts.slice(1);
    const key = `${method} ${rest.map((p, i) => (i === 0 ? p : "*")).join("/")}`;

    if (rest.length === 0) {
      if (method === "GET") return send(res, 200, await getUser(id));
      if (method === "PUT") {
        const made = await createUser(id);
        return send(res, made ? 201 : 200, { id, made });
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
        const r = await append(id, s, body);
        return send(res, r.status, r.body);
      }
      case "GET content/*/*/*":
      case "PUT content/*/*/*": {
        if (rest.length !== 4) break;
        const s = checkSim();
        const item = checkItem(rest[2]);
        const piece = rest[3]!;
        if (!isPiece(piece)) throw new HttpError(400, "not a content piece", { error: "bad-piece" });
        await needUser(id);
        if (method === "GET") {
          try {
            return send(res, 200, await fs.readFile(piecePath(id, s, item, piece), "utf8"), true);
          } catch {
            throw new HttpError(404, "no such piece", { error: "no-piece" });
          }
        }
        const text = await readBody(req, CAPS.content);
        try {
          JSON.parse(text);
        } catch {
          throw new HttpError(400, "the body is not JSON");
        }
        await writeAtomic(piecePath(id, s, item, piece), text);
        return send(res, 200, { ok: true });
      }
      case "DELETE content/*/*":
      case "DELETE content/*": {
        if (rest.length > 3) break;
        const s = checkSim();
        await needUser(id);
        if (rest.length === 3) {
          const item = checkItem(rest[2]);
          await fs.rm(inside(id, "content", s, itemDir(item)), { recursive: true, force: true });
          return send(res, 200, { ok: true });
        }
        const removed = (await listContent(id)).filter((c) => c.sim === s).length;
        await fs.rm(simContentDir(id, s), { recursive: true, force: true });
        return send(res, 200, { removed });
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
        await locked(id, async () => {
          const state = await readState(id);
          if (method === "PUT") state.marks[k] = (body as { value: string }).value;
          else delete state.marks[k];
          await writeState(id, state);
        });
        return send(res, 200, { ok: true });
      }
      case "GET place":
      case "PUT place": {
        if (method === "GET") return send(res, 200, { place: (await readState(id)).place });
        const body = await readJson(req, CAPS.small);
        if (!isPlace(body)) throw new HttpError(400, "a place is { sim, page, at }");
        await locked(id, async () => {
          const state = await readState(id);
          state.place = { sim: body.sim, page: body.page, at: body.at };
          await writeState(id, state);
        });
        return send(res, 200, { ok: true });
      }
      case "POST reset":
        return send(res, 200, { backup: await reset(id) });
      case "POST copy": {
        const body = (await readJson(req, CAPS.small)) as { to?: unknown } | null;
        const to = body && typeof body === "object" ? body.to : undefined;
        if (!isUserId(to) || to === id) throw new HttpError(400, "not a new user id", { error: "bad-id" });
        await copy(id, to);
        return send(res, 201, { id: to });
      }
      default:
        break;
    }
    throw new HttpError(404, "no such route");
  };

  // Connect-style middleware: answers every request under /api/users; passes on anything else.
  return async function demoUsersMiddleware(req: IncomingMessage, res: ServerResponse, next?: (err?: unknown) => void): Promise<void> {
    const pathname = (req.url ?? "/").split("?")[0]!;
    if (pathname !== API_BASE && !pathname.startsWith(`${API_BASE}/`)) {
      if (next) next();
      else send(res, 404, { error: "not-found" });
      return;
    }
    try {
      await route(req, res);
    } catch (e) {
      if (e instanceof HttpError) send(res, e.status, { error: e.message, message: e.message, ...e.body });
      else send(res, 500, { error: String((e as Error)?.message ?? e) });
    }
  };
}
