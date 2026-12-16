// @vitest-environment jsdom
// Plan 031, unit S (S4; docs/plans/2026-12-14-031-feat-pinned-claims-and-tour-refinement-plan.md, "Iteration 8", "Unit
// S"; docs/completion/031-S.md): wildfire's Start cue. The owner (2026-12-15, verbatim): "After the user's first two
// sparks are placed and the play is enabled, can we have Hazbot point, ring the Start button, and display a caption?".
// On a2p3 with tour=1, once the simulation's log shows two sparks placed in the page visit (SparkPlaced, counted from the
// stream, not a timer) and no run started, Hazbot moves to Start, points at it and rings it; its words are a
// first-encounter caption (wildfire has no approved row for Start: a draft under drafts=1 only, else no words), written
// as a `tour-words` entry; the stop stands until the student's next act. A run started first: nothing. Real record, real
// mountTour and caption box (jsdom), the wildfire adapter's own scripts and cue; a fake dispatcher keeping the real one's
// contract (one record entry per request).
import { DEFAULT_PERMISSIONS, type Action, type AnchorLookup, type EvidenceEntry, type Rect, type StreamEvent } from "@hazbot/contracts";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { checkPermission } from "../actions/permissions";
import { validateAction } from "../actions/validate";
import { createRecord, type EvidenceRecord } from "../evidence/record";
import { createMemoryStore } from "../evidence/store";
import { wildfireAdapter } from "../sims/wildfire-model/adapter";
import { WILDFIRE_TOUR_CUES } from "../sims/wildfire-model/scripts";
import { wildfireRunLifecycle } from "../sims/wildfire-model/run-lifecycle";
import { parseScript } from "../sources/script/language";
import { mountTour } from "./tour-mount";
import { createTour, type Tour } from "./tour";
import { captionedTours } from "./tour-captions";
import { firstWordsTours } from "./tour-words";
import { curriculumFor } from "../curricula/index";
import type { GlossSpec } from "./glosses";

const frameEl = { getBoundingClientRect: () => ({ left: 0, top: 0, width: 1000, height: 700, x: 0, y: 0, right: 1000, bottom: 700, toJSON: () => ({}) }) } as unknown as HTMLIFrameElement;
const rects: Record<string, Rect> = {
  "start-button": { x: 560, y: 640, width: 80, height: 40 },
  "spark-button": { x: 460, y: 640, width: 80, height: 40 },
};
const lookup = (id: string): AnchorLookup => (rects[id] ? { found: true, testId: id, rect: rects[id]! } : { found: false, testId: id });

let t = 1_797_500_000_000;
interface Page {
  record: EvidenceRecord;
  tour: Tour;
  emit(name: string, data?: unknown): void;
  scriptActions(from?: number): Action[];
  debug: Record<string, unknown>;
}
function page(search: string, before: (r: EvidenceRecord) => void = () => {}): Page {
  const record = createRecord({ store: createMemoryStore([], "wildfire-model"), now: () => (t += 1000), sessionId: "s-cue", runLifecycle: wildfireRunLifecycle });
  before(record);
  record.setRung("a2p3");
  const listeners = new Set<(e: StreamEvent) => void>();
  const debug: Record<string, unknown> = {};
  const ctx = { sim: wildfireAdapter, frame: frameEl, host: { subscribe: (l: (e: StreamEvent) => void) => (listeners.add(l), () => listeners.delete(l)) }, debug };
  const dispatch = (r: { source: "script"; action: Action }) => {
    const v = validateAction(r.action);
    const p = v.ok ? checkPermission(r.source, v.value, DEFAULT_PERMISSIONS) : v;
    const e =
      v.ok && p.ok
        ? record.append({ kind: "action-dispatched", source: r.source, action: v.value })
        : record.append({ kind: "action-rejected", source: r.source, action: r.action, code: (p as unknown as { code: never }).code, reason: (p as unknown as { reason: string }).reason });
    const out = Promise.resolve(e.kind === "action-dispatched" ? { ok: true as const, seq: e.seq } : { ok: false as const, seq: e.seq });
    return { accepted: out, completed: out };
  };
  const actions = {
    record,
    dispatcher: { dispatch, cancelOwner: () => 0 },
    hazbotReady: Promise.resolve(true),
    locate: () => null,
    frameBox: () => ({ x: 0, y: 0, width: 1000, height: 700 }),
  };
  const tour = mountTour(ctx as never, actions as never, { ready: () => true, anchorRect: lookup }, () => false, () => {}, search)!;
  return {
    record,
    tour,
    debug,
    emit: (name, data = null) => {
      const e = { name, data, at: t };
      record.appendStreamEvent(e);
      for (const l of [...listeners]) l(e);
    },
    scriptActions: (from = 0) => record.entries().flatMap((e) => (e.kind === "action-dispatched" && e.source === "script" && e.seq > from ? [e.action] : [])),
  };
}
const settle = async () => {
  for (let i = 0; i < 200; i++) await Promise.resolve();
};
const spark = (p: Page) => {
  p.emit("SparkButtonClicked");
  p.emit("SparkPlaced", { x: 0.3, y: 0.5, elevation: 600 });
};
const lastSeq = (r: EvidenceRecord) => r.entries().at(-1)!.seq;
const tourWords = (r: EvidenceRecord) => r.entries().filter((e): e is Extract<EvidenceEntry, { kind: "tour-words" }> => e.kind === "tour-words");

