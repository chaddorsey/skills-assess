// @vitest-environment jsdom
// The summary view's DOM (./view.ts) over the sample record: what the page shows, and that the other examples are
// built only when their accordion is opened and stay open across a re-render.
import { readCtRuleSet } from "@hazbot/reporting";
import { describe, expect, it } from "vitest";
import rulesJson from "../../../../../packages/reporting/rules/ct-rules-3.json";
import { demoRecord, DEMO_SIM } from "./demo";
import { buildSummary } from "./model";
import { renderSummary } from "./view";

const sum = buildSummary(demoRecord(), DEMO_SIM, readCtRuleSet(rulesJson), Date.UTC(2026, 11, 10));
const all = (root: Element, id: string): Element[] => [...root.querySelectorAll(`[data-testid="${id}"]`)];

describe("renderSummary", () => {
  it("shows the banners, four components, nine skills, each with a level line and a time strip", () => {
    const root = document.createElement("main");
    renderSummary(root, sum, { sample: true, keep: "&demo=1" });
    expect(all(root, "sum-sample").length).toBe(1);
    expect(all(root, "sum-draft").length).toBe(1);
    expect(all(root, "sum-component").length).toBe(4);
    const skills = all(root, "sum-skill");
    expect(skills.map((s) => s.getAttribute("data-skill"))).toEqual(["1.1", "1.2", "1.3", "2.1", "2.2", "3.1", "3.2", "4.1", "4.2"]);
    for (const s of skills) {
      expect(s.querySelectorAll('[data-testid="sum-skill-level"]').length).toBe(1);
      expect(s.querySelectorAll("svg.sum-strip g.pt").length).toBe(sum.header.pages.length);
    }
    expect(root.querySelector('a.researcher')!.getAttribute("href")).toBe("./dashboard.html?sim=flooding-model");
    // The rubric's own cell text is not on this page (ruling K2: it stays on the researcher dashboard).
    expect(root.textContent).not.toContain("Uses various search terms");
  });

  it("leads each skill that has evidence with one narrated example and its evidence card", () => {
    const root = document.createElement("main");
    renderSummary(root, sum, { sample: true, keep: "" });
    const skill = root.querySelector('[data-skill="1.2"]')!;
    const lead = skill.querySelector('[data-testid="sum-lead-example"]')!;
    expect(lead.querySelector(".sum-example-title .tag")!.textContent).toBe("Example");
    expect(lead.querySelectorAll('[data-testid="sum-run"]').length).toBeGreaterThanOrEqual(2);
    expect(lead.querySelector("svg.run-card-svg")).not.toBeNull();
    expect(root.querySelector('[data-skill="4.1"] [data-testid="sum-lead-example"]')).toBeNull();
    const claim = root.querySelector('[data-testid="sum-claim"]')!;
    expect(claim.textContent).toContain("“");
  });

  it("builds the other examples when the accordion opens, and keeps it open across a re-render", () => {
    const root = document.createElement("main");
    renderSummary(root, sum, { sample: true, keep: "" });
    const s = sum.components[0]!.skills[1]!;
    const more = root.querySelector<HTMLDetailsElement>('[data-skill="1.2"] [data-testid="sum-more"]')!;
    expect(more.querySelector("summary")!.textContent).toBe(`See ${s.others.length} other examples`);
    expect(all(more, "sum-other-example").length).toBe(0);
    more.open = true;
    more.dispatchEvent(new Event("toggle"));
    expect(all(more, "sum-other-example").length).toBe(s.others.length);
    renderSummary(root, sum, { sample: true, keep: "" });
    const again = root.querySelector<HTMLDetailsElement>('[data-skill="1.2"] [data-testid="sum-more"]')!;
    expect(again.open).toBe(true);
    expect(all(again, "sum-other-example").length).toBe(s.others.length);
  });

  it("shows Just now below the opening, linked to the skill where the newest evidence is set apart; viewed evidence is not shown", () => {
    const last = Math.max(...demoRecord().map((e) => e.at));
    const root = document.createElement("main");
    const fresh: string[] = [];
    renderSummary(root, sum, { sample: true, keep: "", now: last + 60_000, onFresh: (_el, id) => fresh.push(id) });
    const strip = root.querySelector('[data-testid="sum-just-now"]')!;
    expect(strip.previousElementSibling!.getAttribute("data-testid")).toBe("sum-headline");
    const rows = all(strip, "sum-just-now-row");
    expect(rows.length).toBeGreaterThan(0);
    const first = rows[0] as HTMLAnchorElement;
    const target = [...root.querySelectorAll("[id]")].find((e) => `#${e.id}` === first.getAttribute("href"))!;
    expect(target.getAttribute("data-testid")).toBe("sum-fresh");
    expect(target.getAttribute("data-fresh-id")).toBe(first.getAttribute("data-fresh-id"));
    expect(target.querySelector('[data-testid="sum-fresh-example"] .tag')!.textContent).toMatch(/^Just now · /);
    expect(fresh).toContain(first.getAttribute("data-fresh-id"));
    // Six minutes later nothing is "just now"; and nothing is with no time given.
    for (const now of [last + 6 * 60_000, undefined]) {
      renderSummary(root, sum, { sample: true, keep: "", ...(now === undefined ? {} : { now }) });
      expect(all(root, "sum-just-now").length + all(root, "sum-fresh").length).toBe(0);
    }
    // Everything viewed: nothing is shown.
    renderSummary(root, sum, { sample: true, keep: "", now: last + 60_000, seen: new Set(rows.map((r) => r.getAttribute("data-fresh-id")!)) });
    expect(all(root, "sum-just-now").length).toBe(0);
  });
});
