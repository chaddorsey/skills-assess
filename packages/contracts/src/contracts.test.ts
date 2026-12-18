import { afterAll, describe, expect, it } from "vitest";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as contracts from "./index";
import {
  ACTION_SPECS,
  ACTION_TYPES,
  ANCHOR_IDS,
  ANY_ANCHOR_IDS,
  DEFAULT_PERMISSIONS,
  EXTRA_ANCHOR_IDS,
  GRAPH_RANGES,
  TARGET_KINDS,
  SOURCES,
  TIERS,
  WILDFIRE_VOCABULARY,
  PAGE_PREDICATE_NAMES,
  PREDICATE_NEEDS,
  type Action,
  type ActionOf,
  type ActionType,
  type Presenter,
} from "./index";

describe("vocabulary", () => {
  it("keeps the page's predicates apart from the simulation's (plan 008, amendment 8)", () => {
    // The owl (docs/completion/034-OWL.md; a named edit: was ["family.signPicked"]): + `owl.answered`.
    expect([...PAGE_PREDICATE_NAMES]).toEqual(["family.signPicked", "owl.answered"]);
    for (const p of PAGE_PREDICATE_NAMES) {
      expect(WILDFIRE_VOCABULARY.predicates as readonly string[]).not.toContain(p);
      expect(Object.keys(PREDICATE_NEEDS)).not.toContain(p);
    }
  });
  it("names five places on our own surface, the thinking box (Unit E4) and the ushered tray card (plan 018 RC1) among them", () => {
    expect(contracts.SURFACE_IDS).toEqual(["home", "prompt", "sim", "thinking", "tray-card"]);
  });
  it("gives every action exactly one tier", () => {
    expect(Object.keys(ACTION_SPECS).sort()).toEqual([...ACTION_TYPES].sort());
    expect(new Set(ACTION_TYPES).size).toBe(ACTION_TYPES.length);
    for (const type of ACTION_TYPES) {
      const tier = ACTION_SPECS[type].tier;
      expect(typeof tier).toBe("string");
      expect(TIERS.filter((t) => t === tier)).toHaveLength(1);
    }
  });

  it("requires presenter on every word-bearing action, and only on those", () => {
    for (const type of ACTION_TYPES) {
      const spec = ACTION_SPECS[type];
      expect("presenter" in spec.params, type).toBe(spec.words);
    }
    // Plan 008, unit A1 added the three sign-word actions.
    // Named edit (plan 020, unit FR2): and `caption`, a tour step's approved row (presented by the activity). Was the
    // list without "caption".
    expect(ACTION_TYPES.filter((t) => ACTION_SPECS[t].words).sort()).toEqual([
      // Plan 021, unit T2 adds changeMyMind; plan 020, unit FR2 adds caption (this list names every word-bearing action).
      // The owl (docs/completion/034-OWL.md; a named edit: was the list without "owlAsk") adds owlAsk.
      "caption", "changeMyMind", "changeSign", "familyDeliberate", "hold", "owlAsk",
      // Plan 033, unit O2 (a named edit: was the list without "owlAskPicture") adds the pictured question.
      "owlAskPicture", "say", "setPrompt", "showSigns",
    ]);
  });

  // Pedagogical engine plan, KE3.
  it("puts the graph actions and stepTo in their tiers, with their parameters", () => {
    expect(ACTION_SPECS.openGraph).toEqual({ tier: "view", words: false, params: {} });
    expect(ACTION_SPECS.closeGraph).toEqual({ tier: "view", words: false, params: {} });
    expect(ACTION_SPECS.highlightGraph.tier).toBe("annotate");
    // Plan 004, S7 (K3): the series is a kind resolved from the simulation's
    // vocabulary; wildfire's values are the baseline's.
    expect(ACTION_SPECS.highlightGraph.params).toEqual({
      series: { kind: "graphSeries" },
      stretch: { kind: "enum", values: ["whole", "steepest"] },
    });
    expect(WILDFIRE_VOCABULARY.graphSeries).toEqual(["zone1", "zone2", "zone3"]);
    expect(ACTION_SPECS.clearGraphHighlight).toEqual({ tier: "annotate", words: false, params: {} });
    expect(ACTION_SPECS.stepTo).toEqual({ tier: "indicate", words: false, params: { target: { kind: "target" } } });
    // Unit E11 added setGraphRange: was 22. clearPulse (2026-11-23): was 23.
    // Plan 008, unit A1 added the family's ten: was 24.
    // Plan 009, unit M5 added nextPage: was 34.
    // Plan 021, unit T2 added changeMyMind and plan 020, unit FR2 added caption: was 35.
    // The owl (docs/completion/034-OWL.md) added owlAsk and owlLeave: was 37.
    // Plan 033, unit O2 (a named edit: was 39) added owlAskPicture.
    expect(ACTION_TYPES).toHaveLength(40);
    expect(ACTION_SPECS.clearPulse).toEqual({ tier: "indicate", words: false, params: {} });
  });

  // Unit E11 (plan amendment 58): showing all the data is a view action, like
  // opening the graph; it takes one of two ranges and no other parameter.
  it("puts setGraphRange in the view tier, with a range of all or recent", () => {
    expect(ACTION_SPECS.setGraphRange).toEqual({
      tier: "view",
      words: false,
      params: { range: { kind: "enum", values: ["all", "recent"] } },
    });
    expect(GRAPH_RANGES).toEqual(["all", "recent"]);
    expect(ACTION_TYPES).toContain("setGraphRange");
    // The view tier is permitted to every source, operate to none (D7): the
    // range control is reachable without enabling operate.
    for (const source of SOURCES) {
      expect(DEFAULT_PERMISSIONS[source].view, source).toBe(true);
      expect(DEFAULT_PERMISSIONS[source].operate, source).toBe(false);
    }
  });

  it("has a fourth target kind, graph", () => {
    expect(TARGET_KINDS).toEqual(["anchor", "surface", "region", "graph"]);
  });

  // Plan 004, S7: re-pointed at wildfire's vocabulary; the values are the baseline's.
  it("keeps the extra anchors apart from Concord's ten", () => {
    const gate = WILDFIRE_VOCABULARY.gateAnchors.ids;
    const all = Object.keys(WILDFIRE_VOCABULARY.anchors);
    expect(gate).toHaveLength(10);
    expect(all.filter((id) => !(gate as readonly string[]).includes(id))).toEqual(["right-panel-tab", "right-panel", "vegetation-key-switch"]);
    expect(gate).toBe(ANCHOR_IDS);
    expect(all).toEqual([...ANCHOR_IDS, ...EXTRA_ANCHOR_IDS]);
    expect(ANY_ANCHOR_IDS).toEqual([...ANCHOR_IDS, ...EXTRA_ANCHOR_IDS]);
  });

  it("lets only pulse take an extra anchor as a parameter; gates and operate stay on Concord's ten", () => {
    const kindOf = (type: ActionType): string[] =>
      Object.values(ACTION_SPECS[type].params as Record<string, { kind: string }>).map((p) => p.kind);
    // Named edit (plan 020, unit FR2): a caption stands beside any anchor (it only shows a row's words), as pulse rings
    // one. Was ["pulse"].
    expect(ACTION_TYPES.filter((t) => kindOf(t).includes("anyAnchor"))).toEqual(["pulse", "caption"]);
    expect(ACTION_TYPES.filter((t) => kindOf(t).includes("anchor"))).toEqual(["cover", "uncover", "hold", "operate"]);
  });
});

