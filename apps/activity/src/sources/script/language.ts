// The script language (R11, R14, R15): line notation for authors, canonical
// JSON for execution. Ported in spirit from the earlier demo language: two
// surfaces, typed errors carrying line numbers, and untrusted input validated
// completely before anything moves. A script with any error yields no runnable
// script at all.
//
// The verbs are not written here. A verb is an action type, and its arguments
// follow that action's parameters in ACTION_SPECS order, parsed by parameter
// KIND. Adding an action to the contracts adds a verb with no change here.
//
// Grammar (one step per line; `#` starts a comment; blank lines are ignored):
//
//   script   := line*
//   line     := action | wait-for | wait | on
//   action   := VERB arg*                 args follow ACTION_SPECS[VERB].params
//   wait-for := "wait" "for" PREDICATE
//   wait     := "wait" DURATION
//   on       := "on" PREDICATE NEWLINE (INDENT (action | wait-for | wait))+
//   PREDICATE := one of the simulation's predicates, or one of the page's
//               (PAGE_PREDICATE_NAMES, e.g. family.signPicked; plan 008, A5)
//   arg      := target | region | anchor | enum | text | duration (by param kind)
//   target   := "anchor:"ANCHOR | "surface:"SURFACE | "region:"region
//             | "graph:"SERIES":"STRETCH                  e.g. graph:zone1:steepest
//   region   := NAME | NAME":"INDEX | "region:"region      e.g. burned, zone:1
//   anchor   := ANCHOR                    a bare anchor id (which anchors a verb
//                                         accepts is the contracts' decision:
//                                         see AnyAnchorId in actions.ts)
//
// Plan 004, unit S7 (K3): the closed lists (anchors, gate anchors, regions,
// graph series, predicates) are one simulation's vocabulary. `parseScript`,
// `validateScript` and `buildScriptSchema` take it as an optional last
// argument; without it they use wildfire's, as before S7, so the existing
// callers and tests and wildfire's schema.json are unchanged. The page passes
// its simulation's (features/script.ts).
//   enum     := VALUE                     a bare value
//   text     := '"' chars '"'             \" and \\ are escapes
//   duration := NUMBER("ms"|"s")          1500ms, 30s
//   idea     := IDEA                      a bare idea id: ST-W-001, idea-3
//   list     := json                      (plan 008, amendment 4)
//   record   := json
//   json     := ("[" | "{") ... ("]" | "}")
//                                         ONE argument holding JSON, written
//                                         as it is (no extra quoting). It
//                                         starts at a "[" or "{" that begins
//                                         an argument and runs to the bracket
//                                         that closes it; spaces, quotes and
//                                         "#" inside it are part of it (inside
//                                         JSON strings, "\" escapes as JSON
//                                         does). Its value is then checked by
//                                         the same rules as canonical JSON.
//                                         e.g.
//     familyEnter ["chick","rabbit"]
//     showSigns sibling [{"sibling":"chick","idea":"idea-1","text":"It's uphill"}] plain
//                                         Rejected: JSON inside "double quotes"
//                                         (every inner quote would need \"),
//                                         and 'single quotes' (sign text holds
//                                         apostrophes). An unclosed bracket is
//                                         an unterminated-string error; JSON
//                                         that does not parse is bad-argument.

import {
  ACTION_SPECS,
  ACTION_TYPES,
  GRAPH_STRETCHES,
  HOLD_MAX_MS_LIMIT,
  IDEA_ID_PATTERN,
  WORDING_ROW_ID_PATTERN,
  PAGE_PREDICATE_NAMES,
  SURFACE_IDS,
  TEXT_MAX_LENGTH,
  WILDFIRE_VOCABULARY,
} from "@hazbot/contracts";
import type { Action, ActionType, PagePredicateName, ParamSpec, PredicateName, RegionRef, SimVocabulary, Target } from "@hazbot/contracts";
import { createValidator, validateAction as validateWildfireAction, type Validator } from "../../actions/validate";

// ---- Canonical JSON ---------------------------------------------------------

export const SCRIPT_VERSION = 1 as const;
export const MAX_SCRIPT_LINES = 500;
export const MAX_WAIT_MS = HOLD_MAX_MS_LIMIT;

// Plan 008, amendment 8: a script's `wait for` and `on` name a simulation's
// predicate or one of the page's (PAGE_PREDICATE_NAMES), on every simulation.
// A hold's `until` names only the simulation's (its `predicate` parameter
// kind is unchanged).
export type ScriptPredicateName = PredicateName | PagePredicateName;
export const isPagePredicate = (p: string): p is PagePredicateName =>
  (PAGE_PREDICATE_NAMES as readonly string[]).includes(p);

