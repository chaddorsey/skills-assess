// @vitest-environment jsdom
// Plan 030 WA (docs/completion/030-WA.md; the owner's round-10 answer R10-wf-arc = here): wildfire's adapt point (a2p4) and
// write-your-own point (a2p5) through the REAL mounts, as main.ts mounts them on a wildfire page: wildfire's claim cards
// and words box (features/wildfire-claims.ts mountWildfireClaims, notebook=1), the engine card and the family's posers
// (features/statement.ts mountStatement), "Test this" on the card (mountWildfireClaimTest -> features/claim-test.ts), the
// causal engine (features/engine.ts mountEngine, which mounts the arc, mountEngineArc, only with intro on), the shared arc
// presenter (features/arc.ts) and the shared raiser (engine/external/arc-situations.ts, scheduled by
// engine/external/engine-arc.ts), with wildfire's arc reader (sims/wildfire-model/facts/arc-reader.ts). Driven LIVE on a
// record that grows after the mount (stream events as the bridge appends them; window timers under vi's fake clock). A
// gate records every action as the page's dispatcher does.
import { WILDFIRE_STATEMENTS, type ActionRequest, type EvidenceEntry } from "@hazbot/contracts";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createRecord, type EvidenceRecord } from "../evidence/record";
import { createMemoryStore } from "../evidence/store";
import { recordSignPick } from "../evidence/sign-pick";
import { planTestClaim } from "../evidence/claims";
import { wildfireAdapter } from "../sims/wildfire-model/adapter";
import { createSurface } from "../surface";
import type { Actions } from "./actions";
import { mountEngine } from "./engine";
import { citedDraft, mountStatement, type StatementCard, type StatementFamily } from "./statement";
import { mountWildfireClaimTest, mountWildfireClaims } from "./wildfire-claims";

type Zone = readonly [string, string, string];
const PLAINS: Zone = ["Plains", "Shrub", "Mild Drought"];
const MOUNTAINS: Zone = ["Mountains", "Shrub", "Mild Drought"];
const FLAT_A = { x: 0.25, y: 0.5, zoneIdx: 0, tpi: [-3.25, -1.5, 0.75] };
const FLAT_B = { x: 0.75, y: 0.5, zoneIdx: 1, tpi: [2.5, 1.25, -0.5] };
// a2p5: one spark at the bottom of a mountain zone, one at the top of the other (engine/facts/setup.ts sparkPosition).
const BOTTOM = { x: 0.25, y: 0.9, zoneIdx: 0, tpi: [-900, -700, -500] };
const TOP = { x: 0.75, y: 0.1, zoneIdx: 1, tpi: [900, 700, 500] };
const startPayload = (zones: readonly Zone[], sparks: readonly unknown[], mph = 0) => ({
  zones: zones.map(([terrainType, vegetation, droughtLevel]) => ({ terrainType, vegetation, droughtLevel })),
  zonesCount: zones.length,
  sparks,
  heightmapMaxElevation: 20000,
  tpiMarginFraction: 0.02,
  windSpeed: mph / 5,
  windDirection: 0,
  wind: { speed: mph / 5, direction: 0, scaleFactor: 0.2 },
});
const zoneOut = (zoneIndex: number, burnRates: number[], burnPercentage: number) => ({ zoneIndex, burnPercentage, burnedAcres: burnPercentage * 1100, burnRates, maxBurnRate: Math.max(...burnRates), timeOfMaxBurnRate: 2 });
// Calm and windy a2p4 runs (the windy one burns more in both zones); a2p5 runs: the bottom zone faster, or alike.
const OUT = {
  CALM: [zoneOut(0, [0.0114, 0.06, 0.13, 0.05, 0], 3.1), zoneOut(1, [0.0116, 0.07, 0.12, 0.05, 0], 3.0)],
  WINDY: [zoneOut(0, [0.1, 0.5, 0.9, 0.4, 0], 20), zoneOut(1, [0.1, 0.6, 0.8, 0.4, 0], 21)],
  SLOPE: [zoneOut(0, [0.0114, 0.3, 0.6, 0.2, 0], 12), zoneOut(1, [0.0116, 0.07, 0.12, 0.05, 0], 3.0)],
};
const endPayload = (zones: ReturnType<typeof zoneOut>[]) => ({ reason: "ByItself", outcome: { durationMinutes: 3000, durationHours: 50, zones, towns: [] } });
const BASE = "?sim=wildfire-model&engine=causal&claims=1&triads=1&family=1&ask=1&notebook=1&starters=1&cards=1";
const flush = async () => {
  for (let i = 0; i < 20; i++) await Promise.resolve();
};

