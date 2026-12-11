// Plan 019, unit A1 (section 3.1): the checks of the generalized API's members, written exactly as sim-host's
// `bridgeParts` is (packages/sim-host/src/bridge/index.ts): a member that is absent is `null` (the features that need it
// are off on that page); a member that is present and of the wrong shape throws a stated error naming the simulation
// or the curriculum and the member. The checks are of shape only; what a member says is its curriculum's.
//
// - `simParts(sim)`: the simulation members this plan adds (S8 `facts`, S9 `starterVocabulary`, S11 `curriculum`).
// - `curriculumParts(curriculum, sim)`: every curriculum member (K1 to K14, K15 since plan 016 unit L2, and K16 since plan 020
//   unit CQ1, and K18 since plan 030 unit U1; contracts `CURRICULUM_MEMBERS`).
//
// Data only, as the curricula are: it imports nothing from features/ (sims/ may reach it).
import type { Curriculum, CurriculumMember, SimFacts, StarterVocabulary } from "@hazbot/contracts";

const isObject = (x: unknown): x is Record<string, unknown> => typeof x === "object" && x !== null && !Array.isArray(x);
const isStrings = (x: unknown): x is readonly string[] => Array.isArray(x) && x.every((s) => typeof s === "string");
const isArrayOf = (x: unknown, each: (y: unknown) => boolean): boolean => Array.isArray(x) && x.every(each);
const hasId = (y: unknown): boolean => isObject(y) && typeof y.id === "string";

// ---- The simulation's members ---------------------------------------------------------------------------------------

export interface SimMembers {
  readonly key?: string;
  readonly facts?: unknown;
  readonly starterVocabulary?: unknown;
  readonly curriculum?: unknown;
}

export interface SimPartsChecked {
  readonly facts: SimFacts | null;
  readonly starterVocabulary: StarterVocabulary | null;
  readonly curriculum: Curriculum | null;
}

export const isSimFacts = (x: unknown): x is SimFacts =>
  isObject(x) &&
  typeof x.fold === "function" &&
  typeof x.runOpen === "function" &&
  (x.pausedPastPeak === undefined || typeof x.pausedPastPeak === "function");

export const isStarterVocabulary = (x: unknown): x is StarterVocabulary =>
  isObject(x) &&
  isArrayOf(x.variables, (v) => isObject(v) && typeof v.id === "string" && typeof v.setting === "string") &&
  (x.variables as readonly unknown[]).length > 0 &&
  isStrings(x.outcomes) &&
  (x.outcomes as readonly string[]).length > 0 &&
  isStrings(x.directions) &&
  (x.directions as readonly string[]).length > 0;

export const isCurriculum = (x: unknown): x is Curriculum => isObject(x) && typeof x.id === "string" && x.id !== "" && typeof x.title === "string";

export function simParts(sim: SimMembers): SimPartsChecked {
  const who = `the simulation${sim.key ? ` "${sim.key}"` : ""}`;
  const check = <T>(name: string, value: unknown, is: (x: unknown) => x is T, shape: string): T | null => {
    if (value === undefined) return null;
    if (!is(value)) throw new Error(`${who} has a ${name} member that is not ${shape}`);
    return value;
  };
  return {
    facts: check("facts", sim.facts, isSimFacts, "a facts member ({fold(entries, page), runOpen(entries)})"),
    starterVocabulary: check("starterVocabulary", sim.starterVocabulary, isStarterVocabulary, "a starter vocabulary ({variables: [{id, setting}], outcomes, directions})"),
    curriculum: check("curriculum", sim.curriculum, isCurriculum, "a curriculum ({id, title})"),
  };
}

// ---- The curriculum's members ---------------------------------------------------------------------------------------

