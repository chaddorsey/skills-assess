// Plan 033, unit M1 (docs/completion/033-M1.md): the family and finer targets.
//  - the catalog's family moves: a sign and a triad on Wildfire a2p3 and on Flood a2p1, approved ids, approved words;
//  - `familyWhyNot`: each only on its page, at its boundary, with its evidence, with enough siblings, once;
//  - the selector: a rule's move and a question come before a family move;
//  - live, with the real record and coordinator and a fake family: shown once after the settle time through the
//    family port; refused without the family; never two presenters for one opportunity; withdrawn on a new run
//    (before it is shown, and after); a pick is journalled as that it happened;
//  - Flood's two reviewed gestures staged through `attend`, once, and let go;
//  - the target registry: what resolves, what is reported absent and why.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { FLOOD_TRIADS, INTRO_STATEMENTS, INTRO_TRIADS, INTERACTION_SCHEMA, type EvidenceEntry, type GuidanceSession, type JournalHeader, type JournalRow } from "@hazbot/contracts";
import { DEFAULT_ZONE, RESULTS, SPARK_A, SPARK_B, endPayload, startPayload } from "../../../../fixtures/wildfire-model/engine/generate";
import { approvedSignWords } from "../actions/sign-words";
import { createRecord } from "../evidence/record";
import { createMemoryStore } from "../evidence/store";
import { mountGuidance } from "../features/guidance";
import { readingFor } from "./adapters/index";
import { GUIDANCE_CATALOG_DIGEST } from "./catalog";
import { createCoordinator } from "./coordinator";
import { ATTEND_MS, SETTLE_MS, attendOf, createDeliverer, nativeOf, type DeliveryPorts } from "./delivery";
import { FAMILY_MOVES, familyMoveById, familyMoveOfMove, familyMovesFor, familyWhyNot, showMove, signWordsOf, signsFor, type FamilySign } from "./family-moves";
import { createMemorySink } from "./journal";
import { resolveGuidance } from "./mode";
import { detect } from "./opportunities";
import { withPageTargets } from "../features/page-anchors";
import { GUIDANCE_PAGE_ANCHORS } from "./page-anchors";
import { readInvestigation, UI_AT_REST, type Investigation } from "./read";
import { selectLocal } from "./selection";
import { REALIZATION_TARGETS, resolveTarget, resolveTargets, targetById, targetsFor, type TargetPorts } from "./targets";

const FAMILY = ["chick", "crocodile", "rabbit"];
const MEDIUM_ZONE: readonly [string, string, string] = ["Plains", "Shrub", "Medium Drought"];
const CONTRAST = { zones: [DEFAULT_ZONE, MEDIUM_ZONE], sparks: [SPARK_A, SPARK_B] };
const flush = () => new Promise<void>((r) => setImmediate(r));
const PASS = () => ({ eligible: true, exclusions: [], wait: null, budgetLeft: 3 });

const fixture = (name: string): { sim: string; page: string; entries: EvidenceEntry[] } => JSON.parse(readFileSync(new URL(`../../../../fixtures/guidance/${name}.json`, import.meta.url), "utf8"));
function at(name: string, n: number, o: { family?: readonly string[]; owl?: boolean; goal?: boolean } = {}): Investigation {
  const fx = fixture(name);
  const r = readingFor(fx.sim)!;
  return readInvestigation(fx.entries.slice(0, n), {
    page: fx.page,
    adapter: r.adapter,
    capabilities: { ...r.capabilities, owl: o.owl === true, ...(o.family ? { family: o.family } : {}) },
    ...(o.goal ? { goal: { status: "confirmed" as const, kind: "causal" as const, focal: "drought", revision: "goal-1" } } : {}),
  });
}
const SIGN_W = familyMoveById("sign-w-a2p3-two-factors")!;
const TRIAD_W = familyMoveById("triad-w-a2p3-iw6")!;
const SIGN_F = familyMoveById("sign-f-a2p1-heavy-rain")!;
const TRIAD_F = familyMoveById("triad-f-a2p1-tr03")!;

