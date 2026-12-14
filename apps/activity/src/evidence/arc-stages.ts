// Plan 030, Part C (docs/plans/2026-12-10-030-intro-triads-investigation.md, "PART C — after the intro pages", C3 and
// the units C-U1, C-U3, C-U5; the owner's answers in "Owner's answers on the arc", 2026-12-11: C-stages yes, C-adapt
// test-this, C-point yes, C-author-trigger both, C-wildfire one-each): THE ARC after the intro pages, family-neutral and
// pure (no DOM, no clock, no timer; every input is the record and plain tables).
//
//   Stage 1, model pages 1..introPages:            intro triads (built: evidence/intro-sequence.ts).
//   Stage 2, model pages introPages+1..adaptUntil:  ADAPT a given claim: rewrite an answered statement in one's own words
//                                                   through the existing "Test this" control (row R-adapt points at it).
//   Stage 3, model pages after adaptUntil:          WRITE one's own claim (row R-author points at the words box); or
//                                                   EARLIER, on a stage-2 page, once the student has made
//                                                   ARC_EARLY_AUTHOR_ADAPTATIONS unprompted adaptations.
//
// A page's stage is counted on the curriculum's page list (K12 `pageOrder`; for a face of a curriculum, the order of
// the curriculum it is a face of: curricula/index.ts introScopeListOf), never by page id. The boundaries are DATA on the
// curriculum (contracts Curriculum.arcStages; absent: ARC_STAGES_DEFAULT): wildfire, whose page order holds only three
// pages, carries { introPages: 1, adaptUntilPage: 2 } (the owner's C-wildfire "one-each": intro a2p3, adapt a2p4, write
// a2p5). No family is special-cased here. Every stage keeps the prior paradigm's posing (the R-card / triad rules); the
// stages only add one wordless point at the right moment.
import type { Curriculum, EvidenceEntry } from "@hazbot/contracts";
import { INTRO_SCOPE_MODEL_PAGES } from "./intro-sequence";

export type ArcStage = 1 | 2 | 3;

export interface ArcStageBoundaries {
  // The last model page of stage 1 (intro triads), counted from 1.
  readonly introPages: number;
  // The last model page of stage 2 (adapt); stage 3 (write one's own) starts after it.
  readonly adaptUntilPage: number;
  // Plan 030 BR (the owner's C-lab-pages = stage-2): a page off the list, counted with the listed page that follows it
  // in the sequence (contracts Curriculum.arcStages.places). Absent: a page off the list has no stage.
  readonly places?: Readonly<Record<string, string>>;
}

// The owner's C-stages "yes" (plan 030, "Owner's answers on the arc"): intro on pages 1-2, adapt on pages 3-4, write
// from page 5. Part C C3 names the second boundary ADAPT_UNTIL_MODEL_PAGE ("proposed 4").
export const ADAPT_UNTIL_MODEL_PAGE = 4;
export const ARC_STAGES_DEFAULT: ArcStageBoundaries = { introPages: INTRO_SCOPE_MODEL_PAGES, adaptUntilPage: ADAPT_UNTIL_MODEL_PAGE };

// The curriculum's boundaries (its `arcStages` data), else the default.
export const arcStagesOf = (c: Pick<Curriculum, "arcStages"> | null | undefined): ArcStageBoundaries => c?.arcStages ?? ARC_STAGES_DEFAULT;

// C-U1: the stage of `page` on the page list `pageOrder`, or null for a page not on it (the open page's view pages).
// Plan 030 BR (C-lab-pages = stage-2; was: the Lab's a2p5 and a3p2 had no stage, docs/completion/030-C.md): a page the
// boundaries place (`places`, data on the curriculum) is counted as the listed page it is placed with.
export function stageOf(pageOrder: readonly string[], page: string, b: ArcStageBoundaries = ARC_STAGES_DEFAULT): ArcStage | null {
  const placed = pageOrder.includes(page) ? page : b.places?.[page];
  const i = placed === undefined ? -1 : pageOrder.indexOf(placed);
  if (i < 0) return null;
  const n = i + 1;
  return n <= b.introPages ? 1 : n <= b.adaptUntilPage ? 2 : 3;
}

