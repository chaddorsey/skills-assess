// @vitest-environment jsdom
// Plan 031 iteration 3, unit F (docs/plans/2026-12-14-031-feat-pinned-claims-and-tour-refinement-plan.md, "iteration 3",
// I3-F1 .. I3-F7; docs/completion/031-F.md): the first-time flow end to end on flood a1p7 through the page's REAL mounts:
// the flood card with its intro poser (mountFloodStatement), the claim cards with unit N's anchors (mountFloodWords,
// notebook=1, question=1), the situations chooser with the intro presenter and its first-time flow (mountFloodChooser,
// situations=1, intro=1), driven live on a synthetic a1p7 record under vi's fake clock. A gate records every action as
// the page's dispatcher does. The shelf is not mounted (main.ts mounts it): its "Save this run" is stood in for by one
// enabled button carrying the shelf's test id and unit N's anchor `runs:save`; a save is the `saved` entry the shelf
// appends. The storyboard's toggle is stood in for the same way (`storyboard:open`, aria-expanded).
import { FLOOD_STATEMENTS, INTRO_STATEMENTS, type ActionRequest, type SavedEntry } from "@hazbot/contracts";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { EvidenceRecord } from "../evidence/record";
import { introHasClaim } from "../evidence/intro-sequence";
import { itemOf, NOT_REPRODUCIBLE_BEFORE_REPLAY } from "../evidence/saved";
import { recordSignPick } from "../evidence/sign-pick";
import { HEAVY_LONG, LiveRecord, curveSeries } from "../engine/external/flood-situations.testkit";
import { floodAdapter } from "../sims/flooding-model/adapter";
import { createSurface } from "../surface";
import type { Actions } from "./actions";
import { introFlowPending, mountFloodChooser } from "./engine";
import { storyboardOpenedKey } from "./first-flow";
import { mountFloodStatement } from "./flood-statement";
import { mountFloodWords } from "./flood-words";
import type { StatementFamily } from "./statement";

const PAGE = "a1p7";
const LONG = curveSeries(HEAVY_LONG, 337);
const BASE = "?sim=flooding-model&page=a1p7&claims=1&statements=1&facts=1&tiers=1&situations=1&family=1&triads=1&ask=1&notebook=1&question=1";
const INTRO = `${BASE}&intro=1`;
const IF5 = ["ST-FI-001", "ST-FI-003", "ST-F-009"];
const introWords = (id: string) => INTRO_STATEMENTS.find((s) => s.id === id)!.words;
// The sign the walks pick: ST-F-009 (IF-5's third sign, the rabbit's; FALSE in the model; its intro hold lifted, so the
// page's Long storm shows it). NOT ST-FI-001: a pick of an intro-only statement (ST-FI-*, ST-WI-*) pins nothing today,
// because evidence/claims.ts planPinStatement takes only STATEMENT_FROM_IDS (unit N's code; recorded in
// docs/completion/031-F.md and row F-intro-only-pin). Disagree with ST-F-009 citing the saved run: that run discounts
// it, so it qualifies (I3-F4: "contradicts the claim (if disagree)").
const PICK = "ST-F-009";
const pickWords = () => FLOOD_STATEMENTS.find((s) => s.id === PICK)!.words;
function pick(p: { r: LiveRecord }, response: "agree" | "disagree"): void {
  const shownSeq = p.r.entries().filter((e) => e.kind === "action-dispatched" && e.action.type === "showSigns").at(-1)!.seq;
  recordSignPick(p.r.record, { sibling: "rabbit", slot: 2, idea: PICK, text: pickWords(), shownSeq });
  const card = document.querySelector<HTMLElement>('[data-testid="statement-card"]')!;
  card.querySelector<HTMLButtonElement>(`[data-testid="statement-${response}"]`)!.click();
  const select = card.querySelector<HTMLSelectElement>('[data-testid="statement-run"]')!;
  select.value = [...select.options].map((o) => o.value).filter((v) => v !== "").at(-1)!;
  select.dispatchEvent(new Event("change"));
  card.querySelector<HTMLButtonElement>('[data-testid="statement-use-run"]')!.click();
}

