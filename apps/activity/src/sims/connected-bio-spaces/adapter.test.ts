// @vitest-environment jsdom
// Plan 004, unit S12: the Connected Bio adapter, its 21 curriculum pages, its
// five anchors, and the registry entry. The page table is checked against
// `docs/sims/connected-bio-spaces/CURRICULUM.md` and the saved public sequence
// it cites (`inputs/concord-sequence-573.json`), both read here,
// never copied. jsdom: `features/actions.ts` imports `@hazbot/sim-host`,
// which reads `window` when it is imported.
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { CBIO_ANCHORS, CBIO_KEY, CBIO_PAGE_IDS, WILDFIRE_VOCABULARY, type StreamEvent } from "@hazbot/contracts";
import { simByKey, SIM_KEYS } from "../index";
import { resolveFrame } from "../../sim-frame";
import { capabilityRefusals, surfaceTables } from "../../features/actions";
import { chooseEngine } from "../../features/engine";
import { parseScript } from "../../sources/script/language";
import { createValidator } from "../../actions/validate";
import { createRecord } from "../../evidence/record";
import { createMemoryStore } from "../../evidence/store";
import { deriveRunCores } from "../../evidence/runs";
import { cbioAdapter, cbioQuery } from "./adapter";

// Paths, not URLs: under jsdom `URL` is jsdom's, which node:fs does not accept.
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../../..");
const DOCS = path.join(ROOT, "docs/sims/connected-bio-spaces");
const CURRICULUM = readFileSync(path.join(DOCS, "CURRICULUM.md"), "utf8");
const SEQ573 = JSON.parse(readFileSync(path.join(DOCS, "inputs/concord-sequence-573.json"), "utf8"));
const FIXTURE = path.join(ROOT, "fixtures/connected-bio-spaces/log-stream-breeding.jsonl");

// Section 1: the simulation pages are the rows marked **yes**.
const simPageTitles: Map<string, string> = new Map(
  [...CURRICULUM.matchAll(/^\| (A\d+P\d+) \| (.+?) \| \*\*yes(?: \(2 embeds\))?\*\* \|/gm)].map((m) => [m[1]!.toLowerCase(), m[2]!]),
);

// Section 1b's first table, one row per embed: page, ref, topBar, spaces shown
// (P pop, B breed, O organism, D DNA), opens on, environment, mixed env,
// Change button, hawks, initial light / medium %.
interface Row {
  readonly page: string;
  readonly ref: string;
  readonly topBar: boolean;
  readonly spaces: string;
  readonly opensOn: string;
  readonly environment: string;
  readonly mixed: boolean;
  readonly change: boolean;
  readonly hawks: number;
  readonly initial: [number, number];
}
const rows: Row[] = [
  ...CURRICULUM.matchAll(
    /^\| (A\d+P\d+) \((\d+)\) \| (on|off) \| ([PBOD.]{4}) \| (\w+) \| (\w+) \| (on|off) \| (on|off) \| (\d+) \| ([\d.]+) \/ ([\d.]+) \|$/gm,
  ),
].map((m) => ({
  page: m[1]!.toLowerCase(),
  ref: m[2]!,
  topBar: m[3] === "on",
  spaces: m[4]!,
  opensOn: m[5]!,
  environment: m[6]!,
  mixed: m[7] === "on",
  change: m[8] === "on",
  hawks: Number(m[9]),
  initial: [Number(m[10]), Number(m[11])],
}));

// Every Connected Bio embed URL in sequence 573, by ref id, as a browser holds
// it (surrounding whitespace dropped: A11P2's URL ends in a newline).
const embedUrls: Map<string, string> = new Map();
for (const activity of SEQ573.activities)
  for (const page of activity.pages)
    for (const section of page.sections)
      for (const e of section.embeddables ?? []) {
        const em = e.embeddable ?? e;
        if (typeof em.url === "string" && em.url.includes("connected-bio-spaces")) {
          embedUrls.set(String(em.ref_id).replace(/-MwInteractive$/, ""), new URL(em.url.trim()).href);
        }
      }
// What the simulation reads from a URL (upstream src/utilities/url-params.ts).
const simReads = (href: string): unknown => JSON.parse(decodeURIComponent(new URL(href).search.substring(1)));

