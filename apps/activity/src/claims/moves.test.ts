// Plan 012, unit G9: the moves table (packages/contracts/src/claims/claim-moves.ts)
// against the code it describes. Every entry's code reference exists; every
// action type, ladder rung, ladder target, policy row and family action
// appears; every entry names a change of state or says it aims at none; the
// per-action tiers, simulations and stamps agree with the tables the page
// itself runs on; Concord's fourteen kinds are each mapped once.
import { existsSync, readFileSync } from "node:fs";
import {
  ACTION_SPECS,
  ACTION_TYPES,
  CONCORD_MOVES,
  LADDER_RUNGS,
  MOVES,
  MOVES_NOT_BUILT,
  TIERS,
  type Tier,
} from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { LADDER_TARGET_IDS } from "../engine/ladder/targets";
import { ROWS } from "../engine/policy/causal";
import { floodAdapter } from "../sims/flooding-model/adapter";
import { wildfireAdapter } from "../sims/wildfire-model/adapter";
import { ROOT } from "./load.testkit";

// features/actions.ts touches the DOM at import, so its CAPABILITY_NEEDS table is read from its source.
const CAPABILITY_NEEDS: Record<string, string[]> = (() => {
  const text = readFileSync(new URL("apps/activity/src/features/actions.ts", ROOT), "utf8");
  const block = /export const CAPABILITY_NEEDS[^=]*=\s*\{([\s\S]*?)\n\};/.exec(text)![1]!;
  const out: Record<string, string[]> = {};
  for (const m of block.matchAll(/^\s*(\w+):\s*\[([^\]]*)\]/gm)) out[m[1]!] = [...m[2]!.matchAll(/"(\w+)"/g)].map((x) => x[1]!);
  return out;
})();

const byId = new Map(MOVES.map((m) => [m.id, m]));
const highest = (tiers: readonly Tier[]): Tier | null => (tiers.length === 0 ? null : tiers.reduce((a, b) => (TIERS.indexOf(a) >= TIERS.indexOf(b) ? a : b)));

describe("every entry's code reference exists", () => {
  for (const m of MOVES) {
    it(m.id, () => {
      expect(m.code.length).toBeGreaterThan(0);
      for (const ref of m.code) {
        const url = new URL(ref.file, ROOT);
        expect(existsSync(url), ref.file).toBe(true);
        if (ref.symbol === null) {
          expect(ref.file).toMatch(/\.hazbot$/);
          continue;
        }
        const text = readFileSync(url, "utf8");
        const declared = new RegExp(`\\b(?:const|function|class|interface|type|let)\\s+${ref.symbol}\\b`).test(text) || text.includes(`"${ref.symbol}"`);
        expect(declared, `${ref.file}: ${ref.symbol}`).toBe(true);
      }
    });
  }
});

