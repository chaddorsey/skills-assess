// @vitest-environment jsdom
// Plan 021, unit OX9 ("Test this" on pushed cards; docs/completion/021-OX9.md): the words (all or nothing), the button
// on an answered statement card only, the new "I think" card it opens in "My claims" (empty box, focused, the
// statement's words read only beside it), what Save and Cancel write, and that nothing changes without the words.
// Also FD1's fading with a "Test this" card (engine/external/flood-fade.ts, unchanged): `from` alone covers nothing.
import { CLAIM_TEST_WORDS, FLOOD_STATEMENTS, type EvidenceEntry, type StatementPosedEntry, type ThinkingEntry, type ThinkingStarter } from "@hazbot/contracts";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createRecord, type EvidenceRecord } from "../evidence/record";
import { createMemoryStore } from "../evidence/store";
import { planTestClaim } from "../evidence/claims";
import { floodRunLifecycle } from "../sims/flooding-model/run-lifecycle";
import { createSurface } from "../surface";
import { SIMS } from "../sims/index";
import { coveredClaims } from "../engine/external/flood-fade";
import { mountFloodWords } from "./flood-words";
import { CLAIM_TEST_WORD_IDS, claimTestWords, mountClaimTest } from "./claim-test";
import { createStatementCard, opinionDraft, posingDraft, wonderDraft, type StatementCard } from "./statement";

const ON = "?sim=flooding-model&page=a2p1&facts=1&attach=1&notebook=1&drafts=1";
const ROW = FLOOD_STATEMENTS.find((r) => r.id === "ST-F-026")!;

let t = 90_000;
let app: HTMLElement;
let dock: HTMLElement;
let record: EvidenceRecord;
beforeEach(() => {
  document.head.replaceChildren();
  document.body.replaceChildren();
  app = document.createElement("div");
  dock = document.createElement("div");
  document.body.append(app, dock);
  record = createRecord({ store: createMemoryStore([], "flooding-model"), now: () => ++t, sessionId: "ox9", runLifecycle: floodRunLifecycle });
  record.setRung("a2p1");
});
const q = <E extends Element = HTMLElement>(sel: string, root: ParentNode = document): E | null => root.querySelector<E>(sel);
const tid = <E extends Element = HTMLElement>(id: string, root: ParentNode = document): E | null => q<E>(`[data-testid="${id}"]`, root);
const thinking = (): ThinkingEntry[] => record.entries().filter((e): e is ThinkingEntry => e.kind === "thinking");

// Flood's words box with the claim cards (as main.ts mounts them), the statement card in a dock, and "Test this".
const mount = (search = ON) => {
  const debug: Record<string, unknown> = {};
  const words = mountFloodWords({ sim: SIMS["flooding-model"] as never, surface: createSurface(app), debug: debug as never }, record, "a2p1", search)!;
  const card: StatementCard = createStatementCard(dock, record, FLOOD_STATEMENTS);
  const notebook = { show: vi.fn() };
  const test = words.cards ? mountClaimTest({ search, card, cards: words.cards, notebook, debug }) : null;
  return { words, card, notebook, test, debug };
};
const wonder = (): void => {
  tid<HTMLButtonElement>("statement-wonder")!.click();
  for (const k of ["if", "then", "will", "because"]) tid<HTMLInputElement>(`statement-frame-${k}`)!.value = "x";
  tid<HTMLButtonElement>("statement-save-prediction")!.click();
};

describe("the words (rows W-CT-*)", () => {
  // Named edit (plan 020, "Owner's decisions review, round 3 (2026-12-09, verbatim)", item W-CT: W-CT-test,
  // W-CT-prompt, W-CT-from, W-CT-save and W-CT-cancel approved as drafted): the five rows are approved, so every word is
  // shown unmarked with or without drafts=1 (was: all draft, refused without drafts=1, marked with it). The all-or-nothing
  // refusal is still checked, on the same rows with one made a draft again.
  it("five rows, all approved; every word shown unmarked with or without drafts=1; a draft row is still refused without drafts=1, naming it", () => {
    expect(CLAIM_TEST_WORDS.map((r) => r.id)).toEqual([...CLAIM_TEST_WORD_IDS]);
    for (const r of CLAIM_TEST_WORDS) expect(r.status, r.id).toBe("approved");
    for (const search of ["?notebook=1", "?notebook=1&drafts=1"]) {
      const got = claimTestWords(search);
      expect("words" in got && got.words["W-CT-test"], search).toEqual({ text: "Test this", draft: false });
      expect("words" in got && got.words["W-CT-prompt"], search).toEqual({ text: "Put this idea in your own words", draft: false });
      expect("words" in got && got.words["W-CT-from"], search).toEqual({ text: "The card said:", draft: false });
      expect("words" in got && got.words["W-CT-save"], search).toEqual({ text: "Save", draft: false });
      expect("words" in got && got.words["W-CT-cancel"], search).toEqual({ text: "Cancel", draft: false });
    }
    const oneDraft = CLAIM_TEST_WORDS.map((r) => (r.id === "W-CT-from" ? { ...r, status: "draft" as const } : r));
    const off = claimTestWords("?notebook=1", oneDraft);
    expect("refused" in off && off.refused).toBe("Test this is not offered: its words (W-CT-from) are proposed, not approved (shown only with drafts=1)");
  });
});

