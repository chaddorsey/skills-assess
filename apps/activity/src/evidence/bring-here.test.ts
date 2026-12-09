// @vitest-environment jsdom
// Plan 021, unit OX6, "the student's past claims" (docs/plans/2026-12-09-021-feat-open-exploration-plan.md, OX-D8 best
// guess (b), section 8 OX6; docs/completion/021-OX6.md). On the open page, "Bring here" on a card in "Past activities"
// appends version 1 of a new statement on `open`, in the think form, with `from: "claim-<n>"` and no evidence (OX-D9:
// runs from other pages are not evidence here). The past statement is unchanged. A record without `from` reads as before.
import { FLOOD_QUESTION_WORDS, type EvidenceEntry, type ThinkingEntry } from "@hazbot/contracts";
import { beforeEach, describe, expect, it } from "vitest";
import { createRecord, type EvidenceRecord } from "./record";
import { createMemoryStore } from "./store";
import { exportJsonl, parseExport } from "./export";
import { broughtFrom, canBringHere, claimEvidence, claimVersions, planBringHere, planClaimEdit, planMakeClaim, planNewClaim, thinkingClaimLinkProblem, thinkingClaimProblem } from "./claims";
import { floodRunLifecycle } from "../sims/flooding-model/run-lifecycle";
import { createSurface } from "../surface";
import { SIMS } from "../sims/index";
import { mountFloodWords } from "../features/flood-words";

const OPEN = "?sim=flooding-model&page=open&open=1&facts=1&attach=1&notebook=1&drafts=1&question=1";
const A3 = "?sim=flooding-model&page=a3p4&facts=1&attach=1&notebook=1&drafts=1&question=1";
const PAST = "Heavier rain makes a bigger flood.";
// Flood's question pages map a2p1 to a2, a3p4 to a3; `open` names none, so it is its own group (020-CL1 item 7).
const ACTIVITY: Record<string, string> = { a2p1: "a2", a3p4: "a3" };
const activityOf = (p: string): string => ACTIVITY[p] ?? p;

let t = 120_000;
const newRecord = (): EvidenceRecord => createRecord({ store: createMemoryStore([], "flooding-model"), now: () => ++t, sessionId: "ox6", runLifecycle: floodRunLifecycle });
const ev = (r: EvidenceRecord, name: string, data: unknown = {}) => r.appendStreamEvent({ name, data, at: 0 })!;
const run = (r: EvidenceRecord): void => {
  ev(r, "SimulationStarted");
  ev(r, "SimulationEnded", { reason: "ByItself" });
  ev(r, "SimulationRestarted");
};
// A past claim on a2p1 with run 1 in its slot, then the student on `page`.
const withPast = (page = "open"): EvidenceRecord => {
  const r = newRecord();
  r.setRung("a2p1");
  run(r);
  r.append(planNewClaim(r.entries(), { text: PAST, evidence: [{ kind: "run", run: 1 }] })!);
  r.setRung(page);
  return r;
};
const thinking = (r: EvidenceRecord): ThinkingEntry[] => r.entries().filter((e): e is ThinkingEntry => e.kind === "thinking");

let app: HTMLElement;
beforeEach(() => {
  document.head.replaceChildren();
  document.body.replaceChildren();
  app = document.createElement("div");
  document.body.append(app);
});
const mount = (r: EvidenceRecord, search: string, page: string) => mountFloodWords({ sim: SIMS["flooding-model"] as never, surface: createSurface(app), debug: {} as any }, r, page, search)!;
const q = (sel: string): HTMLElement | null => app.querySelector<HTMLElement>(sel);
const qa = (sel: string): HTMLElement[] => [...app.querySelectorAll<HTMLElement>(sel)];
const bringOn = (claim: string) => q(`[data-testid="claim-past-card"][data-claim="${claim}"] [data-testid="claim-bring-here"]`);

