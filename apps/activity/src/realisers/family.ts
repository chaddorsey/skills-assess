// The family's realisers (plan 008, unit A2). Imported only by ./index.ts.
//
// The family is the page's capability (amendment 9). Each realiser decides,
// synchronously, from the port:
//  - no port (no `family=` in the URL): refused, "this page has no family";
//  - the family failed to load: refused, naming why;
//  - a sibling the page did not load (`family=chick`, action names `rabbit`):
//    refused, naming it. The page's siblings are known from the URL at once,
//    so this never waits for the family to load;
//  - entering, leaving and the huddle while the family is still loading:
//    accepted; `done` waits for the family, then acts (the wait counts
//    against the family queue's realise limit, amendment 6);
//  - everything else needs the sibling on the stage (and, for lowering and
//    raising, holding a sign). While the family loads nobody is on the stage,
//    so such an action is refused then too, with the same reason.
//
// Amendment 18 (owner, 2026-12-02, "go with your recommendation"): a
// statement sign (a sign whose idea is a statement id, `ST-…`) is shown only
// in the `stagger` layout, the one every approved statement fits on every
// sibling (amendment 17). A sign-word action that would put a statement on a
// board in any other layout is refused, naming the sign and the layout. The
// rule sits here, with the other refusals that need more than the action's
// own form, and after them: the page and its siblings are checked first, so
// an action without a family is still refused "this page has no family".
//  - showSigns: its own `layout`;
//  - familyDeliberate: it has no layout parameter; the huddle always ends in
//    `stagger` (DELIBERATE_LAYOUT; FR-12, `deliberateSigns` passes it), so it
//    is never refused by this rule;
//  - changeSign: it has no layout parameter either; the board is produced
//    afresh in the layout in force for the shown signs (`signLayout()`, the
//    last showSigns' or huddle's layout; `plain` when none was shown, as
//    features/family.ts's changeSign falls back), and that is what is checked.
// Free ids (`idea-<n>`) are shown in any layout.
//
// Plan 021, unit T2: changeMyMind (the table set-up). With `entrance: "walkOn"`
// it is, like familyEnter, accepted while the family is still loading and for
// a sibling off stage (the sibling walks on itself). With `"inPlace"`
// (amendment 1) the sibling sets up where it stands, so it must be on the
// stage: refused otherwise ("<sibling> is not on the stage", and so while the
// family loads), by the same check as every on-stage family action. The page
// and its siblings are checked first, as for every family action. Then its words: a statement id (`ST-…`, `PROP-…`)
// must carry exactly that statement's approved sign words (actions/sign-words.ts
// `approvedSignWords`, the same tables `signWordsFor` puts on a sign, wildfire
// and flood), and is refused otherwise, or when no approved table holds it.
// A free id (`idea-<n>`) carries any text. No layout rule applies: the table's
// sign is laid out by the stage (`TABLE_SIGN_TEXT`), not in a sign layout.
// A family that cannot set a table up (no `changeMyMind` operation) is refused.
// `done`: the set-up complete (TableSetup.done); `cancel` ends it at once.
//
// What `done` means (amendment 6): enter/leave, every named sibling's
// entrance or exit resolved; showSigns/changeSign, every board laid out;
// lowerSigns/raiseSign, the sign state reached; siblingReact, the clip ended;
// siblingLookAt, at once; siblingPointAt, the point pose started.

import type { ActionOf, Point, SiblingId, Sign, SignLayout, Target } from "@hazbot/contracts";
import { approvedSignWords, isStatementIdea } from "../actions/sign-words";
import type { FamilyOps, FamilyPort, RealiserContext, RealiserResult, SignOrigin, TableHandle } from "./types";

export const NO_FAMILY = "this page has no family";
// Plan 021, unit T2: a family without the table set-up (a test's fake).
export const CANNOT_SET_UP = "this page's family cannot set up a table";

// Amendment 18: the layout statement signs use, and the one the huddle ends in.
export const STATEMENT_LAYOUT: SignLayout = "stagger";
export const DELIBERATE_LAYOUT: SignLayout = "stagger";
const isStatement = (idea: string): boolean => idea.startsWith("ST-");
const AMENDMENT_18 = `statement signs use the ${STATEMENT_LAYOUT} layout (plan 008 amendment 17)`;

