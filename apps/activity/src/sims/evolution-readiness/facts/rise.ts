// Plan 028, unit LO (docs/completion/028-LO.md; plan 028 section 8h: "`AP-CL-ST-E-021` approve: the mountain claim needs
// a reader that tells a slow rise from a fast one (new work)"): the reader of claim ST-E-021, "Plants last when the
// mountains rise slowly and die out when they rise fast." (a4p3, incarnation mountain-sunlight-variation). Pure: entries
// in, plain data out; no page global, no clock, no sim-host code. Built as unit CR's readers are (./shown.ts: pieces
// naming the page, the runs and the record seqs they rest on, words a reader of the record can check, and a stated
// status), but in a module of its own, because this claim compares TWO runs and ./shown.ts's rules read one run each;
// and because ./shown.ts feeds the situations reader (engine/external/er-situations-reader.ts), which this must not
// change. Nothing reads this module at run time yet (the facts member carries it, as CR's `shown` was carried first).
//
// What the record holds (contracts sims/evolution-readiness.ts, plan 025 RP1): every student event carries `tick`,
// the model steps completed since the load or the last reset. The page's five radios `mountains1` … `mountains5`
// ("Mountain height", Low to High) are logged as `ControlChanged {id, value: true}` when one becomes checked, with that
// tick (shell/log.js). The model's own messages are the verdicts (./verdicts.ts): four kinds of extinction
// (`extinct`, `extinct-too-fast`, `extinct-one-side`, `extinct-one-side-too-fast`) and `survived-slow-change`, which the
// model shows only after at least ten healthy plants stood on each side of the highest mountains for two falls
// (upstream interactives/models/mountain-sunlight-variation.coffee lines 117-179). The model itself never measures how
// fast the mountains rose: its "The environment changed too quickly." is shown for every extinction after the first,
// whatever the rise was. So the rate is read here, from the ticks, and the outcome from the model's verdicts.
//
// Per run (closed runs only, the fold's rule):
//  - the rise: the height before the run's first change (1 after a load or a reset, else the last height chosen on the
//    page), then each radio choice in the run's stretch that changed the height (./fold.ts's stretch: from the end of
//    the page's previous run, or its last load or reset if later, to the act that closed the run);
//  - the climb: from the lowest height the run held (its first time there) to the highest it reached after that (so a
//    run that lowers the mountains and raises them again is read from the low point);
//  - `pace`: the model steps per level from the first raise of the climb to the first time its top was reached:
//    (tick at the top - tick of the first raise) / (levels climbed - 1). A jump of several levels in one press adds
//    levels and no steps, so it counts as fast. Null, with why, when the run climbed fewer than two levels (one step
//    has no pace) or a change carries no tick (a record made before plan 025);
//  - the outcome: "died-out" (an extinction verdict in the run, or no plant left at the closing reading), "lasted" (the
//    model's `survived-slow-change` verdict), or null (the run closed before the model judged it).
// The claim is SHOWN on a page by two of its closed runs whose rise has a pace and whose outcome is known, one in
// which the plants lasted and one in which they died out, the first having risen MORE SLOWLY (more steps per level).
// Slow and fast are relative to each other: no threshold is set. The opposite pairing (the plants lasted with the
// faster rise) is returned as `contrary`, so a reader sees both.
import type { EvidenceEntry, StudentEventEntry } from "@hazbot/contracts";
import { deriveErFacts, type ErFacts, type ErRunFacts } from "./fold";
import { kindOf } from "./settings";

export const ER_RISE_CLAIM = "ST-E-021";
// The incarnations whose page has the mountain radios (shell/markup.js; the chart variant loads the same model file).
export const ER_RISE_MODELS = ["mountain-sunlight-variation", "mountain-sunlight-variation-chart"] as const;
export const ER_RISE_STATUS = "computable" as const;
export const ER_RISE_NOTE =
  "Slow and fast are read between two of the student's own runs on the page: the pace is the model steps per mountain level, from the first raise to the run's top height, from the tick every logged event carries; the outcome is the model's own verdict (an extinction, on one side or both, or its message that the plants lasted) or no plant left at the close. No threshold is set: the claim is shown when the run with the slower rise is one in which the plants lasted and the run with the faster rise one in which they died out. A lowering of the mountains within a run is not read (only the climb to the top), and a run that closed before the model judged it has no outcome.";

const DIED: ReadonlySet<string | null> = new Set(["extinct", "extinct-too-fast", "extinct-one-side", "extinct-one-side-too-fast"]);
const LASTED = "survived-slow-change";
const MOUNTAIN = /^mountains([1-5])$/;

