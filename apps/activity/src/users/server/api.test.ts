// Plan 029, unit DU2 (docs/completion/029-DU2.md): the shared backing's server, over real HTTP on 127.0.0.1, with its
// users in a temporary folder (never ~/hazbot-data/demo-users).
//  - the routes, the on-disk layout, the append rule (DU-D8: last + 1, else 409 with the last; an identical resend is
//    200), reset backups (DU-D9; at most 3), copy;
//  - validation: the id, the simulation, item / piece / mark names, body caps, the record's own validation; hostile
//    ids and names never write outside the folder;
//  - its constants agree with the page's (SIM_KEYS, CONTENT_PIECES, MAX_BACKUPS).
import { CONTENT_PIECES } from "@hazbot/contracts";
import { mkdtempSync, readdirSync, readFileSync, rmSync, existsSync } from "node:fs";
import { createServer, request, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createMemoryStore } from "../../evidence/store";
import { createRecord } from "../../evidence/record";
import { SIM_KEYS } from "../../sims/index";
import { MAX_BACKUPS } from "../local";
import { createDemoUsersApi, DEMO_USER_PIECES, DEMO_USER_SIMS, SERVER_MAX_BACKUPS, CAPS } from "./api";
import * as checks from "./checks";

const A = "quiet-otter-lamp-42";
const B = "brave-cactus-kite-17";
const FLOOD = "flooding-model";

let parent: string;
let root: string;
let server: Server;
let origin: string;