describe("plan 031 S4: wildfire's Start cue (the adapter's member)", () => {
  it("a2p3, after two SparkPlaced, reset by Clear All or the top bar's reload, cancelled by a Start, not armed after any run started", () => {
    expect(wildfireAdapter.tourCues).toBe(WILDFIRE_TOUR_CUES);
    expect(WILDFIRE_TOUR_CUES).toEqual([
      { page: "a2p3", script: "cue-a2p3-start", count: { event: "SparkPlaced", n: 2 }, resetBy: ["SimulationReloaded", "TopBarReloadButtonClicked"], cancelBy: ["SimulationStarted"], notAfter: ["SimulationStarted"] },
    ]);
  });
  it("its script moves to Start, points at it and rings it, and nothing else (wordless; nothing pressed; no clear, no goHome: it stands)", () => {
    const r = parseScript(wildfireAdapter.scripts!["cue-a2p3-start"]!, wildfireAdapter.vocabulary);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.script.steps.map((s) => (s.kind === "action" ? s.action.type : s.kind))).toEqual(["lookAt", "moveTo", "pointAt", "pulse"]);
  });
  it("its words: wildfire has no approved row for Start, so none without drafts=1, the draft W-S-W-tour-start with it", () => {
    const c = curriculumFor(wildfireAdapter);
    const table = c?.glosses as readonly GlossSpec[] | undefined;
    const scripts = { ...captionedTours(wildfireAdapter.scripts!, c?.context ?? null).scripts };
    const stops = (search: string) => firstWordsTours(scripts, wildfireAdapter.key, c?.context ?? null, table, search, WILDFIRE_TOUR_CUES).stops.get("cue-a2p3-start");
    expect(stops("")).toEqual([{ anchor: "start-button", from: "none", rows: [] }]);
    expect(stops("?drafts=1")).toEqual([{ anchor: "start-button", from: "draft", rows: ["W-S-W-tour-start"] }]);
  });
});

