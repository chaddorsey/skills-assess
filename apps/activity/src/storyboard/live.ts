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
import { activePage, insertAfter, insertBlock, newId } from "./store";
import type { ArtifactBlock, OpenAnnotator, ViewId } from "./types";
import { labStoryViews } from "./views";
import { storyWord } from "./words";

export interface LiveStoryboardOptions {
  readonly search: string;
  readonly curriculum: string;
  readonly record: { entries(): readonly EvidenceEntry[]; subscribe(listener: (entry: EvidenceEntry) => void): () => void };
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
  mount = mountStoryboard({
    search: o.search,
    curriculum: o.curriculum,
    sources,
    renderCard,
    renderDrawerItem,
    annotate,
    drawShapes,
    word,
    ...(o.debug ? { debug: o.debug } : {}),
  });
  return mount;
}
