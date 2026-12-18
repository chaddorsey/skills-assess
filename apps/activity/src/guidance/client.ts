// Plan 033, unit G5 (docs/completion/033-G5.md): the page's side of the guidance endpoints (the server's side is
// guidance/server/edge.ts, which this module never imports). Plain fetches to the page's own origin; nothing here
// knows a secret's name, an upstream address or a key.
//
// THE REVIEWER CODE is typed once by a reviewer and kept in sessionStorage (this tab, until it is closed); it is sent
// only as a request header to this origin, never put in a URL, a journal row or the native record.
//
// Every call fails closed: an unreachable server, an unexpected answer or a missing code all mean "no delivery, keep
// observing", and the activity is untouched.
import type { JournalRow } from "@hazbot/contracts";

export const REVIEW_CODE_STORAGE_KEY = "hazbot.guidance.reviewCode";
const HEADER = "X-Guidance-Review-Code";
const BASE = "/api/guidance";

export type FetchLike = (input: string, init?: { method?: string; headers?: Record<string, string>; body?: string }) => Promise<{ status: number; json(): Promise<unknown> }>;
export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface ServerConfig {
  readonly delivery: boolean;
  readonly reviewCode: "required" | "unset";
  readonly live: { readonly learn: boolean };
  readonly budget: { readonly limitMicroUsd: number; readonly spentMicroUsd: number; readonly remainingMicroUsd: number } | null;
  // Unit C1: which stand-in answers the chooser route and whether it can; null when the server says nothing of it.
  readonly chooser: { readonly standin: string; readonly available: boolean; readonly chooser: string } | null;
}
export type Arm = "wait" | "glance";

const isRecord = (x: unknown): x is Record<string, unknown> => x !== null && typeof x === "object" && !Array.isArray(x);

export function readReviewCode(storage: StorageLike | null): string | null {
  try {
    const v = storage?.getItem(REVIEW_CODE_STORAGE_KEY) ?? null;
    return v !== null && v.length >= 8 && v.length <= 200 ? v : null;
  } catch {
    return null;
  }
}
export function writeReviewCode(storage: StorageLike | null, code: string | null): boolean {
  try {
    if (!storage) return false;
    if (code === null || code.trim() === "") storage.removeItem(REVIEW_CODE_STORAGE_KEY);
    else storage.setItem(REVIEW_CODE_STORAGE_KEY, code.trim());
    return true;
  } catch {
    return false;
  }
}

