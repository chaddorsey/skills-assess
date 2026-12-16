// Plan 031, unit Q (Q1-Q3; docs/completion/031-Q.md): words at a control's FIRST tour encounter (features/tour-words.ts),
// read from the record (evidence/tour-words.ts), with no doubling by the first-use gloss (features/glosses.ts).
import { readdirSync, readFileSync } from "node:fs";
import { EVO_TOUR_WORDS, FLOOD_TOUR_GLOSS_WORDS, WILDFIRE_TOUR_WORDS, WORDING_ROW_ID_PATTERN, type EvidenceEntry } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { SIMS } from "../sims/index";
import { curriculumFor } from "../curricula/index";
import { FLOOD_GLOSSES, FLOOD_TOUR_ONLY_WORDS, LAB_GLOSSES } from "../curricula/geo-flood-678/glosses";
import { ER_TOUR_ONLY_WORDS } from "../curricula/evolution-readiness/tour-words";
import { WILDFIRE_TOUR_ONLY_WORDS } from "../curricula/wildfire-830/tour-words";
import { createRecord, type EvidenceRecord } from "../evidence/record";
import { createMemoryStore } from "../evidence/store";
import { tourWordsProblem, tourWordsShown } from "../evidence/tour-words";
import { floodRunLifecycle } from "../sims/flooding-model/run-lifecycle";
import { parseScript } from "../sources/script/language";
import { glossesDue, type GlossSpec } from "./glosses";
import { wordlessOnly } from "./tour";
import { captionedTours } from "./tour-captions";
import { holdLastStop, playControlOf, shapeTours } from "./tour-stops";
import { controlOf, encountered, firstUseGlosses, firstWordsCaptions, firstWordsTours, suppressedGlosses } from "./tour-words";
import { TOUR_WORD_DRAFTS } from "./tour-words-drafts";

// The page tours exactly as features/tour-mount.ts builds them before the first-encounter words go in.
function pageTours(key: string, search = "") {
  const sim = SIMS[key]!;
  const c = curriculumFor(sim);
  const shaped = shapeTours(sim.scripts ?? {}, playControlOf(sim.layout));
  const held = Object.fromEntries(Object.entries(shaped.scripts).map(([n, t]) => [n, shaped.endOnPlay[n] !== undefined && shaped.endOnPlay[n] !== "no-play-control" ? holdLastStop(t) : t]));
  const captioned = captionedTours(held, c?.context ?? null);
  const table = c?.glosses as readonly GlossSpec[] | undefined;
  return { sim, table, captioned, firsts: firstWordsTours(captioned.scripts, key, c?.context ?? null, table, search) };
}
const stopsOf = (key: string, search = ""): Record<string, string[]> =>
  Object.fromEntries([...pageTours(key, search).firsts.stops].map(([p, l]) => [p, l.map((s) => `${s.anchor} ${s.from}${s.rows.length ? " " + s.rows.join("+") : ""}`)]));