function gate(record: EvidenceRecord) {
  const requests: ActionRequest[] = [];
  const dispatch = (request: ActionRequest) => {
    requests.push(request);
    const e = record.append({ kind: "action-dispatched", source: request.source, action: request.action } as never);
    const out = Promise.resolve({ ok: true as const, seq: e.seq });
    return { accepted: out, completed: out };
  };
  return { requests, dispatch, actions: { record, dispatcher: { dispatch } } as unknown as Pick<Actions, "record" | "dispatcher"> };
}
const flush = async () => {
  for (let i = 0; i < 30; i++) await Promise.resolve();
};

let app: HTMLElement;
let toggle: HTMLButtonElement;
beforeEach(() => {
  document.body.replaceChildren();
  localStorage.clear();
  app = document.createElement("div");
  document.body.append(app);
  const save = document.createElement("button");
  save.dataset.testid = "saved-runs-save-run";
  save.dataset.anchor = "runs:save";
  document.body.append(save);
  toggle = document.createElement("button");
  toggle.dataset.testid = "storyboard-toggle";
  toggle.dataset.anchor = "storyboard:open";
  toggle.setAttribute("aria-expanded", "false");
  toggle.addEventListener("click", () => toggle.setAttribute("aria-expanded", String(toggle.getAttribute("aria-expanded") !== "true")));
  document.body.append(toggle);
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
});
afterEach(() => vi.useRealTimers());

function page(search: string, o: { readonly busy?: () => boolean; readonly record?: LiveRecord } = {}) {
  const r = o.record ?? new LiveRecord(PAGE, "f031");
  const clock = r as unknown as { t: number };
  vi.setSystemTime(clock.t);
  const ctx = { sim: floodAdapter as never, surface: createSurface(app), debug: {} as Record<string, any> as never };
  const g = gate(r.record);
  const card = mountFloodStatement(ctx, r.record, PAGE, search, { siblings: ["chick", "crocodile", "rabbit"], dispatch: g.dispatch } as StatementFamily);
  const words = mountFloodWords(ctx, r.record, PAGE, search);
  // The central question's band (features/question.ts), where a posted claim's pill goes.
  const band = document.createElement("section");
  const slot = document.createElement("div");
  slot.dataset.testid = "cq-attached";
  band.append(slot);
  document.body.append(band);
  words?.cards?.bindQuestion(band);
  const chooser = mountFloodChooser(ctx, g.actions, PAGE, search, card, null, null, null, o.busy)!;
  const sync = () => vi.setSystemTime(clock.t);
  const quiet = async (ms: number) => {
    sync();
    for (let k = 0; k < ms / 1000; k++) {
      vi.advanceTimersByTime(1000);
      await flush();
    }
    clock.t = Date.now();
  };
  const debug = ctx.debug as Record<string, any>;
  const decisions = (): string[] => (debug.floodChooser.decisions() as { decisionKey: string; outcome: string; why: string | null }[]).map((d) => `${d.decisionKey} ${d.outcome}${d.why ? `: ${d.why}` : ""}`);
  const starts = () => r.entries().filter((e) => e.kind === "student-event" && e.name === "SimulationStarted").map((e) => e.seq);
  const closes = () => r.entries().filter((e) => e.kind === "student-event" && e.name === "SimulationEnded").map((e) => e.seq);
  const save = (startedSeq: number): SavedEntry => {
    sync();
    const id = itemOf(r.entries(), startedSeq, null)!;
    return r.record.append({ kind: "saved", ...id, pieces: ["picture"], reproducible: false, reason: NOT_REPRODUCIBLE_BEFORE_REPLAY } as never) as SavedEntry;
  };
  const run = () => {
    sync();
    if (starts().length > 0) r.restart();
    r.start({ storm: 3 });
    r.ev("TimeSliderChanged", { value: 10 });
    r.end(LONG);
    sync();
  };
  // What was dispatched, as "type anchor".
  const acts = () =>
    g.requests.map((q) => {
      const a = q.action as { type: string; target?: { id?: string }; anchor?: string; name?: string };
      return `${a.type}${a.target?.id ? ` ${a.target.id}` : ""}${a.anchor ? ` ${a.anchor}` : ""}${a.name ? ` ${a.name}` : ""}`;
    });
  const pulses = () => acts().filter((a) => a.startsWith("pulse "));
  const flow = () => debug.intro.flow.status() as { need: string; step: string | null; ringing: string | null; why: string | null; celebrated: boolean; storyboardOpened: boolean; keptRuns: number };
  return { r, g, ctx, card, words, chooser, debug, decisions, starts, closes, save, run, quiet, sync, acts, pulses, flow };
}
type Page = ReturnType<typeof page>;

