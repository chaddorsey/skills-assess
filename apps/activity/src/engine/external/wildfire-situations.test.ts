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
  it("is the wildfire curriculum's situations member, PROPOSED, with the authored parameters and rows", () => {
    expect(wildfireCurriculum.situations).toBe(WILDFIRE_SITUATIONS);
    expect(WILDFIRE_SITUATIONS.status).toBe("PROPOSED");
    expect(AUTHORED.reviewed_by_owner).toBe(false);
    expect(WILDFIRE_SCAFFOLD_DEFAULTS).toEqual(AUTHORED.defaults);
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
