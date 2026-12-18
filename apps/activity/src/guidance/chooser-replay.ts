// Plan 033, unit R1 (docs/completion/033-R1.md): one ARM of the comparison, replayed on a frozen investigation. A
// fixture (fixtures/guidance/<id>.json) is run through the real reader, menu and coordinator, with a memory journal and
// a clock taken from the entries' own stamps, once per arm:
//   local    the local selector owns every decision (exactly as guidance/replay.ts replays it);
//   chooser  `guidance=chooser`: at each boundary the menu is built, and when it holds more than `wait` the stand-in
//            is asked with `{ state, menu }`; its answer is checked and journalled by the coordinator itself.
// What comes out is a RECORDING: for each decision step, what was on offer, what was chosen, and the intended act of
// each (beside, never sent). Nothing is dispatched; there is no dispatcher. The page is taken to hold every target
// (a frozen moment has no page to look at), and Hazbot to be able to gesture.
import { INTERACTION_SCHEMA, type DecisionCode, type GuidanceSession, type JournalHeader } from "@hazbot/contracts";
import { floodReading } from "./adapters/flood";
import { wildfireReading } from "./adapters/wildfire";
import { GUIDANCE_CATALOG_DIGEST } from "./catalog";
import type { ChooseRequest } from "./chooser";
import { createCoordinator, type AdvisorAnswer } from "./coordinator";
import { createMemorySink } from "./journal";
import { catalogOption } from "./menu";
import { resolveGuidance } from "./mode";
import { sessionFor, type ReplayFixture } from "./replay";
import type { TargetPorts } from "./targets";

export const RECORDING_SCHEMA = "chooser.recording.v1";
export interface ArmOption {
  readonly move: string;
  readonly form: string;
  // The intended act (an NTO code) or null. Journal-side: a chooser never saw it.
  readonly act: string | null;
}
export interface ArmStep {
  readonly label: string;
  readonly boundary: string;
  // Whether a chooser was asked at this step (always false in the local arm).
  readonly asked: boolean;
  readonly menu: readonly ArmOption[];
  readonly code: DecisionCode;
  // What was chosen: a move id, or `wait`; `none` when the answer was invalid or failed.
  readonly move: string;
  readonly form: string;
  readonly act: string | null;
  readonly reason: string | null;
  // The provider's request ID and HTTP status, when a live stand-in answered.
  readonly requestId?: string | null;
  readonly status?: number | null;
}
export interface ArmRecording {
  readonly schema: typeof RECORDING_SCHEMA;
  readonly fixture: string;
  readonly synthetic: true;
  // `local`, `scripted`, or `openai-<pinned model id>`. Never the partner.
  readonly arm: string;
  readonly steps: readonly ArmStep[];
  readonly reservations: number;
}
export type ArmAnswer = AdvisorAnswer & { readonly requestId?: string | null; readonly status?: number | null };

const EVERYTHING_THERE: TargetPorts = { anchor: () => true, element: () => true, graphLine: () => true };
const formOf = (move: string, sim: string): string => (move === "wait" ? "wait" : (catalogOption(move, sim)?.entry.form ?? "gesture"));
const chosen = (code: DecisionCode): string => (code.startsWith("pick:") ? code.slice(5) : code.startsWith("wait:") ? "wait" : "none");

export async function replayArm(f: ReplayFixture, arm: string, answer: ((label: string, request: ChooseRequest) => Promise<ArmAnswer>) | null): Promise<ArmRecording> {
  const local = answer === null;
  const session: GuidanceSession = local ? sessionFor("local") : { ...resolveGuidance("?guidance=chooser").session, catalogDigest: GUIDANCE_CATALOG_DIGEST };
  const header: JournalHeader = { schema: INTERACTION_SCHEMA, generation: "gen-replay", visit: "visit-1", build: "replay", sim: f.sim, task: f.page, session, clock: "fake", observation: { renderCallbacks: "none" } };
  const sink = createMemorySink(header);
  const adapter = f.sim === "wildfire-model" ? wildfireReading : floodReading;
  const coordinator = createCoordinator({
    sink,
    session,
    adapter,
    page: f.page,
    capabilities: f.capabilities,
    ...(f.drafts === true ? { drafts: true } : {}),
    ...((f.capabilities.family ?? []).length > 0 ? { family: true } : {}),
    ...(local ? {} : { chooser: { targets: () => EVERYTHING_THERE, hazbot: true } }),
  });
  const t0 = f.entries[0]?.at ?? 0;
  const steps: ArmStep[] = [];
  for (const s of f.steps) {
    const prefix = f.entries.filter((e) => e.seq <= s.throughSeq);
    const input = { prefix, ui: s.ui, goal: s.goal, elapsedMs: (prefix.at(-1)?.at ?? t0) - t0 };
    if (s.phase === "recheck") {
      // The local arm's reservation of what it picked. A chooser's decision was rechecked when its answer came.
      if (local) coordinator.recheck(input);
      continue;
    }
    const r = coordinator.decide(input);
    const boundary = r.reading.boundary.kind;
    if (local) {
      const menu = r.decision.offer.offered.map((x) => ({ move: x.move, form: formOf(x.move, f.sim), act: x.nto }));
      const move = chosen(r.code);
      steps.push({ label: s.label, boundary, asked: false, menu, code: r.code, move, form: formOf(move, f.sim), act: r.code.startsWith("pick:") ? r.decision.nto : null, reason: null });
      continue;
    }
    const pending = coordinator.pending();
    if (r.code !== "route:advisor" || !r.request || !pending?.menu) {
      // Nobody was asked: the hard checks failed, the menu held `wait` alone, or this state was already decided on.
      const move = chosen(r.code);
      steps.push({ label: s.label, boundary, asked: false, menu: [{ move: "wait", form: "wait", act: null }], code: r.code, move, form: formOf(move === "none" ? "wait" : move, f.sim), act: null, reason: null });
      continue;
    }
    const built = pending.menu;
    const menu = built.menu.options.map((o, i) => ({ move: o.move, form: o.form, act: built.intended[i] ?? null }));
    const a = await answer(s.label, r.request);
    const checked = coordinator.recheck(input, undefined, a);
    const code: DecisionCode = checked?.code ?? "advisor:failed";
    const move = chosen(code);
    steps.push({
      label: s.label,
      boundary,
      asked: true,
      menu,
      code,
      move,
      form: move === "none" ? "none" : formOf(move, f.sim),
      act: menu.find((m) => m.move === move)?.act ?? null,
      reason: a.outcome === "choice" && code !== "advisor:invalid" ? a.reason : null,
      ...(a.requestId !== undefined ? { requestId: a.requestId } : {}),
      ...(a.status !== undefined ? { status: a.status } : {}),
    });
  }
  return { schema: RECORDING_SCHEMA, fixture: f.id, synthetic: true, arm, steps, reservations: coordinator.reservations() };
}
export const recordingJson = (r: ArmRecording): string => JSON.stringify(r, null, 2) + "\n";
