// Plan 016, unit L4 (section 6b.3; decision OL6, best guess, proceeding): the Lab's seen-enough conditions, each judged
// on ONE read of the model's state (contracts sims/lab-facts.ts, LAB_SEEN_ENOUGH_RULES, which states them and their L0
// measurements). Pure: no page global, no clock.
import { LAB_SEEN_ENOUGH_RULES, LAB_TEMPLATE_HIGH, type LabSeenEnoughCondition, type LabSeenEnoughRule, type LabStateRead } from "@hazbot/contracts";

// Whether one condition holds at a read.
export function labConditionHolds(condition: LabSeenEnoughCondition, read: LabStateRead): boolean {
  switch (condition) {
    case "water-table-at-surface":
      return read.template === LAB_TEMPLATE_HIGH && (read.standingBankColumns ?? 0) > 0;
    case "pavement-standing-over-farm":
      return read.pavementStanding !== null && read.farmStanding !== null && read.pavementStanding > read.farmStanding;
    // Plan 019 unit G4 (ST-F-043): rain that landed on the banks is in the river, at any starting level.
    case "bank-rain-in-river":
      return read.bankRainInRiver !== null && read.bankRainInRiver > 0;
  }
}

// The rules of the page whose condition holds at the read, in LAB_SEEN_ENOUGH_RULES order.
export function labRulesHolding(read: LabStateRead, page: string): LabSeenEnoughRule[] {
  return LAB_SEEN_ENOUGH_RULES.filter((r) => r.page === page && labConditionHolds(r.condition, read));
}
