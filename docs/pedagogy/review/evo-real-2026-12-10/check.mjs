#!/usr/bin/env node
// Plan 028, unit QD: throwaway check of the four data files in this folder. Run: node check.mjs  (exit 0 = all pass)
import {readFileSync,existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {dirname,join} from 'node:path';
import {measure} from '../../../../scripts/pedagogy-reading.mjs';
const PAGES='docs/pedagogy/evolution-readiness/PAGES.md', TE='docs/pedagogy/evolution-readiness/TEACHER-EDITION.md';
const HERE=dirname(fileURLToPath(import.meta.url));
const T='/Users/chaddorsey/.hazbot-worktrees/er-teacher/', PICS='/Users/chaddorsey/.hazbot-worktrees/er-pictures/apps/activity/public';
const j=f=>JSON.parse(readFileSync(join(HERE,f),'utf8'));
// whitespace normalisation of a source: block-quote and bullet markers and bold markers removed, runs of whitespace one space
const norm=s=>s.replace(/^﻿/,'').split('\n').map(l=>l.replace(/^\s*>\s?/,'').replace(/^\s*\*\s/,'')).join(' ').replace(/\*\*/g,'').replace(/\s+/g,' ').trim();
const srcCache={}; const src=p=>srcCache[p]??=norm(readFileSync(T+p,'utf8'));
const has=(p,t)=>src(p).includes(norm(t));
const MODEL21=new Set(['a1p3','a1p4','a2p2','a2p7','a3p2','a3p5','a4p2','a4p3','a5p2','a5p4','a6p2','a6p4','a7p3','a7p5','a8p4','a8p6','a9p4','a9p5','a10p5','a10p8','a10p9']);
const bad=[]; let n={verbatimChecked:0,sentenceRows:0,titles:0,ids:0,pageIds:0,prompts:0};
const fail=m=>bad.push(m);
const pass=s=>{const m=measure(s);return m.words<=25&&m.chars<=118;};
const qf=j('questions-real.json'), dk=j('decks-real.json'), op=j('opening-real.json'), pr=j('prompts-real.json');
const ids=new Set(); const uid=(id,w)=>{n.ids++; if(ids.has(id)) fail('duplicate id '+id+' ('+w+')'); ids.add(id);};
// questions
if(qf.questions.length!==10) fail('questions: not 10');
for(const q of qf.questions){ uid(q.id,'question');
  n.verbatimChecked++; if(q.basis==='verbatim'&&!has(q.source,q.text)) fail(q.id+' text not in '+q.source);
  const m=measure(q.text); if(q.reading.words!==m.words||q.reading.chars!==m.chars) fail(q.id+' reading numbers stale');
  if(!pass(q.text)){ if(!q.studentForm) fail(q.id+' fails bar without studentForm'); }
  if(q.studentForm){ n.verbatimChecked++; if(!norm(q.text).includes(norm(q.studentForm))) fail(q.id+' studentForm not a span of text'); if(!pass(q.studentForm)) fail(q.id+' studentForm fails bar'); if(!q.studentFormWhy) fail(q.id+' no studentFormWhy'); }
  for(const p of q.pages){n.pageIds++; if(!MODEL21.has(p)) fail(q.id+' page '+p+' not a model page');}
}
// decks
const rowById=new Map(); for(const r of dk.rows){ uid(r.id,'deck row'); rowById.set(r.id,r); }
const qids=new Set(qf.questions.map(q=>q.activity));
for(const r of dk.rows){
  if(r.basis==='verbatim'){ n.verbatimChecked++; if(!has(r.source,r.text)) fail(r.id+' not verbatim in '+r.source+': '+r.text); }
  if(r.basis==='paraphrase'){ n.verbatimChecked++; if(!r.why||!has(r.source,r.paraphraseOf)) fail(r.id+' paraphraseOf not verbatim in source or no reason'); }
  const m=measure(r.text); if(r.reading.words!==m.words||r.reading.chars!==m.chars) fail(r.id+' reading numbers stale');
  if(r.flag==='sentence'){ n.sentenceRows++; if(!pass(r.text)) fail(r.id+' sentence fails the bar: '+m.words+' words, '+m.chars+' chars'); }
  if(r.flag==='title'){ n.titles++; if(m.words>6) fail(r.id+' title over 6 words'); }
  if(/\b(adapts|evolves)\b|changes to fit/i.test(r.text)) fail(r.id+' says an individual adapts/evolves/changes to fit');
  if(r.flag==='alt'&&!pass(r.text)) console.log('info: alt row over the bar (not gated; owner-approved text): '+r.id+' '+m.words+' words, '+m.chars+' chars');
}
for(const d of dk.decks){ uid(d.id,'deck'); n.pageIds+=1+d.reopenOn.length; if(!MODEL21.has(d.page)) fail(d.id+' page '+d.page); d.reopenOn.forEach(p=>{if(!MODEL21.has(p)) fail(d.id+' reopen '+p);}); if(d.reopenOn[0]!==d.page) fail(d.id+' not mounted on its first model page'); if(!qids.has(d.question)) fail(d.id+' question '+d.question+' missing');
  if(d.slides.length<2||d.slides.length>4) fail(d.id+' has '+d.slides.length+' slides');
  for(const s of d.slides){ uid(s.id,'slide'); for(const id of [s.title,...s.sentences,...(s.alt?[s.alt]:[])]) if(!rowById.has(id)) fail(s.id+' missing row '+id);
    if(s.picture){ for(const f of s.picture.images) if(!existsSync(PICS+f)) fail(s.id+' picture file missing '+f); if(!s.alt) fail(s.id+' picture without alt'); }
    else if(!s.needsPicture) fail(s.id+' null picture without needsPicture'); } }
// opening
for(const r of [...op.wonder,op.firstPage]){ uid(r.id,'opening'); n.verbatimChecked++; if(!has(r.source,r.text)) fail(r.id+' not verbatim in '+r.source); const m=measure(r.text); if(r.reading.words!==m.words||r.reading.chars!==m.chars) fail(r.id+' reading stale'); if(!pass(r.text)) fail(r.id+' fails the bar'); }
// prompts
if(pr.pages.length!==21) fail('prompts: '+pr.pages.length+' pages, not 21');
const seen=new Set();
for(const p of pr.pages){ n.pageIds++; seen.add(p.page); if(!MODEL21.has(p.page)) fail('prompts page '+p.page);
  for(const t of p.texts){ n.prompts++; if(!has(PAGES,t.text)) fail(p.page+' text '+t.ref+' not verbatim'); }
  for(const q of p.questions){ n.prompts++; if(q.prompt&&!has(PAGES,q.prompt)) fail(p.page+' question '+q.ref+' prompt not verbatim');
    for(const c of q.choices||[]) if(!has(PAGES,c.text)) fail(p.page+' '+q.ref+' choice not verbatim: '+c.text);
    for(const te of q.teacherEdition||[]) for(const [k,v] of Object.entries(te)) if(['text','exemplar','correctExplanation','teacherTip','discussionPoints','framing','diggingDeeper'].includes(k)&&v&&!has(TE,v)) fail(p.page+' '+te.item+' '+k+' not verbatim'); }
  for(const te of p.teacherEditionOther) for(const [k,v] of Object.entries(te)) if(['text','exemplar','correctExplanation','teacherTip','discussionPoints','framing','diggingDeeper'].includes(k)&&v&&!has(TE,v)) fail(p.page+' '+te.item+' '+k+' not verbatim');
}
for(const m of MODEL21) if(!seen.has(m)) fail('prompts missing '+m);
console.log('checked',JSON.stringify(n),'unique ids',ids.size);
if(bad.length){ console.log('FAIL ('+bad.length+')'); bad.forEach(b=>console.log(' - '+b)); process.exit(1);} console.log('OK: all checks pass');
