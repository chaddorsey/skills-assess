// Unit C6: the scorer request, the redaction guard, the recorded scorer, and
// that nothing here touches the network. No model is called.
import { mkdtempSync, readFileSync, readdirSync } from "node:fs";
import http from "node:http";
import https from "node:https";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { CRITICAL_THINKING_RUBRIC, type EvidenceEntry } from "@hazbot/contracts";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  CUT_MARKER,
  MAX_EXCERPT_CHARS,
  NOT_ENOUGH_EVIDENCE,
  WITHHELD_MARKER,
  buildScorerRequest,
  createRecordedScorer,
  redactionHits,
  scorerRequestKey,
  type EvidenceItem,
  type Packet,
  type RecordedFixture,
} from "./index";
import { readRecordedFixtures, scorerRequestJson, writeScorerRequest } from "./scorer-fs";

const HERE = dirname(fileURLToPath(import.meta.url));
const FIXTURES = join(HERE, "..", "fixtures", "scorer");
const SESSION = "sess-9f3c-PRIVATE";
const DECOY = "DECOY-MARKER-77d1";
const LOG = "LOG-DATA-MARKER-5a2e";

// ---- The network is made to throw during every test in this file --------------
const calls: string[] = [];
const saved: Record<string, unknown> = {};
beforeEach(() => {
  const g = globalThis as Record<string, unknown>;
  for (const k of ["fetch", "XMLHttpRequest"]) {
    saved[k] = g[k];
    g[k] = () => {
      calls.push(k);
      throw new Error(`${k} was called`);
    };
  }
  for (const [name, mod] of [["http", http], ["https", https]] as const) {
    for (const fn of ["request", "get"] as const) {
      saved[`${name}.${fn}`] = mod[fn];
      (mod as unknown as Record<string, unknown>)[fn] = () => {
        calls.push(`${name}.${fn}`);
        throw new Error(`${name}.${fn} was called`);
      };
    }
  }
});
afterEach(() => {
  const g = globalThis as Record<string, unknown>;
  for (const k of ["fetch", "XMLHttpRequest"]) g[k] = saved[k];
  for (const [name, mod] of [["http", http], ["https", https]] as const) {
    for (const fn of ["request", "get"] as const) (mod as unknown as Record<string, unknown>)[fn] = saved[`${name}.${fn}`];
  }
  expect(calls).toEqual([]);
});

// ---- A hand-made record and packet (invented text) ----------------------------
const e = (x: Record<string, unknown>): EvidenceEntry => ({ at: 1000, rung: "rung-1", ...x }) as unknown as EvidenceEntry;
const record = (over: { t3?: string; t5?: string } = {}): EvidenceEntry[] => [
  e({ seq: 1, kind: "session", sessionId: SESSION }),
  e({ seq: 2, kind: "student-event", log: LOG }),
  e({ seq: 3, kind: "thinking", box: "notes", version: 1, text: over.t3 ?? "The dry zone burned first in my test.", because: "BECAUSE-FIELD" }),
  e({ seq: 4, kind: "thinking", box: "notes", version: 1, text: DECOY, because: "" }),
  e({ seq: 5, kind: "statement", statementId: "s1", posedSeq: 1, response: "wonder", evidence: [], prediction: { text: over.t5 ?? "I think wind will push it east.", frame: null } }),
  e({ seq: 6, kind: "statement", statementId: "s2", posedSeq: 1, response: "agree", evidence: [{ kind: "run", run: 1 }], prediction: null }),
];
const item = (id: string, seqs: [number, ...number[]], sessionId = SESSION): EvidenceItem =>
  ({
    id,
    learner: { id: "learner-a" },
    activity: { sim: "wildfire-model", page: "rung-1" },
    sessionId,
    seqs,
    kind: "tried",
    descriptor: "d",
    assistance: "unaided",
    at: 1000,
    bearsOn: [{ framework: "critical-thinking", indicator: "2.1" }],
  }) as unknown as EvidenceItem;
