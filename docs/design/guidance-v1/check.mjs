// Offline contract examples only. No student records, runtime imports or transport.
import {strict as assert} from 'node:assert';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
const Ajv = createRequire(import.meta.url)('ajv');
const read = name => JSON.parse(readFileSync(new URL(name, import.meta.url), 'utf8'));
const schema = read('advisor.schema.json');
const cases = read('examples.json');
const validator = type => new Ajv().compile({
  definitions:schema.definitions, $ref:'#/definitions/'+type
});
const requestOK=validator('request'), responseOK=validator('response');
const unique = list => new Set(list.map(x=>x.id)).size === list.length;
function validRequest(q) {
  return requestOK(q) && unique(q.facts) && unique(q.options) &&
    q.facts.every(f=>f.seqs.every(s=>s<=q.throughSeq) && (f.value==='unknown'||f.seqs.length)) &&
    q.options.every(o=>o.id!=='wait' && o.facts.every(id=>q.facts.some(f=>f.id===id)) &&
      (o.channel!=='gesture'||(o.dialogue===null&&o.ceiling==='cue')));
}
// Host validation sketch. Product also needs context binding, atomic budget, menu recheck and authorization.
function choose(q,r,current,elapsed,consumed) {
  if (!validRequest(q)||!responseOK(r)||consumed||elapsed<0||elapsed>=q.expiresInMs||
      r.revision!==current||r.revision!==q.revision||r.request!==q.request||!q.remaining||
      r.choice==='wait') return 'wait';
  const o=q.options.find(x=>x.id===r.choice);
  return o && r.basis.length && r.basis.every(id=>o.facts.includes(id)) ? o.id : 'wait';
}
for(const {request:q,response:r,journal} of cases){
  assert.ok(validRequest(q));assert.ok(responseOK(r));
  assert.equal(choose(q,r,q.revision,100,false),r.choice);
  assert.equal(choose(q,r,q.revision,100,true),'wait');
  assert.equal(choose(q,r,q.revision,q.expiresInMs,false),'wait');
  assert.equal(choose(q,r,'edited',50,false),'wait');
  assert.equal(choose({...q,remaining:0},r,q.revision,50,false),'wait');
  for(const patch of [{choice:'wait'},{choice:'invented'},{basis:['elsewhere']},{request:'other'},{words:'unreviewed'},{actions:[]}]){
    assert.equal(choose(q,{...r,...patch},q.revision,100,false),'wait');
  }
  assert.ok(!validRequest({...q,rawText:'unreviewed'}));
  assert.ok(!validRequest({...q,throughSeq:1}));
  let last=q.throughSeq;
  journal.forEach((e,i)=>{assert.equal(e.j,i+1);assert.ok(e.atSeq>=last);last=e.atSeq;});
}
const [wild,flood]=cases;
assert.equal(choose(flood.request,flood.response,'edited',100,false),flood.journal[1].choice);
assert.ok(!flood.journal.some(x=>x.kind==='reserved'));
assert.equal(wild.journal.find(x=>x.kind==='observed').outcome,wild.request.options[0].onSuccess);
assert.equal(wild.journal.find(x=>x.kind==='observed').actor,'student');
console.log('Two proposed exchanges and their failure cases passed. No actions dispatched.');

// Audit the reduced journal excerpts in examples.json. Full product rows also need
// generation, timing, visit and independently verified native evidence references.
function validateExcerpt({request:q,journal}){
  const opportunities=new Set(), decisions=new Map(), episodes=new Map();
  let last=q.throughSeq, open=null;
  for(const [index,row] of journal.entries()){
    assert.equal(row.j,index+1);
    assert.ok(Number.isSafeInteger(row.atSeq)&&row.atSeq>=last);
    last=row.atSeq;
    const past=seq=>assert.ok(Number.isSafeInteger(seq)&&seq>0&&seq<=last);
    if(row.kind==='detected'){
      assert.ok(!opportunities.has(row.opportunity));
      opportunities.add(row.opportunity);
      row.basis.forEach(past);
    }else if(row.kind==='decided'){
      assert.ok(opportunities.has(row.opportunity)&&!decisions.has(row.decision));
      const option=q.options.find(o=>o.id===row.choice);
      assert.ok(option||row.choice==='wait');
      decisions.set(row.decision,{option,used:false});
    }else if(row.kind==='reserved'){
      const d=decisions.get(row.decision);
      assert.ok(d?.option&&!d.used&&!episodes.has(row.episode)&&open===null);
      d.used=true;
      if(d.option.ceiling==='cue')assert.equal(row.ceiling,1);
      episodes.set(row.episode,{phase:'reserved',option:d.option,taken:false});
      open=row.episode;
    }else{
      const ep=episodes.get(row.episode);
      assert.ok(ep);
      if(row.kind==='linked'){
        assert.equal(ep.phase,'closed');
        past(row.artifactSeq);
        continue;
      }
      assert.equal(open,row.episode);
      if(row.kind==='accepted'){
        assert.equal(ep.phase,'reserved');
        past(row.supportSeq);
        ep.phase='accepted';
      }else if(row.kind==='rendered'){
        assert.equal(ep.phase,'accepted');
        assert.equal(row.channel,ep.option.channel);
        past(row.actionSeq);
        ep.phase='rendered';
      }else if(row.kind==='observed'){
        assert.equal(ep.phase,'rendered');
        past(row.evidenceSeq);
        ep.taken ||= row.actor==='student'&&row.outcome===ep.option.onSuccess;
      }else if(row.kind==='closed'){
        if(row.reason==='taken'){assert.ok(ep.taken);past(row.uptakeSeq);}
        ep.phase='closed';open=null;
      }else assert.fail('Unknown row in example');
    }
  }
  assert.equal(open,null);
}
cases.forEach(validateExcerpt);
const changed=(entry,patch)=>({...wild,journal:wild.journal.map(r=>r.kind===entry?{...r,...patch}:r)});
for(const bad of [
  changed('observed',{actor:'hazbot'}),
  changed('accepted',{supportSeq:99}),
  changed('reserved',{ceiling:4}),
  changed('decided',{choice:'wait'}),
  changed('linked',{episode:'missing'}),
  {...wild,journal:[...wild.journal,{...wild.journal[2],j:9,atSeq:58,episode:'e2'}]},
  {...wild,journal:wild.journal.slice(0,5)}
])assert.throws(()=>validateExcerpt(bad));
console.log('Journal excerpts passed. Seven invalid variants rejected.');
