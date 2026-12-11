// @vitest-environment jsdom
// Plan 030 EP (the owner's round-4 answer R4-adapt-why = retry, "Yes: hold it and fire when \"Why?\" closes";
// docs/pedagogy/review/answers-2026-12-11-evo-round-4/responses.json): the arc presenter (features/arc.ts) HOLDS an
// R-adapt point that falls due while the statement card's "Why?" box hides "Test this", and makes the point once "Why?"
// closes. Stand-in card: a root with `data-mode` (as features/statement.ts's card root) holding the real "Test this" test
// id, hidden while the mode is "why" (statement.ts `syncTest`).
import { afterEach, describe, expect, it } from "vitest";
import { arcHiddenByWhy, createArcPresenter } from "./arc";

type Req = { readonly source: "rules"; readonly action: { readonly type: string } };
function gate() {
  const sent: string[] = [];
  const dispatch = (r: Req) => {
    sent.push(r.action.type);
    return { completed: Promise.resolve({ ok: true }) };
  };
  return { sent, dispatch: dispatch as never };
}
function card(mode: "why" | "ask") {
  const root = document.createElement("div");
  root.dataset.mode = mode;
  const test = document.createElement("button");
  test.dataset.testid = "statement-test";
  test.hidden = mode !== "ask";
  root.append(test);
  document.body.append(root);
  const setMode = (m: "why" | "ask") => {
    root.dataset.mode = m;
    test.hidden = m !== "ask";
  };
  return { root, test, setMode };
}
const tick = () => new Promise((r) => setTimeout(r, 0));
const noTimers = { set: () => 0 };

afterEach(() => {
  document.body.replaceChildren();
});

describe("plan 030 EP: R4-adapt-why = retry (the adapt point waits for \"Why?\" to close)", () => {
  it("\"Test this\" shown: pointed at once, as before (lookAt, pointAt, pulse)", async () => {
    card("ask");
    const g = gate();
    const p = createArcPresenter({ dispatch: g.dispatch, timers: noTimers });
    expect(p.present("R-adapt", "R-adapt:9", "page:test-this")).toBe(true);
    await p.idle();
    expect(g.sent).toEqual(["lookAt", "pointAt", "pulse"]);
    expect(p.carried()).toEqual([{ row: "R-adapt", decisionKey: "R-adapt:9", at: "page:test-this" }]);
  });

  it("\"Why?\" open: accepted and HELD (nothing dispatched); when \"Why?\" closes the point is made", async () => {
    const c = card("why");
    expect(arcHiddenByWhy("page:test-this")).toBe(true);
    const g = gate();
    const p = createArcPresenter({ dispatch: g.dispatch, timers: noTimers });
    expect(p.present("R-adapt", "R-adapt:9", "page:test-this")).toBe(true);
    await tick();
    await p.idle();
    expect(g.sent).toEqual([]);
    expect(p.carried()).toEqual([{ row: "R-adapt", decisionKey: "R-adapt:9", at: "page:test-this", held: "held" }]);
    c.setMode("ask");
    await tick();
    await p.idle();
    expect(g.sent).toEqual(["lookAt", "pointAt", "pulse"]);
    expect(p.carried()[0]!.held).toBe("fired");
  });

  it("a run open when \"Why?\" closes: dropped, never pointed", async () => {
    const c = card("why");
    const g = gate();
    const p = createArcPresenter({ dispatch: g.dispatch, timers: noTimers, runOpen: () => true });
    expect(p.present("R-adapt", "R-adapt:9", "page:test-this")).toBe(true);
    c.setMode("ask");
    await tick();
    await p.idle();
    expect(g.sent).toEqual([]);
    expect(p.carried()[0]!.held).toBe("dropped");
  });

  it("the card goes away while held: dropped", async () => {
    const c = card("why");
    const g = gate();
    const p = createArcPresenter({ dispatch: g.dispatch, timers: noTimers });
    p.present("R-adapt", "R-adapt:9", "page:test-this");
    c.root.remove();
    await tick();
    await p.idle();
    expect(g.sent).toEqual([]);
    expect(p.carried()[0]!.held).toBe("dropped");
  });

  it("hidden for another reason (no \"Why?\"), or no control: refused (false) as before; R-author is never held", async () => {
    const g = gate();
    const p = createArcPresenter({ dispatch: g.dispatch, timers: noTimers });
    expect(p.present("R-adapt", "R-adapt:1", "page:test-this")).toBe(false);
    const c = card("ask");
    c.test.hidden = true;
    expect(p.present("R-adapt", "R-adapt:2", "page:test-this")).toBe(false);
    expect(p.present("R-author", "R-author:3", "page:words")).toBe(false);
    expect(p.carried()).toEqual([]);
  });
});
