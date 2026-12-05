#!/usr/bin/env node
// B0 (plan 015): the log-to-record converter. Turns each cohort student's events on the nine Flood Explorer
// placements into the evidence record our flood page writes (apps/activity/src/evidence/record.ts with flood's run
// lifecycle), so our readers run on it unchanged. Method, decisions and the mapping table:
// docs/analysis/flood-data/B0-converter.md.
//
//   node tools/flood-data/b0-convert.mjs            # all cohort students with placement events
//
// Reads through cc-data (b0-events.sql, b0-answers.sql, prefixed with cohort.sql and events-cte.sql as run.sh does).
// Writes ONLY under /Users/chaddorsey/hazbot-data/flood/analysis/records/:
//   key.csv                  opaque id -> student id (the only file naming students)
//   <opaque>/record.jsonl    the record: one evidence entry per line (exportJsonl's format)
//   <opaque>/answers.jsonl   sidecar: one answer SAVE per line (question id, type, time, version, text length only)
//   manifest.json            what was converted, with counts (data side; student-level by construction)
// Prints aggregates only. Deterministic: the same data give the same bytes (no clock, no randomness).
//
// What each record holds, in the order createRecord would append it for the same stream:
//   - a `session` entry when a visit begins in an Activity Player session other than the previous visit's
//     (a page load), with a made-up session id `b0-<opaque>-<n>`; `rung` is the record's current rung, as
//     createRecord sets it (null before the first rung);
//   - a `rung` entry at the start of every visit (setRung on entering the page);
//   - one `student-event` per log event: name = the log's event name, data = the log's parameters (absent when
//     they are empty, as our host's stream has no `data` for a parameterless event), actor student, causeSeq null,
//     assistance unaided, supportSeq null (no Hazbot: every act was unaided);
//   - an `abandoned` entry right after the event that resets an open run, from flood's lifecycle tracked over the
//     WHOLE record (createRecord's tracker persists across rungs and reloads; run-lifecycle.ts says so).
//   `at` is the event's client millisecond timestamp; a session or rung entry takes the first event's.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const ROOT = "/Users/chaddorsey/hazbot-data/flood";
const OUT = path.join(ROOT, "analysis", "records");

function query(file) {
  const sql = [path.join(here, "cohort.sql"), path.join(here, "events-cte.sql"), path.join(here, file)]
    .map((f) => readFileSync(f, "utf8"))
    .join("\n")
    .split("\n")
    .filter((l) => !/^\s*--/.test(l))
    .join("\n");
  const r = spawnSync(
    "cc-data",
    ["query", "--dataset", "l=learn.concord.org/flood-2517-completers", "--dataset", "a=learn.concord.org/flood-2517-completers-answers",
      "--allow-dir", ROOT, "--format", "jsonl", sql],
    { env: { ...process.env, CC_DATA_ROOT: ROOT }, maxBuffer: 1 << 30, encoding: "utf8" },
  );
  if (r.status !== 0) throw new Error(`cc-data failed on ${file} (exit ${r.status})`);
  return r.stdout.split("\n").filter((l) => l.trim() !== "").map((l) => JSON.parse(l));
}

// Flood's run lifecycle, as apps/activity/src/sims/flooding-model/run-lifecycle.ts. The verification harness
// rebuilds every record through the app's own createRecord and compares bytes, so a difference here would show.
const RESETS = new Set(["SimulationRestarted", "SimulationReloaded", "TopBarReloadButtonClicked"]);
function tracker() {
  let open = null;
  let finished = false;
  const reset = () => {
    finished = false;
    if (open === null) return null;
    const s = open;
    open = null;
    return s;
  };
  return (name, data, seq) => {
    if (name === "SimulationStarted") {
      if (open === null && !finished) open = seq;
      return null;
    }
    if (name === "SimulationEnded") {
      if (data?.reason !== "ByItself") return reset();
      finished = true;
      open = null;
      return null;
    }
    return RESETS.has(name) ? reset() : null;
  };
}

const opaqueOf = (sid) => createHash("sha256").update(`b0:${sid}`).digest("hex").slice(0, 12);

function emptyParams(p) {
  if (p === null || p === undefined || p === "" || p === "null") return true;
  const v = JSON.parse(p);
  return v === null || (typeof v === "object" && !Array.isArray(v) && Object.keys(v).length === 0);
}