describe("the catalog's family moves", () => {
  it("a sign and a triad on each of Wildfire a2p3 and Flood a2p1; ids approved in the product; words are the product's approved sign words", () => {
    expect(FAMILY_MOVES.map((m) => m.id)).toEqual(["sign-w-a2p3-two-factors", "triad-w-a2p3-iw6", "sign-f-a2p1-heavy-rain", "triad-f-a2p1-tr03"]);
    for (const m of FAMILY_MOVES) {
      expect(m.statements).toHaveLength(m.form === "sign" ? 1 : 3);
      expect(familyMoveOfMove(showMove(m.id))).toBe(m);
      expect(`pick:${showMove(m.id)}`).toMatch(/^pick:[a-z0-9-]+$/);
      // Exactly what the product's own table puts on a sign for that id (actions/sign-words.ts).
      for (const s of m.statements) expect(signWordsOf(s), s).not.toBeNull();
      // A dispute statement's words are exactly what the product's own table puts on a sign (actions/sign-words.ts);
      // an intro statement's are the approved intro statement's own words.
      for (const s of m.statements) expect(signWordsOf(s), s).toBe(approvedSignWords(s) ?? INTRO_STATEMENTS.find((r) => r.id === s)!.words);
    }
    // The triad is the product's row, sign for sign, not retired, with no proposal.
    const tr = FLOOD_TRIADS.find((t) => t.id === TRIAD_F.triad)!;
    expect(tr.retired).toBe(false);
    expect(tr.signs.map((s) => [s.ref, s.proposed])).toEqual(TRIAD_F.statements.map((s) => [s, false]));
    // Wildfire a2p3's triad is the approved intro triad IW-6 (the owner, 2026-12-18), sign for sign.
    expect(INTRO_TRIADS.find((t) => t.id === TRIAD_W.triad)).toMatchObject({ status: "APPROVED", pages: ["a2p3"], signs: [...TRIAD_W.statements] });
    // An intro-only statement is never a lone sign.
    expect(FAMILY_MOVES.filter((m) => m.form === "sign").every((m) => !INTRO_STATEMENTS.some((r) => r.id === m.statements[0]))).toBe(true);
    expect(signWordsOf("ST-NO-999")).toBeNull();
    expect(familyMoveOfMove("glance-graph-tab")).toBeNull();
  });

  it("signsFor: sibling i holds statement i; never fewer signs than the triad has", () => {
    expect(signsFor(TRIAD_F, FAMILY)!.map((s) => [s.sibling, s.idea])).toEqual([["chick", "ST-F-008"], ["crocodile", "ST-F-005"], ["rabbit", "ST-F-006"]]);
    expect(signsFor(TRIAD_F, ["chick", "rabbit"])).toBeNull();
    expect(signsFor(SIGN_W, ["rabbit"])).toEqual([{ sibling: "rabbit", idea: "ST-W-005", text: signWordsOf("ST-W-005") }]);
  });
});

