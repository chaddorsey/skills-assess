// The script source on the surface (plan Unit 11): an authored script, parsed
// and validated before anything moves, issuing actions only through the
// dispatcher. Opt-in by URL for now — `?script=fixture-cross` runs milestone
// M1's script; with no parameter the surface runs no script (onboarding
// choreography is Unit 15).
//
// Plan 004, unit S6: the scripts are the page's simulation's (`scripts`
// member); a name it does not have is a stated error. A script that waits on
// a predicate (`wait for`, `on`, or a `hold`) is refused whole, before
// anything moves, when the simulation has no `predicates` member (K7).
import type { SimAdapter, StreamEvent } from "@hazbot/contracts";
import type { Dispatcher } from "../actions/dispatcher";
import { parseScript, type SimpleStep, type Step } from "../sources/script/language";
import { runScript, type ScriptRun } from "../sources/script/runner";

export interface ScriptFeature {
  // The running script, or null when none was asked for or it failed to parse.
  readonly run: ScriptRun | null;
  readonly name: string | null;
  readonly errors: readonly { line: number; message: string }[];
}

// The lines of a script that need the simulation's predicates, and why.
function predicateUses(steps: readonly Step[]): { line: number; what: string }[] {
  const simple = (s: SimpleStep): { line: number; what: string }[] => {
    if (s.kind === "waitFor") return [{ line: s.line, what: `waits for ${s.predicate}` }];
    if (s.kind === "action" && s.action.type === "hold") return [{ line: s.line, what: `holds until ${s.action.until}` }];
    return [];
  };
  return steps.flatMap((s) =>
    s.kind === "on" ? [{ line: s.line, what: `runs on ${s.predicate}` }, ...s.steps.flatMap(simple)] : simple(s),
  );
}

export function mountScript(
  dispatcher: Dispatcher,
  stream: { subscribe(listener: (event: StreamEvent) => void): () => void },
  sim: Pick<SimAdapter, "key" | "scripts" | "predicates">,
  search: string = window.location.search,
): ScriptFeature {
  const name = new URLSearchParams(search).get("script");
  if (name === null) return { run: null, name: null, errors: [] };
  const scripts = sim.scripts ?? {};
  const text = Object.hasOwn(scripts, name) ? scripts[name] : undefined;
  if (text === undefined) {
    const known = Object.keys(scripts);
    return {
      run: null,
      name,
      errors: [{ line: 0, message: `no script is named "${name}" for the simulation "${sim.key}" (known: ${known.length > 0 ? known.join(", ") : "none"})` }],
    };
  }
  const parsed = parseScript(text, "vocabulary" in sim ? (sim as SimAdapter).vocabulary : undefined);
  if (!parsed.ok) {
    console.warn(`script ${name} did not parse; nothing was run`, parsed.errors);
    return { run: null, name, errors: parsed.errors.map((e) => ({ line: e.line, message: e.message })) };
  }
  if (sim.predicates === undefined) {
    const uses = predicateUses(parsed.script.steps);
    if (uses.length > 0) {
      const errors = uses.map((u) => ({
        line: u.line,
        message: `the script ${u.what}, and the simulation "${sim.key}" has no predicates capability`,
      }));
      console.warn(`script ${name} needs predicates; nothing was run`, errors);
      return { run: null, name, errors };
    }
  }
  const run = runScript(parsed.script, {
    dispatch: (request) => dispatcher.dispatch(request),
    stream,
    cancelOwner: (owner) => dispatcher.cancelOwner(owner),
  });
  return { run, name, errors: [] };
}
