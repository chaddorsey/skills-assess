// Plan 008, unit A2: the family's actions through the dispatcher, with a fake
// family. The page's family is a port (amendment 9); its actions run in a
// queue of their own (amendment 6).
import { describe, expect, it } from "vitest";
import type { EvidenceEntry, Point, SiblingId, StreamEvent, Target } from "@hazbot/contracts";
import { createRecord } from "../evidence/record";
import { createMemoryStore } from "../evidence/store";
import {
  createDispatcher,
  FAMILY_ACTION_TYPES,
  FAMILY_DELIBERATE_MAX_REALISE_MS,
  FAMILY_MAX_REALISE_MS,
  FAMILY_QUEUE_LIFETIME_MS,
  isCharacterAction,
  isFamilyAction,
} from "./dispatcher";
import type { DispatcherOptions, FamilyOps, FamilyPort, SignOrigin } from "./dispatcher";
import { DELIBERATE_LAYOUT } from "../realisers/family";

const flush = async () => {
  for (let i = 0; i < 20; i++) await Promise.resolve();
};

// A family whose every timed act stays "in progress" until the test finishes it.
function fakeFamily(ids: readonly SiblingId[] = ["chick", "crocodile", "rabbit"]) {
  const calls: string[] = [];
  const inProgress: { label: string; resolve: () => void }[] = [];
  const origins: SignOrigin[] = [];
  const onStage = new Set<SiblingId>();
  const signs = new Set<SiblingId>();
  let cancelled = 0;
  const act = (label: string): Promise<void> => {
    calls.push(label);
    return new Promise<void>((resolve) => inProgress.push({ label, resolve }));
  };
  const ops: FamilyOps = {
    onStage: (s) => onStage.has(s),
    holdsSign: (s) => signs.has(s),
    enterSiblings: (ss) => act(`enter ${ss.join(",")}`).then(() => ss.forEach((s) => onStage.add(s))),
    leaveSiblings: (ss) => act(`leave ${ss.join(",")}`).then(() => ss.forEach((s) => onStage.delete(s))),
    deliberateSigns: (ss, origin) => (origins.push(origin), act(`deliberate ${ss.map((s) => `${s.sibling}=${s.idea}`).join(",")}`)),
    cancelDeliberation: () => void cancelled++,
    showSigns: (ss, layout, origin) => (origins.push(origin), act(`showSigns ${layout} ${ss.map((s) => `${s.sibling}=${s.idea}:${s.text}`).join(",")}`)),
    changeSign: (s, origin) => (origins.push(origin), act(`changeSign ${s.sibling}=${s.idea}:${s.text}`)),
    lowerSigns: (ss) => act(`lowerSigns ${ss.join(",")}`),
    raiseSign: (s, style) => act(`raiseSign ${s} ${style}`),
    react: (s, emote) => act(`react ${s} ${emote}`),
    lookAt: (s, p: Point) => void calls.push(`lookAt ${s} ${p.x},${p.y}`),
    pointAt: (s, p: Point) => void calls.push(`pointAt ${s} ${p.x},${p.y}`),
  };
  let resolveReady!: (f: FamilyOps) => void;
  let rejectReady!: (e: unknown) => void;
  let current: FamilyOps | null = null;
  let failure: string | null = null;
  const ready = new Promise<FamilyOps>((res, rej) => {
    resolveReady = res;
    rejectReady = rej;
  });
  ready.catch(() => {});
  const port: FamilyPort = { ids, current: () => current, failure: () => failure, ready };
  return {
    port, ops, calls, origins, onStage, signs,
    cancelled: () => cancelled,
    inProgress: () => inProgress.map((p) => p.label),
    mount() {
      current = ops;
      resolveReady(ops);
    },
    fail(why: string) {
      failure = why;
      rejectReady(new Error(why));
    },
    async finish(label?: string) {
      const i = label === undefined ? 0 : inProgress.findIndex((p) => p.label === label);
      if (i < 0 || !inProgress[i]) throw new Error(`nothing in progress${label ? `: ${label}` : ""}`);
      inProgress.splice(i, 1)[0]!.resolve();
      await flush();
    },
  };
}

