import type {
  AssistanceStamp,
  EvidenceDraft,
  EvidenceEntry,
  StreamEvent,
  StudentEventEntry,
  ThinkingEntry,
} from "@hazbot/contracts";
import { createRunTracker } from "./runs";
import type { EvidenceStore } from "./store";
import { upgradeEntry } from "./upgrade";

type Stamped = "seq" | "at" | "rung" | "assistance" | "supportSeq";
// (`kept` is part of the subject: the hook may read it.)

// What the `assist` hook is shown: the entry about to be appended, complete
// except for its stamps. For a stream event `actor` and `causeSeq` are
// already decided, so the hook can tell a Hazbot-opened graph from a
// student-opened one.
export type AssistSubject = Omit<StudentEventEntry, Stamped> | Omit<ThinkingEntry, Stamped>;
export type AssistHook = (subject: AssistSubject) => AssistanceStamp;

const UNAIDED: AssistanceStamp = { assistance: "unaided", supportSeq: null };

export interface EvidenceRecord {
  append(draft: EvidenceDraft): EvidenceEntry;
  // Appends one event of the simulation's stream as a `student-event`,
  // attributed to the student unless an expected echo claims it.
  appendStreamEvent(e: StreamEvent): EvidenceEntry;
  // The simulation logs what Hazbot does to it exactly as if the student had
  // done it (plan KE4). Whoever causes such an event registers it here: the
  // NEXT stream event named `name` that arrives no later than `ttlMs` after
  // this call is stamped `actor: "hazbot"` and `causeSeq`, and uses the
  // expectation up. Expectations for one name are used oldest first; one
  // that runs out is dropped and the event is the student's. A `ttlMs` that
  // is not a positive finite number registers nothing. Expectations are held
  // in memory only: they do not survive a reload.
  expectEcho(name: string, causeSeq: number, ttlMs: number): void;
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
  // The clock for `at` stamps and for the echo window. Defaults to Date.now.
  now?: () => number;
  sessionId?: string;
  // Called at append time for every `student-event` and `thinking` entry, to
  // say what help it was produced under (plan KE4). Unit E6's ladder supplies
  // it. Absent — or if it throws — the stamp is unaided / null. A stamp given
  // in the draft itself is kept and the hook's value for that field unused.
  assist?: AssistHook;
}

const newSessionId = (): string =>
  globalThis.crypto?.randomUUID?.() ??
  `s-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

export function createRecord(opts: CreateRecordOptions): EvidenceRecord {
  const { store } = opts;
  const now = opts.now ?? Date.now;
  const sessionId = opts.sessionId ?? newSessionId();
  // Entries written before KE4 lack the attribution and assistance fields;
  // they are read as student / unaided (upgrade.ts). Storage is not rewritten.
  const log: EvidenceEntry[] = store.load().map(upgradeEntry);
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

  const assistFor = (subject: AssistSubject): AssistanceStamp => {
    if (!opts.assist) return UNAIDED;
    try {
      return opts.assist(subject) ?? UNAIDED;
    } catch {
      // A failing hook must not break the record.
      return UNAIDED;
    }
  };

  // Fills in what a draft may leave out (EvidenceDraft). Key order is fixed
  // here so the exported bytes do not depend on how a draft was built.
  const complete = (draft: EvidenceDraft): object => {
    if (draft.kind === "student-event") {
      const { assistance, supportSeq, actor, causeSeq, ...rest } = draft;
      const subject = { ...rest, actor: actor ?? "student", causeSeq: causeSeq ?? null };
      const stamp = assistance !== undefined && supportSeq !== undefined ? UNAIDED : assistFor(subject);
      return {
        ...subject,
        assistance: assistance ?? stamp.assistance,
        supportSeq: supportSeq !== undefined ? supportSeq : stamp.supportSeq,
      };
    }
    if (draft.kind === "thinking") {
      const { assistance, supportSeq, kept, ...rest } = draft;
      // `kept` (plan amendment 19) defaults to false; only the box's "I still
      // think this" control sets it.
      const subject = { ...rest, kept: kept ?? false };
      const stamp = assistance !== undefined && supportSeq !== undefined ? UNAIDED : assistFor(subject);
      return {
        ...subject,
        assistance: assistance ?? stamp.assistance,
        supportSeq: supportSeq !== undefined ? supportSeq : stamp.supportSeq,
      };
    }
    return draft;
  };

  // Echoes expected from the simulation, oldest first (see expectEcho).
  const echoes: { name: string; causeSeq: number; until: number }[] = [];
  const claimEcho = (name: string): number | null => {
    const t = now();
    for (let i = echoes.length - 1; i >= 0; i--) if (echoes[i]!.until < t) echoes.splice(i, 1);
    const i = echoes.findIndex((x) => x.name === name);
    return i < 0 ? null : echoes.splice(i, 1)[0]!.causeSeq;
  };

  const append = (draft: EvidenceDraft): EvidenceEntry => {
    const body = complete(draft);
    const entry = { seq: ++seq, at: now(), rung, ...body } as EvidenceEntry;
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
      const causeSeq = claimEcho(e.name);
      const entry = append({
        kind: "student-event",
        name: e.name,
        data: e.data,
        actor: causeSeq === null ? "student" : "hazbot",
        causeSeq,
      });
      const t = tracker.observe(e.name, e.data, entry.seq);
      if (t.kind === "abandoned") append({ kind: "abandoned", startedSeq: t.startedSeq });
      return entry;
    },
    expectEcho(name, causeSeq, ttlMs) {
      if (!(Number.isFinite(ttlMs) && ttlMs > 0)) return;
      echoes.push({ name, causeSeq, until: now() + ttlMs });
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
