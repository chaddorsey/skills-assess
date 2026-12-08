// Plan 019, unit A1 (section 3.1): the page knows which features it can run. `capabilitiesOf(adapter)` returns, for
// every feature `main.ts` mounts (plan 019 section 1.1, rows 1 to 26; row 27 `companion`, plan 016 unit L2), whether the simulation can run it:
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
import { curriculumParts, engineFreeFacts, simParts } from "./parts";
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
  // Plan 016, unit L2: a page hosting a second simulation (K15, features/companion.ts).
  "companion",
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

// A7: no feature is decided by the simulation's key any more (A1's KEYED table, which named where each key test was,
// is gone with the last of them).

// Members of the simulation, by the name a row's `missing` uses.
const hasScripts = (a: SimAdapter): boolean => a.scripts !== undefined && Object.keys(a.scripts).length > 0;
const hasPageTours = (a: SimAdapter): boolean => a.scripts !== undefined && Object.keys(a.scripts).some((n) => n.startsWith("tour-"));
const hasAnchors = (a: SimAdapter): boolean => Object.keys(a.vocabulary.anchors).length > 0;

// Plan 019, unit R2: whether the curriculum's resource table has a trigger that reads facts (true when there is no
// table to read).
const resourcesReadFacts = (a: SimAdapter): boolean => {
  const t = a.curriculum?.resources;
  if (!Array.isArray(t)) return true;
  return t.some((o: { triggers?: readonly object[] }) => (o.triggers ?? []).some((x) => "exposed" in x || "stanceNoRunCanShow" in x));
};

// Plan 019, unit F3: whether the curriculum's gloss table has a moment-timed gloss (`seenFlooded`, read with facts);
// true when there is no table to read. features/glosses.ts asks the same (`glossesReadFacts`).
const glossesReadFacts = (a: SimAdapter): boolean => {
  const t = a.curriculum?.glosses;
  if (!Array.isArray(t)) return true;
  return t.some((g: { when?: object }) => g.when !== undefined && "seenFlooded" in g.when);
};

export function capabilitiesOf(adapter: SimAdapter): Capabilities {
  // The checks throw, as at start-up, on a malformed member.
  simParts(adapter);
  const curriculum = curriculumParts(adapter.curriculum, adapter);
  const reached = adapter.curriculum !== undefined && reaches(adapter.curriculum, adapter);
  // A curriculum member: absent, or present in a curriculum that reaches none of this simulation's pages (CP).
  const member = (m: CurriculumMember): string | null => (curriculum === null || curriculum[m] === null ? `curriculum.${m}` : reached ? null : CP);
  const key = adapter.key;
  const engine = adapter.engine !== undefined ? null : "engine";
  // Plan 019, unit F2b: the features that read the facts member on a page no engine poses (parts.ts `engineFreeFacts`)
  // miss "facts" when there is none, or ENGINE_POSES when the simulation's curriculum names an engine (wildfire's).
  // Resources and glosses read the facts member only where their table needs it, by presence as before (their
  // features ask the same: features/resources.ts, features/glosses.ts); `factsPresent`.
  const facts = engineFreeFacts(adapter).missing;
  const factsPresent = adapter.facts !== undefined ? null : "facts";
  const row = (feature: Feature): Capability => {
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
        // Plan 019, unit DF3 (named in 019-F5's orchestrator review: "set at DF3 when open-statements=1 joins flood's
        // defaults"). Was: `part("curriculum.openPages")` for any simulation with a page behind a switch, a constant
        // written before F5 built the open-pages member (K13). Now read from the member, as every other curriculum row
        // is: a page behind a switch, plus the curriculum's `openPages` (flood's, curricula/geo-flood-678/open-pages.ts),
        // is on-capable (the open page and its statements, with open=1 and open-statements=1).
        return adapter.pages.behindSwitch && adapter.pages.behindSwitch.length > 0 ? needs([member("openPages")]) : no("pages.behindSwitch");
      case "opening":
        return needs([member("opening")]);
      case "affordance-tour":
        return needs([member("claims")]);
      case "page-change":
        return needs([member("pageOrder")]);
      case "claims":
        return needs([member("claims")]);
      case "wording":
        return needs([member("wording")]);
      case "statement-card":
        // A6: the statements member and the facts member (A4 read "no engine" until the facts member existed).
        return needs([member("statements"), facts]);
      case "facts-tiers":
      case "words-box":
        return needs([facts]);
      case "resources":
        // Plan 019, unit R2: the facts member only where the table's triggers read facts (flood's `exposed` and
        // `stanceNoRunCanShow`; features/resources.ts asks the same); a curriculum with no table needs it as before.
        return needs([member("resources"), resourcesReadFacts(adapter) ? factsPresent : null]);
      case "situations":
        // The situations table reads the claims machinery (its rows pose claims' cards).
        // Plan 019, unit F4 (named in plan 019's "F2b built 2026-12-07" bullet; was `facts`, F2b's engine-free reading):
        // the facts member by presence: on a curriculum whose engine poses its statements (wildfire's), the table runs
        // with that engine (features/engine.ts mountSituations), so ENGINE_POSES no longer keeps it off.
        return needs([member("situations"), member("claims"), factsPresent]);
      case "wordless-ladder":
        return needs([member("ladder"), facts]);
      case "glosses":
        // Plan 019, unit F3: the facts member only where the table has a moment-timed gloss (flood's floodplain);
        // features/glosses.ts asks the same.
        return needs([member("glosses"), glossesReadFacts(adapter) ? factsPresent : null]);
      case "inspector":
        return engine === null ? ON : part("engine");
      case "companion":
        // Plan 016, unit L2: the curriculum declares which of this simulation's pages host which companions (K15).
        return needs([member("companions")]);
      case "defaults":
        return Object.hasOwn(DEFAULTS_PROFILE, key) ? ON : no("defaults profile entry");
      default:
        throw new Error(`capabilitiesOf: no rule for ${feature}`);
    }
  };
  const out = {} as Record<Feature, Capability>;
  for (const f of FEATURES) out[f] = row(f);
  return out;
}
