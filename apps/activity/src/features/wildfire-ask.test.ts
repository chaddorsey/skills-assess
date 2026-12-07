// @vitest-environment jsdom
// Plan 019, unit F2: on wildfire's engine card (features/statement.ts `mountStatement`), behind `ask=1` the evidence
// request's two choices and "Why?" (plan 018 I2), behind `revisit=1` bringing a claim back (plan 018 I4), with flood's
// common rows (OD8) and wildfire's facts (OD9's provisional seen-enough moments). Against a real record and a real DOM,
// as statement-c10.test.ts and flood-ask.test.ts do.
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { FLOOD_CLAIM_MAP, FLOOD_STATEMENTS, WILDFIRE_CLAIM_MAP, type EvidenceEntry } from "@hazbot/contracts";
import { beforeEach, describe, expect, it } from "vitest";
import { createRecord, type EvidenceRecord } from "../evidence/record";
import { createMemoryStore } from "../evidence/store";
import { floodBearsOnRuns } from "./flood-statement";
import { mountStatement } from "./statement";
import { askOn, bearsOnRunsIn, revisitOn } from "./statement-mount";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../..");
const FIXTURE = readFileSync(path.join(ROOT, "fixtures/wildfire-model/evidence-statement.jsonl"), "utf8")
  .trim()
  .split("\n")
  .map((l) => JSON.parse(l) as EvidenceEntry);
const payload = (name: string): unknown => {
  const e = FIXTURE.find((x) => x.kind === "student-event" && x.name === name);
  if (!e || e.kind !== "student-event") throw new Error(`no ${name} in the fixture`);
  return e.data;
};
const STARTED = payload("SimulationStarted");
const ENDED = payload("SimulationEnded");
const ST = "ST-W-012";
// On a2p5, the one statement no wildfire run can bear on (no claim record).
const NO_RUN_ST = "ST-X-003";

let region: HTMLElement;
let record: EvidenceRecord;
let clock = 1_000;
beforeEach(() => {
  document.body.replaceChildren();
  region = document.createElement("div");
  document.body.append(region);
  clock = 1_000;
  record = createRecord({ store: createMemoryStore(), now: () => (clock += 1000), sessionId: "f2-ask" });
  record.setRung("a2p5");
});
const completeRun = (): number => {
  const s = record.appendStreamEvent({ name: "SimulationStarted", data: STARTED, at: clock })!;
  record.appendStreamEvent({ name: "SimulationEnded", data: ENDED, at: clock });
  record.appendStreamEvent({ name: "SimulationRestarted", data: null, at: clock });
  return s.seq;
};
const q = <T extends HTMLElement>(id: string): T | null => region.querySelector<T>(`[data-testid="${id}"]`);
const visible = (id: string): boolean => {
  const n = q(id);
  return !!n && !n.hidden && !n.closest("[hidden]");
};
const click = (id: string): void => q<HTMLButtonElement>(id)!.click();
const choose = (id: string, value: string): void => {
  const s = q<HTMLSelectElement>(id)!;
  s.value = value;
  s.dispatchEvent(new Event("change", { bubbles: true }));
};
const of = (k: string) => record.entries().filter((e) => e.kind === k);
const answers = () => record.entries().filter((e) => e.kind === "statement" && e.response !== null) as Extract<EvidenceEntry, { kind: "statement" }>[];
function mount(search: string) {
  const debug: Record<string, any> = {};
  const poser = mountStatement({ sim: { key: "wildfire-model" } as never, surface: { thinking: region } as never, debug: debug as never }, record, undefined, `?page=a2p5&engine=causal${search}`);
  return { poser, debug };
}

describe("plan 019 F2: the switches and the claim rule", () => {
  it("ask=1 and revisit=1 only; a run bears on a statement as flood's rule says, over the curriculum's map", () => {
    expect(askOn("?ask=1")).toBe(true);
    expect(askOn("?ask=true")).toBe(false);
    expect(revisitOn("?revisit=1")).toBe(true);
    expect(revisitOn("?revisit=")).toBe(false);
    const flood = bearsOnRunsIn(FLOOD_CLAIM_MAP);
    for (const s of FLOOD_STATEMENTS) expect(flood(s.id), s.id).toBe(floodBearsOnRuns(s.id));
    const wildfire = bearsOnRunsIn(WILDFIRE_CLAIM_MAP);
    expect(wildfire(ST)).toBe(true);
    expect(wildfire("ST-W-007")).toBe(false);
    expect(wildfire(NO_RUN_ST)).toBe(false);
  });
});

describe("plan 019 F2: without ask=1 and revisit=1 the engine card is as before", () => {
  it("no evidence-request choice, no Why?, no revisit handle; the card's DOM is the one a page with no curriculum gets", () => {
    completeRun();
    const { poser, debug } = mount("");
    poser.card.pose(ST);
    click("statement-agree");
    expect(q("statement-none-of-these")).toBeNull();
    expect(q("statement-not-seen")).toBeNull();
    expect(q("statement-why")).toBeNull();
    const html = region.innerHTML.replace(/statement-card-\d+/g, "statement-card-N");
    expect(Object.keys(debug.statement).sort()).toEqual(["card", "pose"]);
    // The same card mounted with no simulation (the unit tests' default, wildfire's table and options before F2).
    document.body.replaceChildren();
    region = document.createElement("div");
    document.body.append(region);
    const plain = mountStatement({ surface: { thinking: region } as never, debug: {} as never }, record);
    plain.card.pose(ST);
    click("statement-agree");
    expect(region.innerHTML.replace(/statement-card-\d+/g, "statement-card-N")).toBe(html);
  });
});

