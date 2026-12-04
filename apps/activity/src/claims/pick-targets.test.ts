// Plan 012, unit G14: closing G11's decision 5. A pick of an attention move
// (attend:hazbot, attend:sibling) or of the affordance tour (tour:affordance)
// is checked against the EXACT affordance table (contracts
// claim-affordances.ts `targets`), not G9's prose pairing (POINTABLE_BASIS):
//  - attention: every pointing target stands for an affordance the picked
//    claim's path needs (the derived claim -> affordances table);
//  - tour: every pointing target stands for an affordance whose tour the menu
//    item offers (its `about`);
//  - a wrong target is `pick-mismatch`, through the wildfire external's own
//    validation (propose.ts gives each action's target) as well as directly;
//  - G12's flood demonstration script passes the exact check on the script channel.
import { FLOOD_CLAIM_MAP, FLOOD_CLAIM_PATHS, MOVES, WILDFIRE_CLAIM_MAP, WILDFIRE_CLAIM_PATHS, type EvidenceEntry } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { validateProposal } from "../engine/external/propose";
import { floodAdapter } from "../sims/flooding-model/adapter";
import { FLOOD_SCRIPT_PICKS, floodScripts } from "../sims/flooding-model/scripts";
import { parseScript } from "../sources/script/language";
import { loadedFixtures } from "./load.testkit";
import { checkPick, pointingTarget } from "./pick";
import { buildClaimsPart } from "./snapshot-part";

const fixture = (name: string): EvidenceEntry[] => loadedFixtures().find((f) => f.name === name)!.entries();
const anchor = (id: string) => ({ kind: "anchor", id });
const region = (name: string, index = 0) => ({ kind: "region", region: { name, index } });
const carried = (actions: readonly Record<string, unknown>[]) => ({ form: "actions" as const, types: actions.map((a) => a.type), targets: actions.map(pointingTarget) });

// claims-wildfire-synthetic ends on a4p4; ST-W-050 is within reach. Its path
// needs drought (held), vegetation (held), wind speed (varied), the fire line
// (held used) and the map (read). The record shows drought, wind and the fire
// line used, so its tour item offers vegetation and the map only.
const WF = buildClaimsPart(fixture("claims-wildfire-synthetic"), "a4p4", { map: WILDFIRE_CLAIM_MAP, paths: WILDFIRE_CLAIM_PATHS, menusFor: ["ST-W-050"] });
const PICK_ATTEND = { claim: "ST-W-050", move: "attend:hazbot" };
const PICK_TOUR = { claim: "ST-W-050", move: "tour:affordance" };

