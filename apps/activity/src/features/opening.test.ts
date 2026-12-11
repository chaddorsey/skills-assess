// @vitest-environment jsdom
// Plan 010, unit C11: the pre-simulation opening (features/opening.ts). The
// switch (off: nothing at all), which page, the always-live "Start Exploring",
// the answers' versions, form B's place, and the order with the tour and the
// engine. jsdom plays no video: the clip's element and attributes are checked,
// not its playback.
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  EVO_OPENING,
  FLOOD_OPENING,
  OPENINGS,
  OPENING_WORDS,
  WILDFIRE_OPENING,
  type EvidenceEntry,
  type OpeningContent,
  type StreamEvent,
} from "@hazbot/contracts";
import { createRecord, type EvidenceRecord } from "../evidence/record";
import { createMemoryStore } from "../evidence/store";
import { createSurface } from "../surface";
import { SIMS } from "../sims/index";
import { curriculumOf } from "../curricula/index";
import { wildfireAdapter } from "../sims/wildfire-model/adapter";
import { guardNetwork } from "../engine/external/world.testkit";
import { busyOf, createOpeningState, mountOpening, openingFor, openingForm, planAnswer} from "./opening";
import { mountTour } from "./tour-mount";

guardNetwork();
// jsdom plays no media: play and pause do nothing here.
HTMLMediaElement.prototype.play = () => Promise.resolve();
HTMLMediaElement.prototype.pause = () => {};

const FORBIDDEN = ["correct", "incorrect", "wrong", "failed", "mistake", "properly"];

function page(sim = "wildfire-model", pageId = "a2p3", search = "?opening=modal", entries?: EvidenceRecord) {
  document.body.replaceChildren();
  const app = document.createElement("main");
  document.body.appendChild(app);
  const surface = createSurface(app);
  const record = entries ?? createRecord({ store: createMemoryStore(), now: () => 1000, sessionId: "s" });
  if (!entries) record.setRung(pageId);
  const debug: Record<string, unknown> = {};
  let dismissedCalls = 0;
  const opening = mountOpening({ sim: SIMS[sim]!, surface, debug: debug as never }, record, pageId, () => dismissedCalls++, search);
  return { app, surface, record, debug, opening, dismissedCalls: () => dismissedCalls };
}
const q = (testid: string) => document.querySelector<HTMLElement>(`[data-testid="${testid}"]`);
const openingEntries = (r: EvidenceRecord) => r.entries().filter((e) => e.kind === "opening");
const type = (testid: string, text: string) => {
  const area = q(testid) as HTMLTextAreaElement;
  area.value = text;
  area.dispatchEvent(new Event("change"));
};

describe("the switch", () => {
  it("off: for each of these URLs nothing is created, nothing is written, no debug entry", () => {
    const urls = ["", "?engine=causal", "?engine=causal&tour=1", "?inspect=1", "?family=1", "?page=a2p3&engine=causal&nextbutton=0", "?script=fixture-cross", "?sim=flooding-model&page=a1p7"];
    for (const [sim, p] of [["wildfire-model", "a2p3"], ["flooding-model", "a1p7"]] as const) {
      for (const search of urls) {
        const w = page(sim, p, search);
        const before = w.record.entries().length;
        expect(w.opening, `${sim} ${search}`).toBeNull();
        expect(w.record.entries(), `${sim} ${search}`).toHaveLength(before);
        expect(q("opening"), `${sim} ${search}`).toBeNull();
        expect(document.querySelector("dialog")).toBeNull();
        expect(w.surface.root.dataset.opening).toBeUndefined();
        expect(w.debug, `${sim} ${search}`).toEqual({});
      }
    }
  });

  it("only modal or beside turns it on; any other value is refused with a stated reason and creates nothing", () => {
    expect(openingForm("?opening=modal")).toBe("modal");
    expect(openingForm("?opening=beside")).toBe("beside");
    expect(openingForm("?tour=1")).toBeNull();
    for (const search of ["?opening=1", "?opening=", "?opening=A", "?opening=Modal", "?opening=true"]) {
      const w = page("wildfire-model", "a2p3", search);
      expect(w.opening, search).toBeNull();
      expect(w.debug.openingRefused, search).toMatch(/is refused: use opening=modal or opening=beside/);
      expect(q("opening")).toBeNull();
      expect(openingEntries(w.record)).toEqual([]);
    }
  });
});

