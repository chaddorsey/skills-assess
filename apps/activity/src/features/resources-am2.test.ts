// @vitest-environment jsdom
// Plan 019, unit AM2 (docs/plans/2026-12-06-019-feat-affordances-across-simulations-plan.md, its section "The owner's
// answers on AM1 (2026-12-11, verbatim)": "The alt texts are fine and the re-encoded matchstick video is okay to use.
// Cards can shrink to their content. And find a picture for the risk word."; docs/completion/019-AM2.md):
//  1. The two alt texts AM1 drafted or reused show WITHOUT drafts=1: wildfire's W6-W-picture-alt is approved, flood's
//     reuse of W-CX-a2p1-4-alt on the note has its place confirmed (the row's placesConfirmed in the authored store).
//  2. A card's view is sized by its content (index.html), as the note's: RC2's 80% x 80% is gone.
//  3. Flood's risk-word card has a picture, our own capture of the model, with a DRAFT alt text (W-CX-risk-word-alt),
//     and when it falls due is unchanged by it. (Plan 020 unit CG3, 2026-12-11: the owner approved that alt text, "1-4
//     are okay", item 1; plan 020, "The owner's answers on the claim-gaps sheet and on wildfire's notebook (2026-12-11,
//     verbatim)". It now shows without drafts=1, unmarked; the named edits below say what each test was.)
//  4. SOURCES.md has the picture's row and records the owner's acceptance of the matchstick video.
// SYNTHETIC records only.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { FLOOD_CONTEXT_WORDS, SIBLINGS, WILDFIRE_SCAFFOLD_WORDS, type ActionRequest, type StreamEvent } from "@hazbot/contracts";
import { beforeEach, describe, expect, it } from "vitest";
import { createRecord } from "../evidence/record";
import { createMemoryStore } from "../evidence/store";
import { LiveRecord } from "../engine/external/flood-situations.testkit";
import { wildfireRunLifecycle } from "../sims/wildfire-model/run-lifecycle";
import { createSurface } from "../surface";
import { WILDFIRE_RESOURCES } from "../curricula/wildfire-830/resources";
import { FLOOD_RESOURCES, RESOURCE_MEDIA_BASE, mountResources, type ExposedOf, type ResourceCard, type ResourceOffer } from "./resources";

const ROOT = join(__dirname, "../..");
const REPO = join(ROOT, "../..");
const PLAN = "docs/plans/2026-12-06-019-feat-affordances-across-simulations-plan.md";
const wildfire = { key: "wildfire-model" } as Parameters<typeof mountResources>[0]["sim"];
const flood = { key: "flooding-model" } as Parameters<typeof mountResources>[0]["sim"];
const nothingExposed: ExposedOf = () => new Set();
const FLOOD_ALT = "The model's map of Silverton in a big flood, with blue flood water spread out beside the river near the farms and the town.";
const WILDFIRE_ALT = "The model's mountain land seen from above. A fire has burned a black patch, and its red edge is spreading up the slope.";
const RISK_ALT = "The model's street map of Silver City and the towns beside the river. The weather box in the corner shows rain falling.";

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
  const record = createRecord({ store: createMemoryStore([], "wildfire-model"), now: () => (t += 1000), sessionId: "am2", runLifecycle: wildfireRunLifecycle });
  record.setRung(page);
  record.appendStreamEvent({ name: "Noop", at: t } as StreamEvent);
  return mountResources({ sim: wildfire, debug: {} as never, surface: createSurface(app) }, record, page, search, { dispatch })!;
}
// The flood page with ST-F-013 posed (a risk card: the risk words' trigger, as resources-r2.test.ts poses it).
async function floodRisk(search: string) {
  const r = new LiveRecord("a2p6", "am2-flood");
  const h = mountResources({ sim: flood, debug: {} as never, surface: createSurface(app) }, r.record, "a2p6", search, { siblings: [...SIBLINGS], dispatch, exposedOf: nothingExposed })!;
  r.record.append({ kind: "statement", statementId: "ST-F-013", presenter: "activity", words: "w", response: null, supportSeq: null } as never);
  await h.idle();
  return h;
}
const openNote = () => {
  (app.querySelector('[data-testid="resource-note"]') as HTMLButtonElement).click();
  return app.querySelector<HTMLDialogElement>('[data-testid="resource-view"]')!;
};
const picture = () => app.querySelector<HTMLImageElement>('[data-testid="resource-view-picture"]')!;
const riskWord = (table: readonly ResourceOffer[]) => table.find((o): o is ResourceCard => o.kind === "card" && o.id === "risk-word")!;

