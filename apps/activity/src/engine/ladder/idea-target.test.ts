// Plan 007, unit T5: an idea target on the ladder. It is started only at the
// ask rung with ceiling 6, dispatches nothing, writes one `support` naming the
// statement, and ends `taken` on an answer to that statement (any answer).
import type { EvidenceDraft, EvidenceEntry } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { createLadder, type LadderDispatchHandle } from "./index";

function world() {
  const entries: EvidenceEntry[] = [];
  let t = 1_000;
  const timers: { at: number; fn: () => void }[] = [];
  const listeners = new Set<(e: EvidenceEntry) => void>();
  const append = (d: EvidenceDraft): EvidenceEntry => {
    const e = { seq: entries.length + 1, at: t, rung: "a2p5", ...d } as unknown as EvidenceEntry;
    entries.push(e);
    for (const l of listeners) l(e);
    return e;
  };
  const dispatched: unknown[] = [];
  const ladder = createLadder({
    dispatch: (r) => {
      dispatched.push(r);
      const p = Promise.resolve({ ok: true as const, seq: 0 });
      return { accepted: p, completed: p } satisfies LadderDispatchHandle;
    },
    append,
    subscribe: (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    now: () => t,
    schedule: (fn, ms) => {
      const x = { at: t + ms, fn };
      timers.push(x);
      return () => timers.splice(timers.indexOf(x), 1);
    },
  });
  const advance = (ms: number) => {
    t += ms;
    for (const x of timers.filter((y) => y.at <= t)) {
      timers.splice(timers.indexOf(x), 1);
      x.fn();
    }
  };
  return { entries, ladder, append, dispatched, advance };
}

describe("an idea target on the ladder (plan 007, T5)", () => {
  it("is refused at any rung but 6, with any ceiling but 6, with words or fade; an unknown id is not a target", () => {
    const { ladder } = world();
    expect(ladder.start({ name: "rival", target: "ST-W-012", rung: 1 }, { ceiling: 6 })).toMatchObject({ ok: false, reason: "invalid-request" });
    expect(ladder.start({ name: "rival", target: "ST-W-012", rung: 6 }, { ceiling: 7 })).toMatchObject({ ok: false, reason: "invalid-request" });
    expect(ladder.start({ name: "rival", target: "ST-W-012", rung: 6 }, { ceiling: 6, fade: true })).toMatchObject({ ok: false, reason: "invalid-request" });
    expect(ladder.start({ name: "rival", target: "ST-W-012", rung: 6 }, { ceiling: 6, ask: { presenter: "activity", text: "x" } })).toMatchObject({ ok: false, reason: "invalid-request" });
    expect(ladder.start({ name: "rival", target: "ST-TEST-1" as never, rung: 6 }, { ceiling: 6 })).toMatchObject({ ok: false, reason: "invalid-request" });
  });

  it("at the ask rung: one support naming the statement, nothing dispatched; an answer to it is uptake, another statement's is not", () => {
    const w = world();
    expect(w.ladder.start({ name: "rival", target: "ST-W-012", rung: 6 }, { ceiling: 6, decisionKey: "statement:1" })).toEqual({ ok: true, episode: 1, rung: 6 });
    expect(w.entries).toMatchObject([{ kind: "support", intent: "rival", target: "ST-W-012", ladderRung: 6, presenter: "activity", source: "rules", decisionKey: "statement:1" }]);
    expect("words" in w.entries[0]!).toBe(false);
    expect(w.dispatched).toEqual([]);
    const answer = (statementId: string) =>
      w.append({ kind: "statement", statementId, posedSeq: 2, response: "agree", evidence: [{ kind: "run", run: 1 }], prediction: null, assistance: "prompted-content", supportSeq: 1 } as EvidenceDraft);
    answer("ST-W-013");
    expect(w.ladder.state().open).not.toBeNull();
    answer("ST-W-012");
    expect(w.ladder.state().open).toBeNull();
    expect(w.entries.at(-1)).toMatchObject({ kind: "uptake", supportSeq: 1, outcome: "taken" });
    expect(w.ladder.state().budget.started).toBe(1);
  });

  it("with no answer it times out after the ask rung's wait and starts the quiet interval", () => {
    const w = world();
    w.ladder.start({ name: "compare", target: "ST-W-011", rung: 6 }, { ceiling: 6 });
    w.advance(30_000);
    expect(w.entries.at(-1)).toMatchObject({ kind: "uptake", supportSeq: 1, outcome: "timed-out" });
    expect(w.ladder.state().budget.lastEndedAt).not.toBeNull();
    expect(w.ladder.start({ name: "notice", target: "graph-tab", rung: 1 })).toMatchObject({ ok: false, reason: "quiet-interval" });
  });
});
