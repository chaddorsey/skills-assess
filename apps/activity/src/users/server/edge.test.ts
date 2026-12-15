// Plan 032, unit CF2 (docs/completion/032-CF.md): the online host's server (users/server/edge.ts) against Cloudflare's
// LOCAL emulation of D1 and R2 (Miniflare, workerd's own SQLite and object store; no network, no account), with the
// tables made by the migration the owner applies (migrations/0001_users.sql).
//  - The behaviours of users/server/api.test.ts (plan 029 DU2), case for case: routes, the append rule (last + 1, else
//    409 with the last; an identical resend is 200), the record's own validation, content, marks, the place, copy,
//    reset backups (at most 3), no listing, hostile ids and names, body caps. Where api.test.ts looks at files on
//    disk, this looks at the D1 rows and the R2 objects.
//  - What only this backing has: a mark over 1,000,000 bytes kept in R2; objects shared by a copy and deleted only
//    when no row names them; two appends of one seq at once (one wins, the other is 409).
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Miniflare, convertV4MiniflareOptions } from "miniflare";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createMemoryStore } from "../../evidence/store";
import { createRecord } from "../../evidence/record";
import { CAPS } from "./rules";
import { createEdgeUsersApi, MARK_INLINE_MAX, type D1Database, type R2Bucket, type UsersEnv } from "./edge";

const A = "quiet-otter-lamp-42";
const B = "brave-cactus-kite-17";
const FLOOD = "flooding-model";
const HERE = path.dirname(fileURLToPath(import.meta.url));
const MIGRATION = path.resolve(HERE, "../../../migrations/0001_users.sql");

let mf: Miniflare;
let env: UsersEnv;
let db: D1Database;
let bucket: R2Bucket & { list(o?: { prefix?: string }): Promise<{ objects: { key: string }[] }> };
const api = createEdgeUsersApi({ now: () => 5000 });

beforeAll(async () => {
  // Miniflare 5 takes a new options shape; its own converter takes the classic one (one Worker, a D1, an R2).
  mf = new Miniflare(
    convertV4MiniflareOptions({
      modules: true,
      script: "export default { fetch() { return new Response('') } }",
      compatibilityDate: "2026-12-01",
      d1Databases: ["DB"],
      r2Buckets: ["PIECES"],
    }),
  );
  db = (await mf.getD1Database("DB")) as unknown as D1Database;
  bucket = (await mf.getR2Bucket("PIECES")) as unknown as typeof bucket;
  env = { DB: db, PIECES: bucket };
  // The migration, statement by statement (comments stripped).
  const sql = readFileSync(MIGRATION, "utf8")
    .split("\n")
    .filter((l) => !l.trim().startsWith("--"))
    .join("\n");
  for (const stmt of sql.split(";").map((s) => s.trim()).filter(Boolean)) await db.prepare(stmt).run();
}, 60_000);
afterAll(async () => {
  await mf?.dispose();
});

async function call(method: string, p: string, body?: string, headers: Record<string, string> = {}): Promise<{ status: number; body: any; text: string }> {
  const init: RequestInit = { method, headers: body === undefined ? headers : { "Content-Type": "application/json", ...headers } };
  if (body !== undefined) init.body = body;
  const res = await api(new Request(`http://skills-assess.test${p}`, init), env);
  const text = await res.text();
  let parsed: unknown = text;
  try {
    parsed = JSON.parse(text);
  } catch {
    // left as text
  }
  expect(res.headers.get("cache-control")).toBe("no-store");
  return { status: res.status, body: parsed, text };
}
const raw = async (method: string, p: string, body?: string) => {
  const r = await call(method, p, body);
  return { status: r.status, body: r.body };
};
const json = (v: unknown): string => JSON.stringify(v);
const rows = async (sql: string, ...binds: unknown[]): Promise<any[]> => (await db.prepare(sql).bind(...binds).all()).results;
const objectKeys = async (): Promise<string[]> => (await bucket.list()).objects.map((o) => o.key).sort();
const snapshot = async (): Promise<string> =>
  JSON.stringify({
    users: await rows("SELECT * FROM users ORDER BY slot"),
    entries: await rows("SELECT slot, sim, seq FROM entries ORDER BY slot, sim, seq"),
    marks: await rows("SELECT slot, mkey FROM marks ORDER BY slot, mkey"),
    pieces: await rows("SELECT * FROM pieces ORDER BY slot, sim, item, piece"),
    objects: await objectKeys(),
  });

