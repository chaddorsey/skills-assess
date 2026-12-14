// @vitest-environment jsdom
// Plan 020, unit NB1 (docs/completion/020-NB1.md): the notebook shell (features/notebook.ts). Without notebook=1 the
// page is byte-identical (no element, no style, no font, no debug entry); refused with a stated reason were its
// words drafts again (synthetic draft rows; the owner approved them 2026-12-08); with it, the column's thinking region and shelf are MOVED (the same elements, test ids kept)
// into Claims and Runs tabs, the shelf's save row into the footer; tabs, keys, the drawer and Esc.
import { NOTEBOOK_WORDS } from "@hazbot/contracts";
import { afterEach, describe, expect, it } from "vitest";
import { DEFAULTS_PROFILE, mergeDefaults } from "../defaults";
import type { DebugHandle } from "../main";
import { mountNotebook, NOTEBOOK_FONT_URL, NOTEBOOK_PARAM, NOTEBOOK_STYLE_ID, notebookOn, notebookWords } from "./notebook";

afterEach(() => {
  document.body.innerHTML = "";
  document.head.innerHTML = "";
});

// A page shaped as main.ts builds flood's column: the thinking region (a words box) and the shelf, in `.surface-left`.
function page(): { column: HTMLElement; claims: HTMLElement; shelf: HTMLElement; debug: DebugHandle } {
  document.head.innerHTML = '<meta charset="utf-8"><style id="page">.x{}</style>';
  document.body.innerHTML = `<main id="app" class="surface" data-testid="surface" data-saved="flood"><div class="surface-home" data-testid="hazbot-home"></div><div class="surface-sim" data-testid="sim-slot"><iframe data-testid="sim-frame"></iframe></div><div class="surface-left" data-testid="left-column"><div class="surface-thinking" data-testid="thinking-region"><fieldset class="thinking-box" data-testid="flood-words"><legend>What I think</legend><label for="flood-words-text">Write what you think.</label><textarea id="flood-words-text" data-testid="flood-words-text"></textarea></fieldset></div><section class="saved-runs" data-testid="saved-runs"><h2 class="saved-runs-heading">Saved runs</h2><div class="saved-runs-save" data-testid="saved-runs-save" hidden><button type="button" data-testid="saved-runs-save-run">Save this run</button><button type="button" data-testid="saved-runs-save-moment">Save this moment</button></div><p class="saved-runs-status" data-testid="saved-runs-status"></p><p class="saved-runs-empty" data-testid="saved-runs-empty">None yet</p><ol class="saved-runs-shelf" data-testid="saved-runs-shelf"><li class="saved-card" data-testid="saved-card"><details><summary>Run 1</summary><button type="button" data-testid="saved-card-replay">Replay</button></details></li></ol></section></div></main>`;
  const column = document.querySelector<HTMLElement>(".surface-left")!;
  const debug = { events: () => [], messages: () => [], state: () => null, rectOf: () => ({ x: 0, y: 0, width: 0, height: 0 }) } as DebugHandle;
  return { column, claims: column.querySelector<HTMLElement>(".surface-thinking")!, shelf: column.querySelector<HTMLElement>(".saved-runs")!, debug };
}
// The owner approved the words (2026-12-08): notebook=1 alone mounts it (was "?sim=flooding-model&page=a2p1&notebook=1&drafts=1").
const ON = "?sim=flooding-model&page=a2p1&notebook=1";
// A synthetic draft table: the refusal a draft row still brings.
const DRAFT_ROWS = NOTEBOOK_WORDS.map((r) => ({ ...r, status: "draft" as const }));

const key = (target: Element, k: string): KeyboardEvent => {
  const ev = new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true });
  target.dispatchEvent(ev);
  return ev;
};

