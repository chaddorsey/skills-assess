// Plan 019, unit G2c (the owner's "all recommendations" of 2026-12-07, item 1;
// docs/completion/019-G2c.md): the descriptor `linked-mechanism-and-effect-with-evidence`
// on flood's extractor, fed by plan 016's fold `linkedPieces` (claims/linked.ts)
// through `createFloodExtractor({ linked })`. Records: ./linked.testkit.ts.
import { readFileSync } from "node:fs";
import { FLOOD_STATEMENTS, type EvidenceEntry } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { DESCRIPTORS, DESCRIPTOR_NEEDS, itemProblem, rate, readCtRuleSet, type ActivityOffer, type DescriptorId, type EvidenceItem, type Rating } from "@hazbot/reporting";
import { linkedPieces } from "../../../claims/linked";
import { FLOOD_LAB_LINKS } from "../../../curricula/geo-flood-678/lab";
import { floodCurriculum } from "../../../curricula/geo-flood-678/index";
import { ruleSetFile } from "../../reporting-replay/fixtures";
import { createFloodExtractor, floodExtractor, type LinkedSource } from "./extractor";
import { LINKED, SID, attach, both, extend, fixture, floodOnly, labOnly, savedRun, think } from "./linked.testkit";
import { floodRecord } from "./fixtures.testkit";
import { floodOffer, floodStatementsOffered } from "./offers";
import { FLOOD_OPEN_PAGES } from "../../../curricula/geo-flood-678/open-pages";

const D = "linked-mechanism-and-effect-with-evidence";
const stamp = { assistance: "unaided", supportSeq: null } as const;
const extract = (entries: readonly EvidenceEntry[], page = "open", linked: LinkedSource = LINKED): readonly EvidenceItem[] =>
  createFloodExtractor({ linked }).extract(floodRecord(entries, SID, page));
const line = (i: EvidenceItem): string =>
  `${i.id.slice(i.id.indexOf("#") + 1)} ${i.kind} ${i.assistance} [${i.bearsOn.map((b) => `${b.framework}/${b.indicator}`).join(",")}] ${JSON.stringify(i.facets ?? {})}`;
const linkedLines = (items: readonly EvidenceItem[]): string[] => items.filter((i) => i.descriptor === D).map(line);

describe("the descriptor (the owner's words, rubric 3.2)", () => {
  // Plan 020, unit RS3: plan 020's nine approved rows now follow it, so it is the row before them. Was: title "is the
  // last row of DESCRIPTORS: ...", `DESCRIPTORS.at(-1)`.
  it("is the row before plan 020's nine: E4, critical-thinking 3.2, flood's, in the owner's words verbatim", () => {
    const d = DESCRIPTORS.at(-10)!;
    expect(DESCRIPTORS.at(-9)!.id).toBe("wrote-own-question");
    expect([d.id, d.kind, d.bearsOn.map((b) => `${b.framework}/${b.indicator}`).join(","), d.sims.join(",")]).toEqual([D, "E4", "critical-thinking/3.2", "flooding-model"]);
    expect(d.description).toBe("Attached evidence from the Lab water model and from the Flood Explorer to one idea, for a mechanism and the effect it explains");
  });
});

