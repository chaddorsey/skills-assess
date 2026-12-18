// Plan 033, unit F1a: the plan's four synthetic alternatives for one evidence prefix
// (docs/design/guidance-v1/directive-trials.json: highlight, focus, a learner-advanced tour, no_reply), replayed
// through the parser, the checks, the directive stepper and the receipt ledger. Then what must be refused.
import Ajv from "ajv";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { guardNetwork } from "../../engine/external/world.testkit";
import { wildfireReading } from "../adapters/wildfire";
import { GUIDANCE_CATALOG } from "../catalog";
import { createCoordinator } from "../coordinator";
import { createMemorySink } from "../journal";
import { sessionFor, type ReplayFixture } from "../replay";
import { header } from "../testkit";
import { checkDirective, matchProblem, type LiveState } from "./check";
import { planDirective, type Presenter } from "./directives";
import { parseResponse } from "./parse";
import { createReceiptLedger } from "./receipts";
import type { ApContextPacket, ApOperation, ApResponse } from "./types";

guardNetwork();

const ROOT = new URL("../../../../../", import.meta.url);
const read = <T>(path: string): T => JSON.parse(readFileSync(new URL(path, ROOT), "utf8")) as T;
const TRIALS = read<{ context: ApContextPacket; choices: Record<"highlight" | "focus" | "tour" | "no_reply", unknown> }>("docs/design/guidance-v1/directive-trials.json");
const REQUEST = TRIALS.context;
const LIVE: LiveState = { stateEpoch: "example-state", stateCursor: "1", targets: ["run-comparison", "run-settings"] };

const parsed = (raw: unknown): ApResponse => {
  const p = parseResponse(raw);
  if (!p.ok) throw new Error(`did not parse: ${p.problem}`);
  return p.response;
};
// A presenter that records what it was asked to show, and can dispatch NOTHING: it has no dispatcher at all.
function stage() {
  const shown: { op: ApOperation; targetId: string; text: string | null }[] = [];
  let clears = 0;
  const presenter: Presenter = {
    present: (op, targetId, text) => (shown.push({ op, targetId, text }), "rendered"),
    clear: () => void clears++,
  };
  return { presenter, shown, ledger: createReceiptLedger(), clears: () => clears, dispatched: [] as unknown[] };
}
const run = (response: ApResponse, s: ReturnType<typeof stage>, request: ApContextPacket = REQUEST) => planDirective(request, response.directives[0]!, { exchangeId: "x1", ledger: s.ledger, presenter: s.presenter });

describe("the four synthetic alternatives", () => {
  it("each is a valid ap.response.v1 document that answers this request", () => {
    const check = new Ajv({ allErrors: true }).compile(read<object>("fixtures/guidance/partner/schemas/ap.response.v1.schema.json"));
    for (const [name, raw] of Object.entries(TRIALS.choices)) {
      expect(check(raw), `${name}: ${JSON.stringify(check.errors)}`).toBe(true);
      expect(matchProblem(REQUEST, parsed(raw)), name).toBeNull();
    }
  });

  it("highlight: one declared target shown once; a reserved and a rendered receipt", () => {
    const s = stage();
    const r = run(parsed(TRIALS.choices.highlight), s);
    expect(r.verdict).toMatchObject({ ok: true, op: "highlight" });
    expect(r.start(LIVE, 100)).toBe("rendered");
    expect(r.state()).toBe("done");
    expect(s.shown).toEqual([{ op: "highlight", targetId: "run-comparison", text: "Compare runs" }]);
    expect(s.ledger.all().map((x) => [x.component, x.phase, x.status])).toEqual([["show-comparison", "reserved", "ok"], ["show-comparison", "final", "rendered"]]);
    expect(s.ledger.unsettled()).toEqual([]);
  });

  it("focus: the settings target, shown once, with its own receipts", () => {
    const s = stage();
    const r = run(parsed(TRIALS.choices.focus), s);
    expect(r.start(LIVE, 100)).toBe("rendered");
    expect(s.shown).toEqual([{ op: "focus", targetId: "run-settings", text: "View settings" }]);
    expect(s.ledger.finalOf("x1", "inspect-settings")).toBe("rendered");
  });

  it("tour: the learner advances it; every step is checked before it is shown and has its own receipt", () => {
    const s = stage();
    const r = run(parsed(TRIALS.choices.tour), s);
    expect(r.verdict.ok).toBe(true);
    expect(r.start(LIVE, 100)).toBe("rendered");
    expect(r.state()).toBe("showing");
    expect(r.at()).toBe(0);
    // Nothing advances by itself: with no `next`, the tour stays on its first step.
    expect(s.shown).toHaveLength(1);
    expect(r.next(LIVE, 5_000)).toBe("rendered");
    expect(r.next(LIVE, 9_000)).toBe("done");
    expect(r.state()).toBe("done");
    expect(s.shown.map((x) => x.targetId)).toEqual(["run-comparison", "run-settings"]);
    expect(s.ledger.finalOf("x1", "review-two-runs", "compare")).toBe("rendered");
    expect(s.ledger.finalOf("x1", "review-two-runs", "settings")).toBe("rendered");
  });

  it("no_reply: intentional silence parses to no message and no directive, and makes no reservation", () => {
    const r = parsed(TRIALS.choices.no_reply);
    expect(r).toMatchObject({ disposition: "no_reply", learner_message: null, directives: [] });
    // In the coordinator: a partner-owned decision whose answer is silence reserves nothing and is not replaced.
    const f = read<ReplayFixture>("fixtures/guidance/wind-slope-partner.json");
    const session = sessionFor("partner");
    const sink = createMemorySink(header({ session }));
    const c = createCoordinator({ sink, session, adapter: wildfireReading, page: f.page, capabilities: f.capabilities });
    const step = { prefix: f.entries, ui: f.steps[0]!.ui, goal: f.steps[0]!.goal, elapsedMs: 0 };
    expect(c.decide(step).code).toBe("route:partner");
    expect(c.recheck(step, { outcome: "no-reply" })).toEqual({ code: "partner:no-reply", reserved: false });
    expect(c.reservations()).toBe(0);
    expect(c.pending()).toBeNull();
    expect(sink.rows().filter((x) => x.payload.type === "reservation")).toEqual([]);
    // Nothing takes its place: the local selector's passive wait stays passive.
    expect(sink.rows().filter((x) => x.payload.type === "decision" && !x.payload.passive)).toHaveLength(1);
  });
});

