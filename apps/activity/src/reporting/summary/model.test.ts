// The summary view's model (./model.ts): the trend rule, the set-up comparison, and, over the sample record
// (./demo.ts), that the summary says only what the researcher dashboard's model holds.
import { readCtRuleSet } from "@hazbot/reporting";
import { describe, expect, it } from "vitest";
import rulesJson from "../../../../../packages/reporting/rules/ct-rules-3.json";
import { buildDashboard } from "../dashboard/model";
import { demoRecord, DEMO_SIM } from "./demo";
import { buildSummary, differingLines, summaryFrom, trendOf, type SkillSummary } from "./model";
import * as words from "./words";

const lv = (levelIndex: number) => ({ state: "level" as const, levelIndex });
const notSeen = { state: "not-seen" as const, levelIndex: -1 };
const noChance = { state: "no-chance" as const, levelIndex: -1 };

describe("trendOf: one fixed rule", () => {
  it("needs three pages that gave a chance; pages that did not ask for the skill do not count", () => {
    expect(trendOf([])).toBe("too-early");
    expect(trendOf([lv(0), lv(1)])).toBe("too-early");
    expect(trendOf([lv(0), noChance, noChance, lv(1)])).toBe("too-early");
  });
  it("steady when every page with a chance is the same", () => {
    expect(trendOf([lv(1), lv(1), noChance, lv(1)])).toBe("steady");
    expect(trendOf([notSeen, notSeen, notSeen])).toBe("steady");
  });
  it("growing only when the latest is above the first and at least as high as everything before it", () => {
    expect(trendOf([lv(0), lv(0), lv(1)])).toBe("growing");
    expect(trendOf([notSeen, lv(0), lv(1), lv(1)])).toBe("growing");
    expect(trendOf([lv(0), lv(2), lv(1)])).toBe("uneven");
  });
  it("a lower later page is uneven, never a decline", () => {
    expect(trendOf([lv(1), lv(1), lv(0)])).toBe("uneven");
    expect(trendOf([lv(1), notSeen, lv(1)])).toBe("uneven");
    expect(Object.values(words.TREND_WORDS).join(" ")).not.toMatch(/declin|fall|wors|drop/i);
  });
});

describe("differingLines", () => {
  it("names the set-up lines on which runs differ, with both values", () => {
    expect(differingLines([["Rain: Light", "Land: Present"], ["Rain: Heavy", "Land: Present"]])).toEqual(["Rain: Light / Heavy"]);
    expect(differingLines([["Rain: Light"], ["Rain: Light"]])).toEqual([]);
    expect(differingLines([["Rain: Light"]])).toEqual([]);
    expect(differingLines([["Rain: Light", "Levee: 1"], ["Rain: Light"]])).toEqual(["Levee: 1 / —"]);
  });
});

describe("the reader-facing words", () => {
  it("never use the words the reporting layer forbids", () => {
    const all = JSON.stringify(words, (_k, v) => (typeof v === "function" ? String(v) : v));
    for (const w of ["correct", "incorrect", "wrong", "failed", "mistake", "properly"]) expect(all.toLowerCase(), w).not.toContain(w);
  });
  it("have a cue only for levels a rule of the rule set gives, and one for every such level", () => {
    const rs = readCtRuleSet(rulesJson);
    for (const [id, w] of Object.entries(words.SKILL_PLAIN)) {
      const ruled = [...new Set(rs.rules.filter((r) => r.indicator === id).map((r) => r.level))].sort();
      expect(Object.keys(w.cues).sort(), id).toEqual(ruled);
    }
  });
});

