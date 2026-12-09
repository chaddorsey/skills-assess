// Opportunity (plan 010, unit C5): whether an activity could have produced
// evidence for an indicator at all. Decided from the ACTIVITY alone, never from
// what a learner did there: two learners on the same activity always get the
// same answer.
//
// The caller describes each activity as data (`ActivityOffer`): whether runs
// can be made, which settings can be changed, whether zones exist, which
// displays exist, whether the thinking box exists, which statements can be
// posed and which of them compete. Each descriptor (descriptors.ts) has a need
// over that offer (`DESCRIPTOR_NEEDS`). An indicator has an opportunity on an
// activity when at least one descriptor bearing on it can be emitted for that
// simulation and its need is met by the offer. "Opportunity" here means: an
// evidence item THIS LAYER can extract could have arisen there. An indicator no
// descriptor bears on (today 2.1, which needs words or a two-run citation) has
// no opportunity anywhere until such a descriptor exists (plan 020, RS3: one
// does now, `attached-a-claim-resting-on-two-or-more-pieces`, where the offer
// has a question and the notebook).

import { FLOOD_CLAIM_MAP, WILDFIRE_CLAIM_MAP, type ClaimMapRecord } from "@hazbot/contracts";
import { DESCRIPTORS, type Descriptor, type DescriptorId } from "./descriptors";
import { indicatorKey, type IndicatorRef } from "./frameworks";
import type { ActivityRef } from "./refs";
import type { Dimension } from "./runsets";
import { kindOfStatement } from "./statements";

// The displays and controls a descriptor can be about.
export const OFFER_DISPLAYS = [
  "graph",
  "graph-range",
  "vegetation-key",
  "gauge",
  "time-slider",
  "pause",
  "levee",
  "map-click",
  "permeability-layer",
  "map-layer",
] as const;
export type OfferDisplay = (typeof OFFER_DISPLAYS)[number];

export interface OfferedSetting {
  readonly name: string;
  // Its dimension for the systems profile's S1, or null when it has none (or
  // none is decided, as wind speed today).
  readonly dimension: Dimension | null;
}

export interface OfferedStatement {
  readonly id: string;
  // Whether the statement states a common misconception (its idea node's kind).
  readonly misconception: boolean;
}

// What one activity offers, as the caller reads it from the activity's page
// configuration and statement table. Plain data.
export interface ActivityOffer {
  readonly activity: ActivityRef;
  // A run can be made to its end here.
  readonly runs: boolean;
  // The settings a student can change between runs.
  readonly settings: readonly OfferedSetting[];
  // Settings can differ between the zones of one run (wildfire).
  readonly zones: boolean;
  readonly displays: readonly OfferDisplay[];
  readonly thinkingBox: boolean;
  // The statements that can be posed here (their claim kind or "about" label
  // is read from the claim-kinds table).
  readonly statements: readonly OfferedStatement[];
  // Pairs of statement ids, both posable here, whose ideas compete.
  readonly competing: readonly (readonly [string, string])[];
  // Plan 019, unit G2c: the companion simulations shown beside the page's own
  // (plan 016: the Lab water model beside the Flood Explorer on the open flood
  // page), whose saved items an idea can carry. Absent or empty: none.
  readonly companions?: readonly string[];
  // Plan 020, unit RS3 (the offer fields proposed on
  // docs/pedagogy/review/reporting-020-evidence-2026-12-09.md, approved with its
  // descriptors by the owner's decisions review, round 2, 2026-12-09). Each is
  // read from the page's switches, as `statements` and `thinking` are; absent:
  // the page has none of it (every offer before plan 020, and the replay's).
  //  - question: the page shows the activity's question ("fixed"), or lets the
  //    student write or choose one ("open") (plan 020 CQ1, `question=1`);
  //  - notebook: claims as cards (plan 020 CL1, `notebook=1`); sub-questions and
  //    attaching a claim follow from `question` set and `notebook` true;
  //  - counterclaims: the statements the counterclaim card can pose on the page
  //    (plan 020 PW1, `prove=1`).
  readonly question?: "fixed" | "open";
  readonly notebook?: boolean;
  readonly counterclaims?: readonly string[];
}