export interface ErRiseStep {
  readonly seq: number;
  readonly tick: number | null;
  readonly height: number;
}

export interface ErRunRise {
  readonly page: string;
  readonly run: number;
  // The height before the run's first change, and each change of height in the run, in record order.
  readonly startHeight: number;
  readonly steps: readonly ErRiseStep[];
  // The climb read: from the lowest height the run held (its first time there) to the highest reached after it.
  readonly low: number;
  readonly top: number;
  readonly climbed: number;
  // Model steps per level, or null with why.
  readonly pace: number | null;
  readonly paceWhy: string | null;
  readonly outcome: "lasted" | "died-out" | null;
  // The verdict or reading the outcome rests on; null with no outcome.
  readonly outcomeSeq: number | null;
  readonly outcomeDetail: string | null;
}

export interface ErRisePiece {
  readonly claim: typeof ER_RISE_CLAIM;
  readonly page: string;
  // The run in which the plants lasted, then the run in which they died out.
  readonly runs: readonly [number, number];
  readonly seqs: readonly number[];
  readonly detail: readonly string[];
}

export interface ErRiseFact {
  readonly claim: typeof ER_RISE_CLAIM;
  readonly status: typeof ER_RISE_STATUS;
  readonly note: string;
  readonly runs: readonly ErRunRise[];
  readonly shown: readonly ErRisePiece[];
  readonly contrary: readonly ErRisePiece[];
}