describe('"Test this" on the statement card', () => {
  // Named edit (plan 020, round 3, item W-CT approved as drafted): the button's words are unmarked (was: "Test this
  // [draft]" and data-wording="draft").
  it("shown only once the card is answered (Wonder here), beside Close, unmarked; hidden while the frame is open", () => {
    const { card } = mount();
    card.pose("ST-F-026");
    const b = tid<HTMLButtonElement>("statement-test")!;
    expect(b.hidden).toBe(true);
    // Plan 031 unit H (H1, named edit): in the notebook's card flow Wonder is written at once, with no frame (was: the
    // frame opened, the button hidden while it was open, then the frame filled in).
    tid<HTMLButtonElement>("statement-wonder")!.click();
    expect(tid("statement-frame")!.hidden).toBe(true);
    expect(b.hidden).toBe(false);
    // Plan 031 iteration 2 (I2-N1; named edit): "Test this claim" (the owner's words), then the small "Dismiss"; Close
    // is hidden. Was "Test this", beside Close.
    expect(b.textContent).toBe("Test this claim");
    expect(b.dataset.wording).toBeUndefined();
    expect(b.nextElementSibling).toBe(tid("statement-dismiss"));
    expect(tid("statement-close")!.hidden).toBe(true);
  });

  it("any answer counts: the opinion answer too", () => {
    const { card } = mount();
    card.pose("ST-F-026", null, ["agree", "disagree", "wonder", "opinion"]);
    tid<HTMLButtonElement>("statement-opinion")!.click();
    expect(tid<HTMLButtonElement>("statement-test")!.hidden).toBe(false);
  });

  it("a reloaded record: an answered posing is not brought back, so nothing is offered until the next posing is answered", () => {
    const p = record.append(posingDraft(ROW)) as StatementPosedEntry;
    record.append(opinionDraft(p));
    mount();
    expect(tid("statement-card")).toBeNull();
  });

  // Named edit (plan 020, round 3, item W-CT approved as drafted): the W-CT rows are approved, so drafts=1 no longer
  // withholds "Test this" (was: "without the W-CT words (no drafts=1) nothing is offered"). The switch-off check is kept
  // on the switch that still withholds it: without notebook=1 there are no claim cards, nothing is offered, and the card's
  // DOM is exactly a card never offered it. A W-CT row made a draft again still refuses it (claimTestRefused).
  it("without drafts=1 Test this is offered, unmarked; without notebook=1 nothing is offered and the card's DOM is exactly a card never offered it", () => {
    {
      const m = mount("?sim=flooding-model&page=a2p1&facts=1&attach=1&notebook=1");
      expect(m.test).not.toBeNull();
      expect(m.debug.claimTestRefused).toBeUndefined();
      m.card.pose("ST-F-026");
      wonder();
      expect(tid("statement-test")!.textContent).toBe("Test this claim"); // plan 031 iteration 2: was "Test this"
      expect(tid("statement-test")!.dataset.wording).toBeUndefined();
      // A W-CT row made a draft again: refused, with nothing offered.
      const debug2: Record<string, unknown> = {};
      const draftRows = CLAIM_TEST_WORDS.map((r) => (r.id === "W-CT-save" ? { ...r, status: "draft" as const } : r));
      expect(mountClaimTest({ search: "?notebook=1", card: m.card, cards: m.words.cards!, notebook: null, debug: debug2, rows: draftRows })).toBeNull();
      expect(debug2.claimTestRefused).toMatch(/^Test this is not offered/);
      app.replaceChildren();
      dock.replaceChildren();
    }
    const search = "?sim=flooding-model&page=a2p1&facts=1&attach=1";
    const { card, test } = mount(search);
    expect(test).toBeNull();
    card.pose("ST-F-026");
    wonder();
    expect(tid("statement-test")).toBeNull();
    const refused = dock.innerHTML;
    // The same posing and answer on a card never offered it, and on one offered it and then withdrawn: identical DOM.
    const html = (offer: boolean): string => {
      const host = document.createElement("div");
      document.body.append(host);
      const r2 = createRecord({ store: createMemoryStore([], "flooding-model"), now: () => ++t, sessionId: "ox9b", runLifecycle: floodRunLifecycle });
      r2.setRung("a2p1");
      const c = createStatementCard(host, r2, FLOOD_STATEMENTS);
      if (offer) c.offerTest!({ label: { text: "Test this", draft: true }, onTest: () => {} });
      c.pose("ST-F-026");
      host.querySelector<HTMLButtonElement>('[data-testid="statement-wonder"]')!.click();
      for (const k of ["if", "then", "will", "because"]) host.querySelector<HTMLInputElement>(`[data-testid="statement-frame-${k}"]`)!.value = "x";
      host.querySelector<HTMLButtonElement>('[data-testid="statement-save-prediction"]')!.click();
      if (offer) {
        expect(host.querySelector('[data-testid="statement-test"]')).not.toBeNull();
        c.offerTest!(null);
      }
      const out = host.innerHTML;
      host.remove();
      return out;
    };
    expect(html(true)).toBe(html(false));
    expect(html(false).replace(/statement-card-\d+/g, "")).toBe(refused.replace(/statement-card-\d+/g, ""));
  });
});

