// @vitest-environment jsdom
// Plan 028, unit OG (plan 028 section 10; the owner, 2026-12-11: "opening clip should show on all simulation families
// (wildfire, flood, evolution readiness, connectedbio) on first activity load by default."; docs/completion/028-OG.md):
// the opening by default. With `byDefault` (main.ts passes defaults.ts `openingByDefault`: the profile on, not a users
// view) and no `opening=` in the URL, each simulation whose curriculum has an `opening` member shows it in the modal on
// its page, until the record holds its `dismissed` entry; `opening=0` turns it off; `opening=modal|beside` wins. The
// merged parameters never gain `opening=` (flood's statement rules read that switch: features/flood-statement.ts).
import { describe, expect, it } from "vitest";
import { EVO_OPENING, FLOOD_OPENING, WILDFIRE_OPENING, type OpeningContent } from "@hazbot/contracts";
import { createRecord, type EvidenceRecord } from "../evidence/record";
import { createMemoryStore, type EvidenceStore } from "../evidence/store";
import { createSurface } from "../surface";
import { SIMS } from "../sims/index";
import { curriculumOf } from "../curricula/index";
import { guardNetwork } from "../engine/external/world.testkit";
import { DEFAULTS_PROFILE, OPENING_DEFAULT_FORM, defaultsChoice, mergeDefaults, openingByDefault } from "../defaults";
import { mountOpening, openingForm } from "./opening";

guardNetwork();
HTMLMediaElement.prototype.play = () => Promise.resolve();
HTMLMediaElement.prototype.pause = () => {};

function load(sim: string, pageId: string, search: string, byDefault: "modal" | "beside" | null, store: EvidenceStore = createMemoryStore()) {
  document.body.replaceChildren();
  const app = document.createElement("main");
  document.body.appendChild(app);
  const surface = createSurface(app);
  const record: EvidenceRecord = createRecord({ store, now: () => 1000, sessionId: "s" });
  record.setRung(pageId);
  const debug: Record<string, unknown> = {};
  const opening = mountOpening({ sim: SIMS[sim]!, surface, debug: debug as never }, record, pageId, () => {}, search, byDefault);
  return { record, debug, opening, store };
}
const q = (testid: string) => document.querySelector<HTMLElement>(`[data-testid="${testid}"]`);
const openingEntries = (r: EvidenceRecord) => r.entries().filter((e) => e.kind === "opening");

const FAMILIES: readonly (readonly [string, OpeningContent])[] = [
  ["wildfire-model", WILDFIRE_OPENING],
  ["flooding-model", FLOOD_OPENING],
  ["evolution-readiness", EVO_OPENING],
];

describe("the default comes from the curriculum's opening member, not from a list of simulations", () => {
  it("on every page of every simulation, with no switch: shown exactly on the page of the curriculum's opening; silent elsewhere", () => {
    for (const [key, adapter] of Object.entries(SIMS)) {
      const content = curriculumOf(key)?.opening ?? null;
      for (const p of adapter.pages.list) {
        const w = load(key, p.id, "", OPENING_DEFAULT_FORM);
        const want = content !== null && content.page === p.id;
        expect(w.opening !== null, `${key} ${p.id}`).toBe(want);
        expect(w.debug.openingRefused, `${key} ${p.id}`).toBeUndefined();
        if (!want) expect(openingEntries(w.record), `${key} ${p.id}`).toEqual([]);
      }
    }
  });

  it("Connected Bio and the Lab have no opening content: nothing on any of their pages", () => {
    for (const key of ["connected-bio-spaces", "lab"]) {
      expect(curriculumOf(key)?.opening, key).toBeUndefined();
      for (const p of SIMS[key]!.pages.list) expect(load(key, p.id, "", "modal").opening, `${key} ${p.id}`).toBeNull();
    }
  });
});