const settingsAtLeast = (o: ActivityOffer, n: number): boolean => o.runs && o.settings.length >= n;
const zonesAtLeast = (o: ActivityOffer, n: number): boolean => o.runs && o.zones && o.settings.length >= n;
const hasDimension = (o: ActivityOffer, d: Dimension): boolean => o.runs && o.settings.some((s) => s.dimension === d);
const shows = (o: ActivityOffer, d: OfferDisplay): boolean => o.displays.includes(d);
const posable = (o: ActivityOffer): boolean => o.statements.length > 0;
const withClaimKind = (o: ActivityOffer): boolean => o.statements.some((s) => {
  const k = kindOfStatement(s.id);
  return k !== undefined && "claim" in k;
});
const aboutModelLimits = (o: ActivityOffer): boolean => o.statements.some((s) => {
  const k = kindOfStatement(s.id);
  return k !== undefined && "about" in k && k.about === "model-limits";
});

// Plan 018, unit R1: whether a run of the model can show a statement's claim:
// true when its claim record's reveal (or, for a see-counterpart record, its
// counterpart's) is anything but cannot-show, false when it is cannot-show, and
// undefined when the statement has no claim record (an "about" statement). The
// same reading as the flood card's `floodBearsOnRuns` (apps/activity/src/features/flood-statement.ts,
// unit I2, decision D6), from the generated claim maps in the contracts (no JSON).
const CLAIM_RECORDS = new Map<string, ClaimMapRecord>([...WILDFIRE_CLAIM_MAP.claims, ...FLOOD_CLAIM_MAP.claims].map((c) => [c.id, c]));
export function runsCanShowClaim(statementId: string): boolean | undefined {
  const rec = CLAIM_RECORDS.get(statementId);
  if (rec === undefined) return undefined;
  const reveal = rec.reveal.kind === "see-counterpart" ? CLAIM_RECORDS.get(rec.reveal.counterpart)?.reveal : rec.reveal;
  return reveal !== undefined && reveal.kind !== "cannot-show";
}
const questionSet = (o: ActivityOffer): boolean => o.question === "fixed" || o.question === "open";
const notebook = (o: ActivityOffer): boolean => o.notebook === true;
const withClaimNoRunCanShow = (o: ActivityOffer): boolean => o.statements.some((s) => runsCanShowClaim(s.id) === false);