let app: HTMLElement;
beforeEach(() => {
  document.body.replaceChildren();
  app = document.createElement("div");
  document.body.append(app);
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
  vi.setSystemTime(1_795_154_100_000);
});
afterEach(() => vi.useRealTimers());

function page(pageId: string, search: string, history: (record: EvidenceRecord) => void = () => {}) {
  window.history.replaceState(null, "", `/${search}&page=${pageId}`);
  const record: EvidenceRecord = createRecord({ store: createMemoryStore(), now: () => Date.now(), sessionId: "wa" });
  history(record);
  record.setRung(pageId);
  const requests: ActionRequest[] = [];
  const dispatch = (request: ActionRequest) => {
    requests.push(request);
    const e = record.append({ kind: "action-dispatched", source: request.source, action: request.action } as never);
    const out = Promise.resolve({ ok: true as const, seq: e.seq });
    return { accepted: out, completed: out };
  };
  const full = `${search}&page=${pageId}`;
  const ctx = { sim: wildfireAdapter as never, surface: createSurface(app), debug: {} as Record<string, any> as never } as unknown as Parameters<typeof mountEngine>[0];
  const actions = { record, dispatcher: { dispatch }, bindAssist: () => {} } as unknown as Actions;
  const claims = mountWildfireClaims(ctx, record, pageId, full);
  const statements = mountStatement(ctx, record, { siblings: ["chick", "crocodile", "rabbit"], dispatch } as unknown as StatementFamily, full);
  const engine = mountEngine(ctx, actions, statements);
  const test = mountWildfireClaimTest({ search: full, card: statements?.card ?? null, claims, notebook: null, debug: ctx.debug as Record<string, unknown> });
  const debug = ctx.debug as Record<string, any>;
  const ev = (name: string, data?: unknown) => record.appendStreamEvent({ name, data, at: Date.now() });
  const quiet = async (ms: number) => {
    for (let k = 0; k < ms / 500; k++) {
      vi.advanceTimersByTime(500);
      await flush();
    }
  };
  const starts = () => record.entries().filter((e) => e.kind === "student-event" && e.name === "SimulationStarted").map((e) => e.seq);
  const closes = () => record.entries().filter((e) => e.kind === "student-event" && e.name === "SimulationEnded").map((e) => e.seq);
  const run = async (zones: readonly Zone[], sparks: readonly unknown[], out: ReturnType<typeof zoneOut>[], mph = 0, ms = 40_000) => {
    if (starts().length > 0) ev("SimulationRestarted");
    ev("SimulationStarted", startPayload(zones, sparks, mph));
    await quiet(ms);
    ev("SimulationEnded", endPayload(out));
    await flush();
  };
  const decisions = (): string[] => (debug.arc?.decisions?.() ?? []).map((d: { decisionKey: string; outcome: string; why?: string }) => `${d.decisionKey} ${d.outcome}${d.why ? `: ${d.why}` : ""}`);
  for (const s of pageId === "a2p5" ? [BOTTOM, TOP] : [FLAT_A, FLAT_B]) {
    ev("SparkButtonClicked");
    ev("SparkPlaced", { x: s.x, y: s.y, elevation: 600 });
  }
  return { record, requests, ctx, debug, engine, statements, claims, test, ev, quiet, run, starts, closes, decisions };
}
const pointsAt = (es: readonly EvidenceEntry[]) => es.filter((e) => e.kind === "action-dispatched" && e.action.type === "pointAt").map((e) => ((e as { action: unknown }).action as { target: { id: string } }).target.id);
const pulses = (es: readonly EvidenceEntry[]) => es.filter((e) => e.kind === "action-dispatched" && e.action.type === "pulse").map((e) => ((e as { action: unknown }).action as { anchor: string }).anchor);
const posings = (es: readonly EvidenceEntry[]) => es.filter((e) => e.kind === "statement" && e.response === null).map((e) => (e as { statementId: string }).statementId);
const cardEl = () => document.querySelector<HTMLElement>('[data-testid="statement-card"]');
// Answer the card on screen (Agree or Disagree), citing the first run the picker offers.
// Plan 031 unit H (H1, named edit): in the notebook's card flow the card itself no longer writes an answer citing a run
// (Agree/Disagree is written at once with `noEvidence: "attach-later"`), and R-adapt reads only an answer citing a run
// (evidence/arc-close.ts adaptAtRunClose). So the cited answer R-adapt needs is written to the record as a Change my
// mind session or an older record writes one (features/statement.ts citedDraft); the card then reads it as answered.
// The card-flow answer itself raises no R-adapt: the "Why?" case below, rewritten. Was: the card's picker, "Use this run".
const answerCiting = (p: { readonly record: EvidenceRecord; readonly statements: { readonly card: StatementCard } | null }, response: "agree" | "disagree") => {
  const shown = p.statements!.card.shown()!;
  const posing = p.record.entries().find((e) => e.seq === shown.posedSeq)! as never;
  p.record.append(citedDraft(posing, response, shown.runs[0]!));
};
// The card's "Why?" box (ask=1) opens after an answer; the student skips it ("Test this" shows in the ask mode only).
const skipWhy = () => document.querySelector<HTMLButtonElement>('[data-testid="statement-why-skip"]')?.click();

