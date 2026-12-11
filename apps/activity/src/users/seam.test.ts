// Plan 029, unit DU1 (DU-D2, DU-D3 "byte-identical without the switch"): the seam's openers.
//  1. With no user installed (no users=1), every opener writes TODAY's key names, pinned here by their literal
//     strings: the record, the content database, the storyboard copy, the page-arrival mark. Nothing under
//     `hazbot.user.` and no `hazbot.users.v1` is written.
//  2. With a user installed (the local backing), the same writes land under `hazbot.user.<id>/`, nothing un-keyed is
//     written, a second user sees none of the first's, and the browser's un-keyed state is untouched.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createRecord } from "../evidence/record";
import { loadStoryboard, saveStoryboard, freshStoryboard } from "../storyboard/store";
import { markArrival, takeArrival } from "../features/page-arrival";
import { createLocalUserStore } from "./local";
import { keysOf, memoryStorage, recordingIdb } from "./memory-storage.testkit";
import { openRecordStore, openUserContent, useUser, userMarks, userRecordStorage, userTabMarks } from "./seam";

const FLOOD = "flooding-model";
const WILDFIRE = "wildfire-model";

let local: Storage;
let session: Storage;
let idb: ReturnType<typeof recordingIdb>;
beforeEach(() => {
  local = memoryStorage();
  session = memoryStorage();
  idb = recordingIdb();
  vi.stubGlobal("localStorage", local);
  vi.stubGlobal("sessionStorage", session);
  vi.stubGlobal("indexedDB", idb.idb);
  useUser(null);
});
afterEach(() => {
  useUser(null);
  vi.unstubAllGlobals();
});

// One record per simulation with a session entry and one rung entry, one content put, one storyboard save, one
// page-arrival mark: every kind of state the inventory names.
function touchEverything(): void {
  for (const sim of [WILDFIRE, FLOOD]) {
    const record = createRecord({ store: openRecordStore(sim), now: () => 1000, sessionId: "s" });
    record.setRung("a2p1");
    void openUserContent(sim).put("item-1", "picture", "data:image/jpeg;base64,AA").catch(() => undefined);
  }
  saveStoryboard("geo-flood-678", freshStoryboard());
  markArrival(FLOOD, { page: "a2p1", seq: 2, changes: 1 });
}

describe("without a user (no users=1): today's key names, byte for byte", () => {
  it("the record, the storyboard copy and the page-arrival mark keep their un-keyed keys", () => {
    touchEverything();
    expect(keysOf(local)).toEqual([
      "hazbot.evidence.flooding-model.v1.0000000001",
      "hazbot.evidence.flooding-model.v1.0000000002",
      "hazbot.evidence.v1.0000000001",
      "hazbot.evidence.v1.0000000002",
      "storyboard:geo-flood-678",
    ]);
    expect(keysOf(session)).toEqual(["hazbot.page-arrival.flooding-model"]);
  });

  it("the content databases keep their un-keyed names", () => {
    touchEverything();
    expect(idb.opened).toEqual(["hazbot.content.v1", "hazbot.content.flooding-model.v1"]);
  });

  it("the openers are the browser's own storage", () => {
    expect(userMarks()).toBe(local);
    expect(userTabMarks()).toBe(session);
    expect(userRecordStorage()).toBe(local);
  });
});

describe("with a user (the local backing): every key under hazbot.user.<id>/", () => {
  const A = "quiet-otter-lamp-42";
  const B = "brave-cactus-kite-17";
  const install = async (id: string) => {
    const store = createLocalUserStore({ local, session, idb: idb.idb, sims: [WILDFIRE, FLOOD] });
    useUser(await store.open(id));
  };

  it("the record, the storyboard copy, the mark and the content are keyed; nothing un-keyed is written", async () => {
    await install(A);
    touchEverything();
    expect(keysOf(local)).toEqual([
      `hazbot.user.${A}/hazbot.evidence.flooding-model.v1.0000000001`,
      `hazbot.user.${A}/hazbot.evidence.flooding-model.v1.0000000002`,
      `hazbot.user.${A}/hazbot.evidence.v1.0000000001`,
      `hazbot.user.${A}/hazbot.evidence.v1.0000000002`,
      `hazbot.user.${A}/storyboard:geo-flood-678`,
    ]);
    expect(keysOf(session)).toEqual([`hazbot.user.${A}/hazbot.page-arrival.flooding-model`]);
    expect(idb.opened).toEqual([`hazbot.user.${A}/hazbot.content.v1`, `hazbot.user.${A}/hazbot.content.flooding-model.v1`]);
  });

  it("a record's entries and their order are the same keyed as un-keyed (only where they are kept changes)", async () => {
    const write = () => {
      const r = createRecord({ store: openRecordStore(FLOOD), now: () => 1000, sessionId: "s" });
      r.setRung("a2p1");
      r.setRung("a2p2");
      return r.entries();
    };
    const plain = write();
    await install(A);
    const keyed = write();
    expect(keyed).toEqual(plain);
    expect(openRecordStore(FLOOD).load()).toEqual(plain);
  });

  it("a second user sees none of the first's; going back finds the first's as left (storyboard copy included)", async () => {
    await install(A);
    const doc = { ...freshStoryboard(), drawer: [] };
    createRecord({ store: openRecordStore(FLOOD), now: () => 1, sessionId: "a" }).setRung("a2p4");
    saveStoryboard("geo-flood-678", doc);
    markArrival(FLOOD, { page: "a2p4", seq: 2, changes: 1 });

    await install(B);
    expect(openRecordStore(FLOOD).load()).toEqual([]);
    expect(loadStoryboard("geo-flood-678")).not.toEqual(doc);
    expect(takeArrival(FLOOD, "a2p4", openRecordStore(FLOOD).load())).toBeNull();

    await install(A);
    const back = openRecordStore(FLOOD).load();
    expect(back.map((e) => e.kind)).toEqual(["session", "rung"]);
    expect(loadStoryboard("geo-flood-678")).toEqual(doc);
    expect(takeArrival(FLOOD, "a2p4", back)).toEqual({ page: "a2p4", seq: 2, changes: 1 });
  });

  it("the browser's un-keyed state (from before users=1) is not read, moved or touched", async () => {
    local.setItem("hazbot.evidence.flooding-model.v1.0000000001", '{"seq":1,"kind":"session"}');
    local.setItem("storyboard:geo-flood-678", "{}");
    const before = keysOf(local).map((k) => [k, local.getItem(k)]);
    await install(A);
    expect(openRecordStore(FLOOD).load()).toEqual([]);
    touchEverything();
    for (const [k, v] of before) expect(local.getItem(k!)).toBe(v);
    expect(keysOf(local).filter((k) => !k.startsWith(`hazbot.user.${A}/`))).toEqual(before.map(([k]) => k));
  });
});
