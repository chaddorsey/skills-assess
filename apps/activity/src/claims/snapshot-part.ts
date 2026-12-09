// Plan 012, unit G11: the claims part of what a script or a model is shown.
// `buildClaimsPart(entries, page, input)` runs the four folds of plan 012 over
// the record (G6 deriveClaimStates, G7 deriveExperiences, G8
// deriveClaimsWithinReach on the snapshot's page, G10 deriveTransitionMenu for
// each claim within reach that the caller names in `menusFor`) and keeps only
// ids, seqs, closed words and setting values (contracts
// claims/claim-snapshot.ts says what is dropped and why).
//
// Plan 012, unit G12 (the owner's decision of 2026-12-03 on G11's size
// question, "carry menus only for the claims the caller names"): menus are
// carried only for the claims named in `menusFor`; with none named none is
// carried (G11 carried one for every claim within reach: 17 to 54 KB of a 45
// to 68 KB part, docs/completion/012-G11.md "Size"). `reach` still lists every
// claim within reach, so a caller can ask for the menus it wants.
// `claimsPartSchema(input)` is its JSON Schema fragment, exact all the way
// down (no unknown key anywhere, ids as enums from the map, the paths and the
// moves table), merged into wildfire's and flood's snapshot schemas.
//
// Plan 012, unit G14: the part also carries `affordances`, the record's fact
// for each affordance (claims/affordances.ts: used or consulted, with the page
// and seq of each entry that shows it, or not observable), and hands the same
// facts to the menu, which offers an affordance's tour only when the record
// does not show it used.
//
// Read by exactly two builders, each only when the caller supplies a claim
// table: engine/external/snapshot.ts (wildfire) and
// sims/flooding-model/facts/snapshot.ts (flood). With no table neither calls
// this module, and neither snapshot's bytes change (snapshot-unchanged.test.ts).
//
// Plan 018, unit F2: this module also re-exports `deriveSeenEnough`
// (./seen-enough-moments.ts), the flood snapshot's `seenEnough` part, which
// sims/flooding-model/facts/snapshot.ts adds only with `tiers` set.
//
// Plan 018, unit F4: this module also builds the flood snapshot's `claimTiers`
// part, `buildClaimTiersPart(entries, page)` (per claim: its kind from the
// contracts claim-kinds table, its stance history ./stances.ts, its tiers
// ./tiers.ts and its path position on the page ./path-position.ts), and its
// schema fragment `claimTiersPartSchema()`; sims/flooding-model/facts/snapshot.ts
// adds the part only with the option `claimTiers` set, and only
// snapshot.claim-tiers.schema.json describes it (unit F2's seen-enough.test.ts
// pins that `tiers` adds `seenEnough` alone, docs/completion/018-F4.md).
// `buildClaimsPart` and `claimsPartSchema` are unchanged, so wildfire's schema,
// the flood facts schema and the flood tiers schema keep their bytes.
//
// Stated interest is an input (`interest`), echoed as supplied; nothing here
// derives it. Pure: no clock, no page, no network.
import {
  ABOUT_LABEL_IDS,
  CLAIM_KIND_IDS,
  FLOOD_ATTENTION_SIGNALS,
  FLOOD_CLAIM_MAP,
  FLOOD_PATH_POSITIONS,
  FLOOD_SEEN_ENOUGH_CONDITIONS,
  FLOOD_SEEN_ENOUGH_HOW,
  FLOOD_STANCE_FORMS,
  FLOOD_STATED_NOTHING_BEHIND,
  NO_EVIDENCE_REASONS,
  STATEMENT_CLAIM_KINDS,
  FRAME_DIRECTIONS,
  FRAME_OUTCOMES,
  FRAME_VARIABLES,
  ASSISTANCE_STATES,
  LADDER_RUNGS,
  MOVES,
  MOVES_NOT_BUILT,
  SNAPSHOT_TEXT_MAX,
  STATEMENT_RESPONSES,
  THINKING_BOXES,
  type ClaimHeading,
  type ClaimMap,
  type ClaimPaths,
  type ClaimSnapshotHeading,
  type ClaimsSnapshot,
  type EvidenceEntry,
  type ExperienceFact,
  type FloodClaimTiers,
  type ExperienceSnapshot,
  type MenuInterest,
  type MoveChannel,
  type MoveEntry,
  type PageSwitch,
  type TransitionMenu,
} from "@hazbot/contracts";
import { affordancesOf, deriveAffordanceUse } from "./affordances";
import { deriveExperiences } from "./experiences";
import { deriveTransitionMenu } from "./menu";
import { MOMENT_PAGE_REVEALS } from "./pick";
import { deriveClaimsWithinReach } from "./reach";
import { deriveClaimStates } from "./state";
import { statementsOf } from "./curriculum";
import { deriveLiveReads } from "../sims/flooding-model/facts/seen-enough";
import { deriveClaimPositions } from "./path-position";
import { deriveStances } from "./stances";
import { deriveClaimTiers } from "./tiers";
// Plan 018, unit F2: the flood snapshot's `seenEnough` part (./seen-enough-moments.ts),
// re-exported here because the flood snapshot builder reaches src/claims only
// through this module (./unchanged.test.ts).
export { deriveSeenEnough } from "./seen-enough-moments";
// Plan 018, unit I4: bringing a claim back (./stances.ts), re-exported for the
// flood card (features/flood-statement.ts), which reaches src/claims only
// through the flood snapshot builder (./unchanged.test.ts).
export { deriveRevisits, revisitBasis, type RevisitBasis, type RevisitLink } from "./stances";
// Plan 019, unit F2: the same rule over a simulation's own seen-enough moments (wildfire's engine card, behind
// revisit=1), passed through the same way.
export { deriveRevisitsFrom, revisitBasisFrom, type RevisitMoment } from "./stances";
// Plan 018, unit S2: the pick checks (./pick.ts), re-exported for the flood
// external's rule path (engine/external/flood.ts), which reaches src/claims
// only through the flood snapshot builder (./unchanged.test.ts).
export { checkMomentPick, checkPick, pointingTarget, type Carried, type PickCheck } from "./pick";

