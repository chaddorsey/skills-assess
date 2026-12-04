// Plan 012, unit G12: flood's half of the worked demonstration is a script
// chosen at page load (`?script=claims-demo`; the owner's decision of
// 2026-12-03). Flood has no proposal path, so the script's pick
// (FLOOD_SCRIPT_PICKS) is held against the menu derived from the record with
// the same check a proposal's pick meets (claims/pick.ts), on the script
// channel:
//  - the script parses with flood's vocabulary, waits on no predicate, and every
//    action it carries is one of attend:hazbot's (the pick's move);
//  - what it points at are the picked claim's G3 items, by G9's pairing of
//    anchors with items (claim-moves.ts POINTABLE_BASIS: rain-intensity is the
//    rain amount, rain-duration the storm length, graph-tab the graph);
//  - on a2p1 with nothing done yet (the moment the e2e spec plays), ST-F-008 is
//    within reach and the pick passes on the script channel, and is refused on
//    the proposal channel (flood's menus offer no proposal).
import { FLOOD_CLAIM_MAP, FLOOD_CLAIM_PATHS, MOVES, type EvidenceEntry } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { checkPick } from "../../claims/pick";
import { buildClaimsPart } from "../../claims/snapshot-part";
import { parseScript } from "../../sources/script/language";
import { floodAdapter } from "./adapter";
import { FLOOD_SCRIPT_PICKS, floodScripts } from "./scripts";

const ANCHOR_ITEM: Record<string, string> = { "rain-intensity": "rain-amount", "rain-duration": "storm-length", "graph-tab": "graph" };

function actionsOf(text: string) {
  const parsed = parseScript(text, floodAdapter.vocabulary);
  if (!parsed.ok) throw new Error(JSON.stringify(parsed.errors));
  return parsed.script.steps.flatMap((s) => (s.kind === "action" ? [s.action] : []));
}

// The record of a flood page entered and nothing else done.
const entered = (page: string): EvidenceEntry[] =>
  [
    { seq: 1, at: 1, rung: null, kind: "session", sessionId: "g12", persisted: false, sim: "flooding-model" },
    { seq: 2, at: 2, rung: page, kind: "rung", enteredRung: page },
  ] as unknown as EvidenceEntry[];

describe("claims-demo, flood's script for the worked demonstration", () => {
  const pick = FLOOD_SCRIPT_PICKS["claims-demo"]!;
  const text = floodScripts["claims-demo"]!;
  const actions = actionsOf(text);

  it("declares one pick: attend:hazbot for ST-F-008", () => {
    expect(FLOOD_SCRIPT_PICKS).toEqual({ "claims-demo": { claim: "ST-F-008", move: "attend:hazbot" } });
  });

  it("carries only attend:hazbot's actions, wordless, and waits on no predicate", () => {
    const move = MOVES.find((m) => m.id === pick.move)!;
    expect(actions.map((a) => a.type)).toEqual(["pulse", "moveTo", "pointAt", "clearPulse", "pulse", "moveTo", "pointAt", "clearPulse", "pulse", "lookAt", "clearPulse", "goHome"]);
    for (const a of actions) expect(move.actions, a.type).toContain(a.type);
    expect(text).not.toMatch(/^\s*(wait for|on|hold|say|setPrompt)\b/m);
  });

  it("points only at the claim's items (G9's pairing of anchors with G3 items)", () => {
    const anchors = new Set(actions.flatMap((a) => ("anchor" in a ? [a.anchor as string] : "target" in a && (a.target as { kind: string }).kind === "anchor" ? [(a.target as { id: string }).id] : [])));
    expect([...anchors].sort()).toEqual(["graph-tab", "rain-duration", "rain-intensity"]);
    const claim = FLOOD_CLAIM_MAP.claims.find((c) => c.id === pick.claim)!;
    const items = claim.reveal.kind === "conditions" ? [...claim.reveal.vary.map((v) => v.id), ...claim.reveal.read.map((r) => r.display)] : [];
    for (const a of anchors) expect(items, a).toContain(ANCHOR_ITEM[a]);
  });

  it("on a2p1 with nothing done yet, the pick is on ST-F-008's menu and usable by a script; a proposal could not set it going", () => {
    const part = buildClaimsPart(entered("a2p1"), "a2p1", { map: FLOOD_CLAIM_MAP, paths: FLOOD_CLAIM_PATHS, menusFor: [pick.claim] });
    expect(part.reach.withinReach).toContain("ST-F-008");
    const item = part.menus[0]!.items.find((i) => i.move === "attend:hazbot")!;
    expect(item).toMatchObject({ channels: ["script"], notNow: [], about: ["rain-amount", "storm-length", "graph"] });
    const carried = { form: "actions" as const, types: actions.map((a) => a.type) };
    expect(checkPick(part, pick, carried, MOVES, "script")).toEqual({ ok: true, pick });
    expect(checkPick(part, pick, carried)).toMatchObject({ ok: false, code: "pick-not-available" });
    // The card is on the menu but no chooser can reach it (debug handle only).
    expect(part.menus[0]!.items.find((i) => i.move === "pose:flood-card")!.notNow).toContainEqual({ kind: "no-chooser-channel", channels: ["debug-handle"] });
  });
});
