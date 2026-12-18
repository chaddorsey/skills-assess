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
      return { session: session("local", "local", "none", "g5-wait", PILOT_ALLOWANCE_PER_VISIT), mounted: true, problem: "the pilot's arm is assigned by the server, which is not built: this session waits" };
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
