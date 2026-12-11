// @vitest-environment jsdom
// Plan 028, unit RC (docs/completion/028-RC.md): the Evolution Readiness resource cards and note, PROPOSED, on the
// common resource mechanism (features/resources.ts). Every row is a draft, so with resources=1 alone nothing renders;
// with resources=1 and drafts=1 a card arrives in the tray, marked [draft], after a run ends on one of its pages.
// SYNTHETIC records only.
// Plan 028, unit AP2 (named edits below, each with its old value): the owner approved the cards and the note in round 2
// (docs/completion/EVO-OWNER-ANSWERS-2026-12-10.md, "Round 2"; card "passed-down" with the owner's edit), so
// `resources` left drafts: with resources=1 alone a card arrives, unmarked.
import { ER_CURRICULUM_PAGE_IDS, EVO_PROPOSED_STATEMENT_IDS, EVO_SCAFFOLD_WORDS, type ActionRequest, type StreamEvent } from "@hazbot/contracts";
import { beforeEach, describe, expect, it } from "vitest";
import { createRecord } from "../../evidence/record";
import { createMemoryStore } from "../../evidence/store";
import { cardLines, mountResources, noteLines, resourcesDue, type ResourceCard, type ResourceNoteSpec } from "../../features/resources";
import { erRunLifecycle } from "../../sims/evolution-readiness/run-lifecycle";
import { createSurface } from "../../surface";
import { ER_DRAFT_MEMBERS, erCurriculum } from "./index";
import { ER_RESOURCES } from "./resources";

const er = { key: "evolution-readiness" } as Parameters<typeof mountResources>[0]["sim"];
const cards = ER_RESOURCES.filter((o): o is ResourceCard => o.kind === "card");
const note = ER_RESOURCES.find((o): o is ResourceNoteSpec => o.kind === "note")!;

let app: HTMLElement;
beforeEach(() => {
  document.body.replaceChildren();
  app = document.createElement("div");
  document.body.append(app);
});

function erRecord(page: string) {
  let t = 1796095000000;
  const record = createRecord({ store: createMemoryStore([], "evolution-readiness"), now: () => (t += 1000), sessionId: "rc", runLifecycle: erRunLifecycle });
  record.setRung(page);
  const ev = (name: string, data?: unknown) => record.appendStreamEvent((data === undefined ? { name, at: t } : { name, data, at: t }) as StreamEvent);
  // A run: Play, then Reset (the lifecycle completes a run at a Reset).
  const run = () => {
    ev("ModelStarted", {});
    ev("ModelReset", {});
  };
  return { record, ev, run };
}

function mountEr(page: string, search: string) {
  const w = erRecord(page);
  const surface = createSurface(app);
  const requests: ActionRequest[] = [];
  let seq = 5000;
  const dispatch = (request: ActionRequest) => {
    requests.push(request);
    const outcome = Promise.resolve({ ok: true, seq: ++seq });
    return { accepted: outcome, completed: outcome };
  };
  const debug: Record<string, unknown> = {};
  const h = mountResources({ sim: er, debug: debug as never, surface }, w.record, page, search, { dispatch })!;
  return { ...w, h, debug, requests };
}
const trayTitles = () => [...app.querySelectorAll<HTMLElement>('[data-testid="resource-card"]')].map((b) => b.textContent);

describe("plan 028 RC: the Evolution Readiness resource table", () => {
  // Plan 028, unit AP2 (named edit; was "in drafts", `toContain("resources")`).
  it("is the curriculum's resources member, out of drafts; 15 cards and one note", () => {
    expect(erCurriculum.resources).toBe(ER_RESOURCES);
    expect(ER_DRAFT_MEMBERS).not.toContain("resources");
    expect(cards).toHaveLength(15);
    expect(ER_RESOURCES.filter((o) => o.kind === "note")).toHaveLength(1);
    expect(ER_RESOURCES.filter((o) => o.kind === "dispute")).toHaveLength(0);
  });

  // Plan 028, unit AP2 (named edit; was "names only draft rows", status "draft").
  it("names only approved rows of the curriculum's wording table; pages and statements are the curriculum's", () => {
    const rows = new Map(EVO_SCAFFOLD_WORDS.map((r) => [r.id, r]));
    for (const o of [...cards, note]) {
      const named = o.kind === "card" ? [o.titleRow, ...o.textRows] : [o.titleRow, ...o.lineRows];
      for (const id of named) expect([id, rows.get(id)?.status]).toEqual([id, "approved"]);
    }
    for (const c of cards) {
      expect(c.media ?? []).toEqual([]);
      expect(c.pictures.every((p) => !p.established)).toBe(true);
      for (const t of c.triggers) {
        if ("runCompleted" in t) for (const p of t.runCompleted.pages ?? []) expect(ER_CURRICULUM_PAGE_IDS as readonly string[]).toContain(p);
        else if ("answer" in t) for (const s of t.answer.statements) expect(EVO_PROPOSED_STATEMENT_IDS as readonly string[]).toContain(s);
        else throw new Error(`${c.id}: a trigger that reads more than run ends and Wonders`);
      }
    }
  });

  // Plan 028, unit AP2 (named edit; was "without drafts=1 no card and not the note can show; with drafts=1 each shows
  // whole, every line marked draft").
  it("with or without drafts=1 each card and the note show whole, no line marked draft", () => {
    for (const search of ["?resources=1", "?resources=1&drafts=1"]) for (const c of cards) {
      const w = cardLines(c, search, EVO_SCAFFOLD_WORDS)!;
      expect(w.lines).toHaveLength(c.textRows.length);
      expect([w.title, ...w.lines].every((l) => !l.draft)).toBe(true);
    }
    const n = noteLines(note, "?resources=1", EVO_SCAFFOLD_WORDS)!;
    expect(n.title.text).toBe("About this model");
    expect(n.lines).toHaveLength(6);
  });

  it("a run that ends on a1p3 makes the shade-and-sun card due; on a6p2 no card", () => {
    const a = erRecord("a1p3");
    a.run();
    expect(resourcesDue(a.record.entries(), "a1p3", ER_RESOURCES, { lifecycle: erRunLifecycle }).due.map((d) => d.offer)).toEqual(["shade-and-sun"]);
    const b = erRecord("a6p2");
    b.run();
    expect(resourcesDue(b.record.entries(), "a6p2", ER_RESOURCES, { lifecycle: erRunLifecycle }).due).toEqual([]);
  });

  // Plan 028, unit AP2 (named edit; was "mounted with resources=1 alone, nothing renders even after a run ends" and
  // "mounted with resources=1 and drafts=1, ... marked [draft]"): resources=1 alone brings the card, unmarked.
  it("mounted with resources=1 alone, a run's end on a1p3 brings the card, unmarked, ushered by Hazbot", async () => {
    const m = mountEr("a1p3", "?resources=1");
    m.run();
    await m.h.idle();
    expect(m.debug.resourcesRefused).toBeUndefined();
    expect(trayTitles()).toEqual(["Plants for shade and plants for sun"]);
    expect(app.dataset.tray).toBe("flood");
    expect(m.requests.map((r) => r.action.type)).toEqual(["lookAt", "moveTo", "pointAt"]);
  });
});
