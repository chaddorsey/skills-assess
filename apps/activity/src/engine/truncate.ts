// Holding a snapshot's strings to a length (plan Unit E8), shared by wildfire's
// engine snapshot (external/snapshot.ts, which re-exports both) and flood's
// snapshot (sims/flooding-model/facts/snapshot.ts, plan 011 unit F4). Moved
// here verbatim from external/snapshot.ts in F4, because only
// features/engine.ts may import engine/external/ (actions/import-graph.test.ts).
// Pure.

// Cut `s` to at most `max` UTF-16 units without splitting a surrogate pair.
export function cut(s: string, max: number): string {
  if (s.length <= max) return s;
  const end = /[\ud800-\udbff]/.test(s[max - 1]!) ? max - 1 : max;
  return s.slice(0, end);
}

// Returns a deep copy of `value` with every string over `max` cut and marked.
// Objects get `<key>Truncated: true` beside the key; a long string inside an
// array is cut and the array's index is recorded in `<key>TruncatedAt` beside
// the array. `paths` collects every cut place, as `a.b[2].c`.
export function truncateStrings(value: unknown, max: number, paths: string[], at = "$"): unknown {
  if (typeof value === "string") return cut(value, max);
  if (Array.isArray(value)) return value.map((v, i) => truncateStrings(v, max, paths, `${at}[${i}]`));
  if (value !== null && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (typeof v === "string" && v.length > max) {
        out[k] = cut(v, max);
        out[`${k}Truncated`] = true;
        paths.push(`${at}.${k}`);
      } else if (Array.isArray(v) && v.some((x) => typeof x === "string" && x.length > max)) {
        const idx: number[] = [];
        out[k] = v.map((x, i) => {
          if (typeof x === "string" && x.length > max) {
            idx.push(i);
            paths.push(`${at}.${k}[${i}]`);
          }
          return truncateStrings(x, max, paths, `${at}.${k}[${i}]`);
        });
        out[`${k}TruncatedAt`] = idx;
      } else {
        out[k] = truncateStrings(v, max, paths, `${at}.${k}`);
      }
    }
    return out;
  }
  return value;
}