export interface ActionStep { readonly kind: "action"; readonly line: number; readonly action: Action }
export interface WaitForStep { readonly kind: "waitFor"; readonly line: number; readonly predicate: ScriptPredicateName }
export interface WaitStep { readonly kind: "wait"; readonly line: number; readonly ms: number }
export type SimpleStep = ActionStep | WaitForStep | WaitStep;
export interface OnStep {
  readonly kind: "on";
  readonly line: number;
  readonly predicate: ScriptPredicateName;
  readonly steps: readonly SimpleStep[];
}
export type Step = SimpleStep | OnStep;
export interface Script { readonly version: 1; readonly steps: readonly Step[] }

export const ERROR_KINDS = [
  "unknown-verb",
  "wrong-argument-count",
  "bad-argument",
  "unknown-predicate",
  "unterminated-string",
  "empty-block",
  "unexpected-indent",
  "nested-handler",
  "too-long",
  "invalid-script",
] as const;
export type ScriptErrorKind = (typeof ERROR_KINDS)[number];

export interface ScriptError {
  // 1-based source line; for canonical JSON, the step's own `line` (0 when absent).
  readonly line: number;
  readonly kind: ScriptErrorKind;
  readonly message: string;
  // Only for canonical JSON: where in the document.
  readonly path?: string;
}

export type ParseResult =
  | { readonly ok: true; readonly script: Script }
  | { readonly ok: false; readonly errors: readonly ScriptError[] };

// ---- Tokens -----------------------------------------------------------------

// `json`: a list or record argument, its text the JSON as written.
interface Token { readonly text: string; readonly quoted: boolean; readonly json?: true }

type Tokenised = { ok: true; tokens: Token[] } | { ok: false; message: string };

function tokenise(body: string): Tokenised {
  const tokens: Token[] = [];
  let i = 0;
  while (i < body.length) {
    const c = body[i]!;
    if (c === " " || c === "\t") { i++; continue; }
    if (c === "#") break;
    if (c === '"') {
      let text = "";
      i++;
      let closed = false;
      while (i < body.length) {
        const d = body[i]!;
        if (d === "\\" && (body[i + 1] === '"' || body[i + 1] === "\\")) { text += body[i + 1]; i += 2; continue; }
        if (d === '"') { closed = true; i++; break; }
        text += d;
        i++;
      }
      if (!closed) return { ok: false, message: "a quoted string is not closed" };
      tokens.push({ text, quoted: true });
      continue;
    }
    if (c === "[" || c === "{") {
      const end = jsonEnd(body, i);
      if (end < 0) return { ok: false, message: "a JSON argument is not closed: its opening [ or { has no matching ] or }" };
      if (end < body.length && body[end] !== " " && body[end] !== "\t") {
        return { ok: false, message: "a JSON argument must end at its closing ] or }, followed by a space or the end of the line" };
      }
      tokens.push({ text: body.slice(i, end), quoted: false, json: true });
      i = end;
      continue;
    }
    let j = i;
    while (j < body.length && body[j] !== " " && body[j] !== "\t") {
      if (body[j] === '"') return { ok: false, message: 'a quote may not appear inside a word; put whole text in "double quotes"' };
      j++;
    }
    tokens.push({ text: body.slice(i, j), quoted: false });
    i = j;
  }
  return { ok: true, tokens };
}

// The index just past the bracket that closes the one at `start`, or -1 when
// the line ends first. Brackets inside JSON strings do not count.
function jsonEnd(body: string, start: number): number {
  let depth = 0;
  let inString = false;
  for (let j = start; j < body.length; j++) {
    const d = body[j]!;
    if (inString) {
      if (d === "\\") j++;
      else if (d === '"') inString = false;
      continue;
    }
    if (d === '"') inString = true;
    else if (d === "[" || d === "{") depth++;
    else if (d === "]" || d === "}") {
      depth--;
      if (depth === 0) return j + 1;
    }
  }
  return -1;
}

// ---- Parameter kinds ---------------------------------------------------------

type Parsed<T> = { ok: true; value: T } | { ok: false; message: string };
const good = <T>(value: T): Parsed<T> => ({ ok: true, value });
const bad = (message: string): Parsed<never> => ({ ok: false, message });

