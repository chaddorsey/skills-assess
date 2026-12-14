// @vitest-environment jsdom
// Plan 020, unit WF2 (docs/completion/020-WF2.md): the notebook on wildfire (the owner's answer 6, "Yes -- same
// component"). main.ts's `if (engine)` block, as built: `notebookColumn` makes flood's left column for wildfire's
// thinking region, the plan-005 shelf is mounted in it (`host`), and `mountNotebook` moves both into the Claims and Runs
// tabs. Here the REAL wildfire thinking box (features/thinking.ts) and the REAL shelf (features/saved-runs.ts, wildfire's
// run phase and lifecycle) are mounted in that order. Without notebook=1 the page is byte-identical to the page as it
// was before WF2 (the same two calls, the shelf at the surface's root).
import { NOTEBOOK_WORDS, type SimPage } from "@hazbot/contracts";
import { afterEach, describe, expect, it } from "vitest";
import { createMemoryContent } from "../evidence/content";
import { createRecord } from "../evidence/record";
import { createMemoryStore } from "../evidence/store";
import type { DebugHandle, FeatureContext } from "../main";
import { RUNGS, rungQuery } from "../rungs/rungs";
import { wildfireRunLifecycle, wildfireRunPhases } from "../sims/wildfire-model/run-lifecycle";
import { mountNotebook, notebookColumn, NOTEBOOK_STYLE_ID } from "./notebook";
import { mountSavedRuns, type CapturePort } from "./saved-runs";
import { mountThinking } from "./thinking";

afterEach(() => {
  document.body.innerHTML = "";
  document.head.innerHTML = "";
});

const SIM = {
  key: "wildfire-model",
  runPhase: wildfireRunPhases,
  runLifecycle: wildfireRunLifecycle,
  pages: { list: RUNGS as readonly SimPage[], query: (p: SimPage) => rungQuery(p as (typeof RUNGS)[number]) },
};
const capture: CapturePort = { register: () => true, take: () => Promise.resolve({ ok: false, reason: "no-frame" }) as never };

// The wildfire page as main.ts builds it: the surface (home, simulation, thinking region), the thinking box mounted in
// the region; then, in the `if (engine)` block, the column (only with notebook=1), the shelf, the notebook.
// `before` is the old block (no column, the shelf at the root), for the identity check.
function wildfirePage(search: string, o: { before?: boolean; rows?: typeof NOTEBOOK_WORDS } = {}) {
  document.head.innerHTML = '<meta charset="utf-8"><style id="page">.x{}</style>';
  document.body.innerHTML = '<main id="app" class="surface" data-testid="surface"><div class="surface-home" data-testid="hazbot-home"></div><div class="surface-sim" data-testid="sim-slot"><iframe data-testid="sim-frame"></iframe></div><div class="surface-thinking" data-testid="thinking-region"></div></main>';
  const root = document.querySelector<HTMLElement>("main")!;
  const thinking = document.querySelector<HTMLElement>(".surface-thinking")!;
  const host = { subscribeState: () => () => undefined, subscribeHello: () => () => undefined };
  const debug = { events: () => [], messages: () => [], state: () => null, rectOf: () => ({ x: 0, y: 0, width: 0, height: 0 }) } as unknown as DebugHandle;
  const ctx = { sim: SIM, surface: { root, thinking, rectOf: () => null }, frame: document.createElement("iframe"), host, debug } as unknown as FeatureContext;
  const record = createRecord({ store: createMemoryStore(), now: () => 1_000, sessionId: "s1" });
  record.setRung("a2p4");
  mountThinking(ctx, record);
  const content = createMemoryContent();
  if (o.before) {
    mountSavedRuns(ctx, record, capture, { run: undefined, content, search });
    return { root, thinking, debug, column: null, notebook: null };
  }
  // main.ts, plan 020 WF2 (the same three calls, in the same order).
  const column = notebookColumn({ root, claims: thinking, search, ...(o.rows ? { rows: o.rows } : {}) });
  mountSavedRuns(ctx, record, capture, { run: undefined, content, search, ...(column ? { host: column } : {}) });
  const notebook = column ? mountNotebook({ column, claims: thinking, shelf: column.querySelector<HTMLElement>(":scope > .saved-runs"), search, debug, ...(o.rows ? { rows: o.rows } : {}) }) : null;
  return { root, thinking, debug, column, notebook };
}
const tid = (id: string): HTMLElement | null => document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
const DRAFT_ROWS = NOTEBOOK_WORDS.map((r) => ({ ...r, status: "draft" as const }));

