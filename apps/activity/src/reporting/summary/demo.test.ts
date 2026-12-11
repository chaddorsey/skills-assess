// The sample record (./demo.ts) is a valid record and a rich one: what the summary view needs it to hold.
import { describe, expect, it } from "vitest";
import { CRITICAL_THINKING, readCtRuleSet } from "@hazbot/reporting";
// Rule set 3, as the dashboard's entry imports it (reporting/dashboard/main.ts).
import rulesJson from "../../../../../packages/reporting/rules/ct-rules-3.json";
import { exportJsonl, parseJsonl } from "../../evidence/export";
import { createRecord } from "../../evidence/record";
import { createBrowserStore, createMemoryStore, evidencePrefix } from "../../evidence/store";
import { upgradeEntry } from "../../evidence/upgrade";
import { floodRunLifecycle } from "../../sims/flooding-model/run-lifecycle";
import { buildDashboard, type ItemView } from "../dashboard/model";
import { readRecordFrom } from "../dashboard/read";
import { DEMO_SIM, demoRecord } from "./demo";

const NOW = Date.UTC(2026, 11, 10);
const view = () => buildDashboard(demoRecord(), "flooding-model", readCtRuleSet(rulesJson), NOW);
const ct = () => view().frameworks.find((f) => f.id === "critical-thinking")!;
const LEVELS: readonly string[] = CRITICAL_THINKING.levels;
const rank = (level: string): number => LEVELS.indexOf(level);

// Every item the dashboard shows, once each (an item is listed under each indicator it bears on).
function allItems(): ItemView[] {
  const v = view();
  const byId = new Map<string, ItemView>();
  for (const f of v.frameworks) for (const i of f.indicators) for (const item of i.items) byId.set(item.id, item);
  for (const item of [...v.recorded, ...v.linked, ...v.draft.map((d) => d.item)]) byId.set(item.id, item);
  return [...byId.values()];
}

// A Storage over a Map, enough for the browser store (getItem, setItem, key, length).
function fakeStorage(): Storage {
  const m = new Map<string, string>();
  return {
    get length() {
      return m.size;
    },
    key: (i: number) => [...m.keys()][i] ?? null,
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
    clear: () => m.clear(),
  } as Storage;
}

describe("the sample record: a valid record", () => {
  it("is the same on every call, down to the bytes, and each call returns its own copy", () => {
    const a = demoRecord();
    const b = demoRecord();
    expect(a).toEqual(b);
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
    expect(a).not.toBe(b);
    expect(a[0]).not.toBe(b[0]);
  });

  it("is flood's, with seqs 1, 2, 3, ... and a clock that never runs back", () => {
    const entries = demoRecord();
    expect(DEMO_SIM).toBe("flooding-model");
    entries.forEach((e, i) => expect(e.seq).toBe(i + 1));
    for (let i = 1; i < entries.length; i++) expect(entries[i]!.at).toBeGreaterThanOrEqual(entries[i - 1]!.at);
    const sessions = entries.filter((e) => e.kind === "session");
    expect(sessions.map((s) => (s.kind === "session" ? s.sim : null))).toEqual(["flooding-model", "flooding-model", "flooding-model", "flooding-model"]);
  });

  it("holds four visits on four days, each on its own page", () => {
    const entries = demoRecord();
    const day = (at: number): string => new Date(at).toISOString().slice(0, 10);
    const visits = entries.filter((e) => e.kind === "rung").map((e) => [e.kind === "rung" ? e.enteredRung : "", day(e.at)]);
    expect(visits).toEqual([
      ["a1p7", "2026-11-30"],
      ["a2p1", "2026-12-02"],
      ["a2p6", "2026-12-04"],
      ["a4p5", "2026-12-07"],
    ]);
    expect(entries.at(-1)!.at).toBeLessThan(NOW);
  });

  // The store keeps whatever it is given (evidence/store.ts checks nothing); the runtime checks are the record's, at
  // append, and the file reader's (evidence/export.ts parseJsonl: the same problem functions, entry by entry).
  it("passes the record file's runtime checks entry by entry, and needs no upgrade", () => {
    const entries = demoRecord();
    expect(parseJsonl(exportJsonl(entries))).toEqual(entries);
    for (const e of entries) expect(upgradeEntry(e)).toBe(e);
  });

  it("survives the browser store: every entry written is loaded back, none dropped, as the dashboard reads it", () => {
    const entries = demoRecord();
    const storage = fakeStorage();
    const store = createBrowserStore(storage, evidencePrefix(DEMO_SIM), DEMO_SIM);
    for (const e of entries) store.append(e);
    expect(store.persisted).toBe(true);
    expect(storage.length).toBe(entries.length);
    expect(readRecordFrom(storage, DEMO_SIM)).toEqual(entries);
  });

  it("can be loaded by the app's record, which then continues it (a memory store round trip)", () => {
    const entries = demoRecord();
    const store = createMemoryStore(entries, DEMO_SIM);
    expect(store.load()).toEqual(entries);
    const record = createRecord({ store, now: () => NOW, sessionId: "after-the-sample", runLifecycle: floodRunLifecycle });
    // The loaded entries, then this load's own session entry: nothing dropped, and no run left open to abandon.
    expect(record.entries().slice(0, entries.length)).toEqual(entries);
    expect(record.entries().slice(entries.length).map((e) => e.kind)).toEqual(["session"]);
    expect(record.entries().at(-1)!.seq).toBe(entries.length + 1);
  });

  it("has the record's own abandoned entry for the run cut short, and a time course for every completed run", () => {
    const entries = demoRecord();
    const v = view();
    expect(entries.filter((e) => e.kind === "abandoned")).toHaveLength(1);
    expect(v.header.runsCutShort).toBe(1);
    expect(v.header.runOpen).toBeNull();
    const courses = entries.filter((e) => e.kind === "time-course");
    expect(courses).toHaveLength(v.header.completedRuns);
    expect(v.header.completedRuns).toBe(13);
    for (const c of courses) {
      if (c.kind !== "time-course" || c.sim !== "flooding-model") throw new Error("not a flood time course");
      expect(c.points).toBe(337);
      expect(c.area).toHaveLength(337);
      expect(c.gauges).toHaveLength(3);
      expect(c.holes + c.nonFinite).toBe(0);
    }
  });
});

