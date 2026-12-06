// The JSON Schema (draft 2020-12) of FloodSnapshot (plan 011, unit F4),
// generated from the table below the way engine/external/snapshot-schema.ts
// generates wildfire's. snapshot.schema.json beside this file is
// buildFloodSnapshotSchema() written out; snapshot.test.ts keeps them equal
// and validates built snapshots against it with wildfire's own checker
// (engine/external/schema-check.ts).
//
// To change the shape: change FloodSnapshot (packages/contracts/src/sims/
// flood-snapshot.ts) or FloodFacts, the builder (snapshot.ts) and this table
// together, then regenerate:
//   cd apps/activity && HAZBOT_WRITE_SCHEMA=1 npx vitest run src/sims/flooding-model/facts/snapshot.test.ts
//
// Unlike wildfire's schema, which checks `facts` and `state` only for their
// top-level keys, this one is EXACT all the way down: every object lists its
// keys and allows no other (`additionalProperties: false`). So a field the
// builder does not write (a student's typed text, a session id) fails it
// wherever it is added. The only optional keys are the table's own optional
// fields and the `<key>Truncated: true` markers beside authored texts that may
// be cut to SNAPSHOT_TEXT_MAX. Every string has `maxLength: SNAPSHOT_TEXT_MAX`.
//
// Plan 012, unit G11: one OPTIONAL top-level key, `claims`
// (FLOOD_SNAPSHOT_OPTIONAL_FIELDS), present only when the caller supplies
// flood's claim table; exact all the way down, with flood's claim, move, edge
// and triad ids as enums (claims/snapshot-part.ts); its definitions are the
// `claims-*` entries of `$defs`.
import {
  ASSISTANCE_STATES,
  FLOOD_IDEA_TARGET_IDS,
  FLOOD_PAGE_IDS,
  FLOOD_PAGE_SETTING_IDS,
  FLOOD_SETTING_ORDER,
  FLOOD_SNAPSHOT_SCHEMA_ID,
  FLOOD_SNAPSHOT_VERSION,
  FLOOD_STATEMENT_IDS,
  IDEA_NODE_KINDS,
  SNAPSHOT_TEXT_MAX,
  STATEMENT_RESPONSES,
  FLOOD_CLAIM_MAP,
  FLOOD_CLAIM_PATHS,
  FLOOD_SEEN_ENOUGH_CONDITIONS,
  FLOOD_SEEN_ENOUGH_HOW,
} from "@hazbot/contracts";
import { claimTiersPartSchema, claimsPartSchema } from "../../../claims/snapshot-part";

type Json = Record<string, unknown>;

const nullable = (s: Json): Json => ({ anyOf: [{ type: "null" }, s] });
const ref = (name: string): Json => ({ $ref: `#/$defs/${name}` });
const arr = (items: Json): Json => ({ type: "array", items });
const str: Json = { type: "string", maxLength: SNAPSHOT_TEXT_MAX };
const strOrNull: Json = { type: ["string", "null"], maxLength: SNAPSHOT_TEXT_MAX };
const num: Json = { type: "number" };
const numOrNull: Json = { type: ["number", "null"] };
const int: Json = { type: "integer", minimum: 0 };
const intOrNull: Json = { type: ["integer", "null"], minimum: 0 };
const seq: Json = { type: "integer", minimum: 1 };
const seqOrNull: Json = { type: ["integer", "null"], minimum: 1 };
const bool: Json = { type: "boolean" };
const oneOf = (values: readonly unknown[]): Json => ({ enum: [...values] });

// An exact object: `required` keys, then `optional` keys, nothing else. Each key
// in `texts` (an authored text that may be cut) may carry `<key>Truncated: true`.
const obj = (required: Record<string, Json>, optional: Record<string, Json> = {}, texts: readonly string[] = []): Json => ({
  type: "object",
  required: Object.keys(required),
  additionalProperties: false,
  properties: { ...required, ...optional, ...Object.fromEntries(texts.map((k) => [`${k}Truncated`, { const: true }])) },
});