describe("WF2: wildfire without notebook=1 is byte-identical to the page before WF2", () => {
  for (const search of ["?sim=wildfire-model&page=a2p4&engine=causal", "?sim=wildfire-model&page=a2p4&engine=causal&drafts=1&defaults=on", "?sim=wildfire-model&engine=causal&notebook=0", "?engine=causal&notebook=true"]) {
    it(`"${search}": no column, the shelf at the root; the same bytes and debug keys as the old block`, () => {
      const old = wildfirePage(search, { before: true });
      const bytes = document.documentElement.outerHTML;
      const keys = Object.keys(old.debug).sort();
      const now = wildfirePage(search);
      expect(now.column).toBeNull();
      expect(now.notebook).toBeNull();
      expect(document.documentElement.outerHTML).toBe(bytes);
      expect(Object.keys(now.debug).sort()).toEqual(keys);
      expect(document.getElementById(NOTEBOOK_STYLE_ID)).toBeNull();
      expect([...now.root.children].map((c) => (c as HTMLElement).dataset.testid)).toEqual(["hazbot-home", "sim-slot", "thinking-region", "saved-runs"]);
    });
  }

  it("notebookColumn alone, without the switch: null and nothing touched", () => {
    const p = wildfirePage("?engine=causal", { before: true });
    const bytes = document.documentElement.outerHTML;
    expect(notebookColumn({ root: p.root, claims: p.thinking, search: "?engine=causal&drafts=1" })).toBeNull();
    expect(document.documentElement.outerHTML).toBe(bytes);
  });

  it("notebook=1 with draft words (synthetic) and no drafts=1: no column, the old page exactly (a refused notebook moves nothing)", () => {
    wildfirePage("?engine=causal&notebook=1", { before: true });
    const bytes = document.documentElement.outerHTML;
    const now = wildfirePage("?engine=causal&notebook=1", { rows: DRAFT_ROWS });
    expect(now.column).toBeNull();
    expect(document.documentElement.outerHTML).toBe(bytes);
  });
});

