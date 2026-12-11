// Plan 020, unit WF7 (docs/completion/020-WF7.md): the engine reads a claim card made with the sentence starter as "the
// frame", with `claimReading: "cards"` (switch `cards=1`) only. The governing text is plan 020's last section, "The owner
// approves building wildfire's starter (WE-4) on the best guesses (2026-12-11, verbatim)": the owner, "build it", to the
// review sheet docs/pedagogy/review/wildfire-starter-words-2026-12-11.md's best guesses D-1..D-8. Its section 5 scenario
// (the wind page, a2p4: run 1 at 0 mph, run 2 at 20 mph with the sparks in place, then the graph) is read here by the
// engine's REAL folds with the switch ON (the new conclusion) and OFF (unchanged).
import { describe, expect, it } from "vitest";
import type { EvidenceEntry, ThinkingStarter } from "@hazbot/contracts";
import { DEFAULT_ZONE, FIXTURES, RESULTS, Session, SPARK_A, SPARK_B, STATE_FIXTURES, type Zone } from "../../../../fixtures/wildfire-model/engine/generate";
import { planClaimEdit, planNewClaim, planStillInvestigating } from "../evidence/claims";
import { WILDFIRE_STARTER_VOCABULARY } from "../sims/wildfire-model/starter-vocabulary";
import { acrossRunWordsFor } from "../features/engine-words";
import { deriveFacts } from "./facts/index";
import { STARTER_FRAME, starterFrame } from "./facts/starter-frame";
import { statementSignals } from "./facts/statements";
import { candidates, decideStatement, policySignals, whyNot, WILDFIRE_STATEMENT_POLICY } from "./policy/causal";
import { deriveState } from "./state/index";
import { add, SCENARIOS, windRuns } from "./wf5.testkit";

const { FLAT_1, FLAT_2, MEDIUM, GRASS_MEDIUM } = RESULTS;
type Reading = "page" | "cards";
const A2P3 = "a2p3";
const A2P4 = "a2p4";
const A2P5 = "a2p5";
const SEARCH = "?page=a2p4&engine=causal&notebook=1";
const MEDIUM_DROUGHT: Zone = ["Plains", "Shrub", "Medium Drought"];
const TOP = { x: 0.3, y: 0.62, zoneIdx: 0, tpi: [800, 700, 650] };
const BOTTOM = { x: 0.7, y: 0.21, zoneIdx: 1, tpi: [-700, -650, -500] };
const MOUNTAINS: Zone = ["Mountains", "Shrub", "Mild Drought"];
const PRESET = "mountainTwoZoneFixedTerrain";

function read(entries: readonly EvidenceEntry[], page: string, reading: Reading) {
  const facts = deriveFacts(entries, page);
  const opts = reading === "cards" ? ({ claimReading: "cards" } as const) : undefined;
  const state = opts
    ? deriveState(entries, facts, page, WILDFIRE_STATEMENT_POLICY.statements, WILDFIRE_STATEMENT_POLICY.nodes, opts)
    : deriveState(entries, facts, page, WILDFIRE_STATEMENT_POLICY.statements, WILDFIRE_STATEMENT_POLICY.nodes);
  const ctx = { now: entries.at(-1)!.at, signals: policySignals(entries, page), acrossRunWords: acrossRunWordsFor(SEARCH) };
  const decisions = candidates(facts, state, ctx);
  const statement = reading === "cards" ? statementSignals(entries, page, { claimReading: "cards" }) : statementSignals(entries, page);
  return { facts, state, decisions, statement, why5: whyNot(5, facts, state, ctx) };
}
const row5 = (r: ReturnType<typeof read>) => r.decisions.filter((d) => d.row === 5).map((d) => [d.row, d.intent, d.triggerSeq]);
const fairEnd = (r: ReturnType<typeof read>) => r.facts.runs.filter((x) => x.fairTest.fair === true).at(-1)!.endedSeq;
const ASKED = (r: ReturnType<typeof read>) => [[5, "notice", fairEnd(r)]];

const starter = (variable: string, outcome = "spread", direction = "increase"): ThinkingStarter => ({ variable, outcome, direction });
// A card as the box saves one made with the starter: the sentence's words and the ids (evidence/claims.ts planNewClaim).
const SENTENCE: { readonly [id: string]: string } = {
  drought: "drought",
  "wind-speed": "wind speed",
  terrain: "terrain steepness",
  vegetation: "vegetation",
  "spark-position": "the spark's position",
};
const starterCard = (s: Session, variable: string, outcome = "spread") =>
  add(s, planNewClaim(s.entries(), { text: `If I increase ${SENTENCE[variable]}, then ${outcome === "spread" ? "the fire's spread" : "the area burned"} will increase.`, evidence: [], starter: starter(variable, outcome) }));
