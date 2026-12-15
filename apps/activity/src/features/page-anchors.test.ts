// @vitest-environment jsdom
// Plan 021, unit OX5 (OX-D14 (a); docs/completion/021-OX5.md): page anchors, our page's controls as Hazbot's targets
// (features/page-anchors.ts), only with tour=1.
import { afterEach, describe, expect, it } from "vitest";
import type { Action, Target } from "@hazbot/contracts";
import { SIMS, simByKey } from "../sims/index";
import { MODEL_TAB_PREFIX, companionChoice, modelOf, refusalFor } from "./companion";
import { OUR_PAGE_PREFIXES, PAGE_ANCHORS, isPageAnchor, onOurPage, pageAnchorRect, withPageAnchors, withPageTargets } from "./page-anchors";
import { placed } from "./tour-ready";

const flood = SIMS["flooding-model"]!;
const OPEN = "?sim=flooding-model&page=open&open=1";

afterEach(() => document.body.replaceChildren());

const element = (testId: string, rect: { x: number; y: number; width: number; height: number }): HTMLElement => {
  const el = document.createElement("div");
  el.dataset.testid = testId;
  el.getBoundingClientRect = () => ({ left: rect.x, top: rect.y, width: rect.width, height: rect.height, right: rect.x + rect.width, bottom: rect.y + rect.height, x: rect.x, y: rect.y, toJSON: () => ({}) }) as DOMRect;
  document.body.append(el);
  return el;
};

describe("page anchors: the table and the vocabulary", () => {
  it("two anchors, page:question (the central question's band) and page:notebook (the notebook's tab strip), each a CSS locator", () => {
    expect(PAGE_ANCHORS).toEqual({
      "page:question": { by: "css", selector: '[data-testid="central-question"]' },
      "page:notebook": { by: "css", selector: '[data-testid="notebook-tabs"]' },
    });
    expect(isPageAnchor("page:question")).toBe(true);
    expect(isPageAnchor("rain-intensity")).toBe(false);
  });

  it("our page's prefixes are the page anchors' and the companion's model tabs' (kept equal to features/companion.ts)", () => {
    // Plan 031 iteration 3 (I3-N9; named edit): and the first-time flow's anchor prefixes (was ["page:", MODEL_TAB_PREFIX]).
    expect(OUR_PAGE_PREFIXES).toEqual(["page:", MODEL_TAB_PREFIX, "claim:", "runs:", "storyboard:"]);
    expect(onOurPage("model-tab:lab:a2p5")).toBe(true);
    expect(onOurPage("page:notebook")).toBe(true);
    expect(onOurPage("lab:rain-slider")).toBe(false);
  });

  it("adds them to a vocabulary, keeping everything else; refuses a collision", () => {
    const r = withPageAnchors(flood.vocabulary);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(Object.keys(r.vocabulary.anchors)).toEqual([...Object.keys(flood.vocabulary.anchors), "page:question", "page:notebook"]);
    expect(r.vocabulary.regions).toBe(flood.vocabulary.regions);
    const clash = withPageAnchors({ ...flood.vocabulary, anchors: { ...flood.vocabulary.anchors, "page:question": { by: "testId", testId: "x" } } });
    expect(clash).toEqual({ ok: false, reason: 'the page anchor "page:question" is already an anchor of the page' });
  });

  it("is located on our page: found with its box, not found when absent or empty", () => {
    expect(pageAnchorRect("page:question")).toEqual({ found: false, testId: "page:question" });
    element("central-question", { x: 400, y: 8, width: 600, height: 40 });
    expect(pageAnchorRect("page:question")).toEqual({ found: true, testId: "page:question", rect: { x: 400, y: 8, width: 600, height: 40 } });
    element("notebook-tabs", { x: 12, y: 16, width: 0, height: 0 });
    expect(pageAnchorRect("page:notebook")).toEqual({ found: false, testId: "page:notebook" });
    expect(pageAnchorRect("page:nothing")).toEqual({ found: false, testId: "page:nothing" });
  });
});