// Run 1, the save point, the save, the intro triad, the pick of ST-F-009 and Disagree citing the saved run.
async function toFirstClaim(p: Page): Promise<SavedEntry> {
  p.run();
  await p.quiet(30_000);
  const saved = p.save(p.starts()[0]!);
  await p.quiet(30_000);
  pick(p, "disagree");
  await p.quiet(3_000);
  return saved;
}

describe("plan 031 I3-F1: first load", () => {
  it("the pinboard is empty: no claim card, nothing pinned, the claim-making section shown", () => {
    const p = page(INTRO);
    expect(document.querySelectorAll('[data-testid="claim-card"]')).toHaveLength(0);
    expect(introHasClaim(p.r.entries())).toBe(false);
    expect(p.words?.cards?.status().section).toBe("make");
    expect(p.flow().need).toBe("done");
    p.chooser.dispose();
  });
});

describe("plan 031 I3-F2 / I3-F3: the save point after the first run, then the triad", () => {
  it("run 1 -> Save this run flashes and Hazbot points at it (look, point, ring on runs:save), whatever run 1 showed; no point at Start; the save -> IF-5's signs", async () => {
    const p = page(INTRO);
    p.run();
    await p.quiet(30_000);
    expect(p.decisions()).toContain(`R-intro-save:${p.closes()[0]} delivered`);
    const i = p.acts().indexOf("pointAt runs:save");
    expect(p.acts().slice(i - 1, i + 2)).toEqual(["lookAt runs:save", "pointAt runs:save", "pulse runs:save"]);
    expect(p.acts().some((a) => a.includes("start-stop-button"))).toBe(false);
    expect(introFlowPending(p.debug)).toBe(true); // F7: the save point is owed or held
    p.save(p.starts()[0]!);
    await p.quiet(30_000);
    const signs = p.g.requests.filter((q) => q.action.type === "showSigns").map((q) => (q.action as unknown as { signs: { idea: string }[] }).signs.map((s) => s.idea));
    expect(signs).toEqual([IF5]);
    p.chooser.dispose();
  });

  it("I3-F3: a student who already has a claim when the run is saved gets no triad, and ordinary cards do not wait for one", async () => {
    const p = page(INTRO);
    p.run();
    await p.quiet(30_000);
    // The student makes a claim in their own words first ("Make a claim", Investigate my claim).
    (document.querySelector('[data-testid="flood-words-text"]') as HTMLTextAreaElement).value = "Heavy rain floods the low streets.";
    (document.querySelector('[data-testid="flood-words-save"]') as HTMLButtonElement).click();
    expect(introHasClaim(p.r.entries())).toBe(true);
    p.save(p.starts()[0]!);
    await p.quiet(30_000);
    expect(p.g.requests.filter((q) => q.action.type === "showSigns")).toEqual([]);
    expect(p.decisions().filter((d) => /^R-intro-triad:\d+ delivered$/.test(d))).toEqual([]);
    // Not live: the next run's ordinary card is decided at its own moment.
    p.run();
    await p.quiet(30_000);
    expect(p.decisions().some((d) => /^R-card:\d+ /.test(d))).toBe(true);
    // An own-words claim has no reader: no attach guide (row F-no-reader).
    expect(p.flow().need).toBe("no-reader");
    expect(p.pulses().filter((a) => a.startsWith("pulse claim:"))).toEqual([]);
    p.chooser.dispose();
  });
});

