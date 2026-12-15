// @vitest-environment jsdom
// Plan 031 unit M (M1; the owner, 2026-12-15, verbatim: "1) Yes -- build for wildfire and evo, but not for Lab";
// docs/completion/031-M.md): the "Change my mind" session (features/change-my-mind.ts) on Evolution Readiness and
// wildfire, through their family (cmmFamilyOf: the curriculum's members and the counterclaim port). On evo, a session
// played through the family's rule responder on REAL evo records (er-arc.test.ts's way): a run that does not show the
// counterpart (not-yet), one that does (reconsider), a reason (concede), and the stance written in PW1's shape citing evo
// runs. On wildfire: the page's family and its refusals (no statements=1 needed: the engine's card), and the Lab refused.
import { CHANGE_MY_MIND_WORDS, EVO_SIGN_WORDINGS, type ActionRequest, type CmmTurnEntry, type EvidenceEntry, type SavedEntry } from "@hazbot/contracts";
import { ER_PAGE_TABLE } from "@hazbot/contracts";
import { beforeEach, describe, expect, it } from "vitest";
import { createRecord, type EvidenceRecord } from "../evidence/record";
import { createMemoryStore } from "../evidence/store";
import { itemOf, NOT_REPRODUCIBLE_BEFORE_REPLAY } from "../evidence/saved";
import { SIMS } from "../sims/index";
import { erRunLifecycle } from "../sims/evolution-readiness/run-lifecycle";
import { cmmFamilyOf, cmmSignWords, mountChangeMyMind } from "./change-my-mind";
import { signWordsFor } from "./statement-family";

const ER = SIMS["evolution-readiness"]!;
const WF = SIMS["wildfire-model"]!;
const MODEL_OF = new Map<string, string>(ER_PAGE_TABLE.map((r) => [r.id, r.incarnation]));
const word = (id: string): string => CHANGE_MY_MIND_WORDS.find((r) => r.id === id)!.text!;
const family = { ids: ["chick", "crocodile", "rabbit"] as const, loading: Promise.resolve({}) };

let app: HTMLElement;
beforeEach(() => {
  document.head.querySelectorAll("style").forEach((s) => s.remove());
  document.body.replaceChildren();
  app = document.createElement("div");
  document.body.append(app);
});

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
const q = <T extends Element = HTMLElement>(id: string): T => app.querySelector<T>(`[data-testid="${id}"]`)!;
const turnsShown = () => [...app.querySelectorAll<HTMLElement>('[data-testid="cmm-turn"]')].map((li) => `${li.dataset.who}: ${li.querySelector('[data-testid="cmm-words"]')?.textContent ?? ""}${li.querySelector('[data-testid="cmm-cited"]') ? ` [${li.querySelectorAll('[data-testid="cmm-cited"] li').length} run]` : ""}`);
const attach = (item: string): void => {
  q<HTMLButtonElement>("cmm-attach-open").click();
  const box = app.querySelector<HTMLInputElement>(`[data-testid="cmm-picker-check"][data-item="${item}"]`)!;
  box.checked = true;
  box.dispatchEvent(new Event("change"));
  q<HTMLButtonElement>("cmm-picker-attach").click();
};

