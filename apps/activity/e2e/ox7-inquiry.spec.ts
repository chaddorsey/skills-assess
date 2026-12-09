// Plan 021, unit OX7 (docs/plans/2026-12-09-021-feat-open-exploration-plan.md, sections 6.3 and 8; OX-D15 best guess
// (a); docs/completion/021-OX7.md): the dashboard's Inquiry section in a real browser.
//
// SYNTHETIC record only. The page's own modules (served by the dev server) build an open-page flood record with the
// record's own plans (evidence/claims.ts), as src/reporting/dashboard/inquiry.test.ts does: a written question, its
// variables confirmed, claim-1 ("I claim" -> "I think" -> edit -> "I claim") attached to it, a sub-question with claim-2,
// a change of question to activity 3 with claim-3, claim-4 attached then detached; then a "Prove me wrong" posing and a
// disagree citing run 2 with a reason, in PW1's shapes. Each entry is written into this origin's localStorage under
// flood's record prefix, one key per entry, as the activity's store writes it. No activity page is opened.
// Checks: the questions in order with their claims and sub-questions; no level, ladder or ramp colour in the section
// (computed colours compared with the ramp tokens'). Pictures at 1440 (light, dark) and 700 wide:
// docs/completion/021-OX7-shots/.
import { mkdirSync } from "node:fs";
import type { Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

const SHOTS = new URL("../../../docs/completion/021-OX7-shots/", import.meta.url).pathname;
const STEP_MS = 30_000;
const Q1 = "Does Maria's levee make floods worse downstream?";
const Q1_SHOWN = "“Does [name withheld] levee make floods worse downstream?”";

async function seed(page: Page): Promise<void> {
  await page.goto("/dashboard.html");
  await page.evaluate(async (q1) => {
    const load = (p: string) => import(/* @vite-ignore */ p);
    const { createRecord } = await load("/src/evidence/record.ts");
    const { createMemoryStore, evidencePrefix } = await load("/src/evidence/store.ts");
    const c = await load("/src/evidence/claims.ts");
    const { floodRunLifecycle } = await load("/src/sims/flooding-model/run-lifecycle.ts");
    let t = 1796084130000;
    const r = createRecord({ store: createMemoryStore([], "flooding-model"), now: () => (t += 1000), sessionId: "synthetic-ox7-e2e", runLifecycle: floodRunLifecycle });
    r.setRung("open");
    const run = () => {
      for (const name of ["SimulationStarted", "SimulationEnded", "SimulationRestarted"]) r.appendStreamEvent({ name, data: name === "SimulationEnded" ? { reason: "ByItself" } : {}, at: 0 });
    };
    const put = (d: unknown) => {
      if (d === null) throw new Error("a plan gave nothing");
      const e = r.append(d);
      if (e === null) throw new Error("the record refused an entry");
      return e;
    };
    run();
    put({ kind: "question-set", source: "written", activity: null, text: q1 });
    put({ kind: "question-set", source: "written", activity: null, text: q1, variables: ["levees"] });
    put(c.planNewClaim(r.entries(), { text: "Levees push water downstream.", evidence: [] }));
    put(c.planStillInvestigating(r.entries(), "claim-1"));
    run();
    put(c.planClaimEdit(r.entries(), "claim-1", { text: "Levees push water downstream, says Maria.", evidence: [{ kind: "run", run: 2 }] }));
    put(c.planMakeClaim(r.entries(), "claim-1"));
    put(c.planClaimAttach(r.entries(), "claim-1", "question"));
    put(c.planSubQuestion(r.entries(), "Does the levee height matter to Tom Smith?"));
    put(c.planNewClaim(r.entries(), { text: "Higher levees hold more water.", evidence: [{ kind: "run", run: 1 }] }));
    put(c.planClaimAttach(r.entries(), "claim-2", "subq-1"));
    put({ kind: "question-set", source: "chosen", activity: "a3", text: null });
    put(c.planNewClaim(r.entries(), { text: "Pavement makes floods bigger.", evidence: [{ kind: "run", run: 2 }] }));
    put(c.planClaimAttach(r.entries(), "claim-3", "question"));
    put(c.planNewClaim(r.entries(), { text: "Rain alone floods the city.", evidence: [{ kind: "run", run: 1 }] }));
    put(c.planClaimAttach(r.entries(), "claim-4", "question"));
    put(c.planClaimDetach(r.entries(), "claim-4", "question"));
    const entries = [...r.entries()] as { seq: number; at: number }[];
    const last = entries[entries.length - 1]!;
    const n = last.seq;
    const base = (k: number) => ({ seq: n + k, at: last.at + k * 1000, rung: "open" });
    entries.push(
      { ...base(1), kind: "support", intent: "rival", target: "ST-F-005", ladderRung: 6, source: "rules", presenter: "activity", decisionKey: `R-prove:${n}:ST-F-005` } as never,
      { ...base(2), kind: "statement", statementId: "ST-F-005", words: "(the posed words)", presenter: "activity", response: null, supportSeq: n + 1 } as never,
      { ...base(3), kind: "statement", statementId: "ST-F-005", response: "disagree", posedSeq: n + 2, evidence: [{ kind: "run", run: 2 }], prediction: null, assistance: "prompted-content", supportSeq: n + 1 } as never,
      { ...base(4), kind: "rationale", stanceSeq: n + 3, question: "Your reason", text: "Because Maria's run showed it.", version: 1, previousSeq: null, assistance: "prompted-neutral", supportSeq: null } as never,
    );
    localStorage.clear();
    const prefix = evidencePrefix("flooding-model");
    for (const e of entries) localStorage.setItem(prefix + String(e.seq).padStart(10, "0"), JSON.stringify(e));
  }, Q1);
  await page.goto("/dashboard.html?sim=flooding-model");
  await expect(page.getByTestId("dash-inquiry")).toBeVisible({ timeout: STEP_MS });
}

test("OX7: the dashboard's Inquiry section, display only", async ({ page }) => {
  test.setTimeout(300_000);
  mkdirSync(SHOTS, { recursive: true });
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));

  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.emulateMedia({ colorScheme: "light" });
  await seed(page);

  const sec = page.getByTestId("dash-inquiry");
  await expect(sec.getByTestId("dash-inq-question-text")).toHaveText([Q1_SHOWN, "Activity a3: “What makes floods change as a town grows into a city?”"]);
  await expect(sec.getByTestId("dash-inq-source")).toHaveText(["written", "chosen"]);
  await expect(sec.getByTestId("dash-inq-variables")).toHaveText("Variables confirmed: levees");
  const q1 = sec.getByTestId("dash-inq-question").nth(0);
  await expect(q1.locator(':scope > ul > [data-testid="dash-inq-claim"]')).toHaveAttribute("data-claim", "claim-1");
  await expect(q1.locator('[data-testid="dash-inq-claim"][data-claim="claim-1"] [data-testid="dash-inq-forms"]')).toHaveText("Form: I claim → I think → I claim");
  await expect(q1.getByTestId("dash-inq-subq-text")).toHaveText("“Does the levee height matter to [name withheld]?”");
  await expect(q1.locator('[data-testid="dash-inq-subq"] [data-testid="dash-inq-claim"]')).toHaveAttribute("data-claim", "claim-2");
  await expect(sec.getByTestId("dash-inq-question").nth(1).locator(':scope > ul > [data-testid="dash-inq-claim"]')).toHaveAttribute("data-claim", "claim-3");
  await expect(sec.locator('[data-testid="dash-inq-unattached"] [data-testid="dash-inq-claim"]')).toHaveAttribute("data-claim", "claim-4");
  await expect(sec.getByTestId("dash-inq-answer")).toHaveAttribute("data-response", "disagree");
  await expect(sec.getByTestId("dash-inq-reason")).toHaveText("Reason (names withheld): “Because [name withheld] run showed it.”");
  await expect(sec.getByTestId("dash-inq-revision")).toHaveCount(4);
  expect(await sec.textContent()).not.toMatch(/Maria|Tom Smith/);

  // No level, ladder or ramp colour in the section (as G8's systems band).
  await expect(sec.locator(".lvl, .ladder, .seg, [data-level], [data-state]")).toHaveCount(0);
  const clash = await page.evaluate(() => {
    const probe = document.createElement("span");
    document.body.append(probe);
    const ramp = new Set<string>();
    for (const v of ["--l1", "--l2", "--l3", "--l4", "--seen", "--accent", "--select"]) {
      probe.style.color = `var(${v})`;
      ramp.add(getComputedStyle(probe).color);
    }
    probe.remove();
    const out: string[] = [];
    const root = document.querySelector('[data-testid="dash-inquiry"]')!;
    for (const el of [root, ...root.querySelectorAll("*")]) {
      const s = getComputedStyle(el);
      for (const p of ["color", "background-color", "border-top-color", "border-left-color"] as const) {
        const c = s.getPropertyValue(p);
        if (ramp.has(c) && !(p !== "color" && s.getPropertyValue(p.replace("-color", "-width")) === "0px")) out.push(`${el.className || el.tagName} ${p} ${c}`);
      }
    }
    return out;
  });
  expect(clash).toEqual([]);

  await sec.scrollIntoViewIfNeeded();
  await sec.screenshot({ path: `${SHOTS}01-1440-light-section.png` });
  await page.screenshot({ path: `${SHOTS}02-1440-light-full.png`, fullPage: true });

  await page.emulateMedia({ colorScheme: "dark" });
  await sec.screenshot({ path: `${SHOTS}03-1440-dark-section.png` });

  await page.setViewportSize({ width: 700, height: 1000 });
  await page.emulateMedia({ colorScheme: "light" });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(700);
  await sec.screenshot({ path: `${SHOTS}04-700-light-section.png` });

  expect(errors).toEqual([]);
});
