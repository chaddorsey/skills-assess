// Plan 029, unit DU1 (DU-D2..D4, D7, D9): which user a page opens as, where, and the debug handle's moves.
import { afterEach, describe, expect, it } from "vitest";
import { bootUsers, type Navigator } from "./boot";
import { readDirectory, userNamespace } from "./local";
import { keysOf, memoryStorage } from "./memory-storage.testkit";
import { currentUser, useUser } from "./seam";

const A = "quiet-otter-lamp-42";
const B = "brave-cactus-kite-17";
const NEW = "calm-comet-ladle-55";
const BASE = "http://localhost:5401/";

function harness() {
  const moves: string[] = [];
  const nav: Navigator = {
    assign: (u) => void moves.push(`assign ${u}`),
    replace: (u) => void moves.push(`replace ${u}`),
    reload: () => void moves.push("reload"),
    replaceAddress: (u) => void moves.push(`address ${u}`),
  };
  return { local: memoryStorage(), session: memoryStorage(), moves, nav };
}
const boot = (h: ReturnType<typeof harness>, search: string, page: "activity" | "dashboard" = "activity", sim = "flooding-model") =>
  bootUsers({ page, sim, sims: [sim], href: BASE + search, local: h.local, session: h.session, idb: undefined, nav: h.nav, now: () => 7, makeId: () => NEW });

afterEach(() => useUser(null));

describe("which user", () => {
  it("users=1 and no user yet: a new id is made, made current, put in the address, and installed", async () => {
    const h = harness();
    const s = await boot(h, "?sim=flooding-model&page=a2p1&users=1");
    expect(s!.user.id).toBe(NEW);
    expect(currentUser()?.id).toBe(NEW);
    expect(s!.debug.status()).toMatchObject({ id: NEW, made: true, refused: null, backing: "local", namespace: userNamespace(NEW) });
    expect(readDirectory(h.local).current).toBe(NEW);
    expect(h.moves).toEqual([`address ${BASE}?sim=flooding-model&page=a2p1&users=1&user=${NEW}`]);
  });

  it("users=1 with a current user: that user, nothing made", async () => {
    const h = harness();
    await boot(h, "?sim=flooding-model&page=a2p1&users=1");
    useUser(null);
    const s = await boot(h, "?sim=flooding-model&page=a2p2&users=1");
    expect(s!.user.id).toBe(NEW);
    expect(s!.debug.status().made).toBe(false);
  });

  it("user=<id> (DU-D4): that user, created here if unknown, and made current; the address is left as it is", async () => {
    const h = harness();
    const s = await boot(h, `?sim=flooding-model&page=a2p1&user=${A}`);
    expect(s!.user.id).toBe(A);
    expect(readDirectory(h.local)).toEqual({ current: A, users: [{ id: A, place: null }] });
    expect(h.moves).toEqual([]);
  });

  it("a user= that is not an id is refused, and the page opens the current user", async () => {
    const h = harness();
    const s = await boot(h, "?sim=flooding-model&page=a2p1&user=Jane%20Doe");
    expect(s!.user.id).toBe(NEW);
    expect(s!.debug.status().refused).toBe("Jane Doe");
    expect(h.moves).toEqual([`address ${BASE}?sim=flooding-model&page=a2p1&user=${NEW}`]);
  });
});

describe("where (DU-D7)", () => {
  it("an address with no page opens the page the user was last on; one that names a page stays", async () => {
    const h = harness();
    await (await boot(h, `?sim=flooding-model&page=a2p3&user=${A}`))!.store.remember(A, { sim: "flooding-model", page: "a2p3", at: 5 });
    h.moves.length = 0;
    expect(await boot(h, `?users=1&user=${A}`)).toBeNull();
    expect(h.moves).toEqual([`replace ${BASE}?users=1&user=${A}&sim=flooding-model&page=a2p3`]);
    h.moves.length = 0;
    expect(await boot(h, `?sim=flooding-model&page=a1p7&user=${A}`)).not.toBeNull();
    expect(h.moves).toEqual([]);
    // Another simulation named: not redirected.
    expect(await boot(h, `?sim=wildfire-model&user=${A}`, "activity", "wildfire-model")).not.toBeNull();
  });

  it("the dashboard is never redirected", async () => {
    const h = harness();
    await (await boot(h, `?sim=flooding-model&page=a2p3&user=${A}`))!.store.remember(A, { sim: "flooding-model", page: "a2p3", at: 5 });
    h.moves.length = 0;
    expect(await boot(h, `?sim=flooding-model&user=${A}`, "dashboard")).not.toBeNull();
    expect(h.moves).toEqual([]);
  });
});

describe("the debug handle's moves", () => {
  it("create: a new user, current, the same page; switchTo: the user's last page; a non-id is refused", async () => {
    const h = harness();
    const s = (await boot(h, `?sim=flooding-model&page=a2p3&users=1&user=${A}`))!;
    await s.store.remember(B, { sim: "flooding-model", page: "a2p5", at: 3 });
    expect(s.debug.create()).toBe(NEW);
    expect(readDirectory(h.local).current).toBe(NEW);
    expect(await s.debug.switchTo(B)).toBe(true);
    expect(await s.debug.switchTo("not an id")).toBe(false);
    expect(h.moves).toEqual([
      `assign ${BASE}?sim=flooding-model&page=a2p3&users=1&user=${NEW}`,
      `assign ${BASE}?sim=flooding-model&page=a2p5&users=1&user=${B}`,
    ]);
    expect(readDirectory(h.local).current).toBe(B);
    // Leaving A remembered where A was (its record has no rung entry here, so no page).
    expect(readDirectory(h.local).users.find((u) => u.id === A)?.place).toEqual({ sim: "flooding-model", page: null, at: 7 });
    expect((await s.debug.list()).map((u) => u.id)).toEqual([B, A, NEW]);
  });

  it("reset: the same id, emptied (the old keys in backup 1), then a reload", async () => {
    const h = harness();
    const s = (await boot(h, `?sim=flooding-model&page=a2p3&user=${A}`))!;
    s.user.record("flooding-model").append({ seq: 1, kind: "session" } as never);
    expect(await s.debug.reset()).toEqual({ backup: 1 });
    expect(h.moves).toEqual(["reload"]);
    expect(keysOf(h.local).filter((k) => k.startsWith(`hazbot.user.${A}/`))).toEqual([]);
    expect(keysOf(h.local)).toContain(`hazbot.user.${A}.1/hazbot.evidence.flooding-model.v1.0000000001`);
    expect(s.debug.current()).toBe(A);
  });
});