describe("plan 031 Q1/Q2: where each rung control's words come from, per family (the table in docs/completion/031-Q.md)", () => {
  it("flood: page captions where the page has them, else the control's approved first-use gloss wording", () => {
    expect(stopsOf("flooding-model")).toEqual({
      a1p7: [
        "rain-intensity gloss W4-amount-of-rain",
        "rain-duration gloss W4-storm-duration",
        "starting-water-level gloss W4-starting-water-level",
        // Plan 031, unit S (S1; named edit; was "graph-tab gloss W4-flood-size"): the owner's caption row.
        "graph-tab caption W-FR-a1p7-aff-graph",
        "maps-tab caption W-FR-a1p7-aff-3",
        "time-slider caption W-FR-a1p7-aff-2",
        "start-stop-button caption W-FR-a1p7-aff-1",
      ],
      a2p6: ["gauge-1-tab caption W-FR-a2p6-aff-2", "gauge-2-tab gloss W4-river-stage+W4-cross-section", "gauge-3-tab gloss W4-river-stage+W4-cross-section", "start-stop-button gloss W4-tour-start"],
      a4p5: ["levees-button caption W-FR-a4p5-aff-1+W-FR-a4p7-aff-1", "start-stop-button gloss W4-tour-start"],
      a5p5: ["levees-button caption W-FR-a5p5-aff-1", "start-stop-button gloss W4-tour-start"],
      open: [
        "page:question gloss W4-tour-question",
        "maps-tab gloss W4-tour-maps",
        "page:notebook gloss W4-tour-notebook",
        "model-tab:lab:a2p5 gloss W4-tour-lab-tabs",
        "model-tab:lab:a3p2 gloss W4-tour-lab-tabs",
        "start-stop-button gloss W4-tour-start",
      ],
    });
  });
  it("wildfire: every rung control has its page's caption", () => {
    expect(stopsOf("wildfire-model")).toEqual({
      a2p3: ["spark-button caption W-FR-W-a2p3-cap-spark"],
      a2p4: ["right-panel-tab caption W-FR-W-a2p4-cap-graph"],
      a2p5: ["spark-button caption W-FR-W-a2p5-cap-spark"],
    });
  });
  it("the Lab (no caption table): every rung control has its approved first-use gloss", () => {
    expect(stopsOf("lab")).toEqual({
      a2p5: ["template-pulldown gloss W4-tour-lab-water", "rain-slider gloss W4-tour-lab-rain", "start-pause gloss W4-tour-lab-start"],
      a3p2: ["rain-slider gloss W4-tour-lab-rain", "start-pause gloss W4-tour-lab-start"],
    });
  });
  // Plan 031, unit R (named edit; was "mountains1 has no approved words (a draft under drafts=1 only)", a4p3 starting
  // "mountains1 none", and with drafts=1 "mountains1 draft W-Q-E-tour-mountains"): the owner approved the draft
  // ("1) approve", chat 2026-12-15); it is an approved tour-only row now, shown without drafts=1.
  it("Evolution Readiness: captions, else the round-12 first-use glosses, else the approved tour-only row (mountains1)", () => {
    const evo = stopsOf("evolution-readiness");
    expect(evo.a4p3).toEqual(["mountains1 gloss W-Q-E-tour-mountains", "chart-visibility gloss W4-E-tour-show-graph", "add-seeds caption W-FR-E-a4p3-cap-seeds", "play caption W-FR-E-a4p3-cap-play"]);
    expect(evo.a1p4).toEqual(["add-seeds-1 caption W-FR-E-a1p4-cap-seeds", "make-graph gloss W4-E-tour-graph", "play caption W-FR-E-a1p4-cap-play"]);
    expect(evo.a10p8).toEqual(["add-foxes gloss W4-E-tour-foxes", "remove-foxes gloss W4-E-tour-remove", "play gloss W4-E-tour-play"]);
    expect(Object.keys(evo)).toHaveLength(21);
    expect(stopsOf("evolution-readiness", "?drafts=1").a4p3![0]).toBe("mountains1 gloss W-Q-E-tour-mountains");
  });
  // Plan 031, unit R (named edit; was "exactly one rung control has no approved words (Evolution Readiness mountains1,
  // a4p3)", `none` equal to ["evolution-readiness a4p3 mountains1 none"]): none is left.
  it("across every family, every rung control has approved words", () => {
    const none: string[] = [];
    for (const key of Object.keys(SIMS)) for (const [p, l] of Object.entries(stopsOf(key))) for (const s of l) if (s.endsWith(" none")) none.push(`${key} ${p} ${s}`);
    expect(none).toEqual([]);
    const withDrafts: string[] = [];
    for (const key of Object.keys(SIMS)) for (const [p, l] of Object.entries(stopsOf(key, "?drafts=1"))) for (const s of l) if (s.endsWith(" none")) withDrafts.push(`${key} ${p} ${s}`);
    expect(withDrafts).toEqual([]);
  });
  it("every page tour with its first-encounter lines still parses and admits only its own rows (no tour fails to play)", () => {
    for (const key of Object.keys(SIMS)) {
      for (const search of ["", "?drafts=1"]) {
        const { sim, captioned, firsts } = pageTours(key, search);
        for (const [name, text] of Object.entries(firsts.scripts)) {
          if (!name.startsWith("tour-")) continue;
          const page = name.slice(5);
          const vocab = key === "flooding-model" && page === "open" ? null : sim.vocabulary; // tour-open names page anchors
          if (vocab === null) continue;
          const parsed = parseScript(text, vocab);
          expect(parsed.ok, `${key} ${name}`).toBe(true);
          if (!parsed.ok) continue;
          const rows = firstWordsCaptions({ entries: () => [] }, { show: () => true, clear: () => {} }, firsts, captioned.rows, undefined).rows(page);
          expect(wordlessOnly(parsed.script, rows), `${key} ${name}`).toBe(true);
          // Without the first-encounter keys a tour with one would be refused: the keys are what admits them.
          if ((firsts.byPage.get(page)?.size ?? 0) > 0) expect(wordlessOnly(parsed.script, captioned.rows(page)), `${key} ${name}`).toBe(false);
        }
      }
    }
  });
});

