// Plan 016, unit L4 (section 6b.3, S8): the Lab water model's facts, as plain data. Types and constant tables only.
//
// What the Lab model showed is read from its own state (docs/completion/016-L0.md, "What is readable without a
// patch"): the water page's `window.APP` (`anim.ticks`, `template`, `patches` with a `type` each, `rain` with every water
// agent's x and y), through two same-origin frames. The reader is sim-host's `readLabWorld`
// (packages/sim-host/src/sims/lab/read.ts), the method `READ_SATURATION` and `READ_STATE` of
// apps/activity/e2e/lab-measure.spec.ts (L0) measured. One read gives a `LabStateRead`; the activity writes it into the
// record as a `time-course` entry with `sim: "lab"` (evidence.ts `LabTimeCourseEntry`) at a Stop, a Reset and the first
// read at which a seen-enough condition holds.
//
// No field is a score, a level or a verdict: ticks, a template's file, counts of patch columns or water agents, a y.

// The read points of a Lab time-course entry (evidence.ts `LabTimeCourseEntry.readAt`), each naming the student-event
// the read is tied to (`endedSeq`):
//  - "pause": read at the student's Stop (`StoppedModel` while a span is open); the model is stopped, so the read is
//    exact;
//  - "cut": at Reset or a template change (`ReloadedModel` closing an open span); the model's frame is being replaced,
//    so the read is the page's LAST periodic read of the span, kept until then (it may lag the cut);
//  - "moment": the first periodic read of a span (while it runs) at which a seen-enough condition holds; `endedSeq`
//    names the `StartedModel` that opened or last resumed the span.
export const LAB_READ_POINTS = ["pause", "cut", "moment"] as const;
export type LabReadPoint = (typeof LAB_READ_POINTS)[number];

// The reading method and the entry's bounds (L0's measurement, lab-measure.spec.ts):
//  - a column's surface is its top non-sky patch;
//  - on a water-table template (a2p5), a BANK column is one whose surface is at or above y `bankSurfaceAtOrAbove`
//    (-17 and -18 in all three templates; 253 columns), the RIVER the columns whose surface is at or below
//    `riverSurfaceAtOrBelow` (the valley's bed); a bank column is SATURATED when its surface patch and the
//    `saturatedDepth - 1` ground patches below it all hold a water agent, and has STANDING water when, on top of that,
//    the sky patch above its surface holds one; the river's top y is the median, over river columns, of the top of the
//    unbroken water run that starts just above the bed (the bed's own y when the run is empty);
//  - on the permeability template (a3p2), the FARM is the columns whose surface patch is `farmSurface`, the PAVEMENT
//    those whose surface is `pavementSurface`; standing water on each is the number of water agents in a sky patch no
//    more than `standingAbove` patches above its column's surface;
//  - a water agent is at the patch of its rounded x and y;
//  - (plan 019 unit G4) on a water-table template, BANK RAIN IN THE RIVER is the number of water agents that the reader
//    first saw (at a read after its first read of that model) in a bank column, and that are now in a sky patch of a
//    column whose surface is below y `bankSurfaceAtOrAbove` (the valley) at or below the river's top y. The column of
//    first sight stands for the column the drop landed on: rain falls straight down (water-model.coffee
//    `moveFallingWater` prefers the patch below) and moves slowly in the ground, and the reader reads once a second while
//    the model runs. The agents present at the reader's first read of a model (the template's water, and any rain
//    already falling) are never counted. Measured per tick by apps/activity/e2e/lab-bank-rain-measure.spec.ts
//    (docs/completion/019-G4.md): at rain 0.5, bank-landed water first in the river at ticks 122 to 305 at every
//    starting level.
export const LAB_TIME_COURSE_FORMAT = {
  sim: "lab",
  bankSurfaceAtOrAbove: -20,
  riverSurfaceAtOrBelow: -45,
  saturatedDepth: 4,
  farmSurface: "soil",
  pavementSurface: "rock4",
  standingAbove: 3,
  // The most bytes one entry may take as JSON (its fields are a handful of numbers and one template path).
  maxEntryBytes: 1_000,
} as const;