describe("coverage of the code's moves", () => {
  it("ids are unique, and no not-built move is in the table", () => {
    expect(new Set(MOVES.map((m) => m.id)).size).toBe(MOVES.length);
    for (const n of MOVES_NOT_BUILT) expect(byId.has(n.id)).toBe(false);
  });
  // Plan 021 T2 (changeMyMind) and plan 020 FR2 (caption) each added one: 37 (merge of fr2 into flood-engine).
  // The owl (docs/completion/034-OWL.md; named edit: was 37) added owlAsk and owlLeave: 39.
  // Plan 033, unit O2 (named edit: was 39) added owlAskPicture: 40.
  it("every action type (40) has its entry, with ACTION_SPECS' tier; every action named anywhere is in the vocabulary", () => {
    expect(ACTION_TYPES).toHaveLength(40);
    for (const t of ACTION_TYPES) expect(byId.get(`action:${t}`)?.tier).toBe(ACTION_SPECS[t].tier);
    for (const m of MOVES) for (const a of m.actions) expect(ACTION_TYPES as readonly string[]).toContain(a);
  });
  it("every ladder rung (0-7), with LADDER_RUNGS' stamp and presenter", () => {
    for (const r of LADDER_RUNGS) {
      const m = byId.get(`rung:${r.rung}`)!;
      expect(m.assistance).toBe(r.records);
      expect(m.who).toBe(r.presenter);
      expect(m.rung).toBe(r.rung);
    }
    expect(MOVES.filter((m) => m.kind === "ladder-rung")).toHaveLength(LADDER_RUNGS.length);
  });
  it("every ladder target, every policy row and the statement row", () => {
    for (const t of LADDER_TARGET_IDS) expect(byId.get(`ladder:${t}`)?.kind).toBe("ladder-target");
    expect(ROWS.map((r) => r.row)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    for (const r of ROWS) expect(byId.get(`policy:row-${r.row}`)?.kind).toBe("policy-row");
    expect(byId.get("policy:statement-row")?.kind).toBe("policy-row");
  });
  it("every family action (a sibling or siblings parameter) has a sibling entry and is used by a family move", () => {
    const family = ACTION_TYPES.filter((t) => Object.keys(ACTION_SPECS[t].params).some((p) => p === "sibling" || p === "siblings" || p === "signs"));
    // Plan 021, unit T2: eleven (changeMyMind added; it is used by the move script:change-my-mind-demo).
    expect(family).toHaveLength(11);
    for (const t of family) {
      expect(byId.get(`action:${t}`)?.who).toBe("sibling");
      expect(MOVES.some((m) => m.kind !== "action" && m.actions.includes(t)) || ["lowerSigns", "raiseSign", "changeSign"].includes(t)).toBe(true);
    }
  });
  it("every tour script the simulations register has its entry", () => {
    for (const name of Object.keys(wildfireAdapter.scripts ?? {})) {
      const id = name.startsWith("tour-") ? `tour:${name.slice(5)}` : `script:${name}`;
      expect(byId.has(id), name).toBe(true);
    }
    // Plan 012, unit G12: flood's "claims-demo" (the worked demonstration's flood
    // moment) joins "tour". It is an instance of attend:hazbot (its every action is
    // one of that move's; sims/flooding-model/claims-demo.test.ts), not a new move.
    // Plan 019, unit F6 (orchestrator-named edit, 2026-12-07; was ["tour", "claims-demo"]): flood's nine page tours,
    // PROPOSED, behind tour=1. Whether they get `tour:<page>` moves in claim-moves.ts (wildfire's do) is open.
    // Unit M2 (owner's G2 marks, 2026-12-07; was ["tour", "claims-demo", "tour-a1p7", "tour-a2p1", "tour-a2p6",
    // "tour-a3p4", "tour-a4p5", "tour-a4p7", "tour-a5p2", "tour-a5p4", "tour-a5p5"]): 3a B, only the pages with something
    // new against the page before have a tour; APPROVED.
    // Plan 021, unit OX5 (named edit; was ending "tour-a5p5"): + "tour-open" (OX-D14 (a)), behind tour=1; whether it gets a
    // `tour:open` move in claim-moves.ts is open, as for flood's other page tours.
    expect(Object.keys(floodAdapter.scripts ?? {})).toEqual(["tour", "claims-demo", "tour-a1p7", "tour-a2p6", "tour-a4p5", "tour-a5p5", "tour-open"]);
  });
});

describe("each entry's shape", () => {
  it("names a change of G6 heading, or says it aims at none", () => {
    for (const m of MOVES) expect(m.aimsAt.length > 0 !== (m.aimsAtNone !== null), m.id).toBe(true);
  });
  it("its tier is the highest of its actions' tiers (null when it dispatches none)", () => {
    for (const m of MOVES) expect(m.tier, m.id).toBe(highest(m.actions.map((a) => ACTION_SPECS[a as keyof typeof ACTION_SPECS].tier)));
  });
  it("a move the menu offers is never gate or operate tier, has a scope, and its reaches are named when its scope is items", () => {
    for (const m of MOVES.filter((x) => x.menu.offered)) {
      expect(["gate", "operate"]).not.toContain(m.tier);
      expect(m.scope).not.toBe("none");
      expect(m.aimsAt.length).toBeGreaterThan(0);
      if (m.scope === "items") expect(m.reaches.length).toBeGreaterThan(0);
    }
    for (const m of MOVES.filter((x) => x.tier === "gate" || x.tier === "operate")) expect(m.menu.offered).toBe(false);
  });
  it("the capability table read from source has its ten rows", () => {
    expect(Object.keys(CAPABILITY_NEEDS)).toEqual(["openGraph", "closeGraph", "highlightGraph", "clearGraphHighlight", "setGraphRange", "highlight", "clearHighlight", "view", "restoreView", "hold"]);
  });
  it("per action, the simulations agree with the capability table and the adapters (flood lacks graphControl, highlight, predicates and a writable camera; gate anchors and the page change are wildfire's; operate is nowhere)", () => {
    const floodHas = (c: string) => (floodAdapter as unknown as Record<string, unknown>)[c] !== undefined;
    const floodReadOnlyCamera = (floodAdapter as unknown as { camera?: { readOnly?: boolean } }).camera?.readOnly === true;
    for (const t of ACTION_TYPES) {
      const m = byId.get(`action:${t}`)!;
      const sims = m.where.map((w) => w.sim);
      if (t === "operate") {
        expect(sims).toEqual([]);
        continue;
      }
      // Named edit (plan 020, unit FR2): a caption is drawn only by flood's page tours (its caption table), never
      // dispatched, so its entry names flood's four tour pages only.
      if (t === "caption") {
        expect(m.where).toEqual([{ sim: "flooding-model", pages: ["a1p7", "a2p6", "a4p5", "a5p5"] }]);
        continue;
      }
      const capable = (CAPABILITY_NEEDS[t] ?? []).every(floodHas) && !(floodReadOnlyCamera && (t === "view" || t === "restoreView"));
      const floodOk = capable && !["cover", "uncover", "nextPage"].includes(t);
      expect(sims, t).toEqual(floodOk ? ["wildfire-model", "flooding-model"] : ["wildfire-model"]);
    }
  });
});

describe("Concord's fourteen kinds of teacher move", () => {
  it("each kind of docs/pedagogy/store/teacher-guidance.json is mapped once, onto moves in the table or marked as one the avatar cannot make", () => {
    const store = JSON.parse(readFileSync(new URL("docs/pedagogy/store/teacher-guidance.json", ROOT), "utf8")) as { moves: string[] };
    expect(store.moves).toHaveLength(14);
    expect(CONCORD_MOVES.map((c) => c.concord)).toEqual(store.moves);
    for (const c of CONCORD_MOVES) {
      expect(c.moves.length > 0 !== (c.avatarCannot !== null), c.concord).toBe(true);
      for (const id of c.moves) expect(byId.has(id), id).toBe(true);
    }
  });
});