const freeCard = (s: Session, text = "Steeper slopes make the fire spread faster.") => add(s, planNewClaim(s.entries(), { text, evidence: [] }));

describe("WF7: the sheet's scenario on a2p4 (section 5), after the wind test and the graph", () => {
  it("the terrain starter card: switch ON, row 5 stays quiet (no run changed the terrain); OFF, row 5 asks (as WF5)", () => {
    const s = new Session("wf7-terrain", A2P4);
    const card = starterCard(s, "terrain");
    windRuns(s);
    const on = read(s.entries(), A2P4, "cards");
    expect(row5(on)).toEqual([]);
    expect(on.why5).toBe("run 2 changed none of the variables of the cards that stood before it, each made with the starter (claim-1: terrain)");
    expect(on.state.cards!.byRun.map((r) => r.notAbout ?? null)).toEqual([[{ claim: "claim-1", seq: card.seq, variable: "terrain" }], [{ claim: "claim-1", seq: card.seq, variable: "terrain" }]]);
    const off = read(s.entries(), A2P4, "page");
    expect(row5(off)).toEqual(ASKED(off));
    expect(off.state.cards).toBeUndefined();
  });

  it("the wind-speed starter card: row 5 asks after run 2, ON and OFF, with the approved run sentence", () => {
    const s = new Session("wf7-wind", A2P4);
    starterCard(s, "wind-speed", "burned-area");
    windRuns(s);
    for (const reading of ["cards", "page"] as const) {
      const r = read(s.entries(), A2P4, reading);
      expect(row5(r), reading).toEqual(ASKED(r));
      expect(r.decisions.find((d) => d.row === 5)!.words).toEqual({ ask: "Look at how each run burned. Does this change what you think?" });
    }
    // Run 2 (the fair test) bears on the card; run 1 (the first run, at 0 mph) changed nothing and is not a fair test.
    expect(read(s.entries(), A2P4, "cards").state.cards!.byRun.map((b) => b.notAbout === undefined)).toEqual([false, true]);
  });

  it("a free-text card: row 5 asks after run 2, ON and OFF (exactly as WF5); no wish to test either way", () => {
    const s = new Session("wf7-free", A2P4);
    freeCard(s);
    windRuns(s);
    for (const reading of ["cards", "page"] as const) {
      const r = read(s.entries(), A2P4, reading);
      expect(row5(r), reading).toEqual(ASKED(r));
      expect(r.statement.wishToTestSeq, reading).toBeNull();
    }
  });

  it("both cards (the terrain starter card and a free-text card): row 5 asks (the free text might be about wind)", () => {
    const s = new Session("wf7-both", A2P4);
    starterCard(s, "terrain");
    freeCard(s, "The wind matters most.");
    windRuns(s);
    const on = read(s.entries(), A2P4, "cards");
    expect(row5(on)).toEqual(ASKED(on));
    expect(on.state.cards!.byRun.every((b) => b.notAbout === undefined)).toBe(true);
  });

  it("the terrain card AND the wind-speed card, both starter-made: row 5 asks (the run bears on one of them)", () => {
    const s = new Session("wf7-two-framed", A2P4);
    starterCard(s, "terrain");
    starterCard(s, "wind-speed");
    windRuns(s);
    const on = read(s.entries(), A2P4, "cards");
    expect(row5(on)).toEqual(ASKED(on));
  });

  it("a terrain starter card edited by hand before the runs is free text (the starter dropped): row 5 asks", () => {
    const s = new Session("wf7-edited", A2P4);
    starterCard(s, "terrain");
    add(s, planClaimEdit(s.entries(), "claim-1", { text: "If I increase terrain steepness, then the fire's spread will increase a lot.", evidence: [] }));
    windRuns(s);
    expect(s.entries().filter((e) => e.kind === "thinking").map((e) => (e as { starter?: unknown }).starter ?? null)).toEqual([starter("terrain"), null]);
    const on = read(s.entries(), A2P4, "cards");
    expect(row5(on)).toEqual(ASKED(on));
  });

  it("\"Still investigating\" (a change of form) keeps the starter: the terrain card stays framed, row 5 quiet", () => {
    const s = new Session("wf7-forms", A2P4);
    starterCard(s, "terrain");
    add(s, planStillInvestigating(s.entries(), "claim-1"));
    windRuns(s);
    expect(s.entries().filter((e) => e.kind === "thinking").map((e) => [(e as { form?: string }).form, (e as { starter?: unknown }).starter])).toEqual([
      ["claim", starter("terrain")],
      ["think", starter("terrain")],
    ]);
    expect(row5(read(s.entries(), A2P4, "cards"))).toEqual([]);
  });

  it("row 7 is unchanged: editing the terrain card after the runs is a return, and row 7 affirms either way", () => {
    const s = new Session("wf7-row7", A2P4);
    starterCard(s, "terrain");
    windRuns(s);
    const edit = add(s, planClaimEdit(s.entries(), "claim-1", { text: "Maybe wind matters more than slope.", evidence: [] }));
    for (const reading of ["cards", "page"] as const) {
      const r = read(s.entries(), A2P4, reading);
      expect(r.decisions.map((d) => [d.row, d.intent, d.triggerSeq]), reading).toEqual([[7, "affirm", edit.seq]]);
    }
  });
});

