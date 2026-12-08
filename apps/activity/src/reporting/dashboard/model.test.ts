// Plan 019, unit G6: the dashboard's pure model on SYNTHETIC records only (built here through the app's own evidence
// record, or the repository's generated wildfire engine fixtures). No student data.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { EvidenceEntry, StreamEvent } from "@hazbot/contracts";
import { readCtRuleSet, parseRecordJsonl, NAME_MARKER } from "@hazbot/reporting";
import { createRecord } from "../../evidence/record";
import { createMemoryStore } from "../../evidence/store";
import { floodRunLifecycle } from "../../sims/flooding-model/run-lifecycle";
import { buildDashboard, NEEDS_MODEL, ruleSetWords, STATUS_WORDS } from "./model";
import { pagesOf, runLive } from "./pipeline";
import { readRecordFrom } from "./read";

const RULES = readCtRuleSet(JSON.parse(readFileSync(new URL("../../../../../packages/reporting/rules/ct-rules-2.json", import.meta.url), "utf8")));
const NOW = 1796090000000;

const START = { rainIntensity: "heavy", stormDuration: 3, startingWaterLevel: "medium", simulationLength: 14, presetName: "past", activeTimePeriod: "past", levees: [] };

// A synthetic flood record: pages as given, each with the events given.
function floodRecord(pages: readonly (readonly [string, readonly StreamEvent[]])[]): EvidenceEntry[] {
  let t = 1796084130000;
  const r = createRecord({ store: createMemoryStore([], "flooding-model"), now: () => (t += 1000), sessionId: "synthetic-g6", runLifecycle: floodRunLifecycle });
  for (const [page, events] of pages) {
    r.setRung(page);
    for (const e of events) r.appendStreamEvent(e);
  }
  return [...r.entries()];
}
const ev = (name: string, data: unknown = {}): StreamEvent => ({ name, data, at: 0 });
const runWithPause = [ev("SimulationStarted", START), ev("SimulationStopped", {}), ev("SimulationStarted", START), ev("SimulationEnded", { reason: "ByItself" })];
// Plan 019, unit G7: a page with no flood offer written. Was "a1p7" in the two tests below; G7 drafts a1p7's offer
// (with a2p6, a3p4, a4p7, a5p2, a5p4 and a5p5: offers.ts), so a made-up page stands in, as "rung-1" does in the C8
// replay (docs/completion/C8.md).
const NO_OFFER = "rung-1";

describe("the live pipeline over one flood record, all pages, one learner", () => {
  it("reads every page the record has entries on; a page with no offer has items but is not rated", () => {
    // Unit G7: NO_OFFER in place of "a1p7" (above).
    const entries = floodRecord([
      [NO_OFFER, runWithPause],
      ["a2p1", [ev("SidePanelTabChanged", { value: "graph" }), ...runWithPause]],
    ]);
    expect(pagesOf(entries)).toEqual([NO_OFFER, "a2p1"]);
    const live = runLive(entries, "flooding-model", RULES);
    expect(live.problem).toBeNull();
    const unoffered = live.pages.find((p) => p.page === NO_OFFER)!;
    expect(unoffered.offer).toBeNull();
    // Was: toMatch(/no flood offer is written for page "a1p7"/)
    expect(unoffered.offerProblem).toMatch(/no flood offer is written for page "rung-1"/);
    expect(unoffered.items.map((i) => i.descriptor)).toContain("paused-a-run-midway");
    expect(live.pages.find((p) => p.page === "a2p1")!.offer).not.toBeNull();
    // Rated: a2p1 only (activity scope) and the simulation.
    expect(new Set(live.ratings.map((r) => (r.scope.kind === "activity" ? r.scope.activity.page : r.scope.kind)))).toEqual(new Set(["a2p1", "simulation"]));
    expect(live.ratings.every((r) => r.learner.id === "this-browser" && r.ruleSet.version === 2)).toBe(true);
  });
});

