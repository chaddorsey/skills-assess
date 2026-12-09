// Plan 019, unit F4: the situations table on wildfire (engine/external/wildfire-situations.ts), its generated member
// (curricula/wildfire-830/situations.ts, from docs/pedagogy/store/authored/situations-wildfire.json), and the wildfire
// external's rule path (propose.ts `carryRule`). The REAL record, engine (policy OFF, as features/engine.ts created it
// with situations=1 at unit F4; unit F4b's policy-on cases, as it creates it now, are the last describe), facts member, claims map and statement table; a fake dispatcher and clock (world.testkit.ts).
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { IDEA_TARGET_IDS, MOVES, WILDFIRE_CLAIM_MAP, WILDFIRE_CLAIM_PATHS, WILDFIRE_STATEMENTS, type EvidenceEntry, type StatementPosedEntry } from "@hazbot/contracts";
import { wildfireCurriculum } from "../../curricula/wildfire-830";
import { posingDraft, wonderDraft } from "../../features/statement";
import { WILDFIRE_SCAFFOLD_DEFAULTS, WILDFIRE_SITUATION_ROWS, WILDFIRE_SITUATIONS } from "../../curricula/wildfire-830/situations";
import { wildfireFacts } from "../../sims/wildfire-model/facts";
import { FLOOD_SITUATION_ROWS } from "./flood-situations";
import { createWildfireSituations, createWildfireSituationsSource, replayWildfireScaffold, wildfirePosingIntent, type WildfireScaffoldOptions } from "./wildfire-situations";
import { FAIR, FLAT_1_RESULT, guardNetwork, load, runFor, sparks, type World } from "./world.testkit";

guardNetwork();

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../../..");
const AUTHORED = JSON.parse(readFileSync(path.join(ROOT, "docs/pedagogy/store/authored/situations-wildfire.json"), "utf8"));
const QUIET = WILDFIRE_SCAFFOLD_DEFAULTS.d4.quietMs;
const OPTS: WildfireScaffoldOptions = { situations: WILDFIRE_SITUATIONS, map: WILDFIRE_CLAIM_MAP, statements: WILDFIRE_STATEMENTS, moments: wildfireFacts.seenEnough.moments };
const CLAIMS = { map: WILDFIRE_CLAIM_MAP, paths: WILDFIRE_CLAIM_PATHS, switches: { "engine=causal": true, family: false, "model=recorded": false } } as const;

// The claims whose moment at a natural end on `page` is a candidate: offered there (OD9) and a statement of the page.
const expectedClaims = (entries: readonly EvidenceEntry[], page: string): string[] =>
  wildfireFacts.seenEnough
    .moments(entries, WILDFIRE_CLAIM_MAP)
    .filter((m) => m.page === page && (WILDFIRE_STATEMENTS.find((s) => s.id === m.claim)?.pages as readonly string[] | undefined)?.includes(page))
    .map((m) => m.claim);

const world = (page = "a2p5"): World => load({ page, policy: false, statements: true, claims: CLAIMS });
const posings = (w: World) => w.of("statement").filter((e): e is StatementPosedEntry => e.response === null);

