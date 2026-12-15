// Plan 030 EP (the owner's round-4 BR4-E-mechanism = port; docs/pedagogy/review/answers-2026-12-11-evo-round-4/
// responses.json): the intro sequence on Evolution Readiness's rows path. The real ER reader and the common rows source
// (createRowsSituationsSource with its `intro` option, ./intro-situations.ts), the real per-box reader port
// (sims/evolution-readiness/facts/boxes.ts erBoxesIntroReader) and evo's generated intro rows (IE-1 on a1p3, IE-2 and
// IE-3 on a1p4; APPROVED since plan 030 EA, CANDIDATE before); a stand-in presenter that records what it is asked to carry. Records are built as the page
// builds them: stream events through the app's record, the model's state with per-box `places` in their data.
import { ER_PAGE_TABLE, INTRO_TRIADS, type EvidenceEntry } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { ER_SCAFFOLD_DEFAULTS, ER_SITUATION_ROWS } from "../../curricula/evolution-readiness/situations";
import { ER_PAGE_ORDER, EVO_QUESTION_PAGES } from "@hazbot/contracts";
import { createRecord } from "../../evidence/record";
import { createMemoryStore } from "../../evidence/store";
import { introEligibleRows, introShown, INTRO_SAVE_ANCHOR } from "../../evidence/intro-sequence";
import { erRunLifecycle } from "../../sims/evolution-readiness/run-lifecycle";
import { erBoxesIntroReader } from "../../sims/evolution-readiness/facts/boxes";
import { createErSituationsReader } from "./er-situations-reader";
import { createRowsSituationsSource } from "./rows-situations";

const MODEL_OF = new Map<string, string>(ER_PAGE_TABLE.map((r) => [r.id, r.incarnation]));
const ROWS = introEligibleRows(INTRO_TRIADS.filter((r) => r.curriculum === "evolution-readiness-000"), { drafts: false });
const HOLDS: ReadonlySet<string> = new Set(["R-er-card", "R-er-revisit"]);
type Cell = { place: number; kind: string; total: number; flowers: number; mature: number; healthy: number };
const young = (place: number, kind = "1"): Cell => ({ place, kind, total: 1, flowers: 0, mature: 0, healthy: 1 });
const bloom = (place: number, kind = "1"): Cell => ({ place, kind, total: 1, flowers: 1, mature: 1, healthy: 1 });
const bare = (place: number, kind = "1"): Cell => ({ place, kind, total: 1, flowers: 0, mature: 1, healthy: 0 });
const gone = (place: number, kind = "1"): Cell => ({ place, kind, total: 0, flowers: 0, mature: 0, healthy: 0 });

