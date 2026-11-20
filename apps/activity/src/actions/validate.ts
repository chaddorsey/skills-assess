// The validator for untrusted input (R13). Pure and table-driven from
// ACTION_SPECS: `unknown` in, a typed Action (a fresh copy holding only the
// vocabulary's keys) or a rejection with a human-readable reason out.
// It never throws, whatever it is handed.

import {
  ACTION_SPECS,
  ANCHOR_IDS,
  ANY_ANCHOR_IDS,
  GRAPH_SERIES,
  GRAPH_STRETCHES,
  HOLD_MAX_MS_LIMIT,
  REGION_NAMES,
  SOURCES,
  SURFACE_IDS,
  TARGET_KINDS,
  TEXT_MAX_LENGTH,
} from "@hazbot/contracts";
import type { Action, ParamSpec, RejectionCode, Source } from "@hazbot/contracts";

export interface Rejection {
  readonly ok: false;
  readonly code: RejectionCode;
  readonly reason: string;
}
export type Validated<T> = { readonly ok: true; readonly value: T } | Rejection;

// The envelope after validation. `owner` is optional and names whoever issued
// the request (one script run, say) so its holds can be cancelled together.
export interface ValidRequest {
  readonly source: Source;
  readonly action: Action;
  readonly owner?: string;
}

export const OWNER_MAX_LENGTH = 100;

const reject = (code: RejectionCode, reason: string): Rejection => ({ ok: false, code, reason });
const ok = <T>(value: T): Validated<T> => ({ ok: true, value });

const isPlainObject = (x: unknown): x is Record<string, unknown> =>
  typeof x === "object" && x !== null && !Array.isArray(x);

const show = (x: unknown): string => {
  try {
    const s = typeof x === "string" ? JSON.stringify(x) : String(x);
    return s.length > 60 ? `${s.slice(0, 57)}...` : s;
  } catch {
    return "<unprintable>";
  }
};

const oneOf = (list: readonly string[], x: unknown): x is string =>
  typeof x === "string" && list.includes(x);

const extraKeys = (o: Record<string, unknown>, allowed: readonly string[]): string[] =>
  Object.keys(o).filter((k) => !allowed.includes(k));

function validateRegion(x: unknown, where: string): Validated<unknown> {
  if (!isPlainObject(x)) {
    return reject("invalid-parameter", `${where} must be a region such as {name:"burned"}, got ${show(x)}`);
  }
  if (!oneOf(REGION_NAMES, x.name)) {
    return reject(
      "unknown-target",
      `${where} names no known region: ${show(x.name)} (known: ${REGION_NAMES.join(", ")})`,
    );
  }
  const extra = extraKeys(x, ["name", "index"]);
  if (extra.length > 0) return reject("invalid-parameter", `${where} has unknown key(s): ${extra.join(", ")}`);
  if (x.index === undefined) return ok({ name: x.name });
  if (typeof x.index !== "number" || !Number.isInteger(x.index) || x.index < 0) {
    return reject("invalid-parameter", `${where}.index must be a non-negative whole number, got ${show(x.index)}`);
  }
  return ok({ name: x.name, index: x.index });
}

// `list` is ANCHOR_IDS (Concord's ten: cover, uncover, hold, operate) or
// ANY_ANCHOR_IDS (the extras too: pulse, and a target of kind `anchor`).
function validateAnchor(x: unknown, where: string, list: readonly string[]): Validated<unknown> {
  if (typeof x !== "string") return reject("invalid-parameter", `${where} must be an anchor id, got ${show(x)}`);
  if (!oneOf(list, x)) {
    // An extra anchor where only Concord's ten will do is a known anchor in
    // the wrong place, and the reason says so.
    return oneOf(ANY_ANCHOR_IDS, x)
      ? reject("unknown-target", `${where} must be one of Concord's ten anchors; ${show(x)} can only be looked at, gone to, pointed at or pulsed`)
      : reject("unknown-target", `${where} names no known anchor: ${show(x)}`);
  }
  return ok(x);
}

// The fields of each target kind besides `kind`: a closed list of ids, or
// "region" for a nested RegionRef. Adding a target kind to the contracts
// without a row here is a compile error.
type TargetField = readonly string[] | "region";
const TARGET_FIELDS: { readonly [K in (typeof TARGET_KINDS)[number]]: { readonly [field: string]: TargetField } } = {
  anchor: { id: ANY_ANCHOR_IDS },
  surface: { id: SURFACE_IDS },
  region: { region: "region" },
  graph: { series: GRAPH_SERIES, stretch: GRAPH_STRETCHES },
};

