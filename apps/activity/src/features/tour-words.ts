// Plan 031, unit Q (Q1-Q3; docs/plans/2026-12-14-031-feat-pinned-claims-and-tour-refinement-plan.md, "Iteration 6" /
// "Unit Q"; docs/completion/031-Q.md): words at a control's FIRST tour encounter.
//
// The owner (2026-12-15, verbatim in the plan): "Can we move the control captions to the user's first encounter so they
// get captions for each control on a tour the first time they encounter the control (or a new caption and revisit if
// there is any new tool functionality that's notable for a given page?)".
//
// Q1. Every control a page tour rings has words the first time this record's tour rings it. "First" is per record (the
//     user's record with users on, the session's otherwise; evidence/tour-words.ts reads it), across pages: a control
//     whose words a tour has already shown is rung WITHOUT words on a later page, unless that page has its own caption
//     row for it (the `tourCaptions` rows, features/tour-captions.ts: "a new caption for notable new functionality on
//     this page"), which always shows. All families, one mechanism: this file and features/tour-mount.ts.
// Q2. Where the words come from, in order (never written or approved by a build):
//     (a) the page's own APPROVED caption row for the control (features/tour-captions.ts, unchanged; every visit);
//     (b) else the control's APPROVED first-use gloss wording (`firstUseGlosses` below; first encounter only);
//     (c) else a PROPOSED draft (features/tour-words-drafts.ts), shown only with drafts=1, marked "[draft]" as a draft
//         gloss is; listed for the owner in docs/completion/031-Q-rows.json. Without drafts=1 the stop rings with no
//         words, as before.
// Q3. No doubling. A control whose words a tour showed (any of a, b, c) counts as encountered: its first-use gloss
//     (features/glosses.ts, glosses=1) does not show when the student first uses it (`suppressedGlosses`). A control no
//     tour has given words keeps its first-use gloss (unit K). Tours still never show a gloss BESIDE a caption (unit
//     K's NO_TOUR_GLOSSES); under (b) the gloss's wording IS the caption.
//
// Which first-use gloss (b) is a control's. Unit K made the round-12 tour-stop glosses (ids `tour-…`, the owner's words
// written for these very stops) the controls' first-use glosses; so:
//   1. the first gloss of the table whose id starts with `tour-` and whose anchor is the control (or names it in `orAt`,
//      or in a per-value anchor table);
//   2. else unit T's control glosses (features/tour-glosses.ts `controlGlossLines`: an event gloss with no `reason`, on
//      the control with no `values` restriction, or a per-value anchor table naming it): every such gloss;
//   3. else the table's approved tour-only rows: flood's round-12 rows for page anchors unit K could not make first-use
//      glosses (curricula/geo-flood-678/glosses.ts FLOOD_TOUR_ONLY_WORDS, rows of FLOOD_TOUR_GLOSS_WORDS); Evolution
//      Readiness's owner-approved first-encounter rows (plan 031 unit R, docs/completion/031-R.md:
//      curricula/evolution-readiness/tour-words.ts ER_TOUR_ONLY_WORDS, rows of EVO_TOUR_WORDS; was a draft of (c)); wildfire's
//      (plan 031 unit V, docs/completion/031-V.md: curricula/wildfire-830/tour-words.ts WILDFIRE_TOUR_ONLY_WORDS, rows of
//      WILDFIRE_TOUR_WORDS: Start, was unit S's draft; Setup, the owner's own sentence).
// Only approved lines (features/glosses.ts `glossLines` with no drafts=1): a draft gloss line is never used for (b).
//
// One control, several anchors: Evolution Readiness's seed and grass packets (add-seeds / add-seeds-1 / add-seeds-x;
// add-grass / add-grass-a) are one control, named by a gloss's `orAt`. `controlOf` maps each to the gloss's anchor, so
// words shown at one count for all. One gloss, several controls: flood's gauge gloss is anchored per value on the three
// gauge tabs ("once for all three gauges"); once its words are given up (a tour showed words for any of the three, a2p6's
// caption at Gauge 1 among them, "To see how high the river got, open Gauge 1, 2 or 3."), the other tabs ring without
// words instead of repeating the same four lines (`firstWordsCaptions`).
import { EVO_TOUR_WORDS, FLOOD_TOUR_GLOSS_WORDS, WILDFIRE_TOUR_WORDS, type CurriculumContext, type EvidenceDraft, type EvidenceEntry, type ScaffoldWordRow } from "@hazbot/contracts";
import { FLOOD_GLOSSES, FLOOD_TOUR_ONLY_WORDS } from "../curricula/geo-flood-678/glosses";
import { ER_GLOSSES } from "../curricula/evolution-readiness/glosses";
import { ER_TOUR_ONLY_WORDS } from "../curricula/evolution-readiness/tour-words";
import { WILDFIRE_GLOSSES } from "../curricula/wildfire-830/glosses";
import { WILDFIRE_TOUR_ONLY_WORDS } from "../curricula/wildfire-830/tour-words";
import { tourWordsShown } from "../evidence/tour-words";
import { glossLines, type GlossSpec } from "./glosses";
import { approvedCaptions } from "./tour-captions";
import { controlGlossLines } from "./tour-glosses";
import { draftsOn, shownAs } from "./scaffold-words";
import { TOUR_WORD_DRAFTS } from "./tour-words-drafts";