// The lists of one simulation's vocabulary, and its validator.
interface Lang {
  readonly anyAnchors: readonly string[];
  readonly gateAnchors: readonly string[];
  readonly regions: readonly string[];
  readonly graphSeries: readonly string[];
  readonly predicates: readonly string[];
  readonly validateAction: Validator["validateAction"];
}

const langOf = (vocabulary: SimVocabulary, validateAction: Validator["validateAction"]): Lang => ({
  anyAnchors: Object.keys(vocabulary.anchors),
  gateAnchors: vocabulary.gateAnchors?.ids ?? [],
  regions: vocabulary.regions,
  graphSeries: vocabulary.graphSeries,
  predicates: vocabulary.predicates ?? [],
  validateAction,
});

// A closed list for a message; an empty one reads "none".
const known = (list: readonly string[]): string => (list.length > 0 ? list.join(", ") : "none");

// Wildfire's, made once: the default for every export below.
const WILDFIRE_LANG = langOf(WILDFIRE_VOCABULARY, validateWildfireAction);
const langFor = (vocabulary: SimVocabulary | undefined): Lang =>
  vocabulary === undefined || vocabulary === WILDFIRE_VOCABULARY
    ? WILDFIRE_LANG
    : langOf(vocabulary, createValidator(vocabulary).validateAction);

export function parseDuration(s: string, label = "duration"): Parsed<number> {
  const m = /^(\d+(?:\.\d+)?)(ms|s)$/.exec(s);
  if (!m) return bad(`${label} must look like 30s or 1500ms, got ${JSON.stringify(s)}`);
  const ms = Math.round(Number(m[1]) * (m[2] === "s" ? 1000 : 1));
  if (ms <= 0) return bad(`${label} must be greater than zero, got ${s}`);
  if (ms > MAX_WAIT_MS) return bad(`${label} ${s} is over the limit of ${MAX_WAIT_MS / 1000}s`);
  return good(ms);
}

function parseRegion(lang: Lang, s: string): Parsed<RegionRef> {
  const raw = s.startsWith("region:") ? s.slice("region:".length) : s;
  const parts = raw.split(":");
  const name = parts[0]!;
  if (!lang.regions.includes(name)) {
    return bad(`no such region ${JSON.stringify(name)} (known: ${known(lang.regions)})`);
  }
  if (parts.length > 2) return bad(`a region is NAME or NAME:INDEX, got ${JSON.stringify(s)}`);
  if (parts.length === 1) return good({ name } as RegionRef);
  if (!/^\d+$/.test(parts[1]!)) return bad(`a region index must be a whole number, got ${JSON.stringify(parts[1])}`);
  return good({ name, index: Number(parts[1]) } as RegionRef);
}

function parseTarget(lang: Lang, s: string): Parsed<Target> {
  const colon = s.indexOf(":");
  const kind = colon < 0 ? s : s.slice(0, colon);
  const rest = colon < 0 ? "" : s.slice(colon + 1);
  if (kind === "region") {
    const r = parseRegion(lang, rest);
    return r.ok ? good({ kind: "region", region: r.value }) : r;
  }
  if (kind === "anchor" || kind === "surface") {
    const list: readonly string[] = kind === "anchor" ? lang.anyAnchors : SURFACE_IDS;
    if (!list.includes(rest)) return bad(`no such ${kind} ${JSON.stringify(rest)} (known: ${known(list)})`);
    return good({ kind, id: rest } as Target);
  }
  if (kind === "graph") {
    const parts = rest.split(":");
    if (parts.length !== 2) return bad(`a graph target is graph:SERIES:STRETCH, got ${JSON.stringify(s)}`);
    const [series, stretch] = parts as [string, string];
    if (!lang.graphSeries.includes(series)) {
      return bad(`no such graph series ${JSON.stringify(series)} (known: ${known(lang.graphSeries)})`);
    }
    if (!(GRAPH_STRETCHES as readonly string[]).includes(stretch)) {
      return bad(`no such graph stretch ${JSON.stringify(stretch)} (known: ${GRAPH_STRETCHES.join(", ")})`);
    }
    return good({ kind: "graph", series, stretch } as Target);
  }
  return bad(`a target looks like anchor:ID, surface:ID, region:NAME or graph:SERIES:STRETCH, got ${JSON.stringify(s)}`);
}

function parseAnchor(name: string, text: string, list: readonly string[]): Parsed<string> {
  return list.includes(text)
    ? good(text)
    : bad(`${name} names no known anchor ${JSON.stringify(text)} (known: ${known(list)})`);
}

