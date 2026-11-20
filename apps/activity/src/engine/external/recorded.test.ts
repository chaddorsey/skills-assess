// Plan Unit E8, KE10: recorded-proposal mode. Files are bundled, never
// fetched; the built-in policy is off in this mode; each proposal fires on its
// trigger, once per page visit.
import { describe, expect, it } from "vitest";
import { ENGINE_TIMING, PROPOSAL_TRIGGERS } from "@hazbot/contracts";
import { RECORDED_PROPOSALS } from "./library";
import { createRecordedProposer, modelParam, parseRecordedFile, triggerOf, type RecordedProposal } from "./recorded";
import { FAIR, FLAT_1_RESULT, guardNetwork, load, runFor, sparks, startPayload, type World } from "./world.testkit";

guardNetwork();

const DEBOUNCE = ENGINE_TIMING.debounceMs;

const proposer = (w: World, items: readonly RecordedProposal[]) =>
  createRecordedProposer({ record: w.record, external: w.external, items, schedule: w.clock.schedule, debounceMs: DEBOUNCE });

describe("the library: recorded files are bundled", () => {
  it("holds the checked-in files by name, and every one parses", () => {
    expect(Object.keys(RECORDED_PROPOSALS).sort()).toEqual(["graph-notice", "rejections"]);
    for (const [name, json] of Object.entries(RECORDED_PROPOSALS)) expect(parseRecordedFile(json), name).toMatchObject({ ok: true });
  });
  it("graph-notice.json is one notice on the graph tab at the first run's end", () => {
    expect(parseRecordedFile(RECORDED_PROPOSALS["graph-notice"])).toEqual({
      ok: true,
      items: [{ when: "run-ended", index: 1, proposal: { intent: { name: "notice", target: "graph-tab", rung: 1, series: "zone2" } } }],
    });
  });
});

describe("parseRecordedFile", () => {
  it("defaults the index to 1 and rejects what is not a list of {when, index?, proposal}", () => {
    expect(parseRecordedFile([{ when: "spark-placed", proposal: {} }])).toEqual({ ok: true, items: [{ when: "spark-placed", index: 1, proposal: {} }] });
    for (const bad of [{}, "x", [1], [{ when: "sunrise", proposal: {} }], [{ when: "run-ended" }], [{ when: "run-ended", index: 0, proposal: {} }], [{ when: "run-ended", index: 1.5, proposal: {} }], [{ when: "run-ended", proposal: {}, extra: 1 }]]) {
      expect(parseRecordedFile(bad), JSON.stringify(bad)).toMatchObject({ ok: false });
    }
  });
});

describe("modelParam", () => {
  it("reads model=recorded:<name> from the query string", () => {
    expect(modelParam("?engine=causal")).toEqual({ kind: "none" });
    expect(modelParam("?engine=causal&model=recorded:graph-notice")).toEqual({ kind: "recorded", name: "graph-notice" });
    for (const v of ["recorded:", "recorded:../x", "recorded:a/b", "live:gpt", "recorded:" + "a".repeat(65), "x"]) {
      expect(modelParam(`?model=${encodeURIComponent(v)}`), v).toMatchObject({ kind: "invalid" });
    }
  });
});

describe("triggerOf", () => {
  it("maps the closed vocabulary", async () => {
    const w = load({ policy: false });
    const map: [string, string | null][] = [
      ["SimulationStarted", "run-started"],
      ["SimulationEnded", "run-ended"],
      ["SparkPlaced", "spark-placed"],
      ["ChartTabShown", "graph-shown"],
      ["TerrainPanelButtonClicked", null],
    ];
    for (const [name, trigger] of map) expect(triggerOf(w.ev(name)), name).toBe(trigger);
    expect(triggerOf(w.record.entries().find((e) => e.kind === "rung")!)).toBe("page-entered");
    expect(new Set(map.map(([, t]) => t).filter(Boolean))).toEqual(new Set(PROPOSAL_TRIGGERS.filter((t) => t !== "thinking-saved" && t !== "page-entered")));
    expect(triggerOf(w.record.append({ kind: "thinking", box: "think", version: 1, previousSeq: null, text: "x", because: "", frame: null, evidence: [], ideaSource: "student" }))).toBe("thinking-saved");
  });
});

