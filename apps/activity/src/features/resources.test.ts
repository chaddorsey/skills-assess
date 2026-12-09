// @vitest-environment jsdom
// Plan 018, unit P4 (docs/completion/018-P4.md): resource cards, the "about this model" note, and the family's risk
// and recurrence claims (answers c3, c4, c7, d1, d3, d5), behind resources=1, words only through the wording table
// (TD5). Synthetic records only.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { FLOOD_SCAFFOLD_WORDS, FLOOD_STATEMENTS, SIBLINGS, type ActionRequest, type EvidenceEntry, type SiblingId } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { LiveRecord } from "../sims/flooding-model/seen-enough.testkit";
import {
  FACTOR_CLAIMS,
  FLOOD_RESOURCES,
  NOT_BUILT,
  cardLines,
  disputeSigns,
  mountResources,
  noteLines,
  resourcesDue,
  type ExposedOf,
  type ResourceCard,
  type ResourceDispute,
  type ResourceNoteSpec,
  type ResourceOffer,
} from "./resources";

// The repository root (vitest runs in apps/activity).
const REPO = join(process.cwd(), "..", "..");
// Plan 018, unit RC2 (docs/completion/018-RC2.md, the owner's answer 4 of 2026-12-06): the recurrence card and the
// recurrence dispute left FLOOD_RESOURCES. The tests that asserted them are changed in the open, each listed in the
// completion note: the "never a correction" tests read a SYNTHETIC table that re-creates the two removed rows (the
// reader's `contradicts` and a dispute's `card` are no longer exercised by any real row), and the rest drop the two
// offers from their expected lists. An usher (RC2, answer 5) is lookAt, moveTo, pointAt; a student act after it sends
// Hazbot home (goHome).
const DRAFTS = "?resources=1&drafts=1";
const PLAIN = "?resources=1";
const nothingExposed: ExposedOf = () => new Set();
const seqOf = (r: LiveRecord): number => r.entries().at(-1)!.seq;
const short = (entries: readonly EvidenceEntry[], page: string, exposedOf: ExposedOf = nothingExposed, table: readonly ResourceOffer[] = FLOOD_RESOURCES) =>
  resourcesDue(entries, page, table, { exposedOf }).due.map((d) => [d.offer, d.seq, d.triggerSeq]);

// RC2: SYNTHETIC rows re-creating P4's recurrence card and dispute as they were before the owner removed them (their
// triggers, `contradicts` and `card`), so that the reader's mechanisms keep a test. Not offered by the product.
const RISK = ["ST-F-012", "ST-F-013", "ST-F-016"];
const SYNTHETIC_CARD: ResourceCard = {
  kind: "card",
  id: "recurrence",
  titleRow: "W5-recurrence",
  textRows: ["W5-recurrence"],
  pictures: [],
  textOnlyBecause: "synthetic (test only)",
  triggers: [{ answer: { statements: ["ST-F-037", "ST-F-038", "ST-F-039", "ST-F-041"], responses: ["agree", "disagree", "wonder", "opinion"] } }],
  contradicts: [
    { statement: "ST-F-038", response: "agree" },
    { statement: "ST-F-037", response: "disagree" },
  ],
};
const SYNTHETIC_DISPUTE: ResourceDispute = {
  kind: "dispute",
  id: "recurrence-claims",
  signs: [
    { statement: "ST-F-037", row: "W13-recurrence-037" },
    { statement: "ST-F-038", row: "W13-recurrence-038" },
  ],
  triggers: [{ answer: { statements: RISK, responses: ["agree", "disagree", "wonder", "opinion"] } }],
  card: "recurrence",
};
// In P4's order: the cards, the synthetic card, the risk dispute, the synthetic dispute, the note last.
const WITH_SYNTHETIC: readonly ResourceOffer[] = [
  ...FLOOD_RESOURCES.filter((o) => o.kind === "card"),
  SYNTHETIC_CARD,
  ...FLOOD_RESOURCES.filter((o) => o.kind === "dispute"),
  SYNTHETIC_DISPUTE,
  ...FLOOD_RESOURCES.filter((o) => o.kind === "note"),
];

