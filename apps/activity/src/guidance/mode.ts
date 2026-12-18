// Plan 033, units G2 and G4 (docs/completion/033-G4.md): which guidance session a page has. Small on purpose: main.ts
// imports it statically, and everything else of guidance is loaded on demand only when this says so.
//
// Three axes, kept apart (Plan 033 "Five operating modes"): the MODE says who decides; the TRANSPORT says where a
// partner's answers come from; the CONDITION says what a study arm allows. None of them grants anything: whether a
// session may deliver to a learner is `delivery`, and nothing in the page's URL can turn it on. Only an authorized
// server configuration can (later units); here it is always false, so every session built in this goal observes,
// decides and replays, and shows nothing.
//
//   (absent), guidance=off  -> original: nothing of guidance is mounted; the page is the page as it was.
//   guidance=shadow         -> observe; hypothetical decisions; nothing dispatched, no budget spent.
//   guidance=local          -> the local selector owns decisions (no key, no network).
//   guidance=partner        -> the partner owns decisions; transport `recorded` only (guidance-transport=recorded).
//   guidance=collaborative  -> one owner per opportunity, assigned before dispatch.
//   guidance=pilot          -> the first controlled pilot's narrow condition (one wordless glance per visit, or wait).
//   guidance=chooser        -> (unit C1) a stand-in chooser owns every boundary's decision, from a state packet and a
//                              menu; the local selector runs passively beside it. Never the partner.
//   anything else           -> unknown: delivery disabled, nothing mounted.
//
// This module never reads the legacy model switch: on the engine page that switch turns the built-in policy off
// (features/engine.ts), and a guidance mode must not.
import type { GuidanceCondition, GuidanceMode, GuidanceSession, GuidanceTransport } from "@hazbot/contracts";

export const GUIDANCE_PARAM = "guidance";
export const GUIDANCE_TRANSPORT_PARAM = "guidance-transport";
export const PILOT_ALLOWANCE_PER_VISIT = 1;
// The experimental ceiling when no study condition sets a smaller one (a configuration value, not a pilot rule).
export const EXPERIMENT_ALLOWANCE_PER_VISIT = 3;

export interface ResolvedGuidance {
  readonly session: GuidanceSession;
  // Whether any guidance module is mounted on the page at all.
  readonly mounted: boolean;
  // Why a requested combination is unavailable, or null.
  readonly problem: string | null;
}

const ORIGINAL: GuidanceSession = { mode: "original", owner: "native", transport: "none", condition: "native", delivery: false, allowancePerVisit: 0, catalogDigest: "" };

export function resolveGuidance(search: string, catalogDigest = ""): ResolvedGuidance {
  const params = new URLSearchParams(search);
  const value = params.get(GUIDANCE_PARAM);
  if (value === null || value === "off" || value === "") return { session: ORIGINAL, mounted: false, problem: null };
  const transportParam = params.get(GUIDANCE_TRANSPORT_PARAM);
  const session = (mode: GuidanceMode, owner: GuidanceSession["owner"], transport: GuidanceTransport, condition: GuidanceCondition, allowancePerVisit: number): GuidanceSession => ({
    mode,
    owner,
    transport,
    condition,
    delivery: false,
    allowancePerVisit,
    catalogDigest,
  });
  switch (value) {
    case "shadow":
      return { session: session("shadow", "none", transportParam === "recorded" ? "recorded" : "none", "observe", 0), mounted: true, problem: null };
    case "local":
      return { session: session("local", "local", "none", "reviewed-experiment", EXPERIMENT_ALLOWANCE_PER_VISIT), mounted: true, problem: null };
    case "pilot":
      // Unit G5: the arm and the permission to deliver come from the server (features/guidance.ts asks it); here, from
      // the URL alone, the session waits and delivers nothing.
      return { session: session("local", "local", "none", "g5-wait", PILOT_ALLOWANCE_PER_VISIT), mounted: true, problem: null };
    case "chooser":
      // Unit C1 (docs/completion/033-C1.md): whether it may deliver, and which stand-in answers, come from the server.
      return { session: session("chooser", "advisor", "none", "reviewed-experiment", EXPERIMENT_ALLOWANCE_PER_VISIT), mounted: true, problem: null };
    case "partner":
    case "collaborative": {
      const owner = value === "partner" ? "partner" : "local";
      if (transportParam !== "recorded") {
        return { session: session(value, owner, "none", "reviewed-experiment", EXPERIMENT_ALLOWANCE_PER_VISIT), mounted: true, problem: `guidance=${value} needs a transport; only ${GUIDANCE_TRANSPORT_PARAM}=recorded exists (live traffic is not built and not authorized)` };
      }
      return { session: session(value, owner, "recorded", "reviewed-experiment", EXPERIMENT_ALLOWANCE_PER_VISIT), mounted: true, problem: null };
    }
    default:
      return { session: ORIGINAL, mounted: false, problem: `guidance=${value} is not a known mode: nothing is mounted and delivery is disabled` };
  }
}