// The owner's C-author-trigger "both": writing one's own starts by page, OR earlier after two unprompted adaptations.
export const ARC_EARLY_AUTHOR_ADAPTATIONS = 2;
// The most conservative reading of "earlier" (Part C is silent on stage 1): the early trigger moves a STAGE-2 page to
// stage 3 only. A stage-1 page stays an intro page (its intro triad is the owner's round-2 scope), whatever the count.
export const ARC_EARLY_AUTHOR_FROM_STAGE: ArcStage = 2;

// The stage a page behaves as, given the student's unprompted adaptations so far.
export function effectiveStage(stage: ArcStage | null, unprompted: number, need: number = ARC_EARLY_AUTHOR_ADAPTATIONS): ArcStage | null {
  if (stage === ARC_EARLY_AUTHOR_FROM_STAGE && unprompted >= need) return 3;
  return stage;
}

// ---- Adaptations ("Test this", plan 021 OX9: evidence/claims.ts planTestClaim).

// The adapt control's page anchor (features/page-anchors.ts ARC_PAGE_ANCHORS: the card's "Test this" button) and the
// words box's (the claim composer).
export const ARC_ADAPT_ANCHOR = "page:test-this";
export const ARC_AUTHOR_ANCHOR = "page:words";

const CLAIM_ID = /^claim-[1-9]\d*$/;

export interface Adaptation {
  readonly seq: number;
  // The answered statement it was taken up from.
  readonly from: string;
  readonly page: string | null;
  // Not made right after Hazbot's point at "Test this" (see unpromptedAdaptations).
  readonly unprompted: boolean;
}

// Every adaptation in the record: a statement's FIRST version (a `thinking` entry, version 1) whose `from` names a
// statement id (not another student statement, claim-<n>, which is "Bring here", plan 021 OX6).
//
// UNPROMPTED, with the same "unaided" notion the intro fade uses (evidence/intro-sequence.ts introFaded: an entry is
// unprompted when it carries no support, `supportSeq` null), PLUS the brief's "not ones made right after Hazbot's
// point": a wordless point writes no `support`, so it cannot set the stamp. An adaptation is PROMPTED when its stamp names
// a support, or when the record holds a `pointAt` at ARC_ADAPT_ANCHOR after the latest posing of its statement (the
// card whose "Test this" it came from) and before the adaptation. Every other adaptation is unprompted.
export function adaptationsOf(entries: readonly EvidenceEntry[]): Adaptation[] {
  const out: Adaptation[] = [];
  const lastPosing = new Map<string, number>();
  const points: number[] = [];
  const pinned = new Map<string, { from: string; adapted: boolean }>();
  for (const e of entries) {
    if (e.kind === "statement" && e.response === null) lastPosing.set(e.statementId, e.seq);
    else if (e.kind === "action-dispatched" && e.action.type === "pointAt" && (e.action as { target?: { id?: unknown } }).target?.id === ARC_ADAPT_ANCHOR) points.push(e.seq);
    else if (e.kind === "thinking") {
      const x = e as unknown as { version?: number; from?: unknown; supportSeq?: number | null; claim?: unknown; text?: unknown };
      // Plan 031 unit N: a PINNED statement (no words: Agree, Disagree, Wonder or a triad's pick pinned it) is not an
      // adaptation; "Test this" always carries the student's own words.
      // Plan 031 iteration 2 (I2-N2): the student now adapts a pinned statement through its "Edit" (one editor: their own
      // words with the card's for reference); the FIRST version of a pinned statement that has words of the student's is
      // the adaptation, `from` its first version's statement. A first version with words and `from` ("Test this" in
      // older records) still is one.
      let from: string | null = null;
      if (x.version === 1 && typeof x.from === "string" && !CLAIM_ID.test(x.from) && x.text !== "") from = x.from;
      else if (typeof x.claim === "string" && typeof x.text === "string" && x.text !== "") {
        const pin = pinned.get(x.claim);
        if (pin !== undefined && !pin.adapted) {
          pin.adapted = true;
          from = pin.from;
        }
      }
      if (x.version === 1 && typeof x.claim === "string" && typeof x.from === "string" && !CLAIM_ID.test(x.from) && x.text === "") pinned.set(x.claim, { from: x.from, adapted: false });
      if (from === null) continue;
      const since = lastPosing.get(from) ?? -1;
      const pointed = points.some((s) => s > since && s < e.seq);
      out.push({ seq: e.seq, from, page: e.rung, unprompted: (x.supportSeq ?? null) === null && !pointed });
    }
  }
  return out;
}

