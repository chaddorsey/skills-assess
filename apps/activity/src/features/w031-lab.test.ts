// @vitest-environment jsdom
// Plan 031, units W2 and W6 (docs/completion/031-W.md): the Lab's central questions are flood's approved CQ-F-a2 and
// CQ-F-a3 by reference, a claim posted on a Lab page shows as a pill under the question, and "Back to the Activity" on a
// Lab page opens the flood page it belongs to.
import { FLOOD_QUESTIONS, type SavedEntry } from "@hazbot/contracts";
import { afterEach, describe, expect, it } from "vitest";
import { floodCurriculum } from "../curricula/geo-flood-678/index";
import { LAB_ACTIVITY_PAGES, LAB_QUESTION_PAGES, labFace } from "../curricula/geo-flood-678/lab";
import { wildfireCurriculum } from "../curricula/wildfire-830/index";
import { createRecord } from "../evidence/record";
import { itemOf, NOT_REPRODUCIBLE_BEFORE_REPLAY } from "../evidence/saved";
import { createMemoryStore } from "../evidence/store";
import { mergeDefaults } from "../defaults";
import { labRunLifecycle } from "../sims/lab/run-lifecycle";
import { SIMS } from "../sims/index";
import { createSurface } from "../surface";
import { mountFloodWords } from "./flood-words";
import { LAB_BACK_WORD, labBackHref, labBackOn, labBackTarget, mountLabBack } from "./lab-back";
import { FLOW_PAGE_ANCHORS } from "./page-anchors";
import { mountQuestion } from "./question";
import { questionOn } from "./question-switch";

afterEach(() => {
  document.body.innerHTML = "";
});

const labRecord = (page: string) => {
  let t = 70_000;
  const r = createRecord({ store: createMemoryStore([], "lab"), now: () => ++t, sessionId: "w2", runLifecycle: labRunLifecycle });
  r.setRung(page);
  return r;
};

describe("plan 031 W2: the Lab's questions are flood's approved CQ-F-a2 and CQ-F-a3, by reference", () => {
  it("the member: the same row objects (no copy), a2p5 -> a2, a3p2 -> a3, no open page, flood's control words", () => {
    const q = labFace.questions!;
    expect(q.rows.map((r) => r.id)).toEqual(["CQ-F-a2", "CQ-F-a3"]);
    for (const r of q.rows) expect((FLOOD_QUESTIONS as readonly unknown[]).includes(r)).toBe(true);
    expect(q.pages).toEqual({ a2p5: "a2", a3p2: "a3" });
    expect(q.pages).toBe(LAB_QUESTION_PAGES);
    expect(q.open).toEqual([]);
    expect(q.wording.rows).toBe(floodCurriculum.questions!.wording.rows);
    expect(SIMS["lab"]!.curriculum?.questions).toBe(q);
  });
  it("question=1 is in the Lab's merged defaults; the band shows the approved words on each Lab page and records them once", () => {
    expect(questionOn(mergeDefaults("?sim=lab&page=a2p5", "lab", { on: true, source: "url" }).search)).toBe(true);
    for (const [page, id] of [["a2p5", "CQ-F-a2"], ["a3p2", "CQ-F-a3"]] as const) {
      document.body.innerHTML = "";
      const root = document.createElement("div");
      document.body.append(root);
      const record = labRecord(page);
      const view = mountQuestion({ root, curriculum: labFace, record, page, search: "?question=1", debug: {} })!;
      expect(view).not.toBeNull();
      expect(document.querySelector('[data-testid="cq-text"]')!.textContent).toBe(FLOOD_QUESTIONS.find((r) => r.id === id)!.text);
      expect(record.entries().filter((e) => e.kind === "question-set")).toHaveLength(1);
    }
  });
  it("a claim posted on a Lab page shows as a pill under the question (claim:posted-pill resolves there)", () => {
    const app = document.createElement("div");
    document.body.append(app);
    const r = labRecord("a2p5");
    const start = r.appendStreamEvent({ name: "StartedModel", data: {}, at: 0 })!;
    r.appendStreamEvent({ name: "ReloadedModel", data: {}, at: 0 });
    const id = itemOf(r.entries(), start.seq, null)!;
    const saved = r.append({ kind: "saved", ...id, pieces: ["picture"], reproducible: false, reason: NOT_REPRODUCIBLE_BEFORE_REPLAY } as never) as SavedEntry;
    const search = "?sim=lab&page=a2p5&facts=1&notebook=1&question=1";
    const words = mountFloodWords({ sim: SIMS["lab"] as never, surface: createSurface(app), debug: {} as never }, r, "a2p5", search)!;
    expect(words.cards).not.toBeNull();
    const view = mountQuestion({ root: app, curriculum: labFace, record: r, page: "a2p5", search, debug: {} })!;
    words.cards!.bindQuestion(view.el);
    (document.querySelector('[data-testid="flood-words-text"]') as HTMLTextAreaElement).value = "More rain makes the river rise.";
    (document.querySelector('[data-testid="flood-words-save"]') as HTMLButtonElement).click();
    (document.querySelector('[data-testid="claim-1-attach-open"]') as HTMLButtonElement).click();
    const box = document.querySelector<HTMLSelectElement>(`[data-testid="claim-1-picker-run"]`)!;
    // Plan 031 unit H (H2, named edit): the run pulldown of the pulldown-add chooser (was: the run's checkbox).
    box.value = saved.item;
    box.dispatchEvent(new Event("change"));
    const stance = document.querySelector<HTMLSelectElement>(`[data-testid="claim-1-picker-stance"]`)!;
    stance.value = "supports";
    stance.dispatchEvent(new Event("change"));
    (document.querySelector('[data-testid="claim-1-picker-attach"]') as HTMLButtonElement).click();
    (document.querySelector('[data-testid="claim-make"]') as HTMLButtonElement).click();
    const pill = view.el.querySelector('[data-testid="cq-claim"]');
    expect(pill).not.toBeNull();
    expect(pill!.textContent).toContain("More rain makes the river rise.");
    expect(document.querySelector((FLOW_PAGE_ANCHORS["claim:posted-pill"] as { selector: string }).selector)).toBe(pill);
  });
});