// The claim table a caller supplies, and the optional inputs of the menu.
export interface ClaimsInput {
  readonly map: ClaimMap;
  readonly paths: ClaimPaths;
  // What the student has shown interest in, as the caller knows it. Never derived.
  readonly interest?: MenuInterest;
  // Page switches known on or off (G10 MenuOptions.switches).
  readonly switches?: Partial<Readonly<Record<PageSwitch, boolean>>>;
  // The moves table (default: G9's MOVES); for tests.
  readonly moves?: readonly MoveEntry[];
  // Plan 012, G12: the claims whose menus are carried (claim ids of the map).
  // Absent or empty: no menu is carried.
  readonly menusFor?: readonly string[];
  // Plan 014, D-D: the flood chooser is on; the menus offer flood moves'
  // `proposal` channel (G10 MenuOptions.floodProposals). Absent: as before.
  readonly floodProposals?: boolean;
  // Plan 018, S1 (D10): the flood situations table is on; the menus carry its
  // moves and its `rule` channel (G10 MenuOptions.floodRules). Absent: as
  // before. A part built with it may name moves the schemas do not list
  // (FLOOD_RULE_MOVES are not in MOVES): the unit that first carries such a
  // part on a page (S2) names the schema it changes.
  readonly floodRules?: boolean;
}

const heading = <P>(h: ClaimHeading<P>): ClaimSnapshotHeading<P> =>
  h.derivable ? { derivable: true, limited: h.limits.length > 0, pieces: h.pieces } : { derivable: false };

const experience = (of: "experience" | "skill") => (x: ExperienceFact): ExperienceSnapshot =>
  x.observable
    ? {
        id: x.id,
        of,
        detectable: x.detectable,
        observable: true,
        limited: x.limits.length > 0,
        pieces: x.pieces.map((p) => ({ page: p.page, seqs: p.seqs, run: p.run, assistance: p.assistance, supportSeq: p.supportSeq })),
      }
    : { id: x.id, of, detectable: x.detectable, observable: false };

