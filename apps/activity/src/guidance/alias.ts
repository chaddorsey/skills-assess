// Plan 033: a short opaque alias of an id (FNV-1a). The journal never carries the record's own session id or a long
// composite key; it carries this.
export function alias(prefix: string, id: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return `${prefix}-${h.toString(36)}`;
}
