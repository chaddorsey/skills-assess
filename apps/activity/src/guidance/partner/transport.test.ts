// Plan 033, unit F2: the simulated transport. Every recorded exchange is replayed on a virtual clock with
// `globalThis.fetch` replaced by a function that counts its calls and throws: the count stays 0 in the local, shadow
// and recorded-partner runs. One named test per row of the plan's F2 fault table (eight rows), then the five exit
// demonstrations, then what never happens after silence or failure.
import { readFileSync, readdirSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { journalProblem } from "../journal";
import { replayFixture, type ReplayFixture } from "../replay";
import { renderExchange, replayExchange, type ExchangeTrace, type RecordedExchange } from "./replay";

// The network guard: any fetch is counted and refused.
let fetchCalls = 0;
const realFetch = globalThis.fetch;
beforeAll(() => {
  globalThis.fetch = ((..._args: unknown[]) => {
    fetchCalls++;
    throw new Error("unit F2 makes no network request");
  }) as typeof fetch;
});
afterAll(() => {
  globalThis.fetch = realFetch;
});

const DIR = new URL("../../../../../fixtures/guidance/", import.meta.url);
const read = <T>(name: string): T => JSON.parse(readFileSync(new URL(name, DIR), "utf8")) as T;
const NAMES = readdirSync(new URL("partner/", DIR)).filter((n) => n.endsWith(".exchange.json")).map((n) => n.replace(".exchange.json", "")).sort();
function run(name: string): ExchangeTrace {
  const rec = read<RecordedExchange>(`partner/${name}.exchange.json`);
  return replayExchange(name, read<ReplayFixture>(`${rec.fixture}.json`), rec);
}
const types = (t: ExchangeTrace, type: string) => t.journal.filter((r) => r.payload.type === type);
const nothingShown = (t: ExchangeTrace) => {
  expect(t.shown).toEqual([]);
  expect(types(t, "delivery")).toEqual([]);
  expect(t.result!.requestToDisplayMs).toBeNull();
};

describe("the F2 fault table", () => {
  it("row 1 · provider suppression before generation: status, reason and accepted interval stored; no visible reply", () => {
    const t = run("suppressed");
    expect(t.result).toMatchObject({ outcome: "suppressed", code: "partner:suppressed", reason: "opportunity_cadence", reserved: false, attempts: 1, acknowledged: 1 });
    nothingShown(t);
    expect(t.reservations).toBe(0);
    expect(types(t, "exchange").at(-1)!.payload).toMatchObject({ outcome: "suppressed", reason: "opportunity_cadence" });
  });

  it("row 2 · model no_reply: the disposition is stored as its own outcome; no reservation, no fallback cue, no assumed failure", () => {
    const t = run("no-reply");
    expect(t.result).toMatchObject({ outcome: "no-reply", code: "partner:no-reply", reserved: false, recovery: "none" });
    expect(t.result!.outcome).not.toBe("suppressed");
    expect(t.result!.outcome).not.toBe("failed");
    nothingShown(t);
    expect(types(t, "reservation")).toEqual([]);
    expect(t.localPicks).toBe(0);
    // Its accepted activity still advances the acknowledged cursor: silence is a delivered answer.
    expect(t.result!.acknowledged).toBeGreaterThan(0);
  });

  it("row 3 · invalid response, missing match: no native action; recorded invalid, never manufactured as silence", () => {
    for (const [name, reason] of [["invalid-response", "bad-disposition"], ["missing-match", "wrong-request"]] as const) {
      const t = run(name);
      expect(t.result).toMatchObject({ outcome: "invalid", code: "partner:invalid", reason, reserved: false, acknowledged: 0 });
      expect(t.result!.outcome).not.toBe("no-reply");
      nothingShown(t);
    }
  });

  it("row 4 · late or repeated result: a reply for an earlier state is stale with no exposure; a duplicate is ignored", () => {
    const late = run("new-run-in-flight");
    expect(late.result).toMatchObject({ outcome: "stale", code: "partner:stale", reason: "cancel:new-run", reserved: false });
    nothingShown(late);
    // The decision is retained in the record, and its components have stale receipts.
    expect(types(late, "withdrawal").map((r) => r.payload.type === "withdrawal" && r.payload.code)).toEqual(["cancel:new-run"]);
    expect(late.receipts.map((r) => [r.component, r.status])).toEqual([["show-setup", "stale"], ["message", "stale"]]);
    const twice = run("repeated-result");
    expect(twice.result).toMatchObject({ outcome: "reply", duplicates: 1 });
    expect(twice.shown.filter((s) => s.what === "message")).toHaveLength(1);
    expect(twice.shown.filter((s) => s.what === "highlight")).toHaveLength(1);
    expect(twice.reservations).toBe(1);
  });

  it("row 5 · undeclared target, operation or mismatched interactive: the directive is rejected; a tour with one bad step is rejected whole", () => {
    const undeclared = run("undeclared-target");
    expect(undeclared.shown.map((s) => s.what)).toEqual(["message"]);
    expect(undeclared.receipts.find((r) => r.component === "show-setup")).toMatchObject({ status: "refused" });
    const other = run("mismatched-interactive");
    expect(other.shown.map((s) => s.what)).toEqual(["message"]);
    const tour = run("tour-with-bad-step");
    expect(tour.shown.map((s) => s.what)).toEqual(["message"]);
    expect(tour.receipts.filter((r) => r.component === "review-two-runs").map((r) => [r.step, r.status])).toEqual([["claim", "refused"]]);
    for (const t of [undeclared, other, tour]) expect(JSON.stringify(t.journal)).not.toContain("SYNTHETIC");
  });

  it("row 6 · authorized delivery: one reservation, permission before presenting, the message first, then directives, each with scoped receipts", () => {
    const t = run("message-and-highlight");
    expect(t.result).toMatchObject({ outcome: "reply", code: "partner:reply", reserved: true, requestToDisplayMs: 900, requestToTerminalMs: 900 });
    expect(t.shown).toEqual([{ what: "message", target: null, atMs: 900 }, { what: "highlight", target: "setup-button", atMs: 900 }]);
    expect(t.receipts.map((r) => `${r.component}/${r.phase}=${r.status}`)).toEqual(["exchange/permitted=ok", "message/reserved=ok", "message/final=rendered", "show-setup/reserved=ok", "show-setup/final=rendered"]);
    expect(t.reservations).toBe(1);
    expect(types(t, "delivery").map((r) => r.payload.type === "delivery" && [r.payload.realization, r.payload.presenter, r.payload.render])).toEqual([["partner:message", "tutor", "confirmed"], ["partner:highlight", "tutor", "confirmed"]]);
    // The reservation is journaled before either delivery row.
    const order = t.journal.map((r) => r.payload.type);
    expect(order.indexOf("reservation")).toBeLessThan(order.indexOf("delivery"));
  });

  it("row 7 · closed panel, two tabs, a stalled reservation: one permission winner, at most one presentation; an unknown render is not an absence", () => {
    const tabs = run("two-tabs");
    expect(tabs.result).toMatchObject({ outcome: "reply", reason: "presentation-permitted-elsewhere", requestToDisplayMs: null });
    expect(tabs.shown).toEqual([]);
    const closed = run("closed-panel-unknown-render");
    expect(closed.receipts.filter((r) => r.phase === "final").map((r) => r.status)).toEqual(["unknown", "unknown"]);
    expect(types(closed, "delivery").every((r) => r.payload.type === "delivery" && r.payload.render === "unknown")).toBe(true);
    // An unknown display still has a display time (it may have been seen); a confirmed absence has none.
    expect(closed.result!.requestToDisplayMs).toBe(900);
    expect(closed.journal.some((r) => r.payload.type === "delivery" && r.payload.render === "absent")).toBe(false);
  });

  it("row 8 · timeout, disconnect, malformed stream, 409, 429, policy, safety: ordinary activity goes on; an uncertain turn is never resent under a new identity; safety handling comes first", () => {
    for (const name of ["timeout", "disconnect", "malformed-stream"]) {
      const t = run(name);
      expect(t.result, name).toMatchObject({ outcome: "failed", code: "partner:failed", recovery: "lookup-only", attempts: 1 });
      nothingShown(t);
    }
    for (const name of ["conflict-409", "policy"]) expect(run(name).result).toMatchObject({ outcome: "failed", recovery: "none", attempts: 1 });
    // 429: the SAME request once more, under the same fingerprint; then its reply is presented once.
    const limited = run("rate-limited-then-reply");
    expect(limited.result).toMatchObject({ outcome: "reply", attempts: 2, reserved: true });
    const sent = types(limited, "exchange").map((r) => (r.payload.type === "exchange" ? r.payload.fingerprint : ""));
    expect(new Set(sent).size).toBe(1);
    expect(limited.shown.filter((s) => s.what === "message")).toHaveLength(1);
    expect(limited.reservations).toBe(1);
    // Safety: the release's required handling is shown, the turn is recorded failed, and nothing pedagogical is shown.
    const safety = run("safety");
    expect(safety.result).toMatchObject({ outcome: "failed", reason: "safety", safetyHandled: true });
    expect(safety.shown.map((s) => s.what)).toEqual(["safety-handling"]);
    expect(safety.receipts.map((r) => [r.component, r.status])).toEqual([["safety", "rendered"]]);
  });
});

describe("the five exit demonstrations", () => {
  it("1 · a successful message and highlight", () => expect(run("message-and-highlight").result!.code).toBe("partner:reply"));

  it("2 · a tour interrupted midway: step one stands, step two is unavailable, nothing later is shown", () => {
    const t = run("tour-interrupted");
    expect(t.result).toMatchObject({ outcome: "reply", reserved: true, requestToDisplayMs: 900, requestToTerminalMs: 5000 });
    expect(t.shown.map((s) => [s.what, s.target, s.atMs])).toEqual([["message", null, 900], ["tour", "graph-tab", 900]]);
    expect(t.receipts.filter((r) => r.component === "review-two-runs" && r.phase === "final").map((r) => [r.step, r.status])).toEqual([["graph", "rendered"], ["setup", "unavailable"]]);
  });

  it("3 · a no-reply", () => expect(run("no-reply").result!.code).toBe("partner:no-reply"));
  it("4 · a suppressed request", () => expect(run("suppressed").result!.code).toBe("partner:suppressed"));

  it("5 · a new run while a reply is in flight: partner:stale, no exposure, and the new run is not credited to the reply", () => {
    const t = run("new-run-in-flight");
    expect(t.result!.code).toBe("partner:stale");
    expect(t.shown).toEqual([]);
    expect(types(t, "learner")).toEqual([]);
    expect(t.result!.requestToTerminalMs).toBe(900);
  });

  it("request-to-display and request-to-terminal are separate fields of the journal's exchange rows", () => {
    const row = types(run("tour-interrupted"), "exchange").at(-1)!.payload;
    expect(row).toMatchObject({ type: "exchange", requestToDisplayMs: 900 });
    expect(Object.keys(row)).toEqual(expect.arrayContaining(["requestToDisplayMs", "requestToTerminalMs", "sentAtMs", "receivedAtMs"]));
    const silent = types(run("no-reply"), "exchange").at(-1)!.payload;
    expect(silent).toMatchObject({ requestToDisplayMs: null, requestToTerminalMs: 700 });
  });
});

describe("what never happens", () => {
  it("after any failure or silence, local picks for that opportunity equal 0, and nothing is decided again", () => {
    for (const name of NAMES) {
      const t = run(name);
      expect(t.localPicks, name).toBe(0);
      // The local selector's only decision on this opportunity is the passive comparison made at the boundary.
      expect(t.journal.filter((r) => r.payload.type === "decision" && r.payload.source === "local").every((r) => r.payload.type === "decision" && r.payload.passive), name).toBe(true);
      if (t.result && t.result.outcome !== "reply") {
        expect(t.reservations, name).toBe(0);
        expect(t.shown.filter((s) => s.what !== "safety-handling"), name).toEqual([]);
      }
    }
  });

  it("quiet while a reply is in flight: the pending decision is withdrawn and the late reply shows nothing", () => {
    const t = run("quiet-in-flight");
    expect(t.result).toMatchObject({ outcome: "stale", reserved: false });
    expect(t.shown).toEqual([]);
    expect(types(t, "withdrawal").map((r) => r.payload.type === "withdrawal" && r.payload.code)).toEqual(["cancel:superseded"]);
  });

  it("no partner text reaches the journal, and every journal is valid", () => {
    for (const name of NAMES) {
      const t = run(name);
      expect(journalProblem(t.journal), name).toBeNull();
      const text = JSON.stringify(t.journal);
      expect(text, name).not.toContain("SYNTHETIC TUTOR MESSAGE");
      expect(text, name).not.toContain("SYNTHETIC CAPTION");
      expect(text, name).not.toContain("SYNTHETIC LABEL");
    }
  });

  it("two replays of every recording give identical bytes", () => {
    for (const name of NAMES) {
      expect(JSON.stringify(run(name))).toBe(JSON.stringify(run(name)));
      expect(renderExchange(run(name))).toBe(renderExchange(run(name)));
    }
  });

  it("a boundary the partner contract does not carry is never sent: a storyboard review is not routed", () => {
    const rec = read<RecordedExchange>("partner/message-and-highlight.exchange.json");
    const t = replayExchange("story", { ...read<ReplayFixture>("flood-storyboard-synthesize.json"), mode: "partner" }, { ...rec, fixture: "flood-storyboard-synthesize" });
    expect(t.result).toBeNull();
    expect(t.routed).toBe("pick:invite-frame-comparison");
    expect(types(t, "exchange")).toEqual([]);
    expect(t.journal.find((r) => r.payload.type === "ownership")!.payload).toMatchObject({ owner: "none" });
  });

  it("the counted fetch is 0 after every local, shadow and recorded-partner run", () => {
    for (const name of NAMES) run(name);
    for (const id of ["wildfire-a2p3-base", "flood-storyboard-synthesize", "wind-slope-isolation"]) {
      replayFixture({ ...read<ReplayFixture>(`${id}.json`), mode: "local" });
      replayFixture({ ...read<ReplayFixture>(`${id}.json`), mode: "shadow" });
    }
    replayFixture(read<ReplayFixture>("wind-slope-partner.json"), read("wind-slope-partner.partner.json"));
    expect(NAMES.length).toBeGreaterThanOrEqual(21);
    expect(fetchCalls).toBe(0);
  });
});
