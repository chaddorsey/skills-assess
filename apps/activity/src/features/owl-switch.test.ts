// The owl (docs/completion/034-OWL.md): the switch, where the owl perches (pure), the port over an owl still loading,
// the card's pure helpers, and the page predicate `owl.answered` in a script.
import { describe, expect, it, vi } from "vitest";
import { OWL_RESPONSE_MAX_CHARS, type StreamEvent } from "@hazbot/contracts";
import type { OwlHandle, SignOrigin } from "../actions/dispatcher";
import { OWL_CARD_MAX_HEIGHT, OWL_CARD_WIDTH, OWL_CORD_PX, OWL_EDGE_PX, OWL_PERCH_DEFAULT, createOwlPort, owlOn, owlPerchOf, owlPlace, type OwlOps } from "./owl-switch";
import { owlResponseText, owlSendWord } from "./owl";
import { mountScript } from "./script";

const flush = async () => {
  for (let i = 0; i < 20; i++) await Promise.resolve();
};

describe("the owl=1 switch", () => {
  it("is on only for owl=1", () => {
    expect(owlOn("?owl=1")).toBe(true);
    expect(owlOn("?family=1&owl=1&x=2")).toBe(true);
    for (const off of ["", "?owl=0", "?owl=true", "?owl", "?family=1"]) expect(owlOn(off), off).toBe(false);
  });
});

describe("where the owl perches", () => {
  const sim = { x: 300, y: 80, width: 900, height: 600 };
  const view = { width: 1440, height: 900 };

  it("defaults to the upper right of the frame; a layout may name its own fractions; anything else is the default", () => {
    expect(OWL_PERCH_DEFAULT).toEqual({ x: 0.86, y: 0.24 });
    expect(owlPerchOf({})).toEqual(OWL_PERCH_DEFAULT);
    expect(owlPerchOf(undefined)).toEqual(OWL_PERCH_DEFAULT);
    expect(owlPerchOf({ owlPerch: { x: 0.3, y: 0.5 } })).toEqual({ x: 0.3, y: 0.5 });
    for (const bad of [{ owlPerch: { x: 1.2, y: 0.5 } }, { owlPerch: { x: "0.3", y: 0.5 } }, { owlPerch: { x: 0.3 } }, { owlPerch: null }]) expect(owlPerchOf(bad)).toEqual(OWL_PERCH_DEFAULT);
  });

  it("the talons land on the perch point and the card hangs centred under it, a cord's length below", () => {
    const p = owlPlace(sim, view, OWL_PERCH_DEFAULT, 115);
    expect(p.perch).toEqual({ x: 300 + 900 * 0.86, y: 80 + 600 * 0.24 });
    expect(p.width).toBe(OWL_CARD_WIDTH);
    expect(p.card).toEqual({ x: p.perch.x - OWL_CARD_WIDTH / 2, y: p.perch.y + OWL_CORD_PX });
  });

  it("flies in from above the screen, from over its middle out toward the perch, and off the same way; both ends are over the screen", () => {
    const right = owlPlace(sim, view, { x: 0.72, y: 0.24 }, 115);
    expect(right.from.y).toBeLessThan(-115);
    expect(right.from.x).toBeLessThan(right.perch.x);
    expect(right.exit.x).toBeLessThan(right.perch.x);
    expect(right.exit.y).toBeLessThan(-115);
    const left = owlPlace(sim, view, { x: 0.1, y: 0.24 }, 115);
    expect(left.from.x).toBeGreaterThan(left.perch.x);
    expect(left.exit.x).toBeGreaterThan(left.perch.x);
    for (const p of [right, left]) for (const x of [p.from.x, p.exit.x]) expect(x > 0 && x < view.width).toBe(true);
  });

  it("keeps the whole card on the screen and room for the owl above the perch, whatever the frame", () => {
    for (const perch of [{ x: 0, y: 0 }, { x: 1, y: 1 }, { x: 1, y: 0 }, { x: 0, y: 1 }]) {
      for (const v of [view, { width: 1280, height: 800 }, { width: 700, height: 520 }]) {
        const p = owlPlace({ x: 0, y: 0, width: v.width, height: v.height }, v, perch, 115);
        expect(p.card.x).toBeGreaterThanOrEqual(OWL_EDGE_PX);
        expect(p.card.x + p.width).toBeLessThanOrEqual(v.width - OWL_EDGE_PX);
        expect(p.perch.y).toBeGreaterThanOrEqual(115 + OWL_EDGE_PX);
        expect(p.card.y + OWL_CARD_MAX_HEIGHT).toBeLessThanOrEqual(v.height - OWL_EDGE_PX);
      }
    }
  });

  it("on a screen narrower than the card, the card narrows", () => {
    const p = owlPlace({ x: 0, y: 0, width: 260, height: 600 }, { width: 260, height: 600 }, OWL_PERCH_DEFAULT, 115);
    expect(p.width).toBe(240);
    expect(p.card.x).toBe(OWL_EDGE_PX);
  });
});

