import type { EvidenceDraft, EvidenceEntry, StreamEvent } from "@hazbot/contracts";
import { createRunTracker } from "./runs";
import type { EvidenceStore } from "./store";

export interface EvidenceRecord {
  append(draft: EvidenceDraft): EvidenceEntry;
  appendStreamEvent(e: StreamEvent): EvidenceEntry;
  // Sets the current rung, then appends a `rung` entry (stamped with the new rung).
  setRung(id: string): EvidenceEntry;
  entries(): readonly EvidenceEntry[];
  subscribe(listener: (entry: EvidenceEntry) => void): () => void;
  // Live: turns false if the store degrades to memory mid-session.
  readonly persisted: boolean;
  readonly sessionId: string;
}

export interface CreateRecordOptions {
  store: EvidenceStore;
  now?: () => number;
  sessionId?: string;
}

const newSessionId = (): string =>
  globalThis.crypto?.randomUUID?.() ??
  `s-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

export function createRecord(opts: CreateRecordOptions): EvidenceRecord {
  const { store } = opts;
  const now = opts.now ?? Date.now;
  const sessionId = opts.sessionId ?? newSessionId();
  const log: EvidenceEntry[] = [...store.load()];
  const listeners = new Set<(e: EvidenceEntry) => void>();
  const tracker = createRunTracker();

  let seq = 0;
  let rung: string | null = null;
  // Rebuild seq, rung and open-run state from what the store already holds, so
  // a reload continues the sequence and a reload mid-run still abandons it.
  for (const e of log) {
    if (e.seq > seq) seq = e.seq;
    if (e.kind === "rung") rung = e.enteredRung;
    else if (e.kind === "student-event") tracker.observe(e.name, e.data, e.seq);
  }

  const append = (draft: EvidenceDraft): EvidenceEntry => {
    const entry = { seq: ++seq, at: now(), rung, ...draft } as EvidenceEntry;
    log.push(entry);
    store.append(entry);
    for (const l of [...listeners]) {
      try {
        l(entry);
      } catch {
        // A listener must not break the record.
      }
    }
    return entry;
  };

  const self: EvidenceRecord = {
    append,
    appendStreamEvent(e) {
      const entry = append({ kind: "student-event", name: e.name, data: e.data });
      const t = tracker.observe(e.name, e.data, entry.seq);
      if (t.kind === "abandoned") append({ kind: "abandoned", startedSeq: t.startedSeq });
      return entry;
    },
    setRung(id) {
      rung = id;
      return append({ kind: "rung", enteredRung: id });
    },
    entries: () => log,
    subscribe(l) {
      listeners.add(l);
      return () => {
        listeners.delete(l);
      };
    },
    get persisted() {
      return store.persisted;
    },
    sessionId,
  };

  append({ kind: "session", sessionId, persisted: store.persisted });
  return self;
}