describe("made from linked pieces", () => {
  it("an idea carrying a Lab item (a2p5) and a flood run: one item, ST-F-034 with ST-F-011, resting on the idea, both saved entries and both attachments", () => {
    const items = extract(both());
    expect(linkedLines(items)).toEqual([
      `${D}@27.28.29.30.31~ST-F-034>ST-F-011 E4 unaided [critical-thinking/3.2] {"mechanism":["ST-F-034"],"effect":["ST-F-011"],"sims":["lab","flooding-model"]}`,
    ]);
    for (const i of items) expect(itemProblem(i)).toBeNull();
  });

  it("a Lab item from a3p2 links ST-F-035 with ST-F-014", () => {
    const e = extend(fixture(), [savedRun("lab-span-p", 7, "a3p2", "lab"), savedRun("flood-run-1", 3, "open"), think("pavement"), attach("lab-span-p", 29), attach("flood-run-1", 29)]);
    expect(extract(e).filter((i) => i.descriptor === D).map((i) => i.facets)).toEqual([{ mechanism: ["ST-F-035"], effect: ["ST-F-014"], sims: ["lab", "flooding-model"] }]);
  });

  it("Lab only (an idea carrying a Lab item and no flood item): no item", () => {
    expect(linkedLines(extract(labOnly()))).toEqual([]);
  });

  it("Flood only (an idea carrying a flood run and no Lab item): no item", () => {
    expect(linkedLines(extract(floodOnly()))).toEqual([]);
  });

  it("both items saved but attached to two different ideas: no item (nothing links them)", () => {
    const e = extend(fixture(), [savedRun("lab-span-1", 7, "a2p5", "lab"), savedRun("flood-run-1", 3, "open"), think("one"), attach("lab-span-1", 29), think("two"), attach("flood-run-1", 31)]);
    expect(linkedLines(extract(e))).toEqual([]);
  });

  it("a card answer citing a Lab item and a flood run is a linked piece but not an idea: no item (best guess, 019-G2c.md)", () => {
    const e = extend(fixture(), [
      savedRun("lab-span-1", 7, "a2p5", "lab"),
      { kind: "statement", statementId: "ST-F-011", posedSeq: 27, response: "agree", evidence: [{ kind: "run", run: 1 }, { kind: "item", item: "lab-span-1" }], prediction: null, ...stamp },
    ]);
    expect(linkedPieces(e, FLOOD_LAB_LINKS).map((p) => p.source)).toEqual(["card"]);
    expect(linkedLines(extract(e))).toEqual([]);
  });

  it("an idea written on another page than the one read: no item", () => {
    const e = extend(fixture(), [savedRun("lab-span-1", 7, "a2p5", "lab"), savedRun("flood-run-1", 3, "open"), { ...think("elsewhere"), rung: "a2p1" }, attach("lab-span-1", 29), attach("flood-run-1", 29)]);
    expect(linkedPieces(e, FLOOD_LAB_LINKS)).toHaveLength(1);
    expect(linkedLines(extract(e))).toEqual([]);
  });

  it("with no source (the default of createFloodExtractor): no item, every other item the same; floodExtractor reads the fold", () => {
    const e = both();
    const others = (xs: readonly EvidenceItem[]) => xs.filter((i) => i.descriptor !== D);
    expect(linkedLines(createFloodExtractor().extract(floodRecord(e, SID, "open")))).toEqual([]);
    expect(others(extract(e))).toEqual(others(createFloodExtractor().extract(floodRecord(e, SID, "open"))));
    // With 019-G2c-wiring.patch applied, floodExtractor reads plan 016's fold: the same item as the LINKED source.
    expect(linkedLines(floodExtractor.extract(floodRecord(e, SID, "open")))).toEqual(linkedLines(extract(e)));
  });
});

describe("no level changes (counted toward no level until the owner says)", () => {
  const RULES = ([1, 2] as const).map((n) => readCtRuleSet(JSON.parse(readFileSync(ruleSetFile(n), "utf8"))));
  // Unit G2e: the open page's own offer (offers.ts). Was (G2c, when no flood offer was written for page `open`): a2p1's,
  // read as the open page with the think box and the Lab.
  const OPEN: ActivityOffer = floodOffer("open");
  const view = (r: Rating) => `${r.framework}/${r.indicator} ${r.scope.kind} ${r.state} ${"level" in r ? r.level : "-"} ${r.rule}`;

  it("no rule of either rule set names the descriptor", () => {
    for (const rs of RULES) expect(JSON.stringify(rs)).not.toContain(D);
  });

  it("every rating and profile entry is the same with and without the item, under both rule sets", () => {
    const record = floodRecord(both(), SID, "open");
    const withItem = extract(both());
    expect(withItem.some((i) => i.descriptor === D)).toBe(true);
    const without = withItem.filter((i) => i.descriptor !== D);
    for (const rs of RULES) {
      const a = rate(rs, { offers: [OPEN], records: [record], items: withItem });
      const b = rate(rs, { offers: [OPEN], records: [record], items: without });
      expect(a.ratings.map(view)).toEqual(b.ratings.map(view));
      expect(a.profile).toEqual(b.profile);
      // And the companion on the offer changes no opportunity: the need narrows cited-a-run-in-the-thinking-box's.
      const c = rate(rs, { offers: [{ ...OPEN, companions: [] }], records: [record], items: without });
      expect(c.ratings.map(view)).toEqual(b.ratings.map(view));
    }
  });
});