// A clock, timers, a stream, a record, Hazbot's character, and (optionally) a family.
function world(family?: FamilyPort, extra: Partial<DispatcherOptions> = {}) {
  let t = 1_000_000;
  let nextTimer = 0;
  const pending: { id: number; at: number; fn: () => void }[] = [];
  const timers = {
    set(fn: () => void, ms: number) {
      const h = { id: ++nextTimer, at: t + ms, fn };
      pending.push(h);
      return h;
    },
    clear(h: unknown) {
      const i = pending.indexOf(h as (typeof pending)[number]);
      if (i >= 0) pending.splice(i, 1);
    },
  };
  const advance = (ms: number) => {
    const end = t + ms;
    for (;;) {
      const due = pending.filter((p) => p.at <= end).sort((a, b) => a.at - b.at || a.id - b.id)[0];
      if (!due) break;
      pending.splice(pending.indexOf(due), 1);
      t = due.at;
      due.fn();
    }
    t = end;
  };
  const record = createRecord({ store: createMemoryStore(), now: () => t, sessionId: "test" });
  const stream = { subscribe: (_l: (e: StreamEvent) => void) => () => {} };
  const hazbotCalls: string[] = [];
  const hazbotInProgress: (() => void)[] = [];
  const act = (label: string): Promise<void> => {
    hazbotCalls.push(label);
    return new Promise<void>((resolve) => hazbotInProgress.push(resolve));
  };
  const character = {
    moveTo: () => act("moveTo"),
    stepTo: () => act("stepTo"),
    lookAt: () => act("lookAt"),
    pointAt: () => act("pointAt"),
    play: (e: string) => act(`play ${e}`),
    goHome: () => act("goHome"),
    say: (text: string) => act(`say ${text}`),
  };
  const resolveTarget = (target: Target): Point | null => (target.kind === "region" ? null : { x: 10, y: 20 });
  const dispatcher = createDispatcher({
    record,
    stream,
    context: { character, resolveTarget, ...(family ? { family } : {}) },
    now: () => t,
    timers,
    ...extra,
  });
  const entries = () => record.entries();
  const ofKind = <K extends EvidenceEntry["kind"]>(kind: K) =>
    entries().filter((e): e is Extract<EvidenceEntry, { kind: K }> => e.kind === kind);
  return {
    dispatcher, record, advance, entries, ofKind, hazbotCalls,
    async finishHazbot() {
      hazbotInProgress.shift()!();
      await flush();
    },
  };
}

const script = (action: unknown) => ({ source: "script", action });
const anchor: Target = { kind: "anchor", id: "start-button" };
const signs = [
  { sibling: "chick", idea: "ST-W-001", text: "Fire climbs hills." },
  { sibling: "rabbit", idea: "idea-2", text: "Wind matters most." },
];
// One of each, every sibling named on stage and holding a sign.
const ALL = [
  { type: "familyEnter", siblings: ["chick", "rabbit"] },
  { type: "familyDeliberate", presenter: "sibling", signs },
  { type: "showSigns", presenter: "sibling", signs, layout: "stagger" },
  { type: "changeSign", presenter: "sibling", sibling: "chick", idea: "idea-3", text: "Slope." },
  { type: "lowerSigns", siblings: ["rabbit"] },
  { type: "raiseSign", sibling: "chick", style: "thrust" },
  { type: "siblingReact", sibling: "rabbit", emote: "celebrate" },
  { type: "siblingLookAt", sibling: "crocodile", target: anchor },
  { type: "siblingPointAt", sibling: "crocodile", target: { kind: "surface", id: "sim" } },
  { type: "familyLeave", siblings: ["chick", "crocodile", "rabbit"] },
] as const;

