// Plan 031 iteration 2, I2-P1 (docs/completion/031-T.md): the family-neutral "this page is done" gauge and Hazbot's
// wordless point at the Next page button (features/next-point.ts).
import { describe, expect, it } from "vitest";
import type { EvidenceEntry } from "@hazbot/contracts";
import { floodRunLifecycle } from "../sims/flooding-model/run-lifecycle";
import { HEAVY_LONG, LiveRecord, cited, curveSeries, idle, stance } from "../engine/external/flood-situations.testkit";
import { createNextPresenter, nextBlocked, nextOn, pageDone, pageVisit, NEXT_ANCHOR, NEXT_MINUTES_ALONE, NEXT_MINUTES_WITH_CLAIM, NEXT_QUIET_MS, NEXT_RUNS_ALONE, NEXT_RUNS_WITH_CLAIM } from "./next-point";
import { NEXT_PAGE_ANCHORS, withPageTargets } from "./page-anchors";
import { DEFAULTS_PROFILE } from "../defaults";

const MIN = 60_000;
function runs(r: LiveRecord, n: number): LiveRecord {
  for (let i = 0; i < n; i++) r.start({}).end(curveSeries(HEAVY_LONG, 337)).restart();
  return r;
}
const enteredAt = (r: LiveRecord): number => (r.record.entries().find((e) => e.kind === "rung") as EvidenceEntry).at;
const cite = (r: LiveRecord): void => void cited(r, "ST-F-001", "agree", [1]);

describe("the switch and the anchor", () => {
  // Plan 031, unit W (named edit; was "it is last in every family's defaults profile" with `.at(-1)`): unit W appends
  // tour, question, context (wildfire) and question, back (the Lab) after it, so next=1 is in every profile, not last.
  it("next=1 turns it on; it is in every family's defaults profile, so next=0 turns it off", () => {
    expect(nextOn("?next=1")).toBe(true);
    expect(nextOn("?next=0")).toBe(false);
    expect(nextOn("")).toBe(false);
    for (const key of ["flooding-model", "wildfire-model", "evolution-readiness", "lab"]) expect(DEFAULTS_PROFILE[key]!, key).toContainEqual(["next", "1"]);
  });
  it("page:next is in the page's vocabulary only with next=1", () => {
    const vocab = { anchors: {}, regions: [], graphSeries: [] } as never;
    expect(Object.keys(NEXT_PAGE_ANCHORS)).toEqual([NEXT_ANCHOR]);
    expect(withPageTargets(undefined, vocab, "", undefined, false, false, true).targets!.vocabulary.anchors).toHaveProperty(NEXT_ANCHOR);
    expect(withPageTargets(undefined, vocab, "", undefined, false, false, false).targets).toBeUndefined();
  });
});

describe("the gauge (pageDone over the visit)", () => {
  it("two runs and a claim citing a run, after three minutes; or three runs after six minutes", () => {
    expect([NEXT_RUNS_WITH_CLAIM, NEXT_MINUTES_WITH_CLAIM, NEXT_RUNS_ALONE, NEXT_MINUTES_ALONE]).toEqual([2, 3, 3, 6]);
    const r = runs(new LiveRecord("a1p7", "np-1"), 2);
    const t0 = enteredAt(r);
    let v = pageVisit(r.record.entries(), "a1p7", floodRunLifecycle);
    expect([v.runs, v.claimWithRun]).toEqual([2, false]);
    expect(pageDone(v, t0 + 10 * MIN)).toBe(false);
    // An answer citing no run is not a claim with a run.
    stance(r, "ST-F-002", "disagree");
    expect(pageVisit(r.record.entries(), "a1p7", floodRunLifecycle).claimWithRun).toBe(false);
    cite(r);
    v = pageVisit(r.record.entries(), "a1p7", floodRunLifecycle);
    expect(v.claimWithRun).toBe(true);
    expect(pageDone(v, t0 + 2.9 * MIN)).toBe(false);
    expect(pageDone(v, t0 + 3 * MIN)).toBe(true);
    const alone = runs(new LiveRecord("a1p7", "np-2"), 3);
    const va = pageVisit(alone.record.entries(), "a1p7", floodRunLifecycle);
    expect(pageDone(va, enteredAt(alone) + 5.9 * MIN)).toBe(false);
    expect(pageDone(va, enteredAt(alone) + 6 * MIN)).toBe(true);
  });
  it("counts this visit only: a page entered again starts afresh", () => {
    const r = runs(new LiveRecord("a1p7", "np-3"), 3);
    r.rung("a2p1").rung("a1p7");
    expect(pageVisit(r.record.entries(), "a1p7", floodRunLifecycle).runs).toBe(0);
    expect(pageVisit(r.record.entries(), "a2p1", floodRunLifecycle).rungSeq).toBeNull();
  });
});

