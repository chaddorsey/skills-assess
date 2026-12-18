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
//
// Plan 008, unit A5 (amendment 8): a script's `wait for` and `on` may also
// name a page predicate (PAGE_PREDICATE_NAMES), on every simulation; those
// need no simulation predicates. `family.signPicked` comes true on each pick
// of a sign by the student (the family's `onPick`, features/family.ts). A
// script that names it on a page without `?family=` is refused whole, before
// anything moves, with a reason naming it. If the page has a family and it
// fails to load, a running script that names it is cancelled and the reason
// is added to `errors` (its family actions are refused too, by the
// dispatcher: "this page's family could not be loaded: …").
//
// The owl (docs/completion/034-OWL.md): `owl.answered` comes true each time the student sends a response to the
// question the owl holds (the owl's `onResponse`, features/owl.ts). A script that names it on a page without `?owl=1`
// is refused whole, before anything moves, with a reason naming it; an owl that fails to load cancels such a script,
// as a family that fails to load does.
import type { PagePredicateName, SimAdapter, StreamEvent } from "@hazbot/contracts";
import type { Dispatcher } from "../actions/dispatcher";
import type { PageFamily } from "./actions";
import { isPagePredicate, parseScript, type ScriptPredicateName, type SimpleStep, type Step } from "../sources/script/language";
import { runScript, type PagePredicatePort, type ScriptRun } from "../sources/script/runner";
import { pageSearch } from "../defaults";

export interface ScriptFeature {
  // The running script, or null when none was asked for or it failed to parse.
  readonly run: ScriptRun | null;
  readonly name: string | null;
  readonly errors: readonly { line: number; message: string }[];
}

interface PredicateUse { line: number; what: string; predicate: ScriptPredicateName }

// The lines of a script that wait on a predicate, and why.
function allPredicateUses(steps: readonly Step[]): PredicateUse[] {
  const simple = (s: SimpleStep): PredicateUse[] => {
    if (s.kind === "waitFor") return [{ line: s.line, what: `waits for ${s.predicate}`, predicate: s.predicate }];
    if (s.kind === "action" && s.action.type === "hold") return [{ line: s.line, what: `holds until ${s.action.until}`, predicate: s.action.until }];
    return [];
  };
  return steps.flatMap((s) =>
    s.kind === "on" ? [{ line: s.line, what: `runs on ${s.predicate}`, predicate: s.predicate }, ...s.steps.flatMap(simple)] : simple(s),
  );
}
// The lines that need the simulation's predicates (not the page's).
const predicateUses = (steps: readonly Step[]) => allPredicateUses(steps).filter((u) => !isPagePredicate(u.predicate));
// The lines that need the page's family (`family.signPicked`).
const familyUses = (steps: readonly Step[]) => allPredicateUses(steps).filter((u) => u.predicate === "family.signPicked");

// The lines that need the page's owl (`owl.answered`).
const owlUses = (steps: readonly Step[]) => allPredicateUses(steps).filter((u) => u.predicate === "owl.answered");

// The page's owl, as a script needs it: its responses, once it has loaded (main.ts builds it only with `owl=1`).
export interface PageOwl {
  readonly loading: Promise<{ onResponse(listener: () => void): () => void }>;
}

// A page predicate fed by something that is still loading: subscribed once it is there.
function whenLoaded<T>(loading: Promise<T>, hook: (loaded: T, listener: () => void) => () => void, listener: () => void): () => void {
  let unsub: (() => void) | null = null;
  let gone = false;
  loading.then(
    (loaded) => {
      if (!gone) unsub = hook(loaded, listener);
    },
    () => {},
  );
  return () => {
    gone = true;
    unsub?.();
  };
}

// `family.signPicked` from the family's pick hook and `owl.answered` from the owl's response hook, each once loaded.
function pagePredicates(family: Pick<PageFamily, "loading"> | undefined, owl: PageOwl | undefined): PagePredicatePort {
  return {
    subscribe(predicate: PagePredicateName, listener: () => void) {
      if (predicate === "family.signPicked" && family) return whenLoaded(family.loading, (f, l) => f.onPick(() => l()), listener);
      if (predicate === "owl.answered" && owl) return whenLoaded(owl.loading, (o, l) => o.onResponse(() => l()), listener);
      return () => {};
    },
  };
}

export function mountScript(
  dispatcher: Dispatcher,
  stream: { subscribe(listener: (event: StreamEvent) => void): () => void },
  sim: Pick<SimAdapter, "key" | "scripts" | "predicates">,
  search: string = pageSearch(),
  family?: Pick<PageFamily, "loading">,
  owl?: PageOwl,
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
  const needsFamily = familyUses(parsed.script.steps);
  if (needsFamily.length > 0 && family === undefined) {
    const errors = needsFamily.map((u) => ({
      line: u.line,
      message: `the script ${u.what}, and this page has no family (its URL has no ?family=)`,
    }));
    console.warn(`script ${name} needs the page's family; nothing was run`, errors);
    return { run: null, name, errors };
  }
  const needsOwl = owlUses(parsed.script.steps);
  if (needsOwl.length > 0 && owl === undefined) {
    const errors = needsOwl.map((u) => ({
      line: u.line,
      message: `the script ${u.what}, and this page has no owl (its URL has no ?owl=1)`,
    }));
    console.warn(`script ${name} needs the page's owl; nothing was run`, errors);
    return { run: null, name, errors };
  }
  const run = runScript(parsed.script, {
    dispatch: (request) => dispatcher.dispatch(request),
    stream,
    cancelOwner: (owner) => dispatcher.cancelOwner(owner),
    ...(family || owl ? { page: pagePredicates(family, owl) } : {}),
  });
  const errors: { line: number; message: string }[] = [];
  if (needsOwl.length > 0 && owl) {
    owl.loading.catch((e: unknown) => {
      for (const u of needsOwl) {
        errors.push({ line: u.line, message: `the script ${u.what}, and this page's owl could not be loaded: ${String(e)}` });
      }
      console.warn(`script ${name} needs the page's owl, which could not be loaded; the run is cancelled`, errors);
      run.cancel();
    });
  }
  if (needsFamily.length > 0 && family) {
    family.loading.catch((e: unknown) => {
      for (const u of needsFamily) {
        errors.push({ line: u.line, message: `the script ${u.what}, and this page's family could not be loaded: ${String(e)}` });
      }
      console.warn(`script ${name} needs the page's family, which could not be loaded; the run is cancelled`, errors);
      run.cancel();
    });
  }
  return { run, name, errors };
}