// Plan 019, unit G2e (the owner's "all recommendations" of 2026-12-07, item 1, "build it now"; docs/completion/019-G2e.md):
// the open page's own offer (offers.ts `floodOffer("open")`), and a record written on the open page read by the
// extractor reports use (`floodExtractor`, which now reads plan 016's fold) and rated with that offer.
describe("on the open page's own offer (unit G2e)", () => {
  const RULES = ([1, 2] as const).map((n) => readCtRuleSet(JSON.parse(readFileSync(ruleSetFile(n), "utf8"))));
  const view = (r: Rating) => `${r.framework}/${r.indicator} ${r.scope.kind} ${r.state} ${"level" in r ? r.level : "-"} ${r.rule}`;
  // The same record without the Lab item: `both()` less the Lab span's saved entry (27) and its attachment (30).
  const withoutLab = (): EvidenceEntry[] => {
    const kept = both().filter((e) => e.seq !== 27 && e.seq !== 30);
    return kept.map((e, i) => {
      const seq = i + 1;
      const shift = (n: number) => (n > 30 ? n - 2 : n > 27 ? n - 1 : n);
      const x = { ...e, seq } as Record<string, unknown>;
      if (e.kind === "attachment") x.thinkingSeq = shift(e.thinkingSeq);
      return x as unknown as EvidenceEntry;
    });
  };

  it("the open page offers runs, every setting, the thinking box, gauges, levees and the Lab beside it; the curriculum pages are as before", () => {
    const o = floodOffer("open");
    expect(o.activity).toEqual({ sim: "flooding-model", page: "open" });
    expect([o.runs, o.zones, o.thinkingBox, o.statements, o.competing, o.companions]).toEqual([true, false, true, [], [], ["lab"]]);
    expect(o.settings.map((s) => s.name)).toEqual(["rain-amount", "storm-length", "starting-water-level", "time-period", "levees"]);
    expect([...o.displays].sort()).toEqual(["gauge", "graph", "levee", "map-click", "map-layer", "pause", "permeability-layer", "time-slider"]);
    for (const page of ["a2p1", "a4p5"]) {
      expect(floodOffer(page).thinkingBox).toBe(false);
      expect("companions" in floodOffer(page)).toBe(false);
    }
  });

  it("its companions are the simulations the curriculum puts beside the open page (K15)", () => {
    const pages = floodCurriculum.companions!.pages as Readonly<Record<string, readonly { sim: string }[]>>;
    expect(floodOffer("open").companions).toEqual([...new Set(pages.open!.map((c) => c.sim))]);
  });

  it("the descriptor's need is met on the open page only", () => {
    expect(DESCRIPTOR_NEEDS[D](floodOffer("open"))).toBe(true);
    for (const page of ["a2p1", "a4p5"]) for (const statements of [false, true]) expect(DESCRIPTOR_NEEDS[D](floodOffer(page, { statements }))).toBe(false);
  });

  it("an open-page idea with a Lab item and a flood run: floodExtractor yields the item and rate, under both rule sets, does not throw and changes no level against the same record without the Lab item", () => {
    const record = floodRecord(both(), SID, "open");
    const items = floodExtractor.extract(record);
    expect(linkedLines(items)).toEqual([
      `${D}@27.28.29.30.31~ST-F-034>ST-F-011 E4 unaided [critical-thinking/3.2] {"mechanism":["ST-F-034"],"effect":["ST-F-011"],"sims":["lab","flooding-model"]}`,
    ]);
    const bare = floodRecord(withoutLab(), SID, "open");
    const bareItems = floodExtractor.extract(bare);
    expect(linkedLines(bareItems)).toEqual([]);
    const offers = [floodOffer("open")];
    for (const rs of RULES) {
      const a = rate(rs, { offers, records: [record], items });
      const b = rate(rs, { offers, records: [bare], items: bareItems });
      const c = rate(rs, { offers, records: [record], items: items.filter((i) => i.descriptor !== D) });
      expect(a.ratings.map(view)).toEqual(b.ratings.map(view));
      expect(a.ratings.map(view)).toEqual(c.ratings.map(view));
      expect(a.profile.map((p) => JSON.stringify({ ...p, basis: undefined }))).toEqual(c.profile.map((p) => JSON.stringify({ ...p, basis: undefined })));
      const opened = a.ratings.find((r) => r.framework === "critical-thinking" && r.indicator === "3.2" && r.scope.kind === "activity");
      expect(opened?.state).not.toBe("no-opportunity");
    }
  });
});

