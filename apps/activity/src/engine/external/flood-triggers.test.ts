// Plan 014, unit T1: flood's trigger reader, held to the plan's literal table
// of counts per page visit (computed by the plan's author with a Python copy
// of the lifecycle and D-B's rules; not edited here). Stream fixtures are
// replayed through the evidence record as run-lifecycle.test.ts replays them
// (every event `actor: "student"`); the claims fixture is an entries file.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { FLOOD_PROPOSAL_TRIGGERS, PROPOSAL_TRIGGERS, type EvidenceEntry, type FloodProposalTrigger, type StreamEvent } from "@hazbot/contracts";
import { createRecord } from "../../evidence/record";
import { deriveRunCores } from "../../evidence/runs";
import { createMemoryStore } from "../../evidence/store";
import { floodRunLifecycle } from "../../sims/flooding-model/run-lifecycle";
import { createFloodTriggerReader } from "./flood-triggers";
import { createRecordedProposer, parseRecordedFile } from "./recorded";

const FLOOD = new URL("../../../../../fixtures/flooding-model/", import.meta.url);
const CLAIMS = new URL("../../../../../fixtures/claims-map/", import.meta.url);
const lines = (url: URL): unknown[] =>
  readFileSync(url, "utf8")
    .split("\n")
    .filter((l) => l.trim() !== "")
    .map((l) => JSON.parse(l) as unknown);

// The record a flood page holds after a stream (as run-lifecycle.test.ts builds it).
function replay(file: string, page: string): readonly EvidenceEntry[] {
  let t = 0;
  const r = createRecord({ store: createMemoryStore([], "flooding-model"), now: () => ++t, sessionId: "t1", runLifecycle: floodRunLifecycle });
  r.setRung(page);
  for (const e of lines(new URL(file, FLOOD)) as StreamEvent[]) r.appendStreamEvent(e);
  return r.entries();
}

// The entries of the visit to `page` (from its rung entry to the next rung entry).
function visit(entries: readonly EvidenceEntry[], page: string): readonly EvidenceEntry[] {
  const from = entries.findIndex((e) => e.kind === "rung" && e.enteredRung === page);
  const next = entries.findIndex((e, i) => i > from && e.kind === "rung");
  return entries.slice(from, next === -1 ? entries.length : next);
}

type Counts = Record<Exclude<FloodProposalTrigger, "thinking-saved">, number>;
const COLUMNS = ["run-started", "run-ended", "setting-changed", "graph-shown", "tab-shown", "map-layer-shown", "levee-added"] as const;

function count(entries: readonly EvidenceEntry[]): Counts & { "thinking-saved": number; tabs: string[] } {
  const reader = createFloodTriggerReader();
  const out = Object.fromEntries([...FLOOD_PROPOSAL_TRIGGERS].map((t) => [t, 0])) as Counts & { "thinking-saved": number };
  const tabs: string[] = [];
  for (const e of entries) {
    const t = reader.read(e);
    if (t === null) continue;
    out[t] += 1;
    if (t === "tab-shown" && e.kind === "student-event") tabs.push(String((e.data as { value: string }).value));
  }
  return { ...out, tabs };
}

// The plan's table (plan 014, unit T1), in COLUMNS order.
const TABLE: readonly (readonly [string, string, readonly number[], (readonly string[])?])[] = [
  ["runs-start-end.jsonl", "a2p1", [1, 1, 2, 0, 0, 0, 0]],
  ["runs-start-stop-start-end.jsonl", "a2p1", [1, 1, 2, 0, 0, 0, 0]],
  ["runs-start-after-end.jsonl", "a2p1", [2, 1, 2, 0, 0, 0, 0]],
  ["runs-start-restart.jsonl", "a2p1", [1, 0, 2, 0, 0, 0, 0]],
  ["runs-restart-fresh.jsonl", "a2p1", [0, 0, 0, 0, 0, 0, 0]],
  ["runs-levee-mid-run.jsonl", "a4p5", [1, 1, 2, 0, 0, 0, 1]],
  ["log-stream-a2p1.jsonl", "a2p1", [1, 1, 2, 0, 0, 0, 0]],
  ["facts-captured-a1p7-two-runs.jsonl", "a1p7", [2, 2, 3, 0, 1, 0, 0], ["maps"]],
  ["facts-synthetic-a2p1-exact-repeat.jsonl", "a2p1", [3, 3, 0, 0, 0, 0, 0]],
  ["facts-synthetic-a2p1-more-rain-then-two-changes.jsonl", "a2p1", [4, 3, 0, 1, 0, 0, 0]],
  ["facts-synthetic-a2p6-prescribed-water-levels.jsonl", "a2p6", [3, 3, 0, 1, 3, 1, 0]],
  ["facts-synthetic-a4p5-levee-mid-run.jsonl", "a4p5", [3, 3, 0, 0, 1, 0, 2]],
  ["facts-synthetic-a5p2-unknown-days-open-run.jsonl", "a5p2", [4, 3, 0, 0, 0, 0, 0]],
];
const CLAIMS_TABLE: readonly (readonly [string, readonly number[]])[] = [
  ["a3p4", [2, 2, 0, 0, 1, 1, 0]],
  ["a5p4", [3, 3, 0, 1, 1, 0, 0]],
  ["a4p5", [3, 3, 0, 0, 0, 0, 2]],
];

