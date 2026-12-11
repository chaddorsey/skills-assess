// The Evolution Readiness saved-runs member (plan 025, unit RP6; features/run-record.ts; evidence/run-record.ts
// `SimRunRecord`): the shell's episode record (sim-host `erRunHook`, `packErRun`, `unpackErRun`; what the record holds
// is written in `./shell/record.js`), whether a run read at a save is reproducible (K11 from `./incarnations.json`,
// then the Lab's checks adapted), the digest of the model state, the viewer's model time per tick (K13), the card's
// lines (BG2) and the replay view (`./replay-view.ts`). Modelled on the Lab's (`../lab/run-record.ts`).
//
// Decisions, each documented where it is made below:
//  - reproducibility: K11 first (the incarnation's `replay` in incarnations.json must be "exact"; for an episode that
//    began at a Reset, `replayAfterReset` too, BG8), then the Lab's order of plan 005's reasons.
//  - digest: sha-256 of a canonical JSON of the model state WITHOUT `running`.
//  - replayQuery: the page's parameters as saved with `seed=<record.seed>` set (replacing any seed they carry).
//  - card: setup and outcome lines from a state reading carried in the entry data, when there is one (BG2, BG3);
//    draft rows W16-* of docs/pedagogy/store/authored/scaffold-wording-evo.json, shown only with drafts=1 (K14).
//  - BG1's titles are NOT here: the shelf makes every card's title in shared code (features/saved-runs.ts runTitle,
//    momentTitle) and the member has no title hook. The draft rows W16-title-stopped and W16-title-run are written
//    and read by nothing yet.
import { EVO_SCAFFOLD_WORDS, type ScaffoldWordRow } from "@hazbot/contracts";
import type { ErModelState, ErRunInput, ErRunRead, ErRunRecord, PackedErRunRecord } from "@hazbot/sim-host/sims/evolution-readiness";
import { ER_RECORD_FORMAT, erHashCount, packErRun, toErModelState, unpackErRun } from "@hazbot/sim-host/sims/evolution-readiness";
import { pageSearch } from "../../defaults";
import { NOT_REPRODUCIBLE, REPLAY_PIECE_FORMAT, type Reproducibility } from "../../evidence/saved";
import type { RunFacts, RunPieceCommon, SimRunRecord } from "../../evidence/run-record";
import incarnations from "./incarnations.json";
import { erReplayView } from "./replay-view";

// An Evolution Readiness `replay` piece: the packed record and the common fields. The common `build` (the page's, read
// by the hook at the save) stands for the record's own (the same ErLog.BUILD; the record's may be null, the piece's
// never is: a piece is made only for a reproducible read, which needs the build).
export interface ErReplayPiece extends Omit<PackedErRunRecord, "build">, RunPieceCommon {}

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === "object" && x !== null && !Array.isArray(x);
const isText = (x: unknown): x is string => typeof x === "string" && x.length > 0;
const uint32 = (x: unknown): x is number => Number.isInteger(x) && (x as number) >= 0 && (x as number) <= 0xffffffff;
const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);
const no = (reason: string): Reproducibility => ({ reproducible: false, reason });

// ---- K11 and BG8: what the determinism gate measured, per incarnation --------------------------------------------

// The reasons of K11 (this simulation's own; evidence/saved.ts NOT_REPRODUCIBLE holds plan 005's, which this file does
// not change).
export const ER_NOT_REPRODUCIBLE = {
  notMeasured: "replay was not measured for this model",
  none: "this model's runs do not replay exactly",
  afterResetNotMeasured: "replay after a reset was not measured for this model",
  afterResetNone: "this model's runs do not replay exactly after a reset",
} as const;

export type ErReplayResult = "exact" | "none" | null;
export interface ErReplayStatus {
  // `replay` of incarnations.json; null when absent or not one of the two words.
  readonly replay: ErReplayResult;
  // `replayAfterReset` (BG8; `afterReset` is read too, the plan's own spelling in BG8); null as above.
  readonly afterReset: ErReplayResult;
}

const resultOf = (x: unknown): ErReplayResult => (x === "exact" || x === "none" ? x : null);