// The a2p4 walk a student makes (measured in this file's first run: the engine poses ONE statement per page visit, and on
// a2p4 its first is ST-W-010, a misconception with no reader, so no run can show it again; ST-W-006, a knowledge
// statement, is posed only beside a rival already posed: on the NEXT visit, as triad TR-W-03, ST-W-006 / ST-W-010 /
// ST-W-009). Visit 1: a calm run, ST-W-010's card answered. Visit 2 (a reload writes a rung entry): a calm run, TR-W-03
// put up, the pick of ST-W-006, Agree citing the calm run. Returns the page at that point.
async function a2p4ToSt006(search: string, o: { readonly skipWhy?: boolean } = {}) {
  const p = page("a2p4", search);
  await p.run([PLAINS, PLAINS], [FLAT_A, FLAT_B], OUT.CALM, 0);
  await p.quiet(90_000);
  expect(cardEl()!.dataset.statement).toBe("ST-W-010");
  answerCiting(p, "disagree");
  skipWhy();
  await p.quiet(5_000);
  p.record.setRung("a2p4");
  await p.quiet(2_000);
  await p.run([PLAINS, PLAINS], [FLAT_A, FLAT_B], OUT.CALM, 0);
  await p.quiet(120_000);
  const show = p.requests.filter((q) => q.action.type === "showSigns").at(-1)?.action as unknown as { signs: { idea: string; text: string }[] } | undefined;
  expect(show?.signs.map((x) => x.idea)).toEqual(["ST-W-006", "ST-W-010", "ST-W-009"]);
  const shownSeq = p.record.entries().filter((e) => e.kind === "action-dispatched" && e.action.type === "showSigns").at(-1)!.seq;
  recordSignPick(p.record, { sibling: "chick", slot: 0, idea: "ST-W-006", text: show!.signs[0]!.text, shownSeq });
  await flush();
  expect(cardEl()!.dataset.statement).toBe("ST-W-006");
  answerCiting(p, "agree");
  if (o.skipWhy !== false) skipWhy();
  // Plan 031 unit H (H1, named edit): "Test this claim" is offered whenever the claim cards are mounted, intro or not
  // (features/wildfire-claims.ts mountWildfireClaimTest). Was: only with intro on.
  expect(document.querySelector('[data-testid="statement-test"]') !== null).toBe(true);
  await p.quiet(2_000);
  return p;
}

