// @vitest-environment jsdom
// Plan 024, unit CM1 (docs/completion/024-CM1.md): the "Change my mind" session (features/change-my-mind.ts) behind
// cmm=1. The switch (cmm=1 wins over prove=1; without it nothing exists); the refusals (no drafts=1, no family, no
// statements=1, not flood); the words (every worded move has its row); the sibling (CM-D3); the posing (PW1's mark, then
// `changeMyMind` with the claim's approved sign words); the panel; a session played through the rule responder (a run
// that does not show, one that shows, a reason; the record's turns, the PW1-shaped stance, the reaction and the leave);
// Close; one session per counterclaim per visit; a recorded stand-in dropped in as the responder.
import { CHANGE_MY_MIND_WORDS, CMM_MOVES, FLOOD_SIGN_WORDINGS, FLOOD_STATEMENTS, type ActionRequest, type CmmTurnEntry, type EvidenceEntry, type SavedEntry, type StatementPosedEntry } from "@hazbot/contracts";
import { beforeEach, describe, expect, it } from "vitest";
import type { EvidenceRecord } from "../evidence/record";
import { itemOf, NOT_REPRODUCIBLE_BEFORE_REPLAY } from "../evidence/saved";
import { isProvePosing } from "../evidence/prove";
import { parseJsonl } from "../evidence/export";
import { SIMS } from "../sims/index";
import { DEFAULTS_PROFILE } from "../defaults";
import { HEAVY_LONG, LiveRecord, curveSeries } from "../engine/external/flood-situations.testkit";
import { CMM_RULE_RESPONDER, recordedCmmResponder, type CmmResponder, type CmmSnapshot } from "./engine";
import {
  CMM_PARAM,
  CMM_WORD_IDS,
  cmmHeldThisVisit,
  cmmMoveWordId,
  cmmOn,
  cmmRestorable,
  cmmSiblingFor,
  cmmSignWords,
  cmmSnapshot,
  cmmStanceDrafts,
  cmmWords,
  counterclaimFrame,
  mountChangeMyMind,
  type ChangeMyMind,
} from "./change-my-mind";
import { signWordsFor } from "./statement-family";

const PAGE = "a2p1";
const FLOOD = SIMS["flooding-model"]!;
const ON = "?sim=flooding-model&page=a2p1&statements=1&family=1&cmm=1&drafts=1";
const LONG = curveSeries(HEAVY_LONG, 337);

// a2p1: run 1 Heavy / 3-day, run 2 Heavy / 1-day, each to its natural end and saved (engine/external/cmm-responder.test.ts
// reads them: for ST-F-009 run 2 shows evidence against the claim, run 1 does not).
// Plan 029 R3 (the owner's R2-Q1: ST-F-009/032's short-storm hold lifted): with the hold gone, run 1's LONG series
// (flooded after its rain stopped) would show ST-F-009 too, and the session's "a run that does not show" path would not
// be exercised. Run 1 now ends with a series that never floods (DRY: no flooded area at any hour), so it still has no
// moment for ST-F-009 or ST-F-032; its set-up is unchanged. Run 2 keeps LONG.
const DRY = curveSeries({ ...HEAVY_LONG, peak: 0 }, 337);
function twoSavedRuns(): { r: LiveRecord; items: string[] } {
  const r = new LiveRecord(PAGE, "cm1");
  const items: string[] = [];
  for (const storm of [3, 1]) {
    r.start({ rain: "heavy", storm }).end(storm === 3 ? DRY : LONG).restart();
    const start = r.entries().filter((e) => e.kind === "student-event" && e.name === "SimulationStarted").at(-1)!;
    const id = itemOf(r.entries(), start.seq, null)!;
    const s = r.record.append({ kind: "saved", ...id, pieces: ["picture"], reproducible: false, reason: NOT_REPRODUCIBLE_BEFORE_REPLAY }) as SavedEntry;
    items.push(s.item);
  }
  return { r, items };
}

let app: HTMLElement;
beforeEach(() => {
  document.head.querySelectorAll("style").forEach((s) => s.remove());
  document.body.replaceChildren();
  app = document.createElement("div");
  document.body.append(app);
});

