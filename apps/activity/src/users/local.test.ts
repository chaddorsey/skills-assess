// Plan 029, unit DU1 (DU-D5 local backing, DU-D9 reset): the namespaced storage, the browser's list of users, and a
// reset that keeps the id and the old state as a backup (at most MAX_BACKUPS).
import { describe, expect, it } from "vitest";
import {
  backupsKey, createLocalUserStore, MAX_BACKUPS, namespacedIdb, namespacedStorage, noteUser, pageOfRecord, readDirectory,
  USERS_DIRECTORY_KEY, userNamespace,
} from "./local";
import { keysOf, memoryStorage, recordingIdb } from "./memory-storage.testkit";
import type { EvidenceEntry } from "@hazbot/contracts";

const A = "quiet-otter-lamp-42";
const B = "brave-cactus-kite-17";

describe("namespacedStorage", () => {
  it("sees, writes and clears only its namespace", () => {
    const base = memoryStorage({ other: "1", [`hazbot.user.${A}/x`]: "a", [`hazbot.user.${A}.1/x`]: "backup" });
    const s = namespacedStorage(base, userNamespace(A));
    expect(s.length).toBe(1);
    expect(s.key(0)).toBe("x");
    expect(s.getItem("x")).toBe("a");
    s.setItem("y", "b");
    expect(base.getItem(`hazbot.user.${A}/y`)).toBe("b");
    expect([s.key(0), s.key(1)]).toEqual(["x", "y"]);
    s.removeItem("x");
    expect(s.length).toBe(1);
    s.clear();
    expect(keysOf(base)).toEqual([`hazbot.user.${A}.1/x`, "other"]);
  });

  it("sees a key another view of the same storage wrote (the dashboard's tab and the activity's)", () => {
    const base = memoryStorage();
    const reader = namespacedStorage(base, userNamespace(A));
    expect(reader.length).toBe(0);
    namespacedStorage(base, userNamespace(A)).setItem("k", "v");
    expect(reader.length).toBe(1);
  });

  it("no user's namespace starts another's, and no backup's starts its user's", () => {
    expect(userNamespace(A)).toBe(`hazbot.user.${A}/`);
    expect(userNamespace(A, 2)).toBe(`hazbot.user.${A}.2/`);
    expect(userNamespace(A, 2).startsWith(userNamespace(A))).toBe(false);
    expect("hazbot.evidence.v1.".startsWith("hazbot.user.")).toBe(false);
  });

  it("namespacedIdb names every database inside the namespace", () => {
    const r = recordingIdb();
    const idb = namespacedIdb(r.idb, userNamespace(A));
    idb.open("hazbot.content.v1", 1);
    idb.deleteDatabase("hazbot.content.v1");
    expect(r.opened).toEqual([`hazbot.user.${A}/hazbot.content.v1`, `delete:hazbot.user.${A}/hazbot.content.v1`]);
  });
});

describe("the browser's list of users", () => {
  it("is empty at first, then most recent first, with the current id and each place", () => {
    const s = memoryStorage();
    expect(readDirectory(s)).toEqual({ current: null, users: [] });
    noteUser(s, A, { current: true });
    noteUser(s, B, { current: true, place: { sim: "flooding-model", page: "a2p1", at: 5 } });
    noteUser(s, A, { place: { sim: "flooding-model", page: "a2p3", at: 9 } });
    expect(readDirectory(s)).toEqual({
      current: B,
      users: [
        { id: A, place: { sim: "flooding-model", page: "a2p3", at: 9 } },
        { id: B, place: { sim: "flooding-model", page: "a2p1", at: 5 } },
      ],
    });
  });

  it("drops anything that is not an id, and survives a corrupt value", () => {
    const s = memoryStorage({ [USERS_DIRECTORY_KEY]: JSON.stringify({ current: "Jane Doe", users: [{ id: "jane@x.org" }, { id: A, place: 3 }] }) });
    expect(readDirectory(s)).toEqual({ current: null, users: [{ id: A, place: null }] });
    s.setItem(USERS_DIRECTORY_KEY, "{not json");
    expect(readDirectory(s)).toEqual({ current: null, users: [] });
  });

  it("the page a record was left on is its latest rung entry's", () => {
    const e = (seq: number, kind: string, extra: object = {}) => ({ seq, kind, ...extra }) as unknown as EvidenceEntry;
    expect(pageOfRecord([])).toBeNull();
    expect(pageOfRecord([e(1, "session"), e(2, "rung", { enteredRung: "a2p1" }), e(3, "rung", { enteredRung: "a2p3" }), e(4, "thinking")])).toBe("a2p3");
  });
});