// Unit RP4 adds `replay: "exact"|"none"` (and `replayAfterReset`) to each incarnation of incarnations.json, with the
// evidence. Read loosely, so the lookup needs no change when the fields appear; until then every incarnation reads
// null (not measured) and no save is reproducible.
const MANIFEST = (incarnations as unknown as { readonly incarnations: readonly Record<string, unknown>[] }).incarnations;
export function erReplayStatus(model: string): ErReplayStatus {
  const i = MANIFEST.find((x) => x.id === model);
  return { replay: resultOf(i?.replay), afterReset: resultOf(i?.replayAfterReset ?? i?.afterReset) };
}

// ---- Reproducibility ---------------------------------------------------------------------------------------------

// Whether a run read at a save is reproducible, the first reason that applies:
//  1. no hook: the simulation keeps no record of its runs (plan 005 noHook);
//  2. no read: no run in this episode now (sim-host erRunHook's null; noRecord);
//  3. K11: the incarnation's `replay` is not "exact" (not measured, or "none"); BG8: for an episode that began at a
//     Reset (`start.via === "reset"`), its `replayAfterReset` is not "exact" (ER_NOT_REPRODUCIBLE);
//  4. the seed: a uint32 (seeds);
//  5. the run is this record's (otherRun): the page's `model=` (when the parameters carry one) is the record's model,
//     and the run's first ModelStarted was logged at a tick (`tick`, plan 025 K10, when the data carries one) not
//     after the record's last tick (a run from an earlier episode reads a record whose ticks restarted at a Reset);
//  6. the step list (steps): the record has its start (`start` and `startHash`, the episode's tick 0) and one hash per
//     `hashEvery` ticks (`hashes.length === floor(ticks / hashEvery)`);
//  7. every input within the episode, 0..ticks (inputs);
//  8. the page's parameters, the build, the model state's digest (params, build, state).
export function erReproducibility(f: RunFacts<ErRunRead>, status: (model: string) => ErReplayStatus = erReplayStatus): Reproducibility {
  if (f.run === "no-hook") return no(NOT_REPRODUCIBLE.noHook);
  const run = f.run;
  if (run === null) return no(NOT_REPRODUCIBLE.noRecord);
  const k11 = status(run.model);
  if (k11.replay !== "exact") return no(k11.replay === "none" ? ER_NOT_REPRODUCIBLE.none : ER_NOT_REPRODUCIBLE.notMeasured);
  if (run.start?.via === "reset" && k11.afterReset !== "exact") return no(k11.afterReset === "none" ? ER_NOT_REPRODUCIBLE.afterResetNone : ER_NOT_REPRODUCIBLE.afterResetNotMeasured);
  if (!uint32(run.seed)) return no(NOT_REPRODUCIBLE.seeds);
  const pageModel = isText(f.params) ? new URLSearchParams(f.params).get("model") : null;
  const started = isObj(f.started) ? f.started : {};
  if ((pageModel !== null && pageModel !== run.model) || (Number.isInteger(started.tick) && (started.tick as number) > run.ticks)) return no(NOT_REPRODUCIBLE.otherRun);
  if (run.start === null || !uint32(run.startHash) || !Number.isInteger(run.ticks) || run.hashes.length !== erHashCount(run)) return no(NOT_REPRODUCIBLE.steps);
  if (!run.inputs.every((i) => Number.isInteger(i.tick) && i.tick >= 0 && i.tick <= run.ticks)) return no(NOT_REPRODUCIBLE.inputs);
  if (!isText(f.params)) return no(NOT_REPRODUCIBLE.params);
  if (!isText(f.build)) return no(NOT_REPRODUCIBLE.build);
  if (typeof f.digest !== "string" || !/^[0-9a-f]{64}$/.test(f.digest)) return no(NOT_REPRODUCIBLE.state);
  return { reproducible: true, reason: null };
}