describe("plan 031 Q2: no build writes or approves wording", () => {
  it("the proposed drafts are drafts: status draft, no approvedBy, a row id no store holds", () => {
    const stores = readdirSync(new URL("../../../../packages/contracts/src/statements/", import.meta.url))
      .filter((f) => f.endsWith(".ts"))
      .map((f) => readFileSync(new URL(`../../../../packages/contracts/src/statements/${f}`, import.meta.url), "utf8"))
      .join("\n");
    // Plan 031, unit R (named edit; was `toBeGreaterThan(0)`): the one draft was approved and moved to the evo store.
    // Plan 031, unit S (S4; named edit; was `toEqual([])`): one new draft, the words of wildfire's Start cue.
    // Plan 031, unit V (V1; named edit; was [["wildfire-model", "start-button", "W-S-W-tour-start"]]): approved and moved to
    // wildfire's store (the owner, 2026-12-16, "1) approve").
    expect(TOUR_WORD_DRAFTS.map((d) => [d.sim, d.anchor, d.id])).toEqual([]);
    for (const d of TOUR_WORD_DRAFTS) {
      expect(d.status).toBe("draft");
      expect(Object.keys(d)).not.toContain("approvedBy");
      expect(d.id).toMatch(WORDING_ROW_ID_PATTERN);
      expect(stores.includes(`"${d.id}"`), d.id).toBe(false);
    }
    expect(new Set(TOUR_WORD_DRAFTS.map((d) => d.id)).size).toBe(TOUR_WORD_DRAFTS.length);
  });
  // Plan 031, unit S (named edit; was 031-Q-rows.json only): and docs/completion/031-S-rows.json, unit S's list.
  it("the drafts are listed for the owner in docs/completion/031-Q-rows.json or 031-S-rows.json, with the same words", () => {
    const sheet = (f: string) => JSON.parse(readFileSync(new URL(`../../../../docs/completion/${f}`, import.meta.url), "utf8")) as { sections: { rows: { id: string; text: string; proposed?: string }[] }[] };
    const rows = ["031-Q-rows.json", "031-S-rows.json"].flatMap((f) => sheet(f).sections.flatMap((s) => s.rows));
    for (const d of TOUR_WORD_DRAFTS) expect(rows.find((r) => r.id === d.id)?.proposed, d.id).toBe(d.text);
  });
  it("flood's tour-only words are approved round-12 rows", () => {
    for (const w of FLOOD_TOUR_ONLY_WORDS) expect(FLOOD_TOUR_GLOSS_WORDS.find((r) => r.id === w.row)?.status, w.row).toBe("approved");
  });
  // Plan 031, unit R: the owner's approval of unit Q's draft, words unchanged (the words listed for the owner in
  // docs/completion/031-Q-rows.json), recorded there as the owner's answer.
  it("Evolution Readiness's tour-only words are approved store rows: W-Q-E-tour-mountains, the words the owner approved", () => {
    expect(ER_TOUR_ONLY_WORDS).toEqual([{ anchor: "mountains1", row: "W-Q-E-tour-mountains" }]);
    for (const w of ER_TOUR_ONLY_WORDS) expect(EVO_TOUR_WORDS.find((r) => r.id === w.row)?.status, w.row).toBe("approved");
    const sheet = JSON.parse(readFileSync(new URL("../../../../docs/completion/031-Q-rows.json", import.meta.url), "utf8")) as { sections: { rows: { id: string; proposed?: string; answer?: { choice: string; words: string; date: string } }[] }[] };
    const row = sheet.sections.flatMap((s) => s.rows).find((r) => r.id === "W-Q-E-tour-mountains")!;
    expect(EVO_TOUR_WORDS.find((r) => r.id === "W-Q-E-tour-mountains")!.text).toBe(row.proposed);
    expect(row.proposed).toBe("Click a height to make the mountains taller or shorter.");
    expect(row.answer).toMatchObject({ choice: "approve", words: "1) approve", date: "2026-12-15" });
  });
  // Plan 031, unit V (V1, V4): the owner's approval of unit S's draft (words unchanged, recorded in 031-S-rows.json) and the
  // owner's own Setup sentence.
  it("wildfire's tour-only words are approved store rows: W-S-W-tour-start (unit S's draft, approved) and W-V-W-tour-setup (the owner's sentence)", () => {
    expect(WILDFIRE_TOUR_ONLY_WORDS).toEqual([
      { anchor: "start-button", row: "W-S-W-tour-start" },
      { anchor: "terrain-button", row: "W-V-W-tour-setup" },
      // Plan 031, unit W (W1; named edit, added): the owner's Restart sentence.
      { anchor: "restart-button", row: "W-W-W-tour-restart" },
    ]);
    for (const w of WILDFIRE_TOUR_ONLY_WORDS) expect(WILDFIRE_TOUR_WORDS.find((r) => r.id === w.row)?.status, w.row).toBe("approved");
    const sheet = JSON.parse(readFileSync(new URL("../../../../docs/completion/031-S-rows.json", import.meta.url), "utf8")) as { sections: { rows: { id: string; proposed?: string; answer?: { choice: string; words: string; date: string } }[] }[] };
    const row = sheet.sections.flatMap((x) => x.rows).find((r) => r.id === "W-S-W-tour-start")!;
    expect(WILDFIRE_TOUR_WORDS.find((r) => r.id === "W-S-W-tour-start")!.text).toBe(row.proposed);
    expect(row.answer).toMatchObject({ choice: "approve", words: "1) approve", date: "2026-12-16" });
    expect(WILDFIRE_TOUR_WORDS.find((r) => r.id === "W-V-W-tour-setup")!.text).toBe("Use Setup to adjust conditions in each zone before sparking a wildfire.");
    // Plan 031, unit W (W1): the owner's sentence (plan 031 "Iteration 10"), approved by that message, quoted in approvedBy.
    const restart = WILDFIRE_TOUR_WORDS.find((r) => r.id === "W-W-W-tour-restart")!;
    expect(restart.text).toBe("Use Restart to erase this run and set up a new one.");
    expect(restart.status).toBe("approved");
  });
  it("a draft gloss line is never used as (b), even with drafts=1", () => {
    // Plan 031, unit R (named edit; was the row W-Q-E-tour-mountains, approved since): a row no table holds.
    const draftGloss: GlossSpec[] = [{ id: "tour-x", lines: [{ row: "W-Q-E-tour-no-such-row" }], anchor: "x", when: { event: "E" } }];
    expect(() => firstUseGlosses(draftGloss, "x")).toThrow(/no wording row/);
  });
});

