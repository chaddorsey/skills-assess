// The offline replay (plan 010, unit C8). For every record it is given, it runs
// the simulation's extractor, groups the items into packets, applies a rule set
// and assembles a report; and it counts. Reports only: nothing in the page, the
// engine, the record or the learner state imports it (sims/reporting-boundary.test.ts).
//
// It lives here and not in packages/reporting because the extractors live in
// apps/activity and the reporting package may not import from apps/. It reads
// no file itself (fixtures.ts does) and prints no clock time: its output is a
// function of its input and the rule set, byte for byte.
//
// Each rule set makes its own report. Two rule sets are never mixed in one:
// replay() takes one, and assembleReport refuses ratings from two.

import type { EvidenceEntry } from "@hazbot/contracts";
import {
  CRITICAL_THINKING,
  DESCRIPTORS,
  FRAMEWORKS,
  assembleReport,
  groupIntoPackets,
  rate,
  readRecord,
  ruleSetLabel,
  ruleSetRef,
  type ActivityOffer,
  type CtRuleSet,
  type EvidenceItem,
  type Extractor,
  type ProfileEntry,
  type RecordRead,
  type Report,
  type Rating,
} from "@hazbot/reporting";
import { floodOffer } from "../flooding-model/reporting/offers";
import { floodExtractor, FLOOD_SIM } from "../flooding-model/reporting/extractor";
import { floodSwitchesOf, mergeFloodSwitches } from "../../reporting/dashboard/pipeline";
import { wildfireOffer } from "../wildfire-model/reporting/offers";
import { wildfireExtractor, WILDFIRE_SIM } from "../wildfire-model/reporting/extractor";
import { erExtractor, ER_SIM } from "../evolution-readiness/reporting/extractor"; // Plan 023, unit EC10 (no old line)

// One record to replay: where it came from, which simulation and page it is
// on, and the anonymised learner it stands for (a made-up id: the record's own
// session id is never shown as a learner).
export interface ReplayInput {
  // A label for the record's source, shown in the column headed "fixture file".
  readonly source: string;
  readonly sim: string;
  readonly page: string;
  readonly learner: string;
  readonly sessionId: string;
  readonly entries: readonly EvidenceEntry[];
}

// Plan 023, unit EC10 (section 7's named edit): the key `[ER_SIM]: erExtractor` added (was:
// `{ [WILDFIRE_SIM]: wildfireExtractor, [FLOOD_SIM]: floodExtractor }`). `offerOf` below is not given the key (section 7 names
// EXTRACTORS only, and descriptors.ts names no Evolution Readiness descriptor, so the weighing would refuse its items:
// docs/completion/023-EC10.md); the repository's fixture inputs hold no Evolution Readiness record.
const EXTRACTORS: Readonly<Record<string, Extractor>> = { [WILDFIRE_SIM]: wildfireExtractor, [FLOOD_SIM]: floodExtractor, [ER_SIM]: erExtractor };
// Plan 020, unit RS4 (the owner's "RS3-limits: fix both as a small unit", decisions review round 3, 2026-12-09;
// docs/completion/020-RS4.md): flood's offer is the page with the switches its records show, inferred exactly as the
// dashboard does (reporting/dashboard/pipeline.ts `floodSwitchesOf`), merged over every record on the page
// (`mergeFloodSwitches`). Before RS4 the replay passed none, so a record holding plan 020's evidence (a question, the
// notebook, a counterclaim) or a `thinking` entry on a curriculum page was refused: "the activity offer gives no
// opportunity". No repository fixture shows any switch, so their offers, and the replay's output, are unchanged.
// Wildfire's offer is the page as recorded (`engine=causal`), as before.
function offerOf(sim: string, page: string, records: readonly ReplayInput[]): ActivityOffer {
  if (sim === FLOOD_SIM) return floodOffer(page, mergeFloodSwitches(records.map((r) => floodSwitchesOf(page, r.entries))));
  if (sim === WILDFIRE_SIM) return wildfireOffer(page);
  throw new Error(`no activity offer for simulation "${sim}"`);
}

export interface RecordResult {
  readonly input: ReplayInput;
  readonly record: RecordRead;
  readonly items: readonly EvidenceItem[];
  readonly packets: number;
  // This record's ratings for its activity (the simulation-wide ones are the
  // same, there being one record per learner).
  readonly ratings: readonly Rating[];
  readonly profile: readonly ProfileEntry[];
}

export interface ReplayResult {
  readonly ruleSet: CtRuleSet;
  readonly records: readonly RecordResult[];
  readonly report: Report;
  // The systems-reasoning profile for every learner, activity and simulation (rate()'s second output).
  readonly profile: readonly ProfileEntry[];
}