export function buildClaimsPart(entries: readonly EvidenceEntry[], page: string | null, input: ClaimsInput): ClaimsSnapshot {
  const { map, paths } = input;
  // Interest is ids only: a setting or tool id and approved statement ids.
  // Anything else (a student's words among them) is refused, never carried.
  if (input.interest) {
    const ids = idsOf(input);
    const bad = [
      ...(input.interest.settings ?? []).filter((x) => !ids.interestSettings.includes(x)),
      ...(input.interest.statements ?? []).filter((x) => !ids.statements.includes(x)),
    ];
    if (bad.length > 0) throw new Error(`buildClaimsPart: interest names no setting or statement of the ${map.sim} map: ${bad.map((b) => JSON.stringify(b.slice(0, 40))).join(", ")}`);
  }
  // Menus are named by claim id only; anything else is refused, never carried.
  const menusFor = [...(input.menusFor ?? [])];
  const notClaims = menusFor.filter((x) => !map.claims.some((c) => c.id === x));
  if (notClaims.length > 0) throw new Error(`buildClaimsPart: menusFor names no claim of the ${map.sim} map: ${notClaims.map((b) => JSON.stringify(String(b).slice(0, 40))).join(", ")}`);
  const states = deriveClaimStates(entries, map)!;
  const experiences = deriveExperiences(entries, map)!;
  const reach = deriveClaimsWithinReach(map, paths, states, experiences, page);
  // G14: the affordance facts, carried and handed to the menu (which offers a tour only for one not shown used).
  const affordanceUse = deriveAffordanceUse(entries, map.sim);
  const options = {
    affordanceUse,
    // Plan 012 R1: G7's facts, so the menu sets the triads' experience names against them (the approved mapping).
    experiences,
    ...(input.interest ? { interest: input.interest } : {}),
    ...(input.switches ? { switches: input.switches } : {}),
    ...(input.moves ? { moves: input.moves } : {}),
    ...(input.floodProposals === true ? { floodProposals: true } : {}),
    ...(input.floodRules === true ? { floodRules: true } : {}),
  };
  const part: ClaimsSnapshot = {
    sim: map.sim,
    page,
    interest: input.interest ? { settings: [...(input.interest.settings ?? [])], statements: [...(input.interest.statements ?? [])] } : null,
    states: states.claims.map((c) => ({
      id: c.id,
      predicted: heading(c.predicted),
      produced: heading(c.produced),
      consulted: heading(c.consulted),
      stated: heading(c.stated),
    })),
    experiences: [...experiences.experiences.map(experience("experience")), ...experiences.skills.map(experience("skill"))],
    affordances: affordanceUse.affordances,
    reach: {
      order: reach.order,
      withinReach: reach.withinReach,
      claims: reach.claims.map((c) => ({ id: c.id, inReach: c.inReach, evidence: c.evidence, reveals: c.page.reveals, outOfReachBecause: c.outOfReachBecause })),
    },
    menusFor,
    menus: reach.withinReach.filter((id) => menusFor.includes(id)).map((id) => deriveTransitionMenu(map, paths, reach, id, options)),
  };
  // Plain JSON (drops undefined, copies everything).
  return JSON.parse(JSON.stringify(part)) as ClaimsSnapshot;
}