describe("which page", () => {
  // Plan 028, unit OP (named edit; was the title "...: wildfire a2p3, flood a1p7; none on Connected Bio" and no
  // evolution-readiness term in `want`): Evolution Readiness's opening is on a1p1 (contracts EVO_OPENING).
  // Plan 028 INT2 (the rename's mapping; was "evolution-readiness a1p1" in the title and `p.id === "a1p1"`): a1p3.
  it("only the first page of each simulation's first activity: wildfire a2p3, flood a1p7, evolution-readiness a1p3; none on Connected Bio", () => {
    for (const [key, adapter] of Object.entries(SIMS)) {
      for (const p of adapter.pages.list) {
        const want = (key === "wildfire-model" && p.id === "a2p3") || (key === "flooding-model" && p.id === "a1p7") || (key === "evolution-readiness" && p.id === "a1p3");
        expect(openingFor(key, p.id) !== null, `${key} ${p.id}`).toBe(want);
        const w = page(key, p.id, "?opening=beside");
        expect(w.opening !== null, `${key} ${p.id} mounted`).toBe(want);
        if (!want) expect(w.debug.openingRefused).toMatch(/no opening on page/);
      }
    }
  });

  // Plan 028, unit OP (named edit; was `expect(list[0]!.id).toBe(c.page)` for every opening): Evolution Readiness's
  // adapter lists its 24 bare model pages (no activity) before the 21 curriculum pages, so its default (first listed)
  // page is a model, "five-sunlight-one-plant", not a curriculum page. Its opening's page is instead the first of its
  // curriculum's pages and of its page order (a1p1, the same model; a1p3 since plan 028 INT2's rename). Wildfire and flood keep the original assertion.
  // Plan 028, unit OP: no drafts=1 is needed (the words are approved; this feature reads no curriculum's `drafts`), and
  // until evo-opening.mp4 exists the clip's `error` takes the student straight to the two questions.
  it("evolution-readiness a1p3 mounts its opening without drafts=1; a clip that cannot play goes to the owner's two questions", () => {
    const w = page("evolution-readiness", "a1p3", "?opening=modal");
    expect(w.opening!.content).toBe(EVO_OPENING);
    w.opening!.attach();
    expect(openingEntries(w.record)).toEqual([expect.objectContaining({ openingId: "evo-opening", phase: "shown", form: "modal" })]);
    expect(q("opening-video")!.getAttribute("src")).toBe("/opening/evo-opening.mp4");
    q("opening-video")!.dispatchEvent(new Event("error"));
    expect(q("opening-questions")!.hidden).toBe(false);
    expect([...q("opening-questions")!.querySelectorAll("label")].map((l) => l.textContent)).toEqual(EVO_OPENING.questions.map((x) => x.text));
  });

  it("that page is the simulation's default (first listed) page (evolution-readiness: its curriculum's first page) and has the lowest activity number", () => {
    for (const c of Object.values(OPENINGS)) {
      const list = SIMS[c.sim]!.pages.list as readonly { id: string; sourceActivity?: number }[];
      if (c.sim === "evolution-readiness") {
        const cur = curriculumOf(c.sim)!;
        expect(cur.pages!.ids[0]).toBe(c.page);
        expect(cur.pageOrder![0]).toBe(c.page);
      } else expect(list[0]!.id).toBe(c.page);
      const first = list.find((p) => p.id === c.page)!;
      expect(list.every((p) => (p.sourceActivity ?? Infinity) >= first.sourceActivity!)).toBe(true);
    }
  });
});