// Plan 008, unit A1 (amendments 3, 4, 5): the family's actions.
describe("the family's actions (plan 008, unit A1)", () => {
  const SIBLING = { kind: "enum", values: ["chick", "crocodile", "rabbit"] };
  const SIBLINGS = { kind: "list", of: SIBLING, min: 1, max: 3, unique: true };
  const SIGNS = {
    kind: "list",
    of: { kind: "record", fields: { sibling: SIBLING, idea: { kind: "idea" }, text: { kind: "text" } } },
    min: 1,
    max: 3,
    unique: "sibling",
  };
  const PRESENTER = { kind: "enum", values: ["sibling"] };

  it("states every family action's tier and parameters", () => {
    expect(ACTION_SPECS.familyEnter).toEqual({ tier: "indicate", words: false, params: { siblings: SIBLINGS } });
    expect(ACTION_SPECS.familyLeave).toEqual({ tier: "indicate", words: false, params: { siblings: SIBLINGS } });
    expect(ACTION_SPECS.familyDeliberate).toEqual({ tier: "edit", words: true, params: { presenter: PRESENTER, signs: SIGNS } });
    expect(ACTION_SPECS.showSigns).toEqual({
      tier: "edit",
      words: true,
      params: { presenter: PRESENTER, signs: SIGNS, layout: { kind: "enum", values: ["plain", "stagger", "focus"] } },
    });
    expect(ACTION_SPECS.changeSign).toEqual({
      tier: "edit",
      words: true,
      params: { presenter: PRESENTER, sibling: SIBLING, idea: { kind: "idea" }, text: { kind: "text" } },
    });
    expect(ACTION_SPECS.lowerSigns).toEqual({ tier: "indicate", words: false, params: { siblings: SIBLINGS } });
    expect(ACTION_SPECS.raiseSign).toEqual({
      tier: "indicate", words: false, params: { sibling: SIBLING, style: { kind: "enum", values: ["raise", "thrust"] } },
    });
    expect(ACTION_SPECS.siblingReact).toEqual({
      tier: "indicate", words: false, params: { sibling: SIBLING, emote: { kind: "enum", values: [...contracts.EMOTES] } },
    });
    expect(ACTION_SPECS.siblingLookAt).toEqual({ tier: "indicate", words: false, params: { sibling: SIBLING, target: { kind: "target" } } });
    expect(ACTION_SPECS.siblingPointAt).toEqual({ tier: "indicate", words: false, params: { sibling: SIBLING, target: { kind: "target" } } });
    // Plan 021, unit T2 appends changeMyMind (this list names every family action).
    // The owl (docs/completion/034-OWL.md; a named edit: was `slice(-11)` and the list without the last two) appends
    // owlAsk and owlLeave: the owl is family.
    // Plan 033, unit O2 (a named edit: was `slice(-13)` and the list ending "owlAsk", "owlLeave") appends owlAskPicture.
    expect(ACTION_TYPES.slice(-14)).toEqual([
      "familyEnter", "familyLeave", "familyDeliberate", "showSigns", "changeSign",
      "lowerSigns", "raiseSign", "siblingReact", "siblingLookAt", "siblingPointAt", "changeMyMind",
      "owlAsk", "owlLeave", "owlAskPicture",
    ]);
    expect(ACTION_SPECS.owlAsk).toEqual({ tier: "edit", words: true, params: { presenter: PRESENTER, text: { kind: "text" } } });
    expect(ACTION_SPECS.owlLeave).toEqual({ tier: "indicate", words: false, params: {} });
    expect(ACTION_SPECS.owlAskPicture).toEqual({ tier: "edit", words: true, params: { presenter: PRESENTER, text: { kind: "text" }, picture: { kind: "text" } } });
    // The owl is not a sign-holding sibling: the sibling list is unchanged.
    expect([...contracts.SIBLINGS]).toEqual(["chick", "crocodile", "rabbit"]);
    expect([contracts.OWL, contracts.OWL_QUESTION_MAX_CHARS, contracts.OWL_RESPONSE_MAX_CHARS]).toEqual(["owl", 280, 1000]);
  });

  it("gives no family action the gate or operate tier", () => {
    // Plan 021, unit T2: eleven family actions (changeMyMind appended).
    const family = ACTION_TYPES.slice(-11);
    for (const type of family) expect(["indicate", "edit"], type).toContain(ACTION_SPECS[type].tier);
  });

  it("adds the sibling presenter, and keeps speech to Hazbot and the activity", () => {
    expect(contracts.PRESENTERS).toEqual(["hazbot", "activity", "sibling"]);
    expect(contracts.SPEECH_PRESENTERS).toEqual(["hazbot", "activity"]);
    expect(ACTION_SPECS.say.params.presenter).toEqual({ kind: "enum", values: ["hazbot", "activity"] });
    expect(ACTION_SPECS.setPrompt.params.presenter).toEqual({ kind: "enum", values: ["hazbot", "activity"] });
  });

  it("holds the family's closed lists and the idea id's form", () => {
    expect(contracts.SIBLINGS).toEqual(["chick", "crocodile", "rabbit"]);
    expect(contracts.SIGN_LAYOUTS).toEqual(["plain", "stagger", "focus"]);
    expect(contracts.RAISE_STYLES).toEqual(["raise", "thrust"]);
    for (const id of ["ST-W-001", "ST-FL-999", "idea-0", "idea-123"]) expect(contracts.IDEA_ID_PATTERN.test(id), id).toBe(true);
    for (const id of ["ST-W-01", "ST-w-001", "idea-", "idea-1a", "x-idea-1", "ST-W-001 "]) expect(contracts.IDEA_ID_PATTERN.test(id), id).toBe(false);
  });

  // Plan 021, unit T2: the table set-up.
  it("states changeMyMind: tier edit, words, changeSign's parameters and the entrance (amendment 1), last in ACTION_TYPES", () => {
    expect(ACTION_SPECS.changeMyMind).toEqual({
      tier: "edit",
      words: true,
      params: {
        presenter: PRESENTER,
        sibling: SIBLING,
        idea: { kind: "idea" },
        text: { kind: "text" },
        entrance: { kind: "enum", values: ["walkOn", "inPlace"] },
      },
    });
    expect(contracts.TABLE_ENTRANCES).toEqual(["walkOn", "inPlace"]);
    expect(ACTION_SPECS.changeMyMind.params).toMatchObject(ACTION_SPECS.changeSign.params);
    // The owl (docs/completion/034-OWL.md; a named edit: was `ACTION_TYPES.at(-1)`) appended two actions after it.
    // Plan 033, unit O2 (a named edit: was `ACTION_TYPES.at(-3)`) appended one more after it.
    expect(ACTION_TYPES.at(-4)).toBe("changeMyMind");
    expect(DEFAULT_PERMISSIONS.model.edit).toBe(false);
    expect(DEFAULT_PERMISSIONS.script.edit && DEFAULT_PERMISSIONS.rules.edit).toBe(true);
  });

  it("leaves the default permissions alone: a model may not edit, so may not put words on a sign", () => {
    for (const type of ["familyDeliberate", "showSigns", "changeSign"] as const) {
      expect(DEFAULT_PERMISSIONS.model[ACTION_SPECS[type].tier], type).toBe(false);
    }
    for (const type of ["familyEnter", "familyLeave", "lowerSigns", "raiseSign", "siblingReact", "siblingLookAt", "siblingPointAt"] as const) {
      expect(DEFAULT_PERMISSIONS.model[ACTION_SPECS[type].tier], type).toBe(true);
    }
  });
});

