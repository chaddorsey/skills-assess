// The JSON Schema (draft 2020-12) of EngineSnapshot, generated from the table
// below the way sources/script/language.ts generates the script schema.
// snapshot.schema.json beside this file is buildSnapshotSchema() written out;
// snapshot.test.ts keeps them equal, and validates real snapshots against it.
//
// To change the shape: change EngineSnapshot (packages/contracts/src/engine.ts),
// the builder (snapshot.ts) and this table together, then regenerate:
//   cd apps/activity && HAZBOT_WRITE_SCHEMA=1 npx vitest run src/engine/external/snapshot.test.ts
//
// What the schema does and does not check. The envelope is exact: every key,
// every type, every enum, no extra keys. `facts` and `state` are checked for
// their top-level keys (FACTS_KEYS, STATE_KEYS) and below that only as "JSON
// in which no string is longer than SNAPSHOT_TEXT_MAX" ($defs.json): their
// nested shapes are the types Facts and LearnerState in contracts/engine.ts,
// which are large and change with the policy, and are not restated here. A
// string cut to the limit is accompanied by `<key>Truncated: true`.
//
// Plan 012, unit G11: one OPTIONAL top-level key, `claims` (SNAPSHOT_OPTIONAL_FIELDS),
// present only when the snapshot is taken with a claim table. Its schema is
// EXACT all the way down, with wildfire's claim, move, edge and triad ids as
// enums (claims/snapshot-part.ts claimsPartSchema); its definitions are the
// `claims-*` entries of `$defs`.
import {
  ASSISTANCE_STATES,
  ENGINE_TARGET_IDS,
  IDEA_TARGET_IDS,
  GRAPH_SERIES,
  INQUIRY_TYPES,
  INTENT_NAMES,
  LADDER_RUNGS,
  SNAPSHOT_RECENT_MAX,
  SNAPSHOT_TEXT_MAX,
  SNAPSHOT_VERSION,
  SOURCES,
  WILDFIRE_CLAIM_MAP,
  WILDFIRE_CLAIM_PATHS,
} from "@hazbot/contracts";
import { claimsPartSchema } from "../../claims/snapshot-part";

type Json = Record<string, unknown>;

export const FACTS_KEYS = [
  "rung",
  "targetVariable",
  "runs",
  "abandoned",
  "inProgress",
  "codes",
  "coverage",
  "view",
  "supports",
  "elicitations",
  "thinking",
] as const;
export const STATE_KEYS = ["rung", "inquiry", "targetVariable", "process", "reasoning", "claim", "noticing", "help", "evidence"] as const;

const rungs = LADDER_RUNGS.map((r) => r.rung);
const nullable = (s: Json): Json => ({ anyOf: [{ type: "null" }, s] });
const ref = (name: string): Json => ({ $ref: `#/$defs/${name}` });
const obj = (required: readonly string[], properties: Record<string, Json>): Json => ({
  type: "object",
  required: [...required],
  additionalProperties: false,
  properties,
});
const keyed = (keys: readonly string[]): Json => obj(keys, Object.fromEntries(keys.map((k) => [k, ref("json")])));

// Plan 009, unit M1: the learner state's optional `ideas` (plan 007, T4),
// carried only when the snapshot is taken with a statement table. Checked
// EXACTLY, unlike the rest of the state: per node a status and, when
// observed, items whose only strings are the page's rung id and an approved
// statement's id. So no student's words can be in it.
const IDEA_ITEM_BASE = {
  seq: { type: "integer", minimum: 1 },
  page: { type: ["string", "null"], maxLength: SNAPSHOT_TEXT_MAX },
  assistance: { enum: [...ASSISTANCE_STATES] },
};
const IDEAS_SCHEMA: Json = {
  type: "object",
  additionalProperties: {
    anyOf: [
      obj(["status"], { status: { const: "not-observed" } }),
      obj(["status", "items"], {
        status: { const: "observed" },
        items: {
          type: "array",
          items: {
            anyOf: [
              obj(["seq", "page", "assistance", "kind", "polarity", "statementId"], {
                ...IDEA_ITEM_BASE,
                kind: { const: "response" },
                polarity: { enum: ["supports", "refutes", "prediction", "opinion"] }, // plan 012 G15: `opinion`
                statementId: { enum: [...IDEA_TARGET_IDS] },
              }),
              obj(["seq", "page", "assistance", "kind", "polarity"], { ...IDEA_ITEM_BASE, kind: { const: "shown-by" }, polarity: { const: "neither" } }),
            ],
          },
        },
      }),
    ],
  },
};