export function isErReplayPiece(x: unknown): x is ErReplayPiece {
  if (!isObj(x)) return false;
  return (
    x.pieceFormat === REPLAY_PIECE_FORMAT &&
    x.format === ER_RECORD_FORMAT &&
    isText(x.model) &&
    uint32(x.seed) &&
    typeof x.hashes === "string" &&
    Number.isInteger(x.ticks) &&
    Number.isInteger(x.hashEvery) &&
    Number.isInteger(x.episode) &&
    isObj(x.start) &&
    Array.isArray(x.inputs) &&
    uint32(x.startHash) &&
    isText(x.params) &&
    isText(x.build) &&
    typeof x.digest === "string" &&
    isObj(x.engine)
  );
}

// ---- The replay query --------------------------------------------------------------------------------------------

// The replay frame's query: the page's parameters as saved (`model=<id>`, and whatever else the live frame's URL held)
// with `seed=<record.seed>` set. The frame MUST open with the record's seed: the replayer (./shell/replay.js `load`)
// refuses a record whose seed is not the page's `hazbotRandom.seed`, and the live frame's URL carries no seed unless a
// review URL gave one (the shell then picks one and logs it in ModelLoaded). A seed the saved parameters already carry
// is replaced, never doubled. The replay view (./replay-view.ts) then appends `replayMode=true`.
export function erReplayQuery(params: string, piece: { readonly seed: number | null }): string {
  const q = new URLSearchParams(params);
  if (uint32(piece.seed)) q.set("seed", String(piece.seed));
  return q.toString();
}

// ---- The digest of the model state -------------------------------------------------------------------------------
// SHA-256 over the UTF-8 bytes of the canonical JSON (every object's keys sorted, as ./shell/run.js `canonical`) of
//   {format: "hazbot-er-state/1", model, date, season, counts, settings}
// i.e. `hazbotRun.modelState()` without `running`: a replay that reaches the same state while not "running" (the
// replayer steps the model itself, ./shell/replay.js) must digest equal to the live page that was running at the
// save. Counts by species and trait, the date, the season and the page controls' settings; no positions (those are in
// the record's hashes).

const ER_STATE_TAG = "hazbot-er-state/1";

function canonical(x: unknown): string {
  if (Array.isArray(x)) return `[${x.map(canonical).join(",")}]`;
  if (isObj(x)) return `{${Object.keys(x).sort().map((k) => `${JSON.stringify(k)}:${canonical(x[k])}`).join(",")}}`;
  return JSON.stringify(x);
}

export function erStateText(s: ErModelState): string {
  return canonical({ format: ER_STATE_TAG, model: s.model, date: s.date, season: s.season, counts: s.counts, settings: s.settings });
}

const hex = (buf: ArrayBuffer): string => Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");

export async function erDigestOf(state: unknown, subtle: SubtleCrypto = globalThis.crypto.subtle): Promise<string> {
  const s = toErModelState(state);
  if (!s) throw new Error("not an Evolution Readiness model state");
  return hex(await subtle.digest("SHA-256", new TextEncoder().encode(erStateText(s))));
}

// ---- Continuation ------------------------------------------------------------------------------------------------

// A record whose last input is a pointer move can see it replaced by a later move in the same tick (plan 025 K7,
// ./shell/record.js: one move per tick, the last). So `was`'s inputs are a prefix of `next`'s, except that `was`'s
// last input may be replaced at the same index by a move of the same tick.
const MOVES = new Set(["mousemove", "touchmove"]);
function inputsContinue(was: readonly ErRunInput[], next: readonly ErRunInput[]): boolean {
  if (next.length < was.length) return false;
  return was.every((w, i) => {
    if (same(w, next[i])) return true;
    const n = next[i]!;
    return i === was.length - 1 && MOVES.has(w.type) && MOVES.has(n.type) && w.tick === n.tick;
  });
}

// A later piece of the same run: the same model, seed, episode, start and start hash; `was`'s inputs and hashes are a
// prefix of `next`'s (inputs by the K7 rule above); `next` has at least as many ticks.
export function erContinues(was: ErReplayPiece, next: ErReplayPiece): boolean {
  if (next.model !== was.model || next.seed !== was.seed || next.episode !== was.episode || next.startHash !== was.startHash || !same(next.start, was.start)) return false;
  if (next.ticks < was.ticks || next.hashEvery !== was.hashEvery) return false;
  const a = unpackErRun(was);
  const b = unpackErRun(next);
  if (!a || !b) return false;
  return a.hashes.every((h, i) => b.hashes[i] === h) && inputsContinue(a.inputs, b.inputs);
}

