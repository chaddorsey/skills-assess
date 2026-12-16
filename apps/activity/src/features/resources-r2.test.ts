// @vitest-environment jsdom
// Plan 019, unit R2 (docs/plans/2026-12-06-019-feat-affordances-across-simulations-plan.md, "R2"; plan 018's amendment
// "(owner: flood's module pictures for internal testing; the held flood cards built)"; docs/completion/019-R2.md):
// wildfire's cards and note on the common resource mechanism, and the module pictures for internal testing only
// (pictures=1) on both simulations' cards. SYNTHETIC records only.
import { DEFAULTS_PROFILE } from "../defaults";
import { SIBLINGS, WILDFIRE_SCAFFOLD_WORDS, type ActionRequest, type StreamEvent } from "@hazbot/contracts";
import { beforeEach, describe, expect, it } from "vitest";
import { createRecord } from "../evidence/record";
import { createMemoryStore } from "../evidence/store";
import { LiveRecord } from "../engine/external/flood-situations.testkit";
import { wildfireRunLifecycle } from "../sims/wildfire-model/run-lifecycle";
import { createSurface } from "../surface";
import { WILDFIRE_RESOURCES } from "../curricula/wildfire-830/resources";
import { wildfireCurriculum } from "../curricula/wildfire-830/index";
import { FLOOD_RESOURCES, PICTURES_PARAM, RESOURCE_MEDIA_BASE, cardLines, mountResources, noteLines, resourcesDue, type ExposedOf, type ResourceCard, type ResourceNoteSpec, type ResourceOffer } from "./resources";

const wildfire = { key: "wildfire-model" } as Parameters<typeof mountResources>[0]["sim"];
const flood = { key: "flooding-model" } as Parameters<typeof mountResources>[0]["sim"];
const nothingExposed: ExposedOf = () => new Set();

let app: HTMLElement;
beforeEach(() => {
  document.body.replaceChildren();
  app = document.createElement("div");
  document.body.append(app);
});

// A wildfire record on `page` (the wildfire run lifecycle).
function wildfireRecord(page: string) {
  let t = 1796095000000;
  const record = createRecord({ store: createMemoryStore([], "wildfire-model"), now: () => (t += 1000), sessionId: "r2", runLifecycle: wildfireRunLifecycle });
  record.setRung(page);
  const ev = (name: string, data?: unknown) => record.appendStreamEvent((data === undefined ? { name, at: t } : { name, data, at: t }) as StreamEvent);
  const run = () => {
    ev("SimulationStarted", {});
    ev("SimulationEnded", { reason: "ByItself" });
  };
  const answer = (id: string, response: string) => {
    const p = record.append({ kind: "statement", statementId: id, presenter: "activity", words: "w", response: null, supportSeq: null } as never).seq;
    const rest = response === "wonder" ? { prediction: { text: "an invented guess", frame: null } } : { noEvidence: "not-seen-yet", prediction: null };
    record.append({ kind: "statement", statementId: id, posedSeq: p, response, evidence: [], ...rest, assistance: "prompted-content", supportSeq: null } as never);
  };
  // Plan 031, unit V (V3, with the owner's amendment of 2026-12-16: "Fire triangle after the triads and a pinned claim have
  // resulted in at least one run."): the intro triad IW-6 put up (a showSigns of its signs) and a claim card pinned, so the
  // next run STARTED brings the fire-triangle card (features/resources.ts introTriadPinnedRun).
  const showTriad = () =>
    record.append({ kind: "action-dispatched", source: "rules", action: { type: "showSigns", presenter: "sibling", layout: "stagger", signs: IW6.signs.map((idea, i) => ({ idea, sibling: ["chick", "crocodile", "rabbit"][i], text: "t" })) } } as never);
  const pins = new Map<string, number>();
  const pin = (claim = "claim-1", removed = false) => {
    const prev = pins.get(claim) ?? null;
    const e = record.append({ kind: "thinking", box: "think", version: prev === null ? 1 : 2, previousSeq: prev, text: "Dry land burns faster.", because: "", frame: null, evidence: [], ideaSource: "student", kept: false, claim, form: "think", ...(removed ? { removed: true } : {}) } as never);
    pins.set(claim, e.seq);
    return e;
  };
  const prime = () => {
    showTriad();
    pin();
  };
  return { record, ev, run, answer, showTriad, pin, prime };
}
const IW6 = wildfireCurriculum.introTriads!.find((r) => r.id === "IW-6")!;

