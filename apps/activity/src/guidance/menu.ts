// Plan 033, unit M2 (docs/plans/2026-12-18-033-goal-S1-R1.md; docs/completion/033-M2.md): THE MENU, `move-choice.v1`.
// Every move that is possible and permitted NOW, for a chooser that owns the decision. `wait` is always on it.
//
// What puts a move on the menu is what the HOST can vouch for, and nothing else:
//   - it is a reviewed move of this page, bound to the boundary the reading ends at;
//   - what its own form presupposes can be read (a question's `menuNeeds`, a family move's `needs`, a gesture's
//     place and the thing it points toward);
//   - its presenter is on the page (the owl, enough siblings, Hazbot's way of going there);
//   - its target resolves now (guidance/targets.ts);
//   - this visit has not already asked that question or shown that sign, and has not already pointed at that place
//     while what it shows is unchanged (`gestureAbout`);
//   - the hard checks pass (selection.ts `hardChecks`: quiet, busy, typing, a run in progress, the allowance, the
//     quiet interval). When they fail the menu is `wait` alone.
// What does NOT put a move on or take it off: the local selector's own teaching judgement (a wordless cue before
// words; whether the student has already looked; which rule found something). That judgement is the chooser's to make.
//
// The chooser is told purposes, never codes: each option has an opaque id good for this request only, the move, who
// presents it, its form, a plain-language purpose, its target if any, and (for a worded move) the catalog's own words.
// The intended NTO act of each option is returned BESIDE the menu, for the journal; it is never in the menu.
// Pure: no clock of its own, no journal write, no learner's words.
import type { GuidanceSession } from "@hazbot/contracts";
import { alias } from "./alias";
import { GUIDANCE_CATALOG } from "./catalog";
import { FAMILY_MOVES, familyWhyNot, showMove, signsFor } from "./family-moves";
import type { History } from "./history";
import { ASK_OWL_PREFIX, DRAFT_QUESTIONS, askOwlMove, needHolds } from "./questions";
import type { Investigation } from "./read";
import { hardChecks, type HardCheck } from "./selection";
import { REALIZATION_TARGETS, resolveTarget, targetById, type TargetPorts } from "./targets";

export const MENU_VERSION = "move-choice.v1";
export type MenuForm = "wait" | "gesture" | "question" | "sign" | "triad";
export interface MenuOption {
  // Opaque, and valid for this request only.
  readonly id: string;
  readonly move: string;
  readonly presenter: "none" | "hazbot" | "owl" | "sibling" | "siblings";
  readonly form: MenuForm;
  readonly purpose: string;
  readonly target: string | null;
  // The catalog's own words a worded move would put in front of the learner (a question; each sign), in order.
  readonly words?: readonly string[];
}
export interface Menu {
  readonly version: typeof MENU_VERSION;
  readonly request: string;
  readonly options: readonly MenuOption[];
}
// What an option stands for on the host's side. Never sent.
export interface MenuEntry {
  readonly move: string;
  readonly realization: string;
  readonly form: MenuForm;
  // The tutoring act the move is INTENDED to enact (an NTO code), or null. For the journal only.
  readonly nto: string | null;
}
export interface MenuResult {
  readonly menu: Menu;
  // Option id -> what it stands for. `wait` is not in it.
  readonly entries: ReadonlyMap<string, MenuEntry>;
  // The intended act of each option, in the menu's order (null: wordless, wait, or no act assigned). Beside the menu.
  readonly intended: readonly (string | null)[];
  // Moves of this page left off, each with why, by code (for the journal and a reviewer).
  readonly omitted: readonly { readonly id: string; readonly reason: string }[];
  readonly hard: HardCheck;
}
export interface MenuContext {
  // What makes this request's option ids its own (a nonce or a counter from the caller).
  readonly request: string;
  readonly nowElapsedMs: number;
  // How to look at the page; null: nothing can be looked at, so every targeted option is left off.
  readonly targets: TargetPorts | null;
  // Whether draft questions may be asked (the reviewer build).
  readonly drafts: boolean;
  // Whether Hazbot can carry a gesture out here (the ladder on Wildfire, the attend port on Flood). Default true.
  readonly hazbot?: boolean;
}

export const WAIT_ID = "wait";

// The reviewed wordless gestures: which rule's boundary each belongs to and what it presupposes, as codes of
// questions.ts `needHolds` plus two of this file. A gesture is about a place, so its needs are that the place has
// something to show: a run to graph, two runs to compare, a claim and a saved run, two frames.
const BOUNDARY_OF: Readonly<Record<string, readonly string[]>> = { "run-review": ["run-end"], "committed-claim-review": ["claim-commit", "story-review"], "storyboard-review": ["story-review"] };
const GESTURE_NEEDS: Readonly<Record<string, readonly string[]>> = {
  "glance-graph-tab": ["runs-1"],
  "glance-setup-button": ["runs-2"],
  "glance-evidence-shelf": ["claim-committed", "saved-run"],
  "glance-story-frames": ["story-frames-2"],
};
const holds = (need: string, inv: Investigation, asked: readonly string[]): boolean =>
  need === "saved-run" ? inv.shelf.length > 0 : need === "story-frames-2" ? (inv.story?.frames.length ?? 0) >= 2 : needHolds(need, inv, asked);

