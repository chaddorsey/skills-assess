// Plan 012, unit G10: the transition menu. A pure function from a student's
// state (G8's facts, which carry G6's headings and G7's experiences), one claim
// within reach, and optionally what the student has shown interest in, to the
// menu of moves (G9, claim-moves.ts) that could help the student progress
// toward that claim, and the triads of the bank (G13) that serve it. It
// returns options with reasons; it never chooses, scores or ranks by merit.
// Mounted nowhere; nothing outside src/claims imports it (unchanged.test.ts).
//
// How a move enters the menu (each step reads data; no new matching rule):
//  - only moves whose G9 entry says `menu.offered` (never a hold, a cover or
//    an operation: G9 marks every gate and operate tier not offered) and whose
//    `where` names the claim's simulation;
//  - scope "statement": the move poses a statement by id, so it is offered for
//    the claim's own statement;
//  - scope "items": the move draws attention to G3 items (G9 `reaches`); it is
//    offered when those meet the claim's own G3 items (the settings and tools
//    it varies, the displays it reads; a counterpart's for a misconception that
//    points at one), or when they meet the G4 affordances of an experience at
//    the far end of an edge G8 reports not yet observed;
//  - scope "any-claim": offered for every claim (the heading it feeds says what
//    for).
// Each item says which headings it would feed and what each holds now, the
// claim's items it is about, the edges it addresses, the triads that use the
// statement it poses, the channels that can set it going, the switches it
// needs, and every reason it cannot be used now. Order: least help first (the
// move's lowest ladder rung; plan G10), moves with no rung after, ties in the
// moves table's order. That orders moves by the help they give, not by merit.
//
// Triads (MenuTriadFit): every triad of the bank, not retired, whose `serves`
// names the claim, with its own `fits` data set against the state by id only:
// interest (set membership with the interest supplied), the statements it
// says the student holds or has not yet (observed = G6 produced or stated
// pieces, the owner's answer 2 on G4), whether its pages include this one,
// which of its signs have no wording in a table, and the units it needs.
//
// Plan 012 R1 (the owner approved the experience mapping on 2026-12-04): the
// triad file's experience names are not G4's ids; the approved mapping
// (paths.experienceMapping, generated from triads-<sim>.json) gives each name
// its G4 ids, any one of which counts. Given G7's facts (`experiences`), a
// name is "observed" when G7 shows a piece for any target, "not-observed" when
// G7 reads every target and shows none. It stays under
// experiencesNotEvaluated when no facts are given, when the name has no row
// or no target, or when some target is one G7 cannot observe and none is
// observed (it might have happened unseen). Set membership of ids only; the
// menu still chooses nothing.
//
// Plan 012, unit G14: the affordance tour (`tour:affordance`, kind "tour").
// Its `about` is not the generic items match: it is each affordance the
// claim's path needs (the DERIVED claim -> affordances table, contracts
// claim-affordances.ts, from G3's vary, hold and read) that has a tour, whose
// tour exists on this page, and that the record does not show the student
// has used (`affordanceUse`, claims/affordances.ts; an affordance whose use the
// record cannot show is never shown used, so it stays). With no affordance
// facts supplied the menu cannot tell what is used, and offers no tour. When
// no affordance qualifies, the tour is not on the menu. It feeds produced for
// an affordance varied or held, consulted for one read. Nothing fires a tour:
// it is a menu entry, carried out only by a chooser.
import {
  MOVES,
  MOVES_NOT_BUILT,
  type AffordanceUseFacts,
  type ClaimMap,
  type ClaimMapRecord,
  type ClaimPaths,
  type ClaimsWithinReach,
  type EvidenceHeading,
  type ExperienceFacts,
  type HeadingPresence,
  type MenuExperienceFit,
  type MenuInterest,
  type MenuItem,
  type MenuNotNow,
  type MenuTriadFit,
  type MoveChannel,
  type MoveEntry,
  type PageSwitch,
  type TransitionMenu,
} from "@hazbot/contracts";
import { poseableOn, WILDFIRE_STATEMENT_POLICY } from "../engine/policy/causal";
import { affordancesOf } from "./affordances";
import { claimsOf, hasEngine, statementsOf } from "./curriculum";
// Plan 019, unit F5: a view page of the open page is on a list when any page of its map is (curricula/open-pages.ts);
// any other page exactly when the list includes it.
import { onPage as pageIn } from "../curricula/open-pages";

