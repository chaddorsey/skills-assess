// Plan 033, unit S1 (docs/plans/2026-12-18-033-goal-S1-R1.md; docs/completion/033-S1.md): the STATE PACKET,
// `investigation.state.v1`. What a chooser is told about the whole investigation: typed facts and short references,
// built from the reading the coordinator already has (guidance/read.ts Investigation) and the folded journal
// (guidance/history.ts History). It is a description, not a judgement: nothing here ranks, detects or recommends.
//
// What it never carries: a learner's words. A claim is its id, its version, whether it is committed and which runs
// it cites. Claim text is an explicit opt-in (`claimText: true`, with the native prefix to read it from), off by
// default. An owl response's words are never read, with or without the opt-in. Saved items and storyboard blocks are
// named by short aliases of this packet (`s1`, `f1`), never by their native ids (a saved item's id holds a session id).
//
// Pure: the same inputs give the same bytes (fixed key order, fixed list order). It reads no clock and writes nothing.
import type { EvidenceEntry } from "@hazbot/contracts";
import { GUIDANCE_CATALOG } from "./catalog";
import type { History } from "./history";
import { ASK_OWL_PREFIX } from "./questions";
import type { Investigation, RunRead } from "./read";

export const STATE_VERSION = "investigation.state.v1";
// The most a packet may weigh, in UTF-8 bytes of its JSON. Older runs and older help are left out first, and what was
// left out is said in `unknown`.
export const STATE_MAX_BYTES = 6000;
const MAX_RUNS = 8;
const MAX_HELP = 6;
const MAX_CLAIM_TEXT = 400;

export interface StateOptions {
  // Send the committed claims' words. Off by default; needs `entries` (the native prefix the reading was made from).
  readonly claimText?: boolean;
  readonly entries?: readonly EvidenceEntry[];
}

export interface StateRun {
  readonly n: number;
  readonly settings: Readonly<Record<string, string | number>> | null;
  // Factors that differ between the run's zones (null: the simulation has no zones).
  readonly zonesDiffer: readonly string[] | null;
  // Settings that changed since the previous completed run (null: the first run, or a run whose settings are unknown).
  readonly changedSincePrevious: readonly string[] | null;
  readonly saved: string | null;
}
export interface StateClaim {
  readonly id: string;
  readonly version: number;
  readonly committed: boolean;
  readonly citesRuns: readonly number[];
  readonly citesSaved: readonly string[];
  readonly text?: string;
}
export interface StateFrame {
  readonly id: string;
  readonly kind: "claim" | "run" | "artifact" | "text";
  readonly claim: string | null;
  readonly saved: readonly string[];
}
export interface InvestigationState {
  readonly version: typeof STATE_VERSION;
  readonly task: {
    readonly simulation: string;
    readonly page: string;
    readonly goal: { readonly confirmed: boolean; readonly kind: string | null; readonly factor: string | null };
  };
  readonly moment: string;
  readonly runs: readonly StateRun[];
  readonly runInProgress: boolean;
  readonly graph: { readonly available: boolean; readonly lookedAtSinceLatestRun: "student" | "system" | "student-and-system" | "nobody" | "unknown" };
  readonly claims: readonly StateClaim[];
  readonly storyboard: { readonly frames: readonly StateFrame[]; readonly drawer: readonly { readonly kind: string; readonly ref: string }[] } | null;
  readonly saved: readonly { readonly id: string; readonly run: number | null }[];
  readonly priorHelp: readonly { readonly shown: string; readonly by: string; readonly ended: string }[];
  readonly unknown: readonly string[];
}

// Who presents a realization (the catalog's word), for a move this visit already showed.
const presenterOf = (realization: string): string => {
  if (realization.startsWith(ASK_OWL_PREFIX)) return "owl";
  for (const m of GUIDANCE_CATALOG.moves.moves) for (const z of m.realizations) if (z.id === realization) return z.presenter;
  return "unknown";
};

const sortedSettings = (s: Readonly<Record<string, string | number>>): Record<string, string | number> => Object.fromEntries(Object.keys(s).sort().map((k) => [k, s[k]!]));

