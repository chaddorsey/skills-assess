// @vitest-environment jsdom
// Plan 018, unit FS1 (docs/completion/018-FS1.md; plan 018 "Amendment 2026-12-06", FS1): sibling signs on flood,
// behind `signs=1` with `family=`. SYNTHETIC records only (memory store; unit F2's LiveRecord for the situations),
// the real flood card (mountFloodStatement), the real family poser (statement-family.ts), the real flood external
// and S1's scaffold, and a gate that records what it is given (as the page's dispatcher records it).
//  - the poser with flood's table: the sign's words (approved sign wording, else the table's), flood's run lifecycle;
//  - the switch: signs=1 without a family, or a family without signs=1, gives the page exactly as before;
//  - the page: a debug posing is held by a sibling; the pick opens the card; the answer is tied to that posing;
//  - the move label: with a sibling poser the R-card where D7 prefers signs is pose:sibling-sign, checked against the
//    flood row (contracts FLOOD_SIGN_MOVE), and every card posing of the external is held by a sibling (support
//    presenter `sibling`); without one, pose:sibling-sign is on no flood menu.
// Plan 020, unit PA2 (docs/completion/020-PA2.md): `signs=1` is retired (an inert no-op). The cases that mounted the
// sibling sign from a page's URL are skipped (named edits below); the poser's own cases (createFamilyPoser given flood's
// table) and the cases without a sibling poser still run; "the switch" now pins the retirement.
import {
  FLOOD_SIGN_MOVE,
  FLOOD_SIGN_WORDINGS,
  FLOOD_STATEMENTS,
  MOVES,
  type ActionRequest,
  type StreamEvent,
} from "@hazbot/contracts";
import { beforeEach, describe, expect, it } from "vitest";
import { createRecord, type EvidenceRecord } from "../evidence/record";
import { recordSignPick } from "../evidence/sign-pick";
import { statementLinkProblem, statementProblem } from "../evidence/statement";
import { createMemoryStore } from "../evidence/store";
import { createFloodExternal, floodPosingIntent, withFloodSignMove, FLOOD_RULE_CARD_MOVES } from "../engine/external/flood";
import { createFloodSituationsSource } from "../engine/external/flood-situations-source";
import { HEAVY_LONG, LiveRecord, curveSeries, idle, prefixOf } from "../engine/external/flood-situations.testkit";
import { floodAdapter } from "../sims/flooding-model/adapter";
import { floodRunLifecycle } from "../sims/flooding-model/run-lifecycle";
import { createSurface } from "../surface";
import type { Actions } from "./actions";
import { floodSituationsKnownSwitches, mountFloodChooser } from "./engine";
import { FLOOD_SIGNS_PARAM, FLOOD_SIGNS_RETIRED, floodRunOpen, floodSignsOn, mountFloodStatement } from "./flood-statement";
import type { StatementFamily } from "./statement";
import { createFamilyPoser, signWordsFor } from "./statement-family";

const PAGE = "a2p1";
const row = (id: string) => FLOOD_STATEMENTS.find((s) => s.id === id)!;
// ST-F-007 (a2p1, a procedure statement) has an approved sign wording (SW-F-007); ST-F-005 (a2p1) has none.
const WITH_SW = "ST-F-007";
const NO_SW = "ST-F-005";

const ev = (name: string, data: unknown = null): StreamEvent => ({ name, data, at: 0 });
const started = ev("SimulationStarted", { rainIntensity: "heavy", stormDuration: 3, startingWaterLevel: "medium", simulationLength: 14, presetName: "past", activeTimePeriod: "past", levees: [] });
const ended = ev("SimulationEnded", { reason: "ByItself", outcome: { timeInDays: 14, floodAreaAcres: 0, baselineGaugeReadings: [], finalGaugeReadings: [] } });