function parseEnum(values: readonly string[], name: string, text: string): Parsed<string> {
  return values.includes(text)
    ? good(text)
    : bad(`${name} must be one of ${values.join(", ")}; got ${JSON.stringify(text)}`);
}

function parseParam(lang: Lang, spec: ParamSpec, name: string, tok: Token): Parsed<unknown> {
  // Plan 008, amendment 4: the JSON is parsed here; its shape is checked by
  // the validator, with the same rules as canonical JSON (parseLine).
  if (spec.kind === "list" || spec.kind === "record") {
    if (!tok.json) {
      return bad(`${name} must be ${spec.kind === "list" ? "a JSON list such as [...]" : "a JSON record such as {...}"} in one argument, got ${JSON.stringify(tok.text)}`);
    }
    try {
      return good(JSON.parse(tok.text));
    } catch (e) {
      return bad(`${name} is not valid JSON: ${e instanceof Error ? e.message : String(e)}`);
    }
  }
  if (tok.json) return bad(`${name} must not be JSON, got ${JSON.stringify(tok.text)}`);
  if (spec.kind === "text") {
    if (!tok.quoted) return bad(`${name} must be text in "double quotes"`);
    if (tok.text.trim().length === 0) return bad(`${name} must not be empty`);
    if (tok.text.length > TEXT_MAX_LENGTH) return bad(`${name} is ${tok.text.length} characters; the limit is ${TEXT_MAX_LENGTH}`);
    return good(tok.text);
  }
  if (tok.quoted) return bad(`${name} must not be in quotes, got ${JSON.stringify(tok.text)}`);
  switch (spec.kind) {
    case "target": return parseTarget(lang, tok.text);
    case "region": return parseRegion(lang, tok.text);
    case "anchor": return parseAnchor(name, tok.text, lang.gateAnchors);
    case "anyAnchor": return parseAnchor(name, tok.text, lang.anyAnchors);
    case "durationMs": return parseDuration(tok.text, name);
    // Plan 004, S7: parsed as the enums they were, from the vocabulary's list.
    case "graphSeries": return parseEnum(lang.graphSeries, name, tok.text);
    case "predicate": return parseEnum(lang.predicates, name, tok.text);
    case "enum": return parseEnum(spec.values, name, tok.text);
    case "idea":
      return IDEA_ID_PATTERN.test(tok.text)
        ? good(tok.text)
        : bad(`${name} must be an idea id such as ST-W-001 or idea-1, got ${JSON.stringify(tok.text)}`);
    // Plan 020, unit FR2: a wording row id (the form only; `caption`'s row). Never quoted text.
    case "wordingRow":
      return WORDING_ROW_ID_PATTERN.test(tok.text)
        ? good(tok.text)
        : bad(`${name} must be a wording row id such as W-FR-a1p7-aff-2, got ${JSON.stringify(tok.text)}`);
  }
}

const paramsOf = (type: ActionType): [string, ParamSpec][] =>
  Object.entries(ACTION_SPECS[type].params as Record<string, ParamSpec>);

// `PredicateName` stays wildfire's (K3); a simulation's predicates are a subset.
// What `wait for` and `on` accept: the simulation's, then the page's.
const isPredicate = (lang: Lang, s: string): s is ScriptPredicateName => lang.predicates.includes(s) || isPagePredicate(s);
// The known list in an unknown-predicate message names both tables.
const knownPredicates = (lang: Lang): string => `(known: ${known(lang.predicates)}) (the page's: ${known(PAGE_PREDICATE_NAMES)})`;
const isVerb = (s: string): s is ActionType => Object.hasOwn(ACTION_SPECS, s);

// ---- Parsing one line --------------------------------------------------------

type LineResult =
  | { ok: true; step: SimpleStep | { kind: "on"; predicate: ScriptPredicateName } }
  | { ok: false; kind: ScriptErrorKind; message: string };
const fail = (kind: ScriptErrorKind, message: string): LineResult => ({ ok: false, kind, message });