describe("familyWhyNot: offered only at its boundary, with its evidence, with the family", () => {
  it("Wildfire a2p3: the triad at a run's end with no claim yet; the sign only once the contrast under study has been looked at on the graph", () => {
    // wildfire-a2p3-base: a drought contrast, run ended, graph not looked at.
    const base = at("wildfire-a2p3-base", 99, { family: FAMILY, goal: true });
    expect(base.boundary.kind).toBe("run-end");
    expect(familyWhyNot(SIGN_W, base, [])).toBe("missing:graph-inspected");
    // wildfire-a2p3-inspected: the same with the graph looked at.
    const seen = at("wildfire-a2p3-inspected", 99, { family: FAMILY, goal: true });
    expect(familyWhyNot(SIGN_W, seen, [])).toBeNull();
    // No stated goal: the contrast is not known to be the one under study.
    expect(familyWhyNot(SIGN_W, at("wildfire-a2p3-inspected", 99, { family: FAMILY }), [])).toBe("missing:focal-contrast");
    // While the run is still going (no run-end boundary yet): not offered.
    const fx = fixture("wildfire-a2p3-inspected");
    const during = at("wildfire-a2p3-inspected", fx.entries.length - 1, { family: FAMILY, goal: true });
    expect(during.boundary.kind).not.toBe("run-end");
    expect(familyWhyNot(SIGN_W, during, [])).toBe("another-boundary");
    // Once shown this visit, or once its statement has been on any sign: not again.
    expect(familyWhyNot(SIGN_W, seen, [SIGN_W.id])).toBe("already-shown");
    expect(familyWhyNot(SIGN_W, { ...seen, signsShown: ["ST-W-005"] }, [])).toBe("statement-already-on-a-sign");
    // Another page, and Flood's moves on Wildfire: never.
    expect(familyWhyNot(SIGN_W, { ...seen, page: "a2p4" }, [])).toBe("another-page");
    expect(familyWhyNot(TRIAD_F, seen, [])).toBe("another-page");
    expect(familyMovesFor(base, []).map((m) => m.id)).toEqual(["triad-w-a2p3-iw6"]);
    expect(familyMovesFor(seen, []).map((m) => m.id)).toEqual(["sign-w-a2p3-two-factors", "triad-w-a2p3-iw6"]);
    // The triad: not while a run is going; not once a claim is committed; not once one of its ideas has been on a sign.
    expect(familyWhyNot(TRIAD_W, base, [])).toBeNull();
    expect(familyWhyNot(TRIAD_W, during, [])).toBe("another-boundary");
    expect(familyWhyNot(TRIAD_W, { ...base, claims: [{ id: "claim-1", versionSeq: 9, versions: 1, committed: true, removed: false, page: "a2p3", citedRuns: [], citedItems: [] }] }, [])).toBe("missing:no-claim");
    expect(familyWhyNot(TRIAD_W, { ...base, signsShown: ["ST-W-001"] }, [])).toBe("statement-already-on-a-sign");
    expect(familyWhyNot(TRIAD_W, at("wildfire-a2p3-base", 99, { family: ["chick", "rabbit"], goal: true }), [])).toBe("family-too-small");
  });

  it("Flood a2p1: the triad at a run's end before any claim; the sign at a claim commit with two runs", () => {
    // flood-storyboard-cite: entries 1..8 end at the second run's end (no claim yet); entry 11 is the claim.
    const runEnd = at("flood-storyboard-cite", 8, { family: FAMILY });
    expect(runEnd.boundary.kind).toBe("run-end");
    expect(familyWhyNot(TRIAD_F, runEnd, [])).toBeNull();
    expect(familyWhyNot(SIGN_F, runEnd, [])).toBe("another-boundary");
    const committed = at("flood-storyboard-cite", 11, { family: FAMILY });
    expect(committed.boundary.kind).toBe("claim-commit");
    expect(familyWhyNot(SIGN_F, committed, [])).toBeNull();
    expect(familyWhyNot(TRIAD_F, committed, [])).toBe("another-boundary");
    // One run only: the sign's evidence is missing, and it says which.
    expect(familyWhyNot(SIGN_F, { ...committed, runs: committed.runs.slice(0, 1) }, [])).toBe("missing:runs-2");
    // A claim already committed: the triad's "no claim yet" no longer holds, at whatever run end comes next.
    expect(familyWhyNot(TRIAD_F, { ...committed, boundary: { kind: "run-end", seq: 8 } }, [])).toBe("missing:no-claim");
    // The story's review is neither move's boundary.
    const story = at("flood-storyboard-cite", 99, { family: FAMILY });
    expect(story.boundary.kind).toBe("story-review");
    expect(familyMovesFor(story, [])).toEqual([]);
    expect(familyMovesFor(runEnd, []).map((m) => m.id)).toEqual(["triad-f-a2p1-tr03"]);
    expect(familyMovesFor(committed, []).map((m) => m.id)).toEqual(["sign-f-a2p1-heavy-rain"]);
  });

  it("refused without the family on the page, and with a family too small for a triad", () => {
    const none = at("flood-storyboard-cite", 8);
    expect(familyWhyNot(TRIAD_F, none, [])).toBe("no-family");
    expect(familyWhyNot(SIGN_W, at("wildfire-a2p3-inspected", 99, { goal: true }), [])).toBe("no-family");
    expect(familyMovesFor(none, [])).toEqual([]);
    expect(familyWhyNot(TRIAD_F, at("flood-storyboard-cite", 8, { family: ["chick", "rabbit"] }), [])).toBe("family-too-small");
    // One sibling is enough for a sign.
    expect(familyWhyNot(SIGN_W, at("wildfire-a2p3-inspected", 99, { family: ["rabbit"], goal: true }), [])).toBeNull();
  });

  it("the selector: a rule's move first, then a question, then a family move; none without leave", () => {
    const base = at("wildfire-a2p3-base", 99, { family: FAMILY, goal: true });
    // The inspect rule finds something: its wordless move is the pick, and no family move.
    const ruled = selectLocal(base, detect(base), PASS, undefined, { shown: [] });
    expect(ruled.code).toBe("pick:glance-graph-tab");
    expect(ruled.family ?? null).toBeNull();
    // Looked at, with the owl: the question. Without the owl: the sign.
    const seenOwl = at("wildfire-a2p3-inspected", 99, { family: FAMILY, goal: true, owl: true });
    expect(selectLocal(seenOwl, detect(seenOwl), PASS, { asked: [], drafts: true }, { shown: [] }).code).toBe("pick:ask-owl-q-w-a2p3-difference");
    const seen = at("wildfire-a2p3-inspected", 99, { family: FAMILY, goal: true });
    const d = selectLocal(seen, detect(seen), PASS, { asked: [], drafts: true }, { shown: [] });
    expect(d.code).toBe("pick:show-sign-w-a2p3-two-factors");
    expect(d.family?.id).toBe("sign-w-a2p3-two-factors");
    expect(d.offer.offered.map((x) => x.move)).toEqual(["wait", "show-sign-w-a2p3-two-factors"]);
    expect(d.nto).toBeNull();
    // Flood, at a run's end before any claim: the triad.
    const flood = at("flood-storyboard-cite", 8, { family: FAMILY });
    expect(selectLocal(flood, detect(flood), PASS, undefined, { shown: [] }).code).toBe("pick:show-triad-f-a2p1-tr03");
    // Without the family context the selector is exactly as it was.
    expect(selectLocal(seen, detect(seen), PASS).code).toBe("wait:already-inspected");
    // The hard checks apply to a family move as to any move.
    expect(selectLocal(seen, detect(seen), () => ({ eligible: false, exclusions: ["student-quiet"], wait: "quiet", budgetLeft: 3 }), undefined, { shown: [] }).code).toBe("wait:quiet");
  });
});

// ---- Live: the real record and coordinator, a fake family ----------------------------------------------------------------

