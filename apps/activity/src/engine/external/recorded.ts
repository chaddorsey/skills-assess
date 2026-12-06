// Recorded-proposal mode (plan Unit E8, KE10): `model=recorded:<name>` in the
// page URL replays proposals from fixtures/engine/proposals/<name>.json. No
// model is called and nothing is fetched: the files are bundled into the page
// at build time (library.ts) and read from memory.
//
// FILE FORMAT. A JSON list of
//   { "when": <trigger>, "index"?: <n>, "proposal": <a proposal, see propose.ts> }
// where <trigger> is one of PROPOSAL_TRIGGERS:
//   run-started     SimulationStarted           spark-placed    SparkPlaced
//   run-ended       SimulationEnded             graph-shown     ChartTabShown (whoever opened it)
//   thinking-saved  a `thinking` entry          page-entered    a `rung` entry
// `index` (default 1) picks the nth occurrence of the trigger on the current
// page visit; each item fires at most once per page visit. Occurrences are
// counted from the start of the page visit, so a reload does not fire an item
// again whose occurrence is already in the record. The proposal is handed to
// `propose()` unchanged — including a malformed one, which is how a recorded
// file can test the rejections. It fires `debounceMs` after the trigger (so
// the record and the facts include it), one at a time, in file order.
//
// THE POLICY IS OFF in this mode (features/engine.ts creates the engine with
// `policy: false`): only proposals act, so the two never race.
//
// Plan 014, unit T1: the same proposer serves flood (features/engine.ts
// mountFloodChooser) with two optional arguments, each defaulting to
// wildfire's, so every wildfire call is what it was: `parseRecordedFile`'s
// second argument is the list of triggers a file may name (default
// PROPOSAL_TRIGGERS; flood passes FLOOD_PROPOSAL_TRIGGERS), and the proposer's
// `triggers` makes the reader of triggers (default: one around `triggerOf`,
// which is stateless; flood's, flood-triggers.ts, follows flood's run
// lifecycle). A reader is made once and sees every entry of the page visit in
// order, the visit's `rung` entry first.
//
// Plan 018, unit SC1, G1-13 (the owner: "yes" to docs/completion/018-G1.md item
// 13, "hold the proposal until the interval ends, as the scheduler does"):
// with the option `hold` (its clock) and an external that has `proposeOrHold`,
// a proposal stopped only by the 20 s quiet interval is HELD, not refused and
// lost: nothing is recorded, and the same proposal is handed to
// `proposeOrHold` again when the interval ends (the external's `until`), one at
// a time with the others, where every check runs again (the budget, the run
// rules, an open episode); a refusal then is recorded as any other. A held
// proposal is dropped at the next page change (it belonged to that visit). Its
// result enters `status().results` when it is finally carried out or refused.
// Without `hold` nothing here changes.
import { PROPOSAL_TRIGGERS, type EvidenceEntry, type FloodProposalTrigger, type ProposalTrigger } from "@hazbot/contracts";
import type { Cancel } from "../ladder/ports";
import type { FloodProposalResult } from "./flood";
import { isProposalHeld, type ProposalHeld, type ProposalResult } from "./propose";

export interface RecordedProposal {
  // Plan 014, T1: a flood file's items name flood's triggers.
  readonly when: ProposalTrigger | FloodProposalTrigger;
  readonly index: number;
  readonly proposal: unknown;
}

export type RecordedFile = { readonly ok: true; readonly items: readonly RecordedProposal[] } | { readonly ok: false; readonly error: string };

export function parseRecordedFile(json: unknown, triggers: readonly string[] = PROPOSAL_TRIGGERS): RecordedFile {
  if (!Array.isArray(json)) return { ok: false, error: "a recorded file is a list of {when, proposal}" };
  const items: RecordedProposal[] = [];
  for (const [n, x] of json.entries()) {
    if (typeof x !== "object" || x === null || Array.isArray(x)) return { ok: false, error: `item ${n}: not an object` };
    const o = x as Record<string, unknown>;
    const extra = Object.keys(o).filter((k) => k !== "when" && k !== "index" && k !== "proposal");
    if (extra.length > 0) return { ok: false, error: `item ${n}: unknown key(s) ${extra.join(", ")}` };
    if (typeof o.when !== "string" || !triggers.includes(o.when)) {
      return { ok: false, error: `item ${n}: when must be one of ${triggers.join(", ")}` };
    }
    const index = o.index === undefined ? 1 : o.index;
    if (typeof index !== "number" || !Number.isInteger(index) || index < 1) return { ok: false, error: `item ${n}: index must be a whole number from 1` };
    if (!("proposal" in o)) return { ok: false, error: `item ${n}: no proposal` };
    items.push({ when: o.when as RecordedProposal["when"], index, proposal: o.proposal });
  }
  return { ok: true, items };
}

// `model=recorded:<name>` from a URL's query string.
export type ModelParam =
  | { readonly kind: "none" }
  | { readonly kind: "recorded"; readonly name: string }
  | { readonly kind: "invalid"; readonly value: string };

export const RECORDED_NAME = /^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/;

export function modelParam(search: string): ModelParam {
  const value = new URLSearchParams(search).get("model");
  if (value === null) return { kind: "none" };
  const m = /^recorded:(.*)$/.exec(value);
  if (m && RECORDED_NAME.test(m[1]!)) return { kind: "recorded", name: m[1]! };
  return { kind: "invalid", value: value.slice(0, 80) };
}