// Why these signs may not be shown in `layout`, or null when they may.
function statementLayoutRefusal(type: string, signs: readonly Sign[], layout: SignLayout): string | null {
  if (layout === STATEMENT_LAYOUT) return null;
  const i = signs.findIndex((s) => isStatement(s.idea));
  if (i < 0) return null;
  const s = signs[i]!;
  return `${type} is refused: sign ${i + 1} (${s.sibling}) holds statement ${s.idea} in the ${layout} layout, and ${AMENDMENT_18}`;
}

type Locate = (target: Target, context: RealiserContext) => { point: Point } | { reason: string };

const refuse = (reason: string): RealiserResult => ({ ok: false, reason });

const names = (xs: readonly string[]): string =>
  xs.length <= 1 ? (xs[0] ?? "") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`;

// The port, or why there is no family to act with.
function portOf(context: RealiserContext, siblings: readonly SiblingId[]): FamilyPort | { reason: string } {
  const port = context.family;
  if (!port) return { reason: NO_FAMILY };
  const failure = port.failure();
  if (failure !== null) return { reason: `this page's family could not be loaded: ${failure}` };
  const missing = [...new Set(siblings)].filter((s) => !port.ids.includes(s));
  if (missing.length > 0 && port.ids.length === 0) return { reason: "this page's family has no siblings" };
  if (missing.length > 0) {
    const verb = missing.length === 1 ? "is" : "are";
    return { reason: `${names(missing)} ${verb} not in this page's family (${names([...new Set(port.ids)])})` };
  }
  return port;
}

// For enter, leave and the huddle: act now if the family is there, else once it is.
function whenReady(port: FamilyPort, act: (f: FamilyOps) => Promise<unknown>): Promise<unknown> {
  const f = port.current();
  return f ? act(f) : port.ready.then(act);
}

// For everything else: the family as it is now, with every named sibling on
// the stage (and holding a sign, when `sign`), or why not.
function present(port: FamilyPort, siblings: readonly SiblingId[], sign: boolean): FamilyOps | { reason: string } {
  const f = port.current();
  const off = f ? siblings.filter((s) => !f.onStage(s)) : [...siblings];
  if (off.length > 0) {
    const reason = `${names(off)} ${off.length === 1 ? "is" : "are"} not on the stage`;
    return { reason: f ? reason : `${reason} (the family is still loading)` };
  }
  if (sign) {
    const bare = siblings.filter((s) => !f!.holdsSign(s));
    if (bare.length > 0) return { reason: `${names(bare)} ${bare.length === 1 ? "holds" : "hold"} no sign` };
  }
  return f!;
}

const accepted = (done: Promise<unknown> | void, origin?: SignOrigin, cancel?: () => void): RealiserResult => ({
  ok: true,
  ...(done ? { done } : {}),
  ...(origin ? { recorded: (seq: number) => void (origin.seq = seq) } : {}),
  ...(cancel ? { cancel } : {}),
});

