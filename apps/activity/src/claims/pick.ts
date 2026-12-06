// Plan 012, unit G11: is a recorded proposal's pick on the menu? A proposal to
// the wildfire engine's external (engine/external/propose.ts) may carry, beside
// its intent or its actions, `pick: { claim, move }`: the claim within reach
// and the move of that claim's menu it means to make. `checkPick` holds the
// pick against the claims part of the snapshot taken at that moment (the menu
// the proposer was shown) and against what the proposal carries:
//  - the claim is a claim of the map and within reach on this page;
//  - the move is an item of that claim's menu (G10 never offers a gate or
//    operate tier move, a hold, a cover or a rule);
//  - the item has no reason it cannot be used now (`notNow`) and a proposal
//    can set it going (its channels include `proposal`);
//  - what is carried is that move: a ladder-target move is an intent on its
//    own target; a statement posing is an intent on the claim's own statement;
//    an attention move is actions whose every type is one of the move's.
// It checks nothing the existing path checks again (the intent's names and
// rung, the actions' parameters and permissions, the ladder, the budget, the
// statement row's rules): a pick that passes is handed on unchanged and may
// still be refused there, with that path's own reason.
//
// Plan 012, unit G12: menus are carried only for the claims a caller names
// (snapshot-part.ts `menusFor`), so the part handed here must carry the menu
// of the picked claim; the wildfire external computes it for the check even
// when the proposer was not shown it (propose.ts). A part without it is
// refused `pick-not-on-menu` ("no menu was computed"), never passed.
// `channel` (default `proposal`): who sets the move going. Flood has no
// proposal path, so its demonstration (G12) checks a script's pick with
// `script`: the same check, held to the script channel.
//
// Plan 012, unit G14 (closing G11's decision 5, which left the pointing
// unchecked while the pairing of anchors with G3 items was G9's prose,
// claim-moves.ts POINTABLE_BASIS): what an attention move or an affordance
// tour points at is now checked against the EXACT table (contracts
// claim-affordances.ts, each affordance's `targets`). For attend:hazbot and
// attend:sibling every pointing target (a lookAt, pointAt, moveTo, stepTo,
// siblingLookAt or siblingPointAt target, or a pulse's anchor) must stand for
// an affordance the picked claim's path needs (the derived claim ->
// affordances table); for tour:affordance, for an affordance the menu item
// offers a tour of (its `about`). An anchor matches by id, a region by name
// (any index), a graph line as `graph`. A wrong target is `pick-mismatch`.
// `Carried.targets` holds each action's pointing target as received (null for
// an action that points at nothing); the wildfire external always gives it. A
// caller that gives none (only G12's flood demonstration test, written before
// this unit) gets the G11 check of action types alone.
// Pure: no clock, no record.
import {
  ACTION_SPECS,
  FLOOD_AFFORDANCES,
  FLOOD_CLAIM_AFFORDANCES,
  FLOOD_CLAIM_MAP,
  FLOOD_FIRST_RUN_TARGET,
  FLOOD_RULE_MOVES,
  MOVES,
  WILDFIRE_AFFORDANCES,
  WILDFIRE_CLAIM_AFFORDANCES,
  WILDFIRE_CLAIM_MAP,
  type ActionType,
  type AffordanceTarget,
  type ClaimsSnapshot,
  type MenuPick,
  type MoveChannel,
  type MoveEntry,
  type ProposalRejection,
  type TransitionMenu,
} from "@hazbot/contracts";

export type PickRejection = Extract<ProposalRejection, "invalid-pick" | "pick-not-within-reach" | "pick-not-on-menu" | "pick-not-available" | "pick-mismatch">;

// What the proposal carries, read raw (before its own validation).
export type Carried =
  | { readonly form: "intent"; readonly target: unknown }
  | { readonly form: "actions"; readonly types: readonly unknown[]; readonly targets?: readonly unknown[] }
  | { readonly form: "none" };

export type PickCheck =
  | { readonly ok: true; readonly pick: MenuPick }
  | { readonly ok: false; readonly code: PickRejection; readonly reason: string };

const isPlain = (x: unknown): x is Record<string, unknown> => typeof x === "object" && x !== null && !Array.isArray(x);
const no = (code: PickRejection, reason: string): PickCheck => ({ ok: false, code, reason: `${code}: ${reason}` });
const q = (x: unknown): string => {
  const s = typeof x === "string" ? JSON.stringify(x) : String(x);
  return s.length > 60 ? `${s.slice(0, 57)}...` : s;
};

