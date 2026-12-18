// Plan 033, unit G2 (docs/completion/033-G2.md): guidance on the page. Loaded on demand, only when the URL carries a
// known `guidance=` mode other than off (guidance/mode.ts; main.ts). Without it none of this exists and the page is
// unchanged: no element, no style, no listener, no entry.
//
// What it mounts in this goal: ONE passive observer over the native record, writing the interaction journal to a
// memory sink. It shows nothing, dispatches nothing and sets no timer, in every mode: no session can deliver
// (`session.delivery` is false until an authorized server configuration exists). The journal is read by the
// inspector's guidance panel (`inspect=1`) and by the debug handle.
//
// Debug: `window.__hazbot.guidance` — `session()`, `journal()` (plain copies), `status()`.
import { INTERACTION_SCHEMA, type EvidenceEntry, type JournalHeader, type JournalRow, type JournalSink } from "@hazbot/contracts";
import { GUIDANCE_CATALOG_DIGEST } from "../guidance/catalog";
import { createMemorySink } from "../guidance/journal";
import type { ResolvedGuidance } from "../guidance/mode";
import { asCode, createObserver, type ObservedRecord, type Observer } from "../guidance/observe";

export interface GuidanceHandle {
  readonly sink: JournalSink;
  readonly observer: Observer;
  dispose(): void;
}

// A short opaque alias of an id (FNV-1a): the journal never carries the record's own session id.
export function alias(prefix: string, id: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return `${prefix}-${h.toString(36)}`;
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

export function mountGuidance(
  o: { readonly record: ObservedRecord & { readonly sessionId: string }; readonly sim: string; readonly page: string; readonly resolved: ResolvedGuidance; readonly debug: Record<string, unknown>; readonly build?: string },
): GuidanceHandle {
  const sink = createMemorySink(guidanceHeader(o.record.entries(), o.record.sessionId, o.sim, o.page, o.resolved, o.build ?? "dev"));
  const observer = createObserver(o.record, sink);
  o.debug.guidance = {
    session: () => JSON.parse(JSON.stringify(sink.header)) as JournalHeader,
    journal: () => JSON.parse(JSON.stringify(sink.rows())) as JournalRow[],
    status: () => ({ mode: sink.header.session.mode, delivery: sink.header.session.delivery, rows: sink.rows().length, open: observer.open(), problem: o.resolved.problem }),
  };
  return {
    sink,
    observer,
    dispose() {
      observer.dispose();
      delete o.debug.guidance;
    },
  };
}