// Real entries, made by the record itself.
function realEntries(n: number): any[] {
  const store = createMemoryStore([], FLOOD);
  const rec = createRecord({ store, now: () => 1000, sessionId: "s-1" });
  for (let i = 0; store.load().length < n; i++) rec.setRung(`a2p${(i % 6) + 1}`);
  return store.load().slice(0, n) as any[];
}

describe("routes and storage (api.test.ts's cases, on D1 and R2)", () => {
  it("health; an unknown user is 404; PUT creates it (201, then 200); GET answers it whole", async () => {
    expect(await raw("GET", "/api/users")).toEqual({ status: 200, body: { api: "hazbot-demo-users", version: 1 } });
    expect((await raw("GET", `/api/users/${A}`)).status).toBe(404);
    expect((await raw("GET", `/api/users/${A}`)).body.error).toBe("unknown-user");
    expect(await raw("PUT", `/api/users/${A}`)).toEqual({ status: 201, body: { id: A, made: true } });
    expect(await raw("PUT", `/api/users/${A}`)).toEqual({ status: 200, body: { id: A, made: false } });
    expect(await raw("GET", `/api/users/${A}`)).toEqual({ status: 200, body: { id: A, place: null, records: {}, marks: {}, content: [] } });
    expect(await rows("SELECT slot, made, place FROM users")).toEqual([{ slot: A, made: 5000, place: null }]);
  });

  it("appends: last + 1 only; 409 with the last otherwise; an identical resend is 200; stored as received, in order", async () => {
    const es = realEntries(4);
    for (const e of es.slice(0, 3)) expect(await raw("POST", `/api/users/${A}/records/${FLOOD}/entries`, json(e))).toEqual({ status: 200, body: { last: e.seq } });
    expect(await raw("POST", `/api/users/${A}/records/${FLOOD}/entries`, json({ ...es[3], seq: 5 }))).toEqual({ status: 409, body: { error: "seq", last: 3 } });
    expect(await raw("POST", `/api/users/${A}/records/${FLOOD}/entries`, json(es[1]))).toEqual({ status: 200, body: { last: 3, already: true } });
    expect(await raw("POST", `/api/users/${A}/records/${FLOOD}/entries`, json({ ...es[1], at: 999 }))).toEqual({ status: 409, body: { error: "seq", last: 3 } });
    const stored = await rows("SELECT seq, line FROM entries WHERE slot = ? AND sim = ? ORDER BY seq", A, FLOOD);
    expect(stored.map((r) => r.line)).toEqual(es.slice(0, 3).map((e) => JSON.stringify(e)));
    const place = (await raw("GET", `/api/users/${A}/place`)).body.place;
    expect(place).toEqual({ sim: FLOOD, page: es.slice(0, 3).filter((e) => e.kind === "rung").at(-1).enteredRung, at: 5000 });
    expect((await raw("GET", `/api/users/${A}`)).body.records[FLOOD]).toEqual(es.slice(0, 3));
  });

  it("the record's own validation refuses a malformed entry (400); the shape is checked first", async () => {
    const r = await raw("POST", `/api/users/${A}/records/${FLOOD}/entries`, json({ kind: "saved", seq: 4, at: 1, item: "x" }));
    expect(r.status).toBe(400);
    expect(r.body.error).toMatch(/entry refused/);
    expect(r.body.message).toMatch(/entry refused/);
    expect((await raw("POST", `/api/users/${A}/records/${FLOOD}/entries`, json({ seq: 4, at: 1 }))).status).toBe(400);
    expect((await raw("POST", `/api/users/${A}/records/${FLOOD}/entries`, json({ kind: "x", seq: 0, at: 1 }))).status).toBe(400);
    expect((await raw("POST", `/api/users/${A}/records/${FLOOD}/entries`, json([1, 2]))).status).toBe(400);
    expect((await raw("POST", `/api/users/${A}/records/${FLOOD}/entries`, "{not json")).status).toBe(400);
    const unknown = await raw("POST", `/api/users/${B}/records/${FLOOD}/entries`, json(realEntries(1)[0]));
    expect(unknown.status).toBe(404);
    expect(unknown.body.error).toBe("unknown-user");
    expect(await rows("SELECT COUNT(*) AS n FROM entries")).toEqual([{ n: 3 }]);
  });

  it("two appends of the same seq at once: one is appended, the other is 409 (the database decides)", async () => {
    const next = realEntries(4)[3];
    const other = { ...next, at: 4242 };
    const rs = await Promise.all([
      raw("POST", `/api/users/${A}/records/${FLOOD}/entries`, json(next)),
      raw("POST", `/api/users/${A}/records/${FLOOD}/entries`, json(other)),
    ]);
    expect(rs.map((r) => r.status).sort()).toEqual([200, 409]);
    expect(rs.find((r) => r.status === 409)!.body).toEqual({ error: "seq", last: 4 });
    expect(await rows("SELECT COUNT(*) AS n FROM entries WHERE slot = ? AND seq = 4", A)).toEqual([{ n: 1 }]);
  });

  it("content: put, get, delete an item, clear a simulation; values in R2, rows in D1", async () => {
    const item = "run:s-1:12";
    expect((await raw("PUT", `/api/users/${A}/content/${FLOOD}/${encodeURIComponent(item)}/picture`, json("data:image/jpeg;base64,AA"))).status).toBe(200);
    expect((await raw("PUT", `/api/users/${A}/content/${FLOOD}/${item}/state`, json({ a: 1 }))).status).toBe(200);
    expect(await rows("SELECT sim, item, piece FROM pieces WHERE slot = ? ORDER BY piece", A)).toEqual([
      { sim: FLOOD, item, piece: "picture" },
      { sim: FLOOD, item, piece: "state" },
    ]);
    expect((await objectKeys()).length).toBe(2);
    expect(await raw("GET", `/api/users/${A}/content/${FLOOD}/${item}/picture`)).toEqual({ status: 200, body: "data:image/jpeg;base64,AA" });
    // The bytes as stored (the dev server answers the stored text as is).
    expect((await call("GET", `/api/users/${A}/content/${FLOOD}/${item}/state`)).text).toBe('{"a":1}');
    // Overwriting a piece replaces its object (the old one is deleted).
    expect((await raw("PUT", `/api/users/${A}/content/${FLOOD}/${item}/state`, json({ a: 2 }))).status).toBe(200);
    expect((await objectKeys()).length).toBe(2);
    expect((await raw("GET", `/api/users/${A}/content/${FLOOD}/${item}/state`)).body).toEqual({ a: 2 });
    expect((await raw("GET", `/api/users/${A}/content/${FLOOD}/${item}/replay`)).status).toBe(404);
    expect((await raw("GET", `/api/users/${A}`)).body.content).toEqual([
      { sim: FLOOD, item, piece: "picture" },
      { sim: FLOOD, item, piece: "state" },
    ]);
    expect(await raw("DELETE", `/api/users/${A}/content/${FLOOD}/${item}`)).toEqual({ status: 200, body: { ok: true } });
    expect((await raw("GET", `/api/users/${A}`)).body.content).toEqual([]);
    expect(await objectKeys()).toEqual([]);
    await raw("PUT", `/api/users/${A}/content/${FLOOD}/m1/picture`, json("p"));
    expect(await raw("DELETE", `/api/users/${A}/content/${FLOOD}`)).toEqual({ status: 200, body: { removed: 1 } });
    expect(await objectKeys()).toEqual([]);
    expect((await raw("PUT", `/api/users/${A}/content/${FLOOD}/m1/picture`, "{nope")).status).toBe(400);
    expect((await raw("PUT", `/api/users/${B}/content/${FLOOD}/m1/picture`, json("p"))).status).toBe(404);
    expect(await objectKeys()).toEqual([]);
  });

  it("marks and the place", async () => {
    expect((await raw("PUT", `/api/users/${A}/marks/storyboard:geo-flood-678`, json({ value: "{\"v\":1}" }))).status).toBe(200);
    expect((await raw("GET", `/api/users/${A}`)).body.marks).toEqual({ "storyboard:geo-flood-678": "{\"v\":1}" });
    expect((await raw("PUT", `/api/users/${A}/marks/storyboard:geo-flood-678`, json({ value: 3 }))).status).toBe(400);
    expect((await raw("DELETE", `/api/users/${A}/marks/storyboard:geo-flood-678`)).status).toBe(200);
    expect((await raw("GET", `/api/users/${A}`)).body.marks).toEqual({});
    expect((await raw("PUT", `/api/users/${A}/place`, json({ sim: FLOOD, page: "a2p6", at: 77 }))).status).toBe(200);
    expect((await raw("GET", `/api/users/${A}/place`)).body.place).toEqual({ sim: FLOOD, page: "a2p6", at: 77 });
    expect((await raw("PUT", `/api/users/${A}/place`, json({ sim: "../x", page: "a2p6", at: 77 }))).status).toBe(400);
    expect((await raw("GET", `/api/users/${B}/place`)).status).toBe(404);
    expect((await raw("PUT", `/api/users/${B}/place`, json({ sim: FLOOD, page: "a2p6", at: 77 }))).status).toBe(404);
    expect((await raw("PUT", `/api/users/${B}/marks/k1`, json({ value: "x" }))).status).toBe(404);
  });

  it("a mark too large for a D1 row is kept in R2 and read back whole; replacing it deletes the object", async () => {
    const big = "b".repeat(MARK_INLINE_MAX + 1);
    expect((await raw("PUT", `/api/users/${A}/marks/storyboard:big`, json({ value: big }))).status).toBe(200);
    expect(await rows("SELECT value IS NULL AS inR2, object LIKE 'm/%' AS named FROM marks WHERE slot = ? AND mkey = ?", A, "storyboard:big")).toEqual([{ inR2: 1, named: 1 }]);
    expect((await objectKeys()).filter((k) => k.startsWith("m/")).length).toBe(1);
    expect((await raw("GET", `/api/users/${A}`)).body.marks["storyboard:big"]).toBe(big);
    // The largest mark the cap allows (2 MiB of body) still goes in.
    const largest = "c".repeat(CAPS.mark - 20);
    expect((await raw("PUT", `/api/users/${A}/marks/storyboard:big`, json({ value: largest }))).status).toBe(200);
    expect((await objectKeys()).filter((k) => k.startsWith("m/")).length).toBe(1);
    expect((await raw("PUT", `/api/users/${A}/marks/storyboard:big`, json({ value: "small" }))).status).toBe(200);
    expect((await objectKeys()).filter((k) => k.startsWith("m/"))).toEqual([]);
    expect((await raw("DELETE", `/api/users/${A}/marks/storyboard:big`)).status).toBe(200);
  });

  it("copy: to a new id only; the source is untouched; objects are shared and outlive a delete in one of them", async () => {
    await raw("PUT", `/api/users/${A}/content/${FLOOD}/run:s-1:9/picture`, json("shared-picture"));
    await raw("PUT", `/api/users/${A}/marks/storyboard:geo-flood-678`, json({ value: "sb" }));
    expect(await raw("POST", `/api/users/${A}/copy`, json({ to: B }))).toEqual({ status: 201, body: { id: B } });
    const a = (await raw("GET", `/api/users/${A}`)).body;
    const b = (await raw("GET", `/api/users/${B}`)).body;
    expect({ ...b, id: A }).toEqual(a);
    expect(a.records[FLOOD].length).toBe(4);
    expect((await objectKeys()).length).toBe(1);
    expect((await raw("POST", `/api/users/${A}/copy`, json({ to: B }))).status).toBe(409);
    expect((await raw("POST", `/api/users/${A}/copy`, json({ to: B }))).body.error).toBe("exists");
    expect((await raw("POST", `/api/users/${A}/copy`, json({ to: A }))).status).toBe(400);
    expect((await raw("POST", `/api/users/${A}/copy`, json({ to: "../../x" }))).status).toBe(400);
    expect((await raw("POST", `/api/users/clear-amber-mint-33/copy`, json({ to: "clear-amber-mint-34" }))).status).toBe(404);
    // B's copy of the picture goes; A's stays readable.
    expect((await raw("DELETE", `/api/users/${B}/content/${FLOOD}`)).body).toEqual({ removed: 1 });
    expect((await raw("GET", `/api/users/${A}/content/${FLOOD}/run:s-1:9/picture`)).body).toBe("shared-picture");
    expect((await objectKeys()).length).toBe(1);
  });

  it("reset keeps the id, empties the user, keeps <id>.<n>; at most 3 backups; a dropped backup's objects go", async () => {
    for (let i = 1; i <= 4; i++) {
      await raw("POST", `/api/users/${B}/records/${FLOOD}/entries`, json(realEntries(1)[0]));
      await raw("PUT", `/api/users/${B}/content/${FLOOD}/run:s-1:${i}/picture`, json(`b-picture-${i}`));
      expect(await raw("POST", `/api/users/${B}/reset`)).toEqual({ status: 200, body: { backup: i } });
      expect((await raw("GET", `/api/users/${B}`)).body).toEqual({ id: B, place: null, records: {}, marks: {}, content: [] });
    }
    expect((await rows("SELECT slot FROM users WHERE slot LIKE ? ORDER BY slot", `${B}.%`)).map((r) => r.slot)).toEqual([`${B}.2`, `${B}.3`, `${B}.4`]);
    expect(await rows("SELECT COUNT(*) AS n FROM entries WHERE slot = ?", `${B}.4`)).toEqual([{ n: 1 }]);
    // Backup 1's rows went with it (cascade), and its picture's object (named by no other row).
    expect(await rows("SELECT COUNT(*) AS n FROM entries WHERE slot = ?", `${B}.1`)).toEqual([{ n: 0 }]);
    expect(await rows("SELECT COUNT(*) AS n FROM pieces WHERE slot LIKE ?", `${B}.%`)).toEqual([{ n: 3 }]);
    // Objects: A's shared picture, and the three kept backups' pictures.
    expect((await objectKeys()).length).toBe(4);
    expect((await raw("POST", `/api/users/clear-amber-mint-33/reset`)).status).toBe(404);
  });

  it("no route lists the users", async () => {
    expect((await raw("GET", "/api/users/")).body).toEqual({ api: "hazbot-demo-users", version: 1 });
    expect((await raw("GET", "/api/users/list")).status).toBe(400);
    expect((await raw("POST", "/api/users")).status).toBe(405);
  });
});

