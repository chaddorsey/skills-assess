// The Lab water model's saved-runs member (plan 016, unit L6a; section 6b.3 L6a; features/run-record.ts): the shell's
// span record (sim-host `labRunHook`, `packLabRun`, `unpackLabRun`; what a span depends on is written in
// `./shell/run.js`), whether a span read at a save is reproducible (K12, with plan 005's reasons), the digest of the
// model's state (K11), the viewer's model time per tick, the card's setup lines, and the replay view (`./replay-view.ts`).
//
// What a Lab span record holds: the interactive, the seed (patch 0002's generator; logged in `StartedModel`'s data as
// `seed`), the template, the rain and evaporation probabilities at its first tick, the span's first `StartedModel`
// data, a hash of the state at tick 0 and after each tick, the tick count, and every rain change with the ticks
// completed when it took effect. The model state is not stored, only its digest.
//
// The card's setup lines are draft wording rows (OL7, the owner's alone: contracts LAB_RUN_CARD_WORDS, generated from
// the authored flood wording file's `labRunCard`), shown only on a page with drafts=1 and marked "[draft]"; without it
// a Lab card has no setup lines. The card has no outcome line (L6a).
import { LAB_CHOICE_WORDS, LAB_RUN_CARD_WORDS, type ScaffoldWordRow } from "@hazbot/contracts";
import type { LabModelState, LabRunRead, LabRunRecord, PackedLabRunRecord } from "@hazbot/sim-host/sims/lab";
import { LAB_RUN_BREEDS, LAB_RUN_HOOK_FORMAT, packLabRun, unpackLabRun } from "@hazbot/sim-host/sims/lab";
import { pageSearch } from "../../defaults";
import { NOT_REPRODUCIBLE, REPLAY_PIECE_FORMAT, type Reproducibility } from "../../evidence/saved";
import type { RunPieceCommon, SimRunRecord } from "../../evidence/run-record";
import { labReplayView } from "./replay-view";

// A Lab `replay` piece: the packed record and the common fields.
export interface LabReplayPiece extends PackedLabRunRecord, RunPieceCommon {}

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === "object" && x !== null && !Array.isArray(x);
const isText = (x: unknown): x is string => typeof x === "string" && x.length > 0;
const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);
const no = (reason: string): Reproducibility => ({ reproducible: false, reason });

// K12 for the Lab, with plan 005's reasons (the first that applies): a span record (the shell's) whose StartedModel is
// the saved span's own (its seed among it), one hash per tick, a first tick whose surface flags the record names
// (`readyAtStart`: set, or unset as at a model's first start; shell/run.js `surfaceFlags`) and every step counted by
// the animator, every input within the span, the page's simulation parameters, the build, and the
// model state's digest.
export function labReproducibility(f: {
  readonly run: LabRunRead | null | "no-hook";
  readonly started: unknown;
  readonly params: string | null;
  readonly build: string | null;
  readonly digest: string | null;
}): Reproducibility {
  if (f.run === "no-hook") return no(NOT_REPRODUCIBLE.noHook);
  const run = f.run;
  if (run === null) return no(NOT_REPRODUCIBLE.noRecord);
  if (!Number.isInteger(run.seed)) return no(NOT_REPRODUCIBLE.seeds);
  const started = isObj(f.started) ? f.started : {};
  if (started.seed !== run.seed || !Object.keys(run.started).every((k) => same(run.started[k], started[k]))) return no(NOT_REPRODUCIBLE.otherRun);
  if (!Number.isInteger(run.ticks) || run.hashes.length !== run.ticks || typeof run.readyAtStart !== "boolean" || !run.consistent) return no(NOT_REPRODUCIBLE.steps);
  if (!run.inputs.every((i) => Number.isInteger(i.tick) && i.tick >= 0 && i.tick <= run.ticks)) return no(NOT_REPRODUCIBLE.inputs);
  if (!isText(f.params)) return no(NOT_REPRODUCIBLE.params);
  if (!isText(f.build)) return no(NOT_REPRODUCIBLE.build);
  if (typeof f.digest !== "string" || !/^[0-9a-f]{64}$/.test(f.digest)) return no(NOT_REPRODUCIBLE.state);
  return { reproducible: true, reason: null };
}

export function isLabReplayPiece(x: unknown): x is LabReplayPiece {
  if (!isObj(x)) return false;
  return (
    x.pieceFormat === REPLAY_PIECE_FORMAT &&
    x.format === LAB_RUN_HOOK_FORMAT &&
    typeof x.hashes === "string" &&
    Number.isInteger(x.ticks) &&
    Number.isInteger(x.seed) &&
    typeof x.template === "string" &&
    typeof x.interactive === "string" &&
    isObj(x.started) &&
    Array.isArray(x.inputs) &&
    Number.isInteger(x.startHash) &&
    isText(x.params) &&
    isText(x.build) &&
    typeof x.digest === "string" &&
    isObj(x.engine)
  );
}

// ---- K11: the digest of the Lab's model state ---------------------------------------------
// SHA-256 over one fixed byte encoding, little-endian throughout, nothing rounded:
//   "hazbot-lab-state/1" in ASCII
//   ticks                                   uint32
//   per breed, in LAB_RUN_BREEDS' order:    count uint32, then each agent's x, y (float64 x 2), in the breed's order
// The agents' positions and the tick count (6b.3 L6a). Nothing a viewer owns (the followed droplet, the drawing) is in it.

const TAG = "hazbot-lab-state/1";