export interface TourWordLine {
  readonly row: string;
  readonly text: string;
  readonly draft: boolean;
}

// The words a page tour may show at one ringed control that has no caption row on its page: from (b) or (c).
export interface FirstWords {
  readonly anchor: string;
  // The control (see controlOf).
  readonly control: string;
  readonly from: "gloss" | "draft";
  // The row named in the tour's `caption activity <anchor> <row>` line: the first line's row.
  readonly key: string;
  readonly lines: readonly TourWordLine[];
  // (b) only: the glosses whose wording this is.
  readonly glosses: readonly string[];
}

// What a page tour does at each control it rings, for the report (docs/completion/031-Q.md) and its tests.
export type StopWords =
  | { readonly anchor: string; readonly from: "caption"; readonly rows: readonly string[] }
  | { readonly anchor: string; readonly from: "gloss" | "draft"; readonly rows: readonly string[] }
  | { readonly anchor: string; readonly from: "none"; readonly rows: readonly [] };

const anchorNames = (g: GlossSpec, anchor: string): { readonly hit: boolean; readonly value: string | null } => {
  if (typeof g.anchor === "string") return { hit: g.anchor === anchor || (g.orAt ?? []).includes(anchor), value: null };
  const v = Object.keys(g.anchor).find((k) => (g.anchor as Record<string, string>)[k] === anchor);
  return { hit: v !== undefined, value: v ?? null };
};

// The control an anchor belongs to: the anchor of a gloss naming it in `orAt`, else the anchor itself.
export function controlOf(anchor: string, table: readonly GlossSpec[] | undefined): string {
  for (const g of table ?? []) if (typeof g.anchor === "string" && (g.orAt ?? []).includes(anchor)) return g.anchor;
  return anchor;
}

// The approved tour-only rows (step 3 above), by table: which anchor shows which row, and the wording table they are in.
// Plan 031, unit R (was: flood's only, `table === FLOOD_GLOSSES ? FLOOD_TOUR_ONLY_WORDS : []`, always read from
// FLOOD_TOUR_GLOSS_WORDS): + Evolution Readiness's.
type TourOnly = { readonly list: readonly { readonly anchor: string; readonly row: string }[]; readonly rows: readonly ScaffoldWordRow[] };
const tourOnlyRows = (table: readonly GlossSpec[] | undefined): TourOnly | null =>
  table === FLOOD_GLOSSES
    ? { list: FLOOD_TOUR_ONLY_WORDS, rows: FLOOD_TOUR_GLOSS_WORDS }
    : table === ER_GLOSSES
      ? { list: ER_TOUR_ONLY_WORDS, rows: EVO_TOUR_WORDS }
      : // Plan 031, unit V (V1, V4): + wildfire's (the Start cue's and the Setup cue's words).
        table === WILDFIRE_GLOSSES
        ? { list: WILDFIRE_TOUR_ONLY_WORDS, rows: WILDFIRE_TOUR_WORDS }
        : null;

// The control's first-use glosses (steps 1 and 2 above), with the approved lines each gives at this control.
export function firstUseGlosses(table: readonly GlossSpec[] | undefined, anchor: string): readonly { readonly gloss: string; readonly lines: readonly TourWordLine[] }[] {
  for (const g of table ?? []) {
    if (!g.id.startsWith("tour-") || !("event" in g.when)) continue;
    const { hit, value } = anchorNames(g, anchor);
    if (!hit) continue;
    const lines = glossLines(g, value, "").filter((l) => !l.draft);
    if (lines.length > 0) return [{ gloss: g.id, lines }];
  }
  const out: { gloss: string; lines: TourWordLine[] }[] = [];
  for (const l of controlGlossLines(table, anchor, "")) {
    const at = out.find((o) => o.gloss === l.gloss);
    if (at) at.lines.push({ row: l.row, text: l.text, draft: false });
    else out.push({ gloss: l.gloss, lines: [{ row: l.row, text: l.text, draft: false }] });
  }
  return out;
}

