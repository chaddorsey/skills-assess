// Plan 033, unit G2 (docs/completion/033-G2.md): guidance on the page. Loaded on demand, only when the URL carries a
// known `guidance=` mode other than off (guidance/mode.ts; main.ts). Without it none of this exists and the page is
// unchanged: no element, no style, no listener, no entry.
//
// What it mounts in this goal: ONE passive observer over the native record, writing the interaction journal to a
// memory sink. It shows nothing, dispatches nothing and sets no timer, in every mode: no session can deliver
// (`session.delivery` is false until an authorized server configuration exists). The journal is read by the
// inspector's guidance panel (`inspect=1`) and by the debug handle.
//
// Unit G4 adds, still showing nothing to the learner: the coordinator running live over the record (decisions and
// "planned only" reservations in the journal), and, with `inspect=1`, the read-only guidance panel
// (features/guidance-panel.ts).
//
// Debug: `window.__hazbot.guidance` — `session()`, `journal()` (plain copies), `status()`.
import { INTERACTION_SCHEMA, type EvidenceEntry, type JournalHeader, type JournalRow, type JournalSink } from "@hazbot/contracts";
import { GUIDANCE_CATALOG_DIGEST } from "../guidance/catalog";
import { readingFor } from "../guidance/adapters/index";
import { alias } from "../guidance/alias";
import { createCoordinator } from "../guidance/coordinator";
import { UI_AT_REST, type StatedGoal } from "../guidance/read";
import { createMemorySink } from "../guidance/journal";
import type { ResolvedGuidance } from "../guidance/mode";
import { asCode, createObserver, type ObservedRecord, type Observer } from "../guidance/observe";

export interface GuidanceHandle {
  readonly sink: JournalSink;
  readonly observer: Observer;
  dispose(): void;
}

export function guidanceHeader(entries: readonly EvidenceEntry[], sessionId: string, sim: string, task: string, resolved: ResolvedGuidance, build: string): JournalHeader {
  const lastRung = entries.filter((e) => e.kind === "rung").at(-1)?.seq ?? 0;
  return {
    schema: INTERACTION_SCHEMA,
    generation: alias("gen", sessionId),
    visit: `visit-${lastRung}`,
    build: asCode(build),
    sim: asCode(sim),
    task: asCode(task),
    session: { ...resolved.session, catalogDigest: GUIDANCE_CATALOG_DIGEST },
    clock: "native",
    // No surface reports a render yet: every native delivery is journaled `render: "unknown"`.
    observation: { renderCallbacks: "none" },
  };
}

// The stated purpose of a scripted research scenario, from the URL: `guidance-goal=causal:drought` or
// `guidance-goal=optimization:wind`. Wildfire has no central question, and nothing here invents one: absent, the
// goal is uncertain and both Wildfire rules wait.
export const GUIDANCE_GOAL_PARAM = "guidance-goal";
export function statedGoalOf(search: string): StatedGoal | null {
  const m = /^(causal|optimization|exploration):([a-z]{1,24})$/.exec(new URLSearchParams(search).get(GUIDANCE_GOAL_PARAM) ?? "");
  return m ? { status: "confirmed", kind: m[1] as "causal" | "optimization" | "exploration", focal: m[2]!, revision: "goal-url" } : null;
}

// Whether the student is composing now: a text field has the focus. Read when asked; no listener is added.
const composing = (): boolean => {
  const a = typeof document === "undefined" ? null : document.activeElement;
  return a instanceof HTMLElement && (a.tagName === "TEXTAREA" || (a.tagName === "INPUT" && (a as HTMLInputElement).type === "text") || a.isContentEditable);
};

export function mountGuidance(
  o: { readonly record: ObservedRecord & { readonly sessionId: string }; readonly sim: string; readonly page: string; readonly resolved: ResolvedGuidance; readonly debug: Record<string, unknown>; readonly build?: string; readonly search?: string },
): GuidanceHandle {
  const inner = createMemorySink(guidanceHeader(o.record.entries(), o.record.sessionId, o.sim, o.page, o.resolved, o.build ?? "dev"));
  // The panel is told when a row is written (no timer polls the journal).
  const listeners = new Set<() => void>();
  const sink: JournalSink = {
    header: inner.header,
    keeps: true,
    rows: () => inner.rows(),
    append(draft) {
      const before = inner.rows().length;
      const row = inner.append(draft);
      if (inner.rows().length !== before) for (const l of [...listeners]) l();
      return row;
    },
  };
  const observer = createObserver(o.record, sink);
  // Live coordination on the two simulations that have bindings: at each native entry the coordinator reads the
  // record and decides, exactly as the replay does. No session can deliver, so the most it does is reserve ("planned
  // only") and write the journal. Nothing is dispatched and no timer is set.
  const reading = readingFor(o.sim);
  const search = o.search ?? "";
  const goal = statedGoalOf(search);
  const coordinator = reading ? createCoordinator({ sink, session: inner.header.session, adapter: reading.adapter, page: o.page, capabilities: reading.capabilities }) : null;
  const t0 = o.record.entries()[0]?.at ?? 0;
  let queued = false;
  const consider = (): void => {
    queued = false;
    if (!coordinator) return;
    try {
      const prefix = o.record.entries();
      const end = prefix.at(-1);
      const step = { prefix, ui: { ...UI_AT_REST, revision: `seq-${end?.seq ?? 0}`, editing: composing(), foreground: typeof document === "undefined" || document.visibilityState !== "hidden" }, goal, elapsedMs: Math.max(0, (end?.at ?? t0) - t0) };
      // A decision still pending from an earlier entry is rechecked first: the learner may have moved on.
      if (coordinator.pending() !== null) coordinator.recheck(step);
      const r = coordinator.decide(step);
      if (coordinator.pending() !== null && r.rows > 0) coordinator.recheck(step);
    } catch (e) {
      console.warn("guidance: the coordinator could not read this entry:", e);
    }
  };
  const unsubscribe = o.record.subscribe(() => {
    if (queued) return;
    queued = true;
    queueMicrotask(consider);
  });
  o.debug.guidance = {
    session: () => JSON.parse(JSON.stringify(sink.header)) as JournalHeader,
    journal: () => JSON.parse(JSON.stringify(sink.rows())) as JournalRow[],
    status: () => ({ mode: sink.header.session.mode, delivery: sink.header.session.delivery, rows: sink.rows().length, open: observer.open(), problem: o.resolved.problem, reservations: coordinator?.reservations() ?? 0, coordinated: coordinator !== null }),
  };
  let panel: { dispose(): void } | null = null;
  if (new URLSearchParams(search).get("inspect") === "1") {
    void import("./guidance-panel").then((m) => {
      panel = m.mountGuidancePanel({ sink, search, onChange: (l) => void listeners.add(l), problem: o.resolved.problem });
    });
  }
  return {
    sink,
    observer,
    dispose() {
      unsubscribe();
      observer.dispose();
      panel?.dispose();
      delete o.debug.guidance;
    },
  };
}
