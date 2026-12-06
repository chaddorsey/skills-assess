// Plan 018, unit S1: the moment check (pick.ts checkMomentPick, TD6; the
// owner's D3, answered (a)) and the two menu options it needs (menu.ts
// `atMoment`, `floodRules`; D10). Case "M1" is E2's first misfire: every move
// at a seen-enough moment is about a claim that has just become evidenced,
// which reach excludes, so checkPick refuses it. The moment check holds such a
// pick to the moment, the page and the menu instead. With neither option every
// menu is exactly what it was (the menu fixtures, pinned in reach.test.ts, and
// menu.test.ts pass unedited).
import { existsSync, readFileSync } from "node:fs";
import { ACTION_SPECS, FLOOD_CLAIM_MAP, FLOOD_CLAIM_PATHS, FLOOD_RULE_CHANNEL_MOVES, FLOOD_RULE_MOVES, MOVES, MOVES_NOT_BUILT, TIERS, WILDFIRE_CLAIM_MAP, WILDFIRE_CLAIM_PATHS, type Tier } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { deriveExperiences } from "./experiences";
import { ROOT, loadedFixtures } from "./load.testkit";
import { deriveTransitionMenu } from "./menu";
import { checkMomentPick, checkPick, counterpartOf } from "./pick";
import { deriveClaimsWithinReach } from "./reach";
import { buildClaimsPart, buildMomentMenus } from "./snapshot-part";
import { deriveClaimStates } from "./state";
import { tiersA2p1 } from "./tiers.testkit";

const INPUT = { map: FLOOD_CLAIM_MAP, paths: FLOOD_CLAIM_PATHS } as const;
const entries = tiersA2p1();
const reachOn = (page: string) => deriveClaimsWithinReach(FLOOD_CLAIM_MAP, FLOOD_CLAIM_PATHS, deriveClaimStates(entries, FLOOD_CLAIM_MAP)!, deriveExperiences(entries, FLOOD_CLAIM_MAP)!, page);
const POSE = { form: "intent", target: "ST-F-042" } as const;

describe("M1: the moment check accepts a pick about the moment's own claim that reach refuses as already evidenced", () => {
  const part = buildClaimsPart(entries, "a2p1", { ...INPUT, floodRules: true, menusFor: ["ST-F-042"] });
  const menus = buildMomentMenus(entries, "a2p1", ["ST-F-042"], { ...INPUT, floodRules: true });

  it("ST-F-042 is out of reach on a2p1 because it is evidenced (F3's fixture: run 1 shows it, and it was agreed)", () => {
    const c = part.reach.claims.find((x) => x.id === "ST-F-042")!;
    expect([c.inReach, c.reveals, c.outOfReachBecause.map((r) => r.kind)]).toEqual([false, "in-full", ["evidenced"]]);
    expect(part.menus).toEqual([]);
  });

  it("checkPick refuses pose:flood-card for it: pick-not-within-reach (evidenced)", () => {
    const r = checkPick(part, { claim: "ST-F-042", move: "pose:flood-card" }, POSE, MOVES, "rule");
    expect(r).toMatchObject({ ok: false, code: "pick-not-within-reach" });
    expect(r.ok ? "" : r.reason).toMatch(/evidenced/);
  });

  it("checkMomentPick accepts it, set going by the situations table's rule channel; revisit-stance too", () => {
    expect(menus.map((m) => m.claim)).toEqual(["ST-F-042"]);
    expect(checkMomentPick(part, { claim: "ST-F-042", move: "pose:flood-card" }, POSE, { claim: "ST-F-042" }, menus)).toEqual({ ok: true, pick: { claim: "ST-F-042", move: "pose:flood-card" } });
    expect(checkMomentPick(part, { claim: "ST-F-042", move: "revisit-stance" }, POSE, { claim: "ST-F-042" }, menus)).toEqual({ ok: true, pick: { claim: "ST-F-042", move: "revisit-stance" } });
  });

  it("its refusals are checkPick's codes: not the moment's claim, a page that cannot reveal it, no moment menu, a move not carried as it is made, a channel the item lacks", () => {
    const no = (pick: unknown, moment = "ST-F-042", ms = menus, carried: Parameters<typeof checkMomentPick>[2] = POSE, channel: "rule" | "proposal" = "rule") => {
      const r = checkMomentPick(part, pick, carried, { claim: moment }, ms, undefined, channel);
      return r.ok ? "ok" : r.reason;
    };
    expect(no({ claim: "ST-F-042", move: "pose:flood-card" }, "ST-F-001")).toBe('pick-not-within-reach: "ST-F-042" is not the moment\'s claim ST-F-001 or its counterpart ST-F-002');
    expect(no({ claim: "ST-F-035", move: "pose:flood-card" }, "ST-F-035")).toMatch(/^pick-not-within-reach: ST-F-035 at its moment: page a2p1 (cannot-show|not-offered|no-page)/);
    expect(no({ claim: "ST-F-042", move: "pose:flood-card" }, "ST-F-042", [])).toBe("pick-not-on-menu: no moment menu was computed for ST-F-042 on page a2p1");
    expect(no({ claim: "ST-F-042", move: "pose:flood-card" }, "ST-F-042", menus, { form: "intent", target: "ST-F-001" })).toMatch(/^pick-mismatch: pose:flood-card for ST-F-042 poses ST-F-042/);
    expect(no({ claim: "ST-F-042", move: "pose:flood-card" }, "ST-F-042", menus, POSE, "proposal")).toMatch(/^pick-not-available: pose:flood-card cannot be set going by a proposal/);
    expect(no({ claim: "ST-F-042" })).toMatch(/^invalid-pick/);
  });

  it("the counterpart of the moment's claim is the same target (M4): ST-F-002 at ST-F-001's moment", () => {
    expect(counterpartOf("flooding-model", "ST-F-001")).toBe("ST-F-002");
    expect(counterpartOf("flooding-model", "ST-F-002")).toBe("ST-F-001");
    expect(counterpartOf("flooding-model", "ST-F-042")).toBeNull();
    const ms = buildMomentMenus(entries, "a2p1", ["ST-F-001", "ST-F-002"], { ...INPUT, floodRules: true });
    const p = buildClaimsPart(entries, "a2p1", { ...INPUT, floodRules: true });
    const r = checkMomentPick(p, { claim: "ST-F-002", move: "attend:hazbot" }, { form: "actions", types: ["pointAt"], targets: [{ kind: "anchor", id: "time-slider" }] }, { claim: "ST-F-001" }, ms);
    expect(r.ok ? "ok" : r.reason).toBe("ok");
  });

  it("buildMomentMenus gives no menu for a claim the page cannot reveal", () => {
    expect(buildMomentMenus(entries, "a2p1", ["ST-F-035", "ST-F-042", "ST-F-042"], INPUT).map((m) => m.claim)).toEqual(["ST-F-042"]);
  });
});