const SETTING = oneOf(FLOOD_PAGE_SETTING_IDS);
const ORDERED_SETTING = oneOf(["rain-amount", "starting-water-level", "time-period"]);
const DIRECTION = oneOf(["more", "less", null]);
const AT = oneOf([true, false, "unknown"]);

// ---- FloodFacts, exactly.

const DEFS: Record<string, Json> = {
  leveePosition: obj({ segmentIndex: numOrNull, x: numOrNull, y: numOrNull }),
  settings: obj({
    "rain-amount": strOrNull,
    "storm-length": numOrNull,
    "starting-water-level": strOrNull,
    "time-period": strOrNull,
    levees: arr(ref("leveePosition")),
  }),
  leveeSet: obj({ count: int, positions: arr(ref("leveePosition")) }),
  difference: {
    anyOf: [
      obj({ setting: ORDERED_SETTING, from: strOrNull, to: strOrNull, direction: DIRECTION }),
      obj({ setting: { const: "storm-length" }, from: numOrNull, to: numOrNull, direction: DIRECTION }),
      obj({ setting: { const: "levees" }, from: ref("leveeSet"), to: ref("leveeSet"), direction: { type: "null" } }),
    ],
  },
  run: obj({
    run: seq,
    startedSeq: seq,
    endedSeq: seq,
    settings: ref("settings"),
    leveesAddedDuringRun: arr(ref("leveePosition")),
    leveeEventSeqsDuringRun: arr(seq),
    differsFromPrevious: nullable(arr(ref("difference"))),
    repeatOfPrevious: bool,
    identicalInARow: seq,
    outcome: obj({
      endedAtDay: numOrNull,
      floodAreaAcresAtEnd: numOrNull,
      gauges: arr(obj({ gaugeIndex: numOrNull, riverDepthAtStart: numOrNull, riverDepthAtEnd: numOrNull })),
      // Plan 011, F7: the run's time course where the record holds one (ref
      // "timeCourse": the derived facts only, never the series itself).
      timeCourse: { anyOf: [obj({ inRecord: { const: false }, reason: str }, {}, ["reason"]), ref("timeCourse")] },
    }),
  }),
  timeCourse: obj({
    inRecord: { const: true },
    entrySeq: seq,
    points: seq,
    holes: int,
    nonFinite: int,
    peakAcres: intOrNull,
    peakHour: intOrNull,
    peakDay: numOrNull,
    hoursFlooded: int,
    daysFlooded: num,
    firstFloodedHour: intOrNull,
    firstFloodedDay: numOrNull,
    lastFloodedHour: intOrNull,
    lastFloodedDay: numOrNull,
    gauges: arr(obj({ gaugeIndex: int, peakFeet: numOrNull, peakHour: intOrNull, peakDay: numOrNull })),
    comparedWithPrevious: nullable(
      obj({
        run: seq,
        same: bool,
        differences: arr({
          anyOf: [
            obj({ quantity: { const: "peak-acres" }, from: int, to: int, direction: oneOf(["higher", "lower"]) }),
            obj({ quantity: { const: "hours-flooded" }, from: int, to: int, direction: oneOf(["longer", "shorter"]) }),
          ],
        }),
      }),
    ),
  }),
  abandoned: obj({ startedSeq: seq, endedSeq: seq, endedBy: str, settings: ref("settings") }),
  coverage: obj({
    pageInTable: bool,
    targets: arr(SETTING),
    settings: arr({
      anyOf: [
        obj({ setting: ORDERED_SETTING, isTarget: bool, used: arr(str), offered: nullable(arr(str)) }),
        obj({
          setting: { const: "storm-length" },
          isTarget: bool,
          usedDays: arr(num),
          offered: nullable(arr(obj({ word: oneOf(FLOOD_SETTING_ORDER["storm-length"]), days: numOrNull }))),
        }),
        obj({ setting: { const: "levees" }, isTarget: bool, countsUsed: arr(int), available: { type: ["boolean", "null"] }, max: { type: ["integer", "null"], minimum: 0 } }),
      ],
    }),
    oneSettingChanged: arr(obj({ run: seq, change: ref("difference") })),
    severalSettingsChanged: arr(obj({ run: seq, settings: arr(SETTING) })),
    prescribed: nullable(
      obj({
        settings: arr(SETTING),
        runs: arr(
          obj({
            run: seq,
            at: AT,
            bySetting: arr(
              obj(
                { setting: SETTING, prescribedValues: arr(str), ran: { type: ["string", "number", "null"], maxLength: SNAPSHOT_TEXT_MAX }, at: AT },
                { prescribedDays: arr(numOrNull), prescribedLeveeCount: int },
              ),
            ),
          }),
        ),
        runsAt: arr(seq),
        runsUnknown: arr(seq),
      }),
    ),
    comparison: nullable({
      anyOf: [obj({ with: { const: "runs" } }), obj({ with: { const: "a-given-picture" }, inRecord: { const: false }, reason: str }, {}, ["reason"])],
    }),
  }),
  consulted: obj({
    kind: oneOf(["graph-tab", "gauge-tab", "time-slider", "map-layer", "places-layer", "points-of-interest-layer", "levee-mode", "pause-mid-run"]),
    which: strOrNull,
    firstSeq: seq,
    seqs: arr(seq),
    followsRun: seqOrNull,
    whileRunOpenFromSeq: seqOrNull,
  }),
};

