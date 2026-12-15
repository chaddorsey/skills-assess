import{c as e,o as t,r as n}from"./question-BL3ohIqy.js";import{a as r,i,t as a}from"./question-variables-CHrZuPdw.js";import{r as o}from"./scaffold-words-DzM-BTrK.js";var s=`central-question-feature-style`,c=`
.cq-band {
  position: fixed;
  top: 6px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 40;
  box-sizing: border-box;
  width: max-content;
  max-width: min(860px, calc(100vw - 32px));
  max-height: 54px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  font: 600 16px/1.3 system-ui, sans-serif;
  color: #2f2a24;
  text-align: center;
}
.cq-line { display: flex; align-items: baseline; justify-content: center; gap: 10px; max-width: 100%; }
.cq-text {
  margin: 0;
  overflow: hidden;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}
.cq-text[hidden], .cq-change[hidden], .cq-write[hidden], .cq-choose-link[hidden], .cq-choices[hidden] { display: none; }
.cq-change, .cq-choose-link {
  padding: 0;
  border: 0;
  background: none;
  font: 400 13px/1.3 system-ui, sans-serif;
  color: #1a5fb4;
  text-decoration: underline;
  cursor: pointer;
  white-space: nowrap;
}
.cq-write { display: flex; gap: 6px; align-items: center; }
.cq-input {
  width: min(520px, calc(100vw - 140px));
  padding: 5px 8px;
  border: 1px solid rgba(52, 44, 34, 0.35);
  border-radius: 6px;
  background: #fff;
  font: 400 15px/1.3 system-ui, sans-serif;
  color: inherit;
}
.cq-save {
  padding: 5px 12px;
  border: 1px solid rgba(52, 44, 34, 0.35);
  border-radius: 6px;
  background: #f7f4ef;
  font: 500 14px/1.3 system-ui, sans-serif;
  color: inherit;
  cursor: pointer;
}
.cq-choices {
  position: absolute;
  top: 100%;
  left: 50%;
  transform: translateX(-50%);
  margin-top: 4px;
  width: min(620px, calc(100vw - 32px));
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 8px;
  border-radius: 8px;
  background: #fff;
  box-shadow: 0 0 0 1px rgba(52, 44, 34, 0.12), 0 8px 24px rgba(52, 44, 34, 0.18);
}
.cq-choice {
  padding: 6px 10px;
  border: 1px solid rgba(52, 44, 34, 0.2);
  border-radius: 6px;
  background: #f7f4ef;
  font: 400 15px/1.3 system-ui, sans-serif;
  color: inherit;
  text-align: left;
  cursor: pointer;
}
.cq-choice:hover, .cq-save:hover { background: #ece8e1; }
.cq-band button:focus-visible, .cq-input:focus-visible { outline: 3px solid #1a5fb4; outline-offset: 1px; }
.cq-attached:empty { display: none; }
.cq-vars[hidden] { display: none; }
.cq-vars {
  position: absolute;
  top: 100%;
  left: 50%;
  transform: translateX(-50%);
  margin-top: 4px;
  width: max-content;
  max-width: min(760px, calc(100vw - 32px));
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 6px 10px;
  border-radius: 8px;
  background: #fff;
  box-shadow: 0 0 0 1px rgba(52, 44, 34, 0.12), 0 6px 18px rgba(52, 44, 34, 0.16);
  font: 400 14px/1.3 system-ui, sans-serif;
}
.cq-vars-prompt { margin: 0; font-weight: 600; }
.cq-var {
  padding: 3px 10px;
  border: 1px solid rgba(52, 44, 34, 0.3);
  border-radius: 999px;
  background: #f7f4ef;
  font: 400 14px/1.3 system-ui, sans-serif;
  color: inherit;
  cursor: pointer;
}
.cq-var[aria-pressed="true"] { background: #1a5fb4; border-color: #1a5fb4; color: #fff; }
.cq-vars-save {
  padding: 3px 12px;
  border: 1px solid rgba(52, 44, 34, 0.35);
  border-radius: 6px;
  background: #f7f4ef;
  font: 500 14px/1.3 system-ui, sans-serif;
  color: inherit;
  cursor: pointer;
}
.cq-aside { flex: none; align-self: center; }
.cq-aside .context-reopen { position: static; }
`,l=(e,t={},n)=>{let r=document.createElement(e);for(let[e,n]of Object.entries(t))r.setAttribute(e,n);return n!==void 0&&(r.textContent=n),r};function u(e,t,n){return n?o(e,t,n.wording.rows):null}var d=e=>e.draft?`${e.text} [draft]`:e.text;function f(e,t){return e.source===`written`?e.text:t?.questions?.rows.find(t=>t.activity===e.activity)?.text??null}function p(e,t,n=``){return i(e?.questions,e?.id??null,t,n)}function m(i){let o=p(i.curriculum,i.page,i.search);if(o.kind===`none`)return i.debug.questionRefused=`question=1 is refused: ${o.why}`,null;let m=i.curriculum.questions;if(r(i.root),!document.getElementById(s)){let e=l(`style`,{id:s});e.textContent=c,document.head.append(e)}let h=l(`section`,{class:`cq-band`,"data-testid":`central-question`,"data-kind":o.kind}),g=l(`div`,{class:`cq-line`}),_=l(`p`,{class:`cq-text`,"data-testid":`cq-text`});g.append(_),h.append(g);let v=l(`div`,{class:`cq-attached`,"data-testid":`cq-attached`,"aria-live":`polite`}),y=!1,b=!1,x=()=>{},S=()=>!1,C=()=>!1,w=()=>!1,T=()=>null;if(o.kind===`activity`){_.textContent=o.draft===!0?d({text:o.text,draft:!0}):o.text,_.title=o.text,o.draft===!0&&(h.dataset.wording=`draft`),h.dataset.activity=o.activity;let e={kind:`question-set`,source:`activity`,activity:o.activity,text:null};n(t(i.record.entries(),i.page),e)&&i.record.append(e)}else{let r=u(`W-CQ-write`,i.search,m),o=u(`W-CQ-choose-link`,i.search,m),s=u(`W-CQ-save`,i.search,m),c=u(`W-CQ-change`,i.search,m),p=l(`button`,{type:`button`,class:`cq-change`,"data-testid":`cq-change`});c&&(p.textContent=d(c),c.draft&&(p.dataset.wording=`draft`),g.append(p));let v=l(`form`,{class:`cq-write`,"data-testid":`cq-write`}),E=l(`input`,{type:`text`,class:`cq-input`,"data-testid":`cq-input`,maxlength:`200`,autocomplete:`off`});if(r&&(E.placeholder=r.text,E.setAttribute(`aria-label`,r.text)),v.append(E),s){let e=l(`button`,{type:`submit`,class:`cq-save`,"data-testid":`cq-save`},d(s));s.draft&&(e.dataset.wording=`draft`),v.append(e)}let D=l(`button`,{type:`button`,class:`cq-choose-link`,"data-testid":`cq-choose-link`,"aria-expanded":`false`});o&&(D.textContent=d(o));let O=l(`div`,{class:`cq-choices`,"data-testid":`cq-choices`,role:`group`});O.hidden=!0;for(let e of m.rows){let t=l(`button`,{type:`button`,class:`cq-choice`,"data-testid":`cq-choice`,"data-activity":e.activity},e.text);t.addEventListener(`click`,()=>C(e.activity)),O.append(t)}o&&O.setAttribute(`aria-label`,o.text),h.append(v),o&&h.append(D,O);let k=m.variables,A=k?u(`W-CQ-vars-prompt`,i.search,m):null,j=k?u(`W-CQ-vars-save`,i.search,m):null,M=k?k.variables.map(e=>[e.variable,u(`W-CQ-vars-${e.variable}`,i.search,m)]):[],N=k!==void 0&&A!==null&&j!==null&&M.every(([,e])=>e!==null),P=l(`div`,{class:`cq-vars`,"data-testid":`cq-vars`,role:`group`});P.hidden=!0;let F=new Set,I=null,L=[];if(N){let e=l(`p`,{class:`cq-vars-prompt`,"data-testid":`cq-vars-prompt`,id:`cq-vars-prompt`},d(A));A.draft&&(e.dataset.wording=`draft`),P.setAttribute(`aria-labelledby`,`cq-vars-prompt`),P.append(e);for(let[e,t]of M){let n=l(`button`,{type:`button`,class:`cq-var`,"data-testid":`cq-var`,"data-variable":e,"aria-pressed":`false`},d(t));t.draft&&(n.dataset.wording=`draft`),n.addEventListener(`click`,()=>{F.has(e)?F.delete(e):F.add(e),n.setAttribute(`aria-pressed`,String(F.has(e)))}),L.push(n),P.append(n)}let t=l(`button`,{type:`button`,class:`cq-vars-save`,"data-testid":`cq-vars-save`},d(j));j.draft&&(t.dataset.wording=`draft`),t.addEventListener(`click`,()=>w()),P.append(t),h.append(P)}let R=e=>{let t=N&&!y&&e!==null&&e.source===`written`&&e.text!==null&&e.variables===void 0;if(P.hidden=!t,t&&I!==e.text){I=e.text,F.clear();for(let t of a(e.text,k))F.add(t);for(let e of L)e.setAttribute(`aria-pressed`,String(F.has(e.dataset.variable)))}};T=()=>P.hidden?null:k.variables.map(e=>e.variable).filter(e=>F.has(e));let z=e=>{b=e,O.hidden=!e,D.setAttribute(`aria-expanded`,String(e))};x=()=>{let e=t(i.record.entries(),i.page),n=e===null?null:f(e,i.curriculum);_.textContent=n??``,_.title=n??``,_.hidden=y||n===null,p.hidden=y||n===null,v.hidden=!y,D.hidden=!y,y||z(!1),h.dataset.source=e?.source??``,R(e)};let B=e=>{let r={kind:`question-set`,...e};return n(t(i.record.entries(),i.page),r)&&i.record.append(r),y=!1,x(),!0};S=t=>{let n=e(t);return n!==null&&(E.value=``,B({source:`written`,activity:null,text:n}))},C=e=>m.rows.some(t=>t.activity===e)?B({source:`chosen`,activity:e,text:null}):!1,w=e=>{let r=t(i.record.entries(),i.page);if(P.hidden||r===null||r.source!==`written`)return!1;let a=k.variables.map(e=>e.variable),o=e??a.filter(e=>F.has(e));if(!o.every(e=>a.includes(e)))return!1;let s=a.filter(e=>o.includes(e)),c={kind:`question-set`,source:`written`,activity:null,text:r.text,variables:s};return n(r,c)&&i.record.append(c),x(),!0},v.addEventListener(`submit`,e=>{e.preventDefault(),S(E.value)}),D.addEventListener(`click`,()=>z(!b)),p.addEventListener(`click`,()=>{y=!0;let e=t(i.record.entries(),i.page);E.value=e?.source===`written`?e.text??``:``,x(),E.focus()}),y=t(i.record.entries(),i.page)===null,x()}h.append(v),document.body.append(h);let E=null,D={el:h,aside:()=>(E||(E=l(`span`,{class:`cq-aside`,"data-testid":`cq-aside`}),g.append(E)),E),status:()=>{let e=t(i.record.entries(),i.page);return{page:i.page,kind:o.kind,source:e?.source??null,activity:e?.activity??null,text:e===null?null:f(e,i.curriculum),editing:y,choicesOpen:b,variables:e?.variables??null,chips:T()}},write:e=>S(e),choose:e=>C(e),confirmVariables:e=>w(e)};return i.debug.question=D,D}export{m as mountQuestion,p as placeOf,f as questionWords};