// G14: the pointing target of a raw proposal action (its `target`, or a
// pulse's `anchor` as an anchor target), or null when it points at nothing.
export function pointingTarget(action: unknown): unknown {
  if (!isPlain(action)) return null;
  if (action.target !== undefined) return action.target;
  if (action.type === "pulse" && action.anchor !== undefined) return { kind: "anchor", id: action.anchor };
  return null;
}

const shownTarget = (t: AffordanceTarget): string => (t.kind === "anchor" ? `anchor:${t.id}` : t.kind === "region" ? `region:${t.name}` : "graph");
function matches(raw: unknown, allowed: readonly AffordanceTarget[]): boolean {
  if (!isPlain(raw)) return false;
  return allowed.some((t) =>
    t.kind === "anchor" ? raw.kind === "anchor" && raw.id === t.id : t.kind === "region" ? raw.kind === "region" && isPlain(raw.region) && raw.region.name === t.name : raw.kind === "graph",
  );
}
const tableOf = (sim: ClaimsSnapshot["sim"]) =>
  sim === "wildfire-model" ? { affordances: WILDFIRE_AFFORDANCES, claims: WILDFIRE_CLAIM_AFFORDANCES } : { affordances: FLOOD_AFFORDANCES, claims: FLOOD_CLAIM_AFFORDANCES };

// The affordances whose targets a pick may point at, and those targets.
function allowedFor(part: ClaimsSnapshot, claim: string, entry: MoveEntry, about: readonly string[]): { readonly ids: readonly string[]; readonly targets: readonly AffordanceTarget[] } {
  const t = tableOf(part.sim);
  const ids = entry.kind === "tour" ? [...about] : (t.claims.find((c) => c.claim === claim)?.needs ?? []).map((n) => n.affordance);
  return { ids, targets: t.affordances.filter((a) => ids.includes(a.id)).flatMap((a) => a.targets) };
}

// The engine target a ladder-target move names (its id is `ladder:<target>`).
const ladderTarget = (m: MoveEntry): string | null => (m.kind === "ladder-target" && m.id.startsWith("ladder:") ? m.id.slice("ladder:".length) : null);

// The channels a pick may be checked for. `rule` (plan 018 S1, D10): a pick of
// the flood situations table (engine/external/flood-situations.ts).
export type PickChannel = Extract<MoveChannel, "proposal" | "script" | "rule">;

export function checkPick(part: ClaimsSnapshot, pick: unknown, carried: Carried, moves: readonly MoveEntry[] = MOVES, channel: PickChannel = "proposal"): PickCheck {
  if (!isPlain(pick)) return no("invalid-pick", `pick must be an object {claim, move}, got ${q(pick)}`);
  const extra = Object.keys(pick).filter((k) => k !== "claim" && k !== "move");
  if (extra.length > 0) return no("invalid-pick", `pick has unknown key(s): ${extra.map(q).join(", ")}`);
  const { claim, move } = pick;
  if (typeof claim !== "string" || typeof move !== "string") return no("invalid-pick", "pick.claim and pick.move must be strings");

  const reach = part.reach.claims.find((c) => c.id === claim);
  if (!reach) return no("pick-not-within-reach", `${q(claim)} is not a claim of the ${part.sim} map`);
  if (!reach.inReach) {
    const why = reach.outOfReachBecause.map((r) => (r.kind === "requires" ? `requires ${r.to} (${r.edge}, ${r.status})` : r.kind === "any-of" ? `any-of ${r.group}` : r.kind === "page" ? `page ${r.reveals}` : `evidenced (${r.headings.join(", ")})`));
    return no("pick-not-within-reach", `${claim} is not within reach on page ${part.page ?? "none"}: ${why.join("; ")}`);
  }
  const menu = part.menus.find((m) => m.claim === claim);
  if (!menu) return no("pick-not-on-menu", `no menu was computed for ${claim} (the part's menusFor: ${part.menusFor.join(", ") || "none"})`);
  return checkItem(part, claim, move, menu, carried, moves, channel);
}

