// @vitest-environment jsdom
// Plan 028, unit DB (the owner's D-dashboard = "first: a first version now", docs/completion/028-OWNER-ANSWERS-2026-12-10.md;
// docs/completion/028-DB.md): the dashboard for Evolution Readiness, first version, on a SYNTHETIC record only.
//
// The record is fixtures/evolution-readiness/evidence-dashboard.jsonl, written here by the app's own evidence record
// (evidence/record.ts, with plan 022's lifecycle) from three of the curriculum's synthetic streams
// (curricula/evolution-readiness/streams/): a7p3-most-and-least-rain and a1p4-graph-after-run (plan 028 INT2: the stream of provisional a1p2, three-seed-packs, was first;
// its page has no real page and was removed by the rename),
// in that order, one page each; then on a7p3 the page's first PROPOSED statement posed, an "agree" citing a7p3's last
// completed run, a "Why?" reply to it, and a claim in the notebook. The clock is fixed: each entry 1 s after the last.
//
// Regenerate: cd apps/activity && HAZBOT_WRITE_FIXTURES=1 npx vitest run src/reporting/dashboard/evo.test.ts
// Without the variable the test checks the file on disk equals what this builder writes, byte for byte.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { EVO_PROPOSED_STATEMENTS, type EvidenceEntry, type StreamEvent } from "@hazbot/contracts";
import { readCtRuleSet } from "@hazbot/reporting";
import { createRecord } from "../../evidence/record";
import { createMemoryStore } from "../../evidence/store";
import { exportJsonl, parseJsonl } from "../../evidence/export";
import { planNewClaim } from "../../evidence/claims";
import { deriveRunCores } from "../../evidence/runs";
import { streamEvents } from "../../curricula/evolution-readiness/streams.testkit";
import { erRunLifecycle } from "../../sims/evolution-readiness/run-lifecycle";
import { ER_SIM } from "../../sims/evolution-readiness/reporting/extractor";
import { buildDashboard, EVO_DRAFT_NOTE, EVO_MOVES_NOTE, EVO_NOT_MEASURED } from "./model";
import { DASHBOARD_SIMS, ER_NOT_WEIGHED, isDashboardSim, offerFor, runLive } from "./pipeline";
import { renderChooser, renderDashboard, SIM_LABEL } from "./view";

// jsdom's import.meta.url is not a file URL here, so paths are resolved from the file's own path (as draft-view.test.ts).
const here = (p: string): string => resolve(dirname(fileURLToPath(import.meta.url)), p);
const RULES = readCtRuleSet(JSON.parse(readFileSync(here("../../../../../packages/reporting/rules/ct-rules-3.json"), "utf8")));
const NOW = 1796990000000;
const FILE = here("../../../../../fixtures/evolution-readiness/evidence-dashboard.jsonl");
const STREAMS = here("../../curricula/evolution-readiness/streams/");
const WRITE = process.env.HAZBOT_WRITE_FIXTURES === "1";
// Plan 028 INT2 (the rename, scripts/er-028-rename-pages.mjs): the first page was provisional a1p2 with its stream
// "three-seed-packs"; provisional a1p2 has no real page and the rename removed the page and its stream, so its entry is
// removed here as well (the pins below were re-measured on the rebuilt fixture).
const PAGES = [
  ["a7p3", "a7p3-most-and-least-rain.jsonl"],
  ["a1p4", "a1p4-graph-after-run.jsonl"],
] as const;
const STATEMENT_PAGE = "a7p3";

function buildEvoDashboardRecord(): readonly EvidenceEntry[] {
  let t = 1796980000000;
  const r = createRecord({ store: createMemoryStore([], ER_SIM), now: () => (t += 1000), sessionId: "synthetic-028-db", runLifecycle: erRunLifecycle });
  for (const [page, file] of PAGES) {
    r.setRung(page);
    for (const e of streamEvents(readFileSync(resolve(STREAMS, file), "utf8"))) r.appendStreamEvent({ ...e, at: 0 } as StreamEvent);
    if (page !== STATEMENT_PAGE) continue;
    const row = EVO_PROPOSED_STATEMENTS.find((s) => (s.pages as readonly string[]).includes(page))!;
    const run = deriveRunCores(r.entries(), erRunLifecycle).filter((c) => c.core.rung === page).at(-1)!.core.run;
    const posed = r.append({ kind: "statement", statementId: row.id, presenter: "activity", words: row.words, response: null, supportSeq: null } as never);
    const stance = r.append({
      kind: "statement",
      statementId: row.id,
      posedSeq: posed.seq,
      response: "agree",
      evidence: [{ kind: "run", run }],
      prediction: null,
      assistance: "prompted-content",
      supportSeq: null,
    } as never);
    r.append({ kind: "rationale", stanceSeq: stance.seq, question: "Why?", text: "The plants with more rain grew more.", version: 1, previousSeq: null, assistance: "prompted-neutral", supportSeq: null } as never);
    r.append(planNewClaim(r.entries(), { text: "Plants need rain to grow.", evidence: [{ kind: "run", run }] } as never)!);
  }
  return r.entries();
}

