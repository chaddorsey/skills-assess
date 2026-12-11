// @vitest-environment jsdom
// Plan 025, unit RD1 (round 6, SBR-dash, the owner's change: "Now"; docs/completion/025-RD1.md): the dashboard lists
// storyboard activity, recorded and not rated.
// - The committed fixture (fixtures/storyboard/flood-a2p1-storyboard.jsonl) is exactly what storyboard.testkit.ts writes
//   through the app's own record and the storyboard's one writer.
// - The Storyboard section's model and DOM over it: built and when, pages and titles, the counts, drawings, cards made
//   from a replay moment, the runs and claims pulled in (tied to the dashboard's evidence items and Inquiry claims), the
//   content in page order, and every edit in the inspector's words.
// - Nothing is rated: the same record without its storyboard entries gives exactly the same ratings, items, profile and
//   offers, on the dashboard and through the offline replay (which does not throw on it: no "no opportunity").
// - The section's words hold none of design rule 4's words (plan 010).
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import type { EvidenceEntry } from "@hazbot/contracts";
import { parseRecordJsonl, readCtRuleSet, reportFile } from "@hazbot/reporting";
import { foldStoryboard } from "../../storyboard/journal";
import { replay, formatReplay, type ReplayInput } from "../../sims/reporting-replay/replay";
import { buildDashboard } from "./model";
import { runLive } from "./pipeline";
import { STORYBOARD_NOTE, STORYBOARD_WORDS } from "./storyboard";
import { STORYBOARD_FIXTURE, STORYBOARD_FIXTURE_CURRICULUM, STORYBOARD_FIXTURE_SESSION, storyboardFixtureJsonl, storyboardFixtureRecord } from "./storyboard.testkit";
import { renderDashboard } from "./view";
import { buildSummary } from "../summary/model";

const HERE = dirname(fileURLToPath(import.meta.url));
const RULES = readCtRuleSet(JSON.parse(readFileSync(resolve(HERE, "../../../../../packages/reporting/rules/ct-rules-3.json"), "utf8")));
const NOW = 1796090000000;
const FILE = resolve(HERE, "../../../../../fixtures", STORYBOARD_FIXTURE);

// RD1_WRITE_FIXTURE=1 rewrites the committed file from the testkit (how it was made); the test then reads it back.
if (process.env.RD1_WRITE_FIXTURE === "1") writeFileSync(FILE, storyboardFixtureJsonl());
const fixture = (): EvidenceEntry[] => parseRecordJsonl(readFileSync(FILE, "utf8"));
const withoutStoryboard = (es: readonly EvidenceEntry[]): EvidenceEntry[] => es.filter((e) => e.kind !== "storyboard");

function render(entries: readonly EvidenceEntry[]): HTMLElement {
  const root = document.createElement("div");
  document.body.replaceChildren(root);
  renderDashboard(root, buildDashboard(entries, "flooding-model", RULES, NOW), { updatedAt: NOW, why: "test" });
  return root;
}
const text = (root: ParentNode, testid: string): string => root.querySelector(`[data-testid="${testid}"]`)?.textContent ?? "";

describe("the storyboard fixture record (RD1)", () => {
  it("is exactly what the testkit writes through the record and the one writer", () => {
    expect(readFileSync(FILE, "utf8")).toBe(storyboardFixtureJsonl());
    const es = fixture();
    expect(es.filter((e) => e.kind === "storyboard").map((e) => (e as { op: string }).op)).toEqual([
      "create",
      "drawer-add",
      "drawer-add",
      "page-rename",
      "block-insert",
      "text",
      "block-insert",
      "claim",
      "block-insert",
      "block-insert",
      "block-insert",
      "drawing",
      "block-insert",
      "page-add",
      "page-select",
      "page-rename",
      "block-insert",
      "page-select",
    ]);
    expect(foldStoryboard(es, STORYBOARD_FIXTURE_CURRICULUM)!.pages.map((p) => p.title)).toEqual(["What I found", "Why"]);
  });
});

