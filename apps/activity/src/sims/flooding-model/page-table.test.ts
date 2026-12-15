import { readFileSync } from "node:fs";
import {
  FLOOD_OPEN_PAGE_ROW,
  FLOOD_PAGE_IDS,
  FLOOD_RETIRED_PAGES,
  FLOOD_PAGE_SETTING_IDS,
  FLOOD_PAGE_TABLE,
  FLOOD_PAGE_TABLE_UNKNOWNS,
  FLOOD_SETTING_ORDER,
  FLOOD_STORM_LENGTHS,
  type FloodPageRow,
} from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import pages from "./pages.json";
import openPage from "./open-page.json";
import { FLOOD_SETTINGS } from "./reporting/dimensions";

// Plan 011, unit F1: the flood page table in contracts, checked against the
// page parameters (pages.json) and the curriculum text. This test lives in
// apps/activity because it has to read pages.json, which belongs to the flood
// adapter; contracts holds only types and const data and cannot import it. The
// page side may import contracts (packages/reporting is the side it may not).

const ROOT = new URL("../../../../../", import.meta.url);
const PAGES_MD = readFileSync(new URL("docs/pedagogy/flooding-model/PAGES.md", ROOT), "utf8");
const MD_LINES = PAGES_MD.split("\n");
const LESSON = JSON.parse(readFileSync(new URL("docs/pedagogy/store/lesson.json", ROOT), "utf8")) as {
  pages: { id: string; module: string; page: string; inquiry: { type: string } }[];
};

const rows: readonly FloodPageRow[] = FLOOD_PAGE_TABLE;
const rowOf = (id: string) => rows.find((r) => r.id === id)!;

// The upstream default for a list-valued URL parameter: `[a,b]` is split on commas (INV:70).
function list(v: string | undefined, dflt: string[]): string[] {
  if (v === undefined) return dflt;
  return v.replace(/^\s*\[|\]\s*$/g, "").split(",").map((s) => s.trim()).filter(Boolean);
}

// What a page offers, derived from its parameters and the upstream defaults
// (INV:81-89,108-117): extremeRain and veryLongStorm default true, maxLevees
// 10, tabs all five; the three water levels are always offered; the time
// period is the preset's (the page's presets have no time-period buttons).
function derive(params: Record<string, string>) {
  const rain = ["light", "medium", "heavy", ...(params.extremeRain === "false" ? [] : ["extreme"])];
  const storm = ["short", "medium", "long", ...(params.veryLongStorm === "false" ? [] : ["very long"])];
  const max = params.maxLevees === undefined ? 10 : Number(params.maxLevees);
  return {
    rain,
    storm,
    level: ["low", "medium", "high"],
    // Plan 020, unit PA2 (named edit; was `period: [params.preset!]`): a page whose URL sets timePeriodButtons=true
    // (a3p4, a5p4) shows the simulation's own Past / Present / Future buttons, so it offers every map.
    period: params.timePeriodButtons === "true" ? ["past", "present", "future"] : [params.preset!],
    leveesMax: max,
    leveesAvailable: max > 0,
    displays: list(params.tabs, ["maps", "graph", "gauge1", "gauge2", "gauge3"]),
  };
}

describe("the flood page table covers pages.json, no more and no fewer", () => {
  // Plan 020, unit PA3 (named edit; was: rows equal to pages.json's ids, nine): a4p7 and a5p4 are retired into a4p5
  // and a5p5 (FLOOD_RETIRED_PAGES) and leave pages.json, but their rows stay, unchanged but for a RETIRED note, as the
  // facts of the pages records written before PA3 name. So the rows are FLOOD_PAGE_IDS (the nine), and the rows of
  // pages that are not retired are pages.json's pages, in its order.
  it("has exactly one row for each page, in pages.json's order, and the retired pages' rows", () => {
    expect(rows.map((r) => r.id)).toEqual([...FLOOD_PAGE_IDS]);
    expect(rows.filter((r) => !(r.id in FLOOD_RETIRED_PAGES)).map((r) => r.id)).toEqual(pages.map((p) => p.id));
    expect(new Set(rows.map((r) => r.id)).size).toBe(rows.length);
    expect(rows).toHaveLength(9);
    for (const p of pages) expect(rowOf(p.id).title, p.id).toBe(p.title);
    for (const id of Object.keys(FLOOD_RETIRED_PAGES)) expect(rowOf(id).flags.some((f) => f.text.startsWith("Plan 020 unit PA3: RETIRED.")), id).toBe(true);
  });
});