// What a gesture is ABOUT now, so the host's own guarantee holds for a chooser too: a target already decided on is
// never offered again while it is unchanged (selection.ts `unchanged-target`). The key names the move and the state
// its place shows; it is journalled when a chooser picks the gesture (coordinator.ts) and read back from the history.
export interface GestureAbout {
  readonly rule: string;
  readonly binding: string;
  readonly shape: string;
  readonly focus: string;
  readonly progressKey: string;
}
export function gestureAbout(move: string, realization: string, inv: Investigation): GestureAbout | null {
  const done = inv.runs.filter((r) => r.complete);
  const claim = inv.claims.filter((c) => c.committed && !c.removed).at(-1) ?? null;
  const of = claim ? `claim:${claim.id}@${claim.versionSeq}` : "no-claim";
  const focus =
    realization === "glance-graph-tab"
      ? `run:${done.at(-1)?.endedSeq ?? 0}`
      : realization === "glance-setup-button"
        ? `runs:${done.at(-2)?.endedSeq ?? 0}+${done.at(-1)?.endedSeq ?? 0}`
        : realization === "glance-evidence-shelf"
          ? `${of}/shelf:${inv.shelf.length}`
          : realization === "glance-story-frames"
            ? `${of}/frames:${inv.story?.frames.length ?? 0}`
            : null;
  const rule = GUIDANCE_CATALOG.bindings.rules.find((r) => r.enabled && (r.moves as readonly string[]).includes(move));
  const binding = rule ? GUIDANCE_CATALOG.bindings.bindings.find((b) => b.rule === rule.id && b.sim === inv.sim) : undefined;
  if (focus === null || !rule || !binding) return null;
  return { rule: rule.id, binding: binding.id, shape: binding.shape, focus, progressKey: `choose/${move}/${focus}` };
}

interface Candidate {
  readonly entry: MenuEntry;
  readonly presenter: MenuOption["presenter"];
  readonly purpose: string;
  readonly target: string | null;
  readonly words?: readonly string[];
}

// What the CATALOG says a move is on a menu: its form, presenter, purpose, target and words. Null for a move the
// catalog does not put on a menu. The one source of an option's description: `menuFor` builds its options from it,
// and the server rebuilds them from it by move id (guidance/server/choose.ts), so no text a page sends is passed on.
export function catalogOption(move: string, sim: string): Candidate | null {
  if (move.startsWith(ASK_OWL_PREFIX)) {
    const q = (DRAFT_QUESTIONS as readonly (typeof DRAFT_QUESTIONS[number] & { purpose?: string })[]).find((x) => x.id === move.slice(ASK_OWL_PREFIX.length) && x.sim === sim);
    return q && q.purpose !== undefined ? { entry: { move, realization: move, form: "question", nto: q.nto ?? null }, presenter: "owl", purpose: q.purpose, target: null, words: [q.text] } : null;
  }
  if (move.startsWith("show-")) {
    const m = FAMILY_MOVES.find((x) => showMove(x.id) === move && x.sim === sim);
    // The words do not depend on which sibling holds which sign: three stand-in names give the three texts.
    const signs = m ? signsFor(m, ["chick", "crocodile", "rabbit"]) : null;
    return m && signs ? { entry: { move, realization: move, form: m.form, nto: m.nto }, presenter: m.form === "sign" ? "sibling" : "siblings", purpose: m.purpose, target: null, words: signs.map((x) => x.text) } : null;
  }
  const found = GUIDANCE_CATALOG.moves.moves.find((m) => m.id === move);
  const z = (found?.realizations as readonly { id: string; status: string; channel: string; sims: readonly string[]; menuPurpose?: string }[] | undefined)?.find((x) => x.status === "reviewed" && x.channel === "wordless" && x.sims.includes(sim));
  const target = z ? (REALIZATION_TARGETS[z.id] ?? null) : null;
  return z && z.menuPurpose !== undefined && target !== null && move !== "wait" ? { entry: { move, realization: z.id, form: "gesture", nto: null }, presenter: "hazbot", purpose: z.menuPurpose, target } : null;
}
export const WAIT_OPTION: MenuOption = { id: "wait", move: "wait", presenter: "none", form: "wait", purpose: "Do nothing now and leave the learner to it.", target: null };

// The questions and family moves this visit has already decided on and not withdrawn, from the journal.
const decided = (history: History, prefix: string): string[] =>
  history.opportunities.flatMap((x) => (x.withdrawn === null ? x.decisions.flatMap((d) => (!d.passive && d.code.startsWith(`pick:${prefix}`) ? [d.code.slice(5 + prefix.length)] : [])) : []));

