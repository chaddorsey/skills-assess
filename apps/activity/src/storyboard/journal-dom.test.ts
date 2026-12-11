// @vitest-environment jsdom
// Plan 025, round 5, SB-record (unit SB-R; docs/completion/025-SBR.md), in the DOM:
// - the shell given the journaled store: the UI's own changes (the plus icon, a page title typed) reach the record,
//   the title once it settles; a second mount over a cleared localStorage shows the record's storyboard;
// - an artifact card's drawing too large for one entry: not saved, the tools reopen with it, and a message says why.
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { EvidenceDraft, EvidenceEntry } from "@hazbot/contracts";
import { createRecord } from "../evidence/record";
import { createMemoryStore } from "../evidence/store";
import { renderCard } from "./cards";
import { fakeSources } from "./fake-sources";
import { createJournaledStore, foldStoryboard, JOURNAL_WORDS, storyboardEntries } from "./journal";
import { emptySources, placeholderAnnotate, placeholderDrawShapes, placeholderRenderCard, placeholderRenderDrawerItem } from "./placeholders";
import { mountStoryboard } from "./shell";
import { storyboardKey, type StorageLike } from "./store";
import type { ArtifactBlock, CardContext, Shape } from "./types";

const CUR = "geo";
const memory = (): StorageLike & { data: Record<string, string> } => {
  const data: Record<string, string> = {};
  return { data, getItem: (k) => data[k] ?? null, setItem: (k, v) => void (data[k] = v) };
};
const q = <T extends Element = HTMLElement>(id: string): T => document.querySelector<T>(`[data-testid="${id}"]`)!;

beforeEach(() => {
  document.head.innerHTML = "";
  document.body.innerHTML = "";
});

describe("the shell over the journaled store", () => {
  it("the UI's changes are written; the title once it settles; a cleared localStorage is rebuilt from the record", () => {
    vi.useFakeTimers();
    try {
      const record = createRecord({ store: createMemoryStore([], "flooding-model"), sessionId: "sbr" });
      const storage = memory();
      const mount = (s: StorageLike) =>
        mountStoryboard({
          search: "?storyboard=1",
          curriculum: CUR,
          sources: emptySources,
          renderCard: placeholderRenderCard,
          renderDrawerItem: placeholderRenderDrawerItem,
          annotate: placeholderAnnotate,
          drawShapes: placeholderDrawShapes,
          word: () => "",
          store: createJournaledStore({ curriculum: CUR, record, storage: s }),
        });
      const sb = mount(storage);
      expect(storyboardEntries(record.entries(), CUR)).toEqual([]);
      q<HTMLButtonElement>("storyboard-add-page").click();
      const title = q<HTMLInputElement>("storyboard-tab-title");
      for (const v of ["W", "Wh", "Why"]) {
        title.value = v;
        title.dispatchEvent(new Event("input"));
      }
      expect(storyboardEntries(record.entries(), CUR).map((e) => e.op)).toEqual(["create", "page-add", "page-select"]);
      vi.advanceTimersByTime(2000);
      const ops = storyboardEntries(record.entries(), CUR);
      expect(ops.map((e) => e.op)).toEqual(["create", "page-add", "page-select", "page-rename"]);
      expect(ops.at(-1)).toMatchObject({ op: "page-rename", title: "Why" });
      const doc = sb.store.get();
      expect(foldStoryboard(record.entries(), CUR)).toEqual(doc);
      sb.destroy();

      // Another device (an empty localStorage): the record's storyboard is shown.
      document.body.innerHTML = "";
      const fresh = memory();
      const again = mount(fresh);
      expect(again.store.get()).toEqual(doc);
      expect(JSON.parse(fresh.data[storyboardKey(CUR)]!)).toEqual(doc);
      expect(again.status()).toMatchObject({ pages: 2, activeTitle: "Why" });
      again.destroy();
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("a drawing too large for one entry", () => {
  it("is not saved: the tools reopen with it as drawn, and the message shows; a smaller one saves", () => {
    const sessions: { shapes: readonly Shape[]; on: { save(s: readonly Shape[]): void; cancel(): void } }[] = [];
    const update = vi.fn();
    const ctx: CardContext = {
      sources: fakeSources(),
      word: (id) => id,
      update,
      insertAfter: vi.fn(),
      remove: vi.fn(),
      annotate: (_host, shapes, on) => {
        sessions.push({ shapes, on });
        return { destroy: vi.fn() };
      },
      drawShapes: (host) => {
        const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        host.append(svg);
        return svg as SVGSVGElement;
      },
    };
    const block: ArtifactBlock = { id: "a1", kind: "artifact", item: "item-1", views: ["graph:area"], flipped: false, annotations: [[]] };
    const card = renderCard(block, ctx);
    document.body.append(card);
    card.querySelector<HTMLButtonElement>('[data-action="draw"]')!.click();
    const huge: Shape[] = [{ id: "s", tool: "pen", points: Array.from({ length: 4000 }, (_, i) => [(i % 997) / 997, ((i * 7) % 991) / 991] as const), color: "#c00" }];
    sessions[0]!.on.save(huge);
    expect(update).not.toHaveBeenCalled();
    expect(sessions).toHaveLength(2);
    expect(sessions[1]!.shapes).toBe(huge);
    expect(card.querySelector('[data-testid="sbc-too-large"]')!.textContent).toBe(JOURNAL_WORDS["W-SB-too-large"]);
    expect(card.dataset.annotating).toBe("true");
    const small: Shape[] = [{ id: "s", tool: "pen", points: [[0.1, 0.1], [0.4, 0.5]], color: "#c00" }];
    sessions[1]!.on.save(small);
    expect(update).toHaveBeenCalledTimes(1);
    expect(card.querySelector('[data-testid="sbc-too-large"]')).toBeNull();
  });
});

// The record's own append is what the journaled store calls (a type check on the narrow interface it needs).
const _append: (d: EvidenceDraft) => EvidenceEntry = createRecord({ store: createMemoryStore() }).append;
void _append;
