// @vitest-environment jsdom
// Plan 029, unit U5 (docs/plans/2026-12-10-029-intro-triads-investigation.md B7, U5 "Done when": "unit test: posing
// IF-1 on a1p7 dispatches one `showSigns` with ideas [ST-F-001, ST-F-002, ST-F-032] in order; `triadsShown` over the
// intro table finds it; existing `flood-triads.test.ts` passes unedited"). The poser takes an intro row through the
// adapter (statement-family.ts introTriadLike / createIntroTriadPoser) only; the triad poser itself is unchanged.
import { FLOOD_SIGN_WORDINGS, FLOOD_STATEMENTS, FLOOD_TRIAD_STATEMENTS, FLOOD_TRIADS, type ActionRequest } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { createRecord, type EvidenceRecord } from "../evidence/record";
import { recordSignPick } from "../evidence/sign-pick";
import { createMemoryStore } from "../evidence/store";
import { floodRunLifecycle } from "../sims/flooding-model/run-lifecycle";
import { floodPoseProblem, floodRunOpen, floodTriadSignProblem } from "./flood-statement";
import { createIntroTriadPoser, introTriadLike, triadsShown, type IntroRowLike } from "./statement-family";

const PAGE = "a1p7";
const IF1: IntroRowLike = { id: "IF-1", signs: ["ST-F-001", "ST-F-002", "ST-F-032"] };
const words = (id: string) => FLOOD_SIGN_WORDINGS[id] ?? FLOOD_STATEMENTS.find((s) => s.id === id)!.words;

let t = 1_000;
const record = (): EvidenceRecord => {
  const r = createRecord({ store: createMemoryStore([], "flooding-model"), now: () => ++t, sessionId: "u5-test", runLifecycle: floodRunLifecycle });
  r.setRung(PAGE);
  return r;
};
function gate(r: EvidenceRecord) {
  const requests: ActionRequest[] = [];
  const dispatch = (request: ActionRequest) => {
    requests.push(request);
    const e = r.append({ kind: "action-dispatched", source: request.source, action: request.action } as never);
    const out = Promise.resolve({ ok: true as const, seq: e.seq });
    return { accepted: out, completed: out };
  };
  return { requests, dispatch };
}
// The flood card's rules as mountFloodStatement gives them (opening=beside: a statement may come before the first run).
const rules = { beforeFirstRun: true } as const;
const poserFor = (r: EvidenceRecord, siblings = ["chick", "crocodile", "rabbit"] as const) => {
  const g = gate(r);
  const p = createIntroTriadPoser({
    record: r,
    dispatch: g.dispatch,
    siblings: [...siblings],
    table: FLOOD_TRIAD_STATEMENTS,
    signWordings: FLOOD_SIGN_WORDINGS,
    runOpen: floodRunOpen,
    whyNot: (id) => floodPoseProblem(r.entries(), id, PAGE, rules),
    rivalWhyNot: (id) => floodTriadSignProblem(r.entries(), id, rules),
  });
  return { g, p };
};

describe("plan 029 U5: the triad poser takes an intro row (adapter only)", () => {
  it("posing IF-1 on a1p7 dispatches ONE showSigns with ideas [ST-F-001, ST-F-002, ST-F-032] in order (ST-F-002 in its approved sign wording)", async () => {
    const r = record();
    const { g, p } = poserFor(r);
    const res = await p.pose(IF1, "ST-F-032");
    expect(res.ok).toBe(true);
    const shows = g.requests.filter((q) => q.action.type === "showSigns");
    expect(shows).toHaveLength(1);
    expect(shows[0]).toEqual({
      source: "rules",
      action: {
        type: "showSigns",
        presenter: "sibling",
        signs: [
          { sibling: "chick", idea: "ST-F-001", text: words("ST-F-001") },
          { sibling: "crocodile", idea: "ST-F-002", text: FLOOD_SIGN_WORDINGS["ST-F-002"] },
          { sibling: "rabbit", idea: "ST-F-032", text: words("ST-F-032") },
        ],
        layout: "stagger",
      },
    });
    expect(g.requests[0]).toEqual({ source: "rules", action: { type: "familyEnter", siblings: ["chick", "crocodile", "rabbit"] } });
  });

  it("triadsShown over the intro table finds it; over the dispute triads it finds nothing", async () => {
    const r = record();
    const { p } = poserFor(r);
    await p.pose(IF1, "ST-F-032");
    expect([...triadsShown(r.entries(), [introTriadLike(IF1, IF1.signs[0]!)])]).toEqual(["IF-1"]);
    expect([...triadsShown(r.entries(), FLOOD_TRIADS)]).toEqual([]);
  });

  it("a pick opens the picked statement's posing with the rule's support (no second support), as a dispute triad's", async () => {
    const r = record();
    const { p } = poserFor(r);
    const support = r.append({ kind: "support", intent: "compare", target: "ST-F-032" as never, ladderRung: 6, source: "rules", presenter: "sibling", decisionKey: "intro:IF-1:run:u5-test:2" });
    const res = await p.pose(IF1, "ST-F-032", { supportSeq: support.seq });
    if (!res.ok) throw new Error(res.reason);
    recordSignPick(r, { sibling: "chick", slot: 0, idea: "ST-F-001", text: words("ST-F-001"), shownSeq: res.showing.shownSeq });
    const posing = r.entries().find((e) => e.kind === "statement")!;
    expect(posing).toMatchObject({ statementId: "ST-F-001", presenter: "sibling", sibling: "chick", supportSeq: support.seq, shownSeq: res.showing.shownSeq });
    expect(r.entries().filter((e) => e.kind === "support")).toHaveLength(1);
  });

  it("the target's page rule applies; a family of two refuses (never fewer signs)", () => {
    const r = record();
    expect(poserFor(r).p.whyNot(IF1, "ST-F-032")).toBeNull();
    // ST-F-033 is not a statement of a1p7: as the target it is refused by the card's page rule.
    expect(poserFor(r).p.whyNot({ id: "IF-x", signs: ["ST-F-001", "ST-F-032", "ST-F-033"] }, "ST-F-033")).toMatchObject({ code: "statement-refused" });
    expect(poserFor(r, ["chick", "crocodile"] as never).p.whyNot(IF1, "ST-F-032")).toMatchObject({ code: "family-too-small" });
  });
});
