import { existsSync, readFileSync, writeFileSync } from "node:fs";
import type { AttachmentStance, EvidenceEntry, ThinkingFrame } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import {
  DEFAULT_ZONE,
  FIXTURE_NAMES,
  RESULTS,
  RUNG_1,
  SPARK_A,
  SPARK_B,
  STATE_FIXTURE_NAMES,
  Session,
  endPayload,
  startPayload,
  type Zone,
  type ZoneResult,
} from "../../../../../fixtures/wildfire-model/engine/generate";
import { exportJsonl, parseJsonl } from "../../evidence/export";
import { NOT_REPRODUCIBLE_BEFORE_REPLAY, attachmentsOf, itemOf, latestThink, shelf, wordingOf } from "../../evidence/saved";
import { deriveFacts } from "./index";
import { NO_BEARING, deriveSavedFacts, latestThinkSeq, shelfOf, standingOn, wordingSeqOf, type SavedFacts } from "./saved";

// Plan 005, unit V4: the saved facts, a fold of its own beside `Facts`.
//
// The fixture `saved-and-attached` is written by the REAL record through the
// engine fixtures' Session driver (fixtures/wildfire-model/engine/generate.ts,
// imported, not edited), as plan 007's statement fixture is. It is NOT in
// FIXTURE_NAMES or STATE_FIXTURE_NAMES and NOT in the engine/ directory:
//  - fixtures.test.ts pins FIXTURE_NAMES at exactly six, and state/
//    fixtures.test.ts pins eight engine fixtures; registering it would change
//    those expected values;
//  - evidence/no-operate-fixtures.test.ts counts the .jsonl files in
//    fixtures/wildfire-model/engine/ and expects ten in all; a file there
//    would make it eleven.
// So it lives beside evidence-statement.jsonl, in fixtures/wildfire-model/,
// and is checked here only (docs/completion/V4.md, "the fixture").
//
// Regenerate: cd apps/activity && HAZBOT_WRITE_FIXTURES=1 npx vitest run src/engine/facts/saved.test.ts
// Without the variable the test checks both files on disk equal what this
// builds, byte for byte.

const FIX = new URL("../../../../../fixtures/wildfire-model/engine/", import.meta.url);
const NAME = "saved-and-attached";
const JSONL = new URL(`${NAME}.jsonl`, FIX);
const EXPECTED = new URL(`${NAME}.saved.json`, FIX);
const WRITE = process.env.HAZBOT_WRITE_FIXTURES === "1";
const json = (x: unknown) => JSON.stringify(x, null, 2) + "\n";

const RUNG_2 = "a2p4";
const DROUGHT_SPREAD: ThinkingFrame = { variable: "drought", outcome: "spread", direction: "increase" };
const DROUGHT_AREA: ThinkingFrame = { variable: "drought", outcome: "burned-area", direction: "increase" };
const MEDIUM_ZONE_2: readonly Zone[] = [DEFAULT_ZONE, ["Plains", "Shrub", "Medium Drought"]];
const { FLAT_1, FLAT_2, MEDIUM, DRY_0, DRY_2 } = RESULTS;

// ---- A small vocabulary over the Session driver -----------------------------------

// Every record built in this file, for the agreement test at the end.
const sessions: Session[] = [];
const session = (name: string, rung: string): Session => {
  const s = new Session(name, rung);
  sessions.push(s);
  return s;
};

// The start entry alone (Session.run appends a start and an end), with the
// payload Session.run uses: a spark in each zone.
const startData = (zones: readonly Zone[]) => startPayload({ zones, sparks: [SPARK_A, SPARK_B] });
const startOnly = (s: Session, zones: readonly Zone[] = [DEFAULT_ZONE, DEFAULT_ZONE]): EvidenceEntry => s.ev("SimulationStarted", startData(zones));
const end = (s: Session, zones: readonly ZoneResult[]) => s.ev("SimulationEnded", endPayload(zones));
const pause = (s: Session, zones: readonly ZoneResult[]) => s.ev("SimulationStopped", { outcome: endPayload(zones).outcome });