const row = (c: Counts): number[] => COLUMNS.map((k) => c[k]);

describe("flood triggers: the plan's literal counts per page visit", () => {
  for (const [file, page, expected, tabs] of TABLE) {
    it(`${file} (${page})`, () => {
      const entries = replay(file, page);
      const c = count(entries);
      expect(row(c)).toEqual(expected);
      if (tabs) expect(c.tabs).toEqual(tabs);
      // run-ended is the card's own run numbering.
      expect(c["run-ended"]).toBe(deriveRunCores(entries, floodRunLifecycle).length);
    });
  }
  const claims = lines(new URL("claims-flood-synthetic.jsonl", CLAIMS)) as EvidenceEntry[];
  for (const [page, expected] of CLAIMS_TABLE) {
    it(`claims-flood-synthetic.jsonl, visit ${page}`, () => {
      const v = visit(claims, page);
      const c = count(v);
      expect(row(c)).toEqual(expected);
      expect(c["run-ended"]).toBe(deriveRunCores(v, floodRunLifecycle).length);
    });
  }
  it("claims-flood-synthetic.jsonl read whole: a rung entry resets the counts' state, so the visits add up", () => {
    const whole = count(claims);
    for (const k of COLUMNS) expect(whole[k], k).toBe(CLAIMS_TABLE.reduce((n, [, r]) => n + r[COLUMNS.indexOf(k)]!, 0));
    // The one thinking entry (a5p4, seq 30).
    expect(whole["thinking-saved"]).toBe(1);
  });
});

// A hand-built visit: entries as the record writes them.
let seq = 0;
const base = (page = "a2p1") => ({ seq: ++seq, at: seq, rung: page, assistance: "unaided" as const, supportSeq: null });
const ev = (name: string, data: unknown, actor: "student" | "hazbot" = "student"): EvidenceEntry =>
  ({ ...base(), kind: "student-event", name, data, actor, causeSeq: actor === "hazbot" ? 1 : null }) as EvidenceEntry;
const rung = (page: string): EvidenceEntry => ({ ...base(page), kind: "rung", enteredRung: page }) as EvidenceEntry;
const thinking = (): EvidenceEntry =>
  ({ ...base(), kind: "thinking", box: "think", version: 1, previousSeq: null, text: "x", because: "", frame: null }) as unknown as EvidenceEntry;
const readAll = (entries: readonly EvidenceEntry[]) => {
  const r = createFloodTriggerReader();
  return entries.map((e) => r.read(e));
};