describe("the owner's wording, fixed", () => {
  it("captions, questions and the button are the owner's words exactly", () => {
    expect(WILDFIRE_OPENING.clip.captions).toEqual([
      "Wildfires affect people all over the world.",
      "They can damage homes and change landscapes.",
      "Wildfires may have affected you or people you know.",
    ]);
    expect(WILDFIRE_OPENING.questions.map((x) => x.text)).toEqual([
      "What do you know about wildfires and what causes them?",
      "What are some things you wonder about or would like to know about wildfires?",
    ]);
    expect(FLOOD_OPENING.clip.captions).toEqual([
      "Floods affect people all over the world.",
      "They can damage homes and change landscapes.",
      "Floods may have affected you or people you know.",
    ]);
    expect(FLOOD_OPENING.questions.map((x) => x.text)).toEqual([
      "What do you know about floods and what causes them?",
      "What are some things you wonder about or would like to know about floods?",
    ]);
    expect(OPENING_WORDS.startExploring).toBe("Start Exploring");
  });

  // Plan 028, unit OP: the Evolution Readiness opening's captions are the owner's, approved 2026-12-10
  // (docs/completion/028-OWNER-ANSWERS-2026-12-10.md, row D-opening-captions). Plan 028, unit SQ (named edit; was the
  // owner's know/wonder questions, rows D-opening-know and D-opening-wonder): the questions are the real unit's three
  // discovery questions, verbatim (opening-real.json OP-E-wonder-1 … 3), the second and third sharing the wonder slot.
  it("the Evolution Readiness captions are the owner's words; the questions are the real unit's three, verbatim", () => {
    expect(EVO_OPENING.clip.captions).toEqual([
      "Plants and animals live almost everywhere on Earth.",
      "Some do well in one place and poorly in another.",
      "You may have noticed this where you live.",
    ]);
    expect(EVO_OPENING.questions.map((x) => [x.id, x.text])).toEqual([
      ["know", "Where did all life come from?"],
      ["wonder", "Why have some plants and animals died while others survived? Why are there so many different forms of life?"],
    ]);
    const real = JSON.parse(readFileSync(join(__dirname, "../../../../docs/pedagogy/review/evo-real-2026-12-10/opening-real.json"), "utf8")) as { wonder: { text: string }[] };
    expect(EVO_OPENING.questions.map((x) => x.text).join(" ")).toBe(real.wonder.map((w) => w.text).join(" "));
    expect(EVO_OPENING).toMatchObject({ id: "evo-opening", sim: "evolution-readiness", page: "a1p3", clip: { src: "/opening/evo-opening.mp4", poster: "/opening/evo-opening.jpg" } });
  });

  it("the wildfire credits attribute the three CC BY 2.0 shots to the Bureau of Land Management", () => {
    const cc = WILDFIRE_OPENING.credits.filter((c) => c.licence === "CC BY 2.0");
    expect(cc).toHaveLength(3);
    for (const c of cc) {
      expect(c.author).toContain("Bureau of Land Management");
      expect(c.licenceUrl).toBe("https://creativecommons.org/licenses/by/2.0/");
    }
  });

  // Plan 028, unit MEDIA (docs/completion/028-MEDIA.md): the four clips the owner approved (DL-OPV-1, 3, 5, 7), in
  // shot order, each licence as read on its Commons page on 2026-12-11 UTC (apps/activity/public/opening/SOURCES.md).
  it("the evo credits name the four approved clips in shot order, with a deed for each Creative Commons licence", () => {
    expect(EVO_OPENING.credits.map((c) => [c.title, c.licence, c.licenceUrl])).toEqual([
      ["Grand Canyon National Park: B-roll Video - Cactus Flowers & Pollinators", "CC BY 2.0", "https://creativecommons.org/licenses/by/2.0/"],
      ["Rock Ptarmigans Iceland Snaefellsnes 2012", "Public domain", null],
      ["Mountain Moment: Call of the Pika", "CC BY 3.0", "https://creativecommons.org/licenses/by/3.0/"],
      ["Bumblebee on flowers", "CC0 1.0", "https://creativecommons.org/publicdomain/zero/1.0/"],
    ]);
    for (const c of EVO_OPENING.credits) expect(c.sourceUrl).toMatch(/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/);
  });

  // Plan 028, unit SQ (was: every opening printed the DoD line): the DoD line only where the clip holds DoD footage.
  it("the DoD credits line shows only for an opening whose clip holds DoD footage (wildfire, flood; not evo)", () => {
    expect(Object.values(OPENINGS).map((c) => [c.id, c.dodFootage])).toEqual([["wildfire-opening", true], ["flood-opening", true], ["evo-opening", false]]);
    for (const [sim, pageId, dod] of [["wildfire-model", "a2p3", true], ["flooding-model", FLOOD_OPENING.page, true], ["evolution-readiness", "a1p3", false]] as const) {
      page(sim, pageId, "?opening=modal").opening!.attach();
      const ps = [...q("opening-credits")!.querySelectorAll(":scope > p")].map((p) => p.textContent);
      expect([sim, ps]).toEqual([sim, dod ? [OPENING_WORDS.creditsChanged, OPENING_WORDS.creditsDod] : [OPENING_WORDS.creditsChanged]]);
    }
  });

  it("no opening string holds a word design rule 4 forbids", () => {
    const strings = [...Object.values(OPENINGS).flatMap((c: OpeningContent) => [...c.clip.captions, ...c.questions.map((x) => x.text), ...c.credits.flatMap((x) => [x.title, x.author, x.licence])]), ...Object.values(OPENING_WORDS)];
    for (const s of strings) for (const w of FORBIDDEN) expect(s.toLowerCase(), s).not.toContain(w);
  });
});

