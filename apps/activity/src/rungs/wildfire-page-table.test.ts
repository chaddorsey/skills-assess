import { readFileSync } from "node:fs";
import {
  FRAME_VARIABLES,
  WILDFIRE_EXTRA_TARGETS,
  WILDFIRE_PAGE_TABLE,
  WILDFIRE_PAGE_TABLE_UNKNOWNS,
  type WildfirePageRow,
} from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { PAGES as FACTS_PAGES } from "../engine/facts/pages";
import { DROUGHTS, ENUMERATIONS } from "../engine/facts/setup";
import rungs from "./rungs.json";

// Plan 012, decision D7: the wildfire page table in contracts, checked against
// the page parameters (rungs.json), the curriculum text (PAGES.md), the
// documented presets and defaults (docs/research/pedagogy/12-presets.md), the
// existing two-page facts table (engine/facts/pages.ts) and the lesson store.
// It lives in apps/activity because it reads rungs.json; contracts holds only
// types and const data.

const ROOT = new URL("../../../../", import.meta.url);
const read = (p: string) => readFileSync(new URL(p, ROOT), "utf8");
const PAGES_MD = read("docs/pedagogy/wildfire-model/PAGES.md");
const MD_LINES = PAGES_MD.split("\n");
const PRESETS_MD_LINES = read("docs/research/pedagogy/12-presets.md").split("\n");
const LESSON = JSON.parse(read("docs/pedagogy/store/lesson.json")) as {
  pages: { id: string; module: string; page: string; inquiry: { type: string } }[];
};

const rows: readonly WildfirePageRow[] = WILDFIRE_PAGE_TABLE;
const rowOf = (id: string) => rows.find((r) => r.id === id)!;

// ---- What the presets are, transcribed from 12-presets.md section 2.2 (lines
// 202-228) and the town sets (lines 230-239). Independent of the table. ----
type Z = readonly [terrain: string, vegetation: string, drought: number];
interface Preset {
  readonly zones: readonly Z[];
  readonly elevationFixed: boolean;
  readonly towns?: "A" | "B" | "C" | "D";
}
const PRESETS: Record<string, Preset> = {
  plainsTwoZone: { zones: [["Plains", "Shrub", 1], ["Plains", "Shrub", 1]], elevationFixed: false },
  mountainTwoZoneFixedTerrain: { zones: [["Mountains", "Shrub", 1], ["Mountains", "Shrub", 1]], elevationFixed: true },
  threeGreenZonePlains: { zones: [["Plains", "Grass", 1], ["Plains", "Grass", 1], ["Plains", "Grass", 1]], elevationFixed: false },
  mountainTwoZone: { zones: [["Mountains", "Shrub", 1], ["Mountains", "Shrub", 1]], elevationFixed: false },
  shrubThreeZone: { zones: [["Mountains", "Shrub", 1], ["Foothills", "Shrub", 1], ["Plains", "Shrub", 1]], elevationFixed: false },
  defaultTwoZoneFixedTerrain: { zones: [["Foothills", "Grass", 2], ["Foothills", "Shrub", 1]], elevationFixed: true, towns: "B" },
  townsThreeZone: { zones: [["Mountains", "Shrub", 0], ["Foothills", "Shrub", 0], ["Plains", "Shrub", 0]], elevationFixed: false, towns: "A" },
  dryTownsThreeZone: { zones: [["Mountains", "Forest", 1], ["Foothills", "Shrub", 2], ["Plains", "Shrub", 2]], elevationFixed: false, towns: "D" },
  fiveTownsThreeZone: { zones: [["Mountains", "Shrub", 0], ["Foothills", "Shrub", 0], ["Plains", "Shrub", 0]], elevationFixed: false, towns: "C" },
};
// [name, x fraction, terrain filter], in the set's order.
const TOWNS: Record<string, readonly (readonly [string, number, string])[]> = {
  A: [["Skyview", 0.12, "Mountains"], ["Rolling Rock", 0.6, "Foothills"], ["Evensville", 0.78, "Plains"]],
  B: [
    ["Skyview", 0.12, "Mountains"], ["Peaksburg", 0.77, "Mountains"], ["Happy Valley", 0.31, "Mountains"],
    ["Sunrise", 0.81, "Foothills"], ["Hillsboro", 0.36, "Foothills"], ["Rolling Rock", 0.6, "Foothills"],
    ["Evensville", 0.78, "Plains"], ["Meadowland", 0.15, "Plains"], ["Greenfield", 0.4, "Plains"],
  ],
  C: [["Skyview", 0.12, "Mountains"], ["Happy Valley", 0.4, "Foothills"], ["Rolling Rock", 0.6, "Foothills"], ["Evensville", 0.78, "Plains"], ["River Run", 0.8, "Plains"]],
  D: [["Peaksburg", 0.2, "Mountains"], ["Hillsboro", 0.4, "Foothills"], ["Meadowland", 0.8, "Plains"]],
};