function save(s: Session, startedSeq: number, pausedSeq: number | null = null): string {
  const id = itemOf(s.entries(), startedSeq, pausedSeq)!;
  s.record.append({ kind: "saved", ...id, pieces: ["picture"], reproducible: false, reason: NOT_REPRODUCIBLE_BEFORE_REPLAY });
  return id.item;
}
const attachment = (s: Session, op: "attach" | "detach" | "keep", item: string, stance: AttachmentStance, thinkingSeq: number) =>
  s.record.append({ kind: "attachment", op, item, stance, thinkingSeq });
const unsave = (s: Session, item: string) => s.record.append({ kind: "unsaved", item });

// ---- The fixture -------------------------------------------------------------------

// One session on A2P3 (drought). Every sentence is invented.
//  1. A fair test of drought (zone 2 Medium); burns out; the run is saved.
//  2. Restart; Setup back to identical zones; Start, pause, save the moment;
//     resume; burns out (run 2: zones identical).
//  3. The idea, v1 (drought → spread). Attach run 1 `supports` and the moment
//     `supports`; then change the moment's stance to `against` (a detach and
//     an attach).
//  4. Restart; a second drought contrast (No vs Medium); burns out; saved,
//     and never attached (run 3).
//  5. Reworded, v2 (drought → burned area); the box asks; "keep": a `keep`
//     entry for each of the two.
//  6. The moment detached from v2.
//  7. Reworded again, v3, as free text; the box asks (run 1 is on v2); "leave
//     them": nothing appended, v3 has none.
//  8. The moment attached to v3 `against`.
//  9. Run 1 removed from the shelf (it stays attached to v1 and v2).
function buildSavedAndAttached(): readonly EvidenceEntry[] {
  const s = session(NAME, RUNG_1);
  s.setup([{ zone: 1, moisture: "Medium Drought" }]);
  s.sparks([SPARK_A, SPARK_B]);
  const s1 = startOnly(s, MEDIUM_ZONE_2);
  end(s, [FLAT_1, MEDIUM]);
  const run1 = save(s, s1.seq);
  s.restart([FLAT_1, MEDIUM]);

  s.setup([{ zone: 1, moisture: "Mild Drought" }]);
  const s2 = startOnly(s);
  const p2 = pause(s, [{ acres: 2120.5, percent: 1.9084, rates: [0.0114, 0.0342] }, { acres: 1980.25, percent: 1.7822, rates: [0.0114, 0.0228] }]);
  const moment = save(s, s2.seq, p2.seq);
  s.ev("SimulationStarted", startData([DEFAULT_ZONE, DEFAULT_ZONE]));
  end(s, [FLAT_1, FLAT_2]);

  const v1 = s.think("think", 1, null, "If I increase drought, then spread will increase", DROUGHT_SPREAD, "the drier zone burned faster");
  attachment(s, "attach", run1, "supports", v1.seq);
  attachment(s, "attach", moment, "supports", v1.seq);
  attachment(s, "detach", moment, "supports", v1.seq);
  attachment(s, "attach", moment, "against", v1.seq);

  s.restart([FLAT_1, FLAT_2]);
  s.setup([{ zone: 0, moisture: "No Drought" }, { zone: 1, moisture: "Medium Drought" }]);
  const s3 = startOnly(s, [["Plains", "Shrub", "No Drought"], ["Plains", "Shrub", "Medium Drought"]]);
  end(s, [DRY_0, DRY_2]);
  save(s, s3.seq);

  const v2 = s.think("think", 2, v1.seq, "If I increase drought, then burned area will increase", DROUGHT_AREA, "more of the dry zone burned");
  attachment(s, "keep", run1, "supports", v2.seq);
  attachment(s, "keep", moment, "against", v2.seq);
  attachment(s, "detach", moment, "against", v2.seq);

  const v3 = s.think("think", 3, v2.seq, "Dry land burns more", null);
  attachment(s, "attach", moment, "against", v3.seq);
  unsave(s, run1);
  return s.entries();
}

