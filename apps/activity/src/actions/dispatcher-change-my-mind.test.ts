// Plan 021, unit T2: changeMyMind (the table set-up) through the single gate, with a fake family
// (the pattern of dispatcher-family.test.ts). The plan's "Done when": refused without `family=`;
// refused from source `model` (not-permitted); refused when a statement id's text differs from the
// approved words; accepted and realised with a fake family; recorded as `action-dispatched` with
// presenter `sibling`. Amendment 1: `entrance: "inPlace"` refused for a sibling off the stage (and while
// the family loads), realised for one on it; `walkOn` accepted from off or on the stage.
import { describe, expect, it } from "vitest";
import type { Point, SiblingId, Sign, StreamEvent, TableEntrance, Target } from "@hazbot/contracts";
import { approvedSignWords } from "./sign-words";
import { createRecord } from "../evidence/record";
import { createMemoryStore } from "../evidence/store";
import { createDispatcher, isCharacterAction, isFamilyAction } from "./dispatcher";
import type { FamilyOps, FamilyPort, SignOrigin } from "./dispatcher";
import { CANNOT_SET_UP, createFamilyRealisers } from "../realisers/family";

const flush = async () => {
  for (let i = 0; i < 20; i++) await Promise.resolve();
};

// A family whose table set-ups stay in progress until the test finishes them.
function fakeFamily(ids: readonly SiblingId[] = ["chick", "crocodile", "rabbit"], { table = true } = {}) {
  const calls: string[] = [];
  const origins: SignOrigin[] = [];
  const tables: { sign: Sign; resolve: (ok: boolean) => void; cancelled: boolean }[] = [];
  const onStage = new Set<SiblingId>();
  const none = () => Promise.resolve();
  const ops: FamilyOps = {
    onStage: (s) => onStage.has(s),
    holdsSign: () => false,
    enterSiblings: none,
    leaveSiblings: none,
    deliberateSigns: none,
    cancelDeliberation: () => {},
    showSigns: none,
    changeSign: none,
    lowerSigns: none,
    raiseSign: none,
    react: none,
    lookAt: (_s: SiblingId, _p: Point) => {},
    pointAt: (_s: SiblingId, _p: Point) => {},
    ...(table
      ? {
          changeMyMind(sign: Sign, origin: SignOrigin, entrance: TableEntrance) {
            calls.push(`changeMyMind ${entrance} ${sign.sibling}=${sign.idea}:${sign.text}`);
            origins.push(origin);
            let resolve!: (ok: boolean) => void;
            const done = new Promise<boolean>((r) => (resolve = r));
            const t = { sign, resolve, cancelled: false };
            tables.push(t);
            return {
              done,
              cancel: () => {
                t.cancelled = true;
                resolve(false);
              },
            };
          },
        }
      : {}),
  };
  let resolveReady!: (f: FamilyOps) => void;
  let current: FamilyOps | null = null;
  const ready = new Promise<FamilyOps>((res) => (resolveReady = res));
  const port: FamilyPort = { ids, current: () => current, failure: () => null, ready };
  return {
    port, ops, calls, origins, tables, onStage,
    mount() {
      current = ops;
      resolveReady(ops);
    },
  };
}

function world(family?: FamilyPort) {
  let t = 1_000_000;
  const timers = { set: (_fn: () => void, _ms: number) => ({}), clear: (_h: unknown) => {} };
  const record = createRecord({ store: createMemoryStore(), now: () => t++, sessionId: "test" });
  const stream = { subscribe: (_l: (e: StreamEvent) => void) => () => {} };
  const never = () => new Promise<void>(() => {});
  const character = { moveTo: never, stepTo: never, lookAt: never, pointAt: never, play: never, goHome: never, say: never };
  const resolveTarget = (_t: Target): Point | null => ({ x: 10, y: 20 });
  const dispatcher = createDispatcher({ record, stream, context: { character, resolveTarget, ...(family ? { family } : {}) }, now: () => t, timers });
  const entries = () => record.entries();
  return { dispatcher, entries };
}

const ST = "ST-W-026";
const WORDS = approvedSignWords(ST)!;
const cmm = (over: Record<string, unknown> = {}) => ({ type: "changeMyMind", presenter: "sibling", sibling: "chick", idea: "idea-1", text: "Wind beats slope.", entrance: "walkOn", ...over });