export interface MenuOptions {
  // What the student has shown interest in (G13 `fits.interest.detectable`).
  readonly interest?: MenuInterest;
  // Which page switches are on, when known. A switch known to be off is a
  // reason the move is not available now; an unknown one is only listed.
  readonly switches?: Partial<Readonly<Record<PageSwitch, boolean>>>;
  // The moves table (default: G9's MOVES).
  readonly moves?: readonly MoveEntry[];
  // Plan 012, G14: what the record shows of each affordance's use
  // (claims/affordances.ts deriveAffordanceUse). Absent: no tour is offered.
  readonly affordanceUse?: AffordanceUseFacts;
  // Plan 012 R1: G7's experience facts (claims/experiences.ts deriveExperiences).
  // Absent: the triads' experience names are listed, not evaluated.
  readonly experiences?: ExperienceFacts;
  // Plan 014, D-D: the flood chooser is on (a flood page with `claims=1` and
  // `model=recorded:<name>`, features/engine.ts mountFloodChooser), so a
  // recorded proposal can set a flood move going: on flood only `rule` is
  // stripped from a move's channels (there is still no flood policy). Absent
  // or false: exactly the filtering before plan 014 (`rule` and `proposal`).
  // Read on flood only.
  readonly floodProposals?: boolean;
  // Plan 018, unit S1 (owner decision D10): the flood situations table is on
  // (`situations=1`, wired by unit S2). On a flood page: the moves table gains
  // the situations' new rows (contracts FLOOD_RULE_MOVES: revisit-stance,
  // suggest-comparison, offer-first-run) after its own, unless `moves` is
  // given; `rule` is kept in a move's channels; and the moves the table sets
  // going by rule (FLOOD_RULE_CHANNEL_MOVES) gain the `rule` channel. Absent
  // or false: exactly the menu before S1 (every menu fixture keeps its bytes).
  // Read on flood only.
  readonly floodRules?: boolean;
  // Plan 018, unit S1 (TD6, the owner's D3 (a)): the menu of a claim at its
  // seen-enough moment. Only the within-reach assertion is skipped, and only
  // for this claim; every other reason a move cannot be used now stands. The
  // caller (claims/pick.ts checkMomentPick) holds the claim to the moment and
  // to a page that can reveal it. Absent or false: as before.
  readonly atMoment?: boolean;
}

// Plan 012 R1: a triad experience name against G7's facts through the approved
// mapping; null when it cannot be evaluated (see the header).
function experienceFit(name: string, paths: ClaimPaths, facts: ExperienceFacts | undefined): MenuExperienceFit | null {
  if (facts === undefined) return null;
  const targets = paths.experienceMapping.find((m) => m.name === name)?.targets ?? [];
  if (targets.length === 0) return null;
  const all = [...facts.experiences, ...facts.skills];
  const of = targets.map((id) => all.find((x) => x.id === id));
  if (of.some((x) => x?.observable === true && x.pieces.length > 0)) return { name, targets, status: "observed" };
  if (of.every((x) => x?.observable === true)) return { name, targets, status: "not-observed" };
  return null;
}

