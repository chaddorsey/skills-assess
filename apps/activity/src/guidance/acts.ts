// Plan 033, NTO as measurement (docs/completion/033-NTO.md). The tutoring acts of an opportunity, kept in three
// separate places so that none can be mistaken for another:
//   OFFERED   the intended act of every move on the menu (the decision row's `offeredNto`)
//   CHOSEN    the intended act of the move selected, and who selected it (the decision row's `nto` and `source`)
//   OBSERVED  the acts an independent coder found in what was ACTUALLY said (an `interpretation` row, rubric nto.v1)
// The taxonomy and the crosswalk are the catalog's (docs/pedagogy/guidance/nto.json). A code DESCRIBES an act. Nothing
// in the application chooses, ranks or withholds a move because of a code, and no code is ever sent to a provider as
// an instruction.
//
// This module only reads the catalog and builds the one row a coder's reading becomes. There is no coder here: an
// observation is written by a person or a calibrated model, later, from the words and what came before them.
import { NTO_RUBRIC, type Cutoff, type JournalDraft } from "@hazbot/contracts";
import { GUIDANCE_CATALOG } from "./catalog";

export interface NtoCode {
  readonly id: string;
  readonly meaning: string;
  readonly family: string;
}
export const NTO_CODES: readonly NtoCode[] = GUIDANCE_CATALOG.nto.codes;
export const ntoCode = (id: string): NtoCode | null => NTO_CODES.find((c) => c.id === id) ?? null;
export const isNtoCode = (x: unknown): x is string => typeof x === "string" && ntoCode(x) !== null;

// How well a code fits a Concord heading, as the crosswalk proposes: "Close", "Conditional" (it needs the stated
// condition), "Proposed" (a new instructional act), or null when the crosswalk does not link them.
export function fitOf(heading: string, code: string): { readonly fit: string; readonly when: string } | null {
  const h = GUIDANCE_CATALOG.nto.headings.find((x) => x.id === heading);
  const l = (h?.links as readonly { code: string; fit: string; when: string }[] | undefined)?.find((x) => x.code === code);
  return l ? { fit: l.fit, when: l.when } : null;
}

/**
 * The journal row for one coder's reading of one delivered episode. `source` says who read it (`human-<alias>`,
 * `model-<alias>`), `codes` what they found, one per clause in order. `status`: `supported` when independent readers
 * agree, `provisional` for a single reader, `unresolved` when they disagree. Throws on an unknown code or an empty
 * reading, so a typo can never enter the record as an act.
 */
export function observedActsRow(o: { readonly opportunityId: string; readonly episodeId: string; readonly source: string; readonly codes: readonly string[]; readonly status: "supported" | "provisional" | "unresolved"; readonly atSeq: number; readonly elapsedMs: number; readonly cutoff: Cutoff; readonly supersedes?: string | null }): JournalDraft {
  if (o.codes.length === 0) throw new Error("an observed-act reading needs at least one code");
  for (const c of o.codes) if (!isNtoCode(c)) throw new Error(`unknown NTO code ${JSON.stringify(c)}`);
  if (!/^(human|model)-[a-z0-9-]{1,40}$/.test(o.source)) throw new Error("the source of a reading is human-<alias> or model-<alias>");
  return {
    atSeq: o.atSeq,
    elapsedMs: o.elapsedMs,
    opportunityId: o.opportunityId,
    episodeId: o.episodeId,
    eventId: `${o.opportunityId}.i-${o.source}`,
    payload: { type: "interpretation", source: o.source, rubric: NTO_RUBRIC, status: o.status, effectiveCutoff: o.cutoff, supersedes: o.supersedes ?? null, codes: [...o.codes] },
  };
}
