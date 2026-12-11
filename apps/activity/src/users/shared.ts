// Plan 029, unit DU2 (docs/plans/2026-12-10-029-feat-demo-users-and-shared-records-plan.md, DU-D5, D7, D8, D9; DU-Q3's
// best guess; docs/completion/029-DU2.md): the SHARED backing of the user seam (users/seam.ts). Users are kept by the
// server (users/server/api.ts on the dev server; plan DU3's online host later), so another person's browser can open
// the same user by its id.
//
// How it works:
//  - **A working copy in this browser.** The stores the page uses are the unchanged local ones (evidence/store.ts,
//    evidence/content.ts, ...) over a namespaced view, as on the local backing, but under `hazbot.shared.<id>/` (so a
//    local user and a shared user of the same id never mix). The page reads and writes it synchronously, as DU1 made
//    it. `open` fetches the whole user from the server and brings the working copy up to it first.
//  - **Sending.** Every append, content piece, content removal and mark is put on a queue (`hazbot.shared.<id>.sync`,
//    kept in localStorage, so it survives a reload) and sent in order, one at a time, in the background. An append is
//    sent from the working copy (the entry's own key), so the queue holds only what to send, never a second copy.
//    `acked` records, per simulation, the last seq the server accepted.
//  - **Conflict (DU-D8).** The server accepts an append only when its seq is its last + 1. A 409 means the server's
//    record changed elsewhere: sending stops (state "conflict"), the page goes on from the working copy, and the
//    control offers to reload the user. On that reload (`open`), the entries this browser wrote that never reached the
//    server are kept in this browser (`hazbot.shared.<id>.kept`) and listed, and the working copy takes the server's
//    record. Nothing is merged, nothing is silently dropped.
//  - **No server.** A failed send (no answer, 5xx) leaves the change queued, the state "offline", and retries
//    (1, 2, 4, 8, then every 10 s). A reload while changes are queued resends them (`open` checks that the server's
//    record still is what this browser last saw).
//  - **Content** is fetched lazily: a piece the working copy does not hold is fetched from the server when asked for.
import type { EvidenceEntry } from "@hazbot/contracts";
import { openContentStore, type ContentLine, type ContentStore } from "../evidence/content";
import { evidencePrefix, openStore, type EvidenceStore } from "../evidence/store";
import { API_BASE } from "./api-shape";
import { isUserId, type UserId } from "./id";
import { dropNamespace, namespacedIdb, namespacedStorage, noteUser, readDirectory } from "./local";
import { openViewUser } from "./overlay";
import type { KeptEntries, KnownUser, OpenUser, SharedSync, SyncState, UserPlace, UserStore } from "./seam";

export const SHARED_NS_ROOT = "hazbot.shared.";
export const sharedNamespace = (id: UserId): string => `${SHARED_NS_ROOT}${id}/`;
export const syncKey = (id: UserId): string => `${SHARED_NS_ROOT}${id}.sync`;
export const keptKey = (id: UserId): string => `${SHARED_NS_ROOT}${id}.kept`;
// The browser keeps at most this many lots of unsent entries per user (the oldest is dropped).
export const MAX_KEPT = 10;
// The known users whose places are read from the server.
const KNOWN_PLACES = 12;
const RETRY_MS = [1000, 2000, 4000, 8000, 10000];

// What is waiting to be sent, in order.
export type SyncOp =
  | { readonly k: "append"; readonly sim: string; readonly seq: number }
  | { readonly k: "put"; readonly sim: string; readonly item: string; readonly piece: string }
  | { readonly k: "remove"; readonly sim: string; readonly item: string }
  | { readonly k: "clear"; readonly sim: string }
  | { readonly k: "mark"; readonly key: string };

interface SyncRecord {
  acked: Record<string, number>;
  queue: SyncOp[];
}

// The whole user, as `GET /api/users/<id>` answers.
interface UserBody {
  readonly id: string;
  readonly place: UserPlace | null;
  readonly records: Record<string, EvidenceEntry[]>;
  readonly marks: Record<string, string>;
  readonly content: readonly { sim: string; item: string; piece: string }[];
}

