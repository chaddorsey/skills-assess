// Plan 019, unit A1: the capability table for all four simulations, pinned twice.
//  1. TODAY: section 1.1 of plan 019 (read at 6f647c5), "on-capable" exactly where 1.1 says "yes", "part" where it says
//     "part", "no" elsewhere. Two departures from 1.1, both because the base (255c138) is later than 6f647c5:
//     row 12 (saved runs) is on-capable on flood (plan 018 RR1 is merged: flood declares runRecord and runPhase); and
//     row 15 (wildfire's triads and signs inside the engine's statement card) is "no" on flood, where 1.1 has "—"
//     (flood's triads are row 14, the flood statement card). Only statuses are pinned: until A7 some rows are still
//     decided by key, and their `missing` says where.
//  2. AFTER RETROFIT (`afterRetrofit`): the target after unit A7, every row decided by members, statuses equal to
//     today's (the retrofit changes no behaviour) and `missing` naming members. Unit A7 replaced table 1 by it: the
//     live table is now pinned whole (status and missing) against `afterRetrofit`; TODAY stays as the statuses the
//     retrofit had to keep, checked against `afterRetrofit` below.
import { describe, expect, it } from "vitest";
import { SIMS } from "../sims/index";
import { capabilitiesOf, FEATURES, type Capabilities, type CapabilityStatus, type Feature } from "./capabilities";

const KEYS = ["wildfire-model", "flooding-model", "connected-bio-spaces", "lab"] as const;
type Key = (typeof KEYS)[number];
const S: Record<string, CapabilityStatus> = { Y: "on-capable", P: "part", N: "no" };

// Feature -> statuses for wildfire, flood, Connected Bio, Lab (Y on-capable, P part, N no).
const TODAY: { readonly [F in Feature]: string } = {
  bridge: "YYYY",
  hazbot: "YYYY",
  actions: "YYYP",
  family: "YYYY",
  scripts: "YYYN",
  opening: "YYNN",
  "page-tour": "YNNN",
  "affordance-tour": "YYNN",
  "causal-engine": "YNNN",
  "thinking-frames": "YNNN",
  "engine-statement-card": "YNNN",
  "saved-runs": "YYNN",
  "page-change": "YNNN",
  "statement-card": "NYNN",
  "engine-triads-signs": "YNNN",
  resources: "NYNN",
  situations: "NYNN",
  "wordless-ladder": "NYNN",
  "facts-tiers": "NYNN",
  "words-box": "NYNN",
  glosses: "NYNN",
  claims: "YYNN",
  wording: "NYNN",
  "open-page": "NPNN",
  inspector: "YPPP",
  defaults: "YYNN",
  // Plan 016, unit L2 (6b.3 named edit, row 27 `companion`; was: no row): flood on-capable, the other three no.
  companion: "NYNN",
};

// The curriculum a simulation names does not reach any of its pages (the Lab model's two pages are not among flood's
// curriculum pages until plan 016 L5 adds them).
const CP = "curriculum for this simulation's pages";
const ON = { status: "on-capable", missing: [] } as const;
const no = (...missing: string[]) => ({ status: "no", missing }) as const;
const part = (...missing: string[]) => ({ status: "part", missing }) as const;

