// Plan Unit E8: the snapshot an external source reads — plain JSON, versioned,
// validated against the checked-in schema, no identifier, no string over 280.
import { readFileSync, writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { SNAPSHOT_RECENT_MAX, SNAPSHOT_TEXT_MAX, SNAPSHOT_VERSION, type EngineSnapshot } from "@hazbot/contracts";
import { FIXTURE_NAMES } from "../../../../../fixtures/wildfire-model/engine/generate";
import { parseJsonl } from "../../evidence/export";
import { createLadder } from "../ladder/index";
import { deriveFacts } from "../facts/index";
import { deriveState } from "../state/index";
import schema from "./snapshot.schema.json";
import { checkSchema } from "./schema-check";
import { cut, buildSnapshot, truncateStrings } from "./snapshot";
import { SNAPSHOT_FIELDS, buildSnapshotSchema } from "./snapshot-schema";
import { FAIR, RESULTS, guardNetwork, load, runFor, sparks, type World } from "./world.testkit";

guardNetwork();

const { FLAT_1, MEDIUM } = RESULTS;
const SCHEMA_PATH = new URL("./snapshot.schema.json", import.meta.url);

// Keys that would identify a person or an account. None may appear anywhere.
const IDENTIFYING = /^(name|first_?name|last_?name|full_?name|display_?name|user_?name|username|e-?mail|student_?id|user_?id|account_?id|login|phone|address)$/i;
const identifyingKeys = (x: unknown, at = "$"): string[] => {
  if (Array.isArray(x)) return x.flatMap((v, i) => identifyingKeys(v, `${at}[${i}]`));
  if (x !== null && typeof x === "object") {
    return Object.entries(x).flatMap(([k, v]) => [...(IDENTIFYING.test(k) ? [`${at}.${k}`] : []), ...identifyingKeys(v, `${at}.${k}`)]);
  }
  return [];
};
const longStrings = (x: unknown, at = "$"): string[] => {
  if (typeof x === "string") return x.length > SNAPSHOT_TEXT_MAX ? [at] : [];
  if (Array.isArray(x)) return x.flatMap((v, i) => longStrings(v, `${at}[${i}]`));
  if (x !== null && typeof x === "object") return Object.entries(x).flatMap(([k, v]) => longStrings(v, `${at}.${k}`));
  return [];
};

const think = (w: World, text: string, because = "") =>
  w.record.append({ kind: "thinking", box: "think", version: 1, previousSeq: null, text, because, frame: null, evidence: [], ideaSource: "student" });

async function afterAFairRun(): Promise<World> {
  const w = load({ policy: false });
  sparks(w);
  await runFor(w, FAIR, [FLAT_1, MEDIUM]);
  await w.clock.advance(300);
  return w;
}

describe("the schema", () => {
  it("is generated from the table, and the checked-in file is exactly that (regenerate with HAZBOT_WRITE_SCHEMA=1)", () => {
    const built = JSON.parse(JSON.stringify(buildSnapshotSchema()));
    if (process.env.HAZBOT_WRITE_SCHEMA === "1") writeFileSync(SCHEMA_PATH, JSON.stringify(built, null, 2) + "\n");
    expect(JSON.parse(readFileSync(SCHEMA_PATH, "utf8"))).toEqual(built);
    expect(schema).toEqual(built);
    expect(schema.$schema).toBe("https://json-schema.org/draft/2020-12/schema");
    expect(schema.required).toEqual(SNAPSHOT_FIELDS.map((f) => f.key));
  });

  it("the checker bites: an extra key, a missing key, a wrong value and a long string all fail", async () => {
    const w = await afterAFairRun();
    const good = w.external.snapshot();
    expect(checkSchema(schema, good)).toEqual([]);
    expect(checkSchema(schema, { ...good, extra: 1 }).join()).toContain("unknown key extra");
    const { budget: _b, ...without } = good;
    expect(checkSchema(schema, without).join()).toContain("missing budget");
    expect(checkSchema(schema, { ...good, schemaVersion: 2 }).join()).toContain("must be 1");
    expect(checkSchema(schema, { ...good, page: { ...good.page, inquiry: "guessing" } }).join()).toContain("page.inquiry");
    const long = { ...good, facts: { ...good.facts, thinking: { text: "x".repeat(281) } } };
    expect(checkSchema(schema, long).join()).toContain("281 characters");
    expect(checkSchema(schema, { ...good, facts: { runs: [] } }).join()).toContain("missing");
    expect(checkSchema({ type: "string", pattern: "x" }, "x").join()).toContain("does not know");
  });
});

describe("a snapshot", () => {
  it("round-trips through JSON unchanged, validates against the checked-in schema, and carries the version", async () => {
    const w = await afterAFairRun();
    const s = w.external.snapshot();
    expect(JSON.parse(JSON.stringify(s))).toEqual(s);
    expect(checkSchema(schema, s)).toEqual([]);
    expect(s.schemaVersion).toBe(SNAPSHOT_VERSION);
    expect(Object.keys(s)).toEqual(SNAPSHOT_FIELDS.map((f) => f.key));
    expect(s).toMatchObject({
      page: { rung: "a2p3", inquiry: "causal", supported: true },
      budget: { interventionsRemaining: 6, interventionsStarted: 0, maxInterventions: 6, runInProgress: false },
      openEpisode: null,
      openQuestion: null,
      truncatedPaths: [],
    });
    expect(s.facts!.runs).toHaveLength(1);
    expect(s.state!.inquiry).toBe("causal");
    expect(s.menu.intents).toContain("notice");
    expect(s.menu.targets).toContain("graph-tab");
    expect(s.menu.rungs).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
  });

  it("is the same twice in a row when nothing happened (a pure reading of the record)", async () => {
    const w = await afterAFairRun();
    expect(w.external.snapshot()).toEqual(w.external.snapshot());
  });

  it("holds no name or account identifier: no key is named like one, in any fixture or in a live engine", async () => {
    const w = await afterAFairRun();
    think(w, "I think drier land burns faster", "from the picture");
    expect(identifyingKeys(w.external.snapshot())).toEqual([]);
    // And over every engine fixture's facts and state, the whole shape.
    for (const name of FIXTURE_NAMES) {
      const entries = parseJsonl(readFileSync(new URL(`../../../../../fixtures/wildfire-model/engine/${name}.jsonl`, import.meta.url), "utf8"));
      const facts = deriveFacts(entries, "a2p3");
      const state = deriveState(entries, facts, "a2p3");
      const ladder = createLadder({ dispatch: () => { throw new Error("no"); }, append: () => { throw new Error("no"); }, now: () => 0, schedule: () => () => undefined, history: entries });
      const s = buildSnapshot({ now: 1, page: "a2p3", supported: true, facts, state, ladder: ladder.state(), questionsAsked: 0, openQuestion: null, entries });
      expect(identifyingKeys(s), name).toEqual([]);
      expect(checkSchema(schema, s), name).toEqual([]);
      expect(JSON.parse(JSON.stringify(s)), name).toEqual(s);
    }
    // The check bites.
    expect(identifyingKeys({ a: [{ studentId: 1 }], b: { Email: "x" }, c: { userName: "y" }, d: { name: "z" } }).length).toBe(4);
  });

  it("cuts student text over 280 characters, with `truncated: true` beside it, and never drops the fact that text exists", async () => {
    const w = await afterAFairRun();
    const text = "A".repeat(100) + "B".repeat(500);
    const because = "because ".repeat(100);
    think(w, text, because);
    const s = w.external.snapshot();
    const t = s.facts!.thinking.think as unknown as Record<string, unknown>;
    expect(t.text).toBe(text.slice(0, SNAPSHOT_TEXT_MAX));
    expect((t.text as string).length).toBe(SNAPSHOT_TEXT_MAX);
    expect(t.textTruncated).toBe(true);
    expect((t.because as string).length).toBe(SNAPSHOT_TEXT_MAX);
    expect(t.becauseTruncated).toBe(true);
    // The learner state carries the claim's text too.
    const claim = (s.state!.claim as unknown as { current: Record<string, unknown> }).current;
    expect((claim.text as string).length).toBe(SNAPSHOT_TEXT_MAX);
    expect(claim.textTruncated).toBe(true);
    expect(s.truncatedPaths).toEqual(expect.arrayContaining(["$.facts.thinking.think.text", "$.facts.thinking.think.because", "$.state.claim.current.text"]));
    // Nothing over the limit anywhere, and the schema agrees.
    expect(longStrings(s)).toEqual([]);
    expect(checkSchema(schema, s)).toEqual([]);
    // Text within the limit is not marked, and is not cut.
    const w2 = await afterAFairRun();
    think(w2, "short idea");
    const t2 = w2.external.snapshot().facts!.thinking.think as unknown as Record<string, unknown>;
    expect(t2.text).toBe("short idea");
    expect("textTruncated" in t2).toBe(false);
    expect(w2.external.snapshot().truncatedPaths).toEqual([]);
  });

  it("an answer to a question is not in the snapshot at all: facts and state carry only the entries' seqs", async () => {
    const w = load({ policy: true });
    sparks(w);
    await runFor(w, { sparks: FAIR.sparks }, [FLAT_1, FLAT_1]);
    await w.clock.advance(300);
    const q = w.of("elicitation")[0]!;
    w.record.append({ kind: "elicitation", questionId: q.questionId, format: "statements", question: q.question, response: { choice: null, text: "zebra ".repeat(100) }, assistance: "prompted-neutral", supportSeq: null });
    const s = w.external.snapshot();
    expect(JSON.stringify(s)).not.toContain("zebra");
    expect(s.facts!.elicitations).toMatchObject([{ questionId: q.questionId, answeredSeq: expect.any(Number) }]);
    expect(longStrings(s)).toEqual([]);
  });

  it("lists the open episode, the open question and the recent decisions of the page", async () => {
    const w = load({ policy: false });
    await w.external.propose({ intent: { name: "notice", target: "setup-button", rung: 1 } });
    const s = w.external.snapshot();
    expect(s.openEpisode).toMatchObject({ intent: "notice", target: "setup-button", source: "model", startRung: 1, rung: 1 });
    expect(s.recentDecisions).toMatchObject([{ kind: "support", intent: "notice", target: "setup-button", ladderRung: 1, source: "model" }]);
    expect(s.budget.interventionsRemaining).toBe(5);
    await w.external.propose({ intent: { name: "notice", target: "setup-button", rung: 1 } });
    expect(w.external.snapshot().recentDecisions.at(-1)).toMatchObject({ kind: "refused", intent: "notice", reason: "episode-open" });
  });

  it("lists at most the ten most recent decisions, oldest first", async () => {
    const w = load({ policy: false });
    for (let i = 0; i < 14; i++) await w.external.propose({ intent: { name: "holdBack", target: "burned-region", rung: 0 } });
    const d = w.external.snapshot().recentDecisions;
    expect(d).toHaveLength(SNAPSHOT_RECENT_MAX);
    expect(d.map((x) => x.seq)).toEqual([...d.map((x) => x.seq)].sort((a, b) => a - b));
  });

  it("on a page the policy does not support, facts and state are null and the snapshot still validates", () => {
    const w = load({ policy: false, page: "a1p1" });
    const s = w.external.snapshot();
    expect(s).toMatchObject({ page: { rung: "a1p1", inquiry: null, supported: false }, facts: null, state: null });
    expect(checkSchema(schema, s)).toEqual([]);
  });

  it("is typed as EngineSnapshot", async () => {
    const w = await afterAFairRun();
    const s: EngineSnapshot = w.external.snapshot();
    expect(s.budget.interventionsRemaining).toBe(6);
  });
});

describe("truncation", () => {
  it("cuts without splitting a surrogate pair", () => {
    const s = "a".repeat(279) + "😀" + "tail";
    expect(cut(s, 280)).toBe("a".repeat(279));
    expect(cut("short", 280)).toBe("short");
  });
  it("marks a long string inside an array by index, beside the array", () => {
    const paths: string[] = [];
    const out = truncateStrings({ notes: ["ok", "y".repeat(300)], nested: { deep: "w".repeat(300) } }, 280, paths) as Record<string, unknown>;
    expect(out.notesTruncatedAt).toEqual([1]);
    expect((out.notes as string[])[1]!.length).toBe(280);
    expect((out.nested as Record<string, unknown>).deepTruncated).toBe(true);
    expect(paths).toEqual(["$.notes[1]", "$.nested.deep"]);
  });
  it("does not mutate its input", () => {
    const input = { a: "q".repeat(300) };
    truncateStrings(input, 280, []);
    expect(input.a.length).toBe(300);
  });
});
