// Plan 033, NTO as measurement (docs/completion/033-NTO.md): the taxonomy as the catalog holds it, the row a coder's
// reading becomes, and the acts as the live coordinator journals them (offered and chosen; never observed, which only
// a coder can supply).
import { describe, expect, it } from "vitest";
import { NTO_RUBRIC, type JournalRow } from "@hazbot/contracts";
import { NTO_CODES, fitOf, isNtoCode, ntoCode, observedActsRow } from "./acts";
import { GUIDANCE_CATALOG } from "./catalog";
import { createMemorySink, journalRowProblem } from "./journal";
import { DRAFT_QUESTIONS } from "./questions";
import { boundary, cut, header } from "./testkit";

describe("the taxonomy in the catalog", () => {
  it("has the 28 codes in four families, each with a meaning", () => {
    expect(NTO_CODES).toHaveLength(28);
    expect([...new Set(NTO_CODES.map((c) => c.family))].sort()).toEqual(["Learning support", "Logistical support", "Social and motivational support", "Tutoring support"]);
    expect(ntoCode("PROMPTING_SELF_EXPLANATION")?.meaning.length).toBeGreaterThan(10);
    expect(ntoCode("MAKING_IT_UP")).toBeNull();
    expect(isNtoCode("GIVING_HINT")).toBe(true);
    expect(isNtoCode("giving_hint")).toBe(false);
  });

  it("gives the crosswalk's fit for a heading and a code, and null where it links none", () => {
    expect(fitOf("press for reasoning", "PROMPTING_SELF_EXPLANATION")?.fit).toBe("Close");
    expect(fitOf("ask for evidence", "PROMPTING_NEXT_STEP")?.fit).toBe("Conditional");
    expect(fitOf("ask for evidence", "PROMPTING_NEXT_STEP")?.when.length).toBeGreaterThan(10);
    expect(fitOf("ask for evidence", "GIVING_ANSWER")).toBeNull();
    expect(fitOf("no such heading", "GIVING_HINT")).toBeNull();
  });

  it("every draft question's intended act is a known code that its heading allows, and is marked a proposal", () => {
    for (const q of DRAFT_QUESTIONS) {
      expect(isNtoCode(q.nto), q.id).toBe(true);
      expect(fitOf(q.heading!, q.nto!), q.id).not.toBeNull();
      expect(q.ntoReview, q.id).toBe("proposed");
    }
  });

  it("no wordless realization in the move catalog carries a code", () => {
    const realizations = GUIDANCE_CATALOG.moves.moves.flatMap((m) => m.realizations as readonly { id: string; channel: string; nto: string | null }[]);
    expect(realizations.filter((z) => z.channel === "wordless" && z.nto !== null)).toEqual([]);
    expect(realizations.filter((z) => z.nto !== null).every((z) => isNtoCode(z.nto))).toBe(true);
  });
});

describe("an observed-act reading", () => {
  const base = { opportunityId: "opp-1", episodeId: "opp-1.ep", atSeq: 9, elapsedMs: 90, cutoff: cut(9, 3) };
  const delivered = (): JournalRow[] => {
    const sink = createMemorySink(header());
    sink.append(boundary(4, 0, "opp-1"));
    sink.append({ atSeq: 5, elapsedMs: 50, opportunityId: "opp-1", eventId: "opp-1.dl", episodeId: "opp-1.ep", payload: { type: "delivery", realization: "ask-owl-q-w-a2p3-moisture", presenter: "sibling", target: "owl-card", render: "unknown", step: null, nativeSeq: 5 } });
    return [...sink.rows()];
  };

  it("is one journal row naming the episode, the reader and the codes, clause by clause; the journal accepts it", () => {
    const draft = observedActsRow({ ...base, source: "human-r1", codes: ["FEEDBACK_CORRECT", "PROMPTING_SELF_EXPLANATION"], status: "provisional" });
    expect(draft).toMatchObject({ opportunityId: "opp-1", episodeId: "opp-1.ep", eventId: "opp-1.i-human-r1", payload: { type: "interpretation", rubric: NTO_RUBRIC, source: "human-r1", status: "provisional", codes: ["FEEDBACK_CORRECT", "PROMPTING_SELF_EXPLANATION"], supersedes: null } });
    const sink = createMemorySink(header(), delivered());
    expect(sink.append(draft)).not.toBeNull();
    // A second reader's row sits beside the first; neither overwrites the other.
    expect(sink.append(observedActsRow({ ...base, source: "model-coder-a", codes: ["PROMPTING_SELF_EXPLANATION"], status: "provisional" }))).not.toBeNull();
    expect(sink.rows().filter((r) => r.payload.type === "interpretation")).toHaveLength(2);
  });

  it("refuses an unknown code, an empty reading and an unnamed reader, so a typo never becomes an act", () => {
    expect(() => observedActsRow({ ...base, source: "human-r1", codes: ["PROMPTING_SELF_EXPLAINATION"], status: "provisional" })).toThrow(/unknown NTO code/);
    expect(() => observedActsRow({ ...base, source: "human-r1", codes: [], status: "provisional" })).toThrow(/at least one code/);
    expect(() => observedActsRow({ ...base, source: "someone", codes: ["GIVING_HINT"], status: "provisional" })).toThrow(/human-<alias> or model-<alias>/);
  });

  it("the journal refuses a reading of an episode that was never delivered, or one with no episode or no code", () => {
    const rows = delivered();
    const row = (over: Partial<JournalRow>, payload: Record<string, unknown>): JournalRow => ({ ...rows[1]!, j: rows.length, eventId: "x-1", ...over, payload: { type: "interpretation", source: "human-r1", rubric: NTO_RUBRIC, status: "provisional", effectiveCutoff: cut(5, 1), supersedes: null, ...payload } as never });
    expect(journalRowProblem(row({ episodeId: "opp-9.ep" }, { codes: ["GIVING_HINT"] }), rows)).toMatch(/no delivery to interpret/);
    expect(journalRowProblem(row({}, { codes: [] }), rows)).toMatch(/no code/);
    const { episodeId: _e, ...noEpisode } = row({}, { codes: ["GIVING_HINT"] });
    expect(journalRowProblem(noEpisode as JournalRow, rows)).toMatch(/names no episode/);
    expect(journalRowProblem(row({}, { codes: ["GIVING_HINT"] }), rows)).toBeNull();
  });
});