describe("form A, the modal", () => {
  it("shows the clip (autoplay, muted, playsinline, poster) with the captions as text, and writes a `shown` entry", () => {
    const w = page();
    w.opening!.attach();
    const d = q("opening")!;
    expect(d.tagName).toBe("DIALOG");
    expect(d.hasAttribute("open")).toBe(true);
    expect(d.dataset.form).toBe("modal");
    const v = q("opening-video") as HTMLVideoElement;
    expect(v.getAttribute("src")).toBe("/opening/wildfire-opening.mp4");
    expect(v.getAttribute("poster")).toBe("/opening/wildfire-opening.jpg");
    for (const a of ["autoplay", "muted", "playsinline"]) expect(v.hasAttribute(a), a).toBe(true);
    expect(v.hasAttribute("controls")).toBe(false);
    expect([...q("opening-transcript")!.querySelectorAll("p")].map((p) => p.textContent)).toEqual([...WILDFIRE_OPENING.clip.captions]);
    expect(d.getAttribute("aria-labelledby")).toBe(q("opening-transcript")!.id);
    expect(openingEntries(w.record)).toMatchObject([{ kind: "opening", openingId: "wildfire-opening", phase: "shown", form: "modal", rung: "a2p3" }]);
    expect(q("opening-credits")!.textContent).toContain("Bureau of Land Management");
  });

  it("'Start Exploring' is live at once and in every state, and dismisses at once with the answers empty: nothing but `shown` and `dismissed` is written", async () => {
    const w = page();
    expect(w.opening!.busy()).toBe(true);
    w.opening!.attach();
    const start = q("opening-start") as HTMLButtonElement;
    const live = () => expect(start.disabled || start.hasAttribute("disabled") || start.getAttribute("aria-disabled") === "true").toBe(false);
    live();
    expect(start.textContent).toBe("Start Exploring");
    // The questions are reachable without waiting for the clip.
    q("opening-to-questions")!.click();
    expect(q("opening-questions")!.hidden).toBe(false);
    expect(q("opening-clip")!.hidden).toBe(true);
    live();
    q("opening-watch-again")!.click();
    expect(q("opening-clip")!.hidden).toBe(false);
    live();
    // A clip that cannot play goes straight to the questions.
    q("opening-video")!.dispatchEvent(new Event("error"));
    expect(q("opening-questions")!.hidden).toBe(false);
    live();
    start.click();
    await w.opening!.whenDismissed;
    expect(w.opening!.busy()).toBe(false);
    expect(q("opening")).toBeNull();
    expect(w.dismissedCalls()).toBe(1);
    const [s, dis] = openingEntries(w.record);
    expect(openingEntries(w.record)).toHaveLength(2);
    expect(dis).toMatchObject({ phase: "dismissed", shownSeq: s!.seq });
  });

  it("Escape (the dialog's cancel) dismisses it as 'Start Exploring' does", async () => {
    const w = page();
    w.opening!.attach();
    q("opening")!.dispatchEvent(new Event("cancel", { cancelable: true }));
    await w.opening!.whenDismissed;
    expect(openingEntries(w.record).map((e) => (e as { phase: string }).phase)).toEqual(["shown", "dismissed"]);
  });
});

