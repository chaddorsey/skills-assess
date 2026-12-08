// Plan 019, unit R2: the resource-table types every curriculum's `resources` member (K8) uses, and the one common
// resource-picture type. Moved from curricula/geo-flood-678/resources.ts (unit A7 had moved them there verbatim from
// features/resources.ts), which re-exports them unchanged, so that the wildfire curriculum's table
// (curricula/wildfire-830/resources.ts) and flood's share one set of types without one curriculum importing the
// other. Added by R2 (each marked): the `field` of an event trigger, the `runCompleted` trigger, a card's `media` and
// `onlyWithPictures`, and the note's `tray`.
//
// Data only: this file imports nothing but contracts (sims/ may import the curricula).
import type { StatementResponse } from "@hazbot/contracts";

export type ResourceTrigger =
  // The first student event of this name in the visit (optionally with one of these values of the event's data field
  // `field`; R2 added `field`, absent meaning "value", the only field P4's triggers read).
  | { readonly event: string; readonly values?: readonly string[]; readonly field?: string }
  // A student answer with one of these responses on one of these statements.
  | { readonly answer: { readonly statements: readonly string[]; readonly responses: readonly StatementResponse[] } }
  // An agree or disagree on a statement no Flood Explorer run can bear on (plan 018 D6, `floodBearsOnRuns`).
  | { readonly stanceNoRunCanShow: true }
  // A posing (the card put up, by the page or the chooser) of one of these statements.
  | { readonly posed: readonly string[] }
  // At least `atLeast` of these claims each have an exposed piece (plan 018 F3's exposed tier, from the flood
  // snapshot's `claimTiers` part), read at the entries that can add one (a time-course read, a run's end).
  | { readonly exposed: { readonly claims: readonly string[]; readonly atLeast: number } }
  // R2: a run completes naturally (the simulation's own run lifecycle says `completed`) on the reader's page, when
  // that page is one of `pages` (absent: any page). Needs no facts member.
  | { readonly runCompleted: { readonly pages?: readonly string[] } };

export interface PictureNote {
  // The module's picture id and credit, as the W5 row's source cell names it.
  readonly ref: string;
  // Its licence as E1b Part 5 P3 and the W5 row's source cell give it.
  readonly licence: string;
  readonly established: boolean;
}

// R2: one picture or video a card can show (the common resource-picture mechanism, flood's and wildfire's). Shown only
// with the page switch `pictures=1` (features/resources.ts `picturesOn`; in no defaults profile), and only when its
// file loads: the files are the module's own, downloaded by the orchestrator for INTERNAL TESTING ONLY and copied by
// scripts/copy-resource-media.mjs into the gitignored apps/activity/public/resource-media/, never committed and
// dropped from a production build. A missing file leaves the card's words alone, with nothing said about it.
export interface ResourceMedia {
  // The module's content-item id (the manifest's first column).
  readonly ref: string;
  // The file under /resource-media/: "<wildfire|flood>/<file>" (the manifest's second column).
  readonly src: string;
  readonly kind: "picture" | "video";
  // "established" only where a source the repository holds says so (plan 018: CI-a2p5-22294, the module's own
  // water-table diagram); every other picture is "not-established".
  readonly licence: "established" | "not-established";
  // True for every picture today: a "not-established" one may be shown only while the page is used for internal
  // testing, and the one "established" picture's licence (non-commercial, with attribution) asks for a credit line,
  // which would be new words that no wording row holds, so it too is shown only for internal testing.
  readonly internalTestOnly: boolean;
}

export interface ResourceCard {
  readonly kind: "card";
  readonly id: string;
  // Title: part 0 of this row (R2: or its one string, when the row has no parts); text: part 1 of it, then each further
  // row's one string (W11's labels).
  readonly titleRow: string;
  readonly textRows: readonly string[];
  readonly pictures: readonly PictureNote[];
  // Why it is built text only. R2: true without `pictures=1`; with it, `media` is shown (internal testing only).
  readonly textOnlyBecause: string;
  readonly triggers: readonly ResourceTrigger[];
  // Answers the card contradicts: while the student's latest agree or disagree on `statement` is `response`, the card
  // is not offered.
  readonly contradicts: readonly { readonly statement: string; readonly response: "agree" | "disagree" }[];
  // R2: the pictures shown with `pictures=1` (absent: none).
  readonly media?: readonly ResourceMedia[];
  // R2: a card whose rows are defined by their pictures (answer d1's "with a picture each", E1b's "a small openable
  // gallery", a card whose words point at its video) is offered only with `pictures=1`; without it, never due.
  readonly onlyWithPictures?: boolean;
  // Unit M1 (the owner's G2 mark 10a, 2026-12-07: the wildfire risk cards' tray labels "Hazard", "Impact", "Risk"): a
  // wording row whose one string is the tray item's short label. Absent: the tray item shows the title, as before. The
  // larger view always shows the title and lines; the label changes nothing of the card's own words.
  readonly trayRow?: string;
}

export interface ResourceNoteSpec {
  readonly kind: "note";
  readonly id: string;
  readonly titleRow: string;
  readonly lineRows: readonly string[];
  // When the family looks at it (the note itself is in the column from the start).
  readonly triggers: readonly ResourceTrigger[];
  readonly contradicts: readonly { readonly statement: string; readonly response: "agree" | "disagree" }[];
  // R2: the tray's name on the page (the surface's `data-tray`, which index.html lays out); absent: "flood", the only
  // tray before R2.
  readonly tray?: string;
  // Unit M1: as a card's `trayRow` (the tray item's short label; absent: the title).
  readonly trayRow?: string;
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
