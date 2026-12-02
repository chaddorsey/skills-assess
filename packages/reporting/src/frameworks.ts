// Frameworks are data (plan 010, design rule 1). The layer holds more than one
// framework; an indicator belongs to exactly one, named by its `framework` id.
// A framework either has levels (critical thinking: the Carnegie–ETS
// progression's four) or has none (the systems-reasoning profile: evidence
// only, ruling S5). The two are reported side by side and never merged.
//
// Everything else in this package reads `FRAMEWORKS` and the types derived from
// it; nothing assumes there are exactly two. Adding a framework is adding an
// entry here.

import { CRITICAL_THINKING_RUBRIC, type CtIndicatorId } from "@hazbot/contracts";

export interface Indicator<F extends string = string, I extends string = string> {
  readonly id: I;
  readonly framework: F;
  readonly name: string;
}

export interface Framework<F extends string = string, I extends string = string, L extends string = string> {
  readonly id: F;
  readonly name: string;
  readonly hasLevels: boolean;
  // Lowest first. Empty exactly when `hasLevels` is false.
  readonly levels: readonly L[];
  readonly indicators: readonly Indicator<F, I>[];
}

// Critical thinking: the nine indicators and four levels of the generated
// rubric table (packages/contracts/src/rubrics/critical-thinking.ts, plan 010
// unit C0). Names are the rubric's own indicator titles, unchanged (K2).
export const CRITICAL_THINKING = {
  id: CRITICAL_THINKING_RUBRIC.framework,
  name: "Critical thinking (Carnegie–ETS progression)",
  hasLevels: CRITICAL_THINKING_RUBRIC.hasLevels,
  levels: CRITICAL_THINKING_RUBRIC.levels,
  indicators: CRITICAL_THINKING_RUBRIC.indicators.map(
    (i): Indicator<typeof CRITICAL_THINKING_RUBRIC.framework, CtIndicatorId> => ({
      id: i.id,
      framework: CRITICAL_THINKING_RUBRIC.framework,
      name: i.title,
    }),
  ),
} as const;

// The systems-reasoning profile: the six entries of
// docs/pedagogy/store/authored/ct-evidence.json (`frameworks["systems-reasoning"]`),
// ids and names as written there. No levels (ruling S5, design rule 5).
export const SYSTEMS_REASONING = {
  id: "systems-reasoning",
  name: "Systems-reasoning profile (evidence only, no levels)",
  hasLevels: false,
  levels: [],
  indicators: [
    { id: "S1", framework: "systems-reasoning", name: "Materials, space and time touched" },
    { id: "S2", framework: "systems-reasoning", name: "Reasoning across conditions" },
    { id: "S3", framework: "systems-reasoning", name: "Reasoning about interactions" },
    { id: "S4", framework: "systems-reasoning", name: "Reasoning over time, not only from end states" },
    { id: "S5", framework: "systems-reasoning", name: "Reasoning from parts to the whole" },
    { id: "S6", framework: "systems-reasoning", name: "A named limit of the model" },
  ],
} as const;

export const FRAMEWORKS = [CRITICAL_THINKING, SYSTEMS_REASONING] as const satisfies readonly Framework[];

export type AnyFramework = (typeof FRAMEWORKS)[number];
export type FrameworkId = AnyFramework["id"];
export type FrameworkById<F extends FrameworkId> = Extract<AnyFramework, { readonly id: F }>;
// The frameworks whose data says they have levels, and those whose data says not.
export type LevelledFrameworkId = Extract<AnyFramework, { readonly hasLevels: true }>["id"];
export type UnlevelledFrameworkId = Exclude<FrameworkId, LevelledFrameworkId>;
export type IndicatorIdOf<F extends FrameworkId> = FrameworkById<F>["indicators"][number]["id"];
export type LevelOf<F extends FrameworkId> = FrameworkById<F>["levels"][number];

// One indicator, named by its framework and its id within it.
export type IndicatorRef = {
  readonly [F in FrameworkId]: { readonly framework: F; readonly indicator: IndicatorIdOf<F> };
}[FrameworkId];

export function frameworkById(id: string): AnyFramework | undefined {
  return FRAMEWORKS.find((f) => f.id === id);
}

// A stable string for an indicator, for maps and sorting: "<framework>/<id>".
export function indicatorKey(ref: { readonly framework: string; readonly indicator: string }): string {
  return `${ref.framework}/${ref.indicator}`;
}

// Every indicator of every framework, in framework order then the framework's own order.
export function allIndicators(): readonly IndicatorRef[] {
  return FRAMEWORKS.flatMap((f) =>
    (f.indicators as readonly Indicator[]).map((i) => ({ framework: f.id, indicator: i.id }) as IndicatorRef),
  );
}

// Null when `ref` names a framework in FRAMEWORKS and an indicator in it.
export function indicatorProblem(ref: { readonly framework: string; readonly indicator: string }): string | null {
  const f = frameworkById(ref.framework);
  if (f === undefined) return `unknown framework "${ref.framework}"`;
  if (!(f.indicators as readonly Indicator[]).some((i) => i.id === ref.indicator)) {
    return `framework "${f.id}" has no indicator "${ref.indicator}"`;
  }
  return null;
}

// Position of an indicator in `allIndicators()`, for ordering.
export function indicatorOrder(ref: { readonly framework: string; readonly indicator: string }): number {
  const key = indicatorKey(ref);
  return allIndicators().findIndex((r) => indicatorKey(r) === key);
}

// The evidence kinds E1 to E15 (docs/pedagogy/CRITICAL-THINKING-EVIDENCE.md
// section 3, extended by plan 010 unit C1 in
// docs/pedagogy/store/authored/ct-evidence.json `evidence_kinds`). Ids and
// names as written there; a test keeps the two the same.
export const EVIDENCE_ITEM_KINDS = [
  { id: "E1", name: "Action traces" },
  { id: "E2", name: "Predictions" },
  { id: "E3", name: "Responses to a posed claim" },
  { id: "E4", name: "Evidence selection" },
  { id: "E5", name: "Written reasoning" },
  { id: "E6", name: "Revision" },
  { id: "E7", name: "Response to others" },
  { id: "E8", name: "Assistance context" },
  { id: "E9", name: "Sequence" },
  { id: "E10", name: "Places consulted" },
  { id: "E11", name: "Time course consulted" },
  { id: "E12", name: "Model state inspected" },
  { id: "E13", name: "Trials accumulated" },
  { id: "E14", name: "A sample carried across levels" },
  { id: "E15", name: "Two cases side by side" },
] as const;
export type EvidenceItemKind = (typeof EVIDENCE_ITEM_KINDS)[number]["id"];

// The five kinds of claim about how a system behaves (design rule 2), and the
// "about" labels of statements that make none of them (the owner's ruling on
// C1's 48 statements). Both from docs/pedagogy/store/authored/claim-kinds.json
// (`kinds`, `unclassified_about`); a test keeps them the same.
export const CLAIM_KINDS = ["effect", "condition", "interaction", "mechanism", "whole"] as const;
export type ClaimKind = (typeof CLAIM_KINDS)[number];
export const ABOUT_LABELS = [
  "procedure",
  "variation",
  "representation",
  "model-limits",
  "risk-and-consequence",
  "certainty-and-decision",
  "definition-or-structure",
  "outside-the-model",
] as const;
export type AboutLabel = (typeof ABOUT_LABELS)[number];