// ---- K13: model time ---------------------------------------------------------------------------------------------

// A step is 54.5 ms of model time at the default speed (plan 025 K13; the models' own timers count seconds the same
// way, rabbit-controllable.coffee:135, hawk-controllable.coffee:189); in minutes.
export const ER_MS_PER_TICK = 54.5;
// The whole second of model time a tick ends in: floor(t * 54.5 / 1000), in integers (shell/log.js `secondOfTick`,
// the graph history's second; the two are held equal by run-record.test.ts).
export const erSecondOfTick = (tick: number): number => Math.floor((tick * 545) / 10000);
// Plan 028, unit SB (docs/completion/028-SB.md; docs/handoff/025-storyboard-for-evolution-readiness.md, "Known gaps",
// first route): the shared replay viewer counts a storyboard moment in HOURS of `tickMinutes` (features/replay.ts
// `hourOf`), and a whole Evolution Readiness run is well under one hour of model time, so every moment was hour 0. So
// this member's `tickMinutes` reads ONE MODEL SECOND AS ONE HOUR (60 "minutes"): the moment the viewer hands the
// storyboard is the model second (`erSecondOfTick`), the unit of the models' own line graphs ("Time (s)") and of the
// film's clock. The only other reader of these numbers is this member's `positionWords` (below), which converts them
// back, so the film's "m:ss of m:ss" is unchanged. The second route (the step conversion as a member option) changes
// the shared contract and was not taken (the brief: report it to plan 025's orchestrator first).
// Was: `(i * ER_MS_PER_TICK) / 60000`, real minutes.
export const ER_STORY_MINUTES_PER_SECOND = 60;
export const erTickMinutes = (record: { readonly ticks: number }): number[] =>
  Array.from({ length: record.ticks + 1 }, (_, i) => erSecondOfTick(i) * ER_STORY_MINUTES_PER_SECOND + (((i * 545) % 10000) / 10000) * ER_STORY_MINUTES_PER_SECOND);
// The model milliseconds of a `tickMinutes` value (the inverse of the reading above).
export const erMsOfStoryMinutes = (minutes: number): number => (minutes / ER_STORY_MINUTES_PER_SECOND) * 1000;

// ---- The replay instance's own record ----------------------------------------------------------------------------

// The replay frame's read (sim-host erRunHook in a replay frame: `hazbotReplay.read()`, ./shell/replay.js) did what
// the record says: the same ticks, hashes and start hash, no first difference and no reason to stop, and (when it lists
// them) the same inputs, each as recorded (its `skipped` mark, the replayer's skip rule for an input the browser fired
// itself, set aside).
export function erSameRecord(own: unknown, record: ErRunRecord): boolean {
  if (!isObj(own) || own.ticks !== record.ticks || !same(own.hashes, record.hashes) || own.startHash !== record.startHash) return false;
  if ((own.firstDifference ?? null) !== null || (own.reason ?? null) !== null) return false;
  if (own.inputs === undefined) return true;
  if (!Array.isArray(own.inputs)) return false;
  const applied = own.inputs.map((i) => {
    if (!isObj(i)) return i;
    const { skipped: _skipped, ...rest } = i;
    return rest;
  });
  return same(applied, record.inputs);
}

// ---- The card's lines (BG2; draft rows, K14) ---------------------------------------------------------------------

const DRAFT_MARK = "[draft]";
const rowOf = (id: string): ScaffoldWordRow => {
  const r = EVO_SCAFFOLD_WORDS.find((x) => x.id === id);
  if (!r) throw new Error(`the Evolution Readiness run card has no wording row ${id}`);
  return r;
};
// A row's words on a page with this search: approved, shown; a draft, shown only with drafts=1 and marked; else null
// (the Lab's rule, ../lab/run-record.ts rowWords; features/scaffold-words.ts's, which a member under sims/ may not
// import).
function rowWords(id: string, search: string): string | null {
  const r = rowOf(id);
  if (r.text === null) return null;
  if (r.status === "approved" || (r.status === "approved-reuse" && r.placeConfirmed)) return r.text;
  if ((r.status === "draft" || r.status === "approved-reuse") && new URLSearchParams(search).get("drafts") === "1") return `${r.text} ${DRAFT_MARK}`;
  return null;
}