function parseLine(lang: Lang, tokens: Token[], line: number): LineResult {
  const head = tokens[0]!;
  const word = head.quoted ? "" : head.text;
  const args = tokens.slice(1);

  if (word === "on") {
    if (args.length !== 1) return fail("wrong-argument-count", `on takes one predicate, got ${args.length} argument(s)`);
    const p = args[0]!.text;
    if (args[0]!.quoted || !isPredicate(lang, p)) return fail("unknown-predicate", `unknown predicate ${JSON.stringify(p)} ${knownPredicates(lang)}`);
    return { ok: true, step: { kind: "on", predicate: p } };
  }
  if (word === "wait") {
    if (args[0] !== undefined && !args[0].quoted && args[0].text === "for") {
      if (args.length !== 2) return fail("wrong-argument-count", `wait for takes one predicate, got ${args.length - 1} argument(s)`);
      const p = args[1]!.text;
      if (args[1]!.quoted || !isPredicate(lang, p)) return fail("unknown-predicate", `unknown predicate ${JSON.stringify(p)} ${knownPredicates(lang)}`);
      return { ok: true, step: { kind: "waitFor", line, predicate: p } };
    }
    if (args.length !== 1) return fail("wrong-argument-count", `wait takes one duration (or "for PREDICATE"), got ${args.length} argument(s)`);
    const d = parseDuration(args[0]!.text, "wait");
    return d.ok ? { ok: true, step: { kind: "wait", line, ms: d.value } } : fail("bad-argument", d.message);
  }
  if (head.quoted || !isVerb(word)) {
    return fail("unknown-verb", `unknown verb ${JSON.stringify(head.text)}`);
  }
  const params = paramsOf(word);
  if (args.length !== params.length) {
    const sig = params.map(([n]) => n).join(" ");
    return fail("wrong-argument-count", `${word} takes ${params.length} argument(s)${sig ? ` (${sig})` : ""}, got ${args.length}`);
  }
  const action: Record<string, unknown> = { type: word };
  for (let i = 0; i < params.length; i++) {
    const [name, spec] = params[i]!;
    const r = parseParam(lang, spec, `${word} ${name}`, args[i]!);
    if (!r.ok) return fail("bad-argument", r.message);
    action[name] = r.value;
  }
  const v = lang.validateAction(action);
  if (!v.ok) return fail("bad-argument", v.reason);
  return { ok: true, step: { kind: "action", line, action: v.value } };
}

// ---- parseScript --------------------------------------------------------------

export function parseScript(text: string, vocabulary?: SimVocabulary): ParseResult {
  try {
    return parseUnsafe(langFor(vocabulary), text);
  } catch (e) {
    return { ok: false, errors: [{ line: 0, kind: "invalid-script", message: `the script could not be read: ${String(e)}` }] };
  }
}

function parseUnsafe(lang: Lang, text: string): ParseResult {
  if (typeof text !== "string") return { ok: false, errors: [{ line: 0, kind: "invalid-script", message: "a script must be text" }] };
  const lines = text.split(/\r\n|\r|\n/);
  if (lines.length > MAX_SCRIPT_LINES) {
    return {
      ok: false,
      errors: [{ line: MAX_SCRIPT_LINES + 1, kind: "too-long", message: `a script may have at most ${MAX_SCRIPT_LINES} lines; this one has ${lines.length}` }],
    };
  }
  const errors: ScriptError[] = [];
  const steps: Step[] = [];
  let open: { line: number; predicate: ScriptPredicateName; steps: SimpleStep[] } | null = null;
  // After a bad `on` line its indented block is skipped rather than reported as stray indent.
  let skipBlock = false;

  const closeBlock = () => {
    if (open === null) return;
    if (open.steps.length === 0) {
      errors.push({ line: open.line, kind: "empty-block", message: `on ${open.predicate} has nothing indented under it` });
    } else {
      steps.push({ kind: "on", line: open.line, predicate: open.predicate, steps: open.steps });
    }
    open = null;
  };

  for (let n = 0; n < lines.length; n++) {
    const line = n + 1;
    const raw = lines[n]!;
    const indent = raw.length - raw.trimStart().length;
    const tk = tokenise(raw.slice(indent));
    if (!tk.ok) { errors.push({ line, kind: "unterminated-string", message: tk.message }); continue; }
    if (tk.tokens.length === 0) continue;
    const indented = indent > 0;
    if (!indented) { closeBlock(); skipBlock = false; }
    const r = parseLine(lang, tk.tokens, line);
    if (!r.ok) {
      errors.push({ line, kind: r.kind, message: r.message });
      if (!indented && tk.tokens[0]!.text === "on" && !tk.tokens[0]!.quoted) skipBlock = true;
      continue;
    }
    if (r.step.kind === "on") {
      if (indented) { errors.push({ line, kind: "nested-handler", message: "an on handler cannot be inside another on block" }); continue; }
      open = { line, predicate: r.step.predicate, steps: [] };
      continue;
    }
    if (indented) {
      if (open === null) {
        if (!skipBlock) errors.push({ line, kind: "unexpected-indent", message: "an indented line must belong to an on block" });
        continue;
      }
      open.steps.push(r.step);
    } else {
      steps.push(r.step);
    }
  }
  closeBlock();
  if (errors.length > 0) return { ok: false, errors: errors.sort((a, b) => a.line - b.line) };
  return { ok: true, script: { version: SCRIPT_VERSION, steps } };
}

