// @vitest-environment jsdom
// Plan 019, unit G3b (the owner's hand-over answers of 2026-12-08; docs/completion/019-G3b.md):
//  - item 6 = A: the attach control on flood's words box (features/attach-control.ts, the words box's `attach` option,
//    flood's switch `attach=1`): the same interaction as wildfire's thinking box and the same `attachment` entries that
//    features/thinking.ts `planAttach` writes; without `attach=1` the box's DOM is byte-identical to before;
//  - item 4 = B: a run choice with no set-up line is its label alone (no dash), for any simulation; a choice with a
//    set-up line is byte-identical to before.
import type { EvidenceEntry, SavedEntry } from "@hazbot/contracts";
import { beforeEach, describe, expect, it } from "vitest";
import { createRecord, type EvidenceRecord } from "../evidence/record";
import { createMemoryStore } from "../evidence/store";
import { itemOf, NOT_REPRODUCIBLE_BEFORE_REPLAY } from "../evidence/saved";
import { SIMS } from "../sims/index";
import { floodRunLifecycle } from "../sims/flooding-model/run-lifecycle";
import { createSurface } from "../surface";
import { mountFloodWords } from "./flood-words";
import { ATTACH_PARAM, attachOn, boxView } from "./attach-control";
import { choiceText, type RunChoice } from "./statement";
import { ATTACH_WORDS, STANCE_WORDS, planAttach, planKeepAttachments } from "./thinking";
import { DEFAULTS_PROFILE } from "../defaults";

const PAGE = "a2p1";
const FLOOD = SIMS["flooding-model"]!;
const ON = "?sim=flooding-model&page=a2p1&facts=1&attach=1";

let t = 9_000;
const newRecord = (): EvidenceRecord => {
  const r = createRecord({ store: createMemoryStore([], "flooding-model"), now: () => ++t, sessionId: "g3b", runLifecycle: floodRunLifecycle });
  r.setRung(PAGE);
  return r;
};
const ev = (r: EvidenceRecord, name: string, data: unknown = {}) => r.appendStreamEvent({ name, data, at: 0 })!;
// A completed flood run, saved to the shelf as the saved-runs panel saves it.
const savedRun = (r: EvidenceRecord): SavedEntry => {
  const start = ev(r, "SimulationStarted");
  ev(r, "SimulationEnded", { reason: "ByItself" });
  ev(r, "SimulationRestarted");
  const id = itemOf(r.entries(), start.seq, null)!;
  return r.append({ kind: "saved", ...id, pieces: ["picture"], reproducible: false, reason: NOT_REPRODUCIBLE_BEFORE_REPLAY }) as SavedEntry;
};
const kinds = (r: EvidenceRecord, kind: string): EvidenceEntry[] => r.entries().filter((e) => e.kind === kind);

describe("the switch and the record view", () => {
  // Unit G5 (owner, 2026-12-08: "Re: the farther-above question collapse until a student opens it, then turn it on by default."; was "attach=1 only; off by default (in no defaults profile)" with
  // `for (const rows of Object.values(DEFAULTS_PROFILE)) expect(rows.map(([k]) => k)).not.toContain("attach");`).
  // Plan 028, unit AP2 (named edit; was "in flood's defaults profile only"): and Evolution Readiness's.
  it("attach=1 only; in flood's and Evolution Readiness's defaults profiles only", () => {
    expect(ATTACH_PARAM).toBe("attach");
    expect(attachOn("?attach=1")).toBe(true);
    for (const s of ["", "?attach=0", "?attach=true", "?Attach=1", "?facts=1"]) expect(attachOn(s), s).toBe(false);
    for (const [sim, rows] of Object.entries(DEFAULTS_PROFILE)) expect(rows.map(([k]) => k).includes("attach"), sim).toBe(sim === "flooding-model" || sim === "evolution-readiness");
  });
  it("boxView keeps every entry but other pages' thinking and attachment entries", () => {
    const r = newRecord();
    const item = savedRun(r);
    r.append({ kind: "thinking", box: "think", version: 1, previousSeq: null, text: "a2p1 idea", because: "", frame: null, evidence: [], ideaSource: "student", kept: false });
    r.setRung("a2p2");
    const other = r.append({ kind: "thinking", box: "think", version: 1, previousSeq: null, text: "a2p2 idea", because: "", frame: null, evidence: [], ideaSource: "student", kept: false });
    r.append({ kind: "attachment", op: "attach", item: item.item, stance: "supports", thinkingSeq: other.seq });
    const v = boxView(r.entries(), PAGE);
    expect(v.filter((e) => e.kind === "thinking").map((e) => (e as { text: string }).text)).toEqual(["a2p1 idea"]);
    expect(v.some((e) => e.kind === "attachment")).toBe(false);
    expect(v.some((e) => e.kind === "saved")).toBe(true);
    expect(boxView(r.entries(), "a2p2").filter((e) => e.kind === "attachment")).toHaveLength(1);
  });
});

