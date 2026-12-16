// @vitest-environment jsdom
// Plan 022, unit ER2: the Evolution Readiness adapter, its 24 pages, its layout's anchors, the
// capabilities it does not have yet (K7: absent, not stubbed), and the three captured log streams.
// jsdom: `features/actions.ts` imports `@hazbot/sim-host`, which reads `window` when it is imported.
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { ER_ANCHORS, ER_EVENTS, ER_GRAPH_SERIES, ER_INCARNATION_IDS, ER_KEY, ER_REGION_NAMES, ER_STUDENT_ACTS } from "@hazbot/contracts";
import { simByKey } from "../index";
import { resolveFrame, simUrl } from "../../sim-frame";
import { surfaceTables } from "../../features/actions";
import { erAdapter, erQuery, ER_PAGES } from "./adapter";
import { erLayout, ER_ANCHORS_BY_MODEL, ER_TOOLBAR_BY_MODEL } from "./layout";
import { erGraphRead, erRegionLocator, erRunHook } from "@hazbot/sim-host/sims/evolution-readiness";
import { erRunRecord } from "./run-record";
// Plan 028, unit GR.
import { erGraphControlMember } from "./graph-control";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "../../../../..");

interface Incarnation {
  readonly id: string;
  readonly label: string;
}
const MANIFEST: readonly Incarnation[] = JSON.parse(readFileSync(path.join(HERE, "incarnations.json"), "utf8")).incarnations;

// shell/markup.js is a classic browser script that sets window.ErMarkup; run it against a bare object.
// Plan 022, unit ER4: `toolbar(id)` is unit ER5's (the toolbar's [{testid, label}] per page); absent before ER5.
interface ErMarkupShape {
  PAGES: readonly { id: string; body: string }[];
  toolbar?: (id: string) => readonly { testid: string; label: string }[];
}
const markup = (): ErMarkupShape => {
  const win: { ErMarkup?: ErMarkupShape } = {};
  new Function("window", readFileSync(path.join(HERE, "shell", "markup.js"), "utf8"))(win);
  return win.ErMarkup!;
};

// The three streams er-boots captures through our own page (apps/activity/e2e/er-boots.spec.ts, with
// HAZBOT_ER_FIXTURE_DIR set), one `{name, data, at}` per line.
const FIXTURES = ["five-sunlight-one-plant", "hawk-rabbit-evolution", "dam-plants-rabbits"] as const;
const fixture = (page: string): { name: string; data: unknown; at: number }[] =>
  readFileSync(path.join(ROOT, "fixtures", "evolution-readiness", `log-stream-${page}.jsonl`), "utf8")
    .split("\n")
    .filter((l) => l.length > 0)
    .map((l) => JSON.parse(l));