describe("the family's actions (plan 008, unit A2)", () => {
  // Plan 021, unit T2 adds changeMyMind to this enumeration of every family action (its own tests are in
  // dispatcher-change-my-mind.test.ts); ALL itself, used by the tests below, is unchanged.
  // The owl (docs/completion/034-OWL.md; named edit: was "the eleven family actions", length 11): owlAsk and owlLeave
  // join the family queue (their own tests are in dispatcher-owl.test.ts); ALL is still unchanged.
  // Plan 033, unit O2 (named edit: was "the thirteen family actions", length 13): owlAskPicture joins the queue.
  it("are the fourteen family actions, none of them a character action", () => {
    const every = [
      ...ALL,
      { type: "changeMyMind", presenter: "sibling", sibling: "chick", idea: "idea-4", text: "Slope.", entrance: "walkOn" },
      { type: "owlAsk", presenter: "sibling", text: "What did you notice?" },
      { type: "owlLeave" },
      { type: "owlAskPicture", presenter: "sibling", text: "What did you notice?", picture: "wildfire-two-forests" },
    ] as const;
    expect(FAMILY_ACTION_TYPES).toHaveLength(14);
    expect(new Set(every.map((a) => a.type))).toEqual(new Set(FAMILY_ACTION_TYPES));
    for (const a of every) {
      expect(isFamilyAction(a as never), a.type).toBe(true);
      expect(isCharacterAction(a as never), a.type).toBe(false);
    }
    expect(isFamilyAction({ type: "moveTo", target: anchor })).toBe(false);
    expect([FAMILY_QUEUE_LIFETIME_MS, FAMILY_MAX_REALISE_MS, FAMILY_DELIBERATE_MAX_REALISE_MS]).toEqual([60_000, 30_000, 60_000]);
  });

  it("without a family port, each is refused at once: code refused, reason exactly 'this page has no family'", () => {
    const w = world();
    for (const a of ALL) {
      const h = w.dispatcher.dispatch(script(a));
      expect(h.outcome(), a.type).toMatchObject({ ok: false, code: "refused", reason: "this page has no family" });
    }
    const rejected = w.ofKind("action-rejected");
    expect(rejected.map((e) => [e.source, (e.action as { type: string }).type, e.code, e.reason])).toEqual(
      ALL.map((a) => ["script", a.type, "refused", "this page has no family"]),
    );
    expect(w.ofKind("action-dispatched")).toEqual([]);
    expect(w.dispatcher.familyQueued()).toBe(0);
  });

  it("with a family, each is realised and written as action-dispatched with its source and action (presenter included)", async () => {
    const f = fakeFamily();
    f.mount();
    for (const s of ["chick", "crocodile", "rabbit"] as const) f.onStage.add(s);
    f.signs.add("chick").add("rabbit");
    const w = world(f.port);
    for (const a of ALL) {
      const h = w.dispatcher.dispatch({ source: "rules", action: a });
      // Everything waits its turn; finish whatever is in progress before the next.
      while (f.inProgress().length > 0) await f.finish();
      expect(await h.completed, a.type).toMatchObject({ ok: true });
    }
    const dispatched = w.ofKind("action-dispatched");
    expect(dispatched.map((e) => e.source)).toEqual(ALL.map(() => "rules"));
    expect(dispatched.map((e) => e.action)).toEqual(ALL);
    expect(dispatched.filter((e) => "presenter" in e.action).map((e) => (e.action as { presenter: string }).presenter)).toEqual(["sibling", "sibling", "sibling"]);
    expect(w.ofKind("action-rejected")).toEqual([]);
    expect(f.calls).toEqual([
      "enter chick,rabbit",
      "deliberate chick=ST-W-001,rabbit=idea-2",
      "showSigns stagger chick=ST-W-001:Fire climbs hills.,rabbit=idea-2:Wind matters most.",
      "changeSign chick=idea-3:Slope.",
      "lowerSigns rabbit",
      "raiseSign chick thrust",
      "react rabbit celebrate",
      "lookAt crocodile 10,20",
      "pointAt crocodile 10,20",
      "leave chick,crocodile,rabbit",
    ]);
  });

  it("the sign-up actions remember the seq of their action-dispatched entry with each sign's idea (for A3's sign-pick)", async () => {
    const f = fakeFamily();
    f.mount();
    f.onStage.add("chick").add("rabbit");
    const w = world(f.port);
    const deliberate = w.dispatcher.dispatch(script(ALL[1]));
    await f.finish();
    const show = w.dispatcher.dispatch(script(ALL[2]));
    await f.finish();
    const change = w.dispatcher.dispatch(script(ALL[3]));
    await f.finish();
    const seqs = [deliberate, show, change].map((h) => (h.outcome() as { seq: number }).seq);
    expect(f.origins.map((o) => o.seq)).toEqual(seqs);
    expect(seqs.map((s) => w.entries().find((e) => e.seq === s)!.kind)).toEqual(["action-dispatched", "action-dispatched", "action-dispatched"]);
  });

  it("run one at a time, in order, in their own queue", async () => {
    const f = fakeFamily();
    f.mount();
    const w = world(f.port);
    const enter = w.dispatcher.dispatch(script({ type: "familyEnter", siblings: ["chick"] }));
    const react = w.dispatcher.dispatch(script({ type: "siblingReact", sibling: "chick", emote: "react-positive" }));
    const leave = w.dispatcher.dispatch(script({ type: "familyLeave", siblings: ["chick"] }));
    expect(enter.outcome()).toMatchObject({ ok: true });
    expect(react.outcome()).toBeNull();
    expect(w.dispatcher.familyQueued()).toBe(2);
    expect(f.calls).toEqual(["enter chick"]);
    await f.finish();
    // The react was realised only once chick was on the stage.
    expect(react.outcome()).toMatchObject({ ok: true });
    expect(f.calls).toEqual(["enter chick", "react chick react-positive"]);
    await f.finish();
    expect(f.calls).toEqual(["enter chick", "react chick react-positive", "leave chick"]);
    await f.finish();
    expect(await leave.completed).toMatchObject({ ok: true });
    expect(w.ofKind("action-dispatched").map((e) => e.action.type)).toEqual(["familyEnter", "siblingReact", "familyLeave"]);
  });

  it("neither queue waits for the other", async () => {
    const f = fakeFamily();
    f.mount();
    const w = world(f.port);
    // Hazbot busy: the family still starts at once.
    w.dispatcher.dispatch(script({ type: "moveTo", target: anchor }));
    const enter = w.dispatcher.dispatch(script({ type: "familyEnter", siblings: ["rabbit"] }));
    expect(enter.outcome()).toMatchObject({ ok: true });
    // The family busy: Hazbot's next action still starts once its own is done.
    const say = w.dispatcher.dispatch(script({ type: "say", presenter: "hazbot", text: "Look." }));
    expect(say.outcome()).toBeNull();
    await w.finishHazbot();
    expect(say.outcome()).toMatchObject({ ok: true });
    expect(w.hazbotCalls).toEqual(["moveTo", "say Look."]);
    expect(f.inProgress()).toEqual(["enter rabbit"]);
    expect(w.dispatcher.queued()).toBe(0);
    expect(w.dispatcher.familyQueued()).toBe(0);
  });

  it("an action that waits longer than the family queue's lifetime expires, naming the family queue", async () => {
    const f = fakeFamily();
    f.mount();
    const w = world(f.port);
    // Two ahead of it, each running to its realise limit (30 s + 30 s).
    w.dispatcher.dispatch(script({ type: "familyEnter", siblings: ["chick"] }));
    w.dispatcher.dispatch(script({ type: "familyEnter", siblings: ["rabbit"] }));
    const react = w.dispatcher.dispatch(script({ type: "siblingReact", sibling: "chick", emote: "celebrate" }));
    w.advance(FAMILY_QUEUE_LIFETIME_MS - 1);
    await flush();
    expect(react.outcome()).toBeNull();
    w.advance(1);
    expect(react.outcome()).toMatchObject({
      ok: false,
      code: "expired",
      reason: "siblingReact waited 60000 ms in the family queue without starting",
    });
    expect(await react.completed).toMatchObject({ code: "expired" });
    const expired = w.ofKind("action-expired");
    expect(expired).toHaveLength(1);
    expect(expired[0]).toMatchObject({ source: "script", action: { type: "siblingReact" } });
    // Each request ended as exactly one entry.
    expect(w.entries().filter((e) => e.kind.startsWith("action-")).map((e) => e.kind)).toEqual(["action-dispatched", "action-dispatched", "action-expired"]);
  });

  it("the queue stops waiting after the realise limit (30 s; 60 s for familyDeliberate); both overridable", async () => {
    const f = fakeFamily();
    f.mount();
    f.onStage.add("chick");
    const w = world(f.port);
    w.dispatcher.dispatch(script({ type: "siblingReact", sibling: "chick", emote: "celebrate" }));
    const next = w.dispatcher.dispatch(script({ type: "siblingLookAt", sibling: "chick", target: anchor }));
    w.advance(FAMILY_MAX_REALISE_MS - 1);
    await flush();
    expect(next.outcome()).toBeNull();
    w.advance(1);
    await flush();
    expect(next.outcome()).toMatchObject({ ok: true });

    const deliberate = w.dispatcher.dispatch(script(ALL[1]));
    const after = w.dispatcher.dispatch(script({ type: "siblingLookAt", sibling: "chick", target: anchor }));
    expect(deliberate.outcome()).toMatchObject({ ok: true });
    w.advance(FAMILY_MAX_REALISE_MS);
    await flush();
    expect(after.outcome()).toBeNull();
    w.advance(FAMILY_DELIBERATE_MAX_REALISE_MS - FAMILY_MAX_REALISE_MS);
    await flush();
    expect(after.outcome()).toMatchObject({ ok: true });

    const g = fakeFamily();
    g.mount();
    g.onStage.add("chick");
    const v = world(g.port, { familyMaxRealiseMs: 1_000, familyQueueLifetimeMs: 500, familyDeliberateMaxRealiseMs: 2_000 });
    v.dispatcher.dispatch(script({ type: "siblingReact", sibling: "chick", emote: "celebrate" }));
    const late = v.dispatcher.dispatch(script({ type: "siblingLookAt", sibling: "chick", target: anchor }));
    v.advance(500);
    expect(late.outcome()).toMatchObject({ code: "expired", reason: "siblingLookAt waited 500 ms in the family queue without starting" });
  });

  it("familyLeave cancels a deliberation in progress: its completed settles as the leave begins; nothing more is recorded for it", async () => {
    const f = fakeFamily();
    f.mount();
    const w = world(f.port);
    const deliberate = w.dispatcher.dispatch(script(ALL[1]));
    const queuedBehind = w.dispatcher.dispatch(script({ type: "siblingLookAt", sibling: "chick", target: anchor }));
    let deliberated = false;
    void deliberate.completed.then(() => (deliberated = true));
    expect(deliberate.outcome()).toMatchObject({ ok: true });
    const leave = w.dispatcher.dispatch(script({ type: "familyLeave", siblings: ["chick", "rabbit"] }));
    // The leave is realised at once, ahead of what was queued behind the deliberation.
    expect(leave.outcome()).toMatchObject({ ok: true });
    expect(f.cancelled()).toBe(1);
    await flush();
    expect(deliberated).toBe(true);
    expect(await deliberate.completed).toEqual(deliberate.outcome());
    expect(f.inProgress()).toEqual(["deliberate chick=ST-W-001,rabbit=idea-2", "leave chick,rabbit"]);
    // The leave holds the family queue until it is done.
    expect(queuedBehind.outcome()).toBeNull();
    await f.finish("leave chick,rabbit");
    expect(await leave.completed).toMatchObject({ ok: true });
    // Then what waited is realised (and refused: nobody is on the stage).
    expect(queuedBehind.outcome()).toMatchObject({ ok: false, code: "refused", reason: "chick is not on the stage" });
    // The deliberation's late end changes nothing.
    await f.finish();
    expect(w.entries().filter((e) => e.kind.startsWith("action-")).map((e) => `${e.kind} ${(e as { action: { type: string } }).action.type}`)).toEqual([
      "action-dispatched familyDeliberate",
      "action-dispatched familyLeave",
      "action-rejected siblingLookAt",
    ]);
  });

  it("a familyLeave the family refuses does not cancel the deliberation", async () => {
    const f = fakeFamily(["chick", "rabbit"]);
    f.mount();
    const w = world(f.port);
    const deliberate = w.dispatcher.dispatch(script(ALL[1]));
    const leave = w.dispatcher.dispatch(script({ type: "familyLeave", siblings: ["crocodile"] }));
    expect(leave.outcome()).toMatchObject({ ok: false, code: "refused" });
    expect(f.cancelled()).toBe(0);
    expect(deliberate.outcome()).toMatchObject({ ok: true });
    let settled = false;
    void deliberate.completed.then(() => (settled = true));
    await flush();
    expect(settled).toBe(false);
  });

  it("a sibling the page did not load is refused, naming it", () => {
    const f = fakeFamily(["chick"]);
    f.mount();
    f.onStage.add("chick");
    const w = world(f.port);
    expect(w.dispatcher.dispatch(script({ type: "familyEnter", siblings: ["chick", "rabbit"] })).outcome()).toMatchObject({
      ok: false,
      code: "refused",
      reason: "rabbit is not in this page's family (chick)",
    });
    expect(w.dispatcher.dispatch(script({ type: "siblingPointAt", sibling: "crocodile", target: anchor })).outcome()).toMatchObject({
      reason: "crocodile is not in this page's family (chick)",
    });
    expect(w.dispatcher.dispatch(script({ type: "showSigns", presenter: "sibling", signs, layout: "plain" })).outcome()).toMatchObject({
      reason: "rabbit is not in this page's family (chick)",
    });
    expect(f.calls).toEqual([]);
  });

  it("refuses what needs a sibling on the stage, or holding a sign, naming it; a target that does not exist is refused", () => {
    const f = fakeFamily();
    f.mount();
    f.onStage.add("chick");
    const w = world(f.port);
    expect(w.dispatcher.dispatch(script({ type: "siblingReact", sibling: "rabbit", emote: "celebrate" })).outcome()).toMatchObject({
      reason: "rabbit is not on the stage",
    });
    expect(w.dispatcher.dispatch(script({ type: "lowerSigns", siblings: ["chick"] })).outcome()).toMatchObject({
      reason: "chick holds no sign",
    });
    expect(w.dispatcher.dispatch(script({ type: "siblingPointAt", sibling: "chick", target: { kind: "region", region: { name: "burned" } } })).outcome()).toMatchObject({
      ok: false,
      code: "refused",
      reason: "region burned does not currently exist",
    });
    expect(f.calls).toEqual([]);
  });

  it("while the family loads: enter is dispatched and waits for it inside done; what needs the stage is refused; a load failure refuses everything after", async () => {
    const f = fakeFamily();
    const w = world(f.port);
    const enter = w.dispatcher.dispatch(script({ type: "familyEnter", siblings: ["chick"] }));
    expect(enter.outcome()).toMatchObject({ ok: true });
    expect(w.ofKind("action-dispatched")).toHaveLength(1);
    const react = w.dispatcher.dispatch(script({ type: "siblingReact", sibling: "chick", emote: "celebrate" }));
    expect(f.calls).toEqual([]);
    f.mount();
    await flush();
    expect(f.calls).toEqual(["enter chick"]);
    await f.finish();
    expect(react.outcome()).toMatchObject({ ok: true });

    // Not yet loaded, nobody is on the stage: refused at once, saying so.
    const g = fakeFamily();
    const v = world(g.port);
    expect(v.dispatcher.dispatch(script({ type: "siblingReact", sibling: "chick", emote: "celebrate" })).outcome()).toMatchObject({
      reason: "chick is not on the stage (the family is still loading)",
    });
    // The wait counts against the realise limit: an enter whose family never comes ends the wait at 30 s.
    const stuck = v.dispatcher.dispatch(script({ type: "familyEnter", siblings: ["chick"] }));
    const next = v.dispatcher.dispatch(script({ type: "familyLeave", siblings: ["chick"] }));
    v.advance(FAMILY_MAX_REALISE_MS);
    await flush();
    expect(await stuck.completed).toMatchObject({ ok: true });
    expect(next.outcome()).toMatchObject({ ok: true });
    // A failed load: the waiting leave's done rejects (its entry stands), and everything after is refused.
    g.fail("the chick's GLB did not load");
    await flush();
    expect(await next.completed).toMatchObject({ ok: true });
    expect(v.dispatcher.dispatch(script({ type: "familyEnter", siblings: ["chick"] })).outcome()).toMatchObject({
      ok: false,
      code: "refused",
      reason: "this page's family could not be loaded: the chick's GLB did not load",
    });
  });

  it("dispose expires the family queue too", () => {
    const f = fakeFamily();
    f.mount();
    f.onStage.add("chick");
    const w = world(f.port);
    w.dispatcher.dispatch(script({ type: "siblingReact", sibling: "chick", emote: "celebrate" }));
    const queued = w.dispatcher.dispatch(script({ type: "familyLeave", siblings: ["chick"] }));
    w.dispatcher.dispose();
    expect(queued.outcome()).toMatchObject({ ok: false, code: "expired", reason: "the dispatcher was disposed before this could start" });
    expect(w.ofKind("action-expired")).toHaveLength(1);
    expect(w.dispatcher.familyQueued()).toBe(0);
  });
});