const words = (id: string): string => FLOOD_STATEMENTS.find((s) => s.id === id)!.words;
function pose(r: LiveRecord, id: string): number {
  return r.record.append({ kind: "statement", statementId: id, presenter: "activity", words: words(id), response: null, supportSeq: null }).seq;
}
function stance(r: LiveRecord, id: string, response: "agree" | "disagree", posedSeq: number): number {
  return r.record.append({ kind: "statement", statementId: id, posedSeq, response, evidence: [], noEvidence: "not-seen-yet", prediction: null, assistance: "prompted-content", supportSeq: null }).seq;
}
function wonder(r: LiveRecord, id: string, posedSeq: number): number {
  return r.record.append({ kind: "statement", statementId: id, posedSeq, response: "wonder", evidence: [], prediction: { text: "an invented guess", frame: null }, assistance: "prompted-content", supportSeq: null }).seq;
}

describe("when: each offer only after its trigger, at most once per visit", () => {
  it("the water-table and levees cards at their first acts, and never again in the visit; again in a new visit", () => {
    const r = new LiveRecord("a2p6", "p4-acts");
    r.ev("RainIntensityUpdated", { value: "Heavy" });
    r.ev("SidePanelTabChanged", { value: "maps" });
    expect(short(r.entries(), "a2p6")).toEqual([]);
    r.ev("SidePanelTabChanged", { value: "gauge2" });
    const gauge = seqOf(r);
    r.ev("SidePanelTabChanged", { value: "gauge1" });
    r.ev("StartingWaterLevelUpdated", { value: "High" });
    r.ev("AddRemoveLeveeModeEnabled");
    const levee = seqOf(r);
    r.ev("AddRemoveLeveeModeDisabled");
    r.ev("AddRemoveLeveeModeEnabled");
    expect(short(r.entries(), "a2p6")).toEqual([
      ["water-table", gauge, gauge],
      ["levees", levee, levee],
    ]);
    r.rung("a2p6");
    r.ev("StartingWaterLevelUpdated", { value: "Low" });
    const again = seqOf(r);
    expect(short(r.entries(), "a2p6").slice(2)).toEqual([["water-table", again, again]]);
  });

  it("nothing is offered on a visit to another page, and nothing before any trigger", () => {
    const r = new LiveRecord("a2p1", "p4-other-page");
    r.ev("SidePanelTabChanged", { value: "gauge1" });
    r.ev("AddRemoveLeveeModeEnabled");
    expect(short(r.entries(), "a2p6")).toEqual([]);
    const q = new LiveRecord("a2p6", "p4-no-trigger");
    q.ev("RainIntensityUpdated", { value: "Heavy" });
    q.start().ev("SimulationEnded", { reason: "ByItself", outcome: {} });
    expect(short(q.entries(), "a2p6")).toEqual([]);
  });

  it("a trigger while a run is open (a pause included) waits for the visit's first entry with no run open", () => {
    const r = new LiveRecord("a2p6", "p4-open-run");
    r.start();
    r.ev("SidePanelTabChanged", { value: "gauge1" });
    const gauge = seqOf(r);
    r.pause(40);
    expect(short(r.entries(), "a2p6")).toEqual([]);
    r.resume();
    r.ev("SimulationEnded", { reason: "ByItself", outcome: {} });
    const end = seqOf(r);
    expect(short(r.entries(), "a2p6")).toEqual([["water-table", end, gauge]]);
  });

  it("a trigger in a run still open when the visit ends is not carried into the next visit", () => {
    const r = new LiveRecord("a2p6", "p4-open-leave");
    r.start();
    r.ev("SidePanelTabChanged", { value: "gauge1" });
    r.rung("a2p1");
    r.rung("a2p6");
    r.ev("RainIntensityUpdated", { value: "Light" });
    expect(short(r.entries(), "a2p6")).toEqual([]);
  });
});

