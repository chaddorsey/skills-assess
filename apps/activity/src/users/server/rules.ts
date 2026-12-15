// Plan 032, unit CF (docs/plans/2026-12-15-032-feat-cloudflare-pages-deploy-and-shared-store-plan.md, CF1, CF2;
// docs/completion/032-CF.md): the shared backing's RULES, factored out of users/server/api.ts (plan 029 DU2) so that
// both servers apply the same ones:
//   - users/server/api.ts   the dev server's (Node, files under ~/hazbot-data/demo-users/);
//   - users/server/edge.ts  the online host's (a Cloudflare Pages Function, D1 + R2).
// No imports from Node or from Cloudflare: names, caps and shape checks only. Moved here unchanged (same values, same
// regular expressions); api.ts re-exports what it exported before.

// The simulation keys (sims/index.ts SIM_KEYS; users/server/api.test.ts checks the two agree). Not imported from the
// registry: it pulls in every adapter, which a server module must not load.
export const DEMO_USER_SIMS: readonly string[] = ["wildfire-model", "flooding-model", "connected-bio-spaces", "evolution-readiness", "lab"];
// contracts CONTENT_PIECES (api.test.ts checks the two agree).
export const DEMO_USER_PIECES: readonly string[] = ["picture", "state", "replay"];
// users/local.ts MAX_BACKUPS (api.test.ts checks the two agree).
export const SERVER_MAX_BACKUPS = 3;

// Request body caps, in bytes.
export const CAPS = {
  entry: 512 * 1024, // one record entry (a storyboard entry is at most 131072 characters)
  content: 16 * 1024 * 1024, // one content piece (a picture, an end state, a replay piece)
  mark: 2 * 1024 * 1024, // one mark (the storyboard's working copy)
  small: 4 * 1024, // place, copy
} as const;

// An item id (evidence/saved.ts itemIdOf: `run:<session>:<seq>`, `moment:<session>:<seq>:<seq>`) and a mark key
// (`storyboard:<curriculum>`): letters, digits, `:`, `.`, `_`, `-`; starting with a letter or digit; no `..`.
// `#` is allowed: a saved run's extra pieces are kept under `<item>#peak` (features/run-cards.ts peakKey) and
// `<item>#moment:<step>` / `<item>#moments` (storyboard/moments.ts). Without it the store refused them ("not an item
// name") and the page told the tester "A change was refused" on saving a run (seen on the deployed site, 2026-12-15).
const ITEM_SHAPE = /^[A-Za-z0-9][A-Za-z0-9:._#-]{0,199}$/;
const MARK_SHAPE = /^[A-Za-z0-9][A-Za-z0-9:._-]{0,119}$/;
const PAGE_SHAPE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,59}$/;
export const isItemName = (s: string): boolean => ITEM_SHAPE.test(s) && !s.includes("..");
export const isMarkKey = (s: string): boolean => MARK_SHAPE.test(s) && !s.includes("..");
export const isSimKey = (s: string): boolean => DEMO_USER_SIMS.includes(s);
export const isPiece = (s: string): boolean => DEMO_USER_PIECES.includes(s);

export interface UserPlace {
  readonly sim: string;
  readonly page: string | null;
  readonly at: number;
}

export const isPlace = (p: unknown): p is UserPlace => {
  if (typeof p !== "object" || p === null || Array.isArray(p)) return false;
  const o = p as Record<string, unknown>;
  return (
    typeof o.sim === "string" &&
    isSimKey(o.sim) &&
    (o.page === null || (typeof o.page === "string" && PAGE_SHAPE.test(o.page))) &&
    typeof o.at === "number" &&
    Number.isFinite(o.at)
  );
};

// The page of a record's latest `rung` entry (users/local.ts pageOfRecord, on parsed lines).
export const pageOfLines = (lines: readonly string[]): string | null => {
  for (let i = lines.length - 1; i >= 0; i--) {
    try {
      const e = JSON.parse(lines[i]!) as { kind?: unknown; enteredRung?: unknown };
      if (e.kind === "rung" && typeof e.enteredRung === "string") return e.enteredRung;
    } catch {
      // A corrupt line is skipped, as the browser store skips one.
    }
  }
  return null;
};

export const linesOf = (text: string): string[] => text.split("\n").filter((l) => l.trim() !== "");

// The record's own validation of one more entry, given the stored record's text (users/server/checks.ts). Null: fine.
export interface EntryChecks {
  entryProblem(priorText: string, line: string): string | null;
}

// The shape every appended entry must have before the record's own validation runs: a JSON object with `kind` (a
// non-empty string), `seq` (a positive integer), `at` (a finite number). Null: fine; else the 400's message.
export function entryShapeProblem(body: unknown): string | null {
  if (typeof body !== "object" || body === null || Array.isArray(body)) return "an entry is a JSON object";
  const e = body as Record<string, unknown>;
  if (typeof e.kind !== "string" || e.kind === "") return "the entry has no kind";
  if (typeof e.seq !== "number" || !Number.isInteger(e.seq) || e.seq < 1) return "the entry's seq is not a positive integer";
  if (typeof e.at !== "number" || !Number.isFinite(e.at)) return "the entry's at is not a number";
  return null;
}

// A `.` or `..` path segment, raw or percent-encoded (refused before the path is used).
export const isDotSegment = (seg: string): boolean => /^(\.|%2e){1,2}$/i.test(seg);
