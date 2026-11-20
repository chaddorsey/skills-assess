// The script source on the surface (plan Unit 11): an authored script, parsed
// and validated before anything moves, issuing actions only through the
// dispatcher. Opt-in by URL for now — `?script=fixture-cross` runs milestone
// M1's script; with no parameter the surface runs no script (onboarding
// choreography is Unit 15).
import type { StreamEvent } from "@hazbot/contracts";
import type { Dispatcher } from "../actions/dispatcher";
import { parseScript } from "../sources/script/language";
import { runScript, type ScriptRun } from "../sources/script/runner";
import fixtureCross from "../scripts/fixture-cross.hazbot?raw";

const SCRIPTS: { readonly [name: string]: string } = { "fixture-cross": fixtureCross };

export interface ScriptFeature {
  // The running script, or null when none was asked for or it failed to parse.
  readonly run: ScriptRun | null;
  readonly name: string | null;
  readonly errors: readonly { line: number; message: string }[];
}

export function mountScript(
  dispatcher: Dispatcher,
  stream: { subscribe(listener: (event: StreamEvent) => void): () => void },
  search: string = window.location.search,
): ScriptFeature {
  const name = new URLSearchParams(search).get("script");
  if (name === null) return { run: null, name: null, errors: [] };
  const text = SCRIPTS[name];
  if (text === undefined) {
    return { run: null, name, errors: [{ line: 0, message: `no script is named "${name}"` }] };
  }
  const parsed = parseScript(text);
  if (!parsed.ok) {
    console.warn(`script ${name} did not parse; nothing was run`, parsed.errors);
    return { run: null, name, errors: parsed.errors.map((e) => ({ line: e.line, message: e.message })) };
  }
  const run = runScript(parsed.script, {
    dispatch: (request) => dispatcher.dispatch(request),
    stream,
    cancelOwner: (owner) => dispatcher.cancelOwner(owner),
  });
  return { run, name, errors: [] };
}