// A state reading carried in an entry's data: the data itself when it is one (a saved `state` piece), else its
// `state` field (BG3, unit RP8: ./shell/log.js adds `state`, the shell's `hazbotRun.modelState()`, to ModelStarted,
// ModelStopped and ModelReset; a reset's is read before the library clears the field). Counts by species and the
// controls' settings; null when the data carries none (a stream captured before RP8: no card line is shown).
export interface ErReading {
  readonly counts: readonly (readonly [string, number])[];
  readonly settings: readonly (readonly [string, string | boolean])[] | null;
}

function countsOf(x: unknown): ErReading["counts"] | null {
  if (!isObj(x)) return null;
  const out: [string, number][] = [];
  for (const [name, c] of Object.entries(x)) {
    if (!isObj(c) || !Number.isInteger(c.total) || (c.total as number) < 0) return null;
    out.push([name, c.total as number]);
  }
  return out.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
}

function settingsOf(x: unknown): ErReading["settings"] {
  if (!isObj(x)) return null;
  const out: [string, string | boolean][] = [];
  for (const [id, v] of Object.entries(x)) if (typeof v === "string" || typeof v === "boolean") out.push([id, v]);
  return out.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
}

export function erReadingOf(data: unknown): ErReading | null {
  if (!isObj(data)) return null;
  const holder = isObj(data.counts) ? data : isObj(data.state) && isObj(data.state.counts) ? data.state : null;
  const counts = holder ? countsOf(holder.counts) : null;
  return counts ? { counts, settings: settingsOf(holder!.settings) } : null;
}

// ---- Plan 026: the card's title (unit S1) and the film's clock (unit S2) ---------------------------------------------