describe("plan 031 Q1: which first-use gloss is a control's", () => {
  it("a round-12 `tour-` gloss first; else unit T's control glosses (no value-specific or after-a-run gloss)", () => {
    expect(firstUseGlosses(FLOOD_GLOSSES, "maps-tab").map((g) => g.gloss)).toEqual(["tour-maps"]);
    expect(firstUseGlosses(FLOOD_GLOSSES, "rain-intensity").map((g) => g.gloss)).toEqual(["amount-of-rain"]);
    expect(firstUseGlosses(FLOOD_GLOSSES, "graph-tab").map((g) => g.gloss)).toEqual(["graph"]);
    expect(firstUseGlosses(FLOOD_GLOSSES, "gauge-3-tab").map((g) => g.gloss)).toEqual(["gauge"]);
    expect(firstUseGlosses(FLOOD_GLOSSES, "side-panel")).toEqual([]);
    expect(firstUseGlosses(LAB_GLOSSES, "rain-slider").map((g) => g.gloss)).toEqual(["tour-lab-rain"]);
  });
  it("one control, several anchors (`orAt`): Evolution Readiness's seed packets are one control", () => {
    const table = curriculumFor(SIMS["evolution-readiness"]!)!.glosses as readonly GlossSpec[];
    expect(controlOf("add-seeds-x", table)).toBe("add-seeds");
    expect(controlOf("add-seeds-1", table)).toBe("add-seeds");
    expect(controlOf("play", table)).toBe("play");
  });
});

