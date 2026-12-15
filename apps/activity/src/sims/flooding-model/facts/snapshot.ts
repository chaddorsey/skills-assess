// Flood's snapshot (plan 011, unit F4): `buildFloodSnapshot(entries, page)`.
// Pure: the same entries give the same snapshot; no page, no clock. The type
// and what it deliberately leaves out are in
// packages/contracts/src/sims/flood-snapshot.ts; its JSON Schema is
// snapshot.schema.json beside this file (snapshot-schema.ts builds it).
//
// It reads the record and nothing else. Nothing in it decides when or which:
// it lists the page's approved statements in the table's order (D11) and the
// facts, and stops there. No proposer reads it (plan 011, F4).
//
// Text: no student-typed text is copied in. A statement answer's prediction is
// reduced to `prediction: true`; the posing's `words` are not carried (the
// statement is named by id, as wildfire's snapshot names its targets). Every
// string is then held to SNAPSHOT_TEXT_MAX with wildfire's own `truncateStrings`
// (engine/truncate.ts, the one copy wildfire's snapshot also uses)
// (an authored text over the limit, e.g. a page-table flag, is cut and marked
// `<key>Truncated: true`, its path listed in `truncatedPaths`).
//
// Plan 012, unit G11: with flood's claim table (the third argument) the
// snapshot also carries `claims`, written last: the claim states, the
// experiences, what is within reach on this page and the menu per claim within
// reach that the caller names (`menusFor`, plan 012 G12; none named, none
// carried) (claims/snapshot-part.ts; ids, seqs and closed words only). Without it
// nothing is computed and the bytes are what they were. Flood has no proposer:
// nothing can carry out a pick from this menu (docs/completion/012-G11.md).
import {
  FLOOD_PAGE_TABLE,
  FLOOD_SNAPSHOT_SCHEMA_ID,
  FLOOD_SNAPSHOT_VERSION,
  FLOOD_STATEMENT_KIND,
  FLOOD_STATEMENTS,
  SNAPSHOT_TEXT_MAX,
  type EvidenceEntry,
  type FloodPageRow,
  type FloodSnapshot,
  type FloodSnapshotAnswer,
  type FloodSnapshotConditions,
  type FloodSnapshotPageRow,
  type FloodSnapshotStatement,
  type StatementAnsweredEntry,
  type StatementPosedEntry,
  type StatementRow,
} from "@hazbot/contracts";
import { truncateStrings } from "../../../engine/truncate";
import { ideaState } from "../../../engine/state/ideas";
import { deriveRunCores } from "../../../evidence/runs";
import { upgradeEntry } from "../../../evidence/upgrade";
import { citedRunNumbers } from "../../../evidence/refs";
import { floodRunLifecycle } from "../run-lifecycle";
import { deriveFloodFacts } from "./fold";
// Plan 019, unit F5: D11 on a view page of the open page: the statements of its map's pages (curricula/open-pages.ts).
import { onPage } from "../../../curricula/open-pages";
import {
  buildClaimTiersPart,
  buildClaimsPart,
  buildMomentMenus,
  checkMomentPick,
  checkPick,
  pointingTarget,
  type Carried,
  type PickCheck,
  deriveRevisits,
  deriveRevisitsFrom,
  deriveSeenEnough,
  revisitBasis,
  revisitBasisFrom,
  type RevisitMoment,
  type ClaimsInput,
  type RevisitBasis,
  type RevisitLink,
} from "../../../claims/snapshot-part";

// Plan 018, unit I4: bringing a claim back (claims/stances.ts), passed through
// for the flood card (features/flood-statement.ts), which may not import
// src/claims itself (claims/unchanged.test.ts). Not part of any snapshot: no
// snapshot's bytes or schema change.
export { deriveRevisits, revisitBasis, type RevisitBasis, type RevisitLink };
// Plan 019, unit F2: the same rule over another simulation's seen-enough moments (claims/stances.ts
// `deriveRevisitsFrom`, `revisitBasisFrom`), passed through for features/statement-mount.ts (wildfire's engine card
// with revisit=1), which may not import src/claims either. Not part of any snapshot.
export { deriveRevisitsFrom, revisitBasisFrom, type RevisitMoment };
// Plan 018, unit S2: the moment menus and the pick checks, passed through for
// the flood external's rule path (engine/external/flood.ts), which may not
// import src/claims itself. Not part of any snapshot.
export { buildMomentMenus, checkMomentPick, checkPick, pointingTarget, type Carried, type PickCheck };
// Plan 030 round 4 (docs/completion/030-R4.md): the seen-enough part over a given claims map (claims/seen-enough-moments.ts
// `deriveSeenEnough`, unchanged; its `map` parameter), passed through for the intro reader port
// (./intro-reader.ts), which reads a COPY of the claims map with an intro row's intro-only holds. Not part of any
// snapshot: no snapshot's bytes or schema change.
export { deriveSeenEnough as deriveFloodSeenEnough };

// Plan 018, unit F2: options that add parts. `tiers: true` adds `seenEnough`
// (claims/seen-enough-moments.ts via claims/snapshot-part.ts, on
// ./seen-enough.ts: the reads, seen-enough moments, visits and runs left
// open), written last, checked by snapshot.tiers.schema.json; without it
// nothing is computed, the bytes are what they were, and snapshot.schema.json
// keeps its bytes.
// Plan 018, unit F4: `claimTiers: true` adds `claimTiers`, written last
// (claims/snapshot-part.ts `buildClaimTiersPart`: per claim its kind, stance
// history, evidence tiers and path position on this page), checked by
// snapshot.claim-tiers.schema.json. Its own option, not `tiers`, because unit
// F2's seen-enough.test.ts pins that `tiers: true` adds only `seenEnough` and
// that snapshot.tiers.schema.json describes only that key (docs/completion/018-F4.md).
// Without it nothing is computed, and the bytes and both earlier schemas are
// what they were.
export interface FloodSnapshotParts {
  readonly tiers?: boolean;
  readonly claimTiers?: boolean;
}

