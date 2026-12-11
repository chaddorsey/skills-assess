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
import { readCtRuleSet, type EvidenceItem } from "@hazbot/reporting";
import { createRecord } from "../../evidence/record";
import { createMemoryStore } from "../../evidence/store";
import { exportJsonl, parseJsonl } from "../../evidence/export";
import { planNewClaim } from "../../evidence/claims";
import { deriveRunCores } from "../../evidence/runs";
import { streamEvents } from "../../curricula/evolution-readiness/streams.testkit";
import { erRunLifecycle } from "../../sims/evolution-readiness/run-lifecycle";
import { ER_SIM } from "../../sims/evolution-readiness/reporting/extractor";
import { buildDashboard, EVO_MOVES_NOTE, EVO_NOT_MEASURED, EVO_WEIGHED_NOTE } from "./model";
import { DASHBOARD_SIMS, erWeighable, isDashboardSim, isWeighed, offerFor, plan020Switches, runLive } from "./pipeline";
import { erOffer } from "../../sims/evolution-readiness/reporting/offers";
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

  // Plan 028, unit SB (named edit; was "gives no offer, so no page is rated and `rate` is never called": offerFor threw
  // ER_NOT_WEIGHED, every page had offer null and that problem, ratings [] and profile []): the evo dashboard offer.
  it("SB: gives each page its offer (erOffer), so the pages are rated by the rules", () => {
    expect(isWeighed("evolution-readiness")).toBe(true);
    expect(offerFor("evolution-readiness", "a7p3", [])).toEqual(erOffer("a7p3"));
    const live = runLive(entries(), "evolution-readiness", RULES);
    expect(live.problem).toBeNull();
    expect(live.pages.map((p) => p.page)).toEqual(["a7p3", "a1p4"]); // plan 028 INT2: was provisional a1p2, provisional a7p1, provisional a1p3
    // Plan 028, unit SB2 (named edit; was `toEqual(erOffer(p.page))`): the offer also takes the question/notebook/
    // counterclaim guess from the record (`plan020Switches`), which the owner's DB1-* notebook rows said applying them
    // needs. The fixture's a7p3 holds a claim card (a `thinking` entry with `claim`), so its offer has `notebook: true`.
    expect(live.pages.map((p) => [p.page, p.offer?.notebook ?? false, p.offer?.question ?? null])).toEqual([["a7p3", true, null], ["a1p4", false, null]]);
    for (const p of live.pages) {
      expect(p.offer).toEqual({ ...erOffer(p.page), ...plan020Switches(p.page, entries()) });
      expect(p.offerProblem).toBeNull();
      expect(p.extractProblem).toBeNull();
    }
    // Measured 2026-12-11 on the fixture: 27 ratings (9 critical-thinking indicators x 2 pages + the simulation scope),
    // 18 profile entries; the levels below.
    expect(live.ratings).toHaveLength(27);
    expect(live.profile).toHaveLength(18);
    const levels = live.ratings.flatMap((r) => (r.state === "level" ? [`${r.scope.kind === "activity" ? r.scope.activity.page : "sim"} ${r.indicator} ${r.level}`] : []));
    expect(levels).toEqual(["a1p4 1.2 Exploring", "a7p3 1.2 Exploring", "a7p3 1.3 Exploring", "a7p3 3.2 Analyzing", "sim 1.2 Exploring", "sim 1.3 Exploring", "sim 3.2 Analyzing"]);
  });

  // Plan 028, unit SB (the owner's DB-1 "Not yet: bring me a list"): only the six applied descriptors are weighed.
  // Plan 028, unit SB2 (named edit; was false for ran-pair-differing-in-one-variable, repeated-a-set-up,
  // revised-a-stance-after-a-run and made-a-claim-after-investigating): the owner's round-3 DB1-* rows apply 27 more
  // (all "apply-as-it-is"), so those are weighed; one never asked (it needs flood's own reader) is still not.
  it("SB2: an item of a descriptor not applied to Evolution Readiness is not weighed (DB-1; round 3)", () => {
    const live = runLive(entries(), "evolution-readiness", RULES);
    const one = live.items[0]!;
    expect(erWeighable(one)).toBe(true);
    for (const d of ["revised-a-stance-after-a-run", "opened-a-gauge", "ran-zones-differing-in-one-variable"]) expect(erWeighable({ ...one, descriptor: d } as EvidenceItem), d).toBe(false);
    for (const d of ["ran-pair-differing-in-one-variable", "repeated-a-set-up", "made-a-claim-after-investigating", "wondered-about-a-statement", "disagreed-with-a-counterclaim-citing-a-run"]) expect(erWeighable({ ...one, descriptor: d } as EvidenceItem), d).toBe(true);
    for (const d of ["ran-a-set-up", "opened-the-graph", "paused-a-run-midway", "cited-runs-for-a-statement", "cited-a-run-in-the-thinking-box", "gave-a-reason-for-a-stance"]) expect(erWeighable({ ...one, descriptor: d } as EvidenceItem), d).toBe(true);
    // Every rating's basis rests on weighable items only.
    const byId = new Map(live.items.map((i) => [i.id, i]));
    for (const r of live.ratings) for (const b of r.basis) expect(erWeighable(byId.get(b)!), b).toBe(true);
  });

  it("shows exactly the extractor's items, page by page", () => {
    const es = entries();
    const live = runLive(es, "evolution-readiness", RULES);
    const v = buildDashboard(es, "evolution-readiness", RULES, NOW);
    expect(v.problems).toEqual([]);
    const direct = live.pages.flatMap((p) => p.items.map((i) => i.id));
    expect(direct.length).toBeGreaterThan(0);
    expect(new Set([...v.frameworks.flatMap((f) => f.indicators.flatMap((i) => i.items.map((x) => x.id))), ...v.recorded.map((i) => i.id), ...v.draft.map((d) => d.item.id), ...v.evo!.unweighed])).toEqual(new Set(direct));
    // Plan 028, unit SB (named edit; was `false` for every page): every page has an offer now.
    expect(v.pages.map((p) => [p.page, p.offered, p.items])).toEqual(live.pages.map((p) => [p.page, true, p.items.length]));
  });

  // Plan 028, unit SB (named edit; was "gives no level and no chance: every indicator is unrated and the view says why":
  // every indicator's level and ratingState null and every page state "no-offer"; note EVO_DRAFT_NOTE).
  it("SB: levels where the six descriptors give them; the two sections still not measured say why", () => {
    const v = buildDashboard(entries(), "evolution-readiness", RULES, NOW);
    const ct = v.frameworks.find((f) => f.hasLevels)!;
    // Plan 028, unit SB2 (named edit; was "no-opportunity" for 1.1, 2.2, 4.1 and 4.2): with the 27 DB1-* descriptors
    // applied, the statement descriptors give 1.1, 2.2, 4.1 and 4.2 a chance on these pages, and the fixture has no item
    // for them, so they read "not enough evidence". The three levels are unchanged.
    expect(ct.indicators.map((i) => `${i.id}:${i.level?.level ?? i.ratingState}`)).toEqual([
      "1.1:not-enough-evidence",
      "1.2:Exploring",
      "1.3:Exploring",
      "2.1:no-opportunity",
      "2.2:not-enough-evidence",
      "3.1:no-opportunity",
      "3.2:Analyzing",
      "4.1:not-enough-evidence",
      "4.2:not-enough-evidence",
    ]);
    expect(v.evo).not.toBeNull();
    expect(v.evo!.weighed).toBe(true);
    expect(v.evo!.unweighed).toEqual([]);
    expect(v.evo!.note).toBe(EVO_WEIGHED_NOTE);
    expect(v.evo!.notMeasured).toBe(EVO_NOT_MEASURED);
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

  // Plan 028, unit SB (named edit; was "never shows a level, a ladder or a chance; every unmeasured section says so with
  // its reason": no ladder, glance, systems band, level or indicator tile; five not-measured boxes (levels, systems,
  // needs-model, claims, linked); the rule-set cell "Not applied. <ER_NOT_WEIGHED>."; 15 per-indicator rows all "not
  // weighed"): weighed, the page is wildfire's and flood's, with Evolution Readiness's own sections after it.
  it("SB: shows the levels as wildfire's and flood's pages do, and its own sections after them", () => {
    const root = render(entries());
    expect(root.querySelector("h1")!.textContent).toBe("Researcher dashboard: Evolution Readiness (evolution-readiness)");
    expect(root.querySelector('[data-testid="dash-evo-note"]')!.textContent).toBe(EVO_WEIGHED_NOTE);
    expect(root.querySelector('[data-testid="dash-glance"]')).not.toBeNull();
    expect(root.querySelector('[data-testid="dash-systems"]')).not.toBeNull();
    expect(root.querySelector('[data-testid="dash-rules"]')!.textContent).toMatch(/^ct-rules version 3: /);
    expect(root.querySelectorAll('[data-testid="dash-indicator"]').length).toBeGreaterThan(0);
    const nm = [...root.querySelectorAll('[data-testid="dash-not-measured"]')];
    expect(nm.map((n) => n.getAttribute("data-section"))).toEqual(["claims", "linked"]);
    for (const n of nm) expect(n.textContent).toMatch(/^.*Not measured for Evolution Readiness yet/);
    expect(root.querySelectorAll('[data-testid="dash-evo-indicator"]')).toHaveLength(0);
    expect(root.querySelector('[data-testid="dash-evo-unweighed-none"]')).not.toBeNull();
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