export const afterRetrofit: { readonly [K in Key]: Capabilities } = {
  "wildfire-model": {
    bridge: ON,
    hazbot: ON,
    actions: ON,
    family: ON,
    scripts: ON,
    opening: ON,
    "page-tour": ON,
    "affordance-tour": ON,
    "causal-engine": ON,
    "thinking-frames": ON,
    "engine-statement-card": ON,
    "saved-runs": ON,
    "page-change": ON,
    "statement-card": no("facts"),
    "engine-triads-signs": ON,
    resources: no("curriculum.resources", "facts"),
    situations: no("curriculum.situations", "facts"),
    "wordless-ladder": no("curriculum.ladder", "facts"),
    "facts-tiers": no("facts"),
    "words-box": no("facts"),
    glosses: no("curriculum.glosses", "facts"),
    claims: ON,
    wording: no("curriculum.wording"),
    "open-page": no("pages.behindSwitch"),
    inspector: ON,
    defaults: ON,
    // Plan 016, unit L2 (row 27; was: no row).
    companion: no("curriculum.companions"),
  },
  "flooding-model": {
    bridge: ON,
    hazbot: ON,
    actions: ON,
    family: ON,
    scripts: ON,
    opening: ON,
    "page-tour": no("scripts tour-<page>"),
    "affordance-tour": ON,
    "causal-engine": no("engine"),
    "thinking-frames": no("engine"),
    "engine-statement-card": no("engine"),
    "saved-runs": ON,
    "page-change": no("curriculum.pageOrder"),
    "statement-card": ON,
    "engine-triads-signs": no("engine"),
    resources: ON,
    situations: ON,
    "wordless-ladder": ON,
    "facts-tiers": ON,
    "words-box": ON,
    glosses: ON,
    claims: ON,
    wording: ON,
    "open-page": part("curriculum.openPages"),
    inspector: part("engine"),
    defaults: ON,
    // Plan 016, unit L2 (row 27; was: no row).
    companion: ON,
  },
  "connected-bio-spaces": {
    bridge: ON,
    hazbot: ON,
    actions: ON,
    family: ON,
    scripts: ON,
    opening: no("curriculum.opening"),
    "page-tour": no("scripts tour-<page>"),
    "affordance-tour": no("curriculum.claims"),
    "causal-engine": no("engine"),
    "thinking-frames": no("engine"),
    "engine-statement-card": no("engine"),
    "saved-runs": no("runRecord", "runPhase"),
    "page-change": no("curriculum.pageOrder"),
    "statement-card": no("curriculum.statements", "facts"),
    "engine-triads-signs": no("engine"),
    resources: no("curriculum.resources", "facts"),
    situations: no("curriculum.situations", "curriculum.claims", "facts"),
    "wordless-ladder": no("curriculum.ladder", "facts"),
    "facts-tiers": no("facts"),
    "words-box": no("facts"),
    glosses: no("curriculum.glosses", "facts"),
    claims: no("curriculum.claims"),
    wording: no("curriculum.wording"),
    "open-page": no("pages.behindSwitch"),
    inspector: part("engine"),
    defaults: no("defaults profile entry"),
    // Plan 016, unit L2 (row 27; was: no row).
    companion: no("curriculum.companions"),
  },
  lab: {
    bridge: ON,
    hazbot: ON,
    actions: part("vocabulary.anchors"),
    family: ON,
    scripts: no("scripts"),
    opening: no(CP),
    "page-tour": no("scripts tour-<page>"),
    "affordance-tour": no(CP),
    "causal-engine": no("engine"),
    "thinking-frames": no("engine"),
    "engine-statement-card": no("engine"),
    "saved-runs": no("runRecord", "runPhase"),
    "page-change": no("curriculum.pageOrder"),
    "statement-card": no(CP, "facts"),
    "engine-triads-signs": no("engine"),
    resources: no(CP, "facts"),
    situations: no(CP, "facts"),
    "wordless-ladder": no(CP, "facts"),
    "facts-tiers": no("facts"),
    "words-box": no("facts"),
    glosses: no(CP, "facts"),
    claims: no(CP),
    wording: no(CP),
    "open-page": no("pages.behindSwitch"),
    inspector: part("engine"),
    defaults: no("defaults profile entry"),
    // Plan 016, unit L2 (row 27; was: no row).
    companion: no("curriculum.companions"),
  },
};

// Plan 019, unit R2: the table after R2 is `afterRetrofit` with two wildfire rows on-capable, and no other change: the
// wildfire curriculum gains its wording member (K5, the W5-W and W6-W rows) and its resources member (K8), whose
// triggers read no facts (so `resources` no longer needs the facts member there). `afterRetrofit` and TODAY are kept
// as they were (the retrofit's own record).
export const afterR2: { readonly [K in Key]: Capabilities } = {
  ...afterRetrofit,
  "wildfire-model": { ...afterRetrofit["wildfire-model"], resources: ON, wording: ON },
};