const TABLE: readonly FloodPageRow[] = FLOOD_PAGE_TABLE;
const STATEMENTS: readonly StatementRow[] = FLOOD_STATEMENTS;

const isPosing = (e: EvidenceEntry): e is StatementPosedEntry => e.kind === "statement" && e.response === null;
const isAnswer = (e: EvidenceEntry): e is StatementAnsweredEntry => e.kind === "statement" && e.response !== null;

function pageRowOf(page: string): FloodSnapshotPageRow | null {
  const row = TABLE.find((r) => r.id === page);
  if (row === undefined) return null;
  const { askSources: _left, ...kept } = row;
  return kept;
}

function answerOf(e: StatementAnsweredEntry): FloodSnapshotAnswer {
  return {
    seq: e.seq,
    posedSeq: e.posedSeq,
    response: e.response,
    assistance: e.assistance,
    // Plan 012, G15: an opinion answer has no evidence list: it cites no run
    // (and `prediction` is false for it). Its `response` is `opinion`.
    // Plan 016, unit L6c (b): flood's run numbers only (evidence/refs.ts: an `item` reference is not one).
    citedRuns: "evidence" in e ? citedRunNumbers(e.evidence) : [],
    // Plan 031 unit H (H1): a card-flow Wonder carries no prediction.
    prediction: e.response === "wonder" && e.prediction !== null,
  };
}

// D11: every approved flood statement whose `pages` name the page, in the
// table's order, unranked.
function statementsOf(pageEntries: readonly EvidenceEntry[], page: string): FloodSnapshotStatement[] {
  return STATEMENTS.filter((row) => onPage(row.pages, page)).map((row) => {
    const kind = FLOOD_STATEMENT_KIND[row.id];
    const posedSeqs = pageEntries.filter((e) => isPosing(e) && e.statementId === row.id).map((e) => e.seq);
    const answers = pageEntries.filter((e): e is StatementAnsweredEntry => isAnswer(e) && e.statementId === row.id).map(answerOf);
    return {
      id: row.id,
      nodeId: row.nodeId,
      nodeKind: row.nodeKind,
      claim: kind !== undefined && "claim" in kind ? kind.claim : null,
      about: kind !== undefined && "about" in kind ? kind.about : null,
      responses: [...row.responses],
      posed: posedSeqs.length > 0,
      answered: answers.length > 0,
      posedSeqs,
      answers,
    };
  });
}

// The page's conditions as plain facts, read as the page's posing rules read
// them (features/flood-statement.ts: `floodRunOpen` and amendment 11's
// completed-run check are over the whole record).
function conditionsOf(entries: readonly EvidenceEntry[], pageEntries: readonly EvidenceEntry[]): FloodSnapshotConditions {
  const tracker = floodRunLifecycle.create();
  for (const e of entries) {
    if (e.kind === "student-event") tracker.observe(e.name, e.data, e.seq);
    else if (e.kind === "session") tracker.observeSession?.(e.seq); // plan 018, X1 Defect 1 (run-lifecycle.ts)
  }
  let latest: StatementPosedEntry | null = null;
  for (const e of pageEntries) if (isPosing(e)) latest = e;
  const answered = latest !== null && pageEntries.some((e) => isAnswer(e) && e.posedSeq === latest!.seq);
  return {
    runOpen: tracker.openSeq !== null,
    runCompletedInRecord: deriveRunCores(entries, floodRunLifecycle).length > 0,
    posingAwaitingAnswer: latest !== null && !answered ? { statementId: latest.statementId, posedSeq: latest.seq } : null,
  };
}

export function buildFloodSnapshot(entries: readonly EvidenceEntry[], page: string, claims?: ClaimsInput, parts?: FloodSnapshotParts): FloodSnapshot {
  const pageEntries = entries.map(upgradeEntry).filter((e) => e.rung === page);
  const raw: FloodSnapshot = {
    schema: FLOOD_SNAPSHOT_SCHEMA_ID,
    schemaVersion: FLOOD_SNAPSHOT_VERSION,
    sim: "flooding-model",
    page,
    throughSeq: entries.length === 0 ? null : entries[entries.length - 1]!.seq,
    pageRow: pageRowOf(page),
    facts: deriveFloodFacts(entries, page),
    // C13's `floodIdeas(entries, page)`, computed the same way here (that
    // function lives in features/, which this folder does not import).
    ideas: ideaState(pageEntries, FLOOD_STATEMENTS),
    statements: statementsOf(pageEntries, page),
    conditions: conditionsOf(entries, pageEntries),
    truncatedPaths: [],
    ...(claims ? { claims: buildClaimsPart(entries, page, claims) } : {}),
    ...(parts?.tiers === true ? { seenEnough: deriveSeenEnough(entries, page) } : {}),
    ...(parts?.claimTiers === true ? { claimTiers: buildClaimTiersPart(entries, page) } : {}),
  };
  const paths: string[] = [];
  const cutSnapshot = truncateStrings(raw, SNAPSHOT_TEXT_MAX, paths) as FloodSnapshot;
  // Plain JSON, however it was built.
  return JSON.parse(JSON.stringify({ ...cutSnapshot, truncatedPaths: paths })) as FloodSnapshot;
}
