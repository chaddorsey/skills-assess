// Plan 019, unit F8: the inspector reads the members. The Ideas tab files answers under the statement table of the
// simulation's curriculum (`curriculum.statements.table`), not under wildfire's table: on flood it lists flood
// statements (OD15, proceeding on the best guess "yes"); on wildfire it reads the same table as before
// (WILDFIRE_STATEMENTS); where no curriculum with approved statements reaches the simulation's pages the tab stays
// absent, as before: Connected Bio (no statements member). The Lab model: F8 was built when its face's statements were
// PROPOSED (`drafts`), and gave it no tab. Orchestrator, merge of f8 after l5m (2026-12-07): L5m entered the owner's
// approval, so `statements` left `labFace.drafts` and the Lab gets the Ideas tab with its face's table, by F8's own rule.
//
// The flood fixture is the committed synthetic flood record fixtures/claims-map/claims-flood-synthetic.jsonl
// (claims/fixtures.testkit.ts `floodSynthetic`): ST-F-014 posed on a3p4 and answered "wonder", ST-F-027 posed on a5p4
// and answered "agree" citing run 1.
import { readFileSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";
import { describe, expect, it } from "vitest";
import { FLOOD_STATEMENTS, WILDFIRE_STATEMENTS, type EvidenceEntry } from "@hazbot/contracts";
import { parseJsonl } from "../../evidence/export";
import { floodAdapter } from "../../sims/flooding-model/adapter";
import { wildfireAdapter } from "../../sims/wildfire-model/adapter";
import { labAdapter } from "../../sims/lab/adapter";
import { cbioAdapter } from "../../sims/connected-bio-spaces/adapter";
import { ideasTable, ideasView, IDEAS_NO_TABLE, tabAvailable } from "./model";

const floodFile: EvidenceEntry[] = parseJsonl(readFileSync(new URL("../../../../../fixtures/claims-map/claims-flood-synthetic.jsonl", import.meta.url), "utf8"));

describe("plan 019 F8: the Ideas tab reads the curriculum's statements member", () => {
  it("reads each simulation's table from its curriculum: wildfire's is WILDFIRE_STATEMENTS, flood's FLOOD_STATEMENTS; Lab's is its face's (approved by L5m); Connected Bio has none", () => {
    expect(labAdapter.curriculum?.statements).toBeDefined();
    // Was: toContain("statements"); and ideasTable(labAdapter) toBeNull() (F8 at 36961d5, before L5m).
    expect(labAdapter.curriculum?.drafts ?? []).not.toContain("statements");
    expect(ideasTable(wildfireAdapter)).toBe(WILDFIRE_STATEMENTS);
    expect(ideasTable(floodAdapter)).toBe(FLOOD_STATEMENTS);
    expect(ideasTable(labAdapter)).toBe(labAdapter.curriculum!.statements!.table);
    expect(ideasTable(cbioAdapter)).toBeNull();
    expect(ideasTable(null)).toBeNull();
    // Given only a key, the registry's adapter of that key.
    expect(ideasTable({ key: "flooding-model" } as Parameters<typeof ideasTable>[0])).toBe(FLOOD_STATEMENTS);
  });

  it("offers the Ideas tab on flood, live and loaded, with or without an engine switch; on the Lab (after L5m); not on Connected Bio", () => {
    for (const live of [true, false]) {
      for (const liveEngine of [true, false]) {
        expect(tabAvailable("ideas", floodAdapter, live, liveEngine), `flood ${live} ${liveEngine}`).toBe(true);
        expect(tabAvailable("ideas", labAdapter, live, liveEngine), `lab ${live} ${liveEngine}`).toBe(true); // was false before L5m
        expect(tabAvailable("ideas", cbioAdapter, live, liveEngine), `cbio ${live} ${liveEngine}`).toBe(false);
        expect(tabAvailable("ideas", null, live, liveEngine)).toBe(false);
        for (const t of ["learner", "policy", "ladder"] as const) expect(tabAvailable(t, floodAdapter, live, liveEngine)).toBe(false);
      }
    }
  });

  it("keeps wildfire's rule for the Ideas tab: live only with engine=causal, always for a loaded file", () => {
    expect(tabAvailable("ideas", wildfireAdapter, true, true)).toBe(true);
    expect(tabAvailable("ideas", wildfireAdapter, true, false)).toBe(false);
    expect(tabAvailable("ideas", wildfireAdapter, false, false)).toBe(true);
    expect(tabAvailable("ideas", wildfireAdapter, false, true)).toBe(true);
  });

  it("on the flood fixture, lists the flood statements posed and answered, and files the answers under the flood nodes", () => {
    const v = ideasView(floodFile, ideasTable(floodAdapter)!, { shownBy: false });
    expect(v.posings).toStrictEqual([
      { seq: 13, statementId: "ST-F-014", presenter: "activity", words: "w", supportSeq: null, answers: [{ seq: 14, response: "wonder", runs: [], predicted: true, assistance: "prompted-content" }] },
      { seq: 28, statementId: "ST-F-027", presenter: "activity", words: "w", supportSeq: null, answers: [{ seq: 29, response: "agree", runs: [1], predicted: false, assistance: "unaided" }] },
    ]);
    expect(v.nodesNote).toBeNull();
    // Every node of the flood table, in the table's order, once.
    expect(v.nodes.map((n) => n.nodeId)).toStrictEqual([...new Set(FLOOD_STATEMENTS.map((r) => r.nodeId))]);
    const observed = v.nodes.filter((n) => n.items.length > 0);
    expect(observed).toStrictEqual([
      { nodeId: "K-LP-F-C7", nodeKind: "knowledge", items: [{ seq: 14, page: "a3p4", kind: "response", polarity: "prediction", statementId: "ST-F-014", assistance: "prompted-content" }] },
      { nodeId: "K-LP-F-R4", nodeKind: "knowledge", items: [{ seq: 29, page: "a5p4", kind: "response", polarity: "supports", statementId: "ST-F-027", assistance: "unaided" }] },
    ]);
    // No wildfire node, and no shown-by item (no engine facts realise one on flood).
    expect(v.nodes.some((n) => /-W-/.test(n.nodeId))).toBe(false);
    expect(v.nodes.flatMap((n) => n.items).some((i) => i.kind === "shown-by")).toBe(false);
  });

  it("with wildfire's table, as before F8, the flood statements are unknown (what F8 changes)", () => {
    const before = ideasView(floodFile, WILDFIRE_STATEMENTS);
    expect(before.nodesNote).toContain("ST-F-014, ST-F-027");
  });

  it("a declared table whose rows carry no node gives no nodes and the no-table line; the posings stay", () => {
    const bare = { ...floodAdapter, curriculum: { ...floodAdapter.curriculum!, statements: { ...floodAdapter.curriculum!.statements!, table: FLOOD_STATEMENTS.map(({ id, words, pages }) => ({ id, words, pages })) } } };
    expect(ideasTable(bare)).toStrictEqual([]);
    const v = ideasView(floodFile, ideasTable(bare)!, { shownBy: false });
    expect(v).toStrictEqual({ nodes: [], nodesNote: IDEAS_NO_TABLE, posings: ideasView(floodFile, FLOOD_STATEMENTS, { shownBy: false }).posings });
  });

  it("no inspector file names a simulation's key or wildfire's statement table", () => {
    const dir = new URL("./", import.meta.url);
    const files = readdirSync(dir).filter((f) => f.endsWith(".ts") && !/\.(test|testkit)\.ts$/.test(f));
    expect(files).toEqual(expect.arrayContaining(["model.ts", "mount.ts", "views.ts"]));
    const hits = files.flatMap((f) => ['"wildfire-model"', '"flooding-model"', "WILDFIRE_STATEMENTS"].filter((k) => readFileSync(new URL(f, dir), "utf8").includes(k)).map((k) => `${f}: ${k}`));
    expect(hits).toEqual([]);
  });
});

// The mounted inspector on flood: the Ideas tab is offered and lists the flood statements of a loaded record.
describe("plan 019 F8: the mounted inspector on flood", () => {
  it("offers Record, Runs and Ideas (no engine tab), and the Ideas panel lists the posed flood statements", async () => {
    // jsdom ships no types; only its window is used here.
    const { JSDOM } = createRequire(import.meta.url)("jsdom") as {
      JSDOM: new (html: string, options: { url: string }) => { window: Window & typeof globalThis };
    };
    const { window } = new JSDOM("<!doctype html><head></head><body></body>", { url: "http://localhost/?sim=flooding-model&inspect=1" });
    const g = globalThis as Record<string, unknown>;
    const names = ["window", "document", "sessionStorage", "localStorage", "Event", "HTMLElement", "Node"] as const;
    const before = names.map((n) => [n, g[n]] as const);
    for (const n of names) g[n] = (window as unknown as Record<string, unknown>)[n];
    try {
      const { mountInspector } = await import("./mount");
      const inspector = mountInspector({
        record: { entries: () => floodFile, subscribe: () => () => {}, sessionId: "test-session" },
        engine: null,
        sim: "flooding-model",
      });
      try {
        const q = (sel: string) => window.document.querySelector<HTMLElement>(sel);
        const tab = (id: string) => q(`[data-testid='inspector-tab-${id}']`);
        for (const id of ["record", "runs", "ideas"]) expect(tab(id)?.hidden, id).toBe(false);
        for (const id of ["learner", "policy", "ladder"]) expect(tab(id)?.hidden, id).toBe(true);
        tab("ideas")!.click();
        const posings = [...window.document.querySelectorAll<HTMLElement>("[data-testid='inspector-ideas-posing']")].map((e) => e.dataset.statement);
        expect(posings).toEqual(["ST-F-014", "ST-F-027"]);
        expect(q("[data-testid='inspector-ideas-note']")).toBeNull();
        const observed = [...window.document.querySelectorAll<HTMLElement>("[data-testid='inspector-ideas-node'][data-observed='true']")].map((e) => e.dataset.node);
        expect(observed).toEqual(["K-LP-F-C7", "K-LP-F-R4"]);
      } finally {
        inspector.dispose();
      }
    } finally {
      for (const [n, v] of before) g[n] = v;
    }
  });
});