describe("the answers: saved on leaving a field or on 'Start Exploring'; versions, never an altered entry", () => {
  it("an answer is saved when the field is left; the same text again writes nothing; an edit writes version 2; empty writes nothing", async () => {
    const w = page();
    w.opening!.attach();
    q("opening-to-questions")!.click();
    type("opening-answer-know", "  Lightning and campfires.  ");
    type("opening-answer-know", "Lightning and campfires.");
    type("opening-answer-wonder", "   ");
    type("opening-answer-know", "Lightning, campfires and dry wind.");
    // Typed, not yet left: saved by "Start Exploring".
    (q("opening-answer-wonder") as HTMLTextAreaElement).value = "Why do some fires jump roads?";
    const frozen = JSON.stringify(w.record.entries());
    q("opening-start")!.click();
    await w.opening!.whenDismissed;
    // Append-only: every entry written before is unchanged.
    expect(JSON.stringify(w.record.entries().slice(0, JSON.parse(frozen).length))).toBe(frozen);
    const all = openingEntries(w.record) as Extract<EvidenceEntry, { kind: "opening" }>[];
    const shownSeq = all[0]!.seq;
    expect(all.map((e) => e.phase)).toEqual(["shown", "answer", "answer", "answer", "dismissed"]);
    const [, v1, v2, wonder] = all as unknown as Record<string, unknown>[];
    expect(v1).toMatchObject({ questionId: "know", question: WILDFIRE_OPENING.questions[0].text, text: "Lightning and campfires.", version: 1, previousSeq: null, shownSeq, assistance: "prompted-neutral", supportSeq: null });
    expect(v2).toMatchObject({ questionId: "know", text: "Lightning, campfires and dry wind.", version: 2, previousSeq: v1!.seq });
    expect(wonder).toMatchObject({ questionId: "wonder", question: WILDFIRE_OPENING.questions[1].text, text: "Why do some fires jump roads?", version: 1, previousSeq: null });
    // After dismissal nothing more is written.
    const n = w.record.entries().length;
    w.opening!.dismiss();
    expect(w.record.entries()).toHaveLength(n);
  });

  it("planAnswer: nothing for empty or unchanged text", () => {
    const r = createRecord({ store: createMemoryStore(), now: () => 1, sessionId: "s" });
    const st = createOpeningState(r, FLOOD_OPENING, "beside");
    st.show();
    expect(planAnswer(r.entries(), FLOOD_OPENING, st.shownSeq()!, "know", " \n ")).toBeNull();
    st.save("know", "Heavy rain.");
    expect(planAnswer(r.entries(), FLOOD_OPENING, st.shownSeq()!, "know", "Heavy rain. ")).toBeNull();
    expect(planAnswer(r.entries(), FLOOD_OPENING, st.shownSeq()!, "know", "Heavy rain and rivers.")).toMatchObject({ version: 2 });
  });

  it("a reload after the opening was dismissed does not show it again; a reload before shows it with the answers so far", () => {
    const store = createMemoryStore();
    const r1 = createRecord({ store, now: () => 1, sessionId: "s" });
    r1.setRung("a2p3");
    const a = page("wildfire-model", "a2p3", "?opening=modal", r1);
    a.opening!.attach();
    type("opening-answer-know", "Dry grass.");
    // Reloaded before dismissal: shown again, the field holds the saved answer.
    const r2 = createRecord({ store: createMemoryStore(store.load()), now: () => 2, sessionId: "s" });
    const b = page("wildfire-model", "a2p3", "?opening=modal", r2);
    b.opening!.attach();
    expect((q("opening-answer-know") as HTMLTextAreaElement).value).toBe("Dry grass.");
    b.opening!.dismiss();
    const c = page("wildfire-model", "a2p3", "?opening=modal", r2);
    expect(c.opening).toBeNull();
    expect(c.debug.openingRefused).toMatch(/already dismissed/);
  });

  it("leaving the page with the opening up dismisses it (it belongs to its page only)", async () => {
    const w = page("wildfire-model", "a2p3", "?opening=beside");
    w.opening!.attach();
    w.record.setRung("a2p4");
    await w.opening!.whenDismissed;
    expect(openingEntries(w.record).at(-1)).toMatchObject({ phase: "dismissed", rung: "a2p4" });
  });
});

