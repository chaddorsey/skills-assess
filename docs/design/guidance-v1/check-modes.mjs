// Offline design examples only. No live client, enrollment, permissions, API requests or rendering.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
const read = p => JSON.parse(readFileSync(p,'utf8'))
const local = p => read(new URL(p,import.meta.url))
const {modes,owners,inventory,events} = local('mode-trials.json')
const {context} = local('directive-trials.json')
const bytes = x => Buffer.byteLength(JSON.stringify(x),'utf8')

// Decisions happen before dispatch. This example assumes a synthetic, already eligible boundary.
function route(mode, boundary, {quiet=false,active=false,provider=true,localMatch=true}={}) {
  if (!modes.includes(mode)) return 'unavailable'
  if (mode==='original') return 'native'
  if (mode==='shadow') return 'native-observed'
  if (active || (quiet && boundary!=='tool-request')) return 'wait'
  const localOwner = mode==='local' ||
    (mode==='collaborative' && ['storyboard-local','tool-request'].includes(boundary))
  if (localOwner) return localMatch ? 'local' : 'wait'
  return provider && boundary!=='storyboard-local' ? 'partner' : 'unavailable'
}
assert.equal(new Set(modes).size,5)
for (const [m,b,o] of owners) assert.equal(route(m,b),o)
assert.equal(route('local','review',{provider:false}),'local')
assert.equal(route('partner','review',{localMatch:false}),'partner')
assert.equal(route('collaborative','review',{provider:false}),'unavailable')
assert.equal(route('collaborative','tool-request',{quiet:true}),'local')
for (const m of ['local','partner','collaborative']) {
  assert.equal(route(m,'review',{active:true}),'wait')
  assert.equal(route(m,'review',{quiet:true}),'wait')
}
const offered = (eligible,capabilities) => eligible.filter(([id,op]) =>
  capabilities.registered.includes(id) || (op && capabilities.operations.includes(op))).map(([id])=>id)
const syntheticFull = {registered:inventory.map(([id])=>id),operations:[]}
const ap = {registered:[],operations:[...context.interactive_context.capabilities.operations,'no_reply']}
assert.deepEqual(offered(inventory,ap),inventory.slice(0,4).map(([id])=>id))
const eligible = inventory.filter(([id])=>id!=='ask-owl')
assert.deepEqual(offered(eligible,syntheticFull),eligible.map(([id])=>id))
assert(!offered(eligible,syntheticFull).includes('ask-owl'))
assert.equal(offered(inventory,syntheticFull).length,14)

// Deterministic illustration of the fixed AP window vs the proposed scoped Hazbot extension.
// One sink, visit and interactive in this fixture. Real keys include these and the activity epoch.
const setting = n => ['WindUpdated','ZoneUpdated','ZonesCountChanged'].includes(n)
function reduceBurst(rows, extended) {
  const pending = new Map(), out=[]
  function flush(ms) {
    const due = [...pending].filter(([,v])=>v.deadline<=ms)
    due.sort(([,a],[,b])=>extended ? a.seq-b.seq : a.deadline-b.deadline)
    for (const [k,v] of due) {out.push(v); pending.delete(k)}
  }
  rows.forEach(([ms,name,run,zone,field,value],i)=>{
    flush(ms)
    const seq=i+1, item={seq,ms,name,run,zone,field,value,deadline:ms+3000,source:[seq]}
    if (extended && !setting(name)) {flush(Infinity);out.push(item);return}
    const key = JSON.stringify(extended ? [run,name,zone,field] : [name])
    const old=pending.get(key)
    if (old) {item.deadline=old.deadline; item.source=[...old.source,seq]}
    pending.set(key,item)
  })
  flush(Infinity)
  // The example extension reconstructs a local sealed prefix in source order.
  return extended ? out.sort((a,b)=>a.seq-b.seq) : out
}
const burst = events.slice(0,10)
const base = reduceBurst(burst,false), rich = reduceBurst(burst,true)
assert.equal(base.filter(e=>e.name==='SimulationEnded').length,1)
assert.equal(rich.filter(e=>e.name==='SimulationEnded').length,2)
assert.deepEqual(rich.map(x=>x.seq),[3,4,5,6,7,8,9,10])
assert.deepEqual(rich[1].source,[1,2,4])
assert.equal(rich[1].value,0)
assert.deepEqual(reduceBurst(events,true).slice(-3).map(x=>x.value),[1,1,2])
assert.deepEqual(reduceBurst([0,2999,3001].map(ms=>[ms,...events[0].slice(1)]),false).map(x=>x.ms),[2999,3001])

