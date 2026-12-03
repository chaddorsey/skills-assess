// Plan 009, unit M1: an external proposal chooses WHICH approved statement to
// pose. It names an id and never writes words; it is bound by the statement
// row's own checks (policy/causal.ts `decideStatementFor`, the same gate as
// `decideStatement`) and started as the row starts one (engine/index.ts
// `startStatement`), as source `model`. The REAL record, facts, state, policy
// and ladder; a fake dispatcher and clock (world.testkit.ts); the page's
// posing is the card's own entry (features/statement.ts `posingDraft`).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ENGINE_BUDGET, ENGINE_TIMING, IDEA_TARGET_IDS, LADDER_WAIT_MS, PROPOSAL_REJECTIONS, SNAPSHOT_TEXT_MAX, type StatementPosedEntry } from "@hazbot/contracts";
import { wonderDraft } from "../../features/statement";
import { decideStatement, decideStatementFor, WILDFIRE_STATEMENT_POLICY } from "../policy/causal";
import { statementSignals } from "../facts/statements";
import { deriveFacts } from "../facts/index";
import { deriveState } from "../state/index";
import schema from "./snapshot.schema.json";
import { createExternal } from "./propose";
import { checkSchema } from "./schema-check";
import { buildSnapshotSchema } from "./snapshot-schema";
import { FAIR, FLAT_1_RESULT, guardNetwork, load, runFor, sparks, startPayload, type World } from "./world.testkit";

guardNetwork();

const QUIET = ENGINE_BUDGET.minQuietIntervalMs;
const RIVAL_13 = { intent: { name: "rival", target: "ST-W-013", rung: 6 } } as const;
const posings = (w: World) => w.of("statement").filter((e): e is StatementPosedEntry => e.response === null);
const rejected = (w: World) => w.of("action-rejected");

async function afterARun(page = "a2p5", extra: Parameters<typeof load>[0] = {}): Promise<World> {
  const w = load({ page, policy: false, statements: true, ...extra });
  sparks(w);
  await runFor(w, FAIR, FLAT_1_RESULT);
  await w.clock.advance(ENGINE_TIMING.debounceMs);
  return w;
}

// Exactly one `action-rejected` of source `model` with this code, and nothing posed or started.
function expectOneRejection(w: World, code: keyof typeof PROPOSAL_REJECTIONS) {
  const all = rejected(w);
  expect(all).toHaveLength(1);
  expect(all[0]).toMatchObject({ source: "model", code: PROPOSAL_REJECTIONS[code] });
  expect(all[0]!.reason.startsWith(`${code}:`)).toBe(true);
  expect(posings(w)).toEqual([]);
  expect(w.supports()).toEqual([]);
  expect(w.requests).toEqual([]);
}

describe("a proposal naming an approved statement poses it, as source `model`", () => {
  it("after a completed run: one posing of that id, through a rung-6 support of source `model`, with the table's words", async () => {
    const w = await afterARun();
    const r = await w.external.propose(RIVAL_13);
    expect(r).toMatchObject({ ok: true, form: "intent", statementId: "ST-W-013", rung: 6 });
    expect(posings(w)).toHaveLength(1);
    const posing = posings(w)[0]!;
    const support = w.supports("ST-W-013");
    expect(support).toMatchObject([{ intent: "rival", ladderRung: 6, source: "model", presenter: "activity" }]);
    expect("words" in support[0]!).toBe(false);
    expect("decisionKey" in support[0]!).toBe(false);
    expect(posing).toMatchObject({ statementId: "ST-W-013", supportSeq: support[0]!.seq });
    expect(posing.words).toBe(WILDFIRE_STATEMENT_POLICY.statements.find((s) => s.id === "ST-W-013")!.words);
    expect(rejected(w)).toEqual([]);
    expect(w.requests).toEqual([]);
  });

  it("the source chooses among the poseable: ST-W-013 although the row itself would choose ST-W-012", async () => {
    const w = await afterARun();
    const entries = w.record.entries();
    const facts = deriveFacts(entries, "a2p5");
    const state = deriveState(entries, facts, "a2p5", WILDFIRE_STATEMENT_POLICY.statements, WILDFIRE_STATEMENT_POLICY.nodes);
    const ctx = { table: WILDFIRE_STATEMENT_POLICY, signals: statementSignals(entries, "a2p5"), fired: new Set(w.engine.fired()) };
    expect(decideStatement(facts, state, ctx)).toMatchObject({ statementId: "ST-W-012" });
    // The one-id decision is the row's own decision for that id: same key, same intent.
    const forTwelve = decideStatementFor(facts, state, ctx, "ST-W-012");
    expect(forTwelve).toEqual({ ok: true, decision: decideStatement(facts, state, ctx) });
    expect(decideStatementFor(facts, state, ctx, "ST-W-013")).toMatchObject({ ok: true, decision: { statementId: "ST-W-013", intent: "rival", key: forTwelve.ok ? forTwelve.decision.key : "" } });
  });
});