describe("plan 019 F2: ask=1 on the engine card (drafts=1)", () => {
  it("Agree, None of these, then a Why? reply: an uncited answer and one rationale entry following it", () => {
    completeRun();
    const { poser } = mount("&ask=1&drafts=1");
    poser.card.pose(ST);
    click("statement-agree");
    expect(visible("statement-cite")).toBe(true);
    expect(q("statement-none-of-these")!.textContent).toBe("None of these");
    expect(q("statement-not-seen")!.textContent).toBe("I haven't seen this happen");
    click("statement-none-of-these");
    expect(visible("statement-why")).toBe(true);
    expect(q("statement-why-prompt")!.textContent).toBe("Why?");
    q<HTMLTextAreaElement>("statement-why-text")!.value = "an invented reason";
    click("statement-why-save");
    const [a] = answers();
    expect(a).toMatchObject({ statementId: ST, response: "agree", evidence: [], noEvidence: "none-of-these" });
    expect(of("rationale")).toMatchObject([{ kind: "rationale", stanceSeq: a!.seq, question: "Why?", text: "an invented reason" }]);
  });

  it("a statement no run can bear on: Agree opens no picker and goes straight to Why?; Wonder is not followed by Why? (W1)", () => {
    const { poser } = mount("&ask=1");
    poser.card.pose(NO_RUN_ST);
    expect(q<HTMLButtonElement>("statement-agree")!.disabled).toBe(false);
    click("statement-agree");
    expect(visible("statement-cite")).toBe(false);
    expect(visible("statement-why")).toBe(true);
    click("statement-why-skip");
    expect(answers()).toMatchObject([{ statementId: NO_RUN_ST, response: "agree", evidence: [], noEvidence: "cannot-show" }]);
    expect(of("rationale")).toEqual([]);
  });
});

describe("plan 019 F2: revisit=1 on the engine card", () => {
  it("a stance, then a later run that ends by itself: the claim is brought back beside it, and the reply is one linked pair", () => {
    completeRun();
    const { poser, debug } = mount("&ask=1&revisit=1&drafts=1");
    const first = poser.card.pose(ST)!;
    click("statement-agree");
    click("statement-none-of-these");
    click("statement-why-skip");
    const earlier = answers()[0]!;
    expect(debug.statement.revisitWhyNot(ST, 0)).toBe(`no run on a2p5 has met ${ST}'s seen-enough moment since the latest stance on it`);
    expect(debug.statement.revisit(ST, 0)).toBeNull();
    const run2 = completeRun();
    expect(debug.statement.revisitWhyNot(ST, 1)).toBe(`the run that last met ${ST}'s seen-enough moment started at seq ${run2}, not 1`);
    expect(debug.statement.revisitWhyNot(ST, run2)).toBeNull();
    const again = debug.statement.revisit(ST, run2);
    expect(again).toMatchObject({ statementId: ST });
    expect(again.posedSeq).toBeGreaterThan(first.posedSeq);
    expect(q("statement-revisit-earlier")!.textContent).toBe("You said this earlier: Agree");
    expect(q("statement-revisit-earlier-run")).toBeNull();
    expect(q("statement-revisit-new-run")!.textContent).toMatch(/^A newer run: Run 2: /);
    expect(q("statement-revisit-question")!.textContent).toBe("What do you think now?");
    click("statement-disagree");
    choose("statement-run", "2");
    click("statement-use-run");
    const reply = answers().at(-1)!;
    expect(reply).toMatchObject({ statementId: ST, response: "disagree", evidence: [{ kind: "run", run: 2 }] });
    const end2 = record.entries().filter((e) => e.kind === "student-event" && e.name === "SimulationEnded").at(-1)!;
    expect(debug.statement.revisits()).toEqual([
      { claim: ST, earlierSeq: earlier.seq, seq: reply.seq, posedSeq: again.posedSeq, startedSeq: run2, run: 2, momentSeq: end2.seq, condition: "fire-stopped-spreading", how: "natural end" },
    ]);
    // Nothing judges the reply; the record carries no "revisit" marker.
    expect(JSON.stringify(record.entries())).not.toMatch(/correct|wrong|revisit/);
  });

  it("refuses with a stated reason: not a statement of the page, no stance yet, a run in progress", () => {
    completeRun();
    const { debug } = mount("&revisit=1");
    expect(debug.statement.revisitWhyNot("ST-W-001", 0)).toBe("ST-W-001 is not a statement of this page (a2p5)");
    expect(debug.statement.revisitWhyNot("nope", 0)).toBe("nope is not an approved statement of this page's curriculum");
    expect(debug.statement.revisitWhyNot(NO_RUN_ST, 0)).toBe(`${NO_RUN_ST} has no claim record, so no run can bring it back`);
    expect(debug.statement.revisitWhyNot(ST, 0)).toBe(`there is no earlier stance on ${ST}`);
    // Without ask=1 the card's own answers still make a stance (a cited Agree).
    debug.statement.pose(ST);
    click("statement-agree");
    choose("statement-run", "1");
    click("statement-use-run");
    expect(answers()).toMatchObject([{ statementId: ST, response: "agree", evidence: [{ kind: "run", run: 1 }] }]);
    const run2 = completeRun();
    record.appendStreamEvent({ name: "SimulationStarted", data: STARTED, at: clock });
    expect(debug.statement.revisitWhyNot(ST, run2)).toBe("a run is in progress");
    expect(debug.statement.revisit(ST, run2)).toBeNull();
  });
});