describe("AM2: the alt texts approved (the owner: \"The alt texts are fine\")", () => {
  const wildfireStore = JSON.parse(readFileSync(join(REPO, "docs/pedagogy/store/authored/scaffold-wording-wildfire.json"), "utf8"));
  const floodStore = JSON.parse(readFileSync(join(REPO, "docs/pedagogy/store/authored/scaffold-wording-flood.json"), "utf8"));

  it("W6-W-picture-alt is approved in the wildfire wording store, its approvedBy naming plan 019 and quoting the owner", () => {
    const row = wildfireStore.rows.find((r: { id: string }) => r.id === "W6-W-picture-alt");
    expect(row.status).toBe("approved");
    expect(row.text).toBe(WILDFIRE_ALT);
    expect(row.approvedBy.sheet).toBe(PLAN);
    expect(row.approvedBy.answer).toContain('"The alt texts are fine');
    expect(WILDFIRE_SCAFFOLD_WORDS.find((r) => r.id === "W6-W-picture-alt")).toMatchObject({ status: "approved", text: WILDFIRE_ALT });
  });

  it("W-CX-a2p1-4-alt stays approved, with its new place on the About this model note confirmed (placesConfirmed, 2026-12-11)", () => {
    const row = floodStore.context.find((r: { id: string }) => r.id === "W-CX-a2p1-4-alt");
    expect(row.status).toBe("approved");
    expect(row.placesConfirmed).toHaveLength(1);
    expect(row.placesConfirmed[0]).toMatchObject({ by: "the owner", date: "2026-12-11" });
    expect(row.placesConfirmed[0].place).toContain("About this model");
    expect(row.placesConfirmed[0].source).toContain('"The alt texts are fine');
    // The table no longer treats the place as unconfirmed.
    const note = FLOOD_RESOURCES.find((o) => o.kind === "note")!;
    expect(note.kind === "note" && note.media?.[0]?.alt).toEqual({ row: "W-CX-a2p1-4-alt" });
  });

  it("wildfire, pictures=1 WITHOUT drafts=1: the note's picture carries its alt text, unmarked", () => {
    mountWildfire("a2p3", "?resources=1&pictures=1");
    openNote();
    expect(picture().getAttribute("alt")).toBe(WILDFIRE_ALT);
    expect(picture().dataset.row).toBe("W6-W-picture-alt");
    expect(picture().dataset.wording).toBeUndefined();
  });

  it("flood, pictures=1 WITHOUT drafts=1: the note's picture carries its alt text, unmarked", async () => {
    await floodRisk("?resources=1&pictures=1");
    openNote();
    expect(picture().getAttribute("src")).toBe(`${RESOURCE_MEDIA_BASE}flood/model-flood-band.jpg`);
    expect(picture().getAttribute("alt")).toBe(FLOOD_ALT);
    expect(picture().dataset.row).toBe("W-CX-a2p1-4-alt");
    expect(picture().dataset.wording).toBeUndefined();
  });
});

describe("AM2: cards shrink to their content (the owner: \"Cards can shrink to their content.\")", () => {
  const html = readFileSync(join(ROOT, "index.html"), "utf8");
  const rule = (sel: string) => {
    const at = html.indexOf(`      ${sel} {`);
    expect(at, sel).toBeGreaterThan(-1);
    return html.slice(at, html.indexOf("}", at));
  };

  it("the view's rule (cards): at most 600 px wide, its height by its content up to a maximum, scrolling inside; the text size kept", () => {
    const r = rule(".resource-view");
    expect(r).toContain("width: min(600px, calc(100vw - 48px));");
    expect(r).toContain("height: fit-content;");
    expect(r).toContain("max-height: min(760px, calc(100vh - 48px));");
    expect(r).toContain("overflow-y: auto;");
    expect(r).toContain("font: 400 23px/1.5 system-ui, sans-serif;");
    expect(rule(".resource-view-title")).toContain("font: 700 32px/1.25 system-ui, sans-serif;");
  });

  it("a card with its pictures or video in the view is at most 880 px wide; no 80vw or 80vh is declared (only the comment's \"Was\")", () => {
    expect(rule('.resource-view[data-kind="card"]:has(.resource-view-media)')).toContain("width: min(880px, calc(100vw - 48px));");
    expect(html).not.toMatch(/:\s*80v[wh]\s*;/);
    expect(html).toContain("Cards can shrink to their content.");
  });

  it("the note keeps its own rule (AM1), unchanged", () => {
    const r = rule('.resource-view[data-kind="note"]');
    expect(r).toContain("width: min(600px, calc(100vw - 48px));");
    expect(r).toContain("height: fit-content;");
    expect(r).toContain("max-height: min(760px, calc(100vh - 48px));");
  });
});

