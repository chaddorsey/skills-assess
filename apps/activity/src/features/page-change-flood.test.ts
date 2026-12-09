// @vitest-environment jsdom
// Plan 019, unit F6 (OD10, proceeding on the best guess): "Next page" on flood. Concord's order a1p7, a2p1, a2p6,
// a3p4, a4p5, a4p7, a5p2, a5p4, a5p5 (the flood curriculum's `pageOrder`), between runs only (by flood's own run
// lifecycle, the facts member's `runOpen`), behind `nextpage=1`, with the existing words. The control is the one
// wildfire has (features/page-change.ts); wildfire's own tests (page-change.test.ts) are unedited.
import { FLOOD_LIVE_PAGE_IDS, FLOOD_PAGE_IDS, FLOOD_RETIRED_PAGES } from "@hazbot/contracts";
import { beforeEach, describe, expect, it } from "vitest";
import { createRecord, type EvidenceRecord } from "../evidence/record";
import { createMemoryStore } from "../evidence/store";
import { curriculumOf } from "../curricula/index";
import { FLOOD_PAGE_ORDER } from "../curricula/geo-flood-678/index";
import { floodAdapter } from "../sims/flooding-model/adapter";
import { simUrl } from "../sim-frame";
import { NEXT_PAGE_PARAM, PAGE_CHANGE_WORDS as W, mountPageChange, nextPage, nextPageOn, runOpen, type PageChange } from "./page-change";

let clock = 1_000;
let record: EvidenceRecord;
let frame: HTMLIFrameElement;
let thinking: HTMLElement;
let root: HTMLElement;
let debug: Record<string, unknown>;

const q = <T extends HTMLElement>(id: string): T | null => document.querySelector<T>(`[data-testid="${id}"]`);
const button = (): HTMLButtonElement | null => q<HTMLButtonElement>("page-change-next");
const ev = (name: string, data: unknown = {}) => record.appendStreamEvent({ name, data, at: clock });

function mount(page: string, search: string): PageChange | null {
  record = createRecord({ store: createMemoryStore(), now: () => (clock += 1000), sessionId: "s-flood" });
  record.setRung(page);
  const ctx = { sim: floodAdapter, surface: { thinking, root }, frame, debug };
  return mountPageChange(ctx as never, record, null, search);
}

beforeEach(() => {
  document.body.replaceChildren();
  thinking = document.createElement("div");
  root = document.createElement("div");
  frame = document.createElement("iframe");
  document.body.append(thinking, root, frame);
  debug = {};
  clock = 1_000;
});

describe("flood's page order (OD10)", () => {
  // Plan 020, unit PA3 (named edit; was the nine pages, equal to FLOOD_PAGE_IDS): a4p7 and a5p4 are retired into a4p5
  // and a5p5 (FLOOD_RETIRED_PAGES), so the order is Concord's without them (FLOOD_LIVE_PAGE_IDS): Next page goes from
  // a4p5 to a5p2 and from a5p2 to a5p5.
  it("is Concord's order, the flood curriculum's pageOrder, the seven pages served (PA3); the open page is not in it", () => {
    expect([...FLOOD_PAGE_ORDER]).toEqual(["a1p7", "a2p1", "a2p6", "a3p4", "a4p5", "a5p2", "a5p5"]);
    expect(curriculumOf("flooding-model")!.pageOrder).toBe(FLOOD_PAGE_ORDER);
    expect([...FLOOD_PAGE_ORDER]).toEqual([...FLOOD_LIVE_PAGE_IDS]);
    expect([...FLOOD_PAGE_ORDER]).toEqual(FLOOD_PAGE_IDS.filter((id) => !(id in FLOOD_RETIRED_PAGES)));
    expect(nextPage("flooding-model", "a4p5")).toBe("a5p2");
    expect(nextPage("flooding-model", "a5p2")).toBe("a5p5");
    for (const id of FLOOD_PAGE_ORDER) expect(floodAdapter.pages.list.some((p) => p.id === id), id).toBe(true);
    const pairs = FLOOD_PAGE_ORDER.slice(0, -1).map((p) => [p, nextPage("flooding-model", p)]);
    expect(pairs).toEqual(FLOOD_PAGE_ORDER.slice(0, -1).map((p, i) => [p, FLOOD_PAGE_ORDER[i + 1]]));
    expect(nextPage("flooding-model", "a5p5")).toBeNull();
    expect(nextPage("flooding-model", "open")).toBeNull();
    // Wildfire's order is unchanged.
    expect(nextPage("wildfire-model", "a2p3")).toBe("a2p4");
  });

  it("the switch is nextpage=1, and nothing else", () => {
    expect(NEXT_PAGE_PARAM).toBe("nextpage");
    expect(nextPageOn("?nextpage=1")).toBe(true);
    for (const s of ["", "?nextpage=0", "?nextpage=true", "?nextpage=", "?engine=causal", "?nextbutton=1"]) expect(nextPageOn(s), s).toBe(false);
  });
});