// A flood record on a memory store (a reload is a new record on the same store).
let t = 0;
const floodRecord = (store = createMemoryStore([], "flooding-model")): { record: EvidenceRecord; store: ReturnType<typeof createMemoryStore> } => ({
  record: createRecord({ store, now: () => (t += 1000), sessionId: "q1", runLifecycle: floodRunLifecycle }),
  store,
});

describe("plan 031 Q1: first encounter is read from the record", () => {
  const flood = pageTours("flooding-model");
  const fakeBox = (placed = true) => {
    const shown: string[] = [];
    return { shown, box: { show: (a: string, r: string) => (shown.push(`${a} ${r}`), placed), clear: () => {} } };
  };

  it("the first visit shows the gloss wording and the caption, each written to the record; the next visit shows only the page's caption", () => {
    const { record, store } = floodRecord();
    record.setRung("a1p7");
    const b1 = fakeBox();
    const c1 = firstWordsCaptions(record, b1.box, flood.firsts, flood.captioned.rows, flood.table);
    c1.show("rain-intensity", "W4-amount-of-rain");
    c1.show("maps-tab", "W-FR-a1p7-aff-3");
    expect(b1.shown).toEqual(["rain-intensity W4-amount-of-rain", "maps-tab W-FR-a1p7-aff-3"]);
    const words = record.entries().filter((e) => e.kind === "tour-words");
    expect(words.map((e) => (e.kind === "tour-words" ? [e.anchor, e.from, e.rows, e.rung] : null))).toEqual([
      ["rain-intensity", "gloss", ["W4-amount-of-rain"], "a1p7"],
      ["maps-tab", "caption", ["W-FR-a1p7-aff-3"], "a1p7"],
    ]);
    // The page entered again in the same sitting: the control already given words rings without them; the caption row
    // always shows (a page's own caption is notable new functionality on that page).
    record.setRung("a1p7");
    const b2 = fakeBox();
    const c2 = firstWordsCaptions(record, b2.box, flood.firsts, flood.captioned.rows, flood.table);
    c2.show("rain-intensity", "W4-amount-of-rain");
    c2.show("maps-tab", "W-FR-a1p7-aff-3");
    c2.show("rain-duration", "W4-storm-duration");
    expect(b2.shown).toEqual(["maps-tab W-FR-a1p7-aff-3", "rain-duration W4-storm-duration"]);
    expect(c2.skipped()).toEqual([{ anchor: "rain-intensity", row: "W4-amount-of-rain", why: "already encountered: a tour showed words for this control before" }]);
    // A reload: a new record on the same store (the user's record with users on). Still encountered.
    const again = floodRecord(store).record;
    again.setRung("a2p6");
    const b3 = fakeBox();
    const c3 = firstWordsCaptions(again, b3.box, flood.firsts, flood.captioned.rows, flood.table);
    c3.show("rain-intensity", "W4-amount-of-rain");
    c3.show("rain-duration", "W4-storm-duration");
    c3.show("starting-water-level", "W4-starting-water-level");
    expect(b3.shown).toEqual(["starting-water-level W4-starting-water-level"]);
    expect(tourWordsShown(again.entries())).toEqual(["rain-intensity", "maps-tab", "maps-tab", "rain-duration", "starting-water-level"].filter((a, i, l) => l.indexOf(a) === i));
  });

  it("words the box could not place (no free place) are not written: the next tour tries again", () => {
    const { record } = floodRecord();
    record.setRung("a1p7");
    const b1 = fakeBox(false);
    firstWordsCaptions(record, b1.box, flood.firsts, flood.captioned.rows, flood.table).show("graph-tab", "W4-flood-size");
    expect(record.entries().filter((e) => e.kind === "tour-words")).toEqual([]);
    const b2 = fakeBox();
    firstWordsCaptions(record, b2.box, flood.firsts, flood.captioned.rows, flood.table).show("graph-tab", "W4-flood-size");
    expect(b2.shown).toEqual(["graph-tab W4-flood-size"]);
  });

  it("a Start captioned on a1p7 is encountered on later pages (a2p6's Start rings without words)", () => {
    const { record } = floodRecord();
    record.setRung("a1p7");
    const c = firstWordsCaptions(record, fakeBox().box, flood.firsts, flood.captioned.rows, flood.table);
    c.show("start-stop-button", "W-FR-a1p7-aff-1");
    record.setRung("a2p6");
    const b = fakeBox();
    const c2 = firstWordsCaptions(record, b.box, flood.firsts, flood.captioned.rows, flood.table);
    c2.show("start-stop-button", "W4-tour-start");
    expect(b.shown).toEqual([]);
    expect(encountered(record.entries(), "start-stop-button", flood.table)).toBe(true);
  });

  it("one gloss for three gauge tabs: a2p6's Gauge 1 caption gives it up, so Gauge 2 and 3 ring without repeating it", () => {
    const { record } = floodRecord();
    record.setRung("a2p6");
    const b = fakeBox();
    const c = firstWordsCaptions(record, b.box, flood.firsts, flood.captioned.rows, flood.table);
    c.show("gauge-1-tab", "W-FR-a2p6-aff-2");
    c.show("gauge-2-tab", "W4-river-stage");
    c.show("gauge-3-tab", "W4-river-stage");
    expect(b.shown).toEqual(["gauge-1-tab W-FR-a2p6-aff-2"]);
    expect(c.skipped().map((s) => s.anchor)).toEqual(["gauge-2-tab", "gauge-3-tab"]);
  });

  it("Evolution Readiness: words shown at one seed packet count for the others", () => {
    const evo = pageTours("evolution-readiness");
    const entries = [{ seq: 1, at: 1, rung: "a5p2", kind: "tour-words", anchor: "add-seeds-x", from: "caption", rows: ["W-FR-E-a5p2-cap-seeds"] }] as unknown as EvidenceEntry[];
    const b = fakeBox();
    firstWordsCaptions({ entries: () => entries }, b.box, evo.firsts, evo.captioned.rows, evo.table).show("add-seeds", "W4-E-tour-seeds");
    expect(b.shown).toEqual([]);
  });

  // Plan 031, unit R (named edit; was "the draft shows (drafts=1) only as a first encounter, and is written as `draft`",
  // with drafts=1 only, `from: "draft"`, `draft: true`, and null without drafts=1): approved, so it shows without
  // drafts=1, as the approved words of the first encounter, and not again once given.
  it("the approved mountains1 words show without drafts=1, only as a first encounter, and are written as `gloss`", () => {
    const evo = pageTours("evolution-readiness");
    const store = createMemoryStore([], "evolution-readiness");
    const record = createRecord({ store, now: () => (t += 1000), sessionId: "q1e" });
    record.setRung("a4p3");
    const b = fakeBox();
    firstWordsCaptions(record, b.box, evo.firsts, evo.captioned.rows, evo.table).show("mountains1", "W-Q-E-tour-mountains");
    expect(b.shown).toEqual(["mountains1 W-Q-E-tour-mountains"]);
    expect(record.entries().at(-1)).toMatchObject({ kind: "tour-words", anchor: "mountains1", from: "gloss", rows: ["W-Q-E-tour-mountains"] });
    expect(evo.firsts.at("mountains1", "W-Q-E-tour-mountains")?.lines).toEqual([{ row: "W-Q-E-tour-mountains", text: "Click a height to make the mountains taller or shorter.", draft: false }]);
    expect(evo.firsts.scripts["tour-a4p3"]).toContain("caption activity mountains1 W-Q-E-tour-mountains");
    // The next a4p3 visit: encountered, so the stop rings without words.
    record.setRung("a4p3");
    const b2 = fakeBox();
    const c2 = firstWordsCaptions(record, b2.box, evo.firsts, evo.captioned.rows, evo.table);
    c2.show("mountains1", "W-Q-E-tour-mountains");
    expect(b2.shown).toEqual([]);
    expect(c2.skipped().map((s) => s.anchor)).toEqual(["mountains1"]);
  });
});

