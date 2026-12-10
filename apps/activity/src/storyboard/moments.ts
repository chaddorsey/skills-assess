// Plan 025, unit SB-F (docs/plans/2026-12-10-025-feat-storyboard-plan.md, Amendment 1, SB-D16;
// docs/completion/025-SBF.md): the pictures a replay takes at a moment ("Create a card from this moment").
//
// A moment picture is a `picture` piece in the content store (never the evidence record) under its own key beside the
// picture at the peak (features/run-cards.ts `peakKey`, `<item>#peak`): `<item>#moment:<step>`, the step in the run's
// own time steps (flood: hours from the start). Which moments an item has is kept in one index piece,
// `<item>#moments`, a `state` piece whose value is `{ moments: number[] }` (ascending, each once): the content store
// cannot list one item's keys without reading every piece of the simulation (`list()` reads the replays too).
// The saved entry's `pieces` and the contracts' piece list are unchanged.
import type { ContentStore } from "../evidence/content";
import type { StoryWords, ViewId } from "./types";

export const MOMENT_WORDS: StoryWords = {
  // The owner's own words (Amendment 1).
  "W-SB-create-from-moment": "Create a card from this moment",
  "W-SB-moment-failed": "The picture could not be taken. Try again.",
  // The item's own picture of a simulation with no run-card face (storyboard/views.ts: wildfire's map; the Lab's model).
  "W-SB-view-map": "Map",
  "W-SB-view-model": "Model",
};

export const momentKey = (item: string, step: number): string => `${item}#moment:${step}`;
export const momentsIndexKey = (item: string): string => `${item}#moments`;
// The view id of a moment picture, and its step back (null when the id is not one).
export const momentViewId = (step: number): ViewId => `picture:moment:${step}`;
export function momentOfView(view: ViewId): number | null {
  const m = /^picture:moment:(\d+)$/.exec(view);
  return m ? Number(m[1]) : null;
}

// The index's value read safely: whole steps >= 0, ascending, each once; anything else is no moments.
export function momentsOf(value: unknown): number[] {
  const list = (value as { moments?: unknown } | null)?.moments;
  if (!Array.isArray(list)) return [];
  return [...new Set(list.filter((n): n is number => typeof n === "number" && Number.isInteger(n) && n >= 0))].sort((a, b) => a - b);
}
export const withMoment = (moments: readonly number[], step: number): number[] => momentsOf({ moments: [...moments, step] });

// Stores the picture and adds the step to the item's index (a picture taken again at the same step replaces it).
export async function storeMoment(content: Pick<ContentStore, "get" | "put">, item: string, step: number, picture: string): Promise<void> {
  await content.put(momentKey(item, step), "picture", picture);
  const index = await content.get(momentsIndexKey(item), "state").catch(() => null);
  await content.put(momentsIndexKey(item), "state", { moments: withMoment(momentsOf(index?.value ?? null), step) });
}

// The item's moment pictures, ascending by step; a step whose picture is missing is left out.
export async function readMoments(content: Pick<ContentStore, "get">, item: string): Promise<{ step: number; src: string }[]> {
  const index = await content.get(momentsIndexKey(item), "state").catch(() => null);
  const steps = momentsOf(index?.value ?? null);
  const got = await Promise.all(steps.map((step) => content.get(momentKey(item, step), "picture").catch(() => null)));
  const out: { step: number; src: string }[] = [];
  steps.forEach((step, i) => {
    const v = got[i]?.value;
    if (typeof v === "string") out.push({ step, src: v });
  });
  return out;
}