// Upstream's defaults (12-presets.md section 1.2): the feature flags are on,
// the burn index is shown, severe drought is offered, zone lines are off
// unless the key is present (it is, as a bare key, on every page).
const on = (v: string | undefined) => v !== "false";

function derive(params: Record<string, string>) {
  const preset = PRESETS[params.preset!]!;
  const zones = preset.zones;
  const n = zones.length;
  const terrainEditable = n === 2 && !preset.elevationFixed;
  const zoneTerrains = zones.map((z) => z[0]);
  const fwsOn = on(params.forestWithSuppressionAvailable);
  const vegetation = [
    ...(terrainEditable || zoneTerrains.some((t) => t !== "Mountains") ? ["Grass"] : []),
    "Shrub",
    "Forest",
    ...(fwsOn && (terrainEditable || zoneTerrains.includes("Mountains")) ? ["Forest With Suppression"] : []),
  ];
  const towns = preset.towns
    ? TOWNS[preset.towns]!.filter(([, x, t]) => zoneTerrains[Math.min(n - 1, Math.floor(x * n))] === t).map(([name]) => name)
    : [];
  return {
    zoneCount: n,
    start: zones.map(([terrain, veg, d]) => ({ terrain, vegetation: veg, drought: DROUGHTS[d]! })),
    terrainEditable,
    terrain: terrainEditable ? ["Plains", "Foothills", "Mountains"] : [...new Set(zoneTerrains)],
    vegetation,
    drought: DROUGHTS.slice(0, on(params.severeDroughtAvailable) ? 4 : 3),
    tools: { fireLine: on(params.fireLineAvailable), helitack: on(params.helitackAvailable) },
    towns,
    presetSparks: params.sparks === undefined ? 0 : (JSON.parse(params.sparks) as unknown[]).length,
    wind: {
      speed: params.windSpeed === undefined ? 0 : Number(params.windSpeed),
      direction: params.windDirection === undefined ? 0 : Number(params.windDirection),
    },
    displays: [
      "graph",
      "vegetation-key",
      ...(params.showZoneLines !== undefined && on(params.showZoneLines) ? ["zone-lines"] : []),
      ...(on(params.showBurnIndex) ? ["burn-index"] : []),
      ...(towns.length > 0 ? ["town-markers"] : []),
    ],
  };
}

function parseQuery(url: string): Record<string, string> {
  const params: Record<string, string> = {};
  for (const piece of url.slice(url.indexOf("?") + 1).split("&")) {
    if (piece === "") continue;
    const eq = piece.indexOf("=");
    params[eq === -1 ? piece : piece.slice(0, eq)] = eq === -1 ? "" : piece.slice(eq + 1);
  }
  return params;
}

// A page's section of PAGES.md: [first line number, last line number] (1-based).
function section(id: string): [number, number] {
  const start = MD_LINES.findIndex((l) => l.startsWith(`### ${id.toUpperCase()} `)) + 1;
  const next = MD_LINES.findIndex((l, i) => i >= start && (l.startsWith("### ") || l.startsWith("## ")));
  return [start, next < 0 ? MD_LINES.length : next];
}

describe("the wildfire page table covers rungs.json, no more and no fewer", () => {
  it("has exactly one row per page, in rungs.json's order, with its title and preset", () => {
    expect(rows.map((r) => r.id)).toEqual(rungs.map((p) => p.id));
    expect(new Set(rows.map((r) => r.id)).size).toBe(rows.length);
    expect(rows).toHaveLength(11);
    for (const p of rungs) {
      expect(rowOf(p.id).title, p.id).toBe(p.title);
      expect(rowOf(p.id).preset, p.id).toBe(p.params.preset);
      const [start] = section(p.id);
      expect(MD_LINES[start - 1], p.id).toContain(p.title);
    }
  });
});