describe("plan 030 WA: the adapt point on a2p4 (R-adapt at the run's close, EA-adapt-moment = run-end)", () => {
  it("ST-W-006 answered citing a calm run; a 20 mph run ends -> the wordless ring on that card's \"Test this\", from home; the statement row waits while it is pending and held", async () => {
    const p = await a2p4ToSt006(`${BASE}&intro=1`);
    expect(p.debug.arcRefused).toBeUndefined();
    expect(p.test).not.toBeNull();
    await p.run([PLAINS, PLAINS], [FLAT_A, FLAT_B], OUT.WINDY, 20);
    const close = p.closes().at(-1)!;
    expect(p.debug.arc.pending()).toEqual([{ row: "R-adapt", decisionKey: `R-adapt:${close}:ST-W-006`, statement: "ST-W-006" }]);
    expect(p.debug.arc.hold()).toMatch(/adapt point is pending/);
    // The engine's statement row waits meanwhile (an outside start is refused with the hold's reason).
    expect(p.engine.startStatement("ST-W-007", "rival", { source: "rules" })).toMatchObject({ ok: false, reason: "not-poseable", detail: expect.stringMatching(/adapt point is pending/) });
    for (let k = 0; k < 60 && !p.decisions().includes(`R-adapt:${close}:ST-W-006 delivered`); k++) await p.quiet(500);
    expect(p.decisions()).toContain(`R-adapt:${close}:ST-W-006 delivered`);
    // While the point is held (10 s) the engine is busy: it starts nothing.
    expect(p.engine.startStatement("ST-W-007", "rival", { source: "rules" })).toMatchObject({ ok: false, reason: "episode-open" });
    await p.quiet(5_000);
    expect(p.debug.arc.carried()).toEqual([{ row: "R-adapt", decisionKey: `R-adapt:${close}:ST-W-006`, at: "page:test-this" }]);
    const acts = p.record.entries().filter((e) => e.kind === "action-dispatched" && e.seq > close).map((e) => (e as { action: { type: string } }).action.type);
    const i = acts.indexOf("pulse");
    expect(acts.slice(i - 3, i + 1)).toEqual(["goHome", "lookAt", "pointAt", "pulse"]);
    expect(pointsAt(p.record.entries())).toContain("page:test-this");
    expect(pulses(p.record.entries())).toContain("page:test-this");
    // Home after the hold; the hold on the statement row is over.
    await p.quiet(15_000);
    expect(p.debug.arc.hold()).toBeNull();
  });

  // Plan 031 unit H (H1, named edit): was '"Why?" left open over the run: the point is held, and made when the student
  // skips "Why?" (R4-adapt-why = retry)'. In the card flow the card's own Agree cites no run, so R-adapt is never raised
  // from it (an open decision for the owner, docs/completion/031-H.md); the held-then-fired path is kept in the pure and
  // flood tests (features/arc-why-retry.test.ts).
  it("plan 031 H1: ST-W-006 answered Agree on the card itself (card flow: no run cited); a 20 mph run ends -> no R-adapt", async () => {
    const p = page("a2p4", `${BASE}&intro=1`);
    await p.run([PLAINS, PLAINS], [FLAT_A, FLAT_B], OUT.CALM, 0);
    await p.quiet(90_000);
    const card = cardEl()!;
    card.querySelector<HTMLButtonElement>('[data-testid="statement-disagree"]')!.click();
    skipWhy();
    const answers = p.record.entries().filter((e) => e.kind === "statement" && e.response !== null);
    expect(answers.at(-1)).toMatchObject({ response: "disagree", evidence: [], noEvidence: "attach-later" });
    await p.run([PLAINS, PLAINS], [FLAT_A, FLAT_B], OUT.WINDY, 20);
    await p.quiet(30_000);
    expect(p.decisions().filter((d) => d.startsWith("R-adapt"))).toEqual([]);
    expect(pulses(p.record.entries())).not.toContain("page:test-this");
  });

  it("no point when the run does not show it again (the same speed), when it was adapted first, or with the card gone", async () => {
    const same = await a2p4ToSt006(`${BASE}&intro=1`);
    await same.run([PLAINS, PLAINS], [FLAT_A, FLAT_B], OUT.CALM, 0);
    await same.quiet(30_000);
    expect(same.decisions()).toEqual([]);
    expect(pulses(same.record.entries())).not.toContain("page:test-this");
    same.engine.dispose();
  });

  // Plan 031 iteration 2 (I2-N2; named edit): the student adapts through the pinned statement's "Edit" (one editor: own
  // words, the card's for reference); "Test this claim" keeps the pin and puts the card away. Was: "Test this" opened a
  // separate "I think" card whose Save wrote the adaptation.
  it("adapted first through the pinned statement's Edit (own words for ST-W-006): no point", async () => {
    const p = await a2p4ToSt006(`${BASE}&intro=1`);
    document.querySelector<HTMLButtonElement>('[data-testid="statement-test"]')!.click();
    const pin = document.querySelector<HTMLElement>('[data-testid="claim-card"][data-pinned-from="ST-W-006"]')!;
    pin.querySelector<HTMLButtonElement>('[data-testid="claim-edit"]')!.click();
    const text = pin.querySelector<HTMLTextAreaElement>('[data-testid="claim-edit-text"]')!;
    text.value = "My words about wind";
    text.dispatchEvent(new Event("input", { bubbles: true }));
    pin.querySelector<HTMLButtonElement>('[data-testid="claim-edit-save"]')!.click();
    expect(p.record.entries().some((e) => e.kind === "thinking" && (e as { text?: string }).text === "My words about wind")).toBe(true);
    await p.run([PLAINS, PLAINS], [FLAT_A, FLAT_B], OUT.WINDY, 20);
    await p.quiet(30_000);
    expect(p.decisions()).toEqual([]);
    expect(pulses(p.record.entries())).not.toContain("page:test-this");
  });

  it("the card closed before the run's end: refused (the presenter needs ST-W-006's card on screen)", async () => {
    const p = await a2p4ToSt006(`${BASE}&intro=1`);
    cardEl()!.querySelector<HTMLButtonElement>('[data-testid="statement-close"]')?.click();
    await p.run([PLAINS, PLAINS], [FLAT_A, FLAT_B], OUT.WINDY, 20);
    await p.quiet(30_000);
    const close = p.closes().at(-1)!;
    expect(p.decisions()).toEqual([`R-adapt:${close}:ST-W-006 refused`]);
    expect(pulses(p.record.entries())).not.toContain("page:test-this");
  });
});

