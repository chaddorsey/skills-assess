// @vitest-environment jsdom
// Plan 019, unit AM1 (docs/plans/2026-12-06-019-feat-affordances-across-simulations-plan.md, its last section,
// "Amendment (the owner, 2026-12-11): the "About this model" modals"; the owner, verbatim: "Also, the About this model
// modals can be smaller but they need images."; docs/completion/019-AM1.md): the module pictures are committed and
// shown by default on flood and wildfire (pictures=1 in their profiles), the "About this model" note has a picture of
// the model itself, and the note's view is the smaller modal (index.html `.resource-view[data-kind="note"]`).
// Evolution Readiness's note (plan 028's table, not edited here) still renders. SYNTHETIC records only.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { SIBLINGS, WILDFIRE_SCAFFOLD_WORDS, type ActionRequest, type StreamEvent } from "@hazbot/contracts";
import { beforeEach, describe, expect, it } from "vitest";
import { createRecord } from "../evidence/record";
import { createMemoryStore } from "../evidence/store";
import { LiveRecord } from "../engine/external/flood-situations.testkit";
import { wildfireRunLifecycle } from "../sims/wildfire-model/run-lifecycle";
import { erRunLifecycle } from "../sims/evolution-readiness/run-lifecycle";
import { createSurface } from "../surface";
import { WILDFIRE_RESOURCES } from "../curricula/wildfire-830/resources";
import { wildfireCurriculum } from "../curricula/wildfire-830/index";
import { WILDFIRE_CONTEXT_DECKS } from "../curricula/wildfire-830/context";
import { ER_RESOURCES } from "../curricula/evolution-readiness/resources";
import { floodCurriculum } from "../curricula/geo-flood-678/index";
import { FLOOD_RESOURCES, RESOURCE_MEDIA_BASE, mountResources, type ExposedOf, type ResourceCard, type ResourceNoteSpec, type ResourceOffer } from "./resources";

const ROOT = join(__dirname, "../..");
const MEDIA_DIR = join(ROOT, "public/resource-media");
const wildfire = { key: "wildfire-model" } as Parameters<typeof mountResources>[0]["sim"];
const flood = { key: "flooding-model" } as Parameters<typeof mountResources>[0]["sim"];
const er = { key: "evolution-readiness" } as Parameters<typeof mountResources>[0]["sim"];
const nothingExposed: ExposedOf = () => new Set();
const FLOOD_ALT = "The model's map of Silverton in a big flood, with blue flood water spread out beside the river near the farms and the town.";
const WILDFIRE_ALT = WILDFIRE_SCAFFOLD_WORDS.find((r) => r.id === "W6-W-picture-alt")?.text ?? "(missing)";

let app: HTMLElement;
beforeEach(() => {
  document.body.replaceChildren();
  app = document.createElement("div");
  document.body.append(app);
});

const dispatch = (_request: ActionRequest) => {
  const outcome = Promise.resolve({ ok: true, seq: 1 });
  return { accepted: outcome, completed: outcome };
};