const packet = (items: EvidenceItem[], indicator: "2.1" | "3.2" = "2.1"): Packet => ({
  learner: { id: "learner-a" },
  scope: { kind: "activity", activity: { sim: "wildfire-model", page: "rung-1" } },
  indicator: { framework: "critical-thinking", indicator },
  items,
});
const recs = (r: EvidenceEntry[] = record()) => [{ sessionId: SESSION, entries: r }];
const P = packet([item("a", [3, 5]), item("b", [6])]);

describe("buildScorerRequest", () => {
  it("holds the rubric's verbatim words for every level of the indicator's parts, and our cues nowhere", () => {
    const r = buildScorerRequest(P, recs(), CRITICAL_THINKING_RUBRIC);
    const parts: string[] = CRITICAL_THINKING_RUBRIC.parts.filter((p) => p.indicator === "2.1").map((p) => p.id);
    const expected = CRITICAL_THINKING_RUBRIC.cells.filter((c) => parts.includes(c.part));
    expect(r.rubric.length).toBe(expected.length);
    expect(r.rubric).toEqual(expected.map((c) => ({ part: c.part, level: c.level, text: c.text })));
    expect(r.ask.levels).toEqual(["Exploring", "Analyzing", "Integrating", "Extending"]);
    expect(r.ask.orElse).toBe("not-enough-evidence");
    expect(JSON.stringify(r)).not.toMatch(/ruleSet|rule-set|cue/i);
  });

  it("holds no session id, and no text from an entry the packet does not cite", () => {
    const json = scorerRequestJson(buildScorerRequest(P, recs(), CRITICAL_THINKING_RUBRIC));
    expect(json).not.toContain(SESSION);
    expect(json).not.toMatch(/sessionId|session/i);
    expect(json).not.toContain(DECOY);
    expect(json).not.toContain(LOG);
    expect(json).not.toContain("BECAUSE-FIELD");
    expect(json).toContain("The dry zone burned first");
    expect(json).toContain("wind will push it east");
  });

  it("reads text only from thinking entries and wonder predictions, each with its sequence number and kind", () => {
    const r = buildScorerRequest(P, recs(), CRITICAL_THINKING_RUBRIC);
    // seq 6 is an agree answer (no prediction): no excerpt. Items cite only 3, 5 and 6.
    expect(r.excerpts.map((x) => [x.record, x.seq, x.entryKind, x.box])).toEqual([
      [1, 3, "thinking", "notes"],
      [1, 5, "statement-prediction", undefined],
    ]);
  });

  it("holds no other learner's data and no name field", () => {
    const r = buildScorerRequest(P, recs(), CRITICAL_THINKING_RUBRIC);
    expect(Object.keys(r)).toEqual(["schema", "framework", "indicator", "learner", "scope", "rubric", "excerpts", "excerptLimit", "redaction", "ask"]);
    expect(r.learner).toBe("learner-a");
    expect(JSON.stringify(r)).not.toMatch(/"name"/);
  });

  it("is byte-identical on two builds", () => {
    const a = scorerRequestJson(buildScorerRequest(P, recs(), CRITICAL_THINKING_RUBRIC));
    const b = scorerRequestJson(buildScorerRequest(P, recs(), CRITICAL_THINKING_RUBRIC));
    expect(a).toBe(b);
    expect(a).not.toMatch(/\d{13}/);
  });

  it("cuts an excerpt at the stated maximum and marks the cut", () => {
    const long = "word ".repeat(400);
    const r = buildScorerRequest(P, recs(record({ t3: long })), CRITICAL_THINKING_RUBRIC);
    const x = r.excerpts[0]!;
    expect(x.cut).toBe(true);
    expect(x.text.endsWith(CUT_MARKER)).toBe(true);
    expect(Array.from(x.text).length).toBe(MAX_EXCERPT_CHARS + CUT_MARKER.length);
    expect(r.excerptLimit).toEqual({ maxChars: MAX_EXCERPT_CHARS, cutMarker: CUT_MARKER });
    expect(r.excerpts[1]!.cut).toBe(false);
  });

  it("refuses the systems profile, and a rubric of another framework", () => {
    const sys: Packet = { ...P, indicator: { framework: "systems-reasoning", indicator: "S1" } };
    expect(() => buildScorerRequest(sys, recs(), CRITICAL_THINKING_RUBRIC)).toThrow(/no levels/);
    expect(() => buildScorerRequest(P, recs(), { ...CRITICAL_THINKING_RUBRIC, framework: "other" })).toThrow(/rubric is of/);
  });

  it("matches items to records by session, numbering records by first appearance", () => {
    const other = [e({ seq: 1, kind: "session", sessionId: "s2" }), e({ seq: 2, kind: "thinking", box: "notes", version: 1, text: "Second record words.", because: "" })];
    const p = packet([item("a", [3]), item("b", [2], "s2")]);
    const r = buildScorerRequest(p, [...recs(), { sessionId: "s2", entries: other }], CRITICAL_THINKING_RUBRIC);
    expect(r.excerpts.map((x) => [x.record, x.seq])).toEqual([[1, 3], [2, 2]]);
    expect(JSON.stringify(r)).not.toContain("s2\"");
  });
});