function world(o: { family?: readonly string[] | null; showPort?: boolean; refuse?: boolean; search?: string } = {}) {
  let t = 1_795_154_100_000;
  const timers: { id: number; at: number; fn: () => void }[] = [];
  let nextId = 0;
  const schedule = (fn: () => void, ms: number) => {
    const id = nextId++;
    timers.push({ id, at: t + ms, fn });
    return () => {
      const i = timers.findIndex((x) => x.id === id);
      if (i >= 0) timers.splice(i, 1);
    };
  };
  const advance = async (ms: number) => {
    const end = t + ms;
    await flush();
    for (;;) {
      timers.sort((a, b) => a.at - b.at || a.id - b.id);
      const next = timers[0];
      if (!next || next.at > end) break;
      timers.shift();
      t = next.at;
      next.fn();
      await flush();
    }
    t = end;
    await flush();
  };
  const record = createRecord({ store: createMemoryStore(), now: () => t, sessionId: "m1-test" });
  record.setRung("a2p3");
  const ev = (name: string, data?: unknown) => record.appendStreamEvent({ name, data, at: t })!;
  const shows: { signs: readonly FamilySign[]; seq: number }[] = [];
  const left: string[][] = [];
  const asks: string[] = [];
  const bounded: string[] = [];
  const family = o.family === null ? undefined : (o.family ?? FAMILY);
  const search = o.search ?? "?page=a2p3&guidance=local&family=1&guidance-goal=causal:drought";
  const resolved = resolveGuidance(search);
  const session: GuidanceSession = { ...resolved.session, delivery: true };
  const debug: Record<string, unknown> = {};
  const handle = mountGuidance({
    record,
    sim: "wildfire-model",
    page: "a2p3",
    resolved: { ...resolved, session },
    debug,
    search,
    owl: search.includes("owl=1"),
    ...(family ? { family } : {}),
    delivery: {
      startBounded: (intent) => {
        bounded.push(intent.target);
        return { ok: false, reason: "invalid-request", detail: "no engine in this test" };
      },
      cancelBounded: () => false,
      schedule,
      now: () => t,
      askOwl: async (q) => {
        const e = record.append({ kind: "action-dispatched", source: "rules", action: { type: "owlAsk", presenter: "sibling", text: q.text } });
        asks.push(q.text);
        return { ok: true, seq: e.seq };
      },
      ...(o.showPort === false
        ? {}
        : {
            showSigns: async (signs: readonly FamilySign[]) => {
              if (o.refuse) return { ok: false as const, reason: "realise-refused" };
              // As the page's gate does: the siblings enter, then ONE showSigns is recorded, and its seq is the showing's.
              record.append({ kind: "action-dispatched", source: "rules", action: { type: "familyEnter", siblings: signs.map((s) => s.sibling) as never } });
              const e = record.append({ kind: "action-dispatched", source: "rules", action: { type: "showSigns", presenter: "sibling", signs: signs as never, layout: "stagger" } });
              shows.push({ signs, seq: e.seq });
              return { ok: true as const, seq: e.seq };
            },
            dismissSigns: (siblings: readonly string[]) => void left.push([...siblings]),
          }),
    },
  });
  const run = async (start = CONTRAST) => {
    ev("SimulationStarted", startPayload(start));
    await advance(30_000);
    ev("SimulationEnded", endPayload([RESULTS.FLAT_1, RESULTS.MEDIUM]));
    await flush();
  };
  // A drought contrast, run to its end, the gesture's settle time let pass, then the student opens the graph.
  const contrastLookedAt = async () => {
    await run();
    await advance(SETTLE_MS + 100);
    ev("ChartTabShown");
    await flush();
  };
  const rows = (): readonly JournalRow[] => handle.sink.rows();
  const codes = () => rows().flatMap((r) => (r.payload.type === "decision" ? [r.payload.code] : r.payload.type === "withdrawal" ? [`withdrawn ${r.payload.code}`] : []));
  const of = <T extends JournalRow["payload"]["type"]>(type: T) => rows().filter((r) => r.payload.type === type) as (JournalRow & { payload: Extract<JournalRow["payload"], { type: T }> })[];
  const pick = (seq: number, sibling: string, idea: string) => record.append({ kind: "sign-pick", actor: "student", sibling: sibling as never, slot: 0, idea, text: "x", shownSeq: seq } as never);
  return { record, ev, advance, run, contrastLookedAt, shows, left, asks, bounded, rows, codes, of, pick, handle, status: () => (debug.guidance as { status(): Record<string, unknown> }).status() };
}
const SIGN_CODE = "pick:show-sign-w-a2p3-two-factors";