function mountWildfire(page: string, search: string) {
  let t = 1796095000000;
  const record = createRecord({ store: createMemoryStore([], "wildfire-model"), now: () => (t += 1000), sessionId: "am1", runLifecycle: wildfireRunLifecycle });
  record.setRung(page);
  const h = mountResources({ sim: wildfire, debug: {} as never, surface: createSurface(app) }, record, page, search, { dispatch })!;
  // A run that ends by itself (the fire-triangle card's trigger on a2p3).
  const run = () => {
    record.appendStreamEvent({ name: "SimulationStarted", data: {}, at: t } as StreamEvent);
    record.appendStreamEvent({ name: "SimulationEnded", data: { reason: "ByItself" }, at: t } as StreamEvent);
  };
  // Plan 031, unit V (V3): the card waits for the intro triad (IW-6 shown), a pinned claim and a run started after the pin.
  const prime = () => {
    const iw6 = wildfireCurriculum.introTriads!.find((r) => r.id === "IW-6")!;
    record.append({ kind: "action-dispatched", source: "rules", action: { type: "showSigns", presenter: "sibling", layout: "stagger", signs: iw6.signs.map((idea, i) => ({ idea, sibling: ["chick", "crocodile", "rabbit"][i], text: "t" })) } } as never);
    record.append({ kind: "thinking", box: "think", version: 1, previousSeq: null, text: "Dry land burns faster.", because: "", frame: null, evidence: [], ideaSource: "student", kept: false, claim: "claim-1", form: "think" } as never);
  };
  return { h, run, prime };
}
function mountFlood(page: string, search: string) {
  const r = new LiveRecord(page, "am1-flood");
  return mountResources({ sim: flood, debug: {} as never, surface: createSurface(app) }, r.record, page, search, { siblings: [...SIBLINGS], dispatch, exposedOf: nothingExposed })!;
}
function mountEr(page: string, search: string) {
  let t = 1796095000000;
  const record = createRecord({ store: createMemoryStore([], "evolution-readiness"), now: () => (t += 1000), sessionId: "am1-er", runLifecycle: erRunLifecycle });
  record.setRung(page);
  record.appendStreamEvent({ name: "Noop", at: t } as StreamEvent);
  return mountResources({ sim: er, debug: {} as never, surface: createSurface(app) }, record, page, search, { dispatch })!;
}
const noteOf = (table: readonly ResourceOffer[]) => table.find((o): o is ResourceNoteSpec => o.kind === "note")!;
const withMedia = (table: readonly ResourceOffer[]) => table.filter((o): o is ResourceCard | ResourceNoteSpec => o.kind === "card" || o.kind === "note");
const openNote = () => {
  (app.querySelector('[data-testid="resource-note"]') as HTMLButtonElement).click();
  return app.querySelector<HTMLDialogElement>('[data-testid="resource-view"]')!;
};

