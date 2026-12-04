// Plan 012, unit G11: a recorded proposal that picks a move from the claims
// menu. The files are fixtures/claims-map/proposals/*.json, in the existing
// recorded format (recorded.ts parseRecordedFile), replayed by the existing
// recorded proposer on the first run's end, with the built-in policy off and
// the external given the statement table and wildfire's claim table. They
// sit under fixtures/claims-map/, not under fixtures/wildfire-model/engine/
// proposals/, so the page's bundled library (library.ts) does not hold them:
// nothing new is selectable on a student's page (docs/completion/012-G11.md).
// (Plan 012, G12 bundles one other file of that folder, claims-demo.json, for
// the worked demonstration: engine/external/claims-demo.test.ts.)
// No model, no network: guardNetwork() below.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ENGINE_TIMING, MOVES, PROPOSAL_REJECTIONS, WILDFIRE_CLAIM_MAP, WILDFIRE_CLAIM_PATHS, type ClaimsSnapshot } from "@hazbot/contracts";
import { checkPick } from "../../claims/pick";
import { buildClaimsPart } from "../../claims/snapshot-part";
import { createRecordedProposer, parseRecordedFile, type RecordedProposal } from "./recorded";
import { FAIR, RESULTS, guardNetwork, load, runFor, sparks, type World } from "./world.testkit";

guardNetwork();

const DEBOUNCE = ENGINE_TIMING.debounceMs;
const DIR = new URL("../../../../../fixtures/claims-map/proposals/", import.meta.url);
const CLAIMS = { map: WILDFIRE_CLAIM_MAP, paths: WILDFIRE_CLAIM_PATHS };

const itemsOf = (name: string): readonly RecordedProposal[] => {
  const f = parseRecordedFile(JSON.parse(readFileSync(new URL(`${name}.json`, DIR), "utf8")));
  if (!f.ok) throw new Error(f.error);
  return f.items;
};

// a2p3, the statement table and the claim table, policy off; sparks and one
// fair run (default zone against Medium Drought), so the first run's end fires
// the file. Returns the world and the snapshot's claims part as the proposer
// saw it (taken just before the run ended is the same: nothing in between),
// with the menu of every claim within reach computed (plan 012, G12: the
// snapshot itself carries menus only for named claims, and CLAIMS names none).
async function replay(name: string, opts: { claims?: boolean } = {}): Promise<{ w: World; results: unknown[]; part: ClaimsSnapshot | undefined }> {
  const w = load({ policy: false, statements: true, ...(opts.claims === false ? {} : { claims: CLAIMS }) });
  const p = createRecordedProposer({ record: w.record, external: w.external, items: itemsOf(name), schedule: w.clock.schedule, debounceMs: DEBOUNCE });
  sparks(w);
  await runFor(w, FAIR, [RESULTS.FLAT_1, RESULTS.MEDIUM]);
  const bare = w.external.snapshot().claims;
  const part = bare && buildClaimsPart(w.record.entries(), bare.page, { ...CLAIMS, menusFor: bare.reach.withinReach });
  await w.clock.advance(DEBOUNCE + 1);
  return { w, results: p.status().results.map((r) => r.result), part };
}

describe("the state the picks are made in (a2p3 after one fair run)", () => {
  it("ST-W-003 is within reach and its menu holds ladder:graph-tab, pose:card and attend:hazbot, each usable now; ST-W-021 is not within reach; ST-W-006's pose:card cannot be used here", async () => {
    const { w, part } = await replay("pick-ladder");
    // G12: the snapshot the proposer is shown names no menu, so carries none.
    expect(w.external.snapshot().claims).toMatchObject({ menusFor: [], menus: [] });
    expect(part!.reach.withinReach).toEqual(["ST-W-003", "ST-W-006", "ST-W-008", "ST-W-010", "ST-W-011", "ST-W-012", "ST-W-013", "ST-W-014", "ST-W-015", "ST-W-016", "ST-W-018", "ST-W-020"]);
    const menu = part!.menus.find((m) => m.claim === "ST-W-003")!;
    // Plan 012, G14: the affordance tour joins the menu (the claim's path needs the map, the graph, the spark and the terrain).
    expect(menu.items.map((i) => i.move)).toEqual(["ladder:thinking-box", "ladder:graph-tab", "ladder:graph-line", "ladder:burned-region", "pose:card", "pose:sibling-sign", "attend:hazbot", "attend:sibling", "reveal:graph", "tour:affordance"]);
    for (const m of ["ladder:graph-tab", "pose:card", "attend:hazbot"]) expect(menu.items.find((i) => i.move === m)!.notNow, m).toEqual([]);
    expect(part!.reach.claims.find((c) => c.id === "ST-W-021")!.outOfReachBecause).toEqual([
      { kind: "requires", edge: "DE-W-13", to: "ST-W-016", status: "not-observed" },
      { kind: "page", reveals: "in-part-only" },
    ]);
    expect(part!.menus.find((m) => m.claim === "ST-W-006")!.items.find((i) => i.move === "pose:card")!.notNow).toEqual([{ kind: "statement-not-on-page", statement: "ST-W-006", page: "a2p3" }]);
  });
});

