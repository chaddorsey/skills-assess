// Plan 033, unit M2 (docs/completion/033-M2.md): the menu, `move-choice.v1`.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { EvidenceEntry, GuidanceSession } from "@hazbot/contracts";
import { readingFor } from "./adapters/index";
import { GUIDANCE_CATALOG } from "./catalog";
import { signWordsOf } from "./family-moves";
import { foldHistory, type History } from "./history";
import { createMemorySink } from "./journal";
import { MENU_VERSION, WAIT_ID, menuFor, menuJson, type MenuContext } from "./menu";
import { questionById } from "./questions";
import { readInvestigation, UI_AT_REST, type Investigation, type UiState } from "./read";
import type { TargetPorts } from "./targets";
import { boundary, cut, decision, delivery, header, reservation } from "./testkit";

const FAMILY = ["chick", "crocodile", "rabbit"];
const SESSION: Pick<GuidanceSession, "allowancePerVisit" | "mode"> = { allowancePerVisit: 3, mode: "local" };
const EMPTY: History = foldHistory([], [], cut(0, 0));
const fixture = (name: string): { sim: string; page: string; entries: EvidenceEntry[] } => JSON.parse(readFileSync(new URL(`../../../../fixtures/guidance/${name}.json`, import.meta.url), "utf8"));
function at(name: string, n: number, o: { family?: readonly string[]; owl?: boolean; goal?: boolean; ui?: Partial<UiState> } = {}): Investigation {
  const fx = fixture(name);
  const r = readingFor(fx.sim)!;
  return readInvestigation(fx.entries.slice(0, n), {
    page: fx.page,
    adapter: r.adapter,
    ui: { ...UI_AT_REST, ...o.ui },
    capabilities: { ...r.capabilities, owl: o.owl === true, ...(o.family ? { family: o.family } : {}) },
    ...(o.goal ? { goal: { status: "confirmed" as const, kind: "causal" as const, focal: "drought", revision: "goal-1" } } : {}),
  });
}
// A page on which everything asked for is there.
const ALL_THERE: TargetPorts = { anchor: () => true, element: () => true, graphLine: () => true };
const ctx = (over: Partial<MenuContext> = {}): MenuContext => ({ request: "req-1", nowElapsedMs: 60_000, targets: ALL_THERE, drafts: true, ...over });
const moves = (r: ReturnType<typeof menuFor>): string[] => r.menu.options.map((o) => o.move);
const NTO_CODES = GUIDANCE_CATALOG.nto.codes.map((c) => c.id);

