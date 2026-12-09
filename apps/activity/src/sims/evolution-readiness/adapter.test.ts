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
import { erLayout, ER_ANCHORS_BY_MODEL } from "./layout";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "../../../../..");

interface Incarnation {
  readonly id: string;
  readonly label: string;
}
const MANIFEST: readonly Incarnation[] = JSON.parse(readFileSync(path.join(HERE, "incarnations.json"), "utf8")).incarnations;

// shell/markup.js is a classic browser script that sets window.ErMarkup; run it against a bare object.
const markup = (): { PAGES: readonly { id: string; body: string }[] } => {
  const win: { ErMarkup?: { PAGES: readonly { id: string; body: string }[] } } = {};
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
    expect(ER_PAGES.map((p) => p.id)).toEqual([...ER_INCARNATION_IDS]);
    for (const [i, p] of ER_PAGES.entries()) {
      expect(p, p.id).toEqual({ id: MANIFEST[i]!.id, title: MANIFEST[i]!.label, params: { model: MANIFEST[i]!.id } });
    }
  });

  it("pages.query gives model=<id> for every page, and the frame loads /sim/evolution-readiness/index.html?model=<id>", () => {
    for (const p of ER_PAGES) {
      expect(erAdapter.pages.query(p)).toBe(`model=${p.id}`);
      expect(erQuery(p)).toBe(`model=${p.id}`);
      const r = resolveFrame(`?sim=evolution-readiness&page=${p.id}`, simByKey);
      expect(r.ok && r.params, p.id).toBe(`model=${p.id}`);
      expect(simUrl(`model=${p.id}`, ER_KEY)).toBe(`/sim/evolution-readiness/index.html?model=${p.id}`);
    }
    const none = resolveFrame("?sim=evolution-readiness", simByKey);
    expect(none.ok && none.page.id).toBe("five-sunlight-one-plant");
  });

  it("has none of the capabilities later units or the parallel session build (absent, not stubbed)", () => {
    // Plan 022, unit ER3 (the members ER3 adds move with the unit; was: ["runLifecycle", "runData", "graphRead", ...]
    // here and ["runPhase", "runCapture", "studentActs", ...] below): runLifecycle, runData, runPhase and studentActs
    // are present since ER3 and asserted present here.
    for (const name of ["runLifecycle", "runData", "runPhase", "studentActs"] as const) expect(erAdapter[name], name).toBeDefined();
    expect(erAdapter.studentActs).toBe(ER_STUDENT_ACTS);
    const absent = ["graphRead", "regions", "camera", "highlight", "predicates", "engine", "facts", "curriculum", "runRecord"] as const;
    for (const name of absent) {
      expect(name in erAdapter, name).toBe(false);
      expect(erAdapter[name], name).toBeUndefined();
    }
    // Also absent at ER2: the members ER3 and ER4 add, and those plan 022 never builds.
    for (const name of ["runCapture", "graphControl", "scripts", "starterVocabulary", "marks"] as const) {
      expect(name in erAdapter, name).toBe(false);
    }
    expect("reachControls" in erLayout).toBe(false);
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

  it("each incarnation's anchors are play, pause, reset and exactly the data-testids its markup writes, in order", () => {
    const pages = markup().PAGES;
    expect(pages.map((p) => p.id)).toEqual([...ER_INCARNATION_IDS]);
    for (const p of pages) {
      const written = [...p.body.matchAll(/data-testid="([^"]+)"/g)].map((m) => m[1]);
      expect(ER_ANCHORS_BY_MODEL[p.id as (typeof ER_INCARNATION_IDS)[number]], p.id).toEqual(["play", "pause", "reset", ...written]);
    }
  });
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