describe("the id must be in IDEA_TARGET_IDS", () => {
  it("an id absent from IDEA_TARGET_IDS is one `action-rejected` (unknown-target) and no posing", async () => {
    for (const target of ["ST-W-999", "ST-TEST-1", "st-w-013", "MC-W-gravity"]) {
      expect(IDEA_TARGET_IDS as readonly string[]).not.toContain(target);
      const w = await afterARun();
      const r = await w.external.propose({ intent: { name: "rival", target, rung: 6 } });
      expect(r, target).toMatchObject({ ok: false, stage: "proposal", code: "unknown-target" });
      expectOneRejection(w, "unknown-target");
    }
  });

  it("without the statement table (every caller before M1) an approved id is still an unknown target", async () => {
    const w = load({ page: "a2p5", policy: false });
    sparks(w);
    await runFor(w, FAIR, FLAT_1_RESULT);
    const r = await w.external.propose(RIVAL_13);
    expect(r).toMatchObject({ ok: false, code: "unknown-target" });
    expectOneRejection(w, "unknown-target");
  });
});

describe("a proposal never carries a statement's words", () => {
  const cases: [string, unknown, keyof typeof PROPOSAL_REJECTIONS][] = [
    ["words beside the intent", { ...RIVAL_13, words: "Fire runs faster uphill." }, "statement-words"],
    ["words that would pass every words rule", { ...RIVAL_13, words: "Look at the lines." }, "statement-words"],
    ["the table's own words", { ...RIVAL_13, words: WILDFIRE_STATEMENT_POLICY.statements.find((s) => s.id === "ST-W-013")!.words }, "statement-words"],
    ["empty words", { ...RIVAL_13, words: "" }, "statement-words"],
    ["words inside the intent", { intent: { ...RIVAL_13.intent, words: "Fire runs faster uphill." } }, "invalid-intent"],
    ["a text field inside the intent", { intent: { ...RIVAL_13.intent, text: "Fire runs faster uphill." } }, "invalid-intent"],
    ["a statement text field beside the intent", { ...RIVAL_13, statement: "Fire runs faster uphill." }, "unknown-key"],
    ["a text field beside the intent", { ...RIVAL_13, text: "Fire runs faster uphill." }, "unknown-key"],
  ];
  for (const [name, input, code] of cases) {
    it(`${name}: one \`action-rejected\` (${code}) and no posing`, async () => {
      const w = await afterARun();
      const r = await w.external.propose(input);
      expect(r).toMatchObject({ ok: false, stage: "proposal", code });
      expectOneRejection(w, code);
    });
  }
});

describe("the intent, rung and series are the statement row's", () => {
  const cases: [string, unknown][] = [
    ["an intent other than rival or compare", { intent: { name: "notice", target: "ST-W-013", rung: 6 } }],
    ["a rung other than the ask rung", { intent: { name: "rival", target: "ST-W-013", rung: 7 } }],
    ["a series", { intent: { name: "rival", target: "ST-W-013", rung: 6, series: "zone1" } }],
  ];
  for (const [name, input] of cases) {
    it(`${name} is invalid-intent`, async () => {
      const w = await afterARun();
      expect(await w.external.propose(input)).toMatchObject({ ok: false, code: "invalid-intent" });
      expectOneRejection(w, "invalid-intent");
    });
  }

  it("`compare` on a misconception statement is refused: the row poses it as `rival`", async () => {
    const w = await afterARun();
    const r = await w.external.propose({ intent: { name: "compare", target: "ST-W-013", rung: 6 } });
    expect(r).toMatchObject({ ok: false, stage: "statement", code: "not-poseable" });
    expect(r.ok === false && r.reason).toContain("intent rival");
    expectOneRejection(w, "statement-refused");
  });
});