describe("the saved-and-attached fixture", () => {
  it("is not registered with the engine fixtures (it stands alone)", () => {
    expect(FIXTURE_NAMES).not.toContain(NAME);
    expect(STATE_FIXTURE_NAMES).not.toContain(NAME);
  });

  it("JSONL on disk is exactly what the builder writes, and round-trips", () => {
    const built = exportJsonl(buildSavedAndAttached());
    if (WRITE) writeFileSync(JSONL, built);
    expect(readFileSync(JSONL, "utf8")).toBe(built);
    expect(exportJsonl(parseJsonl(built))).toBe(built);
  });

  it("is a valid record: parsed with every check, seqs contiguous from 1, one session, no action of any kind", () => {
    const entries = parseJsonl(readFileSync(JSONL, "utf8"));
    expect(entries.map((e) => e.seq)).toEqual(entries.map((_, i) => i + 1));
    expect(entries.filter((e) => e.kind === "session")).toHaveLength(1);
    expect(entries.some((e) => e.kind === "action-dispatched" || e.kind === "action-rejected")).toBe(false);
    const kinds = entries.map((e) => e.kind);
    for (const k of ["saved", "unsaved", "attachment", "thinking"] as const) expect(kinds).toContain(k);
  });

  it("saved facts equal the checked-in .saved.json exactly", () => {
    const facts = deriveSavedFacts(parseJsonl(readFileSync(JSONL, "utf8")));
    if (WRITE) writeFileSync(EXPECTED, json(facts));
    expect(existsSync(EXPECTED)).toBe(true);
    expect(facts).toStrictEqual(JSON.parse(readFileSync(EXPECTED, "utf8")));
    expect(json(deriveSavedFacts(parseJsonl(readFileSync(JSONL, "utf8"))))).toBe(json(facts));
  });

  // Focused, written by hand so the expected file is not only a snapshot of itself.
  describe("what it shows", () => {
    const f = (): SavedFacts => deriveSavedFacts(parseJsonl(readFileSync(JSONL, "utf8")));

    it("three items in order of saving: run 1 (removed), the moment, run 3 (never attached)", () => {
      const x = f();
      expect(x.items.map((i) => [i.itemKind, i.onShelf, i.everAttached])).toEqual([
        ["run", false, true],
        ["moment", true, true],
        ["run", true, false],
      ]);
      expect(x.items.every((i) => i.page === RUNG_1 && i.reproducible === false && i.reason === NOT_REPRODUCIBLE_BEFORE_REPLAY)).toBe(true);
      expect(x.neverAttached).toEqual([x.items[2]!.item]);
    });

    it("v1 holds run 1 supports (bears) and the moment against (its run's zones are identical: does not bear)", () => {
      const [v1] = f().wordings;
      expect(v1!.version).toBe(1);
      expect(v1!.attachments.map((a) => [a.itemKind, a.stance, a.bearing?.bears])).toEqual([
        ["run", "supports", true],
        ["moment", "against", false],
      ]);
      expect(v1!.attachments[0]!.bearing).toEqual({ variable: "drought", bears: true, within: { alsoVaried: [], observed: "increase", agrees: true, undetermined: null } });
      expect(v1!.attachments[1]!.bearing).toEqual({ variable: "drought", bears: false, within: null });
      expect(v1!.attachments[1]!.run!.runOnPage).toBe(2);
      // Run 1 was removed from the shelf and stays attached.
      expect(v1!.attachments[0]!.onShelf).toBe(false);
    });

    it("v2 (kept) holds run 1 only, compared on burned area; v3 (left, then attached) holds the moment with no frame", () => {
      const [, v2, v3] = f().wordings;
      expect(v2!.attachments.map((a) => [a.itemKind, a.stance])).toEqual([["run", "supports"]]);
      expect(v2!.attachments[0]!.bearing!.within!.observed).toBe("increase");
      expect(v3!.current).toBe(true);
      expect(v3!.frame).toBeNull();
      expect(v3!.attachments.map((a) => [a.itemKind, a.stance, a.bearing, a.noBearing])).toEqual([["moment", "against", null, NO_BEARING.noFrame]]);
      expect(v3!.attachments[0]!.run).not.toBeNull();
    });

    it("the current idea has evidence against and none for", () => {
      expect(f().current).toMatchObject({ hasEvidenceFor: false, hasEvidenceAgainst: true });
    });

    it("leaves the engine's facts as they are without the saved entries", () => {
      const entries = parseJsonl(readFileSync(JSONL, "utf8"));
      const without = entries.filter((e) => e.kind !== "saved" && e.kind !== "unsaved" && e.kind !== "attachment");
      expect(deriveFacts(entries, RUNG_1)).toEqual(deriveFacts(without, RUNG_1));
    });
  });
});