describe("plan 031 I3-F4 / I3-F5: the guided first attach-and-post, then the celebration", () => {
  it("the five rings in order, each after the student's own act; the post -> the pill pulses and Hazbot celebrates; F7 pending throughout, then not", async () => {
    const p = page(INTRO);
    const saved = await toFirstClaim(p);
    // The pick pinned ST-F-009 (unit N, N8) and the answer gave it a stance (Disagree); the saved run 1 discounts it.
    expect(p.flow().need).toBe("guide");
    expect(introFlowPending(p.debug)).toBe(true);
    await p.quiet(2_000);
    expect(p.pulses().at(-1)).toBe("pulse claim:attach-open");
    expect(p.acts().slice(-3)).toEqual(["lookAt claim:attach-open", "pointAt claim:attach-open", "pulse claim:attach-open"]);
    expect(p.acts().some((a) => a.startsWith("say") || a.startsWith("setPrompt"))).toBe(false);
    // Nothing more until the student acts (the ring stays; Hazbot goes home after the hold).
    await p.quiet(15_000);
    expect(p.pulses().at(-1)).toBe("pulse claim:attach-open");
    expect(p.acts().at(-1)).toBe("goHome");
    const q = (a: string) => document.querySelector<HTMLElement>(`[data-testid="claim-card"][data-claim="claim-1"] [data-anchor="${a}"]`)!;
    q("claim:attach-open").click();
    await p.quiet(2_000);
    expect(p.pulses().at(-1)).toBe("pulse claim:runs-box");
    const box = document.querySelector<HTMLSelectElement>(`[data-testid="claim-1-picker-run"]`)!;
    // Plan 031 unit H (H2, named edit): the run pulldown of the pulldown-add chooser (was: the run's checkbox).
    box.value = saved.item;
    box.dispatchEvent(new Event("change", { bubbles: true }));
    await p.quiet(2_000);
    expect(p.pulses().at(-1)).toBe("pulse claim:run-choose");
    const stance = q("claim:run-choose") as HTMLSelectElement;
    stance.value = "against";
    stance.dispatchEvent(new Event("change", { bubbles: true }));
    await p.quiet(2_000);
    expect(p.pulses().at(-1)).toBe("pulse claim:attach");
    q("claim:attach").click();
    await p.quiet(2_000);
    expect(p.pulses().at(-1)).toBe("pulse claim:post");
    // Each next ring cleared the one before.
    const claimPulses = p.pulses().filter((a) => a.startsWith("pulse claim:"));
    expect(claimPulses).toEqual(["pulse claim:attach-open", "pulse claim:runs-box", "pulse claim:run-choose", "pulse claim:attach", "pulse claim:post"]);
    const before = p.acts().length;
    q("claim:post").click();
    await p.quiet(2_000);
    expect(p.acts().slice(before)).toEqual(["clearPulse", "lookAt claim:posted-pill", "pulse claim:posted-pill", "emote celebrate", "emote react-positive", "emote celebrate"]);
    expect(introFlowPending(p.debug)).toBe(true);
    await p.quiet(12_000);
    expect(p.acts().slice(-2)).toEqual(["clearPulse", "goHome"]);
    expect(p.flow().need).toBe("done");
    expect(introFlowPending(p.debug)).toBe(false);
    p.chooser.dispose();
  });

  it("steps the student already did are skipped (open + check at once -> the next ring is the choose… pulldown); nothing is rung while the page is busy", async () => {
    let busy = false;
    const p = page(INTRO, { busy: () => busy });
    const saved = await toFirstClaim(p);
    expect(p.pulses().filter((a) => a.startsWith("pulse claim:"))).toEqual(["pulse claim:attach-open"]);
    const card = document.querySelector('[data-testid="claim-card"][data-claim="claim-1"]')!;
    card.querySelector<HTMLElement>('[data-anchor="claim:attach-open"]')!.click();
    const box = document.querySelector<HTMLSelectElement>(`[data-testid="claim-1-picker-run"]`)!;
    // Plan 031 unit H (H2, named edit): the run pulldown of the pulldown-add chooser (was: the run's checkbox).
    box.value = saved.item;
    box.dispatchEvent(new Event("change", { bubbles: true }));
    await p.quiet(2_000);
    expect(p.pulses().filter((a) => a.startsWith("pulse claim:"))).toEqual(["pulse claim:attach-open", "pulse claim:run-choose"]);
    // A tour (the page busy): the student's choice is made, but the next ring waits until the page is free.
    busy = true;
    const st = card.querySelector<HTMLSelectElement>('[data-anchor="claim:run-choose"]')!;
    st.value = "against";
    st.dispatchEvent(new Event("change", { bubbles: true }));
    await p.quiet(5_000);
    expect(p.pulses().at(-1)).toBe("pulse claim:run-choose");
    expect(p.flow().why).toMatch(/busy/);
    busy = false;
    await p.quiet(2_000);
    expect(p.pulses().at(-1)).toBe("pulse claim:attach");
    p.chooser.dispose();
  });

  // Found by smoke run f031b: saving a run shows the notebook's My Runs tab, so the first claim's card was on a hidden tab
  // and the guide had nothing to ring. Now it rings the tab strip (page:notebook) until My Claims is open again.
  it("the first claim's card on a hidden notebook tab: the tab strip is rung; back on My Claims, the step's ring again", async () => {
    const p = page(INTRO);
    await toFirstClaim(p);
    await p.quiet(2_000);
    expect(p.pulses().at(-1)).toBe("pulse claim:attach-open");
    const tabs = document.createElement("div");
    tabs.dataset.testid = "notebook-tabs";
    const panel = document.createElement("div");
    panel.setAttribute("role", "tabpanel");
    app.before(tabs, panel);
    panel.append(app);
    panel.hidden = true; // the student is on My Runs
    document.dispatchEvent(new Event("click"));
    await p.quiet(2_000);
    expect(p.pulses().at(-1)).toBe("pulse page:notebook");
    panel.hidden = false; // back on My Claims
    document.dispatchEvent(new Event("click"));
    await p.quiet(2_000);
    expect(p.pulses().slice(-2)).toEqual(["pulse page:notebook", "pulse claim:attach-open"]);
    p.chooser.dispose();
  });

  it("abandoned quietly when the first claim is discarded; never for a second claim", async () => {
    const p = page(INTRO);
    await toFirstClaim(p);
    await p.quiet(2_000);
    expect(p.pulses().at(-1)).toBe("pulse claim:attach-open");
    document.querySelector<HTMLElement>('[data-testid="claim-card"][data-claim="claim-1"] [data-testid="claim-discard"]')!.click();
    await p.quiet(3_000);
    expect(p.flow().need).toBe("done");
    expect(p.acts().at(-1)).toBe("clearPulse");
    const n = p.pulses().length;
    await p.quiet(20_000);
    expect(p.pulses()).toHaveLength(n);
    p.chooser.dispose();
  });

  it("no qualifying saved run: Agree with a false statement (ST-F-009) waits for a run that supports it (none can), so nothing is rung", async () => {
    const p = page(INTRO);
    p.run();
    await p.quiet(30_000);
    p.save(p.starts()[0]!);
    await p.quiet(30_000);
    // Agree with ST-F-009, a FALSE statement: no run can support it, so the guide never starts.
    pick(p, "agree");
    await p.quiet(5_000);
    expect(p.flow().need).toBe("await-run");
    // F7: waiting for a qualifying run does not hold the Next Page point.
    expect(introFlowPending(p.debug)).toBe(false);
    p.run();
    await p.quiet(20_000);
    expect(p.pulses().filter((a) => a.startsWith("pulse claim:"))).toEqual([]);
    expect(p.debug.intro.flow.log().filter((x: { what: string }) => x.what === "save-prompt")).toEqual([]);
    p.chooser.dispose();
  });

  it("an unsaved qualifying run: Save this run is prompted once when it closes (no saved run qualified); after the save the guide starts", async () => {
    const p = page(INTRO);
    p.run();
    await p.quiet(30_000);
    // Run 1 cut at once (it shows nothing): saved, so the triad comes, chosen by the fallback (i).
    p.save(p.starts()[0]!);
    await p.quiet(30_000);
    pick(p, "disagree");
    // The student takes back the saved run (unsaved): no saved run qualifies now. The save window of run 1 is closed (the
    // stand-in "Save this run" disabled, as the shelf disables it once the next run can start).
    const saveButton = document.querySelector<HTMLButtonElement>('[data-anchor="runs:save"]')!;
    saveButton.disabled = true;
    p.r.record.append({ kind: "unsaved", item: (p.r.entries().find((e) => e.kind === "saved") as SavedEntry).item } as never);
    await p.quiet(5_000);
    expect(p.flow().need).toBe("await-run");
    const before = p.pulses().length;
    p.run();
    saveButton.disabled = false; // run 2's save window
    await p.quiet(5_000);
    expect(p.debug.intro.flow.log().filter((x: { what: string }) => x.what === "save-prompt")).toHaveLength(1);
    expect(p.pulses().slice(before)).toContain("pulse runs:save");
    p.save(p.starts()[1]!);
    await p.quiet(15_000);
    expect(p.flow().need).toBe("guide");
    expect(p.pulses().at(-1)).toBe("pulse claim:attach-open");
    p.chooser.dispose();
  });

  it("the celebration is for the first post only, and not again after a reload (read from the record)", async () => {
    const p = page(INTRO);
    const saved = await toFirstClaim(p);
    const card = () => document.querySelector('[data-testid="claim-card"][data-claim="claim-1"]')!;
    card().querySelector<HTMLElement>('[data-anchor="claim:attach-open"]')!.click();
    const box = document.querySelector<HTMLSelectElement>(`[data-testid="claim-1-picker-run"]`)!;
    // Plan 031 unit H (H2, named edit): the run pulldown of the pulldown-add chooser (was: the run's checkbox).
    box.value = saved.item;
    box.dispatchEvent(new Event("change", { bubbles: true }));
    const st = card().querySelector<HTMLSelectElement>('[data-anchor="claim:run-choose"]')!;
    st.value = "against";
    st.dispatchEvent(new Event("change", { bubbles: true }));
    card().querySelector<HTMLElement>('[data-anchor="claim:attach"]')!.click();
    card().querySelector<HTMLElement>('[data-anchor="claim:post"]')!.click();
    await p.quiet(15_000);
    expect(p.acts().filter((a) => a === "emote celebrate")).toHaveLength(2);
    p.chooser.dispose();
    // A reload: the same record, a fresh page; a second claim posted -> no celebration.
    document.body.replaceChildren((app = document.createElement("div")));
    const again = page(INTRO, { record: p.r });
    expect(again.flow().celebrated).toBe(false);
    expect(again.flow().need).toBe("done");
    (document.querySelector('[data-testid="flood-words-text"]') as HTMLTextAreaElement | null)?.focus();
    const posted = p.r.entries().filter((e) => e.kind === "thinking" && e.form === "claim").length;
    expect(posted).toBe(1);
    await again.quiet(5_000);
    expect(again.acts().filter((a) => a.startsWith("emote"))).toEqual([]);
    again.chooser.dispose();
  });
});