// ---- Formatting (the inverse notation) -----------------------------------------

const quote = (s: string): string => `"${s.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;
const formatRegion = (r: RegionRef): string => (r.index === undefined ? r.name : `${r.name}:${r.index}`);
const formatDuration = (ms: number): string => (ms % 1000 === 0 ? `${ms / 1000}s` : `${ms}ms`);

function formatTarget(t: Target): string {
  switch (t.kind) {
    case "region": return `region:${formatRegion(t.region)}`;
    case "graph": return `graph:${t.series}:${t.stretch}`;
    default: return `${t.kind}:${t.id}`;
  }
}

export function formatAction(action: Action): string {
  const a = action as unknown as Record<string, unknown>;
  const parts: string[] = [action.type];
  for (const [name, spec] of paramsOf(action.type)) {
    const v = a[name];
    switch (spec.kind) {
      case "target": parts.push(formatTarget(v as Target)); break;
      case "region": parts.push(formatRegion(v as RegionRef)); break;
      case "text": parts.push(quote(String(v))); break;
      case "durationMs": parts.push(formatDuration(v as number)); break;
      // Compact JSON: no spaces outside its strings, one argument.
      case "list":
      case "record": parts.push(JSON.stringify(v)); break;
      default: parts.push(String(v));
    }
  }
  return parts.join(" ");
}

const formatSimple = (s: SimpleStep): string =>
  s.kind === "action" ? formatAction(s.action) : s.kind === "waitFor" ? `wait for ${s.predicate}` : `wait ${formatDuration(s.ms)}`;

export function formatScript(script: Script): string {
  const out: string[] = [];
  for (const s of script.steps) {
    if (s.kind === "on") {
      out.push(`on ${s.predicate}`);
      for (const inner of s.steps) out.push(`  ${formatSimple(inner)}`);
    } else out.push(formatSimple(s));
  }
  return `${out.join("\n")}\n`;
}

// ---- Canonical JSON: validation ---------------------------------------------------

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === "object" && x !== null && !Array.isArray(x);
const lineOf = (x: unknown): number => (isObj(x) && typeof x.line === "number" && Number.isInteger(x.line) && x.line >= 1 ? x.line : 0);

// Structural validation of canonical JSON arriving from elsewhere. Agrees with
// schema.json (which is buildScriptSchema() written out; a test keeps them
// equal). Returns a fresh copy holding only the known keys.
export function validateScript(json: unknown, vocabulary?: SimVocabulary): ParseResult {
  const lang = langFor(vocabulary);
  const errors: ScriptError[] = [];
  const err = (line: number, path: string, message: string, kind: ScriptErrorKind = "invalid-script") =>
    errors.push({ line, kind, message, path });
  try {
    if (!isObj(json)) return { ok: false, errors: [{ line: 0, kind: "invalid-script", message: "a script must be an object", path: "" }] };
    for (const k of Object.keys(json)) if (k !== "version" && k !== "steps") err(0, k, `unknown key ${k}`);
    if (json.version !== SCRIPT_VERSION) err(0, "version", `version must be ${SCRIPT_VERSION}`);
    if (!Array.isArray(json.steps)) {
      err(0, "steps", "steps must be a list");
      return { ok: false, errors };
    }
    if (json.steps.length > MAX_SCRIPT_LINES) err(0, "steps", `at most ${MAX_SCRIPT_LINES} steps`, "too-long");

    const simple = (x: unknown, path: string): SimpleStep | null => {
      const ln = lineOf(x);
      if (!isObj(x)) { err(0, path, "a step must be an object"); return null; }
      if (ln === 0) err(0, `${path}.line`, "line must be a whole number of at least 1");
      const allowed = (keys: string[]) => {
        for (const k of Object.keys(x)) if (!keys.includes(k)) err(ln, `${path}.${k}`, `unknown key ${k}`);
      };
      if (x.kind === "action") {
        allowed(["kind", "line", "action"]);
        const a = lang.validateAction(x.action);
        if (!a.ok) {
          err(ln, `${path}.action`, a.reason, a.code === "unknown-type" ? "unknown-verb" : "bad-argument");
          return null;
        }
        return { kind: "action", line: ln, action: a.value };
      }
      if (x.kind === "waitFor") {
        allowed(["kind", "line", "predicate"]);
        if (typeof x.predicate !== "string" || !isPredicate(lang, x.predicate)) {
          err(ln, `${path}.predicate`, `unknown predicate ${JSON.stringify(x.predicate)} ${knownPredicates(lang)}`, "unknown-predicate");
          return null;
        }
        return { kind: "waitFor", line: ln, predicate: x.predicate };
      }
      if (x.kind === "wait") {
        allowed(["kind", "line", "ms"]);
        if (typeof x.ms !== "number" || !Number.isFinite(x.ms) || x.ms <= 0 || x.ms > MAX_WAIT_MS) {
          err(ln, `${path}.ms`, `ms must be a number above 0 and at most ${MAX_WAIT_MS}`, "bad-argument");
          return null;
        }
        return { kind: "wait", line: ln, ms: x.ms };
      }
      err(ln, `${path}.kind`, `a step's kind must be action, waitFor, wait or on; got ${JSON.stringify(x.kind)}`);
      return null;
    };

    const steps: Step[] = [];
    json.steps.forEach((x: unknown, i: number) => {
      const path = `steps[${i}]`;
      if (isObj(x) && x.kind === "on") {
        const ln = lineOf(x);
        for (const k of Object.keys(x)) if (!["kind", "line", "predicate", "steps"].includes(k)) err(ln, `${path}.${k}`, `unknown key ${k}`);
        if (ln === 0) err(0, `${path}.line`, "line must be a whole number of at least 1");
        const predOk = typeof x.predicate === "string" && isPredicate(lang, x.predicate);
        if (!predOk) err(ln, `${path}.predicate`, `unknown predicate ${JSON.stringify(x.predicate)} ${knownPredicates(lang)}`, "unknown-predicate");
        if (!Array.isArray(x.steps) || x.steps.length === 0) {
          err(ln, `${path}.steps`, "an on block needs at least one step", "empty-block");
          return;
        }
        const inner: SimpleStep[] = [];
        x.steps.forEach((y: unknown, j: number) => {
          if (isObj(y) && y.kind === "on") {
            err(lineOf(y), `${path}.steps[${j}]`, "an on handler cannot be inside another on block", "nested-handler");
            return;
          }
          const s = simple(y, `${path}.steps[${j}]`);
          if (s) inner.push(s);
        });
        if (predOk) steps.push({ kind: "on", line: ln, predicate: x.predicate as ScriptPredicateName, steps: inner });
        return;
      }
      const s = simple(x, path);
      if (s) steps.push(s);
    });
    if (errors.length > 0) return { ok: false, errors };
    return { ok: true, script: { version: SCRIPT_VERSION, steps } };
  } catch (e) {
    return { ok: false, errors: [{ line: 0, kind: "invalid-script", message: `the script could not be read: ${String(e)}` }] };
  }
}

