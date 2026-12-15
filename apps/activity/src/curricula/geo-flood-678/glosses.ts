// Plan 019, unit A7: flood's gloss table (K7) and its types, moved here VERBATIM from features/glosses.ts (which re-exports every name below, so its
// readers and tests are unchanged) so the flood curriculum can carry it as a member. Data only: this file imports
// nothing but contracts (curricula/geo-flood-678/index.ts's rule: sims/ may import it).

// ---- The table ---------------------------------------------------------------------------------------------------

// One line of a gloss: a W row's one string, one of its parts, or a part chosen by the triggering event's value.
export type GlossLine =
  | { readonly row: string }
  | { readonly row: string; readonly part: number }
  | { readonly row: string; readonly partByValue: { readonly [value: string]: number } }
  | { readonly row: string; readonly allParts: true };

// Plan 019, unit F3: `field` (optional, absent in every flood entry): the event's data must carry this key, and then
// `values` (if given), the line's `partByValue` and an anchor by value read that key's value instead of `value`. Wildfire
// logs one event name for several controls (ZoneUpdated with `moisture`, `vegetation` or `terrain`; WindUpdated with
// `speed` or `angle`), so the key says which control was used.
// Plan 020, unit FR2 (G-3 A, round 3; the F1 sheet docs/pedagogy/review/framing-flood-2026-12-09.md section 10, the
// invitations): `runEnded`, a page's invitation. It falls due at the student's run that ends by itself
// (`SimulationEnded`, reason `ByItself`) on the map `period` (the end's `outcome.activeTimePeriod`), on one of `pages`,
// when the record holds no run (`SimulationStarted` with `activeTimePeriod`) on the map `unlessRunOn` on that page. Once
// per page visit, as every gloss; never during a run (a run has just ended); it ends at the student's next act.
// Plan 031, unit G (G1) added `tour`, a TOUR-ONLY control gloss shown only by a page tour beside the ringed control.
// Plan 031, unit K (K1; the owner, 2026-12-15, verbatim in the plan's "Iteration 4": "Are they intended to be first-use
// notes? If so, let's return that functionality and not show them on tours."; docs/completion/031-K.md): REMOVED. Tours
// show captions only (features/tour-mount.ts no longer shows any gloss), and every approved gloss is a first-use gloss
// again (glosses=1), with an ordinary `event` trigger. Was: `| { readonly tour: true }` in the union below.
export type GlossWhen =
  | { readonly event: string; readonly values?: readonly string[]; readonly reason?: string; readonly field?: string }
  | { readonly seenFlooded: true }
  | { readonly runEnded: { readonly period: string; readonly unlessRunOn: string; readonly pages: readonly string[] } };

export interface GlossSpec {
  readonly id: string;
  readonly lines: readonly GlossLine[];
  // The anchor id, or one per event value (the gauge tabs).
  readonly anchor: string | { readonly [value: string]: string };
  readonly when: GlossWhen;
  // Plan 031, unit K (K1): other anchors of the same control, tried in order when `anchor` (a string) is not on screen
  // (features/glosses.ts mountGlosses). Evolution Readiness's seed and grass buttons carry different ids on different
  // incarnations (add-seeds, add-seeds-1, add-seeds-x). Absent in every flood, Lab and wildfire entry.
  readonly orAt?: readonly string[];
}