describe("AM2: a picture for flood's risk-word card (the owner: \"find a picture for the risk word\")", () => {
  it("the card names our capture of the model's street map in the rain, with the alt row W-CX-risk-word-alt; its words unchanged", () => {
    const c = riskWord(FLOOD_RESOURCES);
    expect(c.titleRow).toBe("W9-risk");
    expect(c.textRows).toEqual([]);
    expect(c.onlyWithPictures).toBe(true);
    expect(c.media).toEqual([{ ref: "own-capture:flood-street-map-storm", src: "flood/model-risk-storm.jpg", kind: "picture", licence: "own-capture", internalTestOnly: false, alt: { row: "W-CX-risk-word-alt" } }]);
  });

  // Named edit (plan 020, "The owner's answers on the claim-gaps sheet and on wildfire's notebook (2026-12-11,
  // verbatim)": "1-4 are okay", item 1 the risk-word picture's alt text; unit CG3). Was: it("W-CX-risk-word-alt is a
  // DRAFT: its words are its A cell's"), status "draft".
  it("W-CX-risk-word-alt is approved (the owner, 2026-12-11): its words are its A cell's, unchanged", () => {
    expect(FLOOD_CONTEXT_WORDS.find((r) => r.id === "W-CX-risk-word-alt")).toMatchObject({ status: "approved", text: RISK_ALT });
  });

  // Named edit (plan 020, "The owner's answers on the claim-gaps sheet and on wildfire's notebook (2026-12-11,
  // verbatim)": "1-4 are okay"; unit CG3). Was: "..., alt=\"\" (a draft is not shown); ...", expecting alt "".
  it("pictures=1 without drafts=1: the card's view shows the picture after its words, with its approved alt text, unmarked; no tray thumbnail", async () => {
    await floodRisk("?resources=1&pictures=1");
    const item = app.querySelector('[data-card="risk-word"]') as HTMLButtonElement;
    expect(item.textContent).toBe("Risk. Homes beside a river, with a storm coming.");
    // Named edit (plan 019, the owner's answer on AM2, 2026-12-11: no thumbnail in the tray; a tray item is its words only).
    expect(item.querySelector("img")).toBeNull();
    item.click();
    const view = app.querySelector<HTMLDialogElement>('[data-testid="resource-view"]')!;
    expect(view.dataset.kind).toBe("card");
    expect([...view.querySelector(".resource-view-body")!.children].map((el) => el.tagName)).toEqual(["H2", "DIV"]);
    expect(picture().getAttribute("src")).toBe(`${RESOURCE_MEDIA_BASE}flood/model-risk-storm.jpg`);
    expect(picture().getAttribute("alt")).toBe(RISK_ALT); // Named edit (CG3): was "".
    expect(picture().dataset.wording).toBeUndefined();
  });

  // Named edit (plan 020, "The owner's answers on the claim-gaps sheet and on wildfire's notebook (2026-12-11,
  // verbatim)": "1-4 are okay"; unit CG3). Was: it("pictures=1&drafts=1: the draft alt text is shown, marked"), expecting
  // alt `${RISK_ALT} [draft]` and data-wording "draft".
  it("pictures=1&drafts=1: the approved alt text is shown, unmarked", async () => {
    await floodRisk("?resources=1&pictures=1&drafts=1");
    (app.querySelector('[data-card="risk-word"]') as HTMLButtonElement).click();
    expect(picture().getAttribute("alt")).toBe(RISK_ALT);
    expect(picture().dataset.wording).toBeUndefined();
  });

  it("when the card falls due is unchanged by the picture: the same offers due with or without media, with and without pictures=1", async () => {
    const dueOf = async (search: string) => {
      document.body.replaceChildren((app = document.createElement("div")));
      return (await floodRisk(search)).due().due.map((d) => d.offer);
    };
    // As resources-r2.test.ts pins them before this unit: the risk words only with pictures=1.
    expect(await dueOf("?resources=1")).toEqual(["risk-claims"]);
    expect(await dueOf("?resources=1&pictures=1")).toEqual(["risk-claims", "hazard-word", "impact-word", "risk-word", "impacts"]);
  });

  it("wildfire's table is not touched: its risk-word card still has no media", () => {
    expect(riskWord(WILDFIRE_RESOURCES).media).toBeUndefined();
  });
});

describe("AM2: SOURCES.md", () => {
  const sources = readFileSync(join(ROOT, "public/resource-media/SOURCES.md"), "utf8");
  it("has the risk-word picture's row (own capture, the cut's sha1, the command) and the owner's acceptance of the matchstick video", () => {
    const row = sources.split("\n").find((l) => l.startsWith("| `flood/model-risk-storm.jpg` |"))!;
    expect(row).toBeDefined();
    expect(row).toContain("own capture");
    expect(row).toContain("b1f240e43788");
    expect(row).toContain("am2-capture.skip.ts");
    expect(sources).toContain('"the re-encoded matchstick\nvideo is okay to use."');
  });
});