// A statement held from an earlier page (answered Agree or Disagree citing a run), as the record holds it.
const held = (page: string, id: string, response: "agree" | "disagree" = "agree") => (r: EvidenceRecord) => {
  r.setRung(page);
  const p = r.append({ kind: "statement", statementId: id, presenter: "activity", words: id, response: null, supportSeq: null } as never);
  r.append({ kind: "statement", statementId: id, posedSeq: p.seq, response, evidence: [{ kind: "run", run: 1 }], prediction: null, assistance: "unaided", supportSeq: null } as never);
};
const both = (...fs: ((r: EvidenceRecord) => void)[]) => (r: EvidenceRecord) => fs.forEach((f) => f(r));

describe("plan 030 WA: the write-your-own point on a2p5 (R-author, stage 3; C-author-trigger both, EA-author-cantell = keep)", () => {
  it("nothing held, nothing written: the first run's close -> the wordless ring on wildfire's words box, from home", async () => {
    const p = page("a2p5", `${BASE}&intro=1`);
    expect(document.querySelector('[data-testid="wildfire-words"]')).not.toBeNull();
    await p.run([MOUNTAINS, MOUNTAINS], [BOTTOM, TOP], OUT.SLOPE);
    await p.quiet(30_000);
    const close = p.closes()[0]!;
    expect(p.decisions()).toContain(`R-author:${close} delivered`);
    expect(p.debug.arc.carried()).toEqual([{ row: "R-author", decisionKey: `R-author:${close}`, at: "page:words" }]);
    const acts = p.record.entries().filter((e) => e.kind === "action-dispatched" && e.seq > close).map((e) => (e as { action: { type: string } }).action.type);
    const i = acts.indexOf("pulse");
    expect(acts.slice(i - 3, i + 1)).toEqual(["goHome", "lookAt", "pointAt", "pulse"]);
    expect(pulses(p.record.entries())).toContain("page:words");
    // Once per page visit.
    await p.run([MOUNTAINS, MOUNTAINS], [BOTTOM, TOP], OUT.SLOPE);
    await p.quiet(30_000);
    expect(p.decisions().filter((d) => d.startsWith("R-author"))).toHaveLength(1);
  });

  it("written on the page first (a words-box save): no point", async () => {
    const p = page("a2p5", `${BASE}&intro=1`);
    const text = document.querySelector<HTMLTextAreaElement>('[data-testid="wildfire-words-text"]')!;
    text.value = "The fire at the bottom climbs faster.";
    text.dispatchEvent(new Event("input"));
    document.querySelector<HTMLButtonElement>('[data-testid="wildfire-words-save"]')!.click();
    expect(p.record.entries().some((e) => e.kind === "thinking" && e.rung === "a2p5")).toBe(true);
    await p.run([MOUNTAINS, MOUNTAINS], [BOTTOM, TOP], OUT.SLOPE);
    await p.quiet(30_000);
    expect(p.decisions()).toEqual([]);
    expect(pulses(p.record.entries())).not.toContain("page:words");
  });

  it("a held statement the run showed (ST-W-011, the bottom zone faster): no point; a held statement wildfire cannot read on a2p5 (ST-W-010: its reveal lists a2p5, no reader; ST-W-002: no claim record): no point ('cannot tell' is never 'not shown')", async () => {
    const shown = page("a2p5", `${BASE}&intro=1`, held("a2p5", "ST-W-011"));
    await shown.run([MOUNTAINS, MOUNTAINS], [BOTTOM, TOP], OUT.SLOPE);
    await shown.quiet(30_000);
    expect(shown.decisions()).toEqual([]);
    shown.engine.dispose();
    for (const id of ["ST-W-010", "ST-W-002"]) {
      document.body.replaceChildren();
      app = document.createElement("div");
      document.body.append(app);
      const p = page("a2p5", `${BASE}&intro=1`, held(id === "ST-W-010" ? "a2p4" : "a2p3", id));
      await p.run([MOUNTAINS, MOUNTAINS], [BOTTOM, TOP], OUT.SLOPE);
      await p.quiet(30_000);
      expect(p.decisions(), id).toEqual([]);
      p.engine.dispose();
    }
  });

  it("held statements the run did not show and wildfire can read (ST-W-001 from a2p3, ST-W-006 from a2p4): the point", async () => {
    const p = page("a2p5", `${BASE}&intro=1`, both(held("a2p3", "ST-W-001"), held("a2p4", "ST-W-006")));
    await p.run([MOUNTAINS, MOUNTAINS], [BOTTOM, TOP], OUT.SLOPE);
    await p.quiet(30_000);
    expect(p.decisions()).toContain(`R-author:${p.closes()[0]} delivered`);
  });

  it("a held intro-only statement every run that burns out shows (ST-WI-005, picked from IW-6 on a2p3): no point (row WA-author-intro-held)", async () => {
    const p = page("a2p5", `${BASE}&intro=1`, held("a2p3", "ST-WI-005", "disagree"));
    await p.run([MOUNTAINS, MOUNTAINS], [BOTTOM, TOP], OUT.SLOPE);
    await p.quiet(30_000);
    expect(p.decisions()).toEqual([]);
  });

  it("on a2p4 (stage 2) no write point; after two unprompted adaptations a2p4 behaves as stage 3 (C-author-trigger both, C-early-stage1 pages-3-4)", async () => {
    const plain = page("a2p4", `${BASE}&intro=1`);
    await plain.run([PLAINS, PLAINS], [FLAT_A, FLAT_B], OUT.CALM, 0);
    await plain.quiet(30_000);
    expect(plain.decisions().filter((d) => d.startsWith("R-author"))).toEqual([]);
    plain.engine.dispose();
    document.body.replaceChildren();
    app = document.createElement("div");
    document.body.append(app);
    // Two adaptations made with no point before them, on a2p3 (thinking entries, version 1, from a statement).
    const adapted = (r: EvidenceRecord) => {
      r.setRung("a2p3");
      for (const from of ["ST-W-001", "ST-W-003"]) {
        held("a2p3", from)(r);
        const d = planTestClaim(r.entries(), { text: `my words for ${from}`, from });
        r.append(d! as never);
      }
    };
    const early = page("a2p4", `${BASE}&intro=1`, adapted);
    await early.run([PLAINS, PLAINS], [FLAT_A, FLAT_B], OUT.CALM, 0);
    await early.quiet(30_000);
    // ST-W-001 and ST-W-003 are held (adapted); a calm a2p4 run shows neither, and wildfire can read both on a2p4.
    expect(early.decisions()).toContain(`R-author:${early.closes()[0]} delivered`);
  });
});

