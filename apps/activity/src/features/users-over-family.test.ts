// @vitest-environment jsdom
// Plan 031, unit Q (Q5; docs/plans/2026-12-14-031-feat-pinned-claims-and-tour-refinement-plan.md, "Unit Q"; the owner,
// 2026-12-15: "The users popup can open over the family but its appearance or clicks on it should not dismiss the
// family."; docs/completion/031-Q.md): the users pop-up (users/control.ts) appearing by itself (a sync state that needs
// attention), opened by its pill, and every press inside it, with a triad up and a page tour playing: nothing is
// dispatched (no lowerSigns, no familyLeave), nothing is appended to the record (no uptake, no sign-pick, no student
// event), and the tour is not stopped. It may cover the family: its layer is above the family's hit areas, so a press
// inside it can never reach a sign.
//
// Real parts: the flood record, the triad poser (features/statement-family.ts) with a gate that records its requests
// as the page's dispatcher does, the page tour (features/tour.ts) subscribed to a stream, and the users control. The
// users session is a fake with only what the control reads (as users/links.test.ts makes one).
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { FLOOD_ANCHORS, FLOOD_SIGN_WORDINGS, FLOOD_STATEMENTS, FLOOD_STUDENT_ACTS, FLOOD_TRIADS, type ActionRequest, type StreamEvent } from "@hazbot/contracts";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createRecord, type EvidenceRecord } from "../evidence/record";
import { createMemoryStore } from "../evidence/store";
import { floodRunLifecycle } from "../sims/flooding-model/run-lifecycle";
import { mountUserControl } from "../users/control";
import type { UsersSession } from "../users/boot";
import type { SyncState } from "../users/seam";
import { floodRunOpen } from "./flood-statement";
import { createTriadPoser } from "./statement-family";
import { createTour } from "./tour";

const HERE = path.dirname(fileURLToPath(import.meta.url));
let t = 1_000;
const floodRecord = (): EvidenceRecord => {
  const r = createRecord({ store: createMemoryStore([], "flooding-model"), now: () => ++t, sessionId: "q5", runLifecycle: floodRunLifecycle });
  r.setRung("a2p1");
  return r;
};
function gate(record: EvidenceRecord) {
  const requests: ActionRequest[] = [];
  const dispatch = (request: ActionRequest) => {
    requests.push(request);
    const e = record.append({ kind: "action-dispatched", source: request.source, action: request.action } as never);
    const out = Promise.resolve({ ok: true as const, seq: e.seq });
    return { accepted: out, completed: out };
  };
  return { requests, dispatch };
}

// A users session with a sync line (so the panel can open by itself) and every action the panel offers stubbed.
function session(calls: string[]) {
  let listener: ((s: SyncState) => void) | null = null;
  const sync = {
    state: (): SyncState => "saved",
    subscribe: (fn: (s: SyncState) => void) => void (listener = fn),
    detail: () => "not an item name",
    kept: () => [],
    startAsNew: async () => (calls.push("startAsNew"), false),
  };
  const s = {
    user: { id: "quiet-otter-lamp-42", record: () => null as never, content: () => null as never, marks: () => null, tabMarks: () => null, recordStorage: () => null, sync },
    store: { backing: "shared", known: async () => [{ id: "brave-heron-kite-7", place: { page: "a2p1", sim: "flooding-model", at: 0 } }], exists: async () => true, create: async () => true } as never,
    debug: {
      status: () => ({ page: "activity", sim: "flooding-model", refused: null }),
      copy: async () => void calls.push("copy"),
      create: () => void calls.push("create"),
      reset: async () => void calls.push("reset"),
      switchTo: async () => void calls.push("switchTo"),
      continueLive: () => void calls.push("continueLive"),
    } as never,
    linkFor: () => "",
    shareLink: () => "",
    adopt: () => void calls.push("adopt"),
  } as unknown as UsersSession;
  return { s, fire: (state: SyncState) => listener?.(state) };
}

