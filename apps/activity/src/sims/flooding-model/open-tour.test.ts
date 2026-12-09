// @vitest-environment jsdom
import { ACTION_SPECS, FLOOD_AFFORDANCES, MODEL_TAB_TOUR, MODEL_TAB_TOUR_PLACEHOLDER, type Action, type Target } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { createValidator } from "../../actions/validate";
import { parseScript, type Script } from "../../sources/script/language";
import { wordlessOnly } from "../../features/tour";
import { companionChoice } from "../../features/companion";
import { withPageTargets } from "../../features/page-anchors";
import { simByKey } from "../index";
import { floodAdapter } from "./adapter";
import { FLOOD_OPEN_TOUR, floodOpenTour, floodScripts } from "./scripts";

const vocabulary = floodAdapter.vocabulary;
const parsed = (name: string, text: string): Script => {
  const r = parseScript(text, vocabulary);
  if (!r.ok) throw new Error(`${name}: ${JSON.stringify(r.errors)}`);
  return r.script;
};
const actionsOf = (s: Script): Action[] => s.steps.flatMap((st) => (st.kind === "action" ? [st.action] : []));
const targetName = (t: Target): string => (t.kind === "anchor" ? `anchor:${t.id}` : t.kind === "region" ? `region:${t.region.name}` : t.kind);

// Plan 021, unit OX5 (OX-D14 (a), the owner's best guess: "A wordless open-page tour (`tour-open`): the question field,
// the time-period buttons, the notebook, the Lab tab ... behind `tour=1`"; docs/completion/021-OX5.md).
describe("the open page's tour, tour-open (plan 021 OX5; OX-D14)", () => {
  // The page's vocabulary as the dispatcher has it on the open page with the profile and tour=1: flood's, the Lab's
  // prefixed anchors and the two model tabs (features/companion.ts), and the page anchors (features/page-anchors.ts).
  const OPEN = "?sim=flooding-model&page=open&open=1&companion=lab:a2p5,lab:a3p2&tour=1";
  const choice = companionChoice(OPEN, floodAdapter, "open", (k) => simByKey(k));
  if (!choice?.ok) throw new Error(`the companion is refused: ${JSON.stringify(choice)}`);
  const paged = withPageTargets({ vocabulary: choice.vocabulary, anchorRect: () => null, inView: () => null }, floodAdapter.vocabulary, OPEN);
  const vocab = paged.targets!.vocabulary;
  const text = floodScripts["tour-open"]!;
  const r = parseScript(text, vocab);
  if (!r.ok) throw new Error(`tour-open: ${JSON.stringify(r.errors)}`);
  const acts = actionsOf(r.script);

  it("is FLOOD_OPEN_TOUR's one script, built by floodOpenTour from the approved tables", () => {
    expect(Object.keys(FLOOD_OPEN_TOUR)).toEqual(["tour-open"]);
    expect(floodScripts["tour-open"]).toBe(floodOpenTour());
    expect(floodOpenTour(FLOOD_AFFORDANCES, ["lab:a2p5", "lab:a3p2"])).toBe(text);
  });

  it("points at, in order: the question field, the Maps tab (the time-period buttons are in it), the notebook, each Lab tab", () => {
    const pointed = acts.filter((a) => a.type === "pointAt").map((a) => targetName((a as { target: Target }).target));
    expect(pointed).toEqual(["anchor:page:question", "anchor:maps-tab", "anchor:page:notebook", "anchor:model-tab:lab:a2p5", "anchor:model-tab:lab:a3p2"]);
    const rung = acts.filter((a) => a.type === "pulse").map((a) => (a as { anchor: string }).anchor);
    expect(rung).toEqual(["page:question", "maps-tab", "page:notebook", "model-tab:lab:a2p5", "model-tab:lab:a3p2"]);
  });

  it("is wordless, tier indicate, no moveTo, every action valid in the page's vocabulary, one goHome at the end after clearPulse", () => {
    const validator = createValidator(vocab);
    expect(r.script.steps.every((st) => st.kind === "action" || st.kind === "wait")).toBe(true);
    expect(wordlessOnly(r.script)).toBe(true);
    for (const a of acts) {
      expect(validator.validateAction(a), JSON.stringify(a)).toEqual({ ok: true, value: a });
      expect(ACTION_SPECS[a.type].words, a.type).toBe(false);
      expect(ACTION_SPECS[a.type].tier, a.type).toBe("indicate");
    }
    expect(acts.some((a) => a.type === "moveTo")).toBe(false);
    expect(acts.filter((a) => a.type === "goHome")).toHaveLength(1);
    expect(acts.slice(-2).map((a) => a.type)).toEqual(["clearPulse", "goHome"]);
  });

  it("each stop is an approved tour's steps (the maps affordance tour; the model-tab tour per tab) or the same five steps", () => {
    const maps = FLOOD_AFFORDANCES.find((a) => a.id === "maps")!;
    const strip = (t: string) => parsed("x", t).steps.slice(0, -1).map((st) => ({ ...st, line: 0 }));
    const five = (anchor: string) => [`lookAt anchor:${anchor}`, `pointAt anchor:${anchor}`, `pulse ${anchor}`, "wait 3s", "clearPulse"].join("\n");
    const p = (t: string) => {
      const x = parseScript(`${t}\n`, vocab);
      if (!x.ok) throw new Error(JSON.stringify(x.errors));
      return x.script.steps.map((st) => ({ ...st, line: 0 }));
    };
    const tab = (id: string) => p(MODEL_TAB_TOUR.slice(0, -1).map((l) => l.split(MODEL_TAB_TOUR_PLACEHOLDER).join(id)).join("\n"));
    expect(r.script.steps.map((st) => ({ ...st, line: 0 }))).toEqual([
      ...p(five("page:question")),
      ...strip(maps.tour!),
      ...p(five("page:notebook")),
      ...tab("lab:a2p5"),
      ...tab("lab:a3p2"),
      ...p("goHome"),
    ]);
    // The five steps are exactly the shape of the approved affordance tours (the maps tour's own, with its anchor).
    expect(maps.tour!.trimEnd().split("\n").slice(0, -1).join("\n")).toBe(five("maps-tab"));
  });

  it("does not parse with flood's own vocabulary (it names our page's controls and the model tabs): without tour=1 and companion= it cannot play", () => {
    expect(parseScript(text, vocabulary).ok).toBe(false);
    expect(withPageTargets(undefined, vocabulary, "?sim=flooding-model&page=open").targets).toBeUndefined();
  });
});