describe("the generated member (scripts/pedagogy-situations.mjs)", () => {
  // Unit M1 (owner's G2 marks, 2026-12-07; was "PROPOSED", status "PROPOSED", reviewed_by_owner false).
  it("is the wildfire curriculum's situations member, APPROVED (M1), with the authored parameters and rows", () => {
    expect(wildfireCurriculum.situations).toBe(WILDFIRE_SITUATIONS);
    expect(WILDFIRE_SITUATIONS.status).toBe("APPROVED");
    expect(AUTHORED.reviewed_by_owner).toBe(true);
    // Plan 020, unit PA1: the generator writes D4's `per` explicitly, "visit" when the authored table names none
    // (flood's defaults became per run; wildfire keeps per visit). Was `toEqual(AUTHORED.defaults)`.
    expect(AUTHORED.defaults.d4.per).toBeUndefined();
    expect(WILDFIRE_SCAFFOLD_DEFAULTS).toEqual({ ...AUTHORED.defaults, d4: { ...AUTHORED.defaults.d4, per: "visit" } });
    const fields = ["id", "situation", "folds", "when", "move", "card", "priority", "check", "dropWhen", "newMove"];
    expect(WILDFIRE_SITUATION_ROWS).toEqual(AUTHORED.rows.map((r: Record<string, unknown>) => Object.fromEntries(fields.map((k) => [k, r[k]]))));
  });

  it("every row's move is an existing move with the `rule` channel and the approved table's words (no new words)", () => {
    for (const r of WILDFIRE_SITUATION_ROWS) {
      const m = MOVES.find((x) => x.id === r.move);
      expect(m, r.move).toBeDefined();
      expect(m!.channels).toContain("rule");
      expect(m!.words).toBe("approved-table");
      expect(r.newMove).toBe(false);
    }
    // The parameters a fire cannot have: no pause past the peak; single signs retired.
    expect(WILDFIRE_SCAFFOLD_DEFAULTS.d8.pausedPastPeak).toBe(false);
    expect(WILDFIRE_SCAFFOLD_DEFAULTS.d7.signs).toBe("never");
  });

  it("a row with flood's id has flood's priority and card flag (the scheduler's order is the same on both)", () => {
    for (const r of WILDFIRE_SITUATION_ROWS) {
      const f = FLOOD_SITUATION_ROWS.find((x) => x.id === r.id)!;
      expect([r.id, r.priority, r.card]).toEqual([f.id, f.priority, f.card]);
    }
  });
});

describe("R-card's candidates (pure)", () => {
  it("at a natural end on a2p5: one per claim offered there that is a statement of a2p5, in the map's order, at the end's entry", async () => {
    const w = world();
    sparks(w);
    await runFor(w, FAIR, FLAT_1_RESULT);
    const entries = w.record.entries();
    const end = [...entries].reverse().find((e) => e.kind === "student-event" && e.name === "SimulationEnded")!;
    const { candidates } = replayWildfireScaffold(entries, OPTS);
    const want = expectedClaims(entries, "a2p5");
    expect(want.length).toBeGreaterThan(0);
    expect(candidates.map((c) => c.claim)).toEqual(want);
    for (const c of candidates) {
      expect(c).toMatchObject({ row: "R-card", situation: "S7", move: "pose:card", page: "a2p5", triggerSeq: end.seq, card: true, check: "moment", moment: { claim: c.claim } });
      expect(IDEA_TARGET_IDS as readonly string[]).toContain(c.claim);
      expect(WILDFIRE_STATEMENTS.find((s) => s.id === c.claim)!.pages).toContain("a2p5");
    }
  });

  it("a statement answered before the moment raises nothing; one per claim per visit, again after a new visit", async () => {
    const w = world();
    sparks(w);
    await runFor(w, FAIR, FLAT_1_RESULT);
    const first = expectedClaims(w.record.entries(), "a2p5")[0]!;
    // An answer to the first claim's statement, then a second run on the same visit, then a third after a new visit.
    const posing = w.record.append(posingDraft(WILDFIRE_STATEMENTS.find((s) => s.id === first)!));
    w.record.append(wonderDraft({ seq: posing.seq, statementId: first }, "an invented prediction"));
    await runFor(w, FAIR, FLAT_1_RESULT);
    w.record.setRung("a2p5");
    await runFor(w, FAIR, FLAT_1_RESULT);
    const s = createWildfireSituations({ ...OPTS, rows: WILDFIRE_SITUATION_ROWS });
    const byEnd = new Map<number, string[]>();
    for (const e of w.record.entries()) for (const c of s.observe(e)) byEnd.set(c.triggerSeq, [...(byEnd.get(c.triggerSeq) ?? []), c.claim!]);
    const raised = [...byEnd.values()];
    expect(raised).toHaveLength(2);
    expect(raised[0]).toContain(first);
    // The second run (same visit): nothing (each claim once a visit). The third (new visit): every claim but the answered one.
    expect(raised[1]).not.toContain(first);
    expect(raised[1]).toEqual(raised[0]!.filter((c) => c !== first));
  });

  it("no row, no candidate: a table without R-card raises nothing", async () => {
    const w = world();
    sparks(w);
    await runFor(w, FAIR, FLAT_1_RESULT);
    const { candidates } = replayWildfireScaffold(w.record.entries(), { ...OPTS, situations: { ...WILDFIRE_SITUATIONS, rows: [] } });
    expect(candidates).toEqual([]);
  });
});

