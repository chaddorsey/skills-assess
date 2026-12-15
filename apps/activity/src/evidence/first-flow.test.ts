// Plan 031 iteration 3, unit F (docs/completion/031-F.md): the pure record readings of the first-time flow, I3-F3
// (evidence/intro-sequence.ts introHasClaim, introLiveFor), I3-F4 (firstAttachReading, closedRunQualifies), I3-F5
// (isFirstPost) and I3-F6 (keptRunCount, storyboardEditedInRecord), on synthetic flood records (the real record and its
// checks: sims/flooding-model/seen-enough.testkit.ts LiveRecord) with a stub reader.
import type { EvidenceEntry, IntroTriadRow } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { HEAVY_LONG, LiveRecord, curveSeries } from "../sims/flooding-model/seen-enough.testkit";
import { closedRunQualifies, everPosted, firstAttachReading, firstClaimOf, isFirstPost, keptRunCount, runQualifies, storyboardEditedInRecord } from "./first-flow";
import { freshStoryboard } from "../storyboard/store";
import { introHasClaim, introLiveFor, type IntroReader } from "./intro-sequence";

const LONG = curveSeries(HEAVY_LONG, 337);
const ROW: IntroTriadRow = { id: "IF-T", curriculum: "geo-flood-678", activity: "a1", signs: ["ST-F-001", "ST-F-002", "ST-F-032"], status: "APPROVED", pages: ["a1p7"], truths: [true, false, true] };
const truthOf = (id: string): boolean | null => (id === "ST-F-001" || id === "ST-F-032" ? true : id === "ST-F-002" ? false : null);

function world(page = "a1p7") {
  const r = new LiveRecord(page, "ff");
  const starts = () => r.record.entries().filter((e) => e.kind === "student-event" && e.name === "SimulationStarted").map((e) => e.seq);
  const run = () => {
    if (starts().length > 0) r.ev("SimulationRestarted");
    r.start({ storm: 3 }).end(LONG);
    return starts().at(-1)!;
  };
  const save = (startedSeq: number) => r.record.append({ kind: "saved", item: `run:ff:${startedSeq}`, itemKind: "run", sessionId: "ff", startedSeq, pausedSeq: null, page, pieces: ["picture"], reproducible: false, reason: "fixture", assistance: "unaided", supportSeq: null } as never);
  const pose = (id: string) => r.record.append({ kind: "statement", statementId: id, presenter: "activity", words: `words of ${id}`, response: null, supportSeq: null } as never);
  const answer = (id: string, posed: number, response: "agree" | "disagree" | "wonder") => r.record.append({ kind: "statement", statementId: id, posedSeq: posed, response, evidence: response === "wonder" ? [] : [{ kind: "run", run: 1 }], prediction: response === "wonder" ? { text: "If I …", frame: null } : null, assistance: "unaided", supportSeq: null } as never);
  const pin = (id: string, claim = "claim-1") => r.record.append({ kind: "thinking", box: "think", version: 1, previousSeq: null, text: "", because: "", frame: null, evidence: [], ideaSource: "student", kept: false, claim, form: "think", from: id } as never);
  const own = (text: string, claim = "claim-1") => r.record.append({ kind: "thinking", box: "think", version: 1, previousSeq: null, text, because: "", frame: null, evidence: [], ideaSource: "student", kept: false, claim, form: "think" } as never);
  const next = (prev: EvidenceEntry, patch: Record<string, unknown>) => {
    const { seq: _s, at: _a, rung: _r, from: _f, sessionId: _i, ...p } = prev as unknown as Record<string, unknown>;
    return r.record.append({ ...p, version: (p.version as number) + 1, previousSeq: prev.seq, ...patch } as never);
  };
  return { r, entries: () => r.record.entries(), starts, run, save, pose, answer, pin, own, next, page };
}
// A stub reader: the saved run started at `shows` showed `ids`.
const readerOf = (shows: Record<number, readonly string[]>): IntroReader => (_e, _p, startedSeq) => shows[startedSeq] ?? [];

