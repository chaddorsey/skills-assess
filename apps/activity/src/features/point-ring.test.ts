// @vitest-environment jsdom
// Plan 030 BR2 (docs/completion/030-BR2.md, BR-save-point-aim): the intro sequence's and the arc's wordless points ring
// their control (`pulse`, the flood tour's way of pointing at a page anchor) and clear the ring before Hazbot goes home.
// Before BR2 they were lookAt and pointAt only, and in the browser Hazbot's fixed pointing pose, played at home, did not
// reach a control in the notebook column.
import { describe, expect, it } from "vitest";
import type { ActionRequest } from "@hazbot/contracts";
import { createArcPresenter } from "./arc";

describe("plan 030 BR2: the arc's point rings its control", () => {
  it("lookAt, pointAt, pulse on the anchor; after the hold, clearPulse then goHome", async () => {
    // Plan 031 M2 (named edit): R-adapt and its anchor page:test-this are retired; the same presenter and ring, for
    // R-author at the words box. Was: R-adapt at '<button data-testid="statement-test">'.
    document.body.innerHTML = '<textarea data-testid="flood-words"></textarea>';
    const sent: string[] = [];
    const later: (() => void)[] = [];
    const dispatch = (q: ActionRequest) => {
      const a = q.action as { type: string; target?: { id?: string }; anchor?: string };
      sent.push(`${a.type}${a.target?.id ? ` ${a.target.id}` : ""}${a.anchor ? ` ${a.anchor}` : ""}`);
      const done = Promise.resolve({ ok: true as const, seq: sent.length });
      return { accepted: done, completed: done };
    };
    const p = createArcPresenter({ dispatch: dispatch as never, timers: { set: (fn) => later.push(fn) } });
    expect(p.present("R-author", "R-author:1", "page:words")).toBe(true);
    await p.idle();
    expect(sent).toEqual(["lookAt page:words", "pointAt page:words", "pulse page:words"]);
    for (const f of later) f();
    await p.idle();
    expect(sent.slice(3)).toEqual(["clearPulse", "goHome"]);
  });
});