describe("plan 031 W6: Back to the Activity", () => {
  it("the target: a2p5 -> flood's a2p6, a3p2 -> flood's a3p4 (the flood page each Lab page is counted with); none on flood or wildfire", () => {
    expect(LAB_ACTIVITY_PAGES).toEqual({ a2p5: "a2p6", a3p2: "a3p4" });
    expect(labFace.arcStages?.places).toBe(LAB_ACTIVITY_PAGES);
    expect(labBackTarget(labFace, "a2p5")).toEqual({ sim: "flooding-model", page: "a2p6" });
    expect(labBackTarget(labFace, "a3p2")).toEqual({ sim: "flooding-model", page: "a3p4" });
    expect(labBackTarget(labFace, "a9p9")).toBeNull();
    expect(labBackTarget(floodCurriculum, "a2p1")).toBeNull();
    expect(labBackTarget(wildfireCurriculum, "a2p3")).toBeNull();
    for (const t of Object.values(LAB_ACTIVITY_PAGES)) expect(floodCurriculum.pageOrder).toContain(t);
  });
  it("the address keeps every other parameter of the page's own address", () => {
    expect(labBackHref("http://x/?sim=lab&page=a2p5&drafts=1&defaults=on", { sim: "flooding-model", page: "a2p6" })).toBe("http://x/?sim=flooding-model&page=a2p6&drafts=1&defaults=on");
  });
  it("back=1 only (in the Lab's profile); the control is the owner's words, in Next page's place; a press goes to the flood page", () => {
    expect(labBackOn("?back=1")).toBe(true);
    expect(labBackOn("")).toBe(false);
    expect(labBackOn(mergeDefaults("?sim=lab&page=a3p2", "lab", { on: true, source: "url" }).search)).toBe(true);
    expect(labBackOn(mergeDefaults("?sim=flooding-model&page=a2p1", "flooding-model", { on: true, source: "url" }).search)).toBe(false);
    const host = document.createElement("div");
    document.body.append(host);
    expect(mountLabBack({ search: "", curriculum: labFace, page: "a2p5", host, debug: {} })).toBeNull();
    expect(host.children).toHaveLength(0);
    const went: string[] = [];
    const debug: Record<string, unknown> = {};
    const view = mountLabBack({ search: "?back=1", curriculum: labFace, page: "a3p2", host, debug, address: "http://x/?sim=lab&page=a3p2&back=1", go: (h) => went.push(h) })!;
    const button = host.querySelector<HTMLButtonElement>('[data-testid="lab-back-button"]')!;
    expect(button.textContent).toBe(LAB_BACK_WORD);
    expect(LAB_BACK_WORD).toBe("Back to the Activity");
    expect(view.el.classList.contains("page-change")).toBe(true);
    button.click();
    expect(went).toEqual(["http://x/?sim=flooding-model&page=a3p4&back=1"]);
    expect(debug.labBack).toEqual({ target: { sim: "flooding-model", page: "a3p4" }, href: "http://x/?sim=flooding-model&page=a3p4&back=1" });
    const refused: Record<string, unknown> = {};
    expect(mountLabBack({ search: "?back=1", curriculum: floodCurriculum, page: "a2p1", host, debug: refused })).toBeNull();
    expect(String(refused.labBackRefused)).toMatch(/back=1 is refused/);
  });
});