describe("when the point may be made (nextBlocked)", () => {
  const ready = { next: "a2p1", enabled: true, busy: false };
  it("never on the last page, a disabled control, a busy page, the family on stage, Hazbot just moved, or twice in a visit", () => {
    const r = runs(new LiveRecord("a1p7", "np-4"), 3);
    const at = enteredAt(r) + 7 * MIN;
    const v = () => pageVisit(r.record.entries(), "a1p7", floodRunLifecycle);
    expect(nextBlocked(r.record.entries(), v(), at, ready)).toBeNull();
    expect(nextBlocked(r.record.entries(), v(), at, { ...ready, next: null })).toBe("the last page");
    expect(nextBlocked(r.record.entries(), v(), at, { ...ready, enabled: false })).toMatch(/not enabled/);
    expect(nextBlocked(r.record.entries(), v(), at, { ...ready, busy: true })).toMatch(/busy/);
    expect(nextBlocked(r.record.entries(), v(), enteredAt(r) + MIN, ready)).toBe("the gauge is not met");
    idle(r, 7 * MIN);
    const signs = r.record.append({ kind: "action-dispatched", source: "rules", action: { type: "showSigns", signs: [] } } as never);
    expect(nextBlocked(r.record.entries(), v(), signs.at + NEXT_QUIET_MS, ready)).toBe("the family is on the stage");
    const leave = r.record.append({ kind: "action-dispatched", source: "rules", action: { type: "familyLeave", siblings: [] } } as never);
    expect(nextBlocked(r.record.entries(), v(), leave.at + 1000, ready)).toMatch(/moved less than/);
    expect(nextBlocked(r.record.entries(), v(), leave.at + NEXT_QUIET_MS, ready)).toBeNull();
    r.record.append({ kind: "action-dispatched", source: "rules", action: { type: "pulse", anchor: NEXT_ANCHOR } } as never);
    expect(nextBlocked(r.record.entries(), v(), leave.at + 10 * MIN, ready)).toBe("already pointed in this visit");
  });
});

describe("the presenter: wordless, once a visit", () => {
  it("looks, points and rings page:next once; after the hold, clears and goes home; never again in the visit", async () => {
    const r = runs(new LiveRecord("a1p7", "np-5"), 3);
    let now = enteredAt(r) + 7 * MIN;
    const sent: string[] = [];
    const held: (() => void)[] = [];
    const p = createNextPresenter({
      record: r.record,
      page: "a1p7",
      lifecycle: floodRunLifecycle,
      control: () => ({ next: "a2p1", enabled: true }),
      busy: () => false,
      dispatch: (q) => {
        const a = q.action as { type: string; anchor?: string; target?: { id: string } };
        sent.push(`${a.type}${a.anchor ? ` ${a.anchor}` : a.target ? ` ${a.target.id}` : ""}`);
        r.record.append({ kind: "action-dispatched", source: q.source, action: q.action } as never);
        return { completed: Promise.resolve({ ok: true }) };
      },
      now: () => now,
      timers: { set: (fn) => held.push(fn), every: () => () => {} },
    });
    expect(p.check()).toBe(true);
    for (let i = 0; i < 50; i++) await Promise.resolve();
    expect(sent).toEqual(["lookAt page:next", "pointAt page:next", "pulse page:next"]);
    held.shift()!();
    for (let i = 0; i < 50; i++) await Promise.resolve();
    expect(sent.slice(3)).toEqual(["clearPulse", "goHome"]);
    now += 30 * MIN;
    expect(p.check()).toBe(false);
    expect(p.status().pointed).toBe(true);
    p.dispose();
  });
});