describe("WF7: a starter-made card is a wish to test (ST-W-009's route on a2p4)", () => {
  // As engine/wf1.test.ts: the page's other statements already posed, so the procedure statement is the one left.
  const POSED = ["ST-W-008", "ST-W-010", "ST-W-006"];
  const decide = (r: ReturnType<typeof read>) => decideStatement(r.facts, r.state, { table: WILDFIRE_STATEMENT_POLICY, signals: { ...r.statement, posed: POSED } });

  it("the wind-speed starter card, saved on this page on this visit: ON, the wish is the card's seq and ST-W-009 is posed beside ST-W-010; OFF, no wish, nothing", () => {
    const s = new Session("wf7-wish", A2P4);
    windRuns(s);
    const card = starterCard(s, "wind-speed");
    const on = read(s.entries(), A2P4, "cards");
    expect(on.statement.wishToTestSeq).toBe(card.seq);
    expect(decide(on)).toMatchObject({ statementId: "ST-W-009", intent: "compare", beside: "ST-W-010" });
    const off = read(s.entries(), A2P4, "page");
    expect(off.statement.wishToTestSeq).toBeNull();
    expect(decide(off)).toBeNull();
  });

  it("the sheet's exact rule: ANY starter-made card of this page saved on this visit (as the old framed save, whatever its variable); a free-text card, another page's card, or one saved before this visit is not; a later hand edit does not withdraw it", () => {
    const terrain = new Session("wf7-wish-terrain", A2P4);
    windRuns(terrain);
    const t = starterCard(terrain, "terrain");
    expect(read(terrain.entries(), A2P4, "cards").statement.wishToTestSeq).toBe(t.seq);

    const free = new Session("wf7-wish-free", A2P4);
    windRuns(free);
    freeCard(free);
    expect(read(free.entries(), A2P4, "cards").statement.wishToTestSeq).toBeNull();

    const edited = new Session("wf7-wish-edited", A2P4);
    const before = new Session("wf7-wish-before", A2P4);
    starterCard(before, "wind-speed");
    before.record.setRung(A2P3);
    before.record.setRung(A2P4);
    expect(read(before.entries(), A2P4, "cards").statement.wishToTestSeq).toBeNull();
    windRuns(edited);
    starterCard(edited, "wind-speed");
    add(edited, planClaimEdit(edited.entries(), "claim-1", { text: "More wind, more fire.", evidence: [] }));
    // The card's starter-made version was saved on this visit: the wish stands (as a framed save followed by free text did).
    expect(read(edited.entries(), A2P4, "cards").statement.wishToTestSeq).toBe(edited.entries().find((e) => e.kind === "thinking")!.seq);

    // WE-6: a card first written on a2p3, marked "Still investigating" on a2p4 (a version written there, starter kept), is
    // not this page's.
    const other = new Session("wf7-wish-other", A2P3);
    starterCard(other, "drought");
    other.record.setRung(A2P4);
    windRuns(other);
    const kept = add(other, planStillInvestigating(other.entries(), "claim-1"));
    expect([kept.rung, (kept as { starter?: unknown }).starter]).toEqual([A2P4, starter("drought")]);
    expect(read(other.entries(), A2P4, "cards").statement.wishToTestSeq).toBeNull();
  });

  it("the reasoning notes read a starter-made card as framed (ON only)", () => {
    const s = new Session("wf7-notes", A2P4);
    const card = starterCard(s, "terrain", "burned-area");
    windRuns(s);
    const on = read(s.entries(), A2P4, "cards");
    const off = read(s.entries(), A2P4, "page");
    const bySource = (r: ReturnType<typeof read>) => Object.fromEntries(Object.entries(r.state.reasoning.dimensions).map(([d, v]) => [d, v.by.map((b) => b.source)]));
    expect(Object.values(bySource(on)).flat()).toContain("frame-variable");
    expect(Object.values(bySource(off)).flat()).not.toContain("frame-variable");
    expect(on.state.reasoning.dimensions).not.toEqual(off.state.reasoning.dimensions);
    expect(Object.values(on.state.reasoning.dimensions).some((d) => d.by.some((b) => b.source === "frame-variable" && b.seqs.includes(card.seq)))).toBe(true);
  });
});