describe("the redaction guard", () => {
  it("finds an email address, a phone-like digit run and a line beginning 'my name is'", () => {
    expect(redactionHits("write to kim@example.org please")).toEqual(["email-address"]);
    expect(redactionHits("call 555 123 4567 now")).toEqual(["phone-like-digit-run"]);
    expect(redactionHits("It burned.\nMy name is Sam and I tried it")).toEqual(["line-begins-my-name-is"]);
  });
  it("passes ordinary words and short numbers", () => {
    expect(redactionHits("Run 2 had wind at 12 and the dry zone burned in 30 steps.")).toEqual([]);
  });
  it("withholds a hit, replaces it by the marker, and records that in the request", () => {
    const r = buildScorerRequest(P, recs(record({ t3: "email me at kim@example.org" })), CRITICAL_THINKING_RUBRIC);
    expect(r.excerpts[0]).toMatchObject({ seq: 3, text: WITHHELD_MARKER, withheld: true, cut: false });
    expect(r.redaction.withheldCount).toBe(1);
    expect(JSON.stringify(r)).not.toContain("kim@example.org");
    expect(buildScorerRequest(P, recs(), CRITICAL_THINKING_RUBRIC).redaction.withheldCount).toBe(0);
  });
  it("replaces a typed name by the name marker (unit C14, replacing C6's 'a typed name is not detected')", () => {
    const r = buildScorerRequest(P, recs(record({ t3: "I am Alexandra and I tried it" })), CRITICAL_THINKING_RUBRIC);
    expect(r.excerpts[0]!.withheld).toBe(false);
    expect(r.excerpts[0]!.text).toBe("[name withheld] and I tried it");
    expect(r.excerpts[0]!.nameSpans).toBe(1);
    expect(r.redaction.note).toMatch(/not sufficient by itself for sending text to a hosted model/);
  });
});

describe("writeScorerRequest", () => {
  it("writes the request as pretty JSON that reads back equal, holding no session id", () => {
    const dir = mkdtempSync(join(tmpdir(), "scorer-"));
    const r = buildScorerRequest(P, recs(), CRITICAL_THINKING_RUBRIC);
    const path = writeScorerRequest(r, dir);
    const text = readFileSync(path, "utf8");
    expect(text).toBe(scorerRequestJson(r));
    expect(text.startsWith("{\n  \"schema\"")).toBe(true);
    expect(JSON.parse(text)).toEqual(r);
    expect(path).not.toContain(SESSION);
    expect(readdirSync(dir)).toHaveLength(1);
  });
});

