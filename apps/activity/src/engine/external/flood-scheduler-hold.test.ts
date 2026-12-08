// Plan 019, unit F4c (docs/completion/019-F4c.md): the common scheduler's option `holdOnQuiet`. A candidate the
// carrier refuses on the page's quiet interval, with the interval's end (`{ ok: false, retryAt }`), is held and
// offered again when that time passes; one held at a time; dropped at a page change, a posing, an answer to its
// claim, a card delivered, or the caller's `holdRecheck`. Without the option a `{ ok: false, retryAt }` is a refusal
// like `false`, and nothing is held. SYNTHETIC entries and candidates only (the scheduler alone).
import { describe, expect, it } from "vitest";
import type { EvidenceEntry } from "@hazbot/contracts";
import { createFloodScheduler, type FloodCarry, type FloodDecision, type FloodSchedulerOptions } from "./flood-scheduler";
import type { FloodCandidate } from "./flood-situations";
import type { FloodTriggerFired } from "./flood-triggers";

const PAGE = "a2p6";
const Q = 20_000;
let seq = 0;
const base = { rung: PAGE, actor: "system", assistance: "unaided", supportSeq: null, causeSeq: null };
const rung = (at: number, page = PAGE): EvidenceEntry => ({ ...base, seq: ++seq, at, rung: page, kind: "rung", enteredRung: page }) as unknown as EvidenceEntry;
const act = (at: number): EvidenceEntry => ({ ...base, seq: ++seq, at, kind: "student-event", name: "SidePanelTabChanged", data: { value: "gauge1" }, actor: "student" }) as unknown as EvidenceEntry;
const posing = (at: number, statementId: string): EvidenceEntry => ({ ...base, seq: ++seq, at, kind: "statement", statementId, response: null }) as unknown as EvidenceEntry;
const card = (claim: string, e: EvidenceEntry): FloodCandidate => ({
  row: "R-card", situation: "S7", folded: null, move: "pose:flood-card", claim, page: PAGE, triggerSeq: e.seq, at: e.at, card: true, check: "moment", moment: { claim }, points: [], signPair: false,
});
const show = (ds: readonly FloodDecision[]) => ds.map((d) => `${d.candidate.claim} ${d.outcome}${d.heldUntil === undefined ? "" : ` held to ${d.heldUntil}`}`);

// A visit entered at 0; two cards raised at an act at 1 s (due at 21 s).
function visit(opts: FloodSchedulerOptions) {
  seq = 0;
  const s = createFloodScheduler({}, opts);
  const r = rung(0);
  s.observe(r, [{ trigger: "page-entered", seq: r.seq, page: PAGE, visit: 1 }], [], []);
  const a = act(1_000);
  s.observe(a, [], [], [card("A", a), card("B", a)]);
  return { s, due: a.at + Q };
}
// The page's quiet interval runs to `until`: before it, every start is refused with that end.
const quietUntil =
  (until: number, now: () => number, carried: string[]): FloodCarry =>
  (c) => {
    if (now() < until) return { ok: false, retryAt: until };
    carried.push(c.claim ?? "");
    return true;
  };

describe("holdOnQuiet (F4c)", () => {
  it("the first card refused on the quiet interval is held and delivered when it ends, at no other time", () => {
    const { s, due } = visit({ holdOnQuiet: true });
    let now = due;
    const carried: string[] = [];
    const carry = quietUntil(30_000, () => now, carried);
    expect(show(s.deliver(due, carry))).toEqual(["A refused held to 30000", "B refused"]);
    expect(s.pending()).toEqual([]);
    expect(s.nextDue()).toBe(30_000);
    expect(s.deliver(29_999, carry)).toEqual([]);
    now = 30_000;
    expect(show(s.deliver(30_000, carry))).toEqual(["A delivered"]);
    expect(carried).toEqual(["A"]);
    expect(s.nextDue()).toBeNull();
  });

  it("without the option a refusal with retryAt is a refusal like false: nothing held, nothing due", () => {
    for (const opts of [{}, { holdOnQuiet: false }]) {
      const { s, due } = visit(opts);
      const carry = quietUntil(30_000, () => due, []);
      expect(show(s.deliver(due, carry))).toEqual(["A refused", "B refused"]);
      expect(s.nextDue()).toBeNull();
    }
  });

  it("a student act after the hold: the scheduler's own quiet interval still applies (due at the later of the two)", () => {
    const { s, due } = visit({ holdOnQuiet: true });
    s.deliver(due, quietUntil(30_000, () => due, []));
    s.observe(act(25_000), [], [], []);
    expect(s.nextDue()).toBe(45_000);
  });

  it("dropped at a page change, at a posing, at an answer to its claim, and when the recheck says no", () => {
    const drops: [string, (s: ReturnType<typeof visit>["s"]) => void, FloodSchedulerOptions][] = [
      ["page-left", (s) => s.observe(rung(25_000, "a2p7"), [{ trigger: "page-left", seq, page: PAGE, visit: null, leftOpen: null }], [], []), {}],
      ["posing", (s) => s.observe(posing(25_000, "Z"), [], [], []), {}],
      ["answer", (s) => s.observe(act(25_000), [{ trigger: "stance-given", seq, source: "statement", statementId: "A", posedSeq: 1, response: "agree" }], [], []), {}],
      ["recheck", () => {}, { holdRecheck: () => false }],
    ];
    for (const [, drop, extra] of drops) {
      const { s, due } = visit({ holdOnQuiet: true, ...extra });
      let now = due;
      const carried: string[] = [];
      const carry = quietUntil(30_000, () => now, carried);
      s.deliver(due, carry);
      drop(s);
      now = 60_000;
      expect(s.deliver(60_000, carry)).toEqual([]);
      expect(carried).toEqual([]);
    }
  });

  it("one held at a time: a later quiet refusal replaces the hold", () => {
    const { s, due } = visit({ holdOnQuiet: true });
    let now = due;
    const carried: string[] = [];
    let until = 30_000;
    const carry: FloodCarry = (c) => (now < until ? { ok: false, retryAt: until } : (carried.push(c.claim ?? ""), true));
    expect(show(s.deliver(due, carry))).toEqual(["A refused held to 30000", "B refused"]);
    // A card raised by a non-act entry at 25 s, due at once; the page's interval was extended to 50 s meanwhile.
    s.add([card("C", posing(25_000, "unused"))]);
    until = 50_000;
    now = 25_000;
    expect(show(s.deliver(25_000, carry))).toEqual(["C refused held to 50000"]);
    // A's hold was replaced: nothing at 30 s.
    expect(s.nextDue()).toBe(50_000);
    now = 50_000;
    expect(show(s.deliver(50_000, carry))).toEqual(["C delivered"]);
    expect(carried).toEqual(["C"]);
    expect(s.nextDue()).toBeNull();
  });
});
