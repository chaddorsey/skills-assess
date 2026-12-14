// @vitest-environment jsdom
// Plan 018, unit FT2 (docs/completion/018-FT2.md): the flood triad rule on the page, behind `triads=1` with `family=`.
// SYNTHETIC records only (memory store; unit F2's LiveRecord for the situations), the real flood card
// (mountFloodStatement), the real triad poser (statement-family.ts), the real flood external and S1's scaffold, and a
// gate that records what it is given (as the page's dispatcher records it).
//  - the external: a rule's pick of pose:triad writes one support (presenter sibling, the decisionKey), shows the
//    triad's signs; a pick opens that statement's card with a posing naming the support; the answer takes it up;
//    with no pick the signs come down at the next Start and the support is superseded;
//  - the store: a proposal sign (PROP-F-O3 of TR-F-04) is posable and its card offers the opinion answer;
//  - the switch: without triads=1 pose:triad is refused (no triad poser) and the page is as before;
//  - the situations on the page: R-triad replaces ST-F-032's R-card at P3 (mountFloodChooser, triads=1).
import { FLOOD_PROPOSAL_STATEMENTS, FLOOD_STATEMENTS, type ActionRequest, type StreamEvent } from "@hazbot/contracts";
import { beforeEach, describe, expect, it } from "vitest";
import { createRecord, type EvidenceRecord } from "../evidence/record";
import { recordSignPick } from "../evidence/sign-pick";
import { statementLinkProblem, statementProblem } from "../evidence/statement";
import { createMemoryStore } from "../evidence/store";
import { createFloodExternal, floodPosingIntent } from "../engine/external/flood";
import { HEAVY_LONG, LiveRecord, curveSeries, idle, prefixOf } from "../engine/external/flood-situations.testkit";
import { floodAdapter } from "../sims/flooding-model/adapter";
import { floodRunLifecycle } from "../sims/flooding-model/run-lifecycle";
import { createSurface } from "../surface";
import type { Actions } from "./actions";
import { floodSituationsKnownSwitches, mountFloodChooser } from "./engine";
import { mountFloodStatement } from "./flood-statement";
import type { StatementFamily } from "./statement";

const PAGE = "a2p1";
const words = (id: string) => [...FLOOD_STATEMENTS, ...FLOOD_PROPOSAL_STATEMENTS].find((s) => s.id === id)!.words;
const ON = "?sim=flooding-model&page=a2p1&claims=1&statements=1&facts=1&tiers=1&situations=1&opening=beside&family=1";
const TRIADS = `${ON}&triads=1`;

const ev = (name: string, data: unknown = null): StreamEvent => ({ name, data, at: 0 });
const started = ev("SimulationStarted", { rainIntensity: "heavy", stormDuration: 3, startingWaterLevel: "medium", simulationLength: 14, presetName: "past", activeTimePeriod: "past", levees: [] });

let t = 1_000;
const newRecord = (page = PAGE): EvidenceRecord => {
  const r = createRecord({ store: createMemoryStore([], "flooding-model"), now: () => ++t, sessionId: "ft2-test", runLifecycle: floodRunLifecycle });
  r.setRung(page);
  return r;
};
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
const familyOf = (record: EvidenceRecord) => {
  const g = gate(record);
  return { g, family: { siblings: ["chick", "crocodile", "rabbit"], dispatch: g.dispatch } as StatementFamily };
};
const flush = async () => {
  for (let i = 0; i < 10; i++) await Promise.resolve();
};
let app: HTMLElement;
beforeEach(() => {
  document.body.replaceChildren();
  app = document.createElement("div");
  document.body.append(app);
});
const ctxFor = () => ({ sim: floodAdapter as never, surface: createSurface(app), debug: {} as Record<string, unknown> as never });

function external(r: EvidenceRecord, search: string) {
  const ctx = ctxFor();
  const fam = familyOf(r);
  const card = mountFloodStatement(ctx, r, PAGE, search, fam.family)!;
  const ext = createFloodExternal({
    record: r,
    dispatch: (q) => fam.g.dispatch(q),
    page: PAGE,
    vocabulary: floodAdapter.vocabulary,
    switches: { ...floodSituationsKnownSwitches(search), family: true },
    poser: {
      whyNot: (id, rules) => card.whyNot(id, rules),
      pose: (id, s, rules) => card.pose(id, s, rules),
      ...(card.triads ? { triadWhyNot: (x: string) => card.triads!.whyNot(x)?.reason ?? null, poseTriad: async (x: string, s: number) => (await card.triads!.pose(x, { supportSeq: s })).ok } : {}),
    },
    rules: { pausedPastPeak: true },
  });
  return { ext, fam, card, ctx };
}
const intentFor = (id: string) => ({ name: floodPosingIntent(id), target: id, rung: 6 });
const pickTriad = (ext: ReturnType<typeof external>["ext"], triad: string, claim: string, key: string) =>
  ext.carryRule({ pick: { claim, move: "pose:triad" }, intent: intentFor(claim) }, { decisionKey: key, check: "moment", moment: { claim }, triad } as never);