describe("the recorded scorer", () => {
  const fixtures = readRecordedFixtures(FIXTURES);
  const scorer = createRecordedScorer(fixtures);

  it("has hand-written fixtures, and returns a canned level and justification for a known request", async () => {
    expect(fixtures.length).toBeGreaterThanOrEqual(2);
    const r = buildScorerRequest(P, recs(), CRITICAL_THINKING_RUBRIC);
    expect(scorerRequestKey(r)).toBe("critical-thinking|2.1|learner-a|1:3,1:5");
    const res = await scorer.score(r);
    expect(res.level).toBe("Analyzing");
    expect(res.justification).toMatch(/Invented example/);
  });

  it("returns not-enough-evidence, saying no recorded result exists, for an unknown request", async () => {
    const r = buildScorerRequest(packet([item("z", [3])]), recs(), CRITICAL_THINKING_RUBRIC);
    const res = await scorer.score(r);
    expect(res.level).toBe(NOT_ENOUGH_EVIDENCE);
    expect(res.justification).toMatch(/No recorded result exists/);
  });

  it("refuses a fixture with a missing or blank justification, an unknown level, or a framework without levels", () => {
    const base: RecordedFixture = { framework: "critical-thinking", indicator: "2.1", learner: "x", excerpts: [], result: { level: "Analyzing", justification: "ok" } };
    expect(() => createRecordedScorer([{ ...base, result: { level: "Analyzing" } as never }])).toThrow(/justification/);
    expect(() => createRecordedScorer([{ ...base, result: { level: "Analyzing", justification: "   " } }])).toThrow(/justification/);
    expect(() => createRecordedScorer([{ ...base, result: { level: "Mastering", justification: "ok" } }])).toThrow(/not a level/);
    expect(() => createRecordedScorer([{ ...base, framework: "systems-reasoning", indicator: "S1" }])).toThrow(/no levels/);
    expect(() => createRecordedScorer([base, base])).toThrow(/share the key/);
  });

  it("can never give a level to a systems-reasoning request", async () => {
    const r = { ...buildScorerRequest(P, recs(), CRITICAL_THINKING_RUBRIC), framework: "systems-reasoning" } as never;
    await expect(scorer.score(r)).rejects.toThrow(/no levels/);
  });
});

describe("no network", () => {
  it("the guards in this file are live: a call would throw and be counted", () => {
    expect(() => (globalThis as unknown as { fetch: () => void }).fetch()).toThrow(/fetch was called/);
    expect(() => (http as unknown as { request: () => void }).request()).toThrow(/http.request was called/);
    calls.length = 0;
  });

  it("no package source file imports a network module or calls fetch", () => {
    const self = fileURLToPath(import.meta.url);
    const files: string[] = [];
    const walk = (d: string): void => {
      for (const x of readdirSync(d, { withFileTypes: true })) {
        const p = join(d, x.name);
        if (x.isDirectory()) walk(p);
        else if (/\.(ts|tsx|mts|js|mjs)$/.test(x.name)) files.push(p);
      }
    };
    walk(HERE);
    // Built from pieces so that this file's own text holds none of them.
    const banned = ["node:" + "http", "node:" + "https", "node:" + "net", "node:" + "dgram", "und" + "ici", "fet" + "ch("];
    const bare = ["h" + "ttp", "h" + "ttps", "n" + "et"].map((m) => new RegExp(`from\\s*["'](${m})["']`));
    const hits = files
      .filter((f) => f !== self)
      .flatMap((f) => {
        const t = readFileSync(f, "utf8");
        return [...banned.filter((b) => t.includes(b)), ...bare.filter((re) => re.test(t)).map(String)].map((b) => `${f}: ${b}`);
      });
    expect(files.length).toBeGreaterThan(5);
    expect(hits).toEqual([]);
  });
});
