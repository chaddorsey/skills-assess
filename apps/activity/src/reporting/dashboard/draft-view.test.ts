// @vitest-environment jsdom
// Plan 020, unit RP1: the dashboard's draft list (view.ts), on the synthetic record of
// sims/flooding-model/reporting/extractor-notebook.test.ts rebuilt here in brief, and on an empty record.
// Unit RS3: plan 020's drafts are approved (the owner's decisions review, round 2, 2026-12-09), so the same record now
// lists no draft item; its items are in the evidence log, rated under rule set 3.
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { readCtRuleSet } from "@hazbot/reporting";
import { createRecord } from "../../evidence/record";
import { createMemoryStore } from "../../evidence/store";
import { planNewClaim, planStillInvestigating, planSubQuestion } from "../../evidence/claims";
import { floodRunLifecycle } from "../../sims/flooding-model/run-lifecycle";
import { buildDashboard, DRAFT_NOTE } from "./model";
import { renderDashboard } from "./view";

const RULES = readCtRuleSet(JSON.parse(readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), "../../../../../packages/reporting/rules/ct-rules-3.json"), "utf8")));

function render(entries: Parameters<typeof buildDashboard>[0]): HTMLElement {
  const root = document.createElement("div");
  document.body.replaceChildren(root);
  renderDashboard(root, buildDashboard(entries, "flooding-model", RULES, 1796090000000), { updatedAt: 1796090000000, why: "test" });
  return root;
}

describe("the dashboard's draft list (RP1)", () => {
  it("lists no draft item for plan 020's evidence, now approved; the items are in the evidence log (RS3)", () => {
    let t = 1796084130000;
    const r = createRecord({ store: createMemoryStore([], "flooding-model"), now: () => (t += 1000), sessionId: "synthetic-rp1v", runLifecycle: floodRunLifecycle });
    r.setRung("a2p1");
    r.append(planSubQuestion(r.entries(), "Does the ground matter?")!);
    r.append(planNewClaim(r.entries(), { text: "Rain floods.", evidence: [] })!);
    r.append(planStillInvestigating(r.entries(), "claim-1")!);
    const root = render([...r.entries()]);
    const sec = root.querySelector('[data-testid="dash-draft"]')!;
    expect(sec).not.toBeNull();
    expect(sec.querySelector('[data-testid="dash-draft-note"]')!.textContent).toBe(DRAFT_NOTE);
    expect(sec.querySelectorAll('[data-testid="dash-item"]')).toHaveLength(0);
    expect(sec.querySelector('[data-testid="dash-draft-none"]')!.textContent).toBe("None in the record.");
    const log = root.querySelector('[data-testid="dash-evidence-log"]')!;
    const logged = [...log.querySelectorAll('[data-testid="dash-item"]')].map((x) => x.getAttribute("data-descriptor"));
    expect(logged).toContain("wrote-a-sub-question");
    expect(logged).toContain("marked-a-claim-still-investigating");
  });

  it("says none when the record has none", () => {
    let t = 1796084130000;
    const r = createRecord({ store: createMemoryStore([], "flooding-model"), now: () => (t += 1000), sessionId: "synthetic-rp1e", runLifecycle: floodRunLifecycle });
    r.setRung("a2p1");
    r.appendStreamEvent({ name: "SidePanelTabChanged", data: { value: "graph" }, at: 0 });
    const root = render([...r.entries()]);
    expect(root.querySelector('[data-testid="dash-draft-none"]')!.textContent).toBe("None in the record.");
  });
});
