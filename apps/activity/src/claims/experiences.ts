// Plan 012, unit G7: facts for the experiences of G4's vocabulary
// (docs/pedagogy/store/authored/dependencies-*.json, `experiences` and
// `skills`). `deriveExperiences(entries, map)` gives, for each experience, the
// observations the record holds (each with its page, the seqs it rests on and
// its assistance state), or says it is not observable, with the reason and the
// plan or capture that would make it detectable. Pure; with no map it returns
// null and reads nothing.
//
// Every observable experience is read from an existing fold, never re-derived:
// wildfire's page facts and learner state (engine/facts, engine/state/process.ts)
// and flood's page facts (sims/flooding-model/facts/fold.ts), plus the raw
// events G4 names (FireLineAdded, Helitack, WindUpdated, LeveeAdded) and the
// `opening` and `sign-pick` entries. Nothing here is a count standing for a
// level: an experience is observed with the pieces that show it, or not.

import {
  FLOOD_FACTS_NOT_OBSERVABLE,
  FLOOD_STORM_LENGTHS,
  WILDFIRE_PAGE_TABLE,
  type AssistanceState,
  type ClaimLimit,
  type ClaimMap,
  type ClaimMapExperience,
  type EvidenceEntry,
  type ExperienceFact,
  type ExperienceFacts,
  type ExperiencePiece,
  type FloodFacts,
  type Facts,
  type LabFacts,
  type LearnerState,
  type StudentEventEntry,
} from "@hazbot/contracts";
import { deriveFacts } from "../engine/facts/index";
import { deriveState } from "../engine/state/index";
import { upgradeEntry } from "../evidence/upgrade";
import { deriveFloodFacts } from "../sims/flooding-model/facts/fold";
import { deriveLabFacts } from "../sims/lab/facts/fold";
import { deriveErFacts, type ErFacts } from "../sims/evolution-readiness/facts/fold"; // Plan 023, unit EC7
import { pagesOf, recordSim } from "./runs";
import { readingOf } from "./curriculum";

const lim = (what: string, reason: string, seqs: readonly number[] = []): ClaimLimit => ({ what, reason, seqs: [...seqs] });

// For each experience the record cannot show, what would make it detectable
// (the authored `never` / `after` gives the reason; this is the unit's reading,
// docs/completion/012-G7.md, "Not observable").
export const WOULD_BE_DETECTABLE_BY: Readonly<Record<string, string>> = {
  "EXP-W-saw-fire-cross-fireline":
    "A capture, at a run's end, of which cells burned beside each fire line, written as an entry of the record the way plan 011 F7 writes flood's time course. Plan 012 G5b read exactly this from the frame in a probe (docs/completion/012-G5b.md section 6); no plan writes it into the record.",
  "EXP-W-saw-burn-index":
    "Two things: a capture of what the run showed (the burn index of the burning cells over time, as F7 captures flood's series), and an event that the student looked (a pause and zoom; the view facts' `camera` is null today, engine/facts/view.ts). No plan proposes either.",
  "EXP-W-surprising-outcome":
    "A definition first (no source states the experience). With one, the thinking facts already set a framed prediction against a run (engine/facts/thinking.ts bearingOf), so a decision, not a capture, is what is missing.",
  "SK-W-graph-slope":
    "A recorded reading of the graph by the student (for example an elicitation whose answer names the zone whose line is steeper); no plan proposes one.",
  "EXP-F-predicted-then-ran":
    "The prediction captured on a simulation page as structured data (plan 011 F8's box stores free text, never read), or A1P6 brought into scope (decision D8 leaves pages with no simulation out).",
  "EXP-F-saw-other-bank-worse":
    "A capture of the water on the far bank and downstream (depth by place, at the end or over time, as F7 captures the gauges). The end data hold one total area, three gauges and the depth at each levee.",
  "EXP-F-compared-given-picture":
    "The picture's numbers typed into the page, or the student's reading of it recorded (plan 011 decision D7 keeps the picture outside the record).",
  "EXP-F-met-flood-diamond":
    "A1P4 brought into scope with a recorded answer, or the same question asked at the start of open exploration and recorded (unit G16).",
  "EXP-F-saw-levees-not-keep-dry":
    "A capture of the water at the protected place (a named place's depth at the end or over time). The end data hold the total area, the gauges and each levee's depth only.",
  "EXP-F-surprising-outcome":
    "A definition first (no source states it), and a prediction on a flood simulation page that can be set against a run (flood records none in a structured form).",
};

