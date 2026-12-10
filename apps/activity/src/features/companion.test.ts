// @vitest-environment jsdom
// Plan 016, unit L2: the companion switch's pure rules (features/companion.ts): which pages host which companions
// (K15 on the flood curriculum), the refusals, the union vocabulary, and "that model is not in view".
import { describe, expect, it } from "vitest";
import type { Action } from "@hazbot/contracts";
import { SIMS, simByKey } from "../sims/index";
import { companionChoice, modelOf, readSwitch, refusalFor, unionVocabulary } from "./companion";

const flood = SIMS["flooding-model"]!;
const lab = SIMS["lab"]!;
const lookup = (k: string) => simByKey(k);
const OPEN = "?sim=flooding-model&page=open&open=1";

describe("companion: the switch and the declaration", () => {
  it("reads companion=<sim>:<page>, several comma-separated; off when absent; malformed or repeated values are refused", () => {
    expect(readSwitch(OPEN)).toEqual({ on: false });
    expect(readSwitch(`${OPEN}&companion=lab:a2p5`)).toEqual({ on: true, ok: true, wanted: [{ sim: "lab", page: "a2p5" }] });
    expect(readSwitch(`${OPEN}&companion=lab:a2p5,lab:a3p2`)).toEqual({ on: true, ok: true, wanted: [{ sim: "lab", page: "a2p5" }, { sim: "lab", page: "a3p2" }] });
    expect(readSwitch(`${OPEN}&companion=lab`)).toMatchObject({ on: true, ok: false });
    expect(readSwitch(`${OPEN}&companion=lab:a2p5,lab:a2p5`)).toMatchObject({ on: true, ok: false });
  });

  it("the open flood page with drafts=1 offers the Town model and the named Lab setup, with the draft labels and reason", () => {
    const c = companionChoice(`${OPEN}&drafts=1&companion=lab:a2p5`, flood, "open", lookup);
    expect(c?.ok).toBe(true);
    if (!c?.ok) return;
    // Unit M2 (owner's G2 marks, 2026-12-07, 5=A: the 45 draft rows approved; was: each label and the reason draft: true): approved, unmarked.
    expect(c.tabs.map((t) => [t.id, t.words.text, t.words.draft])).toEqual([
      ["host", "Town model", false],
      ["lab:a2p5", "Water close-up: water table", false],
    ]);
    expect(c.running).toEqual({ text: "Pause or finish the run to switch models.", draft: false });
    expect(c.companions.map((x) => [x.adapter, x.page.id])).toEqual([[lab, "a2p5"]]);
  });

  it("is refused: on a page whose curriculum declares no companion (a2p6), without drafts=1 (the labels are drafts), for an undeclared setup, on a curriculum without the member", () => {
    // Plan 021, unit OX5 (named edit; OX-D1 (a): read only on a page that hosts a companion, silent elsewhere; was
    // toEqual({ ok: false, reason: 'the page "a2p6" of the simulation "flooding-model" hosts no companion (its
    // curriculum declares none for it)' })): null, nothing created and no reason, even for a malformed value.
    expect(companionChoice("?sim=flooding-model&page=a2p6&drafts=1&companion=lab:a2p5", flood, "a2p6", lookup)).toBeNull();
    expect(companionChoice("?sim=flooding-model&page=a2p1&companion=lab:a2p5,lab:a3p2", flood, "a2p1", lookup)).toBeNull();
    expect(companionChoice("?sim=flooding-model&page=a2p1&companion=nonsense", flood, "a2p1", lookup)).toBeNull();
    // On the open page a malformed value is still refused.
    expect(companionChoice(`${OPEN}&companion=nonsense`, flood, "open", lookup)).toMatchObject({ ok: false, reason: expect.stringContaining("each companion is <simulation>:<page>") });
    // Unit M2 (owner's G2 marks, 2026-12-07, 5=A: the 45 draft rows approved; was: without drafts=1 refused, { ok: false, reason: "the words of
    // W-CO-tab-flooding-model are not approved (a draft shows only with drafts=1)" }): the labels are approved, so the
    // switch is offered without drafts=1, its words unmarked.
    const plain = companionChoice(`${OPEN}&companion=lab:a2p5`, flood, "open", lookup);
    expect(plain?.ok).toBe(true);
    if (plain?.ok) expect(plain.tabs.map((t) => [t.words.text, t.words.draft])).toEqual([["Town model", false], ["Water close-up: water table", false]]);
    expect(companionChoice(`${OPEN}&drafts=1&companion=lab:a9p9`, flood, "open", lookup)).toMatchObject({ ok: false, reason: expect.stringContaining("does not host lab:a9p9") });
    // Plan 021, unit OX5 (named edit; was toMatchObject({ ok: false, reason: expect.stringContaining("hosts no companion") })):
    // the Lab's page hosts none, so the switch is silent there too.
    expect(companionChoice("?sim=lab&page=a2p5&drafts=1&companion=lab:a3p2", lab, "a2p5", lookup)).toBeNull();
    expect(companionChoice(OPEN, flood, "open", lookup)).toBeNull();
  });
});

describe("companion: the union vocabulary and the model in view", () => {
  it("adds each companion's anchors prefixed, keeps the page's own lists, and refuses a collision", () => {
    const u = unionVocabulary(flood.vocabulary, [{ sim: "lab", vocabulary: lab.vocabulary }]);
    expect(u.ok).toBe(true);
    if (!u.ok) return;
    expect(Object.keys(u.vocabulary.anchors)).toEqual([...Object.keys(flood.vocabulary.anchors), ...Object.keys(lab.vocabulary.anchors).map((id) => `lab:${id}`)]);
    expect(u.vocabulary.anchors["lab:rain-slider"]).toBe(lab.vocabulary.anchors["rain-slider"]);
    expect(u.vocabulary.regions).toBe(flood.vocabulary.regions);
    const clash = { ...flood.vocabulary, anchors: { ...flood.vocabulary.anchors, "lab:reset": flood.vocabulary.anchors[Object.keys(flood.vocabulary.anchors)[0]!]! } };
    expect(unionVocabulary(clash, [{ sim: "lab", vocabulary: lab.vocabulary }]).ok).toBe(false);
  });

  it("an action at the model not in view is refused; speech and going home are at no model", () => {
    const point = (id: string) => ({ type: "pointAt", target: { kind: "anchor", id } }) as unknown as Action;
    const floodAnchor = Object.keys(flood.vocabulary.anchors)[0]!;
    expect(modelOf(point("lab:rain-slider"), "flooding-model", ["lab"])).toBe("lab");
    expect(modelOf(point(floodAnchor), "flooding-model", ["lab"])).toBe("flooding-model");
    expect(modelOf({ type: "pulse", anchor: "lab:reset" } as unknown as Action, "flooding-model", ["lab"])).toBe("lab");
    expect(modelOf({ type: "goHome" } as Action, "flooding-model", ["lab"])).toBeNull();
    expect(refusalFor(point("lab:rain-slider"), "flooding-model", ["lab"], "flooding-model")).toBe(
      'that model is not in view: pointAt is at the "lab" model, and the "flooding-model" model is shown',
    );
    expect(refusalFor(point("lab:rain-slider"), "flooding-model", ["lab"], "lab")).toBeNull();
    expect(refusalFor(point(floodAnchor), "flooding-model", ["lab"], "lab")).toMatch(/^that model is not in view/);
  });
});
