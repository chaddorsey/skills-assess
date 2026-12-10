// The serialised form of a report (plan 010, unit C9): one JSON document that
// holds a report, the systems-reasoning profile that goes with it, and the
// words a page needs to show them, so a page generator (scripts/ct-pages.mjs)
// needs nothing else: no TypeScript, no rule file, no contracts table.
//
// Format "hazbot-ct-report/1". Everything in it is data already produced by
// this package; nothing is computed here but a selection and an ordering. Same
// inputs give the same bytes (`reportFileText`): no clock time, a fixed key order.
//
//   format            "hazbot-ct-report/1"
//   ruleSet           { id, version, status, reviewed?, approved? }  the set the report was rated under; `approved`
//                     (plan 020, RS4) is the set's own record of the rules the owner approved within it (rules.ts
//                     RuleSetApproval), copied whole, absent when the set has none (an addition: the format stays /1)
//   frameworks        both frameworks: id, name, hasLevels, levels, indicators (id, name)
//   evidenceKinds     E1 .. E15 with their names
//   descriptors       every item descriptor: id, description (one line), kind
//   rules             the rules named by the report's level ratings: id, indicator, level,
//                     reason, and the progression's cells each rule cites, verbatim
//                     (part, level, page, text) from the contracts table
//   noRating          the two ids and reasons the no-rating states carry
//   report            the Report as assembleReport made it
//   profile           the ProfileEntry list from rate(), for the framework without levels

import { CRITICAL_THINKING_RUBRIC } from "@hazbot/contracts";
import { DESCRIPTORS } from "./descriptors";
import { EVIDENCE_ITEM_KINDS, FRAMEWORKS } from "./frameworks";
import type { Report } from "./report";
import type { CtRuleSet, ProfileEntry } from "./rules";

export const REPORT_FILE_FORMAT = "hazbot-ct-report/1";

export interface ReportFileRule {
  readonly id: string;
  readonly indicator: string;
  readonly level: string;
  readonly reason: string;
  readonly cells: readonly { readonly part: string; readonly level: string; readonly page: number; readonly text: string }[];
}

export interface ReportFile {
  readonly format: typeof REPORT_FILE_FORMAT;
  readonly ruleSet: { readonly id: string; readonly version: number; readonly status: string; readonly reviewed?: unknown; readonly approved?: CtRuleSet["approved"] };
  readonly frameworks: readonly {
    readonly id: string;
    readonly name: string;
    readonly hasLevels: boolean;
    readonly levels: readonly string[];
    readonly indicators: readonly { readonly id: string; readonly name: string }[];
  }[];
  readonly evidenceKinds: readonly { readonly id: string; readonly name: string }[];
  readonly descriptors: readonly { readonly id: string; readonly description: string; readonly kind: string }[];
  readonly rules: readonly ReportFileRule[];
  readonly noRating: CtRuleSet["noRating"];
  readonly report: Report;
  readonly profile: readonly ProfileEntry[];
}

// Throws when the report was not rated under the given rule set, or a level
// rating names a rule the set does not hold.
export function reportFile(report: Report, profile: readonly ProfileEntry[], ruleSet: CtRuleSet): ReportFile {
  if (report.ruleSet === null || report.ruleSet.id !== ruleSet.id || report.ruleSet.version !== ruleSet.version) {
    throw new Error(`the report was not rated under ${ruleSet.id}@${ruleSet.version}`);
  }
  const named = new Set<string>();
  for (const l of report.learners) {
    for (const sections of [...l.activities.map((a) => a.indicators), ...l.simulations.map((s) => s.indicators)]) {
      for (const i of sections) if (i.rating !== null && i.rating.state === "level") named.add(i.rating.rule);
    }
  }
  const rules = [...named].sort().map((id): ReportFileRule => {
    const rule = ruleSet.rules.find((r) => r.id === id);
    if (rule === undefined) throw new Error(`a level rating names rule "${id}", which rule set ${ruleSet.id}@${ruleSet.version} does not hold`);
    return {
      id: rule.id,
      indicator: rule.indicator,
      level: rule.level,
      reason: rule.reason,
      cells: rule.cells.map((c) => {
        const cell = CRITICAL_THINKING_RUBRIC.cells.find((x) => x.part === c.part && x.level === c.level);
        if (cell === undefined) throw new Error(`rule "${id}" cites cell ${c.part} ${c.level}, which the contracts table does not hold`);
        return { part: cell.part, level: cell.level, page: cell.page, text: cell.text };
      }),
    };
  });
  return {
    format: REPORT_FILE_FORMAT,
    ruleSet: {
      id: ruleSet.id,
      version: ruleSet.version,
      status: ruleSet.status,
      ...(ruleSet.reviewed !== undefined ? { reviewed: ruleSet.reviewed } : {}),
      ...(ruleSet.approved !== undefined ? { approved: ruleSet.approved } : {}),
    },
    frameworks: FRAMEWORKS.map((f) => ({
      id: f.id,
      name: f.name,
      hasLevels: f.hasLevels,
      levels: [...f.levels],
      indicators: f.indicators.map((i) => ({ id: i.id, name: i.name })),
    })),
    evidenceKinds: EVIDENCE_ITEM_KINDS.map((k) => ({ id: k.id, name: k.name })),
    descriptors: DESCRIPTORS.map((d) => ({ id: d.id, description: d.description, kind: d.kind })),
    rules,
    noRating: ruleSet.noRating,
    report,
    profile,
  };
}

export function reportFileText(file: ReportFile): string {
  return JSON.stringify(file, null, 1) + "\n";
}
