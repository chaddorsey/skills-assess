// Plan 028, unit LO (docs/completion/028-LO.md; the owner's O-prompts = yes, plan 028 section 8h: "Carry each real
// page's own prompt into the app, as flood does"): the real Concord pages' prompts as Evolution Readiness framing rows
// (W-FR-E-*, EVO_FRAMING_WORDS), placed by ER_FRAMING exactly as flood's framing lines are (contracts ContextFraming):
// card lines under the central question of the deck shown on the page (features/context.ts `resolveDeck`), and captions
// on the page tour's step that rings the control (features/tour-captions.ts). Every row is a DRAFT: a card line shows
// only with drafts=1, marked; a caption never shows until approved; with no switch nothing on the page changes.
import { EVO_CONTEXT_WORDS, EVO_FRAMING_WORDS } from "@hazbot/contracts";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { resolveDeck } from "../../features/context";
import { approvedCaptions, captionPlacement, captionedTours } from "../../features/tour-captions";
import { erScriptsAt } from "../../sims/evolution-readiness/scripts";
import { ER_CONTEXT, ER_CONTEXT_DECKS, ER_FRAMING } from "./context";
import { erCurriculum } from "./index";

const ROOT = resolve(process.cwd(), "../..");
const prompts = JSON.parse(readFileSync(resolve(ROOT, "docs/pedagogy/review/evo-real-2026-12-10/prompts-real.json"), "utf8")) as {
  pages: { page: string; locator: string; texts: { text: string }[]; questions: { prompt: string }[] }[];
};
const store = JSON.parse(readFileSync(resolve(ROOT, "docs/pedagogy/store/authored/scaffold-wording-evo.json"), "utf8")) as {
  framing: { id: string; text: string; basis: string; locator: string; paraphraseOf?: string }[];
};
// scripts/pedagogy-scaffold-wording.mjs evoPromptWords, restated: the page's words with its picture markers and ids out.
const words = (s: string): string => s.replace(/\[image [^\]]*\]/g, "").replace(/\[[0-9a-f]{8}-[0-9a-f-]+\]/g, "").replace(/\s+/g, " ").replace(/ ([.,!?])/g, "$1").trim();
const pageWords = (loc: string): string => {
  const p = prompts.pages.find((x) => x.locator === loc)!;
  return words([...p.texts.map((t) => t.text), ...p.questions.map((q) => q.prompt)].join(" \n "));
};
const deckOn = (page: string) => ER_CONTEXT_DECKS.find((d) => d.page === page) ?? ER_CONTEXT_DECKS.find((d) => d.reopenOn?.includes(page))!;
const card = (page: string, search: string) => {
  const last = resolveDeck(deckOn(page), ER_CONTEXT, erCurriculum, search, false, page).at(-1)!;
  expect(last.kind).toBe("question");
  return last.sentences;
};

