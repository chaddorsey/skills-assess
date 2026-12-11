// @vitest-environment jsdom
// Plan 019, unit G9 (docs/completion/019-G9.md): the dispute switch (features/dispute-switch.ts) and the dispute button
// (features/dispute.ts): parsing and the family implication; the button absent without the switch (the module is
// loaded only on demand); the cycling order through the bank; the refusal shown, not bypassed; the note fading.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DEFAULTS_PROFILE, mergeDefaults } from "../defaults";
import { parseFamily } from "./family-port";
import { DISPUTE_PARAM, disputeOn, loadDispute, withDisputeFamily } from "./dispute-switch";
import { chooseDispute, DISPUTE_LABEL, mountDispute, NO_POSER, NOTE_MS, type TriadHandle } from "./dispute";

afterEach(() => {
  document.body.innerHTML = "";
  document.head.innerHTML = "";
});

describe("dispute=1: parsing and the family implication", () => {
  it("on only for exactly dispute=1", () => {
    expect(DISPUTE_PARAM).toBe("dispute");
    expect(disputeOn("?dispute=1")).toBe(true);
    expect(disputeOn("?sim=flooding-model&dispute=1")).toBe(true);
    for (const s of ["", "?", "?dispute=0", "?dispute=", "?dispute=true", "?disputes=1"]) expect(disputeOn(s)).toBe(false);
  });
  it("implies family=1 when no family is named", () => {
    expect(withDisputeFamily("?sim=flooding-model&page=a2p1&dispute=1")).toBe("?sim=flooding-model&page=a2p1&dispute=1&family=1");
    expect(withDisputeFamily("?dispute=1")).toBe("?dispute=1&family=1");
    expect(parseFamily(new URLSearchParams(withDisputeFamily("?dispute=1")).get("family")!)).toEqual(parseFamily("1"));
  });
  it("keeps the URL's own family, even empty (family= turns the family off)", () => {
    expect(withDisputeFamily("?dispute=1&family=")).toBe("?dispute=1&family=");
    expect(withDisputeFamily("?family=chick,rabbit&dispute=1")).toBe("?family=chick,rabbit&dispute=1");
    expect(withDisputeFamily("?dispute=1&family=1")).toBe("?dispute=1&family=1");
  });
  it("without the switch the parameters are unchanged, byte for byte", () => {
    for (const s of ["", "?", "?sim=flooding-model&page=a2p1", "?dispute=0", "?page=a2p5&engine=causal&x=%20y+z"]) expect(withDisputeFamily(s)).toBe(s);
  });
  it("with the defaults profile: the profile's family=1 stands, and family= still wins", () => {
    const on = { on: true, source: "build" } as const;
    expect(withDisputeFamily(mergeDefaults("?sim=flooding-model&dispute=1", "flooding-model", on).search).match(/family=/g)).toHaveLength(1);
    expect(new URLSearchParams(withDisputeFamily(mergeDefaults("?sim=flooding-model&dispute=1&family=", "flooding-model", on).search)).getAll("family")).toEqual([""]);
  });
  it("is in no defaults profile (a testing control)", () => {
    for (const rows of Object.values(DEFAULTS_PROFILE)) expect(rows.map(([k]) => k)).not.toContain("dispute");
  });
});