const stampOf = (e: EvidenceEntry | undefined): { assistance: AssistanceState | null; supportSeq: number | null } =>
  e && (e.kind === "student-event" || e.kind === "thinking" || e.kind === "sign-pick" || (e.kind === "opening" && e.phase === "answer"))
    ? { assistance: e.assistance, supportSeq: e.supportSeq }
    : { assistance: null, supportSeq: null };

interface WildfirePage {
  readonly page: string;
  readonly facts: Facts;
  readonly state: LearnerState;
  readonly events: readonly StudentEventEntry[];
}
interface FloodPage {
  readonly page: string;
  readonly facts: FloodFacts;
  readonly events: readonly StudentEventEntry[];
}

type Reader = (ctx: Ctx) => { pieces: ExperiencePiece[]; limits?: ClaimLimit[] };
interface Ctx {
  readonly entries: readonly EvidenceEntry[];
  readonly bySeq: ReadonlyMap<number, EvidenceEntry>;
  readonly wildfire: readonly WildfirePage[];
  readonly flood: readonly FloodPage[];
  // Plan 016, unit L5: the Lab water model's pages ("lab-fold"); empty for the other sets.
  readonly lab?: readonly LabPage[];
  // Plan 023, unit EC7: Evolution Readiness's pages ("er-fold"); empty for the other sets.
  readonly er?: readonly ErPage[];
}
interface ErPage {
  readonly page: string;
  readonly facts: ErFacts;
  readonly events: readonly StudentEventEntry[];
}
interface LabPage {
  readonly page: string;
  readonly facts: LabFacts;
  readonly events: readonly StudentEventEntry[];
}

const piece = (ctx: Ctx, page: string | null, seqs: readonly number[], run: number | null, detail: readonly string[] = [], stampSeq = seqs[0]): ExperiencePiece => ({
  page,
  seqs: [...seqs].sort((a, b) => a - b),
  run,
  ...stampOf(stampSeq === undefined ? undefined : ctx.bySeq.get(stampSeq)),
  detail: [...detail],
});

// The completed run (on the page) during which `seq` happened, or null.
const runDuring = (runs: readonly { run: number; startedSeq: number; endedSeq: number }[], seq: number): number | null =>
  runs.find((r) => r.startedSeq < seq && seq < r.endedSeq)?.run ?? null;

const studentEvents = (ctx: Ctx, pages: readonly { page: string; events: readonly StudentEventEntry[]; runs: readonly { run: number; startedSeq: number; endedSeq: number }[] }[], name: string, detail: (e: StudentEventEntry) => string[] = () => []) =>
  pages.flatMap((p) => p.events.filter((e) => e.name === name && e.actor === "student").map((e) => piece(ctx, p.page, [e.seq], runDuring(p.runs, e.seq), detail(e))));

const wfPages = (ctx: Ctx) => ctx.wildfire.map((p) => ({ page: p.page, events: p.events, runs: p.facts.runs }));
const flPages = (ctx: Ctx) => ctx.flood.map((p) => ({ page: p.page, events: p.events, runs: p.facts.runs }));

const entryPieces = (ctx: Ctx, kind: "opening" | "sign-pick", detail: (e: EvidenceEntry) => string[] = () => []) =>
  ctx.entries
    .filter((e) => e.kind === kind && (kind !== "opening" || (e.kind === "opening" && e.phase === "answer")))
    .map((e) => piece(ctx, e.rung, [e.seq], null, detail(e)));

const FLOOD_DISPLAY_AT_LOAD = lim("on screen at load", FLOOD_FACTS_NOT_OBSERVABLE.find((n) => n.what === "display-on-screen-without-an-event")!.reason);
const FLOOD_GAUGE_FROM_MAP = lim("gauge opened from the map", FLOOD_FACTS_NOT_OBSERVABLE.find((n) => n.what === "gauge-opened-from-the-map")!.reason);

const floodConsulted = (ctx: Ctx, kind: string) =>
  ctx.flood.flatMap((p) => p.facts.consulted.filter((c) => c.kind === kind).flatMap((c) => c.seqs.map((s) => piece(ctx, p.page, [s], null, c.which === null ? [] : [c.which]))));