const approvedRow = (rows: readonly ScaffoldWordRow[], id: string): ScaffoldWordRow | null => {
  const r = rows.find((x) => x.id === id);
  return r !== undefined && shownAs(r, "") === "approved" && typeof r.text === "string" ? r : null;
};

// The words for a ringed control with no caption row on its page: (b), else (c) under drafts=1, else null.
export function firstWordsFor(simKey: string, table: readonly GlossSpec[] | undefined, anchor: string, search: string): FirstWords | null {
  const control = controlOf(anchor, table);
  const gl = firstUseGlosses(table, anchor);
  const lines = gl.flatMap((g) => g.lines);
  if (lines.length > 0) return { anchor, control, from: "gloss", key: lines[0]!.row, lines, glosses: gl.map((g) => g.gloss) };
  const t = tourOnlyRows(table);
  const only = t?.list.find((x) => x.anchor === anchor);
  const r = t && only ? approvedRow(t.rows, only.row) : null;
  if (r !== null) return { anchor, control, from: "gloss", key: r.id, lines: [{ row: r.id, text: r.text!, draft: false }], glosses: [] };
  if (!draftsOn(search)) return null;
  const d = TOUR_WORD_DRAFTS.find((x) => x.sim === simKey && x.anchor === anchor);
  if (d === undefined || d.status !== "draft") return null;
  return { anchor, control, from: "draft", key: d.id, lines: [{ row: d.id, text: d.text, draft: true }], glosses: [] };
}

// The anchors a tour text rings (`pulse <anchor>`), each once, in order.
export function rungAnchors(text: string): readonly string[] {
  const out: string[] = [];
  for (const l of text.split("\n")) {
    const m = /^pulse\s+(\S+)$/.exec(l.trim());
    if (m !== null && !out.includes(m[1]!)) out.push(m[1]!);
  }
  return out;
}

// The tour text with one `caption activity <anchor> <key>` line after the first `pulse <anchor>` of each control in
// `words` (whose anchors have no caption row on the page: features/tour-captions.ts `withCaptions` puts those).
export function withFirstWords(text: string, words: readonly FirstWords[]): string {
  const placed = new Set<string>();
  const out: string[] = [];
  for (const l of text.split("\n")) {
    out.push(l);
    const m = /^pulse\s+(\S+)$/.exec(l.trim());
    if (m === null || placed.has(m[1]!)) continue;
    placed.add(m[1]!);
    const w = words.find((x) => x.anchor === m[1]);
    if (w !== undefined) out.push(`caption activity ${w.anchor} ${w.key}`);
  }
  return out.join("\n");
}

export interface PageTourWords {
  // The tour scripts with the first-encounter lines added (only `tour-<page>` scripts change).
  readonly scripts: { readonly [name: string]: string };
  // The first-encounter words a `caption activity <anchor> <row>` line names (the same on every page), or null.
  at(anchor: string, row: string): FirstWords | null;
  // Per page, the first-encounter words of its tour, by `${anchor} ${key}`.
  readonly byPage: ReadonlyMap<string, ReadonlyMap<string, FirstWords>>;
  // Per page, every rung control and where its words come from (none: no words on any visit).
  readonly stops: ReadonlyMap<string, readonly StopWords[]>;
}

// The page tours with their first-encounter words. `scripts` are the tours as features/tour-mount.ts shaped them, with
// the page captions already in (`captionedTours`); `member` the curriculum's context member (its caption table), or null.
export function firstWordsTours(
  scripts: { readonly [name: string]: string },
  simKey: string,
  member: Pick<CurriculumContext, "framing" | "wording"> | null,
  table: readonly GlossSpec[] | undefined,
  search: string,
  // Plan 031, unit S (S4; contracts SimTourCue): the simulation's tour cues. A cue's script gets its words as a page
  // tour does, from its page's caption rows and first-encounter words, kept under the cue's SCRIPT NAME (in `byPage` and
  // `stops`), which is what features/tour.ts asks the rows by. Absent: none (was: `tour-<page>` scripts only).
  cues: readonly { readonly script: string; readonly page: string }[] = [],
): PageTourWords {
  const out: Record<string, string> = { ...scripts };
  const byPage = new Map<string, Map<string, FirstWords>>();
  const stops = new Map<string, StopWords[]>();
  for (const [name, text] of Object.entries(scripts)) {
    const cue = cues.find((c) => c.script === name);
    if (!name.startsWith("tour-") && cue === undefined) continue;
    // `page` is the key the words are kept under; `captionPage` the page whose caption rows apply.
    const page = cue !== undefined ? cue.script : name.slice("tour-".length);
    const captionPage = cue !== undefined ? cue.page : page;
    const caps = member?.framing !== undefined ? approvedCaptions(member, captionPage) : [];
    const words: FirstWords[] = [];
    const list: StopWords[] = [];
    for (const anchor of rungAnchors(text)) {
      const cap = caps.filter((c) => c.anchor === anchor).map((c) => c.row);
      if (cap.length > 0) {
        list.push({ anchor, from: "caption", rows: cap });
        continue;
      }
      const w = firstWordsFor(simKey, table, anchor, search);
      if (w === null) list.push({ anchor, from: "none", rows: [] });
      else {
        words.push(w);
        list.push({ anchor, from: w.from, rows: [...new Set(w.lines.map((l) => l.row))] });
      }
    }
    stops.set(page, list);
    if (words.length === 0) continue;
    out[name] = withFirstWords(text, words);
    byPage.set(page, new Map(words.map((w) => [`${w.anchor} ${w.key}`, w])));
  }
  const at = (anchor: string, row: string): FirstWords | null => {
    for (const m of byPage.values()) {
      const w = m.get(`${anchor} ${row}`);
      if (w !== undefined) return w;
    }
    return null;
  };
  return { scripts: out, at, byPage, stops };
}