describe("the flood words box with attach=1", () => {
  let app: HTMLElement;
  const fresh = (): void => {
    document.body.replaceChildren();
    app = document.createElement("div");
    document.body.append(app);
  };
  beforeEach(fresh);
  const ctx = () => ({ sim: FLOOD as never, surface: createSurface(app), debug: {} as never });
  const q = <T extends Element>(id: string): T => app.querySelector<T>(`[data-testid="${id}"]`)!;
  const qa = (id: string): Element[] => Array.from(app.querySelectorAll(`[data-testid="${id}"]`));
  const html = (search: string): string => {
    fresh();
    mountFloodWords(ctx(), newRecord(), PAGE, search);
    return app.outerHTML;
  };
  const type = (text: string): void => {
    const area = q<HTMLTextAreaElement>("flood-words-text");
    area.value = text;
    area.dispatchEvent(new Event("input", { bubbles: true }));
  };
  const choose = (sel: HTMLSelectElement, value: string): void => {
    sel.value = value;
    sel.dispatchEvent(new Event("change", { bubbles: true }));
  };

  it("without attach=1 the box's DOM is byte-identical to before; with it, the ask and the attach group sit below Save", () => {
    const base = html("?facts=1");
    for (const s of ["?facts=1&attach=0", "?facts=1&attach=true"]) expect(html(s), s).toBe(base);
    expect(base).not.toContain("attach");
    html(ON);
    const box = q("flood-words");
    expect(Array.from(box.children).map((c) => c.getAttribute("data-testid") ?? c.tagName.toLowerCase())).toEqual([
      "legend", "label", "flood-words-text", "label", "flood-words-run", "flood-words-save", "flood-words-status", "flood-words-ask", "flood-words-attached",
    ]);
    // Wildfire's approved words (docs/completion/V3.md, "The owner's rulings", 2026-12-02); nothing new.
    expect(q("flood-words-attached").querySelector("p")!.textContent).toBe(ATTACH_WORDS.heading);
    expect(q("flood-words-attach-open").textContent).toBe(ATTACH_WORDS.open);
    expect(q("flood-words-attach-hint").textContent).toBe(ATTACH_WORDS.needIdea);
    expect(q("flood-words-attached-none").textContent).toBe(ATTACH_WORDS.none);
    expect((q("flood-words-ask") as HTMLElement).hidden).toBe(true);
  });

  // Plan 019, unit G5 (added case; docs/completion/019-G5.md): collapsed until the student opens it.
  it("G5: closed, the group shows only its open button; the first press opens it; attachments keep it open on reload", () => {
    const r = newRecord();
    const a = savedRun(r);
    mountFloodWords(ctx(), r, PAGE, ON);
    const group = q<HTMLElement>("flood-words-attached");
    const open = q<HTMLButtonElement>("flood-words-attach-open");
    const shown = (): string[] =>
      Array.from(group.children)
        .filter((c) => !(c as HTMLElement).hidden && !(c.tagName === "UL" && c.children.length === 0))
        .map((c) => c.getAttribute("data-testid") ?? c.tagName.toLowerCase());
    expect(group.hasAttribute("data-collapsed")).toBe(true);
    expect(shown()).toEqual(["flood-words-attach-open"]);
    expect(open.textContent).toBe(ATTACH_WORDS.open);
    expect(open.disabled).toBe(false);
    // With a saved idea, the first press opens the group and the picker.
    type("Full ground makes the town flood.");
    q<HTMLButtonElement>("flood-words-save").click();
    expect(shown()).toEqual(["flood-words-attach-open"]);
    open.click();
    expect(group.hasAttribute("data-collapsed")).toBe(false);
    expect(shown()).toEqual(["p", "flood-words-attached-none", "flood-words-attach-open", "flood-words-picker"]);
    expect(open.getAttribute("aria-expanded")).toBe("true");
    // Cancel closes the picker; the group stays open.
    q<HTMLButtonElement>("flood-words-picker-cancel").click();
    expect(shown()).toEqual(["p", "flood-words-attached-none", "flood-words-attach-open"]);
    open.click();
    // Plan 031 unit H (H2, named edit): the run pulldown, then the stance pulldown (was: the run's checkbox and its stance).
    choose(q<HTMLSelectElement>("flood-words-picker-run"), a.item);
    choose(q<HTMLSelectElement>("flood-words-picker-stance"), "supports");
    q<HTMLButtonElement>("flood-words-picker-attach").click();
    // Reload with an attachment: open from the start.
    fresh();
    mountFloodWords(ctx(), r, PAGE, ON);
    expect(q<HTMLElement>("flood-words-attached").hasAttribute("data-collapsed")).toBe(false);
    expect(qa("flood-words-attached-item")).toHaveLength(1);
  });

  it("on wildfire, nothing mounts (wildfire keeps its own thinking box)", () => {
    const c = { sim: SIMS["wildfire-model"] as never, surface: createSurface(app), debug: {} as never };
    expect(mountFloodWords(c, newRecord(), PAGE, "?facts=1&attach=1")).toBeNull();
    expect(app.querySelector('[data-testid="flood-words-attached"]')).toBeNull();
  });

  it("attach, stance change, detach: planAttach's entries through the page; the ask before a changed idea; keep and leave", () => {
    const r = newRecord();
    const a = savedRun(r);
    const b = savedRun(r);
    const box = mountFloodWords(ctx(), r, PAGE, ON)!;
    const open = q<HTMLButtonElement>("flood-words-attach-open");
    // Unit G5 (owner, 2026-12-08: "Re: the farther-above question collapse until a student opens it, then turn it on by default."; was: "No idea yet: cannot open; the hint shows." with
    // `expect(open.disabled).toBe(true)` and the hint's `hidden` false). Collapsed: only the open button shows, enabled;
    // the first press opens the group, and with no idea yet the hint shows and the button disables, as before.
    expect(open.disabled).toBe(false);
    expect((q("flood-words-attach-hint") as HTMLElement).hidden).toBe(true);
    open.click();
    expect(open.disabled).toBe(true);
    expect((q("flood-words-attach-hint") as HTMLElement).hidden).toBe(false);
    type("Full ground makes the town flood.");
    q<HTMLButtonElement>("flood-words-save").click();
    const idea = kinds(r, "thinking").at(-1)!;
    expect(open.disabled).toBe(false);
    expect((q("flood-words-attach-hint") as HTMLElement).hidden).toBe(true);

    // The picker: newest first; Attach disabled until every checked item has a stance.
    // Plan 031 unit H (H2, named edit; the owner: "make the run chooser a pulldown-add function"): the picker is a run
    // pulldown (newest first, after "Choose a run"), then the stance pulldown once a run is chosen; Attach attaches that
    // one run. Two runs are attached one after the other (was: two checked at once, one Attach).
    open.click();
    expect(open.getAttribute("aria-expanded")).toBe("true");
    const run = q<HTMLSelectElement>("flood-words-picker-run");
    expect(Array.from(run.options).map((o) => o.value)).toEqual(["", b.item, a.item]);
    expect(Array.from(run.options).map((o) => o.textContent)).toEqual(["Choose a run", "Run 2, Activity 2, page 1", "Run 1, Activity 2, page 1"]);
    const attach = q<HTMLButtonElement>("flood-words-picker-attach");
    expect(attach.disabled).toBe(true);
    const stance = q<HTMLSelectElement>("flood-words-picker-stance");
    expect(stance.hidden).toBe(true);
    expect(Array.from(stance.options).map((o) => o.textContent)).toEqual(["choose…", STANCE_WORDS.supports, STANCE_WORDS.against]);
    const view = boxView(r.entries(), PAGE);
    const expected = [
      ...planAttach(view, { text: "Full ground makes the town flood.", because: "", frame: null, evidence: [] }, [{ item: b.item, stance: "against" }])!,
      ...planAttach(view, { text: "Full ground makes the town flood.", because: "", frame: null, evidence: [] }, [{ item: a.item, stance: "supports" }])!,
    ];
    const before = r.entries().length;
    choose(run, b.item);
    expect([stance.hidden, attach.disabled]).toEqual([false, true]);
    choose(stance, "against");
    expect(attach.disabled).toBe(false);
    attach.click();
    expect((q("flood-words-picker") as HTMLElement).hidden).toBe(true);
    open.click();
    expect(Array.from(run.options).map((o) => o.value)).toEqual(["", a.item]);
    choose(run, a.item);
    choose(stance, "supports");
    attach.click();
    const added = r.entries().slice(before);
    expect(added.map(({ kind, op, item, stance, thinkingSeq }: any) => ({ kind, op, item, stance, thinkingSeq }))).toEqual(expected);
    expect(added.every((e) => e.kind === "attachment" && e.rung === PAGE && e.thinkingSeq === idea.seq && "assistance" in e && "supportSeq" in e)).toBe(true);
    expect(Object.keys(added[0]!)).toEqual(["seq", "at", "rung", "kind", "op", "item", "stance", "thinkingSeq", "assistance", "supportSeq"]);
    expect((q("flood-words-picker") as HTMLElement).hidden).toBe(true);
    expect(box.attachments().map((x) => [x.item, x.stance])).toEqual([[b.item, "against"], [a.item, "supports"]]);
    expect(qa("flood-words-attached-item")).toHaveLength(2);
    expect((q("flood-words-attached-none") as HTMLElement).hidden).toBe(true);
    // Nothing else was written; no version.
    expect(kinds(r, "thinking")).toHaveLength(1);

    // A stance change is a detach and an attach (K4); Detach is one entry.
    const n0 = r.entries().length;
    choose(app.querySelector<HTMLSelectElement>(`[data-testid="flood-words-attached-stance"][data-item="${b.item}"]`)!, "supports");
    expect(r.entries().slice(n0).map((e: any) => `${e.op} ${e.stance}`)).toEqual(["detach against", "attach supports"]);
    app.querySelector<HTMLButtonElement>(`[data-testid="flood-words-attached-detach"][data-item="${b.item}"]`)!.click();
    expect(box.attachments().map((x) => x.item)).toEqual([a.item]);

    // A changed idea with attachments: the box asks; nothing is saved until the answer.
    type("Full ground and long storms make the town flood.");
    expect(open.disabled).toBe(true);
    q<HTMLButtonElement>("flood-words-save").click();
    expect((q("flood-words-ask") as HTMLElement).hidden).toBe(false);
    expect(kinds(r, "thinking")).toHaveLength(1);
    q<HTMLButtonElement>("flood-words-ask-keep").click();
    const v2 = kinds(r, "thinking").at(-1)!;
    expect(kinds(r, "thinking")).toHaveLength(2);
    const keep = r.entries().at(-1) as any;
    expect(keep).toMatchObject({ kind: "attachment", op: "keep", item: a.item, stance: "supports", thinkingSeq: v2.seq });
    expect(planKeepAttachments(boxView(r.entries(), PAGE), v2.seq)).toHaveLength(1);
    expect(q("flood-words-status").textContent).toBe("Saved.");
    expect(box.attachments().map((x) => x.item)).toEqual([a.item]);

    // "Leave them with the earlier idea": a version only; the new wording has none.
    type("Rain on full ground floods the town.");
    q<HTMLButtonElement>("flood-words-save").click();
    q<HTMLButtonElement>("flood-words-ask-leave").click();
    expect(kinds(r, "thinking")).toHaveLength(3);
    expect(r.entries().at(-1)!.kind).toBe("thinking");
    expect(box.attachments()).toEqual([]);

    // Reload: the attachments are the record's.
    fresh();
    const again = mountFloodWords(ctx(), r, PAGE, ON)!;
    expect(again.attachments()).toEqual([]);
    expect(q<HTMLButtonElement>("flood-words-attach-open").disabled).toBe(false);
    expect(r.entries().some((e) => e.kind === "action-dispatched")).toBe(false);
  });
});

describe("hand-over item 4 = B: no dash without a set-up line", () => {
  it("a choice with no set-up line is its label alone; with one, the text is as before, byte for byte", () => {
    const lab: RunChoice = { run: 1, label: "Run 1", description: "" };
    expect(choiceText(lab)).toBe("Run 1");
    // Flood's and wildfire's set-up lines: unchanged.
    expect(choiceText({ run: 1, label: "Run 1", description: "rain heavy, storm 3 days" })).toBe("Run 1 — rain heavy, storm 3 days");
    expect(choiceText({ run: 2, label: "Run 2", description: "all zones set the same" })).toBe("Run 2 — all zones set the same");
    // A companion item with no description: its label, as before.
    expect(choiceText({ run: 1, label: "Water close-up, run 1 [draft]", description: "", item: "run:s:3" })).toBe("Water close-up, run 1 [draft]");
  });
});