describe("a pick from the menu is validated and carried out by the existing path", () => {
  it("pick-ladder.json: ladder:graph-tab for ST-W-003 starts a notice on the graph tab, source model", async () => {
    const { w, results } = await replay("pick-ladder");
    expect(results).toEqual([{ ok: true, form: "intent", episode: expect.any(Number), rung: 1, pick: { claim: "ST-W-003", move: "ladder:graph-tab" } }]);
    expect(w.supports().map((s) => ({ intent: s.intent, target: s.target, ladderRung: s.ladderRung, source: s.source }))).toEqual([{ intent: "notice", target: "graph-tab", ladderRung: 1, source: "model" }]);
    expect(w.of("action-rejected")).toEqual([]);
    expect(w.requests.every((r) => r.source === "model")).toBe(true);
  });

  it("pick-statement.json: pose:card for ST-W-003 poses ST-W-003 by id through a support of source model, no words from the proposal", async () => {
    const { w, results } = await replay("pick-statement");
    expect(results).toEqual([{ ok: true, form: "intent", statementId: "ST-W-003", episode: expect.any(Number), rung: 6, pick: { claim: "ST-W-003", move: "pose:card" } }]);
    const posings = w.of("statement").filter((e) => e.response === null);
    expect(posings.map((p) => p.statementId)).toEqual(["ST-W-003"]);
    expect(w.of("support").find((s) => s.seq === posings[0]!.supportSeq)).toMatchObject({ intent: "rival", target: "ST-W-003", ladderRung: 6, source: "model" });
    expect(w.of("action-rejected")).toEqual([]);
  });

  it("pick-attend.json: attend:hazbot for ST-W-003 dispatches the two indicate actions, source model, and nothing else", async () => {
    const { w, results } = await replay("pick-attend");
    expect(results).toEqual([{ ok: true, form: "actions", seqs: [expect.any(Number), expect.any(Number)], pick: { claim: "ST-W-003", move: "attend:hazbot" } }]);
    expect(w.requests.map((r) => [r.source, r.action.type])).toEqual([
      ["model", "lookAt"],
      ["model", "pulse"],
    ]);
    expect(w.supports()).toEqual([]);
    expect(w.of("action-rejected")).toEqual([]);
  });
});