describe("changeMyMind through the dispatcher (plan 021, unit T2)", () => {
  it("is a family action, not a character action", () => {
    expect(isFamilyAction(cmm() as never)).toBe(true);
    expect(isCharacterAction(cmm() as never)).toBe(false);
    expect(WORDS).toBe("A bigger fire is always a hotter fire.");
  });

  it("without a family port: refused, code refused, reason exactly 'this page has no family'", () => {
    const w = world();
    for (const source of ["script", "rules"] as const) {
      for (const action of [cmm(), cmm({ idea: ST, text: WORDS })]) {
        expect(w.dispatcher.dispatch({ source, action }).outcome()).toMatchObject({ ok: false, code: "refused", reason: "this page has no family" });
      }
    }
    expect(w.entries().filter((e) => e.kind !== "session").map((e) => e.kind)).toEqual(["action-rejected", "action-rejected", "action-rejected", "action-rejected"]);
  });

  it("from source model: not-permitted (tier edit, off for the model), with or without a family, and nothing is set up", () => {
    const f = fakeFamily();
    f.mount();
    for (const w of [world(), world(f.port)]) {
      for (const action of [cmm(), cmm({ idea: ST, text: WORDS })]) {
        expect(w.dispatcher.dispatch({ source: "model", action }).outcome()).toMatchObject({
          ok: false,
          code: "not-permitted",
          reason: "changeMyMind is in the edit tier, which is off for the model source",
        });
      }
    }
    expect(f.calls).toEqual([]);
  });

  it("a statement id whose text is not its approved sign words is refused, naming the words; an id in no approved table is refused", () => {
    const f = fakeFamily();
    f.mount();
    const w = world(f.port);
    const wrong = w.dispatcher.dispatch({ source: "script", action: cmm({ idea: ST, text: "A bigger fire is a hotter fire." }) }).outcome();
    expect(wrong).toMatchObject({
      ok: false,
      code: "refused",
      reason: `changeMyMind is refused: the text for statement ${ST} is not its approved sign words (${JSON.stringify(WORDS)})`,
    });
    // ST-W-002 has an approved sign wording: its card words (the table's) are not its sign words.
    const card = w.dispatcher.dispatch({ source: "rules", action: cmm({ idea: "ST-W-002", text: "x" }) }).outcome();
    expect(card).toMatchObject({ ok: false, code: "refused" });
    // A wildfire proposal is in no statement table.
    const prop = w.dispatcher.dispatch({ source: "script", action: cmm({ idea: "PROP-W-R1", text: "Anything." }) }).outcome();
    expect(prop).toMatchObject({ ok: false, code: "refused", reason: "changeMyMind is refused: PROP-W-R1 is in no approved statement table, so it has no approved sign words" });
    expect(f.calls).toEqual([]);
    expect(w.entries().filter((e) => e.kind !== "session").map((e) => e.kind)).toEqual(["action-rejected", "action-rejected", "action-rejected"]);
  });

  it("the page's checks come first: a statement with wrong words on a page without a family is refused 'this page has no family'", () => {
    const w = world();
    expect(w.dispatcher.dispatch({ source: "script", action: cmm({ idea: ST, text: "wrong" }) }).outcome()).toMatchObject({ reason: "this page has no family" });
  });

  it("a sibling the page did not load is refused, naming it", () => {
    const f = fakeFamily(["chick"]);
    f.mount();
    const w = world(f.port);
    expect(w.dispatcher.dispatch({ source: "script", action: cmm({ sibling: "rabbit" }) }).outcome()).toMatchObject({
      ok: false,
      code: "refused",
      reason: "rabbit is not in this page's family (chick)",
    });
  });

  it("a family that cannot set a table up is refused", () => {
    const f = fakeFamily(undefined, { table: false });
    f.mount();
    const w = world(f.port);
    expect(w.dispatcher.dispatch({ source: "script", action: cmm() }).outcome()).toMatchObject({ ok: false, code: "refused", reason: CANNOT_SET_UP });
  });

  it("realised with a fake family, from off stage: recorded action-dispatched (presenter sibling, the source), the origin given the seq; completed when the set-up is done", async () => {
    const f = fakeFamily();
    f.mount();
    const w = world(f.port);
    const statement = cmm({ sibling: "crocodile", idea: ST, text: WORDS });
    const h = w.dispatcher.dispatch({ source: "script", action: statement });
    const out = await h.accepted;
    expect(out).toMatchObject({ ok: true });
    expect(f.calls).toEqual([`changeMyMind walkOn crocodile=${ST}:${WORDS}`]);
    const entry = w.entries().find((e) => e.seq === (out as { seq: number }).seq)!;
    expect(entry).toMatchObject({ kind: "action-dispatched", source: "script", action: statement });
    expect((entry as { action: { presenter: string } }).action.presenter).toBe("sibling");
    expect(f.origins.map((o) => o.seq)).toEqual([entry.seq]);
    // In the family queue: a second action waits until the set-up is done.
    let completed = false;
    void h.completed.then(() => (completed = true));
    const second = w.dispatcher.dispatch({ source: "rules", action: cmm({ sibling: "rabbit" }) });
    await flush();
    expect(completed).toBe(false);
    expect(w.dispatcher.familyQueued()).toBe(1);
    expect(f.calls).toHaveLength(1);
    f.tables[0]!.resolve(true);
    await flush();
    expect(completed).toBe(true);
    expect(await second.accepted).toMatchObject({ ok: true });
    expect(f.calls[1]).toBe("changeMyMind walkOn rabbit=idea-1:Wind beats slope.");
    expect(w.entries().filter((e) => e.kind === "action-dispatched").map((e) => (e as { source: string }).source)).toEqual(["script", "rules"]);
  });

  it("amendment 1: inPlace for a sibling off the stage is refused '<sibling> is not on the stage', nothing set up", () => {
    const f = fakeFamily();
    f.mount();
    const w = world(f.port);
    expect(w.dispatcher.dispatch({ source: "script", action: cmm({ entrance: "inPlace" }) }).outcome()).toMatchObject({
      ok: false,
      code: "refused",
      reason: "chick is not on the stage",
    });
    expect(f.calls).toEqual([]);
  });

  it("amendment 1: inPlace while the family is still loading is refused the same way", () => {
    const f = fakeFamily();
    const w = world(f.port);
    expect(w.dispatcher.dispatch({ source: "script", action: cmm({ entrance: "inPlace" }) }).outcome()).toMatchObject({
      ok: false,
      code: "refused",
      reason: "chick is not on the stage (the family is still loading)",
    });
  });

  it("amendment 1: inPlace for a sibling on the stage is realised with the entrance passed through, and recorded", async () => {
    const f = fakeFamily();
    f.mount();
    f.onStage.add("rabbit");
    const w = world(f.port);
    const action = cmm({ sibling: "rabbit", entrance: "inPlace" });
    const h = w.dispatcher.dispatch({ source: "rules", action });
    expect(await h.accepted).toMatchObject({ ok: true });
    expect(f.calls).toEqual(["changeMyMind inPlace rabbit=idea-1:Wind beats slope."]);
    expect(w.entries().filter((e) => e.kind === "action-dispatched")).toMatchObject([{ source: "rules", action }]);
    f.tables[0]!.resolve(true);
    expect(await h.completed).toMatchObject({ ok: true });
  });

  it("amendment 1: walkOn for a sibling already on the stage is realised (it walks from where it stands)", async () => {
    const f = fakeFamily();
    f.mount();
    f.onStage.add("chick");
    const w = world(f.port);
    expect(await w.dispatcher.dispatch({ source: "script", action: cmm() }).accepted).toMatchObject({ ok: true });
    expect(f.calls).toEqual(["changeMyMind walkOn chick=idea-1:Wind beats slope."]);
  });

  it("amendment 1: an entrance outside the enum is invalid at the gate", () => {
    const f = fakeFamily();
    f.mount();
    const w = world(f.port);
    expect(w.dispatcher.dispatch({ source: "script", action: cmm({ entrance: "fly" }) }).outcome()).toMatchObject({ ok: false, code: "invalid-parameter" });
    const { entrance: _e, ...without } = cmm();
    expect(w.dispatcher.dispatch({ source: "script", action: without }).outcome()).toMatchObject({ ok: false, code: "missing-parameter" });
  });

  it("accepted while the family is still loading; set up once it has loaded", async () => {
    const f = fakeFamily();
    const w = world(f.port);
    const h = w.dispatcher.dispatch({ source: "script", action: cmm() });
    expect(h.outcome()).toMatchObject({ ok: true });
    expect(f.calls).toEqual([]);
    f.mount();
    await flush();
    expect(f.calls).toEqual(["changeMyMind walkOn chick=idea-1:Wind beats slope."]);
    f.tables[0]!.resolve(true);
    expect(await h.completed).toMatchObject({ ok: true });
  });
});

describe("the changeMyMind realiser's cancel (plan 021, unit T2)", () => {
  const locate = () => ({ point: { x: 0, y: 0 } });
  const realiser = createFamilyRealisers(locate).changeMyMind;

  it("cancels the set-up in progress, and its done settles", async () => {
    const f = fakeFamily();
    f.mount();
    const r = realiser(cmm() as never, { family: f.port } as never);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    r.cancel!();
    expect(f.tables[0]!.cancelled).toBe(true);
    expect(await r.done).toBe(false);
  });

  it("cancelled before the family has loaded: nothing is set up", async () => {
    const f = fakeFamily();
    const r = realiser(cmm() as never, { family: f.port } as never);
    if (!r.ok) throw new Error("refused");
    r.cancel!();
    f.mount();
    expect(await r.done).toBe(false);
    expect(f.calls).toEqual([]);
  });
});