describe("the scheduler on wildfire (offline replay, nothing carried)", () => {
  it("the first candidate is delivered a quiet interval after the end; the rest are suppressed by the one-card budget", async () => {
    const w = world();
    sparks(w);
    await runFor(w, FAIR, FLAT_1_RESULT);
    const end = [...w.record.entries()].reverse().find((e) => e.kind === "student-event" && e.name === "SimulationEnded")!;
    await w.clock.advance(QUIET + 1_000);
    w.ev("SimulationMouseEnter");
    const { decisions } = replayWildfireScaffold(w.record.entries(), OPTS);
    const want = expectedClaims(w.record.entries(), "a2p5");
    expect(decisions.map((d) => [d.candidate.claim, d.outcome, d.why])).toEqual(want.map((c, i) => [c, i === 0 ? "delivered" : "suppressed", i === 0 ? null : "budget: one card already this visit"]));
    expect(decisions[0]!.at).toBe(end.at + QUIET);
    expect(decisions[0]!.decisionKey).toBe(`R-card:${end.seq}`);
  });

  it("a page change before the quiet interval ends: every candidate suppressed, none delivered", async () => {
    const w = world();
    sparks(w);
    await runFor(w, FAIR, FLAT_1_RESULT);
    await w.clock.advance(1_000);
    w.record.setRung("a2p3");
    const { decisions } = replayWildfireScaffold(w.record.entries(), OPTS);
    expect(decisions.length).toBeGreaterThan(0);
    expect(decisions.every((d) => d.outcome === "suppressed" && d.why === "no quiet moment before the student left")).toBe(true);
  });
});

describe("the live source on the real engine with its policy off (propose.ts carryRule)", () => {
  const mount = (w: World) =>
    createWildfireSituationsSource({
      ...OPTS,
      record: w.record,
      carry: (p, m) => {
        const r = w.external.carryRule!(p, m);
        return r.ok ? { ok: true, supportSeq: r.supportSeq } : { ok: false, reason: r.reason };
      },
      schedule: w.clock.schedule,
      now: w.clock.now,
    });

  it("nothing within the quiet interval; then exactly one card, posed by the engine as source `rules`, and every refusal one action-rejected", async () => {
    const w = world();
    const source = mount(w);
    sparks(w);
    await runFor(w, FAIR, FLAT_1_RESULT);
    await w.clock.advance(QUIET - 1_000);
    expect(posings(w)).toEqual([]);
    expect(w.supports()).toEqual([]);
    await w.clock.advance(2_000);
    const supports = w.supports();
    expect(supports).toHaveLength(1);
    expect(supports[0]).toMatchObject({ ladderRung: 6, source: "rules", presenter: "activity" });
    const posed = posings(w);
    expect(posed).toHaveLength(1);
    expect(posed[0]).toMatchObject({ statementId: supports[0]!.target, supportSeq: supports[0]!.seq });
    expect(supports[0]!.intent).toBe(wildfirePosingIntent(WILDFIRE_CLAIM_MAP, posed[0]!.statementId));
    expect(posed[0]!.words).toBe(WILDFIRE_STATEMENTS.find((s) => s.id === posed[0]!.statementId)!.words);
    const log = source.decisions();
    const delivered = log.filter((d) => d.outcome === "delivered");
    const refused = log.filter((d) => d.outcome === "refused");
    expect(delivered).toHaveLength(1);
    expect(delivered[0]).toMatchObject({ claim: posed[0]!.statementId, row: "R-card", result: { ok: true, supportSeq: supports[0]!.seq } });
    // Each refusal is ONE action-rejected, source rules, carrying the decision key; nothing is dispatched.
    const rejected = w.of("action-rejected");
    expect(rejected).toHaveLength(refused.length);
    for (const r of rejected) expect(r).toMatchObject({ source: "rules", action: { decisionKey: delivered[0]!.decisionKey } });
    expect(w.requests).toEqual([]);
    expect(source.status()).toEqual({ delivered: 1, refused: refused.length, suppressed: log.length - 1 - refused.length, pending: 0 });
    // The outcome on this record (FAIR, FLAT_1_RESULT on a2p5), measured at unit F4: the engine's rules refuse ST-W-011
    // and pose ST-W-012 (the statement row's own choice here, engine/external/statements.test.ts); the rest wait out the
    // one-card budget.
    expect(log.map((d) => [d.claim, d.outcome])).toEqual([
      ["ST-W-011", "refused"],
      ["ST-W-012", "delivered"],
      ["ST-W-013", "suppressed"],
      ["ST-W-014", "suppressed"],
      ["ST-W-015", "suppressed"],
    ]);
    expect(rejected[0]!.reason).toMatch(/^statement-refused: not-poseable: ST-W-011/);
    source.dispose();
  });

  it("a carried card is refused by the engine's rules on a page the engine does not act on (a2p4): one action-rejected each, nothing posed", async () => {
    const w = world("a2p4");
    const source = mount(w);
    sparks(w);
    await runFor(w, FAIR, FLAT_1_RESULT);
    await w.clock.advance(QUIET + 1_000);
    expect(posings(w)).toEqual([]);
    const log = source.decisions();
    expect(log.length).toBeGreaterThan(0);
    expect(log.every((d) => d.outcome === "refused")).toBe(true);
    expect(w.of("action-rejected")).toHaveLength(log.length);
    expect(w.of("action-rejected").every((r) => r.source === "rules")).toBe(true);
    source.dispose();
  });

  it("carryRule without the claim table refuses (the table needs claims=1)", () => {
    const w = load({ page: "a2p5", policy: false, statements: true });
    const r = w.external.carryRule!({ pick: { claim: "ST-W-013", move: "pose:card" }, intent: { name: "rival", target: "ST-W-013", rung: 6 } }, { decisionKey: "R-card:1", check: "moment", moment: { claim: "ST-W-013" } });
    expect(r).toMatchObject({ ok: false, code: "invalid-pick" });
    expect(w.of("action-rejected")).toHaveLength(1);
  });
});