// The part of the check that follows finding the claim's menu: the move is an
// item of it, usable now, set going by `channel`, and what is carried is that
// move. Shared by checkPick and checkMomentPick (plan 018 S1), unchanged.
function checkItem(part: ClaimsSnapshot, claim: string, move: string, menu: TransitionMenu, carried: Carried, moves: readonly MoveEntry[], channel: PickChannel): PickCheck {
  const item = menu.items.find((i) => i.move === move);
  const entry = moves.find((m) => m.id === move);
  if (!item) {
    if (!entry) return no("pick-not-on-menu", `no such move ${q(move)} in the moves table`);
    if (!entry.menu.offered) return no("pick-not-on-menu", `${move} is never on a menu: ${entry.menu.why}`);
    return no("pick-not-on-menu", `${move} is not on the menu of ${claim} on page ${part.page ?? "none"} (the menu: ${menu.items.map((i) => i.move).join(", ")})`);
  }
  if (item.notNow.length > 0) return no("pick-not-available", `${move} for ${claim} cannot be used now: ${item.notNow.map((n) => n.kind).join(", ")}`);
  if (!item.channels.includes(channel)) return no("pick-not-available", `${move} cannot be set going by a ${channel} (its channels: ${item.channels.join(", ") || "none"})`);
  if (!entry) return no("pick-not-on-menu", `no such move ${q(move)} in the moves table`);

  const target = ladderTarget(entry);
  if (target !== null) {
    if (carried.form !== "intent") return no("pick-mismatch", `${move} is made with an intent on ${target}, not with ${carried.form === "actions" ? "actions" : "nothing"}`);
    if (carried.target !== target) return no("pick-mismatch", `${move} is an intent on ${target}, not on ${q(carried.target)}`);
    return { ok: true, pick: { claim, move } };
  }
  if (entry.kind === "statement-posing") {
    if (carried.form !== "intent") return no("pick-mismatch", `${move} poses ${claim} with an intent naming it, not with ${carried.form === "actions" ? "actions" : "nothing"}`);
    if (carried.target !== claim) return no("pick-mismatch", `${move} for ${claim} poses ${claim}, not ${q(carried.target)}`);
    return { ok: true, pick: { claim, move } };
  }
  if (entry.kind === "action" || entry.kind === "family" || entry.kind === "tour") {
    if (carried.form !== "actions") return no("pick-mismatch", `${move} is made with actions (${entry.actions.join(", ")}), not with ${carried.form === "intent" ? "an intent" : "nothing"}`);
    const bad = carried.types.map((t, i) => ({ t, i })).filter(({ t }) => typeof t !== "string" || !entry.actions.includes(t));
    if (bad.length > 0) {
      const named = bad.map(({ t, i }) => {
        const tier = typeof t === "string" && t in ACTION_SPECS ? ACTION_SPECS[t as ActionType].tier : null;
        return `action ${i} ${q(t)}${tier ? ` (tier ${tier})` : ""}`;
      });
      return no("pick-mismatch", `${named.join(", ")} ${bad.length === 1 ? "is" : "are"} not ${move}'s (its actions: ${entry.actions.join(", ")})`);
    }
    // G14: the pointing, against the exact affordance table (attention moves and tours; reveal:graph points at nothing).
    if (carried.targets !== undefined && (entry.kind === "tour" || entry.id.startsWith("attend:"))) {
      const allowed = allowedFor(part, claim, entry, item.about);
      const wrong = carried.targets.map((t, i) => ({ t, i })).filter(({ t }) => t !== null && t !== undefined && !matches(t, allowed.targets));
      if (wrong.length > 0) {
        const named = wrong.map(({ t, i }) => `action ${i} points at ${(JSON.stringify(t) ?? String(t)).slice(0, 80)}`);
        return no(
          "pick-mismatch",
          `${named.join(", ")}: not a target of ${entry.kind === "tour" ? "the affordances whose tour the item offers" : `the affordances ${claim}'s path needs`} (${allowed.ids.join(", ") || "none"}: ${[...new Set(allowed.targets.map(shownTarget))].join(", ") || "no target"})`,
        );
      }
    }
    // Plan 018 S1: offer-first-run points at the Start button and nothing else.
    if (carried.targets !== undefined && entry.id === "offer-first-run") {
      const wrong = carried.targets.map((t, i) => ({ t, i })).filter(({ t }) => t !== null && t !== undefined && !matches(t, [FLOOD_FIRST_RUN_TARGET]));
      if (wrong.length > 0) return no("pick-mismatch", `${wrong.map(({ t, i }) => `action ${i} points at ${(JSON.stringify(t) ?? String(t)).slice(0, 80)}`).join(", ")}: offer-first-run points only at anchor:${FLOOD_FIRST_RUN_TARGET.id}`);
    }
    return { ok: true, pick: { claim, move } };
  }
  return no("pick-not-available", `${move} has no proposal form`);
}