describe("replaying graph-notice.json (policy off, the real ladder, no network)", () => {
  const items = () => {
    const f = parseRecordedFile(RECORDED_PROPOSALS["graph-notice"]);
    if (!f.ok) throw new Error(f.error);
    return f.items;
  };

  it("fires a notice on the graph tab when the first run ends, as source `model`, and nothing before or by the policy", async () => {
    const w = load({ policy: false });
    const p = proposer(w, items());
    sparks(w);
    w.ev("SimulationStarted", startPayload(FAIR));
    await w.clock.advance(DEBOUNCE + 1_000);
    expect(w.supports()).toEqual([]);
    expect(p.status()).toMatchObject({ total: 1, fired: 0 });
    await runFor(w, FAIR, FLAT_1_RESULT);
    await w.clock.advance(DEBOUNCE + 1);
    expect(w.supports()).toMatchObject([{ intent: "notice", target: "graph-tab", ladderRung: 1, source: "model" }]);
    expect(w.actions()[0]).toMatchObject({ type: "lookAt" });
    expect(p.status()).toMatchObject({ fired: 1, results: [{ when: "run-ended", index: 1, result: { ok: true } }] });
    // Only proposals act: no `rules` source anywhere.
    await w.clock.advance(120_000);
    expect(w.requests.every((r) => r.source === "model")).toBe(true);
    expect(w.supports().every((s) => s.source === "model")).toBe(true);
    expect(w.of("elicitation")).toEqual([]);
  });

  it("fires once per page visit: a second run's end does nothing", async () => {
    const w = load({ policy: false });
    proposer(w, items());
    sparks(w);
    await runFor(w, FAIR, FLAT_1_RESULT);
    await w.clock.advance(120_000);
    const n = w.supports().length;
    await runFor(w, FAIR, FLAT_1_RESULT);
    await w.clock.advance(120_000);
    expect(w.supports()).toHaveLength(n);
  });

  it("does not fire again after a reload whose record already holds the occurrence", async () => {
    const w = load({ policy: false });
    const p1 = proposer(w, items());
    sparks(w);
    await runFor(w, FAIR, FLAT_1_RESULT);
    await w.clock.advance(120_000);
    const n = w.requests.length;
    p1.dispose();
    // A reload: the same store, a new record, engine and proposer.
    const again = load({ policy: false, shared: { store: w.store, clock: w.clock } });
    proposer(again, items());
    await again.clock.advance(120_000);
    expect(again.requests).toEqual([]);
    expect(n).toBeGreaterThan(0);
  });

  it("a disposed proposer fires nothing more", async () => {
    const w = load({ policy: false });
    const p = proposer(w, items());
    p.dispose();
    sparks(w);
    await runFor(w, FAIR, FLAT_1_RESULT);
    await w.clock.advance(120_000);
    expect(w.supports()).toEqual([]);
  });
});

describe("replaying rejections.json: each proposal on the nth run's end, and each rejected as recorded", () => {
  it("operate is not-permitted, an unknown intent is named, bad words name their rule", async () => {
    const w = load({ policy: false });
    const f = parseRecordedFile(RECORDED_PROPOSALS["rejections"]);
    if (!f.ok) throw new Error(f.error);
    const p = proposer(w, f.items);
    sparks(w);
    for (let n = 1; n <= 3; n++) {
      await runFor(w, FAIR, FLAT_1_RESULT);
      await w.clock.advance(DEBOUNCE + 1);
      expect(p.status().fired, `after run ${n}`).toBe(n);
    }
    const r = p.status().results.map((x) => x.result);
    expect(r[0]).toMatchObject({ ok: false, code: "not-permitted", stage: "dispatcher" });
    expect(r[1]).toMatchObject({ ok: false, code: "unknown-intent" });
    expect(r[2]).toMatchObject({ ok: false, code: "invalid-words", rule: "verdict" });
    expect(w.of("action-rejected").map((e) => e.source)).toEqual(["model", "model", "model"]);
    expect(w.requests).toEqual([]);
    expect(w.supports()).toEqual([]);
  });
});
