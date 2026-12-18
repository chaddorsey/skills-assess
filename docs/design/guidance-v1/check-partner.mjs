// Offline documentation smoke test for Plan 033. No network, secrets or app imports.
// Intentionally limited to this single-highlight example. It is not the provider schema
// validator, a live capability/basis check or a production delivery implementation.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const example = JSON.parse(readFileSync(new URL("activity-player-wind-example.json", import.meta.url), "utf8"));
const { context: c, reply, noReply } = example;
const ui = c.interactive_context;
assert.equal(c.schema_version, "ap.context_packet.v1");
assert.equal(c.trigger.kind, "system_event");
assert.equal(c.trigger.reason, "run_completed");
assert.equal(c.between_turn_activity.events.at(-1).event_id, c.trigger.opportunity_id);
assert.equal(c.between_turn_activity.provenance.capture, "synthetic");
assert.equal(ui.snapshot.simulationConnected, false);
function snapshotOK(s) {
  return Object.keys(s).length <= 12 && Object.entries(s).every(([k, v]) =>
    Array.from(k).length <= 64 && (v === null || typeof v === "boolean" || Number.isFinite(v) ||
    (typeof v === "string" && Array.from(v).length > 0 && Array.from(v).length <= 64)));
}
assert(snapshotOK(ui.snapshot));
assert(!snapshotOK({...ui.snapshot, overflow:true}));
assert(!snapshotOK({...ui.snapshot, runA:"a".repeat(65)}));

function classify(r, live) {
  const trace = c.envelope.trace;
  const interval = c.between_turn_activity;
  const a = r.in_reply_to;
  if (r.schema_version !== "ap.response_packet.v1" ||
      a.client_request_id !== trace.client_request_id || a.investigation_id !== trace.investigation_id ||
      a.trigger_kind !== c.trigger.kind || a.trigger.opportunity_id !== c.trigger.opportunity_id ||
      a.page_id !== c.activity_context.page_id || a.accepted_activity.capture_epoch !== interval.capture_epoch ||
      a.accepted_activity.to_revision !== interval.to_revision) return "mismatch";
  if (r.disposition === "no_reply")
    return r.learner_message === null && r.directives.length === 0 ? "no_reply" : "invalid";
  if (r.disposition !== "reply" || !r.learner_message?.text || r.directives.length !== 1) return "invalid";
  const d = r.directives[0];
  if (live.visit !== c.activity_context.page_visit_id || live.revision !== ui.snapshot.claimRevision ||
      live.busy || [ui, live.ui].some(x => d.basis.state_epoch !== x.basis.state_epoch ||
      d.basis.state_cursor !== x.basis.state_cursor)) return "stale";
  if (d.op !== "highlight" || [ui, live.ui].some(x => d.target.interactive_id !== x.interactive_id ||
      !x.capabilities.target_ids.includes(d.target.target_id) || !x.capabilities.operations.includes(d.op)))
    return "unsupported";
  return "eligible-for-reservation";
}
const live = {visit:c.activity_context.page_visit_id, revision:ui.snapshot.claimRevision, busy:false, ui:structuredClone(ui)};
assert.equal(classify(reply, live), "eligible-for-reservation");
assert.equal(classify(noReply, live), "no_reply");
const faults = [
  ["invalid", r => { r.disposition = "no_reply"; }],
  ["mismatch", r => { r.in_reply_to.trigger.opportunity_id = "other"; }],
  ["mismatch", r => { r.in_reply_to.accepted_activity.to_revision = "99"; }],
  ["unsupported", r => { r.directives[0].target.target_id = "invented"; }],
  ["unsupported", r => { r.directives[0].op = "focus"; }],
  ["unsupported", (_, l) => { l.ui.capabilities.target_ids = []; }],
  ["stale", r => { r.directives[0].basis.state_cursor = "99"; }],
  ["stale", (_, l) => { l.ui.basis.state_epoch = "new"; }],
  ["stale", (_, l) => { l.revision++; }],
  ["stale", (_, l) => { l.visit = "next"; }],
  ["stale", (_, l) => { l.busy = true; }]
];
for (const [expected, mutate] of faults) {
  const r = structuredClone(reply);
  const l = structuredClone(live);
  mutate(r, l);
  assert.equal(classify(r, l), expected);
}
console.log(`Partner example: reply and intentional silence distinguished, ${faults.length} altered cases and 2 snapshot overflows rejected. No delivery or network.`);
