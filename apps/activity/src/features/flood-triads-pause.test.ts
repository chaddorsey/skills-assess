// @vitest-environment jsdom
// Plan 018, unit SC1 (the plan's amendment "(triad timing; unit SC1: triad timing, G1-6, G1-13)"; the owner, verbatim:
// "yes, make both changes"; docs/completion/018-SC1.md): a triad at a pause past the peak, on the page. SYNTHETIC
// records (unit F2's LiveRecord), the real flood card and triad poser (mountFloodStatement with triads=1 and a family),
// the real flood external, and a gate that records what it is given.
//  - the poser: its open-run refusal is relaxed for a run paused past the peak only, and only when asked
//    (`whyNot(id, { pausedPastPeak: true })`, as the situations' R-triad asks);
//  - the external: with the situations' D8 (`rules.pausedPastPeak`), a rule's pose:triad at a pause past the peak puts
//    the signs up; a student act during that pause leaves them up; the pick opens the card; a resume brings them down
//    and supersedes the support;
//  - the page (mountFloodChooser, situations=1, triads=1): the R-triad is delivered 20 s after the pause, ahead of
//    the R-cards due at the same time.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FLOOD_STATEMENTS, type ActionRequest } from "@hazbot/contracts";
import type { EvidenceRecord } from "../evidence/record";
import { recordSignPick } from "../evidence/sign-pick";
import { createFloodExternal, floodPosingIntent, type FloodRulePoseRules } from "../engine/external/flood";
import { HEAVY_LONG, LiveRecord, curveSeries, idle } from "../engine/external/flood-situations.testkit";
import { floodAdapter } from "../sims/flooding-model/adapter";
import { createSurface } from "../surface";
import type { Actions } from "./actions";
import { floodSituationsKnownSwitches, mountFloodChooser } from "./engine";
import { mountFloodStatement } from "./flood-statement";
import type { StatementFamily } from "./statement";

const LONG = curveSeries(HEAVY_LONG, 337);
const PAGE = "a2p1";
const ON = "?sim=flooding-model&page=a2p1&claims=1&statements=1&facts=1&tiers=1&situations=1&opening=beside&family=1";
const TRIADS = `${ON}&triads=1`;
const words = (id: string) => FLOOD_STATEMENTS.find((s) => s.id === id)!.words;

let app: HTMLElement;
beforeEach(() => {
  document.body.replaceChildren();
  app = document.createElement("div");
  document.body.append(app);
});
const ctxFor = () => ({ sim: floodAdapter as never, surface: createSurface(app), debug: {} as Record<string, unknown> as never });
function gate(record: EvidenceRecord) {
  const requests: ActionRequest[] = [];
  const dispatch = (request: ActionRequest) => {
    requests.push(request);
    const e = record.append({ kind: "action-dispatched", source: request.source, action: request.action } as never);
    const out = Promise.resolve({ ok: true as const, seq: e.seq });
    return { accepted: out, completed: out };
  };
  return { requests, dispatch, actions: { record, dispatcher: { dispatch } } as unknown as Pick<Actions, "record" | "dispatcher"> };
}
const flush = async () => {
  for (let i = 0; i < 10; i++) await Promise.resolve();
};
const of = (r: LiveRecord, kind: string) => r.entries().filter((e) => e.kind === kind) as any[];

// The page's card and triad poser on `r`, and the flood external with (or without) the situations' D8.
function page(r: LiveRecord, rules: FloodRulePoseRules | undefined) {
  const ctx = ctxFor();
  const g = gate(r.record);
  const family = { siblings: ["chick", "crocodile", "rabbit"], dispatch: g.dispatch } as StatementFamily;
  const card = mountFloodStatement(ctx, r.record, PAGE, TRIADS, family)!;
  const ext = createFloodExternal({
    record: r.record,
    dispatch: (q) => g.dispatch(q),
    page: PAGE,
    vocabulary: floodAdapter.vocabulary,
    switches: { ...floodSituationsKnownSwitches(TRIADS), family: true },
    poser: {
      whyNot: (id, x) => card.whyNot(id, x),
      pose: (id, s, x) => card.pose(id, s, x),
      // As features/engine.ts mountFloodSituations hands them.
      triadWhyNot: (t: string, x?: FloodRulePoseRules) => card.triads!.whyNot(t, x?.pausedPastPeak === true ? { pausedPastPeak: true } : undefined)?.reason ?? null,
      poseTriad: async (t: string, s: number, x?: FloodRulePoseRules) => (await card.triads!.pose(t, { supportSeq: s, ...(x?.pausedPastPeak === true ? { pausedPastPeak: true } : {}) })).ok,
    },
    ...(rules ? { rules } : {}),
  });
  return { ctx, g, card, ext };
}
const pickTriad = (ext: ReturnType<typeof page>["ext"], triad: string, claim: string, key: string) =>
  ext.carryRule({ pick: { claim, move: "pose:triad" }, intent: { name: floodPosingIntent(claim), target: claim, rung: 6 } }, { decisionKey: key, check: "reach", moment: null, triad } as never);

const pausedAt = (hour: number) => {
  const r = new LiveRecord(PAGE, `sc1-pause-${hour}`);
  r.tab("graph");
  r.start({ storm: 3 }).pause(hour, LONG);
  return r;
};

