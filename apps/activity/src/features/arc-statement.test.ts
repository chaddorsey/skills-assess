// @vitest-environment jsdom
// Plan 030 EA: the arc presenter (features/arc.ts) given the statement whose card must hold "Test this" (the rows
// path's R-adapt, raised at a run's close): the point only on that statement's card. Stand-in card: a root with
// `data-statement` and `data-mode` (as features/statement.ts's card root) holding the real "Test this" test id.
import { afterEach, describe, expect, it } from "vitest";
import { arcOnCard, createArcPresenter } from "./arc";

function gate() {
  const sent: string[] = [];
  const dispatch = (r: { action: { type: string } }) => {
    sent.push(r.action.type);
    return { completed: Promise.resolve({ ok: true }) };
  };
  return { sent, dispatch: dispatch as never };
}
function card(statement: string, mode: "ask" | "why" = "ask") {
  const root = document.createElement("section");
  root.dataset.statement = statement;
  root.dataset.mode = mode;
  const test = document.createElement("button");
  test.dataset.testid = "statement-test";
  test.hidden = mode !== "ask";
  root.append(test);
  document.body.append(root);
}
const noTimers = { set: () => 0 };
afterEach(() => document.body.replaceChildren());

describe("plan 030 EA: the adapt point only on the named statement's card", () => {
  it("the card shown is the statement's: pointed at", async () => {
    card("ST-E-014");
    const g = gate();
    const p = createArcPresenter({ dispatch: g.dispatch, timers: noTimers });
    expect(arcOnCard("page:test-this", "ST-E-014")).toBe(true);
    expect(p.present("R-adapt", "R-adapt:9", "page:test-this", "ST-E-014")).toBe(true);
    await p.idle();
    expect(g.sent).toEqual(["lookAt", "pointAt", "pulse"]);
  });
  it("another statement's card: refused, nothing dispatched", async () => {
    card("ST-E-012");
    const g = gate();
    const p = createArcPresenter({ dispatch: g.dispatch, timers: noTimers });
    expect(p.present("R-adapt", "R-adapt:9", "page:test-this", "ST-E-014")).toBe(false);
    await p.idle();
    expect(g.sent).toEqual([]);
    expect(p.carried()).toEqual([]);
  });
  it("no card: refused; no statement given: as before (any card)", () => {
    const p = createArcPresenter({ dispatch: gate().dispatch, timers: noTimers });
    expect(p.present("R-adapt", "R-adapt:9", "page:test-this", "ST-E-014")).toBe(false);
    card("ST-E-012");
    expect(p.present("R-adapt", "R-adapt:10", "page:test-this")).toBe(true);
  });
  it("the statement's card with \"Why?\" open: held, as R4-adapt-why", () => {
    card("ST-E-014", "why");
    const p = createArcPresenter({ dispatch: gate().dispatch, timers: noTimers });
    expect(p.present("R-adapt", "R-adapt:9", "page:test-this", "ST-E-014")).toBe(true);
    expect(p.carried()[0]!.held).toBe("held");
  });
});