describe("plan 031 I3-F6: the storyboard nudge", () => {
  it("never opened and three runs kept -> storyboard:open rings and Hazbot points from home; opened -> cleared and remembered across a reload", async () => {
    const p = page(INTRO);
    // Three runs, saved (the first with the save point), the student declines the triad for now (no pick).
    for (let i = 0; i < 3; i++) {
      p.run();
      await p.quiet(2_000);
      p.save(p.starts()[i]!);
      await p.quiet(30_000);
    }
    expect(p.flow().keptRuns).toBe(3);
    await p.quiet(3_000);
    const i = p.acts().indexOf("pulse storyboard:open");
    expect(i).toBeGreaterThan(-1);
    expect(p.acts().slice(i - 3, i + 1)).toEqual(["goHome", "lookAt storyboard:open", "pointAt storyboard:open", "pulse storyboard:open"]);
    // It stays until the student opens it (the ring is not cleared after the hold).
    await p.quiet(15_000);
    expect(p.acts().slice(i + 1)).toEqual(["goHome"]);
    toggle.click();
    await p.quiet(2_000);
    expect(p.flow().storyboardOpened).toBe(true);
    expect(localStorage.getItem(storyboardOpenedKey("geo-flood-678"))).toBe("1");
    expect(p.acts().slice(i + 2)).toContain("clearPulse");
    p.chooser.dispose();
    // A reload: never again.
    document.body.replaceChildren((app = document.createElement("div")), toggle);
    toggle.setAttribute("aria-expanded", "false");
    const again = page(INTRO, { record: p.r });
    await again.quiet(70_000);
    expect(again.pulses()).not.toContain("pulse storyboard:open");
    again.chooser.dispose();
  });

  it("fewer than three runs kept: no nudge", async () => {
    const p = page(INTRO);
    p.run();
    await p.quiet(2_000);
    p.save(p.starts()[0]!);
    await p.quiet(70_000);
    expect(p.pulses()).not.toContain("pulse storyboard:open");
    p.chooser.dispose();
  });
});

describe("plan 031 unit F: intro=0", () => {
  it("none of it: no save point, no flow, no rings, nothing pending", async () => {
    const p = page(BASE);
    expect(p.debug.intro).toBeUndefined();
    p.run();
    await p.quiet(30_000);
    p.save(p.starts()[0]!);
    await p.quiet(30_000);
    expect(p.pulses().filter((a) => a.startsWith("pulse claim:") || a.startsWith("pulse runs:") || a.startsWith("pulse storyboard:"))).toEqual([]);
    expect(introFlowPending(p.debug)).toBe(false);
    p.chooser.dispose();
  });
});
