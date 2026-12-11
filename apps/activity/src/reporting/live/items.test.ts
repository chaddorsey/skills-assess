// The evidence the signal counts (./items.ts): for a simulation with an extractor it is exactly the critical-thinking
// items the dashboard shows; for one without, the record's own products and first moves; and the tracker announces
// only what is new.
import { readCtRuleSet } from "@hazbot/reporting";
import type { EvidenceEntry } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import rulesJson from "../../../../../packages/reporting/rules/ct-rules-3.json";
import { buildDashboard } from "../dashboard/model";
import { demoRecord, DEMO_SIM } from "../summary/demo";
import { createEvidenceTracker, hasExtractor, liveEvidence } from "./items";

const record = demoRecord();

describe("liveEvidence", () => {
  it("for flood, is the dashboard's critical-thinking items, no more and no fewer", () => {
    const dash = buildDashboard(record, DEMO_SIM, readCtRuleSet(rulesJson), Date.UTC(2026, 11, 10));
    const ids = new Set(dash.frameworks.find((f) => f.hasLevels)!.indicators.flatMap((i) => i.items.map((x) => x.id)));
    const live = liveEvidence(record, DEMO_SIM);
    expect(new Set(live.map((x) => x.id))).toEqual(ids);
    expect(live.length).toBe(ids.size);
    expect(live.every((x) => x.interpreted && x.what !== "")).toBe(true);
    expect(live.map((x) => x.at)).toEqual([...live.map((x) => x.at)].sort((a, b) => a - b));
  });

  it("knows which simulations have an extractor", () => {
    expect(["wildfire-model", "flooding-model", "evolution-readiness"].map(hasExtractor)).toEqual([true, true, true]);
    expect(["connected-bio-spaces", "lab"].map(hasExtractor)).toEqual([false, false]);
  });

  it("for a simulation with no extractor, lists a student's products and the first of each kind of move on a page", () => {
    const base = { rung: "p1", assistance: "unaided" } as const;
    const entries = [
      { seq: 1, at: 10, kind: "session", sessionId: "s", sim: "connected-bio-spaces" },
      { seq: 2, at: 20, kind: "student-event", name: "Mouse.setShowSex", data: {}, actor: "student", causeSeq: null, ...base },
      { seq: 3, at: 30, kind: "student-event", name: "Mouse.setShowSex", data: {}, actor: "student", causeSeq: null, ...base },
      { seq: 4, at: 40, kind: "student-event", name: "Mouse.setShowSex", data: {}, actor: "hazbot", causeSeq: null, ...base },
      { seq: 5, at: 50, kind: "student-event", name: "Mouse.setShowSex", data: {}, actor: "student", causeSeq: null, ...base, rung: "p2" },
      { seq: 6, at: 60, kind: "thinking", text: "  ", ...base },
      { seq: 7, at: 70, kind: "thinking", text: "Darker mice survive on dark sand.", ...base },
    ] as unknown as EvidenceEntry[];
    const live = liveEvidence(entries, "connected-bio-spaces");
    expect(live.map((x) => x.id)).toEqual(["entry:2", "entry:5", "entry:7"]);
    expect(live[0]!.what).toBe("First time on this page: set show sex");
    expect(live.every((x) => !x.interpreted)).toBe(true);
  });
});

describe("createEvidenceTracker", () => {
  it("does not announce what the record already held, then announces each new piece once", () => {
    const track = createEvidenceTracker();
    const cut = record.findIndex((e) => e.rung === "a4p5");
    const early = record.slice(0, cut);
    const before = liveEvidence(early, DEMO_SIM).length;
    const after = liveEvidence(record, DEMO_SIM);
    expect(track(early, DEMO_SIM)).toEqual({ fresh: 0, total: before });
    expect(track(early, DEMO_SIM)).toEqual({ fresh: 0, total: before });
    const earlyIds = new Set(liveEvidence(early, DEMO_SIM).map((x) => x.id));
    const fresh = after.filter((x) => !earlyIds.has(x.id)).length;
    expect(fresh).toBeGreaterThan(0);
    expect(track(record, DEMO_SIM)).toEqual({ fresh, total: after.length });
    expect(track(record, DEMO_SIM)).toEqual({ fresh: 0, total: after.length });
  });

  it("takes a record that got shorter (started over) as a new baseline, unannounced", () => {
    const track = createEvidenceTracker();
    track(record, DEMO_SIM);
    const cut = record.findIndex((e) => e.rung === "a2p1");
    expect(track(record.slice(0, cut), DEMO_SIM).fresh).toBe(0);
    expect(track(record, DEMO_SIM).fresh).toBeGreaterThan(0);
  });
});