describe("the menu options atMoment and floodRules", () => {
  it("atMoment: a menu for an evidenced claim, where without it the menu refuses", () => {
    const reach = reachOn("a2p1");
    expect(() => deriveTransitionMenu(FLOOD_CLAIM_MAP, FLOOD_CLAIM_PATHS, reach, "ST-F-042")).toThrow(/is not within reach \(evidenced\)/);
    expect(deriveTransitionMenu(FLOOD_CLAIM_MAP, FLOOD_CLAIM_PATHS, reach, "ST-F-042", { atMoment: true }).claim).toBe("ST-F-042");
  });

  it("floodRules absent or false: every menu of every fixture is byte-identical to the menu with no option", () => {
    let n = 0;
    for (const f of loadedFixtures()) {
      const map = f.sim === "wildfire-model" ? WILDFIRE_CLAIM_MAP : FLOOD_CLAIM_MAP;
      const paths = f.sim === "wildfire-model" ? WILDFIRE_CLAIM_PATHS : FLOOD_CLAIM_PATHS;
      const es = f.entries();
      const pages = [...new Set(es.flatMap((e) => (e.kind === "student-event" && e.rung !== null ? [e.rung] : [])))];
      for (const page of pages) {
        const reach = deriveClaimsWithinReach(map, paths, deriveClaimStates(es, map)!, deriveExperiences(es, map)!, page);
        for (const id of reach.withinReach) {
          const plain = JSON.stringify(deriveTransitionMenu(map, paths, reach, id));
          expect(JSON.stringify(deriveTransitionMenu(map, paths, reach, id, { floodRules: false, atMoment: false }))).toBe(plain);
          if (f.sim === "wildfire-model") expect(JSON.stringify(deriveTransitionMenu(map, paths, reach, id, { floodRules: true }))).toBe(plain);
          n++;
        }
      }
    }
    expect(n).toBeGreaterThan(0);
  });

  it("floodRules on flood: the three new moves join the menu with the rule channel, and pose:flood-card and attend:hazbot gain it", () => {
    const reach = reachOn("a2p1");
    const id = reach.withinReach.find((c) => c === "ST-F-005") ?? reach.withinReach[0]!;
    const m = deriveTransitionMenu(FLOOD_CLAIM_MAP, FLOOD_CLAIM_PATHS, reach, id, { floodRules: true, floodProposals: true });
    const plain = deriveTransitionMenu(FLOOD_CLAIM_MAP, FLOOD_CLAIM_PATHS, reach, id, { floodProposals: true });
    expect(m.items.map((i) => i.move).filter((x) => !plain.items.some((p) => p.move === x)).sort()).toEqual(FLOOD_RULE_MOVES.map((x) => x.id).sort());
    for (const nm of FLOOD_RULE_MOVES.map((x) => x.id)) expect(m.items.find((i) => i.move === nm)?.channels, nm).toEqual(["rule"]);
    for (const nm of FLOOD_RULE_CHANNEL_MOVES) {
      const item = m.items.find((i) => i.move === nm);
      if (item) expect(item.channels, nm).toEqual([...plain.items.find((i) => i.move === nm)!.channels, "rule"]);
    }
  });

  it("offer-first-run points only at Start", () => {
    const reach = reachOn("a2p1");
    const id = reach.withinReach[0]!;
    const part = buildClaimsPart(entries, "a2p1", { ...INPUT, floodRules: true, menusFor: [id] });
    const ok = checkPick(part, { claim: id, move: "offer-first-run" }, { form: "actions", types: ["lookAt", "pointAt"], targets: [{ kind: "anchor", id: "start-stop-button" }, { kind: "anchor", id: "start-stop-button" }] }, [...MOVES, ...FLOOD_RULE_MOVES], "rule");
    expect(ok.ok ? "ok" : ok.reason).toBe("ok");
    const bad = checkPick(part, { claim: id, move: "offer-first-run" }, { form: "actions", types: ["pointAt"], targets: [{ kind: "anchor", id: "restart-button" }] }, [...MOVES, ...FLOOD_RULE_MOVES], "rule");
    expect(bad.ok ? "ok" : bad.reason).toBe('pick-mismatch: action 0 points at {"kind":"anchor","id":"restart-button"}: offer-first-run points only at anchor:start-stop-button');
  });
});