describe("Wildfire a2p3, live: the sign through the family", () => {
  it("after a drought contrast the student has looked at, one sibling holds the approved rival idea, once; a pick is journalled and the sibling leaves", async () => {
    const w = world();
    await w.run();
    // The rule's wordless move is the pick first (this session does not deliver gestures: planned and released).
    expect(w.codes()).toContain("pick:glance-graph-tab");
    await w.advance(SETTLE_MS + 100);
    expect(w.shows).toEqual([]);
    w.ev("ChartTabShown");
    await flush();
    expect(w.codes()).toContain(SIGN_CODE);
    expect(w.shows).toEqual([]);
    await w.advance(25_000);
    expect(w.shows).toHaveLength(1);
    expect(w.shows[0]!.signs).toEqual([{ sibling: "chick", idea: "ST-W-005", text: signWordsOf("ST-W-005") }]);
    const delivery = w.of("delivery");
    expect(delivery).toHaveLength(1);
    expect(delivery[0]!.payload).toMatchObject({ realization: "show-sign-w-a2p3-two-factors", presenter: "sibling", target: "family-signs", render: "unknown", nativeSeq: w.shows[0]!.seq });
    // The journal names the move by id and never carries the sign's words.
    expect(JSON.stringify(w.rows())).not.toContain(w.shows[0]!.signs[0]!.text);
    const p = w.pick(w.shows[0]!.seq, "chick", "ST-W-005");
    await flush();
    expect(w.of("learner").map((r) => r.payload)).toEqual([{ type: "learner", actor: "student", relation: "on-target", seq: p.seq, what: "sign-pick" }]);
    expect(w.of("closure").map((r) => r.payload.cause)).toEqual(["student-acted"]);
    expect(w.left).toEqual([["chick"]]);
    // The sign never again in this visit, however many such runs follow. With no claim yet, the next such moment
    // brings the page's triad (once), and after that nothing.
    for (let i = 0; i < 3; i++) {
      await w.advance(25_000);
      w.ev("SimulationRestarted");
      await w.contrastLookedAt();
      await w.advance(60_000);
    }
    expect(w.shows.map((s) => s.signs.map((x) => x.idea))).toEqual([["ST-W-005"], ["ST-W-001", "ST-WI-005", "ST-WI-006"]]);
    expect(w.shows[1]!.signs).toEqual(signsFor(TRIAD_W, FAMILY));
  });

  it("refused without the family: a page with no family never picks one; a family whose port is missing releases and shows nothing in its place", async () => {
    const none = world({ family: null, search: "?page=a2p3&guidance=local&guidance-goal=causal:drought" });
    await none.contrastLookedAt();
    await none.advance(60_000);
    expect(none.codes().some((c) => c.includes("show-"))).toBe(false);
    expect(none.shows).toEqual([]);
    // The reading says there is a family, and the page gives no way to show signs (as when the family failed to load).
    const w = world({ showPort: false });
    await w.contrastLookedAt();
    await w.advance(25_000);
    expect(w.codes()).toContain(SIGN_CODE);
    expect(w.status().released).toEqual(["gesture-not-delivered-here", "no-family-on-this-page"]);
    expect(w.of("delivery")).toEqual([]);
    expect(w.asks).toEqual([]);
    expect(w.bounded).toEqual([]);
    // The sign's reservation was given back (held, then released), and it is not retried for that state.
    const opp = w.rows().find((r) => r.payload.type === "decision" && r.payload.code === SIGN_CODE)!.opportunityId;
    expect(w.of("reservation").filter((r) => r.opportunityId === opp).map((r) => r.payload.held)).toEqual([true, false]);
    await w.advance(120_000);
    expect(w.of("delivery")).toEqual([]);
  });

  it("never two presenters for one opportunity: a refused showing is not replaced, and while a sign is up nothing else is shown", async () => {
    const refused = world({ refuse: true, search: "?page=a2p3&guidance=local&family=1&owl=1&guidance-goal=causal:drought" });
    await refused.contrastLookedAt();
    await refused.advance(25_000);
    // With the owl the question comes first; answer it away, then the next such run brings the second question, and so on:
    // what matters here is that NO opportunity ever has two deliveries, and a refused sign is replaced by nothing.
    const w = world({ refuse: true });
    await w.contrastLookedAt();
    await w.advance(25_000);
    expect(w.codes()).toContain(SIGN_CODE);
    expect(w.status().released).toContain("family-refused");
    expect(w.of("delivery")).toEqual([]);
    expect(w.asks).toEqual([]);
    expect(w.bounded).toEqual([]);

    const up = world();
    await up.contrastLookedAt();
    await up.advance(25_000);
    expect(up.shows).toHaveLength(1);
    // The sign is still up. The student commits a claim: a new boundary, decided while it is up.
    up.record.append({ kind: "thinking", box: "think", version: 1, previousSeq: null, text: "SYNTHETIC CLAIM", because: "", frame: null, evidence: [], ideaSource: "student", claim: "claim-1", form: "claim", kept: false } as never);
    await up.advance(60_000);
    expect(up.asks).toEqual([]);
    expect(up.shows).toHaveLength(1);
    expect(up.of("eligibility").some((r) => r.payload.exclusions.includes("busy-family-signs"))).toBe(true);
    for (const world_ of [refused, w, up]) {
      const byOpp = new Map<string, Set<string>>();
      for (const r of world_.of("delivery")) byOpp.set(r.opportunityId, (byOpp.get(r.opportunityId) ?? new Set()).add(r.payload.presenter));
      for (const [opp, presenters] of byOpp) {
        expect(presenters.size, opp).toBe(1);
        expect(world_.of("delivery").filter((r) => r.opportunityId === opp), opp).toHaveLength(1);
      }
    }
  });

  it("withdrawn on a new run: before the settle time nothing is shown; after it, the sign comes down and the episode closes withdrawn", async () => {
    const early = world();
    await early.contrastLookedAt();
    expect(early.codes()).toContain(SIGN_CODE);
    early.ev("SimulationRestarted");
    early.ev("SimulationStarted", startPayload(CONTRAST));
    await early.advance(SETTLE_MS + 100);
    expect(early.shows).toEqual([]);
    expect(early.codes()).toContain("withdrawn cancel:new-run");
    const opp = early.rows().find((r) => r.payload.type === "decision" && r.payload.code === SIGN_CODE)!.opportunityId;
    expect(early.of("reservation").filter((r) => r.opportunityId === opp)).toEqual([]);
    expect(early.of("delivery")).toEqual([]);

    const late = world();
    await late.contrastLookedAt();
    await late.advance(25_000);
    expect(late.shows).toHaveLength(1);
    late.ev("SimulationRestarted");
    late.ev("SimulationStarted", startPayload(CONTRAST));
    await flush();
    expect(late.of("closure").map((r) => r.payload.cause)).toEqual(["withdrawn"]);
    expect(late.left).toEqual([["chick"]]);
    expect(late.of("learner")).toEqual([]);
  });

  it("the off switch takes down only what guidance put up", async () => {
    const w = world();
    await w.contrastLookedAt();
    await w.advance(25_000);
    expect(w.shows).toHaveLength(1);
    w.handle.dispose();
    expect(w.left).toEqual([["chick"]]);
  });
});