describe("the dashboard's Storyboard section: the model (RD1)", () => {
  const v = buildDashboard(fixture(), "flooding-model", RULES, NOW);
  const sb = v.storyboard;
  const b = sb.boards[0]!;

  it("says a storyboard was built, when, and counts its pages, cards, drawings and moment cards", () => {
    expect(v.problems).toEqual([]);
    expect(sb.any).toBe(true);
    expect(sb.boards).toHaveLength(1);
    expect(b.curriculum).toBe(STORYBOARD_FIXTURE_CURRICULUM);
    const create = fixture().find((e) => e.kind === "storyboard")!;
    expect(b.created).toEqual({ seq: create.seq, at: create.at, page: "a2p1" });
    expect(b.edits).toBe(18);
    expect(b.counts).toEqual({ pages: 2, text: 2, claim: 1, run: 2, artifact: 2, drawings: 1, fromMoment: 1, drawer: 2 });
    expect(b.pages.map((p) => p.title)).toEqual(["What I found", "Why"]);
    expect(b.problem).toBeNull();
  });

  it("renders the content in page order: statements in full, each card one line", () => {
    const [p1, p2] = b.pages;
    expect(p1!.lines.map((l) => l.kind)).toEqual(["text", "claim", "run", "run", "artifact", "artifact"]);
    expect(p1!.lines[0]).toEqual({ kind: "text", block: "text-1", text: "Heavy rain floods the town faster." });
    expect(p1!.lines[1]).toMatchObject({ kind: "claim", claim: "claim-1", text: "Heavy rain makes a bigger flood.", runs: ["run 1, page a2p1"] });
    expect(p1!.lines[2]).toMatchObject({ kind: "run", label: "run 1, page a2p1" });
    expect(p1!.lines[3]).toMatchObject({ kind: "run", label: "run 2, page a2p1" });
    expect(p1!.lines[4]).toMatchObject({ kind: "artifact", label: "run 1, page a2p1", views: ["graph:area", "picture:peak"], moment: null, drawn: true, callouts: ["the peak"] });
    expect(p1!.lines[5]).toMatchObject({ kind: "artifact", label: "run 2, page a2p1", views: ["picture:moment:6", "graph:area"], moment: 6, drawn: false });
    expect(p2!.lines).toEqual([{ kind: "text", block: "text-2", text: "The river cannot hold it." }]);
  });

  it("names the runs and claims pulled in, tied to the dashboard's evidence items and Inquiry claims", () => {
    expect(b.runs.map((r) => [r.run, r.itemKind, r.page])).toEqual([
      [1, "run", "a2p1"],
      [2, "run", "a2p1"],
    ]);
    const ids = new Set(v.recorded.concat(v.linked).map((i) => i.id).concat(v.frameworks.flatMap((f) => f.indicators.flatMap((i) => i.items.map((x) => x.id)))));
    for (const r of b.runs) {
      expect(r.items.length, r.item).toBeGreaterThan(0);
      for (const id of r.items) expect(ids.has(id), id).toBe(true);
    }
    expect(b.claims).toHaveLength(1);
    expect(b.claims[0]).toMatchObject({ claim: "claim-1", text: "Heavy rain makes a bigger flood.", form: "claim", inInquiry: true });
  });

  it("lists every storyboard edit in record order, each in the inspector's one line", () => {
    const entries = fixture().filter((e) => e.kind === "storyboard");
    expect(sb.edits.map((e) => e.seq)).toEqual(entries.map((e) => e.seq));
    expect(sb.edits[0]!.what).toBe(`storyboard ${STORYBOARD_FIXTURE_CURRICULUM}: created (1 page)`);
    expect(sb.edits.find((e) => e.op === "drawing")!.what).toMatch(/art-1 drawing on graph:area saved \(2 shapes\)$/);
  });

  it("a record with no storyboard entry has no section", () => {
    expect(buildDashboard(withoutStoryboard(fixture()), "flooding-model", RULES, NOW).storyboard).toEqual({ any: false, boards: [], edits: [] });
  });
});

describe("nothing is rated (RD1)", () => {
  it("the dashboard's ratings, profile, items and offers are those of the same record without its storyboard entries", () => {
    const a = runLive(fixture(), "flooding-model", RULES);
    const b = runLive(withoutStoryboard(fixture()), "flooding-model", RULES);
    expect(a.problem).toBeNull();
    expect(JSON.stringify(a.ratings)).toBe(JSON.stringify(b.ratings));
    expect(JSON.stringify(a.profile)).toBe(JSON.stringify(b.profile));
    expect(JSON.stringify(a.items)).toBe(JSON.stringify(b.items));
    expect(JSON.stringify(a.pages.map((p) => p.offer))).toBe(JSON.stringify(b.pages.map((p) => p.offer)));
    expect(a.items.some((i) => i.seqs.some((s) => fixture().find((e) => e.seq === s)?.kind === "storyboard"))).toBe(false);
  });

  it("the offline replay reads the record without throwing (no 'no opportunity'), with the same output as without the entries", () => {
    const input = (entries: EvidenceEntry[]): ReplayInput => ({ source: STORYBOARD_FIXTURE, sim: "flooding-model", page: "a2p1", learner: "learner-rd1", sessionId: STORYBOARD_FIXTURE_SESSION, entries });
    const withSb = replay([input(fixture())], RULES);
    const without = replay([input(withoutStoryboard(fixture()))], RULES);
    expect(withSb.records[0]!.ratings.length).toBeGreaterThan(0);
    expect(formatReplay(withSb)).toBe(formatReplay(without));
    // The report file carries evidence items: the storyboard adds none, so the file is the same but for the time
    // spans' ends (every `to`: a record's or an activity's last entry time; the storyboard's edits come last).
    const fa = reportFile(withSb.report, withSb.profile, RULES);
    const fb = reportFile(without.report, without.profile, RULES);
    expect(fa.report.records.map((r) => r.to)).not.toEqual(fb.report.records.map((r) => r.to));
    const span = (f: typeof fa) => JSON.stringify(f, (k, x) => (k === "to" ? 0 : x));
    expect(span(fa)).toBe(span(fb));
    expect(JSON.stringify(fa.report.items)).toBe(JSON.stringify(fb.report.items));
  });

  it("the replay over a record from storyboardFixtureRecord() (unparsed) is the same as over the committed file", () => {
    const i = { source: "x", sim: "flooding-model" as const, page: "a2p1", learner: "l", sessionId: STORYBOARD_FIXTURE_SESSION };
    expect(formatReplay(replay([{ ...i, entries: storyboardFixtureRecord() }], RULES))).toBe(formatReplay(replay([{ ...i, entries: fixture() }], RULES)));
  });
});