// Plan 019, unit G7 (the owner's C1 (c), 2026-12-08): the record G7 measured (docs/completion/019-G7.md): one completed
// run, then the words box citing it, and no statement entry. Before C1 (c) the dashboard said "the rules could not be
// applied" (indicator 3.2 had no opportunity, yet the run-citing item bore on it); now the page's offer has the
// thinking box because the record holds a `thinking` entry there.
describe("the live pipeline over a words entry citing a run, with no statement (unit G7, C1 (c))", () => {
  const withWords = (page: string, words: boolean): EvidenceEntry[] => {
    let t = 1796084130000;
    const r = createRecord({ store: createMemoryStore([], "flooding-model"), now: () => (t += 1000), sessionId: "synthetic-g7", runLifecycle: floodRunLifecycle });
    r.setRung(page);
    for (const e of [ev("SimulationStarted", START), ev("SimulationEnded", { reason: "ByItself" }), ev("SimulationRestarted")]) r.appendStreamEvent(e);
    if (words) r.append({ kind: "thinking", box: "think", version: 1, previousSeq: null, text: "More rain, bigger flood.", because: "", frame: null, evidence: [{ kind: "run", run: 1 }], ideaSource: "student", kept: false } as never);
    return [...r.entries()];
  };

  for (const page of ["a1p7", "a2p1"]) {
    it(`${page}: rated, the offer has the thinking box, CT 3.2 is not no-opportunity on the page`, () => {
      const live = runLive(withWords(page, true), "flooding-model", RULES);
      expect(live.problem).toBeNull();
      expect(live.items.map((i) => i.descriptor)).toContain("cited-a-run-in-the-thinking-box");
      const p = live.pages.find((x) => x.page === page)!;
      expect(p.offer!.thinkingBox).toBe(true);
      expect(p.offer!.statements).toEqual([]);
      const r32 = live.ratings.find((r) => r.indicator === "3.2" && r.scope.kind === "activity" && r.scope.activity.page === page)!;
      expect(r32.state).not.toBe("no-opportunity");
      expect(live.ratings.length).toBeGreaterThan(0);
    });
  }

  it("with no thinking entry on the page, the offer has no thinking box (the switch is read from the record, per page)", () => {
    const live = runLive(withWords("a1p7", false), "flooding-model", RULES);
    expect(live.problem).toBeNull();
    expect(live.pages.find((x) => x.page === "a1p7")!.offer!.thinkingBox).toBe(false);
    const two = runLive([...floodRecord([["a2p1", runWithPause]])], "flooding-model", RULES);
    expect(two.pages[0]!.offer!.thinkingBox).toBe(false);
  });
});