// What each descriptor needs from an activity before it could fire there. A
// test checks every descriptor has an entry.
export const DESCRIPTOR_NEEDS: Readonly<Record<DescriptorId, (o: ActivityOffer) => boolean>> = {
  "ran-a-set-up": (o) => o.runs,
  "ran-pair-differing-in-one-variable": (o) => settingsAtLeast(o, 1),
  "ran-pair-differing-in-two-variables": (o) => settingsAtLeast(o, 2),
  "ran-pair-differing-in-several-variables": (o) => settingsAtLeast(o, 3),
  "repeated-a-set-up": (o) => o.runs,
  "tried-same-change-under-two-circumstances": (o) => settingsAtLeast(o, 2),
  "returned-to-an-earlier-set-up": (o) => settingsAtLeast(o, 1),
  "touched-materials-by-varying-a-setting": (o) => hasDimension(o, "materials"),
  "touched-space-by-varying-a-setting": (o) => hasDimension(o, "space"),
  "touched-time-by-varying-a-setting": (o) => hasDimension(o, "time"),
  "varied-rain-ground-water-and-land-across-runs": (o) => settingsAtLeast(o, 3),
  "ran-zones-differing-in-one-variable": (o) => zonesAtLeast(o, 1),
  "ran-zones-differing-in-two-variables": (o) => zonesAtLeast(o, 2),
  "ran-zones-differing-in-several-variables": (o) => zonesAtLeast(o, 3),
  "opened-the-graph": (o) => shows(o, "graph"),
  "toggled-the-graph-range": (o) => shows(o, "graph-range"),
  "opened-the-vegetation-key": (o) => shows(o, "vegetation-key"),
  "opened-a-gauge": (o) => shows(o, "gauge"),
  "opened-a-second-gauge": (o) => shows(o, "gauge"),
  "moved-the-time-slider": (o) => shows(o, "time-slider"),
  "paused-a-run-midway": (o) => o.runs && shows(o, "pause"),
  "placed-or-removed-a-levee": (o) => shows(o, "levee"),
  "clicked-a-place-on-the-map": (o) => shows(o, "map-click"),
  "opened-the-permeability-layer": (o) => shows(o, "permeability-layer"),
  "opened-a-map-layer": (o) => shows(o, "map-layer"),
  "touched-materials-in-a-framed-idea": (o) => o.thinkingBox,
  "touched-space-in-a-framed-idea": (o) => o.thinkingBox,
  "touched-time-in-a-framed-idea": (o) => o.thinkingBox,
  "wondered-about-a-statement": (o) => posable(o),
  "ran-after-wondering": (o) => posable(o) && o.runs,
  "ran-after-framing-an-idea": (o) => o.thinkingBox && o.runs,
  "cited-runs-for-a-statement": (o) => posable(o) && o.runs,
  "cited-run-bearing-on-claim": (o) => withClaimKind(o) && o.runs,
  "tested-statement-before-answering": (o) => posable(o) && o.runs,
  "answered-competing-statements": (o) => o.competing.length > 0,
  "disagreed-with-a-misconception-citing-a-run": (o) => o.runs && o.statements.some((s) => s.misconception),
  "answered-a-statement-about-model-limits": (o) => aboutModelLimits(o),
  "cited-an-earlier-run": (o) => posable(o) && o.runs,
  "cited-a-run-in-the-thinking-box": (o) => o.thinkingBox && o.runs,
  // Plan 018, R1. The offer carries no switch for "Why?" or the evidence
  // request (`ask=1`): statements being posable stands in for the card, as it
  // does for every statement descriptor above.
  "gave-a-reason-for-a-stance": (o) => posable(o),
  "ran-after-saying-not-seen-yet": (o) => posable(o) && o.runs,
  "revised-a-stance-after-a-run": (o) => posable(o) && o.runs,
  "said-not-seen-yet-on-a-claim-no-run-can-show": (o) => withClaimNoRunCanShow(o),
  // Plan 019, G2c: an idea that can carry a run of the page's own model and an
  // item of a companion. A narrowing of `cited-a-run-in-the-thinking-box`'s need
  // (same indicator), so it gives 3.2 an opportunity nowhere that it lacked.
  "linked-mechanism-and-effect-with-evidence": (o) => o.thinkingBox && o.runs && (o.companions ?? []).length > 0,
  // Plan 020, RS3: each the "Offer" line of its entry on the review sheet.
  "wrote-own-question": (o) => o.question === "open",
  "wrote-a-sub-question": (o) => questionSet(o) && notebook(o),
  "attached-a-claim-with-evidence": (o) => questionSet(o) && notebook(o),
  "attached-a-claim-resting-on-two-or-more-pieces": (o) => questionSet(o) && notebook(o) && o.runs,
  "detached-a-claim-after-new-evidence": (o) => questionSet(o) && notebook(o),
  "made-a-claim-after-investigating": (o) => notebook(o) && o.runs,
  "marked-a-claim-still-investigating": (o) => notebook(o),
  "revised-a-claim-after-new-evidence": (o) => notebook(o) && o.runs,
  "disagreed-with-a-counterclaim-citing-a-run": (o) => (o.counterclaims ?? []).length > 0 && o.runs,
};

// The descriptors that could fire on this activity.
export function possibleDescriptors(offer: ActivityOffer): readonly Descriptor[] {
  return (DESCRIPTORS as readonly Descriptor[]).filter(
    (d) => d.sims.includes(offer.activity.sim) && DESCRIPTOR_NEEDS[d.id as DescriptorId](offer),
  );
}

// Whether the activity could have produced evidence for the indicator.
export function hasOpportunity(offer: ActivityOffer, indicator: IndicatorRef): boolean {
  const key = indicatorKey(indicator);
  return possibleDescriptors(offer).some((d) => d.bearsOn.some((b) => indicatorKey(b) === key));
}