describe("the statement row's own rules bind a proposal", () => {
  it("before the session's first completed run nothing is posed (plan 007 amendment 11), nor during the first run", async () => {
    const w = load({ page: "a2p5", policy: false, statements: true });
    expect(await w.external.propose(RIVAL_13)).toMatchObject({ ok: false, stage: "statement", code: "not-poseable" });
    sparks(w);
    w.ev("SimulationStarted", startPayload(FAIR));
    await w.clock.advance(10_000);
    expect(await w.external.propose(RIVAL_13)).toMatchObject({ ok: false, stage: "statement" });
    expect(posings(w)).toEqual([]);
    expect(w.supports()).toEqual([]);
    const all = rejected(w);
    expect(all.map((e) => e.code)).toEqual(["refused", "refused"]);
    expect(all[0]!.reason).toBe("statement-refused: not-poseable: no run has been completed yet (amendment 11)");
    expect(all[1]!.reason).toMatch(/^statement-refused: not-poseable: (a run is in progress|no run has been completed yet)/);
  });

  it("not while a run is open", async () => {
    const w = await afterARun();
    w.ev("SimulationStarted", startPayload(FAIR));
    await w.clock.advance(1_000);
    expect(await w.external.propose(RIVAL_13)).toMatchObject({ ok: false, code: "not-poseable" });
    expect(rejected(w)[0]!.reason).toBe("statement-refused: not-poseable: a run is in progress");
    expect(posings(w)).toEqual([]);
  });

  it("one posing per page visit, and never one posed before", async () => {
    const w = await afterARun();
    expect(await w.external.propose(RIVAL_13)).toMatchObject({ ok: true });
    await w.clock.advance(10 * 60_000);
    const r = await w.external.propose({ intent: { name: "rival", target: "ST-W-014", rung: 6 } });
    expect(r).toMatchObject({ ok: false, code: "not-poseable" });
    expect(rejected(w)[0]!.reason).toMatch(/^statement-refused: not-poseable: a statement was already posed on this page visit/);
    expect(posings(w).map((p) => p.statementId)).toEqual(["ST-W-013"]);
  });

  it("only a statement of this page whose test is possible here; a knowledge statement only beside a rival posed before", async () => {
    const w = await afterARun();
    // ST-W-003 is a2p3's.
    expect(await w.external.propose({ intent: { name: "rival", target: "ST-W-003", rung: 6 } })).toMatchObject({ ok: false, code: "not-poseable" });
    // ST-W-011 (knowledge, a2p5) needs its rival posed first.
    expect(await w.external.propose({ intent: { name: "compare", target: "ST-W-011", rung: 6 } })).toMatchObject({ ok: false, code: "not-poseable" });
    expect(rejected(w).map((e) => e.reason)).toEqual([
      "statement-refused: not-poseable: ST-W-003 is not a statement of this page (a2p5)",
      "statement-refused: not-poseable: ST-W-011: a knowledge statement is posed only beside a rival already posed",
    ]);
    expect(posings(w)).toEqual([]);
  });

  it("a statement about procedure only after a signalled wish to test (plan 007 amendment 18)", async () => {
    const PROCEDURE = { intent: { name: "rival", target: "ST-W-005", rung: 6 } };
    const w = await afterARun("a2p3");
    expect(await w.external.propose(PROCEDURE)).toMatchObject({ ok: false, code: "not-poseable" });
    expect(rejected(w)[0]!.reason).toBe("statement-refused: not-poseable: ST-W-005: a statement about procedure waits for a signalled wish to test (amendment 18)");
    expect(posings(w)).toEqual([]);
    // A prediction framed in the thinking box on this visit is the signal.
    w.record.append({ kind: "thinking", box: "think", version: 1, previousSeq: null, text: "x", because: "", frame: { variable: "drought", outcome: "spread", direction: "increase" }, evidence: [], ideaSource: "student" });
    expect(await w.external.propose(PROCEDURE)).toMatchObject({ ok: true, statementId: "ST-W-005" });
    expect(posings(w).map((p) => p.statementId)).toEqual(["ST-W-005"]);
  });

  it("the page's budget binds it as every episode: with the interventions spent nothing is posed", async () => {
    const w = await afterARun("a2p5", { extra: { ladder: { budget: { maxInterventionsPerPageVisit: 1 } } } });
    expect(await w.external.propose({ intent: { name: "notice", target: "setup-button", rung: 1 } })).toMatchObject({ ok: true });
    await w.clock.advance(10 * 60_000);
    const r = await w.external.propose(RIVAL_13);
    expect(r).toMatchObject({ ok: false, stage: "statement", code: "budget" });
    expect(rejected(w).map((e) => e.reason)).toEqual([expect.stringMatching(/^statement-refused: budget: /)]);
    expect(posings(w)).toEqual([]);
  });

  it("the quiet interval and an open episode bind it as every episode", async () => {
    const w = await afterARun();
    expect(await w.external.propose({ intent: { name: "notice", target: "setup-button", rung: 1 } })).toMatchObject({ ok: true });
    expect(await w.external.propose(RIVAL_13)).toMatchObject({ ok: false, code: "episode-open" });
    // notice on Setup: rungs 1, 2, 3, then the episode ends timed out (as propose.test.ts waits).
    await w.clock.advance(LADDER_WAIT_MS[1] + LADDER_WAIT_MS[2] + LADDER_WAIT_MS[3] + 1_000);
    expect(w.engine.ladder().open).toBeNull();
    expect(await w.external.propose(RIVAL_13)).toMatchObject({ ok: false, code: "quiet-interval" });
    expect(posings(w)).toEqual([]);
    await w.clock.advance(QUIET);
    expect(await w.external.propose(RIVAL_13)).toMatchObject({ ok: true });
    expect(posings(w).map((p) => p.statementId)).toEqual(["ST-W-013"]);
    expect(rejected(w).map((e) => e.code)).toEqual(["refused", "refused"]);
  });
});

