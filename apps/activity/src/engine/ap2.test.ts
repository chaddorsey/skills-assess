// Plan 020, unit AP2 (WF2's follow-up F1; docs/completion/020-AP2.md): the approved W-EN-W words (D1-D3; the owner's
// decisions review, round 2, 2026-12-09) wired into the causal policy through PolicyContext.acrossRunWords, on the wind
// page (a2p4, target wind speed compared between runs), on synthetic records only.
//  - row 2 speaks there only with its tell given and only on a run whose wind did not change; its tell is D1;
//  - row 3 asks D2 and stops at rung 6 (no rung-7 reason after a timed-out question);
//  - row 4 climbs to rung 6 and asks D3;
//  - without the words (every caller before AP2) each row is exactly as WF1 left it;
//  - features/engine-words.ts gives the three approved sentences, and leaves out a draft row even with drafts=1.
import { describe, expect, it } from "vitest";
import { WILDFIRE_ENGINE_DRAFT_WORDS, type EvidenceEntry } from "@hazbot/contracts";
import { deriveFacts } from "./facts/index";
import { candidates, policySignals, whyNot, type AcrossRunWords, type Decision, type RowNumber } from "./policy/causal";
import { WORDS } from "./policy/words";
import { deriveState } from "./state/index";
import { acrossRunWordsFor } from "../features/engine-words";
import { DEFAULT_ZONE, RESULTS, Session, SPARK_A, SPARK_B, type Zone } from "../../../../fixtures/wildfire-model/engine/generate";

const { FLAT_1, FLAT_2, MEDIUM, WINDY } = RESULTS;
const MEDIUM_ZONE: Zone = ["Plains", "Shrub", "Medium Drought"];
const WIND = "a2p4";
const D1 = "Both runs had the same wind, so nothing about the wind could make the fires differ.";
const D2 = "These two runs differ in more than one way. What do you think changed the fire?";
const D3 = "How does this graph differ from your last run's? What does that tell you about the wind?";
const WORDS_ON: AcrossRunWords = { row2Tell: D1, row3Ask: D2, row4Ask: D3 };
// Plan 020, "The owner approves row 5's runs wording on a2p4 (2026-12-11, verbatim)" (unit WF6, added): row 5's run ask.
const ROW5_RUNS = "Look at how each run burned. Does this change what you think?";

const ctxOf = (entries: readonly EvidenceEntry[], words?: AcrossRunWords, later = 1_000) => {
  const facts = deriveFacts(entries, WIND);
  const state = deriveState(entries, facts, WIND);
  return { facts, state, ctx: { now: entries.at(-1)!.at + later, signals: policySignals(entries, WIND), ...(words ? { acrossRunWords: words } : {}) } };
};
const rows = (entries: readonly EvidenceEntry[], words?: AcrossRunWords, later?: number): Decision[] => {
  const { facts, state, ctx } = ctxOf(entries, words, later);
  return candidates(facts, state, ctx);
};
// The inspector's reason agrees with the row: null exactly when the row produces a decision.
const agrees = (entries: readonly EvidenceEntry[], words: AcrossRunWords | undefined, row: RowNumber, later?: number) => {
  const { facts, state, ctx } = ctxOf(entries, words, later);
  expect(whyNot(row, facts, state, ctx) === null).toBe(candidates(facts, state, ctx).some((d) => d.row === row));
};
const ask = (s: Session, answer: string) => {
  const q = { kind: "elicitation", questionId: "causal.trying.x", format: "short-question", question: WORDS.row2.question.text, assistance: "prompted-neutral", supportSeq: null } as const;
  s.record.append({ ...q, response: null });
  s.record.append({ ...q, response: { choice: answer, text: null } });
};

// Wind 0 both runs, the second spark moved: back at the starting state, not a fair test, the wind unchanged.
const windUnchanged = () => new Session("ap2-r2", WIND).run({ sparks: [SPARK_A, SPARK_B] }, [FLAT_1, FLAT_2]).run({ sparks: [SPARK_A, { ...SPARK_B, x: 0.8 }] }, [FLAT_1, FLAT_2]);
// 20 mph, then back to 0 with the spark moved: the wind changed (WF1's case).
const windChanged = () => new Session("ap2-r2c", WIND).run({ sparks: [SPARK_A, SPARK_B], mph: 20 }, [WINDY, WINDY]).run({ sparks: [SPARK_A, { ...SPARK_B, x: 0.8 }] }, [FLAT_1, FLAT_2]);
// Wind and drought changed together.
const confounded = () => new Session("ap2-r3", WIND).run({ sparks: [SPARK_A, SPARK_B] }, [FLAT_1, FLAT_2]).run({ zones: [DEFAULT_ZONE, MEDIUM_ZONE], sparks: [SPARK_A, SPARK_B], mph: 20 }, [WINDY, MEDIUM]);
// The intended path: 0 then 20 mph, the sparks in place (fair, a large fire, graph never opened).
const fair = () => new Session("ap2-r4", WIND).run({ sparks: [SPARK_A, SPARK_B] }, [FLAT_1, FLAT_2]).run({ sparks: [SPARK_A, SPARK_B], mph: 20 }, [WINDY, WINDY]);