type Answer = { readonly status: number; readonly body: unknown; readonly text: string } | { readonly status: 0; readonly body: null; readonly text: "" };

export interface SharedUserStoreOptions {
  readonly local: Storage;
  readonly session: Storage | null;
  readonly idb: IDBFactory | undefined;
  readonly sims: readonly string[];
  // The server's origin + API_BASE; default API_BASE (this origin).
  readonly base?: string;
  readonly fetch?: typeof fetch;
  readonly now?: () => number;
  // The working copy's content store for one simulation (tests give a memory one).
  readonly contentOf?: (ns: string, sim: string) => ContentStore;
  // Retry waits (tests make them short).
  readonly retryMs?: readonly number[];
}

const isRecordObj = (x: unknown): x is Record<string, unknown> => typeof x === "object" && x !== null && !Array.isArray(x);
const pad = (seq: number): string => String(seq).padStart(10, "0");

function readSync(local: Storage, id: UserId): SyncRecord {
  try {
    const v = JSON.parse(local.getItem(syncKey(id)) ?? "null") as unknown;
    if (isRecordObj(v) && isRecordObj(v.acked) && Array.isArray(v.queue)) {
      const acked: Record<string, number> = {};
      for (const [k, n] of Object.entries(v.acked)) if (typeof n === "number" && Number.isInteger(n) && n >= 0) acked[k] = n;
      return { acked, queue: (v.queue as unknown[]).filter((op): op is SyncOp => isRecordObj(op) && typeof op.k === "string") };
    }
  } catch {
    // A corrupt record of what was sent: start from nothing sent (open then compares with the server).
  }
  return { acked: {}, queue: [] };
}

export function readKept(local: Storage, id: UserId): KeptEntries[] {
  try {
    const v = JSON.parse(local.getItem(keptKey(id)) ?? "[]") as unknown;
    return Array.isArray(v) ? (v as unknown[]).filter((k): k is KeptEntries => isRecordObj(k) && typeof k.sim === "string" && Array.isArray(k.entries)) : [];
  } catch {
    return [];
  }
}

