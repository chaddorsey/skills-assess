// @vitest-environment jsdom
// Plan 019, unit F6b: "Next page" on flood is a full page navigation. The control writes the one `rung` entry for the
// next page at the last seq + 1, puts the next page in the address, marks the arrival (sessionStorage) and reloads;
// the record persists (localStorage, as across any reload); the load reached by the change writes no second `rung`
// entry; every feature then mounts on the new page. Refused while a run is open (nothing written, no reload). With a
// record in memory only, the change stays in place (F6's behaviour, page-change-flood.test.ts). Wildfire's change is
// in place, unchanged (page-change.test.ts, unedited).
import type { EvidenceEntry } from "@hazbot/contracts";
import { beforeEach, describe, expect, it } from "vitest";
import { createRecord, type EvidenceRecord } from "../evidence/record";
import { createBrowserStore, evidencePrefix, type EvidenceStore } from "../evidence/store";
import { floodAdapter } from "../sims/flooding-model/adapter";
import { wildfireAdapter } from "../sims/wildfire-model/adapter";
import { simUrl } from "../sim-frame";
import { PAGE_ARRIVAL_PREFIX, arrivalTaken, markArrival, takeArrival } from "./page-arrival";
import { mountPageChange, type PageChange } from "./page-change";

const FLOOD = "flooding-model";
let clock = 1_000;
let frame: HTMLIFrameElement;
let thinking: HTMLElement;
let root: HTMLElement;
let debug: Record<string, unknown>;
let reloads = 0;

const rungs = (r: EvidenceRecord): string[] => r.entries().flatMap((e) => (e.kind === "rung" ? [e.enteredRung] : []));
const button = (): HTMLButtonElement | null => document.querySelector<HTMLButtonElement>('[data-testid="page-change-next"]');
const storeFor = (sim: string): EvidenceStore => createBrowserStore(window.localStorage, evidencePrefix(sim), sim);

// One page load, as main.ts makes it: the record over the persisted store (its `session` entry), then mountActions'
// `rung` entry unless the load was reached by a page change, then the control.
function load(sim: typeof floodAdapter | typeof wildfireAdapter, page: string, search: string): { record: EvidenceRecord; control: PageChange | null } {
  const record = createRecord({ store: storeFor(sim.key), now: () => (clock += 1000), sessionId: `s-${clock}`, ...(sim.runLifecycle ? { runLifecycle: sim.runLifecycle } : {}) });
  if (takeArrival(sim.key, page, record.entries()) === null) record.setRung(page);
  document.querySelectorAll('[data-testid="page-change"]').forEach((n) => n.remove());
  debug = {};
  const ctx = { sim, surface: { thinking, root }, frame, debug };
  const control = mountPageChange(ctx as never, record, null, search, undefined, () => void reloads++);
  return { record, control };
}

beforeEach(() => {
  document.body.replaceChildren();
  window.localStorage.clear();
  window.sessionStorage.clear();
  window.history.replaceState(null, "", "/?sim=flooding-model&page=a1p7&nextpage=1&statements=1");
  thinking = document.createElement("div");
  root = document.createElement("div");
  frame = document.createElement("iframe");
  document.body.append(thinking, root, frame);
  clock = 1_000;
  reloads = 0;
});

describe("the arrival mark (features/page-arrival.ts)", () => {
  const entries = (...e: Partial<EvidenceEntry>[]): EvidenceEntry[] => e as EvidenceEntry[];
  it("is taken once, and only when the record's latest rung entry is the change's, for this page", () => {
    const rec = entries({ kind: "rung", seq: 7, enteredRung: "a2p1" } as never, { kind: "session", seq: 8 } as never);
    expect(markArrival(FLOOD, { page: "a2p1", seq: 7, changes: 1 })).toBe(true);
    expect(takeArrival(FLOOD, "a2p1", rec)).toEqual({ page: "a2p1", seq: 7, changes: 1 });
    expect(arrivalTaken()).toEqual({ page: "a2p1", seq: 7, changes: 1 });
    expect(window.sessionStorage.getItem(PAGE_ARRIVAL_PREFIX + FLOOD)).toBeNull();
    // A later reload of the same page: no mark, so it writes its own rung entry.
    expect(takeArrival(FLOOD, "a2p1", rec)).toBeNull();
    expect(arrivalTaken()).toBeNull();
  });

  it("is removed but not honoured for another page, another seq, a later rung entry, or another simulation", () => {
    const rec = entries({ kind: "rung", seq: 7, enteredRung: "a2p1" } as never);
    markArrival(FLOOD, { page: "a2p1", seq: 7, changes: 1 });
    expect(takeArrival(FLOOD, "a1p7", rec)).toBeNull();
    expect(window.sessionStorage.getItem(PAGE_ARRIVAL_PREFIX + FLOOD)).toBeNull();
    markArrival(FLOOD, { page: "a2p1", seq: 6, changes: 1 });
    expect(takeArrival(FLOOD, "a2p1", rec)).toBeNull();
    markArrival(FLOOD, { page: "a2p1", seq: 7, changes: 1 });
    expect(takeArrival(FLOOD, "a2p1", entries(...rec, { kind: "rung", seq: 9, enteredRung: "a2p1" } as never))).toBeNull();
    markArrival(FLOOD, { page: "a2p1", seq: 7, changes: 1 });
    expect(takeArrival("wildfire-model", "a2p1", rec)).toBeNull();
    expect(window.sessionStorage.getItem(PAGE_ARRIVAL_PREFIX + FLOOD)).not.toBeNull();
    window.sessionStorage.setItem(PAGE_ARRIVAL_PREFIX + FLOOD, "{not json");
    expect(takeArrival(FLOOD, "a2p1", rec)).toBeNull();
    expect(takeArrival(FLOOD, "a2p1", rec, null)).toBeNull();
    expect(markArrival(FLOOD, { page: "a2p1", seq: 7, changes: 1 }, null)).toBe(false);
  });
});

