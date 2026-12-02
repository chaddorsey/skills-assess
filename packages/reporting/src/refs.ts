// Who and where (plan 010 "Design"; ruling K5).

// The simulation key a record's session entry names (`upstream.lock.json`
// keys: "wildfire-model", "flooding-model", ...). A string, not a closed list:
// the layer reads any simulation an extractor exists for.
export type SimKey = string;

// The default simulation: a session entry with no `sim` names it
// (packages/contracts/src/evidence.ts, SessionEntry.sim).
export const DEFAULT_SIM: SimKey = "wildfire-model";

// One activity: a page of a simulation. `page` is the page id the record
// stamps on its entries (`rung`): wildfire's rung ids, flood's page ids.
export interface ActivityRef {
  readonly sim: SimKey;
  readonly page: string;
}

export function activityKey(a: ActivityRef): string {
  return `${a.sim}/${a.page}`;
}

export function sameActivity(a: ActivityRef, b: ActivityRef): boolean {
  return a.sim === b.sim && a.page === b.page;
}

// An anonymised learner id. The layer never sees a name: the id comes from a
// session map supplied from outside the repository (K5).
export interface LearnerRef {
  readonly id: string;
}

// Session id -> anonymised learner id, supplied from outside (K5). Plain data,
// so it can be read from a JSON file.
export type SessionMap = Readonly<Record<string, string>>;

// The learner a session belongs to. Throws when the map does not name the
// session: a record with no learner cannot be reported.
export function learnerOf(map: SessionMap, sessionId: string): LearnerRef {
  const id = Object.prototype.hasOwnProperty.call(map, sessionId) ? map[sessionId] : undefined;
  if (typeof id !== "string" || id === "") throw new Error(`session map has no learner for session "${sessionId}"`);
  return { id };
}