// Plan 016, unit L1 (6b.3 named edit, done-when 2): the Lab row after L1 is `afterRetrofit.lab` with exactly these
// changes, and no other row changes. L1 gives the Lab its anchors (actions on), its run phase (saved runs now lacks
// only runRecord), and the flood curriculum's Lab face, which reaches the Lab's two pages (so CP is gone) with K1 and K5
// only (wording on; every other curriculum member is named as missing). Old values, from `afterRetrofit.lab`:
// actions part("vocabulary.anchors"); opening, affordance-tour, claims, wording no(CP); statement-card, resources,
// wordless-ladder, glosses no(CP, "facts"); situations no(CP, "facts"); saved-runs no("runRecord", "runPhase").
// `afterRetrofit` and `afterR2` are kept as they were (the retrofit's and R2's own record); wildfire, flood and
// Connected Bio pin against `afterR2` unedited.
export const afterL1: { readonly [K in Key]: Capabilities } = {
  ...afterR2,
  lab: {
    ...afterRetrofit.lab,
    actions: ON,
    opening: no("curriculum.opening"),
    "affordance-tour": no("curriculum.claims"),
    claims: no("curriculum.claims"),
    wording: ON,
    "statement-card": no("curriculum.statements", "facts"),
    resources: no("curriculum.resources", "facts"),
    glosses: no("curriculum.glosses", "facts"),
    "wordless-ladder": no("curriculum.ladder", "facts"),
    situations: no("curriculum.situations", "curriculum.claims", "facts"),
    "saved-runs": no("runRecord"),
  },
};

// Plan 016, unit L4 (6b.3 named edit, done-when: "capability rows facts-tiers and words-box become ON for lab"): the Lab
// row after L4 is `afterL1.lab` with exactly these two rows on-capable (L4 gives the Lab its facts member). Old values,
// from `afterL1.lab` (= `afterRetrofit.lab`): facts-tiers no("facts"); words-box no("facts"). `afterL1` is kept as it was.
export const afterL4: { readonly [K in Key]: Capabilities } = {
  ...afterL1,
  lab: {
    ...afterL1.lab,
    "facts-tiers": ON,
    "words-box": ON,
    // Named by the orchestrator after L4's bail-out (plan 016 6b.3, L4 amendment, 2026-12-07): the Lab no longer lacks
    // "facts", so it leaves these rows' missing lists; status stays no. Old values: statement-card
    // no("curriculum.statements","facts"); resources no("curriculum.resources","facts"); glosses
    // no("curriculum.glosses","facts"); wordless-ladder no("curriculum.ladder","facts"); situations
    // no("curriculum.situations","curriculum.claims","facts").
    "statement-card": no("curriculum.statements"),
    resources: no("curriculum.resources"),
    glosses: no("curriculum.glosses"),
    "wordless-ladder": no("curriculum.ladder"),
    situations: no("curriculum.situations", "curriculum.claims"),
  },
};

// Plan 016, unit L5 (6b.3 named edit, done-when: "capability rows statement-card, claims, affordance-tour ON for lab"):
// the Lab row after L5 is `afterL4.lab` with exactly these three rows on-capable (L5 gives the Lab face its statements,
// triads and claims members, K2 to K4, all PROPOSED and shown only with drafts=1). Old values, from `afterL4.lab`:
// affordance-tour no("curriculum.claims"); claims no("curriculum.claims"); statement-card no("curriculum.statements").
// `afterL4` is kept as it was.
export const afterL5: { readonly [K in Key]: Capabilities } = {
  ...afterL4,
  lab: {
    ...afterL4.lab,
    "affordance-tour": ON,
    claims: ON,
    "statement-card": ON,
    // Named by the orchestrator after L5's bail-out (plan 016 6b.3 L5 amendment, 2026-12-07): the Lab now has a claims
    // member, so "curriculum.claims" leaves the missing list; status stays no (was: no("curriculum.situations",
    // "curriculum.claims")).
    situations: no("curriculum.situations"),
  },
};

// Plan 016, unit L6 (6b.3 named edit, done-when: "capability saved-runs ON for lab"): L6a gives the Lab its `runRecord`
// member. Old value: saved-runs no("runRecord"). Merged after L5 (orchestrator, 2026-12-07): `afterL6` builds on
// `afterL5`.
export const afterL6: { readonly [K in Key]: Capabilities } = {
  ...afterL5,
  lab: {
    ...afterL5.lab,
    "saved-runs": ON,
  },
};

