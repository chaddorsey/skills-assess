// The summary view's pure part (the owner's request of 2026-12-10): one simulation's live record in, a narrative,
// interpreted view out, for teachers and families. No DOM, no storage, no clock (`now` is passed in).
//
// Reports only (a `reporting/` folder; sims/reporting-boundary.test.ts keeps every page module from importing it).
//
// It computes NO level of its own. Everything it says about a level is read from the researcher dashboard's model
// (../dashboard/model.ts `buildDashboard`, which runs the reporting pipeline under the rule set passed in):
//  - a skill's level is the simulation-wide rating's (`IndicatorView.level`);
//  - a skill's point on the timeline is that page's own rating (`IndicatorView.pages`: `rate` rates every activity
//    page by itself, so a later page's level never contains an earlier page's evidence);
//  - a component's level is the highest of its skills' (the dashboard's glance does the same and says "highest").
// What it adds is arrangement and narration: counts, a trend word decided by one fixed rule (`trendOf`), and, for
// every piece of evidence, an "example" with the things it points at in the record (the student's claim, the
// statement they answered, the runs involved with their set-ups, outcomes and graphs).
import { CRITICAL_THINKING_RUBRIC, NOTEBOOK_WORDS, type EvidenceEntry, type SavedEntry } from "@hazbot/contracts";
import { descriptorById, type CtRuleSet } from "@hazbot/reporting";
import { upgradeEntry } from "../../evidence/upgrade";
import { deriveRunCores, startedRunNumbers } from "../../evidence/runs";
import type { RunCardGraph } from "../../evidence/run-card-face";
import { cardModel, runEndOf, type CardModel } from "../../features/saved-runs";
import { runLifecycleOf, runRecordOf, type Graph } from "../../features/run-record";
import { simByKey } from "../../sims/index";
import { buildDashboard, redacted, type DashboardView, type IndicatorView, type ItemView, type PageState } from "../dashboard/model";
import { LEVELS, levelIndex } from "../dashboard/glance";
import type { DashboardSim } from "../dashboard/pipeline";
import { curriculumOf } from "../../curricula/index";
import { COMPONENT_PLAIN, EXAMPLE_TITLE, LEVEL_PLAIN, SKILL_PLAIN, STATE_PLAIN, TREND_WORDS, WORDS, pageLabel, pageShort, type Trend } from "./words";

// ---- The view model -------------------------------------------------------------------------------------------

export type PointState = "level" | "not-seen" | "no-chance" | "not-rated";
export interface TimelinePoint {
  // The ACTIVITY's id (the timeline's unit: the owner's "Activities is fine", 2026-12-10). An activity is the
  // curriculum's group of pages (its page -> activity map when it has one, else the page id's own "a<N>"; a page
  // that is in neither is its own activity). Its state is the best of its pages' own ratings: a level when any page
  // reached one (the highest), else "not-seen" when any page gave a chance, else "no-chance", else "not-rated".
  readonly page: string;
  // The activity's pages the record has entries on, in order.
  readonly pages: readonly string[];
  readonly label: string;
  readonly short: string;
  // When the student first worked on the page (ms), null when unknown.
  readonly at: number | null;
  readonly state: PointState;
  // 0..3 for a level, -1 otherwise.
  readonly levelIndex: number;
  readonly level: string | null;
  // Pieces of evidence for this skill on this page.
  readonly count: number;
}

export interface RunCard {
  readonly startedSeq: number;
  // The saved item's id when the student saved this run (its picture, if any, is keyed by it); null otherwise.
  readonly item: string | null;
  readonly title: string;
  readonly kindLabel: string;
  readonly page: string | null;
  readonly setup: readonly string[];
  readonly outcome: string;
  readonly graph: Graph | null;
  // The simulation's own card graph on its FIXED axes (evidence/run-card-face.ts: every card of a simulation draws
  // the same axes, so two runs compare at a glance), when the simulation has one and the record holds the run's
  // series; null otherwise (`graph` is then the plain card's, if any).
  readonly fixedGraph: RunCardGraph | null;
  // How the student attached it to the claim on the card: "supports", "against", or null when it is not attached.
  readonly stance: string | null;
}

export interface EvidenceCard {
  readonly claim: { readonly text: string; readonly because: string; readonly form: "claim" | "idea" } | null;
  readonly statement: { readonly words: string; readonly response: string | null } | null;
  // The student's own words on the item (an opening answer), already redacted and clipped by the dashboard.
  readonly quote: string | null;
  // A question the student wrote (their own question, or a sub-question), redacted and clipped.
  readonly question: string | null;
  readonly runs: readonly RunCard[];
  // The set-up lines on which the card's runs differ (two or more runs), each "label: a / b"; empty when they do
  // not differ or there are fewer than two.
  readonly differ: readonly string[];
  readonly facets: readonly string[];
}