// The templates (the model's `APP.template`, as the shell logs it).
export const LAB_TEMPLATE_HIGH = "state/low-res/water-table-high.json";

// One read of the model's state. The fields of the template not loaded are null (no bank or river on the
// permeability template; no farm or pavement on a water-table template); `template` is null when the model's template
// is neither (then every count is null).
export interface LabStateRead {
  // The model's own clock (`APP.anim.ticks`; 61 a model month, 732 a model year).
  readonly ticks: number;
  // `APP.template`, the file loaded.
  readonly template: string | null;
  readonly bankColumns: number | null;
  readonly saturatedBankColumns: number | null;
  readonly standingBankColumns: number | null;
  readonly riverTopY: number | null;
  readonly farmStanding: number | null;
  readonly pavementStanding: number | null;
  // Plan 019 unit G4: bank rain in the river (LAB_TIME_COURSE_FORMAT's rules); null on the permeability template, and
  // in a read made without the reader's memory of earlier reads (a world read alone, `readLabWorld` with no `tracked`).
  readonly bankRainInRiver: number | null;
}

// The keys of a read, in the entry's order (after the entry's own keys).
// Plan 019 unit G4: + "bankRainInRiver" (last). A Lab entry written before G4 has no such key; evidence/time-course.ts
// accepts its absence (an older entry) and the fold reads it as null.
export const LAB_READ_KEYS = ["ticks", "template", "bankColumns", "saturatedBankColumns", "standingBankColumns", "riverTopY", "farmStanding", "pavementStanding", "bankRainInRiver"] as const;

// ---- Seen-enough (plan 016 6b.6 OL6, best guess, proceeding; not student-facing; the owner may revise) ------------------
//
// A condition holds at ONE read (no comparison across reads or spans):
//  - "water-table-at-surface" (ST-F-034, the condition the flood claim map already names for it): on page a2p5, at the
//    High starting water level (`LAB_TEMPLATE_HIGH`), the read has standing water on at least one bank column. L0 run
//    `lab5` at High, rain 0.5: first at ticks 1,037 to 1,098 (model months 17 to 18).
//    ST-F-044 (plan 019 G4, the owner's P1 (a)) reuses it on a2p5.
//  - "bank-rain-in-river" (ST-F-043; plan 019 unit G4, the owner's P2 (a), drafted by G4 as the measuring unit): on page
//    a2p5, at any starting level, the read has at least one water agent of bank rain in the river (`bankRainInRiver`
//    above 0): rain that landed on the land beside the river has reached the river. G4's measurement (rain 0.5, read
//    per tick, 11 runs over two sessions): first at ticks 183 to 305 (Low), 183 to 244 (Medium), 122 to 183 (High),
//    model months 2 to 5.
//  - "pavement-standing-over-farm" (ST-F-035): on page a3p2, the read has more water standing on the pavement than on the
//    farm. L0 run `lab3`: pavement 170 against farm 33 at tick 295 (rain 0.5, in the first rain season).
export type LabSeenEnoughCondition = "water-table-at-surface" | "pavement-standing-over-farm" | "bank-rain-in-river";

export interface LabSeenEnoughRule {
  readonly claim: string;
  readonly condition: LabSeenEnoughCondition;
  readonly page: string;
}

export const LAB_SEEN_ENOUGH_RULES: readonly LabSeenEnoughRule[] = [
  { claim: "ST-F-034", condition: "water-table-at-surface", page: "a2p5" },
  { claim: "ST-F-035", condition: "pavement-standing-over-farm", page: "a3p2" },
  // Plan 019 unit G4 (the owner's P1 (a), 2026-12-08; docs/completion/019-G4.md): ST-F-044 reuses ST-F-034's moment,
  // the ground full to its top beside the river; no new reader.
  { claim: "ST-F-044", condition: "water-table-at-surface", page: "a2p5" },
  // Plan 019 unit G4 (the owner's P2 (a), 2026-12-08): ST-F-043's moment, drafted by G4 from its measurement.
  { claim: "ST-F-043", condition: "bank-rain-in-river", page: "a2p5" },
];