// Plan 019, unit F4b (docs/completion/019-F4b.md; coexistence option B after the owner's engine ruling of 2026-12-07):
// features/engine.ts now creates the engine with its policy ON and `statementPosing: "external"` when situations=1 is
// on. The policy keeps its prompts, hints and questions; only the table's cards pose statements.
describe("the live source on the real engine with its policy on, yielding its statement posings (F4b)", () => {
  const worldB = (page = "a2p5"): World => load({ page, statements: true, claims: CLAIMS, extra: { statementPosing: "external" } });
  const mount = (w: World) =>
    createWildfireSituationsSource({
      ...OPTS,
      record: w.record,
      carry: (p, m) => {
        const r = w.external.carryRule!(p, m);
        return r.ok ? { ok: true, supportSeq: r.supportSeq } : { ok: false, reason: r.reason };
      },
      schedule: w.clock.schedule,
      now: w.clock.now,
    });

  it("on F4's record (FAIR at once on a2p5) the policy has nothing to do and the table's decisions are F4's", async () => {
    const w = worldB();
    const source = mount(w);
    sparks(w);
    await runFor(w, FAIR, FLAT_1_RESULT);
    await w.clock.advance(QUIET + 1_000);
    expect(source.decisions().map((d) => [d.claim, d.outcome])).toEqual([
      ["ST-W-011", "refused"],
      ["ST-W-012", "delivered"],
      ["ST-W-013", "suppressed"],
      ["ST-W-014", "suppressed"],
      ["ST-W-015", "suppressed"],
    ]);
    expect(w.supports()).toHaveLength(1);
    expect(w.supports()[0]).toMatchObject({ target: "ST-W-012", source: "rules", ladderRung: 6 });
    source.dispose();
  });

  it("sparks placed and a wait before the run: the policy's prediction prompt (row 1) climbs its ladder as before; the policy poses no statement", async () => {
    const w = worldB();
    const source = mount(w);
    sparks(w);
    await w.clock.advance(30_000);
    // Row 1 (a prediction before the first run), source rules, rungs 1, 2 and 6 (the ask), as with the policy fully on.
    expect(w.supports().map((s) => [s.intent, s.target, s.ladderRung, s.source])).toEqual([
      ["predict", "thinking-box", 1, "rules"],
      ["predict", "thinking-box", 2, "rules"],
      ["predict", "thinking-box", 6, "rules"],
    ]);
    await runFor(w, FAIR, FLAT_1_RESULT, 3_000);
    await w.clock.advance(10 * 60_000);
    // No statement support or posing other than a table's: here none, since every card met the engine's quiet interval
    // after the prompt (measured at F4b; the scheduler does not retry a quiet-interval refusal: docs/completion/019-F4b.md).
    expect(w.supports().filter((s) => s.target.startsWith("ST-"))).toEqual([]);
    expect(posings(w)).toEqual([]);
    const log = source.decisions();
    expect(log.map((d) => [d.claim, d.outcome])).toEqual([
      ["ST-W-011", "refused"],
      ["ST-W-012", "refused"],
      ["ST-W-013", "refused"],
      ["ST-W-014", "refused"],
      ["ST-W-015", "refused"],
    ]);
    expect(log.slice(1).every((d) => d.result?.ok === false && /quiet-interval/.test(d.result.reason))).toBe(true);
    source.dispose();
  });
});