// a2p7 (three-sunlight): run 1 whose young are all like their parent (ST-E-014 not shown), run 2 whose young differ
// (ST-E-014 shown: evidence against ST-E-015), each paused, reset and saved.
type Sizes = Record<string, number>;
function evoRecord(page = "a2p7"): { r: EvidenceRecord; items: string[] } {
  let t = 1_797_000_000_000;
  const r = createRecord({ store: createMemoryStore([], "evolution-readiness"), now: () => (t += 1000), sessionId: "cmm-evo", runLifecycle: erRunLifecycle });
  r.setRung(page);
  const model = MODEL_OF.get(page)!;
  const state = (sizes: Sizes, running: boolean) => ({ model, date: t, season: "summer", running, counts: { "varied plants": { total: Object.values(sizes).reduce((a, b) => a + b, 0), by: { size: sizes } } }, settings: {} });
  const items: string[] = [];
  for (const end of [{ "5": 3 }, { "5": 5, "4": 1, "6": 1 }] as Sizes[]) {
    const start = r.appendStreamEvent({ name: "ModelStarted", data: { tick: 0, phase: "setup", state: state({ "5": 1 }, true) }, at: t })!;
    r.appendStreamEvent({ name: "ModelStopped", data: { by: "student", tick: 80, phase: "running", state: state(end, false) }, at: t });
    r.appendStreamEvent({ name: "ModelReset", data: {}, at: t });
    const id = itemOf(r.entries(), start.seq, null)!;
    const s = r.append({ kind: "saved", ...id, pieces: ["picture"], reproducible: false, reason: NOT_REPRODUCIBLE_BEFORE_REPLAY }) as SavedEntry;
    items.push(s.item);
  }
  return { r, items };
}

describe("plan 031 M1: the families", () => {
  it("evo and wildfire read a port family; flood its own; the Lab is refused (no port)", () => {
    expect((cmmFamilyOf(ER as never) as { kind: string }).kind).toBe("port");
    expect((cmmFamilyOf(WF as never) as { kind: string }).kind).toBe("port");
    expect((cmmFamilyOf(SIMS["flooding-model"] as never) as { kind: string }).kind).toBe("flood");
    expect(cmmFamilyOf(SIMS["lab"] as never)).toEqual({ refused: expect.stringMatching(/^cmm=1 is refused: the simulation "lab" has no counterclaim port/) });
  });

  it("evo needs statements=1 (its card's posing rules); wildfire does not (the engine's card)", () => {
    expect((cmmFamilyOf(ER as never) as { needsStatementsSwitch: boolean }).needsStatementsSwitch).toBe(true);
    expect((cmmFamilyOf(WF as never) as { needsStatementsSwitch: boolean }).needsStatementsSwitch).toBe(false);
  });

  it("wildfire: mounted with family and cmm=1 alone (no statements=1); its counterable claims on a2p5 are the four spark-place misconceptions", async () => {
    let t = 1_797_000_000_000;
    const r = createRecord({ store: createMemoryStore(), now: () => (t += 1000), sessionId: "cmm-wf" });
    r.setRung("a2p5");
    const d: Record<string, unknown> = {};
    const cmm = mountChangeMyMind({ sim: WF as never, debug: d as never }, r, "a2p5", "?sim=wildfire-model&page=a2p5&family=1&cmm=1", { family, dispatch: fakeGate(r).dispatch, root: app });
    expect(d.cmmRefused).toBeUndefined();
    expect(cmm).not.toBeNull();
    expect((d.cmm as { counterable(): string[]; family: string }).counterable()).toEqual(["ST-W-012", "ST-W-013", "ST-W-014", "ST-W-015"]);
    expect((d.cmm as { family: string }).family).toBe("port");
    await family.loading;
    // No run yet: the posing rules refuse (never before the first completed run).
    expect(cmm!.whyNot("ST-W-012")).toBe("no run has been completed yet (plan 007 amendment 11)");
  });
});

