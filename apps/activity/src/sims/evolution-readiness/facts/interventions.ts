// Plan 025, unit RP9 (decision K10; K5): the student's inputs on one Evolution Readiness page, each classified. Pure: no
// page global, no clock. An intervention is recorded and classified; it never closes a run (K5).
//
// One entry per student input event, `{seq, name, run, tick, class}`; `seq` is the record entry's seq (as the fold
// identifies every event), `run` the run number it falls in (see `run` below), `tick` the event's own `tick` (null on a
// stream captured before plan 025). The five classes:
//  - `tool`:  an input that does not change the model: `ToolSelected`, `AgentInspected`, and the viewing controls
//             (ER_VIEW_CONTROLS: the graph and the highlight buttons; best guess RP9-1: they change what is shown, not the
//             model, K10's "selecting or using a tool that does not change the model");
//  - `steer`: steering an organism while the model runs: a `FieldPressed` while running (the hawk's strike) and a press
//             of an arrow (ER_ARROW_CONTROLS) while running;
//  - `setup`, `intervention`, `paused-change`: a model-changing input (`OrganismsAdded`, `OrganismsRemoved`,
//             `AgentCarried`, `ControlChanged` other than the above) in phase `setup`, `running`, `paused`.
// Not interventions (left out): `ModelStarted`, `ModelStopped`, `ModelReset`, `ModelLoaded`, `MessageShown`,
// `MessageClosed`; and the speed slider (`ControlChanged {id: "speed-slider"}`, a viewing fact).
//
// `FieldPressed` when not running (best guess RP9-2): left out. The shell logs it only for a press on the field that
// posted no other event (shell/log.js), so no tool or add mode was active and nothing was added, inspected or carried;
// outside a run nothing steers either, so the press changed nothing. Only a press while running is a strike (`steer`).
// An arrow press while not running is a model-changing control by phase (the rabbit's `move` still places it): `setup`
// or `paused-change`.
//
// The phase: the event's own `data.phase` when it is one of the three, else (a stream captured before plan 025) the
// phase the fold's own run rules (./runs.ts) give the page at that point: a load or a reset leaves it `setup`, a start
// makes it `running`, a stop (the student's or the model's) `paused`. The two agree on a stream that has `phase`.
//
// `run`: a `running` or `paused` input falls in the run open or last closed on the page (the fold's `runAt`); a `setup`
// input falls in the next run the page starts, unless a load or reset comes first (settings.ts: what the student does
// before Play is the run's); null when there is none.
import type { StudentEventEntry } from "@hazbot/contracts";
import type { ErRunSpan } from "./runs";

export const ER_INTERVENTION_CLASSES = ["tool", "steer", "setup", "intervention", "paused-change"] as const;
export type ErInterventionClass = (typeof ER_INTERVENTION_CLASSES)[number];
export type ErPhase = "setup" | "running" | "paused";

// The four arrow buttons of the rabbit models (shell/markup.js: `data-testid` up, left, right, down), logged as
// `ControlChanged {id}` (shell/log.js).
export const ER_ARROW_CONTROLS = ["up", "left", "right", "down"] as const;
// The speed slider: a viewing fact, not an intervention.
export const ER_SPEED_CONTROL = "speed-slider";
// Controls that change what is shown, not the model (best guess RP9-1).
export const ER_VIEW_CONTROLS = ["make-graph", "chart-visibility", "highlight-none", "highlight-small", "highlight-medium", "highlight-big"] as const;

export interface ErIntervention {
  readonly seq: number;
  readonly name: string;
  readonly run: number | null;
  readonly tick: number | null;
  readonly class: ErInterventionClass;
}

const PHASES: readonly string[] = ["setup", "running", "paused"];
const obj = (v: unknown): Record<string, unknown> => (typeof v === "object" && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
const has = (list: readonly string[], x: unknown): boolean => typeof x === "string" && list.includes(x);

// The class of one input by name, phase and (for a control) id; null when it is not an intervention.
export function classifyIntervention(name: string, data: unknown, phase: ErPhase): ErInterventionClass | null {
  const id = obj(data).id;
  switch (name) {
    case "ToolSelected":
    case "AgentInspected":
      return "tool";
    case "FieldPressed":
      return phase === "running" ? "steer" : null;
    case "ControlChanged":
      if (id === ER_SPEED_CONTROL) return null;
      if (has(ER_VIEW_CONTROLS, id)) return "tool";
      if (phase === "running" && has(ER_ARROW_CONTROLS, id)) return "steer";
      break;
    case "OrganismsAdded":
    case "OrganismsRemoved":
    case "AgentCarried":
      break;
    default:
      return null;
  }
  return phase === "setup" ? "setup" : phase === "running" ? "intervention" : "paused-change";
}

// The interventions of the page's events (the page's student events, in record order) with the page's run spans.
export function deriveInterventions(events: readonly StudentEventEntry[], spans: readonly ErRunSpan[]): ErIntervention[] {
  const out: ErIntervention[] = [];
  // The fold's own phase (used when an event carries none).
  let own: ErPhase = "setup";
  for (const e of events) {
    const d = obj(e.data);
    const given = typeof d.phase === "string" && PHASES.includes(d.phase) ? (d.phase as ErPhase) : null;
    const phase = given ?? own;
    const cls = classifyIntervention(e.name, e.data, phase);
    if (cls !== null) {
      const run =
        phase === "setup"
          ? (nextRunBeforeFresh(events, spans, e.seq) ?? null)
          : (spans.filter((r) => r.startedSeq < e.seq).at(-1)?.run ?? null);
      out.push({ seq: e.seq, name: e.name, run, tick: typeof d.tick === "number" ? d.tick : null, class: cls });
    }
    if (e.name === "ModelLoaded" || e.name === "ModelReset") own = "setup";
    else if (e.name === "ModelStarted") own = "running";
    else if (e.name === "ModelStopped" && own === "running") own = "paused";
  }
  return out;
}

// The run the page starts next after `seq`, unless a load or a reset comes before that start.
function nextRunBeforeFresh(events: readonly StudentEventEntry[], spans: readonly ErRunSpan[], seq: number): number | undefined {
  const next = spans.find((r) => r.startedSeq > seq);
  if (next === undefined) return undefined;
  const fresh = events.some((e) => (e.name === "ModelLoaded" || e.name === "ModelReset") && e.seq > seq && e.seq < next.startedSeq);
  return fresh ? undefined : next.run;
}

export const countInterventions = (xs: readonly ErIntervention[]): { readonly total: number; readonly byClass: Readonly<Record<ErInterventionClass, number>> } => ({
  total: xs.length,
  byClass: Object.fromEntries(ER_INTERVENTION_CLASSES.map((c) => [c, xs.filter((x) => x.class === c).length])) as Record<ErInterventionClass, number>,
});