function fakeDispatch() {
  const requests: ActionRequest[] = [];
  let seq = 5000;
  const dispatch = (request: ActionRequest) => {
    requests.push(request);
    const outcome = Promise.resolve({ ok: true, seq: ++seq });
    return { accepted: outcome, completed: outcome };
  };
  return { requests, dispatch };
}

function mountWildfire(page: string, search: string) {
  const w = wildfireRecord(page);
  const surface = createSurface(app);
  const gate = fakeDispatch();
  const debug: Record<string, unknown> = {};
  const h = mountResources({ sim: wildfire, debug: debug as never, surface }, w.record, page, search, { dispatch: gate.dispatch })!;
  return { ...w, h, debug, ...gate };
}

const cards = (table: readonly ResourceOffer[]) => table.filter((o): o is ResourceCard => o.kind === "card");
const trayTitles = () => [...app.querySelectorAll<HTMLElement>('[data-testid="resource-card"]')].map((b) => b.textContent);

describe("R2: wildfire's cards and note in the tray", () => {
  it("the wildfire curriculum carries the table and the wording; every row the table names is a wildfire wording row", () => {
    expect(wildfireCurriculum.resources).toBe(WILDFIRE_RESOURCES);
    expect(wildfireCurriculum.wording).toBe(WILDFIRE_SCAFFOLD_WORDS);
    const ids = new Set(WILDFIRE_SCAFFOLD_WORDS.map((r) => r.id));
    for (const o of WILDFIRE_RESOURCES) {
      // Unit M1: with each offer's trayRow (the tray's short label), when it names one.
      const named = o.kind === "card" ? [o.titleRow, ...o.textRows, ...(o.trayRow ? [o.trayRow] : [])] : o.kind === "note" ? [o.titleRow, ...o.lineRows, ...(o.trayRow ? [o.trayRow] : [])] : [];
      for (const id of named) expect(ids.has(id), id).toBe(true);
    }
    // Changed: owner 2026-12-07, plan 019 6e (W5-W-risk-words as three cards). Was: [..., "suppression", "risk-words", "smoke", ...].
    expect(cards(WILDFIRE_RESOURCES).map((c) => c.id)).toEqual(["fire-triangle", "fire-natural", "how-fires-start", "suppression", "hazard-word", "impact-word", "risk-word", "smoke", "impacts", "containment", "warming", "uphill-why"]);
  });

  // Changed: owner 2026-12-07, plan 019 6e (W5-W-risk-words as three cards). Was: "without drafts=1 exactly the approved
  // cards can show; the draft card (risk-words) only with drafts=1, marked", with plain lacking "risk-words" and
  // cardLines(risk-words, "?resources=1&drafts=1") every line draft. Now no card is draft, and the three risk words show
  // without drafts=1, unmarked, each one string in flood's W9 form (its own title, no lines).
  it("without drafts=1 exactly the approved cards can show; the three risk-word cards are approved, unmarked, one string each", () => {
    const plain = cards(WILDFIRE_RESOURCES).filter((c) => cardLines(c, "?resources=1", WILDFIRE_SCAFFOLD_WORDS) !== null).map((c) => c.id);
    expect(plain).toEqual(cards(WILDFIRE_RESOURCES).map((c) => c.id));
    const words = ["hazard-word", "impact-word", "risk-word"].map((id) => cardLines(cards(WILDFIRE_RESOURCES).find((c) => c.id === id)!, "?resources=1", WILDFIRE_SCAFFOLD_WORDS)!);
    expect(words.map((w) => [w.title.text, w.title.draft, w.lines.length])).toEqual([
      ["Hazard: anything that can harm people or the environment; for wildfires, fire and smoke.", false, 0],
      ["Impact: what a hazard does, such as homes burning.", false, 0],
      ["Risk: how likely a hazard is to cause an impact.", false, 0],
    ]);
    const n = noteLines(WILDFIRE_RESOURCES.find((o) => o.kind === "note") as never, "?resources=1", WILDFIRE_SCAFFOLD_WORDS)!;
    expect([n.title.text, ...n.lines.map((l) => l.text)]).toEqual([
      "About this model",
      "This model shows how a fire spreads across the land. Some things are left out:",
      "Smoke is a wildfire hazard too, but this model does not show it.",
      "It shows where the fire burns, not the damage.",
      "It shows the land from above. It does not show what happens on the forest floor.",
      "The wind here stays the same for the whole run. Real winds can change.",
    ]);
  });

  // Unit M1 (the owner's G2 answer 10a=A, 2026-12-07): the three risk-word cards' tray labels are "Hazard", "Impact" and
  // "Risk" (rows W5-W-<word>-label, approved); the larger view keeps each card's approved string as its title. No other
  // offer names a tray row.
  it("M1: the three risk-word cards' tray labels are Hazard, Impact and Risk; each view keeps the card's own approved words", async () => {
    expect(WILDFIRE_RESOURCES.filter((o) => o.kind !== "dispute" && o.trayRow !== undefined).map((o) => [o.id, (o as ResourceCard).trayRow])).toEqual([
      ["hazard-word", "W5-W-hazard-label"],
      ["impact-word", "W5-W-impact-label"],
      ["risk-word", "W5-W-risk-label"],
    ]);
    const words = ["hazard-word", "impact-word", "risk-word"].map((id) => cardLines(cards(WILDFIRE_RESOURCES).find((c) => c.id === id)!, "?resources=1", WILDFIRE_SCAFFOLD_WORDS)!);
    expect(words.map((w) => [w.tray?.row, w.tray?.text, w.tray?.draft])).toEqual([
      ["W5-W-hazard-label", "Hazard", false],
      ["W5-W-impact-label", "Impact", false],
      ["W5-W-risk-label", "Risk", false],
    ]);
    expect(FLOOD_RESOURCES.some((o) => o.kind !== "dispute" && o.trayRow !== undefined)).toBe(false);
    const m = mountWildfire("a2p3", "?resources=1");
    m.answer("ST-W-033", "agree");
    await m.h.idle();
    // ST-W-033 also brings the impacts card (its own trigger), whose tray item keeps its title.
    expect(trayTitles().sort()).toEqual(["Hazard", "Impact", "Risk", "What wildfires can do"]);
    const full: Record<string, string> = {
      "hazard-word": "Hazard: anything that can harm people or the environment; for wildfires, fire and smoke.",
      "impact-word": "Impact: what a hazard does, such as homes burning.",
      "risk-word": "Risk: how likely a hazard is to cause an impact.",
    };
    for (const [id, title] of Object.entries(full)) {
      (app.querySelector(`[data-card="${id}"]`) as HTMLButtonElement).click();
      const view = app.querySelector('[data-testid="resource-view"]')!;
      expect(view.querySelector('[data-testid="resource-view-title"]')!.textContent).toBe(title);
      expect(view.querySelectorAll("p")).toHaveLength(0);
    }
    expect(app.querySelector("[data-wording]")).toBeNull();
  });

  it("mounts on a wildfire page: the tray is wildfire's, the note is in it from the start, unmarked, and nobody is ushered", async () => {
    const m = mountWildfire("a2p3", "?resources=1");
    await m.h.idle();
    expect(m.debug.resourcesRefused).toBeUndefined();
    expect(app.dataset.tray).toBe("wildfire");
    expect(app.querySelector('[data-testid="resource-note"]')!.textContent).toBe("About this model");
    expect(app.querySelector("[data-wording]")).toBeNull();
    expect(m.requests).toEqual([]);
  });

  // Plan 031, unit V (V3; named edit): primed first (the intro triad shown, a claim pinned), so this run is one started after
  // the pin. Was: a bare first run brought the card.
  it("a run's natural end on a2p3 brings the fire-triangle card, ushered by Hazbot; opening it shows its approved words", async () => {
    const m = mountWildfire("a2p3", "?resources=1");
    m.prime();
    m.run();
    await m.h.idle();
    expect(trayTitles()).toEqual(["The Fire Triangle"]);
    expect(m.requests.map((r) => r.action.type)).toEqual(["lookAt", "moveTo", "pointAt"]);
    (app.querySelector('[data-card="fire-triangle"]') as HTMLButtonElement).click();
    const view = app.querySelector('[data-testid="resource-view"]')!;
    expect([...view.querySelectorAll("p")].map((p) => p.textContent)).toEqual(["A fire needs three things: heat, fuel and oxygen. Fuel is anything that can burn, like dry grass, leaves and trees."]);
    expect(view.querySelector("img, video")).toBeNull();
  });

  it("a run that is cut (Restart) brings nothing; a run's end on a2p5 brings the matchstick card only with pictures=1", async () => {
    const cut = mountWildfire("a2p3", "?resources=1");
    cut.ev("SimulationStarted", {});
    cut.ev("SimulationRestarted");
    await cut.h.idle();
    expect(trayTitles()).toEqual([]);
    document.body.replaceChildren((app = document.createElement("div")));
    // Plan 031, unit V (V3; named edit): primed (was a bare run).
    const plain = mountWildfire("a2p5", "?resources=1");
    plain.prime();
    plain.run();
    await plain.h.idle();
    expect(trayTitles()).toEqual(["The Fire Triangle"]);
    document.body.replaceChildren((app = document.createElement("div")));
    const pics = mountWildfire("a2p5", `?resources=1&${PICTURES_PARAM}=1`);
    pics.prime();
    pics.run();
    await pics.h.idle();
    expect(trayTitles()).toEqual(["The matchstick experiment", "The Fire Triangle"]);
  });

  // Plan 031, unit V (V3): the fix's test. Fails without the card's `holdUntil` (wildfire-830/resources.ts).
  it("plan 031 V3: the fire-triangle card waits for the intro triad, a pinned claim and a run started after the pin", async () => {
    const m = mountWildfire("a2p3", "?resources=1");
    m.run();
    await m.h.idle();
    expect(trayTitles()).toEqual([]);
    expect(m.requests).toEqual([]);
    m.showTriad();
    m.run();
    await m.h.idle();
    expect(trayTitles()).toEqual([]);
    // A run that was started before the pin and ends after it does not count.
    m.ev("SimulationStarted", {});
    m.pin();
    m.ev("SimulationEnded", { reason: "ByItself" });
    await m.h.idle();
    expect(trayTitles()).toEqual([]);
    m.run();
    await m.h.idle();
    expect(trayTitles()).toEqual(["The Fire Triangle"]);
    expect(m.requests.map((r) => r.action.type)).toEqual(["lookAt", "moveTo", "pointAt"]);
  });
  it("plan 031 V3: a claim pinned and then removed does not count; with no triad shown nothing counts", async () => {
    const a = mountWildfire("a2p3", "?resources=1");
    a.showTriad();
    a.pin();
    a.pin("claim-1", true);
    a.run();
    await a.h.idle();
    expect(trayTitles()).toEqual([]);
    document.body.replaceChildren((app = document.createElement("div")));
    const b = mountWildfire("a2p3", "?resources=1");
    b.pin();
    b.run();
    await b.h.idle();
    expect(trayTitles()).toEqual([]);
  });

  it("never as a correction: the suppression card is withheld while the latest stance on ST-W-022 is agree (the owner's B)", () => {
    const w = wildfireRecord("a2p4");
    w.answer("ST-W-022", "agree");
    w.answer("ST-W-022", "wonder");
    const r = resourcesDue(w.record.entries(), "a2p4", WILDFIRE_RESOURCES, { lifecycle: wildfireRunLifecycle });
    expect(r.due.map((d) => d.offer)).toEqual([]);
    expect(r.withheld.map((x) => x.offer)).toEqual(["suppression"]);
    const v = wildfireRecord("a2p4");
    v.answer("ST-W-022", "wonder");
    expect(resourcesDue(v.record.entries(), "a2p4", WILDFIRE_RESOURCES, { lifecycle: wildfireRunLifecycle }).due.map((d) => d.offer)).toEqual(["suppression"]);
  });

  it("an event trigger reads its data field: ZoneUpdated with vegetation Forest With Suppression brings the suppression card", () => {
    const w = wildfireRecord("a2p4");
    w.ev("ZoneUpdated", { zone: 0, vegetation: "Forest" });
    expect(resourcesDue(w.record.entries(), "a2p4", WILDFIRE_RESOURCES, { lifecycle: wildfireRunLifecycle }).due).toEqual([]);
    w.ev("ZoneUpdated", { zone: 0, vegetation: "Forest With Suppression" });
    expect(resourcesDue(w.record.entries(), "a2p4", WILDFIRE_RESOURCES, { lifecycle: wildfireRunLifecycle }).due.map((d) => d.offer)).toEqual(["suppression"]);
  });
});

