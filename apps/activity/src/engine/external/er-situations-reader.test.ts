// Plan 023, unit EC9 (section 8 EC9, "Done when", second line): Evolution Readiness's situations reader driven through
// the common source (./rows-situations.ts) by each curriculum page's synthetic stream (EC7's
// curricula/evolution-readiness/streams/*.jsonl), on the app's evidence record with the real adapter's run lifecycle
// (plan 022 ER3) and a fake clock. The card itself is a minimal poser (it poses any statement of the face whose `pages`
// include the page, and appends the posing as the card does), so what is measured is the reader and the common
// scheduler: when a card falls due, how many, and which statements. The live card's own rule (a COMPLETED run, ER3)
// is measured separately below and reported in docs/completion/023-EC9.md.
import { EVO_CLAIM_MAP, EVO_PROPOSED_STATEMENTS, type EvidenceEntry, type StreamEvent } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { ER_CURRICULUM_PAGE_IDS } from "@hazbot/contracts";
import { ER_SCAFFOLD_DEFAULTS, ER_SITUATION_ROWS } from "../../curricula/evolution-readiness/situations";
import { erCurriculum } from "../../curricula/evolution-readiness/index";
import { erStreamFiles, streamEvents } from "../../curricula/evolution-readiness/streams.testkit";
import { createRecord, type EvidenceRecord } from "../../evidence/record";
import { createMemoryStore } from "../../evidence/store";
import { erRunSpans } from "../../sims/evolution-readiness/facts/runs";
import { erRunLifecycle } from "../../sims/evolution-readiness/run-lifecycle";
import { createErRunWatcher, createErSituationsReader, createErTriggerReader, erCardOrder, erPageClaims, erRelevantClaims } from "./er-situations-reader";
import { deriveRunCores } from "../../evidence/runs";
import { createRowsSituationsSource } from "./rows-situations";
import { situationsReaderFor } from "./situation-readers";

const PAGES_OF = new Map<string, readonly string[]>(EVO_PROPOSED_STATEMENTS.map((s) => [s.id, s.pages as readonly string[]]));
const TEXT_OF = new Map<string, string>(EVO_PROPOSED_STATEMENTS.map((s) => [s.id, s.words]));
const CAUSES_OF = new Map<string, readonly string[]>(EVO_CLAIM_MAP.claims.map((c) => [c.id, c.causes]));

function world(page: string, start: number) {
  let t = start;
  const timers: { at: number; fn: () => void; live: boolean }[] = [];
  const r = createRecord({ store: createMemoryStore([], "evolution-readiness"), now: () => t, sessionId: "er-situations-test", runLifecycle: erRunLifecycle });
  r.setRung(page);
  return {
    r,
    now: () => t,
    schedule: (fn: () => void, ms: number) => {
      const x = { at: t + ms, fn, live: true };
      timers.push(x);
      return () => {
        x.live = false;
      };
    },
    // Run every timer due up to `to`, in order, then set the clock to `to`.
    until(to: number) {
      for (;;) {
        const due = timers.filter((x) => x.live && x.at <= to).sort((a, b) => a.at - b.at)[0];
        if (!due) break;
        due.live = false;
        t = Math.max(t, due.at);
        due.fn();
      }
      t = Math.max(t, to);
    },
  };
}

// The minimal card: poses a statement of the face on a page its `pages` include, as features/flood-statement.ts
// appends a posing (the statement's words frozen; nothing is shown).
function fakePoser(r: EvidenceRecord, page: string) {
  return {
    whyNot: (id: string) => ((PAGES_OF.get(id) ?? []).includes(page) ? null : `${id} is not on ${page}`),
    pose: (id: string, supportSeq: number) => {
      const e = r.append({ kind: "statement", statementId: id, presenter: "activity", words: TEXT_OF.get(id) ?? id, response: null, supportSeq } as never);
      return { statementId: id, posedSeq: e.seq };
    },
  };
}