describe("plan 030 WA: nothing of it with intro=0 (wildfire as before this plan)", () => {
  async function walk(pageId: string, search: string) {
    const p = pageId === "a2p4" ? await a2p4ToSt006(search) : page(pageId, search);
    if (pageId === "a2p4") await p.run([PLAINS, PLAINS], [FLAT_A, FLAT_B], OUT.WINDY, 20);
    else await p.run([MOUNTAINS, MOUNTAINS], [BOTTOM, TOP], OUT.SLOPE);
    await p.quiet(30_000);
    const moves = p.requests.map((q) => JSON.stringify(q.action));
    const testShown = document.querySelector('[data-testid="statement-test"]') !== null;
    p.engine.dispose();
    document.body.replaceChildren();
    app = document.createElement("div");
    document.body.append(app);
    return { ...p, moves, testShown };
  }
  for (const pageId of ["a2p4", "a2p5"]) {
    // Plan 031 unit H (H1, named edit): with intro=0 the card is still in the notebook's card flow ("Test this claim" is
    // offered whenever the claim cards are mounted); no arc and no ring, as before. Was: 'intro=0 -> no "Test this"'.
    it(`${pageId}: intro=0 -> "Test this claim" (the card flow), but no arc, no ring; the same moves as with no intro switch at all`, async () => {
      const zero = await walk(pageId, `${BASE}&intro=0`);
      expect(zero.debug.arc).toBeUndefined();
      expect(zero.debug.arcRefused).toBeUndefined();
      expect(zero.test).not.toBeNull();
      expect(pulses(zero.record.entries()).filter((a) => a.startsWith("page:"))).toEqual([]);
      expect(pointsAt(zero.record.entries()).filter((a) => a === "page:test-this" || a === "page:words")).toEqual([]);
      const none = await walk(pageId, BASE);
      expect(none.moves).toEqual(zero.moves);
    });
  }
});