// ---- Canonical JSON: schema ---------------------------------------------------------

type Json = Record<string, unknown>;

function paramSchema(lang: Lang, spec: ParamSpec): Json {
  switch (spec.kind) {
    case "target": return { $ref: "#/$defs/target" };
    case "region": return { $ref: "#/$defs/regionRef" };
    case "anchor": return { $ref: "#/$defs/anchorId" };
    case "anyAnchor": return { $ref: "#/$defs/anyAnchorId" };
    case "text": return { type: "string", minLength: 1, maxLength: TEXT_MAX_LENGTH, pattern: "\\S" };
    case "durationMs": return { type: "number", exclusiveMinimum: 0, maximum: HOLD_MAX_MS_LIMIT };
    // Plan 004, S7: the same inline enum the table used to hold.
    case "graphSeries": return { enum: [...lang.graphSeries] };
    case "predicate": return { enum: [...lang.predicates] };
    case "enum": return { enum: [...spec.values] };
    // Plan 008, amendment 4. A list's `unique` on a record field (each sign's
    // sibling) has no JSON Schema keyword; the validator enforces it.
    case "idea": return { type: "string", pattern: IDEA_ID_PATTERN.source };
    // Plan 020, unit FR2.
    case "wordingRow": return { type: "string", pattern: WORDING_ROW_ID_PATTERN.source };
    case "list":
      return {
        type: "array",
        minItems: spec.min,
        maxItems: spec.max,
        ...(spec.unique === true ? { uniqueItems: true } : {}),
        items: paramSchema(lang, spec.of),
      };
    case "record": {
      const fields = Object.entries(spec.fields);
      return {
        type: "object",
        required: fields.map(([n]) => n),
        additionalProperties: false,
        properties: Object.fromEntries(fields.map(([n, f]) => [n, paramSchema(lang, f)])),
      };
    }
  }
}

