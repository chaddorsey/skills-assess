// Plan 008, unit A5: scripts drive the family. The page predicate
// `family.signPicked` (amendment 8) in the runner and on the page
// (features/script.ts), and family actions from a script through the real
// dispatcher's family queue, source "script", each awaited to completion.
import { describe, expect, it, vi } from "vitest";
import type { PagePredicateName, Point, SiblingId, StreamEvent, Target } from "@hazbot/contracts";
import { createRecord } from "../../evidence/record";
import { createMemoryStore } from "../../evidence/store";
import { createDispatcher } from "../../actions/dispatcher";
import type { FamilyOps, FamilyPort, SignPick } from "../../actions/dispatcher";
import { mountScript } from "../../features/script";
import { parseScript, type Script } from "./language";
import { runScript, type PagePredicatePort, type ScriptRequest } from "./runner";

const flush = async () => {
  for (let i = 0; i < 40; i++) await Promise.resolve();
};
const parse = (text: string): Script => {
  const r = parseScript(text);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.script;
};
const noStream = { subscribe: (_l: (e: StreamEvent) => void) => () => {} };

// A page port that the test fires by hand.
function fakePage() {
  const listeners = new Map<PagePredicateName, Set<() => void>>();
  const port: PagePredicatePort = {
    subscribe(p, l) {
      const set = listeners.get(p) ?? new Set();
      listeners.set(p, set);
      set.add(l);
      return () => void set.delete(l);
    },
  };
  return {
    port,
    pick: () => [...(listeners.get("family.signPicked") ?? [])].forEach((l) => l()),
    count: () => listeners.get("family.signPicked")?.size ?? 0,
  };
}

// A dispatcher whose every action completes when the test says.
function fakeDispatch() {
  const dispatched: ScriptRequest[] = [];
  const finishers: (() => void)[] = [];
  const dispatch = (request: ScriptRequest) => {
    dispatched.push(request);
    let finish!: () => void;
    const completed = new Promise<void>((r) => { finish = r; });
    finishers.push(finish);
    return { accepted: Promise.resolve(), completed };
  };
  return {
    dispatch,
    types: () => dispatched.map((d) => d.action.type),
    complete: async () => {
      finishers.shift()!();
      await flush();
    },
  };
}

describe("runScript: family.signPicked", () => {
  it("wait for resolves on the next pick after the wait begins, not on one before", async () => {
    const page = fakePage();
    const d = fakeDispatch();
    const run = runScript(parse("goHome\nwait for family.signPicked\ngoHome\n"), {
      dispatch: d.dispatch, stream: noStream, page: page.port, cancelOwner: () => {},
    });
    await flush();
    expect(page.count()).toBe(0);
    page.pick(); // before the wait: nobody is listening
    await d.complete();
    expect(page.count()).toBe(1);
    expect(d.types()).toEqual(["goHome"]);
    page.pick();
    await flush();
    expect(page.count()).toBe(0);
    expect(d.types()).toEqual(["goHome", "goHome"]);
    await d.complete();
    expect(await run.done).toEqual({ completed: true, cancelled: false, steps: 3 });
  });

  it("on fires its block on each pick, until cancelled", async () => {
    const page = fakePage();
    const d = fakeDispatch();
    const run = runScript(parse("on family.signPicked\n  goHome\n"), {
      dispatch: d.dispatch, stream: noStream, page: page.port, cancelOwner: () => {},
    });
    await flush();
    page.pick();
    await flush();
    expect(d.types()).toEqual(["goHome"]);
    await d.complete();
    page.pick();
    await flush();
    expect(d.types()).toEqual(["goHome", "goHome"]);
    run.cancel();
    expect(page.count()).toBe(0);
    page.pick();
    await flush();
    expect(d.types()).toHaveLength(2);
  });

  it("a stream event of the same name does not satisfy it", async () => {
    const listeners = new Set<(e: StreamEvent) => void>();
    const stream = { subscribe: (l: (e: StreamEvent) => void) => (listeners.add(l), () => void listeners.delete(l)) };
    const page = fakePage();
    const d = fakeDispatch();
    runScript(parse("wait for family.signPicked\ngoHome\n"), { dispatch: d.dispatch, stream, page: page.port, cancelOwner: () => {} });
    await flush();
    for (const l of listeners) l({ name: "family.signPicked", at: 0 } as StreamEvent);
    await flush();
    expect(d.types()).toEqual([]);
    page.pick();
    await flush();
    expect(d.types()).toEqual(["goHome"]);
  });
});

// ---- the real dispatcher, with a fake family ----------------------------------------

function fakeFamily() {
  const ids: readonly SiblingId[] = ["chick", "crocodile", "rabbit"];
  const onStage = new Set<SiblingId>();
  const inProgress: { label: string; resolve: () => void }[] = [];
  const act = (label: string) => new Promise<void>((resolve) => inProgress.push({ label, resolve }));
  const ops: FamilyOps = {
    onStage: (s) => onStage.has(s),
    holdsSign: () => true,
    enterSiblings: (ss) => act(`enter ${ss.join(",")}`).then(() => ss.forEach((s) => onStage.add(s))),
    leaveSiblings: (ss) => act(`leave ${ss.join(",")}`).then(() => ss.forEach((s) => onStage.delete(s))),
    deliberateSigns: (ss) => act(`deliberate ${ss.map((s) => s.idea).join(",")}`),
    cancelDeliberation: () => {},
    showSigns: () => act("showSigns"),
    changeSign: () => act("changeSign"),
    lowerSigns: () => act("lowerSigns"),
    raiseSign: () => act("raiseSign"),
    react: (s, e) => act(`react ${s} ${e}`),
    lookAt: (_s, _p: Point) => {},
    pointAt: (_s, _p: Point) => {},
  };
  const pickListeners = new Set<(p: SignPick) => void>();
  const loaded = { ...ops, onPick: (l: (p: SignPick) => void) => (pickListeners.add(l), () => void pickListeners.delete(l)) };
  const port: FamilyPort = { ids, current: () => ops, failure: () => null, ready: Promise.resolve(ops) };
  return {
    port,
    page: { ids, loading: Promise.resolve(loaded) },
    inProgress: () => inProgress.map((p) => p.label),
    listeners: () => pickListeners.size,
    async finish() {
      inProgress.shift()!.resolve();
      await flush();
    },
    pick(slot: number) {
      for (const l of [...pickListeners]) l({ sibling: ids[slot]!, slot, text: "t", idea: `idea-${slot + 1}`, shownSeq: 2 });
    },
  };
}