describe("Next page on flood, a persisted record: a full page navigation", () => {
  it("a1p7 -> a2p1: one rung entry at the last seq + 1, the address, a reload, the frame untouched; the new load writes no second rung entry", () => {
    const first = load(floodAdapter, "a1p7", "?nextpage=1");
    expect(first.record.persisted).toBe(true);
    const c = first.control!;
    expect(c.status()).toMatchObject({ page: "a1p7", next: "a2p1", enabled: true, changes: 0 });
    const srcBefore = frame.getAttribute("src");
    const lastSeq = first.record.entries().at(-1)!.seq;
    expect(c.press()).toBe(true);
    const added = first.record.entries().filter((e) => e.seq > lastSeq);
    expect(added).toHaveLength(1);
    expect(added[0]).toMatchObject({ kind: "rung", enteredRung: "a2p1", seq: lastSeq + 1 });
    expect(reloads).toBe(1);
    expect(frame.getAttribute("src")).toBe(srcBefore);
    const address = new URL(window.location.href).searchParams;
    expect(address.get("page")).toBe("a2p1");
    // Every other switch is kept.
    expect(address.get("sim")).toBe(FLOOD);
    expect(address.get("nextpage")).toBe("1");
    expect(address.get("statements")).toBe("1");
    expect(c.status()).toMatchObject({ page: "a2p1", loading: true, enabled: false, changes: 1 });
    expect(JSON.parse(window.sessionStorage.getItem(PAGE_ARRIVAL_PREFIX + FLOOD)!)).toEqual({ page: "a2p1", seq: lastSeq + 1, changes: 1 });

    // The reload: the record persists; the load reached by the change writes its session entry and no rung entry.
    const second = load(floodAdapter, "a2p1", "?nextpage=1");
    const all = second.record.entries();
    expect(rungs(second.record)).toEqual(["a1p7", "a2p1"]);
    expect(all.find((e) => e.seq > lastSeq)).toMatchObject({ kind: "rung", enteredRung: "a2p1", seq: lastSeq + 1 });
    expect(all.filter((e) => e.seq > lastSeq + 1).map((e) => e.kind)).toEqual(["session"]);
    expect(all.filter((e) => e.seq > lastSeq + 1).every((e) => e.rung === "a2p1")).toBe(true);
    for (let i = 1; i < all.length; i++) expect(all[i]!.seq).toBe(all[i - 1]!.seq + 1);
    expect(second.control!.status()).toMatchObject({ page: "a2p1", next: "a2p6", shown: true, enabled: true, loading: false, changes: 1 });
    expect(window.sessionStorage.getItem(PAGE_ARRIVAL_PREFIX + FLOOD)).toBeNull();

    // A later reload of a2p1 writes its rung entry as every reload does.
    const third = load(floodAdapter, "a2p1", "?nextpage=1");
    expect(rungs(third.record)).toEqual(["a1p7", "a2p1", "a2p1"]);
    expect(third.control!.status().changes).toBe(0);
  });

  it("refused while a run is open: nothing written, no reload, no mark", async () => {
    const { record, control } = load(floodAdapter, "a1p7", "?nextpage=1");
    record.appendStreamEvent({ name: "SimulationStarted", data: {}, at: clock });
    await new Promise<void>((r) => queueMicrotask(r));
    expect(control!.blocked()).toBe("run-open");
    expect(button()!.disabled).toBe(true);
    const n = record.entries().length;
    expect(control!.press()).toBe(false);
    expect(control!.change()).toBe(false);
    expect(record.entries()).toHaveLength(n);
    expect(reloads).toBe(0);
    expect(window.sessionStorage.getItem(PAGE_ARRIVAL_PREFIX + FLOOD)).toBeNull();
    expect(new URL(window.location.href).searchParams.get("page")).toBe("a1p7");
  });
});

describe("wildfire's change stays in place (engine=causal)", () => {
  it("a persisted record, a2p3 -> a2p4: the frame is reloaded in place, the page is not", () => {
    window.history.replaceState(null, "", "/?page=a2p3&engine=causal");
    const { record, control } = load(wildfireAdapter, "a2p3", "?engine=causal");
    expect(record.persisted).toBe(true);
    expect(control!.press()).toBe(true);
    expect(reloads).toBe(0);
    const a2p4 = wildfireAdapter.pages.list.find((p) => p.id === "a2p4")!;
    expect(frame.getAttribute("src")).toBe(simUrl(wildfireAdapter.pages.query(a2p4), "wildfire-model"));
    expect(window.sessionStorage.length).toBe(0);
    expect(rungs(record)).toEqual(["a2p3", "a2p4"]);
  });
});