export const FLOOD_GLOSSES: readonly GlossSpec[] = [
  { id: "amount-of-rain", lines: [{ row: "W4-amount-of-rain" }], anchor: "rain-intensity", when: { event: "RainIntensityUpdated" } },
  { id: "extreme", lines: [{ row: "W4-extreme" }], anchor: "rain-intensity", when: { event: "RainIntensityUpdated", values: ["Ext"] } },
  { id: "storm-duration", lines: [{ row: "W4-storm-duration" }], anchor: "rain-duration", when: { event: "StormDurationUpdated" } },
  { id: "starting-water-level", lines: [{ row: "W4-starting-water-level" }], anchor: "starting-water-level", when: { event: "StartingWaterLevelUpdated" } },
  { id: "levee", lines: [{ row: "W4-levee-word" }, { row: "W4-levee-tool" }], anchor: "levees-button", when: { event: "AddRemoveLeveeModeEnabled" } },
  // Plan 019, unit W1m: W4-read-graph's words now show in their own place, the key under the graph (the owner's choice
  // b; flood's display mark, sims/flooding-model/marks.ts), so this gloss no longer carries them (was: lines
  // [{ row: "W4-read-graph" }, { row: "W4-flood-size" }], the place 018-W1 used while the key was not built).
  { id: "graph", lines: [{ row: "W4-flood-size" }], anchor: "graph-tab", when: { event: "SimulationStarted" } },
  { id: "graph-end", lines: [{ row: "W4-graph-hover" }], anchor: "graph-tab", when: { event: "SimulationEnded", reason: "ByItself" } },
  {
    id: "gauge",
    lines: [{ row: "W4-river-stage" }, { row: "W4-cross-section", allParts: true }],
    anchor: { gauge1: "gauge-1-tab", gauge2: "gauge-2-tab", gauge3: "gauge-3-tab" },
    when: { event: "SidePanelTabChanged", values: ["gauge1", "gauge2", "gauge3"] },
  },
  { id: "topographic", lines: [{ row: "W4-topographic" }], anchor: "maps-tab", when: { event: "MapLayerChanged", values: ["topo"] } },
  { id: "permeability", lines: [{ row: "W12-permeability" }], anchor: "maps-tab", when: { event: "MapLayerChanged", values: ["permeability"] } },
  {
    id: "map-title",
    lines: [{ row: "W4-map-title", partByValue: { past: 0, present: 1, future: 2 } }, { row: "W4-map-title", part: 3 }],
    anchor: "maps-tab",
    when: { event: "TimePeriodChanged", values: ["past", "present", "future"] },
  },
  { id: "floodplain", lines: [{ row: "W10-floodplain" }], anchor: "side-panel", when: { seenFlooded: true } },
  // Plan 020, unit FR2 (G-3 A): the invitations, each an approved W-FR row (FLOOD_FRAMING_WORDS), beside the Maps tab,
  // where the time-period buttons are drawn (since plan 020 PA2). I-a3p4 (CG-03): after a present-map run, the Past
  // line. I-a5p4: a5p4 is retired into a5p5 (plan 020 PA3), so on a5p5, after a future-map run, the Present line.
  { id: "invite-past", lines: [{ row: "W-FR-a3p4-aff-1" }], anchor: "maps-tab", when: { runEnded: { period: "present", unlessRunOn: "past", pages: ["a3p4"] } } },
  { id: "invite-present", lines: [{ row: "W-FR-a5p4-aff-1" }], anchor: "maps-tab", when: { runEnded: { period: "future", unlessRunOn: "present", pages: ["a5p5"] } } },
  // Plan 031, unit G (G1; the owner's round-12 answers, 2026-12-15, docs/pedagogy/review/answers-2026-12-15-round-12/
  // responses.json, rows W3-gloss-flood-*): glosses for the flood page tours' stops that had none, each line an approved
  // W4-tour-* row (the owner's edit, exactly). Unit G made them tour-only.
  // Plan 031, unit K (K1; docs/completion/031-K.md): first-use glosses now, each at its control's student act, the event
  // flood logs for it: the Maps tab's SidePanelTabChanged "maps" (engine/external/flood-triggers.ts: "tab-shown ... maps"),
  // the time slider's TimeSliderChanged, Start's SimulationStarted. SimulationStarted also brings the `graph` gloss
  // above (at the graph tab): features/glosses.ts shows one control's glosses per act, in table order, so the graph
  // gloss shows at a visit's first Start and the Start gloss at its second (both once per visit, as every gloss).
  // NOT SHOWN (rows kept approved in scaffold-wording-flood.json `tourGlosses`): W4-tour-question (anchor
  // page:question), W4-tour-notebook (page:notebook) and W4-tour-lab-tabs (model-tab:lab:a2p5 / a3p2). They stand on
  // page anchors (features/page-anchors.ts), not the simulation's, which the first-use glosses cannot place (they look
  // anchors up through the simulation's bridge), and the question band and the notebook log no student act at all; the
  // Lab tabs log ModelShown, but as the Lab's frame replaces flood's. Giving them a first use would be new behaviour.
  // Was (unit G): seven entries, `when: { tour: true }`, three of them on those page anchors.
  { id: "tour-maps", lines: [{ row: "W4-tour-maps" }], anchor: "maps-tab", when: { event: "SidePanelTabChanged", values: ["maps"] } },
  { id: "tour-time-slider", lines: [{ row: "W4-tour-time-slider" }], anchor: "time-slider", when: { event: "TimeSliderChanged" } },
  { id: "tour-start", lines: [{ row: "W4-tour-start" }], anchor: "start-stop-button", when: { event: "SimulationStarted" } },
];

// Plan 031, unit Q (Q2(b); docs/completion/031-Q.md): the three approved round-12 gloss rows unit K could not show as
// first-use glosses (their controls are page anchors with no student act; see the NOT SHOWN note above), given to the page
// tour as the words of those controls at their FIRST tour encounter (features/tour-words.ts). They were approved as the
// words for exactly these tour stops (unit G showed them there); unit Q shows them at a first encounter only, as the
// caption. Each row is checked approved in FLOOD_TOUR_GLOSS_WORDS (features/tour-words.test.ts). A reading of Q2(b), not
// the owner's words: listed for the owner in docs/completion/031-Q-rows.json (row Q-tour-only-glosses).
export const FLOOD_TOUR_ONLY_WORDS: readonly { readonly anchor: string; readonly row: string }[] = [
  { anchor: "page:question", row: "W4-tour-question" },
  { anchor: "page:notebook", row: "W4-tour-notebook" },
  { anchor: "model-tab:lab:a2p5", row: "W4-tour-lab-tabs" },
  { anchor: "model-tab:lab:a3p2", row: "W4-tour-lab-tabs" },
];

// Plan 031, unit G (G1; the owner's round-12 answer W3-gloss-lab: c1, "Yes, the Lab gets glosses for these three
// controls (reverses plan 016 OL11 for them)"): the Lab face's `glosses` member, for its three tour-stop controls only.
// Rows W4-tour-lab-* (flood's wording table: the Lab face's wording is flood's), the owner's edits exactly.
// Plan 031, unit K (K1; docs/completion/031-K.md): first-use glosses (glosses=1, now in the Lab's profile), each at the
// act the Lab logs for its control (contracts LAB_STUDENT_ACTS; each Lab page has one menu and one slider): the
// Starting Water Level menu's PulldownChanged, the rain slider's SliderChanged, Start's StartedModel. Was: tour-only.
export const LAB_GLOSSES: readonly GlossSpec[] = [
  { id: "tour-lab-water", lines: [{ row: "W4-tour-lab-water" }], anchor: "template-pulldown", when: { event: "PulldownChanged" } },
  { id: "tour-lab-rain", lines: [{ row: "W4-tour-lab-rain" }], anchor: "rain-slider", when: { event: "SliderChanged" } },
  { id: "tour-lab-start", lines: [{ row: "W4-tour-lab-start" }], anchor: "start-pause", when: { event: "StartedModel" } },
];
