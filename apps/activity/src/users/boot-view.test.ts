// Plan 029, unit DU2b (DU-D12; docs/completion/029-DU2b.md, "View or live"): users/boot.ts chooses VIEW or LIVE per
// id. A user opened from a link or a typed id, that this browser neither created nor continued, opens in view mode;
// one it made, copied or continued opens live; the choice is kept per id (users/mode.ts). The local backing has no
// view mode.
import { afterEach, describe, expect, it } from "vitest";
import { createMemoryStore } from "../evidence/store";
import { createMemoryContent } from "../evidence/content";
import { bootUsers, type Navigator } from "./boot";
import { noteUser, readDirectory } from "./local";
import { keysOf, memoryStorage } from "./memory-storage.testkit";
import { isLive, LIVE_KEY, markLive, readLive } from "./mode";
import { openViewUser } from "./overlay";
import { useUser, type OpenUser, type SharedSync, type UserStore } from "./seam";

const A = "quiet-otter-lamp-42";
const B = "brave-cactus-kite-17";
const NEW = "calm-comet-ladle-55";
const BASE = "http://localhost:5431/";
const SIM = "flooding-model";

function fakeShared(backing: "shared" | "local" = "shared") {
  const opened: { id: string; create: boolean | undefined; view: boolean | undefined }[] = [];
  const remembered: string[] = [];
  const resets: string[] = [];
  const copies: [string, string][] = [];
  const store: UserStore = {
    backing,
    async open(id, opts) {
      opened.push({ id, create: opts?.create, view: opts?.view });
      if (opts?.view) return openViewUser(id, { loaded: true, records: { [SIM]: [] }, marks: {}, content: [], fetchPiece: async () => null });
      const sync = { state: () => "saved", pending: () => 0, detail: () => null, subscribe: () => () => undefined, kept: () => [], flush: async () => true, startAsNew: async () => true } as SharedSync;
      const rec = createMemoryStore([], SIM);
      return { id, record: () => rec, content: (s) => createMemoryContent(s), marks: () => null, tabMarks: () => null, recordStorage: () => null, ...(backing === "shared" ? { sync } : {}) } as OpenUser;
    },
    reset: async (id) => (resets.push(id), { backup: 1 }),
    place: async () => null,
    remember: async (id) => void remembered.push(id),
    known: async () => [],
    copy: async (from, to) => void copies.push([from, to]),
    exists: async () => true,
    create: async () => true,
  };
  return { store, opened, remembered, resets, copies };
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

const boot = (h: ReturnType<typeof harness>, store: UserStore, search: string, page: "activity" | "dashboard" = "activity") =>
  bootUsers({ page, sim: SIM, sims: [SIM], href: BASE + search, local: h.local, session: null, idb: undefined, nav: h.nav, makeId: () => NEW, store });

describe("view or live (DU-D12)", () => {
  it("someone's link opens in view; a made id opens live, and stays live by link; the owner's own link opens live", async () => {
    const h = harness();
    const f = fakeShared();
    const viewed = await boot(h, f.store, `?sim=${SIM}&page=a2p6&user=${A}`);
    expect(viewed!.debug.status()).toMatchObject({ mode: "view", id: A });
    expect(viewed!.user.view).toBeDefined();
    // The viewed user is now this browser's current one; opened again without user=, it is still a view.
    const current = await boot(h, f.store, `?sim=${SIM}&page=a2p1&users=1`);
    expect(current!.debug.status()).toMatchObject({ mode: "view", id: A, made: false });

    const h2 = harness();
    const fresh = await boot(h2, f.store, `?sim=${SIM}&page=a2p1&users=1`);
    expect(fresh!.debug.status()).toMatchObject({ mode: "live", made: true, id: NEW });
    expect(isLive(h2.local, NEW)).toBe(true);
    // The owner opening the link they copied (Copy link: no page, no users=) continues live.
    const link = await boot(h2, f.store, `?sim=${SIM}&page=a2p1&user=${NEW}`);
    expect(link!.debug.status().mode).toBe("live");
    expect(f.opened.map((o) => [o.id, o.create, o.view])).toEqual([
      [A, false, true],
      [A, false, true],
      [NEW, true, undefined],
      [NEW, true, undefined],
    ]);
  });

  it("Continue as this user: kept live for this id, the page reloads; a view never remembers a place, never resets", async () => {
    const h = harness();
    const f = fakeShared();
    const s = await boot(h, f.store, `?sim=${SIM}&page=a2p6&user=${A}`);
    expect(s!.debug.status().mode).toBe("view");
    // switchTo remembers the place first (as pagehide does): not for a view.
    expect(await s!.debug.switchTo(B)).toBe(true);
    expect(f.remembered).toEqual([]);
    await expect(s!.debug.reset()).rejects.toThrow("viewing");
    expect(f.resets).toEqual([]);
    s!.debug.continueLive();
    expect(h.moves.at(-1)).toBe("reload");
    expect(isLive(h.local, A)).toBe(true);
    const again = await boot(h, f.store, `?sim=${SIM}&page=a2p6&user=${A}`);
    expect(again!.debug.status().mode).toBe("live");
    expect(f.opened.at(-1)).toEqual({ id: A, create: true, view: undefined });
    // B, switched to by a typed id and never continued, opens in view.
    const b = await boot(h, f.store, `?sim=${SIM}&page=a2p6&user=${B}`);
    expect(b!.debug.status().mode).toBe("view");
  });

  it("Make my own copy from a view: a new id, live, on the viewer's page", async () => {
    const h = harness();
    const f = fakeShared();
    const s = await boot(h, f.store, `?sim=${SIM}&page=a2p6&user=${A}`);
    expect(await s!.debug.copy()).toBe(NEW);
    expect(f.copies).toEqual([[A, NEW]]);
    expect(isLive(h.local, NEW)).toBe(true);
    expect(isLive(h.local, A)).toBe(false);
    expect(readDirectory(h.local).current).toBe(NEW);
  });

  it("seeding: a browser from before DU2b keeps its users live, once; a user only viewed later stays a view", async () => {
    const h = harness();
    noteUser(h.local, B, { current: true });
    expect(readLive(h.local)).toBeNull();
    const f = fakeShared();
    const s = await boot(h, f.store, `?sim=${SIM}&page=a2p1&user=${B}`);
    expect(s!.debug.status().mode).toBe("live");
    const v = await boot(h, f.store, `?sim=${SIM}&page=a2p1&user=${A}`);
    expect(v!.debug.status().mode).toBe("view");
    expect(readLive(h.local)).toEqual([B]);
    const v2 = await boot(h, f.store, `?sim=${SIM}&page=a2p1&user=${A}`);
    expect(v2!.debug.status().mode).toBe("view");
    markLive(h.local, A);
    expect(readLive(h.local)).toEqual([A, B]);
  });

  it("the local backing (DU1): no view mode and no new key", async () => {
    const h = harness();
    const f = fakeShared("local");
    const s = await boot(h, f.store, `?sim=${SIM}&page=a2p1&user=${A}`);
    expect(s!.debug.status().mode).toBe("live");
    expect(f.opened).toEqual([{ id: A, create: false, view: undefined }]);
    expect(keysOf(h.local)).not.toContain(LIVE_KEY);
  });
});