// A fake gate: records each request (and, as the dispatcher does, an `action-dispatched` entry), settled at once.
function fakeGate(record: EvidenceRecord) {
  const requests: ActionRequest[] = [];
  const dispatch = (req: ActionRequest) => {
    requests.push(req);
    const e = record.append({ kind: "action-dispatched", source: req.source, action: req.action });
    const out = Promise.resolve({ ok: true, seq: e.seq });
    return { accepted: out, completed: out };
  };
  return { requests, dispatch };
}
const family = { ids: ["chick", "crocodile", "rabbit"] as const, loading: Promise.resolve({}) };
async function mount(record: EvidenceRecord, search = ON, d: Record<string, unknown> = {}, opts: Partial<Parameters<typeof mountChangeMyMind>[4]> = {}) {
  const gate = fakeGate(record);
  const cmm = mountChangeMyMind({ sim: FLOOD as never, debug: d as never }, record, PAGE, search, { family, dispatch: gate.dispatch, root: app, ...opts });
  await family.loading;
  await Promise.resolve();
  return { cmm: cmm!, gate, d };
}
const q = <T extends Element = HTMLElement>(id: string): T => app.querySelector<T>(`[data-testid="${id}"]`)!;
const turnsShown = () => [...app.querySelectorAll<HTMLElement>('[data-testid="cmm-turn"]')].map((li) => `${li.dataset.who}: ${li.querySelector('[data-testid="cmm-words"]')?.textContent ?? ""}${li.querySelector('[data-testid="cmm-cited"]') ? ` [${li.querySelectorAll('[data-testid="cmm-cited"] li').length} run]` : ""}`);
const attach = (item: string): void => {
  q<HTMLButtonElement>("cmm-attach-open").click();
  const box = app.querySelector<HTMLInputElement>(`[data-testid="cmm-picker-check"][data-item="${item}"]`)!;
  box.checked = true;
  box.dispatchEvent(new Event("change"));
  q<HTMLButtonElement>("cmm-picker-attach").click();
};
const write = (text: string): void => {
  const t = q<HTMLTextAreaElement>("cmm-reason");
  t.value = text;
  t.dispatchEvent(new Event("input"));
};
const kinds = (r: EvidenceRecord, kind: string): EvidenceEntry[] => r.entries().filter((e) => e.kind === kind);
const word = (id: string): string => CHANGE_MY_MIND_WORDS.find((r) => r.id === id)!.text!;