let t = 1_000;
const newRecord = (page = PAGE): EvidenceRecord => {
  const r = createRecord({ store: createMemoryStore([], "flooding-model"), now: () => ++t, sessionId: "fs1-test", runLifecycle: floodRunLifecycle });
  r.setRung(page);
  return r;
};

// A gate that accepts everything and records it as the dispatcher does.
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
const familyOf = (record: EvidenceRecord, siblings: StatementFamily["siblings"] = ["chick", "crocodile", "rabbit"]) => {
  const g = gate(record);
  return { g, family: { siblings, dispatch: g.dispatch } as StatementFamily };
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
const ctxFor = (key = "flooding-model") => ({ sim: (key === "flooding-model" ? floodAdapter : { key }) as never, surface: createSurface(app), debug: {} as Record<string, unknown> as never });

describe("the switch", () => {
  // Plan 020, unit PA2 (named edit; was "is on only for signs=1", with floodSignsOn("?sim=flooding-model&signs=1") true).
  it("is retired: off for every URL, signs=1 included", () => {
    expect(FLOOD_SIGNS_PARAM).toBe("signs");
    expect(floodSignsOn("")).toBe(false);
    expect(floodSignsOn("?signs=0")).toBe(false);
    expect(floodSignsOn("?signs=true")).toBe(false);
    expect(floodSignsOn("?sim=flooding-model&signs=1")).toBe(false);
    expect(floodSignsOn("?sim=flooding-model&signs=1&family=1")).toBe(false);
  });
});

describe("the poser with flood's table (createFamilyPoser given FLOOD_STATEMENTS, FLOOD_SIGN_WORDINGS, floodRunOpen)", () => {
  it("the sign shows the approved flood sign wording where there is one, else the table's words; the posing records the words shown", async () => {
    const r = newRecord();
    const { g } = familyOf(r);
    const poser = createFamilyPoser({ record: r, dispatch: g.dispatch, siblings: ["chick", "rabbit"], table: FLOOD_STATEMENTS, signWordings: FLOOD_SIGN_WORDINGS, runOpen: floodRunOpen });
    expect(FLOOD_SIGN_WORDINGS[WITH_SW]).toBe("To see what the rain does, you should change only one setting at a time.");
    expect(Object.hasOwn(FLOOD_SIGN_WORDINGS, NO_SW)).toBe(false);
    const a = (await poser.pose(WITH_SW, null))!;
    const b = (await poser.pose(NO_SW, 4))!;
    expect(g.requests).toEqual([
      { source: "rules", action: { type: "familyEnter", siblings: ["chick"] } },
      { source: "rules", action: { type: "showSigns", presenter: "sibling", signs: [{ sibling: "chick", idea: WITH_SW, text: FLOOD_SIGN_WORDINGS[WITH_SW] }], layout: "stagger" } },
      { source: "rules", action: { type: "familyEnter", siblings: ["rabbit"] } },
      { source: "rules", action: { type: "showSigns", presenter: "sibling", signs: [{ sibling: "rabbit", idea: NO_SW, text: row(NO_SW).words }], layout: "stagger" } },
    ]);
    const posings = r.entries().filter((e) => e.kind === "statement");
    expect(posings.map((e) => ({ ...e, seq: 0, at: 0 }))).toEqual([
      { seq: 0, at: 0, rung: PAGE, kind: "statement", statementId: WITH_SW, presenter: "sibling", sibling: "chick", words: FLOOD_SIGN_WORDINGS[WITH_SW], response: null, supportSeq: null, shownSeq: a.shownSeq },
      { seq: 0, at: 0, rung: PAGE, kind: "statement", statementId: NO_SW, presenter: "sibling", sibling: "rabbit", words: row(NO_SW).words, response: null, supportSeq: 4, shownSeq: b.shownSeq },
    ]);
    // The record's own validator accepts each posing (the sign put up by that sibling, with the words shown).
    for (const p of posings) {
      expect(statementProblem(p)).toBeNull();
      expect(statementLinkProblem(p, r.entries().filter((e) => e.seq < p.seq))).toBeNull();
    }
    expect(signWordsFor(row(WITH_SW), FLOOD_SIGN_WORDINGS)).toBe(FLOOD_SIGN_WORDINGS[WITH_SW]);
  });

  it("an open flood run (flood's lifecycle) stops the posing after the sibling has entered; a statement not in the flood table poses nothing", async () => {
    const r = newRecord();
    const { g } = familyOf(r);
    const poser = createFamilyPoser({ record: r, dispatch: g.dispatch, siblings: ["chick"], table: FLOOD_STATEMENTS, signWordings: FLOOD_SIGN_WORDINGS, runOpen: floodRunOpen });
    expect(await poser.pose("ST-W-012", null)).toBeNull();
    expect(g.requests).toEqual([]);
    r.appendStreamEvent(started);
    expect(await poser.pose(NO_SW, null)).toBeNull();
    expect(g.requests.map((q) => q.action.type)).toEqual(["familyEnter"]);
    expect(r.entries().some((e) => e.kind === "statement")).toBe(false);
  });
});

describe("the switch off gives the old bytes", () => {
  const mountWith = (search: string, withFamily: boolean) => {
    document.body.replaceChildren((app = document.createElement("div")));
    const ctx = ctxFor();
    const r = newRecord();
    const fam = familyOf(r);
    const fs = mountFloodStatement(ctx, r, PAGE, search, withFamily ? fam.family : undefined)!;
    return { ctx, r, fs, fam };
  };
  // Plan 020, unit PA2 (named edit; added the third case, "signs=1 with a family", which before PA2 mounted the sign).
  for (const [search, withFamily, what] of [
    ["?sim=flooding-model&page=a2p1&statements=1&opening=beside", true, "a family without signs=1"],
    ["?sim=flooding-model&page=a2p1&statements=1&opening=beside&signs=1", false, "signs=1 without a family"],
    ["?sim=flooding-model&page=a2p1&statements=1&opening=beside&signs=1", true, "signs=1 with a family (retired, PA2)"],
  ] as const) {
    it(`${what}: the page, the debug handle and a posing are exactly as with neither`, () => {
      const base = mountWith("?sim=flooding-model&page=a2p1&statements=1&opening=beside", false);
      const baseHtml = app.outerHTML;
      const baseKeys = Object.keys((base.ctx.debug as Record<string, any>).statement);
      const basePosed = (base.ctx.debug as Record<string, any>).statement.pose(NO_SW);
      const baseAfter = app.outerHTML;
      const baseEntries = base.r.entries().map(({ seq: _s, at: _a, ...e }) => e);

      const m = mountWith(search, withFamily);
      expect(app.outerHTML).toBe(baseHtml);
      expect(Object.keys((m.ctx.debug as Record<string, any>).statement)).toEqual(baseKeys);
      expect(m.fs.bySibling).toBeUndefined();
      const posed = (m.ctx.debug as Record<string, any>).statement.pose(NO_SW);
      expect(posed).toEqual(basePosed);
      expect(app.outerHTML).toBe(baseAfter);
      expect(m.r.entries().map(({ seq: _s, at: _a, ...e }) => e)).toEqual(baseEntries);
      expect(m.fam.g.requests).toEqual([]);
      // signs=1 says why on the debug handle (nothing on the page). Plan 020, unit PA2 (named edit; was "signs=1 is
      // refused: it needs a family on the page (family=)" for signs=1 without a family): the retirement note.
      expect((m.ctx.debug as Record<string, unknown>).signsRefused).toBe(search.includes("signs=1") ? FLOOD_SIGNS_RETIRED : undefined);
    });
  }
});

// Plan 020, unit PA2 (named edit): signs=1 is RETIRED (the owner's fix 5; features/flood-statement.ts FLOOD_SIGNS_PARAM is an inert no-op), so a page can no longer mount this path from its URL; the case is skipped, its code kept for a later removal.
describe.skip("the page with signs=1 and a family", () => {
  it("a debug posing is held by a sibling on a sign; no card until the pick; the pick opens the card with the table's words; the answer is tied to the sibling's posing", async () => {
    const ctx = ctxFor();
    const r = newRecord();
    const { g, family } = familyOf(r);
    const fs = mountFloodStatement(ctx, r, PAGE, "?sim=flooding-model&page=a2p1&statements=1&opening=beside&signs=1&family=1", family)!;
    const debug = (ctx.debug as Record<string, any>).statement;
    expect(typeof fs.bySibling).toBe("function");
    expect(typeof debug.poseByFamily).toBe("function");
    // The page's rules first: a statement of another page is refused, nothing dispatched.
    expect(await debug.pose("ST-F-001")).toBeNull();
    expect(g.requests).toEqual([]);

    const posed = await debug.pose(WITH_SW);
    expect(posed).toMatchObject({ statementId: WITH_SW, sibling: "chick" });
    expect(g.requests.map((q) => [q.source, q.action.type])).toEqual([
      ["rules", "familyEnter"],
      ["rules", "showSigns"],
    ]);
    const posing = r.entries().find((e) => e.kind === "statement")!;
    expect(posing).toMatchObject({ presenter: "sibling", sibling: "chick", words: FLOOD_SIGN_WORDINGS[WITH_SW], supportSeq: null, shownSeq: posed.shownSeq });
    expect(ctx.surface.thinking.querySelector('[data-testid="statement-card"]')).toBeNull();

    recordSignPick(r, { sibling: "chick", slot: 0, idea: WITH_SW, text: FLOOD_SIGN_WORDINGS[WITH_SW]!, shownSeq: posed.shownSeq });
    const card = ctx.surface.thinking.querySelector<HTMLElement>('[data-testid="statement-card"]')!;
    expect(card).not.toBeNull();
    // The card shows the statement table's card wording (plan 012 G13c), whatever the sign showed.
    expect(card.querySelector('[data-testid="statement-card-text"]')!.textContent).toBe(row(WITH_SW).words);
    expect(debug.card()).toMatchObject({ statementId: WITH_SW, posedSeq: posed.posedSeq });

    card.querySelector<HTMLButtonElement>('[data-testid="statement-wonder"]')!.click();
    for (const k of ["if", "then", "will", "because"]) card.querySelector<HTMLInputElement>(`[data-testid="statement-frame-${k}"]`)!.value = "an invented blank";
    card.querySelector<HTMLButtonElement>('[data-testid="statement-save-prediction"]')!.click();
    const answer = r.entries().filter((e) => e.kind === "statement").at(-1)!;
    expect(answer).toMatchObject({ statementId: WITH_SW, posedSeq: posed.posedSeq, response: "wonder", assistance: "prompted-content", supportSeq: null });
    // The family took turns: the next posing goes to the next sibling.
    stream(r, started, ended);
    expect(await debug.pose(NO_SW)).toMatchObject({ statementId: NO_SW, sibling: "crocodile" });
    // Nothing is posed while a run is open (no D8 pause allowance on the sibling path).
    stream(r, ev("SimulationRestarted"), started);
    expect(await fs.bySibling!(NO_SW)).toBeNull();
    // Nothing operated the simulation: only the family's two kinds of action.
    expect([...new Set(g.requests.map((q) => q.action.type))]).toEqual(["familyEnter", "showSigns"]);
  });
});

const stream = (r: EvidenceRecord, ...events: StreamEvent[]): void => {
  for (const e of events) r.appendStreamEvent(e);
};

describe("the move label and the external (engine/external/flood.ts with poseBySibling)", () => {
  const ON = "?sim=flooding-model&page=a2p1&claims=1&statements=1&facts=1&tiers=1&situations=1&opening=beside";

  it("withFloodSignMove replaces MOVES' pose:sibling-sign row in place by the flood row; MOVES' own row is untouched", () => {
    const table = withFloodSignMove(MOVES);
    const i = MOVES.findIndex((m) => m.id === "pose:sibling-sign");
    expect(table[i]).toBe(FLOOD_SIGN_MOVE);
    expect(table.filter((m, k) => m !== MOVES[k]).map((m) => m.id)).toEqual(["pose:sibling-sign"]);
    expect(MOVES[i]!.where).toEqual([{ sim: "wildfire-model", pages: ["a2p3", "a2p5"] }]);
    expect(FLOOD_SIGN_MOVE.where).toEqual([{ sim: "flooding-model", pages: "every" }]);
    expect(FLOOD_SIGN_MOVE.channels).toContain("rule");
    expect(FLOOD_RULE_CARD_MOVES).toContain("pose:sibling-sign");
  });

  function external(r: EvidenceRecord, search: string, withSigns: boolean) {
    const ctx = ctxFor();
    const fam = familyOf(r);
    const card = mountFloodStatement(ctx, r, PAGE, search, withSigns ? fam.family : undefined)!;
    const ext = createFloodExternal({
      record: r,
      dispatch: (q) => fam.g.dispatch(q),
      page: PAGE,
      vocabulary: floodAdapter.vocabulary,
      switches: { ...floodSituationsKnownSwitches(search), family: withSigns },
      poser: {
        whyNot: (id, rules) => card.whyNot(id, rules),
        pose: (id, s, rules) => card.pose(id, s, rules),
        ...(card.bySibling ? { poseBySibling: (id: string, s: number) => card.bySibling!(id, s) } : {}),
      },
      rules: { pausedPastPeak: true },
    });
    return { ext, fam, card };
  }
  const intentFor = (id: string) => ({ name: floodPosingIntent(id), target: id, rung: 6 });

  // Plan 020, unit PA2 (named edit): signs=1 is RETIRED (the owner's fix 5; features/flood-statement.ts FLOOD_SIGNS_PARAM is an inert no-op), so a page can no longer mount this path from its URL; the case is skipped, its code kept for a later removal.
  it.skip("with a sibling poser: a rule's pick of pose:sibling-sign is carried (form sign), its support's presenter is sibling with the decisionKey, and the posing follows with that support", async () => {
    const r = newRecord();
    const { ext, fam } = external(r, `${ON}&signs=1&family=1`, true);
    const res = ext.carryRule({ pick: { claim: "ST-F-042", move: "pose:sibling-sign" }, intent: intentFor("ST-F-042") }, { decisionKey: "R-card:9", check: "reach", moment: null });
    expect(res).toMatchObject({ ok: true, form: "sign", statementId: "ST-F-042", pick: { claim: "ST-F-042", move: "pose:sibling-sign" } });
    const support = r.entries().find((e) => e.kind === "support")!;
    expect({ ...support, seq: 0, at: 0 }).toEqual({ seq: 0, at: 0, rung: PAGE, kind: "support", intent: "compare", target: "ST-F-042", ladderRung: 6, source: "rules", presenter: "sibling", decisionKey: "R-card:9" });
    await flush();
    const posing = r.entries().find((e) => e.kind === "statement")!;
    expect(posing).toMatchObject({ statementId: "ST-F-042", presenter: "sibling", sibling: "chick", supportSeq: support.seq });
    expect(fam.g.requests.map((q) => q.action.type)).toEqual(["familyEnter", "showSigns"]);
    // A pose:flood-card pick on the same page is held by a sibling too (every card posing goes through the sibling).
    const r2 = newRecord();
    const two = external(r2, `${ON}&signs=1&family=1`, true);
    const res2 = two.ext.carryRule({ pick: { claim: "ST-F-042", move: "pose:flood-card" }, intent: intentFor("ST-F-042") }, { decisionKey: "R-card:3", check: "reach", moment: null });
    expect(res2).toMatchObject({ ok: true, form: "sign" });
    await flush();
    expect(r2.entries().filter((e) => e.kind === "statement")).toMatchObject([{ presenter: "sibling", supportSeq: r2.entries().find((e) => e.kind === "support")!.seq }]);
  });

  it("without a sibling poser: pose:sibling-sign is on no flood menu (refused pick-not-on-menu) and a pose:flood-card posing is the page's, presenter activity (as before)", () => {
    const r = newRecord();
    const { ext, fam } = external(r, ON, false);
    const res = ext.carryRule({ pick: { claim: "ST-F-042", move: "pose:sibling-sign" }, intent: intentFor("ST-F-042") }, { decisionKey: "R-card:9", check: "reach", moment: null });
    expect(res).toMatchObject({ ok: false, code: "pick-not-on-menu" });
    const ok = ext.carryRule({ pick: { claim: "ST-F-042", move: "pose:flood-card" }, intent: intentFor("ST-F-042") }, { decisionKey: "R-card:9", check: "reach", moment: null });
    expect(ok).toMatchObject({ ok: true, form: "intent" });
    expect(r.entries().filter((e) => e.kind === "support").map((s) => (s as { presenter?: string }).presenter)).toEqual(["activity"]);
    expect(r.entries().filter((e) => e.kind === "statement")).toMatchObject([{ presenter: "activity" }]);
    expect(fam.g.requests).toEqual([]);
  });

  // Plan 020, unit PA2 (named edit): signs=1 is RETIRED (the owner's fix 5; features/flood-statement.ts FLOOD_SIGNS_PARAM is an inert no-op), so a page can no longer mount this path from its URL; the case is skipped, its code kept for a later removal.
  it.skip("a sibling posing refused while a run is open (no D8 pause allowance): one action-rejected, no support", () => {
    const r = newRecord();
    const { ext } = external(r, `${ON}&signs=1&family=1`, true);
    stream(r, started);
    const res = ext.carryRule({ pick: { claim: "ST-F-042", move: "pose:sibling-sign" }, intent: intentFor("ST-F-042") }, { decisionKey: "R-card:9", check: "reach", moment: null });
    expect(res).toMatchObject({ ok: false, code: "statement-refused", reason: "statement-refused: a run is in progress" });
    expect(r.entries().filter((e) => e.kind === "support")).toEqual([]);
    expect(r.entries().filter((e) => e.kind === "action-rejected")).toHaveLength(1);
  });

  // Plan 020, unit PA2 (named edit): signs=1 is RETIRED (the owner's fix 5; features/flood-statement.ts FLOOD_SIGNS_PARAM is an inert no-op), so a page can no longer mount this path from its URL; the case is skipped, its code kept for a later removal.
  it.skip("a recorded proposal's pose:flood-card awaits the sibling: support presenter sibling (source model), then the posing with that support", async () => {
    const r = newRecord();
    const { ext } = external(r, `${ON}&signs=1&family=1`, true);
    const res = await ext.propose({ pick: { claim: "ST-F-042", move: "pose:flood-card" }, intent: intentFor("ST-F-042") });
    expect(res).toMatchObject({ ok: true, form: "intent", statementId: "ST-F-042" });
    const support = r.entries().find((e) => e.kind === "support")!;
    expect(support).toMatchObject({ source: "model", presenter: "sibling", target: "ST-F-042" });
    expect(r.entries().find((e) => e.kind === "statement")).toMatchObject({ presenter: "sibling", supportSeq: support.seq, seq: (res as { posedSeq: number }).posedSeq });
  });
});

describe("the situations on the page (mountFloodChooser with situations=1, signs=1 and a family)", () => {
  const LONG = curveSeries(HEAVY_LONG, 337);
  const ON = "?sim=flooding-model&page=a2p1&claims=1&statements=1&facts=1&tiers=1&situations=1&opening=beside";
  // A hand-run clock: `schedule` keeps timers; `to(at)` moves the clock and fires what is due.
  function clock() {
    let now = 0;
    let timers: { fn: () => void; due: number }[] = [];
    return {
      now: () => now,
      schedule(fn: () => void, ms: number) {
        const tm = { fn, due: now + ms };
        timers.push(tm);
        return () => {
          timers = timers.filter((x) => x !== tm);
        };
      },
      to(at: number) {
        now = Math.max(now, at);
        for (;;) {
          const due = timers.filter((x) => x.due <= now).sort((a, b) => a.due - b.due)[0];
          if (!due) break;
          timers = timers.filter((x) => x !== due);
          due.fn();
        }
      },
    };
  }
  function mount(r: LiveRecord, search: string, withSigns: boolean) {
    const ctx = ctxFor();
    const fam = familyOf(r.record);
    const card = mountFloodStatement(ctx, r.record, PAGE, search, withSigns ? fam.family : undefined)!;
    const ext = createFloodExternal({
      record: r.record,
      dispatch: (q) => fam.g.dispatch(q),
      page: PAGE,
      vocabulary: floodAdapter.vocabulary,
      switches: { ...floodSituationsKnownSwitches(search) },
      poser: {
        whyNot: (id, rules) => card.whyNot(id, rules),
        pose: (id, s, rules) => card.pose(id, s, rules),
        ...(card.bySibling ? { poseBySibling: (id: string, s: number) => card.bySibling!(id, s) } : {}),
      },
      rules: { pausedPastPeak: true },
    });
    const c = clock();
    c.to(r.entries().at(-1)!.at);
    const source = createFloodSituationsSource({ record: r.record, external: ext, schedule: c.schedule, now: c.now, ...(card.bySibling ? { signPoseable: () => true } : {}) });
    return { c, source, fam };
  }
  const cut = (r: LiveRecord) => {
    r.tab("graph");
    r.start({ storm: 3 }).cut("restart", 120, prefixOf(LONG, 111));
  };

  // Plan 020, unit PA2 (named edit): signs=1 is RETIRED (the owner's fix 5; features/flood-statement.ts FLOOD_SIGNS_PARAM is an inert no-op), so a page can no longer mount this path from its URL; the case is skipped, its code kept for a later removal.
  it.skip("a run cut past the peak: D7's R-card for ST-F-001 is labelled pose:sibling-sign (refused: not a statement of a2p1); ST-F-042's card is held by a sibling, support presenter sibling", async () => {
    const r = new LiveRecord(PAGE, "fs1-cut");
    const m = mount(r, `${ON}&signs=1&family=1`, true);
    cut(r);
    const last = r.entries().at(-1)!.at;
    m.c.to(last + 20_000);
    await flush();
    const decisions = m.source.decisions().filter((d) => d.row === "R-card");
    expect(decisions.map((d) => [d.claim, d.move, d.outcome])).toEqual([
      ["ST-F-001", "pose:sibling-sign", "refused"],
      ["ST-F-042", "pose:flood-card", "delivered"],
    ]);
    const rejected = r.entries().filter((e) => e.kind === "action-rejected") as any[];
    expect(rejected.map((e) => [e.action.proposal.pick.move, e.reason.split(":")[0]])).toEqual([["pose:sibling-sign", "pick-not-available"]]);
    const support = r.entries().find((e) => e.kind === "support") as any;
    expect([support.target, support.presenter, support.decisionKey.split(":")[0]]).toEqual(["ST-F-042", "sibling", "R-card"]);
    expect(r.entries().filter((e) => e.kind === "statement")).toMatchObject([{ statementId: "ST-F-042", presenter: "sibling", supportSeq: support.seq }]);
  });

  it("the same record without signs=1: the R-card for ST-F-001 is pose:flood-card and ST-F-009's card is the page's (as before)", async () => {
    const r = new LiveRecord(PAGE, "fs1-cut-off");
    const m = mount(r, ON, false);
    cut(r);
    m.c.to(r.entries().at(-1)!.at + 20_000);
    await flush();
    // Plan 029 R3 (the owner's R2-Q1: ST-F-009/032's short-storm hold lifted): was ST-F-001 refused, ST-F-042 delivered.
    // This Long (3-day) run, cut at hour 120 with hours 0-110 read, is flooded at its rain-stop hour 96 (1405 acres), so
    // ST-F-009 and ST-F-032 now share ST-F-042's C moment (hour 96); ST-F-009 sorts first and takes the run's one card,
    // and ST-F-032 and ST-F-042 meet the budget. Every R-card is still labelled pose:flood-card, which is this case's point.
    expect(m.source.decisions().filter((d) => d.row === "R-card").map((d) => [d.claim, d.move, d.outcome])).toEqual([
      ["ST-F-001", "pose:flood-card", "refused"],
      ["ST-F-009", "pose:flood-card", "delivered"],
      ["ST-F-032", "pose:flood-card", "suppressed"],
      ["ST-F-042", "pose:flood-card", "suppressed"],
    ]);
    // Plan 029 R3 (the owner's R2-Q1: ST-F-009/032's short-storm hold lifted): was ST-F-042 (see above).
    expect(r.entries().filter((e) => e.kind === "statement")).toMatchObject([{ statementId: "ST-F-009", presenter: "activity" }]);
    // No family action (the gate also carries Hazbot's wordless point of R-display, as before).
    expect(m.fam.g.requests.filter((q) => ["familyEnter", "showSigns"].includes(q.action.type))).toEqual([]);
  });

  // Plan 020, unit PA2 (named edit; was the first case's move "pose:sibling-sign"): with signs=1 retired, the URL that
  // named it mounts no sibling poser, so the source gets no signPoseable and the label is the page's card.
  it("mountFloodChooser hands the source signPoseable only with a sibling poser, which signs=1 no longer mounts (the debug decisions show the label)", () => {
    for (const [search, withSigns, move] of [
      [`${ON}&signs=1&family=1`, true, "pose:flood-card"],
      [ON, false, "pose:flood-card"],
    ] as const) {
      document.body.replaceChildren((app = document.createElement("div")));
      const r = new LiveRecord(PAGE, "fs1-chooser");
      const ctx = ctxFor();
      const fam = familyOf(r.record);
      const card = mountFloodStatement(ctx, r.record, PAGE, search, withSigns ? fam.family : undefined);
      cut(r);
      idle(r, 30_000).tab("maps");
      // Mounted after the record exists: the source replays it (nothing carried out again), so the label is read
      // from the replayed decisions.
      const chooser = mountFloodChooser(ctx, fam.g.actions, PAGE, search, card)!;
      const d = ((ctx.debug as Record<string, any>).floodChooser.decisions() as { row: string; claim: string; move: string }[]).find((x) => x.row === "R-card" && x.claim === "ST-F-001");
      expect(d?.move).toBe(move);
      chooser.dispose();
    }
  });
});

describe("contracts' FLOOD_SIGN_MOVE (kept out of MOVES)", () => {
  it("is not in MOVES under its own row; every code reference it names exists", async () => {
    const { readFileSync } = await import("node:fs");
    const path = await import("node:path");
    const { fileURLToPath } = await import("node:url");
    const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../..");
    expect(MOVES.filter((m) => m === FLOOD_SIGN_MOVE)).toEqual([]);
    for (const c of FLOOD_SIGN_MOVE.code) {
      const src = readFileSync(path.join(root, c.file), "utf8");
      expect(src, `${c.file} ${c.symbol}`).toMatch(new RegExp(`export (async )?(function|const) ${c.symbol}\\b`));
    }
  });
});