// ---- Flood's two reviewed gestures, through `attend` -----------------------------------------------------------------------

function floodWorld(name: string, attendOk = true, o: { family?: readonly string[]; through?: number } = {}) {
  const fx0 = fixture(name);
  const fx = { ...fx0, entries: o.through ? fx0.entries.slice(0, o.through) : fx0.entries };
  const r = readingFor(fx.sim)!;
  const session: GuidanceSession = { ...resolveGuidance("?guidance=local").session, delivery: true, catalogDigest: GUIDANCE_CATALOG_DIGEST };
  const header: JournalHeader = { schema: INTERACTION_SCHEMA, generation: "gen-m1", visit: "visit-1", build: "test", sim: fx.sim, task: fx.page, session, clock: "fake", observation: { renderCallbacks: "none" } };
  const sink = createMemorySink(header);
  const coordinator = createCoordinator({ sink, session, adapter: r.adapter, page: fx.page, capabilities: { ...r.capabilities, ...(o.family ? { family: o.family } : {}) }, family: o.family !== undefined });
  const shows: (readonly FamilySign[])[] = [];
  const left: string[][] = [];
  let n = fx.entries.length;
  const extra: EvidenceEntry[] = [];
  const timers: (() => void)[] = [];
  const attends: string[] = [];
  let released = 0;
  const prefix = () => [...fx.entries.slice(0, n), ...extra];
  const step = () => ({ prefix: prefix(), ui: UI_AT_REST, goal: null, elapsedMs: (prefix().at(-1)!.at ?? 0) - fx.entries[0]!.at });
  const ports: DeliveryPorts = {
    startBounded: () => ({ ok: false, reason: "invalid-request", detail: "Flood has no ladder" }),
    cancelBounded: () => false,
    schedule: (fn) => {
      timers.push(fn);
      return () => void timers.splice(timers.indexOf(fn), 1);
    },
    attend: async (anchor) => {
      attends.push(anchor);
      return attendOk ? { ok: true as const, seq: prefix().at(-1)!.seq } : { ok: false as const, reason: "anchor-not-found" };
    },
    release: () => void released++,
    showSigns: async (signs) => {
      shows.push(signs);
      return { ok: true as const, seq: prefix().at(-1)!.seq };
    },
    dismissSigns: (siblings) => void left.push([...siblings]),
  };
  const deliverer = createDeliverer({ coordinator, sink, sim: fx.sim, ports, step, page: fx.page, delivers: { native: true, questions: false, family: o.family !== undefined }, ...(o.family ? { family: o.family } : {}) });
  const decide = () => deliverer.decided(coordinator.decide(step()));
  const fire = async () => {
    const fn = timers.shift();
    fn?.();
    await flush();
  };
  const add = (e: Record<string, unknown>) => {
    const last = prefix().at(-1)!;
    const entry = { seq: last.seq + 1, at: last.at + 1000, rung: fx.page, ...e } as unknown as EvidenceEntry;
    extra.push(entry);
    deliverer.entry(entry, entry.at - fx.entries[0]!.at);
    return entry;
  };
  return { sink, deliverer, decide, fire, add, attends, shows, left, timers, released: () => released, cut: (k: number) => (n = k) };
}

describe("Flood a2p1: the triad through the family", () => {
  const causes = (w: ReturnType<typeof floodWorld>) => w.sink.rows().flatMap((r) => (r.payload.type === "closure" ? [r.payload.cause] : []));
  it("at the second run's end, before any claim: the approved triad, three siblings, the product's words; a pick closes it and they leave", async () => {
    const w = floodWorld("flood-storyboard-cite", true, { family: FAMILY, through: 8 });
    w.decide();
    expect(w.sink.rows().flatMap((r) => (r.payload.type === "decision" ? [r.payload.code] : []))).toEqual(["pick:show-triad-f-a2p1-tr03"]);
    expect(w.shows).toEqual([]);
    await w.fire();
    expect(w.shows).toEqual([signsFor(TRIAD_F, FAMILY)]);
    expect(w.shows[0]!.map((s) => s.text)).toEqual(["ST-F-008", "ST-F-005", "ST-F-006"].map((id) => approvedSignWords(id)));
    const delivery = w.sink.rows().filter((r) => r.payload.type === "delivery");
    expect(delivery.map((r) => r.payload)).toMatchObject([{ realization: "show-triad-f-a2p1-tr03", presenter: "sibling", target: "family-signs" }]);
    expect(w.deliverer.openShowings()).toHaveLength(1);
    const shownSeq = w.deliverer.openShowings()[0]!;
    w.add({ kind: "sign-pick", actor: "student", sibling: "crocodile", slot: 1, idea: "ST-F-005", text: "x", shownSeq });
    expect(causes(w)).toEqual(["student-acted"]);
    expect(w.left).toEqual([FAMILY]);
    expect(w.deliverer.openShowings()).toEqual([]);
  });

  it("withdrawn on a new run; and without the family on the page it is never picked", async () => {
    const w = floodWorld("flood-storyboard-cite", true, { family: FAMILY, through: 8 });
    w.decide();
    await w.fire();
    w.add({ kind: "student-event", name: "SimulationStarted", data: {}, actor: "student", causeSeq: null, assistance: "unaided", supportSeq: null });
    expect(causes(w)).toEqual(["withdrawn"]);
    expect(w.left).toEqual([FAMILY]);
    const none = floodWorld("flood-storyboard-cite", true, { through: 8 });
    none.decide();
    expect(none.sink.rows().flatMap((r) => (r.payload.type === "decision" ? [r.payload.code] : []))).toEqual(["wait:no-opportunity"]);
    expect(none.timers).toHaveLength(0);
  });
});