describe("page anchors: only with tour=1", () => {
  const companion = companionChoice(`${OPEN}&companion=lab:a2p5`, flood, "open", (k) => simByKey(k));
  if (!companion?.ok) throw new Error("companion refused");
  const base = { vocabulary: companion.vocabulary, anchorRect: (id: string) => (id === "lab:rain-slider" ? { found: false as const, testId: id } : null), inView: () => "not in view" };

  it("without tour=1 the targets are the companion's exactly (undefined without one): nothing is added", () => {
    expect(withPageTargets(base, flood.vocabulary, `${OPEN}&companion=lab:a2p5`)).toEqual({ targets: base, refused: null });
    expect(withPageTargets(undefined, flood.vocabulary, "?sim=flooding-model&page=a2p1")).toEqual({ targets: undefined, refused: null });
    expect(withPageTargets(undefined, flood.vocabulary, "?sim=flooding-model&page=a2p1&tour=model-tab").targets).toBeUndefined();
  });

  it("with tour=1: the vocabulary gains the page anchors; page anchors are located on our page, others as before; inView is the companion's", () => {
    element("central-question", { x: 400, y: 8, width: 600, height: 40 });
    const t = withPageTargets(base, flood.vocabulary, `${OPEN}&companion=lab:a2p5&tour=1`);
    expect(t.refused).toBeNull();
    expect(Object.keys(t.targets!.vocabulary.anchors)).toEqual([...Object.keys(companion.vocabulary.anchors), "page:question", "page:notebook"]);
    expect(t.targets!.anchorRect("page:question")).toMatchObject({ found: true });
    expect(t.targets!.anchorRect("lab:rain-slider")).toEqual({ found: false, testId: "lab:rain-slider" });
    expect(t.targets!.anchorRect("rain-intensity")).toBeNull();
    expect(t.targets!.inView({ type: "goHome" } as unknown as Action)).toBe("not in view");
    // A page with no companion: flood's vocabulary plus the page anchors, nothing refused as not in view.
    const alone = withPageTargets(undefined, flood.vocabulary, "?sim=flooding-model&page=a2p1&tour=1");
    expect(Object.keys(alone.targets!.vocabulary.anchors)).toEqual([...Object.keys(flood.vocabulary.anchors), "page:question", "page:notebook"]);
    expect(alone.targets!.anchorRect("rain-intensity")).toBeNull();
    expect(alone.targets!.inView({ type: "pointAt", target: { kind: "anchor", id: "rain-intensity" } } as unknown as Action)).toBeNull();
  });

  it("a page anchor is at no model: never refused as not in view, whichever model is shown", () => {
    const at: Action = { type: "pointAt", target: { kind: "anchor", id: "page:question" } } as unknown as Action;
    expect(modelOf(at, "flooding-model", ["lab"])).toBeNull();
    expect(refusalFor(at, "flooding-model", ["lab"], "lab")).toBeNull();
    expect(modelOf({ type: "pulse", anchor: "page:notebook" } as unknown as Action, "flooding-model", ["lab"])).toBeNull();
    // Unchanged: a host anchor while the Lab is shown is refused.
    expect(refusalFor({ type: "pointAt", target: { kind: "anchor", id: "rain-intensity" } } as unknown as Action, "flooding-model", ["lab"], "lab")).toMatch(/^that model is not in view/);
  });

  it("a tour's readiness places a page anchor or a model tab outside the simulation's frame (it must resolve only); a simulation anchor still must lie inside", () => {
    const frame = { x: 300, y: 100, width: 800, height: 600 };
    const out = { x: 50, y: 30 };
    const anchor = (id: string) => ({ kind: "anchor", id }) as unknown as Target;
    expect(placed([anchor("page:notebook"), anchor("model-tab:lab:a2p5"), anchor("rain-intensity")], [out, out, out], frame)).toEqual([out, out, null]);
    expect(placed([anchor("page:notebook")], [null], frame)).toEqual([null]);
  });
});
