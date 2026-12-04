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
    // Plan 009 amendment 11 (the owner's leave, 2026-12-02): "statement-rival" joins the list.
    // Plan 012, unit G12 (the owner's leave, 2026-12-03, G11 decision 3): "claims-demo"
    // (fixtures/claims-map/proposals/claims-demo.json, the worked demonstration) joins it.
    expect(Object.keys(RECORDED_PROPOSALS).sort()).toEqual(["claims-demo", "graph-notice", "rejections", "statement-rival"]);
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
    for (const [name, trigger] of map) expect(triggerOf(w.ev(name, name === "SimulationEnded" ? { reason: "ByItself" } : undefined)), name).toBe(trigger);
    // Natural ends only (the owner's ruling of 2026-12-04): an end by Restart, or with no reason, is not "run-ended".
    expect(triggerOf(w.ev("SimulationEnded", { reason: "SimulationRestarted" }))).toBeNull();
    expect(triggerOf(w.ev("SimulationEnded"))).toBeNull();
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

// Plan 009, unit M1: a recorded source chooses WHICH approved statement to
// pose, by id. Plan 009 amendment 11: the file sits directly under
// proposals/, so the page's bundled library holds it (model=recorded:
// statement-rival); it is read from disk here and checked to be the bundled
// one. This file's guardNetwork() covers the path: no fetch was made by
// anything below.
describe("replaying proposals/statement-rival.json (plan 009, M1: policy off, the statement table, no network)", () => {
  const FILE = new URL("../../../../../fixtures/wildfire-model/engine/proposals/statement-rival.json", import.meta.url);
  const items = async () => {
    const f = parseRecordedFile(JSON.parse((await import("node:fs")).readFileSync(FILE, "utf8")));
    if (!f.ok) throw new Error(f.error);
    return f.items;
  };

  it("names one statement id, a rival at the ask rung, and carries no words", async () => {
    expect(await items()).toEqual([{ when: "run-ended", index: 1, proposal: { intent: { name: "rival", target: "ST-W-013", rung: 6 } } }]);
  });

  it("is the file the page's library bundles as statement-rival (amendment 11)", async () => {
    expect(parseRecordedFile(RECORDED_PROPOSALS["statement-rival"])).toEqual({ ok: true, items: await items() });
  });

  it("poses the fixture's statement once after the first run ends: one posing, through a support of source `model`, and nothing else", async () => {
    const w = load({ page: "a2p5", policy: false, statements: true });
    const p = proposer(w, await items());
    sparks(w);
    await runFor(w, FAIR, FLAT_1_RESULT);
    await w.clock.advance(DEBOUNCE + 1);
    const posings = w.of("statement").filter((e) => e.response === null);
    expect(posings).toHaveLength(1);
    const posing = posings[0]!;
    expect(posing).toMatchObject({ kind: "statement", statementId: "ST-W-013", presenter: "activity", response: null });
    const support = w.of("support").find((s) => s.seq === posing.supportSeq);
    expect(support).toMatchObject({ intent: "rival", target: "ST-W-013", ladderRung: 6, source: "model", presenter: "activity" });
    expect(posing.seq).toBe(support!.seq + 1);
    expect(p.status()).toMatchObject({ fired: 1, results: [{ when: "run-ended", index: 1, result: { ok: true, form: "intent", statementId: "ST-W-013", rung: 6 } }] });
    // Nothing else: no rejection, no refusal, nothing dispatched (no say, no setPrompt), and no second posing later.
    await w.clock.advance(10 * 60_000);
    expect(w.of("statement").filter((e) => e.response === null)).toHaveLength(1);
    expect(w.of("action-rejected")).toEqual([]);
    expect(w.of("intent-refused")).toEqual([]);
    expect(w.requests).toEqual([]);
    expect(w.supports().every((s) => s.source === "model")).toBe(true);
  });
});
