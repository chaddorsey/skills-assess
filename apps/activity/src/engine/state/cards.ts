import {
  CARD_REVISION,
  type CardMoveFact,
  type CardReadingState,
  type EvidenceEntry,
  type Facts,
  type FrameVariable,
  type ThinkingEntry,
} from "@hazbot/contracts";
import { cardMoves } from "../../evidence/card-moves";
import { bearingOf } from "../facts/thinking";
import { starterFrame } from "../facts/starter-frame";

export { STARTER_FRAME, starterFrame } from "../facts/starter-frame";

// Plan 020, unit WF5 (docs/completion/020-WF5.md): the engine's per-card reading of a page's claim cards, the engine
// option `claimReading: "cards"` (engine/index.ts EngineOptions), switched by `cards=1` (features/engine.ts CARDS_PARAM).
// The review sheet docs/pedagogy/review/wildfire-engine-claim-cards-2026-12-11.md, WE-1, WE-2 B, WE-3, WE-5 and WE-6
// (best guesses B), approved by the owner on 2026-12-11: "Please do, yes." (plan 020's last section). Pure: no clock,
// no DOM, no text read.
//
// Without the option (claimReading "page", the default) none of this is read, and the rows read every `think` version
// on the page as one standing claim, as 020-WF3 left them (apps/activity/src/engine/wf3.test.ts). With it, and only on a
// page that holds a card version, the learner state gets `cards` (below), and:
//  - WE-6: the page's cards are those FIRST WRITTEN on this page. A version written here of a card from another page
//    (the cards of one activity show on all its pages) is kept in the record and read by nothing here.
//  - WE-1: for a fair run R, the cards that "stood" before it are the page's cards first written before R ended. Only a
//    move on one of them, after R ended, is a return for R. A brand-new card is not. When NO card stood before R, the
//    first card written after it counts, as the old box's first save after a run did (one idea: nothing changes).
//  - WE-2 B: "Make this a Claim" is a return (row 7 affirms; not a revision). "Still investigating" answers row 5 (the
//    idea looked at again) but is not a return for row 7: no affirmation, so no page hold-back.
//  - WE-3 B: a revision (process fact `claim-revised-after-run`) is an edit of the same card after new evidence, as
//    reporting's revised-a-claim-after-new-evidence names it. A new card is only `claim-stated`.
//  - WE-5 B: attaching a saved item that is a whole completed run of THIS page to a standing card, after that run
//    ended, is a return to that card FOR THAT RUN: it answers row 5 and lets row 7 affirm only when the attached run is
//    the run the row is about (the latest, fair, run). It is noted as `run-cited`. A run from another page, a paused
//    moment, a companion's item, or another run of this page is not a return for R.
// The old thinking box's versions (no claim id) on such a page are read as one card (claim null), by the old box's
// rules: a later version is a return; a kept one ("I still think this") is never a revision.

// Plan 020, unit WF7 (docs/completion/020-WF7.md; the review sheet docs/pedagogy/review/wildfire-starter-words-2026-12-11.md,
// D-1..D-8 best guesses, approved by the owner on 2026-12-11: "build it", plan 020's last section): with the cards
// reading, a card whose version was made with the starter (its `starter` ids, kept by "Make this a Claim" and "Still
// investigating", dropped by any hand edit: evidence/claims.ts) is read as a FRAME, as the old box's framed sentence
// was. A card written freely, or edited by hand, is free text, exactly as WF5 left it.
//
// The variable mapping (STARTER_FRAME, `starterFrame`) is engine/facts/starter-frame.ts.
//
// Row 5's frame reading for run R (CardReadingState.byRun[].notAbout): the cards that stood before R ended (WE-1's
// "stood"), each read at its latest version written on this page before R ended. When EVERY one is a starter-made card
// (claim id, mapped starter) and R bears on none of them (bearingOf over the runs up to R: R changed the card's
// variable between its zones, or from the run before it; the spark's position between a top and a bottom spark in one
// run, or any move of the sparks from the run before), the list of those cards; otherwise null. The old box's versions
// (claim null) are never read as framed here: WF5's reading of them is kept.
function notAboutRun(cards: CardReadingState["cards"], versions: readonly ThinkingEntry[], facts: Facts, runIndex: number): NonNullable<CardReadingState["byRun"][number]["notAbout"]> | null {
  const run = facts.runs[runIndex]!;
  const stood = cards.filter((c) => c.firstSeq < run.endedSeq);
  if (stood.length === 0) return null;
  const out: { claim: string; seq: number; variable: FrameVariable }[] = [];
  for (const c of stood) {
    if (c.claim === null) return null;
    const v = versions.filter((t) => t.claim === c.claim && t.seq < run.endedSeq).at(-1);
    const frame = v ? starterFrame(v.starter) : null;
    if (!v || frame === null) return null;
    if (bearingOf(frame, facts.runs.slice(0, runIndex + 1), v.seq)?.bears === true) return null;
    out.push({ claim: c.claim, seq: v.seq, variable: frame.variable });
  }
  return out;
}