describe("absent without the switch", () => {
  it("the loader is not called without dispute=1, and is with it", async () => {
    const load = vi.fn(async () => "loaded");
    expect(loadDispute("?sim=flooding-model&page=a2p1", load)).toBeNull();
    expect(loadDispute("?dispute=0", load)).toBeNull();
    expect(load).not.toHaveBeenCalled();
    await expect(loadDispute("?dispute=1", load)).resolves.toBe("loaded");
    expect(load).toHaveBeenCalledTimes(1);
  });
  it("main.ts imports the button only on demand, behind loadDispute", () => {
    const main = readFileSync(resolve(process.cwd(), "src/main.ts"), "utf8");
    expect(main).not.toMatch(/^import .*["']\.\/features\/dispute["']/m);
    expect(main).toMatch(/loadDispute\(search, \(\) => import\("\.\/features\/dispute"\)\)/);
    expect(main.match(/features\/dispute"/g)).toHaveLength(1);
  });
  it("nothing exists until mountDispute is called", () => {
    expect(document.querySelector('[data-testid="dispute-button"]')).toBeNull();
    expect(document.getElementById("hazbot-dispute-style")).toBeNull();
  });
});

// A fake handle: `allowed` ids pose; `notFitting` fail their lasting checks; the rest are refused for a run.
function fake(ids: string[], o: { allowed?: string[]; notFitting?: string[]; runOpen?: boolean } = {}) {
  const posed: string[] = [];
  const handle: TriadHandle = {
    list: () => ids,
    fits: (id) => (o.notFitting?.includes(id as string) ? { code: "statement-refused", reason: `${String(id)}: its target is not a statement of this page` } : null),
    whyNot: (id) => {
      if (o.notFitting?.includes(id as string)) return { code: "statement-refused", reason: `${String(id)}: its target is not a statement of this page` };
      if (o.runOpen) return { code: "run-open", reason: "a run is in progress" };
      return (o.allowed ?? ids).includes(id as string) ? null : { code: "statement-refused", reason: `${String(id)}: a card is waiting` };
    },
    pose: async (id) => {
      posed.push(id as string);
      return { ok: true, showing: { triad: id as string } };
    },
  };
  return { handle, posed };
}

describe("chooseDispute: cycling in bank order", () => {
  it("the first that may pose, from the cursor, wrapping", () => {
    const { handle } = fake(["A", "B", "C"]);
    expect(chooseDispute(handle, 0)).toEqual({ kind: "pose", id: "A", index: 0 });
    expect(chooseDispute(handle, 1)).toEqual({ kind: "pose", id: "B", index: 1 });
    expect(chooseDispute(handle, 3)).toEqual({ kind: "pose", id: "A", index: 0 });
  });
  it("skips those the page refuses", () => {
    const { handle } = fake(["A", "B", "C", "D"], { allowed: ["B", "D"] });
    expect(chooseDispute(handle, 0)).toMatchObject({ id: "B", index: 1 });
    expect(chooseDispute(handle, 2)).toMatchObject({ id: "D", index: 3 });
    expect(chooseDispute(handle, 4)).toMatchObject({ id: "B", index: 1 });
  });
  it("a run in progress: refused, named, nothing posed", () => {
    const { handle } = fake(["A", "B"], { runOpen: true });
    expect(chooseDispute(handle, 0)).toEqual({ kind: "refused", code: "run-open", reason: "A run is in progress: no dispute until it ends." });
  });
  it("the page's statement rule saying a run is in progress (flood) reads as the same run refusal", () => {
    const handle: TriadHandle = { list: () => ["A"], fits: () => null, whyNot: () => ({ code: "statement-refused", reason: "A: a run is in progress" }), pose: async () => ({ ok: true, showing: { triad: "A" } }) };
    expect(chooseDispute(handle, 0)).toEqual({ kind: "refused", code: "run-open", reason: "A run is in progress: no dispute until it ends." });
  });
  it("names the first fitting triad's refusal, not a triad of another page", () => {
    const { handle } = fake(["A", "B"], { allowed: [], notFitting: ["A"] });
    expect(chooseDispute(handle, 0)).toEqual({ kind: "refused", code: "statement-refused", reason: "B: a card is waiting" });
  });
  it("none fits the page: says so", () => {
    const { handle } = fake(["A", "B"], { notFitting: ["A", "B"] });
    expect(chooseDispute(handle, 0)).toMatchObject({ kind: "refused", code: "no-triad" });
    expect((chooseDispute(handle, 0) as { reason: string }).reason).toMatch(/^No triad fits this page/);
    expect(chooseDispute(fake([]).handle, 0)).toMatchObject({ kind: "refused", code: "no-triad" });
  });
  it("no poser: the page's own refusal, else the general one", () => {
    expect(chooseDispute(null, 0, "triads=1 is refused: it needs a family on the page (family=)")).toEqual({ kind: "refused", code: "no-poser", reason: "triads=1 is refused: it needs a family on the page (family=)" });
    expect(chooseDispute(null, 0)).toEqual({ kind: "refused", code: "no-poser", reason: NO_POSER });
  });
});

describe("the button", () => {
  const timers = () => {
    const pending: (() => void)[] = [];
    return { setTimer: (fn: () => void, ms: number) => { expect(ms).toBe(NOTE_MS); pending.push(fn); return pending.length; }, clearTimer: () => {}, fire: () => pending.splice(0).forEach((f) => f()) };
  };
  it("a round, labelled, focusable button at the lower right, with no visible words", () => {
    const b = mountDispute({ debug: {} });
    const el = document.querySelector<HTMLButtonElement>('[data-testid="dispute-button"]')!;
    expect(el).toBe(b.button);
    expect(el.tagName).toBe("BUTTON");
    expect(el.getAttribute("aria-label")).toBe(DISPUTE_LABEL);
    expect(el.title).toBe(DISPUTE_LABEL);
    expect(el.textContent).toBe("");
    expect(el.querySelector("svg")).not.toBeNull();
    el.focus();
    expect(document.activeElement).toBe(el);
    const css = document.getElementById("hazbot-dispute-style")!.textContent!;
    // Named edit, plan 029 unit DU4 (the owner: "move it a little in general to avoid collisions overall"): right:33px,
    // left of the evidence signal's corner (was right:10px, on it); the note above the button (was right:44px,
    // bottom:12px, over the view bar).
    expect(css).toMatch(/\.hz-dispute\{position:fixed;right:33px;bottom:10px/);
    expect(css).toMatch(/\.hz-dispute-note\{position:fixed;right:33px;bottom:42px/);
    expect(css).toMatch(/border-radius:50%/);
    expect(css).toMatch(/opacity:\.3/);
    expect(css).toMatch(/\.hz-dispute:hover,\.hz-dispute:focus-visible,\.hz-dispute:focus\{opacity:1/);
  });
  it("presses cycle through the bank and post the triad's id; the cursor moves past the posed one", async () => {
    const { handle, posed } = fake(["A", "B", "C"], { allowed: ["A", "C"] });
    const debug: Record<string, unknown> = { triads: handle };
    const t = timers();
    const b = mountDispute({ debug, setTimer: t.setTimer, clearTimer: t.clearTimer });
    expect(await b.press()).toEqual({ ok: true, triad: "A" });
    expect(await b.press()).toEqual({ ok: true, triad: "C" });
    expect(await b.press()).toEqual({ ok: true, triad: "A" });
    expect(posed).toEqual(["A", "C", "A"]);
    expect(b.status().cursor).toBe(1);
    expect(typeof (debug.dispute as { press: unknown }).press).toBe("function");
  });
  it("a refused press shows the reason in the note, poses nothing, and the note fades", async () => {
    const { handle, posed } = fake(["A"], { runOpen: true });
    const t = timers();
    const b = mountDispute({ debug: { triads: handle }, setTimer: t.setTimer, clearTimer: t.clearTimer });
    b.button.click();
    await Promise.resolve();
    const note = document.querySelector<HTMLElement>('[data-testid="dispute-note"]')!;
    expect(note.dataset.shown).toBe("true");
    expect(note.textContent).toBe("A run is in progress: no dispute until it ends.");
    expect(note.dataset.code).toBe("run-open");
    expect(note.getAttribute("role")).toBe("status");
    expect(posed).toEqual([]);
    expect(b.status().note).toBe("A run is in progress: no dispute until it ends.");
    t.fire();
    expect(note.dataset.shown).toBe("false");
    expect(b.status().note).toBeNull();
  });
  it("the poser's own refusal at pose time is shown (a run started while the family entered)", async () => {
    const handle: TriadHandle = { list: () => ["A"], whyNot: () => null, fits: () => null, pose: async () => ({ ok: false, code: "run-open", reason: "a run started while the family entered" }) };
    const b = mountDispute({ debug: { triads: handle } });
    expect(await b.press()).toEqual({ ok: false, code: "run-open", reason: "A run is in progress: no dispute until it ends." });
    expect(b.status().cursor).toBe(0);
  });
  it("family= (no family): the triad poser's refusal is shown", async () => {
    const b = mountDispute({ debug: { triadsRefused: "triads=1 is refused: it needs a family on the page (family=)" } });
    expect(await b.press()).toMatchObject({ ok: false, code: "no-poser", reason: "triads=1 is refused: it needs a family on the page (family=)" });
    expect(b.note.textContent).toBe("triads=1 is refused: it needs a family on the page (family=)");
  });
});