describe("Flood a2p1: the two reviewed gestures are staged, once, and let go", () => {
  it("the catalog's realizations: Wildfire's gesture rides the ladder; Flood's two attend to a place of our page that exists", () => {
    expect(nativeOf("glance-graph-tab", "wildfire-model")).toEqual({ target: "graph-tab", ceiling: 2 });
    expect(nativeOf("glance-evidence-shelf", "flooding-model")).toBeNull();
    expect(attendOf("glance-evidence-shelf", "flooding-model")).toEqual({ target: "saved-runs-shelf", anchor: "page:saved-runs" });
    expect(attendOf("glance-story-frames", "flooding-model")).toEqual({ target: "story-frames", anchor: "page:story-paper" });
    // Not for another simulation, not for a ladder gesture, not for a worded or unreviewed realization.
    expect(attendOf("glance-evidence-shelf", "wildfire-model")).toBeNull();
    expect(attendOf("glance-graph-tab", "wildfire-model")).toBeNull();
    expect(attendOf("ask-which-run-card", "flooding-model")).toBeNull();
    expect(attendOf("point-at-question", "flooding-model")).toBeNull();
    expect(Object.keys(GUIDANCE_PAGE_ANCHORS)).toEqual(["page:saved-runs", "page:story-paper"]);
  });

  it("indicate-evidence-shelf: Hazbot attends to the shelf once; after ATTEND_MS he lets go and the episode closes expired", async () => {
    const w = floodWorld("flood-storyboard-cite");
    w.decide();
    expect(w.timers).toHaveLength(1);
    await w.fire();
    expect(w.attends).toEqual(["page:saved-runs"]);
    const delivery = w.sink.rows().filter((r) => r.payload.type === "delivery");
    expect(delivery.map((r) => r.payload)).toEqual([{ type: "delivery", realization: "glance-evidence-shelf", presenter: "hazbot", target: "saved-runs-shelf", render: "unknown", step: null, nativeSeq: delivery[0]!.atSeq }]);
    expect(w.deliverer.attending()).toBe(true);
    expect(w.deliverer.delivered()).toBe(1);
    // The letting-go timer (ATTEND_MS) is the one left.
    expect(ATTEND_MS).toBe(19_000);
    expect(w.timers).toHaveLength(1);
    await w.fire();
    expect(w.released()).toBe(1);
    expect(w.deliverer.attending()).toBe(false);
    expect(w.sink.rows().filter((r) => r.payload.type === "closure").map((r) => (r.payload.type === "closure" ? r.payload.cause : ""))).toEqual(["expired"]);
    // Deciding again on the unchanged state writes nothing and stages nothing.
    w.decide();
    await flush();
    expect(w.attends).toHaveLength(1);
  });

  it("invite-frame-comparison: Hazbot attends to the story's paper; the student editing the story closes it on target", async () => {
    const w = floodWorld("flood-storyboard-synthesize");
    w.decide();
    await w.fire();
    expect(w.attends).toEqual(["page:story-paper"]);
    const e = w.add({ kind: "storyboard", curriculum: "geo-flood-678", op: "block-remove", block: "run-card-2" });
    expect(w.sink.rows().filter((r) => r.payload.type === "learner").map((r) => r.payload)).toEqual([{ type: "learner", actor: "student", relation: "on-target", seq: e.seq, what: "storyboard" }]);
    expect(w.sink.rows().filter((r) => r.payload.type === "closure").map((r) => (r.payload.type === "closure" ? r.payload.cause : ""))).toEqual(["student-acted"]);
    expect(w.released()).toBe(1);
    // The letting-go timer was cancelled with it.
    expect(w.timers).toHaveLength(0);
  });

  it("a new run withdraws the gesture; a refused attend releases the reservation and nothing else is tried", async () => {
    const w = floodWorld("flood-storyboard-cite");
    w.decide();
    await w.fire();
    w.add({ kind: "student-event", name: "SimulationStarted", data: {}, actor: "student", causeSeq: null, assistance: "unaided", supportSeq: null });
    expect(w.sink.rows().filter((r) => r.payload.type === "closure").map((r) => (r.payload.type === "closure" ? r.payload.cause : ""))).toEqual(["withdrawn"]);
    expect(w.released()).toBe(1);

    const refused = floodWorld("flood-storyboard-cite", false);
    refused.decide();
    await refused.fire();
    expect(refused.deliverer.refused()).toEqual(["attend-refused"]);
    expect(refused.sink.rows().filter((r) => r.payload.type === "delivery")).toEqual([]);
    expect(refused.sink.rows().filter((r) => r.payload.type === "reservation").map((r) => (r.payload.type === "reservation" ? r.payload.held : null))).toEqual([true, false]);
    expect(refused.deliverer.delivered()).toBe(0);
  });
});