describe("AM1: the pictures are committed, each named by a table and listed in SOURCES.md", () => {
  const named = [...withMedia(FLOOD_RESOURCES), ...withMedia(WILDFIRE_RESOURCES)].flatMap((o) => (o.media ?? []).map((m) => m.src));
  const sources = readFileSync(join(MEDIA_DIR, "SOURCES.md"), "utf8");

  it("every file a table names is in public/resource-media and has a row in SOURCES.md", () => {
    expect(named.length).toBeGreaterThan(0);
    for (const src of named) {
      expect(existsSync(join(MEDIA_DIR, src)), src).toBe(true);
      expect(sources.includes(`| \`${src}\` |`), src).toBe(true);
    }
  });

  // Plan 031, unit G (named edit; was the resource tables only): or wildfire's context deck (slide B2's picture,
  // wildfire/DryandRainySeasons2.jpg, the activity's Photo 1 and Photo 2, listed in SOURCES.md).
  it("no file in the folder is unnamed (SOURCES.md aside): only what the tables (or wildfire's context deck) reference is committed", () => {
    const deck = WILDFIRE_CONTEXT_DECKS.flatMap((d) => d.slides.flatMap((sl) => sl.picture?.images ?? [])).map((src) => src.replace(/^\/resource-media\//, ""));
    for (const src of deck) expect(sources.includes(`| \`${src}\` |`), src).toBe(true);
    const files = ["flood", "wildfire"].flatMap((d) => readdirSync(join(MEDIA_DIR, d)).map((f) => `${d}/${f}`));
    expect(files.sort()).toEqual([...new Set([...named, ...deck])].sort());
  });

  it("the production build keeps the pictures: vite.config.ts no longer drops public/resource-media", () => {
    expect(readFileSync(join(ROOT, "vite.config.ts"), "utf8")).not.toContain('rmSync(fileURLToPath(new URL("./dist/resource-media"');
  });
});

describe("AM1: each \"About this model\" note has a picture of the model", () => {
  // // Named edit (plan 019, "The owner's answers on AM1 (2026-12-11, verbatim)": "The alt texts are fine"; unit AM2): the place is confirmed, so `reuse` is dropped.
  // Was: "..., its place not yet confirmed" and alt { row: "W-CX-a2p1-4-alt", reuse: true }.
  it("flood's note: our crop of the model's own map at a flood's peak; its alt text is the approved W-CX-a2p1-4-alt, its place confirmed (AM2)", () => {
    const n = noteOf(FLOOD_RESOURCES);
    expect(n.media?.map((m) => [m.src, m.kind, m.licence, m.alt])).toEqual([["flood/model-flood-band.jpg", "picture", "own-capture", { row: "W-CX-a2p1-4-alt" }]]);
    expect(floodCurriculum.context?.wording.find((r) => r.id === "W-CX-a2p1-4-alt")).toMatchObject({ status: "approved", text: FLOOD_ALT });
  });

  // // Named edit (plan 019, "The owner's answers on AM1 (2026-12-11, verbatim)": "The alt texts are fine"; unit AM2): W6-W-picture-alt is approved. Was: "... the new draft row ..." and status "draft".
  it("wildfire's note: our capture of the model from above; its alt text is the row W6-W-picture-alt, approved (AM2)", () => {
    const n = noteOf(WILDFIRE_RESOURCES);
    expect(n.media?.map((m) => [m.src, m.kind, m.licence, m.alt])).toEqual([["wildfire/model-fire-spreading.jpg", "picture", "own-capture", { row: "W6-W-picture-alt" }]]);
    expect(WILDFIRE_SCAFFOLD_WORDS.find((r) => r.id === "W6-W-picture-alt")?.status).toBe("approved");
  });

  it("wildfire, pictures=1: the note's view is marked a note and shows the title, the picture, then its lines unchanged; no thumbnail in the tray", () => {
    mountWildfire("a2p3", "?resources=1&pictures=1");
    expect(app.querySelector('[data-testid="resource-note"] img')).toBeNull();
    const view = openNote();
    expect(view.dataset.kind).toBe("note");
    const body = view.querySelector(".resource-view-body")!;
    expect([...body.children].map((el) => el.tagName)).toEqual(["H2", "DIV", "P", "P", "P", "P", "P"]);
    const img = view.querySelector<HTMLImageElement>('[data-testid="resource-view-picture"]')!;
    expect(img.getAttribute("src")).toBe(`${RESOURCE_MEDIA_BASE}wildfire/model-fire-spreading.jpg`);
    expect(img.dataset.licence).toBe("own-capture");
    expect(img.dataset.internalTestOnly).toBeUndefined();
    // // Named edit (plan 019, "The owner's answers on AM1 (2026-12-11, verbatim)": "The alt texts are fine"; unit AM2): the approved alt text is shown without drafts=1, unmarked.
    // Was: A draft alt text is not shown without drafts=1 (as the context slides do): expect(img.getAttribute("alt")).toBe("").
    expect(img.getAttribute("alt")).toBe(WILDFIRE_ALT);
    expect(img.dataset.wording).toBeUndefined();
    expect([...body.querySelectorAll("p")].map((p) => p.textContent)).toEqual([
      "This model shows how a fire spreads across the land. Some things are left out:",
      "Smoke is a wildfire hazard too, but this model does not show it.",
      "It shows where the fire burns, not the damage.",
      "It shows the land from above. It does not show what happens on the forest floor.",
      "The wind here stays the same for the whole run. Real winds can change.",
    ]);
  });

  // // Named edit (plan 019, "The owner's answers on AM1 (2026-12-11, verbatim)": "The alt texts are fine"; unit AM2): approved, so unmarked with drafts=1 too.
  // Was: "the draft alt text is shown, marked", alt `${WILDFIRE_ALT} [draft]` and data-wording "draft".
  it("wildfire, pictures=1&drafts=1: the approved alt text is shown, unmarked (AM2)", () => {
    mountWildfire("a2p3", "?resources=1&pictures=1&drafts=1");
    const img = openNote().querySelector<HTMLImageElement>('[data-testid="resource-view-picture"]')!;
    expect(img.getAttribute("alt")).toBe(WILDFIRE_ALT);
    expect(img.dataset.wording).toBeUndefined();
  });

  it("wildfire without pictures=1: the note has no picture", () => {
    mountWildfire("a2p3", "?resources=1");
    expect(openNote().querySelector("img, video")).toBeNull();
  });

  // // Named edit (plan 019, "The owner's answers on AM1 (2026-12-11, verbatim)": "The alt texts are fine"; unit AM2): the reused alt's place is confirmed: shown without drafts=1,
  // unmarked, and unmarked with it. Was: "the reused alt is shown only with drafts=1, marked": alt "" without drafts=1,
  // and `${FLOOD_ALT} [draft]` with data-wording "draft" with it.
  it("flood, pictures=1: the note shows the model's map before its lines; the reused alt, its place confirmed, is shown without drafts=1, unmarked (AM2)", () => {
    mountFlood("a2p1", "?resources=1&pictures=1");
    let view = openNote();
    expect(view.dataset.kind).toBe("note");
    let img = view.querySelector<HTMLImageElement>('[data-testid="resource-view-picture"]')!;
    expect(img.getAttribute("src")).toBe(`${RESOURCE_MEDIA_BASE}flood/model-flood-band.jpg`);
    expect(img.getAttribute("alt")).toBe(FLOOD_ALT);
    expect(img.dataset.wording).toBeUndefined();
    expect([...view.querySelector(".resource-view-body")!.children].map((el) => el.tagName).slice(0, 3)).toEqual(["H2", "DIV", "P"]);
    document.body.replaceChildren((app = document.createElement("div")));
    mountFlood("a2p1", "?resources=1&pictures=1&drafts=1");
    view = openNote();
    img = view.querySelector<HTMLImageElement>('[data-testid="resource-view-picture"]')!;
    expect(img.getAttribute("alt")).toBe(FLOOD_ALT);
    expect(img.dataset.wording).toBeUndefined();
  });

});

describe("AM1: a card's view is marked a card and keeps its layout", () => {
  it("wildfire a2p3, pictures=1: the fire-triangle card's view is data-kind card, its picture after its words; no tray thumbnail", async () => {
    const m = mountWildfire("a2p3", "?resources=1&pictures=1");
    // Plan 031, unit V (V3; named edit): primed first (was a bare run).
    m.prime();
    m.run();
    await m.h.idle();
    const item = app.querySelector('[data-card="fire-triangle"]') as HTMLButtonElement;
    // Named edit (plan 019, the owner's answer on AM2, 2026-12-11: no thumbnail in the tray; a tray item is its words only).
    expect(item.querySelector("img")).toBeNull();
    item.click();
    const view = app.querySelector<HTMLDialogElement>('[data-testid="resource-view"]')!;
    expect(view.dataset.kind).toBe("card");
    expect([...view.querySelector(".resource-view-body")!.children].map((el) => el.tagName)).toEqual(["H2", "P", "DIV"]);
    expect(view.querySelector("img")!.getAttribute("alt")).toBe("");
  });
});

describe("AM1: the smaller note modal (index.html)", () => {
  const html = readFileSync(join(ROOT, "index.html"), "utf8");
  it("the note's view has its own size rule: at most 600 px wide, its height by its content up to a maximum, scrolling inside", () => {
    const rule = /\.resource-view\[data-kind="note"\]\s*\{([^}]*)\}/.exec(html)?.[1] ?? "";
    expect(rule).toMatch(/width:\s*min\(600px,/);
    expect(rule).toMatch(/height:\s*fit-content/);
    expect(rule).toMatch(/max-height:\s*min\(/);
  });
});

describe("AM1: Evolution Readiness's note (plan 028's table, not edited) still renders under the new sizing", () => {
  it("its table names no media, and with pictures=1 its note opens marked a note, with its lines and no picture", () => {
    expect(withMedia(ER_RESOURCES).every((o) => o.media === undefined)).toBe(true);
    mountEr("a1p2", "?resources=1&pictures=1");
    const view = openNote();
    expect(view.dataset.kind).toBe("note");
    expect(view.querySelector("img, video")).toBeNull();
    expect(view.querySelectorAll("p").length).toBeGreaterThan(0);
  });
});