describe("the dashboard's Storyboard section: the DOM (RD1)", () => {
  it("shows the section, its facts, the content and the edits; links go to the evidence log and Inquiry", () => {
    const root = render(fixture());
    const sec = root.querySelector('[data-testid="dash-storyboard"]')!;
    expect(sec).not.toBeNull();
    expect(text(sec, "dash-sb-note")).toBe(STORYBOARD_NOTE);
    expect(text(sec, "dash-sb-built")).toMatch(/^yes: created #\d+ .* on page a2p1; last edit .*; 18 edits recorded$/);
    expect(text(sec, "dash-sb-pages")).toBe("2: “What I found”, “Why”");
    expect(text(sec, "dash-sb-counts")).toBe("2 text statements · 1 claim card · 2 run cards · 2 artifact cards");
    expect(text(sec, "dash-sb-drawings")).toMatch(/^1 /);
    expect(text(sec, "dash-sb-moments")).toMatch(/^1 card made from a replay moment/);
    const pages = [...sec.querySelectorAll('[data-testid="dash-sb-page"]')];
    expect(pages.map((p) => p.querySelector(".sb-page-title")!.textContent)).toEqual(["Page 1: “What I found”", "Page 2: “Why”"]);
    const lines = [...pages[0]!.querySelectorAll('[data-testid="dash-sb-line"]')].map((l) => l.textContent);
    expect(lines[0]).toBe("statement “Heavy rain floods the town faster.”");
    expect(lines[1]).toBe("claim claim-1: “Heavy rain makes a bigger flood.” · runs checked: run 1, page a2p1");
    expect(lines[4]).toBe(`artifact card run 1, page a2p1 · views graph:area + picture:peak · ${STORYBOARD_WORDS.hasDrawing} · callout: “the peak”`);
    expect(lines[5]).toBe("artifact card run 2, page a2p1 · views picture:moment:6 + graph:area · moment 6");
    expect(sec.querySelectorAll('[data-testid="dash-sb-edit"]')).toHaveLength(18);
    expect(sec.querySelectorAll('[data-testid="dash-sb-run"]')).toHaveLength(2);

    // A claim link goes to the Inquiry section's claim; an item link opens the evidence log at that item.
    const claimLink = sec.querySelector<HTMLElement>('[data-testid="dash-sb-goto-claim"]')!;
    expect(root.querySelector(`[data-testid="dash-inq-claim"][data-claim="${claimLink.getAttribute("data-goto-claim")}"]`)).not.toBeNull();
    claimLink.click();
    const itemLink = sec.querySelector<HTMLElement>('[data-testid="dash-sb-goto-item"]')!;
    const log = root.querySelector<HTMLDetailsElement>('[data-testid="dash-evidence-log"]')!;
    expect(log.open).toBe(false);
    itemLink.click();
    expect(log.open).toBe(true);
    const target = log.querySelector(`[data-testid="dash-item"][data-item-id="${itemLink.getAttribute("data-goto-item")}"]`)!;
    expect(target.classList.contains("sb-target")).toBe(true);
  });

  it("no section without storyboard entries", () => {
    expect(render(withoutStoryboard(fixture())).querySelector('[data-testid="dash-storyboard"]')).toBeNull();
  });

  it("holds none of design rule 4's words (plan 010) in its own words or this module's text", () => {
    const FORBIDDEN = ["correct", "incorrect", "wrong", "failed", "mistake", "properly", "fair", "confounded"];
    const own = readFileSync(resolve(HERE, "storyboard.ts"), "utf8").toLowerCase();
    const shown = (render(fixture()).querySelector('[data-testid="dash-storyboard"]')!.textContent ?? "").toLowerCase();
    for (const w of FORBIDDEN) {
      expect(own.includes(w), w).toBe(false);
      expect(shown.includes(w), w).toBe(false);
    }
  });
});

describe("the summary view's storyboard figure (RD1)", () => {
  it("counts the storyboard's pages among what the student did, only when there is a storyboard", () => {
    const fig = (es: readonly EvidenceEntry[]) => buildSummary(es, "flooding-model", RULES, NOW).highlights.filter((h) => h.icon === "storyboard");
    expect(fig(fixture())).toEqual([{ icon: "storyboard", figure: "2", label: "storyboard pages made" }]);
    expect(fig(withoutStoryboard(fixture()))).toEqual([]);
  });
});
