// The owl (docs/completion/034-OWL.md): owlAsk and owlLeave through the single gate, with a fake owl port (the
// pattern of dispatcher-change-my-mind.test.ts). Refused on a page with no owl; owlAsk refused from source `model`
// (tier edit, not-permitted); a blank or over-long question refused; accepted and realised only AFTER the dispatch is
// recorded, with the origin given its seq; recorded as `action-dispatched` with presenter `sibling`.
import { describe, expect, it } from "vitest";
import { OWL_QUESTION_MAX_CHARS, type Point, type StreamEvent, type Target } from "@hazbot/contracts";
import { createRecord } from "../evidence/record";
import { createMemoryStore } from "../evidence/store";
import { createDispatcher, isCharacterAction, isFamilyAction } from "./dispatcher";
import type { OwlPort, SignOrigin } from "./dispatcher";
import { NO_OWL } from "../realisers/owl";
import { OWL_ABSENT } from "../features/owl-switch";

const flush = async () => {
  for (let i = 0; i < 20; i++) await Promise.resolve();
};

// An owl whose asks stay in progress until the test finishes them.
function fakeOwl(blocked: string | null = null) {
  const calls: string[] = [];
  const asks: { text: string; origin: SignOrigin; seqAtCall: number | null; resolve: (ok: boolean) => void; cancelled: boolean }[] = [];
  const port: OwlPort = {
    blocked: () => blocked,
    ask(text, origin) {
      calls.push(`ask ${text}`);
      let resolve!: (ok: boolean) => void;
      const done = new Promise<boolean>((r) => (resolve = r));
      const a = { text, origin, seqAtCall: origin.seq, resolve, cancelled: false };
      asks.push(a);
      return {
        done,
        cancel: () => {
          a.cancelled = true;
          resolve(false);
        },
      };
    },
    leave() {
      calls.push("leave");
      return Promise.resolve();
    },
  };
  return { port, calls, asks };
}

function world(owl?: OwlPort) {
  let t = 1_000_000;
  const timers = { set: (_fn: () => void, _ms: number) => ({}), clear: (_h: unknown) => {} };
  const record = createRecord({ store: createMemoryStore(), now: () => t++, sessionId: "test" });
  const stream = { subscribe: (_l: (e: StreamEvent) => void) => () => {} };
  const never = () => new Promise<void>(() => {});
  const character = { moveTo: never, stepTo: never, lookAt: never, pointAt: never, play: never, goHome: never, say: never };
  const resolveTarget = (_t: Target): Point | null => ({ x: 10, y: 20 });
  const dispatcher = createDispatcher({ record, stream, context: { character, resolveTarget, ...(owl ? { owl } : {}) }, now: () => t, timers });
  return { dispatcher, entries: () => record.entries() };
}

const ask = (text = "What did you notice about where the fire spread fastest?") => ({ type: "owlAsk", presenter: "sibling", text }) as const;
const leave = { type: "owlLeave" } as const;

describe("the owl's actions through the dispatcher", () => {
  it("are family actions, not character actions; the two 'no owl' reasons are the same words", () => {
    for (const a of [ask(), leave]) {
      expect(isFamilyAction(a)).toBe(true);
      expect(isCharacterAction(a)).toBe(false);
    }
    expect(NO_OWL).toBe("this page has no owl");
    expect(OWL_ABSENT).toBe(NO_OWL);
  });

  it("without an owl port each is refused at once, 'this page has no owl', and nothing is dispatched", () => {
    const w = world();
    for (const source of ["script", "rules"] as const) {
      for (const action of [ask(), leave]) {
        expect(w.dispatcher.dispatch({ source, action }).outcome()).toMatchObject({ ok: false, code: "refused", reason: NO_OWL });
      }
    }
    expect(w.entries().filter((e) => e.kind === "action-dispatched")).toEqual([]);
    expect(w.entries().filter((e) => e.kind === "action-rejected")).toHaveLength(4);
  });

  it("a model may not ask (owlAsk is tier edit: not-permitted), but may send the owl off (indicate)", async () => {
    const o = fakeOwl();
    const w = world(o.port);
    expect(w.dispatcher.dispatch({ source: "model", action: ask() }).outcome()).toMatchObject({ ok: false, code: "not-permitted" });
    expect(o.calls).toEqual([]);
    const h = w.dispatcher.dispatch({ source: "model", action: leave });
    expect(await h.accepted).toMatchObject({ ok: true });
    expect(o.calls).toEqual(["leave"]);
  });

  it("an owl that could not be loaded refuses both, naming why", () => {
    const w = world(fakeOwl("this page's owl could not be loaded: 404").port);
    for (const action of [ask(), leave]) {
      expect(w.dispatcher.dispatch({ source: "script", action }).outcome()).toMatchObject({ ok: false, code: "refused", reason: "this page's owl could not be loaded: 404" });
    }
  });

  it("a blank question, and one longer than the card holds, are refused", () => {
    const o = fakeOwl();
    const w = world(o.port);
    expect(w.dispatcher.dispatch({ source: "script", action: ask("   ") }).outcome()).toMatchObject({ ok: false });
    const long = w.dispatcher.dispatch({ source: "script", action: ask("x".repeat(OWL_QUESTION_MAX_CHARS + 1)) }).outcome();
    expect(long).toMatchObject({ ok: false, code: "refused", reason: `owlAsk is refused: the question is longer than ${OWL_QUESTION_MAX_CHARS} characters` });
    expect(w.dispatcher.dispatch({ source: "script", action: ask("x".repeat(OWL_QUESTION_MAX_CHARS)) }).outcome()).toMatchObject({ ok: true });
    expect(o.calls).toHaveLength(1);
  });

  it("accepted: recorded as action-dispatched (presenter sibling); the owl is asked only once that entry exists, with its seq; completed when the card shows", async () => {
    const o = fakeOwl();
    const w = world(o.port);
    const h = w.dispatcher.dispatch({ source: "rules", action: ask("  Why did the second run burn less?  ") });
    const out = await h.accepted;
    expect(out).toMatchObject({ ok: true });
    await flush();
    const dispatched = w.entries().filter((e) => e.kind === "action-dispatched");
    expect(dispatched).toHaveLength(1);
    expect(dispatched[0]).toMatchObject({ source: "rules", action: { type: "owlAsk", presenter: "sibling", text: "  Why did the second run burn less?  " } });
    expect(o.asks).toHaveLength(1);
    // the question the owl holds is trimmed; the seq was already known when the owl was asked
    expect(o.asks[0]!.text).toBe("Why did the second run burn less?");
    expect(o.asks[0]!.seqAtCall).toBe(dispatched[0]!.seq);
    let completed = false;
    void h.completed.then(() => (completed = true));
    await flush();
    expect(completed).toBe(false);
    o.asks[0]!.resolve(true);
    await flush();
    expect(completed).toBe(true);
  });

  it("the owl's actions take turns in the family queue: a leave waits for the ask before it", async () => {
    const o = fakeOwl();
    const w = world(o.port);
    w.dispatcher.dispatch({ source: "script", action: ask() });
    const second = w.dispatcher.dispatch({ source: "script", action: leave });
    await flush();
    expect(o.calls).toEqual([`ask ${ask().text}`]);
    expect(w.dispatcher.familyQueued()).toBe(1);
    o.asks[0]!.resolve(true);
    await second.completed;
    expect(o.calls).toEqual([`ask ${ask().text}`, "leave"]);
  });
});
