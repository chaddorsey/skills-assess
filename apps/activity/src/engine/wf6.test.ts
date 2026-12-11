// Plan 020, "The owner approves row 5's runs wording on a2p4 (2026-12-11, verbatim)" (unit WF6, docs/completion/020-WF6.md):
// the owner, "A is good, yes.", approved draft A of W-EN-W-row5-ask-a2p4. The engine now asks it for row 5 on the wind
// page (a2p4), a page compared between runs, through the page's own words (features/engine-words.ts acrossRunWordsFor,
// as features/engine.ts mountEngine passes them). The words do not depend on the card-reading switch (cards=1): the same
// sentence with the engine reading "cards" or "page". Every other page keeps the approved zone sentence (WORDS.row5.ask).
import { describe, expect, it } from "vitest";
import { WILDFIRE_ENGINE_DRAFT_WORDS, type EvidenceEntry } from "@hazbot/contracts";
import { DEFAULT_ZONE, MOUNTAIN_ZONE, RESULTS, Session, SPARK_A, SPARK_B } from "../../../../fixtures/wildfire-model/engine/generate";
import { planNewClaim } from "../evidence/claims";
import { deriveFacts } from "./facts/index";
import { candidates, policySignals, WILDFIRE_STATEMENT_POLICY } from "./policy/causal";
import { WORDS } from "./policy/words";
import { deriveState } from "./state/index";
import { acrossRunWordsFor } from "../features/engine-words";
import { add, M1, upTo } from "./wf5.testkit";

const RUN_ASK = "Look at how each run burned. Does this change what you think?";
const ZONE_ASK = "Look at how each zone burned. Does this change what you think?";
type Reading = "page" | "cards";

// Row 5's words as the live page would get them (the page's own search, its own acrossRunWords).
function row5Words(entries: readonly EvidenceEntry[], page: string, reading: Reading): unknown {
  const facts = deriveFacts(entries, page);
  const { statements, nodes } = WILDFIRE_STATEMENT_POLICY;
  const state =
    reading === "cards" ? deriveState(entries, facts, page, statements, nodes, { claimReading: "cards" }) : deriveState(entries, facts, page, statements, nodes);
  const search = `?sim=wildfire-model&page=${page}&engine=causal&notebook=1${reading === "cards" ? "&cards=1" : ""}`;
  const ctx = { now: entries.at(-1)!.at, signals: policySignals(entries, page), acrossRunWords: acrossRunWordsFor(search) };
  return candidates(facts, state, ctx).find((d) => d.row === 5)?.words;
}

// A card, then one run whose two zones differ only in the page's target: the page's fair test within one run.
function zonePage(page: string, build: (s: Session) => void): readonly EvidenceEntry[] {
  const s = new Session(`wf6-${page}`, page);
  add(s, planNewClaim(s.entries(), { text: "I think the fire will spread differently in the two zones.", evidence: [] }));
  build(s);
  s.ev("ChartTabShown");
  return s.entries();
}
const A2P3 = () =>
  zonePage("a2p3", (s) => {
    s.sparks([SPARK_A, SPARK_B]);
    s.setup([{ zone: 1, moisture: "Medium Drought" }]);
    s.run({ zones: [DEFAULT_ZONE, ["Plains", "Shrub", "Medium Drought"]], sparks: [SPARK_A, SPARK_B] }, [RESULTS.FLAT_1, RESULTS.MEDIUM]);
  });
// a2p5: both zones Mountains/Shrub/Mild; one spark low on the slope, one high (the page's comparison, spark position).
// The captured start's heightmapMaxElevation is 20000 and tpiMarginFraction 0.02, so a mean TPI beyond 400 classifies.
const BOTTOM = { ...SPARK_A, tpi: [-500, -500, -500] };
const TOP = { ...SPARK_B, tpi: [500, 500, 500] };
const A2P5 = () =>
  zonePage("a2p5", (s) => {
    s.sparks([BOTTOM, TOP]);
    s.run({ zones: [MOUNTAIN_ZONE, MOUNTAIN_ZONE], sparks: [BOTTOM, TOP] }, [RESULTS.FLAT_1, RESULTS.MEDIUM]);
  });

describe("WF6: row 5's approved run sentence on a2p4 (W-EN-W-row5-ask-a2p4)", () => {
  it("the row is approved, with draft A's words, and the page gives it as row5Ask with or without drafts=1", () => {
    const r = WILDFIRE_ENGINE_DRAFT_WORDS.find((x) => x.id === "W-EN-W-row5-ask-a2p4")!;
    expect([r.status, r.text]).toEqual(["approved", RUN_ASK]);
    for (const search of ["?sim=wildfire-model&page=a2p4&engine=causal", "?engine=causal&drafts=1", "?engine=causal&cards=1"]) expect(acrossRunWordsFor(search).row5Ask).toBe(RUN_ASK);
  });
  it("on a2p4, after the fair test, row 5 asks the run sentence, with the card reading on (cards=1) and off alike", () => {
    const entries = upTo(M1(), "runs");
    expect(row5Words(entries, "a2p4", "cards")).toEqual({ ask: RUN_ASK });
    expect(row5Words(entries, "a2p4", "page")).toEqual({ ask: RUN_ASK });
  });
  it("on the zone pages (a2p3, a2p5), row 5 keeps the approved zone sentence, either way", () => {
    expect(WORDS.row5.ask).toBe(ZONE_ASK);
    for (const [page, entries] of [["a2p3", A2P3()], ["a2p5", A2P5()]] as const) {
      for (const reading of ["cards", "page"] as const) expect(row5Words(entries, page, reading), `${page} ${reading}`).toEqual({ ask: ZONE_ASK });
    }
  });
});