// ---- Per-run readers for the arc (plan 030 LB; docs/completion/030-LB.md; not student-facing; no wording) --------------
//
// The arc (plan 030 Part C; the owner's C-lab-pages = stage-2; its adapt point R-adapt, for which this was built, retired
// in plan 031 M2; R-author still reads it) needs to know which statements ONE
// Lab run (an observation span) showed. The four seen-enough rules above are read per span for that (a span showed a
// rule's claim when one of its reads meets the rule's condition: the same single-read conditions the ordinary card's
// moment uses, but per span, not only the first on the page). The fifth Lab statement, ST-F-010 (misconception), has an
// approved Lab reveal that is a comparison of two runs (reveal-lab.json: vary the starting water level low against
// high, hold the rain, read the banks; minimumRuns 2). Its reader, built in LB (a reading the owner is asked to
// confirm, row LB-010-pair in docs/completion/030-LB-rows.json):
//  - a span at `low` and an EARLIER span of the same page at `high`, or the other way round, both with the same
//    `rainProbability` at their opening Start (not null);
//  - the High span has a read with standing water on a bank column (`water-table-at-surface`'s measure,
//    standingBankColumns above 0) at model ticks t, and the Low span has a read at ticks t or later with NO standing
//    water on any bank column (standingBankColumns exactly 0): with the same rain and at least as long, the run that
//    started wetter brought water to the surface and the drier one did not;
//  - the LATER-started span of the pair is the run that showed it.
export const LAB_TEMPLATE_LOW = "state/low-res/water-table-low.json";
export interface LabStartLevelPairReader {
  readonly claim: string;
  readonly page: string;
  readonly low: string;
  readonly high: string;
}
export const LAB_START_LEVEL_PAIR: LabStartLevelPairReader = { claim: "ST-F-010", page: "a2p5", low: LAB_TEMPLATE_LOW, high: LAB_TEMPLATE_HIGH };

// How a moment was found (plan 018 F2's shape, `how`): from a read of the model's state.
export const LAB_SEEN_ENOUGH_HOW = "state-read";

// The first read (in the record) at which a claim's condition held, on the page. Shape copied from plan 018 F2
// (`{claim, condition, run, at, how}`): `run` is the span's number among the page's spans in the record (1-based, in
// order of opening), `at` the read's model ticks.
export interface LabSeenEnoughMoment {
  readonly claim: string;
  readonly condition: LabSeenEnoughCondition;
  readonly run: number;
  readonly at: number;
  readonly how: typeof LAB_SEEN_ENOUGH_HOW;
  // The span's opening `StartedModel`, the read's `time-course` entry, and the entry's read point.
  readonly startedSeq: number;
  readonly courseSeq: number;
  readonly readAt: LabReadPoint;
}

// One read in the record, as the fold gives it.
export interface LabFactsRead extends LabStateRead {
  readonly courseSeq: number;
  readonly endedSeq: number;
  readonly readAt: LabReadPoint;
}

// One observation span on the page (the Lab's run lifecycle: plan 016 L1).
export interface LabFactsSpan {
  readonly run: number;
  readonly startedSeq: number;
  // The entry that closed it (`ReloadedModel`, or the `session` that abandoned it); null while it is open.
  readonly endedSeq: number | null;
  readonly status: "open" | "completed" | "abandoned";
  // The setup of the `StartedModel` that opened it (the Lab's runData, `readSetup`).
  readonly settings: { readonly rainProbability: number | null; readonly template: string | null };
  readonly reads: readonly LabFactsRead[];
}

// The Lab's facts of one page (`labFacts.fold(entries, page)`).
export interface LabFacts {
  readonly sim: "lab";
  readonly page: string;
  readonly spans: readonly LabFactsSpan[];
  readonly moments: readonly LabSeenEnoughMoment[];
}