// Plan 016, unit L7 (6b.3 named edit, done-when: "capability rows page-tour, scripts ON for lab"): L7 gives the Lab its
// `scripts` member (S10: the page tours `tour-a2p5`, `tour-a3p2`). Old values, from `afterL6.lab`: scripts no("scripts");
// page-tour no("scripts tour-<page>"). `afterL6` is kept as it was.
export const afterL7: { readonly [K in Key]: Capabilities } = {
  ...afterL6,
  lab: {
    ...afterL6.lab,
    scripts: ON,
    "page-tour": ON,
  },
};

// Plan 016, unit L8 (6b.3 named edit, done-when: "capability rows situations, wordless-ladder ON for lab"): L8 gives the
// Lab face its `situations` (K10) and `ladder` (K9) members, PROPOSED. Old values, from `afterL7.lab`: situations
// no("curriculum.situations"); wordless-ladder no("curriculum.ladder"). `afterL7` is kept as it was.
export const afterL8: { readonly [K in Key]: Capabilities } = {
  ...afterL7,
  lab: {
    ...afterL7.lab,
    situations: ON,
    "wordless-ladder": ON,
  },
};

// Plan 019, unit F6 (orchestrator-named edit, 2026-12-07; see plan 019 6e): F6 gives flood's curriculum its page order
// (`FLOOD_PAGE_ORDER`, nine pages) and flood's adapter the nine `tour-<page>` scripts, both PROPOSED and behind
// `nextpage=1` / `tour=1`. Old values, from `afterL8["flooding-model"]`: page-tour no("scripts tour-<page>");
// page-change no("curriculum.pageOrder"). `afterL8` is kept as it was.
export const afterF6: { readonly [K in Key]: Capabilities } = {
  ...afterL8,
  "flooding-model": {
    ...afterL8["flooding-model"],
    "page-tour": ON,
    "page-change": ON,
  },
};

// Plan 019, unit F3 (orchestrator-named edit, 2026-12-07; plan 019 F3 "Amended"): the wildfire curriculum gains its
// `glosses` member (WILDFIRE_GLOSSES, PROPOSED; no moment-timed row, so facts are not needed). Old value, from
// `afterF6["wildfire-model"]`: glosses no("curriculum.glosses", "facts"). `afterF6` is kept as it was.
export const afterF3: { readonly [K in Key]: Capabilities } = {
  ...afterF6,
  "wildfire-model": {
    ...afterF6["wildfire-model"],
    glosses: ON,
  },
};

// Plan 019, unit F2b (named in F2's amendment, 2026-12-07): wildfire's adapter declares its facts member
// (sims/wildfire-model/facts, OD9 PROVISIONAL), so "facts" leaves the wildfire rows' missing lists. The rows stay "no":
// those features read the facts member only on a page whose curriculum names no engine (curricula/parts.ts
// `engineFreeFacts`), and wildfire's names "causal"; what they miss is now "statements no engine poses" (`ENGINE_POSES`),
// in the place "facts" had. Old values, from `afterF3["wildfire-model"]`: statement-card no("facts"); situations
// no("curriculum.situations", "facts"); wordless-ladder no("curriculum.ladder", "facts"); facts-tiers no("facts");
// words-box no("facts"). `afterF3` is kept as it was.
const EP = "statements no engine poses";
export const afterF2b: { readonly [K in Key]: Capabilities } = {
  ...afterF3,
  "wildfire-model": {
    ...afterF3["wildfire-model"],
    "statement-card": no(EP),
    situations: no("curriculum.situations", EP),
    "wordless-ladder": no("curriculum.ladder", EP),
    "facts-tiers": no(EP),
    "words-box": no(EP),
  },
};