describe("the port over an owl that is still loading", () => {
  function loadingOwl() {
    const calls: string[] = [];
    const handles: { resolve: (ok: boolean) => void; cancelled: boolean }[] = [];
    const ops: OwlOps = {
      ask(text: string, origin: SignOrigin): OwlHandle {
        calls.push(`ask ${text} #${origin.seq}`);
        let resolve!: (ok: boolean) => void;
        const done = new Promise<boolean>((r) => (resolve = r));
        const h = { resolve, cancelled: false };
        handles.push(h);
        return { done, cancel: () => void ((h.cancelled = true), resolve(false)) };
      },
      leave() {
        calls.push("leave");
        return Promise.resolve();
      },
    };
    let load!: (o: OwlOps) => void;
    let fail!: (e: unknown) => void;
    const loading = new Promise<OwlOps>((res, rej) => ((load = res), (fail = rej)));
    return { ops, calls, handles, loading, load: () => load(ops), fail };
  }

  it("an ask before the owl has loaded is carried out once it has; then asks go straight through", async () => {
    const o = loadingOwl();
    const port = createOwlPort(o.loading);
    expect(port.blocked()).toBeNull();
    const h = port.ask("Why?", { seq: 7 });
    await flush();
    expect(o.calls).toEqual([]);
    o.load();
    await flush();
    expect(o.calls).toEqual(["ask Why? #7"]);
    o.handles[0]!.resolve(true);
    expect(await h.done).toBe(true);
    port.ask("And then?", { seq: 9 });
    expect(o.calls).toEqual(["ask Why? #7", "ask And then? #9"]);
  });

  it("an ask cancelled before the owl has loaded never reaches it; a leave waits for the owl too", async () => {
    const o = loadingOwl();
    const port = createOwlPort(o.loading);
    const h = port.ask("Why?", { seq: 7 });
    h.cancel();
    const left = port.leave();
    o.load();
    expect(await h.done).toBe(false);
    await left;
    expect(o.calls).toEqual(["leave"]);
  });

  it("an owl that fails to load: blocked says why, and a waiting ask ends false", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const o = loadingOwl();
    const port = createOwlPort(o.loading);
    const h = port.ask("Why?", { seq: 7 });
    o.fail(new Error("owl.glb: 404"));
    expect(await h.done).toBe(false);
    expect(port.blocked()).toBe("this page's owl could not be loaded: owl.glb: 404");
    await expect(port.leave()).resolves.toBeUndefined();
    warn.mockRestore();
  });
});

describe("the card's words", () => {
  it("a response is what was typed, trimmed; nothing, or too much, is not sent", () => {
    expect(owlResponseText("  Uphill.\n")).toBe("Uphill.");
    expect(owlResponseText("   \n ")).toBeNull();
    expect(owlResponseText("x".repeat(OWL_RESPONSE_MAX_CHARS))).toHaveLength(OWL_RESPONSE_MAX_CHARS);
    expect(owlResponseText("x".repeat(OWL_RESPONSE_MAX_CHARS + 1))).toBeNull();
  });

  it("the card's one word of its own is the approved Send (W-CM-send), reused", () => {
    expect(owlSendWord()).toBe("Send");
  });
});

describe("the page predicate owl.answered in a script", () => {
  const stream = { subscribe: (_l: (e: StreamEvent) => void) => () => {} };
  const sim = { key: "wildfire-model", scripts: { ask: 'owlAsk sibling "What did you notice?"\nwait for owl.answered\nsay hazbot "Thanks."\n' } };
  function fakeDispatcher() {
    const types: string[] = [];
    const done = Promise.resolve({ ok: true, seq: 1 });
    const dispatcher = {
      dispatch: (request: { action: { type: string } }) => {
        types.push(request.action.type);
        return { accepted: done, completed: done, outcome: () => ({ ok: true, seq: 1 }) };
      },
      cancelOwner: () => {},
    };
    return { dispatcher: dispatcher as never, types };
  }

  it("on a page without owl=1 the script is refused whole, before anything moves, naming it", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const d = fakeDispatcher();
    const s = mountScript(d.dispatcher, stream, sim, "?script=ask");
    expect(s.run).toBeNull();
    expect(s.errors).toEqual([{ line: 2, message: "the script waits for owl.answered, and this page has no owl (its URL has no ?owl=1)" }]);
    expect(d.types).toEqual([]);
    warn.mockRestore();
  });

  it("with the owl, the script waits for a response and then goes on", async () => {
    const d = fakeDispatcher();
    let answered: () => void = () => {};
    const owl = { loading: Promise.resolve({ onResponse: (l: () => void) => ((answered = l), () => {}) }) };
    const s = mountScript(d.dispatcher, stream, sim, "?script=ask&owl=1", undefined, owl);
    expect(s.errors).toEqual([]);
    await flush();
    expect(d.types).toEqual(["owlAsk"]);
    answered();
    await flush();
    expect(d.types).toEqual(["owlAsk", "say"]);
  });
});