// Plan 019, unit F4c (docs/completion/019-F4c.md): the common scheduler's option `holdOnQuiet`, which
// features/engine.ts turns on for the live wildfire page. F4b's measured case (the describe above, last test): the
// policy's prediction prompt ends at 48.3 s, the table fires at 53 s, the engine is quiet until 68.3 s. With the option
// the card the scheduler's order puts first is held and carried again when the engine's interval ends; without it
// (the describe above, unedited) every card is refused and none is posed.
describe("holding a card the engine refuses on its quiet interval (F4c, option holdOnQuiet)", () => {
  const worldB = (page = "a2p5"): World => load({ page, statements: true, claims: CLAIMS, extra: { statementPosing: "external" } });
  const mount = (w: World, holdOnQuiet: boolean | undefined) =>
    createWildfireSituationsSource({
      ...OPTS,
      ...(holdOnQuiet === undefined ? {} : { holdOnQuiet }),
      record: w.record,
      // As features/engine.ts mountEngineSituations maps carryRule's result (the refusal keeps its `until`).
      carry: (p, m) => {
        const r = w.external.carryRule!(p, m);
        return r.ok ? { ok: true, supportSeq: r.supportSeq } : { ok: false, reason: r.reason, ...(r.until === undefined ? {} : { until: r.until }) };
      },
      schedule: w.clock.schedule,
      now: w.clock.now,
    });
  // Measured here: the engine's quiet interval runs to 68.25 s (its prompt's ladder ended at 48.25 s; F4b's note
  // rounds these to 48.3 s and 68.3 s), and the table's moment is 53 s (the run's end at 33 s plus the 20 s quiet).
  const QUIET_END = 68_250;
  // F4b's case: sparks, a 30 s wait (row 1's prompt, rungs 1, 2, 6), a 3 s FAIR run.
  const story = async (w: World) => {
    sparks(w);
    await w.clock.advance(30_000);
    await runFor(w, FAIR, FLAT_1_RESULT, 3_000);
  };

  it("carryRule's quiet-interval refusal returns the engine's `until`; the recorded action-rejected has no new code or field", async () => {
    const w = worldB();
    const t0 = w.clock.now();
    const source = mount(w, false);
    await story(w);
    await w.clock.advance(QUIET + 1_000);
    const log = source.decisions();
    const quiet = log.filter((d) => d.result?.ok === false && /quiet-interval/.test(d.result.reason));
    expect(quiet).toHaveLength(4);
    for (const d of quiet) expect(d.result).toMatchObject({ ok: false, until: t0 + QUIET_END });
    expect(log.every((d) => d.heldUntil === undefined)).toBe(true);
    for (const r of w.of("action-rejected")) expect(Object.keys(r).sort()).toEqual(["action", "at", "code", "kind", "reason", "rung", "seq", "source"]);
    source.dispose();
  });

  it("F4b's measured case: prompt ends 48.25 s (about 48.3), table fires 53 s, refused on the quiet interval to 68.25 s; the held card is posed at 68.25 s and at no other time", async () => {
    const w = worldB();
    const t0 = w.clock.now();
    const source = mount(w, true);
    await story(w);
    // The engine's prompt ended at 48.3 s (its ladder's last support is the ask at rung 6, then the timeout).
    expect(w.supports().map((s) => [s.target, s.ladderRung])).toEqual([
      ["thinking-box", 1],
      ["thinking-box", 2],
      ["thinking-box", 6],
    ]);
    // Up to the table's moment (53 s): nothing decided.
    await w.clock.advance(t0 + 53_000 - 1 - w.clock.now());
    expect(source.decisions()).toEqual([]);
    await w.clock.advance(1);
    const at53 = source.decisions();
    expect(at53.map((d) => [d.claim, d.outcome, d.at - t0, d.heldUntil === undefined ? null : d.heldUntil - t0])).toEqual([
      ["ST-W-011", "refused", 53_000, null],
      ["ST-W-012", "refused", 53_000, QUIET_END],
      ["ST-W-013", "refused", 53_000, null],
      ["ST-W-014", "refused", 53_000, null],
      ["ST-W-015", "refused", 53_000, null],
    ]);
    expect(source.status()).toEqual({ delivered: 0, refused: 5, suppressed: 0, pending: 0 });
    // Nothing posed until the engine's interval ends.
    await w.clock.advance(t0 + QUIET_END - 1 - w.clock.now());
    expect(posings(w)).toEqual([]);
    expect(w.supports().filter((s) => s.target.startsWith("ST-"))).toEqual([]);
    await w.clock.advance(1);
    const posed = posings(w);
    expect(posed).toHaveLength(1);
    expect(posed[0]).toMatchObject({ statementId: "ST-W-012", at: t0 + QUIET_END });
    const st = w.supports().filter((s) => s.target.startsWith("ST-"));
    expect(st).toHaveLength(1);
    expect(st[0]).toMatchObject({ target: "ST-W-012", source: "rules", ladderRung: 6, at: t0 + QUIET_END });
    const after = source.decisions().slice(5);
    expect(after.map((d) => [d.claim, d.outcome, d.at - t0])).toEqual([["ST-W-012", "delivered", QUIET_END]]);
    expect(after[0]!.decisionKey).toBe(at53[1]!.decisionKey);
    // And at no other time: ten more minutes, still the one posing.
    await w.clock.advance(10 * 60_000);
    expect(posings(w)).toHaveLength(1);
    expect(w.supports().filter((s) => s.target.startsWith("ST-"))).toHaveLength(1);
    expect(source.decisions()).toHaveLength(6);
    expect(source.status()).toEqual({ delivered: 1, refused: 5, suppressed: 0, pending: 0 });
    source.dispose();
  });

  it("the same case without the option (absent, and false): F4b's result, refused and never posed", async () => {
    for (const hold of [undefined, false]) {
      const w = worldB();
      const source = mount(w, hold);
      await story(w);
      await w.clock.advance(10 * 60_000);
      expect(posings(w)).toEqual([]);
      expect(w.supports().filter((s) => s.target.startsWith("ST-"))).toEqual([]);
      expect(source.decisions().map((d) => [d.claim, d.outcome])).toEqual([
        ["ST-W-011", "refused"],
        ["ST-W-012", "refused"],
        ["ST-W-013", "refused"],
        ["ST-W-014", "refused"],
        ["ST-W-015", "refused"],
      ]);
      source.dispose();
    }
  });

  it("the hold is dropped at a page change before the interval ends: nothing posed", async () => {
    const w = worldB();
    const t0 = w.clock.now();
    const source = mount(w, true);
    await story(w);
    await w.clock.advance(t0 + 60_000 - w.clock.now());
    expect(source.decisions().filter((d) => d.heldUntil !== undefined)).toHaveLength(1);
    w.record.setRung("a2p4");
    await w.clock.advance(10 * 60_000);
    expect(posings(w)).toEqual([]);
    expect(source.decisions()).toHaveLength(5);
    source.dispose();
  });

  it("the hold is dropped when another card is posed on the page before the interval ends: the table poses nothing more", async () => {
    const w = worldB();
    const t0 = w.clock.now();
    const source = mount(w, true);
    await story(w);
    await w.clock.advance(t0 + 60_000 - w.clock.now());
    // Another card posed (here appended as the card records a posing, features/statement.ts posingDraft).
    w.record.append(posingDraft(WILDFIRE_STATEMENTS.find((x) => x.id === "ST-W-013")!));
    await w.clock.advance(10 * 60_000);
    expect(posings(w).map((p) => p.statementId)).toEqual(["ST-W-013"]);
    expect(source.decisions()).toHaveLength(5);
    source.dispose();
  });
});