// G14: the affordances whose tour the menu offers for a claim on a page, with
// how the claim's path names each (vary or hold: produced; read: consulted).
function toursFor(sim: ClaimMap["sim"], claim: string, page: string | null, use: AffordanceUseFacts | undefined): { readonly about: string[]; readonly produced: boolean; readonly consulted: boolean } {
  const none = { about: [], produced: false, consulted: false };
  if (use === undefined || page === null) return none;
  if (use.sim !== sim) throw new Error(`deriveTransitionMenu: the affordance facts are of ${use.sim}, the map of ${sim}`);
  const needs = claimsOf(sim).claimAffordances.find((c) => c.claim === claim)?.needs ?? [];
  const table = affordancesOf(sim);
  const offered = needs.filter((n) => {
    const a = table.find((x) => x.id === n.affordance);
    const fact = use.affordances.find((f) => f.id === n.affordance);
    return a !== undefined && a.tour !== null && pageIn(a.pages, page) && !(fact?.observable === true && fact.used);
  });
  return {
    about: offered.map((n) => n.affordance),
    produced: offered.some((n) => n.via.includes("vary") || n.via.includes("hold")),
    consulted: offered.some((n) => n.via.includes("read")),
  };
}

const CHOOSER_CHANNELS: readonly MoveChannel[] = ["rule", "proposal", "script", "student"];

// The claim's own G3 items: varied settings and tools, and displays read (a
// counterpart's for a misconception that points at one, as G6 evaluates it).
function itemsOf(record: ClaimMapRecord, map: ClaimMap): { readonly varied: readonly string[]; readonly displays: readonly string[] } {
  let reveal = record.reveal;
  if (reveal.kind === "see-counterpart") reveal = map.claims.find((c) => c.id === (reveal as { counterpart: string }).counterpart)?.reveal ?? reveal;
  if (reveal.kind !== "conditions") return { varied: [], displays: [] };
  const varied = [...new Set(reveal.vary.map((v) => v.id))];
  const displays = [...new Set(reveal.read.map((r) => r.display))];
  return { varied, displays };
}

function onPage(move: MoveEntry, sim: ClaimMap["sim"], page: string | null): boolean {
  const w = move.where.find((x) => x.sim === sim);
  if (!w) return false;
  return w.pages === "every" ? page !== null : page !== null && pageIn(w.pages, page);
}

const statementPages = (sim: ClaimMap["sim"], id: string): readonly string[] =>
  statementsOf(sim).table.find((s) => s.id === id)?.pages ?? [];

const STATEMENT_ROW_MOVES = new Set(["pose:card", "pose:sibling-sign", "pose:triad"]);
// Plan 018, unit FT2: the family dispute is offered only for a claim that is the target of an unretired triad serving it
// (contracts claim-moves.ts POSE_TRIAD_MOVE).
const TRIAD_MOVE = "pose:triad";