describe("the new rows (contracts FLOOD_RULE_MOVES, D10), checked as moves.test.ts checks MOVES", () => {
  it("ids new to the table and to MOVES_NOT_BUILT; flood only; channel rule only; each code reference exists", () => {
    for (const m of FLOOD_RULE_MOVES) {
      expect(MOVES.some((x) => x.id === m.id), m.id).toBe(false);
      expect(MOVES_NOT_BUILT.some((x) => x.id === m.id), m.id).toBe(false);
      expect(m.where.map((w) => w.sim)).toEqual(["flooding-model"]);
      expect(m.channels).toEqual(["rule"]);
      for (const ref of m.code) {
        const url = new URL(ref.file, ROOT);
        expect(existsSync(url), ref.file).toBe(true);
        expect(new RegExp(`\\b(?:const|function|class|interface|type|let)\\s+${ref.symbol}\\b`).test(readFileSync(url, "utf8")), `${ref.file}: ${ref.symbol}`).toBe(true);
      }
    }
    expect(FLOOD_RULE_MOVES.map((m) => m.id)).toEqual(["revisit-stance", "suggest-comparison", "offer-first-run"]);
    for (const id of FLOOD_RULE_CHANNEL_MOVES) expect(MOVES.find((m) => m.id === id)?.where.some((w) => w.sim === "flooding-model"), id).toBe(true);
  });
  it("tier the highest of its actions'; offered, so never gate or operate, with a scope and a heading; words only the approved table or none", () => {
    const highest = (ts: readonly Tier[]): Tier | null => (ts.length === 0 ? null : ts.reduce((a, b) => (TIERS.indexOf(a) >= TIERS.indexOf(b) ? a : b)));
    for (const m of FLOOD_RULE_MOVES) {
      expect(m.tier, m.id).toBe(highest(m.actions.map((a) => ACTION_SPECS[a as keyof typeof ACTION_SPECS].tier)));
      expect(m.menu.offered).toBe(true);
      expect(["gate", "operate"]).not.toContain(m.tier);
      expect(m.scope).not.toBe("none");
      expect(m.aimsAt.length).toBeGreaterThan(0);
      expect(["none", "approved-table"]).toContain(m.words);
      expect(m.actions).not.toContain("say");
      expect(m.actions).not.toContain("setPrompt");
    }
  });
});