describe("what each page offers agrees with its parameters", () => {
  for (const p of pages) {
    it(`${p.id}: offered values, levees and displays are derived from pages.json`, () => {
      const row = rowOf(p.id);
      const d = derive(p.params as unknown as Record<string, string>); // PA2 named edit: via unknown (was a direct cast)
      expect([...row.offered["rain-amount"]]).toEqual(d.rain);
      expect([...row.offered["storm-length"]]).toEqual(d.storm);
      expect([...row.offered["starting-water-level"]]).toEqual(d.level);
      expect([...row.offered["time-period"]]).toEqual(d.period);
      expect(row.leveesAvailable).toBe(d.leveesAvailable);
      expect(row.leveesMax).toBe(d.leveesMax);
      expect([...row.displays]).toEqual(d.displays);
    });
  }

  it("offered lists follow the order table (a subsequence of it)", () => {
    for (const r of rows) {
      const check = (setting: keyof typeof FLOOD_SETTING_ORDER, offered: readonly string[]) => {
        const order: readonly string[] = FLOOD_SETTING_ORDER[setting];
        expect(offered.map((v) => order.indexOf(v)), `${r.id} ${setting}`).toEqual(
          offered.map((v) => order.indexOf(v)).sort((a, b) => a - b),
        );
        for (const v of offered) expect(order, `${r.id} ${setting}`).toContain(v);
      };
      check("rain-amount", r.offered["rain-amount"]);
      check("storm-length", r.offered["storm-length"]);
      check("starting-water-level", r.offered["starting-water-level"]);
      check("time-period", r.offered["time-period"]);
    }
  });

  it("the page's embed URL in PAGES.md has the same parameters as pages.json, except where a flag says otherwise", () => {
    for (const p of pages) {
      const line = MD_LINES.find((l) => l.startsWith("- Embed") && l.includes(`(\`${p.embedRef}-MwInteractive\`)`))!;
      expect(line, p.id).toBeDefined();
      const url = line.split("URL:")[1]!.replace(/`|\\n/g, "");
      const raw = url.slice(url.indexOf("?") + 1).split("&").filter(Boolean);
      const fromMd: Record<string, string> = {};
      let malformed = false;
      for (const kv of raw) {
        const eq = kv.indexOf("=");
        let k = kv.slice(0, eq).trim();
        if (k.startsWith("?")) { malformed = true; k = k.slice(1); }
        fromMd[k] = kv.slice(eq + 1).trim();
      }
      // Plan 020, unit PA2 (named edit; was every pages.json key compared): timePeriodButtons=true on a3p4 and a5p4 is
      // the owner's fixes 2 and 3, not in Concord's embed URL; it is checked apart, and the row's offered flag says so.
      // Plan 020, unit PA3 (named edit; was a3p4 and a5p4): a5p4 is retired into a5p5, whose URL now carries a5p4's
      // timePeriodButtons=true; its row's offered flag cites PA3 (with PA2's fix 3).
      const pa2Added = p.id === "a3p4" || p.id === "a5p5" ? ["timePeriodButtons"] : [];
      // Plan 031 iteration 3, I3-T4 (named edit; was the two PA2 keys only): a1p7's rainIntensity=heavy, the owner's
      // "start ... with the rain amount set to Heavy", not in Concord's embed URL; checked apart.
      if (p.id === "a1p7") {
        expect((p.params as unknown as Record<string, string>).rainIntensity, "a1p7 rainIntensity (I3-T4)").toBe("heavy");
        pa2Added.push("rainIntensity");
      }
      for (const k of pa2Added.filter((x) => x !== "rainIntensity")) {
        expect((p.params as unknown as Record<string, string>)[k], `${p.id} ${k} (PA2)`).toBe("true");
        expect(rowOf(p.id).flags.some((f) => f.field === "offered" && (f.text.includes("Plan 020 unit PA2") || f.text.includes("Plan 020 unit PA3"))), p.id).toBe(true);
      }
      const fromJson = Object.fromEntries(Object.entries(p.params).filter(([k]) => !pa2Added.includes(k)).map(([k, v]) => [k, String(v).trim()]));
      expect(fromMd, p.id).toEqual(fromJson);
      // Plan 011, F7: unit F6 measured what our page offers (docs/completion/011-F6.md,
      // 6(a)), so a "?"-prefixed key's flag is either still a disagreement or a
      // note that cites that measurement.
      const flagged = rowOf(p.id).flags.some(
        (f) => f.field === "offered" && (f.kind === "disagreement" || (f.kind === "note" && f.text.includes("docs/completion/011-F6.md"))),
      );
      expect(flagged, `${p.id}: a "?"-prefixed key in the embed URL needs a disagreement flag, or a note citing F6's measurement`).toBe(malformed);
    }
  });
});

describe("targets and prescribed settings", () => {
  it("name only the five settings, and the id list equals the reporting layer's", () => {
    expect([...FLOOD_PAGE_SETTING_IDS]).toEqual([...FLOOD_SETTINGS]);
    const ids = new Set<string>(FLOOD_SETTINGS);
    for (const r of rows) {
      for (const t of r.targets) expect(ids.has(t), `${r.id} target ${t}`).toBe(true);
      for (const s of r.prescribed) expect(ids.has(s.setting), `${r.id} prescribed ${s.setting}`).toBe(true);
      expect(new Set(r.prescribed.map((s) => s.setting)).size, r.id).toBe(r.prescribed.length);
    }
  });

  it("every prescribed value is among the page's offered values; levee counts fit the page's maximum", () => {
    for (const r of rows) {
      for (const s of r.prescribed) {
        if (s.setting === "levees") {
          expect(r.leveesAvailable, r.id).toBe(true);
          expect(s.leveeCount!, r.id).toBeLessThanOrEqual(r.leveesMax);
          continue;
        }
        const offered: readonly string[] = r.offered[s.setting];
        for (const v of s.values) expect(offered, `${r.id} ${s.setting}`).toContain(v);
      }
      if (r.leveesAvailable === false) expect(r.targets, r.id).not.toContain("levees");
    }
  });

  it("a targeted setting has more than one value offered on the page", () => {
    for (const r of rows) {
      for (const t of r.targets) {
        if (t === "levees") continue;
        expect(r.offered[t].length, `${r.id} ${t}`).toBeGreaterThan(1);
      }
    }
  });

  it("storm-length prescriptions carry days that match the established table; unestablished days are flagged on the row", () => {
    const days = new Map<string, number | null>(FLOOD_STORM_LENGTHS.map((s) => [s.word, s.days]));
    expect(FLOOD_STORM_LENGTHS.map((s) => s.word)).toEqual([...FLOOD_SETTING_ORDER["storm-length"]]);
    expect(days.get("medium")).toBe(2);
    expect(days.get("long")).toBe(3);
    // Plan 011, F7: measured in F6 (docs/completion/011-F6.md, 6(b)); null until then.
    expect(days.get("short")).toBe(1);
    expect(days.get("very long")).toBe(4);
    for (const s of FLOOD_STORM_LENGTHS) if (s.word === "short" || s.word === "very long") expect(s.daysNote).toContain("docs/completion/011-F6.md");
    // The one unknown (these days) is removed; none is left.
    expect(FLOOD_PAGE_TABLE_UNKNOWNS).toEqual([]);
    for (const r of rows) {
      for (const s of r.prescribed) {
        if (s.setting === "storm-length") {
          expect(s.days, r.id).toBeDefined();
          expect(s.days, r.id).toEqual(s.values.map((v) => days.get(v)));
          if (s.days!.includes(null)) {
            expect(r.flags.some((f) => f.kind === "unknown" && f.field === "prescribed"), r.id).toBe(true);
          }
        } else {
          expect(s.days, `${r.id} ${s.setting}`).toBeUndefined();
        }
      }
    }
  });
});

describe("comparison target and inquiry", () => {
  it("only a3p4 and a5p4 compare with a given picture (D7)", () => {
    expect(rows.filter((r) => r.comparesWith === "a-given-picture").map((r) => r.id)).toEqual(["a3p4", "a5p4"]);
    for (const id of ["a3p4", "a5p4"]) {
      expect(rowOf(id).flags.some((f) => f.field === "comparesWith"), id).toBe(true);
    }
  });

  it("each page's inquiry type is the one in lesson.json", () => {
    for (const r of rows) {
      const l = LESSON.pages.find((x) => x.module === "flooding-model" && x.page === r.id);
      expect(l, r.id).toBeDefined();
      expect(r.inquiry, r.id).toBe(l!.inquiry.type);
    }
  });
});

describe("every row traces to the curriculum text", () => {
  // The quote with the blockquote marker removed, as one text.
  const body = MD_LINES.map((l) => l.replace(/^> ?/, "")).join("\n");

  it("each ask quote is verbatim in PAGES.md and each ref line is that item's heading line", () => {
    for (const r of rows) {
      expect(r.askSources.length, r.id).toBeGreaterThan(0);
      for (const s of r.askSources) {
        expect(body, `${r.id}: ${s.quote}`).toContain(s.quote);
        const m = /^(.+PAGES\.md):(\d+) \((Text|Multiple Choice) (\d+)\)$/.exec(s.ref);
        expect(m, `${r.id}: ${s.ref}`).not.toBeNull();
        const line = MD_LINES[Number(m![2]) - 1]!;
        expect(line, `${r.id}: ${s.ref}`).toContain(`(\`${m![4]}-`);
      }
    }
  });

  // Plan 020, unit PA3 (named edit; was: the first cited line only, inside the row's own section): a combined page's
  // prescribed values are the union of its own and its retired page's instruction runs (a4p5 with a4p7, a5p5 with
  // a5p4), so each cited line lies inside the section of the row's page or of a page retired into it.
  it("each prescribed source line lies inside the page's own section of PAGES.md (or a page retired into it)", () => {
    const sectionOf = (id: string): [number, number] => {
      const start = MD_LINES.findIndex((l) => l.startsWith(`### ${id.toUpperCase()} `)) + 1;
      expect(start, id).toBeGreaterThan(0);
      const next = MD_LINES.findIndex((l, i) => i >= start && l.startsWith("### ") || i >= start && l.startsWith("## "));
      return [start, next < 0 ? MD_LINES.length : next + 1];
    };
    for (const r of rows) {
      const ids = [r.id, ...Object.entries(FLOOD_RETIRED_PAGES).filter(([, to]) => to === r.id).map(([from]) => from)];
      const sections = ids.map(sectionOf);
      for (const s of r.prescribed) {
        const lines = [...s.source.matchAll(/PAGES\.md:(\d+)/g)].map((m) => Number(m[1]));
        expect(lines.length, `${r.id} ${s.setting}`).toBeGreaterThan(0);
        for (const n of lines) expect(sections.some(([a, b]) => n >= a && n <= b), `${r.id} ${s.setting} line ${n}`).toBe(true);
      }
    }
  });

  it("the page's prescribed words appear in a quoted passage for that page", () => {
    for (const r of rows) {
      const quoted = r.askSources.map((s) => s.quote.toLowerCase()).join(" ");
      for (const s of r.prescribed) {
        if (s.setting === "levees") continue;
        for (const v of s.values) expect(quoted, `${r.id} ${s.setting} ${v}`).toContain(v);
      }
    }
  });
});

describe("the table states facts and holds no verdict words", () => {
  it("contains none of: correct, incorrect, wrong, failed, mistake, properly", () => {
    const text = JSON.stringify({ rows, FLOOD_SETTING_ORDER, FLOOD_STORM_LENGTHS, FLOOD_PAGE_TABLE_UNKNOWNS });
    for (const w of ["correct", "incorrect", "wrong", "failed", "mistake", "properly"]) {
      expect(text, w).not.toMatch(new RegExp(`\\b${w}\\b`, "i"));
    }
  });

  it("every flag has a kind, a field and some text", () => {
    for (const r of rows) {
      for (const f of r.flags) {
        expect(["disagreement", "unknown", "note"]).toContain(f.kind);
        expect(f.text.length, r.id).toBeGreaterThan(20);
      }
    }
  });
});

// Plan 012 unit G7c, the guard for FLOOD_STORM_LENGTHS' rain timing
// (`rainStartHour` / `rainStopHour`, measured in docs/completion/012-G7b.md with
// the simulation's defaults: rainStartDay 1, 24 model hours a day). If a page ever
// sets a key that moves the rain or the clock, the table is wrong for that page
// and this fails, rather than the experience EXP-F-saw-flood-after-rain
// silently misreading. As of G7c no page sets any such key (pages.json carries only
// activeTab, extremeRain, mapType, maxLevees, permeabilityValues, preset, rainStrength,
// tabs, veryLongStorm, view3d), so this asserts their absence.
describe("pages.json does not override the rain timing the storm-length table assumes", () => {
  const TIMING_KEYS = ["rainStartDay", "rainDurationInDays", "rainDuration", "stormDuration", "modelTimeToHours", "timeStep", "speedMult", "simulationLength"];
  const keysOf = (o: unknown, into: Set<string>): Set<string> => {
    if (Array.isArray(o)) for (const v of o) keysOf(v, into);
    else if (o !== null && typeof o === "object") for (const [k, v] of Object.entries(o)) (into.add(k), keysOf(v, into));
    return into;
  };
  it("no page, at any depth, carries a timing key", () => {
    const keys = keysOf(pages, new Set());
    for (const k of TIMING_KEYS) expect(keys.has(k), k).toBe(false);
    // Any other key that reads as rain timing or the clock (case-insensitive).
    expect([...keys].filter((k) => /(rain|storm).*(start|stop|dur|day|hour|time)|time.*(step|hours)|speed|simulation.*length/i.test(k))).toEqual([]);
  });
  it("every storm length has the same start hour and a stop hour of start + 24 x its days", () => {
    for (const l of FLOOD_STORM_LENGTHS) {
      expect(l.rainStartHour).toBe(24);
      expect(l.rainStopHour).toBe(24 + 24 * l.days);
    }
  });
});

// Plan 018, unit P2: the open flood page (decision D15), listed here beside the
// nine. It is not a curriculum page, so it is in neither pages.json nor
// FLOOD_PAGE_TABLE (the nine-page tests above are unchanged); its parameters are
// open-page.json and its row is FLOOD_OPEN_PAGE_ROW.
describe("the open page (plan 018 P2): its row agrees with open-page.json", () => {
  const params = openPage.params as Record<string, string>;
  it("is one page, apart from the nine, with the row's id and title", () => {
    expect(openPage.id).toBe(FLOOD_OPEN_PAGE_ROW.id);
    expect(openPage.title).toBe(FLOOD_OPEN_PAGE_ROW.title);
    expect(pages.map((p) => p.id)).not.toContain(openPage.id);
    expect(rows.map((r) => r.id as string)).not.toContain(openPage.id);
  });

  it("offered values, levees and displays are derived from open-page.json and the upstream defaults", () => {
    const d = derive(params);
    const row = FLOOD_OPEN_PAGE_ROW;
    expect([...row.offered["rain-amount"]]).toEqual(d.rain);
    expect([...row.offered["storm-length"]]).toEqual(d.storm);
    expect([...row.offered["starting-water-level"]]).toEqual(d.level);
    // The simulation's own Time Period buttons are on, so every map is offered.
    expect(params.timePeriodButtons).toBe("true");
    expect([...row.offered["time-period"]]).toEqual([...FLOOD_SETTING_ORDER["time-period"]]);
    expect(row.startPeriod).toBe(params.preset);
    expect(row.leveesAvailable).toBe(d.leveesAvailable);
    expect(row.leveesMax).toBe(d.leveesMax);
    expect([...row.displays]).toEqual(d.displays);
  });

  it("sets no maxLevees, so each map keeps the simulation's own levee limit (past 0, present and future 10)", () => {
    expect(Object.keys(params)).not.toContain("maxLevees");
    expect(FLOOD_OPEN_PAGE_ROW.leveesMaxByPeriod).toEqual({ past: 0, present: 10, future: 10 });
    expect(FLOOD_OPEN_PAGE_ROW.leveesMaxByPeriod[FLOOD_OPEN_PAGE_ROW.startPeriod]).toBe(FLOOD_OPEN_PAGE_ROW.leveesMax);
  });

  it("carries no timing key and states no verdict", () => {
    for (const k of Object.keys(params)) expect(k).not.toMatch(/(rain|storm).*(start|stop|dur|day|hour|time)|time.*(step|hours)|speed|simulation.*length/i);
    const text = JSON.stringify(FLOOD_OPEN_PAGE_ROW);
    for (const w of ["correct", "incorrect", "wrong", "failed", "mistake", "properly"]) expect(text, w).not.toMatch(new RegExp(`\\b${w}\\b`, "i"));
    for (const f of FLOOD_OPEN_PAGE_ROW.flags) expect(f.text.length).toBeGreaterThan(20);
  });
});