export function deriveTransitionMenu(map: ClaimMap, paths: ClaimPaths, reach: ClaimsWithinReach, claim: string, options: MenuOptions = {}): TransitionMenu {
  if (paths.sim !== map.sim || reach.sim !== map.sim) throw new Error(`deriveTransitionMenu: the map is of ${map.sim}, the paths of ${paths.sim}, the reach of ${reach.sim}`);
  const facts = reach.claims.find((c) => c.id === claim);
  const record = map.claims.find((c) => c.id === claim);
  if (!facts || !record) throw new Error(`deriveTransitionMenu: ${claim} is not a claim of the ${map.sim} map`);
  if (!facts.inReach && options.atMoment !== true) throw new Error(`deriveTransitionMenu: ${claim} is not within reach (${facts.outOfReachBecause.map((r) => r.kind).join(", ")})`);
  const sim = map.sim;
  const page = reach.page;
  // Plan 019, unit A3: the rule moves are the curriculum's (claims.ruleMoves; flood's situations table, plan 018 S1).
  const curriculumClaims = claimsOf(map.sim);
  const ruleMoves = curriculumClaims.ruleMoves;
  const ruleChannelMoves = curriculumClaims.ruleChannelMoves ?? [];
  const floodRules = ruleMoves !== undefined && options.floodRules === true;
  const moves = options.moves ?? (floodRules ? [...MOVES, ...ruleMoves] : MOVES);
  const interest = options.interest;
  if (options.experiences !== undefined && options.experiences.sim !== sim) throw new Error(`deriveTransitionMenu: the experience facts are of ${options.experiences.sim}, the map of ${sim}`);
  const fitsOf = (names: readonly string[]): { evaluated: MenuExperienceFit[]; not: string[] } => {
    const evaluated: MenuExperienceFit[] = [];
    const not: string[] = [];
    for (const n of names) {
      const f = experienceFit(n, paths, options.experiences);
      if (f === null) not.push(n);
      else evaluated.push(f);
    }
    return { evaluated, not };
  };
  const interestSupplied = interest !== undefined && ((interest.settings?.length ?? 0) > 0 || (interest.statements?.length ?? 0) > 0);
  const observed = (id: string): "observed" | "not-observed" => {
    const c = reach.claims.find((x) => x.id === id);
    return c && (c.evidence.produced === "pieces" || c.evidence.stated === "pieces") ? "observed" : "not-observed";
  };

  // The bank's triads that serve the claim.
  const serving = paths.triads.filter((t) => !t.retired && t.serves.includes(claim));
  const triads = serving.map((t): MenuTriadFit => {
    const holdsX = fitsOf(t.fits.holdsExperiences);
    const notYetX = fitsOf(t.fits.notYetExperiences);
    return {
      triad: t.id,
      kind: t.kind,
      interestSettings: t.fits.interestSettings.filter((s) => interest?.settings?.includes(s) === true),
      interestStatements: t.fits.interestWonders.filter((s) => interest?.statements?.includes(s) === true),
      holds: t.fits.holdsStatements.map((statement) => ({ statement, status: observed(statement) })),
      notYet: t.fits.notYetStatements.map((statement) => ({ statement, status: observed(statement) })),
      holdsExperiences: holdsX.evaluated,
      notYetExperiences: notYetX.evaluated,
      experiencesNotEvaluated: [...new Set([...holdsX.not, ...notYetX.not])],
      onPage: page !== null && pageIn(t.fits.pages, page),
      signsNotInTable: t.positions.filter((p) => !p.wordsInTable).map((p) => p.ref),
      needs: t.needs,
      openExplorationOnly: t.fits.openExplorationOnly,
    };
  });

  const { varied, displays } = itemsOf(record, map);
  const claimItems = [...varied, ...displays];
  const presenceOf = (h: EvidenceHeading): HeadingPresence => facts.evidence[h];
  // Edges G8 reports not observed whose far end is an experience or skill with G4 affordances.
  const openEdges = [...facts.notGating, ...facts.requires, ...facts.anyOf.flatMap((g) => g.routes.flatMap((r) => r.edges))].filter(
    (f) => f.status === "not-observed" && f.toKind !== "claim",
  );
  const affordancesOf = (id: string): readonly string[] => [...map.experiences, ...map.skills].find((x) => x.id === id)?.affordances ?? [];
  // Plan 019, unit A3: the causal engine's policy, where the simulation has that engine.
  const poseable = hasEngine(sim) && page !== null ? new Set(poseableOn(WILDFIRE_STATEMENT_POLICY, page).map((p) => p.statementId)) : null;

  const items: { readonly item: MenuItem; readonly index: number }[] = [];
  moves.forEach((move, index) => {
    if (!move.menu.offered || move.scope === "none") return;
    if (!move.where.some((w) => w.sim === sim)) return;
    let about: string[] = [];
    let addresses: string[] = [];
    let feeds: EvidenceHeading[] = [...move.aimsAt];
    if (move.id === TRIAD_MOVE && !serving.some((t) => t.target === claim)) return;
    if (move.scope === "statement") about = [claim];
    else if (move.kind === "tour" && move.scope === "items") {
      const t = toursFor(sim, claim, page, options.affordanceUse);
      about = t.about;
      if (about.length === 0) return;
      feeds = feeds.filter((h) => (h === "produced" ? t.produced : h === "consulted" ? t.consulted : true));
    } else if (move.scope === "items") {
      about = claimItems.filter((i) => move.reaches.includes(i));
      addresses = [...new Set(openEdges.filter((f) => affordancesOf(f.to).some((a) => move.reaches.includes(a))).map((f) => f.edge))];
      if (about.length === 0 && addresses.length === 0) return;
      // Attention to a setting or tool feeds produced; to a display, consulted.
      feeds = feeds.filter((h) => (h === "produced" ? about.some((i) => varied.includes(i)) || addresses.length > 0 : h === "consulted" ? about.some((i) => displays.includes(i)) || addresses.length > 0 : true));
    }
    const notNow: MenuNotNow[] = [];
    if (!onPage(move, sim, page)) notNow.push({ kind: "page", page });
    for (const s of move.switches) if (options.switches?.[s] === false) notNow.push({ kind: "switch-off", switch: s });
    if (move.scope === "statement") {
      if (page === null || !pageIn(statementPages(sim, claim), page)) notNow.push({ kind: "statement-not-on-page", statement: claim, page });
      else if (STATEMENT_ROW_MOVES.has(move.id) && poseable !== null && !poseable.has(claim)) notNow.push({ kind: "statement-not-poseable", statement: claim, page });
    }
    const fed = feeds.map((heading) => ({ heading, now: presenceOf(heading) }));
    if (fed.length > 0 && fed.every((f) => f.now === "not-derivable")) for (const f of fed) notNow.push({ kind: "heading-not-derivable", heading: f.heading });
    // Flood has no engine (its adapter names none): the engine's rules never
    // reach a flood page, and an external proposal reaches one only through
    // the flood chooser (plan 014, `floodProposals`).
    // Plan 018 S1 (D10): with `floodRules`, the situations table's rule channel.
    const channels =
      hasEngine(sim)
        ? move.channels
        : floodRules
          ? [
              ...move.channels.filter((c) => c !== "proposal" || options.floodProposals === true),
              ...(ruleChannelMoves.includes(move.id) && !move.channels.includes("rule") ? (["rule"] as const) : []),
            ]
          : move.channels.filter((c) => c !== "rule" && (c !== "proposal" || options.floodProposals === true));
    if (!channels.some((c) => CHOOSER_CHANNELS.includes(c))) notNow.push({ kind: "no-chooser-channel", channels });
    items.push({
      index,
      item: {
        move: move.id,
        rung: move.rung,
        feeds: fed,
        about,
        addresses,
        triads: move.scope === "statement" ? serving.filter((t) => t.positions.some((p) => p.ref === claim)).map((t) => t.id) : [],
        channels,
        needsSwitches: move.switches,
        notNow,
      },
    });
  });
  items.sort((a, b) => {
    const ra = a.item.rung ?? Number.POSITIVE_INFINITY;
    const rb = b.item.rung ?? Number.POSITIVE_INFINITY;
    return ra !== rb ? ra - rb : a.index - b.index;
  });

  // Plan-anticipated moves that are not built and would serve this claim.
  const notBuilt = MOVES_NOT_BUILT.filter((n) => {
    switch (n.id) {
      case "cannot-test-answer":
        return serving.some((t) => t.needs.includes("G15"));
      case "system-view-question":
        return true;
      case "flood-posing-rule":
        // Plan 019, unit A3: a simulation without an engine has no posing rule of its own (flood's, not built).
        return !hasEngine(sim);
      default:
        return false;
    }
  }).map((n) => ({ id: n.id, unit: n.unit }));

  return { sim, page, claim, interestSupplied, order: "least-help-then-moves-table", items: items.map((x) => x.item), triads, notBuilt };
}