describe("plan 031 S4: the cue on the page (mountTour, tour=1)", () => {
  let restore: () => void;
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval"] });
    const orig = HTMLElement.prototype.getBoundingClientRect;
    HTMLElement.prototype.getBoundingClientRect = function (this: HTMLElement) {
      if (!this.classList.contains("tour-caption")) return orig.call(this);
      const h = 40 * this.querySelectorAll("p").length;
      return { x: 0, y: 0, left: 0, top: 0, width: 240, height: h, right: 240, bottom: h, toJSON: () => ({}) } as DOMRect;
    };
    Object.assign(window, { innerWidth: 1400, innerHeight: 900 });
    restore = () => {
      HTMLElement.prototype.getBoundingClientRect = orig;
    };
  });
  afterEach(() => {
    restore();
    vi.useRealTimers();
    document.body.innerHTML = "";
  });
  const caption = () => document.querySelector<HTMLElement>("[data-testid=tour-caption]");

  it("with drafts=1: after the second spark Hazbot moves to Start, points, rings it; the draft shows and is recorded; the student's Start ends it", async () => {
    const p = page("?tour=1&drafts=1");
    await settle();
    spark(p);
    await settle();
    // The first spark's press stopped the page tour (waiting for its targets: none are located here).
    expect(p.tour.status().visits.map((v) => [v.script, v.end])).toEqual([["tour-a2p3", "stopped"]]);
    const before = lastSeq(p.record);
    spark(p);
    await settle();
    const v = p.tour.status().visits;
    expect(v.map((x) => [x.page, x.script, x.end])).toEqual([["a2p3", "tour-a2p3", "stopped"], ["a2p3", "cue-a2p3-start", "finished"]]);
    expect(p.tour.status().lingering).toBe(true);
    expect(p.tour.busy()).toBe(false);
    expect(p.scriptActions(before)).toEqual([
      { type: "lookAt", target: { kind: "anchor", id: "start-button" } },
      { type: "moveTo", target: { kind: "anchor", id: "start-button" } },
      { type: "pointAt", target: { kind: "anchor", id: "start-button" } },
      { type: "pulse", anchor: "start-button" },
    ]);
    expect(caption()?.textContent).toBe("Press Start to run the model and watch the fire spread. [draft]");
    expect(tourWords(p.record).map((e) => [e.anchor, e.from, e.rows])).toEqual([["start-button", "draft", ["W-S-W-tour-start"]]]);
    // The student presses Start: the ring is cleared, Hazbot goes home, the words go.
    const atStart = lastSeq(p.record);
    p.emit("SimulationStarted", {});
    await settle();
    expect(p.scriptActions(atStart).map((a) => a.type)).toEqual(["clearPulse", "goHome"]);
    expect(p.tour.status().lingering).toBe(false);
    expect(caption()?.style.display ?? "none").not.toBe("block");
  });

  it("without drafts=1 the stop rings with no words, and nothing is recorded as words", async () => {
    const p = page("?tour=1");
    await settle();
    spark(p);
    spark(p);
    await settle();
    expect(p.tour.status().visits.map((x) => [x.script, x.end])).toEqual([["tour-a2p3", "stopped"], ["cue-a2p3-start", "finished"]]);
    expect(p.scriptActions().filter((a) => a.type === "pulse")).toEqual([{ type: "pulse", anchor: "start-button" }]);
    expect(caption()).toBeNull();
    expect(tourWords(p.record)).toEqual([]);
  });

  it("one spark, then a Start: nothing is shown, even after a second spark", async () => {
    const p = page("?tour=1&drafts=1");
    await settle();
    spark(p);
    p.emit("SimulationStarted", {});
    await settle();
    p.emit("SimulationRestarted", {});
    spark(p);
    await settle();
    expect(p.tour.status().visits.map((x) => x.script)).toEqual(["tour-a2p3"]);
    expect(p.scriptActions().some((a) => a.type === "pulse" && a.anchor === "start-button")).toBe(false);
  });

  it("Clear All between the sparks sets the count back: the cue waits for two more", async () => {
    const p = page("?tour=1");
    await settle();
    spark(p);
    p.emit("SimulationReloaded", {});
    spark(p);
    await settle();
    expect(p.tour.status().visits.map((x) => x.script)).toEqual(["tour-a2p3"]);
    spark(p);
    await settle();
    expect(p.tour.status().visits.map((x) => x.script)).toEqual(["tour-a2p3", "cue-a2p3-start"]);
  });

  it("not armed when the record already holds a run started (a later visit): two sparks show nothing", async () => {
    const p = page("?tour=1&drafts=1", (r) => {
      r.setRung("a2p3");
      r.appendStreamEvent({ name: "SimulationStarted", data: {}, at: t });
    });
    await settle();
    spark(p);
    spark(p);
    await settle();
    expect(p.tour.status().visits.map((x) => x.script)).toEqual(["tour-a2p3"]);
  });

  it("on another page (a2p5) two sparks show nothing", async () => {
    const p = page("?tour=1&drafts=1");
    p.record.setRung("a2p5");
    await settle();
    spark(p);
    spark(p);
    await settle();
    expect(p.tour.status().visits.map((x) => x.script)).not.toContain("cue-a2p3-start");
  });
});