describe("notebook=1: the switch", () => {
  it("on only for exactly notebook=1", () => {
    expect(NOTEBOOK_PARAM).toBe("notebook");
    expect(notebookOn("?notebook=1")).toBe(true);
    expect(notebookOn("?sim=lab&notebook=1")).toBe(true);
    for (const s of ["", "?", "?notebook=0", "?notebook=", "?notebook=true", "?notebooks=1"]) expect(notebookOn(s)).toBe(false);
  });
  // Plan 021, unit OX5 (named edit; OX-D1 (a); was "is in no defaults profile, and the profile never adds it", for every
  // profile): flood's profile adds it; wildfire's and the Lab's never do.
  // Plan 025, "Owner's answers after round 6" (unit SB-I, named edit; was flood only, "never on wildfire"): the owner,
  // "go with B for wildfire and approve 1&2.", puts notebook=1 in wildfire's profile too; the Lab's never.
  // Plan 028, unit AP2 (named edit; was "in flood's and wildfire's defaults profiles"): and Evolution Readiness's.
  // Plan 030 BR (named edit; was "... there, never on the Lab", with the Lab expected false): the owner, 2026-12-11, "Yes,
  // add the notebook to the Lab's profile"; every profile now adds it.
  it("is in flood's, wildfire's, Evolution Readiness's and the Lab's defaults profiles: the profile adds it in each", () => {
    for (const [sim, pairs] of Object.entries(DEFAULTS_PROFILE)) {
      const flood = sim === "flooding-model" || sim === "wildfire-model" || sim === "evolution-readiness" || sim === "lab";
      expect(pairs.map(([k]) => k).includes(NOTEBOOK_PARAM), sim).toBe(flood);
      expect(notebookOn(mergeDefaults("?page=a2p1", sim, { on: true, source: "build" }).search), sim).toBe(flood);
    }
  });
});

describe("without the switch: the page is byte-identical", () => {
  for (const search of ["", "?sim=flooding-model&page=a2p1", "?sim=flooding-model&page=a2p1&drafts=1&defaults=on", "?sim=lab&page=a2p5&notebook=0&drafts=1", "?notebook=true&drafts=1"]) {
    it(`"${search}": null; the document's bytes, the head and the debug handle unchanged`, () => {
      const p = page();
      const before = document.documentElement.outerHTML;
      const keys = Object.keys(p.debug).sort();
      expect(mountNotebook({ column: p.column, claims: p.claims, shelf: p.shelf, search, debug: p.debug })).toBeNull();
      expect(document.documentElement.outerHTML).toBe(before);
      expect(document.getElementById(NOTEBOOK_STYLE_ID)).toBeNull();
      expect(Object.keys(p.debug).sort()).toEqual(keys);
    });
  }
});