describe("pick-rejections.json: a pick outside the menu is rejected with a stated reason, one record entry each, and nothing happens", () => {
  const expected: [string, string, RegExp][] = [
    ["a claim not within reach", "pick-not-within-reach", /^pick-not-within-reach: ST-W-021 is not within reach on page a2p3: requires ST-W-016 \(DE-W-13, not-observed\); page in-part-only$/],
    ["a statement that is no claim of the map", "pick-not-within-reach", /^pick-not-within-reach: "ST-X-001" is not a claim of the wildfire-model map$/],
    ["a move not on the claim's menu", "pick-not-on-menu", /^pick-not-on-menu: ladder:setup-button is not on the menu of ST-W-003 on page a2p3 \(the menu: ladder:thinking-box, ladder:graph-tab, /],
    ["a gate-tier move", "pick-not-on-menu", /^pick-not-on-menu: action:hold is never on a menu: Tier gate: the menu never offers a hold, a cover or an operation/],
    ["an operate-tier move", "pick-not-on-menu", /^pick-not-on-menu: action:operate is never on a menu: Tier operate/],
    ["a gate-tier action inside an attention move", "pick-mismatch", /^pick-mismatch: action 1 "cover" \(tier gate\) is not attend:hazbot's \(its actions: lookAt, moveTo, stepTo, pointAt, pulse, clearPulse, goHome\)$/],
    ["an operate-tier action inside an attention move", "pick-mismatch", /^pick-mismatch: action 0 "operate" \(tier operate\) is not attend:hazbot's/],
    ["a move on the menu that cannot be used now", "pick-not-available", /^pick-not-available: pose:card for ST-W-006 cannot be used now: statement-not-on-page$/],
    ["an intent on another target than the move's", "pick-mismatch", /^pick-mismatch: ladder:graph-tab is an intent on graph-tab, not on "setup-button"$/],
    ["a posing of another statement than the claim's", "pick-mismatch", /^pick-mismatch: pose:card for ST-W-003 poses ST-W-003, not "ST-W-013"$/],
    ["a pick that is not an object", "invalid-pick", /^invalid-pick: pick must be an object \{claim, move\}, got "ST-W-003"$/],
    ["a pick with a key beside claim and move", "invalid-pick", /^invalid-pick: pick has unknown key\(s\): "note"$/],
  ];

  it("the file holds the twelve cases, in this order", () => {
    expect(itemsOf("pick-rejections")).toHaveLength(expected.length);
  });

  it("each is rejected at the proposal stage with its code and reason; no support, no dispatch, no posing, no refusal", async () => {
    const { w, results } = await replay("pick-rejections");
    expect(results).toHaveLength(expected.length);
    const rejected = w.of("action-rejected");
    expect(rejected).toHaveLength(expected.length);
    expected.forEach(([what, code, reason], i) => {
      expect(results[i], what).toMatchObject({ ok: false, stage: "proposal", code });
      expect((results[i] as { reason: string }).reason, what).toMatch(reason);
      expect(rejected[i], what).toMatchObject({ source: "model", code: PROPOSAL_REJECTIONS[code as keyof typeof PROPOSAL_REJECTIONS], reason: (results[i] as { reason: string }).reason });
    });
    expect(w.supports()).toEqual([]);
    expect(w.requests).toEqual([]);
    expect(w.of("statement")).toEqual([]);
    expect(w.of("intent-refused")).toEqual([]);
  });
});

describe("without a claim table nothing changes", () => {
  it("a pick is an unknown key, as before G11, and the snapshot has no claims", async () => {
    const { w, results, part } = await replay("pick-ladder", { claims: false });
    expect(part).toBeUndefined();
    expect("claims" in w.external.snapshot()).toBe(false);
    expect(results).toEqual([{ ok: false, form: null, stage: "proposal", code: "unknown-key", reason: 'unknown-key: unknown key(s): "pick"' }]);
    expect(w.supports()).toEqual([]);
  });

  it("with a claim table, a proposal without a pick is handled exactly as before", async () => {
    const w = load({ policy: false, statements: true, claims: CLAIMS });
    sparks(w);
    await runFor(w, FAIR, [RESULTS.FLAT_1, RESULTS.MEDIUM]);
    const r = await w.external.propose({ intent: { name: "notice", target: "graph-tab", rung: 1 } });
    expect(r).toEqual({ ok: true, form: "intent", episode: expect.any(Number), rung: 1 });
  });
});

describe("checkPick, directly", () => {
  it("a pick passes only with what the move carries; a move with no proposal channel is not available", async () => {
    const { part } = await replay("pick-ladder");
    expect(checkPick(part!, { claim: "ST-W-003", move: "ladder:graph-tab" }, { form: "none" })).toMatchObject({ ok: false, code: "pick-mismatch" });
    expect(checkPick(part!, { claim: "ST-W-003", move: "ladder:graph-tab" }, { form: "actions", types: ["pointAt"] })).toMatchObject({ ok: false, code: "pick-mismatch" });
    expect(checkPick(part!, { claim: "ST-W-003", move: "attend:hazbot" }, { form: "intent", target: "graph-tab" })).toMatchObject({ ok: false, code: "pick-mismatch" });
    expect(checkPick(part!, { claim: "ST-W-003", move: "nope" }, { form: "none" })).toMatchObject({ ok: false, code: "pick-not-on-menu", reason: 'pick-not-on-menu: no such move "nope" in the moves table' });
    // A menu item whose channels hold no `proposal` (flood's, and wildfire's script-only moves) cannot be picked.
    const scriptOnly = { ...part!, menus: part!.menus.map((m) => ({ ...m, items: m.items.map((i) => (i.move === "attend:hazbot" ? { ...i, channels: ["script" as const] } : i)) })) };
    expect(checkPick(scriptOnly, { claim: "ST-W-003", move: "attend:hazbot" }, { form: "actions", types: ["pointAt"] })).toMatchObject({ ok: false, code: "pick-not-available" });
    // Plan 012, G12: held to the script channel (flood's demonstration), the same item passes.
    expect(checkPick(scriptOnly, { claim: "ST-W-003", move: "attend:hazbot" }, { form: "actions", types: ["pointAt"] }, MOVES, "script")).toEqual({ ok: true, pick: { claim: "ST-W-003", move: "attend:hazbot" } });
    // G12: a part that does not carry the picked claim's menu refuses the pick, never passes it.
    const without = { ...part!, menusFor: [], menus: part!.menus.filter((m) => m.claim !== "ST-W-003") };
    expect(checkPick(without, { claim: "ST-W-003", move: "ladder:graph-tab" }, { form: "intent", target: "graph-tab" })).toEqual({
      ok: false,
      code: "pick-not-on-menu",
      reason: "pick-not-on-menu: no menu was computed for ST-W-003 (the part's menusFor: none)",
    });
    // Every move a menu offers on wildfire has a form checkPick can match: a ladder target, a posing, or actions
    // (plan 012, G14: an affordance tour is actions too).
    for (const m of MOVES.filter((x) => x.menu.offered && x.where.some((w) => w.sim === "wildfire-model"))) {
      expect(["ladder-target", "statement-posing", "action", "family", "tour"], m.id).toContain(m.kind);
    }
  });
});
