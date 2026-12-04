// @vitest-environment jsdom
// Plan 012, unit G15: "Can't test -- this statement is an opinion." A fourth
// answer on the statement card, offered only for a statement whose table row
// lists `opinion` in `responses`; recorded with no evidence list (and no
// prediction); carried in the idea state as its own polarity; no verdict.
// Most tests use a test-only table row and the debug handle's `pose(id, responses)`.
// Plan 012, G15b (the owner's ruling 10 of 2026-12-04, "All those statements
// should offer it"): the statements that are positions of the active triads of
// kind `opinion` or `cannot-be-tested-here` list `opinion` (docs/completion/012-G15.md).
import { WILDFIRE_STATEMENTS, type EvidenceEntry, type StatementRow } from "@hazbot/contracts";
import { beforeEach, describe, expect, it } from "vitest";
import { statementSignals } from "../engine/facts/statements";
import { ideaState } from "../engine/state/ideas";
import { exportJsonl, parseJsonl } from "../evidence/export";
import { createRecord, type EvidenceRecord } from "../evidence/record";
import { statementProblem } from "../evidence/statement";
import { createMemoryStore } from "../evidence/store";
import { ideasView } from "./inspector/model";
import { createStatementCard, mountStatement, offersOpinion, opinionDraft } from "./statement";
import { STATEMENT_CARD_WORDS_G15 } from "./statement-words";

const OPINION_WORDS = "Can't test -- this statement is an opinion.";
const ST = "ST-W-012";
const ROW = WILDFIRE_STATEMENTS.find((r) => r.id === ST)!;
// Test-only rows: never authored content.
const OFFERING: StatementRow = { id: "ST-TEST-OPINION", words: "A test statement, never shown to a student.", nodeId: "K-TEST", nodeKind: "knowledge", pages: ["a2p5"], responses: ["agree", "disagree", "wonder", "opinion"] };
const NOT_OFFERING: StatementRow = { ...OFFERING, id: "ST-TEST-PLAIN", responses: ["agree", "disagree", "wonder"] };
const TABLE = [OFFERING, NOT_OFFERING];
// Plan 012, G15b: the statements that are positions of an active (not retired)
// triad of kind `opinion` or `cannot-be-tested-here`, in table order.
const RULING_10 = ["ST-W-001", "ST-W-011", "ST-W-015", "ST-W-022", "ST-W-028", "ST-W-044", "ST-W-045", "ST-W-046", "ST-F-001", "ST-F-002", "ST-F-005", "ST-F-006", "ST-F-008", "ST-F-015", "ST-F-020", "ST-F-023", "ST-F-024", "ST-F-027", "ST-F-030"];
const FORBIDDEN = ["correct", "incorrect", "wrong", "right", "failed", "mistake", "properly", "good", "bad"];

let region: HTMLElement;
let record: EvidenceRecord;
let clock = 1_000;

const q = (id: string): HTMLElement | null => region.querySelector<HTMLElement>(`[data-testid="${id}"]`);
const statements = () => record.entries().filter((e) => e.kind === "statement");

beforeEach(() => {
  document.body.replaceChildren();
  region = document.createElement("div");
  document.body.append(region);
  clock = 1_000;
  record = createRecord({ store: createMemoryStore(), now: () => (clock += 1000), sessionId: "s-g15" });
  record.setRung("a2p5");
});