// Plan 019, unit G2e follow-up (the coordinator, on G2e's recorded best guess): the open page's statements. With
// `statements: true` the open page offers the union over its maps of the curriculum pages' statements (K13,
// FLOOD_OPEN_PAGES), so a statement answered on the open page (open-statements=1, F5) can be rated.
describe("the open page's statements (unit G2e follow-up)", () => {
  const RULES = ([1, 2] as const).map((n) => readCtRuleSet(JSON.parse(readFileSync(ruleSetFile(n), "utf8"))));
  const ev = (name: string, data: unknown) => ({ kind: "student-event", name, data, actor: "student", causeSeq: null, ...stamp });
  const PAST = { rainIntensity: "heavy", stormDuration: 3, startingWaterLevel: "high", simulationLength: 14, presetName: "present", activeTimePeriod: "past", levees: [] };
  const ENDED = { reason: "ByItself", outcome: { presetName: "present", activeTimePeriod: "past", timeInDays: 14, timeInHours: 336, floodAreaAcres: 120, baselineGaugeReadings: [], finalGaugeReadings: [], leveeWaterLevels: [] } };
  const ST = "ST-F-034";
  const WORDS = FLOOD_STATEMENTS.find((s) => s.id === ST)!.words;
  // The companion fixture's open page (its last flood start, seq 23, abandoned; a Restart), then a switch to the past map, a past run
  // (run 3: the record's run tracker skips the abandoned start at 23) to its end, ST-F-034 posed and answered Agree citing it.
  const record = (): EvidenceEntry[] =>
    extend(fixture(), [
      ev("SimulationRestarted", null),
      ev("TimePeriodChanged", { value: "past" }),
      ev("SimulationStarted", PAST),
      ev("SimulationEnded", ENDED),
      ev("SimulationRestarted", null),
      { kind: "statement", statementId: ST, presenter: "activity", words: WORDS, response: null, supportSeq: null, assistance: "unaided" },
      { kind: "statement", statementId: ST, posedSeq: 32, response: "agree", evidence: [{ kind: "run", run: 3 }], prediction: null, ...stamp },
    ]);
  const expectedIds = (): string[] => {
    const pages = Object.values(FLOOD_OPEN_PAGES.open.maps).flat() as string[];
    return FLOOD_STATEMENTS.filter((s) => (s.pages as readonly string[]).some((p) => pages.includes(p))).map((s) => s.id);
  };

  it("with statements=1 the open page offers the union over its maps' pages, derived from the tables, in table order; without it none", () => {
    const on = floodOffer("open", { statements: true });
    expect(on.statements.map((s) => s.id)).toEqual(expectedIds());
    expect(on.statements.map((s) => s.id)).toContain(ST);
    const union = new Set(["a1p7", "a2p1", "a2p6", "a3p4", "a4p5", "a4p7", "a5p2", "a5p4", "a5p5"].flatMap((p) => floodStatementsOffered(p).map((s) => s.id)));
    expect(new Set(on.statements.map((s) => s.id))).toEqual(union);
    expect(floodOffer("open").statements).toEqual([]);
    const { statements: _a, competing: _b, ...restOn } = on;
    const { statements: _c, competing: _d, ...restOff } = floodOffer("open");
    expect(restOn).toEqual(restOff);
  });

  it("every other page's offer is as it was: its own statements by the table's pages", () => {
    for (const page of ["a2p1", "a4p5"]) {
      const ids = FLOOD_STATEMENTS.filter((s) => (s.pages as readonly string[]).includes(page)).map((s) => s.id);
      expect(floodOffer(page, { statements: true }).statements.map((s) => s.id)).toEqual(ids);
      expect(floodOffer(page).statements).toEqual([]);
    }
  });

  it("an open-page record answering ST-F-034 after a switch to the past map: floodExtractor's statement items, and rate under both rule sets does not throw", () => {
    const r = floodRecord(record(), SID, "open");
    const items = floodExtractor.extract(r);
    const statementItems = items.filter((i) => i.seqs.includes(33));
    expect(statementItems.map((i) => i.id.slice(i.id.indexOf("#") + 1))).toEqual(["cited-runs-for-a-statement@29.30.32.33"]);
    for (const i of items) expect(itemProblem(i)).toBeNull();
    const offer = floodOffer("open", { statements: true });
    for (const d of new Set(items.map((i) => i.descriptor))) expect(DESCRIPTOR_NEEDS[d as DescriptorId](offer), d).toBe(true);
    // Without the switch the open offer lists no statement, so the statement descriptors' needs are not met.
    for (const i of statementItems) expect(DESCRIPTOR_NEEDS[i.descriptor as DescriptorId](floodOffer("open")), i.descriptor).toBe(false);
    for (const rs of RULES) {
      expect(() => rate(rs, { offers: [offer], records: [r], items })).not.toThrow();
      const a = rate(rs, { offers: [offer], records: [r], items });
      expect(a.ratings.length).toBeGreaterThan(0);
    }
  });
});