function validateTarget(x: unknown, where: string): Validated<unknown> {
  if (!isPlainObject(x)) {
    return reject("invalid-parameter", `${where} must be a target such as {kind:"anchor",id:...}, got ${show(x)}`);
  }
  if (!oneOf(TARGET_KINDS, x.kind)) {
    return reject(
      "unknown-target",
      `${where} has no known kind: ${show(x.kind)} (known: ${TARGET_KINDS.join(", ")})`,
    );
  }
  const fields = Object.entries(TARGET_FIELDS[x.kind as keyof typeof TARGET_FIELDS]);
  const extra = extraKeys(x, ["kind", ...fields.map(([name]) => name)]);
  if (extra.length > 0) return reject("invalid-parameter", `${where} has unknown key(s): ${extra.join(", ")}`);
  const out: Record<string, unknown> = { kind: x.kind };
  for (const [name, field] of fields) {
    const v = x[name];
    if (v === undefined) return reject("missing-parameter", `${where} is missing ${name}`);
    if (field === "region") {
      const r = validateRegion(v, `${where}.${name}`);
      if (!r.ok) return r;
      out[name] = r.value;
      continue;
    }
    if (typeof v !== "string") return reject("invalid-parameter", `${where}.${name} must be a string, got ${show(v)}`);
    if (!field.includes(v)) {
      return reject(
        "unknown-target",
        name === "id"
          ? `${where} names no known ${x.kind}: ${show(v)}`
          : `${where}.${name} names no known ${x.kind} ${name}: ${show(v)} (known: ${field.join(", ")})`,
      );
    }
    out[name] = v;
  }
  return ok(out);
}

function validateParam(spec: ParamSpec, x: unknown, where: string): Validated<unknown> {
  switch (spec.kind) {
    case "target":
      return validateTarget(x, where);
    case "region":
      return validateRegion(x, where);
    case "anchor":
      return validateAnchor(x, where, ANCHOR_IDS);
    case "anyAnchor":
      return validateAnchor(x, where, ANY_ANCHOR_IDS);
    case "text":
      if (typeof x !== "string") return reject("invalid-parameter", `${where} must be text, got ${show(x)}`);
      if (x.trim().length === 0) return reject("invalid-parameter", `${where} must not be empty`);
      if (x.length > TEXT_MAX_LENGTH) {
        return reject("invalid-parameter", `${where} is ${x.length} characters; the limit is ${TEXT_MAX_LENGTH}`);
      }
      return ok(x);
    case "durationMs":
      if (typeof x !== "number" || !Number.isFinite(x) || x <= 0) {
        return reject("invalid-parameter", `${where} must be a positive number of milliseconds, got ${show(x)}`);
      }
      if (x > HOLD_MAX_MS_LIMIT) {
        return reject("invalid-parameter", `${where} is ${x} ms; the limit is ${HOLD_MAX_MS_LIMIT} ms`);
      }
      return ok(x);
    case "enum":
      if (!oneOf(spec.values, x)) {
        return reject("invalid-parameter", `${where} must be one of ${spec.values.join(", ")}; got ${show(x)}`);
      }
      return ok(x);
  }
}

function validateActionUnsafe(input: unknown): Validated<Action> {
  if (!isPlainObject(input)) return reject("invalid-parameter", `an action must be an object, got ${show(input)}`);
  const type = input.type;
  if (typeof type !== "string" || !Object.hasOwn(ACTION_SPECS, type)) {
    return reject("unknown-type", `no such action type: ${type === undefined ? "(none given)" : show(type)}`);
  }
  const params = (ACTION_SPECS as Record<string, { params: Record<string, ParamSpec> }>)[type]!.params;
  const names = Object.keys(params);
  for (const name of names) {
    if (input[name] === undefined) return reject("missing-parameter", `${type} is missing ${name}`);
  }
  const out: Record<string, unknown> = { type };
  for (const name of names) {
    const v = validateParam(params[name]!, input[name], `${type}.${name}`);
    if (!v.ok) return v;
    out[name] = v.value;
  }
  const extra = extraKeys(input, ["type", ...names]);
  if (extra.length > 0) return reject("invalid-parameter", `${type} has unknown key(s): ${extra.join(", ")}`);
  return ok(out as unknown as Action);
}

function validateRequestUnsafe(input: unknown): Validated<ValidRequest> {
  if (!isPlainObject(input)) {
    return reject("invalid-parameter", `a request must be an object {source, action}, got ${show(input)}`);
  }
  if (input.source === undefined) return reject("missing-parameter", "the request is missing source");
  if (input.action === undefined) return reject("missing-parameter", "the request is missing action");
  const source = validateSource(input.source);
  if (!source.ok) return source;
  const extra = extraKeys(input, ["source", "action", "owner"]);
  if (extra.length > 0) return reject("invalid-parameter", `the request has unknown key(s): ${extra.join(", ")}`);
  const owner = input.owner;
  if (owner !== undefined && (typeof owner !== "string" || owner.length === 0 || owner.length > OWNER_MAX_LENGTH)) {
    return reject("invalid-parameter", `owner must be a string of 1 to ${OWNER_MAX_LENGTH} characters`);
  }
  const action = validateActionUnsafe(input.action);
  if (!action.ok) return action;
  return ok(owner === undefined
    ? { source: source.value, action: action.value }
    : { source: source.value, owner, action: action.value });
}

const guarded = <T>(f: (input: unknown) => Validated<T>) => (input: unknown): Validated<T> => {
  try {
    return f(input);
  } catch {
    // A getter or proxy trap threw while the input was being read.
    return reject("invalid-parameter", "the input could not be read");
  }
};

export function validateSource(input: unknown): Validated<Source> {
  return oneOf(SOURCES, input)
    ? ok(input as Source)
    : reject("invalid-parameter", `source must be one of ${SOURCES.join(", ")}; got ${show(input)}`);
}

export const validateAction: (input: unknown) => Validated<Action> = guarded(validateActionUnsafe);
export const validateRequest: (input: unknown) => Validated<ValidRequest> = guarded(validateRequestUnsafe);