// ---- Plan 008 amendment 18: statement signs use the stagger layout -------------------

describe("statement signs use stagger (plan 008, amendment 18)", () => {
  const ST = [
    { sibling: "chick", idea: "idea-1", text: "Fire climbs hills." },
    { sibling: "crocodile", idea: "ST-W-021", text: "A statement." },
  ];
  const FREE = [
    { sibling: "chick", idea: "idea-1", text: "Fire climbs hills." },
    { sibling: "crocodile", idea: "idea-2", text: "Wind." },
  ];
  const ready = () => {
    const f = fakeFamily();
    f.mount();
    for (const s of ["chick", "crocodile", "rabbit"] as const) f.onStage.add(s);
    return f;
  };
  const tail = "and statement signs use the stagger layout (plan 008 amendment 17)";

  it("showSigns with a statement in plain or focus is refused through the gate, naming the sign and the layout, and recorded", () => {
    for (const layout of ["plain", "focus"] as const) {
      const f = ready();
      const w = world(f.port);
      const action = { type: "showSigns", presenter: "sibling", signs: ST, layout };
      const reason = `showSigns is refused: sign 2 (crocodile) holds statement ST-W-021 in the ${layout} layout, ${tail}`;
      expect(w.dispatcher.dispatch(script(action)).outcome(), layout).toMatchObject({ ok: false, code: "refused", reason });
      expect(w.ofKind("action-rejected").map((e) => [e.source, e.action, e.code, e.reason])).toEqual([["script", action, "refused", reason]]);
      expect(w.ofKind("action-dispatched")).toEqual([]);
      expect(f.calls).toEqual([]);
    }
  });

  it("showSigns with a statement in stagger is realised", async () => {
    const f = ready();
    const w = world(f.port);
    const h = w.dispatcher.dispatch(script({ type: "showSigns", presenter: "sibling", signs: ST, layout: "stagger" }));
    expect(h.outcome()).toMatchObject({ ok: true });
    expect(f.calls).toEqual(["showSigns stagger chick=idea-1:Fire climbs hills.,crocodile=ST-W-021:A statement."]);
    expect(w.ofKind("action-rejected")).toEqual([]);
  });

  it("showSigns with free ids only keeps every layout", () => {
    for (const layout of ["plain", "focus", "stagger"] as const) {
      const f = ready();
      const w = world(f.port);
      expect(w.dispatcher.dispatch(script({ type: "showSigns", presenter: "sibling", signs: FREE, layout })).outcome(), layout).toMatchObject({ ok: true });
    }
  });

  it("familyDeliberate always ends in stagger (it has no layout), so a statement is realised", () => {
    expect(DELIBERATE_LAYOUT).toBe("stagger");
    for (const signs of [ST, FREE]) {
      const f = ready();
      const w = world(f.port);
      expect(w.dispatcher.dispatch(script({ type: "familyDeliberate", presenter: "sibling", signs })).outcome()).toMatchObject({ ok: true });
      expect(f.calls).toHaveLength(1);
    }
  });

  it("changeSign to a statement is checked against the layout in force: refused in plain or focus (and plain when the family cannot say), realised in stagger", () => {
    const change = { type: "changeSign", presenter: "sibling", sibling: "rabbit", idea: "ST-W-002", text: "A statement." };
    for (const layout of ["plain", "focus", undefined] as const) {
      const f = ready();
      if (layout) f.ops.signLayout = () => layout;
      const w = world(f.port);
      const reason = `changeSign is refused: rabbit's sign would hold statement ST-W-002 in the ${layout ?? "plain"} layout in force, ${tail}`;
      expect(w.dispatcher.dispatch(script(change)).outcome(), String(layout)).toMatchObject({ ok: false, code: "refused", reason });
      expect(w.ofKind("action-rejected").map((e) => e.reason)).toEqual([reason]);
      expect(f.calls).toEqual([]);
    }
    const f = ready();
    f.ops.signLayout = () => "stagger";
    const w = world(f.port);
    expect(w.dispatcher.dispatch(script(change)).outcome()).toMatchObject({ ok: true });
    expect(f.calls).toEqual(["changeSign rabbit=ST-W-002:A statement."]);
  });

  it("changeSign to a free id is realised whatever the layout in force", () => {
    for (const layout of ["plain", "focus", "stagger", undefined] as const) {
      const f = ready();
      if (layout) f.ops.signLayout = () => layout;
      const w = world(f.port);
      const out = w.dispatcher.dispatch(script({ type: "changeSign", presenter: "sibling", sibling: "chick", idea: "idea-9", text: "Slope." })).outcome();
      expect(out, String(layout)).toMatchObject({ ok: true });
    }
  });

  it("the page's own refusals come first: no family, and a sibling off the stage, are reported as before", () => {
    const action = { type: "showSigns", presenter: "sibling", signs: ST, layout: "plain" };
    expect(world().dispatcher.dispatch(script(action)).outcome()).toMatchObject({ reason: "this page has no family" });
    const f = fakeFamily();
    f.mount();
    f.onStage.add("chick");
    expect(world(f.port).dispatcher.dispatch(script(action)).outcome()).toMatchObject({ reason: "crocodile is not on the stage" });
  });
});