describe("plan 031 Q3: no doubling with the first-use gloss", () => {
  const ev = (seq: number, name: string, data: unknown = {}): EvidenceEntry =>
    ({ seq, at: seq, rung: "a1p7", kind: "student-event", name, data, actor: "student", causeSeq: null, assistance: "unaided", supportSeq: null }) as EvidenceEntry;
  const rung = (seq: number, page: string): EvidenceEntry => ({ seq, at: seq, rung: page, kind: "rung", enteredRung: page }) as EvidenceEntry;
  const words = (seq: number, anchor: string, from: "caption" | "gloss", row: string): EvidenceEntry => ({ seq, at: seq, rung: "a1p7", kind: "tour-words", anchor, from, rows: [row] }) as EvidenceEntry;

  it("a control the tour gave words (caption or gloss wording) gives up its first-use gloss; others keep theirs", () => {
    const toured = [rung(1, "a1p7"), words(2, "maps-tab", "caption", "W-FR-a1p7-aff-3"), words(3, "rain-intensity", "gloss", "W4-amount-of-rain")];
    const due = glossesDue([...toured, ev(4, "SidePanelTabChanged", { value: "maps" }), ev(5, "RainIntensityUpdated", { value: "Ext" }), ev(6, "TimeSliderChanged", { value: 3 })], "a1p7", FLOOD_GLOSSES, () => []);
    // maps-tab's tour-maps and rain's amount-of-rain do not fall due; rain's "extreme" (a setting, not the control's
    // first-use gloss) and the time slider's (no tour words) do.
    expect(due.map((d) => d.gloss)).toEqual(["extreme", "tour-time-slider"]);
    // Without the tour's words: exactly unit K's glosses.
    const plain = glossesDue([rung(1, "a1p7"), ev(4, "SidePanelTabChanged", { value: "maps" }), ev(5, "RainIntensityUpdated", { value: "Ext" }), ev(6, "TimeSliderChanged", { value: 3 })], "a1p7", FLOOD_GLOSSES, () => []);
    expect(plain.map((d) => d.gloss)).toEqual(["tour-maps", "amount-of-rain", "extreme", "tour-time-slider"]);
  });
  it("it holds on later pages and visits (the record, not the visit)", () => {
    const due = glossesDue([rung(1, "a1p7"), words(2, "maps-tab", "caption", "W-FR-a1p7-aff-3"), rung(3, "a2p6"), ev(4, "SidePanelTabChanged", { value: "maps" })].map((e) => (e.kind === "student-event" ? { ...e, rung: "a2p6" } : e)), "a2p6", FLOOD_GLOSSES, () => []);
    expect(due).toEqual([]);
  });
  it("suppressedGlosses names the control's first-use glosses only", () => {
    expect([...suppressedGlosses([words(1, "graph-tab", "gloss", "W4-flood-size")], FLOOD_GLOSSES)]).toEqual(["graph"]);
  });
});

describe("plan 031 Q1: the tour-words entry", () => {
  it("the record checks it and fixes its key order", () => {
    const { record } = floodRecord();
    const e = record.append({ rows: ["W4-tour-start"], from: "gloss", anchor: "start-stop-button", kind: "tour-words" } as never);
    expect(Object.keys(e)).toEqual(["seq", "at", "rung", "kind", "anchor", "from", "rows"]);
    expect(() => record.append({ kind: "tour-words", anchor: "", from: "gloss", rows: ["W4-tour-start"] })).toThrow(/anchor/);
    expect(() => record.append({ kind: "tour-words", anchor: "a", from: "said", rows: ["W4-tour-start"] } as never)).toThrow(/from/);
    expect(() => record.append({ kind: "tour-words", anchor: "a", from: "gloss", rows: [] })).toThrow(/rows/);
    expect(() => record.append({ kind: "tour-words", anchor: "a", from: "gloss", rows: ["free text"] })).toThrow(/wording row/);
    expect(tourWordsProblem({ kind: "tour-words", anchor: "a", from: "gloss", rows: ["W4-x"], extra: 1 })).toMatch(/extra/);
  });
});