describe("the Evolution Readiness adapter", () => {
  it("is registered under its key", () => {
    expect(ER_KEY).toBe("evolution-readiness");
    expect(erAdapter.key).toBe(ER_KEY);
    expect(simByKey("evolution-readiness")).toEqual({ ok: true, key: "evolution-readiness", adapter: erAdapter });
  });

  it("has the 24 pages of plan 022 section 1.1, in its order: id and title from the manifest, params.model the id", () => {
    expect(ER_INCARNATION_IDS).toHaveLength(24);
    expect(MANIFEST.map((m) => m.id)).toEqual([...ER_INCARNATION_IDS]);
    expect(erAdapter.pages.list).toBe(ER_PAGES);
    // Plan 023, unit EC9 (plan 023 section 6.3, edit 3; was `expect(ER_PAGES.map((p) => p.id)).toEqual([...ER_INCARNATION_IDS])`
    // and the loop over ER_PAGES): pages.json carries plan 023's 21 curriculum pages after these 24 (45 in all); the
    // first 24 are still plan 022's, unchanged. The 21 are checked in curricula/evolution-readiness/index.test.ts.
    expect(ER_PAGES).toHaveLength(45);
    expect(ER_PAGES.slice(0, 24).map((p) => p.id)).toEqual([...ER_INCARNATION_IDS]);
    for (const [i, p] of ER_PAGES.slice(0, 24).entries()) {
      expect(p, p.id).toEqual({ id: MANIFEST[i]!.id, title: MANIFEST[i]!.label, params: { model: MANIFEST[i]!.id } });
    }
  });

  it("pages.query gives model=<id> for every page, and the frame loads /sim/evolution-readiness/index.html?model=<id>", () => {
    // Plan 023, unit EC9 (section 6.3, edit 3; was `for (const p of ER_PAGES)`): plan 022's 24 pages, whose id is the
    // incarnation; a curriculum page's query is its incarnation's (model=<params.model>), checked in index.test.ts.
    for (const p of ER_PAGES.slice(0, 24)) {
      expect(erAdapter.pages.query(p)).toBe(`model=${p.id}`);
      expect(erQuery(p)).toBe(`model=${p.id}`);
      const r = resolveFrame(`?sim=evolution-readiness&page=${p.id}`, simByKey);
      expect(r.ok && r.params, p.id).toBe(`model=${p.id}`);
      expect(simUrl(`model=${p.id}`, ER_KEY)).toBe(`/sim/evolution-readiness/index.html?model=${p.id}`);
    }
    // Plan 031, unit S (S3; named edit; was "five-sunlight-one-plant", the first listed page): an address that names no
    // page opens the adapter's `first` page, the curriculum's first page a1p3 (its opening's and first tour's page), as
    // the landing page's Explore link (/?sim=evolution-readiness&defaults=on&users=1) does. The bare model pages still
    // load by name (above).
    const none = resolveFrame("?sim=evolution-readiness", simByKey);
    expect(none.ok && none.page.id).toBe("a1p3");
    expect(erAdapter.pages.first).toBe("a1p3");
    const landing = resolveFrame("?sim=evolution-readiness&defaults=on&users=1", simByKey);
    expect(landing.ok && [landing.page.id, landing.params]).toEqual(["a1p3", `model=${ER_PAGES.find((p) => p.id === "a1p3")!.params.model}`]);
  });

  it("has none of the capabilities later units or the parallel session build (absent, not stubbed)", () => {
    // Plan 022, unit ER3 (the members ER3 adds move with the unit; was: ["runLifecycle", "runData", "graphRead", ...]
    // here and ["runPhase", "runCapture", "studentActs", ...] below): runLifecycle, runData, runPhase and studentActs
    // are present since ER3 and asserted present here.
    for (const name of ["runLifecycle", "runData", "runPhase", "studentActs"] as const) expect(erAdapter[name], name).toBeDefined();
    expect(erAdapter.studentActs).toBe(ER_STUDENT_ACTS);
    // Plan 022, unit ER4 (the members ER4 adds move with the unit; was: ["graphRead", "regions", "camera", ...] here and
    // `expect("reachControls" in erLayout).toBe(false)` below): graphRead and regions are present since ER4 (sim-host's
    // erGraphRead and erRegionLocator), and the layout's reachControls is true; asserted here.
    expect(erAdapter.graphRead).toBe(erGraphRead);
    expect(erAdapter.regions).toBe(erRegionLocator);
    expect(erLayout.reachControls).toBe(true);
    // Plan 023, unit EC9 (section 6.3, edit 3; was `["camera", "highlight", "predicates", "engine", "facts", "curriculum",
    // "runRecord"]` here and `["runCapture", "graphControl", "scripts", "starterVocabulary", "marks"]` below): facts,
    // curriculum, scripts and starterVocabulary are present since EC9 (curriculum-members.ts), asserted here.
    for (const name of ["facts", "curriculum", "scripts", "starterVocabulary"] as const) expect(erAdapter[name], name).toBeDefined();
    // Plan 025, unit RP6 (was: `["camera", "highlight", "predicates", "engine", "runRecord"]` here and
    // `["runCapture", "graphControl", "marks"]` below): runCapture and runRecord are present since RP6
    // (sim-host's erRunHook, ./run-record.ts erRunRecord), asserted here.
    expect(erAdapter.runCapture).toBe(erRunHook);
    expect(erAdapter.runRecord).toBe(erRunRecord);
    const absent = ["camera", "highlight", "predicates", "engine"] as const;
    for (const name of absent) {
      expect(name in erAdapter, name).toBe(false);
      expect(erAdapter[name], name).toBeUndefined();
    }
    // Also absent at ER2: the members ER3 and ER4 add, and those plan 022 never builds.
    // Plan 028, unit GR (the owner's D-graph = yes; was `["graphControl", "marks"]` here): graphControl is present
    // since GR (./graph-control.ts, erGraphControlMember), asserted here and in graph-control.test.ts.
    expect(erAdapter.graphControl).toBe(erGraphControlMember);
    for (const name of ["marks"] as const) {
      expect(name in erAdapter, name).toBe(false);
    }
  });

  it("its vocabulary is the contracts tables", () => {
    expect(erAdapter.vocabulary).toEqual({ anchors: ER_ANCHORS, regions: ER_REGION_NAMES, graphSeries: ER_GRAPH_SERIES });
    for (const [id, locator] of Object.entries(ER_ANCHORS)) expect(locator, id).toEqual({ by: "testId", testId: id });
    for (const name of ER_STUDENT_ACTS) expect(ER_EVENTS as readonly string[]).toContain(name);
    expect(surfaceTables(erAdapter).ok).toBe(true);
  });

  it("every anchor in the layout is in ER_ANCHORS", () => {
    expect(Object.keys(ER_ANCHORS_BY_MODEL)).toEqual([...ER_INCARNATION_IDS]);
    expect(erLayout.barControls).toEqual([]);
    expect(erLayout.panel).toBeNull();
    for (const [model, ids] of Object.entries(erLayout.anchorsByModel)) {
      for (const id of ids) expect(Object.keys(ER_ANCHORS), `${id} on ${model}`).toContain(id);
      expect(new Set(ids).size, model).toBe(ids.length);
    }
    // And every anchor is listed on at least one incarnation.
    const listed = new Set(Object.values(erLayout.anchorsByModel).flat());
    expect([...listed].sort()).toEqual(Object.keys(ER_ANCHORS).sort());
  });

  // Plan 022, unit ER4 (named in ER4's brief: "extend that test"; was: `toEqual(["play", "pause", "reset", ...written])`
  // on the whole list): the list is play, pause, reset, then the toolbar's other buttons (layout's ER_TOOLBAR_BY_MODEL),
  // then exactly the data-testids the markup writes. The toolbar part is checked against markup.js's own
  // `ErMarkup.toolbar(id)` in the next test, which is skipped until unit ER5's markup.js (which defines it) is merged.
  it("each incarnation's anchors are play, pause, reset, its toolbar's other buttons, and exactly the data-testids its markup writes, in order", () => {
    const pages = markup().PAGES;
    expect(pages.map((p) => p.id)).toEqual([...ER_INCARNATION_IDS]);
    for (const p of pages) {
      const id = p.id as (typeof ER_INCARNATION_IDS)[number];
      const written = [...p.body.matchAll(/data-testid="([^"]+)"/g)].map((m) => m[1]);
      expect(ER_ANCHORS_BY_MODEL[id], p.id).toEqual(["play", "pause", "reset", ...ER_TOOLBAR_BY_MODEL[id], ...written]);
    }
  });

  const hasToolbar = typeof markup().toolbar === "function";
  it.skipIf(!hasToolbar)(
    hasToolbar
      ? "each incarnation's toolbar anchors are exactly ErMarkup.toolbar(id)'s testids beyond play, pause and reset, in its order"
      : "SKIPPED until unit ER5 is merged: markup.js has no ErMarkup.toolbar(id) to check the toolbar anchors against",
    () => {
      const m = markup();
      for (const id of ER_INCARNATION_IDS) {
        const own = m.toolbar!(id).map((b) => b.testid);
        expect(own.slice(0, 2), id).toEqual(["play", "pause"]);
        expect(own.at(-1), id).toBe("reset");
        expect(own.filter((t) => !["play", "pause", "reset"].includes(t)), id).toEqual([...ER_TOOLBAR_BY_MODEL[id]]);
      }
    },
  );
});

describe("the three captured log streams (fixtures/evolution-readiness/log-stream-<page>.jsonl)", () => {
  for (const page of FIXTURES) {
    it(`${page}: parses, every event name is in ER_EVENTS, it opens with ModelLoaded for that model`, () => {
      const events = fixture(page);
      expect(events.length).toBeGreaterThan(0);
      for (const e of events) {
        expect(ER_EVENTS as readonly string[], `${page}: ${e.name}`).toContain(e.name);
        expect(typeof e.at).toBe("number");
        expect(typeof e.data).toBe("object");
      }
      expect(events[0]).toMatchObject({ name: "ModelLoaded", data: { model: page } });
    });
  }
});