export function labStateBytes(s: LabModelState): Uint8Array<ArrayBuffer> {
  let size = TAG.length + 4;
  for (const b of LAB_RUN_BREEDS) size += 4 + s.breeds[b].length * 8;
  const bytes = new Uint8Array(size);
  const view = new DataView(bytes.buffer);
  let at = 0;
  for (let i = 0; i < TAG.length; i++) bytes[at++] = TAG.charCodeAt(i);
  view.setUint32(at, s.ticks, true);
  at += 4;
  for (const b of LAB_RUN_BREEDS) {
    const xy = s.breeds[b];
    view.setUint32(at, xy.length / 2, true);
    at += 4;
    for (let i = 0; i < xy.length; i++, at += 8) view.setFloat64(at, xy[i]!, true);
  }
  return bytes;
}

const hex = (buf: ArrayBuffer): string => Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");

export async function labDigestOf(s: LabModelState, subtle: SubtleCrypto = globalThis.crypto.subtle): Promise<string> {
  return hex(await subtle.digest("SHA-256", labStateBytes(s)));
}

// ---- The card's setup lines (draft rows, OL7) ---------------------------------------------------

const DRAFT_MARK = "[draft]";
const rowOf = (id: string): ScaffoldWordRow => {
  // Plan 016, unit L6c (b): the choice label's row (W-CH-lab-run) is read by the same rule.
  const r = [...LAB_RUN_CARD_WORDS, ...LAB_CHOICE_WORDS].find((x) => x.id === id);
  if (!r) throw new Error(`the Lab run card has no wording row ${id}`);
  return r;
};
// A row's words on a page with this search: approved, shown; a draft, shown only with drafts=1 and marked; else null
// (features/scaffold-words.ts's rule, which a member under sims/ may not import).
function rowWords(id: string, search: string): string | null {
  const r = rowOf(id);
  if (r.text === null) return null;
  if (r.status === "approved" || (r.status === "approved-reuse" && r.placeConfirmed)) return r.text;
  if ((r.status === "draft" || r.status === "approved-reuse") && new URLSearchParams(search).get("drafts") === "1") return `${r.text} ${DRAFT_MARK}`;
  return null;
}

// The template's own option text in the water-table interactive (docs/sims/lab/inputs/interactives/water-table.json).
const LEVELS: { readonly [file: string]: string } = {
  "state/low-res/water-table-low.json": "Low",
  "state/low-res/water-table-medium.json": "Medium",
  "state/low-res/water-table-high.json": "High",
};

// The setup lines of a span's card, from its `StartedModel` data: the starting water level (a2p5's template only),
// then the rain amount.
export function labCardSetup(startData: unknown, search: string = pageSearch()): readonly string[] {
  const d = isObj(startData) ? startData : {};
  const lines: string[] = [];
  const level = typeof d.template === "string" ? LEVELS[d.template] : undefined;
  if (level !== undefined) {
    const w = rowWords("W-RC-lab-template", search);
    if (w !== null) lines.push(w.replace("{level}", level));
  }
  if (typeof d.rainProbability === "number" && Number.isFinite(d.rainProbability)) {
    const w = rowWords("W-RC-lab-rain", search);
    if (w !== null) lines.push(w.replace("{value}", String(d.rainProbability)));
  }
  return lines;
}

// Plan 016, unit L6c (b): a saved Lab run's label among the statement card's evidence choices on the companion page
// (draft row W-CH-lab-run, {n} the Lab run's own ordinal), so it is told apart from the Flood Explorer's "Run n". Null
// without drafts=1 (the row is a draft): no Lab run is offered then.
export function labChoiceLabel(n: number, search: string = pageSearch()): string | null {
  const w = rowWords("W-CH-lab-run", search);
  return w === null ? null : w.replace("{n}", String(n));
}

// ---- The member --------------------------------------------------------------------------

// Model minutes per tick: a model year is 732 ticks (`WaterModel.ticksPerYear`), taken as 365 days.
export const LAB_MINUTES_PER_TICK = (365 * 24 * 60) / 732;

export const labRunRecord: SimRunRecord<LabRunRead, LabReplayPiece, LabRunRecord> = {
  reproducibility: labReproducibility,
  piece(run, common) {
    const { state: _state, ...record } = run;
    return {
      pieceFormat: common.pieceFormat,
      ...packLabRun(record),
      params: common.params,
      build: common.build,
      digest: common.digest,
      engine: common.engine,
    };
  },
  isPiece: isLabReplayPiece,
  unpack: (piece) => unpackLabRun(piece),
  // The shell replays with the page's parameters as saved (`interactive=<name>`); the seed is in the record.
  replayQuery: (params) => params,
  digest: (state) => labDigestOf(state as LabModelState),
  continues: (was, next) => next.seed === was.seed && next.template === was.template && next.startHash === was.startHash && same(next.started, was.started),
  tickMinutes: (record) => Array.from({ length: record.ticks + 1 }, (_, i) => i * LAB_MINUTES_PER_TICK),
  sameRecord(own, record) {
    const o = own as LabRunRecord | null;
    return !!o && o.ticks === record.ticks && same(o.hashes, record.hashes) && same(o.inputs, record.inputs);
  },
  checkFacts(state) {
    const s = state as LabModelState | null;
    return { ticks: s?.ticks ?? null, water: s ? s.breeds.rain.length / 2 : null };
  },
  card: {
    setup: (startData) => labCardSetup(startData),
    choiceLabel: (n) => labChoiceLabel(n),
  },
  // N3: the replay as the simulation (replay-view.ts; the shell's replayMode).
  replayView: labReplayView,
};