describe("the dashboard's view of a flood record", () => {
  const entries = floodRecord([["a1p7", runWithPause]]);
  const view = buildDashboard(entries, "flooding-model", RULES, NOW);

  it("the header: session, pages, completed runs, no run open, the rule set's status in plain words", () => {
    expect(view.header.sessions).toEqual(["synthetic-g6"]);
    expect(view.header.pages).toEqual(["a1p7"]);
    expect(view.header.completedRuns).toBe(1);
    expect(view.header.runOpen).toBeNull();
    expect(view.header.ruleSet).toEqual({ id: "ct-rules", version: 2, status: "reviewed", words: "reviewed rules, not approved by the owner" });
  });

  it("an item shows the record entries it came from: seq, time, page", () => {
    const pause = view.frameworks.flatMap((f) => f.indicators).flatMap((i) => i.items).find((i) => i.descriptor === "paused-a-run-midway")!;
    expect(pause.page).toBe("a1p7");
    const start = entries.find((e) => e.kind === "student-event" && e.name === "SimulationStarted")!;
    const stop = entries.find((e) => e.kind === "student-event" && e.name === "SimulationStopped")!;
    expect(pause.seqs).toEqual([
      { seq: start.seq, at: start.at, page: "a1p7", summary: "SimulationStarted" },
      { seq: stop.seq, at: stop.at, page: "a1p7", summary: "SimulationStopped" },
    ]);
  });

  it("on a page with no offer, an indicator with items is seen and one without is 'chance not known', never 'not yet seen'", () => {
    // Unit G7: its own view on NO_OFFER. Was the shared `view` on "a1p7", which G7 gives an offer.
    const unoffered = buildDashboard(floodRecord([[NO_OFFER, runWithPause]]), "flooding-model", RULES, NOW);
    const all = unoffered.frameworks.flatMap((f) => f.indicators);
    const seen = all.filter((i) => i.status === "seen");
    expect(seen.length).toBeGreaterThan(0);
    expect(all.filter((i) => i.status !== "seen").every((i) => i.status === "opportunity-unknown")).toBe(true);
    expect(all.every((i) => i.level === null)).toBe(true);
    // Was: page "a1p7"
    expect(unoffered.pages).toEqual([{ page: NO_OFFER, offered: false, note: expect.stringMatching(/not rated/), items: expect.any(Number) }]);
  });

  it("unit G7: a1p7 now has a drafted offer, so its record is rated on its page", () => {
    expect(view.pages).toEqual([{ page: "a1p7", offered: true, note: null, items: expect.any(Number) }]);
    expect(view.problems).toEqual([]);
  });

  it("on a rated page, 'no chance yet' and 'not yet seen' are different states", () => {
    const v = buildDashboard(floodRecord([["a2p1", runWithPause]]), "flooding-model", RULES, NOW);
    const st = new Map(v.frameworks.flatMap((f) => f.indicators).map((i) => [i.key, i.status]));
    expect([...st.values()]).toContain("no-opportunity");
    expect([...st.values()]).toContain("not-yet-seen");
    expect(STATUS_WORDS["no-opportunity"]).not.toBe(STATUS_WORDS["not-yet-seen"]);
  });

  it("flood: no policy; the chooser's in-memory decisions are said to be unreadable; the claims are listed seen or not", () => {
    expect(view.policy).toBeNull();
    expect(view.movesNote).toMatch(/held only in the activity tab's memory/);
    expect(view.claims!.length).toBeGreaterThan(0);
    expect(view.claims!.every((c) => c.seen === c.moments.length > 0)).toBe(true);
  });

  it("the indicators that need the learner's words are listed as needing a model, never given a level", () => {
    expect(NEEDS_MODEL).toBe("needs a model (K4 not answered)");
    expect(view.needsModel.map((n) => n.indicator)).toEqual(expect.arrayContaining(["2.1", "3.2"]));
    const ind21 = view.frameworks[0]!.indicators.find((i) => i.id === "2.1")!;
    expect(ind21.notRuled.every((n) => n.needsModel)).toBe(true);
    expect(ind21.level).toBeNull();
  });
});

describe("the dashboard's view of a wildfire record (a generated engine fixture)", () => {
  const entries = parseRecordJsonl(readFileSync(new URL("../../../../../fixtures/wildfire-model/engine/fair-test-drought.jsonl", import.meta.url), "utf8"));
  const view = buildDashboard(entries, "wildfire-model", RULES, NOW);

  it("rates the record's page, shows the causal policy's evaluation from the inspector's own functions, and a level rests on items with seqs", () => {
    expect(view.problems).toEqual([]);
    expect(view.header.completedRuns).toBeGreaterThan(0);
    expect(view.policy).not.toBeNull();
    expect(view.policy!.problem).toBeNull();
    expect(view.policy!.rows.length).toBe(8);
    const levelled = view.frameworks[0]!.indicators.filter((i) => i.level !== null);
    for (const i of levelled) {
      expect(i.level!.basis.length).toBeGreaterThan(0);
      expect(i.level!.reason).not.toBe("");
      for (const id of i.level!.basis) expect(i.items.some((x) => x.id === id)).toBe(true);
    }
    expect(view.claims).toBeNull();
  });

  it("is a function of its input: two builds are equal", () => {
    expect(buildDashboard(entries, "wildfire-model", RULES, NOW)).toEqual(view);
  });
});

describe("redaction and the empty record", () => {
  it("an opening answer's words (on the item and on its entry's line) pass through the report's name redaction", () => {
    let t = 1;
    const r = createRecord({ store: createMemoryStore([]), now: () => ++t, sessionId: "synthetic-g6-w" });
    r.setRung("a2p3");
    const shown = r.append({ kind: "opening", openingId: "wildfire-opening", phase: "shown", form: "beside" } as never);
    r.append({
      kind: "opening", openingId: "wildfire-opening", phase: "answer", shownSeq: shown.seq, questionId: "know", question: "q",
      text: "My friend Maria says dry grass burns fast", version: 1, previousSeq: null, assistance: "prompted-neutral", supportSeq: null,
    } as never);
    const v = buildDashboard([...r.entries()], "wildfire-model", RULES, NOW);
    expect(v.problems).toEqual([]);
    const lines = JSON.stringify(v);
    expect(lines).toContain("dry grass");
    expect(lines).not.toContain("Maria");
    expect(lines).toContain(NAME_MARKER);
  });

  it("an empty record gives an empty view, no problem", () => {
    const v = buildDashboard([], "flooding-model", RULES, NOW);
    expect(v.empty).toBe(true);
    expect(v.problems).toEqual([]);
    expect(ruleSetWords("approved")).toBe("approved rules");
  });
});

describe("reading the store", () => {
  it("reads one simulation's entries from storage by its prefix and writes nothing", () => {
    const data = new Map<string, string>([
      ["hazbot.evidence.flooding-model.v1.0000000002", JSON.stringify({ seq: 2, at: 2, rung: "a1p7", kind: "rung", enteredRung: "a1p7" })],
      ["hazbot.evidence.flooding-model.v1.0000000001", JSON.stringify({ seq: 1, at: 1, rung: null, kind: "session", sessionId: "s", persisted: true, sim: "flooding-model" })],
      ["hazbot.evidence.v1.0000000001", JSON.stringify({ seq: 1, at: 1, rung: null, kind: "session", sessionId: "w", persisted: true })],
    ]);
    let writes = 0;
    const storage = {
      get length() {
        return data.size;
      },
      key: (i: number) => [...data.keys()][i] ?? null,
      getItem: (k: string) => data.get(k) ?? null,
      setItem: () => void writes++,
      removeItem: () => void writes++,
      clear: () => void writes++,
    } as Storage;
    expect(readRecordFrom(storage, "flooding-model").map((e) => e.seq)).toEqual([1, 2]);
    expect(readRecordFrom(storage, "wildfire-model").map((e) => (e as { sessionId?: string }).sessionId)).toEqual(["w"]);
    expect(writes).toBe(0);
  });
});