const obj = (v: unknown): Record<string, unknown> => (typeof v === "object" && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
const plantsAt = (state: ErRunFacts["atEnd"]): number | null =>
  state === null ? null : Object.entries(state.counts).reduce((n, [species, c]) => n + (kindOf(species) === "plants" ? c.total : 0), 0);
const round = (n: number): string => (Math.round(n * 10) / 10).toString();

// The height a radio choice sets, or null when the event is not one.
function heightOf(e: StudentEventEntry): number | null {
  if (e.name !== "ControlChanged") return null;
  const d = obj(e.data);
  const m = typeof d.id === "string" ? MOUNTAIN.exec(d.id) : null;
  return m !== null && d.value === true ? Number(m[1]) : null;
}

// The rise and the outcome of each closed run of one page's facts, read with the page's own events.
export function erRunRises(entries: readonly EvidenceEntry[], facts: ErFacts): ErRunRise[] {
  if (facts.model === null || !(ER_RISE_MODELS as readonly string[]).includes(facts.model)) return [];
  const events = entries.filter((e): e is StudentEventEntry => e.kind === "student-event" && e.rung === facts.page);
  const fresh = events.filter((e) => e.name === "ModelLoaded" || e.name === "ModelReset").map((e) => e.seq);
  const out: ErRunRise[] = [];
  facts.runs.forEach((r, i) => {
    if (!r.closed || r.endedSeq === null) return;
    const prev = facts.runs[i - 1];
    const lastFresh = Math.max(-Infinity, ...fresh.filter((s) => s < r.startedSeq));
    const from = Math.max(prev?.endedSeq ?? -Infinity, lastFresh);
    // The height before the stretch: the last choice after the last load or reset and before the stretch, else 1.
    let height = 1;
    for (const e of events) {
      if (e.seq > from) break;
      const h = heightOf(e);
      if (h !== null && e.seq > lastFresh) height = h;
    }
    const startHeight = height;
    const steps: ErRiseStep[] = [];
    for (const e of events) {
      if (e.seq <= from || e.seq > r.endedSeq) continue;
      const h = heightOf(e);
      if (h === null || h === height) continue;
      height = h;
      const tick = obj(e.data).tick;
      steps.push({ seq: e.seq, tick: typeof tick === "number" && Number.isFinite(tick) ? tick : null, height: h });
    }
    // The climb: from the lowest height the run held (its first time there) to the highest it reached after that.
    const held = [{ seq: from, tick: null as number | null, height: startHeight }, ...steps];
    const lowAt = held.reduce((best, h, k) => (h.height < held[best]!.height ? k : best), 0);
    const low = held[lowAt]!.height;
    const after = steps.filter((s) => s.seq > held[lowAt]!.seq || (lowAt === 0 && s.seq > from));
    const top = Math.max(low, ...after.map((s) => s.height));
    const climbed = top - low;
    const firstRaise = after.find((s) => s.height > low) ?? null;
    const atTop = after.find((s) => s.height === top) ?? null;
    let pace: number | null = null;
    let paceWhy: string | null = null;
    if (climbed < 2 || firstRaise === null || atTop === null) paceWhy = `the mountains rose ${climbed} level${climbed === 1 ? "" : "s"} in the run; a pace needs two or more`;
    else if (firstRaise.tick === null || atTop.tick === null) paceWhy = "a height change carries no tick (a record made before plan 025)";
    else pace = (atTop.tick - firstRaise.tick) / (climbed - 1);
    // The outcome: the model's verdicts in the run, else no plant at the closing reading.
    const died = r.verdicts.find((v) => DIED.has(v.verdict));
    const lasted = r.verdicts.find((v) => v.verdict === LASTED);
    const left = plantsAt(r.atEnd);
    let outcome: ErRunRise["outcome"] = null;
    let outcomeSeq: number | null = null;
    let outcomeDetail: string | null = null;
    if (died !== undefined) [outcome, outcomeSeq, outcomeDetail] = ["died-out", died.seq, `the model's verdict ${died.verdict} at #${died.seq}`];
    else if (lasted !== undefined) [outcome, outcomeSeq, outcomeDetail] = ["lasted", lasted.seq, `the model's verdict ${LASTED} at #${lasted.seq}`];
    else if (left === 0) [outcome, outcomeSeq, outcomeDetail] = ["died-out", r.endedSeq, `no plant left at the closing reading #${r.endedSeq}`];
    out.push({ page: facts.page, run: r.run, startHeight, steps, low, top, climbed, pace, paceWhy, outcome, outcomeSeq, outcomeDetail });
  });
  return out;
}

// The steps of the climb read: from the first raise above the low point to the first time the top was reached.
const climbOf = (x: ErRunRise): ErRiseStep[] => {
  const lowSeq = x.startHeight === x.low ? -Infinity : x.steps.find((s) => s.height === x.low)!.seq;
  const after = x.steps.filter((s) => s.seq > lowSeq);
  const first = after.findIndex((s) => s.height > x.low);
  const top = after.findIndex((s) => s.height === x.top);
  return after.slice(first, top + 1);
};
const describe = (x: ErRunRise): string =>
  `run ${x.run}: the mountains rose from height ${x.low} to ${x.top} at ${round(x.pace!)} model steps per level (#${climbOf(x)[0]!.seq} to #${climbOf(x).at(-1)!.seq}); ${x.outcome === "lasted" ? "the plants lasted" : "the plants died out"} (${x.outcomeDetail})`;

function pieceOf(page: string, l: ErRunRise, d: ErRunRise): ErRisePiece {
  const seqs = [...new Set([...climbOf(l).map((s) => s.seq), l.outcomeSeq!, ...climbOf(d).map((s) => s.seq), d.outcomeSeq!])].sort((a, b) => a - b);
  return { claim: ER_RISE_CLAIM, page, runs: [l.run, d.run], seqs, detail: [describe(l), describe(d)] };
}

// One page's reading: every pair (a run that lasted, a run that died out), the slower-lasted pairs as `shown` and the
// faster-lasted pairs as `contrary`; equal paces are neither.
export function erRiseOnPage(entries: readonly EvidenceEntry[], page: string): ErRiseFact {
  const runs = erRunRises(entries, deriveErFacts(entries, page));
  const known = runs.filter((x) => x.pace !== null && x.outcome !== null);
  const shown: ErRisePiece[] = [];
  const contrary: ErRisePiece[] = [];
  for (const l of known.filter((x) => x.outcome === "lasted"))
    for (const d of known.filter((x) => x.outcome === "died-out")) {
      if (l.pace! > d.pace!) shown.push(pieceOf(page, l, d));
      else if (l.pace! < d.pace!) contrary.push(pieceOf(page, l, d));
    }
  return { claim: ER_RISE_CLAIM, status: ER_RISE_STATUS, note: ER_RISE_NOTE, runs, shown, contrary };
}

// The whole record: each page the student was on whose model has the mountains, in order of first visit.
export function deriveErRise(entries: readonly EvidenceEntry[]): ErRiseFact {
  const pages: string[] = [];
  for (const e of entries) if (e.kind === "student-event" && e.rung !== null && !pages.includes(e.rung)) pages.push(e.rung);
  const facts = pages.map((p) => erRiseOnPage(entries, p));
  return { claim: ER_RISE_CLAIM, status: ER_RISE_STATUS, note: ER_RISE_NOTE, runs: facts.flatMap((f) => f.runs), shown: facts.flatMap((f) => f.shown), contrary: facts.flatMap((f) => f.contrary) };
}