interface Drive {
  readonly entries: readonly EvidenceEntry[];
  readonly posed: readonly { readonly id: string; readonly seq: number }[];
  readonly firstClosedSeq: number | null;
  readonly decisions: ReturnType<ReturnType<typeof createRowsSituationsSource>["decisions"]>;
}

// Drive one stream through the source: each event at its own time (timers due before it run first), then 60 s more.
function drive(page: string, events: readonly StreamEvent[], before: (r: EvidenceRecord) => void = () => {}): Drive {
  const w = world(page, events[0]!.at - 1000);
  before(w.r);
  const src = createRowsSituationsSource({ record: w.r, reader: createErSituationsReader(ER_SITUATION_ROWS), defaults: ER_SCAFFOLD_DEFAULTS, poser: fakePoser(w.r, page), dispatch: () => {}, schedule: w.schedule, now: w.now });
  for (const e of events) {
    w.until(e.at);
    w.r.appendStreamEvent(e);
  }
  w.until(w.now() + 60_000);
  const entries = w.r.entries();
  const posed = entries.filter((e) => e.kind === "statement" && e.response === null).map((e) => ({ id: (e as { statementId: string }).statementId, seq: e.seq }));
  // The first entry at which a run of the fold closed (a pause or a completion), read entry by entry: a paused run that
  // is resumed later is running at the end, so the final fold would not show that first close.
  const watch = createErRunWatcher();
  const firstClosedSeq = entries.find((e) => watch.observe(e).closed.length > 0)?.seq ?? null;
  const decisions = src.decisions();
  src.dispose();
  return { entries, posed, firstClosedSeq, decisions };
}

// The runs of the fold, each with the posings made while it was the page's latest run (from its start to the next
// run's start).
function posedPerRun(d: Drive): number[] {
  const spans = erRunSpans(d.entries);
  return spans.map((s, i) => {
    const end = spans[i + 1]?.startedSeq ?? Number.POSITIVE_INFINITY;
    return d.posed.filter((p) => p.seq > s.startedSeq && p.seq < end).length;
  });
}

const STREAMS = erStreamFiles();