describe("SC1: the triad poser at a pause past the peak", () => {
  it("paused past the peak (hour 101): refused run-open without the allowance, allowed with it", () => {
    const r = pausedAt(101);
    const { card } = page(r, undefined);
    expect(card.triads!.whyNot("TR-F-03")).toEqual({ code: "statement-refused", reason: "TR-F-03: a run is in progress" });
    expect(card.triads!.whyNot("TR-F-03", { pausedPastPeak: true })).toBeNull();
  });

  it("paused before the peak (hour 20), or running: refused even with the allowance", () => {
    const early = pausedAt(20);
    expect(page(early, undefined).card.triads!.whyNot("TR-F-03", { pausedPastPeak: true })).toMatchObject({ code: "statement-refused", reason: "TR-F-03: a run is in progress" });
    const running = pausedAt(101);
    running.resume();
    expect(page(running, undefined).card.triads!.whyNot("TR-F-03", { pausedPastPeak: true })).toMatchObject({ code: "statement-refused", reason: "TR-F-03: a run is in progress" });
  });
});

describe("SC1: the external carries a rule's triad at a pause past the peak (rules.pausedPastPeak)", () => {
  it("the signs go up; a student act during the pause leaves them up; the pick opens the card naming the support", async () => {
    const r = pausedAt(101);
    const { ext, g, ctx } = page(r, { pausedPastPeak: true });
    expect(pickTriad(ext, "TR-F-03", "ST-F-008", "R-triad:7:TR-F-03")).toMatchObject({ ok: true, form: "triad", triad: "TR-F-03" });
    await flush();
    const support = of(r, "support")[0];
    expect(g.requests.map((q) => q.action.type)).toEqual(["familyEnter", "showSigns"]);
    idle(r, 3_000).tab("maps");
    await flush();
    expect(g.requests.map((q) => q.action.type)).toEqual(["familyEnter", "showSigns"]);
    expect(of(r, "uptake")).toEqual([]);
    const shownSeq = r.entries().filter((e) => e.kind === "action-dispatched").at(-1)!.seq;
    recordSignPick(r.record, { sibling: "chick", slot: 0, idea: "ST-F-008", text: words("ST-F-008"), shownSeq });
    expect(of(r, "statement")).toMatchObject([{ statementId: "ST-F-008", presenter: "sibling", supportSeq: support.seq, shownSeq, response: null }]);
    expect(ctx.surface.thinking.querySelector('[data-testid="statement-card"]')).not.toBeNull();
  });

  it("with no pick, a resume (the next Start) brings the signs down and supersedes the support", async () => {
    const r = pausedAt(101);
    const { ext, g } = page(r, { pausedPastPeak: true });
    pickTriad(ext, "TR-F-03", "ST-F-008", "R-triad:7:TR-F-03");
    await flush();
    const support = of(r, "support")[0];
    r.resume();
    await flush();
    expect(g.requests.at(-1)!.action).toEqual({ type: "lowerSigns", siblings: ["chick", "crocodile", "rabbit"] });
    expect(of(r, "uptake")).toMatchObject([{ supportSeq: support.seq, outcome: "superseded" }]);
  });

  it("without the situations' D8 (no rules) the same pick is refused: a run is in progress", () => {
    const r = pausedAt(101);
    const { ext, g } = page(r, undefined);
    expect(pickTriad(ext, "TR-F-03", "ST-F-008", "R-triad:7:TR-F-03")).toMatchObject({ ok: false, code: "statement-refused", reason: "statement-refused: TR-F-03: a run is in progress" });
    expect(g.requests).toEqual([]);
  });
});

describe("SC1 on the page (mountFloodChooser with situations=1, triads=1 and a family; timers faked)", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());
  it("P3 then a run paused past the peak: 20 s after the pause the R-triad (TR-F-05) is delivered, its signs go up, and the R-cards due with it are suppressed", async () => {
    const r = new LiveRecord(PAGE, "sc1-page");
    const to = (at: number) => (Date.now() < at ? vi.advanceTimersByTime(at - Date.now()) : undefined);
    const last = () => r.entries().at(-1)!.at;
    vi.setSystemTime(last());
    const ctx = ctxFor();
    const g = gate(r.record);
    const family = { siblings: ["chick", "crocodile", "rabbit"], dispatch: g.dispatch } as StatementFamily;
    const card = mountFloodStatement(ctx, r.record, PAGE, TRIADS, family);
    const chooser = mountFloodChooser(ctx, g.actions, PAGE, TRIADS, card)!;
    const step = (f: () => void) => {
      f();
      to(last());
    };
    step(() => r.tab("graph"));
    step(() => r.start({ rain: "heavy", storm: 3 }).cut("reload", 50));
    step(() => r.start({ rain: "light", storm: 1 }).cut("reload", 50));
    step(() => r.start({ rain: "light", storm: 1 }));
    step(() => r.pause(101, LONG));
    const stop = r.entries().filter((e) => e.kind === "student-event" && e.name === "SimulationStopped").at(-1)!;
    to(stop.at + 20_000);
    await flush();
    const decisions = ((ctx.debug as Record<string, any>).floodChooser.decisions() as { decisionKey: string; claim: string; outcome: string; why?: string | null }[])
      .filter((d) => d.decisionKey.startsWith("R-triad") || d.decisionKey.startsWith("R-card"))
      .map((d) => `${d.decisionKey} ${d.claim} ${d.outcome}${d.why ? `: ${d.why}` : ""}`);
    expect(decisions[0]).toMatch(/^R-triad:\d+:TR-F-05 ST-F-032 delivered$/);
    expect(decisions.slice(1).every((d) => d.endsWith("suppressed: budget: one card already this run"))).toBe(true); // Plan 020, unit PA1 (per run): was "... already this visit"
    expect(of(r, "support").map((s) => [s.target, s.presenter, s.decisionKey.replace(/\d+/, "N")])).toEqual([["ST-F-032", "sibling", "R-triad:N:TR-F-05"]]);
    expect(g.requests.map((q) => q.action.type)).toEqual(["familyEnter", "showSigns"]);
    chooser.dispose();
  });
});
