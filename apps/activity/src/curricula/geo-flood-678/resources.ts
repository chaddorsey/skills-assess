// Plan 019, unit A7: flood's resource table (K8) and its types, moved here VERBATIM from features/resources.ts (which re-exports every name below, so its
// readers and tests are unchanged) so the flood curriculum can carry it as a member. Data only: this file imports
// nothing but contracts (curricula/geo-flood-678/index.ts's rule: sims/ may import it).
import { FLOOD_STATEMENTS, type StatementResponse } from "@hazbot/contracts";

// ---- The table ---------------------------------------------------------------------------------------------------

export type ResourceTrigger =
  // The first student event of this name in the visit (optionally with one of these `value`s).
  | { readonly event: string; readonly values?: readonly string[] }
  // A student answer with one of these responses on one of these statements.
  | { readonly answer: { readonly statements: readonly string[]; readonly responses: readonly StatementResponse[] } }
  // An agree or disagree on a statement no Flood Explorer run can bear on (plan 018 D6, `floodBearsOnRuns`).
  | { readonly stanceNoRunCanShow: true }
  // A posing (the card put up, by the page or the chooser) of one of these statements.
  | { readonly posed: readonly string[] }
  // At least `atLeast` of these claims each have an exposed piece (plan 018 F3's exposed tier, from the flood
  // snapshot's `claimTiers` part), read at the entries that can add one (a time-course read, a run's end).
  | { readonly exposed: { readonly claims: readonly string[]; readonly atLeast: number } };

export interface PictureNote {
  // The module's picture id and credit, as the W5 row's source cell names it.
  readonly ref: string;
  // Its licence as E1b Part 5 P3 and the W5 row's source cell give it.
  readonly licence: string;
  readonly established: boolean;
}

export interface ResourceCard {
  readonly kind: "card";
  readonly id: string;
  // Title: part 0 of this row; text: part 1 of it, then each further row's one string (W11's labels).
  readonly titleRow: string;
  readonly textRows: readonly string[];
  readonly pictures: readonly PictureNote[];
  // Why it is built text only (no picture is ever shown here).
  readonly textOnlyBecause: string;
  readonly triggers: readonly ResourceTrigger[];
  // Answers the card contradicts: while the student's latest agree or disagree on `statement` is `response`, the card
  // is not offered.
  readonly contradicts: readonly { readonly statement: string; readonly response: "agree" | "disagree" }[];
}

export interface ResourceNoteSpec {
  readonly kind: "note";
  readonly id: string;
  readonly titleRow: string;
  readonly lineRows: readonly string[];
  // When the family looks at it (the note itself is in the column from the start).
  readonly triggers: readonly ResourceTrigger[];
  readonly contradicts: readonly { readonly statement: string; readonly response: "agree" | "disagree" }[];
}

export interface ResourceDispute {
  readonly kind: "dispute";
  readonly id: string;
  // One sibling per sign, in this order: the first is the claim the dispute is about, the rest its rivals. A sign
  // with `pages` is held only on those pages.
  readonly signs: readonly { readonly statement: string; readonly row: string; readonly pages?: readonly string[] }[];
  readonly triggers: readonly ResourceTrigger[];
  // A card offered with the dispute (under the card's own rules), looked at by a sibling who holds no sign.
  readonly card: string | null;
}

export type ResourceOffer = ResourceCard | ResourceNoteSpec | ResourceDispute;

// The four factor claims (plan 018 D19: "the four factor claims (ST-F-001, 008, 011, 014)").
export const FACTOR_CLAIMS = ["ST-F-001", "ST-F-008", "ST-F-011", "ST-F-014"] as const;
const RISK_STATEMENTS = ["ST-F-012", "ST-F-013", "ST-F-016"] as const;
const ST_F_016_PAGES = FLOOD_STATEMENTS.find((s) => s.id === "ST-F-016")!.pages as readonly string[];

export const FLOOD_RESOURCES: readonly ResourceOffer[] = [
  {
    kind: "card",
    id: "water-table",
    titleRow: "W5-water-table",
    textRows: ["W5-water-table"],
    pictures: [{ ref: "CI-a2p5-22294 (watertablediagram.png, credit The Concord Consortium)", licence: "module's own, non-commercial attribution (CC BY-NC 4.0)", established: true }],
    textOnlyBecause: "the picture's licence is established, but the file is not in the repository and nothing is fetched",
    triggers: [
      { event: "SidePanelTabChanged", values: ["gauge1", "gauge2", "gauge3"] },
      { event: "StartingWaterLevelUpdated" },
      { answer: { statements: ["ST-F-011", "ST-F-034"], responses: ["wonder"] } },
    ],
    contradicts: [],
  },
  {
    kind: "card",
    id: "levees",
    titleRow: "W5-levees",
    textRows: ["W5-levees"],
    pictures: [
      { ref: "CI-a4p4-22352 (credit Roy Arrigo, Greater Greater Washington)", licence: "third-party: not established", established: false },
      { ref: "CI-a4p4-22353 (credit Army Corps of Engineers)", licence: "third-party: not established", established: false },
    ],
    textOnlyBecause: "no picture's licence is established; the row says \"Without an established licence the card is text only\"",
    // The row's second trigger, "a stance on a levee claim", is not built: which levee stances the card's second
    // sentence bears against is a reading of content, and the card must never be offered in reply to one.
    triggers: [{ event: "AddRemoveLeveeModeEnabled" }],
    contradicts: [],
  },
  {
    kind: "card",
    id: "flood-diamond",
    titleRow: "W5-flood-diamond",
    textRows: ["W5-flood-diamond", "W11-precipitation", "W11-topography", "W11-permeability", "W11-water-table"],
    pictures: [{ ref: "CI-a1p4-22235 (flood-diamond.png, credit Ethan McElroy)", licence: "third-party: not established", established: false }],
    textOnlyBecause: "the picture's licence is not established; the row says \"The card works without it\"",
    triggers: [{ exposed: { claims: FACTOR_CLAIMS, atLeast: 2 } }],
    contradicts: [],
  },
  {
    kind: "dispute",
    id: "risk-claims",
    signs: [
      { statement: "ST-F-013", row: "W13-risk-013" },
      { statement: "ST-F-012", row: "W13-risk-012" },
      { statement: "ST-F-016", row: "W13-risk-016", pages: ST_F_016_PAGES },
    ],
    // "When the student's path reaches risk (first risk card)" (W13-risk-013's where).
    triggers: [{ posed: RISK_STATEMENTS }],
    card: null,
  },
  // Last, so that at one entry the family raises a dispute before it looks at the note.
  {
    kind: "note",
    id: "about-model",
    titleRow: "W6-title",
    // Plan 018 unit W1: W6-one-storm is left out, the owner's choice B "(omit the line)" (docs/completion/018-W1-marks.md;
    // the row is withdrawn).
    lineRows: ["W6-intro", "W6-no-damage", "W6-levees-hold", "W6-no-rain-on-land", "W6-no-upstream"],
    triggers: [{ stanceNoRunCanShow: true }],
    contradicts: [],
  },
];