export interface SnapshotField {
  readonly key: string;
  readonly schema: Json;
  readonly doc: string;
}

// Every top-level key of an EngineSnapshot, in the order the builder writes
// them. All are required. `doc` is the field-by-field description that
// docs/completion/E8.md repeats.
export const SNAPSHOT_FIELDS: readonly SnapshotField[] = [
  { key: "schemaVersion", schema: { const: SNAPSHOT_VERSION }, doc: "The snapshot's version. Bumped when a field is removed or changes meaning." },
  { key: "takenAt", schema: { type: "integer", minimum: 0 }, doc: "The record's clock (ms since the epoch) when the snapshot was taken." },
  {
    key: "page",
    schema: obj(["rung", "inquiry", "supported"], {
      rung: { type: ["string", "null"], maxLength: SNAPSHOT_TEXT_MAX },
      inquiry: nullable({ enum: [...INQUIRY_TYPES] }),
      supported: { type: "boolean" },
    }),
    doc: "The page: its simulation rung id (a2p3 is the drought page, a2p5 the terrain page), its inquiry type, and whether the causal policy supports it. Facts and state are null when it does not.",
  },
  { key: "facts", schema: nullable(keyed(FACTS_KEYS)), doc: "The facts the policy reads (type Facts): completed runs and how each was set up, whether each was a fair test, the graph, supports given, questions asked, the thinking box. Null on an unsupported page." },
  {
    key: "state",
    schema: nullable(obj(STATE_KEYS, { ...Object.fromEntries(STATE_KEYS.map((k) => [k, ref("json")])), ideas: IDEAS_SCHEMA })),
    doc: "The learner state (type LearnerState): process, reasoning, the current claim, what has been noticed, help received. No score or level anywhere. Null on an unsupported page. With a statement table (plan 009, M1) also `ideas`: per idea node, not observed or the items observed (seq, page, assistance, kind, polarity, statement id), never a student's words.",
  },
  {
    key: "budget",
    schema: obj(["interventionsRemaining", "interventionsStarted", "maxInterventions", "minQuietIntervalMs", "lastEpisodeEndedAt", "runInProgress"], {
      interventionsRemaining: { type: "integer", minimum: 0 },
      interventionsStarted: { type: "integer", minimum: 0 },
      maxInterventions: { type: "integer", minimum: 0 },
      minQuietIntervalMs: { type: "integer", minimum: 0 },
      lastEpisodeEndedAt: { type: ["integer", "null"], minimum: 0 },
      runInProgress: { type: "boolean" },
    }),
    doc: "What is left of the page visit's budget (episodes started plus questions asked), the limit, the quiet interval a start must wait after an episode, when the last episode ended, and whether a run is in progress (only rungs 1 and 2 are allowed during a run).",
  },
  {
    key: "openEpisode",
    schema: nullable(
      obj(["id", "intent", "target", "source", "startRung", "ceiling", "rung", "phase"], {
        id: { type: "integer", minimum: 1 },
        intent: { enum: [...INTENT_NAMES] },
        target: { enum: [...ENGINE_TARGET_IDS] },
        source: { enum: [...SOURCES] },
        startRung: { enum: rungs },
        ceiling: { enum: rungs },
        rung: { enum: [...rungs, null] },
        phase: { enum: ["realising", "waiting", "ended"] },
      }),
    ),
    doc: "The ladder episode that is open now (a proposal while one is open is refused `episode-open`), or null.",
  },
  { key: "openQuestion", schema: { type: ["string", "null"], maxLength: SNAPSHOT_TEXT_MAX }, doc: "The id of the question card that is open, or null." },
  {
    key: "recentDecisions",
    schema: {
      type: "array",
      maxItems: SNAPSHOT_RECENT_MAX,
      items: obj(["seq", "kind", "intent", "target", "ladderRung", "source", "reason"], {
        seq: { type: "integer", minimum: 1 },
        kind: { enum: ["support", "refused", "question"] },
        intent: { type: ["string", "null"], maxLength: SNAPSHOT_TEXT_MAX },
        target: { type: ["string", "null"], maxLength: SNAPSHOT_TEXT_MAX },
        ladderRung: { enum: [...rungs, null] },
        source: { enum: [...SOURCES, null] },
        reason: { type: ["string", "null"], maxLength: SNAPSHOT_TEXT_MAX },
      }),
    },
    doc: `The last ${SNAPSHOT_RECENT_MAX} decisions on this page, oldest first: ladder supports (one per rung), refusals with their reason, questions asked. Holds no text of anyone's.`,
  },
  {
    key: "menu",
    schema: obj(["intents", "targets", "rungs", "series"], {
      intents: { type: "array", items: { enum: [...INTENT_NAMES] } },
      targets: { type: "array", items: { enum: [...ENGINE_TARGET_IDS] } },
      rungs: { type: "array", items: { enum: rungs } },
      series: { type: "array", items: { enum: [...GRAPH_SERIES] } },
    }),
    doc: "The closed menu a proposal may name: intents, targets, ladder rungs, graph series.",
  },
  { key: "truncatedPaths", schema: { type: "array", items: { type: "string", maxLength: SNAPSHOT_TEXT_MAX } }, doc: "JSON paths of strings cut to 280 characters; each has `<key>Truncated: true` beside it. Empty when nothing was cut." },
];