describe("the wording", () => {
  it("is the owner's, exactly (two hyphens, as given), and says nothing about right or wrong", () => {
    expect(STATEMENT_CARD_WORDS_G15.opinion).toBe(OPINION_WORDS);
    const lower = OPINION_WORDS.toLowerCase();
    for (const w of FORBIDDEN) expect(lower.split(/[^a-z']+/)).not.toContain(w);
  });
});

describe("which statements offer it: the row's `responses`", () => {
  it("offersOpinion follows the list", () => {
    expect(offersOpinion(OFFERING.responses)).toBe(true);
    expect(offersOpinion(NOT_OFFERING.responses)).toBe(false);
    expect(offersOpinion(undefined)).toBe(false);
  });

  it("exactly the nineteen statements of ruling 10 list it (wildfire and flood tables; G15b)", async () => {
    const { FLOOD_STATEMENTS } = await import("@hazbot/contracts");
    const listing = [...WILDFIRE_STATEMENTS, ...FLOOD_STATEMENTS].filter((r) => (r.responses as readonly string[]).includes("opinion")).map((r) => r.id);
    expect(listing).toEqual(RULING_10);
    // Each keeps Agree, Disagree and Wonder as before, opinion last.
    for (const r of [...WILDFIRE_STATEMENTS, ...FLOOD_STATEMENTS].filter((x) => RULING_10.includes(x.id))) expect(r.responses.at(-1)).toBe("opinion");
  });

  it("a real listed statement (ST-W-015, TR-W-07) posed plainly shows the button fourth; the group label is unchanged", () => {
    const card = createStatementCard(region, record);
    card.pose("ST-W-015");
    const group = region.querySelector<HTMLElement>(".statement-card-responses")!;
    expect([...group.querySelectorAll("button")].map((b) => b.textContent)).toEqual(["Agree", "Disagree", "Wonder", OPINION_WORDS]);
    expect(group.getAttribute("aria-label")).toBe("Agree, disagree or wonder");
  });

  it("a statement whose responses do not include it shows no such button; Agree, Disagree, Wonder as before", () => {
    const card = createStatementCard(region, record, TABLE);
    card.pose(NOT_OFFERING.id);
    expect(q("statement-opinion")).toBeNull();
    expect([...region.querySelectorAll(".statement-card-responses button")].map((b) => b.textContent)).toEqual(["Agree", "Disagree", "Wonder"]);
  });

  it("a real table statement (ST-W-012) shows no such button", () => {
    const card = createStatementCard(region, record);
    card.pose(ST);
    expect(q("statement-opinion")).toBeNull();
  });

  it("a statement whose responses include it shows the button fourth, with the owner's words, enabled with no run", () => {
    const card = createStatementCard(region, record, TABLE);
    card.pose(OFFERING.id);
    const buttons = [...region.querySelectorAll<HTMLButtonElement>(".statement-card-responses button")];
    expect(buttons.map((b) => b.textContent)).toEqual(["Agree", "Disagree", "Wonder", OPINION_WORDS]);
    expect(buttons[3]!.dataset.testid).toBe("statement-opinion");
    expect(buttons[3]!.dataset.response).toBe("opinion");
    expect(buttons[3]!.disabled).toBe(false);
    // The owner's ruling 10: the group label does not change with the fourth button.
    expect(region.querySelector(".statement-card-responses")!.getAttribute("aria-label")).toBe("Agree, disagree or wonder");
  });
});

describe("choosing it", () => {
  it("records the answer with no evidence list and no prediction, then the card stays quiet for another answer", () => {
    const card = createStatementCard(region, record, TABLE);
    const posed = card.pose(OFFERING.id, 7)!;
    q("statement-opinion")!.click();
    const answer = statements().at(-1)!;
    expect(Object.keys(answer)).toEqual(["seq", "at", "rung", "kind", "statementId", "posedSeq", "response", "assistance", "supportSeq"]);
    expect(answer).toMatchObject({ kind: "statement", statementId: OFFERING.id, posedSeq: posed.posedSeq, response: "opinion", assistance: "prompted-content", supportSeq: 7 });
    expect("evidence" in answer).toBe(false);
    expect("prediction" in answer).toBe(false);
    expect(card.shown()).toMatchObject({ answered: true, mode: "ask" });
    expect(q("statement-status")!.textContent).toBe("Saved. You can answer again.");
  });

  it("round-trips through the export unchanged, and the reader accepts it", () => {
    const card = createStatementCard(region, record, TABLE);
    card.pose(OFFERING.id);
    q("statement-opinion")!.click();
    const text = exportJsonl(record.entries());
    expect(exportJsonl(parseJsonl(text))).toBe(text);
  });

  it("the reader refuses an opinion answer that carries an evidence list or a prediction", () => {
    const draft = opinionDraft({ seq: 1, statementId: "ST-X" });
    expect(statementProblem(draft)).toBeNull();
    expect(statementProblem({ ...draft, evidence: [] })).toBe('field "evidence" is not part of a statement answer');
    expect(statementProblem({ ...draft, prediction: null })).toBe('field "prediction" is not part of a statement answer');
  });

  it("the debug handle's pose(id, responses) offers it for a table statement without recording the override", () => {
    const debug: Record<string, unknown> = {};
    mountStatement({ surface: { thinking: region } as never, debug: debug as never }, record);
    const handle = debug.statement as { pose(id: unknown, r?: unknown): { posedSeq: number } | null };
    expect(Object.keys(handle)).toEqual(["pose", "card"]);
    const before = record.entries().length;
    expect(handle.pose(ST, ["agree", "nonsense"])).toBeNull();
    expect(handle.pose(ST, "opinion")).toBeNull();
    expect(record.entries()).toHaveLength(before);
    const posed = handle.pose(ST, ["agree", "disagree", "wonder", "opinion"])!;
    const posing = record.entries().find((e) => e.seq === posed.posedSeq)!;
    expect(posing).toEqual({ seq: posing.seq, at: posing.at, rung: "a2p5", kind: "statement", statementId: ST, presenter: "activity", words: ROW.words, response: null, supportSeq: null });
    expect(q("statement-opinion")!.textContent).toBe(OPINION_WORDS);
  });
});

describe("downstream: its own polarity, no verdict", () => {
  const posing = { seq: 1, at: 1, rung: "a2p5", kind: "statement", statementId: ST, presenter: "activity", words: ROW.words, response: null, supportSeq: null };
  const opinion = { seq: 2, at: 2, rung: "a2p5", kind: "statement", statementId: ST, posedSeq: 1, response: "opinion", assistance: "prompted-content", supportSeq: null };
  const entries = [posing, opinion] as unknown as EvidenceEntry[];

  it("the idea state carries it as `opinion`, never supports or refutes", () => {
    const ideas = ideaState(entries, WILDFIRE_STATEMENTS);
    const st = ideas[ROW.nodeId]!;
    expect(st).toEqual({ status: "observed", items: [{ seq: 2, page: "a2p5", assistance: "prompted-content", kind: "response", polarity: "opinion", statementId: ST }] });
  });

  it("the inspector shows it as written: response opinion, no runs, no prediction", () => {
    const view = ideasView(entries, WILDFIRE_STATEMENTS);
    expect(view.posings[0]!.answers).toEqual([{ seq: 2, response: "opinion", runs: [], predicted: false, assistance: "prompted-content" }]);
    const node = view.nodes.find((n) => n.nodeId === ROW.nodeId)!;
    expect(node.items.map((i) => i.polarity)).toEqual(["opinion"]);
  });

  it("an opinion answer neither starts nor ends a standing Wonder (the wish to test)", () => {
    const wonder = { ...opinion, response: "wonder", evidence: [], prediction: { text: "p", frame: null } };
    const rung = { seq: 0, at: 0, rung: "a2p5", kind: "rung", enteredRung: "a2p5" };
    const only = [rung, posing, opinion] as unknown as EvidenceEntry[];
    expect(statementSignals(only, "a2p5").wishToTestSeq).toBeNull();
    const after = [rung, posing, wonder, { ...opinion, seq: 3 }] as unknown as EvidenceEntry[];
    expect(statementSignals(after, "a2p5").wishToTestSeq).toBe(2);
  });
});
