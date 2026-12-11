// Plan 023, unit EC7 (decision D6, layer 1): the runs of an Evolution Readiness record, from the events of plan 022's
// frozen interface (contracts ER_EVENTS, K8). Pure: no page global, no clock.
//
// Plan 022 K11's rule (the run lifecycle ER3 builds): a run opens at the first `ModelStarted` after a load or a reset,
// pauses and resumes on stop and start, completes on `ModelStopped {by: "model"}` or `ModelReset`, and is abandoned by
// a new session. This fold follows it and says, for each run, how it stands now:
//  - `running`: started (or resumed) and not stopped since;
//  - `paused`: the student stopped it (`ModelStopped {by: "student"}`, the shell's stop inside a student's press);
//    a later `ModelStarted` resumes the same run (same number, `endedSeq` back to null);
//  - `completed`: the model stopped it (`ModelStopped {by: "model"}`: every model that ends itself shows its verdict
//    then), or the student reset it (`ModelReset`, from running or from a pause);
//  - `abandoned`: a new load (`ModelLoaded`) or a new session (a `session` entry) came while it was running.
// A run is CLOSED when it is paused or completed (best guess EC7-2, docs/completion/023-EC7.md): most of these models
// never end themselves, and a student who pauses to look has finished an observation; plan 022's three captured
// streams end that way (`log-stream-hawk-rabbit-evolution.jsonl`: one run, started, then stopped by the student).
// `closedBy` says whose act closed it: "student" (a pause or a reset) or "model" (the model's own stop); `endedSeq` is
// the seq of that act. A paused run that is later reset is completed by the reset.
//
// The tracker runs over the whole record, as the Lab's does (sims/lab/facts/fold.ts): a load or session on any page
// ends a running run. A run belongs to the page of its first `ModelStarted` (the entry's `rung`).
import type { EvidenceEntry, StudentEventEntry } from "@hazbot/contracts";

export type ErRunStatus = "running" | "paused" | "completed" | "abandoned";

export interface ErRunSpan {
  readonly page: string;
  // 1, 2, … in order of opening on the page.
  readonly run: number;
  readonly startedSeq: number;
  readonly endedSeq: number | null;
  readonly status: ErRunStatus;
  readonly closedBy: "student" | "model" | null;
  // The act that ended it: a stop, a reset, a load, a session.
  readonly how: "stop" | "reset" | "load" | "session" | null;
  // How many times the student paused it.
  readonly pauses: number;
}

export const isClosed = (r: Pick<ErRunSpan, "status">): boolean => r.status === "paused" || r.status === "completed";

const byOf = (data: unknown): unknown => (typeof data === "object" && data !== null ? (data as { by?: unknown }).by : undefined);

interface Draft {
  page: string;
  run: number;
  startedSeq: number;
  endedSeq: number | null;
  status: ErRunStatus;
  closedBy: "student" | "model" | null;
  how: ErRunSpan["how"];
  pauses: number;
}

// Every run of the record, in order of opening, each with its page.
export function erRunSpans(entries: readonly EvidenceEntry[]): ErRunSpan[] {
  const all: Draft[] = [];
  const numbers = new Map<string, number>();
  // The run that is running or paused (resumable), if any.
  let current: Draft | null = null;
  const end = (r: Draft, seq: number, status: ErRunStatus, closedBy: Draft["closedBy"], how: Draft["how"]) => Object.assign(r, { endedSeq: seq, status, closedBy, how });
  for (const e of entries) {
    if (e.kind === "session") {
      if (current?.status === "running") end(current, e.seq, "abandoned", null, "session");
      current = null;
      continue;
    }
    if (e.kind !== "student-event") continue;
    const ev = e as StudentEventEntry;
    switch (ev.name) {
      case "ModelLoaded":
        if (current?.status === "running") end(current, ev.seq, "abandoned", null, "load");
        current = null;
        break;
      case "ModelStarted":
        if (current?.status === "paused") Object.assign(current, { endedSeq: null, status: "running", closedBy: null, how: null });
        else if (current === null || current.status !== "running") {
          const page = ev.rung ?? "";
          const n = (numbers.get(page) ?? 0) + 1;
          numbers.set(page, n);
          current = { page, run: n, startedSeq: ev.seq, endedSeq: null, status: "running", closedBy: null, how: null, pauses: 0 };
          all.push(current);
        }
        break;
      case "ModelStopped":
        if (current?.status !== "running") break;
        if (byOf(ev.data) === "model") {
          end(current, ev.seq, "completed", "model", "stop");
          current = null;
        } else {
          end(current, ev.seq, "paused", "student", "stop");
          current.pauses++;
        }
        break;
      case "ModelReset":
        if (current !== null) end(current, ev.seq, "completed", "student", "reset");
        current = null;
        break;
    }
  }
  return all.map((r) => ({ ...r }));
}

// Whether a run is running now (S8 `runOpen`). A paused run is closed (above), so it is not open.
export function erRunOpen(entries: readonly EvidenceEntry[]): boolean {
  const spans = erRunSpans(entries);
  return spans.length > 0 && spans.at(-1)!.status === "running";
}