describe("the Connected Bio pages", () => {
  const list = cbioAdapter.pages.list;

  it("are the 21 embedding pages of sequence 573, in the curriculum's order", () => {
    expect(simPageTitles.size).toBe(21);
    expect(list.map((p) => p.id)).toEqual([...simPageTitles.keys()]);
    expect(list.map((p) => p.id)).toEqual([...CBIO_PAGE_IDS]);
    for (const p of list) expect(p.title, p.id).toBe(simPageTitles.get(p.id));
    // 22 embeds on 21 pages: A11P1 embeds the simulation twice.
    expect(rows).toHaveLength(22);
    expect(embedUrls.size).toBe(22);
  });

  it("each page id yields the parameter object of its embed (the first, for A11P1)", () => {
    const firstRow = new Map<string, Row>();
    for (const r of rows) if (!firstRow.has(r.page)) firstRow.set(r.page, r);
    for (const p of list) {
      const row = firstRow.get(p.id)!;
      expect(p.embedRef, p.id).toBe(row.ref);
      expect(p.params, p.id).toEqual(simReads(embedUrls.get(row.ref)!));
      // Key order too: the JSON is the curriculum's, not rebuilt.
      expect(JSON.stringify(p.params), p.id).toBe(JSON.stringify(simReads(embedUrls.get(row.ref)!)));
    }
    // A11P1's second embed differs from its first only in the top bar.
    const [first, second] = rows.filter((r) => r.page === "a11p1");
    const a = simReads(embedUrls.get(first!.ref)!) as Record<string, unknown>;
    const b = simReads(embedUrls.get(second!.ref)!) as Record<string, unknown>;
    expect({ ...b, topBar: a.topBar }).toEqual(a);
    expect([a.topBar, b.topBar]).toEqual([false, true]);
  });

  it("A2P1's parameter object is the one CURRICULUM.md §1a prints in full", () => {
    const block = /```json\n(\{.*\})\n```/.exec(CURRICULUM);
    expect(block).not.toBeNull();
    const printed = JSON.parse(block![1]!);
    const a2p1 = list.find((p) => p.id === "a2p1")!;
    expect(a2p1.params).toEqual(printed);
    expect(Object.keys(a2p1.params)).toEqual(Object.keys(printed));
  });

  it("matches CURRICULUM.md §1b's table on what each embed switches on", () => {
    const firstRow = new Map<string, Row>();
    for (const r of rows) if (!firstRow.has(r.page)) firstRow.set(r.page, r);
    for (const p of list) {
      const row = firstRow.get(p.id)!;
      const q = p.params as any;
      const spaces = [q.ui.showPopulationSpace, q.ui.showBreedingSpace, q.ui.showOrganismSpace, q.ui.showDNASpace]
        .map((on: boolean, i: number) => (on ? "PBOD"[i] : "."))
        .join("");
      expect(
        {
          topBar: q.topBar,
          spaces,
          opensOn: q.ui.investigationPanelSpace,
          environment: q.populations.environment,
          mixed: q.populations.includeNeutralEnvironment,
          change: q.populations.showSwitchEnvironmentsButton,
          hawks: q.populations.numHawks,
          initial: [q.populations.initialPopulation.white, q.populations.initialPopulation.tan],
        },
        p.id,
      ).toEqual({
        topBar: row.topBar,
        spaces: row.spaces,
        opensOn: row.opensOn,
        environment: row.environment,
        mixed: row.mixed,
        change: row.change,
        hawks: row.hawks,
        initial: row.initial,
      });
    }
  });

  it("builds a query the simulation reads back to the same object, with no whitespace, ? or #", () => {
    for (const p of list) {
      const q = cbioQuery(p);
      expect(q, p.id).not.toMatch(/[\s?#&]/);
      expect(simReads(`http://localhost/sim/connected-bio-spaces/index.html?${q}`), p.id).toEqual(p.params);
    }
  });
});

describe("the Connected Bio adapter", () => {
  it("is registered under its key, after wildfire and flood", () => {
    expect(CBIO_KEY).toBe("connected-bio-spaces");
    expect(cbioAdapter.key).toBe(CBIO_KEY);
    // Third; plan 016 L0 registered the Lab water model after it.
    expect(SIM_KEYS.indexOf(CBIO_KEY)).toBe(2);
    expect(SIM_KEYS[0]).toBe("wildfire-model");
    expect(simByKey("connected-bio-spaces")).toEqual({ ok: true, key: "connected-bio-spaces", adapter: cbioAdapter });
  });

  it("resolves ?sim=connected-bio-spaces&page=<id> to that page's query, and defaults to the first page", () => {
    const r = resolveFrame("?sim=connected-bio-spaces&page=a11p2", simByKey);
    expect(r.ok && r.page.id).toBe("a11p2");
    expect(r.ok && r.params).toBe(cbioQuery(cbioAdapter.pages.list.find((p) => p.id === "a11p2")!));
    const d = resolveFrame("?sim=connected-bio-spaces", simByKey);
    expect(d.ok && d.page.id).toBe("a2p1");
    const bad = resolveFrame("?sim=connected-bio-spaces&page=a1p1", simByKey);
    expect(bad).toEqual({
      ok: false,
      message: `Unknown page "a1p1" for the simulation "connected-bio-spaces". Known pages: ${CBIO_PAGE_IDS.join(", ")}.`,
    });
  });

  it("supplies none of the optional capabilities but scripts (K7: absent, not stubbed)", () => {
    for (const member of ["runLifecycle", "runData", "graphRead", "graphControl", "regions", "highlight", "camera", "predicates", "engine"] as const) {
      expect(cbioAdapter, member).not.toHaveProperty(member);
    }
    expect(cbioAdapter).toHaveProperty("scripts");
  });
});

describe("Connected Bio's five anchors", () => {
  const ids = Object.keys(CBIO_ANCHORS);

  it("are five data-test hooks, found by CSS, none among CBIO §8's duplicated ids", () => {
    expect(ids).toEqual(["run-button", "reset-button", "breed-button", "explore-options", "backpack-items"]);
    for (const id of ids) {
      expect(CBIO_ANCHORS[id as keyof typeof CBIO_ANCHORS], id).toEqual({ by: "css", selector: `[data-test="${id}"]` });
    }
    for (const duplicated of ["inspect-button", "collect-button", "color", "zoom-in", "zoom-out", "measure", "add-substance", "inspect", "condense", "inspect-dna"]) {
      expect(ids).not.toContain(duplicated);
    }
    expect(cbioAdapter.vocabulary.anchors).toBe(CBIO_ANCHORS);
    expect(cbioAdapter.vocabulary.regions).toEqual([]);
    expect(cbioAdapter.vocabulary.graphSeries).toEqual([]);
    expect(cbioAdapter.vocabulary).not.toHaveProperty("gateAnchors");
    expect(cbioAdapter.vocabulary).not.toHaveProperty("predicates");
  });

  it("pass the registration check: every layout id is in the vocabulary (K3), and every anchor is a control", () => {
    const checked = surfaceTables(cbioAdapter);
    expect(checked.ok).toBe(true);
    expect(checked.ok && checked.tables.controls).toEqual(ids);
    expect(checked.ok && checked.tables.panel).toBeNull();
  });

  it("are accepted by Connected Bio's validator and refused by wildfire's", () => {
    const cbio = createValidator(cbioAdapter.vocabulary);
    const wildfire = createValidator(WILDFIRE_VOCABULARY);
    for (const id of ids) {
      expect(Object.keys(WILDFIRE_VOCABULARY.anchors), id).not.toContain(id);
      const pulse = { type: "pulse", anchor: id };
      const point = { type: "pointAt", target: { kind: "anchor", id } };
      expect(cbio.validateAction(pulse).ok, id).toBe(true);
      expect(cbio.validateAction(point).ok, id).toBe(true);
      expect(wildfire.validateAction(pulse).ok, id).toBe(false);
    }
    // Wildfire's anchors are not Connected Bio's.
    expect(cbio.validateAction({ type: "pulse", anchor: "start-button" }).ok).toBe(false);
  });
});

describe("what Connected Bio refuses", () => {
  it("every graph, highlight, view and hold action, naming the capability it lacks", () => {
    const refusals = capabilityRefusals(cbioAdapter);
    expect(Object.keys(refusals).sort()).toEqual(
      ["clearGraphHighlight", "clearHighlight", "closeGraph", "highlight", "highlightGraph", "hold", "openGraph", "restoreView", "setGraphRange", "view"].sort(),
    );
    const reason = (type: keyof typeof refusals): string => {
      const r = (refusals[type] as unknown as () => { ok: boolean; reason: string })();
      expect(r.ok).toBe(false);
      return r.reason;
    };
    expect(reason("openGraph")).toBe('openGraph is refused: the simulation "connected-bio-spaces" has no graphControl capability');
    expect(reason("highlight")).toBe('highlight is refused: the simulation "connected-bio-spaces" has no regions and no highlight capability');
    expect(reason("view")).toBe('view is refused: the simulation "connected-bio-spaces" has no camera and no regions capability');
    expect(reason("hold")).toBe('hold is refused: the simulation "connected-bio-spaces" has no predicates capability');
  });

  it("engine=causal, with a stated reason", () => {
    expect(chooseEngine("?sim=connected-bio-spaces&engine=causal", cbioAdapter)).toEqual({
      kind: "refused",
      asked: "causal",
      reason: 'engine=causal is refused: the simulation "connected-bio-spaces" has no engine',
    });
    expect(chooseEngine("?sim=connected-bio-spaces", cbioAdapter)).toEqual({ kind: "off" });
  });
});

describe("Connected Bio's scripts", () => {
  it("parse against Connected Bio's vocabulary, wait on no predicate, and press nothing", () => {
    const scripts = cbioAdapter.scripts!;
    expect(Object.keys(scripts)).toEqual(["population-tour"]);
    for (const [name, text] of Object.entries(scripts)) {
      const parsed = parseScript(text, cbioAdapter.vocabulary);
      expect(parsed.ok, name).toBe(true);
      if (!parsed.ok) continue;
      for (const step of parsed.script.steps) {
        expect(step.kind, name).not.toBe("waitFor");
        expect(step.kind, name).not.toBe("on");
        if (step.kind === "action") expect(["operate", "hold", "cover", "uncover"], name).not.toContain(step.action.type);
      }
    }
  });
});

describe("fixtures/connected-bio-spaces/log-stream-breeding.jsonl", () => {
  const readEvents = () =>
    readFileSync(FIXTURE, "utf8")
      .split("\n")
      .filter((l) => l.trim() !== "")
      .map((l) => JSON.parse(l) as StreamEvent & { data: { path: string; args: unknown[] } });

  it("is a stream of {name, data, at} events named <store>.<action>, with a nest pair opened and then a litter bred", () => {
    const events = readEvents();
    for (const e of events) {
      expect(Object.keys(e).sort()).toEqual(["at", "data", "name"]);
      expect(typeof e.at).toBe("number");
      expect(e.name).toMatch(/^(ui|backpack|populations|organisms|breeding)\.[A-Za-z]+$/);
      expect(Object.keys(e.data).sort()).toEqual(["args", "path"]);
    }
    const names = events.map((e) => e.name);
    const opened = names.indexOf("breeding.setNestPairCurrentBreeding");
    const bred = names.indexOf("breeding.breedLitter");
    expect(opened).toBeGreaterThanOrEqual(0);
    expect(bred).toBeGreaterThan(opened);
    expect(events[bred]!.data).toEqual({ path: "", args: [] });
    // No noise the allow-list drops (CBIO §4, "Noise a tap must drop").
    for (const noise of ["addDataPoint", "setViewHeight", "setHoveredOrganelle", "setHoveredZoomTarget", "setPaused", "deselectMouse"]) {
      expect(names.filter((n) => n.endsWith(`.${noise}`)), noise).toEqual([]);
    }
  });

  it("replays into the record as student events, with zero runs and no abandoned entry (no run lifecycle)", () => {
    const events = readEvents();
    let t = 0;
    const record = createRecord({
      store: createMemoryStore(),
      now: () => ++t,
      sessionId: "s12-test",
      runLifecycle: cbioAdapter.runLifecycle ?? null,
    });
    record.setRung("a11p2");
    for (const e of events) record.appendStreamEvent(e);
    const studentEvents = record.entries().filter((e) => e.kind === "student-event");
    expect(studentEvents).toHaveLength(events.length);
    for (const e of studentEvents) expect(e).toMatchObject({ actor: "student", causeSeq: null, rung: "a11p2" });
    expect(record.entries().filter((e) => e.kind === "abandoned")).toEqual([]);
    expect(deriveRunCores(record.entries(), cbioAdapter.runLifecycle ?? null)).toEqual([]);
  });
});
