// @vitest-environment jsdom
// Plan 025 round 5, SB-replay-other (unit SB-G): `changeTo(page)`, the storyboard's link to a run's page, is the same
// change as "Next page" to another page: one `rung` entry, the address, the arrival mark and the reload; refused as
// "Next page" is, and for the page open now or a page that is not the simulation's. The harness below is copied from
// page-change-navigate.test.ts (plan 019, unit F6b), whose header follows.
//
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

describe("changeTo: the same change to any other page", () => {
  it("a2p6 -> a2p1 (back): one rung entry at the last seq + 1, the address, the arrival mark, a reload; the new load writes no second rung entry", () => {
    const first = load(floodAdapter, "a2p6", "?nextpage=1");
    const c = first.control!;
    const lastSeq = first.record.entries().at(-1)!.seq;
    expect(c.changeTo("a2p1")).toBe(true);
    const added = first.record.entries().filter((e) => e.seq > lastSeq);
    expect(added).toHaveLength(1);
    expect(added[0]).toMatchObject({ kind: "rung", enteredRung: "a2p1", seq: lastSeq + 1 });
    expect(reloads).toBe(1);
    expect(new URL(window.location.href).searchParams.get("page")).toBe("a2p1");
    expect(JSON.parse(window.sessionStorage.getItem(PAGE_ARRIVAL_PREFIX + FLOOD)!)).toEqual({ page: "a2p1", seq: lastSeq + 1, changes: 1 });
    const second = load(floodAdapter, "a2p1", "?nextpage=1");
    expect(rungs(second.record)).toEqual(["a2p6", "a2p1"]);
  });
  it("refused for the page open now, a page that is not the simulation's, and while a run is open: nothing written", async () => {
    const { record, control } = load(floodAdapter, "a2p6", "?nextpage=1");
    const n = record.entries().length;
    expect(control!.changeTo("a2p6")).toBe(false);
    expect(control!.changeTo("no-such-page")).toBe(false);
    record.appendStreamEvent({ name: "SimulationStarted", data: {}, at: clock });
    await new Promise<void>((r) => queueMicrotask(r));
    const m = record.entries().length;
    expect(m).toBe(n + 1);
    expect(control!.changeTo("a2p1")).toBe(false);
    expect(record.entries()).toHaveLength(m);
    expect(reloads).toBe(0);
    expect(window.sessionStorage.getItem(PAGE_ARRIVAL_PREFIX + FLOOD)).toBeNull();
  });
  it("change() still goes to the next page only", () => {
    const { control } = load(floodAdapter, "a1p7", "?nextpage=1");
    expect(control!.change()).toBe(true);
    expect(new URL(window.location.href).searchParams.get("page")).toBe("a2p1");
  });
});

// Plan 025 round 6, SB-link-quiet (unit SB-H; the owner's best guess "disable the link while a page change is not
// allowed"): `canChangeTo(page)` is `changeTo`'s own check, without the change; `onUpdate` tells a listener each time
// the control looks again (a record entry, the new page loaded, a change made).
describe("canChangeTo and onUpdate: the storyboard link's quiet", () => {
  const settle = (): Promise<void> => new Promise<void>((r) => queueMicrotask(r));
  it("false while a run is open, true again when it ends; the listener is told at each entry; nothing written", async () => {
    const { record, control } = load(floodAdapter, "a2p6", "?nextpage=1");
    let told = 0;
    const off = control!.onUpdate(() => void told++);
    expect(control!.canChangeTo("a2p1")).toBe(true);
    expect(control!.canChangeTo("a2p6")).toBe(false);
    expect(control!.canChangeTo("no-such-page")).toBe(false);
    const n = record.entries().length;
    record.appendStreamEvent({ name: "SimulationStarted", data: {}, at: clock });
    await settle();
    expect(told).toBe(1);
    expect(control!.canChangeTo("a2p1")).toBe(false);
    expect(control!.changeTo("a2p1")).toBe(false);
    record.appendStreamEvent({ name: "SimulationEnded", data: { reason: "ByItself" }, at: clock });
    await settle();
    expect(told).toBe(2);
    expect(control!.canChangeTo("a2p1")).toBe(true);
    expect(record.entries()).toHaveLength(n + 2);
    expect(reloads).toBe(0);
    off();
    record.appendStreamEvent({ name: "SimulationStarted", data: {}, at: clock });
    await settle();
    expect(told).toBe(2);
  });
  it("false while the statement card waits for an answer; true once answered; false while the change loads", () => {
    let shown: { answered: boolean; mode: string } | null = { answered: false, mode: "ask" };
    const card = { shown: () => shown, close: () => undefined };
    const record = createRecord({ store: storeFor(FLOOD), now: () => (clock += 1000), sessionId: `s-${clock}` });
    record.setRung("a2p6");
    const ctx = { sim: floodAdapter, surface: { thinking, root }, frame, debug: {} };
    const control = mountPageChange(ctx as never, record, card as never, "?nextpage=1", undefined, () => void reloads++)!;
    expect(control.canChangeTo("a2p1")).toBe(false);
    shown = { answered: true, mode: "ask" };
    expect(control.canChangeTo("a2p1")).toBe(true);
    expect(control.changeTo("a2p1")).toBe(true);
    expect(control.canChangeTo("a2p6")).toBe(false);
  });
});