// Plan 031 iteration 2 (I2-N1, I2-N2; named edit): the separate "I think" card OX9 opened is retired (the owner: "I got
// two cards ... The former is correct"). "Test this claim" keeps the statement pinned and puts the card away; "Dismiss"
// discards the pin and puts the card away. Was: four tests of the card (open, Save, Cancel, replace).
describe('"Test this claim" and "Dismiss"', () => {
  const answered = () => {
    const m = mount();
    m.card.pose("ST-F-026");
    wonder();
    return m;
  };
  it("Test this claim: My Claims opens on the pinned statement; the card goes; no second card; nothing more written", async () => {
    const { notebook, test, words } = answered();
    await Promise.resolve();
    await Promise.resolve();
    const before = record.entries().length;
    tid<HTMLButtonElement>("statement-test")!.click();
    expect(notebook.show).toHaveBeenCalledWith("claims");
    expect(tid("statement-card")).toBeNull();
    expect(tid("claim-test-card")).toBeNull();
    expect(record.entries().length).toBe(before);
    expect(words.cards!.status().pinned).toEqual(["claim-1"]);
    expect(test!.status()).toEqual({ offered: true, testing: null });
    expect(JSON.stringify(thinking())).not.toContain(ROW.words);
  });
  it("Dismiss: the pin is discarded (a removed version); the card goes", async () => {
    const { words } = answered();
    await Promise.resolve();
    await Promise.resolve();
    tid<HTMLButtonElement>("statement-dismiss")!.click();
    expect(tid("statement-card")).toBeNull();
    expect(thinking().map((e) => [e.version, e.removed ?? null])).toEqual([
      [1, null],
      [2, true],
    ]);
    expect(words.cards!.status()).toMatchObject({ pinned: [], discarded: ["claim-1"] });
  });
});

describe("FD1's fading with a Test this card (flood-fade.ts unchanged)", () => {
  const RAIN_UP: ThinkingStarter = { variable: "rain-amount", outcome: "flooded-area", direction: "increase" };
  const answered = (): void => {
    const p = record.append(posingDraft(ROW)) as StatementPosedEntry;
    record.append(wonderDraft(p, "x"));
  };
  it("from: ST-F-026 alone covers nothing (the card carries no starter)", () => {
    answered();
    record.append(planTestClaim(record.entries(), { text: "More rain, more flood.", from: "ST-F-026" })!);
    expect([...coveredClaims(record.entries())]).toEqual([]);
  });
  it("an I think from ST-F-026 that carries the matching starter covers ST-F-026, by the starter (FD1's rule)", () => {
    answered();
    const d = { ...planTestClaim(record.entries(), { text: "More rain, more flood.", from: "ST-F-026" })!, starter: RAIN_UP };
    record.append(d);
    expect([...coveredClaims(record.entries())]).toEqual(["ST-F-026"]);
  });
  it("an opposite starter keeps the push, from or not", () => {
    answered();
    const d = { ...planTestClaim(record.entries(), { text: "Less.", from: "ST-F-026" })!, starter: { ...RAIN_UP, direction: "decrease" } };
    record.append(d);
    expect([...coveredClaims(record.entries())]).toEqual([]);
  });
});

export type { EvidenceEntry };