describe("the words: approved; a draft row would still be refused", () => {
  it("every row is approved (the owner, 2026-12-08): shown with notebook=1 alone, unmarked", () => {
    // was: every row "draft", the tabs "Claims" and "Runs".
    // Plan 020, RN1: the run cards' draft rows (W-NB-rc-*, features/run-cards.ts) share the table; the notebook reads only these four.
    // Plan 031 unit N (named edit): the owner's capitals and the third tab (plan 031 "Wording the owner gave"); the
    // other plan-031 rows (W-NB-make-claim ... W-NB-pick-sign) are read by the claim cards and the family, not here.
    expect(NOTEBOOK_WORDS.filter((r) => ["W-NB-tab-questions", "W-NB-tab-claims", "W-NB-tab-runs", "W-NB-expand", "W-NB-collapse"].includes(r.id)).map((r) => [r.id, r.status, r.text])).toEqual([
      ["W-NB-tab-claims", "approved", "My Claims"],
      ["W-NB-tab-runs", "approved", "My Runs"],
      ["W-NB-expand", "approved", "Open the notebook wide"],
      ["W-NB-collapse", "approved", "Put the notebook back at the side"],
      ["W-NB-tab-questions", "approved", "My Questions"],
    ]);
    expect(notebookWords("?notebook=1")).toEqual({
      words: {
        "W-NB-tab-questions": { text: "My Questions", draft: false },
        "W-NB-tab-claims": { text: "My Claims", draft: false },
        "W-NB-tab-runs": { text: "My Runs", draft: false },
        "W-NB-expand": { text: "Open the notebook wide", draft: false },
        "W-NB-collapse": { text: "Put the notebook back at the side", draft: false },
      },
    });
  });
  it("draft rows (synthetic): without drafts=1 the words are refused with the row ids; with it, marked", () => {
    const w = notebookWords("?notebook=1", DRAFT_ROWS);
    // Plan 031 unit N (named edit): the third tab's row is read too; the capitals.
    expect(w).toEqual({ refused: "notebook=1 is refused: its words (W-NB-tab-questions, W-NB-tab-claims, W-NB-tab-runs, W-NB-expand, W-NB-collapse) are proposed, not approved (shown only with drafts=1)" });
    expect(notebookWords("?notebook=1&drafts=1", DRAFT_ROWS)).toEqual({
      words: {
        "W-NB-tab-questions": { text: "My Questions", draft: true },
        "W-NB-tab-claims": { text: "My Claims", draft: true },
        "W-NB-tab-runs": { text: "My Runs", draft: true },
        "W-NB-expand": { text: "Open the notebook wide", draft: true },
        "W-NB-collapse": { text: "Put the notebook back at the side", draft: true },
      },
    });
  });
  it("an approved row is shown without drafts=1, unmarked", () => {
    const rows = NOTEBOOK_WORDS.map((r) => ({ ...r, status: "approved" as const }));
    const w = notebookWords("?notebook=1", rows);
    expect("words" in w && w.words["W-NB-tab-runs"]).toEqual({ text: "My Runs", draft: false }); // plan 031: was "My runs"
  });
  it("draft rows (synthetic), notebook=1 without drafts=1: null, the reason on the debug handle, the page's bytes unchanged", () => {
    const p = page();
    const before = document.documentElement.outerHTML;
    expect(mountNotebook({ column: p.column, claims: p.claims, shelf: p.shelf, search: "?notebook=1", debug: p.debug, rows: DRAFT_ROWS })).toBeNull();
    expect(document.documentElement.outerHTML).toBe(before);
    expect(p.debug.notebookRefused).toMatch(/^notebook=1 is refused: its words/);
  });
  it("draft rows (synthetic) with drafts=1: mounted, the tab names and the label marked [draft]", () => {
    const p = page();
    mountNotebook({ column: p.column, claims: p.claims, shelf: p.shelf, search: `${ON}&drafts=1`, rows: DRAFT_ROWS });
    const claimsTab = document.querySelector<HTMLButtonElement>('[data-testid="notebook-tab-claims"]')!;
    expect([claimsTab.textContent, claimsTab.dataset.wording]).toEqual(["My Claims [draft]", "draft"]); // plan 031: was "My claims [draft]"
    expect(document.querySelector('[data-testid="notebook-expand"]')!.getAttribute("aria-label")).toBe("Open the notebook wide [draft]");
  });
  it("no shelf: refused, nothing moved", () => {
    const p = page();
    const before = document.documentElement.outerHTML;
    expect(mountNotebook({ column: p.column, claims: p.claims, shelf: null, search: ON, debug: p.debug })).toBeNull();
    expect(document.documentElement.outerHTML).toBe(before);
    expect(p.debug.notebookRefused).toBe("notebook=1 is refused: this page has no saved-runs shelf for the Runs tab");
  });
});