describe("reset (DU-D9): the id is kept, the user is emptied, the old state is a backup", () => {
  it("moves every key to hazbot.user.<id>.<n>/, empties this tab's marks, leaves other users and the un-keyed state", async () => {
    const local = memoryStorage({
      "hazbot.evidence.v1.0000000001": "legacy",
      [`hazbot.user.${A}/hazbot.evidence.flooding-model.v1.0000000001`]: "a1",
      [`hazbot.user.${A}/storyboard:geo-flood-678`]: "sb",
      [`hazbot.user.${B}/hazbot.evidence.flooding-model.v1.0000000001`]: "b1",
    });
    const session = memoryStorage({ [`hazbot.user.${A}/hazbot.page-arrival.flooding-model`]: "m", "hazbot.inspector.width": "400" });
    const store = createLocalUserStore({ local, session, idb: undefined, sims: ["flooding-model"] });
    expect(await store.reset(A)).toEqual({ backup: 1 });
    expect(keysOf(local)).toEqual([
      "hazbot.evidence.v1.0000000001",
      `hazbot.user.${B}/hazbot.evidence.flooding-model.v1.0000000001`,
      `hazbot.user.${A}.1/hazbot.evidence.flooding-model.v1.0000000001`,
      `hazbot.user.${A}.1/storyboard:geo-flood-678`,
      `hazbot.user.${A}.backups`,
    ]);
    expect(local.getItem(`hazbot.user.${A}.1/storyboard:geo-flood-678`)).toBe("sb");
    expect(keysOf(session)).toEqual(["hazbot.inspector.width"]);
    expect((await store.open(A)).record("flooding-model").load()).toEqual([]);
  });

  it(`keeps at most ${MAX_BACKUPS} backups, deleting the oldest (its keys and its content databases)`, async () => {
    const local = memoryStorage();
    const r = recordingIdb();
    const store = createLocalUserStore({ local, session: null, idb: r.idb, sims: ["flooding-model"] });
    for (let n = 1; n <= MAX_BACKUPS + 2; n++) {
      local.setItem(`hazbot.user.${A}/k`, `v${n}`);
      expect(await store.reset(A)).toEqual({ backup: n });
    }
    expect(JSON.parse(local.getItem(backupsKey(A))!)).toEqual([3, 4, 5]);
    expect(keysOf(local)).toEqual([`hazbot.user.${A}.3/k`, `hazbot.user.${A}.4/k`, `hazbot.user.${A}.5/k`, `hazbot.user.${A}.backups`]);
    expect(local.getItem(`hazbot.user.${A}.5/k`)).toBe("v5");
    expect(r.opened.filter((x) => x.startsWith("delete:"))).toEqual([
      `delete:hazbot.user.${A}.1/hazbot.content.flooding-model.v1`,
      `delete:hazbot.user.${A}.2/hazbot.content.flooding-model.v1`,
    ]);
  });

  it("refuses what is not an id", async () => {
    const store = createLocalUserStore({ local: memoryStorage(), session: null, idb: undefined, sims: [] });
    await expect(store.reset("not an id")).rejects.toThrow(/not a user id/);
    await expect(store.open("x")).rejects.toThrow(/not a user id/);
  });
});