// Project only the two completed synthetic runs. Later artifact events never leak into this cutoff.
const p=context.between_turn_activity, opportunity=p.events[0]
const projected=structuredClone(context)
const iv=projected.between_turn_activity
const when=ms=>new Date(Date.parse(opportunity.occurred_at)-1400+ms).toISOString()
iv.events=rich.map((e,i)=>({
  event_id:'synthetic-'+e.seq,observation_cursor:String(i+1),name:e.name,actor:'student',
  occurred_at:when(e.ms),run_id:e.run,details:e.field?{zone:e.zone,[e.field]:e.value}:{}
}))
iv.to_revision=String(iv.events.length+1)
iv.events.push({...opportunity,observation_cursor:iv.to_revision})
const snap=projected.interactive_context.snapshot
snap.claimRevision=null
snap.claimLinkedRunCount=null
snap.priorToolHelp=null
snap.storyboardEditActive=null
// Local burst reductions are recorded separately from the service's interval folds.
const loss={source:burst.length,scopedEvents:rich.length,replaced:burst.length-rich.length}
assert.equal(loss.replaced,2)
assert.equal(iv.events.at(-1).name,'APOpportunityObserved')
assert.equal(iv.events.at(-1).observation_cursor,iv.to_revision)
assert(iv.events.length<=12 && bytes(projected)<=24576)
assert(Object.keys(snap).length<=12)
assert(!JSON.stringify(projected).includes('ClaimCommitted'))
assert(bytes('🔥'.repeat(6200))>24576)

// Keep the opportunity last. Test event count and byte pressure separately.
// This tests fold priority only, not provider Attention credits or production receipt accounting.
function fit(rows,limit) {
  const keep=[...rows], folded=[]
  const priority=x=>setting(x.name)?0:x.name==='SimulationEnded'?2:1
  while (keep.length>12 || bytes(keep)>limit) {
    if (keep.length===1) return null
    let first=0
    for(let i=1;i<keep.length-1;i++) if(priority(keep[i])<priority(keep[first])) first=i
    folded.push(keep.splice(first,1)[0])
  }
  return {keep,folded}
}
const over=fit([...iv.events.slice(0,-1),...Array(8).fill({name:'Sample'}),opportunity],24576)
assert.equal(over.keep.length,12)
assert.deepEqual(over.folded.slice(0,4).map(x=>x.name),['WindUpdated','WindUpdated','WindUpdated','ZoneUpdated'])
assert.equal(over.keep.filter(x=>x.name==='SimulationEnded').length,2)
assert.equal(over.keep.at(-1),opportunity)
assert.equal(fit(iv.events,bytes(iv.events)-1).folded.length,1)
assert.equal(fit(iv.events,1),null)
function advance(epoch,ack,sentTo,receipt) {
  if (!receipt || epoch!==receipt.epoch || !Number.isSafeInteger(receipt.to) ||
      receipt.to<=ack || receipt.to>sentTo || !['reply','no_reply','suppressed'].includes(receipt.outcome)) return ack
  return receipt.to
}
for(const [epoch,to,outcome,expected] of [['a',9,'suppressed',9],['a',9,'no_reply',9],['b',9,'reply',3],
  ['a',10,'reply',3],['a',2,'reply',3],['a',9,'failure',3],['a',6,'reply',6]]) {
  assert.equal(advance('a',3,9,{epoch,to,outcome}),expected)
}
if(process.argv[2]) {
  const Ajv=createRequire(import.meta.url)('ajv')
  const check=new Ajv({allErrors:true}).compile(read(join(process.argv[2],'ap.context.v1.schema.json')))
  assert(check(projected),JSON.stringify(check.errors))
  console.log('Synthetic compact context passed the supplied AP context schema.')
}
console.log('Five mode examples, illustrative move coverage, burst, fold and cursor checks passed.')
console.log({loss,apWindowEvents:base.length,projectedBytes:bytes(projected),includingBoundary:iv.events.length})
