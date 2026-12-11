// Plan 029, unit DU2 (docs/completion/029-DU2.md, "Sync and conflict"): the shared backing's client against the real
// server (users/server/api.ts) over HTTP on 127.0.0.1, its users in a temporary folder. Two "browsers" are two
// separate localStorages (and content backings) against one server.
import { mkdtempSync, rmSync } from "node:fs";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { createMemoryContent, type ContentBacking, type ContentStore } from "../evidence/content";
import { createRecord } from "../evidence/record";
import { chooseBacking } from "./choose";
import { readDirectory } from "./local";
import { keysOf, memoryStorage } from "./memory-storage.testkit";
import type { OpenUser, UserStore } from "./seam";
import { createSharedUserStore, keptKey, readKept, sharedNamespace, syncKey } from "./shared";
import { usersOn } from "./switch";
import { createDemoUsersApi } from "./server/api";
import * as checks from "./server/checks";

const FLOOD = "flooding-model";
const A = "quiet-otter-lamp-42";

let parent: string;
let server: Server;
let base: string;
// When true, the server answers nothing (as if stopped).
let down = false;

beforeAll(async () => {
  parent = mkdtempSync(path.join(os.tmpdir(), "hazbot-du2-shared-"));
  const api = createDemoUsersApi({ root: path.join(parent, "demo-users"), checks: async () => checks });
  server = createServer((req, res) => {
    if (down) {
      res.statusCode = 503;
      res.end();
      return;
    }
    void api(req, res);
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api/users`;
});
afterAll(async () => {
  await new Promise<void>((r) => server.close(() => r()));
  rmSync(parent, { recursive: true, force: true });
});

interface Browser {
  local: Storage;
  session: Storage;
  content: Map<string, ContentBacking>;
  store: () => UserStore;
}
function browser(): Browser {
  const b: Browser = {
    local: memoryStorage(),
    session: memoryStorage(),
    content: new Map(),
    store: () =>
      createSharedUserStore({
        local: b.local,
        session: b.session,
        idb: undefined,
        sims: [FLOOD],
        base,
        retryMs: [20],
        contentOf: (ns: string, sim: string): ContentStore => {
          if (!b.content.has(ns)) b.content.set(ns, new Map());
          return createMemoryContent(sim, b.content.get(ns)!);
        },
      }),
  };
  return b;
}
const serverUser = async (id: string): Promise<any> => (await fetch(`${base}/${id}`)).json();
const settle = async (u: OpenUser): Promise<void> => {
  expect(await u.sync!.flush(5000)).toBe(true);
};
let n = 0;
const freshId = (): string => `calm-comet-ladle-${10 + n++}`;

describe("which backing", () => {
  it("users=local never probes; a probe that finds the API is shared; no API (or not ours) is local", async () => {
    const f = vi.fn(async () => new Response(JSON.stringify({ api: "hazbot-demo-users", version: 1 })));
    expect(await chooseBacking("?users=local", f as any)).toBe("local-forced");
    expect(f).not.toHaveBeenCalled();
    expect(await chooseBacking("?users=1", f as any)).toBe("shared");
    expect(await chooseBacking("?users=1", (async () => new Response("<html>", { status: 404 })) as any)).toBe("local-no-api");
    expect(await chooseBacking("?users=1", (async () => new Response("<html>")) as any)).toBe("local-no-api");
    expect(await chooseBacking("?users=1", (async () => Promise.reject(new Error("down"))) as any)).toBe("local-no-api");
    expect(await chooseBacking("?users=1", (() => new Promise(() => undefined)) as any, 30)).toBe("local-no-api");
  });
  it("users on only with users=1, users=local or user=; nothing else turns them on", () => {
    expect(usersOn("?sim=flooding-model&page=a2p1")).toBe(false);
    expect(usersOn("?users=0")).toBe(false);
    expect(usersOn("?users=local")).toBe(true);
    expect(usersOn("?users=1")).toBe(true);
    expect(usersOn(`?user=${A}`)).toBe(true);
  });
});

describe("open, send, and another browser loads it", () => {
  it("appends, content and marks reach the server in order; a second browser sees them as left", async () => {
    const id = freshId();
    const a = browser();
    const ua = await a.store().open(id, { create: true });
    const rec = createRecord({ store: ua.record(FLOOD), now: () => 1000, sessionId: "s-a" });
    rec.setRung("a2p1");
    await ua.content(FLOOD).put("run:s-a:2", "picture", "data:image/jpeg;base64,QQ");
    rec.setRung("a2p6");
    ua.marks()!.setItem("storyboard:geo-flood-678", '{"drawer":[1]}');
    await settle(ua);
    expect(ua.sync!.state()).toBe("saved");
    const s = await serverUser(id);
    expect(s.records[FLOOD]).toEqual(rec.entries());
    expect(s.marks).toEqual({ "storyboard:geo-flood-678": '{"drawer":[1]}' });
    expect(s.place).toMatchObject({ sim: FLOOD, page: "a2p6" });
    expect(s.content).toEqual([{ sim: FLOOD, item: "run:s-a:2", piece: "picture" }]);
    // Only keys under the shared namespace, the sync record and nothing un-keyed.
    expect(keysOf(a.local).filter((k) => !k.startsWith(sharedNamespace(id)))).toEqual([syncKey(id)]);

    const b = browser();
    const sb = b.store();
    expect(await sb.place(id)).toMatchObject({ sim: FLOOD, page: "a2p6" });
    const ub = await sb.open(id, { create: false });
    expect(ub.sync!.state()).toBe("saved");
    expect(ub.record(FLOOD).load()).toEqual(rec.entries());
    expect(ub.marks()!.getItem("storyboard:geo-flood-678")).toBe('{"drawer":[1]}');
    // The picture is fetched when asked for, and kept.
    expect(await ub.content(FLOOD).get("run:s-a:2", "picture")).toEqual({ content: "run:s-a:2", piece: "picture", value: "data:image/jpeg;base64,QQ" });
    expect([...b.content.get(sharedNamespace(id))!.values()]).toHaveLength(1);
    expect(await ub.content(FLOOD).get("run:s-a:9", "picture")).toBeNull();
  });

  it("an id the server does not know, not created: state unknown, nothing sent; Start it as a new user sends it", async () => {
    const id = freshId();
    const b = browser();
    const u = await b.store().open(id, { create: false });
    expect(u.sync!.state()).toBe("unknown");
    createRecord({ store: u.record(FLOOD), now: () => 1, sessionId: "s-u" }).setRung("a2p1");
    expect((await fetch(`${base}/${id}`)).status).toBe(404);
    expect(await b.store().exists(id)).toBe(false);
    expect(await u.sync!.startAsNew()).toBe(true);
    await settle(u);
    expect((await serverUser(id)).records[FLOOD]).toHaveLength(2);
  });
});

describe("conflict (DU-D8)", () => {
  it("B writes, then A writes without reloading: 409, A stops; A reloads: its unsent entries are kept and listed, the copy is the server's", async () => {
    const id = freshId();
    const a = browser();
    const ua = await a.store().open(id, { create: true });
    const recA = createRecord({ store: ua.record(FLOOD), now: () => 1, sessionId: "s-a" });
    recA.setRung("a2p1");
    await settle(ua);

    const b = browser();
    const ub = await b.store().open(id, { create: false });
    const recB = createRecord({ store: ub.record(FLOOD), now: () => 2, sessionId: "s-b" });
    recB.setRung("a2p3");
    await settle(ub);
    const serverAfterB = (await serverUser(id)).records[FLOOD];

    const states: string[] = [];
    ua.sync!.subscribe((s) => states.push(s));
    recA.setRung("a2p2");
    expect(await ua.sync!.flush(2000)).toBe(false);
    expect(ua.sync!.state()).toBe("conflict");
    expect(states.at(-1)).toBe("conflict");
    // Stopped: more writes stay here.
    recA.setRung("a2p4");
    await new Promise((r) => setTimeout(r, 50));
    expect((await serverUser(id)).records[FLOOD]).toEqual(serverAfterB);

    // Reload A.
    const ua2 = await a.store().open(id, { create: true });
    expect(ua2.sync!.state()).toBe("saved");
    expect(ua2.record(FLOOD).load()).toEqual(serverAfterB);
    const kept = ua2.sync!.kept();
    expect(kept).toHaveLength(1);
    expect(kept[0]!.entries.map((e: any) => e.enteredRung ?? e.kind)).toEqual(["a2p2", "a2p4"]);
    expect(readKept(a.local, id)).toEqual(kept);
    expect(a.local.getItem(keptKey(id))).not.toBeNull();
    // A goes on from the server's record.
    const recA2 = createRecord({ store: ua2.record(FLOOD), now: () => 3, sessionId: "s-a2" });
    recA2.setRung("a2p5");
    await settle(ua2);
    expect((await serverUser(id)).records[FLOOD]).toEqual(recA2.entries());
  });
});

describe("no server", () => {
  it("offline: the page goes on, the state says so, and it catches up when the server answers", async () => {
    const id = freshId();
    const a = browser();
    const ua = await a.store().open(id, { create: true });
    const rec = createRecord({ store: ua.record(FLOOD), now: () => 1, sessionId: "s-a" });
    await settle(ua);
    down = true;
    try {
      rec.setRung("a2p1");
      await new Promise((r) => setTimeout(r, 100));
      expect(ua.sync!.state()).toBe("offline");
      expect(ua.sync!.pending()).toBe(1);
      expect(ua.record(FLOOD).load()).toHaveLength(2);
    } finally {
      down = false;
    }
    await settle(ua);
    expect(ua.sync!.state()).toBe("saved");
    expect((await serverUser(id)).records[FLOOD]).toEqual(rec.entries());
  });

  it("the unsent tail survives a reload and is resent on open", async () => {
    const id = freshId();
    const a = browser();
    const ua = await a.store().open(id, { create: true });
    const rec = createRecord({ store: ua.record(FLOOD), now: () => 1, sessionId: "s-a" });
    await settle(ua);
    down = true;
    rec.setRung("a2p1");
    rec.setRung("a2p2");
    await new Promise((r) => setTimeout(r, 60));
    expect(JSON.parse(a.local.getItem(syncKey(id))!).queue).toHaveLength(2);
    down = false;
    // "Reload": a new store over the same browser storage.
    const ua2 = await a.store().open(id, { create: true });
    await settle(ua2);
    expect((await serverUser(id)).records[FLOOD]).toEqual(rec.entries());
    expect(ua2.sync!.kept()).toEqual([]);
  });

  it("a lost answer: the resend of an entry the server holds is accepted", async () => {
    const id = freshId();
    const a = browser();
    const ua = await a.store().open(id, { create: true });
    const rec = createRecord({ store: ua.record(FLOOD), now: () => 1, sessionId: "s-a" });
    await settle(ua);
    // The server got it but the browser never heard: put the op back as if unsent.
    const sync = JSON.parse(a.local.getItem(syncKey(id))!);
    sync.acked[FLOOD] = 0;
    sync.queue = [{ k: "append", sim: FLOOD, seq: 1 }];
    a.local.setItem(syncKey(id), JSON.stringify(sync));
    const ua2 = await a.store().open(id, { create: true });
    await settle(ua2);
    expect(ua2.sync!.state()).toBe("saved");
    expect((await serverUser(id)).records[FLOOD]).toEqual(rec.entries());
  });
});

describe("copy and reset", () => {
  it("Make my own copy: a new id on the server with the same record, content and marks; the source untouched", async () => {
    const id = freshId();
    const to = freshId();
    const a = browser();
    const sa = a.store();
    const ua = await sa.open(id, { create: true });
    createRecord({ store: ua.record(FLOOD), now: () => 1, sessionId: "s-a" }).setRung("a2p6");
    await ua.content(FLOOD).put("run:s-a:2", "picture", "pic");
    ua.marks()!.setItem("storyboard:geo-flood-678", "{}");
    await settle(ua);
    const before = await serverUser(id);
    await sa.copy(id, to);
    const copy = await serverUser(to);
    expect({ ...copy, id }).toEqual({ ...before });
    expect(await serverUser(id)).toEqual(before);
    await expect(sa.copy(id, to)).rejects.toThrow("exists");
  });

  it("reset: the server keeps a backup, the working copy is emptied", async () => {
    const id = freshId();
    const a = browser();
    const sa = a.store();
    const ua = await sa.open(id, { create: true });
    createRecord({ store: ua.record(FLOOD), now: () => 1, sessionId: "s-a" }).setRung("a2p6");
    expect(await sa.reset(id)).toEqual({ backup: 1 });
    expect((await serverUser(id)).records).toEqual({});
    expect(keysOf(a.local).filter((k) => k.startsWith(sharedNamespace(id)))).toEqual([]);
  });

  it("known users: the browser's own list, places read from the server", async () => {
    const id = freshId();
    const a = browser();
    const ua = await a.store().open(id, { create: true });
    createRecord({ store: ua.record(FLOOD), now: () => 1, sessionId: "s-a" }).setRung("a2p3");
    await settle(ua);
    const b = browser();
    const sb = b.store();
    expect(await sb.known()).toEqual([]);
    await sb.remember(id, { sim: FLOOD, page: "a2p1", at: 1 });
    expect(readDirectory(b.local).users[0]!.id).toBe(id);
    await new Promise((r) => setTimeout(r, 50));
    // B's remember PUT the place (at 1); the server's is what it last stored.
    const known = await sb.known();
    expect(known.map((k) => k.id)).toEqual([id]);
  });
});