// Plan 020, WF7: the thinking the reasoning notes read (engine/state/reasoning.ts, "touched … in a framed idea"), with
// each version of one of the page's own cards (WE-6) that was made with the starter given its frame, as the old box's
// framed save carried one. Every other entry is as it was; with no starter-made version the list is the same entries.
export function framedCards(thinking: readonly ThinkingEntry[], reading: CardReadingState): readonly ThinkingEntry[] {
  const mine = new Set(reading.cards.map((c) => c.claim));
  if (!thinking.some((t) => t.claim !== undefined && mine.has(t.claim) && t.frame === null && starterFrame(t.starter) !== null)) return thinking;
  return thinking.map((t) => {
    const frame = t.claim !== undefined && mine.has(t.claim) && t.frame === null ? starterFrame(t.starter) : null;
    return frame === null ? t : { ...t, frame };
  });
}

// The `think` versions the page's rows read: the page's own cards' versions written here, and the old box's versions.
export function pageThinking(thinking: readonly ThinkingEntry[], reading: CardReadingState): ThinkingEntry[] {
  const mine = new Set(reading.cards.map((c) => c.claim));
  return thinking.filter((t) => t.box !== "think" || t.claim === undefined || mine.has(t.claim));
}

// The reading, or null when the page holds no card version (then everything reads as without the option).
export function cardReading(entries: readonly EvidenceEntry[], facts: Facts, page: string | null): CardReadingState | null {
  const here = (e: EvidenceEntry) => page === null || e.rung === page;
  if (!entries.some((e) => here(e) && e.kind === "thinking" && e.box === "think" && typeof e.claim === "string")) return null;
  const refs = facts.runs.map((r) => ({ run: r.run, startedSeq: r.startedSeq, endedSeq: r.endedSeq, page }));
  const moves: CardMoveFact[] = [];
  const cards: { claim: string | null; firstSeq: number }[] = [];
  const onPage = (p: string | null) => page === null || p === page;
  for (const m of cardMoves(entries, refs)) {
    // WE-6: only the cards first written on this page, and only the moves made here.
    if (!onPage(m.cardPage) || !onPage(m.page)) continue;
    if (m.kind === "new-card") cards.push({ claim: m.claim, firstSeq: m.seq });
    const run = m.kind === "attached" && m.runPage === page ? (facts.runs.find((r) => r.startedSeq === m.runStartedSeq && r.endedSeq < m.seq) ?? null) : null;
    moves.push({ seq: m.seq, claim: m.claim, kind: m.kind, descriptor: m.descriptor, evidenceSeqs: run ? [run.endedSeq] : m.evidenceSeqs, run: run?.run ?? null });
  }
  // The old box's versions on this page (no claim id): one card, read by the old box's rules.
  const old = entries.filter((e): e is ThinkingEntry => here(e) && e.kind === "thinking" && e.box === "think" && e.claim === undefined);
  old.forEach((t, i) => {
    if (i === 0) {
      cards.push({ claim: null, firstSeq: t.seq });
      moves.push({ seq: t.seq, claim: null, kind: "new-card", descriptor: null, evidenceSeqs: [], run: null });
      return;
    }
    const ends = facts.runs.filter((r) => r.endedSeq > old[i - 1]!.seq && r.endedSeq < t.seq).map((r) => r.endedSeq);
    const revised = !t.kept && ends.length > 0;
    moves.push({ seq: t.seq, claim: null, kind: t.kept ? "kept" : "edit", descriptor: revised ? CARD_REVISION.descriptor : null, evidenceSeqs: revised ? ends : [], run: null });
  });
  cards.sort((a, b) => a.firstSeq - b.firstSeq);
  moves.sort((a, b) => a.seq - b.seq);
  const reading = { cards, moves };
  // Plan 020, WF7: the versions of the page's cards written on this page (the frame reading reads them).
  const versions = entries.filter((e): e is ThinkingEntry => here(e) && e.kind === "thinking" && e.box === "think" && typeof e.claim === "string");
  return {
    ...reading,
    byRun: facts.runs.map((r, i) => {
      const notAbout = notAboutRun(cards, versions, facts, i);
      // `notAbout` only when present, so a page without starter-made cards reads byte for byte as WF5 left it.
      return { run: r.run, lookedAgain: lookedAgainAfter(reading, r), returned: returnedAfter(reading, r), ...(notAbout ? { notAbout } : {}) };
    }),
  };
}

interface RunRef {
  readonly run: number;
  readonly endedSeq: number;
}

// The moves after `run` ended that bear on the page's idea for that run (WE-1, WE-5, WE-6).
type Reading = Pick<CardReadingState, "cards" | "moves">;

function after(reading: Reading, run: RunRef): CardMoveFact[] {
  const stood = new Set(reading.cards.filter((c) => c.firstSeq < run.endedSeq).map((c) => c.claim));
  return reading.moves.filter((m) => {
    if (m.seq <= run.endedSeq) return false;
    // No card stood before the run: the first card written after it counts (the old box's first save after a run).
    if (stood.size === 0) return m.kind !== "attached";
    if (!stood.has(m.claim)) return false;
    return m.kind === "attached" ? m.run === run.run : m.kind !== "new-card";
  });
}

// Row 5 and the gap `claim-not-revisited`: the latest move after `run` that looks at the idea again (a return, or
// "Still investigating"), or null.
export function lookedAgainAfter(reading: Reading, run: RunRef): number | null {
  return after(reading, run).at(-1)?.seq ?? null;
}

// Row 7: the latest move after `run` that returns to the idea ("Still investigating" does not), or null.
export function returnedAfter(reading: Reading, run: RunRef): number | null {
  return after(reading, run).filter((m) => m.kind !== "still-investigating").at(-1)?.seq ?? null;
}