describe("OX6's completion metric: Bring here on the open page", () => {
  it("appends version 1 of a new claim on open, in the think form, from the past claim, with no evidence; the original is unchanged", () => {
    const r = withPast();
    const w = mount(r, OPEN, "open");
    const before = JSON.stringify(claimVersions(r.entries(), "claim-1"));
    const evBefore = claimEvidence(r.entries(), "claim-1");
    expect(evBefore.runs).toEqual([1]);
    const n = r.entries().length;
    bringOn("claim-1")!.click();
    const added = r.entries().slice(n);
    expect(added).toHaveLength(1);
    expect(added[0]).toMatchObject({ kind: "thinking", rung: "open", box: "think", version: 1, previousSeq: null, claim: "claim-2", form: "think", from: "claim-1", text: PAST, evidence: [] });
    expect(claimEvidence(r.entries(), "claim-2")).toEqual({ runs: [], items: [] });
    // The original: the same versions, byte for byte, and the same evidence.
    expect(JSON.stringify(claimVersions(r.entries(), "claim-1"))).toBe(before);
    expect(claimEvidence(r.entries(), "claim-1")).toEqual(evBefore);
    // The new card is pinned ("I think") on this page; the past card stays in Past activities, read only.
    const st = w.cards!.status();
    expect(st.pinned).toEqual(["claim-2"]);
    expect(st.past).toEqual(["claim-1"]);
    expect(st.cards).toEqual([
      { claim: "claim-1", form: "claim", text: PAST, runs: [1], items: [], targets: [] },
      { claim: "claim-2", form: "think", text: PAST, runs: [], items: [], targets: [], from: "claim-1" },
    ]);
    expect(q('[data-testid="claim-card"][data-claim="claim-2"]')).not.toBeNull();
    // Brought once: the past card no longer offers it.
    expect(bringOn("claim-1")).toBeNull();
    expect(broughtFrom(r.entries(), "claim-1")).toEqual(["claim-2"]);
  });

  // Named edit (plan 020, "Owner's decisions review, round 3 (2026-12-09, verbatim)", item W-CQ-bring-here: approved
  // as drafted): the row is approved, so the button shows its words unmarked (was: the draft words, "[draft]" and
  // data-wording="draft").
  it("the button: the approved words W-CQ-bring-here, unmarked; the row is under questionWords, not claimCards", () => {
    const r = withPast();
    mount(r, OPEN, "open");
    const b = bringOn("claim-1")!;
    expect(b.textContent).toBe("Bring here");
    expect(b.dataset.wording).toBeUndefined();
    expect(FLOOD_QUESTION_WORDS.find((x) => x.id === "W-CQ-bring-here")).toMatchObject({ status: "approved", text: "Bring here" });
  });

  // Named edit (plan 020, round 3, item W-CQ-bring-here approved): the row is no longer a draft, so drafts=1 is not
  // needed; without it the past card offers "Bring here", unmarked (was: refused without drafts=1, the past card as before).
  it("without drafts=1 (the row is approved): the past card offers Bring here, unmarked", () => {
    const r = withPast();
    mount(r, OPEN.replace("&drafts=1", ""), "open");
    expect(q('[data-testid="claim-past-card"][data-claim="claim-1"]')).not.toBeNull();
    const b = bringOn("claim-1")!;
    expect(b.textContent).toBe("Bring here");
    expect(b.dataset.wording).toBeUndefined();
  });

  it("not on an activity page: a3p4's past card is as before", () => {
    const r = withPast("a3p4");
    mount(r, A3, "a3p4");
    expect(q('[data-testid="claim-past-card"][data-claim="claim-1"]')).not.toBeNull();
    expect(qa('[data-testid="claim-bring-here"]')).toEqual([]);
  });

  it("the brought statement is worked on as any I think: a later version carries no from", () => {
    const r = withPast();
    r.append(planBringHere(r.entries(), "open", activityOf, "claim-1")!);
    expect(planMakeClaim(r.entries(), "claim-2")).toBeNull(); // no evidence yet
    run(r);
    const v2 = r.append(planClaimEdit(r.entries(), "claim-2", { text: PAST, evidence: [{ kind: "run", run: 2 }] })!) as ThinkingEntry;
    expect(v2).toMatchObject({ claim: "claim-2", form: "think", version: 2 });
    expect(v2.from).toBeUndefined();
    const v3 = r.append(planMakeClaim(r.entries(), "claim-2")!) as ThinkingEntry;
    expect(v3).toMatchObject({ claim: "claim-2", form: "claim", version: 3 });
    expect("from" in v3).toBe(false);
  });
});