const kinds = (r: EvidenceRecord, from = 0) => r.entries().filter((e) => e.seq > from).map((e) => (e.kind === "action-dispatched" ? `dispatched ${(e as any).action.type}` : e.kind));

describe("the external carries a rule's pose:triad (engine/external/flood.ts with poseTriad)", () => {
  it("one support (presenter sibling, the rule's decisionKey), then the three signs; the pick opens that statement's card, its posing names the support; the answer (wonder) takes it up", async () => {
    const r = newRecord();
    const { ext, fam, ctx } = external(r, TRIADS);
    const from = r.entries().at(-1)?.seq ?? 0;
    const res = pickTriad(ext, "TR-F-03", "ST-F-008", "R-triad:14:TR-F-03");
    expect(res).toMatchObject({ ok: true, form: "triad", triad: "TR-F-03", statementId: "ST-F-008" });
    await flush();
    const support = r.entries().find((e) => e.kind === "support")!;
    expect({ ...support, seq: 0, at: 0 }).toEqual({ seq: 0, at: 0, rung: PAGE, kind: "support", intent: "compare", target: "ST-F-008", ladderRung: 6, source: "rules", presenter: "sibling", decisionKey: "R-triad:14:TR-F-03" });
    expect(fam.g.requests.map((q) => q.action.type)).toEqual(["familyEnter", "showSigns"]);
    expect((fam.g.requests[1]!.action as any).signs.map((s: any) => s.idea)).toEqual(["ST-F-008", "ST-F-005", "ST-F-006"]);
    expect(ctx.surface.thinking.querySelector('[data-testid="statement-card"]')).toBeNull();
    const shownSeq = r.entries().filter((e) => e.kind === "action-dispatched").at(-1)!.seq;
    recordSignPick(r, { sibling: "rabbit", slot: 2, idea: "ST-F-006", text: words("ST-F-006"), shownSeq });
    const posing = r.entries().find((e) => e.kind === "statement")!;
    expect(posing).toMatchObject({ statementId: "ST-F-006", presenter: "sibling", sibling: "rabbit", supportSeq: support.seq, shownSeq, response: null });
    expect(statementProblem(posing)).toBeNull();
    expect(statementLinkProblem(posing, r.entries().filter((e) => e.seq < posing.seq))).toBeNull();
    // One support for the showing: the pick writes none of its own.
    expect(r.entries().filter((e) => e.kind === "support")).toHaveLength(1);
    // Plan 031 unit N (N8; named edit): the pick sends every sibling of the showing away at once (ONE familyLeave of all three); was: lowerSigns of the other two.
    expect(fam.g.requests.at(-1)!.action).toEqual({ type: "familyLeave", siblings: ["chick", "crocodile", "rabbit"] });
    const card = ctx.surface.thinking.querySelector<HTMLElement>('[data-testid="statement-card"]')!;
    expect(card.querySelector('[data-testid="statement-card-text"]')!.textContent).toBe(words("ST-F-006"));
    card.querySelector<HTMLButtonElement>('[data-testid="statement-wonder"]')!.click();
    for (const k of ["if", "then", "will", "because"]) card.querySelector<HTMLInputElement>(`[data-testid="statement-frame-${k}"]`)!.value = "an invented blank";
    card.querySelector<HTMLButtonElement>('[data-testid="statement-save-prediction"]')!.click();
    expect(r.entries().filter((e) => e.kind === "uptake")).toMatchObject([{ supportSeq: support.seq, outcome: "taken" }]);
    expect(kinds(r, from).slice(0, 6)).toEqual(["support", "dispatched familyEnter", "dispatched showSigns", "sign-pick", "statement", "dispatched familyLeave"]); // plan 031 N8: was "dispatched lowerSigns"
  });

  it("with no pick the signs come down at the next Start and the support is superseded; nothing is posed", async () => {
    const r = newRecord();
    const { ext, fam } = external(r, TRIADS);
    pickTriad(ext, "TR-F-03", "ST-F-008", "R-triad:9:TR-F-03");
    await flush();
    const support = r.entries().find((e) => e.kind === "support")!;
    r.appendStreamEvent(started);
    await flush();
    expect(fam.g.requests.at(-1)!.action).toEqual({ type: "lowerSigns", siblings: ["chick", "crocodile", "rabbit"] });
    expect(r.entries().filter((e) => e.kind === "uptake")).toMatchObject([{ supportSeq: support.seq, outcome: "superseded" }]);
    expect(r.entries().some((e) => e.kind === "statement")).toBe(false);
  });

  it("refusals: a run in progress, a triad whose target is not the claim, a triad of another page (one action-rejected each, no support)", () => {
    const r = newRecord();
    const { ext } = external(r, TRIADS);
    expect(pickTriad(ext, "TR-F-05", "ST-F-008", "R-triad:1:TR-F-05")).toMatchObject({ ok: false, code: "invalid-intent" });
    r.appendStreamEvent(started);
    expect(pickTriad(ext, "TR-F-03", "ST-F-008", "R-triad:2:TR-F-03")).toMatchObject({ ok: false, code: "statement-refused", reason: "statement-refused: TR-F-03: a run is in progress" });
    expect(r.entries().filter((e) => e.kind === "support")).toEqual([]);
    expect(r.entries().filter((e) => e.kind === "action-rejected")).toHaveLength(2);
  });

  it("the switch: with a family but without triads=1 the page has no triad poser; pose:triad is refused statement-refused and nothing is dispatched", () => {
    const r = newRecord();
    const { ext, fam, card } = external(r, ON);
    expect(card.triads).toBeUndefined();
    expect(pickTriad(ext, "TR-F-03", "ST-F-008", "R-triad:3:TR-F-03")).toMatchObject({ ok: false, code: "statement-refused", reason: "statement-refused: the page has no triad poser (triads=1 with family= is off)" });
    expect(fam.g.requests).toEqual([]);
  });
});