beforeAll(async () => {
  parent = mkdtempSync(path.join(os.tmpdir(), "hazbot-du2-api-"));
  root = path.join(parent, "demo-users");
  const api = createDemoUsersApi({ root, checks: async () => checks, now: () => 5000 });
  server = createServer((req, res) => void api(req, res));
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
afterAll(async () => {
  await new Promise<void>((r) => server.close(() => r()));
  rmSync(parent, { recursive: true, force: true });
});

// A raw request (fetch would normalise `..` in a path).
function raw(method: string, rawPath: string, body?: string): Promise<{ status: number; body: any }> {
  return new Promise((resolve, reject) => {
    const u = new URL(origin);
    const req = request({ host: u.hostname, port: u.port, method, path: rawPath, headers: body === undefined ? {} : { "Content-Type": "application/json" } }, (res) => {
      const chunks: Buffer[] = [];
      res.on("data", (c: Buffer) => chunks.push(c));
      res.on("end", () => {
        const text = Buffer.concat(chunks).toString("utf8");
        let parsed: unknown = text;
        try {
          parsed = JSON.parse(text);
        } catch {
          // left as text
        }
        resolve({ status: res.statusCode ?? 0, body: parsed });
      });
    });
    req.on("error", reject);
    if (body !== undefined) req.write(body);
    req.end();
  });
}
const json = (v: unknown): string => JSON.stringify(v);

// Real entries, made by the record itself.
function realEntries(n: number): any[] {
  const store = createMemoryStore([], FLOOD);
  const rec = createRecord({ store, now: () => 1000, sessionId: "s-1" });
  for (let i = 0; store.load().length < n; i++) rec.setRung(`a2p${(i % 6) + 1}`);
  return store.load().slice(0, n) as any[];
}

describe("constants agree with the page", () => {
  it("simulations, content pieces, backups", () => {
    expect([...DEMO_USER_SIMS]).toEqual([...SIM_KEYS]);
    expect([...DEMO_USER_PIECES]).toEqual([...CONTENT_PIECES]);
    expect(SERVER_MAX_BACKUPS).toBe(MAX_BACKUPS);
  });
});

describe("routes and layout", () => {
  it("health; an unknown user is 404; PUT creates it (201, then 200); GET answers it whole", async () => {
    expect(await raw("GET", "/api/users")).toEqual({ status: 200, body: { api: "hazbot-demo-users", version: 1 } });
    expect((await raw("GET", `/api/users/${A}`)).status).toBe(404);
    expect((await raw("GET", `/api/users/${A}`)).body.error).toBe("unknown-user");
    expect((await raw("PUT", `/api/users/${A}`)).status).toBe(201);
    expect((await raw("PUT", `/api/users/${A}`)).status).toBe(200);
    expect(await raw("GET", `/api/users/${A}`)).toEqual({ status: 200, body: { id: A, place: null, records: {}, marks: {}, content: [] } });
    expect(JSON.parse(readFileSync(path.join(root, A, "state.json"), "utf8"))).toEqual({ made: 5000, marks: {}, place: null });
  });

  it("appends: last + 1 only; 409 with the last otherwise; an identical resend is 200; the file is JSONL in order", async () => {
    const es = realEntries(4);
    for (const e of es.slice(0, 3)) expect(await raw("POST", `/api/users/${A}/records/${FLOOD}/entries`, json(e))).toEqual({ status: 200, body: { last: e.seq } });
    // a gap
    expect(await raw("POST", `/api/users/${A}/records/${FLOOD}/entries`, json({ ...es[3], seq: 5 }))).toEqual({ status: 409, body: { error: "seq", last: 3 } });
    // an identical resend of seq 2
    expect(await raw("POST", `/api/users/${A}/records/${FLOOD}/entries`, json(es[1]))).toEqual({ status: 200, body: { last: 3, already: true } });
    // a different entry with a taken seq
    expect(await raw("POST", `/api/users/${A}/records/${FLOOD}/entries`, json({ ...es[1], at: 999 }))).toEqual({ status: 409, body: { error: "seq", last: 3 } });
    const text = readFileSync(path.join(root, A, "records", `${FLOOD}.jsonl`), "utf8");
    expect(text).toBe(es.slice(0, 3).map((e) => JSON.stringify(e) + "\n").join(""));
    // The place follows the record's latest rung.
    const place = (await raw("GET", `/api/users/${A}/place`)).body.place;
    expect(place).toEqual({ sim: FLOOD, page: es.slice(0, 3).filter((e) => e.kind === "rung").at(-1).enteredRung, at: 5000 });
    expect((await raw("GET", `/api/users/${A}`)).body.records[FLOOD]).toEqual(es.slice(0, 3));
  });

  it("the record's own validation refuses a malformed entry (400); the shape is checked first", async () => {
    const r = await raw("POST", `/api/users/${A}/records/${FLOOD}/entries`, json({ kind: "saved", seq: 4, at: 1, item: "x" }));
    expect(r.status).toBe(400);
    expect(r.body.error).toMatch(/entry refused/);
    expect((await raw("POST", `/api/users/${A}/records/${FLOOD}/entries`, json({ seq: 4, at: 1 }))).status).toBe(400);
    expect((await raw("POST", `/api/users/${A}/records/${FLOOD}/entries`, json({ kind: "x", seq: 0, at: 1 }))).status).toBe(400);
    expect((await raw("POST", `/api/users/${A}/records/${FLOOD}/entries`, json([1, 2]))).status).toBe(400);
    expect((await raw("POST", `/api/users/${A}/records/${FLOOD}/entries`, "{not json")).status).toBe(400);
    // an unknown user cannot be appended to
    expect((await raw("POST", `/api/users/${B}/records/${FLOOD}/entries`, json(realEntries(1)[0]))).status).toBe(404);
  });

  it("content: put, get, delete an item, clear a simulation; files at content/<sim>/<item with ~>/<piece>.json", async () => {
    const item = "run:s-1:12";
    expect((await raw("PUT", `/api/users/${A}/content/${FLOOD}/${encodeURIComponent(item)}/picture`, json("data:image/jpeg;base64,AA"))).status).toBe(200);
    expect((await raw("PUT", `/api/users/${A}/content/${FLOOD}/${item}/state`, json({ a: 1 }))).status).toBe(200);
    expect(existsSync(path.join(root, A, "content", FLOOD, "run~s-1~12", "picture.json"))).toBe(true);
    expect(await raw("GET", `/api/users/${A}/content/${FLOOD}/${item}/picture`)).toEqual({ status: 200, body: "data:image/jpeg;base64,AA" });
    expect((await raw("GET", `/api/users/${A}/content/${FLOOD}/${item}/replay`)).status).toBe(404);
    expect((await raw("GET", `/api/users/${A}`)).body.content).toEqual([
      { sim: FLOOD, item, piece: "picture" },
      { sim: FLOOD, item, piece: "state" },
    ]);
    expect((await raw("DELETE", `/api/users/${A}/content/${FLOOD}/${item}`)).status).toBe(200);
    expect((await raw("GET", `/api/users/${A}`)).body.content).toEqual([]);
    await raw("PUT", `/api/users/${A}/content/${FLOOD}/m1/picture`, json("p"));
    expect(await raw("DELETE", `/api/users/${A}/content/${FLOOD}`)).toEqual({ status: 200, body: { removed: 1 } });
    expect((await raw("PUT", `/api/users/${A}/content/${FLOOD}/m1/picture`, "{nope")).status).toBe(400);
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
  });

  it("copy: to a new id only; the source is untouched", async () => {
    expect((await raw("POST", `/api/users/${A}/copy`, json({ to: B }))).status).toBe(201);
    const a = (await raw("GET", `/api/users/${A}`)).body;
    const b = (await raw("GET", `/api/users/${B}`)).body;
    expect({ ...b, id: A }).toEqual(a);
    expect((await raw("POST", `/api/users/${A}/copy`, json({ to: B }))).status).toBe(409);
    expect((await raw("POST", `/api/users/${A}/copy`, json({ to: A }))).status).toBe(400);
    expect((await raw("POST", `/api/users/${A}/copy`, json({ to: "../../x" }))).status).toBe(400);
    expect(readdirSync(root).filter((n) => n.includes("copying"))).toEqual([]);
  });

  it("reset keeps the id, empties the user, keeps <id>.<n>; at most 3 backups", async () => {
    for (let i = 1; i <= 4; i++) {
      await raw("POST", `/api/users/${B}/records/${FLOOD}/entries`, json(realEntries(1)[0]));
      expect(await raw("POST", `/api/users/${B}/reset`)).toEqual({ status: 200, body: { backup: i } });
      expect((await raw("GET", `/api/users/${B}`)).body).toEqual({ id: B, place: null, records: {}, marks: {}, content: [] });
    }
    expect(readdirSync(root).filter((n) => n.startsWith(`${B}.`)).sort()).toEqual([`${B}.2`, `${B}.3`, `${B}.4`]);
    expect(existsSync(path.join(root, `${B}.4`, "records", `${FLOOD}.jsonl`))).toBe(true);
    expect((await raw("POST", `/api/users/clear-amber-mint-33/reset`)).status).toBe(404);
  });

  it("no route lists the users", async () => {
    expect((await raw("GET", "/api/users/")).body).toEqual({ api: "hazbot-demo-users", version: 1 });
    expect((await raw("GET", "/api/users/list")).status).toBe(400);
    expect((await raw("POST", "/api/users")).status).toBe(405);
  });
});

describe("hostile ids and names never write outside the folder", () => {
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
    ["PUT", `/api/users/${A}/marks/..`, json({ value: "x" })],
    ["POST", `/api/users/${A}/records/..%2F..%2Fx/entries`, json({ kind: "x", seq: 1, at: 1 })],
    ["POST", `/api/users/${A}/records/${FLOOD}%2F..%2F..%2Fx/entries`, json({ kind: "x", seq: 1, at: 1 })],
    ["POST", `/api/users/${A}/copy`, json({ to: "../../../tmp/x-y-z-12" })],
    ["GET", `/api/users/${A}/content/${FLOOD}/..%2F..%2F..%2F..%2Fetc/picture`],
    ["GET", "/api/users/%E0%A4%A"],
  ];
  it.each(hostile)("%s %s is refused", async (method, p, body) => {
    const before = readdirSync(parent).sort();
    const listing = JSON.stringify(readdirSync(root, { recursive: true }).sort());
    const r = await raw(method, p, body);
    expect(r.status).toBeGreaterThanOrEqual(400);
    expect(r.status).toBeLessThan(500);
    expect(readdirSync(parent).sort()).toEqual(before);
    expect(JSON.stringify(readdirSync(root, { recursive: true }).sort())).toBe(listing);
  });

  it("a body over the cap is refused (413) and nothing is written", async () => {
    const big = json({ kind: "x", seq: 1, at: 1, pad: "x".repeat(CAPS.entry) });
    const r = await raw("POST", `/api/users/${A}/records/wildfire-model/entries`, big);
    expect(r.status).toBe(413);
    expect(existsSync(path.join(root, A, "records", "wildfire-model.jsonl"))).toBe(false);
  });

  it("anything not under /api/users is passed on", async () => {
    const api = createDemoUsersApi({ root, checks: async () => checks });
    let passed = false;
    await api({ url: "/api/usersX", method: "GET", headers: {} } as any, {} as any, () => void (passed = true));
    expect(passed).toBe(true);
  });
});