// ---- Plan 033, unit G5 (docs/completion/033-G5.md): the pilot's scope ----------------------------------------------
//
// `guidance=pilot` is the one mode that may deliver, and only when the SERVER says so (features/guidance.ts). In its
// scope competing automatic guidance is off in BOTH arms: the engine's built-in policy does not act
// (features/engine.ts reads `pilotScope`), and the page must carry no other switch that helps of its own accord.
// The check is an allowlist, not a list of known helpers: any page parameter this list does not name refuses delivery
// (the session then observes and decides, and shows nothing), so a helper added later cannot slip in beside the pilot.
// The pilot delivers on ONE reviewed page (Plan 033 G5: "Start with one supported Wildfire page").
export const PILOT_SIM = "wildfire-model";
export const PILOT_PAGE = "a2p3";
export const pilotScope = (search: string): boolean => new URLSearchParams(search).get(GUIDANCE_PARAM) === "pilot";
// Unit C1: the modes in which a guidance decision maker owns the engine page's decisions, so the engine's built-in
// policy does not act beside it (features/engine.ts): the pilot, and the chooser ("the chooser every boundary's
// decision"). The chooser has no parameter allowlist: other helpers on the page are coordinated with through the
// hard checks, which see their supports in the journal, as in the reviewer experiment.
export const guidanceOwnsEngine = (search: string): boolean => ["pilot", "chooser"].includes(new URLSearchParams(search).get(GUIDANCE_PARAM) ?? "");
export const PILOT_ALLOWED_PARAMS = ["sim", "page", "engine", "guidance", "guidance-goal", "guidance-replay", "guidance-transport", "inspect", "defaults", "owl", "pictures", "user", "users"] as const;
// (`user` and `users` say WHO is working, on the shared store of the hosted site; they add no helper. Added after the
// first hosted review, 2026-12-18: a reviewer who came in through the landing page was refused and could not see why.)
// Why a pilot page may not deliver, or null. `merged` is the page's parameters AFTER the defaults profile was applied
// (defaults.ts pageSearch()): the profile's switches count, so a reviewer's pilot address carries `defaults=off`.
// The page parameters outside the allowlist of the pilot, sorted (names only, never values).
export const pilotOtherSwitches = (merged: string): string[] => [...new Set([...new URLSearchParams(merged).keys()])].filter((k) => !(PILOT_ALLOWED_PARAMS as readonly string[]).includes(k)).sort();
export function pilotExclusivityProblem(merged: string): string | null {
  const params = new URLSearchParams(merged);
  if (params.get("engine") !== "causal") return "the pilot needs engine=causal (the ladder the glance goes through)";
  const others = pilotOtherSwitches(merged);
  if (others.length > 0) return `other switches are on beside the pilot (${others.join(", ")}): use defaults=off and only the pilot's parameters`;
  return null;
}