const entries = (): EvidenceEntry[] => [...parseJsonl(readFileSync(FILE, "utf8"))] as EvidenceEntry[];

describe("fixtures/evolution-readiness/evidence-dashboard.jsonl (plan 028, DB)", () => {
  it("the file on disk is exactly what the builder writes", () => {
    const built = exportJsonl(buildEvoDashboardRecord());
    if (WRITE) writeFileSync(FILE, built);
    expect(readFileSync(FILE, "utf8")).toBe(built);
  });
});

describe("Evolution Readiness on the dashboard, first version (plan 028, DB)", () => {
  it("is a dashboard simulation with its own label", () => {
    expect(DASHBOARD_SIMS).toEqual(["wildfire-model", "flooding-model", "evolution-readiness"]);
    expect(isDashboardSim("evolution-readiness")).toBe(true);
    expect(SIM_LABEL["evolution-readiness"]).toBe("Evolution Readiness");
  });

  it("gives no offer, so no page is rated and `rate` is never called", () => {
    expect(() => offerFor("evolution-readiness", "a7p3", [])).toThrow(ER_NOT_WEIGHED);
    const live = runLive(entries(), "evolution-readiness", RULES);
    expect(live.problem).toBeNull();
    expect(live.pages.map((p) => p.page)).toEqual(["a7p3", "a1p4"]); // plan 028 INT2: was provisional a1p2, provisional a7p1, provisional a1p3
    for (const p of live.pages) {
      expect(p.offer).toBeNull();
      expect(p.offerProblem).toBe(ER_NOT_WEIGHED);
      expect(p.extractProblem).toBeNull();
    }
    expect(live.ratings).toEqual([]);
    expect(live.profile).toEqual([]);
  });

  it("shows exactly the extractor's items, page by page", () => {
    const es = entries();
    const live = runLive(es, "evolution-readiness", RULES);
    const v = buildDashboard(es, "evolution-readiness", RULES, NOW);
    expect(v.problems).toEqual([]);
    const direct = live.pages.flatMap((p) => p.items.map((i) => i.id));
    expect(direct.length).toBeGreaterThan(0);
    expect(new Set([...v.frameworks.flatMap((f) => f.indicators.flatMap((i) => i.items.map((x) => x.id))), ...v.recorded.map((i) => i.id), ...v.draft.map((d) => d.item.id)])).toEqual(new Set(direct));
    expect(v.pages.map((p) => [p.page, p.offered, p.items])).toEqual(live.pages.map((p) => [p.page, false, p.items.length]));
  });

  it("gives no level and no chance: every indicator is unrated and the view says why", () => {
    const v = buildDashboard(entries(), "evolution-readiness", RULES, NOW);
    for (const f of v.frameworks)
      for (const i of f.indicators) {
        expect(i.level, i.key).toBeNull();
        expect(i.ratingState, i.key).toBeNull();
        expect(i.pages.every((p) => p.state === "no-offer" && p.level === null), i.key).toBe(true);
      }
    expect(v.evo).not.toBeNull();
    expect(v.evo!.note).toBe(EVO_DRAFT_NOTE);
    expect(v.evo!.notMeasured).toBe(EVO_NOT_MEASURED);
    expect(v.evo!.notMeasured.map((n) => n.section)).toEqual(["rules", "levels", "systems", "needs-model", "claims", "linked"]);
    expect(v.claims).toBeNull();
    expect(v.policy).toBeNull();
    expect(v.movesNote).toBe(EVO_MOVES_NOTE);
  });

  // Measured on the fixture (2026-12-10) and pinned: what the extractor makes of it, as the dashboard shows it.
  // Plan 028 INT2 (re-measured after the rename removed the entry of provisional a1p2; was 46 entries, three pages, 2
  // completed runs, 44 open, 2 cut short, items 3/6/2, eleven descriptors, indicators 1.2:3 1.3:1 3.2:2 S1:1 S4:6, five
  // run-input rows of which the first two were the dropped page's).
  it("pins what the dashboard shows for the fixture", () => {
    const es = entries();
    const v = buildDashboard(es, "evolution-readiness", RULES, NOW);
    expect(es).toHaveLength(30);
    expect([v.header.pages, v.header.completedRuns, v.header.runOpen, v.header.runsCutShort]).toEqual([["a7p3", "a1p4"], 1, 28, 1]);
    expect(v.pages.map((p) => [p.page, p.items])).toEqual([["a7p3", 6], ["a1p4", 2]]);
    expect(runLive(es, "evolution-readiness", RULES).items.map((i) => i.descriptor)).toEqual([
      "paused-a-run-midway",
      "ran-a-set-up",
      "paused-a-run-midway",
      "cited-runs-for-a-statement",
      "gave-a-reason-for-a-stance",
      "cited-a-run-in-the-thinking-box",
      "paused-a-run-midway",
      "opened-the-graph",
    ]);
    expect(v.evo!.indicators.filter((i) => i.items > 0).map((i) => `${i.id}:${i.items}`)).toEqual(["1.2:2", "1.3:1", "3.2:2", "S1:1", "S4:4"]);
    expect(v.evo!.runInputs.map((r) => [r.page, r.run, r.interventions])).toEqual([["a7p3", 1, 3], ["a7p3", 2, 3], ["a1p4", 1, 7]]);
    expect([v.recorded.length, v.draft.length, v.moves.length, v.inquiry.any]).toEqual([0, 0, 0, true]);
  });
});