// Plan 018, unit S1 (TD6): the menus of claims at a seen-enough moment, for
// claims/pick.ts checkMomentPick. For each named claim (deduplicated, in the
// order given) whose page fact is one a moment may use (MOMENT_PAGE_REVEALS:
// in-full, in-part-only, separate-page-piece), its menu derived as the part's
// menus are, with the menu option `atMoment` (only the within-reach assertion
// skipped). A claim the page cannot reveal gets no menu. Not carried in any
// snapshot; nothing here changes `buildClaimsPart`.
export function buildMomentMenus(entries: readonly EvidenceEntry[], page: string | null, claims: readonly string[], input: ClaimsInput): TransitionMenu[] {
  const { map, paths } = input;
  const states = deriveClaimStates(entries, map)!;
  const experiences = deriveExperiences(entries, map)!;
  const reach = deriveClaimsWithinReach(map, paths, states, experiences, page);
  const affordanceUse = deriveAffordanceUse(entries, map.sim);
  const options = {
    affordanceUse,
    experiences,
    atMoment: true,
    ...(input.interest ? { interest: input.interest } : {}),
    ...(input.switches ? { switches: input.switches } : {}),
    ...(input.moves ? { moves: input.moves } : {}),
    ...(input.floodProposals === true ? { floodProposals: true } : {}),
    ...(input.floodRules === true ? { floodRules: true } : {}),
  };
  const out: TransitionMenu[] = [];
  for (const id of [...new Set(claims)]) {
    const facts = reach.claims.find((c) => c.id === id);
    if (!facts || !MOMENT_PAGE_REVEALS.includes(facts.page.reveals)) continue;
    out.push(deriveTransitionMenu(map, paths, reach, id, options));
  }
  return JSON.parse(JSON.stringify(out)) as TransitionMenu[];
}

// ---- The schema ------------------------------------------------------------------------

type Json = Record<string, unknown>;

const obj = (required: Record<string, Json>): Json => ({ type: "object", required: Object.keys(required), additionalProperties: false, properties: required });
const arr = (items: Json): Json => ({ type: "array", items });
const oneOf = (values: readonly unknown[]): Json => ({ enum: [...values] });
const nullable = (s: Json): Json => ({ anyOf: [{ type: "null" }, s] });
const ref = (name: string): Json => ({ $ref: `#/$defs/${name}` });
const sorted = (xs: Iterable<string>): string[] => [...new Set(xs)].sort();

const str: Json = { type: "string", maxLength: SNAPSHOT_TEXT_MAX };
const strOrNull: Json = { type: ["string", "null"], maxLength: SNAPSHOT_TEXT_MAX };
const bool: Json = { type: "boolean" };
const seq: Json = { type: "integer", minimum: 1 };
const seqOrNull: Json = { type: ["integer", "null"], minimum: 1 };
const run: Json = { type: "integer", minimum: 1 };
const runOrNull: Json = { type: ["integer", "null"], minimum: 1 };
const zone: Json = { type: "integer", minimum: 0 };

// Every closed word of the part's types (contracts claim-reach.ts and
// claim-snapshot.ts). Pinned against the moves table by snapshot-part.test.ts.
export const MOVE_CHANNELS: readonly MoveChannel[] = ["rule", "proposal", "script", "page-entry", "debug-handle", "student"];
export const PAGE_SWITCHES: readonly PageSwitch[] = ["engine=causal", "family", "tour=1", "statements=1", "opening", "script", "model=recorded", "nextbutton"];
const HEADINGS = ["predicted", "produced", "consulted", "stated"] as const;
const PRESENCE = ["pieces", "empty", "not-derivable"] as const;
const REVEALS = ["in-full", "separate-page-piece", "in-part-only", "instruction-cannot-reveal", "not-offered", "cannot-show", "no-page"] as const;
const DETECTABLE = ["today", "after", "never"] as const;