const FACTS_SCHEMA: Json = obj({
  sim: { const: "flooding-model" },
  page: str,
  pageId: nullable(oneOf(FLOOD_PAGE_IDS)),
  runs: arr(ref("run")),
  abandoned: arr(ref("abandoned")),
  inProgress: nullable(obj({ startedSeq: seq, settings: ref("settings") })),
  coverage: ref("coverage"),
  consulted: arr(ref("consulted")),
  thinking: obj({ versionSeqs: arr(seq), latestSeq: seqOrNull, latestVersion: seqOrNull }),
  notObservable: arr(obj({ what: str, reason: str }, {}, ["reason"])),
});

// ---- The page's row (FLOOD_PAGE_TABLE without askSources).

const PAGE_ROW_SCHEMA: Json = obj(
  {
    id: oneOf(FLOOD_PAGE_IDS),
    title: str,
    asks: str,
    targets: arr(SETTING),
    prescribed: arr(obj({ setting: SETTING, values: arr(str), source: str }, { days: arr(numOrNull), leveeCount: int })),
    offered: obj({
      "rain-amount": arr(oneOf(FLOOD_SETTING_ORDER["rain-amount"])),
      "storm-length": arr(oneOf(FLOOD_SETTING_ORDER["storm-length"])),
      "starting-water-level": arr(oneOf(FLOOD_SETTING_ORDER["starting-water-level"])),
      "time-period": arr(oneOf(FLOOD_SETTING_ORDER["time-period"])),
    }),
    leveesAvailable: bool,
    leveesMax: int,
    displays: arr(oneOf(["maps", "graph", "gauge1", "gauge2", "gauge3"])),
    comparesWith: oneOf(["runs", "a-given-picture"]),
    inquiry: oneOf(["causal", "forecasting", "mitigation"]),
    flags: arr(
      obj(
        {
          kind: oneOf(["disagreement", "unknown", "note"]),
          field: oneOf(["asks", "targets", "prescribed", "offered", "leveesAvailable", "displays", "comparesWith", "inquiry"]),
          text: str,
        },
        {},
        ["text"],
      ),
    ),
  },
  {},
  ["asks"],
);

// ---- The idea state (as wildfire's snapshot checks it, with flood's ids).