// Each member's shape check and how the error names the shape. Types that live in the app (glosses, resources, ladder,
// situations, open pages, starters, reporting) are checked as far as contracts states them: an object (or a list).
export const CURRICULUM_SHAPES: { readonly [M in CurriculumMember]: { readonly is: (x: unknown) => boolean; readonly shape: string } } = {
  pages: { is: (x) => isObject(x) && isStrings(x.ids), shape: "a page table ({ids})" },
  statements: {
    is: (x) => isObject(x) && isArrayOf(x.table, (s) => hasId(s) && isStrings((s as { pages?: unknown }).pages)) && isStrings(x.ids) && isObject(x.signWordings),
    shape: "a statements member ({table: [{id, pages}], ids, signWordings})",
  },
  triads: { is: (x) => isArrayOf(x, hasId), shape: "a list of triads ([{id}])" },
  claims: {
    is: (x) =>
      isObject(x) &&
      isObject(x.map) &&
      Array.isArray((x.map as { claims?: unknown }).claims) &&
      isObject(x.paths) &&
      isArrayOf(x.affordances, hasId) &&
      Array.isArray(x.claimAffordances) &&
      // Plan 019, unit A3: the reading set's name (the error's shape text is A1's, unchanged).
      typeof x.reading === "string",
    shape: "a claims member ({map, paths, affordances, claimAffordances})",
  },
  wording: { is: (x) => isArrayOf(x, (r) => hasId(r) && typeof (r as { status?: unknown }).status === "string"), shape: "a list of wording rows ([{id, status}])" },
  starters: { is: isObject, shape: "a starters member (an object)" },
  glosses: { is: (x) => isObject(x) || Array.isArray(x), shape: "a glosses member (an object or a list)" },
  resources: { is: (x) => isObject(x) || Array.isArray(x), shape: "a resources member (an object or a list)" },
  ladder: { is: isObject, shape: "a ladder member (an object)" },
  situations: { is: isObject, shape: "a situations member (an object)" },
  opening: { is: (x) => isObject(x) && typeof x.id === "string" && typeof x.page === "string", shape: "an opening ({id, page})" },
  pageOrder: { is: (x) => isStrings(x) && x.length > 0, shape: "a page order (a list of page ids)" },
  openPages: { is: isObject, shape: "an open-pages member (an object)" },
  reporting: { is: isObject, shape: "a reporting member (an object)" },
  // K15 (plan 016, unit L2): host page id -> [{sim, page}], and the tab row's words ({prefix, rows}).
  companions: {
    is: (x) =>
      isObject(x) &&
      isObject(x.pages) &&
      Object.values(x.pages).every((list) => isArrayOf(list, (c) => isObject(c) && typeof c.sim === "string" && c.sim !== "" && typeof c.page === "string" && c.page !== "")) &&
      isObject(x.wording) &&
      typeof x.wording.prefix === "string" &&
      isArrayOf(x.wording.rows, (r) => hasId(r) && typeof (r as { status?: unknown }).status === "string"),
    shape: "a companions member ({pages: {<host page>: [{sim, page}]}, wording: {prefix, rows}})",
  },
  // K17 (plan 020, unit CX1): decks [{id, kind, page, slides: [{id, title, sentences}], question}], wording rows, controls.
  context: {
    is: (x) =>
      isObject(x) &&
      isArrayOf(x.wording, (r) => hasId(r) && typeof (r as { status?: unknown }).status === "string") &&
      isObject(x.controls) &&
      isArrayOf(
        x.decks,
        (d) =>
          isObject(d) &&
          typeof d.id === "string" &&
          d.id !== "" &&
          typeof d.page === "string" &&
          (d.kind === "activity" || d.kind === "page-card" || d.kind === "open") &&
          (d.question === null || typeof d.question === "string") &&
          isArrayOf(d.slides, (sl) => isObject(sl) && typeof sl.id === "string" && typeof sl.title === "string" && isStrings(sl.sentences)),
      ),
    shape: "a context member ({decks: [{id, kind, page, slides: [{id, title, sentences}], question}], wording, controls})",
  },
  // K16 (plan 020, unit CQ1): one question per activity, page -> activity, the open pages, and the controls' words.
  questions: {
    is: (x) =>
      isObject(x) &&
      isArrayOf(x.rows, (r) => hasId(r) && typeof (r as { activity?: unknown }).activity === "string" && typeof (r as { text?: unknown }).text === "string" && isStrings((r as { pages?: unknown }).pages)) &&
      isObject(x.pages) &&
      Object.values(x.pages).every((a) => typeof a === "string") &&
      isStrings(x.open) &&
      isObject(x.wording) &&
      typeof x.wording.prefix === "string" &&
      isArrayOf(x.wording.rows, (r) => hasId(r) && typeof (r as { status?: unknown }).status === "string"),
    shape: "a questions member ({rows: [{id, activity, text, pages}], pages: {<page>: <activity>}, open, wording: {prefix, rows}})",
  },
  // K18 (plan 030, unit U1): the intro triads, [{id, curriculum, activity, signs (three ids), status, pages, truths}].
  introTriads: {
    is: (x) =>
      isArrayOf(
        x,
        (r) =>
          hasId(r) &&
          typeof (r as { curriculum?: unknown }).curriculum === "string" &&
          typeof (r as { activity?: unknown }).activity === "string" &&
          isStrings((r as { signs?: unknown }).signs) &&
          ((r as { signs: readonly string[] }).signs.length === 3) &&
          ((r as { status?: unknown }).status === "PROPOSED" || (r as { status?: unknown }).status === "CANDIDATE" || (r as { status?: unknown }).status === "APPROVED") &&
          isStrings((r as { pages?: unknown }).pages) &&
          isArrayOf((r as { truths?: unknown }).truths, (b) => typeof b === "boolean"),
      ),
    shape: "a list of intro triads ([{id, curriculum, activity, signs (three), status, pages, truths}])",
  },
};