describe("WF2: wildfire with notebook=1", () => {
  const ON = "?sim=wildfire-model&page=a2p4&engine=causal&notebook=1";

  it("the column holds the notebook: Claims holds wildfire's thinking region (the same element), Runs holds the shelf, the save row and status in the footer", () => {
    const p = wildfirePage(ON);
    expect(p.column).not.toBeNull();
    expect(p.notebook).not.toBeNull();
    expect([...p.root.children].map((c) => (c as HTMLElement).dataset.testid)).toEqual(["hazbot-home", "sim-slot", "left-column"]);
    expect(tid("left-column")!.className).toBe("surface-left");
    expect(tid("left-column")!.firstElementChild).toBe(tid("notebook"));
    // The same thinking region, with wildfire's think box and its controls, in the Claims tab.
    expect(tid("notebook-claims")!.firstElementChild).toBe(p.thinking);
    expect(p.thinking.querySelector('[data-box="think"]')).not.toBeNull();
    for (const id of ["thinking-text", "thinking-save-think", "thinking-keep-think"]) expect(tid("notebook-claims")!.contains(tid(id)), id).toBe(true);
    // The shelf in the Runs tab; its save row and status in the footer.
    expect(tid("notebook-runs")!.contains(tid("saved-runs"))).toBe(true);
    expect(tid("notebook-footer")!.contains(tid("saved-runs-save"))).toBe(true);
    expect(tid("notebook-footer")!.contains(tid("saved-runs-status"))).toBe(true);
    // The tabs' approved words; the style is injected; the debug handle.
    expect([tid("notebook-tab-claims")!.textContent, tid("notebook-tab-runs")!.textContent]).toEqual(["My Claims", "My Runs"]); // plan 031 N1: was "My claims", "My runs"
    expect(document.getElementById(NOTEBOOK_STYLE_ID)).not.toBeNull();
    expect((p.debug.notebook as { status(): unknown }).status()).toEqual({ tab: "claims", wide: false });
  });

  it("tabs switch the panels; the expand control opens the drawer and puts it back", () => {
    const p = wildfirePage(ON);
    tid("notebook-tab-runs")!.click();
    expect([tid("notebook-claims")!.hidden, tid("notebook-runs")!.hidden]).toEqual([true, false]);
    tid("notebook-expand")!.click();
    expect([p.column!.dataset.notebook, p.notebook!.wide()]).toEqual(["wide", true]);
    tid("notebook-expand")!.click();
    expect(p.column!.dataset.notebook).toBe("side");
  });

  it("something new in the thinking region (the engine's card, the statement card, prepended there) while Runs is open: back to Claims", async () => {
    const p = wildfirePage(ON);
    p.notebook!.show("runs");
    const card = document.createElement("section");
    card.dataset.testid = "engine-card";
    p.thinking.prepend(card);
    await new Promise((r) => setTimeout(r, 0));
    expect(p.notebook!.tab()).toBe("claims");
  });
});

// Plan 020, unit CC1 (docs/completion/020-CC1.md): main.ts's wildfire block also mounts the claim dock for the engine's
// statement card when the notebook is mounted; a card posed then goes into the dock, not the Claims tab.
describe("CC1: the claim dock on wildfire", () => {
  it("with notebook=1: the engine's card is posed into the dock beside the notebook", async () => {
    const { createStatementCard } = await import("./statement");
    const { mountClaimDock } = await import("./claim-dock");
    const { WILDFIRE_STATEMENTS } = await import("@hazbot/contracts");
    const { root, thinking, column, notebook } = wildfirePage("?sim=wildfire-model&page=a2p4&engine=causal&notebook=1");
    expect(notebook).not.toBeNull();
    const r = createRecord({ store: createMemoryStore(), now: () => 2_000, sessionId: "s2" });
    r.setRung("a2p5");
    const card = createStatementCard(thinking, r, WILDFIRE_STATEMENTS);
    const dock = mountClaimDock({ search: "?sim=wildfire-model&page=a2p4&engine=causal&notebook=1", notebook, column: column!, root, simSlot: tid("sim-slot")!, card, reducedMotion: false });
    expect(dock).not.toBeNull();
    card.pose("ST-W-012");
    expect(dock!.el.querySelector('[data-testid="statement-card"]')).not.toBeNull();
    expect(thinking.querySelector('[data-testid="statement-card"]')).toBeNull();
  });
  it("without notebook=1: no column, no dock (main.ts does not call it), the card stays in the thinking region", async () => {
    const { createStatementCard } = await import("./statement");
    const { WILDFIRE_STATEMENTS } = await import("@hazbot/contracts");
    const { thinking, column } = wildfirePage("?sim=wildfire-model&page=a2p4&engine=causal");
    expect(column).toBeNull();
    const r = createRecord({ store: createMemoryStore(), now: () => 2_000, sessionId: "s3" });
    r.setRung("a2p5");
    createStatementCard(thinking, r, WILDFIRE_STATEMENTS).pose("ST-W-012");
    expect(thinking.querySelector('[data-testid="statement-card"]')).not.toBeNull();
    expect(tid("claim-dock")).toBeNull();
  });
});