describe("what a tour may not do", () => {
  const tour = (edit: (d: any) => void): ApResponse => {
    const raw = structuredClone(TRIALS.choices.tour) as any;
    edit(raw.directives[0]);
    return parsed(raw);
  };

  it("a tour with one invalid step is rejected whole, before step 1", () => {
    const s = stage();
    const r = run(tour((d) => (d.steps[1].target.target_id = "claim-editor")), s);
    expect(r.verdict).toMatchObject({ ok: false, problem: "target-not-declared", failedStep: "settings" });
    expect(r.state()).toBe("refused");
    expect(r.start(LIVE, 100)).toBe("refused");
    expect(s.shown).toEqual([]);
    expect(s.ledger.all().map((x) => [x.step, x.status])).toEqual([["settings", "refused"]]);
  });

  it("a target removed between steps stops the tour there: the earlier step stands, nothing later is shown", () => {
    const s = stage();
    const r = run(parsed(TRIALS.choices.tour), s);
    r.start(LIVE, 100);
    expect(r.next({ ...LIVE, targets: ["run-comparison"] }, 4_000)).toBe("unavailable");
    expect(r.state()).toBe("stopped");
    expect(s.shown).toHaveLength(1);
    expect(s.ledger.finalOf("x1", "review-two-runs", "compare")).toBe("rendered");
    expect(s.ledger.finalOf("x1", "review-two-runs", "settings")).toBe("unavailable");
    expect(r.next(LIVE, 5_000)).toBe("refused");
  });

  it("a state that moved on between steps (a new run) is stale", () => {
    const s = stage();
    const r = run(parsed(TRIALS.choices.tour), s);
    r.start(LIVE, 100);
    expect(r.next({ ...LIVE, stateCursor: "2" }, 4_000)).toBe("stale");
    expect(s.ledger.finalOf("x1", "review-two-runs", "settings")).toBe("stale");
    // And a tour whose first step is already stale never starts.
    const t = stage();
    expect(run(parsed(TRIALS.choices.tour), t).start({ ...LIVE, stateCursor: "2" }, 100)).toBe("stale");
    expect(t.shown).toEqual([]);
  });

  it("the learner may dismiss it at any step; that is a dismissal, not a failure, and the step shown stays rendered", () => {
    const s = stage();
    const r = run(parsed(TRIALS.choices.tour), s);
    r.start(LIVE, 100);
    r.dismiss(2_000);
    expect(r.state()).toBe("dismissed");
    expect(s.ledger.finalOf("x1", "review-two-runs", "run")).toBe("dismissed");
    expect(s.ledger.finalOf("x1", "review-two-runs", "compare")).toBe("rendered");
    expect(r.next(LIVE, 3_000)).toBe("refused");
    expect(s.shown).toHaveLength(1);
  });

  it("a step that advances on a timer is refused at parsing", () => {
    const raw = structuredClone(TRIALS.choices.tour) as any;
    raw.directives[0].steps[0].advance = "timer_3s";
    expect(parseResponse(raw)).toEqual({ ok: false, problem: "bad-directive" });
  });

  it("text in a caption is never executed: an action name, a script tag and a selector are shown as text and dispatch nothing", () => {
    for (const caption of ['owlAsk sibling "Why?"', "<script>window.__hazbot.dispatch({type:'openGraph'})</script>", "{\"type\":\"openGraph\"}", "say hazbot \"The answer is wind.\"", "javascript:alert(1)"]) {
      const s = stage();
      const r = run(tour((d) => (d.steps[0].caption = caption)), s);
      expect(r.start(LIVE, 100)).toBe("rendered");
      // The presenter was handed a declared target and the caption as a string. Nothing else happened.
      expect(s.shown).toEqual([{ op: "tour", targetId: "run-comparison", text: caption }]);
      expect(s.dispatched).toEqual([]);
    }
  });
});

