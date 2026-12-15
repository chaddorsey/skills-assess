// Plan 031 unit M (M1; docs/completion/031-M.md): "Change my mind" on Evolution Readiness's rows path. The real ER
// situations reader and the common rows source (createRowsSituationsSource with its `counterclaims` option), the real
// family-neutral raiser over evo's real members and counterclaim port (sims/counterclaim-ports.ts: evo's arc reader), and
// a stand-in session that records what it is asked to pose. Records are built as the page builds them (er-arc.test.ts's
// way): stream events through the app's record, the model's state (three-sunlight's leaf-size counts) in their data.
import { EVO_CLAIM_MAP, EVO_PROPOSED_STATEMENTS, EVO_TRIADS, type EvidenceEntry } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { ER_PAGE_TABLE } from "@hazbot/contracts";
import { ER_SCAFFOLD_DEFAULTS, ER_SITUATION_ROWS } from "../../curricula/evolution-readiness/situations";
import { createRecord } from "../../evidence/record";
import { createMemoryStore } from "../../evidence/store";
import { COUNTERCLAIM_PORTS } from "../../sims/counterclaim-ports";
import { erRunLifecycle } from "../../sims/evolution-readiness/run-lifecycle";
import { counterclaimsOf, createCounterclaimRaiser } from "./counterclaims";
import { createErSituationsReader } from "./er-situations-reader";
import { createRowsSituationsSource } from "./rows-situations";

const MODEL_OF = new Map<string, string>(ER_PAGE_TABLE.map((r) => [r.id, r.incarnation]));
type Sizes = Record<string, number>;
// The young of one size-5 parent, one a size bigger and one smaller: ST-E-014 shown (er-arc.test.ts SCRIPTED).
const SCRIPTED: Sizes = { "5": 5, "4": 1, "6": 1 };
const PORT = COUNTERCLAIM_PORTS["evolution-readiness"]!;
const CC = counterclaimsOf({ table: EVO_PROPOSED_STATEMENTS, map: EVO_CLAIM_MAP, triads: EVO_TRIADS, reads: PORT.reads });

function world(page: string, o: { counter?: boolean; present?: boolean } = {}) {
  let t = 1_000_000;
  const timers: { at: number; fn: () => void; live: boolean }[] = [];
  const r = createRecord({ store: createMemoryStore([], "evolution-readiness"), now: () => t, sessionId: "er-cc", runLifecycle: erRunLifecycle });
  r.setRung(page);
  const posed: string[] = [];
  const schedule = (fn: () => void, ms: number) => {
    const x = { at: t + ms, fn, live: true };
    timers.push(x);
    return () => {
      x.live = false;
    };
  };
  const src = createRowsSituationsSource({
    record: r,
    reader: createErSituationsReader(ER_SITUATION_ROWS),
    defaults: ER_SCAFFOLD_DEFAULTS,
    poser: { whyNot: () => "no card in this test", pose: () => null },
    dispatch: () => undefined,
    schedule,
    now: () => t,
    ...(o.counter !== false
      ? {
          counterclaims: {
            raiser: createCounterclaimRaiser({ counterclaims: CC, reader: PORT.reader, poseable: (p, claim) => CC.counterable(p).includes(claim) }),
            present: (claim: string, key: string) => (posed.push(`${claim} ${key.replace(/:\d+:/, ":<seq>:")}`), o.present ?? true),
          },
        }
      : {}),
  });
  const until = (to: number) => {
    for (;;) {
      const due = timers.filter((x) => x.live && x.at <= to).sort((a, b) => a.at - b.at)[0];
      if (!due) break;
      due.live = false;
      t = Math.max(t, due.at);
      due.fn();
    }
    t = Math.max(t, to);
  };
  const model = MODEL_OF.get(page)!;
  const state = (sizes: Sizes, running: boolean) => ({ model, date: t, season: "summer", running, counts: { "varied plants": { total: Object.values(sizes).reduce((a, b) => a + b, 0), by: { size: sizes } } }, settings: {} });
  const ev = (name: string, data: Record<string, unknown> = {}) => {
    until(t + 1000);
    r.appendStreamEvent({ name, data, at: t });
  };
  const run = (first: Sizes, end: Sizes) => {
    ev("ModelStarted", { tick: 0, phase: "setup", state: state(first, true) });
    ev("ModelStopped", { by: "student", tick: 80, phase: "running", state: state(end, false) });
  };
  const decisions = () => src.decisions().filter((d) => d.row === "R-prove").map((d) => `${d.claim} ${d.outcome}${d.why ? `: ${d.why}` : ""}`);
  return { r, posed, run, reset: () => ev("ModelReset", {}), quiet: (ms = 60_000) => until(t + ms), decisions, entries: (): readonly EvidenceEntry[] => r.entries() };
}

describe("plan 031 M1: Change my mind on evo's rows path", () => {
  // The same close also bears on ST-E-018 (its counterpart ST-E-012, young appearing, was shown): the scheduler's one
  // counterclaim per visit suppresses it.
  it("a2p7: a run whose young differ from their parent (ST-E-014 shown) -> after the quiet interval, ST-E-015 is posed (its counterpart was shown), key R-prove:<seq>:ST-E-015; ST-E-018 suppressed (one per visit)", () => {
    const w = world("a2p7");
    w.run({ "5": 1 }, SCRIPTED);
    w.quiet();
    expect(w.posed).toEqual(["ST-E-015 R-prove:<seq>:ST-E-015"]);
    expect(w.decisions()).toEqual(["ST-E-015 delivered", "ST-E-018 suppressed: budget: one counterclaim already this visit"]);
  });

  it("a run that shows nothing it bears on: nothing; without the option: nothing (as before M)", () => {
    const a = world("a2p7");
    a.run({ "5": 1 }, { "5": 1 });
    a.quiet();
    expect(a.posed).toEqual([]);
    const b = world("a2p7", { counter: false });
    b.run({ "5": 1 }, SCRIPTED);
    b.quiet();
    expect(b.decisions()).toEqual([]);
  });

  it("the common scheduler's limits: one per visit (a second close on the visit poses nothing more)", () => {
    const w = world("a2p7");
    w.run({ "5": 1 }, SCRIPTED);
    w.quiet();
    w.reset();
    w.run({ "5": 1 }, SCRIPTED);
    w.quiet();
    expect(w.posed).toHaveLength(1);
  });

  it("answered first (the student's own stance on ST-E-015 before the run): never raised (ST-E-018 is posed instead)", () => {
    const w = world("a2p7");
    const p = w.r.append({ kind: "statement", statementId: "ST-E-015", presenter: "activity", words: "w", response: null, supportSeq: null } as never);
    w.r.append({ kind: "statement", statementId: "ST-E-015", posedSeq: p.seq, response: "wonder", evidence: [], prediction: null, assistance: "unaided", supportSeq: null } as never);
    w.run({ "5": 1 }, SCRIPTED);
    w.quiet();
    expect(w.posed).toEqual(["ST-E-018 R-prove:<seq>:ST-E-018"]);
  });

  it("a refusal by the session is recorded as refused (the decision), and is not retried", () => {
    const w = world("a2p7", { present: false });
    w.run({ "5": 1 }, SCRIPTED);
    w.quiet();
    // A refusal uses no counterclaim of the visit (flood's scheduler), so the other one due is tried, and refused too.
    expect(w.decisions()).toEqual(["ST-E-015 refused", "ST-E-018 refused"]);
    w.quiet();
    expect(w.posed).toHaveLength(2);
  });
});