export function replay(inputs: readonly ReplayInput[], ruleSet: CtRuleSet): ReplayResult {
  const reads: RecordRead[] = [];
  const itemsOf = new Map<string, readonly EvidenceItem[]>();
  for (const input of inputs) {
    const extractor = EXTRACTORS[input.sim];
    if (extractor === undefined) throw new Error(`no extractor for simulation "${input.sim}"`);
    const record = readRecord(input.entries, input.sessionId, { sim: input.sim, page: input.page }, { [input.sessionId]: input.learner });
    reads.push(record);
    itemsOf.set(input.sessionId, extractor.extract(record));
  }
  const items = reads.flatMap((r) => itemsOf.get(r.sessionId)!);
  const onActivity = new Map<string, { sim: string; page: string; records: ReplayInput[] }>();
  reads.forEach((r, i) => {
    const key = `${r.activity.sim}/${r.activity.page}`;
    const a = onActivity.get(key) ?? { sim: r.activity.sim, page: r.activity.page, records: [] };
    a.records.push(inputs[i]!);
    onActivity.set(key, a);
  });
  const offers = new Map<string, ActivityOffer>();
  for (const [key, a] of onActivity) offers.set(key, offerOf(a.sim, a.page, a.records));
  const { ratings, profile } = rate(ruleSet, { offers: [...offers.values()], records: reads, items });
  const report = assembleReport({ records: reads, items, ratings });
  const results = reads.map((record, i): RecordResult => {
    const own = itemsOf.get(record.sessionId)!;
    const mine = <T extends { learner: { id: string }; scope: { kind: string } }>(xs: readonly T[]): T[] =>
      xs.filter((x) => x.learner.id === record.learner.id && x.scope.kind === "activity");
    return {
      input: inputs[i]!,
      record,
      items: own,
      packets: groupIntoPackets(own, "activity").length,
      ratings: mine(ratings),
      profile: mine(profile),
    };
  });
  return { ruleSet, records: results, report, profile };
}

// ---- Printing -------------------------------------------------------------------

// An item id without its session id (which names a fixture): descriptor, entry
// sequence numbers and key.
export const shortItemId = (id: string): string => id.slice(id.indexOf("#") + 1);

const table = (head: readonly string[], rows: readonly (readonly (string | number)[])[]): string[] => {
  const all = [head, ...rows.map((r) => r.map(String))];
  const w = head.map((_, c) => Math.max(...all.map((r) => r[c]!.length)));
  const line = (r: readonly string[]): string => "| " + r.map((x, c) => x.padEnd(w[c]!)).join(" | ") + " |";
  return [line(head), "|" + w.map((n) => "-".repeat(n + 2)).join("|") + "|", ...all.slice(1).map(line)];
};

const STATES = ["no-opportunity", "not-enough-evidence"] as const;

export function formatReplay(result: ReplayResult): string {
  const rs = result.ruleSet;
  const out: string[] = [];
  out.push(`replay of ${result.records.length} records under rule set ${ruleSetLabel(ruleSetRef(rs))} (status ${rs.status})`);
  out.push("These are synthetic fixtures, not student sessions: no count here says anything about real learners.");
  out.push("");

  out.push("## records");
  out.push(
    ...table(
      ["learner", "fixture file", "activity", "items", "packets"],
      result.records.map((r) => [r.record.learner.id, r.input.source, `${r.record.activity.sim}/${r.record.activity.page}`, r.items.length, r.packets]),
    ),
  );
  out.push("");

  out.push("## descriptors (records fired on, items)");
  out.push(
    ...table(
      ["descriptor", "records", "items"],
      DESCRIPTORS.map((d) => {
        const per = result.records.map((r) => r.items.filter((i) => i.descriptor === d.id).length);
        return [d.id, per.filter((n) => n > 0).length, per.reduce((a, b) => a + b, 0)];
      }),
    ),
  );
  out.push("");

  out.push("## critical-thinking indicators (records per level or state)");
  const levels = CRITICAL_THINKING.levels as readonly string[];
  out.push(
    ...table(
      ["indicator", ...levels, ...STATES],
      CRITICAL_THINKING.indicators.map((ind) => {
        const mine = result.records.map((r) => r.ratings.find((x) => x.indicator === ind.id)!);
        return [
          ind.id,
          ...levels.map((l) => mine.filter((x) => x.state === "level" && x.level === l).length),
          ...STATES.map((s) => mine.filter((x) => x.state === s).length),
        ];
      }),
    ),
  );
  out.push("");

  out.push("## systems-reasoning profile (records with evidence, distinct pieces summed over records)");
  const profileRows = FRAMEWORKS.filter((f) => !f.hasLevels).flatMap((f) =>
    f.indicators.map((ind) => {
      const mine = result.records.map((r) => r.profile.find((x) => x.indicator === ind.id)!);
      return [ind.id, mine.filter((x) => x.itemIds.length > 0).length, mine.reduce((a, x) => a + x.distinctPieces, 0), mine.filter((x) => x.opportunity).length];
    }),
  );
  out.push(...table(["entry", "records with evidence", "distinct pieces", "records with opportunity"], profileRows));
  out.push("");

  out.push("## level ratings, per record (rule, rule set, items weighed)");
  for (const r of result.records) {
    const levelled = r.ratings.filter((x) => x.state === "level");
    out.push(`${r.record.learner.id}: ${levelled.length} level ratings`);
    for (const x of levelled) {
      out.push(`  ${x.indicator} ${(x as { level: string }).level} | rule ${x.rule} | rule set ${ruleSetLabel(x.ruleSet)} | items ${x.basis.map(shortItemId).join(", ")}`);
    }
  }
  return out.join("\n") + "\n";
}