function world(page: string, intro = true) {
  let t = 1_000_000;
  const timers: { at: number; fn: () => void; live: boolean }[] = [];
  const r = createRecord({ store: createMemoryStore([], "evolution-readiness"), now: () => t, sessionId: "er-intro", runLifecycle: erRunLifecycle });
  r.setRung(page);
  const carried: string[] = [];
  const present = (row: string, key: string, point?: string) => {
    carried.push(`${row} ${point ?? ""}`.trim());
    if (row === "R-intro-triad") {
      // As the real presenter: the chosen row's one showSigns (here the page's first row).
      const row0 = ROWS.find((x) => x.pages.includes(page))!;
      r.append({ kind: "action-dispatched", source: "rules", action: { type: "showSigns", presenter: "sibling", layout: "stagger", signs: row0.signs.map((idea, i) => ({ idea, sibling: ["chick", "crocodile", "rabbit"][i], text: "t" })) } } as never);
    }
    return true;
  };
  const schedule = (fn: () => void, ms: number) => {
    const x = { at: t + ms, fn, live: true };
    timers.push(x);
    return () => {
      x.live = false;
    };
  };
  const src = createRowsSituationsSource({
    record: r,
    reader: createErSituationsReader(ER_SITUATION_ROWS),
    defaults: ER_SCAFFOLD_DEFAULTS,
    poser: { whyNot: () => null, pose: (id: string, supportSeq: number) => ({ statementId: id, posedSeq: r.append({ kind: "statement", statementId: id, presenter: "activity", words: id, response: null, supportSeq } as never).seq }) },
    dispatch: () => undefined,
    schedule,
    now: () => t,
    ...(intro ? { intro: { situations: { rows: ROWS, pageOrder: ER_PAGE_ORDER, questionPages: EVO_QUESTION_PAGES, reader: erBoxesIntroReader, startAnchor: "play" }, holds: HOLDS, present } } : {}),
  });
  const until = (to: number) => {
    for (;;) {
      const due = timers.filter((x) => x.live && x.at <= to).sort((a, b) => a.at - b.at)[0];
      if (!due) break;
      due.live = false;
      t = Math.max(t, due.at);
      due.fn();
    }
    t = Math.max(t, to);
  };
  const model = MODEL_OF.get(page)!;
  const state = (cells: Cell[], running: boolean) => ({ model, date: t, season: null, running, counts: { "varied plants": { total: cells.reduce((n, c) => n + c.total, 0), by: {} } }, settings: {}, places: { by: "sunlight", kind: "size", cells } });
  const ev = (name: string, data: Record<string, unknown> = {}) => {
    until(t + 1000);
    r.appendStreamEvent({ name, data, at: t });
  };
  const run = (first: Cell[], end: Cell[]) => {
    ev("ModelStarted", { tick: 0, phase: "setup", state: state(first, true) });
    ev("ModelStopped", { by: "student", tick: 80, phase: "running", state: state(end, false) });
  };
  const reset = () => ev("ModelReset", {});
  const starts = () => r.entries().filter((e) => e.kind === "student-event" && e.name === "ModelStarted").map((e) => e.seq);
  const save = (startedSeq: number) => {
    until(t + 1000);
    r.append({ kind: "saved", item: `run:er-intro:${startedSeq}`, itemKind: "run", sessionId: "er-intro", startedSeq, pausedSeq: null, page, pieces: ["picture"], reproducible: false, reason: "fixture", assistance: "unaided", supportSeq: null } as never);
  };
  const decisions = () => src.decisions().map((d) => `${d.row} ${d.outcome}${d.why ? `: ${d.why}` : ""}`);
  return { r, carried, run, reset, save, starts, decisions, quiet: (ms = 60_000) => until(t + ms), entries: (): readonly EvidenceEntry[] => r.entries() };
}