export function createFamilyRealisers(locate: Locate) {
  return {
    familyEnter(action: ActionOf<"familyEnter">, context: RealiserContext): RealiserResult {
      const port = portOf(context, action.siblings);
      if ("reason" in port) return refuse(port.reason);
      return accepted(whenReady(port, (f) => f.enterSiblings(action.siblings)));
    },

    familyLeave(action: ActionOf<"familyLeave">, context: RealiserContext): RealiserResult {
      const port = portOf(context, action.siblings);
      if ("reason" in port) return refuse(port.reason);
      return accepted(whenReady(port, (f) => f.leaveSiblings(action.siblings)));
    },

    familyDeliberate(action: ActionOf<"familyDeliberate">, context: RealiserContext): RealiserResult {
      const port = portOf(context, action.signs.map((s) => s.sibling));
      if ("reason" in port) return refuse(port.reason);
      const wrong = statementLayoutRefusal("familyDeliberate", action.signs, DELIBERATE_LAYOUT);
      if (wrong) return refuse(wrong);
      const origin: SignOrigin = { seq: null };
      let cancelled = false;
      const done = whenReady(port, (f) => (cancelled ? Promise.resolve() : f.deliberateSigns(action.signs, origin)));
      return accepted(done, origin, () => {
        cancelled = true;
        port.current()?.cancelDeliberation();
      });
    },

    showSigns(action: ActionOf<"showSigns">, context: RealiserContext): RealiserResult {
      const siblings = action.signs.map((s) => s.sibling);
      const port = portOf(context, siblings);
      if ("reason" in port) return refuse(port.reason);
      const f = present(port, siblings, false);
      if ("reason" in f) return refuse(f.reason);
      const wrong = statementLayoutRefusal("showSigns", action.signs, action.layout);
      if (wrong) return refuse(wrong);
      const origin: SignOrigin = { seq: null };
      return accepted(f.showSigns(action.signs, action.layout, origin), origin);
    },

    changeSign(action: ActionOf<"changeSign">, context: RealiserContext): RealiserResult {
      const port = portOf(context, [action.sibling]);
      if ("reason" in port) return refuse(port.reason);
      const f = present(port, [action.sibling], false);
      if ("reason" in f) return refuse(f.reason);
      if (isStatement(action.idea)) {
        const layout = f.signLayout?.() ?? "plain";
        if (layout !== STATEMENT_LAYOUT) {
          return refuse(
            `changeSign is refused: ${action.sibling}'s sign would hold statement ${action.idea} in the ${layout} layout in force, and ${AMENDMENT_18}`,
          );
        }
      }
      const origin: SignOrigin = { seq: null };
      return accepted(f.changeSign({ sibling: action.sibling, idea: action.idea, text: action.text }, origin), origin);
    },

    lowerSigns(action: ActionOf<"lowerSigns">, context: RealiserContext): RealiserResult {
      const port = portOf(context, action.siblings);
      if ("reason" in port) return refuse(port.reason);
      const f = present(port, action.siblings, true);
      if ("reason" in f) return refuse(f.reason);
      return accepted(f.lowerSigns(action.siblings));
    },

    raiseSign(action: ActionOf<"raiseSign">, context: RealiserContext): RealiserResult {
      const port = portOf(context, [action.sibling]);
      if ("reason" in port) return refuse(port.reason);
      const f = present(port, [action.sibling], true);
      if ("reason" in f) return refuse(f.reason);
      return accepted(f.raiseSign(action.sibling, action.style));
    },

    siblingReact(action: ActionOf<"siblingReact">, context: RealiserContext): RealiserResult {
      const port = portOf(context, [action.sibling]);
      if ("reason" in port) return refuse(port.reason);
      const f = present(port, [action.sibling], false);
      if ("reason" in f) return refuse(f.reason);
      return accepted(f.react(action.sibling, action.emote));
    },

    siblingLookAt(action: ActionOf<"siblingLookAt">, context: RealiserContext): RealiserResult {
      const port = portOf(context, [action.sibling]);
      if ("reason" in port) return refuse(port.reason);
      const f = present(port, [action.sibling], false);
      if ("reason" in f) return refuse(f.reason);
      const where = locate(action.target, context);
      if ("reason" in where) return refuse(where.reason);
      f.lookAt(action.sibling, where.point);
      return { ok: true };
    },

    changeMyMind(action: ActionOf<"changeMyMind">, context: RealiserContext): RealiserResult {
      const port = portOf(context, [action.sibling]);
      if ("reason" in port) return refuse(port.reason);
      if (action.entrance === "inPlace") {
        const f = present(port, [action.sibling], false);
        if ("reason" in f) return refuse(f.reason);
      }
      const now = port.current();
      if (now && !now.changeMyMind) return refuse(CANNOT_SET_UP);
      if (isStatementIdea(action.idea)) {
        const words = approvedSignWords(action.idea);
        if (words === null) return refuse(`changeMyMind is refused: ${action.idea} is in no approved statement table, so it has no approved sign words`);
        if (action.text !== words) {
          return refuse(`changeMyMind is refused: the text for statement ${action.idea} is not its approved sign words (${JSON.stringify(words)})`);
        }
      }
      const origin: SignOrigin = { seq: null };
      const sign: Sign = { sibling: action.sibling, idea: action.idea, text: action.text };
      let cancelled = false;
      let handle: TableHandle | null = null;
      const done = whenReady(port, (f) => {
        if (cancelled || !f.changeMyMind) return Promise.resolve(false);
        handle = f.changeMyMind(sign, origin, action.entrance);
        return handle.done;
      });
      return accepted(done, origin, () => {
        cancelled = true;
        handle?.cancel();
      });
    },

    siblingPointAt(action: ActionOf<"siblingPointAt">, context: RealiserContext): RealiserResult {
      const port = portOf(context, [action.sibling]);
      if ("reason" in port) return refuse(port.reason);
      const f = present(port, [action.sibling], false);
      if ("reason" in f) return refuse(f.reason);
      const where = locate(action.target, context);
      if ("reason" in where) return refuse(where.reason);
      f.pointAt(action.sibling, where.point);
      return { ok: true };
    },
  };
}