describe("WF7: the variable mapping, one test per variable (starter id -> the engine's fair-test variable)", () => {
  it("the mapping is explicit and covers exactly wildfire's offered ids", () => {
    expect(STARTER_FRAME.variables).toEqual({ drought: "drought", "wind-speed": "wind-speed", terrain: "terrain", vegetation: "vegetation", "spark-position": "spark-position" });
    expect(Object.keys(STARTER_FRAME.variables)).toEqual(WILDFIRE_STARTER_VOCABULARY.variables.map((v) => v.id));
    expect(Object.keys(STARTER_FRAME.outcomes)).toEqual(WILDFIRE_STARTER_VOCABULARY.outcomes);
    expect(Object.keys(STARTER_FRAME.directions)).toEqual(WILDFIRE_STARTER_VOCABULARY.directions);
    // Ids the starter does not offer, or that are not own keys, are free text.
    for (const bad of [starter("wind-direction"), starter("drought", "intensity"), starter("toString"), starter("drought", "spread", "more")]) expect(starterFrame(bad)).toBeNull();
    expect(starterFrame(undefined)).toBeNull();
  });

  // a2p3 (drought between two zones): run 1 is the page's fair test; run 2 is fair too, and changes `change` in both zones.
  const a2p3 = (name: string, variable: string, change: (z: Zone) => Zone) => {
    const s = new Session(`wf7-map-${name}`, A2P3);
    starterCard(s, variable);
    s.sparks([SPARK_A, SPARK_B]);
    s.run({ zones: [DEFAULT_ZONE, MEDIUM_DROUGHT], sparks: [SPARK_A, SPARK_B] }, [FLAT_1, MEDIUM]);
    s.run({ zones: [change(DEFAULT_ZONE), change(MEDIUM_DROUGHT)], sparks: [SPARK_A, SPARK_B] }, [MEDIUM, GRASS_MEDIUM]);
    s.ev("ChartTabShown");
    return read(s.entries(), A2P3, "cards");
  };

  it("drought: a drought card is asked after the a2p3 fair test (its zones differ on drought)", () => {
    const r = a2p3("drought", "drought", (z) => z);
    expect(r.facts.runs.map((x) => x.fairTest.fair)).toEqual([true, true]);
    expect(row5(r)).toEqual(ASKED(r));
  });

  it("vegetation: asked when run 2 changed the vegetation from run 1; quiet when it did not", () => {
    const changed = a2p3("vegetation", "vegetation", ([t, , d]) => [t, "Grass", d]);
    expect(changed.facts.runs[1]!.differsFromPreviousOn).toEqual(["vegetation"]);
    expect(changed.facts.runs[1]!.fairTest.fair).toBe(true);
    expect(row5(changed)).toEqual(ASKED(changed));
    const same = a2p3("vegetation-same", "vegetation", (z) => z);
    expect(row5(same)).toEqual([]);
  });

  it("terrain: asked when run 2 changed the terrain from run 1 (a2p3); quiet on a2p4 after the wind test; quiet on a2p5, where terrain is fixed", () => {
    const changed = a2p3("terrain", "terrain", ([, v, d]) => ["Foothills", v, d]);
    expect(changed.facts.runs[1]!.differsFromPreviousOn).toEqual(["terrain"]);
    expect(row5(changed)).toEqual(ASKED(changed));
    const s = new Session("wf7-map-terrain-a2p5", A2P5);
    starterCard(s, "terrain");
    s.run({ zones: [MOUNTAINS, MOUNTAINS], sparks: [TOP, BOTTOM], preset: PRESET }, [MEDIUM, FLAT_1]);
    s.ev("ChartTabShown");
    const r = read(s.entries(), A2P5, "cards");
    expect(r.facts.runs[0]!.fairTest.fair).toBe(true);
    expect(row5(r)).toEqual([]);
    expect(row5(read(s.entries(), A2P5, "page"))).toEqual(ASKED(r));
  });

  it("wind speed: asked after a2p4's wind test (run 2 changed the wind from run 1)", () => {
    const s = new Session("wf7-map-wind", A2P4);
    starterCard(s, "wind-speed");
    windRuns(s);
    const r = read(s.entries(), A2P4, "cards");
    expect(r.facts.runs[1]!.differsFromPreviousOn).toEqual(["wind-speed"]);
    expect(row5(r)).toEqual(ASKED(r));
  });

  it("the spark's position: asked after a2p5's fair test (a spark at the top and one at the bottom of one run); quiet after a2p4's wind test (the sparks did not move)", () => {
    const s = new Session("wf7-map-spark", A2P5);
    starterCard(s, "spark-position");
    s.run({ zones: [MOUNTAINS, MOUNTAINS], sparks: [TOP, BOTTOM], preset: PRESET }, [MEDIUM, FLAT_1]);
    s.ev("ChartTabShown");
    const r = read(s.entries(), A2P5, "cards");
    expect(row5(r)).toEqual(ASKED(r));
    const w = new Session("wf7-map-spark-a2p4", A2P4);
    starterCard(w, "spark-position");
    windRuns(w);
    expect(row5(read(w.entries(), A2P4, "cards"))).toEqual([]);
  });

  it("the spark's position between runs: the facts see a moved spark (differsFromPreviousOn), so a spark card is asked about it", () => {
    const s = new Session("wf7-map-spark-moved", A2P4);
    starterCard(s, "spark-position");
    s.sparks([SPARK_A, SPARK_B]);
    s.run({ zones: [DEFAULT_ZONE, DEFAULT_ZONE], sparks: [SPARK_A, SPARK_B], mph: 0 }, [FLAT_1, FLAT_2]);
    s.run({ zones: [DEFAULT_ZONE, DEFAULT_ZONE], sparks: [SPARK_A, { ...SPARK_B, x: 0.8 }], mph: 20 }, [MEDIUM, MEDIUM]);
    const f = deriveFacts(s.entries(), A2P4);
    expect(f.runs[1]!.differsFromPreviousOn).toEqual(["wind-speed", "spark-position"]);
  });
});