function realWorld(family?: ReturnType<typeof fakeFamily>) {
  const record = createRecord({ store: createMemoryStore(), now: () => 1, sessionId: "test" });
  const idle = () => Promise.resolve();
  const character = { moveTo: idle, stepTo: idle, lookAt: idle, pointAt: idle, play: idle, goHome: idle, say: idle };
  const resolveTarget = (_t: Target): Point | null => ({ x: 1, y: 2 });
  const dispatcher = createDispatcher({
    record,
    stream: noStream,
    context: { character, resolveTarget, ...(family ? { family: family.port } : {}) },
  });
  return { record, dispatcher };
}

const DEMO = `familyEnter ["chick","crocodile","rabbit"]
familyDeliberate sibling [{"sibling":"chick","idea":"idea-1","text":"Uphill"},{"sibling":"rabbit","idea":"idea-3","text":"Grass"}]
wait for family.signPicked
siblingReact chick react-positive
familyLeave ["chick","crocodile","rabbit"]
`;

describe("family actions from a script (real dispatcher)", () => {
  it("go through the family queue with source script, each awaited to completion; the pick releases the wait", async () => {
    const fam = fakeFamily();
    const { record, dispatcher } = realWorld(fam);
    const sim = { key: "wildfire-model" as const, scripts: { demo: DEMO }, predicates: {} };
    const feature = mountScript(dispatcher, noStream, sim, "?family=1&script=demo", fam.page);
    expect(feature.errors).toEqual([]);
    const run = feature.run!;
    await flush();
    expect(fam.inProgress()).toEqual(["enter chick,crocodile,rabbit"]);
    await fam.finish();
    expect(fam.inProgress()).toEqual(["deliberate idea-1,idea-3"]);
    expect(fam.listeners()).toBe(0);
    await fam.finish();
    // Waiting for the pick: nothing more is dispatched.
    expect(fam.listeners()).toBe(1);
    expect(fam.inProgress()).toEqual([]);
    const before = record.entries().length;
    fam.pick(2);
    await flush();
    expect(fam.listeners()).toBe(0);
    expect(fam.inProgress()).toEqual(["react chick react-positive"]);
    expect(record.entries().length).toBe(before + 1);
    await fam.finish();
    expect(fam.inProgress()).toEqual(["leave chick,crocodile,rabbit"]);
    await fam.finish();
    expect(await run.done).toEqual({ completed: true, cancelled: false, steps: 5 });
    const dispatched = record.entries().filter((e) => e.kind === "action-dispatched");
    expect(dispatched.map((e) => [e.kind === "action-dispatched" && e.source, e.kind === "action-dispatched" && e.action.type])).toEqual([
      ["script", "familyEnter"],
      ["script", "familyDeliberate"],
      ["script", "siblingReact"],
      ["script", "familyLeave"],
    ]);
  });
});

describe("the page refuses a script that waits for a pick when it has no family", () => {
  it("names the predicate and the missing family, and runs nothing", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { record, dispatcher } = realWorld();
    const sim = { key: "flooding-model" as const, scripts: { demo: "goHome\nwait for family.signPicked\non family.signPicked\n  goHome\n" } };
    const feature = mountScript(dispatcher, noStream, sim, "?script=demo");
    expect(feature.run).toBeNull();
    expect(feature.errors).toEqual([
      { line: 2, message: "the script waits for family.signPicked, and this page has no family (its URL has no ?family=)" },
      { line: 3, message: "the script runs on family.signPicked, and this page has no family (its URL has no ?family=)" },
    ]);
    expect(record.entries().filter((e) => e.kind !== "session")).toEqual([]);
    warn.mockRestore();
  });

  it("a page predicate needs no simulation predicates (flood has none)", () => {
    const fam = fakeFamily();
    const { dispatcher } = realWorld(fam);
    const sim = { key: "flooding-model" as const, scripts: { demo: "wait for family.signPicked\ngoHome\n" } };
    const feature = mountScript(dispatcher, noStream, sim, "?family=1&script=demo", fam.page);
    expect(feature.errors).toEqual([]);
    expect(feature.run).not.toBeNull();
    feature.run!.cancel();
  });

  it("a family that fails to load cancels the run, with a reason", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const fam = fakeFamily();
    const { dispatcher } = realWorld(fam);
    const loading = Promise.reject(new Error("no GLB"));
    const sim = { key: "wildfire-model" as const, scripts: { demo: "wait for family.signPicked\ngoHome\n" }, predicates: {} };
    const feature = mountScript(dispatcher, noStream, sim, "?family=1&script=demo", { loading } as never);
    expect(await feature.run!.done).toMatchObject({ completed: false, cancelled: true });
    expect(feature.errors).toEqual([
      { line: 1, message: "the script waits for family.signPicked, and this page's family could not be loaded: Error: no GLB" },
    ]);
    warn.mockRestore();
  });
});