export function triggerOf(e: EvidenceEntry): ProposalTrigger | null {
  switch (e.kind) {
    case "rung":
      return "page-entered";
    case "thinking":
      return "thinking-saved";
    case "student-event":
      switch (e.name) {
        case "SimulationStarted":
          return "run-started";
        case "SimulationEnded":
          // Natural ends only (the owner's ruling of 2026-12-04, verbatim: "yes, natural ends only").
          // Pressing Restart on a finished run makes the simulation log SimulationEnded again with
          // reason "SimulationRestarted"; that is not a run ending (plan 012 G12 found the count was
          // off by it). Same test as evidence/runs.ts: reason "ByItself".
          return (e.data as { reason?: unknown } | null | undefined)?.reason === "ByItself" ? "run-ended" : null;
        case "SparkPlaced":
          return "spark-placed";
        case "ChartTabShown":
          return "graph-shown";
        default:
          return null;
      }
    default:
      return null;
  }
}

// Plan 014, T1: reads one record entry as a trigger, or null.
export interface TriggerReader {
  read(e: EvidenceEntry): string | null;
}
const wildfireTriggers = (): TriggerReader => ({ read: triggerOf });

export interface RecordedProposerOptions {
  readonly record: {
    entries(): readonly EvidenceEntry[];
    subscribe(listener: (entry: EvidenceEntry) => void): () => void;
  };
  // Plan 014, P1: or the flood external (flood.ts), whose results include a flood posing.
  readonly external: { propose(input: unknown): Promise<ProposalResult | FloodProposalResult>; proposeOrHold?(input: unknown): Promise<ProposalResult | FloodProposalResult | ProposalHeld> };
  readonly items: readonly RecordedProposal[];
  schedule(fn: () => void, ms: number): Cancel;
  readonly debounceMs: number;
  // Plan 014, T1: makes the trigger reader (default: wildfire's triggerOf).
  readonly triggers?: () => TriggerReader;
  // Plan 018, SC1 (G1-13): hold a proposal stopped only by the quiet interval until it ends (see the header). The
  // record's clock, to turn the external's `until` into a delay. Absent: as before (such a proposal is refused).
  readonly hold?: { now(): number };
}

export interface RecordedProposerStatus {
  readonly total: number;
  // Items fired on this page visit.
  readonly fired: number;
  // What each fired proposal came to, newest last (at most 20).
  readonly results: readonly { readonly when: RecordedProposal["when"]; readonly index: number; readonly result: ProposalResult | FloodProposalResult }[];
}

export interface RecordedProposer {
  status(): RecordedProposerStatus;
  dispose(): void;
}

export function createRecordedProposer(opts: RecordedProposerOptions): RecordedProposer {
  const counts = new Map<string, number>();
  const fired = new Set<number>();
  const results: { when: RecordedProposal["when"]; index: number; result: ProposalResult | FloodProposalResult }[] = [];
  const reader = (opts.triggers ?? wildfireTriggers)();
  let chain: Promise<void> = Promise.resolve();
  let disposed = false;
  const pending = new Set<Cancel>();
  // Plan 018, SC1 (G1-13): the held proposals' timers, dropped at a page change.
  const held = new Set<Cancel>();
  const hold = opts.hold !== undefined && opts.external.proposeOrHold !== undefined ? opts.hold : null;

  // One proposal through the external, in turn; a held one is handed again at its `until`.
  const carry = (item: RecordedProposal) => {
    chain = chain.then(async () => {
      if (disposed) return;
      const result = hold ? await opts.external.proposeOrHold!(item.proposal) : await opts.external.propose(item.proposal);
      if (isProposalHeld(result)) {
        if (disposed) return;
        const cancel = opts.schedule(() => {
          held.delete(cancel);
          carry(item);
        }, Math.max(0, result.until - hold!.now()));
        held.add(cancel);
        return;
      }
      results.push({ when: item.when, index: item.index, result });
      if (results.length > 20) results.shift();
    });
  };

  // An occurrence of a trigger; returns the items it makes due, in file order.
  const occurred = (t: string): number[] => {
    const n = (counts.get(t) ?? 0) + 1;
    counts.set(t, n);
    const due: number[] = [];
    opts.items.forEach((item, i) => {
      if (!fired.has(i) && item.when === t && item.index === n) {
        fired.add(i);
        due.push(i);
      }
    });
    return due;
  };

  // What is already in the record for this page visit has already happened.
  const entries = opts.record.entries();
  let from = 0;
  entries.forEach((e, i) => {
    if (e.kind === "rung") from = i;
  });
  for (const e of entries.slice(from)) {
    const t = reader.read(e);
    if (t !== null) occurred(t);
  }

  const unsubscribe = opts.record.subscribe((e) => {
    if (disposed) return;
    if (e.kind === "rung") {
      counts.clear();
      fired.clear();
      // Plan 018 SC1: a held proposal belonged to the visit that has ended.
      for (const c of held) c();
      held.clear();
    }
    const t = reader.read(e);
    if (t === null) return;
    for (const i of occurred(t)) {
      const item = opts.items[i]!;
      const cancel = opts.schedule(() => {
        pending.delete(cancel);
        carry(item);
      }, opts.debounceMs);
      pending.add(cancel);
    }
  });

  return {
    status: () => ({ total: opts.items.length, fired: fired.size, results: [...results] }),
    dispose() {
      disposed = true;
      unsubscribe();
      for (const c of pending) c();
      pending.clear();
      for (const c of held) c();
      held.clear();
    },
  };
}