describe("plan 030 WA: a2p3 (stage 1, the intro page): no arc point; the intro's runs point is made from home", () => {
  // Plan 031 iteration 3, I3-F2 (named edit): the point at run 1's close is the save point at runs:save (the shelf's
  // "Save this run", stood in for here with unit N's anchor), still made from home. Was: the runs point at Start.
  it("I3-F2: run 1's close: the save point at runs:save, preceded by goHome (WP's picture w01: he pointed from where the engine left him); no arc decision", async () => {
    const save = document.createElement("button");
    save.dataset.anchor = "runs:save";
    document.body.append(save);
    const p = page("a2p3", `${BASE}&intro=1`);
    await p.run([PLAINS, ["Plains", "Shrub", "Medium Drought"]], [FLAT_A, FLAT_B], OUT.SLOPE);
    await p.quiet(30_000);
    const close = p.closes()[0]!;
    const after = p.record.entries().filter((e) => e.kind === "action-dispatched" && e.seq > close).map((e) => e as unknown as { action: { type: string; target?: { id: string } } });
    const i = after.findIndex((e) => e.action.type === "pointAt" && e.action.target?.id === "runs:save");
    expect(i).toBeGreaterThan(1);
    expect(after.slice(i - 2, i + 1).map((e) => e.action.type)).toEqual(["goHome", "lookAt", "pointAt"]);
    expect(p.decisions()).toEqual([]);
  });
});
