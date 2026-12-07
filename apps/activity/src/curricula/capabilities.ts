// Plan 019, unit A1 (section 3.1): the page knows which features it can run. `capabilitiesOf(adapter)` returns, for
// every feature `main.ts` mounts (plan 019 section 1.1, rows 1 to 26), whether the simulation can run it:
//  - "on-capable": the feature runs there when its switch is on;
//  - "part": it mounts there, with a reduced or empty effect; `missing` names what reduces it;
//  - "no": it is refused or never mounted there; `missing` names what it lacks.
// A switch decides whether a feature is on; this table says only where it can be.
//
// How each feature decides is moving from the simulation's key to the members it reads (units A2 to A7). Until a
// feature's unit is built, its row is decided here as the feature decides it: by key, and its `missing` says
// "keyed: <where>". capabilities.test.ts pins the table for all four simulations, and pins the table after the retrofit
// (`afterRetrofit`), where no row is keyed.
//
// Not imported by any adapter: it reads the defaults profile, and is given the adapter.
import type { SimAdapter } from "@hazbot/contracts";
import { DEFAULTS_PROFILE } from "../defaults";
import type { CurriculumMember } from "@hazbot/contracts";
import { curriculumParts, simParts } from "./parts";
import { reaches } from "./index";

export const FEATURES = [
  "bridge",
  "hazbot",
  "actions",
  "family",
  "scripts",
  "opening",
  "page-tour",
  "affordance-tour",
  "causal-engine",
  "thinking-frames",
  "engine-statement-card",
  "saved-runs",
  "page-change",
  "statement-card",
  "engine-triads-signs",
  "resources",
  "situations",
  "wordless-ladder",
  "facts-tiers",
  "words-box",
  "glosses",
  "claims",
  "wording",
  "open-page",
  "inspector",
  "defaults",
] as const;
export type Feature = (typeof FEATURES)[number];

export type CapabilityStatus = "on-capable" | "part" | "no";
export interface Capability {
  readonly status: CapabilityStatus;
  readonly missing: readonly string[];
}
export type Capabilities = { readonly [F in Feature]: Capability };

// What a row says when the simulation's curriculum reaches none of its pages (curricula/index.ts `reaches`).
export const CP = "curriculum for this simulation's pages";

const ON: Capability = { status: "on-capable", missing: [] };
const no = (...missing: string[]): Capability => ({ status: "no", missing });
const part = (...missing: string[]): Capability => ({ status: "part", missing });
// "on-capable" when nothing is missing, else "no" with what is (each named once).
const needs = (missing: readonly (string | null)[]): Capability => {
  const m = [...new Set(missing.filter((x): x is string => x !== null))];
  return m.length === 0 ? ON : no(...m);
};

// A1: the features still decided by the simulation's key, with where the key is tested and the keys that pass.
const KEYED: { readonly [F in Feature]?: { readonly where: string; readonly keys: readonly string[] } } = {
  resources: { where: "features/resources.ts", keys: ["flooding-model"] },
  situations: { where: "features/engine.ts mountFloodChooser", keys: ["flooding-model"] },
  "wordless-ladder": { where: "features/engine.ts mountFloodChooser (engine/ladder/flood-targets.ts)", keys: ["flooding-model"] },
  "facts-tiers": { where: "features/flood-facts.ts", keys: ["flooding-model"] },
  "words-box": { where: "features/flood-words.ts", keys: ["flooding-model"] },
  glosses: { where: "features/glosses.ts", keys: ["flooding-model"] },
  wording: { where: "features/scaffold-words.ts FLOOD_SCAFFOLD_WORDS", keys: ["flooding-model"] },
};

const keyed = (feature: Feature, key: string): Capability | null => {
  const k = KEYED[feature];
  if (!k) return null;
  return k.keys.includes(key) ? ON : no(`keyed: ${k.where}`);
};

// Members of the simulation, by the name a row's `missing` uses.
const hasScripts = (a: SimAdapter): boolean => a.scripts !== undefined && Object.keys(a.scripts).length > 0;
const hasPageTours = (a: SimAdapter): boolean => a.scripts !== undefined && Object.keys(a.scripts).some((n) => n.startsWith("tour-"));
const hasAnchors = (a: SimAdapter): boolean => Object.keys(a.vocabulary.anchors).length > 0;

export function capabilitiesOf(adapter: SimAdapter): Capabilities {
  // The checks throw, as at start-up, on a malformed member.
  simParts(adapter);
  const curriculum = curriculumParts(adapter.curriculum, adapter);
  const reached = adapter.curriculum !== undefined && reaches(adapter.curriculum, adapter);
  // A curriculum member: absent, or present in a curriculum that reaches none of this simulation's pages (CP).
  const member = (m: CurriculumMember): string | null => (curriculum === null || curriculum[m] === null ? `curriculum.${m}` : reached ? null : CP);
  const key = adapter.key;
  const engine = adapter.engine !== undefined ? null : "engine";
  const row = (feature: Feature): Capability => {
    const byKey = keyed(feature, key);
    if (byKey) return byKey;
    switch (feature) {
      case "bridge":
      case "hazbot":
      case "family":
        return ON;
      case "actions":
        return hasAnchors(adapter) ? ON : part("vocabulary.anchors");
      case "scripts":
        return hasScripts(adapter) ? ON : no("scripts");
      case "page-tour":
        return hasPageTours(adapter) ? ON : no("scripts tour-<page>");
      case "causal-engine":
      case "thinking-frames":
      case "engine-statement-card":
      case "engine-triads-signs":
        return needs([engine]);
      case "saved-runs":
        return needs([adapter.runRecord !== undefined ? null : "runRecord", adapter.runPhase !== undefined ? null : "runPhase"]);
      case "open-page":
        return adapter.pages.behindSwitch && adapter.pages.behindSwitch.length > 0 ? part("curriculum.openPages") : no("pages.behindSwitch");
      case "opening":
        return needs([member("opening")]);
      case "affordance-tour":
        return needs([member("claims")]);
      case "page-change":
        return needs([member("pageOrder")]);
      case "claims":
        return needs([member("claims")]);
      case "statement-card":
        // A4: no engine (an engine poses through its own card); A6 replaces this by the facts member.
        return needs([member("statements"), engine === null ? "no engine (the engine's card poses)" : null]);
      case "inspector":
        return engine === null ? ON : part("engine");
      case "defaults":
        return Object.hasOwn(DEFAULTS_PROFILE, key) ? ON : no("defaults profile entry");
      default:
        // Every keyed feature returned above.
        throw new Error(`capabilitiesOf: no rule for ${feature}`);
    }
  };
  const out = {} as Record<Feature, Capability>;
  for (const f of FEATURES) out[f] = row(f);
  return out;
}