function convert(rows, opaque) {
  const entries = [];
  let seq = 0;
  let rung = null;
  let lastSession = null;
  let lastSeg = null;
  let sessions = 0;
  const observe = tracker();
  const push = (at, body) => {
    const e = { seq: ++seq, at, rung, ...body };
    entries.push(e);
    return e;
  };
  for (const r of rows) {
    if (r.seg !== lastSeg) {
      if (r.session !== lastSession) {
        sessions++;
        push(r.ts_ms, { kind: "session", sessionId: `b0-${opaque}-${sessions}`, persisted: true, sim: "flooding-model" });
        lastSession = r.session;
      }
      rung = r.page_id;
      push(r.ts_ms, { kind: "rung", enteredRung: r.page_id });
      lastSeg = r.seg;
    }
    const body = { kind: "student-event", name: r.event };
    let data;
    if (!emptyParams(r.parameters)) {
      data = JSON.parse(r.parameters);
      body.data = data;
    }
    const e = push(r.ts_ms, { ...body, actor: "student", causeSeq: null, assistance: "unaided", supportSeq: null });
    const abandonedStart = observe(r.event, data, e.seq);
    if (abandonedStart !== null) push(r.ts_ms, { kind: "abandoned", startedSeq: abandonedStart });
  }
  return entries;
}

// The record seq of the last entry at or before `at` (0 = before the record's first entry).
function afterSeq(entries, at) {
  let s = 0;
  for (const e of entries) {
    if (e.at <= at) s = e.seq;
    else break;
  }
  return s;
}

const events = query("b0-events.sql");
if (events.some((r) => r.has_answer_text)) throw new Error("an event on a placement carries answer_text: stopped, nothing written");
const answers = query("b0-answers.sql");

const byStudent = new Map();
for (const r of events) {
  if (!byStudent.has(r.student_id)) byStudent.set(r.student_id, []);
  byStudent.get(r.student_id).push(r);
}
const answersBy = new Map();
for (const a of answers) {
  if (!answersBy.has(a.student_id)) answersBy.set(a.student_id, []);
  answersBy.get(a.student_id).push(a);
}

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
// Every student with placement events or answer saves; one with saves only gets an empty record (no placement event).
const students = [...new Set([...byStudent.keys(), ...answersBy.keys()])].sort((a, b) => Number(a) - Number(b));
const key = ["opaque,student_id"];
const manifest = { unit: "015-B0", records: [] };
let entriesTotal = 0;
let saves = 0;
for (const sid of students) {
  const opaque = opaqueOf(sid);
  key.push(`${opaque},${sid}`);
  const entries = convert(byStudent.get(sid) ?? [], opaque);
  const dir = path.join(OUT, opaque);
  mkdirSync(dir);
  writeFileSync(path.join(dir, "record.jsonl"), entries.map((e) => JSON.stringify(e) + "\n").join(""));
  const side = (answersBy.get(sid) ?? []).map((a) => {
    const at = Date.parse(a.created_at);
    return { at, questionId: a.question_id, questionType: a.question_type, version: a.version, textLength: a.text_length,
      activity: a.act ?? null, page: a.pg ?? null, afterSeq: afterSeq(entries, at) };
  });
  side.sort((x, y) => x.at - y.at || (x.questionId < y.questionId ? -1 : x.questionId > y.questionId ? 1 : 0) || x.version - y.version);
  writeFileSync(path.join(dir, "answers.jsonl"), side.map((s) => JSON.stringify(s) + "\n").join(""));
  manifest.records.push({ opaque, entries: entries.length, answerSaves: side.length });
  entriesTotal += entries.length;
  saves += side.length;
}
writeFileSync(path.join(OUT, "key.csv"), key.join("\n") + "\n");
writeFileSync(path.join(OUT, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
const emptyRecords = students.filter((s) => !byStudent.has(s)).length;
console.log(`records: ${students.length} (of them empty, no placement event: ${emptyRecords < 5 && emptyRecords > 0 ? "fewer than 5" : emptyRecords}); placement events in: ${events.length}; entries out: ${entriesTotal}; answer saves in: ${answers.length}; in sidecars: ${saves}`);
