// @vitest-environment jsdom
// Plan 016, unit L7 (section 6b.3 L7): the model-tab tour (`tour:model-tab`, features/companion.ts), common to any page
// with a companion: each companion tab is an anchor `model-tab:<tab>` of the page's vocabulary, at no model (never
// refused as "not in view"); the tour's script is the generated MODEL_TAB_TOUR once per tab, one goHome at the end;
// it parses and validates against the page's union vocabulary, and is wordless.
import { describe, expect, it } from "vitest";
import { ACTION_SPECS, MODEL_TAB_TOUR, type Action } from "@hazbot/contracts";
import { createValidator } from "../actions/validate";
import { parseScript } from "../sources/script/language";
import { SIMS, simByKey } from "../sims/index";
import { companionChoice, modelOf, modelTabAnchor, modelTabTourOn, modelTabTourScript, refusalFor, withTabAnchors } from "./companion";
import { tourOn, wordlessOnly } from "./tour";

const flood = SIMS["flooding-model"]!;
const OPEN = "?sim=flooding-model&page=open&open=1&drafts=1";
const lookup = (k: string) => simByKey(k);

describe("the model-tab tour (plan 016, L7)", () => {
  it("the switch is tour=model-tab, distinct from the page's own tour=1", () => {
    expect(modelTabTourOn(`${OPEN}&tour=model-tab`)).toBe(true);
    expect(tourOn(`${OPEN}&tour=model-tab`)).toBe(false);
    expect(modelTabTourOn(`${OPEN}&tour=1`)).toBe(false);
    expect(modelTabTourOn(OPEN)).toBe(false);
  });

  it("the script: the generated steps once per tab, its id in place of the placeholder, one goHome at the end", () => {
    expect(MODEL_TAB_TOUR).toEqual(["lookAt anchor:model-tab:<tab>", "pointAt anchor:model-tab:<tab>", "pulse model-tab:<tab>", "wait 3s", "clearPulse", "goHome"]);
    expect(modelTabTourScript(["lab:a2p5"])).toBe("lookAt anchor:model-tab:lab:a2p5\npointAt anchor:model-tab:lab:a2p5\npulse model-tab:lab:a2p5\nwait 3s\nclearPulse\ngoHome\n");
    expect(modelTabTourScript(["lab:a2p5", "lab:a3p2"]).split("\n")).toEqual([
      ..."lookAt anchor:model-tab:lab:a2p5|pointAt anchor:model-tab:lab:a2p5|pulse model-tab:lab:a2p5|wait 3s|clearPulse".split("|"),
      ..."lookAt anchor:model-tab:lab:a3p2|pointAt anchor:model-tab:lab:a3p2|pulse model-tab:lab:a3p2|wait 3s|clearPulse".split("|"),
      "goHome",
      "",
    ]);
  });

  it("each companion tab is an anchor of the page's vocabulary; the tour parses and validates against it and is wordless", () => {
    const c = companionChoice(`${OPEN}&companion=lab:a2p5,lab:a3p2`, flood, "open", lookup);
    expect(c?.ok).toBe(true);
    if (!c?.ok) return;
    const tabIds = Object.keys(c.vocabulary.anchors).filter((id) => id.startsWith("model-tab:"));
    expect(tabIds).toEqual([modelTabAnchor("lab:a2p5"), modelTabAnchor("lab:a3p2")]);
    expect(c.vocabulary.anchors["model-tab:lab:a2p5"]).toEqual({ by: "css", selector: '[data-testid="companion-tab"][data-tab="lab:a2p5"]' });
    const r = parseScript(modelTabTourScript(["lab:a2p5", "lab:a3p2"]), c.vocabulary);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(wordlessOnly(r.script)).toBe(true);
    const validator = createValidator(c.vocabulary);
    for (const st of r.script.steps) {
      if (st.kind !== "action") continue;
      expect(validator.validateAction(st.action), JSON.stringify(st.action)).toEqual({ ok: true, value: st.action });
      expect(ACTION_SPECS[st.action.type].tier).toBe("indicate");
    }
    // The flood page's own vocabulary has no tab anchor: the tour cannot parse without a companion.
    expect(parseScript(modelTabTourScript(["lab:a2p5"]), flood.vocabulary).ok).toBe(false);
    // A collision is refused.
    expect(withTabAnchors({ ...flood.vocabulary, anchors: { ...flood.vocabulary.anchors, "model-tab:lab:a2p5": { by: "css", selector: "x" } } }, ["lab:a2p5"]).ok).toBe(false);
  });

  it("a model tab is at no model: never refused as not in view, whichever model is shown", () => {
    const point = { type: "pointAt", target: { kind: "anchor", id: "model-tab:lab:a2p5" } } as unknown as Action;
    const pulse = { type: "pulse", anchor: "model-tab:lab:a2p5" } as unknown as Action;
    for (const a of [point, pulse]) {
      expect(modelOf(a, "flooding-model", ["lab"])).toBeNull();
      expect(refusalFor(a, "flooding-model", ["lab"], "flooding-model")).toBeNull();
      expect(refusalFor(a, "flooding-model", ["lab"], "lab")).toBeNull();
    }
    // Not blind: a Lab anchor is still at the Lab.
    expect(modelOf({ type: "pulse", anchor: "lab:reset" } as unknown as Action, "flooding-model", ["lab"])).toBe("lab");
  });
});