describe("per family: the first load shows it, a second load does not", () => {
  for (const [sim, content] of FAMILIES) {
    it(`${sim} ${content.page}: shown in the modal at first load (a 'shown' entry, form modal); after Start Exploring a reload shows nothing`, () => {
      const first = load(sim, content.page, "", "modal");
      expect(first.opening).not.toBeNull();
      first.opening!.attach();
      expect(q("opening")?.tagName).toBe("DIALOG");
      expect(openingEntries(first.record)).toMatchObject([{ phase: "shown", openingId: content.id, form: "modal" }]);
      expect((first.debug.opening as { status(): unknown }).status()).toMatchObject({ form: "modal", openingId: content.id, byDefault: true });
      q("opening-start")!.click();
      expect(openingEntries(first.record).at(-1)).toMatchObject({ phase: "dismissed" });
      const second = load(sim, content.page, "", "modal", createMemoryStore(first.store.load()));
      expect(second.opening).toBeNull();
      expect(q("opening")).toBeNull();
      expect(second.debug).toEqual({});
      expect(openingEntries(second.record)).toHaveLength(2);
    });
  }

  it("a reload before Start Exploring shows it again with the answers so far (the existing rule: remembered by the `dismissed` entry)", () => {
    const a = load("flooding-model", "a1p7", "", "modal");
    a.opening!.attach();
    const area = q("opening-answer-know") as HTMLTextAreaElement;
    area.value = "Heavy rain.";
    area.dispatchEvent(new Event("change"));
    const b = load("flooding-model", "a1p7", "", "modal", createMemoryStore(a.store.load()));
    b.opening!.attach();
    expect((q("opening-answer-know") as HTMLTextAreaElement).value).toBe("Heavy rain.");
  });
});

describe("the URL wins in both directions", () => {
  it("opening=0 turns the default off: nothing created, nothing written, no refusal", () => {
    expect(openingForm("?opening=0")).toBe("off");
    for (const [sim, content] of FAMILIES) {
      const w = load(sim, content.page, "?opening=0", "modal");
      expect(w.opening, sim).toBeNull();
      expect(openingEntries(w.record), sim).toEqual([]);
      expect(w.debug, sim).toEqual({});
    }
  });

  it("opening=beside asks for form B over the default; the status carries no byDefault", () => {
    const w = load("wildfire-model", "a2p3", "?opening=beside", "modal");
    expect(w.opening?.form).toBe("beside");
    expect((w.debug.opening as { status(): Record<string, unknown> }).status().byDefault).toBeUndefined();
  });

  it("no switch and no default (the profile off): nothing, exactly as before", () => {
    for (const [sim, content] of FAMILIES) {
      const w = load(sim, content.page, "", null);
      expect(w.opening, sim).toBeNull();
      expect(w.debug, sim).toEqual({});
    }
  });
});

describe("with the context deck (context=1, in flood's and evo's profiles)", () => {
  for (const [sim, content] of FAMILIES.filter(([s]) => curriculumOf(s)?.context !== undefined)) {
    it(`${sim} ${content.page}: the clip comes first in the deck's modal (withClip), by default`, () => {
      // Plan 031, unit W1 (named edit; was "?context=1" for every family): wildfire's deck (new in W1) is all drafts, so it
      // is put up only with drafts=1; flood's and evo's are approved and read as before.
      const ctx = sim === "wildfire-model" ? "?context=1&drafts=1" : "?context=1";
      const w = load(sim, content.page, ctx, "modal");
      expect(w.opening).not.toBeNull();
      w.opening!.attach();
      expect((w.debug.context as { status(): Record<string, unknown> }).status()).toMatchObject({ form: "modal", withClip: true });
      expect((w.debug.opening as { status(): Record<string, unknown> }).status()).toMatchObject({ openingId: content.id, byDefault: true });
      expect(q("opening-video")).not.toBeNull();
      // opening=0: the deck alone, as before the unit.
      const off = load(sim, content.page, `${ctx}&opening=0`, "modal");
      off.opening!.attach();
      expect((off.debug.context as { status(): Record<string, unknown> }).status()).toMatchObject({ withClip: false });
      expect(q("opening-video")).toBeNull();
    });
  }
});

describe("defaults.ts: the default's scope", () => {
  it("openingByDefault: the modal only with the profile on and not in a users view", () => {
    expect(openingByDefault(true, false)).toBe("modal");
    expect(openingByDefault(true, true)).toBeNull();
    expect(openingByDefault(false, false)).toBeNull();
    expect(openingByDefault(false, true)).toBeNull();
  });

  it("the merged parameters never gain opening= (so flood's amendment 11, which reads the switch, is unchanged)", () => {
    for (const key of [...Object.keys(DEFAULTS_PROFILE), ...Object.keys(SIMS)]) {
      const merged = mergeDefaults("?", key, defaultsChoice("?defaults=on", undefined));
      expect(new URLSearchParams(merged.search).has("opening"), key).toBe(false);
      expect(openingForm(merged.search), key).toBeNull();
    }
  });
});