// ---- The fold's cases, each on a small record --------------------------------------

// A fair test of drought on A2P3 that burns out, and a think version.
function base(name: string): { s: Session; run: number } {
  const s = session(name, RUNG_1);
  s.sparks([SPARK_A, SPARK_B]);
  const st = startOnly(s, MEDIUM_ZONE_2);
  end(s, [FLAT_1, MEDIUM]);
  return { s, run: st.seq };
}

describe("deriveSavedFacts", () => {
  it("no saves: empty lists; the current idea has nothing for or against", () => {
    const { s } = base("none");
    expect(deriveSavedFacts(s.entries())).toEqual({ items: [], wordings: [], current: null, neverAttached: [] });
    const v = s.think("think", 1, null, "If I increase drought, then spread will increase", DROUGHT_SPREAD);
    expect(deriveSavedFacts(s.entries())).toEqual({ items: [], wordings: [], current: { thinkingSeq: v.seq, wording: v.seq, hasEvidenceFor: false, hasEvidenceAgainst: false }, neverAttached: [] });
  });

  it("attach: one attachment with its stance, the entry that made it, and its run", () => {
    const { s, run } = base("attach");
    const item = save(s, run);
    const v = s.think("think", 1, null, "If I increase drought, then spread will increase", DROUGHT_SPREAD);
    const a = attachment(s, "attach", item, "supports", v.seq);
    const f = deriveSavedFacts(s.entries());
    expect(f.wordings).toHaveLength(1);
    expect(f.wordings[0]).toMatchObject({ seq: v.seq, version: 1, page: RUNG_1, current: true });
    expect(f.wordings[0]!.attachments).toEqual([
      {
        item,
        itemKind: "run",
        stance: "supports",
        seq: a.seq,
        page: RUNG_1,
        fromAnotherPage: false,
        onShelf: true,
        run: { runOnPage: 1, startedSeq: run, endedSeq: run + 1 },
        bearing: { variable: "drought", bears: true, within: { alsoVaried: [], observed: "increase", agrees: true, undetermined: null } },
        noBearing: null,
      },
    ]);
    expect(f.current).toMatchObject({ hasEvidenceFor: true, hasEvidenceAgainst: false });
    expect(f.neverAttached).toEqual([]);
  });

  it("detach: the wording stays listed with no attachment; the item still counts as once attached", () => {
    const { s, run } = base("detach");
    const item = save(s, run);
    const v = s.think("think", 1, null, "If I increase drought, then spread will increase", DROUGHT_SPREAD);
    attachment(s, "attach", item, "supports", v.seq);
    attachment(s, "detach", item, "supports", v.seq);
    const f = deriveSavedFacts(s.entries());
    expect(f.wordings.map((w) => [w.seq, w.attachments])).toEqual([[v.seq, []]]);
    expect(f.items[0]!.everAttached).toBe(true);
    expect(f.neverAttached).toEqual([]);
    expect(f.current).toMatchObject({ hasEvidenceFor: false, hasEvidenceAgainst: false });
  });

  it("stance change (a detach and an attach): one attachment, with the new stance and the new entry", () => {
    const { s, run } = base("stance");
    const item = save(s, run);
    const v = s.think("think", 1, null, "If I increase drought, then spread will increase", DROUGHT_SPREAD);
    attachment(s, "attach", item, "supports", v.seq);
    attachment(s, "detach", item, "supports", v.seq);
    const again = attachment(s, "attach", item, "against", v.seq);
    const [a] = deriveSavedFacts(s.entries()).wordings[0]!.attachments;
    expect([a!.stance, a!.seq]).toEqual(["against", again.seq]);
    expect(deriveSavedFacts(s.entries()).current).toMatchObject({ hasEvidenceFor: false, hasEvidenceAgainst: true });
  });

  it("keep after rewording: the item is on both wordings; the new one is current", () => {
    const { s, run } = base("keep");
    const item = save(s, run);
    const v1 = s.think("think", 1, null, "If I increase drought, then spread will increase", DROUGHT_SPREAD);
    attachment(s, "attach", item, "supports", v1.seq);
    const v2 = s.think("think", 2, v1.seq, "If I increase drought, then burned area will increase", DROUGHT_AREA);
    const k = attachment(s, "keep", item, "supports", v2.seq);
    const f = deriveSavedFacts(s.entries());
    expect(f.wordings.map((w) => [w.seq, w.current, w.attachments.map((a) => [a.item, a.seq])])).toEqual([
      [v1.seq, false, [[item, k.seq - 2]]],
      [v2.seq, true, [[item, k.seq]]],
    ]);
    expect(f.current).toMatchObject({ thinkingSeq: v2.seq, wording: v2.seq, hasEvidenceFor: true });
  });

  it("drop after rewording (nothing appended): the earlier wording keeps its items, the new one has none", () => {
    const { s, run } = base("drop");
    const item = save(s, run);
    const v1 = s.think("think", 1, null, "If I increase drought, then spread will increase", DROUGHT_SPREAD);
    attachment(s, "attach", item, "against", v1.seq);
    const v2 = s.think("think", 2, v1.seq, "If I increase drought, then burned area will increase", DROUGHT_AREA);
    const f = deriveSavedFacts(s.entries());
    // Only wordings that ever had an item tied to them are listed.
    expect(f.wordings.map((w) => [w.seq, w.current, w.attachments.length])).toEqual([[v1.seq, false, 1]]);
    expect(f.current).toEqual({ thinkingSeq: v2.seq, wording: v2.seq, hasEvidenceFor: false, hasEvidenceAgainst: false });
  });

  it("'I still think this' (a kept version) inherits: the current idea has the attachment", () => {
    const { s, run } = base("still");
    const item = save(s, run);
    const v1 = s.think("think", 1, null, "If I increase drought, then spread will increase", DROUGHT_SPREAD);
    attachment(s, "attach", item, "supports", v1.seq);
    const kept = s.record.append({ kind: "thinking", box: "think", version: 2, previousSeq: v1.seq, text: "If I increase drought, then spread will increase", because: "", frame: DROUGHT_SPREAD, evidence: [], ideaSource: "student", kept: true });
    const f = deriveSavedFacts(s.entries());
    expect(f.wordings.map((w) => [w.seq, w.current])).toEqual([[v1.seq, true]]);
    expect(f.current).toEqual({ thinkingSeq: kept.seq, wording: v1.seq, hasEvidenceFor: true, hasEvidenceAgainst: false });
  });

  it("unsave of an attached item: off the shelf, still attached", () => {
    const { s, run } = base("unsave");
    const item = save(s, run);
    const v = s.think("think", 1, null, "If I increase drought, then spread will increase", DROUGHT_SPREAD);
    attachment(s, "attach", item, "supports", v.seq);
    unsave(s, item);
    const f = deriveSavedFacts(s.entries());
    expect(f.items.map((i) => [i.item, i.onShelf, i.everAttached])).toEqual([[item, false, true]]);
    expect(f.wordings[0]!.attachments.map((a) => [a.item, a.onShelf, a.bearing?.bears])).toEqual([[item, false, true]]);
    expect(f.current).toMatchObject({ hasEvidenceFor: true });
  });

  it("an idea about drought with an attached run whose zones do not differ in drought: does not bear", () => {
    const s = session("no-bear", RUNG_1);
    s.setup([{ zone: 1, vegetation: "Grass" }]);
    s.sparks([SPARK_A, SPARK_B]);
    // Zones differ in vegetation only.
    const st = startOnly(s, [DEFAULT_ZONE, ["Plains", "Grass", "Mild Drought"]]);
    end(s, [FLAT_1, MEDIUM]);
    const item = save(s, st.seq);
    const v = s.think("think", 1, null, "If I increase drought, then spread will increase", DROUGHT_SPREAD);
    attachment(s, "attach", item, "supports", v.seq);
    const [a] = deriveSavedFacts(s.entries()).wordings[0]!.attachments;
    expect(a!.run).not.toBeNull();
    expect(a!.bearing).toEqual({ variable: "drought", bears: false, within: null });
    expect(a!.noBearing).toBeNull();
  });

  it("does not bear by comparison with the previous run (the within-run comparison only)", () => {
    // Run 1 Mild/Mild, run 2 Medium/Medium: run 2 differs from run 1 in
    // drought (Facts' bearing would say it bears, fromPrevious), but not
    // between its zones, so here it does not bear.
    const s = session("from-previous", RUNG_1);
    s.sparks([SPARK_A, SPARK_B]);
    startOnly(s);
    end(s, [FLAT_1, FLAT_2]);
    s.restart([FLAT_1, FLAT_2]);
    s.setup([{ zone: 0, moisture: "Medium Drought" }, { zone: 1, moisture: "Medium Drought" }]);
    const st = startOnly(s, [["Plains", "Shrub", "Medium Drought"], ["Plains", "Shrub", "Medium Drought"]]);
    end(s, [MEDIUM, MEDIUM]);
    const item = save(s, st.seq);
    const v = s.think("think", 1, null, "If I increase drought, then spread will increase", DROUGHT_SPREAD);
    attachment(s, "attach", item, "supports", v.seq);
    expect(deriveFacts(s.entries(), RUNG_1).thinking.think!.bearing!.bears).toBe(true);
    const [a] = deriveSavedFacts(s.entries()).wordings[0]!.attachments;
    expect(a!.run!.runOnPage).toBe(2);
    expect(a!.bearing).toEqual({ variable: "drought", bears: false, within: null });
  });

  it("a moment bears as its run does", () => {
    const s = session("moment", RUNG_1);
    s.sparks([SPARK_A, SPARK_B]);
    const st = startOnly(s, MEDIUM_ZONE_2);
    const p = pause(s, [{ acres: 120.5, percent: 0.1, rates: [0.0114] }, { acres: 240.25, percent: 0.2, rates: [0.0228] }]);
    const moment = save(s, st.seq, p.seq);
    s.ev("SimulationStarted", startData(MEDIUM_ZONE_2));
    end(s, [FLAT_1, MEDIUM]);
    const run = save(s, st.seq);
    const v = s.think("think", 1, null, "If I increase drought, then spread will increase", DROUGHT_SPREAD);
    attachment(s, "attach", moment, "supports", v.seq);
    attachment(s, "attach", run, "supports", v.seq);
    const [m, r] = deriveSavedFacts(s.entries()).wordings[0]!.attachments;
    expect(m!.itemKind).toBe("moment");
    expect(r!.itemKind).toBe("run");
    expect(m!.run).toEqual(r!.run);
    expect(m!.bearing).toEqual(r!.bearing);
    expect(m!.bearing!.bears).toBe(true);
  });

  it("an attached item whose run was cut short (Restart): bearing absent, reason given", () => {
    const s = session("abandoned", RUNG_1);
    s.sparks([SPARK_A, SPARK_B]);
    const st = startOnly(s, MEDIUM_ZONE_2);
    const item = save(s, st.seq);
    s.ev("SimulationEnded", endPayload([FLAT_1, MEDIUM], "SimulationRestarted"));
    s.ev("SimulationRestarted");
    const v = s.think("think", 1, null, "If I increase drought, then spread will increase", DROUGHT_SPREAD);
    attachment(s, "attach", item, "supports", v.seq);
    const [a] = deriveSavedFacts(s.entries()).wordings[0]!.attachments;
    expect(a!.run).toBeNull();
    expect(a!.bearing).toBeNull();
    expect(a!.noBearing).toBe(`${NO_BEARING.abandoned} (SimulationRestarted)`);
  });

  it("an attached item whose run has not ended: bearing absent, reason given", () => {
    const s = session("open", RUNG_1);
    s.sparks([SPARK_A, SPARK_B]);
    const st = startOnly(s, MEDIUM_ZONE_2);
    const item = save(s, st.seq);
    const v = s.think("think", 1, null, "If I increase drought, then spread will increase", DROUGHT_SPREAD);
    attachment(s, "attach", item, "supports", v.seq);
    const [a] = deriveSavedFacts(s.entries()).wordings[0]!.attachments;
    expect([a!.run, a!.bearing, a!.noBearing]).toEqual([null, null, NO_BEARING.open]);
  });

  it("an attached item whose run is not in the record (entries not checked on read): bearing absent, reason given", () => {
    // The record's own check refuses such a `saved` entry; the fold is given
    // the entries directly, as a hand-edited or partial list could be.
    const { s, run } = base("missing");
    const item = save(s, run);
    const v = s.think("think", 1, null, "If I increase drought, then spread will increase", DROUGHT_SPREAD);
    attachment(s, "attach", item, "supports", v.seq);
    const partial = s.entries().filter((e) => e.seq !== run && e.seq !== run + 1);
    const [a] = deriveSavedFacts(partial).wordings[0]!.attachments;
    expect([a!.run, a!.bearing, a!.noBearing]).toEqual([null, null, NO_BEARING.missing]);
  });

  it("an item saved on one page and attached on another: resolved against its own page's run, marked as from another page", () => {
    const { s, run } = base("pages");
    const item = save(s, run);
    s.record.setRung(RUNG_2);
    // A run on the second page whose zones are identical: had the item been
    // resolved against this page, it would not bear.
    s.sparks([SPARK_A, SPARK_B]);
    startOnly(s);
    end(s, [DRY_0, DRY_2]);
    const v = s.think("think", 1, null, "If I increase drought, then spread will increase", DROUGHT_SPREAD);
    expect(v.rung).toBe(RUNG_2);
    attachment(s, "attach", item, "supports", v.seq);
    const f = deriveSavedFacts(s.entries());
    expect(f.wordings[0]!.page).toBe(RUNG_2);
    const [a] = f.wordings[0]!.attachments;
    expect(a!.page).toBe(RUNG_1);
    expect(a!.fromAnotherPage).toBe(true);
    expect(a!.run).toEqual({ runOnPage: 1, startedSeq: run, endedSeq: run + 1 });
    expect(a!.bearing!.bears).toBe(true);
  });

  it("two items on one wording keep the order they were attached in; a re-attach moves to the end", () => {
    const { s, run } = base("order");
    s.restart([FLAT_1, MEDIUM]);
    const st2 = startOnly(s, MEDIUM_ZONE_2);
    end(s, [FLAT_2, MEDIUM]);
    const a = save(s, run);
    const b = save(s, st2.seq);
    const v = s.think("think", 1, null, "If I increase drought, then spread will increase", DROUGHT_SPREAD);
    attachment(s, "attach", a, "supports", v.seq);
    attachment(s, "attach", b, "against", v.seq);
    expect(deriveSavedFacts(s.entries()).wordings[0]!.attachments.map((x) => x.item)).toEqual([a, b]);
    attachment(s, "detach", a, "supports", v.seq);
    attachment(s, "attach", a, "supports", v.seq);
    expect(deriveSavedFacts(s.entries()).wordings[0]!.attachments.map((x) => x.item)).toEqual([b, a]);
    expect(deriveSavedFacts(s.entries()).current).toMatchObject({ hasEvidenceFor: true, hasEvidenceAgainst: true });
  });

  it("the maybe box is not the idea: a maybe version makes no current idea", () => {
    const { s } = base("maybe");
    s.think("maybe", 1, null, "Maybe wind matters", null);
    expect(deriveSavedFacts(s.entries()).current).toBeNull();
  });

  it("is pure: the same entries give identical facts, and plain JSON", () => {
    const entries = buildSavedAndAttached();
    const a = deriveSavedFacts(entries);
    expect(deriveSavedFacts(entries)).toStrictEqual(a);
    expect(JSON.parse(JSON.stringify(a))).toStrictEqual(a);
  });

  // Last in the file: every record built above (the fixture included).
  it("agrees with the record's own folds (evidence/saved.ts) on every record built in this file", () => {
    const records = [parseJsonl(readFileSync(JSONL, "utf8")), ...sessions.map((s) => s.entries())];
    expect(records.length).toBeGreaterThan(15);
    for (const entries of records) {
      expect(shelfOf(entries)).toEqual(shelf(entries));
      expect(latestThinkSeq(entries)).toBe(latestThink(entries));
      for (const e of entries) {
        if (e.kind !== "thinking") continue;
        expect(wordingSeqOf(entries, e.seq)).toBe(wordingOf(entries, e.seq));
        expect(standingOn(entries, e.seq)).toEqual(attachmentsOf(entries, e.seq));
      }
    }
  });
});