// Type-level: these are checked by `tsc --noEmit`, not at runtime.
// Plan 021, unit T2 adds changeMyMind (the word-bearing actions, every one).
type WordBearing = "say" | "setPrompt" | "hold" | "familyDeliberate" | "showSigns" | "changeSign" | "changeMyMind";
type RequiresPresenter<T extends ActionType> = ActionOf<T> extends { presenter: Presenter } ? true : false;
const _say: RequiresPresenter<"say"> = true;
const _prompt: RequiresPresenter<"setPrompt"> = true;
const _hold: RequiresPresenter<"hold"> = true;
const _deliberate: RequiresPresenter<"familyDeliberate"> = true;
const _showSigns: RequiresPresenter<"showSigns"> = true;
const _changeSign: RequiresPresenter<"changeSign"> = true;
// Plan 021, unit T2.
const _changeMyMind: RequiresPresenter<"changeMyMind"> = true;
const _tableSiblingOnly: ActionOf<"changeMyMind">["presenter"] extends "sibling" ? true : false = true;
// @ts-expect-error changeMyMind presented by Hazbot is not an Action
const _hazbotTable: Action = { type: "changeMyMind", presenter: "hazbot", sibling: "chick", idea: "idea-1", text: "t", entrance: "walkOn" };
// @ts-expect-error changeMyMind needs its entrance (amendment 1)
const _noEntrance: Action = { type: "changeMyMind", presenter: "sibling", sibling: "chick", idea: "idea-1", text: "t" };
// @ts-expect-error the entrance is walkOn or inPlace
const _badEntrance: Action = { type: "changeMyMind", presenter: "sibling", sibling: "chick", idea: "idea-1", text: "t", entrance: "fly" };
const _inPlace: Action = { type: "changeMyMind", presenter: "sibling", sibling: "chick", idea: "idea-1", text: "t", entrance: "inPlace" };
void [_changeMyMind, _tableSiblingOnly, _hazbotTable, _noEntrance, _badEntrance, _inPlace];
// Signs are presented by a sibling only; speech never is (plan 008, amendment 5).
const _signsSiblingOnly: ActionOf<"showSigns" | "changeSign" | "familyDeliberate">["presenter"] extends "sibling" ? true : false = true;
const _speechNotSibling: "sibling" extends ActionOf<"say" | "setPrompt">["presenter"] ? false : true = true;
// @ts-expect-error a say presented by a sibling is not an Action
const _siblingSay: Action = { type: "say", presenter: "sibling", text: "hi" };
// @ts-expect-error a prompt presented by a sibling is not an Action
const _siblingPrompt: Action = { type: "setPrompt", presenter: "sibling", text: "hi" };
// @ts-expect-error showSigns without a presenter is not an Action
const _signsNoPresenter: Action = { type: "showSigns", signs: [{ sibling: "chick", idea: "idea-1", text: "t" }], layout: "plain" };
// @ts-expect-error showSigns presented by Hazbot is not an Action
const _hazbotSigns: Action = { type: "showSigns", presenter: "hazbot", signs: [], layout: "plain" };
// @ts-expect-error familyEnter names siblings that are built
const _mannequin: Action = { type: "familyEnter", siblings: ["mannequin"] };
const _enter: Action = { type: "familyEnter", siblings: ["chick", "rabbit"] };
void [_deliberate, _showSigns, _changeSign, _signsSiblingOnly, _speechNotSibling, _siblingSay, _siblingPrompt];
void [_signsNoPresenter, _hazbotSigns, _mannequin, _enter];
// A hold is presented by the activity only (OD2).
const _holdActivityOnly: ActionOf<"hold">["presenter"] extends "activity" ? true : false = true;
// No action outside the word-bearing ones carries a presenter.
type Wordless = Exclude<ActionType, WordBearing>;
const _wordless: "presenter" extends keyof ActionOf<Wordless> ? false : true = true;
// @ts-expect-error a `say` without a presenter is not an Action
const _noPresenter: Action = { type: "say", text: "hello" };
// @ts-expect-error a hold presented by Hazbot is not an Action
const _hazbotHold: Action = { type: "hold", presenter: "hazbot", anchor: "start-button", reason: "r", until: "sim.runEnded", maxMs: 1 };
// An extra anchor may be pulsed and targeted, but not covered, held or operated.
const _pulseExtra: Action = { type: "pulse", anchor: "right-panel-tab" };
const _targetExtra: Action = { type: "lookAt", target: { kind: "anchor", id: "right-panel" } };
const _graphTarget: Action = { type: "pointAt", target: { kind: "graph", series: "zone1", stretch: "steepest" } };
// @ts-expect-error cover takes one of Concord's ten
const _coverExtra: Action = { type: "cover", anchor: "right-panel-tab" };
// @ts-expect-error operate takes one of Concord's ten
const _operateExtra: Action = { type: "operate", anchor: "right-panel-tab" };
// @ts-expect-error openGraph has no parameters
const _openGraphParam: Action = { type: "openGraph", series: "zone1" };
void [_say, _prompt, _hold, _holdActivityOnly, _wordless, _noPresenter, _hazbotHold];
// @ts-expect-error setGraphRange takes "all" or "recent" only
const _rangeBad: Action = { type: "setGraphRange", range: "some" };
// @ts-expect-error setGraphRange needs its range
const _rangeMissing: Action = { type: "setGraphRange" };
const _rangeAll: Action = { type: "setGraphRange", range: "all" };
void [_pulseExtra, _targetExtra, _graphTarget, _coverExtra, _operateExtra, _openGraphParam];
void [_rangeBad, _rangeMissing, _rangeAll];