describe("the four factor names (W11, answer d3): once two factor claims each have an exposed piece", () => {
  it("at the first reading entry where two of ST-F-001, 008, 011, 014 are exposed, and only at reading entries", () => {
    expect([...FACTOR_CLAIMS]).toEqual(["ST-F-001", "ST-F-008", "ST-F-011", "ST-F-014"]);
    const r = new LiveRecord("a2p1", "p4-factors");
    r.start().ev("SimulationEnded", { reason: "ByItself", outcome: {} });
    const firstEnd = seqOf(r);
    r.ev("SimulationRestarted");
    r.ev("RainIntensityUpdated", { value: "Light" });
    const rain = seqOf(r);
    r.start().ev("SimulationEnded", { reason: "ByItself", outcome: {} });
    const secondEnd = seqOf(r);
    // One factor until the rain change, two from it on: the card waits for the next reading entry (the second end).
    const exposedOf: ExposedOf = (entries) => new Set(entries.at(-1)!.seq >= rain ? ["ST-F-001", "ST-F-008", "ST-F-028"] : ["ST-F-001", "ST-F-002"]);
    expect(short(r.entries(), "a2p1", exposedOf)).toEqual([["flood-diamond", secondEnd, secondEnd]]);
    expect(secondEnd).toBeGreaterThan(firstEnd);
  });

  it("through the real snapshot: the F3 fixture tiers-a2p1 exposes one factor claim (ST-F-001), so no card", () => {
    const entries = JSON.parse(readFileSync(join(REPO, "fixtures/claims-map/tiers-a2p1.entries.json"), "utf8")) as EvidenceEntry[];
    const expected = JSON.parse(readFileSync(join(REPO, "fixtures/claims-map/tiers-a2p1.expected.json"), "utf8")) as { claims: { id: string; exposed: unknown[] }[] };
    expect(expected.claims.filter((c) => (FACTOR_CLAIMS as readonly string[]).includes(c.id) && c.exposed.length > 0).map((c) => c.id)).toEqual(["ST-F-001"]);
    expect(resourcesDue(entries, "a2p1").due.filter((d) => d.offer === "flood-diamond")).toEqual([]);
  });

  it("on the open page (not known to the claims maps) nothing is exposed and nothing throws", () => {
    const r = new LiveRecord("open", "p4-open-page");
    r.start().ev("SimulationEnded", { reason: "ByItself", outcome: {} });
    expect(resourcesDue(r.entries(), "open").due).toEqual([]);
  });
});

describe("never a correction: no card is offered in reply to a stance it contradicts", () => {
  it("(RC2: on the synthetic table) the recurrence card after a rival stance (agree with ST-F-038, or disagree with ST-F-037) is withheld; after the other answers it is offered", () => {
    const rival = new LiveRecord("a2p6", "p4-rival");
    const p = pose(rival, "ST-F-038");
    const agree038 = stance(rival, "ST-F-038", "agree", p);
    const r1 = resourcesDue(rival.entries(), "a2p6", WITH_SYNTHETIC, { exposedOf: nothingExposed });
    expect(r1.due.filter((d) => d.offer === "recurrence")).toEqual([]);
    expect(r1.withheld).toEqual([{ offer: "recurrence", seq: agree038, why: "the student's latest answer on ST-F-038 is agree, which this card contradicts" }]);

    const other = new LiveRecord("a2p6", "p4-not-rival");
    const q = pose(other, "ST-F-038");
    const disagree038 = stance(other, "ST-F-038", "disagree", q);
    expect(short(other.entries(), "a2p6", nothingExposed, WITH_SYNTHETIC).filter(([o]) => o === "recurrence")).toEqual([["recurrence", disagree038, disagree038]]);

    const d037 = new LiveRecord("a2p6", "p4-rival-037");
    const s = pose(d037, "ST-F-037");
    stance(d037, "ST-F-037", "disagree", s);
    expect(short(d037.entries(), "a2p6", nothingExposed, WITH_SYNTHETIC).filter(([o]) => o === "recurrence")).toEqual([]);
    const a037 = new LiveRecord("a2p6", "p4-agree-037");
    const t = pose(a037, "ST-F-037");
    const agree037 = stance(a037, "ST-F-037", "agree", t);
    expect(short(a037.entries(), "a2p6", nothingExposed, WITH_SYNTHETIC).filter(([o]) => o === "recurrence")).toEqual([["recurrence", agree037, agree037]]);
    // RC2: on the product's table nothing of recurrence is offered or withheld.
    expect(resourcesDue(rival.entries(), "a2p6", FLOOD_RESOURCES, { exposedOf: nothingExposed }).withheld).toEqual([]);
    expect(short(a037.entries(), "a2p6").filter(([o]) => String(o).startsWith("recurrence"))).toEqual([]);
  });

  it("(RC2: on the synthetic table) an earlier rival stance still holds the card back when the family raises the recurrence claims", () => {
    const r = new LiveRecord("a2p6", "p4-rival-then-dispute");
    const p = pose(r, "ST-F-038");
    const rivalSeq = stance(r, "ST-F-038", "agree", p);
    r.rung("a2p6");
    const risk = pose(r, "ST-F-013");
    const answer = stance(r, "ST-F-013", "agree", risk);
    const out = resourcesDue(r.entries(), "a2p6", WITH_SYNTHETIC, { exposedOf: nothingExposed });
    // The note at the rival stance (ST-F-038 is outside the model); in the next visit the risk dispute at the posing,
    // the recurrence dispute at the answer; the recurrence card withheld both times.
    // Unit CG2 (plan 020, 2026-12-09, CG1's best guess CG-11; docs/completion/020-CG2.md; was also
    // ["about-model", "note", answer] last): ST-F-013 is now a claim record a run can bear on (floodBearsOnRuns true), so
    // an agree on it no longer brings the note (D6, as unit I2 reads it).
    expect(out.due.map((d) => [d.offer, d.kind, d.seq])).toEqual([
      ["about-model", "note", rivalSeq],
      ["risk-claims", "dispute", risk],
      ["recurrence-claims", "dispute", answer],
    ]);
    expect(out.due.some((d) => d.offer === "recurrence" && d.kind === "card" && d.seq === answer)).toBe(false);
    expect(out.withheld.map((w) => [w.offer, w.seq])).toEqual([
      ["recurrence", rivalSeq],
      ["recurrence", answer],
    ]);
  });

  it("every card's contradicts rows name approved statements; (RC2) with the recurrence card removed, no product card bears on a stance", () => {
    for (const o of FLOOD_RESOURCES) {
      if (o.kind === "dispute") continue;
      for (const c of o.contradicts) expect(FLOOD_STATEMENTS.some((s) => s.id === c.statement)).toBe(true);
    }
    expect(FLOOD_RESOURCES.filter((o) => o.kind !== "dispute" && o.contradicts.length > 0).map((o) => o.id)).toEqual([]);
  });
});