// Plan 019, unit F4d, item 1 (docs/completion/019-F4d.md): engine.startStatement's `episode-open` refusal carries
// `until`: the open episode's latest end (the ladder's openEndsBy) plus the quiet interval that binds after it. carryRule
// returns it (never records it); with holdOnQuiet the scheduler holds the card as for a quiet-interval refusal (F4c).
// The case is F4c's browser measurement (docs/completion/019-F4c.md, "A neighbouring gap"): the prompt's ask 20.5 s
// after the spark, its episode closed at 50.5 s, the table fired at 50.0 s. The unit world's dispatch completes at once
// (its ask comes at 18.25 s), so rung 2's wait is lengthened by 2.25 s here to stand for the browser's realisation time
// of rungs 1 and 2; the run is posted 27 s to 30 s (so the table's moment is 30 s + 20 s = 50.0 s).
describe("holding a card the engine refuses while its episode is open (F4d, episode-open carries until)", () => {
  const worldD = (): World =>
    load({ page: "a2p5", statements: true, claims: CLAIMS, extra: { statementPosing: "external", ladder: { waits: { 2: 12_250 } } } });
  const mount = (w: World, holdOnQuiet: boolean | undefined) =>
    createWildfireSituationsSource({
      ...OPTS,
      ...(holdOnQuiet === undefined ? {} : { holdOnQuiet }),
      record: w.record,
      // As features/engine.ts mountEngineSituations maps carryRule's result (the refusal keeps its `until`).
      carry: (p, m) => {
        const r = w.external.carryRule!(p, m);
        return r.ok ? { ok: true, supportSeq: r.supportSeq } : { ok: false, reason: r.reason, ...(r.until === undefined ? {} : { until: r.until }) };
      },
      schedule: w.clock.schedule,
      now: w.clock.now,
    });
  const ASK = 20_500;
  const CLOSE = 50_500;
  const FIRES = 50_000;
  const HELD_TO = CLOSE + QUIET; // 70.5 s: the episode's end plus the engine's quiet interval (20 s)
  const story = async (w: World) => {
    sparks(w);
    await w.clock.advance(27_000);
    await runFor(w, FAIR, FLAT_1_RESULT, 3_000);
  };

  it("the measured case: ask 20.5 s, table 50.0 s refused episode-open with until 70.5 s (the episode's end 50.5 s + 20 s); ST-W-012 held and posed once, at 70.5 s", async () => {
    const w = worldD();
    const t0 = w.clock.now();
    const source = mount(w, true);
    await story(w);
    expect(w.supports().map((s) => [s.target, s.ladderRung, s.at - t0])).toEqual([
      ["thinking-box", 1, 250],
      ["thinking-box", 2, 8_250],
      ["thinking-box", 6, ASK],
    ]);
    await w.clock.advance(t0 + FIRES - w.clock.now());
    const atFire = source.decisions();
    expect(atFire.map((d) => [d.claim, d.outcome, d.at - t0, d.heldUntil === undefined ? null : d.heldUntil - t0])).toEqual([
      ["ST-W-011", "refused", FIRES, null],
      ["ST-W-012", "refused", FIRES, HELD_TO],
      ["ST-W-013", "refused", FIRES, null],
      ["ST-W-014", "refused", FIRES, null],
      ["ST-W-015", "refused", FIRES, null],
    ]);
    // ST-W-011 not poseable; the rest refused because the prompt's episode is open (reason as before, with until).
    expect(atFire[0]!.result).toMatchObject({ ok: false, reason: expect.stringMatching(/not-poseable/) });
    for (const d of atFire.slice(1)) expect(d.result).toMatchObject({ ok: false, reason: "statement-refused: episode-open: episode 1 on thinking-box is open", until: t0 + HELD_TO });
    // The recorded refusals: as before (no new field, no new code).
    for (const r of w.of("action-rejected")) expect(Object.keys(r).sort()).toEqual(["action", "at", "code", "kind", "reason", "rung", "seq", "source"]);
    expect(w.of("action-rejected").map((r) => [r.code, r.reason])).toEqual(atFire.map((d) => ["refused", d.result!.ok === false ? d.result!.reason : ""]));
    // The episode closes at 50.5 s (its rung-6 wait), as in the browser.
    await w.clock.advance(t0 + CLOSE - w.clock.now());
    expect(w.of("uptake").at(-1)).toMatchObject({ outcome: "timed-out", at: t0 + CLOSE });
    // Nothing posed before 70.5 s; at 70.5 s exactly one card, ST-W-012, through the engine (source rules, rung 6).
    await w.clock.advance(t0 + HELD_TO - 1 - w.clock.now());
    expect(posings(w)).toEqual([]);
    await w.clock.advance(1);
    expect(posings(w).map((p) => [p.statementId, p.at - t0])).toEqual([["ST-W-012", HELD_TO]]);
    const st = w.supports().filter((s) => s.target.startsWith("ST-"));
    expect(st.map((s) => [s.target, s.source, s.ladderRung, s.at - t0])).toEqual([["ST-W-012", "rules", 6, HELD_TO]]);
    const after = source.decisions().slice(5);
    expect(after.map((d) => [d.claim, d.outcome, d.at - t0])).toEqual([["ST-W-012", "delivered", HELD_TO]]);
    expect(after[0]!.decisionKey).toBe(atFire[1]!.decisionKey);
    // Exactly once: ten more minutes.
    await w.clock.advance(10 * 60_000);
    expect(posings(w)).toHaveLength(1);
    expect(source.status()).toEqual({ delivered: 1, refused: 5, suppressed: 0, pending: 0 });
    source.dispose();
  });

  it("without holdOnQuiet (absent, and false): F4c's result, ST-W-011 not poseable, ST-W-012..015 episode-open, nothing held, nothing posed", async () => {
    for (const hold of [undefined, false]) {
      const w = worldD();
      const source = mount(w, hold);
      await story(w);
      await w.clock.advance(10 * 60_000);
      expect(posings(w)).toEqual([]);
      expect(w.supports().filter((s) => s.target.startsWith("ST-"))).toEqual([]);
      const log = source.decisions();
      expect(log.map((d) => [d.claim, d.outcome])).toEqual([
        ["ST-W-011", "refused"],
        ["ST-W-012", "refused"],
        ["ST-W-013", "refused"],
        ["ST-W-014", "refused"],
        ["ST-W-015", "refused"],
      ]);
      expect(log.slice(1).every((d) => d.result?.ok === false && /episode-open: episode 1 on thinking-box is open/.test(d.result.reason))).toBe(true);
      expect(log.every((d) => d.heldUntil === undefined)).toBe(true);
      source.dispose();
    }
  });

  it("engine.startStatement: episode-open keeps its reason and detail and gains until; after the close the quiet-interval refusal names the same moment", async () => {
    const w = worldD();
    const t0 = w.clock.now();
    sparks(w);
    await w.clock.advance(ASK + 1_000);
    // (The run first: before the first completed run ST-W-012 is not poseable, refused before the ladder is asked.)
    await runFor(w, FAIR, FLAT_1_RESULT, 3_000);
    const r = w.engine.startStatement("ST-W-012", "rival", { source: "rules" });
    expect(r).toEqual({ ok: false, reason: "episode-open", detail: "episode 1 on thinking-box is open", until: t0 + HELD_TO });
    expect(w.engine.ladder().open).not.toBeNull();
    await w.clock.advance(t0 + CLOSE - w.clock.now());
    // After the close the quiet-interval refusal gives the same moment.
    expect(w.engine.startStatement("ST-W-012", "rival", { source: "rules" })).toMatchObject({ ok: false, reason: "quiet-interval", until: t0 + HELD_TO });
  });
});