describe("I3-F3: the triad only for a student with no claim", () => {
  it("introHasClaim: a pinned statement, an own claim, a posted claim count; a discarded or removed one does not; none at first (F1)", () => {
    const w = world();
    expect(introHasClaim(w.entries())).toBe(false);
    const posed = w.pose("ST-F-001");
    const v1 = w.pin("ST-F-001");
    expect(introHasClaim(w.entries())).toBe(true);
    w.answer("ST-F-001", posed.seq, "wonder");
    w.next(v1, { removed: true });
    expect(introHasClaim(w.entries())).toBe(false);
    w.own("Rain floods the town.", "claim-2");
    expect(introHasClaim(w.entries())).toBe(true);
  });

  it("introLiveFor: live while the triad is owed (no claim), or put up and not answered; not live once the student has a claim and no triad was put up", () => {
    const w = world();
    expect(introLiveFor(w.entries(), [ROW], false)).toBe(true);
    expect(introLiveFor(w.entries(), [ROW], true)).toBe(false);
    expect(introLiveFor(w.entries(), [], false)).toBe(false);
    w.own("My idea");
    expect(introLiveFor(w.entries(), [ROW], false)).toBe(false);
    // Put up: live again until answered, whatever the claims.
    w.r.record.append({ kind: "action-dispatched", source: "rules", action: { type: "showSigns", signs: ROW.signs.map((idea, i) => ({ idea, sibling: ["chick", "crocodile", "rabbit"][i] })) } } as never);
    expect(introLiveFor(w.entries(), [ROW], false)).toBe(true);
  });
});

describe("I3-F4: what the first claim needs", () => {
  it("none, own words (no reader), unknown truth (no reader), an unanswered pin, a pin with no qualifying saved run, then guide", () => {
    const w = world();
    const reading = (shows: Record<number, readonly string[]> = {}) => firstAttachReading({ entries: w.entries(), page: "a1p7", reader: readerOf(shows), truthOf }).need;
    expect(reading()).toBe("done");
    const s1 = w.run();
    w.save(s1);
    const posed = w.pose("ST-F-032");
    w.pin("ST-F-032");
    expect(reading({ [s1]: ["ST-F-032"] })).toBe("await-stance");
    w.answer("ST-F-032", posed.seq, "agree");
    expect(reading({ [s1]: [] })).toBe("await-run");
    expect(reading({ [s1]: ["ST-F-032"] })).toBe("guide");
    // Own words first: no reader, conservative.
    const v = world();
    v.own("Water comes from the river.");
    expect(firstAttachReading({ entries: v.entries(), page: "a1p7", reader: readerOf({}), truthOf }).need).toBe("no-reader");
    // A statement whose truth is unknown.
    const u = world();
    u.pose("ST-F-009");
    u.pin("ST-F-009");
    expect(firstAttachReading({ entries: u.entries(), page: "a1p7", reader: readerOf({}), truthOf }).need).toBe("no-reader");
  });

  it("Agree needs a true statement, Disagree a false one, Wonder either; a run that does not show it never qualifies", () => {
    expect([runQualifies("agree", true), runQualifies("agree", false), runQualifies("disagree", false), runQualifies("disagree", true), runQualifies("wonder", false), runQualifies(null, true), runQualifies("opinion", true)]).toEqual([true, false, true, false, true, false, false]);
    const w = world();
    const s1 = w.run();
    w.save(s1);
    const posed = w.pose("ST-F-002");
    w.pin("ST-F-002");
    w.answer("ST-F-002", posed.seq, "disagree");
    expect(firstAttachReading({ entries: w.entries(), page: "a1p7", reader: readerOf({ [s1]: ["ST-F-002"] }), truthOf }).need).toBe("guide");
    expect(closedRunQualifies({ entries: w.entries(), page: "a1p7", startedSeq: s1, reader: readerOf({ [s1]: ["ST-F-002"] }), truthOf, statement: "ST-F-002", claim: "claim-1" })).toBe(true);
    expect(closedRunQualifies({ entries: w.entries(), page: "a1p7", startedSeq: s1, reader: readerOf({}), truthOf, statement: "ST-F-002", claim: "claim-1" })).toBe(false);
  });

  it("done for ever once the first claim is discarded, once any claim is posted, or on another page (leaving the page abandons it); first claim only", () => {
    const w = world();
    const s1 = w.run();
    w.save(s1);
    const posed = w.pose("ST-F-032");
    const v1 = w.pin("ST-F-032");
    w.answer("ST-F-032", posed.seq, "agree");
    const shows = readerOf({ [s1]: ["ST-F-032"] });
    expect(firstAttachReading({ entries: w.entries(), page: "a2p1", reader: shows, truthOf }).need).toBe("done");
    expect(firstClaimOf(w.entries())?.claim).toBe("claim-1");
    w.next(v1, { removed: true });
    expect(firstAttachReading({ entries: w.entries(), page: "a1p7", reader: shows, truthOf }).need).toBe("done");
    // A second claim is never guided (first claim only).
    const p2 = w.pose("ST-F-001");
    w.pin("ST-F-001", "claim-2");
    w.answer("ST-F-001", p2.seq, "agree");
    expect(firstAttachReading({ entries: w.entries(), page: "a1p7", reader: readerOf({ [s1]: ["ST-F-001"] }), truthOf }).need).toBe("done");
  });

  it("a claim that already has a run on it goes straight to the guide (the post ring), whatever the stance", () => {
    const w = world();
    const s1 = w.run();
    w.save(s1);
    w.pose("ST-F-032");
    const v1 = w.pin("ST-F-032");
    w.next(v1, { evidence: [{ kind: "run", run: 1 }] });
    expect(firstAttachReading({ entries: w.entries(), page: "a1p7", reader: readerOf({}), truthOf }).need).toBe("guide");
  });
});