describe("the sample record: rich enough for the summary view", () => {
  it("reads with no problem, on four pages, each with an offer", () => {
    const v = view();
    expect(v.problems).toEqual([]);
    expect(v.empty).toBe(false);
    expect(v.pages.map((p) => p.page)).toEqual(["a1p7", "a2p1", "a2p6", "a4p5"]);
    expect(v.pages.length).toBeGreaterThanOrEqual(4);
    for (const p of v.pages) {
      expect(p.offered).toBe(true);
      expect(p.note).toBeNull();
      expect(p.items).toBeGreaterThan(0);
    }
  });

  it("gives at least 5 of the 9 critical-thinking indicators a simulation-wide level", () => {
    const indicators = ct().indicators;
    expect(indicators).toHaveLength(9);
    expect(indicators.filter((i) => i.level !== null).length).toBeGreaterThanOrEqual(5);
    // Exactly what the extractor and rule set 3 give this record.
    expect(indicators.map((i) => [i.id, i.level?.level ?? null])).toEqual([
      ["1.1", "Analyzing"],
      ["1.2", "Integrating"],
      ["1.3", "Analyzing"],
      ["2.1", "Exploring"],
      ["2.2", "Analyzing"],
      ["3.1", "Exploring"],
      ["3.2", "Analyzing"],
      ["4.1", null],
      ["4.2", "Analyzing"],
    ]);
  });

  it("gives at least 3 indicators a level on two or more pages, and at least one a higher level on a later page", () => {
    const indicators = ct().indicators;
    const levelled = (id: string) => indicators.find((i) => i.id === id)!.pages.filter((p) => p.level !== null).map((p) => [p.page, p.level]);
    const onTwo = indicators.filter((i) => i.pages.filter((p) => p.level !== null).length >= 2);
    expect(onTwo.length).toBeGreaterThanOrEqual(3);
    // Pages are in visit order, so a later index is a later visit.
    const grew = indicators.filter((i) => i.pages.some((later, k) => later.level !== null && i.pages.slice(0, k).some((earlier) => earlier.level !== null && rank(later.level!) > rank(earlier.level))));
    expect(grew.length).toBeGreaterThanOrEqual(1);
    expect(grew.map((i) => i.id)).toEqual(["1.2", "1.3"]);
    expect(levelled("1.2")).toEqual([
      ["a1p7", "Exploring"],
      ["a2p1", "Analyzing"],
      ["a2p6", "Analyzing"],
      ["a4p5", "Integrating"],
    ]);
    expect(levelled("1.3")).toEqual([
      ["a2p1", "Exploring"],
      ["a4p5", "Analyzing"],
    ]);
    expect(levelled("3.2")).toEqual([
      ["a2p6", "Analyzing"],
      ["a4p5", "Analyzing"],
    ]);
    for (const level of indicators.flatMap((i) => i.pages.flatMap((p) => (p.level === null ? [] : [p.level])))) expect(rank(level)).toBeGreaterThanOrEqual(0);
  });

  it("holds at least 12 evidence items, some on every page, and the story's steps in order", () => {
    const items = allItems();
    expect(items.length).toBeGreaterThanOrEqual(12);
    const on = (page: string): string[] => [...new Set(items.filter((i) => i.page === page).map((i) => i.descriptor))];
    // Visit 1: several settings changed at once; no pair differs in one setting, nothing cited.
    expect(on("a1p7")).toContain("ran-pair-differing-in-two-variables");
    expect(on("a1p7")).not.toContain("ran-pair-differing-in-one-variable");
    // Visit 2: one setting at a time, the graph, an answer citing a run.
    expect(on("a2p1")).toEqual(expect.arrayContaining(["ran-pair-differing-in-one-variable", "opened-the-graph", "cited-runs-for-a-statement", "gave-a-reason-for-a-stance"]));
    // Visit 3: a run cited in their own statement, a set-up repeated.
    expect(on("a2p6")).toEqual(expect.arrayContaining(["cited-a-run-in-the-thinking-box", "repeated-a-set-up", "opened-a-second-gauge"]));
    // Visit 4: the same change under two circumstances, a claim on two pieces, a claim reworded, a counterclaim refused.
    expect(on("a4p5")).toEqual(
      expect.arrayContaining([
        "tried-same-change-under-two-circumstances",
        "marked-a-claim-still-investigating",
        "made-a-claim-after-investigating",
        "attached-a-claim-with-evidence",
        "attached-a-claim-resting-on-two-or-more-pieces",
        "wrote-a-sub-question",
        "revised-a-claim-after-new-evidence",
        "disagreed-with-a-misconception-citing-a-run",
        "disagreed-with-a-counterclaim-citing-a-run",
        "cited-run-bearing-on-claim",
      ]),
    );
    for (const early of ["a1p7", "a2p1", "a2p6"]) expect(on(early)).not.toContain("tried-same-change-under-two-circumstances");
  });

  it("holds saved runs, attachments tied to a statement, and items that rest on them", () => {
    const entries = demoRecord();
    const bySeq = new Map(entries.map((e) => [e.seq, e]));
    const saved = entries.filter((e) => e.kind === "saved");
    const attached = entries.filter((e) => e.kind === "attachment" && e.op === "attach");
    expect(saved.length).toBeGreaterThanOrEqual(2);
    expect(attached.length).toBeGreaterThanOrEqual(2);
    for (const a of attached) {
      if (a.kind !== "attachment") continue;
      expect(bySeq.get(a.thinkingSeq)!.kind).toBe("thinking");
      expect(saved.some((s) => s.kind === "saved" && s.item === a.item)).toBe(true);
    }
    const resting = allItems().filter((i) => i.seqs.some((s) => ["saved", "attachment"].includes(bySeq.get(s.seq)!.kind)));
    expect(resting.length).toBeGreaterThanOrEqual(1);
    expect([...new Set(resting.map((i) => i.descriptor))].sort()).toEqual([
      "attached-a-claim-resting-on-two-or-more-pieces",
      "attached-a-claim-with-evidence",
      "made-a-claim-after-investigating",
      "revised-a-claim-after-new-evidence",
    ]);
  });

  it("holds the student's own words, with none of the judging words, shown by the dashboard as written", () => {
    const entries = demoRecord();
    const thinking = entries.filter((e) => e.kind === "thinking");
    expect(thinking.filter((e) => e.kind === "thinking" && e.text.trim() !== "").length).toBeGreaterThanOrEqual(1);
    const words = entries.flatMap((e) => (e.kind === "thinking" || e.kind === "rationale" || e.kind === "sub-question" ? [e.text] : []));
    expect(words.length).toBeGreaterThanOrEqual(8);
    for (const w of words) {
      expect(w).not.toMatch(/\b(correct|incorrect|wrong|failed|mistake|properly)\b/i);
      expect(w.trim()).toBe(w);
      expect(w.length).toBeGreaterThan(20);
    }
    // The dashboard's name redaction strikes nothing: each statement of the student's is in the Inquiry section as written.
    const inquiry = JSON.stringify(view().inquiry);
    for (const t of thinking) if (t.kind === "thinking") expect(inquiry).toContain(JSON.stringify(t.text).slice(1, -1));
  });
});