// The ids of one simulation's claim table, each list sorted, so the schema is
// the same bytes on every run.
function idsOf(input: Pick<ClaimsInput, "map" | "paths" | "moves">) {
  const { map, paths } = input;
  const moves = input.moves ?? MOVES;
  const claims = map.claims.map((c) => c.id);
  // Plan 019, unit A3: the map's curriculum's statement ids (statements member).
  const statements = sorted([...statementsOf(map.sim).ids, ...claims]);
  const experiences = [...map.experiences, ...map.skills].map((x) => x.id);
  const settingsAndTools = new Set<string>();
  const values = new Set<string | number>();
  const displays = new Set<string>();
  const outcomes = new Set<string>();
  for (const c of map.claims) {
    if (c.reveal.kind !== "conditions") continue;
    for (const v of c.reveal.vary) {
      settingsAndTools.add(v.id);
      for (const g of v.compare) for (const x of g) values.add(x);
    }
    for (const h of c.reveal.hold) {
      settingsAndTools.add(h.id);
      if ("values" in h) for (const x of h.values) values.add(x);
    }
    for (const r of c.reveal.read) {
      displays.add(r.display);
      if (r.outcome !== null) outcomes.add(r.outcome);
    }
  }
  const triadRefs = paths.triads.flatMap((t) => t.positions.map((p) => p.ref));
  return {
    claims,
    statements,
    statementsAndProposals: sorted([...statements, ...triadRefs]),
    experiences,
    affordances: affordancesOf(map.sim).map((a) => a.id),
    edges: paths.edges.map((e) => e.id),
    edgeEnds: sorted([...claims, ...experiences]),
    groups: paths.anyOf.map((g) => g.id),
    triads: paths.triads.map((t) => t.id),
    triadKinds: sorted(paths.triads.map((t) => t.kind)),
    triadExperienceNames: sorted(paths.triads.flatMap((t) => [...t.fits.holdsExperiences, ...t.fits.notYetExperiences])),
    interestSettings: sorted([...paths.triads.flatMap((t) => t.fits.interestSettings), ...settingsAndTools]),
    units: sorted([...MOVES_NOT_BUILT.map((n) => n.unit), ...paths.triads.flatMap((t) => t.needs)]),
    notBuilt: MOVES_NOT_BUILT.map((n) => n.id),
    moves: moves.map((m) => m.id),
    items: sorted([...moves.flatMap((m) => m.reaches), ...settingsAndTools, ...displays, ...claims]),
    settingsAndTools: sorted(settingsAndTools),
    displays: sorted(displays),
    values: [...values].sort((a, b) => (typeof a === typeof b ? (a < b ? -1 : a > b ? 1 : 0) : typeof a === "number" ? -1 : 1)),
  };
}