export interface Example {
  readonly id: string;
  readonly descriptor: string;
  readonly title: string;
  // What was seen, in the descriptor's own (approved, teacher-facing) words.
  readonly what: string;
  // "Seen 6 times across 3 of 4 activities, 4 of them without help."
  readonly countLine: string;
  // The narrated sentence for THIS example.
  readonly narration: string;
  readonly page: string;
  readonly pageLabel: string;
  readonly at: number;
  readonly unaided: boolean;
  readonly inBasis: boolean;
  readonly card: EvidenceCard;
  // Record entry numbers, for the link to the researcher dashboard's evidence.
  readonly seqs: readonly number[];
  // How many pieces of evidence of this kind there are for the skill (this one included).
  readonly ofKind: number;
}

export interface SkillSummary {
  readonly id: string;
  readonly key: string;
  readonly rubricName: string;
  readonly title: string;
  readonly state: "level" | "seen" | "not-yet-seen" | "no-opportunity" | "opportunity-unknown";
  readonly level: string | null;
  readonly levelIndex: number;
  // "Doing it independently" / "Not seen yet".
  readonly levelPlain: string;
  // One sentence: what the level means for this student.
  readonly meaning: string;
  // What a student at this level does in these activities (our level cue); null when there is none.
  readonly cue: string | null;
  // The next level's cue, when the rules can give that level; null otherwise.
  readonly next: { readonly level: string; readonly cue: string } | null;
  readonly highlights: readonly string[];
  readonly points: readonly TimelinePoint[];
  readonly trend: Trend;
  readonly trendWords: string;
  readonly trendLine: string;
  readonly lead: Example | null;
  readonly others: readonly Example[];
  readonly then: Example | null;
  readonly now: Example | null;
  readonly wordsNeeded: boolean;
}

export interface ComponentSummary {
  readonly id: number;
  readonly rubricName: string;
  readonly title: string;
  readonly gist: string;
  readonly level: string | null;
  readonly levelIndex: number;
  readonly levelPlain: string;
  readonly sentence: string;
  readonly points: readonly TimelinePoint[];
  readonly trend: Trend;
  readonly trendWords: string;
  readonly skills: readonly SkillSummary[];
}

// The page's opening, as its parts (the view sets the numbers large): "Across 3 activities, 8 of 9 skills have been
// seen clearly enough to place on a level", the strongest skill(s), and the skills growing over time.
export interface Headline {
  readonly activities: number;
  readonly placed: number;
  readonly total: number;
  readonly strongest: { readonly titles: readonly string[]; readonly level: string; readonly plain: string } | null;
  readonly growing: readonly string[];
  // Said instead of the parts when there is nothing to place yet; null otherwise.
  readonly note: string | null;
}
export type FigureIcon = "activities" | "runs" | "evidence" | "claims" | "attached" | "storyboard";
export interface Figure {
  readonly icon: FigureIcon;
  readonly figure: string;
  readonly label: string;
}

export interface SummaryView {
  readonly sim: DashboardSim;
  readonly empty: boolean;
  readonly header: {
    readonly pages: readonly { readonly page: string; readonly label: string; readonly at: number | null }[];
    readonly firstAt: number | null;
    readonly lastAt: number | null;
    readonly runs: number;
    readonly evidence: number;
    readonly rules: string;
  };
  readonly headline: Headline;
  readonly highlights: readonly Figure[];
  readonly components: readonly ComponentSummary[];
  readonly problems: readonly string[];
}

// ---- Small helpers --------------------------------------------------------------------------------------------