describe("Evolution Readiness's situations reader (plan 023, unit EC9)", () => {
  it("is the reader the curriculum's rows name, with R-er-card and (plan 028 SI) the six nudge rows", () => {
    const situations = erCurriculum.situations as { readonly rows: unknown; readonly defaults: unknown } | undefined;
    expect(situations?.rows).toBe(ER_SITUATION_ROWS);
    expect(situations?.defaults).toBe(ER_SCAFFOLD_DEFAULTS);
    const rd = situationsReaderFor(ER_SITUATION_ROWS);
    expect(rd?.name).toBe("evolution-readiness");
    expect(rd?.rows.map((r) => [r.id, r.priority, r.card, r.check])).toEqual([
      ["R-er-card", 2, true, "moment"],
      // Plan 028, unit SI (was the one row above): the six nudge rows (their `check: "row"` is carried to the scheduler as "reach").
      ["R-er-revisit", 1, true, "reach"],
      ["R-er-suggest", 3, true, "reach"],
      ["R-er-display", 4, false, "reach"],
      ["R-er-control", 5, false, "reach"],
      ["R-er-first-run", 6, false, "reach"],
      ["R-er-question", 6, false, "reach"],
    ]);
    // Plan 028, unit AP2 (named edit; was `toContain("situations")`): the owner approved the nudges in round 2.
    expect(erCurriculum.drafts).not.toContain("situations");
  });

  it("its triggers: page entered; a run started, ended at a pause, started again at the resume, ended at the model's stop; cut by a load; a stance", () => {
    const rd = createErTriggerReader();
    const e = (seq: number, x: Record<string, unknown>) => ({ seq, at: seq, rung: "a1p3", ...x }) as unknown as EvidenceEntry;
    const ev = (seq: number, name: string, data: unknown = {}) => e(seq, { kind: "student-event", name, data, actor: "student" });
    expect(rd.readAll(e(1, { kind: "rung", enteredRung: "a1p3" })).map((f) => f.trigger)).toEqual(["page-entered"]);
    expect(rd.readAll(ev(2, "ModelStarted")).map((f) => f.trigger)).toEqual(["run-started"]);
    expect(rd.readAll(ev(3, "ModelStopped", { by: "student" })).map((f) => f.trigger)).toEqual(["run-ended"]);
    expect(rd.readAll(ev(4, "ModelStarted")).map((f) => f.trigger)).toEqual(["run-started"]);
    expect(rd.readAll(ev(5, "ModelStopped", { by: "model" })).map((f) => f.trigger)).toEqual(["run-ended"]);
    expect(rd.readAll(ev(6, "ModelStarted")).map((f) => f.trigger)).toEqual(["run-started"]);
    expect(rd.readAll(ev(7, "ModelLoaded", { model: "x" })).map((f) => f.trigger)).toEqual(["run-cut"]);
    expect(rd.readAll(e(8, { kind: "statement", statementId: "ST-E-001", posedSeq: 2, response: "agree" })).map((f) => f.trigger)).toEqual(["stance-given"]);
  });

  it("every one of the 21 curriculum pages has a stream", () => {
    expect([...new Set(STREAMS.map((s) => s.page))].sort()).toEqual([...ER_CURRICULUM_PAGE_IDS].sort());
  });

  for (const page of ER_CURRICULUM_PAGE_IDS) {
    const mine = STREAMS.filter((s) => s.page === page);
    for (const s of mine) {
      it(`${page} (${s.file}): at least one statement posed after the first closed run and none before it; at most one per run; only the page's statements`, () => {
        const d = drive(page, streamEvents(s.text));
        expect(d.firstClosedSeq, "the stream closes a run").not.toBeNull();
        expect(d.posed.length, JSON.stringify(d.decisions.map((x) => [x.outcome, x.claim, x.result]))).toBeGreaterThanOrEqual(1);
        for (const p of d.posed) expect(p.seq, p.id).toBeGreaterThan(d.firstClosedSeq!);
        for (const n of posedPerRun(d)) expect(n).toBeLessThanOrEqual(ER_SCAFFOLD_DEFAULTS.d4.maxCards);
        for (const p of d.posed) expect(PAGES_OF.get(p.id) ?? [], p.id).toContain(page);
      });
    }
  }

  it("a10p5 with a written question whose confirmed variables are [\"removed\"]: the first statement posed is a claim whose causes have `removed` (ST-E-049), where with no question it is the map's first (ST-E-047)", () => {
    const s = STREAMS.find((x) => x.page === "a10p5")!;
    const plain = drive("a10p5", streamEvents(s.text));
    expect(plain.posed[0]?.id).toBe("ST-E-047");
    const asked = drive("a10p5", streamEvents(s.text), (r) => {
      r.append({ kind: "question-set", source: "written", activity: null, text: "What happens when a kind is taken away?", variables: ["removed"] } as never);
    });
    expect(asked.posed[0]?.id).toBe("ST-E-049");
    expect(CAUSES_OF.get(asked.posed[0]!.id)).toContain("removed");
  });

  // The plan's line names `foxes`; no claim of the map has `foxes` among its causes (claims-evo.json, EC5), and a10p5's
  // model (super-model-no-foxes) has no foxes. Measured and reported as not met (docs/completion/023-EC9.md). The
  // reading is shown with `foxes` here: the relevant claims are none, so the map's order stands.
  it("a10p5 with variables [\"foxes\"]: no claim of the map has foxes among its causes, so no claim is relevant and the order is the map's", () => {
    expect(EVO_CLAIM_MAP.claims.filter((c) => c.causes.includes("foxes"))).toEqual([]);
    const q = [{ seq: 1, at: 1, rung: "a10p5", kind: "question-set", source: "written", activity: null, text: "What do foxes do?", variables: ["foxes"] }] as unknown as EvidenceEntry[];
    expect(erRelevantClaims(q, "a10p5", 2)).toEqual([]);
    expect(erCardOrder(q, "a10p5", 2)).toEqual(erPageClaims("a10p5"));
  });

  // Plan 028, unit SQ (docs/completion/028-SQ.md; was plan 028 QK's "a chosen question (i3) puts its investigation's
  // statements first", pages a6p2 … a9p4, and before that "a103", BG39): the question's activity is the real activity.
  it("a chosen question (a6) puts its activity's statements first on an open page", () => {
    const q = [{ seq: 1, at: 1, rung: "a10p8", kind: "question-set", source: "chosen", activity: "a6", text: "x" }] as unknown as EvidenceEntry[];
    const rel = erRelevantClaims(q, "a10p8", 2)!;
    expect(rel.length).toBeGreaterThan(0);
    for (const id of rel) expect((PAGES_OF.get(id) ?? []).some((p) => ["a6p2", "a6p4"].includes(p)), id).toBe(true);
  });

  // Plan 028, unit QK: a record written before QK names "a103"; it still parses (a<n>) but names no activity of the
  // questions, so no claim is relevant by it and the map's order stands. Plan 028, unit SQ: the same for a record written
  // between QK and SQ, which names an investigation ("i3"; evidence/question.ts now refuses i<n> in a new entry again).
  for (const old of ["a103", "i3"]) {
    it(`a chosen question recorded as ${old} names no activity of the questions: null, the map's order`, () => {
      const q = [{ seq: 1, at: 1, rung: "a10p8", kind: "question-set", source: "chosen", activity: old, text: null }] as unknown as EvidenceEntry[];
      expect(erRelevantClaims(q, "a10p8", 2)).toBeNull();
      expect(erCardOrder(q, "a10p8", 2)).toEqual(erPageClaims("a10p8"));
    });
  }
});