const IDEA_ITEM_BASE = { seq, page: strOrNull, assistance: oneOf(ASSISTANCE_STATES) };
const IDEAS_SCHEMA: Json = {
  type: "object",
  additionalProperties: {
    anyOf: [
      obj({ status: { const: "not-observed" } }),
      obj({
        status: { const: "observed" },
        items: arr({
          anyOf: [
            obj({ ...IDEA_ITEM_BASE, kind: { const: "response" }, polarity: oneOf(["supports", "refutes", "prediction", "opinion"]), statementId: oneOf(FLOOD_IDEA_TARGET_IDS) }),
            obj({ ...IDEA_ITEM_BASE, kind: { const: "shown-by" }, polarity: { const: "neither" } }),
          ],
        }),
      }),
    ],
  },
};

const STATEMENT_SCHEMA: Json = obj({
  id: oneOf(FLOOD_STATEMENT_IDS),
  nodeId: str,
  nodeKind: oneOf(IDEA_NODE_KINDS),
  claim: strOrNull,
  about: strOrNull,
  responses: arr(oneOf(STATEMENT_RESPONSES)),
  posed: bool,
  answered: bool,
  posedSeqs: arr(seq),
  answers: arr(
    obj({
      seq,
      posedSeq: seq,
      response: oneOf(STATEMENT_RESPONSES),
      assistance: oneOf(ASSISTANCE_STATES),
      citedRuns: arr(seq),
      prediction: bool,
    }),
  ),
});

export interface FloodSnapshotField {
  readonly key: string;
  readonly schema: Json;
  readonly doc: string;
}

// Every top-level key of a FloodSnapshot, in the order the builder writes them.
// All are required.
export const FLOOD_SNAPSHOT_FIELDS: readonly FloodSnapshotField[] = [
  { key: "schema", schema: { const: FLOOD_SNAPSHOT_SCHEMA_ID }, doc: "The schema's id: this file's name." },
  { key: "schemaVersion", schema: { const: FLOOD_SNAPSHOT_VERSION }, doc: "The flood snapshot's version. Bumped when a field is removed or changes meaning." },
  { key: "sim", schema: { const: "flooding-model" }, doc: "The simulation." },
  { key: "page", schema: str, doc: "The page id (an entry's rung) the snapshot is of; only its entries are read for facts, ideas and statements." },
  { key: "throughSeq", schema: seqOrNull, doc: "The seq of the last record entry read; null for an empty record." },
  { key: "pageRow", schema: nullable(PAGE_ROW_SCHEMA), doc: "The page's row of FLOOD_PAGE_TABLE (unit F1) without its source quotes: what it asks, targets, prescribed values (a fact, D5), offered values, levees, displays, the comparison, inquiry type, flags. Null for a page not in the table." },
  { key: "facts", schema: FACTS_SCHEMA, doc: "deriveFloodFacts(entries, page) (unit F3): runs, abandoned and open runs, coverage, displays consulted, what the record cannot show. Unit F7: a run whose time course the record holds carries the facts derived from it (peak, days flooded, gauge peaks, the comparison with the previous run); the hourly series itself is never in the snapshot." },
  { key: "ideas", schema: IDEAS_SCHEMA, doc: "Plan 007's idea state with the flood table, from this page's statement answers (C13's floodIdeas): per node, not observed, or items (seq, page, assistance, kind, polarity, statement id). Never a student's words." },
  { key: "statements", schema: arr(STATEMENT_SCHEMA), doc: "Every approved flood statement of the page, in the table's order, unranked (D11): id, node, kind, allowed responses, whether posed and answered on this page, the posings' seqs and each answer (seq, posing, response, assistance, runs cited, whether it carries a prediction). No statement words, no prediction text." },
  {
    key: "conditions",
    schema: obj({
      runOpen: bool,
      runCompletedInRecord: bool,
      posingAwaitingAnswer: nullable(obj({ statementId: oneOf(FLOOD_STATEMENT_IDS), posedSeq: seq })),
    }),
    doc: "Plain facts a poser must respect, read over the whole record as the page's posing rules read them: a run is open; a run has been completed; the latest posing on the page has no answer yet.",
  },
  { key: "truncatedPaths", schema: arr(str), doc: "JSON paths of strings cut to 280 characters; each has `<key>Truncated: true` beside it. Empty when nothing was cut." },
];

