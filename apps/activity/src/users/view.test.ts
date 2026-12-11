// Plan 029, unit DU2b (docs/plans/2026-12-10-029-feat-demo-users-and-shared-records-plan.md, DU-D12;
// docs/completion/029-DU2b.md, "The proof that nothing is written"): VIEW mode against the real server
// (users/server/api.ts) over HTTP on 127.0.0.1, its users in a temporary folder. Two "browsers" are two separate
// localStorages / sessionStorages / content backings against one server.
import { createHash } from "node:crypto";
import { mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createMemoryContent, type ContentBacking, type ContentStore } from "../evidence/content";
import { createRecord } from "../evidence/record";
import { keysOf, memoryStorage } from "./memory-storage.testkit";
import { openViewUser } from "./overlay";
import type { OpenUser, UserStore } from "./seam";
import { createSharedUserStore } from "./shared";
import { createDemoUsersApi } from "./server/api";
import * as checks from "./server/checks";

const FLOOD = "flooding-model";
const MARK = "storyboard:geo-flood-678";

let parent: string;
let root: string;
let server: Server;
let base: string;
let down = false;
// Every request the server saw: "<METHOD> <path>".
const seen: string[] = [];

beforeAll(async () => {
  parent = mkdtempSync(path.join(os.tmpdir(), "hazbot-du2b-view-"));
  root = path.join(parent, "demo-users");
  const api = createDemoUsersApi({ root, checks: async () => checks });
  server = createServer((req, res) => {
    seen.push(`${req.method} ${req.url}`);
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
const settle = async (u: OpenUser): Promise<void> => {
  expect(await u.sync!.flush(5000)).toBe(true);
};
// Every file under the server's folder, with the sha1 of its bytes.
function snapshot(dir = root): Record<string, string> {
  const out: Record<string, string> = {};
  const walk = (d: string): void => {
    for (const name of readdirSync(d).sort()) {
      const p = path.join(d, name);
      if (statSync(p).isDirectory()) walk(p);
      else out[path.relative(root, p)] = createHash("sha1").update(readFileSync(p)).digest("hex");
    }
  };
  walk(dir);
  return out;
}
let n = 0;
const freshId = (): string => `amber-badger-ladle-${10 + n++}`;

// A user A made and worked in: two rungs, a claim, a picture, a storyboard copy.
async function made(): Promise<{ id: string; a: Browser; ua: OpenUser; rec: ReturnType<typeof createRecord> }> {
  const id = freshId();
  const a = browser();
  const ua = await a.store().open(id, { create: true });
  const rec = createRecord({ store: ua.record(FLOOD), now: () => 1000, sessionId: "s-a" });
  rec.setRung("a2p1");
  await ua.content(FLOOD).put("run:s-a:2", "picture", "data:image/jpeg;base64,QQ");
  rec.setRung("a2p6");
  ua.marks()!.setItem(MARK, '{"drawer":[1]}');
  await settle(ua);
  return { id, a, ua, rec };
}

describe("view mode writes nothing (DU-D12)", () => {
  it("open in view, do everything a page can, reload: the server's files are byte-identical, no queue, no working copy, only GETs", async () => {
    const { id, rec } = await made();
    const before = snapshot();
    expect(Object.keys(before).some((k) => k.startsWith(`${id}/records/`))).toBe(true);

    const b = browser();
    const from = seen.length;
    const ub = await b.store().open(id, { create: false, view: true });
    expect(ub.view).toBeDefined();
    expect(ub.view!.loaded).toBe(true);
    expect(ub.sync).toBeUndefined();
    // Reads see the loaded user.
    expect(ub.record(FLOOD).load()).toEqual(rec.entries());
    expect(ub.marks()!.getItem(MARK)).toBe('{"drawer":[1]}');
    expect(await ub.content(FLOOD).get("run:s-a:2", "picture")).toEqual({ content: "run:s-a:2", piece: "picture", value: "data:image/jpeg;base64,QQ" });
    expect((await ub.content(FLOOD).list()).map((l) => l.content)).toEqual(["run:s-a:2"]);

    // The page load's own entries, then the viewer works: a claim, a run's pieces, a storyboard edit, a page change's
    // arrival mark, the inspector's Start over storage, a content removal and a clear.
    const recB = createRecord({ store: ub.record(FLOOD), now: () => 2000, sessionId: "s-b" });
    recB.setRung("a2p6");
    expect(ub.view!.changed()).toBe(false);
    recB.append({ kind: "thinking", text: "Water flows to the lowest ground." } as never);
    expect(ub.view!.changed()).toBe(true);
    await ub.content(FLOOD).put("run:s-b:9", "picture", "data:image/jpeg;base64,Qg");
    await ub.content(FLOOD).put("run:s-b:9", "replay", { frames: [1] });
    ub.marks()!.setItem(MARK, '{"drawer":[1,2]}');
    ub.marks()!.setItem("storyboard:other", "x");
    ub.tabMarks()!.setItem("hazbot.page-arrival.flooding-model", '{"page":"a2p7","seq":9,"changes":1}');
    ub.recordStorage()!.setItem("hazbot.evidence.probe", "1");
    await ub.content(FLOOD).remove("run:s-a:2");
    expect(await ub.content(FLOOD).get("run:s-a:2", "picture")).toBeNull();
    expect(ub.record(FLOOD).load().length).toBe(rec.entries().length + 3);
    await new Promise((r) => setTimeout(r, 100));

    // Only GETs, all of them to this user.
    const mine = seen.slice(from);
    expect(mine.length).toBeGreaterThan(0);
    expect(mine.filter((r) => !r.startsWith("GET "))).toEqual([]);
    expect(mine.every((r) => r.startsWith(`GET /api/users/${id}`))).toBe(true);
    // The server's files: byte-identical (place included: nothing was appended, no place was put).
    expect(snapshot()).toEqual(before);
    // This browser: no working copy, no sync record (so no queue), no kept lots; nothing in its tab storage; no
    // content database opened.
    expect(keysOf(b.local)).toEqual([]);
    expect(keysOf(b.session)).toEqual([]);
    expect(b.content.size).toBe(0);

    // Reload (open again in view): A's work only; the viewer's is gone.
    const ub2 = await b.store().open(id, { create: false, view: true });
    expect(ub2.record(FLOOD).load()).toEqual(rec.entries());
    expect(ub2.marks()!.getItem(MARK)).toBe('{"drawer":[1]}');
    expect(ub2.marks()!.getItem("storyboard:other")).toBeNull();
    expect(ub2.tabMarks()!.length).toBe(0);
    expect(await ub2.content(FLOOD).get("run:s-a:2", "picture")).not.toBeNull();
    expect(await ub2.content(FLOOD).get("run:s-b:9", "picture")).toBeNull();
    expect(snapshot()).toEqual(before);
    expect(keysOf(b.local)).toEqual([]);
  });

  it("the first person is not disturbed: A works on while B views; A saves with no conflict; B's next load sees it", async () => {
    const { id, ua, rec } = await made();
    const b = browser();
    const ub = await b.store().open(id, { create: false, view: true });
    createRecord({ store: ub.record(FLOOD), now: () => 2000, sessionId: "s-b" }).setRung("a2p6");
    // A carries on.
    rec.setRung("a2p7");
    await settle(ua);
    expect(ua.sync!.state()).toBe("saved");
    // B's open page does not refresh by itself; B's reload sees A's newer work.
    expect(ub.record(FLOOD).load().at(-1)).toMatchObject({ kind: "rung" });
    const ub2 = await b.store().open(id, { create: false, view: true });
    expect(ub2.record(FLOOD).load()).toEqual(rec.entries());
    // B continues: now live (DU2), from the server's record; B's writes reach the server.
    const live = await b.store().open(id, { create: true });
    expect(live.view).toBeUndefined();
    expect(live.record(FLOOD).load()).toEqual(rec.entries());
    createRecord({ store: live.record(FLOOD), now: () => 3000, sessionId: "s-b2" }).setRung("a2p3");
    await settle(live);
    // A's next write meets DU2's conflict rule, as before.
    rec.setRung("a2p8");
    expect(await ua.sync!.flush(2000)).toBe(false);
    expect(ua.sync!.state()).toBe("conflict");
  });

  it("an id the server does not know opens as DU2 made it (unknown, nothing sent); no server: an empty view, nothing written", async () => {
    const b = browser();
    const unknown = freshId();
    const u = await b.store().open(unknown, { create: false, view: true });
    expect(u.view).toBeUndefined();
    expect(u.sync!.state()).toBe("unknown");

    const { id } = await made();
    const before = snapshot();
    const c = browser();
    down = true;
    try {
      const v = await c.store().open(id, { create: false, view: true });
      expect(v.view!.loaded).toBe(false);
      expect(v.record(FLOOD).load()).toEqual([]);
      createRecord({ store: v.record(FLOOD), now: () => 1, sessionId: "s-c" }).setRung("a2p1");
      expect(await v.content(FLOOD).get("run:s-a:2", "picture")).toBeNull();
    } finally {
      down = false;
    }
    expect(keysOf(c.local)).toEqual([]);
    expect(snapshot()).toEqual(before);
  });
});

describe("the overlay (users/overlay.ts)", () => {
  it("reads the source; writes stay in memory; changed() counts only what a load does not write", async () => {
    const reads: string[] = [];
    const src = {
      loaded: true,
      records: { [FLOOD]: [{ kind: "session", seq: 1, at: 1 }] as never[] },
      marks: { [MARK]: "m", "hazbot.evidence.x": "not a mark" },
      content: [{ sim: FLOOD, item: "i", piece: "picture" }],
      fetchPiece: async (_sim: string, item: string, piece: string) => (reads.push(`${item}/${piece}`), item === "i" ? "v" : null),
    };
    const u = openViewUser("amber-badger-ladle-99", src);
    expect(u.record(FLOOD).load()).toHaveLength(1);
    expect(u.marks()!.getItem(MARK)).toBe("m");
    expect(u.marks()!.getItem("hazbot.evidence.x")).toBeNull();
    const rec = createRecord({ store: u.record(FLOOD), now: () => 5, sessionId: "s" });
    rec.setRung("a2p1");
    rec.append({ kind: "action-dispatched" } as never);
    expect(u.view!.changed()).toBe(false);
    expect((await u.content(FLOOD).list()).map((l) => l.value)).toEqual(["v"]);
    expect(await u.content(FLOOD).get("i", "picture")).toMatchObject({ value: "v" });
    expect(reads).toEqual(["i/picture"]);
    expect(await u.content(FLOOD).clear()).toBe(1);
    expect(u.view!.changed()).toBe(true);
    expect(await u.content(FLOOD).list()).toEqual([]);
    // The source is untouched.
    expect(src.records[FLOOD]).toHaveLength(1);
    expect(src.marks[MARK]).toBe("m");
  });
});