const WILDFIRE_READERS: Readonly<Record<string, Reader>> = {
  "EXP-W-ran": (ctx) => ({ pieces: ctx.wildfire.flatMap((p) => p.facts.runs.map((r) => piece(ctx, p.page, [r.startedSeq, r.endedSeq], r.run))) }),
  "EXP-W-predicted-before-run": (ctx) => ({
    pieces: ctx.wildfire.flatMap((p) =>
      Object.values(p.state.process.phases).flat().filter((o) => o.fact === "predicted-before-run").flatMap((o) => o.seqs.map((s) => piece(ctx, p.page, [s], null))),
    ),
    limits: [lim("no run yet", "The engine's process fact counts a framed or free-text version of the think box saved before the page's first run, including on a page where no run has been started yet (engine/state/claim.ts isPrediction).")],
  }),
  "EXP-W-compared-zones": (ctx) => ({
    pieces: ctx.wildfire.flatMap((p) => p.facts.runs.filter((r) => r.zonesDifferOn.length > 0).map((r) => piece(ctx, p.page, [r.startedSeq, r.endedSeq], r.run, r.zonesDifferOn))),
  }),
  "EXP-W-compared-runs": (ctx) => ({
    pieces: ctx.wildfire.flatMap((p) =>
      p.facts.runs.filter((r) => (r.differsFromPreviousOn?.length ?? 0) > 0).map((r) => piece(ctx, p.page, [r.startedSeq, r.endedSeq], r.run, r.differsFromPreviousOn ?? [])),
    ),
  }),
  "EXP-W-fair-test": (ctx) => ({
    pieces: ctx.wildfire.flatMap((p) =>
      p.facts.runs.flatMap((r) => [
        ...(r.zonesDifferOn.length === 1 && r.setup.oneSparkPerZone ? [piece(ctx, p.page, [r.startedSeq, r.endedSeq], r.run, [r.zonesDifferOn[0]!, "between zones"])] : []),
        ...(r.differsFromPreviousOn?.length === 1 ? [piece(ctx, p.page, [r.startedSeq, r.endedSeq], r.run, [r.differsFromPreviousOn[0]!, "from the previous run"])] : []),
      ]),
    ),
    limits: [
      lim(
        "any setting, any page",
        "Read as one setting changed and the rest kept: a run whose zones differ on exactly one zone setting with one spark per zone, or a run that differs from the previous completed run on the page in exactly one setting. The engine's `fair-test` process fact reads the page's target and exists only where engine/facts/pages.ts names one (a2p3, a2p5); this fact does not depend on it.",
      ),
    ],
  }),
  "EXP-W-repeated-setup": (ctx) => ({
    pieces: ctx.wildfire.flatMap((p) => p.facts.runs.filter((r) => r.repeatOfPrevious).map((r) => piece(ctx, p.page, [r.startedSeq, r.endedSeq], r.run))),
  }),
  "EXP-W-opened-graph": (ctx) => ({
    pieces: ctx.wildfire.flatMap((p) =>
      p.facts.runs.filter((r) => r.graphAfter.seen).map((r) => piece(ctx, p.page, [r.endedSeq, r.graphAfter.firstSeq!], r.run, [`opened by ${r.graphAfter.firstBy}`], r.graphAfter.firstSeq!)),
    ),
    limits: [lim("who opened it", "The graph counts as open after a run whoever opened it (engine/facts/view.ts graphAfter); each piece says who (`opened by student` or `opened by hazbot`) and carries that entry's assistance state.")],
  }),
  "EXP-W-changed-wind": (ctx) => ({
    pieces: studentEvents(ctx, wfPages(ctx), "WindUpdated", (e) => {
      const d = (e.data ?? {}) as Record<string, unknown>;
      return [d.speed !== undefined ? "speed" : "direction"];
    }),
  }),
  "EXP-W-used-fireline": (ctx) => ({ pieces: studentEvents(ctx, wfPages(ctx), "FireLineAdded") }),
  "EXP-W-used-helitack": (ctx) => ({ pieces: studentEvents(ctx, wfPages(ctx), "Helitack") }),
  "EXP-W-saw-town-reached": (ctx) => ({
    pieces: ctx.wildfire.flatMap((p) => {
      const drawn: readonly string[] = WILDFIRE_PAGE_TABLE.find((r) => r.id === p.page)?.towns ?? [];
      if (drawn.length === 0) return [];
      return p.facts.runs.map((r) => piece(ctx, p.page, [r.startedSeq, r.endedSeq], r.run, r.outcome.townsBurned.filter((t) => drawn.includes(t))));
    }),
    limits: [
      lim(
        "towns drawn",
        "A run on a page with towns drawn (the page table's `towns`). `detail` lists the drawn towns the run's outcome reports burned; the outcome also reports towns of the preset that are not drawn (docs/completion/012-G5b.md section 4, a4p1), which are left out. That the student looked at the markers is not in the record.",
      ),
    ],
  }),
  "EXP-W-answered-opening": (ctx) => ({ pieces: entryPieces(ctx, "opening") }),
  "EXP-W-sign-picked": (ctx) => ({ pieces: entryPieces(ctx, "sign-pick", (e) => (e.kind === "sign-pick" ? [e.sibling] : [])) }),
};