describe("plan 030 EP: the intro sequence on Evolution Readiness's rows path (intro=1)", () => {
  it("evo's rows are IE-1 (a1p3), IE-2 and IE-3 (a1p4), APPROVED, posable without drafts=1", () => {
    // Plan 030 EA (named edit; the owner's round-5 EP-E-candidates = approve): APPROVED; was CANDIDATE.
    expect(ROWS.map((r) => [r.id, r.status, r.pages])).toEqual([["IE-1", "APPROVED", ["a1p3"]], ["IE-2", "APPROVED", ["a1p4"]], ["IE-3", "APPROVED", ["a1p4"]]]);
  });

  // Plan 031 iteration 3, I3-F2 (named edits in the next two cases): the save point after run 1 (whatever it shows) and
  // again after run 2 while nothing is saved; never the runs point at Play. Was: R-intro-runs at Play after run 1.
  it("I3-F2 a1p3: run 1 (young plants) -> the save point; run 2 (flowers in box 1, barren box 2) -> the save point again; a save -> the intro triad IE-1", () => {
    const w = world("a1p3");
    w.run([young(10), young(8)], [young(10), young(8)]);
    w.quiet();
    expect(w.carried).toEqual([`R-intro-save ${INTRO_SAVE_ANCHOR}`]);
    w.reset();
    w.run([young(10), young(8), young(6)], [bloom(10), bare(8), gone(6)]);
    w.quiet();
    expect(w.carried).toEqual([`R-intro-save ${INTRO_SAVE_ANCHOR}`, `R-intro-save ${INTRO_SAVE_ANCHOR}`]);
    w.save(w.starts()[1]!);
    w.quiet();
    expect(w.carried.at(-1)).toBe("R-intro-triad");
    expect(introShown(w.entries(), ROWS)).toEqual(new Set(["IE-1"]));
    // No ordinary card while the sequence is live (BR2): no R-er-card decided.
    expect(w.decisions().filter((d) => d.startsWith("R-er-card"))).toEqual([]);
  });

  it("a1p4 poses its own intro triad (the owner's BR4-E-scope: both a1p3 and a1p4 are intro pages)", () => {
    const w = world("a1p4");
    w.run([young(10, "1"), young(6, "5"), young(2, "9"), young(10, "9")], [bloom(10, "1"), bloom(6, "5"), bloom(2, "9"), gone(10, "9")]);
    w.quiet();
    w.reset();
    w.run([young(10, "1"), young(6, "5"), young(2, "9"), young(10, "9")], [bloom(10, "1"), bloom(6, "5"), bloom(2, "9"), gone(10, "9")]);
    w.quiet();
    expect(w.carried).toEqual([`R-intro-save ${INTRO_SAVE_ANCHOR}`, `R-intro-save ${INTRO_SAVE_ANCHOR}`]);
    w.save(w.starts()[1]!);
    w.quiet();
    expect(w.carried.at(-1)).toBe("R-intro-triad");
  });

  // Plan 030 EA (the owner's round-5 EP-scope-per-page = once, "one per activity (a1p4 would then pose nothing after
  // a1p3)"): after a1p3 has put up IE-1, a1p4 raises none of the intro rows (the test above: a fresh a1p4 does).
  it("once per activity: after a1p3's intro triad, a1p4 raises no intro row", () => {
    const w = world("a1p3");
    w.run([young(10), young(8)], [young(10), young(8)]);
    w.quiet();
    w.reset();
    w.run([young(10), young(8), young(6)], [bloom(10), bare(8), gone(6)]);
    w.quiet();
    w.save(w.starts()[1]!);
    w.quiet();
    expect(w.carried.at(-1)).toBe("R-intro-triad");
    const before = w.carried.length;
    w.r.setRung("a1p4");
    w.run([young(10, "1"), young(6, "5")], [young(10, "1"), young(6, "5")]);
    w.quiet();
    w.reset();
    w.run([young(10, "1"), young(6, "5"), young(2, "9"), young(10, "9")], [bloom(10, "1"), bloom(6, "5"), bloom(2, "9"), gone(10, "9")]);
    w.quiet();
    expect(w.carried.slice(before)).toEqual([]);
    expect(w.decisions().filter((d) => d.startsWith("R-intro")).length).toBe(3);
  });

  it("the reader port: a1p3's run 2 settles ST-E-001, 002 and 004 (so IE-1's true signs: the save point fires)", () => {
    const w = world("a1p3");
    w.run([young(10), young(8), young(6)], [bloom(10), bare(8), gone(6)]);
    expect(erBoxesIntroReader(w.entries(), "a1p3", w.starts()[0]!, null)).toEqual(["ST-E-001", "ST-E-002", "ST-E-004"]);
  });

  it("intro off: none of the intro rows is raised on the same walk", () => {
    const w = world("a1p3", false);
    w.run([young(10), young(8)], [young(10), young(8)]);
    w.quiet();
    w.reset();
    w.run([young(10), young(8), young(6)], [bloom(10), bare(8), gone(6)]);
    w.quiet();
    w.save(w.starts()[1]!);
    w.quiet();
    expect(w.carried).toEqual([]);
    expect(w.decisions().filter((d) => d.startsWith("R-intro"))).toEqual([]);
  });
});