// The `$defs` of the part (names prefixed `claims-`, so they sit beside each
// snapshot's own definitions), and the schema of the `claims` key itself.
export function claimsPartSchema(input: Pick<ClaimsInput, "map" | "paths" | "moves">): { readonly schema: Json; readonly defs: Record<string, Json> } {
  const ids = idsOf(input);
  // Each list of ids is one definition, referred to wherever it is used.
  const lists: Record<string, readonly unknown[]> = {
    "claims-id": ids.claims,
    "claims-statement-id": ids.statements,
    "claims-value": ids.values,
    "claims-setting-or-tool": ids.settingsAndTools,
    "claims-edge-id": ids.edges,
    "claims-move-id": ids.moves,
    "claims-item-id": ids.items,
    "claims-triad-id": ids.triads,
    "claims-unit": ids.units,
    "claims-interest-setting": ids.interestSettings,
    "claims-experience-id": ids.experiences,
    "claims-affordance-id": ids.affordances,
    "claims-assistance": ASSISTANCE_STATES,
    "claims-channel": MOVE_CHANNELS,
    "claims-switch": PAGE_SWITCHES,
    "claims-heading": HEADINGS,
    "claims-presence": PRESENCE,
    "claims-reveals": REVEALS,
  };
  const assistance = ref("claims-assistance");
  const assistanceOrNull = nullable(ref("claims-assistance"));
  const claim = ref("claims-id");
  const claimOrNull = nullable(ref("claims-id"));
  const statement = ref("claims-statement-id");
  const value = ref("claims-value");
  const rungs = LADDER_RUNGS.map((r) => r.rung);
  const frame = obj({ variable: oneOf(FRAME_VARIABLES), outcome: oneOf(FRAME_OUTCOMES), direction: oneOf(FRAME_DIRECTIONS) });
  const heading = (piece: string): Json => ({
    anyOf: [obj({ derivable: { const: false } }), obj({ derivable: { const: true }, limited: bool, pieces: arr(ref(piece)) })],
  });
  const difference = obj({ id: ref("claims-setting-or-tool"), from: value, to: value });
  const status2 = oneOf(["observed", "not-observed"]);

  const defs: Record<string, Json> = {
    ...Object.fromEntries(Object.entries(lists).map(([name, values]) => [name, oneOf(values)])),
    "claims-run-ref": obj({ page: str, run, startedSeq: seq, endedSeq: seq, assistance, supportSeq: seqOrNull }),
    "claims-run-piece": {
      anyOf: [
        obj({ kind: { const: "zones" }, via: claimOrNull, run: ref("claims-run-ref"), zones: { ...arr(zone), maxItems: 2 }, differsOn: arr(difference) }),
        obj({ kind: { const: "runs" }, via: claimOrNull, runs: { ...arr(ref("claims-run-ref")), maxItems: 2 }, zones: arr(zone), differsOn: arr(difference) }),
        obj({ kind: { const: "within-run" }, via: claimOrNull, run: ref("claims-run-ref"), tools: arr(ref("claims-setting-or-tool")) }),
        obj({ kind: { const: "separate-page-run" }, via: claimOrNull, run: ref("claims-run-ref"), arm: value, values: arr(obj({ id: ref("claims-setting-or-tool"), value })) }),
      ],
    },
    "claims-prediction-piece": {
      anyOf: [
        obj({ source: { const: "thinking-frame" }, page: str, seq, box: oneOf(THINKING_BOXES), frame, assistance, supportSeq: seqOrNull }),
        obj({ source: { const: "wonder" }, page: str, seq, posedSeq: seq, frame: nullable(frame), assistance, supportSeq: seqOrNull }),
      ],
    },
    "claims-consulted-piece": obj({ page: str, display: oneOf(ids.displays), which: strOrNull, seq, followsRun: runOrNull, assistance, supportSeq: seqOrNull }),
    "claims-statement-piece": obj({ page: str, seq, posedSeq: seq, response: oneOf(STATEMENT_RESPONSES), citedRuns: arr(run), assistance, supportSeq: seqOrNull }),
    "claims-state": obj({
      id: claim,
      predicted: heading("claims-prediction-piece"),
      produced: heading("claims-run-piece"),
      consulted: heading("claims-consulted-piece"),
      stated: heading("claims-statement-piece"),
    }),
    "claims-experience": {
      anyOf: [
        obj({
          id: ref("claims-experience-id"),
          of: oneOf(["experience", "skill"]),
          detectable: oneOf(DETECTABLE),
          observable: { const: true },
          limited: bool,
          pieces: arr(obj({ page: strOrNull, seqs: arr(seq), run: runOrNull, assistance: assistanceOrNull, supportSeq: seqOrNull })),
        }),
        obj({ id: ref("claims-experience-id"), of: oneOf(["experience", "skill"]), detectable: oneOf(DETECTABLE), observable: { const: false } }),
      ],
    },
    "claims-affordance": {
      anyOf: [
        obj({ id: ref("claims-affordance-id"), observable: { const: true }, used: bool, pieces: arr(obj({ page: str, seq })) }),
        obj({ id: ref("claims-affordance-id"), observable: { const: false } }),
      ],
    },
    "claims-reach": obj({
      id: claim,
      inReach: bool,
      evidence: obj(Object.fromEntries(HEADINGS.map((h) => [h, ref("claims-presence")]))),
      reveals: ref("claims-reveals"),
      outOfReachBecause: arr({
        anyOf: [
          obj({ kind: { const: "evidenced" }, headings: arr(oneOf(["produced", "stated"])) }),
          obj({ kind: { const: "requires" }, edge: ref("claims-edge-id"), to: oneOf(ids.edgeEnds), status: oneOf(["not-observed", "cannot-observe"]) }),
          obj({ kind: { const: "any-of" }, group: oneOf(ids.groups) }),
          obj({ kind: { const: "page" }, reveals: ref("claims-reveals") }),
        ],
      }),
    }),
    "claims-menu-item": obj({
      move: ref("claims-move-id"),
      rung: oneOf([...rungs, null]),
      feeds: arr(obj({ heading: ref("claims-heading"), now: ref("claims-presence") })),
      about: arr(ref("claims-item-id")),
      addresses: arr(ref("claims-edge-id")),
      triads: arr(ref("claims-triad-id")),
      channels: arr(ref("claims-channel")),
      needsSwitches: arr(ref("claims-switch")),
      notNow: arr({
        anyOf: [
          obj({ kind: { const: "page" }, page: strOrNull }),
          obj({ kind: { const: "switch-off" }, switch: ref("claims-switch") }),
          obj({ kind: { const: "not-built" }, unit: ref("claims-unit") }),
          obj({ kind: { const: "heading-not-derivable" }, heading: ref("claims-heading") }),
          obj({ kind: { const: "statement-not-on-page" }, statement, page: strOrNull }),
          obj({ kind: { const: "statement-not-poseable" }, statement, page: strOrNull }),
          obj({ kind: { const: "no-chooser-channel" }, channels: arr(ref("claims-channel")) }),
        ],
      }),
    }),
    "claims-menu-triad": obj({
      triad: ref("claims-triad-id"),
      kind: oneOf(ids.triadKinds),
      interestSettings: arr(ref("claims-interest-setting")),
      interestStatements: arr(statement),
      holds: arr(obj({ statement, status: status2 })),
      notYet: arr(obj({ statement, status: status2 })),
      holdsExperiences: arr(obj({ name: oneOf(ids.triadExperienceNames), targets: arr(ref("claims-experience-id")), status: status2 })),
      notYetExperiences: arr(obj({ name: oneOf(ids.triadExperienceNames), targets: arr(ref("claims-experience-id")), status: status2 })),
      experiencesNotEvaluated: arr(oneOf(ids.triadExperienceNames)),
      onPage: bool,
      signsNotInTable: arr(oneOf(ids.statementsAndProposals)),
      needs: arr(ref("claims-unit")),
      openExplorationOnly: bool,
    }),
    "claims-menu": obj({
      sim: { const: input.map.sim },
      page: strOrNull,
      claim,
      interestSupplied: bool,
      order: { const: "least-help-then-moves-table" },
      items: arr(ref("claims-menu-item")),
      triads: arr(ref("claims-menu-triad")),
      notBuilt: arr(obj({ id: oneOf(ids.notBuilt), unit: ref("claims-unit") })),
    }),
    "claims-snapshot": obj({
      sim: { const: input.map.sim },
      page: strOrNull,
      interest: nullable(obj({ settings: arr(ref("claims-interest-setting")), statements: arr(statement) })),
      states: arr(ref("claims-state")),
      experiences: arr(ref("claims-experience")),
      affordances: arr(ref("claims-affordance")),
      reach: obj({ order: { const: "claims-file" }, withinReach: arr(claim), claims: arr(ref("claims-reach")) }),
      menusFor: arr(claim),
      menus: arr(ref("claims-menu")),
    }),
  };
  return { schema: ref("claims-snapshot"), defs };
}