// Plan 004, unit S7 (K3): wildfire's vocabulary object, with the baseline's values.
describe("wildfire's vocabulary (contracts/src/sims/wildfire-model.ts)", () => {
  it("has the ten anchors and three extras, each found by its test id, in the baseline's order", () => {
    expect(Object.keys(WILDFIRE_VOCABULARY.anchors)).toEqual([
      "restart-button", "clear-all-button", "terrain-button", "spark-button", "start-button",
      "fireline-button", "helitack-button", "terrain-panel-container", "terrain-next", "terrain-wind",
      "right-panel-tab", "right-panel", "vegetation-key-switch",
    ]);
    for (const [id, locator] of Object.entries(WILDFIRE_VOCABULARY.anchors)) expect(locator, id).toEqual({ by: "testId", testId: id });
    expect(WILDFIRE_VOCABULARY.gateAnchors.name).toBe("Concord's ten anchors");
  });

  it("has the baseline's region names, graph series and predicate names", () => {
    expect(WILDFIRE_VOCABULARY.regions).toEqual(["burned", "burning", "zone", "spark", "town"]);
    expect(WILDFIRE_VOCABULARY.regions).toBe(contracts.REGION_NAMES);
    expect(WILDFIRE_VOCABULARY.graphSeries).toEqual(["zone1", "zone2", "zone3"]);
    expect(WILDFIRE_VOCABULARY.graphSeries).toBe(contracts.GRAPH_SERIES);
    expect(WILDFIRE_VOCABULARY.predicates).toBe(contracts.PREDICATE_NAMES);
    expect(contracts.PREDICATE_NAMES).toEqual([
      "sim.runStarted", "sim.runEnded", "sim.restarted", "sim.sparkPlaced", "sim.setupChanged", "sim.setupChangedThenRun",
    ]);
  });

  it("makes a hold's until a predicate kind and leaves the predicates' needs as they were", () => {
    expect(ACTION_SPECS.hold.params.until).toEqual({ kind: "predicate" });
    expect(Object.keys(contracts.PREDICATE_NEEDS)).toEqual([...contracts.PREDICATE_NAMES]);
    expect(contracts.WILDFIRE_INTERACTIVE_NAME).toBe("Wildfire");
  });
});