const FLOOD_READERS: Readonly<Record<string, Reader>> = {
  "EXP-F-ran": (ctx) => ({ pieces: ctx.flood.flatMap((p) => p.facts.runs.map((r) => piece(ctx, p.page, [r.startedSeq, r.endedSeq], r.run))) }),
  "EXP-F-changed-one-setting": (ctx) => ({
    pieces: ctx.flood.flatMap((p) =>
      p.facts.coverage.oneSettingChanged.map((c) => {
        const r = p.facts.runs.find((x) => x.run === c.run)!;
        return piece(ctx, p.page, [r.startedSeq, r.endedSeq], r.run, [c.change.setting]);
      }),
    ),
    limits: [lim("one page", "Against the previous completed run on the same page (plan 011 F3 coverage.oneSettingChanged); runs on two pages are never one comparison (the owner's ruling 3 on G3).")],
  }),
  "EXP-F-repeated-setup": (ctx) => ({
    pieces: ctx.flood.flatMap((p) => p.facts.runs.filter((r) => r.repeatOfPrevious).map((r) => piece(ctx, p.page, [r.startedSeq, r.endedSeq], r.run))),
  }),
  "EXP-F-opened-graph": (ctx) => ({ pieces: floodConsulted(ctx, "graph-tab"), limits: [FLOOD_DISPLAY_AT_LOAD] }),
  "EXP-F-opened-gauge": (ctx) => ({ pieces: floodConsulted(ctx, "gauge-tab"), limits: [FLOOD_GAUGE_FROM_MAP] }),
  "EXP-F-moved-time-slider": (ctx) => ({ pieces: floodConsulted(ctx, "time-slider") }),
  "EXP-F-opened-map-layer": (ctx) => ({ pieces: floodConsulted(ctx, "map-layer"), limits: [FLOOD_DISPLAY_AT_LOAD] }),
  "EXP-F-placed-levee": (ctx) => ({ pieces: studentEvents(ctx, flPages(ctx), "LeveeAdded") }),
  // Plan 012 R1, the owner's ruling 9 of 2026-12-04 ("Yes, require a completed run with a
  // levee in place"). A completed run (flood's run lifecycle: SimulationStarted, then
  // SimulationEnded with reason ByItself; Restart or Reload abandons it, so it is never one)
  // whose levee set is not empty. The set is plan 011 decision D3's (facts/settings.ts
  // floodRunSettings): every levee in the run's Start payload (in place when it started,
  // whether or not removed later) plus every levee in the natural end's leveeWaterLevels
  // (in place when it ended, placed before or during the run). A levee added and removed
  // before the run started is in neither; nor is one added and removed during the run.
  "EXP-F-ran-with-levee": (ctx) => ({
    pieces: ctx.flood.flatMap((p) => p.facts.runs.filter((r) => r.settings.levees.length > 0).map((r) => piece(ctx, p.page, [r.startedSeq, r.endedSeq], r.run))),
    limits: [
      lim(
        "in place",
        "In place means in the run's Start payload or in its natural end's leveeWaterLevels (plan 011 decision D3). A levee added and removed within one run is in neither, and does not count; whether the student watched the run is not in the record.",
      ),
    ],
  }),
  "EXP-F-answered-opening": (ctx) => ({ pieces: entryPieces(ctx, "opening") }),
  // Plan 012 unit G7c (docs/completion/012-G7c.md). A completed run whose recorded time
  // course (plan 011 F7) holds a flooded hour (area above 1 acre) at or after the hour
  // the rain stopped. The stop hour is FLOOD_STORM_LENGTHS' `rainStopHour` for the
  // run's own storm length (docs/completion/012-G7b.md measured it: 24 + 24 x days).
  // `lastFloodedHour` is the last hour above 1 acre, so "some flooded hour >= stop" is
  // "lastFloodedHour >= stop". A run with no time course, or a storm length the table
  // does not hold, does not count. No clock, score or rank.
  "EXP-F-saw-flood-after-rain": (ctx) => ({
    pieces: ctx.flood.flatMap((p) =>
      p.facts.runs.flatMap((r) => {
        const tc = r.outcome.timeCourse;
        if (!tc.inRecord || tc.lastFloodedHour === null) return [];
        const stop = FLOOD_STORM_LENGTHS.find((l) => l.days === r.settings["storm-length"])?.rainStopHour;
        if (stop === undefined || tc.lastFloodedHour < stop) return [];
        return [piece(ctx, p.page, [r.startedSeq, r.endedSeq, tc.entrySeq], r.run, [`rain stopped at hour ${stop}`, `flooded until hour ${tc.lastFloodedHour}`], r.startedSeq)];
      }),
    ),
    limits: [
      lim(
        "watched",
        "The time course is written when a run reaches its natural end, so the run was past the stop hour; where the student looked is not in the record (docs/completion/012-G7b.md, Not verified). The stop hour is a table of measurements (FLOOD_STORM_LENGTHS), not a value the record holds; the storm length is the run's own recorded setting.",
      ),
    ],
  }),
};

