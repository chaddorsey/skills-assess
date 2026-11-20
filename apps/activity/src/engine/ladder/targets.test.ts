// Unit E6: the target table, the uptake tests, fade and the budget as pure parts.
import { describe, expect, it } from "vitest";
import { ACTION_SPECS, ENGINE_BUDGET, ENGINE_TARGET_IDS, type EvidenceEntry, type LadderRung } from "@hazbot/contracts";
import { createBudget } from "./budget";
import { fadeStart, memoryFromHistory } from "./fade";
import { LADDER_TARGETS, LADDER_TARGET_IDS, isUptake, realisation, uptakeIn } from "./targets";

const ev = (seq: number, name: string, actor: "student" | "hazbot" = "student"): EvidenceEntry => ({
  seq,
  at: seq,
  rung: "plainsTwoZone",
  kind: "student-event",
  name,
  data: null,
  actor,
  causeSeq: actor === "hazbot" ? seq - 1 : null,
  assistance: "unaided",
  supportSeq: null,
});

describe("targets", () => {
  it("covers every engine target but `instructions`", () => {
    expect([...LADDER_TARGET_IDS, "instructions"].sort()).toEqual([...ENGINE_TARGET_IDS].sort());
  });

  it("availability per target and rung (series zone1, no thinking-box place, no words)", () => {
    const table = Object.fromEntries(
      LADDER_TARGET_IDS.map((t) => [
        t,
        ([0, 1, 2, 3, 4, 5, 6, 7] as LadderRung[]).filter((r) => realisation(LADDER_TARGETS[t], r, { series: "zone1" }) !== null),
      ]),
    );
    expect(table).toEqual({
      "graph-tab": [0, 1, 2, 3, 4, 5],
      "graph-line": [0, 1, 2, 3, 4, 5],
      "thinking-box": [0],
      "setup-button": [0, 1, 2, 3],
      "burned-region": [0, 1, 2, 3, 4],
    });
  });

  it("no realisation uses a tier above annotate, and none is `operate`", () => {
    const opts = { series: "zone3", thinkingBox: { kind: "surface", id: "prompt" } } as const;
    for (const t of LADDER_TARGET_IDS) {
      for (const r of [1, 2, 3, 4, 5] as LadderRung[]) {
        for (const a of realisation(LADDER_TARGETS[t], r, opts) ?? []) {
          expect(["indicate", "view", "annotate"], `${t}@${r} ${a.type}`).toContain(ACTION_SPECS[a.type].tier);
        }
      }
    }
  });

  it("uptake: the student's act only — never a Hazbot echo", () => {
    const tab = LADDER_TARGETS["graph-tab"];
    expect(isUptake(tab, ev(5, "ChartTabShown"))).toBe(true);
    expect(isUptake(tab, ev(5, "ChartTabShown", "hazbot"))).toBe(false);
    expect(isUptake(tab, ev(5, "ChartTabHidden"))).toBe(false);
    const entries = [ev(3, "ChartTabShown"), ev(6, "ChartTabShown", "hazbot"), ev(8, "ChartTabShown")];
    expect(uptakeIn(tab, entries, 4)?.seq).toBe(8);
    expect(uptakeIn(tab, entries, 8)).toBeNull();
    expect(isUptake(LADDER_TARGETS["setup-button"], ev(2, "TerrainPanelButtonClicked"))).toBe(true);
    // Unobservable targets never take up.
    for (const t of ["graph-line", "burned-region"] as const) {
      expect(LADDER_TARGETS[t].observable).toBe(false);
      for (const name of ["ChartTabShown", "SimulationStarted", "TerrainPanelButtonClicked"]) {
        expect(isUptake(LADDER_TARGETS[t], ev(2, name))).toBe(false);
      }
    }
  });
});

describe("fade", () => {
  it("one below the last episode's highest rung, floor 0; null with no history", () => {
    expect(fadeStart({ lastRung: null, lastNeededSeq: null })).toBeNull();
    expect(fadeStart({ lastRung: 0, lastNeededSeq: null })).toBe(0);
    expect(fadeStart({ lastRung: 1, lastNeededSeq: 3 })).toBe(0);
    expect(fadeStart({ lastRung: 5, lastNeededSeq: 3 })).toBe(4);
  });

  it("memory from history: the latest support's rung, and the latest support at rung ≥ 1", () => {
    const s = (seq: number, ladderRung: LadderRung, target = "graph-tab" as const): EvidenceEntry => ({
      seq,
      at: seq,
      rung: null,
      kind: "support",
      intent: "notice",
      target,
      ladderRung,
      source: "rules",
    });
    const m = memoryFromHistory([s(1, 1), s(2, 2), s(5, 0), s(7, 3, "setup-button" as never)]);
    expect(m.get("graph-tab")).toEqual({ lastRung: 0, lastNeededSeq: 2 });
    expect(m.get("setup-button")).toEqual({ lastRung: 3, lastNeededSeq: 7 });
  });
});

describe("budget", () => {
  it("refusal order: budget, then run-in-progress, then quiet-interval; supersede skips quiet only", () => {
    const b = createBudget();
    expect(b.check(3, 0, true, false)).toBe("run-in-progress");
    expect(b.check(2, 0, true, false)).toBeNull();
    b.started();
    b.ended(1_000);
    expect(b.check(1, 1_000 + ENGINE_BUDGET.minQuietIntervalMs - 1, false, false)).toBe("quiet-interval");
    expect(b.check(1, 1_001, false, true)).toBeNull();
    expect(b.check(1, 1_000 + ENGINE_BUDGET.minQuietIntervalMs, false, false)).toBeNull();
    for (let i = 1; i < ENGINE_BUDGET.maxInterventionsPerPageVisit; i++) b.started();
    expect(b.check(3, 0, true, true)).toBe("budget");
    expect(b.snapshot()).toEqual({ started: 6, remaining: 0, lastEndedAt: 1_000 });
    b.newPageVisit();
    expect(b.snapshot()).toEqual({ started: 0, remaining: 6, lastEndedAt: null });
    expect(b.cap(true)).toBe(2);
    expect(b.cap(false)).toBe(7);
  });
});