describe("default permissions", () => {
  it("deny operate for script, rules and model", () => {
    expect([...SOURCES].sort()).toEqual(["model", "rules", "script"]);
    for (const source of SOURCES) {
      expect(DEFAULT_PERMISSIONS[source].operate, source).toBe(false);
    }
  });

  it("are unchanged by the pedagogical engine plan: operate off everywhere, every other cell as before", () => {
    expect(DEFAULT_PERMISSIONS).toEqual({
      script: { indicate: true, view: true, annotate: true, gate: true, operate: false, edit: true },
      rules: { indicate: true, view: true, annotate: true, gate: true, operate: false, edit: true },
      model: { indicate: true, view: true, annotate: true, gate: false, operate: false, edit: false },
    });
  });

  it("do not let the model gate", () => {
    expect(DEFAULT_PERMISSIONS.model.gate).toBe(false);
  });
});

describe("the package", () => {
  it("exports no function at runtime", () => {
    for (const [name, value] of Object.entries(contracts)) {
      expect(typeof value, name).not.toBe("function");
    }
  });

  it("declares no exported function or class in any source file", () => {
    const dir = dirname(fileURLToPath(import.meta.url));
    const files = sourceFiles(dir);
    expect(files.length).toBeGreaterThan(0);
    expect(files).toContain("sim.ts");
    for (const file of files) {
      const text = readFileSync(join(dir, file), "utf8");
      expect(text, file).not.toMatch(EXPORTED_FUNCTION_OR_CLASS);
      expect(text, file).not.toMatch(EXPORTED_ARROW);
    }
    expect(functionOffenders(dir)).toEqual([]);
  });

  // Plan 004, unit S1 (K4): per-simulation tables go in subfolders
  // (`src/sims/<key>.ts`), so the check walks every subfolder. Shown with a
  // temporary tree written by the test: the offender sits in a subfolder, where
  // a top-level-only listing would not see it.
  describe("the no-function check reaches subfolders", () => {
    const tmp = mkdtempSync(join(tmpdir(), "hazbot-contracts-"));
    afterAll(() => rmSync(tmp, { recursive: true, force: true }));

    it("finds an exported function in a subfolder, and only there", () => {
      const write = (rel: string, text: string) => {
        mkdirSync(dirname(join(tmp, rel)), { recursive: true });
        writeFileSync(join(tmp, rel), text);
      };
      write("index.ts", 'export * from "./sims/flood";\n');
      write("sims/flood.ts", "export const FLOOD_TABS = [\"Graph\"] as const;\n");
      write("sims/flood.test.ts", "export function helper() {}\n");
      expect(functionOffenders(tmp)).toEqual([]);

      write("sims/deep/bad.ts", "export function locate(name: string) { return name; }\n");
      write("sims/arrow.ts", "export const read = (x: number) => x;\n");
      expect(functionOffenders(tmp).sort()).toEqual(["sims/arrow.ts", "sims/deep/bad.ts"]);
      // The listing this test used before S1 read the top level only.
      expect(readdirSync(tmp).filter((f) => f.endsWith(".ts"))).toEqual(["index.ts"]);
    });
  });
});