describe("the note and the disputes", () => {
  it("the family looks at the note after an agree or disagree on a statement no run can bear on (D6), not after one a run can bear on, nor after a Wonder", () => {
    const r = new LiveRecord("a3p4", "p4-note");
    const p = pose(r, "ST-F-035");
    wonder(r, "ST-F-035", p);
    expect(short(r.entries(), "a3p4")).toEqual([]);
    const q = pose(r, "ST-F-014");
    stance(r, "ST-F-014", "agree", q);
    expect(short(r.entries(), "a3p4")).toEqual([]);
    const s = pose(r, "ST-F-035");
    const disagree = stance(r, "ST-F-035", "disagree", s);
    expect(short(r.entries(), "a3p4")).toEqual([["about-model", disagree, disagree]]);
  });

  it("risk is raised at the first risk card's posing, once a visit; (RC2) the first answer on a risk card raises no recurrence claims and no card", () => {
    const r = new LiveRecord("a2p6", "p4-disputes");
    const p1 = pose(r, "ST-F-012");
    const p2 = pose(r, "ST-F-013");
    const a1 = r.record.append({ kind: "statement", statementId: "ST-F-012", posedSeq: p1, response: "opinion", assistance: "prompted-content", supportSeq: null }).seq;
    stance(r, "ST-F-013", "agree", p2);
    // Unit CG2 (plan 020, 2026-12-09, CG1's best guess CG-11; docs/completion/020-CG2.md; was also
    // ["about-model", seqOf(r), seqOf(r)] last in both lists, and "about-model:note" last in kinds): ST-F-013 is now a
    // claim record a run can bear on, so the agree on it no longer brings the note (D6, as unit I2 reads it).
    expect(short(r.entries(), "a2p6")).toEqual([
      ["risk-claims", p1, p1],
    ]);
    const kinds = resourcesDue(r.entries(), "a2p6", FLOOD_RESOURCES, { exposedOf: nothingExposed }).due.map((d) => `${d.offer}:${d.kind}`);
    expect(kinds).toEqual(["risk-claims:dispute"]);
    // P4's order on the synthetic table (the dispute and its card at the first answer), for the mechanism.
    expect(short(r.entries(), "a2p6", nothingExposed, WITH_SYNTHETIC)).toEqual([
      ["risk-claims", p1, p1],
      ["recurrence-claims", a1, a1],
      ["recurrence", a1, a1],
    ]);
  });

  // Plan 018 unit W1: changed by the owner's wording marks (docs/completion/018-W1-marks.md): the three W13 risk rows' places are confirmed, so the risk signs are not drafts and are held
  // without drafts=1 too; the recurrence rows are not confirmed (was: draft true, and no sign of either dispute without
  // drafts=1).
  it("the signs: risk on a2p6 is ST-F-013 against ST-F-012; on a3p4 ST-F-016 joins; two siblings hold two; one sibling raises nothing; no recurrence sign without drafts=1", () => {
    const risk = FLOOD_RESOURCES.find((o): o is ResourceDispute => o.kind === "dispute" && o.id === "risk-claims")!;
    // RC2: the recurrence dispute is the synthetic re-creation (removed from the product).
    const rec = SYNTHETIC_DISPUTE;
    const three = [...SIBLINGS] as SiblingId[];
    expect(disputeSigns(risk, "a2p6", three, DRAFTS)).toEqual({
      signs: [
        { sibling: "chick", idea: "ST-F-013", text: words("ST-F-013"), row: "W13-risk-013", draft: false },
        { sibling: "crocodile", idea: "ST-F-012", text: words("ST-F-012"), row: "W13-risk-012", draft: false },
      ],
      spare: "rabbit",
    });
    expect(disputeSigns(risk, "a3p4", three, DRAFTS)!.signs.map((s) => s.idea)).toEqual(["ST-F-013", "ST-F-012", "ST-F-016"]);
    expect(disputeSigns(risk, "a3p4", three, DRAFTS)!.spare).toBeNull();
    expect(disputeSigns(risk, "a3p4", ["chick", "rabbit"], DRAFTS)!.signs.map((s) => s.idea)).toEqual(["ST-F-013", "ST-F-012"]);
    expect(disputeSigns(risk, "a3p4", ["chick"], DRAFTS)).toBeNull();
    expect(disputeSigns(rec, "a2p6", three, DRAFTS)!.signs.map((s) => [s.sibling, s.idea])).toEqual([
      ["chick", "ST-F-037"],
      ["crocodile", "ST-F-038"],
    ]);
    for (const page of ["a2p6", "a3p4", "a5p4"]) expect(disputeSigns(risk, page, three, PLAIN)).toEqual(disputeSigns(risk, page, three, DRAFTS));
    for (const page of ["a2p6", "a3p4", "a5p4"]) expect(disputeSigns(rec, page, three, PLAIN)).toBeNull();
  });

  it("ST-F-040 is never named, every statement named is approved, and no row names a Lab model route", () => {
    expect(JSON.stringify(FLOOD_RESOURCES)).not.toContain("ST-F-040");
    const named = JSON.stringify(FLOOD_RESOURCES).match(/ST-F-\d{3}/g)!;
    for (const id of new Set(named)) expect(FLOOD_STATEMENTS.some((s) => s.id === id), id).toBe(true);
    expect(JSON.stringify(FLOOD_RESOURCES).toLowerCase()).not.toContain("companion");
  });
});

