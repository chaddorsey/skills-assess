// Plan 025, unit SB-E (docs/plans/2026-12-10-025-feat-storyboard-plan.md): the storyboard wired with the real pieces:
// SB-B's cards and tiles, SB-C's annotator, SB-D's sources (with SB-F's moment from the replay and the views
// providers) and SB-A's shell, with one word function (storyboard/words.ts). main.ts loads this on demand only with
// `storyboard=1`; without the switch nothing here is imported.
import type { EvidenceEntry } from "@hazbot/contracts";
import type { ShelfStory } from "../features/saved-runs";
import { drawShapes, openAnnotator } from "./annotate";
import { renderCard, renderDrawerItem } from "./cards";
import { mountStoryboard, type StoryboardMount } from "./shell";
import { createStorySources, type StorySourcesOptions, type StoryViewsProvider } from "./sources";
import { createJournaledStore, foldStoryboard, JOURNAL_WORDS, storyboardEntries, type JournalRecord } from "./journal";
import { activePage, insertAfter, insertBlock, newId } from "./store";
import type { ArtifactBlock, OpenAnnotator, ViewId } from "./types";
import { labStoryViews } from "./views";
import { storyWord } from "./words";

export interface LiveStoryboardOptions {
  readonly search: string;
  readonly curriculum: string;
  // Plan 025, round 5, SB-record (unit SB-R): `append` too, for the storyboard's own entries (storyboard/journal.ts).
  readonly record: JournalRecord & { subscribe(listener: (entry: EvidenceEntry) => void): () => void };
  readonly sim: StorySourcesOptions["sim"];
  readonly page: string;
  readonly shelf: ShelfStory | null;
  // The simulation's views of its own runs (default: the run-card face's, flood's).
  readonly views?: StoryViewsProvider;
  // Companion frames' views (flood: the Lab's).
  readonly frameViews?: Readonly<Record<string, StoryViewsProvider>>;
  readonly debug?: { [feature: string]: unknown };
  // Plan 025 round 5, SB-replay-other (unit SB-G): the activity's own page change to another page (main.ts:
  // features/page-change.ts `changeTo`); absent, no card offers the link to a run's page.
  readonly goToPage?: (page: string) => boolean;
  // Plan 025 round 6, SB-link-quiet (unit SB-H): whether the page change would be allowed now (features/page-change.ts
  // `canChangeTo`, the check `changeTo` makes: no run open, the statement card not waiting, not loading, no replay
  // open), and the moments that may have changed it (`onUpdate`, when the Next page control itself is updated).
  // Absent: the link is never quiet.
  readonly pageNav?: { canChangeTo(page: string): boolean; onUpdate(listener: () => void): () => void };
}

// The artifact card a replay's "Create a card from this moment" adds: the moment's picture, and the run's first graph
// beside it when it has one.
export function momentCard(item: string, moment: number, view: ViewId, graph: ViewId | null): ArtifactBlock {
  return graph
    ? { id: newId("art"), kind: "artifact", item, views: [view, graph], flipped: false, annotations: [[], []], drawings: {}, moment }
    : { id: newId("art"), kind: "artifact", item, views: [view], flipped: false, annotations: [[]], drawings: {}, moment };
}

export function mountLiveStoryboard(o: LiveStoryboardOptions): StoryboardMount {
  const word = storyWord(o.search);
  let mount: StoryboardMount | null = null;
  const sources = createStorySources({
    record: o.record,
    sim: o.sim,
    page: o.page,
    search: o.search,
    shelf: o.shelf,
    word,
    ...(o.views ? { views: o.views } : {}),
    frameViews: o.frameViews ?? { lab: labStoryViews },
    ...(o.goToPage ? { goToPage: o.goToPage } : {}),
    ...(o.pageNav ? { pageNav: o.pageNav } : {}),
    onBeforeReplay: () => mount?.close(),
    onCreateFromMoment: ({ item, moment, view }) => {
      if (!mount) return;
      const graph = sources.run(item)?.views.find((v) => v.id.startsWith("graph:"))?.id ?? null;
      const card = momentCard(item, moment, view, graph);
      const doc = mount.store.get();
      const page = activePage(doc);
      // After that item's run card on the active page (the last one, if several), else at the page's end.
      const runCard = [...page.blocks].reverse().find((b) => b.kind === "run" && b.item === item);
      mount.store.set(runCard ? insertAfter(doc, runCard.id, [card]) : insertBlock(doc, page.id, page.blocks.length, card));
      mount.open();
    },
  });
  const annotate: OpenAnnotator = (host, shapes, on) => openAnnotator(host, shapes, on, word);
  // Plan 025, round 5, SB-record (unit SB-R; docs/completion/025-SBR.md): the one writer. Every change goes through
  // this store, which writes the record's `storyboard` entries and the localStorage working copy; at mount the record
  // wins over localStorage. A change too large for one entry is refused with a visible notice (W-SB-too-large).
  let notice: HTMLElement | null = null;
  let noticeTimer: ReturnType<typeof setTimeout> | null = null;
  const store = createJournaledStore({
    curriculum: o.curriculum,
    record: o.record,
    onRefused: () => {
      if (!mount) return;
      const d = mount.root.ownerDocument;
      if (!notice) {
        notice = d.createElement("div");
        notice.className = "sb-notice";
        notice.setAttribute("role", "status");
        notice.dataset.testid = "storyboard-notice";
        notice.style.cssText =
          "position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:2147483001;max-width:min(560px,80vw);padding:10px 16px;border-radius:10px;background:#fff5e6;border:1px solid #e0b872;color:#4a3410;font:400 15px/1.35 system-ui,sans-serif;box-shadow:0 4px 14px rgba(52,44,34,.18);";
        mount.root.append(notice);
      }
      // Unit SB-G: W-SB-too-large is a DRAFT row; without drafts=1 the word function gives "" and the refusal must
      // still be seen, so SB-R's default words are the fallback for this one message.
      notice.textContent = word("W-SB-too-large") || JOURNAL_WORDS["W-SB-too-large"];
      notice.hidden = false;
      if (noticeTimer) clearTimeout(noticeTimer);
      noticeTimer = setTimeout(() => {
        if (notice) notice.hidden = true;
      }, 6000);
    },
  });
  mount = mountStoryboard({
    search: o.search,
    curriculum: o.curriculum,
    sources,
    renderCard,
    renderDrawerItem,
    annotate,
    drawShapes,
    word,
    store,
    ...(o.debug ? { debug: o.debug } : {}),
  });
  // Held settling changes (text, titles, a card's moment) are written when focus leaves an element of the storyboard
  // (a text block's blur, the panel closing), when the page is hidden or left, or after STORYBOARD_SETTLE_MS.
  const flush = (): void => store.flush();
  const onVisibility = (): void => {
    if (document.visibilityState === "hidden") flush();
  };
  mount.root.addEventListener("focusout", flush);
  document.addEventListener("visibilitychange", onVisibility);
  window.addEventListener("pagehide", flush);
  if (o.debug) {
    o.debug.storyboardRecord = {
      status: () => store.status(),
      entries: () => storyboardEntries(o.record.entries(), o.curriculum),
      fold: () => foldStoryboard(o.record.entries(), o.curriculum),
      flush,
    };
  }
  const base = mount;
  return {
    ...base,
    destroy() {
      flush();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", flush);
      if (noticeTimer) clearTimeout(noticeTimer);
      base.destroy();
    },
  };
}