// Plan 018, unit F2: the `seenEnough` part (written only with `tiers: true`).
const CONDITION = oneOf(FLOOD_SEEN_ENOUGH_CONDITIONS);
const FLOOD_CLAIM_IDS = FLOOD_CLAIM_MAP.claims.map((c) => c.id);
const SEEN_ENOUGH_DEFS: Record<string, Json> = {
  "seenEnough-read": obj({
    seq,
    courseSeq: seq,
    startedSeq: seq,
    how: oneOf(FLOOD_SEEN_ENOUGH_HOW),
    hour: int,
    staleHours: intOrNull,
    conditions: arr(CONDITION),
  }),
  "seenEnough-moment": obj({
    claim: oneOf(FLOOD_CLAIM_IDS),
    condition: CONDITION,
    startedSeq: seq,
    run: seqOrNull,
    seq,
    courseSeq: seq,
    hour: int,
    how: oneOf(FLOOD_SEEN_ENOUGH_HOW),
    staleHours: intOrNull,
    with: arr(seq),
  }),
  "seenEnough-visit": obj({ enteredSeq: seq, leftSeq: seqOrNull, runsStarted: int, displayOpened: bool, settingTouched: bool }),
  "seenEnough-leftOpen": obj({ leftSeq: seq, startedSeq: seq, paused: bool, conditionsMet: arr(CONDITION) }),
};
const SEEN_ENOUGH_PART: Json = obj({
  reads: arr(ref("seenEnough-read")),
  moments: arr(ref("seenEnough-moment")),
  visits: arr(ref("seenEnough-visit")),
  leftOpen: arr(ref("seenEnough-leftOpen")),
});

// Plan 012, unit G11: keys written only when the caller supplies flood's claim
// table, after every key of FLOOD_SNAPSHOT_FIELDS. Never required.
const CLAIMS_PART = claimsPartSchema({ map: FLOOD_CLAIM_MAP, paths: FLOOD_CLAIM_PATHS });
export const FLOOD_SNAPSHOT_OPTIONAL_FIELDS: readonly FloodSnapshotField[] = [
  {
    key: "claims",
    schema: CLAIMS_PART.schema,
    doc: "Plan 012, G11, only with flood's claim table: per claim the four headings with their pieces as ids, seqs and setting values; the experiences; what is within reach on this page and why each other claim is not; and, for each claim within reach that the caller names in menusFor (plan 012, G12; none named, none carried), the menu of moves, least help first. Flood has no proposer: nothing carries out a pick from it.",
  },
];

// Plan 018, unit F4: the `claimTiers` part (claims/snapshot-part.ts), only
// with `claimTiers: true`; its definitions are the `claimTiers-*` entries.
const CLAIM_TIERS_PART = claimTiersPartSchema();

// Plan 018, unit F2: the key written only with the option `tiers: true`, after
// every other key. It is not in snapshot.schema.json: with the option off the
// facts schema keeps its bytes (the plan's "Amendment 2026-12-05 (M0 and F2)",
// item 5). buildFloodSnapshotSchema({ tiers: true }) adds it, with its $defs;
// that schema is snapshot.tiers.schema.json beside this file.
export const FLOOD_SNAPSHOT_TIERS_FIELDS: readonly FloodSnapshotField[] = [
  {
    key: "seenEnough",
    schema: SEEN_ENOUGH_PART,
    doc: "Plan 018, F2, only with the option tiers: true: each series of a run on this page that the record holds (natural end, pause, or kept until a cut, with how many hours a kept series lagged the cut) and the seen-enough conditions it meets; each claim's seen-enough moment per run (claim, condition, run, the read's seq and hour, how, the other run of a pair); each visit to the page (runs started, a display opened, a setting touched); each run left open at a leave. Seqs, hours, counts, ids and booleans.",
  },
];