describe("what: words only through the wording table (TD5), no picture, licences as the W5 rows give them", () => {
  const rows = new Map(FLOOD_SCAFFOLD_WORDS.map((r) => [r.id, r]));
  const authored = JSON.parse(readFileSync(join(REPO, "docs/pedagogy/store/authored/scaffold-wording-flood.json"), "utf8")) as { rows: { id: string; source: string }[] };
  const sourceOf = (id: string): string => authored.rows.find((r) => r.id === id)!.source;

  // Plan 018 unit W1: changed by the owner's wording marks (docs/completion/018-W1-marks.md): every card's and the note's rows are approved, so they have the same words without drafts=1 as
  // with it, none marked (was: "without drafts=1 no card, no note and no sign has words; with it every line is marked
  // draft": cardLines and noteLines null without drafts=1, every line draft with it).
  it("without drafts=1 every card and the note have the same words as with drafts=1; no line is marked draft", () => {
    for (const o of FLOOD_RESOURCES) {
      if (o.kind === "card") {
        expect(cardLines(o, PLAIN)).toEqual(cardLines(o, DRAFTS));
        expect(cardLines(o, "?resources=1&drafts=0")).toEqual(cardLines(o, DRAFTS));
        const w = cardLines(o, DRAFTS)!;
        expect([w.title, ...w.lines].every((l) => !l.draft)).toBe(true);
        // Plan 019, unit R2: a title row with no parts (W9-hazard, W9-impact) is its one string (was: parts[0] only).
        expect(w.title.text).toBe(rows.get(o.titleRow)!.parts[0] ?? rows.get(o.titleRow)!.text);
        expect(w.lines.length).toBe(o.textRows.length);
      }
      if (o.kind === "note") {
        expect(noteLines(o, PLAIN)).toEqual(noteLines(o, DRAFTS));
        expect(noteLines(o, DRAFTS)!.lines.map((l) => l.row)).toEqual(o.lineRows);
      }
    }
  });

  it("the factor names say nothing of how the factors act together (d3)", () => {
    const fd = FLOOD_RESOURCES.find((o): o is ResourceCard => o.id === "flood-diamond")!;
    const text = cardLines(fd, DRAFTS)!.lines.map((l) => l.text).join(" ").toLowerCase();
    for (const w of ["together", "decide", "because", "cause", "depends"]) expect(text).not.toContain(w);
  });

  it("each picture's licence note agrees with its W5 row's source cell, and only an established licence is marked established", () => {
    for (const o of FLOOD_RESOURCES) {
      if (o.kind !== "card") continue;
      const src = sourceOf(o.titleRow);
      for (const p of o.pictures) {
        if (p.established) expect(src).toContain("module's own, non-commercial attribution");
        else expect(src).toContain("not established");
      }
    }
    expect(sourceOf("W5-levees")).toContain("Without an established licence the card is text only");
    expect(sourceOf("W5-flood-diamond")).toContain("The card works without it");
    expect(sourceOf("W5-recurrence")).toContain("Text only");
  });

  it("every row named, built or not built, is a row of the generated table", () => {
    for (const o of FLOOD_RESOURCES) {
      const ids = o.kind === "card" ? [o.titleRow, ...o.textRows] : o.kind === "note" ? [o.titleRow, ...o.lineRows] : o.signs.map((s) => s.row);
      for (const id of ids) expect(rows.has(id), id).toBe(true);
    }
    for (const n of NOT_BUILT) expect(rows.has(n.row), n.row).toBe(true);
  });
});