// The JSON Schema (draft 2020-12) for canonical scripts, derived from the
// contracts. schema.json is this value written out; a test keeps them equal.
export function buildScriptSchema(vocabulary?: SimVocabulary): Json {
  const lang = langFor(vocabulary);
  const actionDefs = ACTION_TYPES.map((type) => {
    const params = paramsOf(type);
    return {
      type: "object",
      required: ["type", ...params.map(([n]) => n)],
      additionalProperties: false,
      properties: {
        type: { const: type },
        ...Object.fromEntries(params.map(([n, s]) => [n, paramSchema(lang, s)])),
      },
    };
  });
  const lineSchema = { type: "integer", minimum: 1 };
  const scriptPredicate = { anyOf: [{ $ref: "#/$defs/predicate" }, { $ref: "#/$defs/pagePredicate" }] };
  return {
    $schema: "https://json-schema.org/draft/2020-12/schema",
    $id: "hazbot-script.schema.json",
    title: "Hazbot script (canonical)",
    type: "object",
    required: ["version", "steps"],
    additionalProperties: false,
    properties: {
      version: { const: SCRIPT_VERSION },
      steps: { type: "array", maxItems: MAX_SCRIPT_LINES, items: { $ref: "#/$defs/topStep" } },
    },
    $defs: {
      verb: { enum: [...ACTION_TYPES] },
      predicate: { enum: [...lang.predicates] },
      // Plan 008, amendment 8: the page's predicates, for `wait for` and `on`
      // only (a hold's `until` is the inline simulation enum above).
      pagePredicate: { enum: [...PAGE_PREDICATE_NAMES] },
      anchorId: { enum: [...lang.gateAnchors] },
      anyAnchorId: { enum: [...lang.anyAnchors] },
      surfaceId: { enum: [...SURFACE_IDS] },
      regionRef: {
        type: "object",
        required: ["name"],
        additionalProperties: false,
        properties: { name: { enum: [...lang.regions] }, index: { type: "integer", minimum: 0 } },
      },
      target: {
        oneOf: [
          { type: "object", required: ["kind", "id"], additionalProperties: false, properties: { kind: { const: "anchor" }, id: { $ref: "#/$defs/anyAnchorId" } } },
          { type: "object", required: ["kind", "id"], additionalProperties: false, properties: { kind: { const: "surface" }, id: { $ref: "#/$defs/surfaceId" } } },
          { type: "object", required: ["kind", "region"], additionalProperties: false, properties: { kind: { const: "region" }, region: { $ref: "#/$defs/regionRef" } } },
          { type: "object", required: ["kind", "series", "stretch"], additionalProperties: false, properties: { kind: { const: "graph" }, series: { enum: [...lang.graphSeries] }, stretch: { enum: [...GRAPH_STRETCHES] } } },
        ],
      },
      action: { oneOf: actionDefs },
      actionStep: {
        type: "object",
        required: ["kind", "line", "action"],
        additionalProperties: false,
        properties: {
          kind: { const: "action" },
          line: lineSchema,
          action: {
            allOf: [{ $ref: "#/$defs/action" }, { type: "object", properties: { type: { $ref: "#/$defs/verb" } } }],
          },
        },
      },
      waitForStep: {
        type: "object",
        required: ["kind", "line", "predicate"],
        additionalProperties: false,
        properties: { kind: { const: "waitFor" }, line: lineSchema, predicate: scriptPredicate },
      },
      waitStep: {
        type: "object",
        required: ["kind", "line", "ms"],
        additionalProperties: false,
        properties: { kind: { const: "wait" }, line: lineSchema, ms: { type: "number", exclusiveMinimum: 0, maximum: MAX_WAIT_MS } },
      },
      simpleStep: { oneOf: [{ $ref: "#/$defs/actionStep" }, { $ref: "#/$defs/waitForStep" }, { $ref: "#/$defs/waitStep" }] },
      onStep: {
        type: "object",
        required: ["kind", "line", "predicate", "steps"],
        additionalProperties: false,
        properties: {
          kind: { const: "on" },
          line: lineSchema,
          predicate: scriptPredicate,
          steps: { type: "array", minItems: 1, items: { $ref: "#/$defs/simpleStep" } },
        },
      },
      topStep: { oneOf: [{ $ref: "#/$defs/simpleStep" }, { $ref: "#/$defs/onStep" }] },
    },
  };
}