// ---- Plan 018, unit F4: the `claimTiers` part (flood, only with `claimTiers: true`) --------

// Per claim of flood's map: its kind, its stances, its tiers (unit F3) and its
// path position on `page`. The live reads are derived once and shared by the
// tiers and the positions. Plain JSON; seqs, hours, run numbers, ids and
// closed words only (no student text: a rationale is linked by seq and version).
export function buildClaimTiersPart(entries: readonly EvidenceEntry[], page: string, map: ClaimMap = FLOOD_CLAIM_MAP): FloodClaimTiers {
  const reads = deriveLiveReads(entries, "").reads;
  const tiers = deriveClaimTiers(entries, map, { reads })!;
  const states = deriveClaimStates(entries, map)!;
  const stances = deriveStances(entries, map);
  const positions = deriveClaimPositions(entries, page, { map, tiers: tiers.claims, stances, states, reads });
  const part: FloodClaimTiers = {
    page,
    claims: map.claims.map((claim) => {
      const { id: _id, ...t } = tiers.claims.find((c) => c.id === claim.id)!;
      const { id: _p, ...position } = positions.find((p) => p.id === claim.id)!;
      return {
        id: claim.id,
        kind: STATEMENT_CLAIM_KINDS[claim.id] ?? null,
        stances: stances.find((s) => s.id === claim.id)!.stances,
        ...t,
        position,
      };
    }),
  };
  return JSON.parse(JSON.stringify(part)) as FloodClaimTiers;
}