describe("the store: the proposals are posable through a triad (FLOOD_TRIAD_STATEMENTS)", () => {
  it("TR-F-04 (ST-F-008 target, ST-F-005, PROP-F-O3): the proposal's sign carries its authored words; its pick opens its card, which offers the opinion answer; the answer is recorded", async () => {
    const r = newRecord();
    const { ext, fam, ctx } = external(r, TRIADS);
    expect(pickTriad(ext, "TR-F-04", "ST-F-008", "R-triad:5:TR-F-04")).toMatchObject({ ok: true, form: "triad" });
    await flush();
    const signs = (fam.g.requests.find((q) => q.action.type === "showSigns")!.action as any).signs;
    expect(signs.map((s: any) => [s.idea, s.text])).toEqual([
      ["ST-F-008", words("ST-F-008")],
      ["ST-F-005", words("ST-F-005")],
      ["PROP-F-O3", "It's better to sit through one short, heavy storm than a long, light one."],
    ]);
    const shownSeq = r.entries().filter((e) => e.kind === "action-dispatched").at(-1)!.seq;
    recordSignPick(r, { sibling: "rabbit", slot: 2, idea: "PROP-F-O3", text: words("PROP-F-O3"), shownSeq });
    const posing = r.entries().find((e) => e.kind === "statement")!;
    expect(posing).toMatchObject({ statementId: "PROP-F-O3", words: words("PROP-F-O3"), presenter: "sibling" });
    const card = ctx.surface.thinking.querySelector<HTMLElement>('[data-testid="statement-card"]')!;
    expect(card.querySelector('[data-testid="statement-card-text"]')!.textContent).toBe(words("PROP-F-O3"));
    const opinion = card.querySelector<HTMLButtonElement>('[data-testid="statement-opinion"]');
    expect(opinion).not.toBeNull();
    opinion!.click();
    expect(r.entries().filter((e) => e.kind === "statement").at(-1)).toMatchObject({ statementId: "PROP-F-O3", response: "opinion", posedSeq: posing.seq });
  });

  it("a proposal is posed only through a triad (the card's own pose refuses PROP-F-O3); a table statement's card has no opinion answer (ST-F-008's row has none)", () => {
    const r = newRecord();
    const { ctx, card } = external(r, TRIADS);
    expect(card.pose("PROP-F-O3")).toBeNull();
    expect(card.pose("ST-F-008")).toMatchObject({ statementId: "ST-F-008" });
    const c = ctx.surface.thinking.querySelector<HTMLElement>('[data-testid="statement-card"]')!;
    expect(c.querySelector('[data-testid="statement-card-text"]')!.textContent).toBe(words("ST-F-008"));
    expect(c.querySelector('[data-testid="statement-opinion"]')).toBeNull();
  });
});

describe("the situations on the page (mountFloodChooser with situations=1, triads=1 and a family)", () => {
  const LONG = curveSeries(HEAVY_LONG, 337);
  it("at P3, the R-triad for ST-F-032 (TR-F-05) is decided in place of its R-card; without triads=1 it is the R-card", () => {
    const out: Record<string, string[]> = {};
    for (const search of [TRIADS, ON]) {
      document.body.replaceChildren((app = document.createElement("div")));
      const r = new LiveRecord(PAGE, "ft2-chooser");
      const ctx = ctxFor();
      const fam = familyOf(r.record);
      const card = mountFloodStatement(ctx, r.record, PAGE, search, fam.family);
      r.tab("graph");
      r.start({ rain: "heavy", storm: 3 }).cut("reload", 50);
      r.start({ rain: "light", storm: 1 }).cut("reload", 50);
      r.start({ rain: "light", storm: 1 }).pause(101, LONG);
      idle(r, 30_000).resume().cut("restart", 150, prefixOf(LONG, 140));
      idle(r, 30_000).tab("maps");
      // Mounted after the record exists: the source replays it (nothing carried out again).
      const chooser = mountFloodChooser(ctx, fam.g.actions, PAGE, search, card)!;
      out[search] = ((ctx.debug as Record<string, any>).floodChooser.decisions() as { row: string; claim: string; move: string }[]).filter((d) => d.claim === "ST-F-032").map((d) => `${d.row} ${d.move}`);
      chooser.dispose();
    }
    expect(out[TRIADS]).toEqual(["R-triad pose:triad"]);
    expect(out[ON]).toEqual(["R-card pose:flood-card"]);
  });
});