// Plan 012, unit G11: keys written only when the snapshot is taken with a
// claim table, after every key of SNAPSHOT_FIELDS. Never required.
const CLAIMS_PART = claimsPartSchema({ map: WILDFIRE_CLAIM_MAP, paths: WILDFIRE_CLAIM_PATHS });
export const SNAPSHOT_OPTIONAL_FIELDS: readonly SnapshotField[] = [
  {
    key: "claims",
    schema: CLAIMS_PART.schema,
    doc: "Plan 012, G11, only with a claim table: per claim the four headings (predicted, produced, consulted, stated) with their pieces as ids, seqs and setting values; the experiences; what is within reach on this page and why each other claim is not; and, for each claim within reach that the caller names in menusFor (plan 012, G12; none named, none carried), the menu of moves, least help first, with what each would feed and why any cannot be used now. Never a choice, never a student's words.",
  },
];

export function buildSnapshotSchema(): Json {
  return {
    $schema: "https://json-schema.org/draft/2020-12/schema",
    $id: "hazbot-engine-snapshot.schema.json",
    title: "Hazbot engine snapshot",
    ...obj(
      SNAPSHOT_FIELDS.map((f) => f.key),
      Object.fromEntries([...SNAPSHOT_FIELDS, ...SNAPSHOT_OPTIONAL_FIELDS].map((f) => [f.key, f.schema])),
    ),
    $defs: {
      // JSON in which no string is longer than the text limit.
      json: {
        anyOf: [
          { type: "string", maxLength: SNAPSHOT_TEXT_MAX },
          { type: ["number", "boolean", "null"] },
          { type: "array", items: ref("json") },
          { type: "object", additionalProperties: ref("json") },
        ],
      },
      ...CLAIMS_PART.defs,
    },
  };
}