// ---- The page (jsdom) -------------------------------------------------------------------------------------------

function surface() {
  const root = document.createElement("div");
  const thinking = document.createElement("div");
  root.appendChild(thinking);
  document.body.replaceChildren(root);
  return { root, thinking } as unknown as Parameters<typeof mountResources>[0]["surface"];
}
function fakeDispatch() {
  const requests: ActionRequest[] = [];
  let seq = 1000;
  const dispatch = (request: ActionRequest) => {
    requests.push(request);
    const outcome = Promise.resolve({ ok: true, seq: ++seq });
    return { accepted: outcome, completed: outcome };
  };
  return { requests, dispatch };
}
const flood = { key: "flooding-model" } as Parameters<typeof mountResources>[0]["sim"];

describe("the page", () => {
  it("without resources=1 nothing exists; on another simulation the switch is refused", () => {
    const r = new LiveRecord("a2p6", "p4-off");
    const s = surface();
    expect(mountResources({ sim: flood, debug: {} as never, surface: s }, r.record, "a2p6", "?drafts=1")).toBeNull();
    const debug: Record<string, unknown> = {};
    // Plan 019, unit R2: wildfire now has a resources member (its cards and note), so the refusal is shown on Connected
    // Bio, which has none (was: on "wildfire-model"; the refusal's words are unchanged).
    expect(mountResources({ sim: { key: "connected-bio-spaces" } as never, debug: debug as never, surface: s }, r.record, "a2p6", DRAFTS)).toBeNull();
    expect(debug.resourcesRefused).toBe('resources=1 is refused: it is flood\'s switch, and the simulation is "connected-bio-spaces"');
    expect(document.body.innerHTML).toBe("<div><div></div></div>");
  });

  // Plan 018 unit W1: changed by the owner's wording marks (docs/completion/018-W1-marks.md): the rows these offers use are approved (the risk rows' places confirmed), so without drafts=1
  // every trigger fires and the same is drawn and dispatched as with drafts=1, unmarked (was: "(every row a draft) ...
  // nothing is drawn and the family does nothing": requests [], the body "<div><div></div></div>", every log line not shown).
  it("with resources=1 and no drafts=1 (the rows approved): every trigger fires, and the same is drawn and dispatched as with drafts=1, unmarked", async () => {
    const run = async (search: string) => {
      document.body.innerHTML = "";
      const r = new LiveRecord("a2p6", "p4-plain");
      const s = surface();
      const { requests, dispatch } = fakeDispatch();
      const h = mountResources({ sim: flood, debug: {} as never, surface: s }, r.record, "a2p6", search, { siblings: [...SIBLINGS], dispatch, exposedOf: nothingExposed })!;
      r.ev("SidePanelTabChanged", { value: "gauge1" });
      r.ev("AddRemoveLeveeModeEnabled");
      pose(r, "ST-F-013");
      // Unit CG2 (plan 020, 2026-12-09, CG1's best guess CG-11; docs/completion/020-CG2.md; was the agree on ST-F-013,
      // posed above): ST-F-013 is now a claim record a run can bear on, so its agree no longer brings the note. The agree
      // is given on ST-F-007 (about: procedure, a statement of a2p6 no run can bear on), so every trigger still fires.
      const q = pose(r, "ST-F-007");
      stance(r, "ST-F-007", "agree", q);
      await h.idle();
      return { due: h.due().due.map((d) => d.offer), requests: [...requests], showing: h.showing(), log: h.log(), marked: document.querySelectorAll("[data-wording]").length };
    };
    const plain = await run(PLAIN);
    expect(plain.due).toEqual(["water-table", "levees", "risk-claims", "about-model"]);
    expect(plain.marked).toBe(0);
    const { marked: _m, ...withDrafts } = await run(DRAFTS);
    const { marked: _p, ...plainRest } = plain;
    expect(plainRest).toEqual(withDrafts);
  });

  // Plan 018, unit RC1 replaced the family's part of this test (docs/completion/018-RC1.md, "P4's tests, changed"): the
  // note and cards are in the tray, not the column (data-tray, not data-resources); a card arrives as its title only
  // (its text is in the larger view); Hazbot, not a sibling, looks and points at an arriving card and at the note
  // (lookAt + pointAt, surface tray-card); the risk dispute's familyEnter names only the two sign holders (the spare
  // sibling entered only to look at the recurrence card). The when, the disputes' signs and the log are P4's, unchanged.
  // Plan 018, unit RC2: Hazbot walks (moveTo) between its look and its point; the agree sends it home (goHome) before
  // the note's usher; the recurrence claims and card are gone (the owner's ruling).
  it("with drafts=1 and a family: the note from the start, cards in the tray, Hazbot points at each arrival, the family holds the signs; nothing else is dispatched", async () => {
    const r = new LiveRecord("a2p6", "p4-drafts");
    const s = surface();
    const { requests, dispatch } = fakeDispatch();
    const h = mountResources({ sim: flood, debug: {} as never, surface: s }, r.record, "a2p6", DRAFTS, { siblings: [...SIBLINGS], dispatch, exposedOf: nothingExposed })!;
    const root = (s as unknown as { root: HTMLElement }).root;
    expect(root.dataset.tray).toBe("flood");
    const tray = root.querySelector('[data-testid="resource-tray"]')!;
    const note = tray.querySelector('[data-testid="resource-note"]')!;
    // Plan 018 unit W1: changed by the owner's wording marks (docs/completion/018-W1-marks.md): W6-title B "What this model leaves out", approved, unmarked (was "About this model [draft]",
    // data-wording "draft"); the water-table card approved, unmarked (was "The water table [draft]").
    expect(note.textContent).toBe("What this model leaves out");
    expect(note.getAttribute("data-wording")).toBeNull();
    expect(tray.querySelectorAll('[data-testid="resource-card"]').length).toBe(0);

    r.ev("SidePanelTabChanged", { value: "gauge1" });
    await h.idle();
    const card = tray.querySelector('[data-testid="resource-card"][data-card="water-table"]')!;
    expect(card.textContent).toBe("The water table");
    expect(requests).toEqual([
      { source: "rules", action: { type: "lookAt", target: { kind: "surface", id: "tray-card" } } },
      { source: "rules", action: { type: "moveTo", target: { kind: "surface", id: "tray-card" } } },
      { source: "rules", action: { type: "pointAt", target: { kind: "surface", id: "tray-card" } } },
    ]);

    requests.length = 0;
    pose(r, "ST-F-013");
    await h.idle();
    expect(requests).toEqual([
      { source: "rules", action: { type: "familyEnter", siblings: ["chick", "crocodile"] } },
      {
        source: "rules",
        action: {
          type: "showSigns",
          presenter: "sibling",
          signs: [
            { sibling: "chick", idea: "ST-F-013", text: words("ST-F-013") },
            { sibling: "crocodile", idea: "ST-F-012", text: words("ST-F-012") },
          ],
          layout: "stagger",
        },
      },
    ]);
    // Plan 018 unit W1: changed by the owner's wording marks (docs/completion/018-W1-marks.md): the risk rows' places are confirmed, so no sign is a draft and no "[draft]" dispute marker is
    // drawn (was: the marker with data-rows "W13-risk-013 W13-risk-012").
    expect(tray.querySelector('[data-testid="resource-dispute"][data-dispute="risk-claims"]')).toBeNull();

    // Unit CG2 (plan 020, 2026-12-09, CG1's best guess CG-11; docs/completion/020-CG2.md; was the agree on ST-F-013,
    // the card posed above, "a statement no run can bear on"): ST-F-013 is now a claim record a run can bear on, so the
    // agree is given on ST-F-007 (about: procedure, a statement of a2p6), posed here; everything after is unchanged.
    pose(r, "ST-F-007");
    requests.length = 0;
    const posed = r.entries().filter((e) => e.kind === "statement").at(-1)!.seq;
    stance(r, "ST-F-007", "agree", posed);
    await h.idle();
    // RC2: the agree sends Hazbot home; no recurrence claims and no card; Hazbot walks to and points at the note
    // (ST-F-007 is a statement no run can bear on).
    expect(requests.map((q) => q.action.type)).toEqual(["goHome", "lookAt", "moveTo", "pointAt"]);
    expect(tray.querySelector('[data-card="recurrence"]')).toBeNull();
    expect(h.tray().items.find((i) => i.ushered)).toEqual({ id: "about-model", kind: "note", ushered: true });
    expect(h.showing()).toEqual({ cards: ["water-table"], note: true, disputes: ["risk-claims"] });

    // The family dispatches nothing for cards or the note: only its two dispute actions, all from source rules.
    const all = h.log();
    expect(all.filter((l) => l.shown).map((l) => l.offer)).toEqual(["water-table", "risk-claims", "about-model"]);
    expect(document.querySelectorAll("img").length).toBe(0);

    // A new visit clears the markers and keeps the note; (RC2, the owner: "…then remain in the tray") the arrived card
    // stays (RC1: the cards were cleared).
    r.rung("a2p6");
    expect(tray.querySelectorAll('[data-testid="resource-dispute"]').length).toBe(0);
    expect([...tray.querySelectorAll<HTMLElement>('[data-testid="resource-card"]')].map((el) => el.dataset.card)).toEqual(["water-table"]);
    expect(tray.querySelector('[data-testid="resource-note"]')).not.toBeNull();
  });

  it("without a family the cards still appear in the column and nothing is dispatched; a dispute is not raised", async () => {
    const r = new LiveRecord("a2p6", "p4-no-family");
    const s = surface();
    const h = mountResources({ sim: flood, debug: {} as never, surface: s }, r.record, "a2p6", DRAFTS, { exposedOf: nothingExposed })!;
    r.ev("StartingWaterLevelUpdated", { value: "High" });
    pose(r, "ST-F-012");
    await h.idle();
    expect(h.showing()).toEqual({ cards: ["water-table"], note: true, disputes: [] });
    expect(h.log().find((l) => l.offer === "risk-claims")).toMatchObject({ shown: false, why: "a dispute needs a family of two or more on the page" });
  });

  it("the record as it stands at mount is read, never shown", async () => {
    const r = new LiveRecord("a2p6", "p4-mount");
    r.ev("SidePanelTabChanged", { value: "gauge1" });
    const s = surface();
    const h = mountResources({ sim: flood, debug: {} as never, surface: s }, r.record, "a2p6", DRAFTS, { exposedOf: nothingExposed })!;
    r.ev("StartingWaterLevelUpdated", { value: "High" });
    await h.idle();
    expect(h.showing().cards).toEqual([]);
  });
});