export const unpromptedAdaptations = (entries: readonly EvidenceEntry[]): number => adaptationsOf(entries).filter((a) => a.unprompted).length;

// Whether the student has adapted statement `id` (any adaptation from it, prompted or not).
export const adaptedFrom = (entries: readonly EvidenceEntry[], id: string): boolean => adaptationsOf(entries).some((a) => a.from === id);

// Whether the student has written anything of their own on `page`: a `thinking` entry of the think box there (a words
// box save, a claim card, an adaptation). R-author's "the student has no claim on the page" (Part C C3).
// Plan 031 unit N: a version with no words (a pinned statement, plan 031 N7/N8) is not something the student wrote.
export const wroteOn = (entries: readonly EvidenceEntry[], page: string): boolean => entries.some((e) => e.kind === "thinking" && e.rung === page && e.text !== "");

// The statements the student HOLDS (Part C C3, R-author: "a run that showed enough of NO statement the student holds"):
// every statement the student answered Agree or Disagree, and every statement they adapted.
export function heldStatements(entries: readonly EvidenceEntry[]): Set<string> {
  const out = new Set<string>();
  for (const e of entries) if (e.kind === "statement" && (e.response === "agree" || e.response === "disagree")) out.add(e.statementId);
  for (const a of adaptationsOf(entries)) out.add(a.from);
  return out;
}

// R-adapt's moment (Part C C3 option (a): "a statement the student ANSWERED (Agree or Disagree, citing a run) has a
// seen-enough moment on a later run"), read at the student's answer, when the card shows "Test this": the answer at
// `answer` (Agree or Disagree, citing a run) to statement `id`, an EARLIER Agree or Disagree citing a run to the same
// statement, and a seen-enough moment for it (or its counterpart) on a run started after that earlier answer. `moments`
// are the moments seen so far, by claim and the run that made them.
// Plan 030 BR4 (the owner's BR3-adapt-cmm "count": "Yes: a 'Change my mind' answer counts"): an answer in a "Change my
// mind" session is one of these answers. The session records it as a statement answer (a `disagree` citing the runs the
// student attached, on the counterclaim's posing: features/change-my-mind.ts), so it is read here like a card's, with no
// rule of its own; a session closed with no run cited writes no answer and counts for nothing. Measured in BR4: this
// function already read it so before the ruling (features/arc-a2p6-cmm.test.ts; docs/completion/030-BR4.md).
export function adaptMomentAt(entries: readonly EvidenceEntry[], answer: EvidenceEntry, moments: readonly { readonly claim: string; readonly startedSeq: number }[], counterpart: (id: string) => string | null): boolean {
  if (answer.kind !== "statement" || (answer.response !== "agree" && answer.response !== "disagree") || answer.evidence.length === 0) return false;
  const id = answer.statementId;
  const first = entries.find((e) => e.kind === "statement" && e.seq < answer.seq && e.statementId === id && (e.response === "agree" || e.response === "disagree") && e.evidence.length > 0);
  if (first === undefined) return false;
  const cp = counterpart(id);
  return moments.some((m) => (m.claim === id || (cp !== null && m.claim === cp)) && m.startedSeq > first.seq && m.startedSeq < answer.seq);
}
