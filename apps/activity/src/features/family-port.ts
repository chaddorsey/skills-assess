// The page's family as a dispatcher port (plan 008, unit A2; amendment 9).
//
// Small on purpose: main.ts imports it statically, while the family itself
// (./family.ts, its characters and assets) is still loaded on demand. The
// page knows which siblings it asked for from the URL at once (`parseFamily`),
// so the realisers can refuse a sibling the page did not load without waiting
// for the family; the family itself arrives later, through `ready`.
import { SIBLINGS, type SiblingId } from "@hazbot/contracts";
import type { FamilyOps, FamilyPort } from "../actions/dispatcher";

/** The siblings a `family=` value asks for, in slot order; unknown ids are dropped. */
export function parseFamily(value: string): SiblingId[] {
  if (value === "1" || value === "true") return [...SIBLINGS];
  return value
    .split(",")
    .map((s) => s.trim())
    .filter((s): s is SiblingId => (SIBLINGS as readonly string[]).includes(s));
}

const message = (e: unknown): string => (e instanceof Error ? e.message : String(e));

/** A port over a family that `loading` will put on the page. */
export function createFamilyPort(ids: readonly SiblingId[], loading: Promise<FamilyOps>): FamilyPort {
  let current: FamilyOps | null = null;
  let failure: string | null = null;
  const ready = loading.then(
    (family) => {
      current = family;
      return family;
    },
    (e: unknown) => {
      failure = message(e) || "unknown error";
      console.warn("The family could not be put on the page:", e);
      throw e;
    },
  );
  // A failure is reported through `failure()`; nobody need be waiting.
  ready.catch(() => {});
  return {
    ids: [...ids],
    current: () => current,
    failure: () => failure,
    ready,
  };
}