const EXPORTED_FUNCTION_OR_CLASS = /export\s+(default\s+)?(async\s+)?(function|class)\b/;
const EXPORTED_ARROW = /export\s+const\s+\w+\s*(:[^=]+)?=\s*(async\s*)?(\([^)]*\)|\w+)\s*=>/;

// Every non-test `.ts` file under `dir`, in every subfolder, relative to `dir`
// with forward slashes.
function sourceFiles(dir: string, rel = ""): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(join(dir, rel), { withFileTypes: true })) {
    const path = rel === "" ? entry.name : `${rel}/${entry.name}`;
    if (entry.isDirectory()) {
      if (entry.name !== "node_modules") out.push(...sourceFiles(dir, path));
    } else if (entry.name.endsWith(".ts") && !entry.name.endsWith(".test.ts")) {
      out.push(path);
    }
  }
  return out;
}

function functionOffenders(dir: string): string[] {
  return sourceFiles(dir).filter((file) => {
    const text = readFileSync(join(dir, file), "utf8");
    return EXPORTED_FUNCTION_OR_CLASS.test(text) || EXPORTED_ARROW.test(text);
  });
}

// Plan 005, unit V1 (K1–K5): the saved-run vocabulary, and the adapter's two
// optional members, which an adapter written without them still satisfies.
describe("saved runs (plan 005, V1)", () => {
  it("names the item kinds, content pieces, stances and attachment operations", () => {
    expect([...contracts.SAVED_ITEM_KINDS]).toEqual(["run", "moment"]);
    // Plan 005, V7 adds `replay` (K1).
    expect([...contracts.CONTENT_PIECES]).toEqual(["picture", "state", "replay"]);
    expect([...contracts.ATTACHMENT_STANCES]).toEqual(["supports", "against"]);
    expect([...contracts.ATTACHMENT_OPS]).toEqual(["attach", "detach", "keep"]);
    for (const kind of ["saved", "unsaved", "attachment"]) expect(contracts.EVIDENCE_KINDS).toContain(kind);
  });
});