function factOf(x: ClaimMapExperience, readers: Readonly<Record<string, Reader>>, ctx: Ctx): ExperienceFact {
  const read = readers[x.id];
  if (read) {
    const r = read(ctx);
    return { id: x.id, detectable: x.detectable, observable: true, pieces: r.pieces.sort((a, b) => a.seqs[0]! - b.seqs[0]!), limits: r.limits ?? [] };
  }
  const reason = x.never ?? (x.after ? `G4 marks it detectable after plan ${x.after.plan} ${x.after.unit}: ${x.after.what}` : "No fact reads it.");
  return { id: x.id, detectable: x.detectable, observable: false, reason, wouldBeDetectableBy: WOULD_BE_DETECTABLE_BY[x.id] ?? "Not established." };
}

export function deriveExperiences(entries0: readonly EvidenceEntry[], map: ClaimMap | null | undefined): ExperienceFacts | null {
  if (map === null || map === undefined) return null;
  const sim = recordSim(entries0);
  if (sim !== map.sim) throw new Error(`deriveExperiences: the record is of ${sim}, the claim map of ${map.sim}`);
  const entries = entries0.map(upgradeEntry);
  const known = pagesOf(map.sim);
  const order: string[] = [];
  for (const e of entries) if (e.kind === "student-event" && e.rung !== null && known.includes(e.rung) && !order.includes(e.rung)) order.push(e.rung);
  const eventsOf = (page: string) => entries.filter((e): e is StudentEventEntry => e.kind === "student-event" && e.rung === page);
  // Plan 019, unit A3: the readers are the claims reading set's that the map's curriculum names.
  const reading = readingOf(map.sim);
  const ctx: Ctx = {
    entries,
    bySeq: new Map(entries.map((e) => [e.seq, e])),
    wildfire:
      reading === "wildfire-fold"
        ? order.map((page) => {
            const facts = deriveFacts(entries, page);
            return { page, facts, state: deriveState(entries, facts, page), events: eventsOf(page) };
          })
        : [],
    flood: reading === "flood-fold" ? order.map((page) => ({ page, facts: deriveFloodFacts(entries, page), events: eventsOf(page) })) : [],
    lab: reading === "lab-fold" ? order.map((page) => ({ page, facts: deriveLabFacts(entries, page), events: eventsOf(page) })) : [],
    // Plan 023, unit EC7: the "er-fold" pages.
    er: reading === "er-fold" ? order.map((page) => ({ page, facts: deriveErFacts(entries, page), events: eventsOf(page) })) : [],
  };
  // Plan 023, unit EC7: the "er-fold" branch (was: `reading === "lab-fold" ? LAB_READERS : FLOOD_READERS`).
  const readers = reading === "wildfire-fold" ? WILDFIRE_READERS : reading === "lab-fold" ? LAB_READERS : reading === "er-fold" ? ER_READERS : FLOOD_READERS;
  return {
    sim: map.sim,
    pages: order,
    experiences: map.experiences.map((x) => factOf(x, readers, ctx)),
    skills: map.skills.map((x) => factOf(x, readers, ctx)),
  };
}