describe("with the switch: the column re-homed", () => {
  it("the same elements move into the tabs; test ids kept; the save row and status in the footer; the style once", () => {
    const p = page();
    const ids = [...document.querySelectorAll("[data-testid]")].map((e) => e.getAttribute("data-testid")).sort();
    const textarea = p.claims.querySelector("textarea")!;
    const saveRow = p.shelf.querySelector('[data-testid="saved-runs-save"]')!;
    const nb = mountNotebook({ column: p.column, claims: p.claims, shelf: p.shelf, search: ON, debug: p.debug })!;
    expect(nb).not.toBeNull();
    // Every test id still there, each once; the notebook's own added.
    const after = [...document.querySelectorAll("[data-testid]")].map((e) => e.getAttribute("data-testid"));
    for (const id of ids) expect(after.filter((x) => x === id).length, String(id)).toBe(ids.filter((x) => x === id).length);
    // Plan 031 unit N (named edit): and the third tab and its panel.
    expect(after).toEqual(expect.arrayContaining(["notebook", "notebook-tab-questions", "notebook-tab-claims", "notebook-tab-runs", "notebook-expand", "notebook-questions", "notebook-claims", "notebook-runs", "notebook-runs-tools", "notebook-footer"]));
    // Moved, not copied.
    expect(p.claims.querySelector("textarea")).toBe(textarea);
    expect(p.claims.parentElement!.dataset.testid).toBe("notebook-claims");
    expect(p.shelf.parentElement!.dataset.testid).toBe("notebook-runs");
    expect(saveRow.parentElement!.dataset.testid).toBe("notebook-footer");
    expect(document.querySelector('[data-testid="notebook-footer"] > [data-testid="saved-runs-status"]')).not.toBeNull();
    expect([...p.column.children].map((c) => c.getAttribute("data-testid"))).toEqual(["notebook"]);
    // The tab names and the control's label, approved: unmarked (was "Claims [draft]", "Runs [draft]", data-wording="draft").
    const claimsTab = document.querySelector<HTMLButtonElement>('[data-testid="notebook-tab-claims"]')!;
    // Plan 031 unit N (named edit): the owner's capitals and the order My Questions, My Claims, My Runs.
    expect(claimsTab.textContent).toBe("My Claims");
    expect(claimsTab.dataset.wording).toBeUndefined();
    expect(document.querySelector('[data-testid="notebook-tab-runs"]')!.textContent).toBe("My Runs");
    expect([...document.querySelectorAll('[data-testid="notebook-tabs"] > [role="tab"]')].map((t) => t.textContent)).toEqual(["My Questions", "My Claims", "My Runs"]);
    const expand = document.querySelector<HTMLButtonElement>('[data-testid="notebook-expand"]')!;
    expect(expand.textContent).toBe("");
    expect(expand.getAttribute("aria-label")).toBe("Open the notebook wide"); // was "Open the notebook wide [draft]"
    expect(expand.dataset.wording).toBeUndefined();
    // The style and the font, injected once.
    const style = document.getElementById(NOTEBOOK_STYLE_ID)!;
    expect(style.textContent).toContain(`url("${NOTEBOOK_FONT_URL}")`);
    expect(NOTEBOOK_FONT_URL).toMatch(/fonts\/patrick-hand\/PatrickHand-Regular\.ttf$/);
    mountNotebook({ column: p.column, claims: p.claims, shelf: p.shelf, search: ON });
    expect(document.querySelectorAll(`#${NOTEBOOK_STYLE_ID}`)).toHaveLength(1);
    expect(nb.status()).toEqual({ tab: "claims", wide: false });
  });

  it("tabs: a click, the arrows, Home and End; one panel shown at a time", () => {
    const p = page();
    const nb = mountNotebook({ column: p.column, claims: p.claims, shelf: p.shelf, search: ON, debug: p.debug })!;
    const claimsTab = document.querySelector<HTMLButtonElement>('[data-testid="notebook-tab-claims"]')!;
    const runsTab = document.querySelector<HTMLButtonElement>('[data-testid="notebook-tab-runs"]')!;
    const claims = document.querySelector<HTMLElement>('[data-testid="notebook-claims"]')!;
    const runs = document.querySelector<HTMLElement>('[data-testid="notebook-runs"]')!;
    expect([claims.hidden, runs.hidden, claimsTab.getAttribute("aria-selected"), runsTab.tabIndex]).toEqual([false, true, "true", -1]);
    runsTab.click();
    expect([nb.tab(), claims.hidden, runs.hidden, runsTab.getAttribute("aria-selected"), runsTab.tabIndex]).toEqual(["runs", true, false, "true", 0]);
    // Plan 031 unit N (named edit): three tabs in the order My Questions, My Claims, My Runs; the arrows wrap through
    // all three; Home is My Questions. Was: two tabs (ArrowRight from Runs gave Claims; Home gave Claims).
    const questionsTab = document.querySelector<HTMLButtonElement>('[data-testid="notebook-tab-questions"]')!;
    expect(key(runsTab, "ArrowRight").defaultPrevented).toBe(true);
    expect(nb.tab()).toBe("questions");
    expect(document.activeElement).toBe(questionsTab);
    key(questionsTab, "ArrowRight");
    expect(nb.tab()).toBe("claims");
    expect(document.activeElement).toBe(claimsTab);
    key(claimsTab, "ArrowLeft");
    expect(nb.tab()).toBe("questions");
    key(questionsTab, "ArrowLeft");
    expect(nb.tab()).toBe("runs");
    key(runsTab, "Home");
    expect(nb.tab()).toBe("questions");
    key(questionsTab, "End");
    expect(nb.tab()).toBe("runs");
    expect((p.debug.notebook as { status(): unknown }).status()).toEqual({ tab: "runs", wide: false });
  });

  it("the drawer: the control opens and closes it; Esc closes it and returns focus; not while a dialog is open", () => {
    const p = page();
    const nb = mountNotebook({ column: p.column, claims: p.claims, shelf: p.shelf, search: ON })!;
    const expand = document.querySelector<HTMLButtonElement>('[data-testid="notebook-expand"]')!;
    const tools = document.querySelector<HTMLElement>('[data-testid="notebook-runs-tools"]')!;
    const frame = document.querySelector("iframe")!;
    expect([p.column.dataset.notebook, expand.getAttribute("aria-expanded"), tools.hidden]).toEqual(["side", "false", true]);
    expand.click();
    expect([nb.wide(), p.column.dataset.notebook, expand.getAttribute("aria-expanded"), expand.getAttribute("aria-label"), tools.hidden]).toEqual([true, "wide", "true", "Put the notebook back at the side", false]); // was "... [draft]"
    // The simulation's frame is the same element, in its slot.
    expect(document.querySelector("iframe")).toBe(frame);
    expect(frame.parentElement!.dataset.testid).toBe("sim-slot");
    expand.click();
    expect(nb.wide()).toBe(false);
    expand.click();
    // Esc while a modal dialog is open is the dialog's.
    const dialog = document.createElement("dialog");
    dialog.setAttribute("open", "");
    document.body.append(dialog);
    key(document.body, "Escape");
    expect(nb.wide()).toBe(true);
    dialog.remove();
    key(document.body, "Escape");
    expect(nb.wide()).toBe(false);
    expect(document.activeElement).toBe(expand);
    // Esc at the side does nothing.
    key(document.body, "Escape");
    expect(nb.wide()).toBe(false);
  });

  it("a save switches to Runs; Replay puts the drawer back; something new in the Claims region switches back to Claims", async () => {
    const p = page();
    const nb = mountNotebook({ column: p.column, claims: p.claims, shelf: p.shelf, search: ON })!;
    document.querySelector<HTMLButtonElement>('[data-testid="saved-runs-save-run"]')!.click();
    expect(nb.tab()).toBe("runs");
    nb.setWide(true);
    document.querySelector<HTMLButtonElement>('[data-testid="saved-card-replay"]')!.click();
    expect(nb.wide()).toBe(false);
    const card = document.createElement("section");
    card.dataset.testid = "statement-card";
    p.claims.prepend(card);
    await new Promise((r) => setTimeout(r, 0));
    expect(nb.tab()).toBe("claims");
    // While Claims is open, a change there does nothing to the tab.
    p.claims.append(document.createElement("div"));
    await new Promise((r) => setTimeout(r, 0));
    expect(nb.tab()).toBe("claims");
  });
});