describe("what a directive may not name", () => {
  const withDirective = (edit: (d: any) => void): ApResponse => {
    const raw = structuredClone(TRIALS.choices.highlight) as any;
    edit(raw.directives[0]);
    return parsed(raw);
  };

  it("an undeclared target, an undeclared operation, another interactive and a stale basis are each refused by name", () => {
    expect(checkDirective(REQUEST, withDirective((d) => (d.target.target_id = "claim-editor")).directives[0]!).problem).toBe("target-not-declared");
    expect(checkDirective(REQUEST, withDirective((d) => (d.target.interactive_id = "another-interactive")).directives[0]!).problem).toBe("wrong-interactive");
    expect(checkDirective(REQUEST, withDirective((d) => (d.basis.state_cursor = "0")).directives[0]!).problem).toBe("stale-basis");
    const narrow = { ...REQUEST, interactive_context: { ...REQUEST.interactive_context, capabilities: { ...REQUEST.interactive_context.capabilities, operations: ["focus"] as ApOperation[] } } };
    expect(checkDirective(narrow, parsed(TRIALS.choices.highlight).directives[0]!).problem).toBe("operation-not-declared");
  });

  it("an operation outside the three is not a directive at all", () => {
    const raw = structuredClone(TRIALS.choices.highlight) as any;
    for (const op of ["showSigns", "changeMyMind", "owlAsk", "openGraph", "say", "edit-claim"]) {
      raw.directives[0].op = op;
      expect(parseResponse(raw)).toEqual({ ok: false, problem: "unknown-operation" });
    }
  });

  it("a response to another request, another opportunity or another epoch matches nothing", () => {
    const other = (edit: (r: any) => void) => {
      const raw = structuredClone(TRIALS.choices.highlight) as any;
      edit(raw.in_reply_to);
      return matchProblem(REQUEST, parsed(raw));
    };
    expect(other((r) => (r.client_request_id = "another-request"))).toBe("wrong-request");
    expect(other((r) => (r.trigger.opportunity_id = "opportunity-test-2"))).toBe("wrong-opportunity");
    expect(other((r) => (r.accepted_activity.capture_epoch = "an-earlier-epoch"))).toBe("wrong-epoch");
    expect(other((r) => (r.accepted_activity.to_revision = "7"))).toBe("accepts-beyond-sent");
    expect(other((r) => (r.page_id = "another-page"))).toBe("wrong-page");
  });

  it("intentional silence that carries a message or a directive is invalid, not silence", () => {
    const raw = structuredClone(TRIALS.choices.highlight) as any;
    raw.disposition = "no_reply";
    expect(parseResponse(raw)).toEqual({ ok: false, problem: "no-reply-with-content" });
  });
});

describe("a family action is not an Activity Player v1 operation", () => {
  const EXT = read<{ kind: string; proposal: { choice: string; attribution: string }; v1Disguise: unknown }>("fixtures/guidance/partner/family-action.proposed-extension.json");

  it("proposed through the v1 path (a target that names a family action) it is rejected with a named reason, even if declared", () => {
    const d = parsed(EXT.v1Disguise).directives[0]!;
    expect(checkDirective(REQUEST, d)).toMatchObject({ ok: false, problem: "family-action-not-in-ap-v1" });
    // Declaring the target does not make it legal.
    const declared = { ...REQUEST, interactive_context: { ...REQUEST.interactive_context, capabilities: { ...REQUEST.interactive_context.capabilities, target_ids: ["family:chick:showSigns"] } } };
    expect(checkDirective(declared, d).problem).toBe("family-action-not-in-ap-v1");
    const s = stage();
    expect(run(parsed(EXT.v1Disguise), s, declared).start(LIVE, 100)).toBe("refused");
    expect(s.shown).toEqual([]);
  });

  it("it is exercised only in the fixture marked proposed-extension: a move id of the host's own catalog, attributed to the partner", () => {
    expect(EXT.kind).toBe("proposed-extension");
    const move = GUIDANCE_CATALOG.moves.moves.find((m) => m.id === EXT.proposal.choice)!;
    expect(move.family).toBe("family-role");
    expect(EXT.proposal.attribution).toBe("partner");
    // The catalog says no v1 operation expresses it, so a v1 partner is never offered it.
    expect(move.realizations.every((z) => z.apV1 === null)).toBe(true);
  });
});