describe("plan 031 M1: a session on Evolution Readiness, played through the family's rules", () => {
  it("ST-E-015 posed: its approved sign words; a run that does not show ST-E-014 -> not-yet; one that does -> reconsider; a reason -> concede; the stance cites evo runs", async () => {
    const { r, items } = evoRecord();
    const d: Record<string, unknown> = {};
    const gate = fakeGate(r);
    const cmm = mountChangeMyMind({ sim: ER as never, debug: d as never }, r, "a2p7", "?sim=evolution-readiness&page=a2p7&statements=1&family=1&cmm=1", { family, dispatch: gate.dispatch, root: app })!;
    expect(d.cmmRefused).toBeUndefined();
    await family.loading;
    await Promise.resolve();
    expect(cmm.poseable("a2p7", "ST-E-015")).toBe(true);
    expect(cmm.whyNot("ST-E-014")).toBe("ST-E-014 is not a counterclaim of this page (a2p7)");
    expect(cmm.whyNot("ST-E-015")).toBeNull();
    expect(cmm.present("ST-E-015", "R-prove:9:ST-E-015")).toBe(true);
    const words = signWordsFor({ id: "ST-E-015", words: "All the young of one plant are just like each other." }, EVO_SIGN_WORDINGS);
    expect(cmmSignWords("ST-E-015", cmmFamilyOf(ER as never) as never)).toBe(words);
    expect(gate.requests[0]).toEqual({ source: "rules", action: { type: "changeMyMind", presenter: "sibling", sibling: "chick", idea: "ST-E-015", text: words, entrance: "walkOn" } });
    await cmm.settled();
    expect(q("cmm-claim").textContent).toBe(words);
    expect(turnsShown()).toEqual([`chick: ${word("W-CM-move-ask-for-run")}`]);
    attach(items[0]!);
    q<HTMLButtonElement>("cmm-send").click();
    expect(turnsShown().slice(1)).toEqual(["student:  [1 run]", `chick: ${word("W-CM-move-not-yet")}`, `chick: ${word("W-CM-move-ask-for-run")}`]);
    attach(items[1]!);
    q<HTMLButtonElement>("cmm-send").click();
    expect(turnsShown().at(-1)).toBe(`chick: ${word("W-CM-move-reconsider")}`);
    const t = q<HTMLTextAreaElement>("cmm-reason");
    t.value = "Two young plants have different leaves.";
    t.dispatchEvent(new Event("input"));
    q<HTMLButtonElement>("cmm-send").click();
    expect(turnsShown().at(-1)).toBe(`chick: ${word("W-CM-move-concede")}`);
    const turns = r.entries().filter((e): e is CmmTurnEntry => e.kind === "cmm-turn");
    expect(turns.filter((x) => x.who === "student" && x.cited.length > 0).map((x) => x.cited)).toEqual([[{ kind: "run", run: 1 }], [{ kind: "run", run: 2 }]]);
    await cmm.settled();
    const answers = r.entries().filter((e: EvidenceEntry) => e.kind === "statement" && e.response !== null);
    expect(answers).toHaveLength(1);
    expect(answers[0]).toMatchObject({ statementId: "ST-E-015", response: "disagree", evidence: [{ kind: "run", run: 1 }, { kind: "run", run: 2 }], assistance: "prompted-content" });
    expect(gate.requests.slice(1).map((x) => x.action.type)).toEqual(["siblingReact", "familyLeave"]);
    // Never a word that is not an approved row's: nothing on the panel says which side a claim is.
    expect(app.textContent!.toLowerCase()).not.toMatch(/misconception|knowledge|rival|correct|\[draft\]/);
  });

  it("the debug readings: run 2 shows ST-E-014 and so evidence against ST-E-015; run 1 does not", async () => {
    const { r } = evoRecord();
    const d: Record<string, unknown> = {};
    const cmm = mountChangeMyMind({ sim: ER as never, debug: d as never }, r, "a2p7", "?sim=evolution-readiness&page=a2p7&statements=1&family=1&cmm=1", { family, dispatch: fakeGate(r).dispatch, root: app })!;
    await family.loading;
    cmm.present("ST-E-015", "R-prove:9:ST-E-015");
    await cmm.settled();
    const readings = (d.cmm as { readings(): { run: number; moments: string[]; shows: boolean }[] }).readings();
    expect(readings.map((x) => [x.run, x.moments.includes("ST-E-014"), x.shows])).toEqual([
      [2, true, true],
      [1, false, false],
    ]);
  });
});