export function createSharedUserStore(o: SharedUserStoreOptions): UserStore {
  const base = o.base ?? API_BASE;
  const doFetch = o.fetch ?? ((input: RequestInfo | URL, init?: RequestInit) => globalThis.fetch(input, init));
  const now = o.now ?? (() => Date.now());
  const retryMs = o.retryMs ?? RETRY_MS;
  const contentOf = o.contentOf ?? ((ns: string, sim: string) => openContentStore(sim, o.idb ? namespacedIdb(o.idb, ns) : undefined));
  const userUrl = (id: UserId, ...rest: string[]): string => [base, encodeURIComponent(id), ...rest.map(encodeURIComponent)].join("/");

  const call = async (method: string, url: string, body?: unknown, extra: RequestInit = {}): Promise<Answer> => {
    try {
      const r = await doFetch(url, {
        method,
        cache: "no-store",
        headers: body === undefined ? {} : { "Content-Type": "application/json" },
        body: body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body),
        ...extra,
      });
      const text = await r.text();
      let parsed: unknown = null;
      try {
        parsed = text === "" ? null : (JSON.parse(text) as unknown);
      } catch {
        parsed = null;
      }
      return { status: r.status, body: parsed, text };
    } catch {
      return { status: 0, body: null, text: "" };
    }
  };

  // The open users' senders (one per id), so reset and copy can wait for them.
  const senders = new Map<UserId, { sync: SharedSync; hold: () => void }>();

  const serverPlace = async (id: UserId): Promise<UserPlace | null | undefined> => {
    const r = await call("GET", userUrl(id, "place"));
    if (r.status !== 200 || !isRecordObj(r.body)) return undefined;
    const p = r.body.place;
    return isRecordObj(p) && typeof p.sim === "string" && (p.page === null || typeof p.page === "string") && typeof p.at === "number" ? (p as unknown as UserPlace) : null;
  };

  // Plan 029 DU2b (DU-D12): VIEW mode. Only GETs: the user, then content pieces on demand. Nothing touches the working
  // copy (`hazbot.shared.<id>/`), the sync record or the server; the page's writes go to the overlay's memory
  // (users/overlay.ts). Null when the server does not know the user (then it opens as DU2 made it: "unknown").
  const openView = async (id: UserId): Promise<OpenUser | null> => {
    const first = await call("GET", userUrl(id));
    if (first.status === 404) return null;
    const ok = first.status === 200 && isRecordObj(first.body);
    const body = (ok ? first.body : {}) as Partial<UserBody>;
    const records: Record<string, EvidenceEntry[]> = {};
    if (isRecordObj(body.records)) for (const [sim, entries] of Object.entries(body.records)) if (Array.isArray(entries)) records[sim] = entries;
    const marks: Record<string, string> = {};
    if (isRecordObj(body.marks)) for (const [k, v] of Object.entries(body.marks)) if (typeof v === "string") marks[k] = v;
    return openViewUser(id, {
      loaded: ok,
      records,
      marks,
      content: Array.isArray(body.content) ? body.content : [],
      fetchPiece: async (sim, item, piece) => {
        const r = await call("GET", userUrl(id, "content", sim, item, piece));
        return r.status === 200 ? r.body : null;
      },
    });
  };

  const open = async (id: UserId, opts: { readonly create?: boolean; readonly view?: boolean } = {}): Promise<OpenUser> => {
    if (!isUserId(id)) throw new Error(`not a user id: ${JSON.stringify(id)}`);
    if (opts.view) {
      const viewed = await openView(id);
      if (viewed) return viewed;
      // Unknown to the server: nothing to view; DU2's "unknown" (nothing sent unless started as a new user).
      opts = { ...opts, create: false };
    }
    const ns = sharedNamespace(id);
    const view = namespacedStorage(o.local, ns);
    const sync = readSync(o.local, id);
    const saveSync = (): void => {
      try {
        o.local.setItem(syncKey(id), JSON.stringify(sync));
      } catch {
        // A full storage: the queue lives on in memory for this page.
      }
    };
    let kept = readKept(o.local, id);
    const keep = (sim: string, entries: readonly EvidenceEntry[]): void => {
      kept = [...kept, { at: now(), sim, entries: [...entries] }].slice(-MAX_KEPT);
      try {
        o.local.setItem(keptKey(id), JSON.stringify(kept));
      } catch {
        // Kept in memory for this page.
      }
    };
    const contents = new Map<string, ContentStore>();
    const localContent = (sim: string): ContentStore => {
      let c = contents.get(sim);
      if (!c) contents.set(sim, (c = contentOf(ns, sim)));
      return c;
    };
    const serverIndex: { sim: string; item: string; piece: string }[] = [];

    let state: SyncState = "saved";
    let detail: string | null = null;
    let held = false;
    const listeners = new Set<(s: SyncState) => void>();
    const setState = (s: SyncState, d: string | null = null): void => {
      detail = d;
      if (s === state) return;
      state = s;
      for (const fn of [...listeners]) {
        try {
          fn(s);
        } catch {
          // A listener's failure is not the sender's.
        }
      }
    };

    // ---- Bring the working copy up to the server ------------------------------------------------------------------
    const writeRecord = (sim: string, entries: readonly EvidenceEntry[]): void => {
      const prefix = evidencePrefix(sim);
      const old: string[] = [];
      for (let i = 0; i < view.length; i++) {
        const k = view.key(i);
        if (k !== null && k.startsWith(prefix)) old.push(k);
      }
      for (const k of old) view.removeItem(k);
      for (const e of entries) view.setItem(prefix + pad(e.seq), JSON.stringify(e));
    };
    const reconcile = (body: UserBody): void => {
      const sims = new Set<string>(Object.keys(body.records));
      for (const sim of o.sims) if (openStore(() => view, sim).load().length > 0) sims.add(sim);
      for (const sim of Object.keys(sync.acked)) sims.add(sim);
      for (const sim of sims) {
        const server = Array.isArray(body.records[sim]) ? body.records[sim]! : [];
        const mine = openStore(() => view, sim).load();
        const acked = sync.acked[sim] ?? 0;
        const sent = mine.filter((e) => e.seq <= acked);
        const unsent = mine.filter((e) => e.seq > acked);
        const serverLast = server.length ? server[server.length - 1]!.seq : 0;
        const sameBase = JSON.stringify(server.filter((e) => e.seq <= acked)) === JSON.stringify(sent);
        if (sameBase && serverLast === acked) continue; // the server is as this browser last saw it; resend the rest
        if (sameBase && unsent.length === 0) {
          // Someone else added to it; nothing of ours is waiting: take theirs.
          writeRecord(sim, server);
          sync.acked[sim] = serverLast;
          continue;
        }
        // It changed elsewhere (added to while we held unsent entries, or reset): keep ours here, listed; take theirs.
        if (unsent.length > 0) keep(sim, unsent);
        sync.queue = sync.queue.filter((op) => !(op.k === "append" && op.sim === sim));
        writeRecord(sim, server);
        sync.acked[sim] = serverLast;
      }
      // Marks: the server's, unless one of ours is waiting to be sent.
      const waiting = new Set(sync.queue.filter((op): op is Extract<SyncOp, { k: "mark" }> => op.k === "mark").map((op) => op.key));
      for (const [k, v] of Object.entries(body.marks ?? {})) if (!waiting.has(k) && !k.startsWith("hazbot.evidence.")) view.setItem(k, v);
      serverIndex.push(...(Array.isArray(body.content) ? body.content : []));
    };
    // Every unsent entry has its append queued (a queue lost to a full storage is rebuilt from the working copy).
    const requeue = (): void => {
      for (const sim of o.sims) {
        const acked = sync.acked[sim] ?? 0;
        const queued = new Set(sync.queue.filter((op) => op.k === "append" && op.sim === sim).map((op) => (op as { seq: number }).seq));
        for (const e of openStore(() => view, sim).load()) if (e.seq > acked && !queued.has(e.seq)) sync.queue.push({ k: "append", sim, seq: e.seq });
      }
    };

    const first = await call("GET", userUrl(id));
    if (first.status === 200 && isRecordObj(first.body)) {
      reconcile(first.body as unknown as UserBody);
    } else if (first.status === 404) {
      if (opts.create !== false) {
        const made = await call("PUT", userUrl(id));
        if (made.status !== 200 && made.status !== 201) setState("offline");
      } else {
        held = true;
        setState("unknown");
      }
    } else {
      setState("offline");
    }
    requeue();
    saveSync();

    // ---- The sender ----------------------------------------------------------------------------------------------
    let running = false;
    let wake: (() => void) | null = null;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let tries = 0;
    const idleWaiters = new Set<() => void>();
    const settle = (): void => {
      if (sync.queue.length === 0 || held) for (const fn of [...idleWaiters]) fn();
    };

    const sendOp = async (op: SyncOp): Promise<"ok" | "retry" | "conflict" | "unknown" | "refused"> => {
      let r: Answer;
      if (op.k === "append") {
        const raw = view.getItem(evidencePrefix(op.sim) + pad(op.seq));
        if (raw === null) return "ok";
        r = await call("POST", userUrl(id, "records", op.sim, "entries"), raw);
        if (r.status === 200 && isRecordObj(r.body) && typeof r.body.last === "number") sync.acked[op.sim] = Math.max(sync.acked[op.sim] ?? 0, op.seq);
      } else if (op.k === "put") {
        const line = await localContent(op.sim).get(op.item, op.piece as ContentLine["piece"]);
        if (line === null) return "ok";
        r = await call("PUT", userUrl(id, "content", op.sim, op.item, op.piece), JSON.stringify(line.value));
      } else if (op.k === "remove") {
        r = await call("DELETE", userUrl(id, "content", op.sim, op.item));
      } else if (op.k === "clear") {
        r = await call("DELETE", userUrl(id, "content", op.sim));
      } else {
        const v = view.getItem(op.key);
        r = v === null ? await call("DELETE", userUrl(id, "marks", op.key)) : await call("PUT", userUrl(id, "marks", op.key), { value: v });
      }
      if (r.status >= 200 && r.status < 300) return "ok";
      if (r.status === 409) return "conflict";
      if (r.status === 404 && isRecordObj(r.body) && r.body.error === "unknown-user") return "unknown";
      if (r.status === 400 || r.status === 413) {
        detail = isRecordObj(r.body) && typeof r.body.message === "string" ? r.body.message : `HTTP ${r.status}`;
        return "refused";
      }
      return "retry";
    };

    const pump = async (): Promise<void> => {
      if (running) return;
      running = true;
      try {
        while (sync.queue.length > 0 && !held) {
          if (state !== "offline") setState("saving");
          const op = sync.queue[0]!;
          const r = await sendOp(op);
          if (held) break;
          if (r === "ok") {
            sync.queue.shift();
            saveSync();
            tries = 0;
            if (state === "offline") setState("saving");
            continue;
          }
          if (r === "retry") {
            setState("offline");
            const ms = retryMs[Math.min(tries, retryMs.length - 1)]!;
            tries++;
            await new Promise<void>((resolve) => {
              wake = resolve;
              timer = setTimeout(resolve, ms);
            });
            wake = null;
            timer = null;
            continue;
          }
          held = true;
          setState(r, r === "refused" ? detail : null);
        }
        if (!held && sync.queue.length === 0) setState("saved");
      } finally {
        running = false;
        settle();
      }
    };
    const kick = (): void => {
      if (held) return;
      if (running) {
        // A waiting retry is woken by a new change (the server may be back).
        if (wake && state === "offline") {
          if (timer !== null) clearTimeout(timer);
          (wake as () => void)();
        }
        return;
      }
      void pump();
    };
    const enqueue = (op: SyncOp): void => {
      if (op.k === "mark") {
        // A later value of the same mark replaces a waiting one (never the one being sent).
        const from = running ? 1 : 0;
        sync.queue = [...sync.queue.slice(0, from), ...sync.queue.slice(from).filter((q) => !(q.k === "mark" && q.key === op.key))];
      }
      sync.queue.push(op);
      saveSync();
      kick();
    };
    if (typeof window !== "undefined" && typeof window.addEventListener === "function") window.addEventListener("online", kick);

    // ---- The stores the page uses --------------------------------------------------------------------------------
    const record = (sim: string): EvidenceStore => {
      const store = openStore(() => view, sim);
      const out: EvidenceStore = {
        get persisted() {
          return store.persisted;
        },
        load: () => store.load(),
        append: (entry) => {
          store.append(entry);
          if (store.persisted) enqueue({ k: "append", sim, seq: entry.seq });
        },
      };
      return store.sim === undefined ? out : Object.defineProperty(out, "sim", { value: store.sim, enumerable: true });
    };

    const fetchPiece = async (sim: string, item: string, piece: ContentLine["piece"]): Promise<ContentLine | null> => {
      if (state === "unknown") return null;
      const r = await call("GET", userUrl(id, "content", sim, item, piece));
      if (r.status !== 200) return null;
      const line: ContentLine = { content: item, piece, value: r.body };
      await localContent(sim)
        .put(item, piece, r.body)
        .catch(() => undefined);
      return line;
    };
    const content = (sim: string): ContentStore => {
      const mine = localContent(sim);
      return {
        put: async (item, piece, value) => {
          await mine.put(item, piece, value);
          enqueue({ k: "put", sim, item, piece });
        },
        get: async (item, piece) => (await mine.get(item, piece)) ?? fetchPiece(sim, item, piece),
        list: async () => {
          const have = new Set((await mine.list()).map((l) => `${l.content}\u0000${l.piece}`));
          for (const c of serverIndex) if (c.sim === sim && !have.has(`${c.item}\u0000${c.piece}`)) await fetchPiece(sim, c.item, c.piece as ContentLine["piece"]);
          return mine.list();
        },
        remove: async (item) => {
          await mine.remove(item);
          enqueue({ k: "remove", sim, item });
        },
        clear: async () => {
          const n = await mine.clear();
          enqueue({ k: "clear", sim });
          return n;
        },
      };
    };

    // The marks (the storyboard copy): the working copy, with every change of a mark sent.
    const isMark = (k: string): boolean => !k.startsWith("hazbot.evidence.");
    const marks = {
      get length() {
        return view.length;
      },
      key: (i: number) => view.key(i),
      getItem: (k: string) => view.getItem(k),
      setItem: (k: string, v: string) => {
        view.setItem(k, v);
        if (isMark(k)) enqueue({ k: "mark", key: k });
      },
      removeItem: (k: string) => {
        view.removeItem(k);
        if (isMark(k)) enqueue({ k: "mark", key: k });
      },
      clear: () => view.clear(),
    } as Storage;
    const tab = o.session ? namespacedStorage(o.session, ns) : null;

    const sync$: SharedSync = {
      state: () => state,
      pending: () => sync.queue.length,
      detail: () => detail,
      subscribe(fn) {
        listeners.add(fn);
        return () => listeners.delete(fn);
      },
      kept: () => kept,
      flush: (ms) =>
        new Promise<boolean>((resolve) => {
          if (sync.queue.length === 0) return resolve(true);
          if (held) return resolve(false);
          const done = (): void => {
            idleWaiters.delete(done);
            clearTimeout(t);
            resolve(sync.queue.length === 0);
          };
          const t = setTimeout(done, ms);
          idleWaiters.add(done);
          kick();
        }),
      startAsNew: async () => {
        if (state !== "unknown") return true;
        const r = await call("PUT", userUrl(id));
        if (r.status !== 200 && r.status !== 201) return false;
        held = false;
        setState(sync.queue.length ? "saving" : "saved");
        kick();
        return true;
      },
    };
    senders.set(id, { sync: sync$, hold: () => void (held = true) });
    if (!held) kick();

    return {
      id,
      record,
      content,
      marks: () => marks,
      tabMarks: () => tab,
      recordStorage: () => view,
      sync: sync$,
    };
  };

  const store: UserStore = {
    backing: "shared",
    open,
    async reset(id) {
      if (!isUserId(id)) throw new Error(`not a user id: ${JSON.stringify(id)}`);
      const s = senders.get(id);
      if (s) await s.sync.flush(5000);
      const r = await call("POST", userUrl(id, "reset"));
      if (r.status !== 200 || !isRecordObj(r.body) || typeof r.body.backup !== "number") throw new Error(`the shared place did not start this user over (HTTP ${r.status})`);
      s?.hold();
      // The working copy follows: emptied (the server keeps the old state as its backup).
      const ns = sharedNamespace(id);
      dropNamespace(o.local, ns);
      if (o.session) dropNamespace(o.session, ns);
      for (const sim of o.sims) await contentOf(ns, sim).clear().catch(() => 0);
      o.local.removeItem(syncKey(id));
      return { backup: r.body.backup };
    },
    async place(id) {
      const p = await serverPlace(id);
      return p === undefined ? (readDirectory(o.local).users.find((u) => u.id === id)?.place ?? null) : p;
    },
    async remember(id, place) {
      noteUser(o.local, id, { place });
      // keepalive: sent even as the page is leaving (pagehide).
      void call("PUT", userUrl(id, "place"), place, { keepalive: true });
    },
    async known() {
      const users = readDirectory(o.local).users;
      const places = await Promise.all(users.slice(0, KNOWN_PLACES).map((u) => serverPlace(u.id)));
      return users.map((u, i): KnownUser => {
        const p = places[i];
        if (p && (u.place === null || p.at >= u.place.at)) return { id: u.id, place: p };
        return u;
      });
    },
    async copy(from, to) {
      if (!isUserId(from) || !isUserId(to) || from === to) throw new Error(`not a new user id: ${JSON.stringify(to)}`);
      const s = senders.get(from);
      // Waits for this browser's changes to reach the server. After a conflict they never will: the copy is then of the
      // user as the server holds it (this browser's unsent entries are kept for the reload of `from`, as always).
      if (s && !(await s.sync.flush(5000)) && s.sync.state() !== "conflict") throw new Error("not-saved");
      const r = await call("POST", userUrl(from, "copy"), { to });
      if (r.status !== 201) throw new Error(r.status === 409 ? "exists" : `the shared place did not copy this user (HTTP ${r.status})`);
    },
    async exists(id) {
      const r = await call("GET", userUrl(id, "place"));
      return r.status === 200 ? true : r.status === 404 ? false : null;
    },
    async create(id) {
      const r = await call("PUT", userUrl(id));
      return r.status === 200 || r.status === 201;
    },
  };
  return store;
}