// Measured, not a gate (docs/completion/023-EC9.md, "Not verified"): the live card (features/flood-statement.ts
// `floodPoseProblem` with the face's members) refuses a statement until a run has COMPLETED by the adapter's run
// lifecycle (plan 022 ER3: a pause does not complete a run; plan 007 amendment 11). The reader closes a run at a pause
// (EC7's best guess EC7-2). On these streams the card this reader raises first comes before any completed run, and
// would be refused in the browser, on exactly the 14 streams EC7 listed with no completed run (023-EC7.md).
describe("the live card's completed-run rule against the reader's first card (measured)", () => {
  // Plan 028 RN / INT2 (the rename; was 14 of 24, 10 after, and the list in the old ids): the dropped pages' two
  // streams are gone and the new pages a3p2 and a10p9 carry copies of their twins' streams (both before a completed
  // run), so 16 of 24; the list is in the new names' order.
  it("the first card of 16 of the 24 streams comes before any run has completed (ER3); 8 after", () => {
    const before: string[] = [];
    for (const s of STREAMS) {
      const d = drive(s.page, streamEvents(s.text));
      const upTo = d.entries.filter((e) => e.seq < d.posed[0]!.seq);
      if (deriveRunCores(upTo, erRunLifecycle).length === 0) before.push(s.file.replace(/\.jsonl$/, ""));
    }
    expect(before).toEqual([
      "a10p5-remove-the-hawks",
      "a10p8-add-then-remove-foxes",
      "a10p9-add-then-remove-foxes",
      "a1p3-all-seeds-used",
      "a1p3-first-box-then-right-box",
      "a1p4-graph-after-run",
      "a2p2-winter-and-seeds",
      "a2p7-six-young-two-wilted",
      "a3p2-six-young-two-wilted",
      "a3p5-spread-across-field",
      "a4p2-one-light-field",
      "a5p2-carry-wilted-plants",
      "a7p5-three-grasses",
      "a8p4-build-dam",
      "a8p6-remove-dam",
      "a9p5-snow-melts",
    ]);
  });
});