// ---- Plan 018, unit S1: the moment check (TD6; the owner's D3, answered (a)) ----------------
//
// A pick made at a seen-enough moment about that moment's claim is checked here, not by reach
// (E2's misfire M1: every such claim has just become evidenced, which reach excludes). Accepted
// only when, in order:
//  - the pick has checkPick's shape;
//  - its claim is the moment's own claim or that claim's counterpart (a see-counterpart pair of
//    the map, either direction: M4's one target), else `pick-not-within-reach`;
//  - the page can reveal it: the part's reach gives `in-full`, `in-part-only` or
//    `separate-page-piece` for it, else `pick-not-within-reach` naming the page reason;
//  - a menu derived for it at the moment (claims/menu.ts option `atMoment`, so the within-reach
//    assertion only is skipped) is given, else `pick-not-on-menu`;
//  - then exactly checkPick's item check: on that menu, no reason it cannot be used now, set going
//    by `channel` (default `rule`: the situations table), and what is carried is that move.
// No new rejection code: each refusal is one of checkPick's. Reach's rule is not changed (D17):
// every pick that is not at a moment keeps checkPick. Pure: no clock, no record.
export interface PickMoment {
  // The moment's own claim (F2's FloodSeenEnoughMoment.claim).
  readonly claim: string;
}

export const MOMENT_PAGE_REVEALS: readonly string[] = ["in-full", "in-part-only", "separate-page-piece"];

// A claim's counterpart in a see-counterpart pair of the map (either direction), or null.
export function counterpartOf(sim: ClaimsSnapshot["sim"], claim: string): string | null {
  const map = sim === "flooding-model" ? FLOOD_CLAIM_MAP : WILDFIRE_CLAIM_MAP;
  for (const c of map.claims) {
    if (c.reveal.kind !== "see-counterpart") continue;
    if (c.id === claim) return c.reveal.counterpart;
    if (c.reveal.counterpart === claim) return c.id;
  }
  return null;
}

export function checkMomentPick(
  part: ClaimsSnapshot,
  pick: unknown,
  carried: Carried,
  moment: PickMoment,
  momentMenus: readonly TransitionMenu[],
  moves: readonly MoveEntry[] = [...MOVES, ...FLOOD_RULE_MOVES],
  channel: PickChannel = "rule",
): PickCheck {
  if (!isPlain(pick)) return no("invalid-pick", `pick must be an object {claim, move}, got ${q(pick)}`);
  const extra = Object.keys(pick).filter((k) => k !== "claim" && k !== "move");
  if (extra.length > 0) return no("invalid-pick", `pick has unknown key(s): ${extra.map(q).join(", ")}`);
  const { claim, move } = pick;
  if (typeof claim !== "string" || typeof move !== "string") return no("invalid-pick", "pick.claim and pick.move must be strings");

  const counterpart = counterpartOf(part.sim, moment.claim);
  if (claim !== moment.claim && claim !== counterpart) return no("pick-not-within-reach", `${q(claim)} is not the moment's claim ${moment.claim}${counterpart ? ` or its counterpart ${counterpart}` : ""}`);
  const reach = part.reach.claims.find((c) => c.id === claim);
  if (!reach) return no("pick-not-within-reach", `${q(claim)} is not a claim of the ${part.sim} map`);
  if (!MOMENT_PAGE_REVEALS.includes(reach.reveals)) return no("pick-not-within-reach", `${claim} at its moment: page ${part.page ?? "none"} ${reach.reveals}`);
  const menu = momentMenus.find((m) => m.claim === claim && m.page === part.page);
  if (!menu) return no("pick-not-on-menu", `no moment menu was computed for ${claim} on page ${part.page ?? "none"}`);
  return checkItem(part, claim, move, menu, carried, moves, channel);
}