describe("hostile ids and names never write anything", () => {
  const hostile: [string, string, string?][] = [
    ["PUT", "/api/users/..%2F..%2Fescape-a-b-12"],
    ["PUT", "/api/users/../../escape"],
    ["PUT", "/api/users/%2e%2e"],
    ["PUT", "/api/users/quiet-otter-lamp-42%2F..%2F..%2Fx"],
    ["PUT", "/api/users/QUIET-OTTER-LAMP-42"],
    ["PUT", "/api/users/quiet-otter-lamp-42.1"],
    ["PUT", `/api/users/${A}/content/..%2F..%2F..%2Fx/i/picture`, json("x")],
    ["PUT", `/api/users/${A}/content/${FLOOD}/..%2F..%2F..%2Fx/picture`, json("x")],
    ["PUT", `/api/users/${A}/content/${FLOOD}/..%5C..%5Cx/picture`, json("x")],
    ["PUT", `/api/users/${A}/content/${FLOOD}/a..b/picture`, json("x")],
    ["PUT", `/api/users/${A}/content/${FLOOD}/.hidden/picture`, json("x")],
    ["PUT", `/api/users/${A}/content/${FLOOD}/ok/..%2F..%2Fpicture`, json("x")],
    ["PUT", `/api/users/${A}/content/${FLOOD}/ok/picture%00`, json("x")],
    ["PUT", `/api/users/${A}/marks/..%2F..%2Fstate.json`, json({ value: "x" })],
    ["POST", `/api/users/${A}/records/..%2F..%2Fx/entries`, json({ kind: "x", seq: 1, at: 1 })],
    ["POST", `/api/users/${A}/records/${FLOOD}%2F..%2F..%2Fx/entries`, json({ kind: "x", seq: 1, at: 1 })],
    ["POST", `/api/users/${A}/copy`, json({ to: "../../../tmp/x-y-z-12" })],
    ["GET", `/api/users/${A}/content/${FLOOD}/..%2F..%2F..%2F..%2Fetc/picture`],
    ["GET", "/api/users/%E0%A4%A"],
    // Only here: SQL in a name never reaches SQL (every value is bound, and the names are checked first).
    ["PUT", `/api/users/${A}/marks/x';DROP%20TABLE%20users;--`, json({ value: "x" })],
  ];
  it.each(hostile)("%s %s is refused", async (method, p, body) => {
    const before = await snapshot();
    const r = await raw(method, p, body);
    expect(r.status).toBeGreaterThanOrEqual(400);
    expect(r.status).toBeLessThan(500);
    expect(await snapshot()).toBe(before);
  });

  // A raw or encoded `..` segment never reaches the Function as such: the URL parser (WHATWG; workerd's, and Node's
  // here) resolves it first, so the dev server's "refused before parsing" has no counterpart. What arrives is
  // another, ordinary route, answered by its own rules. api.test.ts's case `PUT .../marks/..` arrives as
  // `PUT /api/users/<A>/` (create A: it exists, so 200 `made: false`, nothing written). Recorded in 032-CF.md.
  it("a `..` segment is resolved by the URL parser before the Function sees it; nothing is written", async () => {
    expect(new Request(`http://h/api/users/${A}/marks/..`).url).toBe(`http://h/api/users/${A}/`);
    expect(new Request("http://h/api/users/%2e%2e").url).toBe("http://h/api/");
    const before = await snapshot();
    expect(await raw("PUT", `/api/users/${A}/marks/..`, json({ value: "x" }))).toEqual({ status: 200, body: { id: A, made: false } });
    expect(await snapshot()).toBe(before);
  });

  it("a body over the cap is refused (413) and nothing is written, with or without a declared length", async () => {
    const before = await snapshot();
    const big = json({ kind: "x", seq: 1, at: 1, pad: "x".repeat(CAPS.entry) });
    expect((await raw("POST", `/api/users/${A}/records/wildfire-model/entries`, big)).status).toBe(413);
    // A streamed body (no Content-Length): the cap is applied as it is read.
    const enc = new TextEncoder().encode(big);
    const stream = new ReadableStream<Uint8Array>({
      start(c) {
        for (let i = 0; i < enc.byteLength; i += 65536) c.enqueue(enc.slice(i, i + 65536));
        c.close();
      },
    });
    const res = await api(new Request(`http://skills-assess.test/api/users/${A}/records/wildfire-model/entries`, { method: "POST", body: stream, duplex: "half" } as RequestInit), env);
    expect(res.status).toBe(413);
    expect(await snapshot()).toBe(before);
  });

  it("anything not under /api/users is answered 404 (the Function sees only /api/...)", async () => {
    expect((await raw("GET", "/api/usersX")).status).toBe(404);
    expect((await raw("GET", "/api/other")).body).toEqual({ error: "not-found" });
  });
});