describe("flood triggers: hand-built cases", () => {
  it("an entry caused by Hazbot never fires setting-changed, graph-shown, tab-shown, map-layer-shown or levee-added", () => {
    expect(
      readAll([
        ev("RainIntensityUpdated", { value: "Heavy" }, "hazbot"),
        ev("StormDurationUpdated", { value: "Long" }, "hazbot"),
        ev("StartingWaterLevelUpdated", { value: "High" }, "hazbot"),
        ev("SidePanelTabChanged", { value: "graph" }, "hazbot"),
        ev("SidePanelTabChanged", { value: "gauge1" }, "hazbot"),
        ev("MapLayerChanged", { value: "topo" }, "hazbot"),
        ev("LeveeAdded", { x: 0.1, y: 0.2 }, "hazbot"),
      ]),
    ).toEqual([null, null, null, null, null, null, null]);
  });
  it("a tab opened by Hazbot is still the current tab: the student's opening of the same tab after it does not fire", () => {
    expect(readAll([ev("SidePanelTabChanged", { value: "gauge1" }, "hazbot"), ev("SidePanelTabChanged", { value: "gauge1" }), ev("SidePanelTabChanged", { value: "graph" })])).toEqual([
      null,
      null,
      "graph-shown",
    ]);
  });
  it("the three settings' use events fire setting-changed; an empty map layer does not fire", () => {
    expect(
      readAll([ev("RainIntensityUpdated", { value: "Heavy" }), ev("StormDurationUpdated", { value: "Long" }), ev("StartingWaterLevelUpdated", { value: "High" }), ev("MapLayerChanged", { value: "" }), ev("MapLayerChanged", { value: "street" })]),
    ).toEqual(["setting-changed", "setting-changed", "setting-changed", null, "map-layer-shown"]);
  });
  it("thinking-saved fires once per thinking entry", () => {
    expect(readAll([thinking(), thinking()])).toEqual(["thinking-saved", "thinking-saved"]);
  });
  it("a rung entry resets the current tab and the run lifecycle", () => {
    const start = { rainIntensity: "heavy", stormDuration: 3 };
    expect(
      readAll([
        ev("SidePanelTabChanged", { value: "graph" }),
        ev("SimulationStarted", start),
        rung("a2p6"),
        ev("SidePanelTabChanged", { value: "graph" }),
        // The run opened before the rung entry is not open after it: this Start opens a run.
        ev("SimulationStarted", start),
        ev("SimulationEnded", { reason: "ByItself" }),
      ]),
    ).toEqual(["graph-shown", "run-started", null, "graph-shown", "run-started", "run-ended"]);
  });
});

describe("parseRecordedFile with a trigger list", () => {
  const file = (when: string) => [{ when, proposal: {} }];
  it("with FLOOD_PROPOSAL_TRIGGERS, accepts setting-changed and rejects spark-placed", () => {
    expect(parseRecordedFile(file("setting-changed"), FLOOD_PROPOSAL_TRIGGERS)).toEqual({ ok: true, items: [{ when: "setting-changed", index: 1, proposal: {} }] });
    expect(parseRecordedFile(file("spark-placed"), FLOOD_PROPOSAL_TRIGGERS)).toEqual({ ok: false, error: `item 0: when must be one of ${FLOOD_PROPOSAL_TRIGGERS.join(", ")}` });
  });
  it("with no second argument, rejects setting-changed with the existing message", () => {
    expect(parseRecordedFile(file("setting-changed"))).toEqual({ ok: false, error: `item 0: when must be one of ${PROPOSAL_TRIGGERS.join(", ")}` });
    expect(parseRecordedFile(file("setting-changed"))).toEqual({ ok: false, error: "item 0: when must be one of run-started, run-ended, spark-placed, thinking-saved, graph-shown, page-entered" });
  });
});

describe("the recorded proposer with flood's reader", () => {
  it("fires a flood file's items on flood's triggers, each once, after the debounce, and replays what is already in the record", async () => {
    const entries: EvidenceEntry[] = [rung("a2p1"), ev("RainIntensityUpdated", { value: "Heavy" })];
    const listeners = new Set<(e: EvidenceEntry) => void>();
    const record = { entries: () => entries, subscribe: (l: (e: EvidenceEntry) => void) => (listeners.add(l), () => listeners.delete(l)) };
    const push = (e: EvidenceEntry) => {
      entries.push(e);
      for (const l of listeners) l(e);
    };
    const timers: (() => void)[] = [];
    const proposed: unknown[] = [];
    const file = parseRecordedFile(
      [
        { when: "setting-changed", index: 1, proposal: "first" },
        { when: "setting-changed", index: 2, proposal: "second" },
        { when: "run-ended", proposal: "ended" },
      ],
      FLOOD_PROPOSAL_TRIGGERS,
    );
    if (!file.ok) throw new Error(file.error);
    const p = createRecordedProposer({
      record,
      external: { propose: async (x) => (proposed.push(x), { ok: true, form: "actions", seqs: [] }) },
      items: file.items,
      schedule: (fn) => (timers.push(fn), () => {}),
      debounceMs: 1,
      triggers: createFloodTriggerReader,
    });
    // The first setting change was already in the record: index 1 is spent, nothing fires.
    expect(timers).toHaveLength(0);
    push(ev("StormDurationUpdated", { value: "Long" }));
    push(ev("SimulationStarted", { rainIntensity: "heavy" }));
    push(ev("SimulationEnded", { reason: "ByItself" }));
    expect(timers).toHaveLength(2);
    for (const t of timers) t();
    await new Promise((r) => setTimeout(r, 0));
    expect(proposed).toEqual(["second", "ended"]);
    expect(p.status()).toMatchObject({ total: 3, fired: 3 });
    p.dispose();
  });
});