describe("plan 028 LO: the real pages' prompts as evo framing rows", () => {
  it("50 rows, every one a draft; 46 are the real page's words exactly and 4 are paraphrases naming the real sentence", () => {
    expect(EVO_FRAMING_WORDS).toHaveLength(50);
    for (const r of EVO_FRAMING_WORDS) expect([r.id, r.status, r.statement]).toEqual([r.id, "draft", null]);
    expect(store.framing.map((r) => r.id)).toEqual(EVO_FRAMING_WORDS.map((r) => r.id));
    const para = store.framing.filter((r) => r.basis === "paraphrase");
    expect(para.map((r) => r.id)).toEqual(["W-FR-E-a3p2-card", "W-FR-E-a8p4-card", "W-FR-E-a2p7-cap-carry", "W-FR-E-a3p2-cap-carry"]);
    for (const r of store.framing) {
      if (r.basis === "verbatim") expect([r.id, pageWords(r.locator).includes(r.text)]).toEqual([r.id, true]);
      else expect([r.id, pageWords(r.locator).includes(words(r.paraphraseOf!)), pageWords(r.locator).includes(r.text)]).toEqual([r.id, true, false]);
    }
    // The member reads them after its own W-CX rows.
    expect(ER_CONTEXT.wording.map((r) => r.id)).toEqual([...EVO_CONTEXT_WORDS, ...EVO_FRAMING_WORDS].map((r) => r.id));
    expect(ER_CONTEXT.framing).toBe(ER_FRAMING);
  });

  it("cards on 12 pages (a card line never repeats a sentence of the deck shown there); every row placed once", () => {
    expect(Object.keys(ER_FRAMING.cards)).toEqual(["a1p3", "a1p4", "a2p2", "a2p7", "a3p2", "a3p5", "a5p4", "a6p4", "a8p4", "a8p6", "a9p4", "a9p5"]);
    const placed = [...Object.values(ER_FRAMING.cards).flat(), ...Object.values(ER_FRAMING.tourCaptions).flatMap((l) => l.map((c) => c.row))];
    expect([...placed].sort()).toEqual(EVO_FRAMING_WORDS.map((r) => r.id).sort());
    const text = new Map(ER_CONTEXT.wording.map((r) => [r.id, r.text]));
    for (const [page, ids] of Object.entries(ER_FRAMING.cards)) {
      const deckSentences = deckOn(page).slides.flatMap((s) => s.sentences.map((id) => text.get(id)));
      for (const id of ids) expect([page, id, deckSentences.includes(text.get(id)!)]).toEqual([page, id, false]);
    }
  });

  it("without drafts=1 a question card is exactly as before (the question alone); with it, the page's prompt follows, marked draft", () => {
    const Q = (a: string) => erCurriculum.questions!.rows.find((r) => r.activity === a)!.text;
    expect(card("a6p4", "?context=1").map((s) => s.text)).toEqual([Q("a6")]);
    const withDrafts = card("a6p4", "?context=1&drafts=1");
    expect(withDrafts.map((s) => [s.text, s.draft])).toEqual([
      [Q("a6"), false],
      ["Your challenge: Keep your rabbit alive for 100 seconds.", true],
    ]);
    expect((withDrafts[1] as { row?: string }).row).toBe("W-FR-E-a6p4-card");
    // The deck's own page (a6p2) has no card line: its challenge is already slide a6-2's second sentence.
    expect(card("a6p2", "?context=1&drafts=1").map((s) => s.text)).toEqual([Q("a6")]);
    expect(card("a1p3", "?context=1&drafts=1").map((s) => s.text)).toEqual([Q("a1"), "In which flower box does this Mystery Plant grow best?"]);
  });

  it("captions: each at a control its page's tour rings; none is shown while every row is a draft, so every tour is byte-identical", () => {
    const scripts = erScriptsAt("?drafts=1");
    for (const [page, list] of Object.entries(ER_FRAMING.tourCaptions)) {
      const text = scripts[`tour-${page}`]!;
      expect([page, captionPlacement(text, list).notRung]).toEqual([page, []]);
      expect(approvedCaptions(ER_CONTEXT, page)).toEqual([]);
    }
    const out = captionedTours(scripts, ER_CONTEXT);
    expect(out.scripts).toEqual(scripts);
    for (const page of Object.keys(ER_FRAMING.tourCaptions)) expect(out.rows(page).size).toBe(0);
  });

  it("once a caption row is approved (simulated here; only the owner's mark does it), its line follows the first ring of its control", () => {
    const scripts = erScriptsAt(null);
    const approved = { ...ER_CONTEXT, wording: ER_CONTEXT.wording.map((r) => (r.id === "W-FR-E-a8p4-cap-dam" ? { ...r, status: "approved" as const } : r)) };
    const out = captionedTours(scripts, approved);
    const lines = out.scripts["tour-a8p4"]!.split("\n");
    const at = lines.findIndex((l) => l.trim() === "pulse build-button");
    expect(lines[at + 1]).toBe("caption activity build-button W-FR-E-a8p4-cap-dam");
    expect([...out.rows("a8p4")]).toEqual(["W-FR-E-a8p4-cap-dam"]);
    for (const name of Object.keys(scripts)) if (name !== "tour-a8p4") expect([name, out.scripts[name] === scripts[name]]).toEqual([name, true]);
  });
});