describe("what each page offers, starts from and draws agrees with its parameters and the documented defaults", () => {
  for (const p of rungs) {
    it(`${p.id}: derived from rungs.json, the preset table and the upstream defaults`, () => {
      const row = rowOf(p.id);
      const d = derive(p.params as unknown as Record<string, string>);
      expect(row.zoneCount).toBe(d.zoneCount);
      expect(row.start.zones.map((z) => ({ ...z }))).toEqual(d.start);
      expect(row.start.presetSparks).toBe(d.presetSparks);
      expect({ speed: row.start.wind.speed, direction: row.start.wind.direction }).toEqual(d.wind);
      expect(row.start.wind.mph).toBe(Math.round(d.wind.speed / 0.2));
      expect(row.offered.terrainEditable).toBe(d.terrainEditable);
      expect([...row.offered.terrain]).toEqual(d.terrain);
      expect([...row.offered.vegetation]).toEqual(d.vegetation);
      expect([...row.offered.drought]).toEqual([...d.drought]);
      expect(row.offered.sparksMax).toBe(d.zoneCount);
      expect(row.offered["wind-speed"]).toEqual({ min: 0, max: 30, step: 1, unit: "mph" });
      expect(row.tools).toEqual(d.tools);
      expect([...row.displays]).toEqual(d.displays);
      expect([...row.towns].sort()).toEqual([...d.towns].sort());
    });
  }

  it("offered and start values are known labels", () => {
    for (const r of rows) {
      for (const v of r.offered.terrain) expect(ENUMERATIONS.terrain, r.id).toContain(v);
      for (const v of r.offered.vegetation) expect(ENUMERATIONS.vegetation, r.id).toContain(v);
      for (const v of r.offered.drought) expect(ENUMERATIONS.drought, r.id).toContain(v);
      for (const z of r.start.zones) {
        expect(ENUMERATIONS.terrain, r.id).toContain(z.terrain);
        expect(ENUMERATIONS.vegetation, r.id).toContain(z.vegetation);
        expect(ENUMERATIONS.drought, r.id).toContain(z.drought);
      }
    }
  });

  it("agrees with the notes' own per-page tables (12-presets.md sections 3.2 and 3.3)", () => {
    const cells = (line: string) => line.split("|").slice(1, -1).map((c) => c.trim());
    const after = (heading: string) => PRESETS_MD_LINES.findIndex((l) => l.startsWith(heading));
    const rowsAfter = (heading: string) => {
      const out: string[][] = [];
      for (const l of PRESETS_MD_LINES.slice(after(heading) + 1)) {
        if (l.startsWith("## ") || l.startsWith("### ")) break;
        if (/^\| \d+ \|/.test(l)) out.push(cells(l));
      }
      return out;
    };
    const t32 = rowsAfter("### 3.2");
    const t33 = rowsAfter("### 3.3");
    expect(t32).toHaveLength(11);
    expect(t33).toHaveLength(11);
    rungs.forEach((p, i) => {
      const r = rowOf(p.id);
      const a = t32[i]!;
      expect(a[1], p.id).toContain(p.id);
      expect(a[2], p.id).toContain(r.preset);
      expect(Number(/^(\d)/.exec(a[3]!)![1]), p.id).toBe(r.zoneCount);
      expect(Number(/(\d+) MPH/.exec(a[4]!)![1]), p.id).toBe(r.start.wind.mph);
      const b = t33[i]!;
      expect(/on/.test(b[1]!), `${p.id} fire line`).toBe(r.tools.fireLine);
      expect(/on/.test(b[2]!), `${p.id} helitack`).toBe(r.tools.helitack);
      expect(/on/.test(b[3]!), `${p.id} burn index`).toBe(r.displays.includes("burn-index"));
      expect(/on/.test(b[4]!), `${p.id} severe drought`).toBe(r.offered.drought.includes("Severe Drought"));
      expect(/editable/.test(b[6]!), `${p.id} terrain`).toBe(r.offered.terrainEditable);
      expect(b[8]!.includes("0–3"), `${p.id} drought range`).toBe(r.offered.drought.length === 4);
    });
  });

  it("the page's embed URL in PAGES.md has the same parameters as rungs.json (hazbotRules aside)", () => {
    for (const p of rungs) {
      const [start, end] = section(p.id);
      const line = MD_LINES.slice(start - 1, end).find((l) => l.startsWith("- Embed"))!;
      expect(line, p.id).toBeDefined();
      const fromMd = parseQuery(/URL: `([^`]+)`/.exec(line)![1]!);
      expect(fromMd.hazbotRules, p.id).toBe(p.ruleSet);
      delete fromMd.hazbotRules;
      expect(fromMd, p.id).toEqual(p.params);
    }
  });
});

describe("agreement with the existing facts table (engine/facts/pages.ts) on a2p3 and a2p5", () => {
  for (const id of ["a2p3", "a2p5"]) {
    it(`${id}: target, start state and target values`, () => {
      const f = FACTS_PAGES[id]!;
      const r = rowOf(id);
      expect([...r.targets]).toEqual([f.target]);
      expect(r.start.zones.map((z) => ({ ...z }))).toEqual(f.start.zones.map((z) => ({ ...z })));
      expect(r.start.wind.speed).toBe(f.start.wind.speed);
      expect(r.start.wind.direction).toBe(f.start.wind.direction);
      expect([...r.targetValues[f.target]!]).toEqual([...f.targetValues]);
    });
  }
});

describe("targets and prescribed settings", () => {
  it("name only known variables; extras are the named list and each carries a flag", () => {
    const ids = new Set<string>(FRAME_VARIABLES);
    for (const r of rows) {
      for (const t of r.targets) expect(ids.has(t), `${r.id} target ${t}`).toBe(true);
      for (const t of Object.keys(r.targetValues)) expect(r.targets, `${r.id} targetValues ${t}`).toContain(t);
      for (const s of r.prescribed) expect(ids.has(s.variable), `${r.id} prescribed ${s.variable}`).toBe(true);
      for (const x of r.extraTargets) expect(WILDFIRE_EXTRA_TARGETS, r.id).toContain(x);
      if (r.extraTargets.length > 0) expect(r.flags.some((f) => f.field === "targets"), r.id).toBe(true);
    }
  });

  it("prescribed values are values the page offers; zones fit the page", () => {
    for (const r of rows) {
      for (const s of r.prescribed) {
        if (typeof s.zone === "number") expect(s.zone, r.id).toBeLessThanOrEqual(r.zoneCount);
        if (s.variable === "terrain" || s.variable === "vegetation" || s.variable === "drought") {
          const offered: readonly string[] = r.offered[s.variable];
          for (const v of s.values) expect(offered, `${r.id} ${s.variable}`).toContain(v);
        } else if (s.variable === "wind-speed") {
          for (const v of s.values) {
            expect(v, r.id).toBeGreaterThanOrEqual(0);
            expect(v, r.id).toBeLessThanOrEqual(30);
          }
        } else if (s.variable === "spark-position") {
          for (const v of s.values) expect(["bottom", "top"], r.id).toContain(v);
        }
      }
      for (const [v, vals] of Object.entries(r.targetValues)) {
        if (v === "terrain" || v === "vegetation" || v === "drought") {
          const offered: readonly string[] = r.offered[v];
          for (const x of vals) expect(offered, `${r.id} ${v}`).toContain(x);
        }
      }
    }
  });

  it("a zone-variable target has more than one value offered on the page", () => {
    for (const r of rows) {
      for (const t of r.targets) {
        if (t === "terrain" || t === "vegetation" || t === "drought") {
          expect(r.offered[t].length, `${r.id} ${t}`).toBeGreaterThan(1);
        }
      }
    }
  });

  it("a page that leaves the set-up alone says so in a quoted passage", () => {
    for (const r of rows) {
      const quoted = r.askSources.map((s) => s.quote).join(" ");
      if (r.leaveAlone.includes("whole-setup")) expect(quoted, r.id).toMatch(/NOT change the model setup|Don't change the model setup/);
      if (r.leaveAlone.includes("zones")) expect(quoted, r.id).toContain("Leave the zones as they are");
      if (r.leaveAlone.includes("whole-setup")) expect(r.targets, r.id).toEqual([]);
    }
  });
});

describe("comparison target and inquiry", () => {
  it("only a2p4 compares with a given picture; no page compares nothing without a flag", () => {
    expect(rows.filter((r) => r.comparesWith.includes("given-picture")).map((r) => r.id)).toEqual(["a2p4"]);
    expect(rowOf("a2p4").flags.some((f) => f.field === "comparesWith")).toBe(true);
    for (const r of rows) if (r.comparesWith.length === 0) expect(r.flags.some((f) => f.field === "comparesWith"), r.id).toBe(true);
  });

  it("each page's inquiry type is the one in lesson.json", () => {
    for (const r of rows) {
      const l = LESSON.pages.find((x) => x.module === "wildfire-model" && x.page === r.id);
      expect(l, r.id).toBeDefined();
      expect(r.inquiry, r.id).toBe(l!.inquiry.type);
    }
  });
});

describe("every row traces to the curriculum text", () => {
  const body = MD_LINES.map((l) => l.replace(/^> ?/, "")).join("\n");

  it("each ask quote is verbatim in PAGES.md and each ref line is that item's heading line, inside the page's section", () => {
    for (const r of rows) {
      expect(r.askSources.length, r.id).toBeGreaterThan(0);
      const [start, end] = section(r.id);
      for (const s of r.askSources) {
        expect(body, `${r.id}: ${s.quote}`).toContain(s.quote);
        const m = /^(.+PAGES\.md):(\d+) \(([A-Za-z ]+) (\d+)\)$/.exec(s.ref);
        expect(m, `${r.id}: ${s.ref}`).not.toBeNull();
        const n = Number(m![2]);
        expect(n, `${r.id}: ${s.ref}`).toBeGreaterThanOrEqual(start);
        expect(n, `${r.id}: ${s.ref}`).toBeLessThanOrEqual(end);
        expect(MD_LINES[n - 1], `${r.id}: ${s.ref}`).toContain(`(\`${m![4]}-`);
        // The quote sits in that item: between its heading line and the next item's.
        const nextItem = MD_LINES.findIndex((l, i) => i >= n && l.startsWith("- "));
        const itemBody = MD_LINES.slice(n, nextItem < 0 ? MD_LINES.length : nextItem).map((l) => l.replace(/^> ?/, "")).join("\n");
        expect(itemBody, `${r.id}: ${s.ref}`).toContain(s.quote);
      }
    }
  });

  it("each prescribed source line lies inside the page's own section of PAGES.md", () => {
    for (const r of rows) {
      const [start, end] = section(r.id);
      for (const s of r.prescribed) {
        const n = Number(/PAGES\.md:(\d+)/.exec(s.source)![1]);
        expect(n, `${r.id} ${s.variable}`).toBeGreaterThanOrEqual(start);
        expect(n, `${r.id} ${s.variable}`).toBeLessThanOrEqual(end);
      }
    }
  });

  it("the page's prescribed words appear in a quoted passage for that page", () => {
    for (const r of rows) {
      const quoted = r.askSources.map((s) => s.quote.toLowerCase()).join(" ");
      for (const s of r.prescribed) {
        for (const v of s.values) expect(quoted, `${r.id} ${s.variable} ${v}`).toContain(String(v).toLowerCase());
      }
    }
  });

  it("every PRESETS and PAGES line cited in a flag exists", () => {
    for (const r of rows) {
      for (const f of r.flags) {
        for (const m of f.text.matchAll(/PAGES\.md:(\d+)/g)) expect(Number(m[1]), r.id).toBeLessThanOrEqual(MD_LINES.length);
        for (const m of f.text.matchAll(/12-presets\.md:(\d+)/g)) expect(Number(m[1]), r.id).toBeLessThanOrEqual(PRESETS_MD_LINES.length);
      }
    }
  });
});

describe("the table states facts and holds no verdict words", () => {
  it("contains none of: correct, incorrect, wrong, failed, mistake, properly", () => {
    const text = JSON.stringify({ rows, WILDFIRE_PAGE_TABLE_UNKNOWNS });
    for (const w of ["correct", "incorrect", "wrong", "failed", "mistake", "properly"]) {
      expect(text, w).not.toMatch(new RegExp(`\\b${w}\\b`, "i"));
    }
  });

  it("every flag has a kind, a field and some text; there are table-level unknowns", () => {
    expect(WILDFIRE_PAGE_TABLE_UNKNOWNS.length).toBeGreaterThan(0);
    for (const r of rows) {
      for (const f of r.flags) {
        expect(["disagreement", "unknown", "note"]).toContain(f.kind);
        expect(f.text.length, r.id).toBeGreaterThan(20);
      }
    }
  });
});