// Plan 031, unit S follow-up (docs/completion/031-S.md, "The Start cue in a real page"): the real order the browser
// showed (smoke ux031s2). The dispatcher runs Hazbot's character actions one at a time and writes `action-dispatched`
// only when a job starts; the tour stopped at the first spark leaves its `moveTo` running and its tidy-up `goHome`
// queued behind it, so the cue's first request waits on the lane. Here a lane that starts each job only when the one
// before it is released: the cue's actions wait behind the held goHome (nothing of the cue in the record), and once it
// is released they play to the ring and the stop lingers. Nothing cancels the cue meanwhile.
describe("plan 031 S4: the cue behind Hazbot's queue (a dispatcher that does not act at once)", () => {
  it("waits behind the stopped tour's goHome, then rings Start and lingers", async () => {
    const record = createRecord({ store: createMemoryStore([], "wildfire-model"), now: () => (t += 1000), sessionId: "s-lane", runLifecycle: wildfireRunLifecycle });
    record.setRung("a2p3");
    const listeners = new Set<(e: StreamEvent) => void>();
    const CHARACTER = new Set(["moveTo", "stepTo", "lookAt", "pointAt", "emote", "goHome"]);
    const lane: { run: () => void }[] = [];
    let busy = false;
    let held: (() => void) | null = null;
    const pump = () => {
      if (busy) return;
      const next = lane.shift();
      if (next) next.run();
    };
    const dispatch = (r: { source: "script"; action: Action }) => {
      let done!: (v: unknown) => void;
      const completed = new Promise((res) => (done = res));
      const start = () => {
        const e = record.append({ kind: "action-dispatched", source: r.source, action: r.action });
        return { ok: true as const, seq: e.seq };
      };
      if (!CHARACTER.has(r.action.type)) {
        const o = start();
        return { accepted: Promise.resolve(o), completed: Promise.resolve(o) };
      }
      lane.push({
        run: () => {
          busy = true;
          const o = start();
          const finish = () => {
            busy = false;
            done(o);
            pump();
          };
          // The stopped tour's goHome is held (Hazbot still floating home); everything else finishes at once.
          if (r.action.type === "goHome") held = finish;
          else queueMicrotask(finish);
        },
      });
      pump();
      return { accepted: completed, completed };
    };
    const tour = createTour({
      record,
      stream: { subscribe: (l) => (listeners.add(l), () => listeners.delete(l)) },
      scripts: wildfireAdapter.scripts!,
      vocabulary: wildfireAdapter.vocabulary,
      dispatch,
      cancelOwner: () => 0,
      ready: () => Promise.resolve(),
      cues: WILDFIRE_TOUR_CUES,
      linger: (n) => n === "cue-a2p3-start",
    });
    const emit = (name: string) => {
      const e = { name, data: null, at: t };
      record.appendStreamEvent(e);
      for (const l of [...listeners]) l(e);
    };
    const cueActions = () => record.entries().flatMap((e) => (e.kind === "action-dispatched" && "target" in e.action && (e.action.target as { id?: string }).id === "start-button") || (e.kind === "action-dispatched" && e.action.type === "pulse" && e.action.anchor === "start-button") ? [e.action.type] : []);
    await settle();
    emit("SparkButtonClicked");
    emit("SparkPlaced");
    await settle();
    expect(tour.status().visits.map((v) => [v.script, v.end])).toEqual([["tour-a2p3", "stopped"]]);
    emit("SparkButtonClicked");
    emit("SparkPlaced");
    await settle();
    // The cue's visit has begun, but its first request waits behind the held goHome: nothing of it is in the record.
    expect(held).not.toBeNull();
    expect(tour.status().visits.map((v) => [v.script, v.end])).toEqual([["tour-a2p3", "stopped"], ["cue-a2p3-start", null]]);
    expect(tour.status().state).toBe("playing");
    expect(cueActions()).toEqual([]);
    held!();
    await settle();
    expect(cueActions()).toEqual(["lookAt", "moveTo", "pointAt", "pulse"]);
    expect(tour.status().visits[1]!.end).toBe("finished");
    expect(tour.status().lingering).toBe(true);
    tour.dispose();
  });
});