// Plan 019, unit F4 (named in plan 019's "F2b built 2026-12-07" bullet and the F4 brief): the wildfire curriculum gains
// its `situations` member (K10, PROPOSED), and the situations table runs on a curriculum whose engine poses its
// statements (features/engine.ts mountSituations, behind situations=1 with engine=causal and claims=1), so wildfire's
// situations row is ON. Old value, from `afterF2b["wildfire-model"]`: situations no("curriculum.situations", EP)
// (i.e. no("curriculum.situations", "statements no engine poses")). `afterF2b` is kept as it was.
export const afterF4: { readonly [K in Key]: Capabilities } = {
  ...afterF2b,
  "wildfire-model": {
    ...afterF2b["wildfire-model"],
    situations: ON,
  },
};

// Plan 019, unit DF3 (named in the DF3 brief and in 019-F5's orchestrator review): two rows change, and no other.
//  - flood's `open-page` is ON: the row is read from the curriculum's `openPages` member (K13, built by F5) instead of
//    the constant it was; flood's curriculum declares it, and open-statements=1 joins flood's defaults (plan 019 6a).
//    Old value, from `afterF4["flooding-model"]`: open-page part("curriculum.openPages").
//  - the Lab's `defaults` is ON: DF3 gives the Lab a defaults profile entry (plan 016 OL10, after L9).
//    Old value, from `afterF4.lab`: defaults no("defaults profile entry").
// `afterF4` is kept as it was.
export const afterDF3: { readonly [K in Key]: Capabilities } = {
  ...afterF4,
  "flooding-model": {
    ...afterF4["flooding-model"],
    "open-page": ON,
  },
  lab: {
    ...afterF4.lab,
    defaults: ON,
  },
};

// Plan 031, unit G (G1; named edit): the Lab face gains a `glosses` member (three tour-only glosses, the owner's
// round-12 answer W3-gloss-lab: c1), so the Lab's glosses row, which was no("curriculum.glosses"), is on-capable. Its
// table reads no facts (no `seenFlooded` gloss). Everything else is DF3's.
export const afterG031: { readonly [K in Key]: Capabilities } = {
  ...afterDF3,
  lab: {
    ...afterDF3.lab,
    glosses: ON,
  },
};

// Plan 022, unit ER2 (named edit, P11: "capabilities.test.ts (a row for the key)"; was: no row). The Evolution
// Readiness row at ER2: the bridge, Hazbot, the family and the actions on its anchors (contracts ER_ANCHORS) are
// on-capable; it has no scripts, no engine, no curriculum (the parallel session's, plan 022 section 6), no facts, no run
// phase or run record, no page switch and no defaults profile entry. The four keys above (KEYS, TODAY, the after-*
// tables) are the retrofit's own record and are kept as they were; this row is pinned beside them. ER3 and ER4 change it
// by named edits.
export const afterER2EvolutionReadiness: Capabilities = {
  bridge: ON,
  hazbot: ON,
  actions: ON,
  family: ON,
  scripts: no("scripts"),
  opening: no("curriculum.opening"),
  "page-tour": no("scripts tour-<page>"),
  "affordance-tour": no("curriculum.claims"),
  "causal-engine": no("engine"),
  "thinking-frames": no("engine"),
  "engine-statement-card": no("engine"),
  // Plan 022, unit ER3 (named edit, "capabilities.test.ts (the key's row)"; was: no("runRecord", "runPhase")): ER3
  // declares runPhase (K11); runRecord stays absent (saved runs are not in plan 022).
  "saved-runs": no("runRecord"),
  "page-change": no("curriculum.pageOrder"),
  "statement-card": no("curriculum.statements", "facts"),
  "engine-triads-signs": no("engine"),
  resources: no("curriculum.resources", "facts"),
  situations: no("curriculum.situations", "curriculum.claims", "facts"),
  "wordless-ladder": no("curriculum.ladder", "facts"),
  "facts-tiers": no("facts"),
  "words-box": no("facts"),
  glosses: no("curriculum.glosses", "facts"),
  claims: no("curriculum.claims"),
  wording: no("curriculum.wording"),
  "open-page": no("pages.behindSwitch"),
  inspector: part("engine"),
  defaults: no("defaults profile entry"),
  companion: no("curriculum.companions"),
};

