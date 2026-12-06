// Flood's snapshot (plan 011, unit F4): one flood page's facts, its row of the
// page table, the statement answers so far and the page's approved statements,
// as plain JSON a script or a model could read. Built page-side by the pure
// `buildFloodSnapshot(entries, page)`
// (apps/activity/src/sims/flooding-model/facts/snapshot.ts); its JSON Schema
// is flood-snapshot.schema.json beside that file. Types and const data only
// (the package exports no function).
//
// What it is not, by design (plan 011, "Boundaries", D9, D11):
//  - no proposer reads it: nothing of ours acts on it, chooses from it or
//    sends it anywhere; who reads it is a later decision;
//  - no rule of ours: `conditions` are plain facts about the page (a run is
//    open; a run has been completed in the record; a posing awaits an answer),
//    not a decision about when or which;
//  - the statement menu is every approved flood statement of the page, in the
//    table's order, unranked (D11), by id: no statement's words, as wildfire's
//    snapshot lists its targets by id only;
//  - no student-typed text (a Wonder's prediction is carried only as "there is
//    one" and the answer's seq), no session id, no name, no score, level or
//    verdict, no "next move"; no string longer than SNAPSHOT_TEXT_MAX (a longer
//    authored text is cut, with `<key>Truncated: true` beside it, as wildfire's
//    snapshot does).
//
// Wildfire's EngineSnapshot (engine.ts) and its schema are separate and untouched.

import type { AssistanceState, IdeaNodeKind, IdeaNodeState, StatementResponse } from "../engine";
import type { ClaimsSnapshot } from "../claims/claim-snapshot";
import type { FloodSeenEnough } from "./flood-seen-enough";
import type { FloodClaimTiers } from "./flood-claim-tiers";
import type { FloodFacts } from "./flood-facts";
import type { FloodPageRow } from "./flood-page-table";

export const FLOOD_SNAPSHOT_SCHEMA_ID = "hazbot-flood-snapshot.schema.json";
// Bump when a field is removed or changes meaning.
export const FLOOD_SNAPSHOT_VERSION = 1;

// The page's row of FLOOD_PAGE_TABLE as the snapshot carries it: the row
// without `askSources` (the curriculum's quotes and their file references).
export type FloodSnapshotPageRow = Omit<FloodPageRow, "askSources">;

// One answer to a posing of the statement, from its `statement` entry.
export interface FloodSnapshotAnswer {
  readonly seq: number;
  // The posing it answers.
  readonly posedSeq: number;
  readonly response: StatementResponse;
  readonly assistance: AssistanceState;
  // The run numbers the answer cites (EvidenceRef `run`), in the order cited.
  readonly citedRuns: readonly number[];
  // A Wonder carries a prediction; only that it exists is said here, never its text.
  readonly prediction: boolean;
}

// One approved flood statement of the page (D11: all of them, unranked).
export interface FloodSnapshotStatement {
  readonly id: string;
  readonly nodeId: string;
  // As the table has it.
  readonly nodeKind: IdeaNodeKind;
  // FLOOD_STATEMENT_KIND: a claim kind, or an "about" label; one is null.
  readonly claim: string | null;
  readonly about: string | null;
  // The responses the table allows for it.
  readonly responses: readonly StatementResponse[];
  // Posed on this page at least once / answered on this page at least once.
  readonly posed: boolean;
  readonly answered: boolean;
  readonly posedSeqs: readonly number[];
  readonly answers: readonly FloodSnapshotAnswer[];
}

// Plain facts about the page a poser must respect. Each is what the record
// shows, read as the page's posing rules read it
// (features/flood-statement.ts `floodPoseProblem`): over the whole record, not
// only this page's entries.
export interface FloodSnapshotConditions {
  // A run is open now (flood's run lifecycle over the record's student events).
  readonly runOpen: boolean;
  // At least one run has been completed in the record.
  readonly runCompletedInRecord: boolean;
  // The latest posing on this page, when nothing has answered it yet; else null.
  readonly posingAwaitingAnswer: { readonly statementId: string; readonly posedSeq: number } | null;
}

export interface FloodSnapshot {
  readonly schema: typeof FLOOD_SNAPSHOT_SCHEMA_ID;
  readonly schemaVersion: typeof FLOOD_SNAPSHOT_VERSION;
  readonly sim: "flooding-model";
  readonly page: string;
  // The seq of the last record entry read; null for an empty record.
  readonly throughSeq: number | null;
  // Null when the page is not one of flood's nine.
  readonly pageRow: FloodSnapshotPageRow | null;
  readonly facts: FloodFacts;
  // Plan 007's idea state with the flood table, from this page's statement
  // answers (C13's `floodIdeas`): every flood node, observed or not. Always
  // present, so the shape does not depend on whether anything was answered.
  readonly ideas: { readonly [nodeId: string]: IdeaNodeState };
  readonly statements: readonly FloodSnapshotStatement[];
  readonly conditions: FloodSnapshotConditions;
  // JSON paths of strings cut to SNAPSHOT_TEXT_MAX; empty when none was.
  readonly truncatedPaths: readonly string[];
  // Plan 012, unit G11: present ONLY when the caller supplies flood's claim
  // table (buildFloodSnapshot's third argument; on the page, the debug
  // handle's `snapshot({ claims: true })` behind `facts=1`). Absent otherwise,
  // so the snapshot is byte-identical to what it was before G11.
  readonly claims?: ClaimsSnapshot;
  // Plan 018, unit F2: present ONLY with the option `tiers: true`
  // (buildFloodSnapshot's fourth argument; on the page, the debug handle's
  // `snapshot({ tiers: true })`). Absent otherwise, so the snapshot is
  // byte-identical to what it was before F2.
  readonly seenEnough?: FloodSeenEnough;
  // Plan 018, unit F4: present ONLY with the option `claimTiers: true`
  // (buildFloodSnapshot's fourth argument), written last: per claim its kind,
  // stance history, evidence tiers and path position on this page
  // (flood-claim-tiers.ts). Absent otherwise.
  readonly claimTiers?: FloodClaimTiers;
}