describe("the switch", () => {
  // Plan 024, round 4, CM-Q2 (unit AP4, named edit; was "in no defaults profile (CM2 swaps it in)" and "cmm" in no
  // profile): the swap is made: cmm=1 is in flood's profile in prove's place, and in no other.
  it("cmm=1 only; in flood's defaults profile alone, in place of prove=1 (plan 024 AP4); cmm=1 wins over prove=1; prove=1 alone is the PW1 card", () => {
    expect(CMM_PARAM).toBe("cmm");
    expect(cmmOn("?cmm=1")).toBe(true);
    for (const s of ["", "?cmm=0", "?cmm=true", "?Cmm=1"]) expect(cmmOn(s), s).toBe(false);
    for (const [sim, rows] of Object.entries(DEFAULTS_PROFILE)) expect(rows.map(([k]) => k).includes("cmm"), sim).toBe(sim === "flooding-model");
    expect(DEFAULTS_PROFILE["flooding-model"]!.map(([k]) => k)).not.toContain("prove");
    expect(counterclaimFrame("?prove=1&cmm=1")).toBe("cmm");
    expect(counterclaimFrame("?cmm=1")).toBe("cmm");
    expect(counterclaimFrame("?prove=1")).toBe("card");
    expect(counterclaimFrame("?prove=1&cmm=0")).toBe("card");
    expect(counterclaimFrame("")).toBeNull();
  });

  it("main.ts mounts the PW1 card only when counterclaimFrame is not cmm (the card is never mounted beside a session)", async () => {
    const { readFileSync } = await import("node:fs");
    const main = readFileSync("src/main.ts", "utf8");
    expect(main).toMatch(/counterclaimFrame\(search\) === "cmm"\s*\?\s*mountChangeMyMind\([^]*?\)\s*:\s*mountProve\(/);
    expect(main.match(/mountProve\(/g)).toHaveLength(1);
  });

  it("without it: nothing mounted, no element, no style, no debug key; the document is byte-identical", () => {
    const { r } = twoSavedRuns();
    const before = document.documentElement.outerHTML;
    const d: Record<string, unknown> = {};
    for (const s of ["?sim=flooding-model&page=a2p1&statements=1&family=1&drafts=1", "?statements=1&family=1&cmm=0&drafts=1&prove=1", ""]) {
      expect(mountChangeMyMind({ sim: FLOOD as never, debug: d as never }, r.record, PAGE, s, { family, dispatch: fakeGate(r.record).dispatch, root: app })).toBeNull();
    }
    expect(document.documentElement.outerHTML).toBe(before);
    expect(d).toEqual({});
  });

  // Plan 024, round 4, CM-Q1 (unit AP4, named edit; was "without drafts=1" with the generated table): every W-CM row is
  // approved, so drafts=1 is no longer needed; the words refusal is now shown with a row returned to draft (cmmWords).
  it("refused, with a stated reason in cmmRefused: with a W-CM row not approved and no drafts=1, without a family, without statements=1, and off flood", () => {
    const r = twoSavedRuns().r.record;
    const go = (search: string, o: Partial<Parameters<typeof mountChangeMyMind>[4]> = {}, sim: unknown = FLOOD) => {
      const d: Record<string, unknown> = {};
      expect(mountChangeMyMind({ sim: sim as never, debug: d as never }, r, PAGE, search, { family, dispatch: fakeGate(r).dispatch, root: app, ...o })).toBeNull();
      return String(d.cmmRefused);
    };
    // Plan 024, round 4, CM-Q1 (unit AP4, named edit; was go("?statements=1&family=1&cmm=1") refused for every row).
    expect(cmmWords("?statements=1&family=1&cmm=1")).toHaveProperty("words");
    const oneDraft = CHANGE_MY_MIND_WORDS.map((r) => (r.id === "W-CM-send" ? { ...r, status: "draft" as const } : r));
    expect(cmmWords("?statements=1&family=1&cmm=1", oneDraft)).toEqual({ refused: "cmm=1 is refused: the Change my mind words (W-CM-send) are proposed, not approved (shown only with drafts=1)" });
    expect(go(ON, { family: undefined })).toBe("cmm=1 is refused: it needs a family on the page (family=)");
    expect(go("?family=1&cmm=1&drafts=1")).toBe("cmm=1 is refused: it needs statements=1 as well (the session's posing rules are the statement card's)");
    expect(go(ON, {}, SIMS["wildfire-model"])).toMatch(/^cmm=1 is refused: a Change my mind session reads flood's statements/);
    expect(app.children).toHaveLength(0);
    expect(document.getElementById("hazbot-cmm-style")).toBeNull();
  });
});

describe("words, sibling, sign", () => {
  // Plan 024, round 4, CM-Q1 (unit AP4, named edit; was "every row is a draft", status "draft" and every word marked
  // draft with drafts=1): every row is approved as drafted, so none is marked, with or without drafts=1.
  it("every row is approved (plan 024 AP4); every move of the menu but close has its row; no word says which side a claim is", () => {
    expect(CHANGE_MY_MIND_WORDS.map((r) => r.id)).toEqual([...CMM_WORD_IDS]);
    for (const r of CHANGE_MY_MIND_WORDS) expect(r.status, r.id).toBe("approved");
    expect(CMM_MOVES.filter((m) => cmmMoveWordId(m) !== null).map((m) => cmmMoveWordId(m))).toEqual(CHANGE_MY_MIND_WORDS.filter((r) => r.id.startsWith("W-CM-move-")).map((r) => r.id));
    expect(cmmMoveWordId("close")).toBeNull();
    for (const search of ["?drafts=1", ""]) {
      const got = cmmWords(search);
      expect("words" in got && Object.values(got.words).every((w) => !w.draft), search).toBe(true);
    }
    for (const r of CHANGE_MY_MIND_WORDS) expect(r.text!.toLowerCase(), r.id).not.toMatch(/misconception|knowledge|rival|correct|wrong|right answer/);
  });

  it("CM-D3: chick first, then the first in the order chick, crocodile, rabbit that did not hold the last table", () => {
    const r = new LiveRecord(PAGE, "cm1-sib");
    expect(cmmSiblingFor(r.entries(), ["chick", "crocodile", "rabbit"])).toBe("chick");
    const table = (sibling: "chick" | "crocodile" | "rabbit") => r.record.append({ kind: "action-dispatched", source: "rules", action: { type: "changeMyMind", presenter: "sibling", sibling, idea: "idea-1", text: "x", entrance: "walkOn" } });
    table("chick");
    expect(cmmSiblingFor(r.entries(), ["chick", "crocodile", "rabbit"])).toBe("crocodile");
    table("crocodile");
    expect(cmmSiblingFor(r.entries(), ["chick", "crocodile", "rabbit"])).toBe("chick");
    expect(cmmSiblingFor(r.entries(), ["rabbit", "crocodile"])).toBe("rabbit");
    expect(cmmSiblingFor(r.entries(), ["crocodile"])).toBe("crocodile");
    expect(cmmSiblingFor(r.entries(), [])).toBeNull();
  });

  it("the sign's words are the statement's approved sign words (signWordsFor over flood's sign wordings)", () => {
    for (const id of ["ST-F-005", "ST-F-006", "ST-F-009"]) expect(cmmSignWords(id)).toBe(signWordsFor(FLOOD_STATEMENTS.find((s) => s.id === id)!, FLOOD_SIGN_WORDINGS));
    expect(cmmSignWords("ST-F-999")).toBeNull();
  });
});

describe("a session", () => {
  it("present: PW1's mark (the support, then the page posing), then changeMyMind by the chosen sibling with the sign words; the panel once the table is set, with the opening move", async () => {
    const { r } = twoSavedRuns();
    const { cmm, gate } = await mount(r.record);
    expect(cmm.whyNot("ST-F-008")).toBe("ST-F-008 is not a counterclaim of this page (a2p1)");
    expect(cmm.poseable(PAGE, "ST-F-009")).toBe(true);
    expect(cmm.present("ST-F-009", "R-prove:40:ST-F-009")).toBe(true);
    const [support] = kinds(r.record, "support");
    const [posing] = kinds(r.record, "statement");
    expect(support).toMatchObject({ intent: "rival", target: "ST-F-009", ladderRung: 6, source: "rules", presenter: "activity", decisionKey: "R-prove:40:ST-F-009" });
    expect(posing).toMatchObject({ statementId: "ST-F-009", presenter: "activity", response: null, supportSeq: support!.seq });
    expect(isProvePosing(r.entries(), posing!)).toBe(true);
    expect(gate.requests[0]).toEqual({ source: "rules", action: { type: "changeMyMind", presenter: "sibling", sibling: "chick", idea: "ST-F-009", text: cmmSignWords("ST-F-009"), entrance: "walkOn" } });
    await cmm.settled();
    expect(q("cmm-panel").dataset.sibling).toBe("chick");
    expect(q("cmm-heading").textContent).toBe("Change my mind");
    expect(q("cmm-heading").dataset.wording).toBeUndefined(); // Plan 024, round 4, CM-Q1 (unit AP4, named edit; was "draft"): approved, unmarked
    expect(q("cmm-claim").textContent).toBe(cmmSignWords("ST-F-009"));
    expect(turnsShown()).toEqual([`chick: ${word("W-CM-move-ask-for-run")}`]);
    expect(app.querySelector("label[for=cmm-reason]")!.textContent).toBe("Your reason");
    expect(q<HTMLTextAreaElement>("cmm-reason").placeholder).toBe("Write your reason here.");
    expect(q("cmm-attach-open").textContent).toBe("Attach saved runs");
    expect(q("cmm-send").textContent).toBe("Send");
    expect(q<HTMLButtonElement>("cmm-send").disabled).toBe(true);
    expect(q("cmm-close").textContent).toBe("Close");
    expect(cmm.status()).toMatchObject({ statementId: "ST-F-009", sibling: "chick", phase: "open" });
    // One at a time; and nothing on the panel says which side of a pair a claim is.
    expect(cmm.whyNot("ST-F-005")).toBe("a Change my mind session is already up on this page");
    expect(app.textContent!.toLowerCase()).not.toMatch(/misconception|knowledge|rival|correct|right answer|prove me wrong/);
  });

  it("played through the rules: a run that does not show (not-yet, ask-for-run), one that shows (reconsider), a reason (concede); the record's turns; the stance in PW1's shape; the reaction, then the leave; the panel goes", async () => {
    const { r, items } = twoSavedRuns();
    const { cmm, gate } = await mount(r.record);
    cmm.present("ST-F-009", "R-prove:40:ST-F-009");
    await cmm.settled();
    attach(items[0]!);
    expect(q<HTMLButtonElement>("cmm-send").disabled).toBe(false);
    q<HTMLButtonElement>("cmm-send").click();
    expect(turnsShown().slice(1)).toEqual(["student:  [1 run]", `chick: ${word("W-CM-move-not-yet")}`, `chick: ${word("W-CM-move-ask-for-run")}`]);
    attach(items[1]!);
    q<HTMLButtonElement>("cmm-send").click();
    expect(turnsShown().at(-1)).toBe(`chick: ${word("W-CM-move-reconsider")}`);
    expect(kinds(r.record, "statement")).toHaveLength(1);
    write("The water stayed after the rain stopped.");
    q<HTMLButtonElement>("cmm-send").click();
    expect(turnsShown().slice(-2)).toEqual(["student: The water stayed after the rain stopped.", `chick: ${word("W-CM-move-concede")}`]);
    const posing = kinds(r.record, "statement")[0] as StatementPosedEntry;
    const turns = kinds(r.record, "cmm-turn") as CmmTurnEntry[];
    expect(turns.map((t) => [t.who, t.move, t.text, t.cited])).toEqual([
      ["chick", "ask-for-run", null, []],
      ["student", null, null, [{ kind: "run", run: 1 }]],
      ["chick", "not-yet", null, []],
      ["chick", "ask-for-run", null, []],
      ["student", null, null, [{ kind: "run", run: 2 }]],
      ["chick", "reconsider", null, []],
      ["student", null, "The water stayed after the rain stopped.", []],
      ["chick", "concede", null, []],
    ]);
    expect(turns.every((t) => t.posedSeq === posing.seq && t.statementId === "ST-F-009")).toBe(true);
    await cmm.settled();
    // The stance, as PW1 records it: one disagree citing the session's runs, the reason, the support's uptake.
    const after = r.entries().slice(r.entries().indexOf(turns.at(-1)!) + 1);
    expect(after.map((e) => e.kind)).toEqual(["statement", "rationale", "uptake", "action-dispatched", "action-dispatched"]);
    expect(after[0]).toMatchObject({ response: "disagree", evidence: [{ kind: "run", run: 1 }, { kind: "run", run: 2 }], assistance: "prompted-content", supportSeq: posing.supportSeq, posedSeq: posing.seq });
    expect(after[1]).toMatchObject({ question: "Your reason", text: "The water stayed after the rain stopped." });
    expect(after[2]).toMatchObject({ supportSeq: posing.supportSeq, outcome: "taken" });
    expect(gate.requests.slice(1).map((x) => x.action)).toEqual([
      { type: "siblingReact", sibling: "chick", emote: "react-positive" },
      { type: "familyLeave", siblings: ["chick"] },
    ]);
    expect(app.querySelector('[data-testid="cmm-panel"]')).toBeNull();
    expect(cmm.status()).toBeNull();
    expect(cmm.turns()).toHaveLength(8);
    // One session per counterclaim per visit; the next session goes to the crocodile (CM-D3).
    expect(cmm.whyNot("ST-F-009")).toBe("a Change my mind session for ST-F-009 was already held on this visit");
    expect(cmmHeldThisVisit(r.entries(), "ST-F-009")).toBe(true);
    r.rung("a2p6").rung(PAGE);
    expect(cmmHeldThisVisit(r.entries(), "ST-F-009")).toBe(false);
    expect(cmmSiblingFor(r.entries(), family.ids)).toBe("crocodile");
    // The whole record reads back through the import's checks (every cmm-turn validated).
    expect(parseJsonl(r.entries().map((e) => JSON.stringify(e)).join("\n"))).toEqual(r.entries());
  });

  it("Close at any time: the student's close turn; no answer without a cited run; the sibling packs up and leaves", async () => {
    const { r } = twoSavedRuns();
    const { cmm, gate } = await mount(r.record);
    cmm.present("ST-F-005", "R-prove:40:ST-F-005");
    await cmm.settled();
    write("Not sure.");
    q<HTMLButtonElement>("cmm-send").click();
    q<HTMLButtonElement>("cmm-close").click();
    expect(app.querySelector('[data-testid="cmm-panel"]')).toBeNull();
    expect((kinds(r.record, "cmm-turn") as CmmTurnEntry[]).map((t) => [t.who, t.move, t.text])).toEqual([
      ["chick", "ask-for-run", null],
      ["student", null, "Not sure."],
      ["chick", "ask-for-run", null],
      ["student", "close", null],
    ]);
    expect(kinds(r.record, "statement")).toHaveLength(1);
    expect(kinds(r.record, "uptake")).toHaveLength(0);
    await cmm.settled();
    expect(gate.requests.slice(1).map((x) => x.action)).toEqual([{ type: "familyLeave", siblings: ["chick"] }]);
    expect(cmm.status()).toBeNull();
  });

  it("the stance at the end cites the session's distinct runs in order, at most two, and the words joined", () => {
    const posing = { seq: 5, statementId: "ST-F-009", supportSeq: 4 };
    const t = (who: CmmTurnEntry["who"], text: string | null, cited: CmmTurnEntry["cited"]): CmmTurnEntry => ({ seq: 1, at: 0, rung: PAGE, kind: "cmm-turn", posedSeq: 5, statementId: "ST-F-009", who, move: who === "student" ? null : "not-yet", text, cited });
    expect(cmmStanceDrafts(posing, [t("student", "a", [])])).toBeNull();
    const d = cmmStanceDrafts(posing, [t("student", "a", [{ kind: "run", run: 2 }]), t("chick", null, []), t("student", "b", [{ kind: "run", run: 2 }, { kind: "run", run: 1 }]), t("student", null, [{ kind: "run", run: 3 }])])!;
    expect(d.answer).toMatchObject({ response: "disagree", evidence: [{ kind: "run", run: 2 }, { kind: "run", run: 1 }] });
    expect(d.reason).toBe("a\n\nb");
  });

  it("a recorded stand-in dropped in as the responder (the debug handle's responder); a move outside the menu is refused, not recorded", async () => {
    const { r, items } = twoSavedRuns();
    const d: Record<string, unknown> = {};
    const { cmm } = await mount(r.record, ON, d);
    const handle = d.cmm as { responder: unknown; status(): unknown };
    expect(handle.responder).toBe(CMM_RULE_RESPONDER);
    cmm.present("ST-F-009", "R-prove:40:ST-F-009");
    const posing = kinds(r.record, "statement")[0]!;
    // Recorded once from the rules for the opening snapshot; then a "model" that answers a run with words of its own.
    const open = cmmSnapshot(r.entries(), posing as never, PAGE);
    handle.responder = { id: "recorded", respond: (s: Parameters<typeof CMM_RULE_RESPONDER.respond>[0]) => (s.turns.length === 0 ? recordedCmmResponder([{ snapshot: open, move: "ask-for-run" }]).respond(s) : ("You got me!" as never)) };
    await cmm.settled();
    expect(turnsShown()).toEqual([`chick: ${word("W-CM-move-ask-for-run")}`]);
    attach(items[1]!);
    q<HTMLButtonElement>("cmm-send").click();
    expect(d.cmmMoveRefused).toBe('"You got me!" is not a move of the menu (ask-for-run, ask-which, not-yet, reconsider, concede, close)');
    expect((kinds(r.record, "cmm-turn") as CmmTurnEntry[]).map((t) => t.move)).toEqual(["ask-for-run", null]);
    expect(app.textContent).not.toContain("You got me!");
  });

  it("the debug handle: pose(id), status(), turns(), responder; a debug posing's key is R-prove:debug:<id>", async () => {
    const { r } = twoSavedRuns();
    const d: Record<string, unknown> = {};
    await mount(r.record, ON, d);
    const h = d.cmm as { pose(id: unknown): number | null; status(): unknown; turns(): unknown[]; counterable(): string[] };
    expect(h.counterable()).toEqual(["ST-F-005", "ST-F-006", "ST-F-009"]);
    const seq = h.pose("ST-F-006")!;
    expect(kinds(r.record, "support")[0]).toMatchObject({ decisionKey: "R-prove:debug:ST-F-006" });
    expect(h.status()).toMatchObject({ statementId: "ST-F-006", posedSeq: seq, phase: "setting-up" });
    expect(h.pose("ST-F-005")).toBeNull();
  });
});

// ---- Plan 024, unit CM2 (round 4; docs/completion/024-CM2.md) ------------------------------------------------------------

// A family whose loaded form offers restoreTable (features/family.ts), recording each call.
function restoringFamily() {
  const calls: { sign: unknown; origin: unknown }[] = [];
  const loaded = {
    restoreTable: (sign: unknown, origin: unknown) => {
      calls.push({ sign: JSON.parse(JSON.stringify(sign)), origin: JSON.parse(JSON.stringify(origin)) });
      return { done: Promise.resolve(true), cancel: () => undefined };
    },
  };
  return { calls, family: { ids: ["chick", "crocodile", "rabbit"] as const, loading: Promise.resolve(loaded) } };
}
// A reload: a fresh document, and the load's own `rung` entry for the same page (record.ts setRung, as main's load writes).
function reload(r: { rung(page: string): unknown }): void {
  document.head.querySelectorAll("style").forEach((s) => s.remove());
  document.body.replaceChildren();
  app = document.createElement("div");
  document.body.append(app);
  r.rung(PAGE);
}
const send = (): void => q<HTMLButtonElement>("cmm-send").click();

describe("plan 024 CM2, round 4, CM-reload: a reload during a session brings the table and the chat back", () => {
  // A session posed, then two student turns (a run that does not show; words alone).
  async function twoTurns() {
    const { r, items } = twoSavedRuns();
    const { cmm } = await mount(r.record);
    cmm.present("ST-F-009", "R-prove:40:ST-F-009");
    await cmm.settled();
    attach(items[0]!);
    send();
    write("It still floods.");
    send();
    return { r, items, shown: turnsShown() };
  }

  it("cmmRestorable: the latest counterclaim posing of this visit held at a table, with no concession, Close or leave", async () => {
    const { r } = await twoTurns();
    const posing = kinds(r.record, "statement")[0] as StatementPosedEntry;
    const table = r.entries().find((e) => e.kind === "action-dispatched" && e.action.type === "changeMyMind")!;
    expect(cmmRestorable(r.entries(), PAGE)).toEqual({ posing, sibling: "chick", tableSeq: table.seq });
    // A reload's own rung re-enters the same page: still this visit.
    r.rung(PAGE).rung(PAGE);
    expect(cmmRestorable(r.entries(), PAGE)?.posing.seq).toBe(posing.seq);
    // Another page entered since: the visit has ended (and coming back is a new visit), as restorableProve reads it.
    expect(cmmRestorable(r.entries(), "a2p6")).toBeNull();
    r.rung("a2p6");
    expect(cmmRestorable(r.entries(), "a2p6")).toBeNull();
    r.rung(PAGE);
    expect(cmmRestorable(r.entries(), PAGE)).toBeNull();
  });

  it("cmmRestorable: not after a concession, a Close, a leave or an answer; not a posing with no table (the PW1 card's)", async () => {
    const at = (extra: (r: EvidenceRecord, p: StatementPosedEntry) => void) => {
      const { r } = twoSavedRuns();
      const support = r.record.append({ kind: "support", intent: "rival", target: "ST-F-009" as never, ladderRung: 6, source: "rules", presenter: "activity", decisionKey: "R-prove:9:ST-F-009" });
      const p = r.record.append({ kind: "statement", statementId: "ST-F-009", presenter: "activity", words: FLOOD_STATEMENTS.find((s) => s.id === "ST-F-009")!.words, response: null, supportSeq: support.seq } as never) as StatementPosedEntry;
      extra(r.record, p);
      return cmmRestorable(r.entries(), PAGE);
    };
    const table = (r: EvidenceRecord) => r.append({ kind: "action-dispatched", source: "rules", action: { type: "changeMyMind", presenter: "sibling", sibling: "crocodile", idea: "ST-F-009", text: cmmSignWords("ST-F-009")!, entrance: "walkOn" } });
    const turn = (r: EvidenceRecord, p: StatementPosedEntry, who: CmmTurnEntry["who"], move: CmmTurnEntry["move"]) => r.append({ kind: "cmm-turn", posedSeq: p.seq, statementId: "ST-F-009", who, move, text: null, cited: [] });
    expect(at(() => undefined)).toBeNull();
    expect(at((r) => table(r))).toMatchObject({ sibling: "crocodile" });
    expect(at((r, p) => (table(r), turn(r, p, "crocodile", "ask-for-run")))).toMatchObject({ sibling: "crocodile" });
    expect(at((r, p) => (table(r), turn(r, p, "crocodile", "concede")))).toBeNull();
    expect(at((r, p) => (table(r), turn(r, p, "student", "close")))).toBeNull();
    expect(at((r) => (table(r), r.append({ kind: "action-dispatched", source: "rules", action: { type: "familyLeave", siblings: ["crocodile"] } })))).toBeNull();
    expect(at((r) => (table(r), r.append({ kind: "action-dispatched", source: "rules", action: { type: "familyLeave", siblings: ["rabbit"] } })))).toMatchObject({ sibling: "crocodile" });
  });

  it("the table set up in place (restoreTable, not the gate), the panel with both turns, and the record byte-identical after a reload with no act", async () => {
    const { r, shown } = await twoTurns();
    expect(shown).toEqual([
      `chick: ${word("W-CM-move-ask-for-run")}`,
      "student:  [1 run]",
      `chick: ${word("W-CM-move-not-yet")}`,
      `chick: ${word("W-CM-move-ask-for-run")}`,
      "student: It still floods.",
      `chick: ${word("W-CM-move-ask-for-run")}`,
    ]);
    reload(r);
    const before = JSON.stringify(r.entries());
    const fam = restoringFamily();
    const d: Record<string, unknown> = {};
    const { cmm, gate } = await mount(r.record, ON, d, { family: fam.family });
    await cmm.settled();
    const table = r.entries().find((e) => e.kind === "action-dispatched" && e.action.type === "changeMyMind")!;
    expect(fam.calls).toEqual([{ sign: { sibling: "chick", idea: "ST-F-009", text: cmmSignWords("ST-F-009") }, origin: { seq: table.seq } }]);
    expect(gate.requests).toEqual([]);
    expect(q("cmm-panel").dataset.sibling).toBe("chick");
    expect(q("cmm-claim").textContent).toBe(cmmSignWords("ST-F-009"));
    expect(turnsShown()).toEqual(shown);
    expect(cmm.status()).toMatchObject({ statementId: "ST-F-009", sibling: "chick", phase: "open", restored: true });
    expect(cmm.whyNot("ST-F-005")).toBe("a Change my mind session is already up on this page");
    expect(JSON.stringify(r.entries())).toBe(before);
  });

  it("finished after the reload: the next turn is answered, the stance cites runs from both sides of the reload, the sibling reacts and leaves", async () => {
    const { r, items } = await twoTurns();
    reload(r);
    const fam = restoringFamily();
    const { cmm, gate } = await mount(r.record, ON, {}, { family: fam.family });
    await cmm.settled();
    attach(items[1]!);
    write("The short storm stopped and so did the flood.");
    send();
    expect(turnsShown().slice(-3)).toEqual(["student: The short storm stopped and so did the flood. [1 run]", `chick: ${word("W-CM-move-reconsider")}`, `chick: ${word("W-CM-move-concede")}`]);
    await cmm.settled();
    const answer = kinds(r.record, "statement").find((e) => e.kind === "statement" && e.response !== null)!;
    expect(answer).toMatchObject({ response: "disagree", evidence: [{ kind: "run", run: 1 }, { kind: "run", run: 2 }] });
    expect(kinds(r.record, "rationale")[0]).toMatchObject({ text: "It still floods.\n\nThe short storm stopped and so did the flood." });
    expect(gate.requests.map((x) => x.action)).toEqual([
      { type: "siblingReact", sibling: "chick", emote: "react-positive" },
      { type: "familyLeave", siblings: ["chick"] },
    ]);
    expect(cmm.status()).toBeNull();
    // A second reload brings nothing back.
    reload(r);
    const again = await mount(r.record, ON, {}, { family: restoringFamily().family });
    await again.cmm.settled();
    expect(again.cmm.status()).toBeNull();
    expect(app.querySelector('[data-testid="cmm-panel"]')).toBeNull();
  });

  it("Close after the reload ends it as before (the close turn, the leave); a reload during the set-up opens the panel with no turn and asks nothing", async () => {
    const { r } = await twoTurns();
    reload(r);
    const { cmm, gate } = await mount(r.record, ON, {}, { family: restoringFamily().family });
    await cmm.settled();
    q<HTMLButtonElement>("cmm-close").click();
    await cmm.settled();
    expect((kinds(r.record, "cmm-turn") as CmmTurnEntry[]).at(-1)).toMatchObject({ who: "student", move: "close" });
    expect(gate.requests.map((x) => x.action)).toEqual([{ type: "familyLeave", siblings: ["chick"] }]);

    const fresh = twoSavedRuns();
    // The first page's table never finishes setting up: the reload lands first.
    const hanging = (req: ActionRequest) => {
      const e = fresh.r.record.append({ kind: "action-dispatched", source: req.source, action: req.action });
      return { accepted: Promise.resolve({ ok: true, seq: e.seq }), completed: new Promise<unknown>(() => undefined) };
    };
    const first = await mount(fresh.r.record, ON, {}, { dispatch: hanging });
    first.cmm.present("ST-F-009", "R-prove:40:ST-F-009");
    reload(fresh.r);
    const before = JSON.stringify(fresh.r.entries());
    const second = await mount(fresh.r.record, ON, {}, { family: restoringFamily().family });
    await second.cmm.settled();
    expect(second.cmm.status()).toMatchObject({ phase: "open", restored: true });
    expect(turnsShown()).toEqual([]);
    expect(JSON.stringify(fresh.r.entries())).toBe(before);
  });

  it("a family without restoreTable (a test's fake): the panel still comes back, nothing is written", async () => {
    const { r, shown } = await twoTurns();
    reload(r);
    const before = JSON.stringify(r.entries());
    const { cmm } = await mount(r.record);
    await cmm.settled();
    expect(turnsShown()).toEqual(shown);
    expect(JSON.stringify(r.entries())).toBe(before);
  });
});

describe("plan 024 CM2, round 4, CM-Q3: a responder may write the sibling's chat words (no review, no gating in our code)", () => {
  const OWN = "Hmm... I'm still not sure.\nRain stops, but rivers keep rising — don't they? <b>not markup</b> " + "word ".repeat(300).trim();

  it("its own words: shown as the sibling's bubble as given (wrapping, never cut), kept verbatim in said; the move still checked; the sign unchanged", async () => {
    const { r, items } = twoSavedRuns();
    const d: Record<string, unknown> = {};
    const { cmm } = await mount(r.record, ON, d);
    const seen: unknown[] = [];
    cmm.responder = {
      id: "model-stand-in",
      respond: (s) => {
        seen.push(JSON.parse(JSON.stringify(s)));
        if (s.turns.length === 0) return { move: "ask-for-run", text: OWN };
        if (s.turns.at(-1)!.who === "sibling") return null;
        return { move: "not-yet" };
      },
    };
    cmm.present("ST-F-009", "R-prove:40:ST-F-009");
    await cmm.settled();
    const li = app.querySelector<HTMLElement>('[data-testid="cmm-turn"]')!;
    expect(li.dataset.move).toBe("ask-for-run");
    const p = li.querySelector<HTMLElement>('[data-testid="cmm-words"]')!;
    expect(p.textContent).toBe(OWN);
    expect(p.hasAttribute("data-said")).toBe(true);
    expect(p.dataset.wording).toBeUndefined();
    expect(p.querySelector("b")).toBeNull();
    expect(document.getElementById("hazbot-cmm-style")!.textContent).toContain(".cmm-words{margin:0;white-space:pre-wrap;overflow-wrap:anywhere}");
    expect(q("cmm-claim").textContent).toBe(cmmSignWords("ST-F-009"));
    // A reply with no text ({move}) shows the move's row.
    attach(items[0]!);
    send();
    expect(turnsShown().at(-1)).toBe(`chick: ${word("W-CM-move-not-yet")}`);
    const turns = kinds(r.record, "cmm-turn") as CmmTurnEntry[];
    expect(turns[0]).toMatchObject({ who: "chick", move: "ask-for-run", text: null, cited: [], said: OWN });
    expect(Object.keys(turns[0]!)).toEqual(["seq", "at", "rung", "kind", "posedSeq", "statementId", "who", "move", "text", "cited", "said"]);
    expect("said" in turns[2]!).toBe(false);
    // The next snapshot carries what the sibling said.
    expect((seen[1] as { turns: { who: string; text: string | null }[] }).turns[0]).toMatchObject({ who: "sibling", text: OWN });
    // Read back through the import's checks, byte for byte.
    expect(parseJsonl(r.entries().map((e) => JSON.stringify(e)).join("\n"))).toEqual(r.entries());
    // The move is still checked; its words do not get a move off the menu through, and are not shown.
    cmm.responder = { id: "model-stand-in", respond: () => ({ move: "hug" as never, text: "Let me hug you!" }) };
    write("x");
    send();
    expect(d.cmmMoveRefused).toBe('"hug" is not a move of the menu (ask-for-run, ask-which, not-yet, reconsider, concede, close)');
    cmm.responder = { id: "model-stand-in", respond: () => ({ move: "not-yet", text: 5 as never }) };
    write("y");
    send();
    expect(d.cmmMoveRefused).toBe("a reply's text is a string when present");
    expect(app.textContent).not.toContain("Let me hug you!");
    expect((kinds(r.record, "cmm-turn") as CmmTurnEntry[]).filter((t) => t.who !== "student")).toHaveLength(2);
  });

  it("a recorded stand-in with words, end to end: recorded once, replayed on a fresh record, the same turns and the same words", async () => {
    const SAY: Partial<Record<string, string>> = { "ask-for-run": "Got a run for me?", reconsider: "Oh! That run surprises me.", concede: "Fine, you win this one." };
    const play = async (responder: CmmResponder) => {
      const { r, items } = twoSavedRuns();
      const { cmm } = await mount(r.record);
      cmm.responder = responder;
      cmm.present("ST-F-009", "R-prove:40:ST-F-009");
      await cmm.settled();
      attach(items[1]!);
      send();
      write("It stopped with the rain.");
      send();
      const shown = turnsShown();
      await cmm.settled();
      return { turns: (kinds(r.record, "cmm-turn") as CmmTurnEntry[]).map(({ seq: _s, at: _a, ...t }) => t), shown };
    };
    const recording: { snapshot: CmmSnapshot; move: CmmTurnEntry["move"]; text?: string }[] = [];
    const recorder = {
      id: "recorder",
      respond: (s: CmmSnapshot) => {
        const m = CMM_RULE_RESPONDER.respond(s);
        const text = m !== null ? SAY[m] : undefined;
        recording.push({ snapshot: JSON.parse(JSON.stringify(s)), move: m, ...(text !== undefined ? { text } : {}) });
        return m === null ? null : text !== undefined ? { move: m, text } : m;
      },
    };
    const live = await play(recorder);
    expect(live.turns.filter((t) => t.who !== "student").map((t) => [t.move, t.said])).toEqual([
      ["ask-for-run", "Got a run for me?"],
      ["reconsider", "Oh! That run surprises me."],
      ["concede", "Fine, you win this one."],
    ]);
    const replayed = await play(recordedCmmResponder(recording, "model-recording"));
    expect(replayed).toEqual(live);
    expect(replayed.shown).toContain("chick: Fine, you win this one.");
  });
});