// Whether the record already holds words a tour showed for this anchor's control (Q1: then a first-encounter stop
// rings without words).
export function encountered(entries: readonly EvidenceEntry[], anchor: string, table: readonly GlossSpec[] | undefined): boolean {
  const control = controlOf(anchor, table);
  return tourWordsShown(entries).some((a) => controlOf(a, table) === control);
}

// Q3: the first-use glosses (ids) that must not show, given the record so far: every control whose words a tour showed
// gives up its first-use glosses (firstUseGlosses at each of the control's anchors seen in the record).
export function suppressedGlosses(entries: readonly EvidenceEntry[], table: readonly GlossSpec[] | undefined): ReadonlySet<string> {
  const out = new Set<string>();
  for (const a of tourWordsShown(entries)) for (const g of firstUseGlosses(table, a)) out.add(g.gloss);
  return out;
}

// The tour's captions (features/tour.ts TourCaptions) with first-encounter words: `rows(page)` admits the page's
// caption rows and its first-encounter keys; `show` shows a caption row always, and first-encounter words only when
// `record` holds no words a tour showed for the control (Q1; else the stop rings without words, as a wordless stop does,
// and the skip is kept for the debug handle); whatever the box placed on screen is appended to the record as one
// `tour-words` entry. A record without `append` (tests' fakes) writes nothing.
export interface FirstWordsCaptions {
  rows(page: string): ReadonlySet<string>;
  show(anchor: string, row: string): void;
  clear(why: string): void;
  skipped(): readonly { readonly anchor: string; readonly row: string; readonly why: string }[];
}
export function firstWordsCaptions(
  record: { entries(): readonly EvidenceEntry[]; append?: (draft: Extract<EvidenceDraft, { kind: "tour-words" }>) => unknown },
  box: { show(anchor: string, row: string): boolean; clear(why: string): void },
  firsts: Pick<PageTourWords, "at" | "byPage">,
  captionRows: (page: string) => ReadonlySet<string>,
  table: readonly GlossSpec[] | undefined,
): FirstWordsCaptions {
  const skipped: { anchor: string; row: string; why: string }[] = [];
  return {
    rows: (page) => new Set([...captionRows(page), ...[...(firsts.byPage.get(page)?.values() ?? [])].map((w) => w.key)]),
    show(anchor, row) {
      const first = firsts.at(anchor, row);
      if (first !== null) {
        const entries = record.entries();
        if (encountered(entries, anchor, table)) {
          skipped.push({ anchor, row, why: "already encountered: a tour showed words for this control before" });
          return;
        }
        // One gloss for several controls (flood's gauge gloss, "once for all three gauges"): once its words are given up
        // (a tour showed words for any control it is the first-use gloss of), it is not shown again at another.
        const given = suppressedGlosses(entries, table);
        if (first.glosses.length > 0 && first.glosses.every((g) => given.has(g))) {
          skipped.push({ anchor, row, why: `already encountered: the words of ${first.glosses.join(", ")} were shown at another control` });
          return;
        }
      }
      if (!box.show(anchor, row) || record.append === undefined) return;
      // AP4: a second caption row of one anchor (a4p5's Levees) is its own entry; "first" reads the anchor.
      const rows = first !== null ? [...new Set(first.lines.map((l) => l.row))] : [row];
      try {
        record.append({ kind: "tour-words", anchor, from: first !== null ? first.from : "caption", rows });
      } catch (e) {
        console.warn("the tour could not record its words:", e);
      }
    },
    clear: (why) => box.clear(why),
    skipped: () => skipped.map((x) => ({ ...x })),
  };
}