// ---- The target registry ------------------------------------------------------------------------------------------------

const ports = (o: { anchors?: string[]; selectors?: string[]; lines?: string[] }): TargetPorts => ({
  anchor: (id) => (o.anchors ?? []).includes(id),
  element: (sel) => (o.selectors ?? []).includes(sel),
  graphLine: (series) => (o.lines ?? []).includes(series),
});

describe("the target registry", () => {
  it("Wildfire a2p3: the tab and Setup resolve to existing anchors; each zone's line to the graph; a zone's drought control has no anchor and is reported absent", () => {
    const inv = at("wildfire-a2p3-base", 99);
    expect(targetsFor(inv).map((t) => t.id)).toEqual(["graph-tab", "setup-button", "graph-line-zone1", "graph-line-zone2", "drought-zone1", "drought-zone2"]);
    const all = resolveTargets(inv, ports({ anchors: ["right-panel-tab", "terrain-button"], lines: ["zone1"] }));
    expect(all.map((t) => [t.id, t.resolved.present ? "present" : t.resolved.why])).toEqual([
      ["graph-tab", "present"],
      ["setup-button", "present"],
      ["graph-line-zone1", "present"],
      ["graph-line-zone2", "line-not-drawn"],
      ["drought-zone1", "no-anchor-for-a-zones-drought-control"],
      ["drought-zone2", "no-anchor-for-a-zones-drought-control"],
    ]);
    // The ladder's own targets are named where the ladder has one, so a bounded start can go there.
    expect(targetById(inv, "graph-tab")!.ladder).toBe("graph-tab");
    expect(targetById(inv, "graph-line-zone1")!.ladder).toBeUndefined();
    // A page that cannot be looked at: everything is absent, with the reason.
    expect(resolveTargets(inv, null).every((t) => !t.resolved.present)).toBe(true);
  });

  it("Flood a2p1: the shelf, the story's paper, each saved run and each frame, by the packet's aliases; a card that is not on the page is absent", () => {
    const inv = at("flood-storyboard-synthesize", 99);
    expect(targetsFor(inv).map((t) => t.id)).toEqual(["saved-runs-shelf", "story-frames", "saved-run:s1", "saved-run:s2", "story-frame:f1", "story-frame:f2", "story-frame:f3"]);
    const s1 = targetById(inv, "saved-run:s1")!;
    expect(s1.locator).toEqual({ by: "css", selector: '[data-testid="saved-card"][data-item="run:synthetic-g033:3"]' });
    expect(targetById(inv, "story-frame:f2")!.locator).toEqual({ by: "css", selector: '[data-block-id="run-card-1"]' });
    const here = ports({ selectors: ['[data-testid="saved-runs-shelf"]', '[data-testid="saved-card"][data-item="run:synthetic-g033:3"]'] });
    expect(resolveTarget(s1, here)).toEqual({ present: true });
    expect(resolveTarget(targetById(inv, "saved-run:s2")!, here)).toEqual({ present: false, why: "not-on-the-page" });
    expect(resolveTarget(targetById(inv, "story-frames")!, here)).toEqual({ present: false, why: "not-on-the-page" });
    expect(resolveTarget(targetById(inv, "saved-runs-shelf")!, here)).toEqual({ present: true });
    // Flood has no graph signal, and declares no graph target.
    expect(targetsFor(inv).some((t) => t.id.startsWith("graph"))).toBe(false);
    // The targets the reviewed gestures go to are all in the registry of their page.
    expect(REALIZATION_TARGETS).toEqual({ "glance-graph-tab": "graph-tab", "glance-setup-button": "setup-button", "glance-evidence-shelf": "saved-runs-shelf", "glance-story-frames": "story-frames" });
    expect(targetById(inv, REALIZATION_TARGETS["glance-evidence-shelf"]!)!.pageAnchor).toBe("page:saved-runs");
  });

  it("an id that cannot be put in a selector is never addressed", () => {
    const inv = at("flood-storyboard-synthesize", 99);
    const odd = { ...inv, shelf: [{ ...inv.shelf[0]!, item: 'x"] , body [x="' }] };
    expect(targetById(odd, "saved-run:s1")!.locator).toEqual({ by: "none", why: "saved-item-id-not-addressable" });
  });
});

describe("the page's vocabulary", () => {
  const vocabulary = { anchors: { "start-button": { by: "testId", testId: "start-button" } } } as never;
  it("gains the guidance page anchors only with a guidance mode; without one it is handed back untouched", () => {
    const without = withPageTargets(undefined, vocabulary, "?page=a2p1");
    expect(without).toEqual({ targets: undefined, refused: null });
    // A document in which nothing is found (this test has no DOM).
    const doc = { querySelector: () => null } as unknown as Document;
    const withMode = withPageTargets(undefined, vocabulary, "?page=a2p1&guidance=chooser", doc, false, false, false, true);
    expect(withMode.refused).toBeNull();
    expect(Object.keys(withMode.targets!.vocabulary.anchors)).toEqual(expect.arrayContaining(["start-button", "page:saved-runs", "page:story-paper"]));
    // Located on our page by the element that is already there; absent when it is not.
    expect(withMode.targets!.anchorRect("page:saved-runs")).toMatchObject({ found: false });
  });
});