// Plan 023, unit EC9 (named row, plan 023 section 8 EC9; was `afterER2EvolutionReadiness` in the test below): the row
// after section 6.3's edits attach the curriculum (`curriculum`, `facts`, `starterVocabulary`, `scripts`). Measured on
// the merged tree (no `triads` member yet: EC6 runs in parallel). Every `no` names a member plan 023 section 4 leaves
// out (opening, resources, ladder, companions, `openPages` -> pages.behindSwitch), one plan 022 never builds (engine,
// runRecord), or the defaults profile, which this plan does not edit.
export const afterEC9EvolutionReadiness: Capabilities = {
  ...afterER2EvolutionReadiness,
  scripts: ON,
  "page-tour": ON,
  "affordance-tour": ON,
  "page-change": ON,
  "statement-card": ON,
  resources: no("curriculum.resources"),
  situations: ON,
  "wordless-ladder": no("curriculum.ladder"),
  "facts-tiers": ON,
  "words-box": ON,
  glosses: ON,
  claims: ON,
  wording: ON,
};

// Plan 025, unit RP6 (named edit, plan 025 section 6: "capabilities.test.ts and the pins plan 023 BG12 lists: the
// Evolution Readiness row: `saved-runs` becomes available"; was `afterEC9EvolutionReadiness` in the two tests below):
// RP6 declares `runCapture` and `runRecord` (apps/activity/src/sims/evolution-readiness/run-record.ts), so the row is
// `afterEC9EvolutionReadiness` except saved-runs, which was no("runRecord") and is ON.
export const afterRP6EvolutionReadiness: Capabilities = {
  ...afterEC9EvolutionReadiness,
  "saved-runs": ON,
};

// Plan 028, unit OP (named edit, plan 028 section 5 row OP: "`opening:` on the evo curriculum ... capabilities.test.ts";
// was `afterRP6EvolutionReadiness` in the two tests below): the evo curriculum has `opening` (contracts EVO_OPENING),
// so the row is `afterRP6EvolutionReadiness` except opening, which was no("curriculum.opening") and is ON.
export const afterOPEvolutionReadiness: Capabilities = {
  ...afterRP6EvolutionReadiness,
  opening: ON,
};

// Plan 028, unit RC (named chain link; docs/completion/028-RC.md): the curriculum gains its resources member (K8,
// curricula/evolution-readiness/resources.ts, PROPOSED: in `drafts`, every row a draft), whose triggers read no facts
// (run ends and Wonders only), so `resources`, which was no("curriculum.resources"), is ON. Everything else is OP's.
// Plan 028, unit INT2 (merge order OP then RC; RC's branch spread `afterRP6EvolutionReadiness`, which had no OP link).
export const afterRCEvolutionReadiness: Capabilities = {
  ...afterOPEvolutionReadiness,
  resources: ON,
};

// Plan 028, unit AP2 (named chain link; docs/completion/028-AP2.md): Evolution Readiness has a defaults profile entry
// (defaults.ts DEFAULTS_PROFILE, the owner's D-defaults = yes), so `defaults`, which was no("defaults profile entry"),
// is ON. Everything else is RC's.
export const afterAP2EvolutionReadiness: Capabilities = {
  ...afterRCEvolutionReadiness,
  defaults: ON,
};

const pinsToday = (i: number): void => {
  const key = KEYS[i]!;
  // Plan 019, unit A7: the live table is `afterRetrofit` (status and missing). Unit R2: `afterR2`.
  // Plan 016, unit L1 (named edit; was `afterR2[key]`): `afterL1`, which is `afterR2` except the Lab row.
  // Plan 016, unit L4 (named edit; was `afterL1[key]`): `afterL4`, which is `afterL1` except two rows of the Lab's.
  // Plan 016, unit L5 (named edit; was `afterL4[key]`): `afterL5`. Unit L6 (named edit; was `afterL5[key]` after the
  // merge): `afterL6`, which is `afterL5` except the Lab's saved-runs row. Unit L7 (named edit; was `afterL6[key]`):
  // `afterL7`, which is `afterL6` except the Lab's scripts and page-tour rows. Unit L8 (named edit; was `afterL7[key]`):
  // `afterL8`, which is `afterL7` except the Lab's situations and wordless-ladder rows. Plan 019 unit F6 (named edit;
  // was `afterL8[key]`): `afterF6`, which is `afterL8` except flood's page-tour and page-change rows.
  // Plan 019 unit F3 (named edit; was `afterF6[key]`): `afterF3`, which is `afterF6` except wildfire's glosses row.
  // Plan 019, unit F2b (named in F2's amendment; was `afterF3[key]`): `afterF2b`, which is `afterF3` except wildfire's
  // five rows that read the facts member on a page no engine poses.
  // Plan 019, unit F4 (named; was `afterF2b[key]`): `afterF4`, which is `afterF2b` except wildfire's situations row.
  // Plan 019, unit DF3 (named; was `afterF4[key]`): `afterDF3`, which is `afterF4` except flood's open-page row and the
  // Lab's defaults row.
  // Plan 031, unit G (named; was `afterDF3[key]`): `afterG031`, which is `afterDF3` except the Lab's glosses row.
  expect([key, capabilitiesOf(SIMS[key]!)]).toEqual([key, afterG031[key]]);
};