describe("an attention pick points only at the claim's affordances", () => {
  it("Setup (vegetation, drought), the fire line, a zone (the map) and the wind's way in pass", () => {
    for (const actions of [
      [{ type: "lookAt", target: anchor("terrain-button") }, { type: "pulse", anchor: "terrain-button" }],
      [{ type: "pointAt", target: anchor("fireline-button") }, { type: "clearPulse" }, { type: "goHome" }],
      [{ type: "lookAt", target: region("zone", 2) }, { type: "pointAt", target: anchor("terrain-next") }],
    ]) {
      expect(checkPick(WF, PICK_ATTEND, carried(actions)), JSON.stringify(actions)).toEqual({ ok: true, pick: PICK_ATTEND });
    }
  });
  it("Start, the graph tab and a town are no affordance of ST-W-050: pick-mismatch, naming the action and the allowed targets", () => {
    const r = checkPick(WF, PICK_ATTEND, carried([{ type: "lookAt", target: anchor("terrain-button") }, { type: "pointAt", target: anchor("start-button") }]));
    expect(r).toEqual({
      ok: false,
      code: "pick-mismatch",
      reason:
        'pick-mismatch: action 1 points at {"kind":"anchor","id":"start-button"}: not a target of the affordances ST-W-050\'s path needs (drought, vegetation, wind-speed, fireline-button, map: anchor:terrain-button, anchor:terrain-panel-container, anchor:terrain-next, anchor:terrain-wind, anchor:fireline-button, region:zone, region:burned, region:burning)',
    });
    for (const bad of [{ type: "pulse", anchor: "right-panel-tab" }, { type: "pointAt", target: region("town", 0) }, { type: "lookAt", target: { kind: "surface", id: "hazbot-home" } }]) {
      expect(checkPick(WF, PICK_ATTEND, carried([bad])), JSON.stringify(bad)).toMatchObject({ ok: false, code: "pick-mismatch" });
    }
  });
  it("the action-type check comes first, as before G14 (a gate action is named by its tier)", () => {
    expect(checkPick(WF, PICK_ATTEND, carried([{ type: "cover", anchor: "start-button" }]))).toMatchObject({ ok: false, code: "pick-mismatch", reason: expect.stringMatching(/action 0 "cover" \(tier gate\) is not attend:hazbot's/) });
  });
});

describe("a tour pick points only at the affordances whose tour the item offers", () => {
  it("the item offers vegetation and the map; their tours pass; the fire line's (used) does not", () => {
    const item = WF.menus[0]!.items.find((i) => i.move === "tour:affordance")!;
    expect(item.about).toEqual(["vegetation", "map"]);
    const tourOf = (text: string) => {
      const r = parseScript(text, undefined);
      if (!r.ok) throw new Error(JSON.stringify(r.errors));
      return r.script.steps.flatMap((s) => (s.kind === "action" ? [s.action as unknown as Record<string, unknown>] : []));
    };
    const vegetation = tourOf("lookAt anchor:terrain-button\npointAt anchor:terrain-button\npulse terrain-button\nclearPulse\ngoHome\n");
    const map = tourOf("lookAt region:zone:0\npointAt region:zone:1\nclearPulse\ngoHome\n");
    const fireline = tourOf("lookAt anchor:fireline-button\npulse fireline-button\nclearPulse\ngoHome\n");
    expect(checkPick(WF, PICK_TOUR, carried(vegetation))).toEqual({ ok: true, pick: PICK_TOUR });
    expect(checkPick(WF, PICK_TOUR, carried(map))).toEqual({ ok: true, pick: PICK_TOUR });
    expect(checkPick(WF, PICK_TOUR, carried(fireline))).toMatchObject({ ok: false, code: "pick-mismatch", reason: expect.stringMatching(/not a target of the affordances whose tour the item offers \(vegetation, map:/) });
    // A tour carries only the tour's actions: a moveTo is not one of them.
    expect(checkPick(WF, PICK_TOUR, carried([{ type: "moveTo", target: anchor("terrain-button") }]))).toMatchObject({ ok: false, code: "pick-mismatch" });
  });
});

describe("through the wildfire external's validation (propose.ts gives every action's target)", () => {
  it("a picked attention move pointing at Start is rejected pick-mismatch; at Setup it passes on to the existing checks", () => {
    const wrong = validateProposal({ pick: PICK_ATTEND, actions: [{ type: "pointAt", target: anchor("start-button") }] }, { steering: false, claims: WF });
    expect(wrong).toMatchObject({ ok: false, code: "pick-mismatch" });
    const right = validateProposal({ pick: PICK_ATTEND, actions: [{ type: "pointAt", target: anchor("terrain-button") }] }, { steering: false, claims: WF });
    expect(right).toMatchObject({ ok: true, form: "actions" });
    const tour = validateProposal({ pick: PICK_TOUR, actions: [{ type: "lookAt", target: region("zone", 1) }, { type: "goHome" }] }, { steering: false, claims: WF });
    expect(tour).toMatchObject({ ok: true, form: "actions" });
  });
});

describe("G12's flood demonstration, now checked exactly", () => {
  it("claims-demo's rain-intensity, rain-duration and graph-tab are ST-F-008's affordances' targets: passes on the script channel", () => {
    const entered = [
      { seq: 1, at: 1, rung: null, kind: "session", sessionId: "g14", persisted: false, sim: "flooding-model" },
      { seq: 2, at: 2, rung: "a2p1", kind: "rung", enteredRung: "a2p1" },
    ] as unknown as EvidenceEntry[];
    const pick = FLOOD_SCRIPT_PICKS["claims-demo"]!;
    const part = buildClaimsPart(entered, "a2p1", { map: FLOOD_CLAIM_MAP, paths: FLOOD_CLAIM_PATHS, menusFor: [pick.claim] });
    const r = parseScript(floodScripts["claims-demo"]!, floodAdapter.vocabulary);
    if (!r.ok) throw new Error("claims-demo does not parse");
    const actions = r.script.steps.flatMap((s) => (s.kind === "action" ? [s.action as unknown as Record<string, unknown>] : []));
    expect(checkPick(part, pick, carried(actions), MOVES, "script")).toEqual({ ok: true, pick });
    // The same move pointing at the time slider (no affordance of ST-F-008) is refused.
    expect(checkPick(part, pick, carried([{ type: "pointAt", target: anchor("time-slider") }]), MOVES, "script")).toMatchObject({ ok: false, code: "pick-mismatch" });
    // On a2p1 with nothing done, ST-F-008's tour item offers its three settings and the graph.
    expect(part.menus[0]!.items.find((i) => i.move === "tour:affordance")).toMatchObject({ about: ["rain-amount", "storm-length", "starting-water-level", "graph"], channels: ["script"] });
  });
});
