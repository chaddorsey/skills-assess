// @vitest-environment jsdom
// Plan 030 BR2 (docs/completion/030-BR2.md, BR-adapt-reach): why the browser saw no statement card on a2p6 after four
// Heavy/Long runs, and which runs DO bring one (and then the adapt point). The real flood card and situations chooser,
// with flood's whole defaults profile and intro=1, on a SYNTHETIC a2p6 record.
//  - a2p6's own statements (FLOOD_STATEMENTS whose `pages` hold a2p6: ST-F-007, 010, 011, 012, 013, 034) are the water-
//    table comparisons: their seen-enough holds the storm and VARIES the starting water level (reveal-flood.json). Runs
//    that never change the water level make no moment for them. The moments they do make (ST-F-001, ST-F-042) are of
//    statements not on a2p6, so the card refuses them: "pick-not-available: pose:flood-card for ST-F-001 cannot be used
//    now: statement-not-on-page". This is the ordinary rule, the same with intro off; nothing of this branch's.
//  - Heavy/Long runs alternating Low and High water: run 2 brings the card (ST-F-010); answered after runs 2, 3, 4, the
//    answer after run 4 raises R-adapt (an earlier answer and a later moment for it: evidence/arc-stages.ts).
import { describe, expect, it, vi } from "vitest";
import type { ActionRequest } from "@hazbot/contracts";
import { HEAVY_LONG, LiveRecord, curveSeries } from "../engine/external/flood-situations.testkit";
import { floodAdapter } from "../sims/flooding-model/adapter";
import { createSurface } from "../surface";
import { mergeDefaults } from "../defaults";
import { mountFloodChooser } from "./engine";
import { mountFloodStatement } from "./flood-statement";

const LONG = curveSeries(HEAVY_LONG, 337);

async function walk(waters: readonly string[], intro: boolean) {
  document.body.innerHTML = "<div id=app></div>";
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
  const search = mergeDefaults(`?sim=flooding-model&page=a2p6${intro ? "&intro=1" : ""}`, "flooding-model", { on: true, source: "build" }).search;
  const r = new LiveRecord("a2p6", "br2-a2p6");
  const clock = r as unknown as { t: number };
  vi.setSystemTime(clock.t);
  const ctx = { sim: floodAdapter as never, surface: createSurface(document.getElementById("app")!), debug: {} as Record<string, any> as never };
  const dispatch = (q: ActionRequest) => {
    const e = r.record.append({ kind: "action-dispatched", source: q.source, action: q.action } as never);
    const o = Promise.resolve({ ok: true as const, seq: e.seq });
    return { accepted: o, completed: o };
  };
  const card = mountFloodStatement(ctx, r.record, "a2p6", search, { siblings: ["chick", "crocodile", "rabbit"], dispatch } as never);
  const chooser = mountFloodChooser(ctx, { record: r.record, dispatcher: { dispatch } } as never, "a2p6", search, card)!;
  const d = ctx.debug as Record<string, any>;
  const wait = async (s: number) => {
    for (let k = 0; k < s; k++) {
      vi.advanceTimersByTime(1000);
      for (let i = 0; i < 20; i++) await Promise.resolve();
    }
    clock.t = Date.now();
  };
  const answer = (): string | null => {
    const c = document.querySelector<HTMLElement>('[data-testid="statement-card"]');
    const ag = c?.querySelector<HTMLButtonElement>('[data-testid="statement-agree"]');
    if (!c || !ag || ag.disabled) return null;
    ag.click();
    const sel = c.querySelector<HTMLSelectElement>('[data-testid="statement-run"]')!;
    sel.value = [...sel.options].map((o) => o.value).filter((x) => x !== "").at(-1)!;
    sel.dispatchEvent(new Event("change"));
    c.querySelector<HTMLButtonElement>('[data-testid="statement-use-run"]')!.click();
    return r.entries().filter((e) => e.kind === "statement" && e.response !== null).at(-1)!.statementId as string;
  };
  const answered: (string | null)[] = [];
  for (let k = 0; k < waters.length; k++) {
    vi.setSystemTime(clock.t);
    if (k > 0) r.restart();
    r.start({ rain: "heavy", storm: 3, water: waters[k] });
    r.end(LONG);
    await wait(40);
    answered.push(answer());
    await wait(5);
  }
  const decisions = (d.floodChooser.decisions() as { decisionKey: string; outcome: string }[]).map((x) => `${x.decisionKey.replace(/:\d+/, "")} ${x.outcome}`);
  const rejected = r.entries().filter((e) => e.kind === "action-rejected").map((e) => (e as unknown as { reason: string }).reason);
  chooser.dispose();
  vi.useRealTimers();
  return { decisions, rejected, answered };
}

describe("plan 030 BR2: what brings a card, and the adapt point, on a2p6", () => {
  for (const intro of [false, true]) {
    it(`four Heavy/Long runs at the same (medium) water level: no card, only refusals "statement-not-on-page" (intro ${intro ? "on" : "off"})`, async () => {
      const w = await walk(["medium", "medium", "medium", "medium"], intro);
      expect(w.decisions.filter((x) => x.startsWith("R-card") && x.endsWith("delivered"))).toEqual([]);
      expect(w.rejected.length).toBeGreaterThan(0);
      expect(w.rejected.every((x) => /statement-not-on-page$/.test(x))).toBe(true);
      expect(w.answered.every((x) => x === null)).toBe(true);
    });
  }

  // Plan 031 unit M (M2, named edit; the owner's "Retire the nudge"): was '... the adapt point is raised after run 4's
  // answer'. R-adapt is retired: the same walk raises none.
  it("Heavy/Long runs alternating Low and High water: run 2 brings ST-F-010's card; answered after runs 2-4; no adapt point (R-adapt retired) (intro=1)", async () => {
    const w = await walk(["low", "high", "low", "high"], true);
    expect(w.decisions).toContain("R-card delivered");
    expect(w.answered).toEqual([null, "ST-F-010", "ST-F-010", "ST-F-010"]);
    expect(w.decisions.some((x) => x.startsWith("R-adapt"))).toBe(false);
  });
});