describe("canBringHere and planBringHere (pure)", () => {
  it("only a statement of another activity, once per activity", () => {
    const r = withPast();
    expect(canBringHere(r.entries(), "open", activityOf, "claim-1")).toBe(true);
    expect(canBringHere(r.entries(), "a2p1", activityOf, "claim-1")).toBe(false); // its own activity
    expect(canBringHere(r.entries(), "open", activityOf, "claim-9")).toBe(false); // not in the record
    r.append(planBringHere(r.entries(), "open", activityOf, "claim-1")!);
    expect(canBringHere(r.entries(), "open", activityOf, "claim-1")).toBe(false);
    expect(planBringHere(r.entries(), "open", activityOf, "claim-1")).toBeNull();
    expect(canBringHere(r.entries(), "open", activityOf, "claim-2")).toBe(false); // the open page's own
    // Another activity may still bring it.
    expect(canBringHere(r.entries(), "a3p4", activityOf, "claim-1")).toBe(true);
  });

  it("copies the latest words of the past statement, and the starter's ids with them when that version has one", () => {
    const r = newRecord();
    r.setRung("a2p1");
    const starter = { variable: "rainfall", outcome: "flood", direction: "more" };
    r.append(planNewClaim(r.entries(), { text: "First words.", evidence: [], starter })!);
    r.setRung("open");
    expect(planBringHere(r.entries(), "open", activityOf, "claim-1")).toMatchObject({ text: "First words.", starter, from: "claim-1" });
    r.setRung("a2p1");
    r.append(planClaimEdit(r.entries(), "claim-1", { text: "Second words.", evidence: [] })!);
    r.setRung("open");
    const d = planBringHere(r.entries(), "open", activityOf, "claim-1")!;
    expect(d).toMatchObject({ text: "Second words.", evidence: [], from: "claim-1", form: "think", version: 1, claim: "claim-2" });
    // The latest version was a hand edit, which dropped the starter.
    expect(d.starter).toBeUndefined();
  });
});

describe("the record's check of `from`", () => {
  const base = { kind: "thinking", box: "think", version: 1, previousSeq: null, text: "x", because: "", frame: null, evidence: [], ideaSource: "student", kept: false } as const;
  it("shape", () => {
    expect(thinkingClaimProblem({ ...base, claim: "claim-2", form: "think", from: "claim-1" })).toBeNull();
    expect(thinkingClaimProblem({ ...base, from: "claim-1" })).toBe("from names no claim");
    expect(thinkingClaimProblem({ ...base, claim: "claim-2", form: "think", from: "c1" })).toBe("from is not claim-<n>");
    expect(thinkingClaimProblem({ ...base, claim: "claim-2", form: "think", from: 1 })).toBe("from is not claim-<n>");
    expect(thinkingClaimProblem({ ...base, claim: "claim-2", form: "think", from: "claim-2" })).toBe("a statement is not brought from itself");
    expect(thinkingClaimProblem({ ...base, version: 2, previousSeq: 5, claim: "claim-2", form: "think", from: "claim-1" })).toBe("from is only on a statement's first version");
    expect(thinkingClaimProblem({ ...base, claim: "claim-2", form: "claim", from: "claim-1" })).toBe("a statement brought from another is in the think form");
    expect(thinkingClaimProblem({ ...base, claim: "claim-2", form: "think", from: "claim-1", evidence: [{ kind: "run", run: 1 }] })).toBe("a statement brought from another carries no evidence");
  });

  it("link: from names an earlier statement in the record", () => {
    const r = withPast();
    expect(thinkingClaimLinkProblem({ ...base, claim: "claim-2", form: "think", from: "claim-1" }, r.entries())).toBeNull();
    expect(thinkingClaimLinkProblem({ ...base, claim: "claim-2", form: "think", from: "claim-7" }, r.entries())).toBe("from: claim-7 is not a statement in the record");
  });

  it("append refuses a malformed or unlinked from before it takes a seq", () => {
    const r = withPast();
    const n = r.entries().length;
    expect(() => r.append({ ...base, claim: "claim-2", form: "think", from: "claim-7" } as never)).toThrow(/from: claim-7 is not a statement/);
    expect(() => r.append({ ...base, claim: "claim-2", form: "claim", from: "claim-1" } as never)).toThrow(/think form/);
    expect(r.entries()).toHaveLength(n);
  });

  it("a file round-trips with from, and a file whose from names no statement is refused at its line", () => {
    const r = withPast();
    r.append(planBringHere(r.entries(), "open", activityOf, "claim-1")!);
    const text = exportJsonl(r.entries());
    expect(parseExport(text).entries).toEqual(r.entries());
    const bad = text.replace('"from":"claim-1"', '"from":"claim-5"');
    expect(bad).not.toBe(text);
    expect(() => parseExport(bad)).toThrow(/thinking entry refused: from: claim-5 is not a statement in the record/);
  });

  it("a record without from reads as before: no card names one, and status has no from key", () => {
    const r = withPast();
    const w = mount(r, OPEN, "open");
    const st = w.cards!.status();
    expect(st.cards.every((c) => !("from" in c))).toBe(true);
    expect(thinking(r).every((e: EvidenceEntry) => !("from" in e))).toBe(true);
  });
});