export function investigationState(inv: Investigation, history: History, options: StateOptions = {}): InvestigationState {
  const unknown: string[] = [...inv.unknown];
  // Saved items by a short alias, in shelf order. Anything else that names a saved item uses the alias, or is left out.
  const savedAlias = new Map<string, string>(inv.shelf.map((s, i) => [s.item, `s${i + 1}`]));
  const done = inv.runs.filter((r) => r.complete);
  const runOfSaved = (startedSeq: number): number | null => done.find((r) => r.startedSeq === startedSeq)?.n ?? null;
  const savedOfRun = (r: RunRead): string | null => {
    const s = inv.shelf.find((x) => x.startedSeq === r.startedSeq);
    return s ? savedAlias.get(s.item)! : null;
  };
  const aliasSaved = (items: readonly string[], where: string): string[] =>
    items.flatMap((i) => {
      const a = savedAlias.get(i);
      if (a === undefined) unknown.push(`${where}-names-an-item-not-on-the-shelf`);
      return a === undefined ? [] : [a];
    });

  const allRuns: StateRun[] = done.map((r, i) => {
    const prev = i > 0 ? done[i - 1]! : null;
    let changed: string[] | null = null;
    if (prev !== null && r.settings !== null && prev.settings !== null) {
      const keys = [...new Set([...Object.keys(r.settings), ...Object.keys(prev.settings)])].sort();
      changed = keys.filter((k) => r.settings![k] !== prev.settings![k]);
    }
    if (r.zones !== null) for (const u of r.zones.unknown) unknown.push(`run-${r.n}-zone-${u}`);
    return { n: r.n, settings: r.settings === null ? null : sortedSettings(r.settings), zonesDiffer: r.zones === null ? null : [...r.zones.changed], changedSincePrevious: changed, saved: savedOfRun(r) };
  });
  if (allRuns.length > MAX_RUNS) unknown.push(`earlier-runs-left-out-${allRuns.length - MAX_RUNS}`);
  let runs = allRuns.slice(-MAX_RUNS);

  // Claims: a removed claim is not a claim any more. The words only on the explicit opt-in, from the claim's latest
  // version in the prefix the caller handed over (the reading itself never held them).
  const textOf = (id: string, versionSeq: number): string | undefined => {
    if (options.claimText !== true || !options.entries) return undefined;
    const e = options.entries.find((x) => x.seq === versionSeq && x.kind === "thinking" && (x as { claim?: unknown }).claim === id);
    const text = e ? (e as { text?: unknown }).text : undefined;
    return typeof text === "string" ? text.slice(0, MAX_CLAIM_TEXT) : undefined;
  };
  const claims: StateClaim[] = inv.claims
    .filter((c) => !c.removed)
    .map((c) => {
      const text = c.committed ? textOf(c.id, c.versionSeq) : undefined;
      return { id: c.id, version: c.versions, committed: c.committed, citesRuns: [...c.citedRuns], citesSaved: aliasSaved(c.citedItems, `claim-${c.id}`), ...(text !== undefined ? { text } : {}) };
    });
  if (options.claimText === true && !options.entries) unknown.push("claim-text-asked-for-without-the-record");

  const storyboard =
    inv.story === null
      ? null
      : {
          frames: inv.story.frames.map((f, i): StateFrame => ({ id: `f${i + 1}`, kind: f.kind, claim: f.claim, saved: aliasSaved(f.items, `frame-${i + 1}`) })),
          drawer: inv.story.drawer.map((d) => ({ kind: d.kind, ref: d.kind === "claim" ? d.ref : (savedAlias.get(d.ref) ?? "unknown") })),
        };
  if (inv.capabilities.storyboard && inv.story === null) unknown.push("storyboard-not-started");
  if (!inv.capabilities.storyboard) unknown.push("storyboard");
  if (!inv.capabilities.savedRuns) unknown.push("saved-runs");
  if (!inv.capabilities.graphTelemetry) unknown.push("graph-telemetry");

  const g = inv.graph;
  const looked: InvestigationState["graph"]["lookedAtSinceLatestRun"] = !inv.capabilities.graph || !inv.capabilities.graphTelemetry ? "unknown" : g.studentInspected && g.systemRevealed ? "student-and-system" : g.studentInspected ? "student" : g.systemRevealed ? "system" : "nobody";

  const allHelp = history.opportunities.flatMap((o) => o.deliveries.map((d) => ({ j: d.j, shown: d.realization, by: presenterOf(d.realization), ended: d.closure ?? "still-open" }))).sort((a, b) => a.j - b.j);
  if (allHelp.length > MAX_HELP) unknown.push(`earlier-help-left-out-${allHelp.length - MAX_HELP}`);
  const priorHelp = allHelp.slice(-MAX_HELP).map(({ j: _j, ...h }) => h);

  const build = (): InvestigationState => ({
    version: STATE_VERSION,
    task: { simulation: inv.sim, page: inv.page, goal: { confirmed: inv.goal.status === "confirmed", kind: inv.goal.kind, factor: inv.goal.focal } },
    moment: inv.boundary.kind,
    runs,
    runInProgress: inv.runOpen,
    graph: { available: inv.capabilities.graph, lookedAtSinceLatestRun: looked },
    claims,
    storyboard,
    saved: inv.shelf.map((s) => ({ id: savedAlias.get(s.item)!, run: runOfSaved(s.startedSeq) })),
    priorHelp,
    unknown: [...new Set(unknown)].sort(),
  });
  // The weight limit: the oldest runs go first, one at a time, and the packet says how many went.
  let state = build();
  let dropped = 0;
  while (stateBytes(state) > STATE_MAX_BYTES && runs.length > 1) {
    runs = runs.slice(1);
    dropped++;
    const i = unknown.findIndex((u) => u.startsWith("runs-left-out-for-size-"));
    if (i >= 0) unknown.splice(i, 1);
    unknown.push(`runs-left-out-for-size-${dropped}`);
    state = build();
  }
  return state;
}

export const stateJson = (state: InvestigationState): string => JSON.stringify(state);
export const stateBytes = (state: InvestigationState): number => new TextEncoder().encode(stateJson(state)).length;