describe("AP2: row 2 on the wind page", () => {
  it("with D1 given, asks its question on a run that kept the wind unchanged; 'find-out' names the gap with D1 as the tell", () => {
    const s = windUnchanged();
    const f = deriveFacts(s.entries(), WIND);
    expect(f.runs[1]).toMatchObject({ atStartingState: true, fairTest: { targetVaried: false, fair: false } });
    expect(rows(s.entries(), WORDS_ON).filter((d) => d.row === 2).map((d) => d.intent)).toEqual(["elicit"]);
    agrees(s.entries(), WORDS_ON, 2);
    ask(s, "find-out");
    const d = rows(s.entries(), WORDS_ON).find((x) => x.row === 2)!;
    expect([d.intent, d.startRung, d.ceiling, d.words]).toEqual(["nameGap", 6, 7, { ask: WORDS.row2.nameGapAsk, tell: D1 }]);
    agrees(s.entries(), WORDS_ON, 2);
  });

  it("is silent on a run that changed the wind, and says why", () => {
    const s = windChanged();
    expect(deriveFacts(s.entries(), WIND).runs[1]).toMatchObject({ atStartingState: true, fairTest: { targetVaried: true, fair: false } });
    expect(rows(s.entries(), WORDS_ON).some((d) => d.row === 2)).toBe(false);
    const { facts, state, ctx } = ctxOf(s.entries(), WORDS_ON);
    expect(whyNot(2, facts, state, ctx)).toMatch(/run 2 changed it from the run before; row 2's words fit only a run that kept it unchanged/);
    agrees(s.entries(), WORDS_ON, 2);
  });

  it("without D1 (no words given, or only the others), silent as WF1 left it", () => {
    for (const w of [undefined, { row3Ask: D2, row4Ask: D3 }]) {
      expect(rows(windUnchanged().entries(), w).some((d) => d.row === 2)).toBe(false);
      const { facts, state, ctx } = ctxOf(windUnchanged().entries(), w);
      expect(whyNot(2, facts, state, ctx)).toMatch(/row 2 has no words for it \(plan 020 WF1\)/);
    }
  });
});

describe("AP2: row 3 on the wind page", () => {
  it("with D2 given, asks D2 at rung 6, ceiling 6", () => {
    const s = confounded();
    const d = rows(s.entries(), WORDS_ON).filter((x) => x.row === 3);
    expect(d.map((x) => [x.intent, x.target, x.startRung, x.ceiling, x.words])).toEqual([["compare", "setup-button", 6, 6, { ask: D2 }]]);
    agrees(s.entries(), WORDS_ON, 3);
  });

  it("stops at rung 6: after the question times out, no rung-7 reason (its tell speaks of zones)", () => {
    const s = confounded();
    const sup = s.record.append({ kind: "support", intent: "compare", target: "setup-button", ladderRung: 6, source: "rules" });
    s.record.append({ kind: "uptake", supportSeq: sup.seq, outcome: "timed-out" });
    expect(rows(s.entries(), WORDS_ON).some((d) => d.row === 3)).toBe(false);
    const { facts, state, ctx } = ctxOf(s.entries(), WORDS_ON);
    expect(whyNot(3, facts, state, ctx)).toMatch(/stops at rung 6 \(plan 020 AP2\)/);
    agrees(s.entries(), WORDS_ON, 3);
  });

  it("without D2, silent as WF1 left it", () => {
    expect(rows(confounded().entries()).some((d) => d.row === 3)).toBe(false);
    expect(rows(confounded().entries(), { row2Tell: D1, row4Ask: D3 }).some((d) => d.row === 3)).toBe(false);
  });
});

describe("AP2: row 4 on the wind page", () => {
  it("with D3 given, the episode climbs to rung 6 and asks D3", () => {
    const d = rows(fair().entries(), WORDS_ON);
    expect(d.map((x) => [x.row, x.intent, x.target, x.startRung, x.ceiling, x.words])).toEqual([[4, "notice", "graph-tab", 1, 6, { ask: D3 }]]);
  });

  it("without D3, wordless to rung 5, as WF1 left it", () => {
    for (const w of [undefined, { row2Tell: D1, row3Ask: D2 }]) {
      const d = rows(fair().entries(), w);
      expect(d.map((x) => [x.row, x.ceiling])).toEqual([[4, 5]]);
      expect(d[0]!.words).toBeUndefined();
    }
  });
});

describe("AP2: a zone page is untouched by the words", () => {
  it("a2p3 (drought): the same decisions with and without acrossRunWords", () => {
    const s = new Session("ap2-a2p3", "a2p3").run({ sparks: [SPARK_A, SPARK_B] }, [FLAT_1, FLAT_2]);
    const at = (w?: AcrossRunWords) => {
      const facts = deriveFacts(s.entries(), "a2p3");
      const state = deriveState(s.entries(), facts, "a2p3");
      return candidates(facts, state, { now: s.entries().at(-1)!.at + 1_000, signals: policySignals(s.entries(), "a2p3"), ...(w ? { acrossRunWords: w } : {}) });
    };
    expect(at(WORDS_ON)).toEqual(at());
    expect(at().length).toBeGreaterThan(0);
  });
});

describe("AP2: features/engine-words.ts", () => {
  // Plan 024, round 4, WF-a2p4 (unit AP4, named edit; was "gives the three approved sentences" and toEqual(WORDS_ON)):
  // W-EN-W-row2-ask-a2p4 is approved (draft A), so the page now gives it too, as row2Ask.
  // Plan 020, "The owner approves row 5's runs wording on a2p4 (2026-12-11, verbatim)" (unit WF6, named edit; was "gives
  // the four approved sentences ..." without row5Ask): W-EN-W-row5-ask-a2p4 is approved (draft A), so the page gives it too.
  it("gives the five approved sentences (D2 in the owner's words; plan 024 AP4: and row 2's run ask; plan 020 WF6: and row 5's run ask), with or without drafts=1", () => {
    for (const search of ["?sim=wildfire-model&page=a2p4&engine=causal", "?engine=causal&drafts=1"]) expect(acrossRunWordsFor(search)).toEqual({ ...WORDS_ON, row2Ask: "Take a look at how each run was set up. What do you notice?", row5Ask: ROW5_RUNS });
    // Plan 020, round 3, WF-a2p4 (named edit; docs/completion/020-SM1.md; was ["approved", "approved", "approved"]): unit
    // SM1's draft row W-EN-W-row2-ask-a2p4 is fourth; a draft, it is left out above (WORDS_ON unchanged).
    expect(WILDFIRE_ENGINE_DRAFT_WORDS.map((r) => [r.id, r.status])).toEqual([
      ["W-EN-W-row2-tell-a2p4", "approved"],
      ["W-EN-W-row3-ask-runs", "approved"],
      ["W-EN-W-row4-ask-runs", "approved"],
      // Plan 024, round 4, WF-a2p4 (unit AP4, named edit; was "draft"): approved, draft A as drafted.
      ["W-EN-W-row2-ask-a2p4", "approved"],
      // Plan 020, "The owner approves building WF4's recommended package" (unit WF5, named edit; docs/completion/020-WF5.md;
      // was the four rows above only): WF5's run-worded row-5 ask.
      // Plan 020, "The owner approves row 5's runs wording on a2p4 (2026-12-11, verbatim)" (unit WF6, named edit; was
      // "draft"): approved, draft A as drafted ("A is good, yes.").
      ["W-EN-W-row5-ask-a2p4", "approved"],
    ]);
  });

  it("leaves out a draft row, even with drafts=1 (the engine's card cannot mark a draft), and throws on a missing row", () => {
    const rows = WILDFIRE_ENGINE_DRAFT_WORDS.map((r) => (r.id === "W-EN-W-row3-ask-runs" ? { ...r, status: "draft" as const } : r));
    // Plan 024, round 4, WF-a2p4 (unit AP4, named edit; was { row2Tell: D1, row4Ask: D3 }): and the approved row2Ask.
    // Plan 020 WF6 (named edit; was the three keys without row5Ask): and the approved row5Ask.
    expect(acrossRunWordsFor("?drafts=1", rows)).toEqual({ row2Tell: D1, row4Ask: D3, row2Ask: "Take a look at how each run was set up. What do you notice?", row5Ask: ROW5_RUNS });
    expect(() => acrossRunWordsFor("", rows.slice(1))).toThrow(/no wording row W-EN-W-row2-tell-a2p4/);
  });
});

// Plan 020, round 3, WF-a2p4 (unit SM1, added; docs/completion/020-SM1.md): row 2's ask on the wind page in words about
// runs, a DRAFT row wired as D1-D3 were: the engine asks it only when it is given, and the page gives it only approved.
// Plan 024, round 4, WF-a2p4 (unit AP4, named edit; was "..., a draft)"): approved.
describe("SM1: row 2's run-worded ask on the wind page (W-EN-W-row2-ask-a2p4, approved by plan 024 AP4)", () => {
  const ASK = "Take a look at how each run was set up. What do you notice?";
  // Plan 024, round 4, WF-a2p4 (unit AP4, named edit; was "the draft row's words" and status "draft"): approved as drafted.
  it("the row's words (approved, plan 024 AP4): short, no row-2 forbidden word, about runs, no zone", () => {
    const r = WILDFIRE_ENGINE_DRAFT_WORDS.find((x) => x.id === "W-EN-W-row2-ask-a2p4")!;
    expect([r.status, r.text]).toEqual(["approved", ASK]);
    expect(ASK).not.toMatch(/zone|wind|test|compare|experiment|control|variable/i);
  });
  // Plan 024, round 4, WF-a2p4 (unit AP4, named edit; was: the generated table left it out, and an approved copy gave
  // it): the generated table now gives it, with or without drafts=1; a copy returned to draft leaves it out, as before.
  it("given to the engine now that it is approved, with or without drafts=1; left out when a draft", () => {
    // Plan 020 WF6 (named edit; was { ...WORDS_ON, row2Ask: ASK }): the page also gives the approved row5Ask now.
    for (const search of ["?sim=wildfire-model&page=a2p4&engine=causal", "?engine=causal&drafts=1"]) expect(acrossRunWordsFor(search)).toEqual({ ...WORDS_ON, row2Ask: ASK, row5Ask: ROW5_RUNS });
    const draft = WILDFIRE_ENGINE_DRAFT_WORDS.map((r) => (r.id === "W-EN-W-row2-ask-a2p4" ? { ...r, status: "draft" as const } : r));
    for (const search of ["", "?drafts=1"]) expect(acrossRunWordsFor(search, draft)).not.toHaveProperty("row2Ask");
  });
  it("given, 'find-out' on a2p4 asks it in place of the zone ask (tell D1 unchanged); not given, the approved zone ask", () => {
    const s = windUnchanged();
    ask(s, "find-out");
    const words = (w: AcrossRunWords) => rows(s.entries(), w).find((x) => x.row === 2)!.words;
    expect(words({ ...WORDS_ON, row2Ask: ASK })).toEqual({ ask: ASK, tell: D1 });
    expect(words(WORDS_ON)).toEqual({ ask: WORDS.row2.nameGapAsk, tell: D1 });
    agrees(s.entries(), { ...WORDS_ON, row2Ask: ASK }, 2);
  });
  // Plan 024, round 4, WF-a2p4 (unit AP4, added): the words the page hands the engine (features/engine.ts passes
  // acrossRunWordsFor(pageSearch()) as acrossRunWords) now make row 2 ask the run sentence on a2p4, not the zone one.
  it("plan 024 AP4: with the page's own words (acrossRunWordsFor), 'find-out' on a2p4 asks the approved run sentence", () => {
    const s = windUnchanged();
    ask(s, "find-out");
    const pageWords = acrossRunWordsFor("?sim=wildfire-model&page=a2p4&engine=causal");
    expect(rows(s.entries(), pageWords).find((x) => x.row === 2)!.words).toEqual({ ask: ASK, tell: D1 });
    expect(ASK).not.toBe(WORDS.row2.nameGapAsk);
    agrees(s.entries(), pageWords, 2);
  });
  it("a zone page (a2p3) ignores it", () => {
    const s = new Session("sm1-a2p3", "a2p3").run({ sparks: [SPARK_A, SPARK_B] }, [FLAT_1, FLAT_2]);
    const at = (w?: AcrossRunWords) => {
      const facts = deriveFacts(s.entries(), "a2p3");
      return candidates(facts, deriveState(s.entries(), facts, "a2p3"), { now: s.entries().at(-1)!.at + 1_000, signals: policySignals(s.entries(), "a2p3"), ...(w ? { acrossRunWords: w } : {}) });
    };
    expect(at({ ...WORDS_ON, row2Ask: ASK })).toEqual(at());
  });
});