describe("the summary over the sample record", () => {
  const rs = readCtRuleSet(rulesJson);
  const now = Date.UTC(2026, 11, 10);
  const entries = demoRecord();
  const dash = buildDashboard(entries, DEMO_SIM, rs, now);
  const sum = buildSummary(entries, DEMO_SIM, rs, now);
  const skills: SkillSummary[] = sum.components.flatMap((c) => c.skills);
  const ct = dash.frameworks.find((f) => f.hasLevels)!;

  it("is the dashboard's levels, skill by skill, and computes none", () => {
    expect(summaryFrom(dash, entries)).toEqual(sum);
    expect(skills.map((s) => s.id)).toEqual(ct.indicators.map((i) => i.id));
    for (const ind of ct.indicators) {
      const s = skills.find((x) => x.id === ind.id)!;
      expect(s.level, ind.id).toBe(ind.level?.level ?? null);
      // A point is an activity: the highest of its pages' own levels.
      for (const p of s.points) {
        const levels = ind.pages.filter((x) => p.pages.includes(x.page)).flatMap((x) => (x.level === null ? [] : [x.level]));
        const rank = ["Exploring", "Analyzing", "Integrating", "Extending"];
        expect(p.level, `${ind.id} ${p.page}`).toBe(levels.length === 0 ? null : levels.sort((a, b) => rank.indexOf(b) - rank.indexOf(a))[0]);
      }
      expect(s.points.flatMap((p) => p.pages), ind.id).toEqual(ind.pages.map((p) => p.page));
      const n = (s.lead ? 1 : 0) + s.others.length;
      expect(n, ind.id).toBe(ind.items.length);
    }
  });

  it("a component's level is the highest of its skills'", () => {
    for (const c of sum.components) expect(c.levelIndex).toBe(Math.max(-1, ...c.skills.map((s) => s.levelIndex)));
  });

  it("a skill with a level leads with an example the level rests on", () => {
    const levelled = skills.filter((s) => s.level !== null);
    expect(levelled.length).toBeGreaterThanOrEqual(5);
    for (const s of levelled) expect(s.lead?.inBasis, s.id).toBe(true);
  });

  it("an example's count line counts that kind of evidence for that skill", () => {
    for (const s of skills) {
      const all = [...(s.lead ? [s.lead] : []), ...s.others];
      for (const e of all) {
        const same = all.filter((x) => x.descriptor === e.descriptor);
        expect(e.ofKind).toBe(same.length);
        const act = (page: string): string => /^(a\d+)p\d+$/.exec(page)?.[1] ?? page;
        const total = new Set(dash.header.pages.map(act)).size;
        expect(e.countLine).toContain(`Seen ${same.length} time${same.length === 1 ? "" : "s"} across ${new Set(same.map((x) => act(x.page))).size} of ${total} activities`);
      }
    }
  });

  it("shows a claim with the runs attached to it, and what two compared runs differ in", () => {
    const all = skills.flatMap((s) => [...(s.lead ? [s.lead] : []), ...s.others]);
    const claim = all.find((e) => e.card.claim !== null && e.card.runs.some((r) => r.stance === "supports"));
    expect(claim).toBeDefined();
    expect(claim!.narration).toContain(claim!.card.claim!.text.slice(0, 20));
    expect(claim!.narration).toContain("attached in support");
    const pair = all.find((e) => e.descriptor === "ran-pair-differing-in-one-variable");
    expect(pair).toBeDefined();
    expect(pair!.card.runs.length).toBe(2);
    expect(pair!.card.differ.length).toBe(1);
    expect(pair!.narration).toContain("differ only in");
  });

  it("has a timeline over the record's pages, oldest first, and at least one skill growing", () => {
    for (const s of skills) expect(s.points.map((p) => p.page)).toEqual(sum.header.pages.map((p) => p.page));
    expect(sum.header.pages.map((p) => p.label)).toEqual(["Activity 1", "Activity 2", "Activity 4"]);
    expect(sum.headline).toMatchObject({ activities: 3, total: 9, note: null });
    expect(sum.headline.placed).toBe(skills.filter((s) => s.level !== null).length);
    expect(sum.headline.growing).toEqual(skills.filter((s) => s.trend === "growing").map((s) => s.title));
    const ats = sum.header.pages.map((p) => p.at!);
    expect([...ats].sort((a, b) => a - b)).toEqual(ats);
    expect(skills.some((s) => s.trend === "growing")).toBe(true);
    for (const s of skills) expect(s.trend).toBe(trendOf(s.points));
  });
});