describe("R2: the module pictures, internal testing only (pictures=1)", () => {
  // Plan 019, unit AM1 (named edit; the plan's amendment "(the owner, 2026-12-11): the "About this model" modals"; the
  // owner cleared the module's pictures for product use, 2026-12-08): no picture is internal-test-only any more; a
  // module picture's licence is "cleared" (CI-a2p5-22294 stays "established"), and our own capture "own-capture". Was:
  // every picture internalTestOnly true and "not-established" but CI-a2p5-22294. The notes' pictures are checked too.
  it("every picture is marked: its licence, not internal-test-only, a file under its curriculum's folder; CI-a2p5-22294 established, our captures own-capture, the rest cleared", () => {
    for (const [table, folder] of [[FLOOD_RESOURCES, "flood/"], [WILDFIRE_RESOURCES, "wildfire/"]] as const) {
      for (const c of table.filter((o): o is ResourceCard | ResourceNoteSpec => o.kind === "card" || o.kind === "note")) {
        for (const m of c.media ?? []) {
          expect(m.src.startsWith(folder), m.src).toBe(true);
          expect(m.internalTestOnly, m.ref).toBe(false);
          expect(m.licence, m.ref).toBe(m.ref === "CI-a2p5-22294" ? "established" : m.ref.startsWith("own-capture:") ? "own-capture" : "cleared");
        }
      }
    }
  });

  // Plan 019, unit AM1 (named edit): pictures=1 is in flood's and wildfire's profiles (the owner's "they need images",
  // 2026-12-11), in no other. Was: "no defaults profile turns pictures on (OD13: the owner's)".
  it("flood's and wildfire's profiles turn pictures on; no other profile does", () => {
    for (const [key, params] of Object.entries(DEFAULTS_PROFILE)) {
      const on = params.some(([k, v]) => k === PICTURES_PARAM && v === "1");
      expect(on, key).toBe(key === "flooding-model" || key === "wildfire-model");
    }
  });

  it("without pictures=1 no picture or video is drawn, in the tray or the view", async () => {
    const m = mountWildfire("a2p3", "?resources=1");
    // Plan 031, unit V (V3; named edit): primed (was a bare run).
    m.prime();
    m.run();
    await m.h.idle();
    (app.querySelector('[data-card="fire-triangle"]') as HTMLButtonElement).click();
    expect(app.querySelector("img, video")).toBeNull();
  });

  // Named edit (plan 019, the owner's answer on AM2, 2026-12-11: no thumbnail in the tray; a tray item is its words only). Was: "a card has a thumbnail".
  it("with pictures=1 a card's tray item is its words only, and its view has the pictures after its words, each alt=\"\" and marked; the words are unchanged", async () => {
    const m = mountWildfire("a2p3", "?resources=1&pictures=1");
    // Plan 031, unit V (V3; named edit): primed (was a bare run).
    m.prime();
    m.run();
    await m.h.idle();
    const item = app.querySelector('[data-card="fire-triangle"]') as HTMLButtonElement;
    expect(item.textContent).toBe("The Fire Triangle");
    expect(item.querySelector("img, video")).toBeNull();
    item.click();
    const view = app.querySelector('[data-testid="resource-view"]')!;
    // Plan 019, unit AM1 (named edit): "cleared", and no internal-test-only mark. Was: "not-established" and "". Read on
    // the view's picture now that the tray has none.
    const pic = view.querySelector<HTMLElement>('[data-testid="resource-view-picture"]')!;
    expect(pic.getAttribute("alt")).toBe("");
    expect(pic.dataset.licence).toBe("cleared");
    expect(pic.dataset.internalTestOnly).toBeUndefined();
    const body = view.querySelector(".resource-view-body")!;
    expect([...body.children].map((el) => el.tagName)).toEqual(["H2", "P", "DIV"]);
    expect([...view.querySelectorAll('[data-testid="resource-view-picture"]')].map((i) => i.getAttribute("src"))).toEqual([`${RESOURCE_MEDIA_BASE}wildfire/FireTriangle.png`]);
  });

  it("a picture whose file does not load is removed, and the card keeps its words with nothing said about it", async () => {
    const m = mountWildfire("a2p3", "?resources=1&pictures=1");
    // Plan 031, unit V (V3; named edit): primed (was a bare run).
    m.prime();
    m.run();
    await m.h.idle();
    const item = app.querySelector('[data-card="fire-triangle"]') as HTMLButtonElement;
    // Named edit (plan 019, the owner's answer on AM2, 2026-12-11: no thumbnail in the tray; a tray item is its words only).
    expect(item.querySelector("img")).toBeNull();
    expect(item.textContent).toBe("The Fire Triangle");
    item.click();
    const view = app.querySelector('[data-testid="resource-view"]')!;
    view.querySelector('[data-testid="resource-view-picture"]')!.dispatchEvent(new Event("error"));
    expect(view.querySelector('[data-testid="resource-view-media"]')).toBeNull();
    expect(view.textContent).toBe("The Fire TriangleA fire needs three things: heat, fuel and oxygen. Fuel is anything that can burn, like dry grass, leaves and trees.");
  });

  it("the matchstick card's view holds the video (controls, muted, its source under wildfire/)", async () => {
    const m = mountWildfire("a2p5", "?resources=1&pictures=1");
    m.run();
    await m.h.idle();
    const item = app.querySelector('[data-card="uphill-why"]') as HTMLButtonElement;
    expect(item.querySelector("img, video")).toBeNull();
    item.click();
    const video = app.querySelector<HTMLVideoElement>('[data-testid="resource-view-video"]')!;
    expect(video.controls).toBe(true);
    expect(video.muted).toBe(true);
    expect(video.querySelector("source")!.getAttribute("src")).toBe(`${RESOURCE_MEDIA_BASE}wildfire/Matchstick-slope.mp4`);
    expect(app.querySelector('[data-testid="resource-view"] p')!.textContent).toBe("Watch which way each match's flame goes at first. Where is the fire's heat going?");
  });

  it("flood: a risk card's posing brings the three risk words and the impacts gallery only with pictures=1; without it the offers are as before", async () => {
    const posing = (r: LiveRecord, id: string) => r.record.append({ kind: "statement", statementId: id, presenter: "activity", words: "w", response: null, supportSeq: null } as never);
    const run = async (search: string) => {
      document.body.replaceChildren((app = document.createElement("div")));
      const r = new LiveRecord("a2p6", "r2-flood");
      const gate = fakeDispatch();
      const h = mountResources({ sim: flood, debug: {} as never, surface: createSurface(app) }, r.record, "a2p6", search, { siblings: [...SIBLINGS], dispatch: gate.dispatch, exposedOf: nothingExposed })!;
      posing(r, "ST-F-013");
      await h.idle();
      return { due: h.due().due.map((d) => d.offer), titles: trayTitles() };
    };
    expect(await run("?resources=1")).toEqual({ due: ["risk-claims"], titles: [] });
    expect(await run("?resources=1&pictures=1")).toEqual({
      due: ["risk-claims", "hazard-word", "impact-word", "risk-word", "impacts"],
      titles: ["What floods can do", "Risk. Homes beside a river, with a storm coming.", "Impact: the harm a flood does, like a flooded home.", "Hazard: something that can harm people, their homes or the things they need."],
    });
  });
});