// Plan 016, unit L5: the Lab water model's experiences (dependencies-flood.json `labProposals.experiences`, PROPOSED),
// read from the Lab's facts fold (sims/lab/facts/fold.ts): completed spans, their settings, its seen-enough moments.
const labCompleted = (p: LabPage) => p.facts.spans.filter((s) => s.status === "completed" && s.endedSeq !== null).map((s) => ({ run: s.run, startedSeq: s.startedSeq, endedSeq: s.endedSeq! }));
const labMoment = (claim: string): Reader => (ctx) => ({
  pieces: (ctx.lab ?? []).flatMap((p) =>
    p.facts.moments.filter((m) => m.claim === claim).map((m) => piece(ctx, p.page, [m.startedSeq, m.courseSeq], m.run, [m.condition], m.startedSeq)),
  ),
  limits: [lim("read only with facts=1", "The moment is a read of the model's state the page writes only with facts=1 (plan 016 unit L4); without it no read is in the record.")],
});
const LAB_READERS: Readonly<Record<string, Reader>> = {
  "EXP-F-lab-ran": (ctx) => ({ pieces: (ctx.lab ?? []).flatMap((p) => labCompleted(p).map((r) => piece(ctx, p.page, [r.startedSeq, r.endedSeq], r.run))) }),
  "EXP-F-lab-changed-start-level": (ctx) => ({
    pieces: (ctx.lab ?? []).flatMap((p) => {
      const done = p.facts.spans.filter((s) => s.status === "completed");
      const out: ExperiencePiece[] = [];
      for (const [i, b] of done.entries()) {
        const a = done.slice(0, i).find((x) => x.settings.rainProbability === b.settings.rainProbability && x.settings.template !== null && b.settings.template !== null && x.settings.template !== b.settings.template);
        if (a) out.push(piece(ctx, p.page, [a.startedSeq, b.startedSeq], b.run, [`span ${a.run} against span ${b.run}`], b.startedSeq));
      }
      return out;
    }),
  }),
  "EXP-F-lab-followed-droplet": (ctx) => ({
    pieces: (ctx.lab ?? []).flatMap((p) =>
      p.events
        .filter((e) => e.name === "ButtonClicked" && e.actor === "student" && ((e.data ?? {}) as Record<string, unknown>).label === "Follow water droplet")
        .map((e) => piece(ctx, p.page, [e.seq], null)),
    ),
  }),
  "EXP-F-lab-saw-water-table-at-surface": labMoment("ST-F-034"),
  "EXP-F-lab-saw-pavement-standing": labMoment("ST-F-035"),
};

// Plan 023, unit EC7: Evolution Readiness's experiences, read from its facts fold (sims/evolution-readiness/facts/fold.ts).
// One so far, the closed runs (paused by the student, or completed); the curriculum's dependencies (unit EC5) name the
// rest, and their readers are added here as they are named.
const ER_READERS: Readonly<Record<string, Reader>> = {
  "EXP-E-ran": (ctx) => ({
    pieces: (ctx.er ?? []).flatMap((p) => p.facts.runs.filter((r) => r.closed && r.endedSeq !== null).map((r) => piece(ctx, p.page, [r.startedSeq, r.endedSeq!], r.run))),
  }),
};

// The readers, for the test that every experience G4 marks `today` has one.
// Plan 023, unit EC7: + ER_READERS (was: `[...Object.keys(WILDFIRE_READERS), ...Object.keys(FLOOD_READERS), ...Object.keys(LAB_READERS)]`).
export const EXPERIENCE_READER_IDS: readonly string[] = [...Object.keys(WILDFIRE_READERS), ...Object.keys(FLOOD_READERS), ...Object.keys(LAB_READERS), ...Object.keys(ER_READERS)];
