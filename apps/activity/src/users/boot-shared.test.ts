// Plan 029, unit DU2 (docs/completion/029-DU2.md): users/boot.ts with a given (shared) backing: which ids are created,
// an unknown id leaves the browser's list as it was, the link another person can open, Make my own copy.
import { afterEach, describe, expect, it } from "vitest";
import { createMemoryStore } from "../evidence/store";
import { createMemoryContent } from "../evidence/content";
import { bootUsers, type Navigator } from "./boot";
import { noteUser, readDirectory } from "./local";
import { memoryStorage } from "./memory-storage.testkit";
import { useUser, type OpenUser, type SharedSync, type SyncState, type UserStore } from "./seam";

const A = "quiet-otter-lamp-42";
const B = "brave-cactus-kite-17";
const NEW = "calm-comet-ladle-55";
const BASE = "http://localhost:5411/";

function fakeShared(unknown: readonly string[] = []) {
  const opened: { id: string; create: boolean | undefined }[] = [];
  const copies: [string, string][] = [];
  const store: UserStore = {
    backing: "shared",
    async open(id, opts) {
      opened.push({ id, create: opts?.create });
      const state: SyncState = unknown.includes(id) && opts?.create === false ? "unknown" : "saved";
      const sync = { state: () => state, pending: () => 0, detail: () => null, subscribe: () => () => undefined, kept: () => [], flush: async () => true, startAsNew: async () => true } as SharedSync;
      const store = createMemoryStore([], "flooding-model");
      return { id, record: () => store, content: (s) => createMemoryContent(s), marks: () => null, tabMarks: () => null, recordStorage: () => null, sync } as OpenUser;
    },
    reset: async () => ({ backup: 1 }),
    place: async () => null,
    remember: async () => undefined,
    known: async () => [],
    copy: async (from, to) => void copies.push([from, to]),
    exists: async () => true,
    create: async () => true,
  };
  return { store, opened, copies };
}
function harness() {
  const moves: string[] = [];
  const nav: Navigator = {
    assign: (u) => void moves.push(`assign ${u}`),
    replace: (u) => void moves.push(`replace ${u}`),
    reload: () => void moves.push("reload"),
    replaceAddress: (u) => void moves.push(`address ${u}`),
  };
  return { local: memoryStorage(), moves, nav };
}
afterEach(() => useUser(null));

describe("boot with the shared backing", () => {
  it("dashboard.html?user=<id> with no simulation opens the user's last simulation", async () => {
    const h = harness();
    const f = fakeShared();
    const store = { ...f.store, place: async () => ({ sim: "flooding-model", page: "a2p6", at: 1 }) };
    const s = await bootUsers({ page: "dashboard", sim: "wildfire-model", sims: ["wildfire-model", "flooding-model"], href: `${BASE}dashboard.html?user=${A}`, local: h.local, session: null, idb: undefined, nav: h.nav, store });
    expect(s).toBeNull();
    expect(h.moves).toEqual([`replace ${BASE}dashboard.html?user=${A}&sim=flooding-model`]);
  });

  it("a made id and an id used here are created; someone else's link is not", async () => {
    const h = harness();
    const f = fakeShared();
    const boot = (search: string) => bootUsers({ page: "dashboard", sim: "flooding-model", sims: ["flooding-model"], href: BASE + search, local: h.local, session: null, idb: undefined, nav: h.nav, now: () => 7, makeId: () => NEW, store: f.store });
    await boot("?users=1");
    await boot(`?user=${NEW}`);
    await boot(`?user=${A}`);
    expect(f.opened).toEqual([
      { id: NEW, create: true },
      { id: NEW, create: true },
      { id: A, create: false },
    ]);
  });

  it("an id the server does not know: the browser's list is left as it was", async () => {
    const h = harness();
    noteUser(h.local, B, { current: true });
    const before = readDirectory(h.local);
    const f = fakeShared([A]);
    const s = await bootUsers({ page: "activity", sim: "flooding-model", sims: ["flooding-model"], href: `${BASE}?sim=flooding-model&page=a2p1&user=${A}`, local: h.local, session: null, idb: undefined, nav: h.nav, store: f.store });
    expect(s!.user.sync!.state()).toBe("unknown");
    expect(s!.debug.status()).toMatchObject({ backing: "shared", sync: "unknown", localWhy: null, namespace: `hazbot.shared.${A}/` });
    expect(readDirectory(h.local)).toEqual(before);
  });

  it("Copy link: this origin and page, the user, no page and no users= (it opens where the user was last)", async () => {
    const h = harness();
    const f = fakeShared();
    const s = await bootUsers({ page: "activity", sim: "flooding-model", sims: ["flooding-model"], href: `${BASE}?sim=flooding-model&page=a2p6&users=1&defaults=on&user=${A}`, local: h.local, session: null, idb: undefined, nav: h.nav, store: f.store });
    expect(s!.shareLink(A)).toBe(`${BASE}?sim=flooding-model&defaults=on&user=${A}`);
  });

  it("Make my own copy: copied to a new id, which becomes current, and the page goes to it on the same page", async () => {
    const h = harness();
    const f = fakeShared();
    const s = await bootUsers({ page: "activity", sim: "flooding-model", sims: ["flooding-model"], href: `${BASE}?sim=flooding-model&page=a2p6&user=${A}`, local: h.local, session: null, idb: undefined, nav: h.nav, makeId: () => NEW, store: f.store });
    expect(await s!.debug.copy()).toBe(NEW);
    expect(f.copies).toEqual([[A, NEW]]);
    expect(readDirectory(h.local).current).toBe(NEW);
    expect(h.moves.at(-1)).toBe(`assign ${BASE}?sim=flooding-model&page=a2p6&user=${NEW}`);
  });
});