export function menuFor(inv: Investigation, history: History, session: Pick<GuidanceSession, "allowancePerVisit" | "mode">, ctx: MenuContext): MenuResult {
  const hard = hardChecks(inv, history, session, ctx.nowElapsedMs, null);
  const omitted: { id: string; reason: string }[] = [];
  const candidates: Candidate[] = [];
  const asked = decided(history, ASK_OWL_PREFIX);
  const shown = decided(history, "show-");
  const targetOk = (move: string, target: string | null): boolean => {
    if (target === null) return true;
    const spec = targetById(inv, target);
    const r = spec ? resolveTarget(spec, ctx.targets) : ({ present: false, why: "no-such-target" } as const);
    if (!r.present) omitted.push({ id: move, reason: `target-absent:${r.why}` });
    return r.present;
  };

  if (inv.boundary.kind !== "none") {
    // Gestures: every reviewed wordless realization of a move that an ENABLED rule bound to this simulation and page
    // offers, at that rule's boundary.
    for (const rule of GUIDANCE_CATALOG.bindings.rules) {
      if (!rule.enabled || !(BOUNDARY_OF[rule.boundary] ?? []).includes(inv.boundary.kind)) continue;
      if (!GUIDANCE_CATALOG.bindings.bindings.some((b) => b.rule === rule.id && b.sim === inv.sim && (b.task === inv.page || b.task === "open"))) continue;
      for (const moveId of rule.moves) {
        if (moveId === "wait" || candidates.some((c) => c.entry.move === moveId)) continue;
        const c = catalogOption(moveId, inv.sim);
        if (c === null || c.entry.form !== "gesture") continue;
        const missing = (GESTURE_NEEDS[c.entry.realization] ?? ["never"]).filter((n) => !holds(n, inv, asked));
        const about = gestureAbout(moveId, c.entry.realization, inv);
        if (missing.length > 0) omitted.push({ id: moveId, reason: `missing:${missing.join("+")}` });
        else if (about !== null && history.decidedKeys.includes(about.progressKey)) omitted.push({ id: moveId, reason: "unchanged-target" });
        else if (ctx.hazbot === false) omitted.push({ id: moveId, reason: "presenter-absent:hazbot" });
        else if (targetOk(moveId, c.target)) candidates.push(c);
      }
    }
    // Questions: the draft allowlist, by what each one's words presuppose.
    for (const q of DRAFT_QUESTIONS as readonly (typeof DRAFT_QUESTIONS[number] & { menuNeeds?: readonly string[] })[]) {
      if (q.sim !== inv.sim || q.page !== inv.page || q.boundary !== inv.boundary.kind) continue;
      const move = askOwlMove(q.id);
      const c = catalogOption(move, inv.sim);
      const missing = (q.menuNeeds ?? q.needs).filter((n) => !needHolds(n, inv, asked));
      if (!ctx.drafts) omitted.push({ id: move, reason: "draft-questions-not-allowed" });
      else if (inv.capabilities.owl !== true) omitted.push({ id: move, reason: "presenter-absent:owl" });
      else if (asked.includes(q.id)) omitted.push({ id: move, reason: "already-asked" });
      else if (missing.length > 0) omitted.push({ id: move, reason: `missing:${missing.join("+")}` });
      else if (c === null) omitted.push({ id: move, reason: "no-menu-purpose" });
      else candidates.push(c);
    }
    // The family: a sign or a triad, by its own rules (family-moves.ts).
    for (const m of FAMILY_MOVES) {
      if (m.sim !== inv.sim || m.page !== inv.page) continue;
      const move = showMove(m.id);
      const why = familyWhyNot(m, inv, shown);
      const c = catalogOption(move, inv.sim);
      if (why !== null) omitted.push({ id: move, reason: why === "no-family" || why === "family-too-small" ? `presenter-absent:${why}` : why });
      else if (c !== null) candidates.push(c);
    }
  }

  const entries = new Map<string, MenuEntry>();
  const options: MenuOption[] = [WAIT_OPTION];
  const intended: (string | null)[] = [null];
  // Hard checks failing is silence whoever chooses: the menu is `wait` alone, and the moves are named as left out.
  if (!hard.eligible) for (const c of candidates) omitted.push({ id: c.entry.move, reason: `hard-check:${hard.exclusions[0] ?? "excluded"}` });
  else {
    candidates.forEach((c, i) => {
      // Opaque: a hash of this request and the position. It says nothing of the move and is different in every request.
      const id = alias("o", `${ctx.request}|${i}|${c.entry.move}`).replace("o-", "o");
      entries.set(id, c.entry);
      options.push({ id, move: c.entry.move, presenter: c.presenter, form: c.entry.form, purpose: c.purpose, target: c.target, ...(c.words ? { words: c.words } : {}) });
      intended.push(c.entry.nto);
    });
  }
  return { menu: { version: MENU_VERSION, request: alias("m", ctx.request), options }, entries, intended, omitted, hard };
}

export const menuJson = (menu: Menu): string => JSON.stringify(menu);