describe("WF7: off is byte-identical; on without starter-made cards is WF5's reading", () => {
  it("every engine fixture, on every page, after every entry: the state, decisions, why-nots and statement signals read the same with the switch on as off", () => {
    const all = { ...FIXTURES, ...STATE_FIXTURES };
    let compared = 0;
    for (const [name, make] of Object.entries(all)) {
      const entries = make();
      const pages = [...new Set(entries.map((e) => e.rung).filter((r): r is string => r !== null))];
      for (const page of pages) {
        for (let n = 1; n <= entries.length; n++) {
          const slice = entries.slice(0, n);
          expect(JSON.stringify(read(slice, page, "cards")), `${name} ${page} after entry ${n}`).toBe(JSON.stringify(read(slice, page, "page")));
          compared++;
        }
      }
    }
    expect(compared).toBeGreaterThan(100);
  });

  it("WF5's ten scenarios (no starter): no run carries `notAbout`, and the statement signals are the same on as off, after every entry", () => {
    for (const make of SCENARIOS) {
      const sc = make();
      for (let n = 1; n <= sc.entries.length; n++) {
        const slice = sc.entries.slice(0, n);
        const on = read(slice, sc.page, "cards");
        expect(on.state.cards?.byRun.some((b) => "notAbout" in b) ?? false, `${sc.name} ${n}`).toBe(false);
        expect(on.statement, `${sc.name} ${n}`).toEqual(read(slice, sc.page, "page").statement);
      }
    }
  });

  it("the old box's framed sentences (no claim id) keep their own reading with the switch on", () => {
    const s = new Session("wf7-old-frame", A2P4);
    s.think("think", 1, null, "If I increase terrain steepness, then the fire's spread will increase.", { variable: "terrain", outcome: "spread", direction: "increase" });
    windRuns(s);
    expect(JSON.stringify(read(s.entries(), A2P4, "cards"))).toBe(JSON.stringify(read(s.entries(), A2P4, "page")));
  });
});