describe("plan 031 Q5: the users pop-up never dismisses the family or stops a tour", () => {
  afterEach(() => {
    document.body.replaceChildren();
    vi.restoreAllMocks();
  });

  it("appearing by itself, opened, and every press inside it: nothing dispatched, nothing recorded, the tour plays on", async () => {
    const record = floodRecord();
    const g = gate(record);
    const poser = createTriadPoser({ record, dispatch: g.dispatch, siblings: ["chick", "crocodile", "rabbit"], table: FLOOD_STATEMENTS, signWordings: FLOOD_SIGN_WORDINGS, triads: FLOOD_TRIADS, runOpen: floodRunOpen, whyNot: () => null });
    const shown = await poser.pose("TR-F-03");
    expect(shown.ok).toBe(true);
    // A page tour, playing (it waits 60 s at its one stop).
    const listeners = new Set<(e: StreamEvent) => void>();
    const stream = { subscribe: (fn: (e: StreamEvent) => void) => (listeners.add(fn), () => void listeners.delete(fn)) };
    const tourGate = gate(record);
    const tour = createTour({
      record,
      stream,
      scripts: { "tour-a2p1": "pulse rain-intensity\nwait 60s\nclearPulse\ngoHome" },
      vocabulary: { anchors: FLOOD_ANCHORS } as never,
      studentActs: FLOOD_STUDENT_ACTS,
      dispatch: tourGate.dispatch,
      cancelOwner: () => 0,
      ready: () => Promise.resolve(),
      defer: (fn) => fn(),
    });
    await new Promise((r) => setTimeout(r, 0));
    await new Promise((r) => setTimeout(r, 0));
    expect(tour.status().state).toBe("playing");

    const before = record.entries().length;
    const familyBefore = g.requests.length;
    const calls: string[] = [];
    vi.spyOn(window, "location", "get").mockReturnValue({ ...window.location, reload: () => void calls.push("reload") } as Location);
    const { s, fire } = session(calls);
    const c = mountUserControl(s);
    const panel = c.root.querySelector<HTMLElement>("[data-users=panel]")!;
    // 1. It appears by itself (a state that needs attention, as the old store's refusal did in unit P).
    fire("refused");
    expect(panel.hidden).toBe(false);
    // 2. Closed and opened by its pill.
    c.close();
    c.root.querySelector<HTMLButtonElement>("[data-users=pill]")!.click();
    expect(panel.hidden).toBe(false);
    await new Promise((r) => setTimeout(r, 0));
    // 3. Every press inside it (each button, the id line, the panel's own body, the typed-id form), then Escape.
    for (const b of [...panel.querySelectorAll<HTMLButtonElement>("button")]) b.click();
    panel.querySelector<HTMLElement>("[data-users=id]")!.click();
    panel.click();
    panel.querySelector<HTMLFormElement>("[data-users=enter]")!.requestSubmit();
    panel.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    for (const ev of ["pointerdown", "mousedown", "pointerup", "mouseup", "click"]) panel.dispatchEvent(new MouseEvent(ev, { bubbles: true }));
    await new Promise((r) => setTimeout(r, 0));

    // The panel's own actions ran (so the presses were real) ...
    expect(calls).toContain("create");
    expect(calls).toContain("switchTo");
    // ... and nothing reached the family, the record or the tour.
    expect(g.requests.slice(familyBefore)).toEqual([]);
    expect(record.entries().slice(before)).toEqual([]);
    expect(poser.showing()?.shownSeq).toBe(shown.ok ? shown.showing.shownSeq : -1);
    expect(tour.status().state).toBe("playing");
    expect(tour.status().visits[0]).toMatchObject({ end: null, stoppedBy: null });
    tour.dispose();
    poser.dispose();
  });

  it("it may cover the family: its layer is above the family's sign hit areas, so a press in it never reaches a sign", () => {
    const users = readFileSync(path.join(HERE, "../users/control.ts"), "utf8");
    const family = readFileSync(path.join(HERE, "family.ts"), "utf8");
    const usersZ = Number(/\.hz-users\{position:fixed;[^}]*z-index:(\d+)/.exec(users)?.[1]);
    const pickZ = Number(/\.family-pick \{[^}]*z-index: (\d+);/.exec(family)?.[1]);
    expect(usersZ).toBeGreaterThan(pickZ);
    expect(pickZ).toBe(22);
  });

  it("the users control reaches nothing of the page: it imports no record, dispatcher, family, tour or engine", () => {
    const users = readFileSync(path.join(HERE, "../users/control.ts"), "utf8");
    const imports = [...users.matchAll(/^import .* from "(.+)";$/gm)].map((m) => m[1]);
    expect(imports).toEqual(["./id", "./boot", "./seam", "./words", "./links"]);
  });
});