describe("the snapshot carries `ideas` only with a statement table, and no student's words in it", () => {
  it("with the table: `ideas` is in the state, validates against the schema, and holds ids, seqs and readings only", async () => {
    const w = await afterARun();
    await w.external.propose(RIVAL_13);
    const posing = posings(w)[0]!;
    const words = "zebra ".repeat(60).trim();
    w.record.append(wonderDraft(posing, words));
    const s = w.external.snapshot();
    expect(checkSchema(schema, s)).toEqual([]);
    const ideas = s.state!.ideas!;
    expect(Object.keys(ideas).sort()).toEqual(Object.keys(w.engine.state()!.ideas!).sort());
    expect(ideas["MC-W-ball-rolling"]).toEqual({
      status: "observed",
      items: [{ seq: posing.seq + 1, page: "a2p5", assistance: "prompted-content", kind: "response", polarity: "prediction", statementId: "ST-W-013" }],
    });
    // Every string under `ideas` is a node id, a status, a page, a stamp, a kind, a polarity or a statement id.
    const strings: string[] = [];
    const walk = (x: unknown) => {
      if (typeof x === "string") strings.push(x);
      else if (Array.isArray(x)) x.forEach(walk);
      else if (x !== null && typeof x === "object") for (const [k, v] of Object.entries(x)) (strings.push(k), walk(v));
    };
    walk(ideas);
    for (const t of strings) expect(t, t).toMatch(/^([A-Z]+(-[A-Za-z0-9]+)+|status|items|seq|page|assistance|kind|polarity|statementId|observed|not-observed|a2p5|prompted-content|unaided|response|shown-by|prediction|supports|refutes|neither)$/);
    expect(JSON.stringify(ideas)).not.toContain("zebra");
    expect(s.truncatedPaths.some((p) => p.includes("ideas"))).toBe(false);
  });

  it("the schema bites on `ideas`: a text field, an unknown statement id or a long page fails", async () => {
    const w = await afterARun();
    await w.external.propose(RIVAL_13);
    w.record.append(wonderDraft(posings(w)[0]!, "If I x, then y will z because w."));
    const s = w.external.snapshot();
    const item = (s.state!.ideas!["MC-W-ball-rolling"] as unknown as { items: Record<string, unknown>[] }).items[0]!;
    const withItem = (it: Record<string, unknown>) => ({ ...s, state: { ...s.state!, ideas: { ...s.state!.ideas!, "MC-W-ball-rolling": { status: "observed", items: [it] } } } });
    expect(checkSchema(schema, withItem(item))).toEqual([]);
    expect(checkSchema(schema, withItem({ ...item, text: "If I x" })).length).toBeGreaterThan(0);
    expect(checkSchema(schema, withItem({ ...item, statementId: "a student's words" })).length).toBeGreaterThan(0);
    expect(checkSchema(schema, withItem({ ...item, page: "p".repeat(SNAPSHOT_TEXT_MAX + 1) })).length).toBeGreaterThan(0);
    expect(checkSchema(schema, { ...s, state: { ...s.state!, ideas: { "MC-W-ball-rolling": { status: "observed", items: [], note: "x" } } } }).length).toBeGreaterThan(0);
  });

  it("without the table (every caller before M1) the snapshot has no `ideas`, even when the engine has the table", async () => {
    const w = await afterARun();
    expect("ideas" in w.engine.state()!).toBe(true);
    const bare = createExternal({ record: w.record, engine: w.engine, dispatch: () => { throw new Error("no dispatch"); }, now: w.clock.now });
    const s = bare.snapshot();
    expect("ideas" in s.state!).toBe(false);
    expect(checkSchema(schema, s)).toEqual([]);
  });
});

describe("snapshot.schema.json regenerates to identical bytes", () => {
  it("two serialisations of buildSnapshotSchema() are byte-identical, and equal the file on disk", () => {
    const serialise = () => Buffer.from(JSON.stringify(JSON.parse(JSON.stringify(buildSnapshotSchema())), null, 2) + "\n", "utf8");
    const a = serialise();
    const b = serialise();
    expect(a.equals(b)).toBe(true);
    expect(readFileSync(new URL("./snapshot.schema.json", import.meta.url)).equals(a)).toBe(true);
  });
});
