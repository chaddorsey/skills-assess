// Plan 033, unit G4: a recorded advisor. It answers from a list written beforehand, after a stated delay on the
// caller's clock. No model, no service, no network: a recording is how a reply is replayed against the same frozen
// reading the local selector saw. `raw` is handed back exactly as recorded (it may be malformed on purpose).
export interface RecordedReply {
  // Milliseconds after the request was sent that the reply arrives.
  readonly afterMs: number;
  // The reply as it arrived. `{{request}}` and `{{revision}}` in string values are filled from the request it answers.
  readonly raw: unknown;
}
export interface RecordedAdvisor {
  // The replies to one request, in arrival order (more than one models a duplicate).
  repliesTo(request: { readonly request: string; readonly revision: string }): { readonly atMs: number; readonly raw: unknown }[];
}

const fill = (x: unknown, vars: Record<string, string>): unknown => {
  if (typeof x === "string") return x.replace(/\{\{(\w+)\}\}/g, (_, k: string) => vars[k] ?? "");
  if (Array.isArray(x)) return x.map((v) => fill(v, vars));
  if (x !== null && typeof x === "object") return Object.fromEntries(Object.entries(x).map(([k, v]) => [k, fill(v, vars)]));
  return x;
};

export function createRecordedAdvisor(replies: readonly RecordedReply[], sentAtMs: number): RecordedAdvisor {
  return {
    repliesTo: (request) => replies.map((r) => ({ atMs: sentAtMs + r.afterMs, raw: fill(r.raw, { request: request.request, revision: request.revision }) })),
  };
}