describe("move-choice.v1", () => {
  it("Wildfire, after a drought contrast: wait and the gesture; with the owl, the question too", () => {
    const plain = menuFor(at("wildfire-a2p3-base", 99, { goal: true }), EMPTY, SESSION, ctx());
    expect(plain.menu.version).toBe(MENU_VERSION);
    expect(moves(plain)).toEqual(["wait", "glance-graph-tab"]);
    const r = menuFor(at("wildfire-a2p3-base", 99, { goal: true, owl: true }), EMPTY, SESSION, ctx());
    expect(moves(r)).toEqual(["wait", "glance-graph-tab", "ask-owl-q-w-a2p3-difference"]);
    const [wait, gesture, question] = r.menu.options;
    expect(wait).toEqual({ id: WAIT_ID, move: "wait", presenter: "none", form: "wait", purpose: "Do nothing now and leave the learner to it.", target: null });
    expect(gesture).toMatchObject({ move: "glance-graph-tab", presenter: "hazbot", form: "gesture", target: "graph-tab" });
    expect(gesture!.purpose).toMatch(/Graph tab/);
    expect(gesture!.words).toBeUndefined();
    expect(question).toMatchObject({ move: "ask-owl-q-w-a2p3-difference", presenter: "owl", form: "question", target: null, words: [questionById("q-w-a2p3-difference")!.text] });
    // Each option id is opaque: it is not the move, and the host alone knows what it stands for.
    for (const o of r.menu.options.slice(1)) {
      expect(o.id).toMatch(/^o[a-z0-9]+$/);
      expect(o.id).not.toContain(o.move);
      expect(r.entries.get(o.id)!.move).toBe(o.move);
    }
    expect(r.entries.get(gesture!.id)).toEqual({ move: "glance-graph-tab", realization: "glance-graph-tab", form: "gesture", nto: null });
    expect(r.entries.has(WAIT_ID)).toBe(false);
    // The intended acts are beside the menu, in its order, and nowhere in it.
    expect(r.intended).toEqual([null, null, "PROMPTING_NEXT_STEP"]);
  });

  it("the menu is wider than the local selector's pick: with the family and the contrast looked at, the gesture, the question and the sign are all on it", () => {
    const r = menuFor(at("wildfire-a2p3-inspected", 99, { goal: true, owl: true, family: FAMILY }), EMPTY, SESSION, ctx());
    expect(moves(r)).toEqual(["wait", "glance-graph-tab", "ask-owl-q-w-a2p3-difference", "show-sign-w-a2p3-two-factors", "show-triad-w-a2p3-iw6"]);
    // The triad (no claim yet, a completed run): three siblings, the approved intro triad's three statements.
    expect(r.menu.options[4]).toMatchObject({ presenter: "siblings", form: "triad", target: null, words: ["ST-W-001", "ST-WI-005", "ST-WI-006"].map((id) => signWordsOf(id)) });
    const sign = r.menu.options[3]!;
    expect(sign).toMatchObject({ presenter: "sibling", form: "sign", target: null, words: [signWordsOf("ST-W-005")] });
    // The second question's words presuppose the first was asked: left off, with the reason.
    expect(r.omitted).toContainEqual({ id: "ask-owl-q-w-a2p3-moisture", reason: "missing:asked:q-w-a2p3-difference" });
  });

  it("two runs: the second gesture (toward Setup) joins; Flood at a story review: its two gestures and the question", () => {
    expect(moves(menuFor(at("wind-slope-isolation", 99, { goal: true }), EMPTY, SESSION, ctx()))).toEqual(["wait", "identify-extra-difference", "glance-graph-tab"]);
    const flood = menuFor(at("flood-storyboard-synthesize", 99, { owl: true, family: FAMILY }), EMPTY, SESSION, ctx());
    expect(moves(flood)).toEqual(["wait", "indicate-evidence-shelf", "invite-frame-comparison", "ask-owl-q-f-a2p1-combinations"]);
    expect(flood.menu.options.map((o) => [o.form, o.presenter, o.target])).toEqual([["wait", "none", null], ["gesture", "hazbot", "saved-runs-shelf"], ["gesture", "hazbot", "story-frames"], ["question", "owl", null]]);
    // Flood at a run's end before any claim, with the family: the triad, three siblings, the product's words.
    const runEnd = menuFor(at("flood-storyboard-cite", 8, { family: FAMILY }), EMPTY, SESSION, ctx());
    expect(moves(runEnd)).toEqual(["wait", "show-triad-f-a2p1-tr03"]);
    expect(runEnd.menu.options[1]).toMatchObject({ presenter: "siblings", form: "triad", words: ["ST-F-008", "ST-F-005", "ST-F-006"].map((id) => signWordsOf(id)) });
  });

  it("failed hard checks give a menu of wait alone, whichever check fails", () => {
    const base = { goal: true, owl: true, family: FAMILY };
    const cases: [string, Investigation, History, Pick<GuidanceSession, "allowancePerVisit" | "mode">, number][] = [
      ["student-quiet", at("wildfire-a2p3-base", 99, { ...base, ui: { quiet: true } }), EMPTY, SESSION, 60_000],
      ["editing", at("wildfire-a2p3-base", 99, { ...base, ui: { editing: false, busy: ["owl-question"] } }), EMPTY, SESSION, 60_000],
      ["background-tab", at("wildfire-a2p3-base", 99, { ...base, ui: { foreground: false } }), EMPTY, SESSION, 60_000],
      ["allowance-spent", at("wildfire-a2p3-base", 99, base), EMPTY, { allowancePerVisit: 0, mode: "local" }, 60_000],
    ];
    for (const [name, inv, history, session, now] of cases) {
      const r = menuFor(inv, history, session, ctx({ nowElapsedMs: now }));
      expect(r.hard.eligible, name).toBe(false);
      expect(moves(r), name).toEqual(["wait"]);
      expect(r.entries.size, name).toBe(0);
      expect(r.intended, name).toEqual([null]);
      // What would have been on it is named as left out, with the check.
      expect(r.omitted.some((x) => x.id === "glance-graph-tab" && x.reason.startsWith("hard-check:")), name).toBe(true);
    }
    // A run in progress, and the quiet interval after recent support.
    const fx = fixture("wildfire-a2p3-new-run");
    const running = at("wildfire-a2p3-new-run", fx.entries.length, base);
    expect(running.runOpen).toBe(true);
    expect(moves(menuFor(running, EMPTY, SESSION, ctx()))).toEqual(["wait"]);
    const inv = at("wildfire-a2p3-base", 99, base);
    const sink = createMemorySink(header());
    for (const d of [boundary(inv.throughSeq, 0), decision(inv.throughSeq, 1, "pick:glance-graph-tab"), reservation(inv.throughSeq), delivery(inv.throughSeq, "ep-1")]) sink.append(d);
    const recent = foldHistory(sink.rows(), fixture("wildfire-a2p3-base").entries, cut(inv.throughSeq, Number.MAX_SAFE_INTEGER));
    const soon = menuFor(inv, recent, SESSION, ctx({ nowElapsedMs: recent.lastSupport!.elapsedMs + 5_000 }));
    expect(soon.hard.exclusions).toContain("quiet-interval");
    expect(moves(soon)).toEqual(["wait"]);
    // No boundary at all (the run is still going, nothing has ended): wait alone, and nothing is even considered.
    const none = menuFor(at("wildfire-a2p3-base", 3, base), EMPTY, SESSION, ctx());
    expect(moves(none)).toEqual(["wait"]);
  });

  it("an option whose target or presenter is absent is not on it, and the menu says why beside it", () => {
    const inv = at("wildfire-a2p3-inspected", 99, { goal: true });
    // The Graph tab is not on the page: the gesture is left off.
    const noTab = menuFor(inv, EMPTY, SESSION, ctx({ targets: { anchor: (id) => id !== "right-panel-tab", element: () => true, graphLine: () => true } }));
    expect(moves(noTab)).toEqual(["wait"]);
    expect(noTab.omitted).toContainEqual({ id: "glance-graph-tab", reason: "target-absent:not-on-the-page" });
    // The page cannot be looked at: every targeted option is off.
    expect(moves(menuFor(inv, EMPTY, SESSION, ctx({ targets: null })))).toEqual(["wait"]);
    // No owl: no question. No family: no sign. No way for Hazbot to go: no gesture.
    const bare = menuFor(inv, EMPTY, SESSION, ctx());
    expect(moves(bare)).toEqual(["wait", "glance-graph-tab"]);
    expect(bare.omitted).toEqual(expect.arrayContaining([{ id: "ask-owl-q-w-a2p3-difference", reason: "presenter-absent:owl" }, { id: "show-sign-w-a2p3-two-factors", reason: "presenter-absent:no-family" }]));
    const noHazbot = menuFor(at("wildfire-a2p3-inspected", 99, { goal: true, owl: true }), EMPTY, SESSION, ctx({ hazbot: false }));
    expect(moves(noHazbot)).toEqual(["wait", "ask-owl-q-w-a2p3-difference"]);
    expect(noHazbot.omitted).toContainEqual({ id: "glance-graph-tab", reason: "presenter-absent:hazbot" });
    // Flood: the storyboard is shut, so its paper is not there; the shelf is.
    const flood = menuFor(at("flood-storyboard-synthesize", 99), EMPTY, SESSION, ctx({ targets: { anchor: () => false, element: (s) => s.includes("saved-runs-shelf"), graphLine: () => false } }));
    expect(moves(flood)).toEqual(["wait", "indicate-evidence-shelf"]);
    expect(flood.omitted).toContainEqual({ id: "invite-frame-comparison", reason: "target-absent:not-on-the-page" });
    // Draft questions not allowed (a classroom build): no question, whatever else holds.
    expect(moves(menuFor(at("wildfire-a2p3-base", 99, { goal: true, owl: true }), EMPTY, SESSION, ctx({ drafts: false })))).toEqual(["wait", "glance-graph-tab"]);
  });

  it("a question already asked this visit, or a sign already shown, is not offered again", () => {
    const inv = at("wildfire-a2p3-inspected", 99, { goal: true, owl: true, family: FAMILY });
    const sink = createMemorySink(header());
    sink.append(boundary(inv.throughSeq, 0));
    sink.append({ ...decision(inv.throughSeq, 1, "pick:ask-owl-q-w-a2p3-difference"), eventId: "c-q" });
    sink.append({ ...boundary(inv.throughSeq, 2, "opp-2"), eventId: "b-2" });
    sink.append({ ...decision(inv.throughSeq, 3, "pick:show-sign-w-a2p3-two-factors", "opp-2", "dec-2"), eventId: "c-s" });
    const history = foldHistory(sink.rows(), fixture("wildfire-a2p3-inspected").entries, cut(inv.throughSeq, Number.MAX_SAFE_INTEGER));
    const r = menuFor(inv, history, { allowancePerVisit: 9, mode: "local" }, ctx({ nowElapsedMs: 10_000_000 }));
    // The first question was asked, so the second one's words now have what they presuppose.
    expect(moves(r)).toEqual(["wait", "glance-graph-tab", "ask-owl-q-w-a2p3-moisture", "show-triad-w-a2p3-iw6"]);
    expect(r.omitted).toEqual(expect.arrayContaining([{ id: "ask-owl-q-w-a2p3-difference", reason: "already-asked" }, { id: "show-sign-w-a2p3-two-factors", reason: "already-shown" }]));
  });

  it("no NTO code and no learner word is in the menu's JSON", () => {
    const CLAIM = "CANARY-CLAIM-33aa heavy rain floods more";
    const OWL = "CANARY-OWL-77bb it rained for longer";
    const fx = fixture("flood-storyboard-synthesize");
    const entries = fx.entries.map((e) => (e.kind === "thinking" ? ({ ...e, text: CLAIM } as EvidenceEntry) : e));
    const last = entries.at(-1)!;
    // An owl response earlier on the page (its question long closed), then the story edited again.
    const withOwl = [
      ...entries,
      { seq: last.seq + 1, at: last.at + 1000, rung: "a2p1", kind: "owl-response", actor: "student", askedSeq: 2, question: "A SYNTHETIC QUESTION", text: OWL } as unknown as EvidenceEntry,
      { ...entries.filter((e) => e.kind === "storyboard").at(-1)!, seq: last.seq + 2, at: last.at + 2000 },
    ];
    const r0 = readingFor(fx.sim)!;
    const inv = readInvestigation(withOwl, { page: fx.page, adapter: r0.adapter, capabilities: { ...r0.capabilities, owl: true, family: FAMILY } });
    expect(JSON.stringify(withOwl)).toContain(CLAIM);
    expect(JSON.stringify(withOwl)).toContain(OWL);
    const menus = [
      menuFor(inv, EMPTY, SESSION, ctx()),
      menuFor(at("wildfire-a2p3-inspected", 99, { goal: true, owl: true, family: FAMILY }), EMPTY, SESSION, ctx()),
      menuFor(at("flood-storyboard-cite", 11, { owl: true, family: FAMILY }), EMPTY, SESSION, ctx()),
    ];
    expect(menus.map((m) => m.menu.options.length)).toEqual([4, 5, 4]);
    for (const m of menus) {
      const json = menuJson(m.menu);
      expect(json).not.toContain("CANARY");
      expect(json).not.toContain("SYNTHETIC");
      for (const code of NTO_CODES) expect(json, code).not.toContain(code);
      expect(json).not.toMatch(/"nto"|"intended"/);
      // The menu holds no native id either: no seq-bearing saved-item id, no session id.
      expect(json).not.toContain("synthetic-g033");
    }
    // The codes are there to be journalled, beside it.
    expect(menus[2]!.intended).toEqual([null, null, "PROMPTING_SELF_EXPLANATION", null]);
    expect(menus[2]!.menu.options.map((o) => o.move)).toEqual(["wait", "indicate-evidence-shelf", "ask-owl-q-f-a2p1-together", "show-sign-f-a2p1-heavy-rain"]);
  });

  it("option ids differ between two requests, and are the same for the same request", () => {
    const inv = at("wildfire-a2p3-inspected", 99, { goal: true, owl: true, family: FAMILY });
    const a = menuFor(inv, EMPTY, SESSION, ctx({ request: "req-A" }));
    const b = menuFor(inv, EMPTY, SESSION, ctx({ request: "req-B" }));
    const again = menuFor(inv, EMPTY, SESSION, ctx({ request: "req-A" }));
    const ids = (r: ReturnType<typeof menuFor>) => r.menu.options.slice(1).map((o) => o.id);
    expect(ids(a)).toHaveLength(4);
    expect(new Set(ids(a)).size).toBe(4);
    for (const id of ids(a)) expect(ids(b)).not.toContain(id);
    expect(a.menu.request).not.toBe(b.menu.request);
    expect(menuJson(again.menu)).toBe(menuJson(a.menu));
    // An id of one request means nothing in another.
    expect(b.entries.get(ids(a)[0]!)).toBeUndefined();
    // `wait` is the one fixed id, and is always there.
    expect(a.menu.options[0]!.id).toBe(WAIT_ID);
    expect(b.menu.options[0]!.id).toBe(WAIT_ID);
  });
});