describe("form B, beside the simulation", () => {
  it("sits at the top of the left column, outside the simulation's cell, never a dialog; dismissal removes it and the column's widening", async () => {
    const w = page("flooding-model", "a1p7", "?opening=beside");
    const filler = document.createElement("div");
    w.surface.thinking.appendChild(filler);
    w.opening!.attach();
    const el = q("opening")!;
    expect(el.tagName).toBe("SECTION");
    expect(w.surface.thinking.firstElementChild).toBe(el);
    expect(w.surface.simSlot.contains(el)).toBe(false);
    expect(w.surface.root.dataset.opening).toBe("beside");
    expect(document.querySelector("dialog")).toBeNull();
    expect((q("opening-video") as HTMLVideoElement).getAttribute("src")).toBe("/opening/flood-opening.mp4");
    expect((q("opening-start") as HTMLButtonElement).disabled).toBe(false);
    q("opening-start")!.click();
    await w.opening!.whenDismissed;
    expect(q("opening")).toBeNull();
    expect(w.surface.root.dataset.opening).toBeUndefined();
    expect(w.surface.thinking.firstElementChild).toBe(filler);
    expect(openingEntries(w.record).map((e) => (e as { phase: string }).phase)).toEqual(["shown", "dismissed"]);
  });
});

describe("order: the opening first, then the tour, then the engine's rules (the owner's Q7)", () => {
  it("busyOf: no part, no busy (the engine is given none, as before); else busy while any part is", () => {
    expect(busyOf(null, null)).toBeUndefined();
    let a = true;
    let b = false;
    const both = busyOf({ busy: () => a }, { busy: () => b })!;
    expect(both()).toBe(true);
    a = false;
    expect(both()).toBe(false);
    b = true;
    expect(both()).toBe(true);
    expect(busyOf(null, { busy: () => false })!()).toBe(false);
  });

  it("the tour (tour=1) waits while the opening is up and plays only after it is dismissed", async () => {
    const w = page("wildfire-model", "a2p3", "?opening=modal&tour=1");
    const listeners = new Set<(e: StreamEvent) => void>();
    const dispatched: { action: { type: string }; at: number }[] = [];
    const ctx = { sim: wildfireAdapter, debug: w.debug, host: { subscribe: (l: (e: StreamEvent) => void) => (listeners.add(l), () => listeners.delete(l)) } };
    const handle = Promise.resolve({ ok: true as const, seq: 0 });
    const actions = {
      record: w.record,
      dispatcher: {
        dispatch: (r: { action: { type: string } }) => {
          dispatched.push({ action: r.action, at: w.record.entries().at(-1)!.seq });
          return { accepted: handle, completed: handle };
        },
        cancelOwner: () => 0,
      },
      hazbotReady: Promise.resolve(true),
      locate: () => ({ x: 50, y: 50 }),
      frameBox: () => ({ x: 0, y: 0, width: 100, height: 100 }),
    };
    const tour = mountTour(ctx as never, actions as never, { ready: () => true }, () => false, () => {}, "?opening=modal&tour=1", w.opening!.whenDismissed)!;
    const busy = busyOf(tour, w.opening)!;
    w.opening!.attach();
    await new Promise((r) => setTimeout(r, 1200));
    expect(tour.status().visits[0]).toMatchObject({ page: "a2p3", startSeq: null, end: null });
    expect(tour.status().state).toBe("waiting");
    expect(dispatched).toEqual([]);
    expect(busy()).toBe(true);
    q("opening-start")!.click();
    await w.opening!.whenDismissed;
    const dismissedSeq = w.record.entries().at(-1)!.seq;
    for (let i = 0; i < 40 && tour.status().visits[0]!.startSeq === null; i++) await new Promise((r) => setTimeout(r, 100));
    expect(tour.status().visits[0]!.startSeq).toBeGreaterThanOrEqual(dismissedSeq);
    expect(dispatched.length).toBeGreaterThan(0);
    expect(dispatched[0]!.at).toBeGreaterThanOrEqual(dismissedSeq);
    expect(busy()).toBe(true); // the tour now plays
    tour.dispose();
  });
});