describe("capabilitiesOf: the capability table (plan 019 section 1.1)", () => {
  // Plan 016, unit L2 (6b.3 named edit; was "lists the 26 features of section 1.1, in its order" and toHaveLength(26)):
  // row 27, `companion`, follows section 1.1's 26.
  it("lists the 27 features (section 1.1's 26, then plan 016's companion), in its order", () => {
    expect(FEATURES).toHaveLength(27);
    expect(Object.keys(TODAY)).toEqual([...FEATURES]);
    for (const k of KEYS) expect(Object.keys(afterRetrofit[k])).toEqual([...FEATURES]);
  });

  // Plan 022, unit ER2 (named edit, P11; was: it("covers exactly the registry's four simulations") with
  // `toEqual([...KEYS].sort())`): the registry's five, the four of KEYS and evolution-readiness.
  it("covers exactly the registry's five simulations (the four of KEYS, and evolution-readiness)", () => {
    expect(Object.keys(SIMS).sort()).toEqual([...KEYS, "evolution-readiness"].sort());
  });

  it("pins today's statuses for wildfire-model", () => pinsToday(0));
  it("pins today's statuses for flooding-model", () => pinsToday(1));
  it("pins today's statuses for connected-bio-spaces", () => pinsToday(2));
  it("pins today's statuses for lab", () => pinsToday(3));
  // Plan 022, unit ER2 (named edit, P11; was: no test): the Evolution Readiness row, status and missing.
  // Plan 023, unit EC9 (named row; was `afterER2EvolutionReadiness` in both lines): `afterEC9EvolutionReadiness`.
  // Plan 025, unit RP6 (named edit; was `afterEC9EvolutionReadiness` in both lines): `afterRP6EvolutionReadiness`.
  // Plan 028, unit OP (named edit; was `afterRP6EvolutionReadiness` in both lines): `afterOPEvolutionReadiness`.
  // Plan 028, unit RC (named edit; was `afterOPEvolutionReadiness` in both lines after INT2's merge): `afterRCEvolutionReadiness`.
  // Plan 028, unit AP2 (named edit; was `afterRCEvolutionReadiness` in both lines): `afterAP2EvolutionReadiness`.
  it("pins today's statuses for evolution-readiness", () => {
    expect(["evolution-readiness", capabilitiesOf(SIMS["evolution-readiness"]!)]).toEqual(["evolution-readiness", afterAP2EvolutionReadiness]);
    expect(Object.keys(afterAP2EvolutionReadiness)).toEqual([...FEATURES]);
  });
  // Plan 023, unit EC9: the row pinned feature by feature (the "Done when" line: each feature on, or off with its
  // missing list). Plan 025, unit RP6 (named edit; was `afterEC9EvolutionReadiness[f]` and the title "evolution-readiness
  // after EC9, row by row"): `afterRP6EvolutionReadiness[f]`; and saved-runs is available (RP6's "Done when").
  // Plan 028, unit OP (named edit; was `afterRP6EvolutionReadiness[f]` and the title "evolution-readiness after RP6, row
  // by row"): `afterOPEvolutionReadiness[f]`; and the opening is available (OP's wiring).
  // Plan 028, unit RC (named edit; was `afterOPEvolutionReadiness[f]` after INT2's merge): `afterRCEvolutionReadiness[f]`;
  // and resources is available (the resources member, PROPOSED).
  // Plan 028, unit AP2 (named edit; was `afterRCEvolutionReadiness[f]` and the title "... after OP and RC, ..."):
  // `afterAP2EvolutionReadiness[f]`; and the defaults profile entry is there.
  it("evolution-readiness after OP, RC and AP2, row by row", () => {
    const now = capabilitiesOf(SIMS["evolution-readiness"]!);
    for (const f of FEATURES) expect([f, now[f]]).toEqual([f, afterAP2EvolutionReadiness[f]]);
    expect(now.defaults).toEqual(ON);
    expect(now["saved-runs"]).toEqual(ON);
    expect(now.opening).toEqual(ON);
    expect(now.resources).toEqual(ON);
  });

  it("the table after the retrofit has today's statuses (the retrofit changes no behaviour)", () => {
    for (const [i, key] of KEYS.entries()) {
      for (const f of FEATURES) expect([key, f, afterRetrofit[key][f].status]).toEqual([key, f, S[TODAY[f][i]!]]);
    }
  });

  it("a row that is not on-capable says what is missing, and an on-capable row says nothing", () => {
    for (const key of KEYS) {
      const table = capabilitiesOf(SIMS[key]!);
      for (const f of FEATURES) {
        const c = table[f];
        expect([key, f, c.status === "on-capable" ? c.missing.length === 0 : c.missing.length > 0]).toEqual([key, f, true]);
      }
    }
  });
});