const plural = (n: number, one: string, many = `${one}s`): string => `${n} ${n === 1 ? one : many}`;
const lowerFirst = (s: string): string => (s.length === 0 ? s : s[0]!.toLowerCase() + s.slice(1));
const noStop = (s: string): string => s.replace(/[.\s]+$/, "");
// A descriptor's description, without its notes to the researcher in brackets.
const plainDescription = (s: string): string => noStop(s.replace(/\s*\([^)]*\)/g, "").trim());
const listOf = (xs: readonly string[]): string => (xs.length <= 1 ? (xs[0] ?? "") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`);
const clip = (s: string, n: number): string => (s.length <= n ? s : `${s.slice(0, n - 1)}…`);
export const dayOf = (at: number): string => new Date(at).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

// The one rule for a trend word. Only pages that gave a chance count (a level, or the chance with nothing seen,
// which counts as below every level). Fewer than three such pages: too early to say. Then: all the same: steady;
// the latest is higher than the first and at least as high as every page before it: growing; anything else: uneven
// (pages ask for different things, so a lower later page is never called a decline).
export function trendOf(points: readonly Pick<TimelinePoint, "state" | "levelIndex">[]): Trend {
  const vs = points.filter((p) => p.state === "level" || p.state === "not-seen").map((p) => (p.state === "level" ? p.levelIndex + 1 : 0));
  if (vs.length < 3) return "too-early";
  const first = vs[0]!;
  const last = vs.at(-1)!;
  if (vs.every((v) => v === first)) return "steady";
  if (last > first && vs.slice(0, -1).every((v) => v <= last)) return "growing";
  return "uneven";
}

function trendLine(trend: Trend, points: readonly TimelinePoint[]): string {
  const chances = points.filter((p) => p.state === "level" || p.state === "not-seen");
  const word = (p: TimelinePoint): string => (p.state === "level" ? p.level! : "not seen yet");
  if (trend === "too-early") {
    return chances.length === 0
      ? "No activity has asked for this yet."
      : `Only ${plural(chances.length, "activity", "activities")} so far gave a chance to show this, so it is too early to describe a direction.`;
  }
  const first = chances[0]!;
  const last = chances.at(-1)!;
  if (trend === "steady") return `${word(last)[0]!.toUpperCase()}${word(last).slice(1)} on each of the ${chances.length} activities that gave a chance to show it.`;
  if (trend === "growing") return `From ${word(first)} on ${first.label} to ${word(last)} on ${last.label}.`;
  return `It varied from activity to activity (${chances.map((p) => `${p.short}: ${word(p)}`).join("; ")}). Activities ask for different things, so a lower level on a later activity does not mean the student lost ground.`;
}

const pointState = (s: PageState["state"]): PointState => (s === "level" ? "level" : s === "not-enough-evidence" ? "not-seen" : s === "no-opportunity" ? "no-chance" : "not-rated");

// ---- Evidence cards -------------------------------------------------------------------------------------------

interface Ctx {
  readonly sim: DashboardSim;
  readonly entries: readonly EvidenceEntry[];
  readonly bySeq: ReadonlyMap<number, EvidenceEntry>;
  readonly runs: readonly { readonly run: number; readonly startedSeq: number; readonly endedSeq: number }[];
  readonly started: ReadonlyMap<number, number>;
  readonly savedByItem: ReadonlyMap<string, SavedEntry>;
  readonly savedByStart: ReadonlyMap<number, SavedEntry>;
  readonly runCard: (startedSeq: number, stance: string | null) => RunCard | null;
}

function makeCtx(sim: DashboardSim, entries: readonly EvidenceEntry[]): Ctx {
  const lifecycle = runLifecycleOf({ key: sim });
  const cores = deriveRunCores(entries, lifecycle).map((r) => r.core);
  const started = startedRunNumbers(entries, lifecycle);
  const bySeq = new Map(entries.map((e) => [e.seq, e]));
  const savedByItem = new Map<string, SavedEntry>();
  const savedByStart = new Map<number, SavedEntry>();
  let sessionId = "";
  const sessionAt = new Map<number, string>();
  for (const e of entries) {
    if (e.kind === "session") sessionId = e.sessionId;
    sessionAt.set(e.seq, sessionId);
    if (e.kind === "saved") {
      savedByItem.set(e.item, e);
      if (e.itemKind === "run") savedByStart.set(e.startedSeq, e);
    }
  }
  // The simulation's rich card face, when it has one (flood's: its set-up chips, its outcome figures and its graph on
  // fixed axes). Its words are the notebook wording table's rows for the run card; this page is not the student's, so
  // a row's status does not gate it here (the page's banner says its wording is draft).
  const face = runRecordOf({ key: sim })?.card.face ?? null;
  const word = (id: string): string => NOTEBOOK_WORDS.find((r) => r.id === id)?.text ?? id;
  const found = simByKey(sim);
  const pageList = (found.ok ? (found.adapter as { pages?: { list?: readonly { id: string; params?: Readonly<Record<string, string>> }[] } }).pages?.list : undefined) ?? [];
  const faceOf = (saved: SavedEntry): { setup: string[]; outcome: string; graph: RunCardGraph | null } | null => {
    if (face === null) return null;
    try {
      const end = runEndOf(entries, saved.startedSeq, lifecycle);
      const f = face.facts({ entries, saved, endSeq: end && end.kind !== "open" ? end.endSeq : null, pageParams: pageList.find((x) => x.id === saved.page)?.params ?? null, word });
      const chipIds = new Set(f.chips.map((x) => x.id));
      const figures = face.sorts.flatMap((x) => {
        const n = f.sort[x.id];
        return chipIds.has(x.id) || typeof n !== "number" ? [] : [`${word(x.wordId)}: ${Math.round(n * 10) / 10}${x.id === "peak" && f.graphs[0] ? ` ${f.graphs[0].unit}` : ""}`];
      });
      return { setup: f.chips.map((x) => x.text), outcome: figures.join(" · "), graph: f.graphs.find((g) => g.series !== null) ?? null };
    } catch {
      return null;
    }
  };
  const cache = new Map<number, (CardModel & { face: ReturnType<typeof faceOf> }) | null>();
  const modelOf = (startedSeq: number): (CardModel & { face: ReturnType<typeof faceOf> }) | null => {
    if (cache.has(startedSeq)) return cache.get(startedSeq)!;
    const start = bySeq.get(startedSeq);
    let m: (CardModel & { face: ReturnType<typeof faceOf> }) | null = null;
    if (start !== undefined) {
      // The saved entry when the student saved the run; otherwise the same shape, made here only to ask the
      // simulation's own card member for the run's title, set-up lines, outcome words and graph.
      const saved: SavedEntry =
        savedByStart.get(startedSeq) ??
        ({
          seq: startedSeq,
          at: start.at,
          rung: start.rung,
          kind: "saved",
          item: `run:${sessionAt.get(startedSeq) ?? ""}:${startedSeq}`,
          itemKind: "run",
          sessionId: sessionAt.get(startedSeq) ?? "",
          startedSeq,
          pausedSeq: null,
          page: start.rung,
          pieces: [],
          reproducible: false,
          reason: null,
          assistance: "unaided",
          supportSeq: null,
        } as unknown as SavedEntry);
      try {
        m = { ...cardModel(entries, saved, null, { loadSeq: Number.MAX_SAFE_INTEGER, liveStartedSeq: null, pageLabel: (p) => (p === null ? "" : pageLabel(p)), timeOf: () => "", sim: { key: sim } }), face: faceOf(saved) };
      } catch {
        m = null;
      }
    }
    cache.set(startedSeq, m);
    return m;
  };
  return {
    sim,
    entries,
    bySeq,
    runs: cores.map((c) => ({ run: c.run, startedSeq: c.startedSeq, endedSeq: c.endedSeq })),
    started,
    savedByItem,
    savedByStart,
    runCard: (startedSeq, stance) => {
      const m = modelOf(startedSeq);
      if (m === null) return null;
      return {
        startedSeq,
        item: savedByStart.get(startedSeq)?.item ?? null,
        title: m.title,
        kindLabel: m.kindLabel,
        page: m.page,
        // The simulation's own words about its settings and outcome: not the student's text, so not redacted (the name
        // redaction would take "Days" in "Days flooded" for a name).
        setup: m.face?.setup.length ? m.face.setup : m.setup,
        outcome: m.face?.outcome || m.burned,
        graph: m.graph,
        fixedGraph: m.face?.graph ?? null,
        stance,
      };
    },
  };
}

// The set-up lines on which the runs differ. Lines are "label: value" where the card writes them so; a line with no
// colon is compared whole.
export function differingLines(setups: readonly (readonly string[])[]): string[] {
  if (setups.length < 2) return [];
  const parse = (line: string): [string, string] => {
    const i = line.indexOf(":");
    return i < 0 ? [line, ""] : [line.slice(0, i).trim(), line.slice(i + 1).trim()];
  };
  const maps = setups.map((s) => new Map(s.map(parse)));
  const labels: string[] = [];
  for (const m of maps) for (const k of m.keys()) if (!labels.includes(k)) labels.push(k);
  const out: string[] = [];
  for (const k of labels) {
    const vs = maps.map((m) => m.get(k) ?? "—");
    if (vs.every((v) => v === vs[0])) continue;
    out.push(vs.every((v) => v === "" || v === "—") ? k : `${k}: ${vs.join(" / ")}`);
  }
  return out;
}

const RESPONSE_WORDS: { readonly [r: string]: string } = { agree: "agreed", disagree: "disagreed", wonder: "said “I wonder”", opinion: "said it is an opinion that cannot be tested" };

function cardOf(item: ItemView, c: Ctx): EvidenceCard {
  const runStarts: number[] = [];
  const stances = new Map<number, string>();
  const addRun = (startedSeq: number | undefined, stance: string | null = null): void => {
    if (startedSeq === undefined) return;
    if (!runStarts.includes(startedSeq)) runStarts.push(startedSeq);
    if (stance !== null) stances.set(startedSeq, stance);
  };
  const byNumber = (n: unknown): number | undefined => (typeof n === "number" ? c.runs.find((r) => r.run === n)?.startedSeq : undefined);
  const addRefs = (refs: unknown): void => {
    if (!Array.isArray(refs)) return;
    for (const r of refs as { kind?: unknown; run?: unknown; item?: unknown }[]) {
      if (r?.kind === "run") addRun(byNumber(r.run));
      else if (r?.kind === "item" && typeof r.item === "string") addRun(c.savedByItem.get(r.item)?.startedSeq);
    }
  };
  let claim: EvidenceCard["claim"] = null;
  let statement: EvidenceCard["statement"] = null;
  let question: string | null = null;
  const thinking = (seq: number): void => {
    const t = c.bySeq.get(seq);
    if (t?.kind !== "thinking") return;
    if (claim === null && t.text.trim() !== "") claim = { text: clip(redacted(t.text), 280), because: clip(redacted(t.because ?? ""), 200), form: t.form === "claim" ? "claim" : "idea" };
    addRefs(t.evidence);
    // What is attached to this wording (evidence/saved.ts: attachments are tied to a wording; a detach removes one).
    const on = new Map<string, string>();
    for (const e of c.entries) {
      if (e.kind !== "attachment" || e.thinkingSeq !== seq) continue;
      if (e.op === "detach") on.delete(e.item);
      else on.set(e.item, e.stance);
    }
    for (const [it, stance] of on) addRun(c.savedByItem.get(it)?.startedSeq, stance);
  };
  for (const ref of item.seqs) {
    const e = c.bySeq.get(ref.seq);
    if (e === undefined) continue;
    if (e.kind === "student-event") {
      const run = c.runs.find((r) => r.startedSeq === e.seq || r.endedSeq === e.seq);
      if (run) addRun(run.startedSeq);
    } else if (e.kind === "thinking") thinking(e.seq);
    else if (e.kind === "attachment") {
      thinking(e.thinkingSeq);
      addRun(c.savedByItem.get(e.item)?.startedSeq, e.op === "detach" ? null : e.stance);
    } else if (e.kind === "saved") addRun(e.startedSeq);
    else if (e.kind === "claim-attached" || e.kind === "claim-detached") {
      thinking(e.thinkingSeq);
      for (const n of e.runs) addRun(byNumber(n));
      for (const it of e.items) addRun(c.savedByItem.get(it.item)?.startedSeq, it.stance);
    } else if ((e.kind === "sub-question" || e.kind === "question-set") && typeof (e as { text?: unknown }).text === "string" && question === null) {
      question = clip(redacted((e as { text: string }).text), 200);
    } else if (e.kind === "statement") {
      const posed = e.response === null ? e : c.bySeq.get((e as { posedSeq: number }).posedSeq);
      if (posed?.kind === "statement" && posed.response === null && statement === null)
        statement = { words: redacted(posed.words), response: e.response === null ? null : (RESPONSE_WORDS[e.response] ?? e.response) };
      else if (statement !== null && e.response !== null) statement = { words: (statement as { words: string }).words, response: RESPONSE_WORDS[e.response] ?? e.response };
      addRefs((e as { evidence?: unknown }).evidence);
    }
  }
  const runs = runStarts.flatMap((s) => {
    const card = c.runCard(s, stances.get(s) ?? null);
    return card === null ? [] : [card];
  });
  return { claim, statement, question, quote: item.text, runs, differ: differingLines(runs.map((r) => r.setup)), facets: item.facets };
}

// ---- Examples -------------------------------------------------------------------------------------------------

const richness = (card: EvidenceCard): number => (card.claim ? 8 : 0) + (card.question ? 2 : 0) + (card.runs.some((r) => r.stance !== null) ? 4 : 0) + (card.statement ? 3 : 0) + Math.min(card.runs.length, 3) + (card.differ.length > 0 ? 1 : 0);

function narrate(item: ItemView, card: EvidenceCard): string {
  const when = `on ${pageLabel(item.page)} (${dayOf(item.at)})`;
  const names = card.runs.map((r) => r.title);
  const parts: string[] = [];
  if (card.statement) {
    const s = card.statement;
    parts.push(`the activity posed the statement “${clip(s.words, 160)}”${s.response ? `, and the student ${s.response}` : ""}${names.length ? `, pointing to ${listOf(names)}` : ""}`);
  } else if (card.claim) {
    const attached = card.runs.filter((r) => r.stance !== null);
    const forIt = attached.filter((r) => r.stance === "supports").map((r) => r.title);
    const against = attached.filter((r) => r.stance === "against").map((r) => r.title);
    const tail =
      forIt.length || against.length
        ? `${forIt.length ? `, with ${listOf(forIt)} attached in support` : ""}${against.length ? `${forIt.length ? " and" : ","} ${listOf(against)} attached against` : ""}`
        : names.length
          ? `, pointing to ${listOf(names)}`
          : "";
    parts.push(`the student wrote “${clip(card.claim.text, 160)}”${tail}`);
  } else if (card.question) {
    parts.push(`the student wrote the question “${clip(card.question, 160)}”`);
  } else if (names.length >= 2) {
    parts.push(`the student ran ${listOf(names)}`);
  } else if (names.length === 1) {
    parts.push(`this was ${names[0]}`);
  }
  if (card.differ.length > 0 && card.runs.length >= 2) {
    const d = card.differ.map((x) => lowerFirst(x));
    parts.push(card.differ.length === 1 ? `those runs differ only in ${d[0]}` : `those runs differ in ${listOf(d)}`);
  }
  if (parts.length === 0) return `One example was ${when}.`;
  return `One example was ${when}: ${parts.join("; ")}.`;
}

function examplesOf(ind: IndicatorView, c: Ctx, units: Units): { lead: Example | null; others: Example[]; all: Example[] } {
  if (ind.items.length === 0) return { lead: null, others: [], all: [] };
  const basis = new Set(ind.level?.basis ?? []);
  const byKind = new Map<string, ItemView[]>();
  for (const i of ind.items) byKind.set(i.descriptor, [...(byKind.get(i.descriptor) ?? []), i]);
  const all: Example[] = [];
  for (const [descriptor, items] of byKind) {
    const pages = new Set(items.map((i) => units.of(i.page))).size;
    const unaided = items.filter((i) => i.assistance === "unaided").length;
    const what = plainDescription(descriptorById(descriptor)?.description ?? items[0]!.description);
    const help = unaided === items.length ? (items.length === 1 ? ", without help" : ", each time without help") : unaided === 0 ? ", with help from the activity" : `, ${unaided} of them without help`;
    const countLine = `Seen ${plural(items.length, "time")} across ${pages} of ${plural(units.list.length, "activity", "activities")}${help}: ${lowerFirst(what)}.`;
    for (const i of items) {
      const card = cardOf(i, c);
      all.push({
        id: i.id,
        descriptor,
        title: EXAMPLE_TITLE[descriptor] ?? what,
        what,
        countLine,
        narration: narrate(i, card),
        page: i.page,
        pageLabel: pageLabel(i.page),
        at: i.at,
        unaided: i.assistance === "unaided",
        inBasis: basis.has(i.id),
        card,
        seqs: i.seqs.map((s) => s.seq),
        ofKind: items.length,
      });
    }
  }
  // The lead: an example the level rests on when there is a level; then the one with the most to show; then the
  // most recent.
  const rank = (e: Example): number => (e.inBasis ? 100 : 0) + richness(e.card);
  const sorted = [...all].sort((a, b) => rank(b) - rank(a) || b.at - a.at || (a.id < b.id ? -1 : 1));
  const lead = sorted[0]!;
  // The others: the best example of each other kind first, then the rest of every kind, most recent first.
  const seenKinds = new Set([lead.descriptor]);
  const firsts: Example[] = [];
  const rest: Example[] = [];
  for (const e of sorted.slice(1)) {
    if (!seenKinds.has(e.descriptor)) {
      seenKinds.add(e.descriptor);
      firsts.push(e);
    } else rest.push(e);
  }
  rest.sort((a, b) => b.at - a.at);
  return { lead, others: [...firsts, ...rest], all };
}

// ---- Skills and components ------------------------------------------------------------------------------------

// The record's activities, in order of first appearance, and each page's activity.
export interface Units {
  readonly list: readonly { readonly id: string; readonly label: string; readonly short: string; readonly pages: readonly string[]; readonly at: number | null }[];
  readonly of: (page: string) => string;
}
export function unitsOf(sim: DashboardSim, pages: readonly string[], pageAt: ReadonlyMap<string, number | null>): Units {
  const map = curriculumOf(sim)?.questions?.pages as Readonly<Record<string, string>> | undefined;
  const of = (page: string): string => map?.[page] ?? /^(a\d+)p\d+$/.exec(page)?.[1] ?? page;
  const list: { id: string; label: string; short: string; pages: string[]; at: number | null }[] = [];
  for (const p of pages) {
    const id = of(p);
    let u = list.find((x) => x.id === id);
    if (!u) {
      const m = /^a(\d+)$/.exec(id);
      u = { id, label: m ? `Activity ${m[1]}` : pageLabel(id), short: m ? `A${m[1]}` : pageShort(id), pages: [], at: null };
      list.push(u);
    }
    u.pages.push(p);
    const at = pageAt.get(p) ?? null;
    if (at !== null && (u.at === null || at < u.at)) u.at = at;
  }
  return { list, of };
}

function skillOf(ind: IndicatorView, c: Ctx, units: Units): SkillSummary {
  const words = SKILL_PLAIN[ind.id] ?? { title: ind.name, cues: {} };
  const points: TimelinePoint[] = units.list.map((u) => {
    const mine = ind.pages.filter((p) => u.pages.includes(p.page));
    const top = Math.max(-1, ...mine.map((p) => levelIndex(p.level)));
    const states = mine.map((p) => pointState(p.state));
    return {
      page: u.id,
      pages: u.pages,
      label: u.label,
      short: u.short,
      at: u.at,
      state: top >= 0 ? "level" : states.includes("not-seen") ? "not-seen" : states.includes("no-chance") ? "no-chance" : "not-rated",
      levelIndex: top,
      level: top >= 0 ? LEVELS[top]! : null,
      count: ind.items.filter((i) => u.pages.includes(i.page)).length,
    };
  });
  const { lead, others, all } = examplesOf(ind, c, units);
  const state: SkillSummary["state"] = ind.level !== null ? "level" : ind.status;
  const li = levelIndex(ind.level?.level);
  const plain = state === "level" ? LEVEL_PLAIN[ind.level!.level] : STATE_PLAIN[state];
  const levelPlain = plain?.short ?? "";
  const meaning = state === "level" ? `In these activities, this student ${plain?.long ?? ""}.` : `This student ${plain?.long ?? ""}.`;
  const nextLevel = li >= 0 ? LEVELS.slice(li + 1).find((l) => words.cues[l] !== undefined) : LEVELS.find((l) => words.cues[l] !== undefined);
  const trend = trendOf(points);
  const byTime = [...all].sort((a, b) => a.at - b.at);
  const highlights: string[] = [];
  if (all.length > 0) {
    const pages = new Set(all.map((e) => units.of(e.page))).size;
    const unaided = all.filter((e) => e.unaided).length;
    highlights.push(`${plural(all.length, "piece")} of evidence in ${plural(pages, "activity", "activities")}`);
    highlights.push(unaided === all.length ? "all without help" : unaided === 0 ? "all with help from the activity" : `${unaided} of ${all.length} without help`);
    const kinds = new Set(all.map((e) => e.descriptor)).size;
    if (kinds > 1) highlights.push(`${kinds} different kinds of evidence`);
  }
  const chances = points.filter((p) => p.state === "level" || p.state === "not-seen").length;
  if (chances > 0) highlights.push(`${points.filter((p) => p.state === "level").length} of ${plural(chances, "activity", "activities")} with a chance reached a level`);
  return {
    id: ind.id,
    key: ind.key,
    rubricName: ind.name,
    title: words.title,
    state,
    level: ind.level?.level ?? null,
    levelIndex: li,
    levelPlain,
    meaning,
    cue: ind.level ? (words.cues[ind.level.level] ?? null) : null,
    next: nextLevel ? { level: nextLevel, cue: words.cues[nextLevel]! } : null,
    highlights,
    points,
    trend,
    trendWords: TREND_WORDS[trend],
    trendLine: trendLine(trend, points),
    lead,
    others,
    then: byTime.length >= 2 && units.of(byTime[0]!.page) !== units.of(byTime.at(-1)!.page) ? byTime[0]! : null,
    now: byTime.length >= 2 && units.of(byTime[0]!.page) !== units.of(byTime.at(-1)!.page) ? byTime.at(-1)! : null,
    wordsNeeded: ind.notRuled.some((n) => n.needsModel),
  };
}

function componentOf(id: number, name: string, skills: readonly SkillSummary[]): ComponentSummary {
  const best = Math.max(-1, ...skills.map((s) => s.levelIndex));
  const level = best >= 0 ? LEVELS[best]! : null;
  const pages = skills[0]?.points ?? [];
  const points: TimelinePoint[] = pages.map((p, i) => {
    const mine = skills.map((s) => s.points[i]!);
    const top = Math.max(-1, ...mine.map((m) => m.levelIndex));
    const state: PointState = top >= 0 ? "level" : mine.some((m) => m.state === "not-seen") ? "not-seen" : mine.some((m) => m.state === "no-chance") ? "no-chance" : "not-rated";
    return { ...p, state, levelIndex: top, level: top >= 0 ? LEVELS[top]! : null, count: mine.reduce((n, m) => n + m.count, 0) };
  });
  const plain = COMPONENT_PLAIN[id] ?? { title: name, gist: "" };
  const levelled = skills.filter((s) => s.levelIndex >= 0);
  const atTop = skills.filter((s) => s.levelIndex === best && best >= 0).map((s) => lowerFirst(s.title));
  const noChance = skills.filter((s) => s.state === "no-opportunity").map((s) => lowerFirst(s.title));
  const notSeen = skills.filter((s) => s.state === "not-yet-seen").map((s) => lowerFirst(s.title));
  let sentence: string;
  if (level === null) {
    sentence = skills.some((s) => s.state === "seen")
      ? "There is some evidence here, but not yet enough to place any of these skills on a level."
      : notSeen.length > 0
        ? "Nothing has been seen here yet. The activities so far may not have drawn it out."
        : "The activities so far have not asked for these skills.";
  } else {
    sentence = `Strongest in ${listOf(atTop)} (${LEVEL_PLAIN[level]?.short.toLowerCase() ?? level}).`;
    if (levelled.length < skills.length) {
      const rest: string[] = [];
      if (notSeen.length) rest.push(`${listOf(notSeen)} ${notSeen.length === 1 ? "has" : "have"} not been seen yet`);
      if (noChance.length) rest.push(`the activities have not yet asked for ${listOf(noChance)}`);
      if (rest.length) sentence += ` ${rest.join("; ")[0]!.toUpperCase()}${rest.join("; ").slice(1)}.`;
    }
  }
  const trend = trendOf(points);
  return {
    id,
    rubricName: name,
    title: plain.title,
    gist: plain.gist,
    level,
    levelIndex: best,
    levelPlain: level ? (LEVEL_PLAIN[level]?.short ?? level) : skills.some((s) => s.state === "seen") ? STATE_PLAIN.seen.short : notSeen.length ? STATE_PLAIN["not-yet-seen"].short : STATE_PLAIN["no-opportunity"].short,
    sentence,
    points,
    trend,
    trendWords: TREND_WORDS[trend],
    skills,
  };
}

// ---- The whole view -------------------------------------------------------------------------------------------

export function summaryFrom(v: DashboardView, rawEntries: readonly EvidenceEntry[]): SummaryView {
  const entries = rawEntries.map(upgradeEntry);
  const c = makeCtx(v.sim, entries);
  const pageAt = new Map<string, number | null>();
  for (const e of entries) if (typeof e.rung === "string" && !pageAt.has(e.rung)) pageAt.set(e.rung, e.at);
  const units = unitsOf(v.sim, v.header.pages, pageAt);
  const ct = v.frameworks.find((f) => f.hasLevels);
  const byId = new Map((ct?.indicators ?? []).map((i) => [i.id, i]));
  const components = CRITICAL_THINKING_RUBRIC.subskills.map((s) =>
    componentOf(
      s.id,
      s.name,
      CRITICAL_THINKING_RUBRIC.indicators.filter((i) => i.subskill === s.id).flatMap((i) => (byId.has(i.id) ? [skillOf(byId.get(i.id)!, c, units)] : [])),
    ),
  );
  const skills = components.flatMap((x) => x.skills);
  const levelled = skills.filter((s) => s.levelIndex >= 0);
  const evidenceIds = new Set((ct?.indicators ?? []).flatMap((i) => i.items.map((x) => x.id)));
  const top = Math.max(-1, ...skills.map((s) => s.levelIndex));
  const growing = skills.filter((s) => s.trend === "growing");
  // Plan 031 unit N: a posted PINNED statement (its versions have no words: the card shows the statement's) counts too.
  const pinned = new Set(entries.flatMap((e) => (e.kind === "thinking" && e.version === 1 && e.text === "" && typeof e.claim === "string" && typeof e.from === "string" ? [e.claim] : [])));
  const claims = entries.filter((e) => e.kind === "thinking" && (e.text.trim() !== "" || (typeof e.claim === "string" && pinned.has(e.claim))) && e.form === "claim").length;
  const attached = entries.filter((e) => e.kind === "attachment" && e.op === "attach").length;
  const nUnits = units.list.length;
  const sbPages = v.storyboard.boards.reduce((n, b) => n + b.counts.pages, 0);
  const headline: Headline = {
    activities: nUnits,
    placed: levelled.length,
    total: skills.length,
    strongest: top >= 0 ? { titles: skills.filter((s) => s.levelIndex === top).map((s) => s.title), level: LEVELS[top]!, plain: LEVEL_PLAIN[LEVELS[top]!]?.short ?? LEVELS[top]! } : null,
    growing: growing.map((s) => s.title),
    note: v.empty || skills.length === 0 ? WORDS.empty : levelled.length === 0 ? "There is not yet enough evidence to place any skill on a level. That is expected early on." : null,
  };
  const highlights: Figure[] = [
    { icon: "activities", figure: String(nUnits), label: nUnits === 1 ? "activity" : "activities" },
    { icon: "runs", figure: String(v.header.completedRuns), label: v.header.completedRuns === 1 ? "experiment run" : "experiments run" },
    { icon: "evidence", figure: String(evidenceIds.size), label: evidenceIds.size === 1 ? "piece of evidence" : "pieces of evidence" },
    ...(claims > 0 ? [{ icon: "claims" as const, figure: String(claims), label: claims === 1 ? "claim written" : "claims written" }] : []),
    ...(attached > 0 ? [{ icon: "attached" as const, figure: String(attached), label: attached === 1 ? "result attached to an idea" : "results attached to ideas" }] : []),
    // Plan 025, unit RD1 (round 6, SBR-dash): the storyboard's pages, when the student built one (DRAFT words).
    ...(sbPages > 0 ? [{ icon: "storyboard" as const, figure: String(sbPages), label: sbPages === 1 ? "storyboard page made" : "storyboard pages made" }] : []),
  ];
  return {
    sim: v.sim,
    empty: v.empty,
    header: {
      pages: units.list.map((u) => ({ page: u.id, label: u.label, at: u.at })),
      firstAt: v.header.firstAt,
      lastAt: v.header.lastAt,
      runs: v.header.completedRuns,
      evidence: evidenceIds.size,
      rules: v.header.ruleSet.words,
    },
    headline,
    highlights,
    components,
    problems: v.problems,
  };
}

export function buildSummary(rawEntries: readonly EvidenceEntry[], sim: DashboardSim, rs: CtRuleSet, now: number): SummaryView {
  return summaryFrom(buildDashboard(rawEntries, sim, rs, now), rawEntries);
}

// ---- Just now ---------------------------------------------------------------------------------------------------

// The owner, 2026-12-10: a "Just now" live section, "clickable to jump to the section relevant to the most recent
// evidence ... this should fade after viewing, or within five minutes of the evidence's creation."
export const JUST_NOW_MS = 5 * 60 * 1000;

export interface JustNowItem {
  readonly example: Example;
  // The first skill (in rubric order) the evidence is listed under; the link goes there.
  readonly skillId: string;
  readonly skillTitle: string;
}
export interface JustNow {
  // Evidence created in the last five minutes and not yet viewed, most recent first, one row per piece of evidence.
  readonly items: readonly JustNowItem[];
  // Per skill id, its most recent such piece.
  readonly bySkill: ReadonlyMap<string, Example>;
  // When the oldest of them stops being "just now"; null with none.
  readonly nextExpiry: number | null;
}

// Pure: a function of the view, the time and the ids already viewed. An example dated after `now` (another device's
// clock) is not "just now".
export function justNowOf(v: SummaryView, now: number, seen: ReadonlySet<string> = new Set()): JustNow {
  const items = new Map<string, JustNowItem>();
  const bySkill = new Map<string, Example>();
  for (const c of v.components) {
    for (const s of c.skills) {
      for (const e of [...(s.lead ? [s.lead] : []), ...s.others]) {
        if (e.at > now || e.at <= now - JUST_NOW_MS || seen.has(e.id)) continue;
        if (!items.has(e.id)) items.set(e.id, { example: e, skillId: s.id, skillTitle: s.title });
        const best = bySkill.get(s.id);
        if (!best || e.at > best.at || (e.at === best.at && e.id < best.id)) bySkill.set(s.id, e);
      }
    }
  }
  const list = [...items.values()].sort((a, b) => b.example.at - a.example.at || (a.example.id < b.example.id ? -1 : 1));
  return { items: list, bySkill, nextExpiry: list.length === 0 ? null : Math.min(...list.map((i) => i.example.at)) + JUST_NOW_MS };
}