export function createGuidanceClient(fetchFn: FetchLike, code: string | null) {
  const headers = (json: boolean): Record<string, string> => ({ ...(json ? { "Content-Type": "application/json" } : {}), ...(code !== null ? { [HEADER]: code } : {}) });
  // The HTTP status of the last `restore`, or null when the request itself failed (so a reviewer can be told whether
  // the code was refused or something else went wrong; found in the first hosted review).
  let lastRestoreStatus: number | null = null;
  return {
    hasCode: code !== null,
    restoreStatus: (): number | null => lastRestoreStatus,
    // What the server allows, or null when it cannot be asked or its answer is not the expected shape.
    async config(): Promise<ServerConfig | null> {
      try {
        const res = await fetchFn(`${BASE}/config`);
        if (res.status !== 200) return null;
        const b = await res.json();
        if (!isRecord(b) || b.api !== "hazbot-guidance" || typeof b.delivery !== "boolean") return null;
        const live = isRecord(b.live) && b.live.learn === true;
        const budget = isRecord(b.budget) && typeof b.budget.remainingMicroUsd === "number" ? (b.budget as ServerConfig["budget"]) : null;
        const chooser = isRecord(b.chooser) && typeof b.chooser.standin === "string" && typeof b.chooser.chooser === "string" ? { standin: b.chooser.standin, available: b.chooser.available === true, chooser: b.chooser.chooser } : null;
        return { delivery: b.delivery, reviewCode: b.reviewCode === "required" ? "required" : "unset", live: { learn: live }, budget, chooser };
      } catch {
        return null;
      }
    },
    // The learner's arm, assigned once by the server; null without a code, on a refusal or any failure.
    async assignment(learner: string): Promise<Arm | null> {
      if (code === null) return null;
      try {
        const res = await fetchFn(`${BASE}/assignment`, { method: "POST", headers: headers(true), body: JSON.stringify({ learner }) });
        if (res.status !== 200) return null;
        const b = await res.json();
        return isRecord(b) && (b.arm === "wait" || b.arm === "glance") ? b.arm : null;
      } catch {
        return null;
      }
    },
    // This journal's rows as the server holds them (a reloaded page restores from them); null on any failure.
    async restore(generation: string, visit: string): Promise<JournalRow[] | null> {
      if (code === null) return null;
      lastRestoreStatus = null;
      try {
        const res = await fetchFn(`${BASE}/journal?generation=${encodeURIComponent(generation)}&visit=${encodeURIComponent(visit)}`, { headers: headers(false) });
        lastRestoreStatus = res.status;
        if (res.status !== 200) return null;
        const b = await res.json();
        return isRecord(b) && Array.isArray(b.rows) ? (b.rows as JournalRow[]) : null;
      } catch {
        return null;
      }
    },
    // Unit L1: one governed turn of ForeverLearning Learn, made by the SERVER: the page gives the question's catalog
    // ID and the answer as typed, and gets the tutor's reply as text. Null on any refusal or failure (the server
    // says why in its own answer; nothing is shown and nothing is retried).
    async turn(learner: string, question: string, answer: string): Promise<{ readonly text: string; readonly safety: string | null; readonly requestId: string | null } | null> {
      if (code === null) return null;
      try {
        const res = await fetchFn(`${BASE}/turns`, { method: "POST", headers: headers(true), body: JSON.stringify({ learner, question, answer }) });
        if (res.status !== 200) return null;
        const b = await res.json();
        return isRecord(b) && typeof b.text === "string" && b.text.trim() !== "" ? { text: b.text, safety: typeof b.safety === "string" ? b.safety : null, requestId: typeof b.requestId === "string" ? b.requestId : null } : null;
      } catch {
        return null;
      }
    },
    // Unit C1: one decision of the chooser, made by the SERVER from `{ state, menu }` (guidance/chooser.ts). The page
    // sends no prompt, model, URL or header. Never throws: any refusal or failure is the answer `failed`.
    async choose(learner: string, request: { readonly state: unknown; readonly menu: unknown }): Promise<{ readonly outcome: "choice"; readonly choice: string; readonly reason: string; readonly chooser: string; readonly requestId: string | null } | { readonly outcome: "invalid" | "failed"; readonly chooser: string | null; readonly requestId: string | null }> {
      const failed = { outcome: "failed" as const, chooser: null, requestId: null };
      if (code === null) return failed;
      try {
        const res = await fetchFn(`${BASE}/choose`, { method: "POST", headers: headers(true), body: JSON.stringify({ learner, state: request.state, menu: request.menu }) });
        if (res.status !== 200) return failed;
        const b = await res.json();
        if (!isRecord(b) || typeof b.chooser !== "string") return failed;
        const requestId = typeof b.requestId === "string" ? b.requestId : null;
        if (b.outcome === "choice" && typeof b.choice === "string" && typeof b.reason === "string") return { outcome: "choice", choice: b.choice, reason: b.reason, chooser: b.chooser, requestId };
        return { outcome: "invalid", chooser: b.chooser, requestId };
      } catch {
        return failed;
      }
    },
    async append(rows: readonly JournalRow[]): Promise<{ ok: true; length: number } | { ok: false; status: number }> {
      if (code === null) return { ok: false, status: 401 };
      try {
        const res = await fetchFn(`${BASE}/journal`, { method: "POST", headers: headers(true), body: JSON.stringify({ rows }) });
        if (res.status !== 200) return { ok: false, status: res.status };
        const b = await res.json();
        return isRecord(b) && typeof b.length === "number" ? { ok: true, length: b.length } : { ok: false, status: 0 };
      } catch {
        return { ok: false, status: 0 };
      }
    },
  };
}
export type GuidanceClient = ReturnType<typeof createGuidanceClient>;

// Keeps the server's copy of the journal up to date. One request at a time, at most 200 rows each; rows written while
// a request is out go with the next. `healthy()` is false from the first failure on (and stays false): new delivery is
// then suppressed (delivery.ts), and ordinary work continues.
export function createJournalUploader(client: Pick<GuidanceClient, "append">, rows: () => readonly JournalRow[], acked0 = 0) {
  let acked = acked0;
  let busy = false;
  let failed: number | null = null;
  const pump = async (): Promise<void> => {
    if (busy || failed !== null) return;
    busy = true;
    try {
      for (;;) {
        const all = rows();
        if (acked >= all.length) break;
        const r = await client.append(all.slice(acked, acked + 200));
        if (!r.ok) {
          failed = r.status;
          break;
        }
        acked = Math.max(acked, r.length);
      }
    } finally {
      busy = false;
    }
  };
  return {
    push: (): void => void pump(),
    healthy: (): boolean => failed === null,
    acked: (): number => acked,
    failure: (): number | null => failed,
    settled: async (): Promise<void> => {
      await pump();
    },
  };
}