// Plan 019, unit F7 (Connected Bio only; OD12, "Connected Bio gets only what needs no content (family, Hazbot, record)
// until the owner approves its statements"). F7 supplies one member, the curriculum's K1 page table (ids only), which no
// row reads as missing, so Connected Bio's row is unchanged: it pins against `afterF3` above, and no `afterF7` table is
// added. This test states the row as docs/completion/019-F7.md "Connected Bio against the checklists" does: on-capable
// exactly where no content is needed (bridge, Hazbot, actions on its five anchors, family, its one script), the
// inspector in part (the Record tab and the generic Runs tab; no engine), and every other row naming a member that is
// either owner content (curriculum.*) or absent by plan 004 K6/K7 (facts, runRecord, runPhase, engine, page tours,
// pages.behindSwitch) or by the defaults profile (OD13 names wildfire and flood only).
describe("plan 019 F7: Connected Bio against the checklists", () => {
  it("runs exactly the features that need no content, and its row is afterF3's", () => {
    const row = capabilitiesOf(SIMS["connected-bio-spaces"]!);
    expect(row).toEqual(afterF3["connected-bio-spaces"]);
    expect(FEATURES.filter((f) => row[f].status === "on-capable")).toEqual(["bridge", "hazbot", "actions", "family", "scripts"]);
    expect(FEATURES.filter((f) => row[f].status === "part")).toEqual(["inspector"]);
  });
});

// Plan 028, unit GR (the owner's D-graph = yes, 2026-12-10; reverses plan 022 K11 "Graph control, highlight: absent").
// The Evolution Readiness adapter gains `graphControl`. No row of `capabilitiesOf` reads that member (the graph actions
// are gated in the actions layer, features/actions.ts CAPABILITY_NEEDS / capabilityRefusals, not by a feature row), so
// the evolution-readiness row above is unchanged; this link pins that by taking the member away. The flip itself (the
// five graph actions: all refused naming graphControl before GR; none refused with no page given after it; the
// per-page refusals) is pinned where the actions are, in sims/evolution-readiness/graph-control.test.ts (jsdom: the
// actions layer imports sim-host, which this node-run file cannot). A separate block, so that other units' links in
// the chain above merge beside it.
describe("plan 028 GR: evolution-readiness's graph control", () => {
  it("changes no capability row (the row with and without graphControl is the same)", () => {
    const er = SIMS["evolution-readiness"]!;
    expect(er.graphControl).toBeDefined();
    const { graphControl: _g, ...without } = er;
    expect(capabilitiesOf(er)).toEqual(capabilitiesOf(without as typeof er));
  });
});