describe("I3-F5: the first post", () => {
  it("isFirstPost: the first claim-form version only; everPosted after it", () => {
    const w = world();
    const s1 = w.run();
    w.save(s1);
    const v1 = w.own("Rain makes a flood.");
    const v2 = w.next(v1, { evidence: [{ kind: "run", run: 1 }] });
    expect(isFirstPost(w.entries(), v2)).toBe(false);
    expect(everPosted(w.entries())).toBe(false);
    const v3 = w.next(v2, { form: "claim" });
    expect(isFirstPost(w.entries(), v3)).toBe(true);
    expect(everPosted(w.entries())).toBe(true);
    const o1 = w.own("Another idea.", "claim-2");
    const o2 = w.next(o1, { evidence: [{ kind: "run", run: 1 }] });
    const o3 = w.next(o2, { form: "claim" });
    expect(isFirstPost(w.entries(), o3)).toBe(false);
  });
});

describe("I3-F6: the storyboard nudge's readings", () => {
  it("keptRunCount: saved items minus unsaved, joined with the drawer's run items, each once", () => {
    const w = world();
    const a = w.run();
    const b = w.run();
    const c = w.run();
    w.save(a);
    w.save(b);
    expect(keptRunCount(w.entries())).toBe(2);
    w.r.record.append({ kind: "unsaved", item: `run:ff:${b}` } as never);
    expect(keptRunCount(w.entries())).toBe(1);
    w.save(c);
    expect(keptRunCount(w.entries())).toBe(2);
    w.r.record.append({ kind: "storyboard", curriculum: "geo-flood-678", op: "create", doc: freshStoryboard() } as never);
    w.r.record.append({ kind: "storyboard", curriculum: "geo-flood-678", op: "drawer-add", item: { kind: "run", ref: `run:ff:${a}` }, index: 0 } as never);
    w.r.record.append({ kind: "storyboard", curriculum: "geo-flood-678", op: "drawer-add", item: { kind: "run", ref: "run:other:1" }, index: 1 } as never);
    expect(keptRunCount(w.entries())).toBe(3);
    expect(storyboardEditedInRecord(w.entries())).toBe(false);
    w.r.record.append({ kind: "storyboard", curriculum: "geo-flood-678", op: "page-select", page: freshStoryboard().active } as never);
    expect(storyboardEditedInRecord(w.entries())).toBe(true);
  });
});