describe("Evolution Readiness's page, rendered", () => {
  function render(es: readonly EvidenceEntry[]): HTMLElement {
    const root = document.createElement("main");
    document.body.replaceChildren(root);
    renderDashboard(root, buildDashboard(es, "evolution-readiness", RULES, NOW), { updatedAt: NOW, why: "test" });
    return root;
  }

  it("never shows a level, a ladder or a chance; every unmeasured section says so with its reason", () => {
    const root = render(entries());
    expect(root.querySelector("h1")!.textContent).toBe("Researcher dashboard: Evolution Readiness (evolution-readiness)");
    expect(root.querySelector('[data-testid="dash-evo-note"]')!.textContent).toBe(EVO_DRAFT_NOTE);
    expect(root.querySelector(".ladder")).toBeNull();
    expect(root.querySelector('[data-testid="dash-glance"]')).toBeNull();
    expect(root.querySelector('[data-testid="dash-systems"]')).toBeNull();
    expect(root.querySelector('[data-testid="dash-level"]')).toBeNull();
    expect(root.querySelector('[data-testid="dash-indicator"]')).toBeNull();
    const nm = [...root.querySelectorAll('[data-testid="dash-not-measured"]')];
    expect(nm.map((n) => n.getAttribute("data-section"))).toEqual(["levels", "systems", "needs-model", "claims", "linked"]);
    for (const n of nm) expect(n.textContent).toMatch(/^.*Not measured for Evolution Readiness yet/);
    expect(root.querySelector('[data-testid="dash-rules"]')!.textContent).toBe(`Not applied. ${ER_NOT_WEIGHED}.`);
    const rows = [...root.querySelectorAll('[data-testid="dash-evo-indicator"]')];
    expect(rows).toHaveLength(15);
    for (const r of rows) expect(r.lastElementChild!.textContent).toBe("not weighed");
    expect([...root.querySelectorAll(".sims a")].map((a) => a.textContent)).toEqual(["Wildfire", "Flood", "Evolution Readiness"]);
    // Plan 028 INT2 (the fixture without the dropped page's entry; was 5 and 11): the run-input rows and the items pinned above.
    expect(root.querySelectorAll('[data-testid="dash-evo-input"]')).toHaveLength(3);
    expect(root.querySelectorAll('[data-testid="dash-evidence-log"] [data-testid="dash-item"]')).toHaveLength(8);
    expect(root.querySelector('[data-testid="dash-inquiry"]')).not.toBeNull();
    expect(root.querySelector('[data-testid="dash-moves-note"]')!.textContent).toBe(EVO_MOVES_NOTE);
  });

  it("an empty record says there is none yet", () => {
    const root = render([]);
    expect(root.querySelector('[data-testid="dash-empty"]')!.textContent).toMatch(/^No record of evolution-readiness in this browser yet/);
  });

  it("the chooser lists Evolution Readiness", () => {
    const root = document.createElement("main");
    renderChooser(root, null);
    expect([...root.querySelectorAll("li a")].map((a) => a.getAttribute("href"))).toEqual(["?sim=wildfire-model", "?sim=flooding-model", "?sim=evolution-readiness"]);
  });

  // Plan 028, unit AP2 (named edit; was "wildfire's and flood's pages keep their two links", ["Wildfire", "Flood"]): the
  // owner's round-2 DB-5 = yes, so their pages link to Evolution Readiness too.
  it("wildfire's and flood's pages link to all three simulations", () => {
    for (const sim of ["wildfire-model", "flooding-model"] as const) {
      const root = document.createElement("main");
      document.body.replaceChildren(root);
      renderDashboard(root, buildDashboard([], sim, RULES, NOW), { updatedAt: NOW, why: "test" });
      expect([...root.querySelectorAll(".sims a")].map((a) => a.textContent)).toEqual(["Wildfire", "Flood", "Evolution Readiness"]);
      expect(buildDashboard([], sim, RULES, NOW).evo).toBeNull();
    }
  });
});
