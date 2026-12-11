// @vitest-environment jsdom
// Plan 025, unit SB-G after the merge with SB-R (docs/completion/025-SBG.md, addendum): SB-G's edits through SB-R's
// one writer (journal.ts `createJournaledStore`).
//  - ONE slider drag on an artifact card writes ONE `artifact` entry, also when the drag moves a moment-picture slot
//    to another captured moment (round 5, SB-moment-pic: `block.views[i]` changes while moving).
//  - `movePage` (SB-reorder) is written as one `page-order` op.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { EvidenceEntry, StoryboardOpName } from "@hazbot/contracts";
import { createRecord, type EvidenceRecord } from "../evidence/record";
import { createMemoryStore } from "../evidence/store";
import { renderCard } from "./cards";
import { fakeSources } from "./fake-sources";
import { createJournaledStore, foldStoryboard, JOURNAL_WORDS, sameContent, storyboardEntries, type JournaledStore } from "./journal";
import { storyWord } from "./words";
import { addPage, freshStoryboard, insertBlock, movePage, renamePage, updateBlock, type StorageLike } from "./store";
import type { ArtifactBlock, CardBlock, CardContext, RunView, Shape, Storyboard } from "./types";

const CUR = "geo-flood-678";
let clock = 1_765_500_000_000;
const newRecord = (): EvidenceRecord => createRecord({ store: createMemoryStore([] as EvidenceEntry[], "flooding-model"), now: () => (clock += 1000), sessionId: "sbg" });
const memStorage = (): StorageLike => {
  const map = new Map<string, string>();
  return { getItem: (k) => map.get(k) ?? null, setItem: (k, v) => void map.set(k, v) };
};
const ops = (r: EvidenceRecord): StoryboardOpName[] => storyboardEntries(r.entries(), CUR).map((e) => e.op);
const store = (record: EvidenceRecord): JournaledStore => createJournaledStore({ curriculum: CUR, record, storage: memStorage() });

beforeEach(() => {
  vi.useFakeTimers();
  document.body.replaceChildren();
});
afterEach(() => vi.useRealTimers());

describe("SB-G through SB-R's journal", () => {
  const pic = (step: number): RunView => ({ id: `picture:moment:${step}`, label: `Hour ${step}`, render: () => {} });

  for (const crossing of [true, false]) {
    it(`one slider drag writes one artifact entry (${crossing ? "the slot moves to another captured moment" : "graphs only"})`, () => {
      const record = newRecord();
      record.setRung("a2p1");
      const s = store(record);
      const art: ArtifactBlock = crossing
        ? { id: "art-1", kind: "artifact", item: "item-1", views: ["picture:moment:10", "graph:area"], flipped: false, annotations: [[], []], drawings: {}, moment: 10 }
        : { id: "art-1", kind: "artifact", item: "item-1", views: ["graph:area"], flipped: false, annotations: [[]], drawings: {}, moment: 10 };
      s.set(insertBlock(s.get(), s.get().active, 0, art));
      s.flush();
      const before = ops(record).length;
      const sources = fakeSources();
      const run = sources.run("item-1")!;
      const ctx: CardContext = {
        sources: { ...sources, run: (item) => (item === "item-1" ? { ...run, views: [...run.views, pic(10), pic(30), pic(60)] } : sources.run(item)) },
        word: (id) => id,
        update: (b: CardBlock) => s.set(updateBlock(s.get(), b)),
        insertAfter: () => {},
        remove: () => {},
        annotate: () => ({ destroy: () => {} }),
        drawShapes: (host) => host.appendChild(document.createElementNS("http://www.w3.org/2000/svg", "svg")),
      };
      const card = renderCard(art, ctx);
      document.body.append(card);
      const range = card.querySelector<HTMLInputElement>('[data-action="moment"]')!;
      // A slow drag: pauses longer than the card's 180 ms between steps, across hours 25, 40 and 55.
      for (const v of [15, 25, 33, 40, 48, 55]) {
        range.value = String(v);
        range.dispatchEvent(new Event("input"));
        vi.advanceTimersByTime(400);
      }
      range.dispatchEvent(new Event("change"));
      vi.advanceTimersByTime(5000);
      s.flush();
      const added = ops(record).slice(before);
      expect(added).toEqual(["artifact"]);
      const last = storyboardEntries(record.entries(), CUR).at(-1)!;
      expect(last).toMatchObject({ op: "artifact", block: "art-1", moment: 55, views: crossing ? ["picture:moment:60", "graph:area"] : ["graph:area"] });
      expect(sameContent(foldStoryboard(record.entries(), CUR), s.get())).toBe(true);
    });
  }

  it("movePage is written as one page-order op", () => {
    const record = newRecord();
    record.setRung("a2p1");
    const s = store(record);
    let d: Storyboard = addPage(addPage(freshStoryboard()));
    d.pages.forEach((p, i) => (d = renamePage(d, p.id, ["A", "B", "C"][i]!)));
    s.set(d);
    s.flush();
    const before = ops(record).length;
    const first = s.get().pages[0]!.id;
    s.set(movePage(s.get(), first, 2));
    s.flush();
    expect(ops(record).slice(before)).toEqual(["page-order"]);
    expect(storyboardEntries(record.entries(), CUR).at(-1)).toMatchObject({ op: "page-order", pages: s.get().pages.map((p) => p.id) });
    expect(foldStoryboard(record.entries(), CUR)!.pages.map((p) => p.title)).toEqual(["B", "C", "A"]);
  });

  // W-SB-too-large was a DRAFT row: without drafts=1 the store's word function gave "", and the refused drawing must
  // still say why. cards.ts's wordOf falls back to SB-R's default words (live.ts's notice does the same, by `||`).
  // Plan 025, round 6, unit SB-H (named edit; was `${...} [draft]` with drafts=1): the row is approved as drafted, so
  // the words show unmarked either way.
  for (const [search, text] of [["", JOURNAL_WORDS["W-SB-too-large"]], ["?drafts=1", JOURNAL_WORDS["W-SB-too-large"]]] as const) {
    it(`a drawing too large to keep is refused visibly with the store's words (search "${search}")`, () => {
      const sessions: { on: { save(s: readonly Shape[]): void } }[] = [];
      const ctx: CardContext = {
        sources: fakeSources(),
        word: storyWord(search),
        update: () => {},
        insertAfter: () => {},
        remove: () => {},
        annotate: (_h, _s, on) => (sessions.push({ on }), { destroy: () => {} }),
        drawShapes: (host) => host.appendChild(document.createElementNS("http://www.w3.org/2000/svg", "svg")),
      };
      const card = renderCard({ id: "a1", kind: "artifact", item: "item-1", views: ["graph:area"], flipped: false, annotations: [[]] }, ctx);
      document.body.append(card);
      card.querySelector<HTMLButtonElement>('[data-action="draw"]')!.click();
      sessions[0]!.on.save([{ id: "s", tool: "pen", points: Array.from({ length: 4000 }, (_, i) => [(i % 997) / 997, ((i * 7) % 991) / 991] as const), color: "#c00" }]);
      expect(card.querySelector('[data-testid="sbc-too-large"]')!.textContent).toBe(text);
    });
  }
});