// The part's schema: `$defs` named `claimTiers-*`, referring to the claims
// part's `claims-id`, `claims-assistance` and `claims-run-piece` (both are in
// the flood tiers schema's `$defs`). Exact all the way down.
export function claimTiersPartSchema(): { readonly schema: Json; readonly defs: Record<string, Json> } {
  const assistance = ref("claims-assistance");
  const int0: Json = { type: "integer", minimum: 0 };
  const int0OrNull: Json = { type: ["integer", "null"], minimum: 0 };
  const numOrNull: Json = { type: ["number", "null"] };
  const answer = { page: str, seq, posedSeq: seq, response: oneOf(["agree", "disagree"]), assistance, supportSeq: seqOrNull };
  const defs: Record<string, Json> = {
    "claimTiers-exposed": {
      anyOf: [
        obj({ source: { const: "produced" }, piece: ref("claims-run-piece") }),
        obj({
          source: { const: "seen-enough" },
          page: str,
          condition: oneOf(FLOOD_SEEN_ENOUGH_CONDITIONS),
          how: oneOf(FLOOD_SEEN_ENOUGH_HOW),
          startedSeq: seq,
          run: runOrNull,
          seq,
          courseSeq: seq,
          hour: int0,
          staleHours: int0OrNull,
          with: arr(seq),
          assistance,
          supportSeq: seqOrNull,
        }),
      ],
    },
    "claimTiers-signal": obj({ signal: oneOf(FLOOD_ATTENTION_SIGNALS), seq, startedSeq: seq, which: strOrNull, hour: numOrNull, assistance, supportSeq: seqOrNull }),
    "claimTiers-stance": obj({
      seq,
      page: str,
      posedSeq: seq,
      response: oneOf(STATEMENT_RESPONSES),
      form: oneOf(FLOOD_STANCE_FORMS),
      citedRuns: arr(run),
      noEvidence: oneOf([...NO_EVIDENCE_REASONS, null]),
      assistance,
      supportSeq: seqOrNull,
      revises: seqOrNull,
      rationales: arr(obj({ seq, version: { type: "integer", minimum: 1 } })),
    }),
    "claimTiers-row": obj({
      id: ref("claims-id"),
      kind: { anyOf: [{ type: "null" }, obj({ claim: oneOf(CLAIM_KIND_IDS) }), obj({ about: oneOf(ABOUT_LABEL_IDS) })] },
      stances: arr(ref("claimTiers-stance")),
      exposedDerivable: bool,
      exposed: arr(ref("claimTiers-exposed")),
      attended: arr(obj({ exposed: ref("claimTiers-exposed"), signals: arr(ref("claimTiers-signal")) })),
      // Plan 020, unit PA4: or an unfinished run cited (`unfinished`, its start and its cited point).
      attested: arr({
        anyOf: [
          obj({ ...answer, citedRun: run, citedStartedSeq: seq, exposed: arr(ref("claimTiers-exposed")) }),
          obj({ ...answer, unfinished: { const: true }, citedStartedSeq: seq, citedAtSeq: seq, exposed: arr(ref("claimTiers-exposed")) }),
        ],
      }),
      mismatches: arr({
        anyOf: [
          obj({ ...answer, mismatch: { const: "cited does not match exposed" }, citedRun: run, citedStartedSeq: seqOrNull }),
          obj({ ...answer, mismatch: { const: "cited does not match exposed" }, unfinished: { const: true }, citedStartedSeq: seq, citedAtSeq: seq }),
        ],
      }),
      statedNothingBehind: arr(obj({ ...answer, noEvidence: oneOf(NO_EVIDENCE_REASONS) })),
      position: obj({
        pageCanReveal: bool,
        path: oneOf([...FLOOD_PATH_POSITIONS, null]),
        position: oneOf([...FLOOD_PATH_POSITIONS, FLOOD_STATED_NOTHING_BEHIND, null]),
      }),
    }),
  };
  return { schema: obj({ page: str, claims: arr(ref("claimTiers-row")) }), defs };
}