describe("the control on flood", () => {
  it("without nextpage=1 nothing of it exists", () => {
    for (const s of ["", "?sim=flooding-model&page=a1p7", "?nextpage=0", "?engine=causal"]) {
      expect(mount("a1p7", s), s).toBeNull();
      expect(button(), s).toBeNull();
      expect(debug.pageChange, s).toBeUndefined();
    }
  });

  // Plan 019, unit F6b: this record is in memory only (createMemoryStore, not persisted), so the change stays in place
  // as F6 built it (a reload would lose the record). With a persisted record flood's change is a full page navigation:
  // features/page-change-navigate.test.ts. No value here changed.
  it("with nextpage=1 on a1p7: shown with the existing words, enabled between runs; a press loads a2p1 and appends one rung entry", () => {
    const c = mount("a1p7", "?nextpage=1")!;
    expect(c).not.toBeNull();
    expect(button()!.textContent).toBe(W.next);
    expect(button()!.disabled).toBe(false);
    expect(c.status()).toMatchObject({ page: "a1p7", next: "a2p1", shown: true, enabled: true, changes: 0 });
    const before = record.entries().length;
    const lastSeq = record.entries().at(-1)!.seq;
    expect(c.press()).toBe(true);
    const added = record.entries().slice(before);
    expect(added).toHaveLength(1);
    expect(added[0]).toMatchObject({ kind: "rung", enteredRung: "a2p1", seq: lastSeq + 1 });
    const a2p1 = floodAdapter.pages.list.find((p) => p.id === "a2p1")!;
    expect(frame.getAttribute("src")).toBe(simUrl(floodAdapter.pages.query(a2p1), "flooding-model"));
    expect(c.status()).toMatchObject({ page: "a2p1", next: "a2p6", loading: true, changes: 1 });
    expect(new URL(window.location.href).searchParams.get("page")).toBe("a2p1");
  });

  it("is refused while a flood run is open, and allowed once it ends naturally, is restarted, or is re-watched", async () => {
    const c = mount("a1p7", "?nextpage=1")!;
    ev("SimulationStarted");
    expect(c.blocked()).toBe("run-open");
    await new Promise<void>((r) => queueMicrotask(r));
    expect(button()!.disabled).toBe(true);
    expect(button()!.textContent).toBe(W.next);
    expect(q("page-change-why")!.textContent).toBe(W.runOpen);
    expect(c.press()).toBe(false);
    ev("SimulationStopped"); // a pause keeps the run open
    expect(c.blocked()).toBe("run-open");
    ev("SimulationEnded", { reason: "ByItself" });
    expect(c.blocked()).toBeNull();
    // Flood logs a Started when a finished run is re-watched, and never an end for it: no run is open (flood's
    // lifecycle). The record's generic tracker would count it as open; the control reads flood's.
    ev("SimulationStarted");
    expect(runOpen(record.entries())).toBe(true);
    expect(c.blocked()).toBeNull();
    ev("SimulationRestarted");
    ev("SimulationStarted");
    expect(c.blocked()).toBe("run-open");
    ev("SimulationRestarted");
    expect(c.blocked()).toBeNull();
    expect(c.change()).toBe(true);
    expect(record.entries().filter((e) => e.kind === "rung").map((e) => (e as { enteredRung: string }).enteredRung)).toEqual(["a1p7", "a2p1"]);
  });

  it("on a5p5 (the last) and on the open page there is no control", () => {
    expect(mount("a5p5", "?nextpage=1")!.status()).toMatchObject({ next: null, shown: false, blocked: "no-next-page" });
    expect(button()).toBeNull();
    document.body.querySelectorAll('[data-testid="page-change"]').forEach((n) => n.remove());
    expect(mount("open", "?nextpage=1")!.status()).toMatchObject({ next: null, shown: false, blocked: "no-next-page" });
    expect(button()).toBeNull();
  });
});