export type CurriculumPartsChecked = { readonly [M in CurriculumMember]: NonNullable<Curriculum[M]> | null };

// The curriculum's members, checked; null when the simulation names no curriculum. `sim` names the simulation in the
// error when the curriculum itself is not one.
export function curriculumParts(curriculum: unknown, sim: { readonly key?: string } = {}): CurriculumPartsChecked | null {
  if (curriculum === undefined) return null;
  if (!isCurriculum(curriculum)) throw new Error(`the simulation${sim.key ? ` "${sim.key}"` : ""} has a curriculum member that is not a curriculum ({id, title})`);
  const c = curriculum as unknown as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  for (const [member, { is, shape }] of Object.entries(CURRICULUM_SHAPES)) {
    const value = c[member];
    if (value === undefined) {
      out[member] = null;
      continue;
    }
    if (!is(value)) throw new Error(`the curriculum "${curriculum.id}" has a ${member} member that is not ${shape}`);
    out[member] = value;
  }
  return out as CurriculumPartsChecked;
}

// ---- Plan 019, unit F2b: the facts member the engine-free features read ---------------------------------------------
//
// Six features read a simulation's facts member (S8) on a page whose curriculum's statements no engine poses: the
// statements=1 card (features/statement-mount.ts `statementCurriculum`, features/flood-statement.ts), facts=1's facts
// and time course (features/flood-facts.ts), the words box (features/flood-words.ts, features/words-box.ts), and the
// situations table and recorded chooser (features/engine.ts `mountSituations`, `mountFloodChooser`). A simulation whose
// curriculum names the engine that poses its statements (the claims member's `engine`, contracts `CurriculumClaims`:
// wildfire's "causal") has each of these from its engine instead (the engine's card, its thinking box, its policy as the
// chooser, its own facts); its facts member (wildfire's, sims/wildfire-model/facts) is read by the engine's card only
// (features/statement.ts). So these features decide by both members they need, never by the facts member's presence
// alone (plan 019, F2's amendment of 2026-12-07; until unit F2b wildfire had no facts member, and presence was enough).
//
// `missing` is the word a capability row names (curricula/capabilities.ts): "facts" when the simulation has no facts
// member (as before F2b), ENGINE_POSES when it has one but an engine poses its curriculum's statements. `why` is the
// stated reason, phrased to follow "<switch> is refused: ".
export const ENGINE_POSES = "statements no engine poses";

export type EngineFreeFacts =
  | { readonly facts: SimFacts; readonly missing: null; readonly why: null }
  | { readonly facts: null; readonly missing: "facts" | typeof ENGINE_POSES; readonly why: string };

export function engineFreeFacts(sim: { readonly key?: string; readonly facts?: unknown; readonly curriculum?: Curriculum } | null): EngineFreeFacts {
  const who = `the simulation${sim?.key ? ` "${sim.key}"` : ""}`;
  if (sim === null || !isSimFacts(sim.facts)) return { facts: null, missing: "facts", why: `${who} has no facts member` };
  const engine = sim.curriculum?.claims?.engine;
  if (engine !== undefined) {
    return {
      facts: null,
      missing: ENGINE_POSES,
      why: `${who} has a facts member, but the engine "${engine}" poses its curriculum's statements (the engine's own card, thinking box and chooser serve its pages)`,
    };
  }
  return { facts: sim.facts, missing: null, why: null };
}
