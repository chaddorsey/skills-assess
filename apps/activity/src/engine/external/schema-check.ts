// A small JSON Schema checker for exactly the keywords snapshot.schema.json
// uses (no library is installed, and none is added): $ref into $defs, type
// (one or a list), const, enum, anyOf, required, properties,
// additionalProperties (false or a schema), items, maxItems, maxLength,
// minimum. Returns the list of problems, empty when the value conforms. An
// unknown keyword in the schema is itself a problem, so the checker cannot
// silently ignore part of a schema it was handed.
type Schema = Record<string, unknown>;

const KNOWN = new Set([
  "$schema", "$id", "title", "$defs", "$ref", "type", "const", "enum", "anyOf", "required",
  "properties", "additionalProperties", "items", "maxItems", "maxLength", "minimum",
]);

const typeOf = (v: unknown): string => (v === null ? "null" : Array.isArray(v) ? "array" : typeof v);
const isType = (v: unknown, t: string): boolean => {
  if (t === "integer") return typeof v === "number" && Number.isInteger(v);
  if (t === "number") return typeof v === "number" && Number.isFinite(v);
  return typeOf(v) === t;
};
const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);

export function checkSchema(root: Schema, value: unknown): string[] {
  const defs = (root.$defs ?? {}) as Record<string, Schema>;
  const problems: string[] = [];

  const run = (schema: Schema, v: unknown, at: string): string[] => {
    const out: string[] = [];
    for (const k of Object.keys(schema)) if (!KNOWN.has(k)) out.push(`${at}: the checker does not know the schema keyword ${k}`);
    if (typeof schema.$ref === "string") {
      const target = defs[schema.$ref.replace("#/$defs/", "")];
      if (!target) return [...out, `${at}: no definition ${schema.$ref}`];
      return [...out, ...run(target, v, at)];
    }
    if ("const" in schema && !same(schema.const, v)) out.push(`${at}: must be ${JSON.stringify(schema.const)}`);
    if (Array.isArray(schema.enum) && !schema.enum.some((e) => same(e, v))) out.push(`${at}: not one of the allowed values`);
    if (schema.type !== undefined) {
      const types = Array.isArray(schema.type) ? (schema.type as string[]) : [schema.type as string];
      if (!types.some((t) => isType(v, t))) return [...out, `${at}: expected ${types.join(" or ")}, got ${typeOf(v)}`];
    }
    if (Array.isArray(schema.anyOf)) {
      const branches = (schema.anyOf as Schema[]).map((s) => run(s, v, at));
      if (!branches.some((b) => b.length === 0)) out.push(`${at}: matches none of the alternatives (${branches.map((b) => b[0]).join(" | ")})`);
    }
    if (typeof v === "string") {
      if (typeof schema.maxLength === "number" && v.length > schema.maxLength) out.push(`${at}: ${v.length} characters; the limit is ${schema.maxLength}`);
    }
    if (typeof v === "number" && typeof schema.minimum === "number" && v < schema.minimum) out.push(`${at}: below ${schema.minimum}`);
    if (Array.isArray(v)) {
      if (typeof schema.maxItems === "number" && v.length > schema.maxItems) out.push(`${at}: ${v.length} items; the limit is ${schema.maxItems}`);
      if (schema.items) v.forEach((x, i) => out.push(...run(schema.items as Schema, x, `${at}[${i}]`)));
    }
    if (v !== null && typeof v === "object" && !Array.isArray(v)) {
      const o = v as Record<string, unknown>;
      for (const r of (schema.required as string[] | undefined) ?? []) if (!(r in o)) out.push(`${at}: missing ${r}`);
      const props = (schema.properties ?? {}) as Record<string, Schema>;
      for (const [k, x] of Object.entries(o)) {
        if (k in props) out.push(...run(props[k]!, x, `${at}.${k}`));
        else if (schema.additionalProperties === false) out.push(`${at}: unknown key ${k}`);
        else if (schema.additionalProperties && typeof schema.additionalProperties === "object") {
          out.push(...run(schema.additionalProperties as Schema, x, `${at}.${k}`));
        }
      }
    }
    return out;
  };

  problems.push(...run(root, value, "$"));
  return problems;
}