export const FLOOD_SNAPSHOT_TIERS_SCHEMA_ID = "hazbot-flood-snapshot.tiers.schema.json";

// Plan 018, unit F4: the key written only with the option `claimTiers: true`,
// after every other key. Not in snapshot.schema.json nor in
// snapshot.tiers.schema.json (unit F2's seen-enough.test.ts pins that the tiers
// schema adds `seenEnough` alone). buildFloodSnapshotSchema({ claimTiers: true })
// has every optional key (`claims`, `seenEnough`, `claimTiers`) and the
// `claimTiers-*` definitions; that schema is snapshot.claim-tiers.schema.json.
export const FLOOD_SNAPSHOT_CLAIM_TIERS_FIELDS: readonly FloodSnapshotField[] = [
  {
    key: "claimTiers",
    schema: CLAIM_TIERS_PART.schema,
    doc: "Plan 018, F4, only with the option claimTiers: true: per flood claim its kind (the claim-kinds table), its stance history (each answer with its posing, response, cited runs or no-evidence reason, assistance stamp, the stance it revises and its rationale entries by seq and version, never their words), its evidence by tier (exposed, attended, attested, cited does not match exposed, stated with nothing behind it) and its position on the claim-testing path on this page (P0 to P6, or stated with nothing behind it). No score, no level, no verdict.",
  },
];

export const FLOOD_SNAPSHOT_CLAIM_TIERS_SCHEMA_ID = "hazbot-flood-snapshot.claim-tiers.schema.json";

export function buildFloodSnapshotSchema(options?: { readonly tiers?: boolean; readonly claimTiers?: boolean }): Json {
  // Plan 018, F4: `claimTiers` is the tiers schema plus the `claimTiers` key.
  if (options?.claimTiers === true) {
    const base = buildFloodSnapshotSchema({ tiers: true });
    const optional = [...FLOOD_SNAPSHOT_OPTIONAL_FIELDS, ...FLOOD_SNAPSHOT_TIERS_FIELDS, ...FLOOD_SNAPSHOT_CLAIM_TIERS_FIELDS];
    return {
      $schema: base.$schema,
      $id: FLOOD_SNAPSHOT_CLAIM_TIERS_SCHEMA_ID,
      title: "Hazbot flood snapshot, with tiers and claim tiers",
      ...obj(
        Object.fromEntries(FLOOD_SNAPSHOT_FIELDS.map((f) => [f.key, f.schema])),
        Object.fromEntries(optional.map((f) => [f.key, f.schema])),
      ),
      $defs: { ...(base.$defs as Json), ...CLAIM_TIERS_PART.defs },
    };
  }
  const tiers = options?.tiers === true;
  const optional = tiers ? [...FLOOD_SNAPSHOT_OPTIONAL_FIELDS, ...FLOOD_SNAPSHOT_TIERS_FIELDS] : FLOOD_SNAPSHOT_OPTIONAL_FIELDS;
  return {
    $schema: "https://json-schema.org/draft/2020-12/schema",
    // Plan 018, F2 review: the tiers schema has its own $id, so the two schemas
    // never claim one identifier.
    $id: tiers ? FLOOD_SNAPSHOT_TIERS_SCHEMA_ID : FLOOD_SNAPSHOT_SCHEMA_ID,
    title: tiers ? "Hazbot flood snapshot, with tiers" : "Hazbot flood snapshot",
    ...obj(
      Object.fromEntries(FLOOD_SNAPSHOT_FIELDS.map((f) => [f.key, f.schema])),
      Object.fromEntries(optional.map((f) => [f.key, f.schema])),
    ),
    $defs: tiers ? { ...DEFS, ...CLAIMS_PART.defs, ...SEEN_ENOUGH_DEFS } : { ...DEFS, ...CLAIMS_PART.defs },
  };
}