// Elapsed model time as "m:ss", whole seconds rounded down: the statement card's rule for the same stop
// (features/flood-statement.ts `stopPointTime`, which a member under sims/ does not import; run-record.test.ts holds
// the two equal), so the shelf's title and the statement card's choice name one time.
export function erClock(ms: number): string {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

// The title of a saved item's card (plan 025 BG1; plan 026 D3): a save during a pause (the store's kind `moment`) is
// "Run {n}, stopped at {time}" (W16-title-stopped; {time} from the stop entry's `tick`), or W16-stopped-no-time when
// the stop carries no tick; a save of kind `run` is W16-title-run. Null (the shared title stands) when the run has
// no number or the row's words may not be shown (drafts, without drafts=1).
export function erCardTitle(info: { readonly n: number | null; readonly kind: "run" | "moment"; readonly stopData: unknown }, search: string = pageSearch()): string | null {
  if (info.n === null) return null;
  const tick = isObj(info.stopData) ? info.stopData.tick : undefined;
  const timed = typeof tick === "number" && Number.isFinite(tick) && tick >= 0;
  const w = rowWords(info.kind === "run" ? "W16-title-run" : timed ? "W16-title-stopped" : "W16-stopped-no-time", search);
  if (w === null) return null;
  return w.replace(/\{(n|time)\}/g, (_, k: string) => (k === "n" ? String(info.n) : erClock((tick as number) * ER_MS_PER_TICK)));
}

// The film's position (plan 026 D4, D5): "{time} of {total}" (W16-film-time, approved by the owner on
// 2026-12-10: docs/completion/026-OWNER-ANSWERS-2026-12-10.md), both "m:ss" from model minutes.
export function erPositionWords(minutesAt: number, minutesLast: number, search: string = pageSearch()): string | null {
  const w = rowWords("W16-film-time", search);
  if (w === null) return null;
  return w.replace(/\{(time|total)\}/g, (_, k: string) => erClock((k === "time" ? minutesAt : minutesLast) * 60000));
}
// Plan 028, unit SB: the member's `positionWords` is handed `tickMinutes` values, which read a model second as an hour
// (above); converted back to real model minutes here, the words are those of before.
export const erFilmPositionWords = (storyAt: number, storyLast: number, search: string = pageSearch()): string | null =>
  erPositionWords(erMsOfStoryMinutes(storyAt) / 60000, erMsOfStoryMinutes(storyLast) / 60000, search);

const countsWords = (counts: ErReading["counts"]): string => counts.map(([name, n]) => `${n} ${name}`).join(", ");
// A checked radio or checkbox by its id alone; an unchecked one left out; any other control "id value".
const settingsWords = (settings: NonNullable<ErReading["settings"]>): string =>
  settings
    .filter(([, v]) => v !== false)
    .map(([id, v]) => (v === true ? id : `${id} ${v}`))
    .join(", ");

// The setup lines of a run's card, from its first ModelStarted's data (BG2): what was on the field (W16-start-field)
// and the controls' values (W16-start-settings), each only when the data carries a reading and drafts=1.
export function erCardSetup(startData: unknown, search: string = pageSearch()): readonly string[] {
  const r = erReadingOf(startData);
  if (!r) return [];
  const lines: string[] = [];
  const field = rowWords("W16-start-field", search);
  if (field !== null && r.counts.length > 0) lines.push(field.replace("{counts}", countsWords(r.counts)));
  const settings = r.settings ? settingsWords(r.settings) : "";
  const set = rowWords("W16-start-settings", search);
  if (set !== null && settings !== "") lines.push(set.replace("{settings}", settings));
  return lines;
}

// The outcome line (BG2): what was on the field at the stop (W16-stop-counts); "" without drafts=1.
export function erOutcomeWords(o: ErReading, search: string = pageSearch()): string {
  const w = rowWords("W16-stop-counts", search);
  return w === null ? "" : w.replace("{counts}", countsWords(o.counts));
}

// ---- The member --------------------------------------------------------------------------------------------------

export const erRunRecord: SimRunRecord<ErRunRead, ErReplayPiece, ErRunRecord> & { readonly momentState: (stopData: unknown) => ErModelState | null } = {
  // Unit RP8 (the owner's decision of 2026-12-10): a saved moment's `state` piece is the reading its `ModelStopped`
  // entry carries (BG3), read by features/saved-runs.ts `momentStateOf`; null for a stop logged before BG3.
  momentState: (stopData) => toErModelState(isObj(stopData) ? stopData.state : null),
  reproducibility: (f) => erReproducibility(f),
  piece(run, common) {
    const { state: _state, ...record } = run;
    return {
      pieceFormat: common.pieceFormat,
      ...packErRun(record),
      params: common.params,
      build: common.build,
      digest: common.digest,
      engine: common.engine,
    };
  },
  isPiece: isErReplayPiece,
  unpack: (piece) => unpackErRun(piece),
  replayQuery: (params, piece) => erReplayQuery(params, piece),
  digest: (state) => erDigestOf(state),
  continues: erContinues,
  tickMinutes: erTickMinutes,
  sameRecord: erSameRecord,
  checkFacts(state) {
    const s = toErModelState(state);
    return { model: s?.model ?? null, date: s?.date ?? null, counts: s ? Object.fromEntries(Object.entries(s.counts).map(([k, c]) => [k, c.total])) : null };
  },
  // Plan 028, unit SB (was `erPositionWords(minutesAt, minutesLast)`): the values are `erTickMinutes`'s (a second as an hour).
  positionWords: (minutesAt, minutesLast) => erFilmPositionWords(minutesAt, minutesLast),
  card: {
    setup: (startData) => erCardSetup(startData),
    title: (info) => erCardTitle(info),
    // Plan 028, unit FX (D-paused-card): a paused run is closed here (facts/runs.ts erRunSpans), so its card says "Paused".
    pausedIsClosed: true,
    outcome: {
      read: erReadingOf,
      words: (o) => erOutcomeWords(o as ErReading),
      // No graph on the card: the shell's charts are read live (graphRead), not kept with a stop.
      graph: () => null,
      graphFromState: () => null,
    },
  },
  replayView: erReplayView,
};
