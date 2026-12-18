// Offline examples. No dispatch, partner requests, DOM, credentials or student data.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
const read = path => JSON.parse(readFileSync(path, 'utf8'))
const local = file => read(new URL(file, import.meta.url))
const { cases } = local('agency-cases.json')
const { questions } = local('probes/library.json')
const { context, choices } = local('directive-trials.json')
const ids = new Set(questions.map(x => x.id))
assert.equal(new Set(cases.map(x => x.id)).size, cases.length)
assert.equal(ids.size, 147)
assert(questions.every(x => x.autoEnabled === false))
for (const row of cases) {
  for (const k of ['id','route','initial','event','expected','forbidden']) assert(row[k]?.trim())
  if (row.probe) assert(ids.has(row.probe), row.probe)
}
for (const route of ['A2','A3','A4','A5','G5','shared','AP','extension'])
  assert(cases.some(x => x.route === route))
const ui = context.interactive_context
// Narrow guard for these synthetic examples only. Host checks must also run at each step.
function usable(reply, live=ui) {
  if (reply.disposition !== 'reply' || !reply.learner_message?.text || reply.directives.length !== 1) return false
  const [d] = reply.directives
  if (!['highlight','focus','tour'].includes(d.op) || d.tier !== 'observe') return false
  const steps = d.op === 'tour' ? d.steps : [d]
  if (!steps?.length || steps.length > 8) return false
  if (d.op === 'tour' && (steps.some(s => s.advance !== 'learner_next' || !s.step_id || !s.caption) ||
      new Set(steps.map(s => s.step_id)).size !== steps.length)) return false
  return [ui,live].every(i => i.capabilities.operations.includes(d.op) &&
    d.basis.state_epoch === i.basis.state_epoch && d.basis.state_cursor === i.basis.state_cursor &&
    steps.every(s => s.target.interactive_id === i.interactive_id &&
      i.capabilities.target_ids.includes(s.target.target_id)))
}
for (const op of ['highlight','focus','tour']) {
  assert.equal(choices[op].directives[0].op,op)
  assert(usable(choices[op]))
  assert(!usable(choices[op],{...ui,basis:{...ui.basis,state_cursor:'changed'}}))
}
assert.equal(choices.no_reply.disposition,'no_reply')
assert.equal(choices.no_reply.learner_message,null)
assert.deepEqual(choices.no_reply.directives,[])
assert(!usable(choices.no_reply))
const invalid = structuredClone(choices.tour)
invalid.directives[0].steps[1].target.target_id = 'missing'
assert(!usable(invalid))
const wrong = structuredClone(choices.tour)
wrong.directives[0].steps[1].target.interactive_id = 'other'
assert(!usable(wrong))
const family = structuredClone(choices.highlight)
family.directives[0].op = 'siblingPointAt'
assert(!usable(family))
const automatic = structuredClone(choices.tour)
automatic.directives[0].steps[0].advance = 'timer'
assert(!usable(automatic))
console.log(cases.length,'scenario records checked for completeness and probe references. Synthetic directive guards passed.')
if (process.argv[2]) {
  const Ajv = createRequire(import.meta.url)('ajv')
  const validator = key => new Ajv({allErrors:true}).compile(read(join(process.argv[2],'ap.'+key+'.v1.schema.json')))
  const request = validator('context'), response = validator('response')
  assert(request(context),JSON.stringify(request.errors))
  for (const reply of Object.values(choices)) assert(response(reply),JSON.stringify(response.errors))
  assert(!response(family))
  assert(!response(automatic))
  assert(response(invalid)) // Shape alone cannot detect an unadvertised target.
  console.log('AP context and four synthetic responses passed supplied schemas. Unsupported operation and timer advance rejected.')
} else console.log('Full schema check skipped. Pass the pinned schema directory to enable it.')
