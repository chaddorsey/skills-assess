// @vitest-environment jsdom
// Plan 030 BR (the owner, 2026-12-11, verbatim: "Yes, add the notebook to the Lab's profile"; plan 030 section "The Lab's
// profile gains the notebook"; docs/completion/030-BR.md): with no switches in the URL, the Lab's defaults profile now
// carries notebook=1, and the notebook mounts on a Lab page through the same calls main.ts makes for flood's column
// (no Lab-specific code): the words box and claim cards (features/flood-words.ts), the left column, the REAL saved-runs
// shelf with the Lab's run phase and run record (features/saved-runs.ts), and the notebook (features/notebook.ts).
// With the profile off (defaults=off), the merged search has no notebook=1 and nothing of it mounts.
import { afterEach, describe, expect, it } from "vitest";
import { mergeDefaults } from "../defaults";
import { createMemoryContent } from "../evidence/content";
import { createRecord } from "../evidence/record";
import { createMemoryStore } from "../evidence/store";
import type { DebugHandle, FeatureContext } from "../main";
import { labAdapter } from "../sims/lab/adapter";
import { mountFloodWords } from "./flood-words";
import { mountNotebook } from "./notebook";
import { mountSavedRuns, type CapturePort } from "./saved-runs";

afterEach(() => {
  document.body.innerHTML = "";
  document.head.innerHTML = "";
});

const capture: CapturePort = { register: () => true, take: () => Promise.resolve({ ok: false, reason: "no-frame" }) as never };

// The Lab page as main.ts builds flood's column (the block under "Plan 018, unit RR1"), in the same order.
function labPage(search: string) {
  document.head.innerHTML = '<meta charset="utf-8">';
  document.body.innerHTML = '<main id="app" class="surface" data-testid="surface"><div class="surface-home" data-testid="hazbot-home"></div><div class="surface-sim" data-testid="sim-slot"><iframe data-testid="sim-frame"></iframe></div><div class="surface-thinking" data-testid="thinking-region"></div></main>';
  const root = document.querySelector<HTMLElement>("main")!;
  const thinking = document.querySelector<HTMLElement>(".surface-thinking")!;
  const host = { subscribeState: () => () => undefined, subscribeHello: () => () => undefined };
  const debug = { events: () => [], messages: () => [], state: () => null, rectOf: () => ({ x: 0, y: 0, width: 0, height: 0 }) } as unknown as DebugHandle;
  const ctx = { sim: labAdapter, surface: { root, thinking, rectOf: () => null }, frame: document.createElement("iframe"), host, debug } as unknown as FeatureContext;
  const record = createRecord({ store: createMemoryStore(), now: () => 1_000, sessionId: "lab-nb" });
  record.setRung("a2p5");
  const words = mountFloodWords(ctx, record, "a2p5", search);
  const ourColumn = root.dataset.statements === "flood" || root.dataset.words === "flood";
  let notebook = null;
  if (ourColumn) {
    const left = document.createElement("div");
    left.className = "surface-left";
    left.dataset.testid = "left-column";
    root.append(left);
    left.append(thinking);
    mountSavedRuns(ctx, record, capture, { run: undefined, content: createMemoryContent(), search, host: left });
    notebook = mountNotebook({ column: left, claims: thinking, shelf: left.querySelector<HTMLElement>(":scope > .saved-runs"), search, debug });
  }
  return { debug: debug as unknown as Record<string, unknown>, words, notebook };
}

describe("plan 030 BR: the Lab's profile gains the notebook", () => {
  it("no switches (the profile on): notebook=1 is added, and the notebook, its tabs, the shelf and the claim cards mount; nothing refused", () => {
    const m = mergeDefaults("?sim=lab&page=a2p5", "lab", { on: true, source: "build" });
    expect(m.added).toContain("notebook=1");
    const p = labPage(m.search);
    expect(p.notebook).not.toBeNull();
    expect(p.debug.notebookRefused).toBeUndefined();
    expect(p.debug.claimCardsRefused).toBeUndefined();
    expect(p.words?.cards).not.toBeNull();
    expect(document.querySelector('[data-testid="flood-words"]')).not.toBeNull();
    expect(document.querySelector(".saved-runs")).not.toBeNull();
    // The shelf and the thinking region are inside the notebook now.
    const nb = document.querySelector<HTMLElement>('[data-testid="notebook"]');
    expect(nb).not.toBeNull();
    expect(nb!.contains(document.querySelector(".saved-runs"))).toBe(true);
    expect(nb!.contains(document.querySelector('[data-testid="thinking-region"]'))).toBe(true);
  });

  it("the profile off: no notebook=1, no notebook (the Lab as before)", () => {
    const m = mergeDefaults("?sim=lab&page=a2p5", "lab", { on: false, source: "build" });
    expect(m.search).toBe("?sim=lab&page=a2p5");
    const p = labPage(`${m.search}&facts=1`);
    expect(p.notebook).toBeNull();
    expect(document.querySelector('[data-testid="notebook"]')).toBeNull();
  });
});