// Type-level: an adapter with neither `runPhase` nor `runCapture` type-checks.
const _noSavedRuns: contracts.SimAdapter = {
  key: "x",
  title: "x",
  interactiveName: "x",
  vocabulary: { anchors: {}, regions: [], graphSeries: [] },
  pages: { list: [], query: () => "" },
  layout: { barControls: [], panel: null },
};
void _noSavedRuns;

// Plan 020, unit FR2: the caption action (the owner's G-2 B, round 3): an approved wording row beside an anchor, never
// free text; tier edit, so a model never proposes it.
describe("the caption action (plan 020, unit FR2)", () => {
  it("takes a presenter (the activity), an anchor and a wording row id, and is tier edit", () => {
    expect(ACTION_SPECS.caption).toEqual({
      tier: "edit",
      words: true,
      params: { presenter: { kind: "enum", values: ["activity"] }, anchor: { kind: "anyAnchor" }, row: { kind: "wordingRow" } },
    });
    expect(DEFAULT_PERMISSIONS.model.edit).toBe(false);
    for (const id of ["W-FR-a1p7-aff-2", "W1-why-prompt", "W4-W-wind", "W-CX-open-2-body"]) expect(contracts.WORDING_ROW_ID_PATTERN.test(id), id).toBe(true);
    for (const t of ["To look again, drag the slider.", "W", "w-fr-x", "W-FR-", ""]) expect(contracts.WORDING_ROW_ID_PATTERN.test(t), t).toBe(false);
  });
});
