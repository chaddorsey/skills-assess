import type { Rung } from "@hazbot/contracts";
import data from "./rungs.json";
// Cast: TypeScript infers the JSON's params as a union of per-rung key sets, which does not
// match the Rung index signature. rungs.test.ts checks the data against the sequence file.
export const RUNGS: readonly Rung[] = data as unknown as readonly Rung[];
// The simulation's query string for a rung: its parameters in order, `key=value`,
// or just `key` when the value is the empty string. No leading "?". hazbotRules is never present (plan K5).
export function rungQuery(rung: Rung): string {
  return Object.entries(rung.params)
    .map(([key, value]) => (value === "" ? key : `${key}=${value}`))
    .join("&");
}
export function rungById(id: string): Rung | undefined {
  return RUNGS.find((rung) => rung.id === id);
}
