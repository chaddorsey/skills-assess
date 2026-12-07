// Plan 016, unit L7 (section 6b.3 L7, done-when "each Lab tour's actions validate against the Lab vocabulary"): the Lab
// water model's tours. Its three affordance tours (contracts LAB_AFFORDANCES, named by the Lab face's claims member) and
// its two page tours (contracts LAB_PAGE_TOURS, the Lab adapter's `scripts`), all generated from
// docs/pedagogy/store/authored/affordances-lab.json (PROPOSED). Each parses with the Lab's vocabulary, each action
// validates against a validator built from the Lab's vocabulary, each is wordless and of tier indicate, each ends with
// clearPulse then goHome, the follow button (disabled until the model runs) is never pulsed, and no tour names a target
// a page does not draw.
import { describe, expect, it } from "vitest";
import { ACTION_SPECS, LAB_AFFORDANCES, LAB_CLAIM_AFFORDANCES, LAB_PAGE_TOURS, type Action, type Target } from "@hazbot/contracts";
import { createValidator } from "../../actions/validate";
import { parseScript, type Script } from "../../sources/script/language";
import { wordlessOnly, tourScriptName } from "../../features/tour";
import { labFace } from "../../curricula/geo-flood-678/lab";
import { labAdapter } from "./adapter";
import { labScripts } from "./scripts";

const vocabulary = labAdapter.vocabulary;
const parsed = (name: string, text: string): Script => {
  const r = parseScript(text, vocabulary);
  if (!r.ok) throw new Error(`${name}: ${JSON.stringify(r.errors)}`);
  return r.script;
};
const actionsOf = (s: Script): Action[] => s.steps.flatMap((st) => (st.kind === "action" ? [st.action] : st.kind === "on" ? st.steps.flatMap((t) => (t.kind === "action" ? [t.action] : [])) : []));
const targetName = (t: Target): string => (t.kind === "anchor" ? `anchor:${t.id}` : t.kind === "region" ? `region:${t.region.name}` : t.kind);
const targetsOf = (s: Script): string[] => [
  ...new Set(actionsOf(s).flatMap((a) => ("target" in a ? [targetName(a.target as Target)] : a.type === "pulse" ? [`anchor:${a.anchor}`] : []))),
];
// What each Lab page draws (contracts lab.ts; docs/sims/lab/INVENTORY.md: a3p2 has no Starting Water Level menu).
const ON_PAGE: Readonly<Record<string, readonly string[]>> = {
  a2p5: ["template-pulldown", "rain-slider", "reset", "start-pause", "follow-droplet", "model-view"].map((a) => `anchor:${a}`).concat(["region:river", "region:left-bank", "region:right-bank"]),
  a3p2: ["rain-slider", "reset", "start-pause", "follow-droplet", "model-view"].map((a) => `anchor:${a}`).concat(["region:farm", "region:pavement"]),
};
const TOURS: readonly { readonly name: string; readonly text: string; readonly pages: readonly string[] }[] = [
  ...LAB_AFFORDANCES.map((a) => ({ name: `affordance ${a.id}`, text: a.tour!, pages: a.pages })),
  ...Object.entries(LAB_PAGE_TOURS).map(([name, text]) => ({ name, text, pages: [name.replace(/^tour-/, "")] })),
];

describe("the Lab's tours (plan 016, L7)", () => {
  it("the Lab face names the generated tables; the adapter's scripts are exactly the two page tours", () => {
    expect(labFace.claims!.affordances).toBe(LAB_AFFORDANCES);
    expect(labFace.claims!.claimAffordances).toBe(LAB_CLAIM_AFFORDANCES);
    expect(LAB_AFFORDANCES.map((a) => [a.id, a.pages])).toEqual([
      ["starting-water-level", ["a2p5"]],
      ["rain", ["a2p5", "a3p2"]],
      ["model-view", ["a2p5", "a3p2"]],
    ]);
    expect(labAdapter.scripts).toBe(labScripts);
    expect(Object.keys(labScripts)).toEqual(labAdapter.pages.list.map((p) => tourScriptName(p.id)));
    for (const [name, text] of Object.entries(LAB_PAGE_TOURS)) expect(labScripts[name], name).toBe(text);
  });

  it("each tour parses with the Lab vocabulary and every action validates against it", () => {
    const validator = createValidator(vocabulary);
    expect(TOURS).toHaveLength(5);
    for (const t of TOURS) {
      const actions = actionsOf(parsed(t.name, t.text));
      expect(actions.length, t.name).toBeGreaterThan(0);
      for (const a of actions) expect(validator.validateAction(a), `${t.name}: ${JSON.stringify(a)}`).toEqual({ ok: true, value: a });
    }
    // Not blind: a target the Lab does not have fails to parse.
    expect(parseScript("lookAt anchor:graph-tab\nclearPulse\ngoHome\n", vocabulary).ok).toBe(false);
    expect(validator.validateAction({ type: "pointAt", target: { kind: "anchor", id: "graph-tab" } }).ok).toBe(false);
  });

  it("each tour is wordless, of tier indicate, ends clearPulse then goHome, never pulses the follow button, and names only what its pages draw", () => {
    for (const t of TOURS) {
      const s = parsed(t.name, t.text);
      const actions = actionsOf(s);
      expect(wordlessOnly(s), t.name).toBe(true);
      for (const a of actions) {
        expect(ACTION_SPECS[a.type].words, `${t.name}: ${a.type}`).toBe(false);
        expect(ACTION_SPECS[a.type].tier, `${t.name}: ${a.type}`).toBe("indicate");
      }
      expect(new Set(actions.map((a) => a.type)).has("moveTo"), t.name).toBe(false);
      expect(actions.slice(-2).map((a) => a.type), t.name).toEqual(["clearPulse", "goHome"]);
      expect(actions.filter((a) => a.type === "pulse").map((a) => (a as { anchor: string }).anchor), t.name).not.toContain("follow-droplet");
      for (const p of t.pages) for (const target of targetsOf(s)) expect(ON_PAGE[p], `${t.name} on ${p}: ${target}`).toContain(target);
    }
  });

  it("what each page tour shows is pinned (the owner's sheet, rows 4 and 5)", () => {
    const stops = (name: string) => actionsOf(parsed(name, LAB_PAGE_TOURS[name]!)).filter((a) => a.type === "pointAt").map((a) => targetName((a as { target: Target }).target));
    const pulsed = (name: string) => actionsOf(parsed(name, LAB_PAGE_TOURS[name]!)).filter((a) => a.type === "pulse").map((a) => (a as { anchor: string }).anchor);
    expect(stops("tour-a2p5")).toEqual(["anchor:template-pulldown", "anchor:rain-slider", "anchor:start-pause", "region:left-bank", "region:river"]);
    expect(pulsed("tour-a2p5")).toEqual(["template-pulldown", "rain-slider", "start-pause"]);
    expect(stops("tour-a3p2")).toEqual(["anchor:rain-slider", "anchor:start-pause", "anchor:follow-droplet", "region:farm", "region:pavement"]);
    expect(pulsed("tour-a3p2")).toEqual(["rain-slider", "start-pause"]);
  });
});
