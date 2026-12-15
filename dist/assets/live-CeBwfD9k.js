import{i as e,o as t,t as n}from"./views-BWcvnUoF.js";import{b as r,c as i,d as a,s as o,u as s}from"./saved-runs-BNua_131.js";import{S as c,_ as l,a as u,b as d,c as f,d as p,f as m,g as h,h as g,i as _,l as v,m as y,n as b,o as x,p as S,r as C,s as w,t as T,u as E,v as D,x as O,y as k}from"./journal-CFIQQrpD.js";var A=`sb-annotate-style`,ee=`
.sb-ann-overlay { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; overflow: visible; }
.sb-ann-texts { position: absolute; inset: 0; pointer-events: none; }
.sb-ann-note {
  position: absolute; box-sizing: border-box; max-width: 46%; padding: 3px 8px 4px;
  font-family: var(--nb-hand, "Patrick Hand", "Comic Sans MS", cursive); font-size: 16px; line-height: 1.2;
  background: #fffdf6; border: 1.5px solid currentColor; border-radius: 6px;
  box-shadow: 0 1px 3px rgba(40, 32, 16, 0.18); white-space: pre-wrap; overflow-wrap: anywhere; word-break: normal;
}
.sb-ann-note-text { color: #22252b; }
.sb-ann-layer { position: absolute; inset: 0; z-index: 5; pointer-events: auto; touch-action: none; cursor: crosshair; outline: 2px dashed rgba(31, 111, 209, 0.45); outline-offset: -1px; }
.sb-ann-layer[data-tool="select"] { cursor: default; }
.sb-ann-layer[data-tool="select"].sb-ann-over { cursor: move; }
.sb-ann-input {
  position: absolute; z-index: 7; box-sizing: border-box; width: 46%; min-width: 120px; padding: 3px 8px;
  font-family: var(--nb-hand, "Patrick Hand", "Comic Sans MS", cursive); font-size: 16px;
  border: 2px solid #1f6fd1; border-radius: 6px; background: #fffdf6; color: #22252b; outline: none;
  box-shadow: 0 2px 8px rgba(31, 111, 209, 0.25);
}
.sb-ann-strip {
  position: absolute; top: 0; z-index: 8; box-sizing: border-box; width: 76px; padding: 6px;
  display: grid; grid-template-columns: 32px 32px; gap: 4px; justify-content: center;
  background: #ffffff; border-radius: 14px; border: 1px solid rgba(40, 32, 16, 0.08);
  box-shadow: 0 6px 18px rgba(40, 32, 16, 0.16), 0 1px 3px rgba(40, 32, 16, 0.12);
  font: 12px/1 system-ui, -apple-system, "Segoe UI", sans-serif;
}
.sb-ann-strip[data-side="outside"] { left: calc(100% + 10px); }
.sb-ann-strip[data-side="inside"] { right: 6px; top: 6px; }
.sb-ann-strip button {
  all: unset; box-sizing: border-box; width: 32px; height: 32px; border-radius: 8px;
  display: inline-flex; align-items: center; justify-content: center; cursor: pointer; color: #3a3f47;
}
.sb-ann-strip button:hover { background: #f1efe9; }
.sb-ann-strip button:focus-visible { box-shadow: 0 0 0 2px #1f6fd1; }
.sb-ann-strip button[aria-pressed="true"] { background: #e3edfb; color: #1f6fd1; box-shadow: inset 0 0 0 1.5px #1f6fd1; }
.sb-ann-strip button:disabled { opacity: 0.32; cursor: default; background: none; }
.sb-ann-strip svg { width: 20px; height: 20px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
.sb-ann-sep { grid-column: 1 / -1; height: 1px; margin: 2px 2px; background: #ebe7de; }
.sb-ann-strip .sb-ann-swatch span { width: 18px; height: 18px; border-radius: 50%; box-shadow: inset 0 0 0 1.5px rgba(0, 0, 0, 0.12); }
.sb-ann-strip .sb-ann-swatch[aria-pressed="true"] { background: none; box-shadow: none; }
.sb-ann-strip .sb-ann-swatch[aria-pressed="true"] span { box-shadow: 0 0 0 2px #fff, 0 0 0 4px currentColor; }
.sb-ann-strip .sb-ann-delete { color: #c0392b; }
.sb-ann-strip .sb-ann-delete[hidden] { display: none; }
.sb-ann-strip .sb-ann-save { grid-column: 1 / -1; width: 100%; background: #1f6fd1; color: #fff; }
.sb-ann-strip .sb-ann-save:hover { background: #185bb0; }
`;function j(e=document){if(e.getElementById(A))return;let t=e.createElement(`style`);t.id=A,t.textContent=ee,e.head.appendChild(t)}var te={"W-SB-draw-select":`Select`,"W-SB-draw-pen":`Pen`,"W-SB-draw-highlight":`Highlight`,"W-SB-draw-rect":`Rectangle`,"W-SB-draw-ellipse":`Oval`,"W-SB-draw-arrow":`Arrow`,"W-SB-draw-callout":`Callout`,"W-SB-draw-undo":`Undo`,"W-SB-draw-save":`Save`,"W-SB-draw-cancel":`Cancel`,"W-SB-draw-delete":`Delete`,"W-SB-draw-callout-placeholder":`Write a note`},M=[`#d62828`,`#1f6fd1`,`#2a9d4b`,`#22252b`],ne=`#ffd60a`,N=`http://www.w3.org/2000/svg`,P=`data-sb-annotations`,F=1e3,I=.004,L=e=>e<0?0:e>1?1:e,R=(e,t)=>Math.hypot(e[0]-t[0],e[1]-t[1]);function z(e,t=I){let n=[];for(let r of e){let e=n[n.length-1];(!e||R(e,r)>=t)&&n.push(r)}return n}function B(e,t){let n=[...e.points];if(e.tool===`callout`&&e.points[1]&&t){let[r,i]=e.points[1];n.push([r+t[0],i+t[1]])}let r=1,i=1,a=0,o=0;for(let[e,t]of n)r=Math.min(r,e),i=Math.min(i,t),a=Math.max(a,e),o=Math.max(o,t);return[r,i,a,o]}function re(e,t,n){let[r,i,a,o]=B(e),s=Math.max(-r,Math.min(1-a,t)),c=Math.max(-i,Math.min(1-o,n));return{...e,points:e.points.map(([e,t])=>[L(e+s),L(t+c)])}}function V(e,t,n){let r=n[0]-t[0],i=n[1]-t[1],a=r*r+i*i,o=a===0?0:Math.max(0,Math.min(1,((e[0]-t[0])*r+(e[1]-t[1])*i)/a));return Math.hypot(e[0]-(t[0]+o*r),e[1]-(t[1]+o*i))}function ie(e,t,n,r,i){let a=[t,n];for(let o=e.length-1;o>=0;o--){let s=e[o],c=s.points;if(c.length===0)continue;let[l,u=l]=[c[0],c[1]];switch(s.tool){case`pen`:case`highlight`:{let e=s.tool===`highlight`?r*1.6:r;if(c.length===1&&R(a,c[0])<=e)return s.id;for(let t=1;t<c.length;t++)if(V(a,c[t-1],c[t])<=e)return s.id;break}case`arrow`:if(V(a,l,u)<=r)return s.id;break;case`rect`:{let[e,i,a,o]=B(s);if(t>=e-r&&t<=a+r&&n>=i-r&&n<=o+r)return s.id;break}case`ellipse`:{let e=(l[0]+u[0])/2,i=(l[1]+u[1])/2,a=Math.abs(u[0]-l[0])/2+r,o=Math.abs(u[1]-l[1])/2+r;if(((t-e)/a)**2+((n-i)/o)**2<=1)return s.id;break}case`callout`:{let[e,o]=i?.get(s.id)??[.2,.08];if(t>=u[0]&&t<=u[0]+e&&n>=u[1]&&n<=u[1]+o||V(a,l,u)<=r)return s.id;break}}}return null}function ae(e){let t=[e];return{get current(){return t[t.length-1]},get canUndo(){return t.length>1},push(e){t.push(e)},undo(){return t.length>1&&t.pop(),t[t.length-1]}}}var H=0;function oe(){return H=(H+1)%1296,`s${Date.now().toString(36).slice(-5)}${H.toString(36)}${Math.floor(Math.random()*1296).toString(36)}`}function U(e,t){let n=document.createElementNS(N,e);for(let[e,r]of Object.entries(t))n.setAttribute(e,String(r));return n}var W=e=>Math.round(e*F*10)/10;function G(e){if(e.length===1)return`M${W(e[0][0])} ${W(e[0][1])} l0.01 0`;let t=`M${W(e[0][0])} ${W(e[0][1])}`;for(let n=1;n<e.length-1;n++){let[r,i]=e[n],[a,o]=e[n+1];t+=` Q${W(r)} ${W(i)} ${W((r+a)/2)} ${W((i+o)/2)}`}let n=e[e.length-1];return`${t} L${W(n[0])} ${W(n[1])}`}var K={fill:`none`,"vector-effect":`non-scaling-stroke`,"stroke-linecap":`round`,"stroke-linejoin":`round`};function se(e,t,n,r,i,a=null){e.replaceChildren(),t.replaceChildren();let o=new Map,s=r>0?r:F,c=i>0?i:F;for(let a of n){let n=a.points;if(n.length===0)continue;let l=n[0],u=n[1]??l,d=U(`g`,{"data-shape":a.id,"data-tool":a.tool});switch(a.tool){case`pen`:d.appendChild(U(`path`,{...K,d:G(n),stroke:a.color,"stroke-width":3}));break;case`highlight`:d.appendChild(U(`path`,{...K,d:G(n),stroke:a.color,"stroke-width":14,opacity:.35}));break;case`rect`:d.appendChild(U(`rect`,{...K,x:W(Math.min(l[0],u[0])),y:W(Math.min(l[1],u[1])),width:W(Math.abs(u[0]-l[0])),height:W(Math.abs(u[1]-l[1])),stroke:a.color,"stroke-width":2.5,fill:a.color,"fill-opacity":.08}));break;case`ellipse`:d.appendChild(U(`ellipse`,{...K,cx:W((l[0]+u[0])/2),cy:W((l[1]+u[1])/2),rx:W(Math.abs(u[0]-l[0])/2),ry:W(Math.abs(u[1]-l[1])/2),stroke:a.color,"stroke-width":2.5,fill:a.color,"fill-opacity":.08}));break;case`arrow`:{let e=(u[0]-l[0])*s,t=(u[1]-l[1])*c,n=Math.hypot(e,t),r=Math.min(14,n*.5),i=n?e/n:0,o=n?t/n:0,f=u[0]*s-i*r,p=u[1]*c-o*r,m=(e,t)=>`${W(e/s)},${W(t/c)}`;if(d.appendChild(U(`line`,{...K,x1:W(l[0]),y1:W(l[1]),x2:W((f+i*2)/s),y2:W((p+o*2)/c),stroke:a.color,"stroke-width":3})),n>1){let e=r*.48;d.appendChild(U(`polygon`,{points:`${m(u[0]*s,u[1]*c)} ${m(f-o*e,p+i*e)} ${m(f+o*e,p-i*e)}`,fill:a.color,stroke:a.color,"stroke-width":1.5,"stroke-linejoin":`round`,"vector-effect":`non-scaling-stroke`}))}break}case`callout`:{let e=document.createElement(`div`);e.className=`sb-ann-note`,e.dataset.shape=a.id,e.style.left=`${u[0]*100}%`,e.style.top=`${u[1]*100}%`,e.style.color=a.color;let n=document.createElement(`span`);n.className=`sb-ann-note-text`,n.textContent=a.text??``,e.appendChild(n),t.appendChild(e);let s=u;if(r>0&&i>0&&e.offsetWidth>0){let t=e.offsetWidth/r,n=e.offsetHeight/i;o.set(a.id,[t,n]),s=[Math.max(u[0],Math.min(u[0]+t,l[0])),Math.max(u[1],Math.min(u[1]+n,l[1]))]}d.appendChild(U(`line`,{...K,x1:W(l[0]),y1:W(l[1]),x2:W(s[0]),y2:W(s[1]),stroke:a.color,"stroke-width":2})),d.appendChild(U(`line`,{...K,x1:W(l[0]),y1:W(l[1]),x2:W(l[0]),y2:W(l[1]),stroke:a.color,"stroke-width":7}));break}}e.appendChild(d)}if(a){let t=n.find(e=>e.id===a);if(t){let n=.012,[r,i,a,s]=B(t,o.get(t.id)??(t.tool===`callout`?[.2,.08]:void 0));e.appendChild(U(`rect`,{"data-selection":t.id,x:W(r-n),y:W(i-n),width:W(a-r+2*n),height:W(s-i+2*n),fill:`none`,stroke:`#1f6fd1`,"stroke-width":1.5,"stroke-dasharray":`5 4`,"vector-effect":`non-scaling-stroke`}))}}return o}function ce(e){let t=U(`svg`,{viewBox:`0 0 ${F} ${F}`,preserveAspectRatio:`none`,class:e,"aria-hidden":`true`}),n=document.createElement(`div`);return n.className=`sb-ann-texts`,{svg:t,texts:n}}var q=new WeakMap,J=(e,t)=>{j(e.ownerDocument),q.get(e)?.disconnect(),q.delete(e);for(let t of Array.from(e.children))t.hasAttribute(P)&&t.remove();let{svg:n,texts:r}=ce(`sb-ann-overlay`);n.setAttribute(P,`svg`),r.setAttribute(P,`texts`),e.append(n,r);let i=[e.clientWidth,e.clientHeight];if(se(n,r,t,i[0],i[1]),typeof ResizeObserver<`u`){let a=new ResizeObserver(()=>{n.isConnected?(e.clientWidth!==i[0]||e.clientHeight!==i[1])&&(i=[e.clientWidth,e.clientHeight],se(n,r,t,i[0],i[1])):a.disconnect()});a.observe(e),q.set(e,a)}return n},Y=[`select`,`pen`,`highlight`,`rect`,`ellipse`,`arrow`,`callout`],le={select:`W-SB-draw-select`,pen:`W-SB-draw-pen`,highlight:`W-SB-draw-highlight`,rect:`W-SB-draw-rect`,ellipse:`W-SB-draw-ellipse`,arrow:`W-SB-draw-arrow`,callout:`W-SB-draw-callout`},X={select:`<path d="M6 3.5l12.5 7.2-5.6 1.5-2.6 5.6z"/><path d="M13 12.4l4.2 5.6"/>`,pen:`<path d="M4.5 19.5l1-4.2L16.3 4.5a2 2 0 012.9 0l.3.3a2 2 0 010 2.9L8.7 18.5z"/><path d="M14.5 6.3l3.2 3.2"/>`,highlight:`<path d="M8.5 14.5l7.8-9.8 3.5 3-8.3 9.3z"/><path d="M8.5 14.5l-2.2 3.8 1.6 1.4 3.6-2.7"/><path d="M3.5 21h8" stroke-width="2.6" stroke="#e6b800"/>`,rect:`<rect x="4" y="6" width="16" height="12" rx="1.5"/>`,ellipse:`<ellipse cx="12" cy="12" rx="8.5" ry="6.2"/>`,arrow:`<path d="M5 19L18.5 5.5"/><path d="M10.5 5h8.5v8.5"/>`,callout:`<path d="M4 4.5h16v10.5h-9l-4.5 4v-4H4z"/><path d="M7.5 8.5h9M7.5 11.5h6"/>`,undo:`<path d="M9 13.5L4.5 9 9 4.5"/><path d="M4.5 9h10a5 5 0 010 10H11"/>`,save:`<path d="M5 12.5l4.5 4.5L19 7.5" stroke-width="2.4"/>`,cancel:`<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>`,delete:`<path d="M4.5 7h15M10 11v6M14 11v6M6.5 7l1 12.5h9l1-12.5M9.5 7V4.5h5V7"/>`},ue=((e,t,n,r)=>{let i=e.ownerDocument;j(i);let a=e=>r?.(e)??te[e]??e,o=ae(t),s=`pen`,c=M[0],l=ne,u=null,d=null,f=null,p=null,m=null,h=null,g=new Map,_=null,v=!1,y=Array.from(e.children).filter(e=>e.hasAttribute(P)).map(e=>({c:e,display:e.style.display}));for(let{c:e}of y)e.style.display=`none`;let{svg:b,texts:x}=ce(`sb-ann-overlay sb-ann-layer`);b.setAttribute(`data-sb-annotator`,`layer`),x.style.zIndex=`6`,e.append(b,x);let S=i.createElement(`div`);S.className=`sb-ann-strip`,S.setAttribute(`role`,`toolbar`),S.setAttribute(`aria-orientation`,`vertical`),S.setAttribute(`data-sb-annotator`,`strip`);let C=(e,t,n,r,a=``)=>{let o=i.createElement(`button`);return o.type=`button`,o.className=a,o.dataset.key=e,o.setAttribute(`aria-label`,t),o.title=t,o.innerHTML=n?`<svg viewBox="0 0 24 24" aria-hidden="true">${n}</svg>`:``,o.addEventListener(`pointerdown`,e=>e.preventDefault()),o.addEventListener(`click`,e=>{e.preventDefault(),r()}),S.appendChild(o),o},w=()=>{let e=i.createElement(`div`);e.className=`sb-ann-sep`,S.appendChild(e)},T=Y.map(e=>C(`tool-${e}`,a(le[e]),X[e],()=>H(e))),E=C(`delete`,a(`W-SB-draw-delete`),X.delete,()=>W(),`sb-ann-delete`);w();let D=M.map(e=>{let t=C(`swatch-${e}`,e,``,()=>U(e),`sb-ann-swatch`);t.style.color=e;let n=i.createElement(`span`);return n.style.background=e,t.appendChild(n),t});w();let O=C(`undo`,a(`W-SB-draw-undo`),X.undo,()=>G());C(`cancel`,a(`W-SB-draw-cancel`),X.cancel,()=>Q()),C(`save`,a(`W-SB-draw-save`),X.save,()=>Z(),`sb-ann-save`),e.appendChild(S);let k=e.getBoundingClientRect(),A=i.defaultView,ee=A?/hidden|clip/.test(A.getComputedStyle(e).overflow):!1,N=!A||k.right+96<=(A.innerWidth||1/0);S.dataset.side=!ee&&N?`outside`:`inside`;let F=()=>d??o.current,I=()=>s===`highlight`?l:c;function B(){if(v)return;let t=F();f&&(t=[...t,{id:`draft`,tool:f.tool,points:f.points,color:I(),text:``}]),p&&(t=[...t,{id:`draft`,tool:`arrow`,points:[p,p],color:I()}]),g=se(b,x,t,e.clientWidth,e.clientHeight,u),b.dataset.tool=s,T.forEach((e,t)=>e.setAttribute(`aria-pressed`,String(Y[t]===s)));let n=u?F().find(e=>e.id===u):void 0,r=n?.color??(s===`select`?null:I());D.forEach((e,t)=>e.setAttribute(`aria-pressed`,String(M[t]===r))),O.disabled=!o.canUndo,E.hidden=!n}function V(e){o.push(e),d=null,B()}function H(e){q(!0),s=e,u=null,p=null,f=null,B()}function U(e){let t=u?o.current.find(e=>e.id===u):void 0;t?t.color!==e&&V(o.current.map(n=>n.id===t.id?{...n,color:e}:n)):(s===`highlight`?l=e:c=e,B())}function W(){if(!u)return;let e=u;u=null,V(o.current.filter(t=>t.id!==e))}function G(){q(!1),f=null,p=null,d=null,o.undo(),u&&!o.current.some(e=>e.id===u)&&(u=null),B()}function K(t,n){q(!0);let r=t.points[1]??t.points[0],s=i.createElement(`input`);s.type=`text`,s.className=`sb-ann-input`,s.placeholder=a(`W-SB-draw-callout-placeholder`),s.setAttribute(`aria-label`,a(`W-SB-draw-callout`)),s.value=t.text??``,s.style.left=`${Math.min(r[0],.98)*100}%`,s.style.top=`${Math.min(r[1],.92)*100}%`,s.style.borderColor=t.color;let c={input:s,done:!1,finish:e=>l(e)};_=c;let l=e=>{if(c.done||(c.done=!0,_===c&&(_=null),s.remove(),v))return;let r=s.value.trim(),i=o.current;e?n?r?(u=null,V([...i,{...t,text:r}])):B():r?r===t.text?B():V(i.map(e=>e.id===t.id?{...e,text:r}:e)):(u===t.id&&(u=null),V(i.filter(e=>e.id!==t.id))):B()};s.addEventListener(`keydown`,e=>{e.stopPropagation(),e.key===`Enter`?(e.preventDefault(),l(!0)):e.key===`Escape`&&(e.preventDefault(),l(!1))}),s.addEventListener(`blur`,()=>l(!0)),e.appendChild(s),s.focus()}function q(e){_&&!_.done&&_.finish(e)}let J=e=>{let t=b.getBoundingClientRect();return[L((e.clientX-t.left)/(t.width||1)),L((e.clientY-t.top)/(t.height||1))]},ue=()=>8/Math.max(1,Math.min(e.clientWidth||400,e.clientHeight||300));function de(e){if(e.button!==void 0&&e.button>0)return;if(_){q(!0);return}e.preventDefault();try{b.setPointerCapture?.(e.pointerId)}catch{}let t=J(e);h=t,s===`select`?(u=ie(o.current,t[0],t[1],ue(),g),m=u?{start:t,orig:o.current,moved:!1}:null,B()):(s===`callout`&&p?(f={tool:`callout`,points:[p,t]},p=null):f={tool:s,points:s===`pen`||s===`highlight`?[t]:[t,t]},B())}function fe(e){let t=J(e);if(m&&u){let e=t[0]-m.start[0],n=t[1]-m.start[1];if(!m.moved&&Math.hypot(e,n)<.003)return;m.moved=!0;let r=u;d=m.orig.map(t=>t.id===r?re(t,e,n):t),B()}else if(!f)s===`select`&&b.classList.toggle(`sb-ann-over`,!!ie(o.current,t[0],t[1],ue(),g));else{if(f.tool===`pen`||f.tool===`highlight`){let e=f.points[f.points.length-1];if(R(e,t)<.004)return;f.points.push(t)}else f.points[1]=t;B()}}function pe(e){try{b.releasePointerCapture?.(e.pointerId)}catch{}let t=h;if(h=null,m){let e=m.moved&&d,t=d;m=null,e&&t?V(t):(d=null,B());return}if(!f)return;let n=f;f=null;let r=J(e);if(n.tool===`pen`||n.tool===`highlight`){let e=z(n.points);V([...o.current,{id:oe(),tool:n.tool,points:e.length>1?e:[e[0],e[0]],color:I()}]);return}n.points[1]=r;let[i,a]=[n.points[0],n.points[1]];if(n.tool===`callout`){if(t&&R(i,a)<.02&&R(t,r)<.02&&n.points[0]===t){p=i,B();return}B(),K({id:oe(),tool:`callout`,points:[i,a],color:I(),text:``},!0)}else Math.abs(a[0]-i[0])<.01&&Math.abs(a[1]-i[1])<.01?B():V([...o.current,{id:oe(),tool:n.tool,points:[i,a],color:I()}])}function me(e){if(s!==`select`)return;let t=J(e),n=ie(o.current,t[0],t[1],ue(),g),r=n?o.current.find(e=>e.id===n):void 0;r?.tool===`callout`&&(u=r.id,B(),K(r,!1))}function he(t){let n=t.target;(!n||n===i.body||e.contains(n)||!n.isContentEditable&&!/^(INPUT|TEXTAREA|SELECT)$/.test(n.tagName))&&(t.key===`Escape`?(t.preventDefault(),Q()):(t.key===`Delete`||t.key===`Backspace`)&&u?(t.preventDefault(),W()):(t.ctrlKey||t.metaKey)&&!t.shiftKey&&t.key.toLowerCase()===`z`&&(t.preventDefault(),G()))}b.addEventListener(`pointerdown`,de),b.addEventListener(`pointermove`,fe),b.addEventListener(`pointerup`,pe),b.addEventListener(`pointercancel`,pe),b.addEventListener(`dblclick`,me),i.addEventListener(`keydown`,he);function Z(){q(!0);let e=o.current;n.save(e),ge()}function Q(){n.cancel(),ge()}function ge(){if(!v){v=!0,i.removeEventListener(`keydown`,he),_?.input.remove(),_=null,b.remove(),x.remove(),S.remove();for(let{c:e,display:t}of y)e.style.display=t}}return B(),{destroy:ge}}),de=`storyboard-card-style`;function fe(e){if(e.getElementById(`storyboard-card-style`))return;let t=e.createElement(`style`);t.id=de,t.textContent=pe,e.head.append(t)}var pe=`
.sbc, .sbc-tile {
  --sbc-hand: var(--nb-hand, "Notebook Hand", "Patrick Hand", "Comic Sans MS", cursive);
  --sbc-ink: #2f2a24;
  --sbc-soft: #6b6157;
  --sbc-quiet: #9a8f82;
  --sbc-edge: #e3d9c6;
  --sbc-wash: #faf7f0;
  --sbc-accent: #c48a16;
  --sbc-think: #5b7fa8;
  --sbc-claim: #3f7d4e;
  box-sizing: border-box;
  position: relative;
  background: #fff;
  border: 1px solid var(--sbc-edge);
  border-radius: 8px;
  box-shadow: 0 1px 2px rgba(52, 44, 34, 0.06), 0 6px 16px rgba(52, 44, 34, 0.08);
  color: var(--sbc-ink);
  font: 400 13px/1.35 system-ui, -apple-system, "Segoe UI", sans-serif;
  text-align: left;
}
.sbc *, .sbc *::before, .sbc *::after, .sbc-tile * { box-sizing: border-box; }
.sbc [hidden], .sbc-tile [hidden] { display: none !important; }

/* ---- controls: quiet until the card is hovered or focused ---- */
.sbc-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  min-width: 28px;
  height: 28px;
  padding: 0 6px;
  border: 1px solid transparent;
  border-radius: 6px;
  background: transparent;
  color: var(--sbc-quiet);
  font: 500 12px/1 system-ui, -apple-system, "Segoe UI", sans-serif;
  cursor: pointer;
  transition: color 120ms ease, background-color 120ms ease, border-color 120ms ease;
}
.sbc:hover .sbc-btn, .sbc:focus-within .sbc-btn { color: var(--sbc-soft); }
.sbc-btn:hover:not(:disabled), .sbc-btn:focus-visible {
  color: var(--sbc-ink);
  background: rgba(52, 44, 34, 0.06);
}
.sbc-btn:focus-visible, .sbc-select:focus-visible, .sbc-check input:focus-visible {
  outline: 2px solid var(--sbc-accent);
  outline-offset: 1px;
}
.sbc-btn:disabled { opacity: 0.4; cursor: not-allowed; }
.sbc-btn[aria-pressed="true"] { color: var(--sbc-ink); background: rgba(196, 138, 22, 0.14); }
.sbc-btn svg { width: 16px; height: 16px; flex: none; }
.sbc-btn-text {
  border-color: var(--sbc-edge);
  color: var(--sbc-soft);
  padding: 0 10px 0 8px;
}
.sbc:hover .sbc-btn-text, .sbc:focus-within .sbc-btn-text { color: var(--sbc-ink); border-color: #d6c9b1; }
.sbc-btn-text:hover:not(:disabled) { background: #fff8e3; border-color: var(--sbc-accent); }
.sbc-bar {
  display: flex;
  align-items: center;
  gap: 2px;
}
.sbc-spacer { flex: 1 1 auto; }
.sbc-label {
  font: 400 17px/1.15 var(--sbc-hand);
  color: var(--sbc-ink);
  overflow-wrap: anywhere;
}
.sbc-footnote {
  font-size: 11.5px;
  color: var(--sbc-soft);
  overflow-wrap: anywhere;
}

/* ---- the chips (the run card's look) ---- */
.sbc-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.sbc-chip {
  padding: 1px 7px;
  border-radius: 9px;
  background: var(--sbc-wash);
  box-shadow: 0 0 0 1px rgba(52, 44, 34, 0.16);
  font-size: 11px;
  line-height: 1.4;
  white-space: nowrap;
}

/* ---- a view drawn in a box ---- */
.sbc-view {
  position: relative;
  overflow: hidden;
  border-radius: 4px;
  background: var(--sbc-wash);
  box-shadow: inset 0 0 0 1px rgba(52, 44, 34, 0.08);
}
.sbc-view > svg:not(.sbc-icon) { display: block; }
.sbc-view-layer { position: absolute; inset: 0; }

/* ---- the claim card (SB-D8) ---- */
.sbc-claim {
  width: 320px;
  max-width: 100%;
  padding: 12px 14px 8px 16px;
  border-left: 4px solid var(--sbc-think);
}
.sbc-claim[data-state="claim"] { border-left-color: var(--sbc-claim); }
.sbc-claim-head {
  display: flex;
  align-items: baseline;
  gap: 8px;
  margin-bottom: 4px;
}
.sbc-state {
  font: 600 10.5px/1 system-ui, sans-serif;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--sbc-think);
}
.sbc-claim[data-state="claim"] .sbc-state { color: var(--sbc-claim); }
.sbc-where { margin-left: auto; font-size: 11px; color: var(--sbc-quiet); text-align: right; }
.sbc-claim-text {
  margin: 0 0 6px;
  font: 400 21px/1.25 var(--sbc-hand);
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
.sbc-expand svg { transition: transform 150ms ease; }
.sbc-expand[aria-expanded="true"] svg { transform: rotate(90deg); }
.sbc-claim-runs {
  display: grid;
  gap: 2px;
  margin: 2px 0 4px;
  padding: 6px 0 0;
  border-top: 1px dashed var(--sbc-edge);
  list-style: none;
}
.sbc-check {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 3px 4px;
  border-radius: 5px;
  cursor: pointer;
}
.sbc-check:hover { background: var(--sbc-wash); }
.sbc-check input { margin: 0; accent-color: var(--sbc-accent); width: 15px; height: 15px; }
.sbc-check-label { font: 400 16px/1.2 var(--sbc-hand); }
.sbc-none { margin: 4px 0; font-size: 12px; font-style: italic; color: var(--sbc-quiet); }

/* ---- the run card (SB-D9) ---- */
.sbc-run {
  width: 360px;
  max-width: 100%;
  padding: 10px 10px 6px;
  display: grid;
  gap: 8px;
}
.sbc-run-head { padding: 0 2px; }
.sbc-split {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 6px;
}
.sbc-split[data-split="one"] { grid-template-columns: minmax(0, 1fr); }
.sbc-split > .sbc-view { aspect-ratio: 4 / 3; }

/* ---- the artifact view card (SB-D10) ---- */
.sbc-art {
  width: 300px;
  max-width: 100%;
  perspective: 1400px;
  background: transparent;
  border: 0;
  box-shadow: none;
}
.sbc-art[data-dual="true"] { width: 520px; }
.sbc-flipper {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  transform-style: preserve-3d;
  transition: transform 480ms cubic-bezier(0.3, 0.7, 0.3, 1);
}
.sbc-art[data-flipped="true"] .sbc-flipper { transform: rotateY(180deg); }
.sbc-face {
  grid-area: 1 / 1;
  display: grid;
  grid-template-rows: auto 1fr auto;
  grid-template-columns: minmax(0, 1fr);
  gap: 6px;
  padding: 8px 8px 4px;
  background: #fff;
  border: 1px solid var(--sbc-edge);
  border-radius: 8px;
  box-shadow: 0 1px 2px rgba(52, 44, 34, 0.06), 0 8px 22px rgba(52, 44, 34, 0.1);
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
}
.sbc-back { transform: rotateY(180deg); padding: 14px 16px 4px; align-content: start; }
.sbc-slots {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 8px;
}
.sbc-art[data-dual="true"] .sbc-slots { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }
/* Plan 028, unit SB2 (docs/completion/028-SB2.md, the a8p4 overflow): a slot's one column is the slot's own width
   (was an implicit auto column, which grew to the picker's widest option, so a long view label such as an Evolution
   Readiness chart title pushed the second slot past the card's edge); the picker (min-width 0) then shrinks inside it
   and its label is cut with an ellipsis. Layout only: no label changes. */
.sbc-slot { display: grid; grid-template-columns: minmax(0, 1fr); gap: 3px; min-width: 0; }
.sbc-slot-head { display: flex; align-items: center; gap: 2px; min-height: 28px; min-width: 0; }
.sbc-slot-head > .sbc-btn { flex: none; }
.sbc-select {
  min-width: 0;
  flex: 1 1 auto;
  max-width: 100%;
  height: 26px;
  padding: 0 22px 0 6px;
  border: 1px solid transparent;
  border-radius: 6px;
  background: transparent url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 10 10'%3E%3Cpath d='M2 4l3 3 3-3' fill='none' stroke='%239a8f82' stroke-width='1.4' stroke-linecap='round'/%3E%3C/svg%3E") right 6px center / 10px no-repeat;
  font: 400 16px/1 var(--sbc-hand);
  color: var(--sbc-ink);
  appearance: none;
  -webkit-appearance: none;
  cursor: pointer;
  text-overflow: ellipsis;
}
.sbc-select:hover, .sbc-select:focus-visible { border-color: var(--sbc-edge); background-color: var(--sbc-wash); }
.sbc-slot-view { aspect-ratio: 4 / 3; }
.sbc-slot-view[data-annotating="true"] { overflow: visible; box-shadow: 0 0 0 2px var(--sbc-accent); }
.sbc-foot { border-top: 1px solid #f0e9dc; padding-top: 3px; }
.sbc-foot .sbc-footnote {
  min-width: 0;
  padding: 0 4px;
  text-align: right;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.sbc-art[data-annotating="true"] .sbc-inert { opacity: 0.35; }
.sbc-moment {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0 4px;
}
.sbc-range {
  flex: 1 1 auto;
  min-width: 60px;
  height: 20px;
  margin: 0;
  background: transparent;
  appearance: none;
  -webkit-appearance: none;
  cursor: pointer;
}
.sbc-range::-webkit-slider-runnable-track { height: 3px; border-radius: 2px; background: #e6dccb; }
.sbc-range::-moz-range-track { height: 3px; border-radius: 2px; background: #e6dccb; }
.sbc-range::-webkit-slider-thumb {
  -webkit-appearance: none;
  width: 14px;
  height: 14px;
  margin-top: -5.5px;
  border-radius: 50%;
  background: #fff;
  border: 2px solid var(--sbc-accent);
  box-shadow: 0 1px 2px rgba(52, 44, 34, 0.2);
}
.sbc-range::-moz-range-thumb { width: 10px; height: 10px; border-radius: 50%; background: #fff; border: 2px solid var(--sbc-accent); }
.sbc-range:focus-visible { outline: 2px solid var(--sbc-accent); outline-offset: 2px; border-radius: 4px; }
.sbc-moment[data-whole="true"] .sbc-range::-webkit-slider-thumb { border-color: var(--sbc-quiet); }
.sbc-moment[data-whole="true"] .sbc-range::-moz-range-thumb { border-color: var(--sbc-quiet); }
.sbc-moment[data-whole="true"] .sbc-moment-label { color: var(--sbc-soft); }
.sbc-moment-label {
  flex: none;
  min-width: 64px;
  text-align: right;
  white-space: nowrap;
  font: 400 17px/1 var(--sbc-hand);
  font-variant-numeric: tabular-nums;
}
.sbc-back-moment { margin: 2px 0 0; font: 400 17px/1.2 var(--sbc-hand); color: var(--sbc-accent); }
.sbc-stats {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 4px 14px;
  margin: 6px 0 4px;
  font: 400 18px/1.2 var(--sbc-hand);
}
.sbc-stats dt { color: var(--sbc-soft); }
.sbc-stats dd { margin: 0; }
.sbc-back-title { font: 400 22px/1.15 var(--sbc-hand); margin: 0; }
@media (prefers-reduced-motion: reduce) {
  .sbc-flipper, .sbc-art[data-flipped="true"] .sbc-flipper { transform: none; transition: none; }
  .sbc-face { transition: opacity 200ms ease; }
  .sbc-back { transform: none; opacity: 0; visibility: hidden; }
  .sbc-art[data-flipped="true"] .sbc-front { opacity: 0; visibility: hidden; }
  .sbc-art[data-flipped="true"] .sbc-back { opacity: 1; visibility: visible; }
}

/* ---- a source that is gone ---- */
.sbc-gone {
  width: 240px;
  padding: 16px;
  border-style: dashed;
  box-shadow: none;
  background: rgba(255, 255, 255, 0.7);
  color: var(--sbc-quiet);
  font-style: italic;
  font-size: 12.5px;
}

/* ---- drawer tiles ---- */
.sbc-tile {
  width: 150px;
  height: 92px;
  padding: 6px 7px;
  overflow: hidden;
  display: grid;
  grid-template-rows: 1fr auto;
  gap: 3px;
  border-radius: 6px;
  box-shadow: 0 1px 2px rgba(52, 44, 34, 0.07), 0 3px 8px rgba(52, 44, 34, 0.07);
}
.sbc-tile .sbc-view { min-height: 0; }
/* Round 5, SB-replay-other (unit SB-G): the note and the link to the run's page. */
.sbc-elsewhere { margin: 2px 4px 0; font-size: 12px; line-height: 1.35; color: var(--sbc-soft); }
.sbc-link {
  font: inherit;
  padding: 0;
  border: none;
  background: none;
  color: #3f6f9f;
  text-decoration: underline;
  text-underline-offset: 2px;
  cursor: pointer;
}
.sbc-link:hover, .sbc-link:focus-visible { color: #2c5580; }
.sbc-link[data-wording="draft"] { color: #8a5a00; }
/* Round 6, SB-link-quiet (unit SB-H): quiet while the page change is not allowed. */
.sbc-link[aria-disabled="true"], .sbc-link[aria-disabled="true"]:hover { color: var(--sbc-soft); opacity: 0.55; cursor: not-allowed; text-decoration: none; }
/* Round 5, SB-tile (unit SB-G): the graph and the map side by side. */
.sbc-tile-run[data-split="two"] { width: 232px; }
.sbc-tile-split { display: grid; grid-template-columns: minmax(0, 1fr); gap: 4px; min-height: 0; }
.sbc-tile-run[data-split="two"] .sbc-tile-split { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }
.sbc-tile-split > .sbc-view { position: relative; overflow: hidden; border-radius: 3px; }
.sbc-tile-label {
  font: 400 13px/1.1 var(--sbc-hand);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.sbc-tile-claim { grid-template-rows: auto 1fr; border-left: 3px solid var(--sbc-think); }
.sbc-tile-claim[data-state="claim"] { border-left-color: var(--sbc-claim); }
.sbc-tile-claim .sbc-state { font-size: 9.5px; }
.sbc-tile-text {
  margin: 0;
  font: 400 15px/1.2 var(--sbc-hand);
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  align-self: start;
  max-height: 2.4em;
  overflow: hidden;
  overflow-wrap: anywhere;
}
.sbc-tile-gone { color: var(--sbc-quiet); font-style: italic; font-size: 11.5px; border-style: dashed; box-shadow: none; }
`,me={"W-SB-create-card":`Create Card`,"W-SB-replay":`Replay`,"W-SB-flip":`Flip`,"W-SB-one-view":`One view`,"W-SB-two-views":`Two views`,"W-SB-draw":`Annotate`,"W-SB-show-runs":`Show runs`,"W-SB-hide-runs":`Hide runs`,"W-SB-no-runs":`No runs with this claim yet.`,"W-SB-claim-gone":`This claim was removed.`,"W-SB-run-gone":`This run was removed.`,"W-SB-replay-elsewhere":`This run was made on another page.`,"W-SB-view":`View`,"W-SB-moment":`Moment`,"W-SB-moment-whole":`Whole run`},he={"W-CL-think":`I think`,"W-CL-claim":`I claim`};function Z(e,t){let n=e(t);return n&&n!==t?n:me[t]??he[t]??T[t]??t}function Q(e,t,n={},r){let i=e.createElement(t);for(let[e,t]of Object.entries(n))t!==void 0&&i.setAttribute(e,t);return r!==void 0&&(i.textContent=r),i}var ge={replay:`<path d="M5.5 3.5v9l7-4.5z" fill="currentColor" stroke="currentColor" stroke-linejoin="round"/>`,flip:`<path d="M2.5 6.5a5.5 5.5 0 0 1 10-2.2M13.5 9.5a5.5 5.5 0 0 1-10 2.2" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><path d="M12.8 1.6v3h-3M3.2 14.4v-3h3" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>`,pencil:`<path d="M10.8 2.7l2.5 2.5-7.6 7.6-3.2.7.7-3.2z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="M9.3 4.2l2.5 2.5" stroke="currentColor" stroke-width="1.5"/>`,annotate:`<circle cx="5.6" cy="6" r="3.6" fill="none" stroke="currentColor" stroke-width="1.3"/><rect x="6.2" y="7.2" width="6.6" height="6.6" rx="0.8" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M13.6 1.4l1.6 1.6-6.1 6.1-2.2.6.6-2.2z" fill="#fff" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/>`,card:`<rect x="2" y="3" width="9" height="10" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M13.5 4.5v5M11 7h5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>`,one:`<rect x="3" y="3.5" width="10" height="9" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.4"/>`,two:`<rect x="1.5" y="3.5" width="6" height="9" rx="1.3" fill="none" stroke="currentColor" stroke-width="1.4"/><rect x="8.5" y="3.5" width="6" height="9" rx="1.3" fill="none" stroke="currentColor" stroke-width="1.4"/>`,whole:`<path d="M2 4v8M14 4v8M4.5 8h7M6.5 6l-2 2 2 2M9.5 6l2 2-2 2" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>`,chevron:`<path d="M6 3.5l4.5 4.5L6 12.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`};function _e(e,t){let n=e.createElementNS(`http://www.w3.org/2000/svg`,`svg`);return n.setAttribute(`viewBox`,`0 0 16 16`),n.setAttribute(`aria-hidden`,`true`),n.setAttribute(`class`,`sbc-icon`),n.innerHTML=ge[t],n}function $(e,t,n,r,i=!1){let a=Q(e,`button`,{type:`button`,class:i?`sbc-btn sbc-btn-text`:`sbc-btn`,"aria-label":n,title:n,"data-action":r});return a.append(_e(e,t)),i&&a.append(Q(e,`span`,{},n)),a}function ve(e,t){let n=Q(e,`ul`,{class:`sbc-chips`,"data-testid":`sbc-chips`});for(let r of t.chips)n.append(Q(e,`li`,{class:`sbc-chip`,"data-chip":r.id},r.text));return n}function ye(e,t,n=``){let r=Q(e,`div`,{class:`sbc-view ${n}`.trim(),"data-view":t.id});return t.render(r),r}function be(e,t,n){let r=$(e,`replay`,Z(n.word,`W-SB-replay`),`replay`,!0);return t.canReplay||(r.disabled=!0,r.title=Z(n.word,`W-SB-replay-elsewhere`)),r.addEventListener(`click`,()=>{t.canReplay&&n.sources.replay(t.item)}),r}function xe(e,t,n){if(t.canReplay)return null;let r=n.sources,i=r.pageElsewhere?.(t.item)??null;if(i===null||!r.goToPage)return null;let a=n.word(`W-SB-replay-goto`);if(!a||a===`W-SB-replay-goto`)return null;let o=Q(e,`p`,{class:`sbc-elsewhere sbc-inert`,"data-testid":`sbc-elsewhere`}),c=Q(e,`button`,{type:`button`,class:`sbc-link`,"data-action":`goto-page`,"data-page":i,"data-testid":`sbc-goto-page`},a);s(a)&&(c.dataset.wording=`draft`);let l=()=>{!r.canGoToPage||r.canGoToPage(i)?c.removeAttribute(`aria-disabled`):c.setAttribute(`aria-disabled`,`true`)};if(l(),r.onPageNavUpdate){let e=!1,t=r.onPageNavUpdate(()=>{if(c.isConnected)e=!0;else if(e)return t();l()})}return c.addEventListener(`click`,()=>{c.getAttribute(`aria-disabled`)!==`true`&&r.goToPage(i)}),o.append(Q(e,`span`,{},Z(n.word,`W-SB-replay-elsewhere`)),e.createTextNode(` `),c),o}function Se(e,t,n){return Q(e,`div`,{class:`sbc sbc-gone`,"data-card":t,"data-gone":`true`,"data-testid":`sbc-gone`},n)}function Ce(e){let t=globalThis.crypto,n=t?.randomUUID?t.randomUUID().slice(0,8):Math.random().toString(36).slice(2,10);return`${e}-${Date.now().toString(36)}-${n}`}function we(e){return e.views.find(e=>e.id===`picture:peak`)??e.views.find(e=>e.id===`picture:end`)}var Te=e=>e.charAt(0).toUpperCase()+e.slice(1),Ee=(e,t)=>`${e}:run:${t}`;function De(e,t,n){let r=n.sources.claim(t.claim);if(!r)return Se(e,`claim`,Z(n.word,`W-SB-claim-gone`));let i=t,a=Q(e,`article`,{class:`sbc sbc-claim`,"data-card":`claim`,"data-state":r.state,"data-testid":`sbc-claim`}),o=Q(e,`div`,{class:`sbc-claim-head`});o.append(Q(e,`span`,{class:`sbc-state`,"data-testid":`sbc-state`},Z(n.word,r.state===`claim`?`W-CL-claim`:`W-CL-think`))),r.where&&o.append(Q(e,`span`,{class:`sbc-where`,"data-testid":`sbc-where`},r.where)),a.append(o,Q(e,`p`,{class:`sbc-claim-text`,"data-testid":`sbc-claim-text`},r.text));let s=$(e,`chevron`,``,`expand`,!0);s.classList.add(`sbc-expand`);let c=Q(e,`ul`,{class:`sbc-claim-runs`,"data-testid":`sbc-claim-runs`}),l=()=>{let e=Z(n.word,i.expanded?`W-SB-hide-runs`:`W-SB-show-runs`);s.setAttribute(`aria-expanded`,String(i.expanded)),s.setAttribute(`aria-label`,e),s.title=e,s.querySelector(`span`).textContent=e,c.hidden=!i.expanded};s.addEventListener(`click`,()=>{i={...i,expanded:!i.expanded},n.update(i),l()}),r.runs.length===0&&c.append(Q(e,`li`,{class:`sbc-none`,"data-testid":`sbc-no-runs`},Z(n.word,`W-SB-no-runs`)));for(let t of r.runs){let a=n.sources.run(t),o=Q(e,`li`),s=Q(e,`label`,{class:`sbc-check`}),l=Q(e,`input`,{type:`checkbox`,"data-item":t});l.checked=i.runs.includes(t),l.addEventListener(`change`,()=>{let e=Ee(i.id,t);if(l.checked){let a=r.runs.filter(e=>e===t||i.runs.includes(e));i={...i,runs:a},n.update(i);let o={id:e,kind:`run`,item:t};n.insertAfter(i.id,[o])}else i={...i,runs:i.runs.filter(e=>e!==t)},n.update(i),n.remove(e)}),s.append(l,Q(e,`span`,{class:`sbc-check-label`},a?a.label:Z(n.word,`W-SB-run-gone`))),a||(l.disabled=!l.checked),o.append(s),c.append(o)}return r.runs.length===0?(c.hidden=!1,a.append(c)):(a.append(Q(e,`div`,{class:`sbc-bar`}),c),a.querySelector(`.sbc-bar`).append(s),l()),a}function Oe(e,t,n){let r=n.sources.run(t.item);if(!r)return Se(e,`run`,Z(n.word,`W-SB-run-gone`));let i=Q(e,`article`,{class:`sbc sbc-run`,"data-card":`run`,"data-item":r.item,"data-testid":`sbc-run`});i.append(Q(e,`div`,{class:`sbc-run-head sbc-label`,"data-testid":`sbc-run-label`},r.label));let a=r.views[0],o=we(r);if(a){let t=Q(e,`div`,{class:`sbc-split`,"data-split":o&&o!==a?`two`:`one`,"data-testid":`sbc-split`});t.append(ye(e,a)),o&&o!==a&&t.append(ye(e,o)),i.append(t)}i.append(ve(e,r));let s=Q(e,`div`,{class:`sbc-bar`}),c=$(e,`card`,Z(n.word,`W-SB-create-card`),`create-card`,!0);c.disabled=!a,c.addEventListener(`click`,()=>{if(!a)return;let e=[`picture:peak`,`picture:end`].find(e=>e!==a.id&&r.views.some(t=>t.id===e)),i=e?[a.id,e]:[a.id],o={id:Ce(`art`),kind:`artifact`,item:r.item,views:i,flipped:!1,annotations:i.map(()=>[]),drawings:{}};n.insertAfter(t.id,[o])}),s.append(be(e,r,n),Q(e,`span`,{class:`sbc-spacer`}),c),i.append(s);let l=xe(e,r,n);return l&&i.append(l),i}function ke(e){if(e.drawings)return e.drawings;let t={};return e.views.forEach((n,r)=>{let i=e.annotations[r]??[];(!(n in t)||t[n].length===0&&i.length>0)&&(t[n]=i)}),t}function Ae(e,n){let r=null;for(let i of e){let e=t(i.id);if(e===null)continue;let a=Math.abs(e-n);(r===null||a<r.d||a===r.d&&e<r.step)&&(r={id:i.id,step:e,d:a})}return r?.id??null}function je(e,n,r){let i=r.sources.run(n.item);if(!i)return Se(e,`artifact`,Z(r.word,`W-SB-run-gone`));let a=Q(e,`article`,{class:`sbc sbc-art`,"data-card":`artifact`,"data-item":i.item,"data-testid":`sbc-artifact`}),o=n,s=null,c=[],l=[],u=e=>e.moment===void 0||e.moment===null?null:e.moment,d=e=>e===null?Z(r.word,`W-SB-moment-whole`):`${Te(i.timeline?.unit??``)} ${e}`.trim(),f=e=>{o=e,r.update(e),b()},p=(e,t)=>ke(e)[t]??[],m=(e,t,n=ke(e))=>({...e,views:t,drawings:n,annotations:t.map(()=>[])}),h=t=>{let n=o.views[t],a=i.views.find(e=>e.id===n),l=Q(e,`div`,{class:`sbc-slot`,"data-slot":String(t),"data-testid":`sbc-slot`}),d=Q(e,`div`,{class:`sbc-slot-head sbc-inert`}),h=Z(r.word,`W-SB-view`),_=Q(e,`select`,{class:`sbc-select`,"aria-label":h,title:h,"data-action":`view`});for(let t of i.views){let r=Q(e,`option`,{value:t.id},t.label);t.id===n&&(r.selected=!0),_.append(r)}a||_.append(Object.assign(Q(e,`option`,{value:n},`—`),{selected:!0})),_.addEventListener(`change`,()=>{let e=o.views.map((e,n)=>n===t?_.value:e);f(m(o,e))});let v=$(e,`annotate`,Z(r.word,`W-SB-draw`),`draw`);d.append(_,v);let y=Q(e,`div`,{class:`sbc-view sbc-slot-view`,"data-view":n});y.style.position=`relative`;let x=Q(e,`div`,{class:`sbc-view-layer`});y.append(x),a&&a.render(x,u(o));let S=r.drawShapes(y,p(o,n))??null;c.push({i:t,host:y,layer:x,pick:_,view:a,overlay:S});let w=null,T=()=>{w?.remove(),w=null},E=n=>{let i=o.views[t];g(!0,y);let a=()=>{let e=s;s=null;try{e?.destroy()}catch{}};s=r.annotate(y,n,{save:t=>{a(),C(o.id,i,t)?(w||(w=Q(e,`div`,{class:`sbc-too-large`,role:`alert`,"data-testid":`sbc-too-large`},Z(r.word,`W-SB-too-large`)),w.style.cssText=`margin:6px 0 0;padding:6px 10px;border-radius:8px;background:#fff5e6;border:1px solid #e0b872;color:#4a3410;font:400 13px/1.3 system-ui,sans-serif;`,l.append(w)),E(t)):(T(),f(m(o,o.views,{...ke(o),[i]:t})))},cancel:()=>{a(),T(),b()}})};return v.addEventListener(`click`,()=>{s||E(p(o,o.views[t]))}),l.append(d,y),l},g=(e,t)=>{a.dataset.annotating=String(e),t&&(t.dataset.annotating=String(e)),a.querySelectorAll(`.sbc-inert`).forEach(t=>{t.toggleAttribute(`inert`,e),t.querySelectorAll(`button, select, input`).forEach(t=>{e?(t.dataset.wasDisabled=String(t.disabled),t.disabled=!0):(t.disabled=t.dataset.wasDisabled===`true`,delete t.dataset.wasDisabled)})})},_=e=>{if(e===null)return;let n=Ae(i.views,e);if(n===null)return;let a=o.views;for(let e of c){let r=a[e.i];t(r)!==null&&r!==n&&(a=a.map((t,r)=>r===e.i?n:t))}if(a!==o.views){o=m(o,a);for(let e of c){let t=o.views[e.i];e.host.dataset.view!==t&&(e.view=i.views.find(e=>e.id===t),e.host.dataset.view=t,e.pick.value=t,e.overlay?.remove(),e.overlay=r.drawShapes(e.host,p(o,t))??null)}}},v=(e,t)=>{o={...o,moment:e},a.dataset.moment=e===null?`whole`:String(e),_(e);for(let{layer:t,view:n}of c)t.replaceChildren(),n?.render(t,e);for(let t of l)t.textContent=d(e),t.classList.contains(`sbc-back-moment`)&&(t.hidden=e===null);l[0]?.closest(`.sbc-moment`)?.setAttribute(`data-whole`,String(e===null)),t&&r.update(o)},y=()=>{let t=i.timeline;if(!t||t.steps<=0)return null;let n=u(o),a=Q(e,`div`,{class:`sbc-moment sbc-inert`,"data-whole":String(n===null),"data-testid":`sbc-moment`}),s=$(e,`whole`,Z(r.word,`W-SB-moment-whole`),`moment-whole`);s.setAttribute(`aria-pressed`,String(n===null));let c=Z(r.word,`W-SB-moment`),f=Q(e,`input`,{type:`range`,class:`sbc-range`,min:`0`,max:String(t.steps),step:`1`,"aria-label":c,title:c,"data-action":`moment`});f.value=String(n??t.steps);let p=Q(e,`span`,{class:`sbc-moment-label`,"data-testid":`sbc-moment-label`},d(n));return l.push(p),f.addEventListener(`input`,()=>{s.setAttribute(`aria-pressed`,`false`),v(Number(f.value),!1)}),f.addEventListener(`change`,()=>v(Number(f.value),!0)),s.addEventListener(`click`,()=>{s.setAttribute(`aria-pressed`,`true`),f.value=String(t.steps),v(null,!0)}),a.append(s,f,p),a},b=()=>{c=[],l=[],a.dataset.moment=u(o)===null?`whole`:String(u(o));let t=o.views.length===2;a.dataset.dual=String(t),a.dataset.flipped=String(o.flipped),a.dataset.annotating=`false`;let n=Q(e,`div`,{class:`sbc-flipper`}),s=Q(e,`div`,{class:`sbc-face sbc-front`,"data-testid":`sbc-front`});o.flipped&&s.setAttribute(`aria-hidden`,`true`);let p=Q(e,`div`,{class:`sbc-slots`});for(let e=0;e<o.views.length;e++)p.append(h(e));let g=Q(e,`div`,{class:`sbc-bar sbc-foot sbc-inert`}),_=$(e,`one`,Z(r.word,`W-SB-one-view`),`one-view`),v=$(e,`two`,Z(r.word,`W-SB-two-views`),`two-views`);_.setAttribute(`aria-pressed`,String(!t)),v.setAttribute(`aria-pressed`,String(t)),v.disabled=!t&&i.views.length<2,_.addEventListener(`click`,()=>{o.views.length!==1&&f(m(o,[o.views[0]]))}),v.addEventListener(`click`,()=>{if(o.views.length===2)return;let e=i.views.find(e=>e.id!==o.views[0]);e&&f(m(o,[o.views[0],e.id]))});let b=()=>f({...o,flipped:!o.flipped}),x=$(e,`flip`,Z(r.word,`W-SB-flip`),`flip`);x.addEventListener(`click`,b),g.append(_,v,x,be(e,i,r),Q(e,`span`,{class:`sbc-spacer`}),Q(e,`span`,{class:`sbc-footnote`,"data-testid":`sbc-art-label`,title:i.label},i.label));let S=y(),C=xe(e,i,r);s.append(p,...S?[S]:[],g,...C?[C]:[]);let w=Q(e,`div`,{class:`sbc-face sbc-back`,"data-testid":`sbc-back`});o.flipped||w.setAttribute(`aria-hidden`,`true`);let T=Q(e,`div`,{class:`sbc-back-body`});if(T.append(Q(e,`p`,{class:`sbc-back-title`},i.label)),i.timeline){let t=Q(e,`p`,{class:`sbc-back-moment`,"data-testid":`sbc-back-moment`},d(u(o)));t.hidden=u(o)===null,l.push(t),T.append(t)}let E=Q(e,`dl`,{class:`sbc-stats`,"data-testid":`sbc-stats`});for(let t of i.stats)E.append(Q(e,`dt`,{},t.label),Q(e,`dd`,{},t.value));T.append(E,...i.stats.length>0?[]:[ve(e,i)]);let D=Q(e,`div`,{class:`sbc-bar sbc-foot`}),O=$(e,`flip`,Z(r.word,`W-SB-flip`),`flip`);O.addEventListener(`click`,b),D.append(O,be(e,i,r)),w.append(T,Q(e,`span`),D),(o.flipped?s:w).toggleAttribute(`inert`,!0),n.append(s,w),a.replaceChildren(n)};return b(),a}var Me=(e,t)=>{let n=document;switch(fe(n),e.kind){case`claim`:return De(n,e,t);case`run`:return Oe(n,e,t);case`artifact`:return je(n,e,t)}},Ne=(e,t,n)=>{let r=document;if(fe(r),e.kind===`run`){let i=t.run(e.ref);if(!i)return Q(r,`div`,{class:`sbc-tile sbc-tile-gone`,"data-tile":`run`,"data-gone":`true`},Z(n,`W-SB-run-gone`));let a=i.views[0],o=we(i),s=!!(a&&o&&o!==a),c=Q(r,`div`,{class:`sbc-tile sbc-tile-run`,"data-tile":`run`,"data-item":i.item,"data-split":s?`two`:`one`,title:i.label,"data-testid":`sbc-tile`}),l=Q(r,`div`,{class:`sbc-tile-split`,"data-testid":`sbc-tile-split`});return l.append(a?ye(r,a):Q(r,`div`,{class:`sbc-view`})),s&&l.append(ye(r,o)),c.append(l),c.append(Q(r,`span`,{class:`sbc-tile-label`},i.label)),c}if(e.kind===`question`){let t=Q(r,`div`,{class:`sbc-tile sbc-tile-claim sbc-tile-question`,"data-tile":`question`,title:e.text??``,"data-testid":`sbc-tile`});return t.append(Q(r,`p`,{class:`sbc-tile-text`},e.text??``)),t}let i=t.claim(e.ref);if(!i)return Q(r,`div`,{class:`sbc-tile sbc-tile-gone`,"data-tile":`claim`,"data-gone":`true`},Z(n,`W-SB-claim-gone`));let a=Q(r,`div`,{class:`sbc-tile sbc-tile-claim`,"data-tile":`claim`,"data-state":i.state,title:i.text,"data-testid":`sbc-tile`});return a.append(Q(r,`span`,{class:`sbc-state`},Z(n,i.state===`claim`?`W-CL-claim`:`W-CL-think`)),Q(r,`p`,{class:`sbc-tile-text`},i.text)),a};function Pe(e,t,n,r={left:0,top:0,right:0,bottom:0}){if(e.length===0)return{gap:0,x:r.left,top:r.top,bottom:r.bottom};let i=[];e.forEach((t,n)=>{let r=i[i.length-1];r&&t.left>e[n-1].left?(r.last=n,r.top=Math.min(r.top,t.top),r.bottom=Math.max(r.bottom,t.bottom)):i.push({first:n,last:n,top:t.top,bottom:t.bottom})});let a=i[0],o=1/0;for(let e of i){let t=n<e.top?e.top-n:n>e.bottom?n-e.bottom:0;t<o&&(o=t,a=e)}for(let n=a.first;n<=a.last;n++){let r=e[n];if(t<(r.left+r.right)/2){let t=n>a.first?e[n-1]:null;return{gap:n,x:t?(t.right+r.left)/2:r.left-6,top:a.top,bottom:a.bottom}}}let s=e[a.last];return{gap:a.last+1,x:s.right+6,top:a.top,bottom:a.bottom}}var Fe=`<svg viewBox="0 0 12 18" width="10" height="15" aria-hidden="true"><g fill="currentColor"><circle cx="3" cy="3" r="1.6"/><circle cx="9" cy="3" r="1.6"/><circle cx="3" cy="9" r="1.6"/><circle cx="9" cy="9" r="1.6"/><circle cx="3" cy="15" r="1.6"/><circle cx="9" cy="15" r="1.6"/></g></svg>`,Ie=`<svg viewBox="0 0 12 12" width="10" height="10" aria-hidden="true"><path d="M2.5 2.5l7 7M9.5 2.5l-7 7" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`,Le=`<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M5 2.5l10 8.2-4.6.5 2.7 5.6-2.1 1-2.7-5.6L5 15.6z" fill="currentColor" stroke="currentColor" stroke-width="1" stroke-linejoin="round"/></svg>`,Re=`<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M4 4.5h12M10 4.5v11.5M7.5 16h5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`,ze=4,Be=300;function Ve(e,t){let n=D(e,t),r=t.indexOf(`:run:`);if(r<0)return n;let i=t.slice(0,r),a=t.slice(r+5);for(let e of n.pages){let t=e.blocks.find(e=>e.id===i);if(t&&t.kind===`claim`&&t.runs.includes(a))return c(n,{...t,runs:t.runs.filter(e=>e!==a)})}return n}function He(e){let t=e.doc??document,{store:n}=e,r=(e,n,r={})=>{let i=t.createElement(e);i.className=n;for(let[e,t]of Object.entries(r))i.setAttribute(e,t);return i},i=(e,t,n,i)=>{let a=r(`button`,e,{type:`button`,"aria-label":n,title:n,"data-testid":i});return a.innerHTML=t,a},a=r(`div`,`sb-paper`,{"data-testid":`storyboard-paper`}),o=r(`div`,`sb-tools`,{role:`toolbar`,"data-testid":`storyboard-tools`}),s=i(`sb-tool`,Le,e.word(`W-SB-tool-move`),`storyboard-tool-move`),u=i(`sb-tool`,Re,e.word(`W-SB-tool-type`),`storyboard-tool-type`);o.append(s,u);let d=r(`div`,`sb-flow`,{"data-testid":`storyboard-flow`}),f=r(`div`,`sb-marker`,{"aria-hidden":`true`});f.hidden=!0,d.append(f),a.append(d);let p=r(`div`,`sb-sheet`);p.append(o,a);let m=`move`,h=e=>{m=e,a.dataset.tool=e,s.setAttribute(`aria-pressed`,String(e===`move`)),u.setAttribute(`aria-pressed`,String(e===`type`))};h(`move`),s.addEventListener(`click`,()=>h(`move`)),u.addEventListener(`click`,()=>h(`type`));let _=new Map,b=x(n.get()).id,C={sources:e.sources,word:e.word,update:e=>n.set(c(n.get(),e)),insertAfter:(e,t)=>n.set(S(n.get(),e,t)),remove:e=>n.set(Ve(n.get(),e)),annotate:e.annotate,drawShapes:e.drawShapes},w=t=>{try{return e.renderCard(t,C)}catch(e){let n=r(`div`,`sb-card-failed`);return n.textContent=`${t.kind}: ${e instanceof Error?e.message:String(e)}`,n}},T=t=>{let a=r(`div`,`sb-block sb-card`,{tabindex:`0`,"data-block-id":t.id,"data-kind":t.kind,"data-testid":`storyboard-card`}),o=i(`sb-grip`,Fe,e.word(`W-SB-move-card`),`storyboard-card-grip`);o.tabIndex=-1;let s=i(`sb-remove`,Ie,e.word(`W-SB-remove-card`),`storyboard-card-remove`);s.tabIndex=-1,s.addEventListener(`click`,e=>{e.stopPropagation(),n.set(Ve(n.get(),t.id))}),o.addEventListener(`pointerdown`,e=>I(t.id,e,o));let c=w(t);return a.append(c,o,s),a.addEventListener(`keydown`,e=>z(e,a)),{el:a,block:t,card:c}},E=t=>{let n=r(`div`,`sb-block sb-text`,{"data-block-id":t.id,"data-kind":`text`,"data-testid":`storyboard-text`}),a=i(`sb-grip sb-text-grip`,Fe,e.word(`W-SB-move-text`),`storyboard-text-grip`);a.tabIndex=-1,a.addEventListener(`pointerdown`,e=>I(t.id,e,a));let o=r(`div`,`sb-text-edit`,{role:`textbox`,"aria-multiline":`true`,"aria-label":e.word(`W-SB-text`),spellcheck:`true`,"data-testid":`storyboard-text-edit`});return Ue(o),o.textContent=t.text,o.addEventListener(`input`,()=>ee(t.id)),o.addEventListener(`blur`,()=>te(t.id)),n.append(a,o),{el:n,block:t,edit:o}},D=()=>{let e=x(n.get());if(e.id!==b){j(),b=e.id;for(let e of _.values())e.el.remove();_.clear()}let r=new Set(e.blocks.map(e=>e.id));for(let[e,t]of _)r.has(e)||(t.el.remove(),_.delete(e));e.blocks.forEach((e,n)=>{let r=_.get(e.id);if(!r||r.block.kind!==e.kind)r?.el.remove(),r=e.kind===`text`?E(e):T(e),_.set(e.id,r);else if(r.block!==e){if(e.kind===`text`)r.edit&&t.activeElement!==r.edit&&We(r.edit)!==e.text&&(r.edit.textContent=e.text);else if(JSON.stringify(r.block)!==JSON.stringify(e)){let t=w(e);r.card?.replaceWith(t),r.card=t}r.block=e}let i=d.children[n]??null;i!==r.el&&d.insertBefore(r.el,i===f?f:i)}),d.lastElementChild!==f&&d.append(f),a.dataset.empty=String(e.blocks.length===0)},O=()=>{for(let e of _.values())if(e.card&&e.block.kind!==`text`){let t=w(e.block);e.card.replaceWith(t),e.card=t}},k=new Map,A=e=>{let t=k.get(e);t!==void 0&&clearTimeout(t),k.delete(e);let r=_.get(e);if(!r?.edit||r.block.kind!==`text`)return;let i=We(r.edit);i!==r.block.text&&n.set(c(n.get(),{...r.block,text:i}))},ee=e=>{let t=k.get(e);t!==void 0&&clearTimeout(t),k.set(e,setTimeout(()=>A(e),Be))};function j(){for(let e of[...k.keys()])A(e)}let te=e=>{A(e);let t=_.get(e);t?.edit&&We(t.edit).trim()===``&&n.set(Ve(n.get(),e))},M=e=>{j();let t={id:l(`text`),kind:`text`,text:``};n.set(y(n.get(),b,e,t)),_.get(t.id)?.edit?.focus()},ne=e=>{let t=[],r=[];return x(n.get()).blocks.forEach((n,i)=>{if(n.id===e)return;let a=_.get(n.id)?.el;if(!a)return;let o=a.getBoundingClientRect();t.push({left:o.left,top:o.top,right:o.right,bottom:o.bottom}),r.push(i)}),{rects:t,index:r}},N=(e,n,r)=>{let{rects:i,index:a}=ne(r),o=d.getBoundingClientRect(),s=t.defaultView?.getComputedStyle(d),c=parseFloat(s?.paddingLeft??`0`)||0,l=parseFloat(s?.paddingTop??`0`)||0,u=Pe(i,e,n,{left:o.left+c,top:o.top+l,right:o.left+c,bottom:o.top+l+72});return f.hidden=!1,f.style.left=`${u.x-o.left-2}px`,f.style.top=`${u.top-o.top}px`,f.style.height=`${Math.max(36,u.bottom-u.top)}px`,u.gap<a.length?a[u.gap]:a.length===0?0:a[a.length-1]+1},P=()=>{f.hidden=!0},F=(e,t)=>{let n=a.getBoundingClientRect();return e>=n.left&&e<=n.right&&t>=n.top&&t<=n.bottom},I=(e,t,r)=>{if(t.button!==0)return;t.preventDefault(),j();let i=_.get(e);if(!i)return;let o=t.clientX,s=t.clientY,c=!1,l=null;try{r.setPointerCapture(t.pointerId)}catch{}let u=t=>{let n=t.clientX-o,r=t.clientY-s;!c&&Math.hypot(n,r)<ze||(c||(c=!0,i.el.classList.add(`sb-lifted`),a.classList.add(`sb-dragging`)),i.el.style.transform=`translate(${n}px, ${r}px) rotate(-1deg)`,l=N(t.clientX,t.clientY,e))},d=(t,o)=>{r.removeEventListener(`pointermove`,u),r.removeEventListener(`pointerup`,f),r.removeEventListener(`pointercancel`,p),i.el.classList.remove(`sb-lifted`),i.el.style.transform=``,a.classList.remove(`sb-dragging`),P(),o&&c&&l!==null&&F(t.clientX,t.clientY)&&(n.set(g(n.get(),e,l)),(_.get(e)?.el??null)?.focus({preventScroll:!0}))},f=e=>d(e,!0),p=e=>d(e,!1);r.addEventListener(`pointermove`,u),r.addEventListener(`pointerup`,f),r.addEventListener(`pointercancel`,p)},L=(e,t,r)=>{if(t.button!==0)return;t.preventDefault(),j();let i=t.clientX,o=t.clientY,s=null,c=null;try{r.setPointerCapture(t.pointerId)}catch{}let l=r.getBoundingClientRect(),u=e=>{!s&&Math.hypot(e.clientX-i,e.clientY-o)<ze||(s||(s=r.cloneNode(!0),s.classList.add(`sb-ghost`),s.removeAttribute(`data-testid`),s.style.width=`${l.width}px`,(a.closest(`.storyboard`)??a.ownerDocument.body??a).append(s),r.classList.add(`sb-tile-source`)),s.style.transform=`translate(${e.clientX-(i-l.left)}px, ${e.clientY-(o-l.top)}px) rotate(-2deg)`,F(e.clientX,e.clientY)?c=N(e.clientX,e.clientY,null):(c=null,P()))},d=(t,i)=>{if(r.removeEventListener(`pointermove`,u),r.removeEventListener(`pointerup`,f),r.removeEventListener(`pointercancel`,p),s?.remove(),r.classList.remove(`sb-tile-source`),P(),i&&s&&c!==null&&F(t.clientX,t.clientY)){let t=v(e);n.set(y(n.get(),b,c,t))}},f=e=>d(e,!0),p=e=>d(e,!1);r.addEventListener(`pointermove`,u),r.addEventListener(`pointerup`,f),r.addEventListener(`pointercancel`,p)},R=e=>{j();let t=x(n.get());n.set(y(n.get(),t.id,t.blocks.length,v(e)))},z=(e,t)=>{if(e.target!==t)return;let r=t.dataset.blockId,i=x(n.get()).blocks,a=i.findIndex(e=>e.id===r);if(!(a<0)){if(e.altKey&&(e.key===`ArrowLeft`||e.key===`ArrowRight`)){e.preventDefault();let t=e.key===`ArrowLeft`?a-1:a+2;if(t<0||t>i.length)return;n.set(g(n.get(),r,t)),_.get(r)?.el.focus()}else if(e.key===`Delete`||e.key===`Backspace`){e.preventDefault();let t=i[a+1]??i[a-1];n.set(Ve(n.get(),r)),t&&t.kind!==`text`&&_.get(t.id)?.el.focus()}}},B=e=>e.target===a||e.target===d;a.addEventListener(`click`,e=>{if(m!==`type`||!B(e))return;let t=N(e.clientX,e.clientY,null);P(),M(t)}),a.addEventListener(`dblclick`,e=>{if(m===`type`||!B(e))return;let t=N(e.clientX,e.clientY,null);P(),M(t)}),D();let re=n.subscribe(D),V=e.sources.subscribe(O);return{el:p,tool:()=>m,setTool:h,dragFromDrawer:L,addFromDrawer:R,flush:j,destroy(){j(),re(),V(),p.remove()}}}function Ue(e){e.setAttribute(`contenteditable`,`plaintext-only`),e.contentEditable!==`plaintext-only`&&e.setAttribute(`contenteditable`,`true`)}function We(e){let t=e.innerText;return(typeof t==`string`?t:e.textContent??``).replace(/\n$/,``)}var Ge={"W-SB-toggle":`Storyboard`,"W-SB-untitled":`Untitled page`,"W-SB-page-title":`Page title`,"W-SB-add-page":`Add a page`,"W-SB-delete-page-button":`Delete this page`,"W-SB-delete-page":`Delete this page?`,"W-SB-delete-yes":`Delete`,"W-SB-delete-no":`Keep it`,"W-SB-tool-move":`Move`,"W-SB-tool-type":`Type`,"W-SB-empty-page":`Choose T to type. Drag runs and claims up from the drawer.`,"W-SB-text":`Your words`,"W-SB-move-card":`Move this card`,"W-SB-remove-card":`Take this card off the page`,"W-SB-move-text":`Move these words`,"W-SB-drawer":`My runs and claims`,"W-SB-drawer-toggle":`Show or hide the drawer`,"W-SB-drawer-empty":`Add runs and claims from your notebook. They will wait here.`,"W-SB-remove-drawer":`Take out of the drawer`},Ke=`storyboard-style`,qe=`<svg viewBox="0 0 28 28" width="24" height="24" aria-hidden="true"><rect x="6.5" y="3.5" width="17" height="21" rx="2.5" fill="#fffdf5" stroke="currentColor" stroke-width="1.6"/><path d="M11 9.5h9M11 13.5h9M11 17.5h6" stroke="#5686bd" stroke-width="1.4" stroke-linecap="round"/><g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M4 7.5h4.5M4 12h4.5M4 16.5h4.5M4 21h4.5"/></g></svg>`,Je=`<svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true"><path d="M8 3v10M3 8h10" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`,Ye=`<svg viewBox="0 0 16 10" width="14" height="9" aria-hidden="true"><path d="M3 6.5l5-4 5 4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;function Xe(e){let t=e.doc??document,n=e.root??t.body,r=t=>{let n=e.word?.(t);return n&&n!==t?n:Ge[t]??t};Ze(t);let a=e.store??(e.storage===void 0?E(e.curriculum):E(e.curriculum,e.storage)),s=(e,n,r={},i)=>{let a=t.createElement(e);a.className=n;for(let[e,t]of Object.entries(r))a.setAttribute(e,t);return i!==void 0&&(a.textContent=i),a},c=(e,t,n,r)=>{let i=s(`button`,e,{type:`button`,"aria-label":n,title:n,"data-testid":r});return i.innerHTML=t,i},l=s(`div`,`storyboard`,{"data-testid":`storyboard`}),u=c(`sb-toggle`,qe,r(`W-SB-toggle`),`storyboard-toggle`);u.dataset.anchor=`storyboard:open`,u.setAttribute(`aria-expanded`,`false`),u.setAttribute(`aria-controls`,`storyboard-panel`);let g=s(`div`,`sb-scrim`,{"data-testid":`storyboard-scrim`}),_=s(`section`,`sb-panel`,{id:`storyboard-panel`,role:`dialog`,"aria-label":r(`W-SB-toggle`),"data-testid":`storyboard-panel`});_.inert=!0;let v=s(`header`,`sb-head`),y=s(`div`,`sb-tabs`,{role:`tablist`,"data-testid":`storyboard-tabs`}),b=c(`sb-add-page`,Je,r(`W-SB-add-page`),`storyboard-add-page`),S=s(`div`,`sb-confirm`,{role:`alertdialog`,"aria-label":r(`W-SB-delete-page`),"data-testid":`storyboard-delete-confirm`});S.hidden=!0;let C=s(`span`,`sb-confirm-text`,{},r(`W-SB-delete-page`)),T=s(`button`,`sb-confirm-yes`,{type:`button`,"data-testid":`storyboard-delete-yes`},r(`W-SB-delete-yes`)),D=s(`button`,`sb-confirm-no`,{type:`button`,"data-testid":`storyboard-delete-no`},r(`W-SB-delete-no`));S.append(C,T,D),v.append(y,b,S);let A=He({store:a,renderCard:e.renderCard,sources:e.sources,word:r,annotate:e.annotate,drawShapes:e.drawShapes,doc:t}),ee=s(`p`,`sb-empty-hint`,{"data-testid":`storyboard-empty-hint`},r(`W-SB-empty-page`));A.el.append(ee);let j=s(`footer`,`sb-drawer`,{"data-testid":`storyboard-drawer`}),te=s(`div`,`sb-drawer-bar`),M=c(`sb-drawer-handle`,Ye,r(`W-SB-drawer-toggle`),`storyboard-drawer-handle`);M.setAttribute(`aria-expanded`,`true`);let ne=s(`span`,`sb-drawer-label`,{},r(`W-SB-drawer`));te.append(M,ne);let N=s(`div`,`sb-drawer-tiles`,{"data-testid":`storyboard-drawer-tiles`});j.append(te,N);let P=!1,F=e=>{P=e,j.dataset.collapsed=String(e),M.setAttribute(`aria-expanded`,String(!e)),N.hidden=e};M.addEventListener(`click`,()=>F(!P)),F(!1),ne.addEventListener(`click`,()=>F(!P)),_.append(v,A.el,j),l.append(g,_,u),n.append(l);let I=``,L=e=>{let n=`${e.active}|${e.pages.map(e=>e.id).join(`,`)}`;if(n===I)for(let n of e.pages){let e=[...y.children].find(e=>e.dataset.pageId===n.id)?.querySelector(`.sb-tab-title`);e&&(e instanceof HTMLInputElement?(t.activeElement!==e&&e.value!==n.title&&(e.value=n.title),z(e)):R(e,n.title))}else{I=n,S.hidden=!0,y.replaceChildren();for(let t of e.pages){let n=t.id===e.active,i=s(`div`,`sb-tab`,{"data-page-id":t.id,"data-testid":`storyboard-tab`,"data-active":String(n)});if(n){let n=s(`input`,`sb-tab-title`,{type:`text`,"aria-label":r(`W-SB-page-title`),placeholder:r(`W-SB-untitled`),"data-testid":`storyboard-tab-title`,maxlength:`80`});if(n.value=t.title,z(n),n.addEventListener(`input`,()=>{z(n),a.set(d(a.get(),t.id,n.value))}),n.addEventListener(`keydown`,e=>{e.key===`Enter`&&n.blur()}),i.append(n),e.pages.length>1){let e=c(`sb-tab-delete`,Ie,r(`W-SB-delete-page-button`),`storyboard-tab-delete`);e.addEventListener(`click`,()=>U(i)),i.append(e)}i.setAttribute(`role`,`tab`),i.setAttribute(`aria-selected`,`true`)}else{let e=s(`button`,`sb-tab-title`,{type:`button`,role:`tab`,"aria-selected":`false`,"data-testid":`storyboard-tab-select`});R(e,t.title),e.addEventListener(`click`,()=>{A.flush(),a.set(O(a.get(),t.id))}),i.append(e)}i.querySelector(`.sb-tab-title`)?.setAttribute(`aria-keyshortcuts`,`Alt+ArrowLeft Alt+ArrowRight`),oe(i,t.id),y.append(i)}}},R=(e,t)=>{e.textContent=t.trim()===``?r(`W-SB-untitled`):t,e.dataset.untitled=String(t.trim()===``)},z=e=>{e.size=Math.max(6,Math.min(40,(e.value||e.placeholder).length+1))},B=s(`div`,`sb-tab-marker`,{"data-testid":`storyboard-tab-marker`,"aria-hidden":`true`});B.hidden=!0,v.append(B);let re=()=>[...y.querySelectorAll(`:scope > .sb-tab`)],V=e=>re().filter(t=>{let n=t.getBoundingClientRect();return n.left+n.width/2<e}).length,ie=e=>{let t=re();if(e===null||t.length===0){B.hidden=!0;return}let n=v.getBoundingClientRect(),r=t[Math.min(e,t.length-1)].getBoundingClientRect();B.style.left=`${(e<t.length?r.left-3:r.right+1)-n.left}px`,B.hidden=!1,B.dataset.gap=String(e)},ae=e=>{re().find(t=>t.dataset.pageId===e)?.querySelector(`.sb-tab-title`)?.focus()},H=(e,t)=>{let n=a.get(),r=h(n,e,t);r!==n&&(A.flush(),a.set(r))},oe=(e,n)=>{e.addEventListener(`keydown`,e=>{if(!e.altKey||e.key!==`ArrowLeft`&&e.key!==`ArrowRight`)return;e.preventDefault();let t=a.get().pages.findIndex(e=>e.id===n);H(n,t+(e.key===`ArrowLeft`?-1:1)),ae(n)}),e.addEventListener(`pointerdown`,r=>{if(r.button!==0||r.target.closest(`.sb-tab-delete`))return;let i=r.target.closest(`input`);if(i&&t.activeElement===i)return;let o=r.clientX,s=r.clientY,c=!1,l=t=>{!c&&Math.hypot(t.clientX-o,t.clientY-s)<5||(c||(c=!0,e.dataset.dragging=`true`),t.preventDefault(),ie(V(t.clientX)))},u=r=>{if(t.removeEventListener(`pointermove`,l),t.removeEventListener(`pointerup`,u),t.removeEventListener(`pointercancel`,u),delete e.dataset.dragging,ie(null),!c||r.type===`pointercancel`)return;let i=e=>{e.preventDefault(),e.stopPropagation()};t.addEventListener(`click`,i,{capture:!0,once:!0}),setTimeout(()=>t.removeEventListener(`click`,i,{capture:!0}),0);let o=a.get().pages.findIndex(e=>e.id===n),s=V(r.clientX);H(n,s>o?s-1:s)};t.addEventListener(`pointermove`,l),t.addEventListener(`pointerup`,u),t.addEventListener(`pointercancel`,u)})},U=e=>{S.hidden=!1;let t=v.getBoundingClientRect(),n=e.getBoundingClientRect();S.style.left=`${Math.max(8,n.left-t.left)}px`,D.focus()};D.addEventListener(`click`,()=>{S.hidden=!0}),T.addEventListener(`click`,()=>{S.hidden=!0,A.flush(),a.set(p(a.get(),a.get().active))}),b.addEventListener(`click`,()=>{A.flush(),a.set(f(a.get())),y.querySelector(`input.sb-tab-title`)?.focus()});let W=null,G=(t,n=!1)=>{if(n||t.drawer!==W){if(W=t.drawer,N.replaceChildren(),t.drawer.length===0)N.append(s(`p`,`sb-drawer-empty`,{"data-testid":`storyboard-drawer-empty`},r(`W-SB-drawer-empty`)));else for(let n of t.drawer){let t=s(`div`,`sb-tile`,{tabindex:`0`,"data-kind":n.kind,"data-ref":n.ref,"data-testid":`storyboard-drawer-tile`}),i;try{i=e.renderDrawerItem(n,e.sources,r)}catch(e){i=s(`div`,`sb-card-failed`,{},`${n.kind}: ${e instanceof Error?e.message:String(e)}`)}let o=c(`sb-remove sb-tile-remove`,Ie,r(`W-SB-remove-drawer`),`storyboard-drawer-remove`);o.tabIndex=-1,o.addEventListener(`pointerdown`,e=>e.stopPropagation()),o.addEventListener(`click`,e=>{e.stopPropagation(),a.set(k(a.get(),n))}),t.append(i,o),t.addEventListener(`pointerdown`,e=>{e.target.closest(`button, input, select, textarea, a`)||A.dragFromDrawer(n,e,t)}),t.addEventListener(`keydown`,e=>{e.target===t&&(e.key===`Enter`||e.key===` `?(e.preventDefault(),A.addFromDrawer(n)):(e.key===`Delete`||e.key===`Backspace`)&&(e.preventDefault(),a.set(k(a.get(),n))))}),N.append(t)}}},K=e=>{L(e),G(e),ee.hidden=x(e).blocks.length>0};K(a.get());let se=a.subscribe(K);i(e=>m(a.get(),e));let ce=a.subscribe(()=>o()),q=e.sources.subscribe(()=>G(a.get(),!0)),J=!1,Y=e=>{e!==J&&(J=e,e||(A.flush(),S.hidden=!0,_.contains(t.activeElement)&&u.focus({preventScroll:!0})),l.dataset.open=String(e),u.setAttribute(`aria-expanded`,String(e)),_.inert=!e)};l.dataset.open=`false`,u.addEventListener(`click`,()=>Y(!J)),g.addEventListener(`click`,()=>Y(!1));let le=e=>{J&&e.key===`Escape`&&!e.defaultPrevented&&(S.hidden?Y(!1):S.hidden=!0)};t.addEventListener(`keydown`,le);let X=null,ue=()=>{u.classList.remove(`sb-pulse`),u.offsetWidth,u.classList.add(`sb-pulse`),X&&clearTimeout(X),X=setTimeout(()=>u.classList.remove(`sb-pulse`),1200)},de=e=>{let t=a.get();a.set(w(t,e)),J||ue()},fe=()=>{let e=a.get(),t=x(e);return{open:J,pages:e.pages.length,active:e.active,activeTitle:t.title,blocks:t.blocks.length,drawer:e.drawer.length,tool:A.tool(),drawerCollapsed:P}};return e.debug&&(e.debug.storyboard={open:()=>Y(!0),close:()=>Y(!1),doc:()=>JSON.parse(JSON.stringify(a.get())),set:e=>a.set(e),addToDrawer:de,has:e=>m(a.get(),e),status:fe}),{root:l,store:a,addToDrawer:de,open:()=>Y(!0),close:()=>Y(!1),isOpen:()=>J,status:fe,destroy(){se(),ce(),i(null),q(),A.destroy(),t.removeEventListener(`keydown`,le),l.remove()}}}function Ze(e){if(e.getElementById(`storyboard-style`))return;let t=e.createElement(`style`);t.id=Ke,t.textContent=Qe(r),e.head.append(t)}function Qe(e){return`
@font-face {
  font-family: "Notebook Hand";
  src: url("${e}") format("truetype");
  font-weight: 400;
  font-style: normal;
  font-display: swap;
}
.storyboard {
  --nb-hand: "Notebook Hand", "Patrick Hand", "Comic Sans MS", cursive;
  --sb-ink: #2f2a24;
  --sb-ink-soft: #6f665a;
  --sb-paper: #fdfbf5;
  --sb-grid: rgba(86, 134, 189, 0.13);
  --sb-grid-bold: rgba(86, 134, 189, 0.26);
  --sb-blue: #3f6f9f;
  --sb-chrome: #f1ebde;
  --sb-chrome-edge: #ddd3c0;
  --sb-card-shadow: 0 1px 2px rgba(52, 44, 34, 0.08), 0 6px 16px rgba(52, 44, 34, 0.1);
  --sb-ease: cubic-bezier(0.22, 0.8, 0.26, 1);
  color: var(--sb-ink);
  font: 400 14px/1.35 system-ui, sans-serif;
}
.storyboard [hidden] { display: none !important; }
.storyboard button { font: inherit; color: inherit; }
.sb-toggle {
  position: fixed;
  top: 10px;
  right: 14px;
  z-index: 2147483000;
  width: 44px;
  height: 44px;
  display: grid;
  place-items: center;
  border: 1px solid var(--sb-chrome-edge);
  border-radius: 12px;
  background: var(--sb-paper);
  color: var(--sb-ink);
  box-shadow: 0 1px 2px rgba(52, 44, 34, 0.08), 0 4px 12px rgba(52, 44, 34, 0.12);
  cursor: pointer;
  transition: transform 160ms var(--sb-ease), box-shadow 160ms var(--sb-ease), background 160ms;
}
.sb-toggle:hover { transform: translateY(-1px); box-shadow: 0 2px 4px rgba(52, 44, 34, 0.1), 0 8px 18px rgba(52, 44, 34, 0.16); }
.sb-toggle:focus-visible { outline: 3px solid rgba(63, 111, 159, 0.55); outline-offset: 2px; }
.storyboard[data-open="true"] .sb-toggle { background: #fff3a6; border-color: #e3cf6a; }
.sb-toggle.sb-pulse { animation: sb-pulse 1.1s var(--sb-ease); }
/* SB-E: hidden while a page modal (the opening, the context deck, a replay) is up. */
body:has(dialog:modal) .sb-toggle { visibility: hidden; }
/* SB-W: on a page with no central-question band (wildfire), the resources tray sits at the top right, under the
   toggle; it moves down below the toggle. With the band (flood) the tray is already below it. */
.surface:not(:has(.cq-band)) > .surface-tray { margin-top: 46px; }
/* Plan 029, unit NB3 (the owner's bug report, 2026-12-11; docs/completion/029-NB3.md): on the same pages the WIDE
   notebook's top row starts at the top, and the toggle sat exactly over its contract control (measured: at 1440x900
   the control at x 1384..1414, y 22..48, the toggle at 1382..1426, 10..54), so the notebook could not be contracted.
   The control moves left, clear of the toggle (its right edge 12px left of the toggle's left edge); both stay usable.
   Narrow, or with the band (flood: the notebook starts below it), nothing changes. The band (features/question.ts) is
   a child of <body>, not of .surface (measured on flood a2p1), so the test is on body. */
body:not(:has(.cq-band)) .surface-left[data-notebook="wide"] .notebook-expand { margin-right: 44px; }
@keyframes sb-pulse {
  0% { box-shadow: 0 0 0 0 rgba(63, 111, 159, 0.55); transform: scale(1); }
  30% { transform: scale(1.12); }
  100% { box-shadow: 0 0 0 16px rgba(63, 111, 159, 0); transform: scale(1); }
}
.sb-scrim {
  position: fixed;
  inset: 0;
  z-index: 2147482990;
  background: rgba(40, 34, 26, 0.32);
  opacity: 0;
  pointer-events: none;
  transition: opacity 280ms var(--sb-ease);
}
.storyboard[data-open="true"] .sb-scrim { opacity: 1; pointer-events: auto; }
.sb-panel {
  position: fixed;
  top: 0;
  right: 0;
  bottom: 0;
  z-index: 2147482995;
  width: 94vw;
  display: flex;
  flex-direction: column;
  background: var(--sb-chrome);
  border-left: 1px solid var(--sb-chrome-edge);
  box-shadow: -14px 0 40px rgba(40, 34, 26, 0.22);
  transform: translateX(calc(100% + 48px));
  visibility: hidden;
  transition: transform 340ms var(--sb-ease), visibility 0s linear 340ms;
}
.storyboard[data-open="true"] .sb-panel {
  transform: none;
  visibility: visible;
  transition: transform 340ms var(--sb-ease), visibility 0s;
}
@media (prefers-reduced-motion: reduce) {
  .sb-panel, .storyboard[data-open="true"] .sb-panel, .sb-scrim, .sb-toggle { transition: none; }
  .sb-toggle.sb-pulse { animation: none; outline: 3px solid rgba(63, 111, 159, 0.6); }
}

/* ---- Tabs ---- */
.sb-head {
  position: relative;
  display: flex;
  align-items: flex-end;
  gap: 6px;
  padding: 14px 76px 0 28px;
  min-height: 58px;
  box-sizing: border-box;
}
.sb-tabs { display: flex; align-items: flex-end; gap: 4px; min-width: 0; overflow-x: auto; scrollbar-width: thin; }
.sb-tab {
  position: relative;
  display: flex;
  align-items: center;
  gap: 2px;
  flex: 0 0 auto;
  height: 40px;
  padding: 0 6px 0 4px;
  border: 1px solid var(--sb-chrome-edge);
  border-bottom: none;
  border-radius: 10px 10px 0 0;
  background: #e8e0cf;
  color: var(--sb-ink-soft);
}
.sb-tab[data-dragging="true"] { opacity: 0.55; cursor: grabbing; }
.sb-tab-marker {
  position: absolute;
  bottom: 4px;
  width: 3px;
  height: 36px;
  border-radius: 2px;
  background: var(--sb-blue);
  pointer-events: none;
  z-index: 3;
}
.sb-tab-marker[hidden] { display: none; }
.sb-tab[data-active="true"] {
  height: 44px;
  background: var(--sb-paper);
  color: var(--sb-ink);
  box-shadow: 0 -2px 6px rgba(52, 44, 34, 0.06);
  z-index: 1;
  margin-bottom: -1px;
  padding-bottom: 1px;
}
.storyboard .sb-tab-title {
  font: 400 21px/1 var(--nb-hand);
  color: inherit;
  background: none;
  border: none;
  padding: 6px 10px;
  border-radius: 6px;
  cursor: pointer;
  white-space: nowrap;
}
button.sb-tab-title:hover { color: var(--sb-ink); }
input.sb-tab-title { cursor: text; min-width: 6ch; field-sizing: content; }
input.sb-tab-title:focus { outline: none; background: rgba(86, 134, 189, 0.1); }
input.sb-tab-title::placeholder, .sb-tab-title[data-untitled="true"] { color: #a39a8b; font-style: normal; }
.sb-tab-delete, .sb-add-page, .sb-remove, .sb-drawer-handle {
  display: grid;
  place-items: center;
  border: none;
  background: none;
  cursor: pointer;
  border-radius: 999px;
}
.sb-tab-delete { width: 24px; height: 24px; color: #a39a8b; }
.sb-tab-delete:hover, .sb-tab-delete:focus-visible { color: #b4483f; background: rgba(180, 72, 63, 0.1); }
.sb-add-page {
  width: 34px;
  height: 34px;
  margin: 0 0 5px 4px;
  color: var(--sb-blue);
  border: 1.5px dashed rgba(63, 111, 159, 0.45);
}
.sb-add-page:hover, .sb-add-page:focus-visible { background: rgba(63, 111, 159, 0.1); border-style: solid; }
.sb-confirm {
  position: absolute;
  top: 56px;
  z-index: 5;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px 10px 16px;
  border-radius: 10px;
  background: #fff;
  border: 1px solid var(--sb-chrome-edge);
  box-shadow: 0 8px 24px rgba(40, 34, 26, 0.18);
}
.sb-confirm-text { font: 400 20px/1.1 var(--nb-hand); }
.sb-confirm button { padding: 6px 14px; border-radius: 8px; cursor: pointer; border: 1px solid var(--sb-chrome-edge); background: #fff; }
.sb-confirm .sb-confirm-yes { background: #b4483f; border-color: #b4483f; color: #fff; }

/* ---- The paper ---- */
.sb-sheet {
  position: relative;
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  margin: 0 14px;
}
.sb-paper {
  position: relative;
  flex: 1 1 auto;
  min-width: 0;
  overflow: auto;
  border: 1px solid var(--sb-chrome-edge);
  border-radius: 0 6px 6px 6px;
  background-color: var(--sb-paper);
  background-image:
    linear-gradient(to right, var(--sb-grid-bold) 1px, transparent 1px),
    linear-gradient(to bottom, var(--sb-grid-bold) 1px, transparent 1px),
    linear-gradient(to right, var(--sb-grid) 1px, transparent 1px),
    linear-gradient(to bottom, var(--sb-grid) 1px, transparent 1px);
  background-size: 60px 60px, 60px 60px, 12px 12px, 12px 12px;
  background-position: -1px -1px;
  background-attachment: local;
  box-shadow: inset 0 1px 3px rgba(52, 44, 34, 0.05);
}
.sb-paper[data-tool="type"] { cursor: text; }
.sb-tools {
  position: absolute;
  top: 14px;
  left: 14px;
  z-index: 3;
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 4px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.94);
  border: 1px solid var(--sb-chrome-edge);
  box-shadow: var(--sb-card-shadow);
  cursor: default;
}
.sb-tool {
  width: 38px;
  height: 38px;
  display: grid;
  place-items: center;
  border: none;
  border-radius: 9px;
  background: none;
  color: var(--sb-ink-soft);
  cursor: pointer;
}
.sb-tool:hover { background: rgba(63, 111, 159, 0.08); color: var(--sb-ink); }
.sb-tool[aria-pressed="true"] { background: var(--sb-blue); color: #fff; }
.sb-tool:focus-visible { outline: 2px solid var(--sb-blue); outline-offset: 2px; }
.sb-flow {
  position: relative;
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  align-content: flex-start;
  gap: 24px 24px;
  min-height: calc(100% - 24px);
  box-sizing: border-box;
  padding: 36px 48px 120px 84px;
}
.sb-empty-hint {
  position: absolute;
  top: 40px;
  left: 96px;
  margin: 0;
  font: 400 24px/36px var(--nb-hand);
  color: #a39a8b;
  pointer-events: none;
}
.sb-block { position: relative; box-sizing: border-box; }
/* SB-E: a card with its drawing tools open sits above its neighbours (the strip reaches past the card's edge). */
.sb-card:has([data-annotating="true"]) { z-index: 30; }
.sb-card {
  flex: 0 0 auto;
  max-width: 100%;
  border-radius: 10px;
  outline: none;
  transition: box-shadow 160ms;
}
.sb-card:focus-visible { box-shadow: 0 0 0 3px rgba(63, 111, 159, 0.5); }
.sb-grip {
  position: absolute;
  top: -10px;
  left: -10px;
  z-index: 2;
  width: 24px;
  height: 28px;
  display: grid;
  place-items: center;
  border: 1px solid var(--sb-chrome-edge);
  border-radius: 7px;
  background: #fff;
  color: var(--sb-ink-soft);
  box-shadow: 0 1px 3px rgba(52, 44, 34, 0.14);
  cursor: grab;
  touch-action: none;
  opacity: 0;
  transition: opacity 120ms;
}
.sb-remove {
  position: absolute;
  top: -10px;
  right: -10px;
  z-index: 2;
  width: 24px;
  height: 24px;
  color: var(--sb-ink-soft);
  background: #fff;
  border: 1px solid var(--sb-chrome-edge);
  box-shadow: 0 1px 3px rgba(52, 44, 34, 0.14);
  opacity: 0;
  transition: opacity 120ms;
}
.sb-remove:hover { color: #b4483f; }
.sb-block:hover > .sb-grip, .sb-block:focus-within > .sb-grip, .sb-card:hover > .sb-remove, .sb-card:focus-within > .sb-remove,
.sb-tile:hover > .sb-remove, .sb-tile:focus-within > .sb-remove { opacity: 1; }
.sb-grip:active { cursor: grabbing; }
.sb-text {
  flex: 1 1 320px;
  min-width: 320px;
  padding-left: 6px;
}
.sb-text-grip { top: 4px; left: -26px; }
.sb-text-edit {
  min-height: 36px;
  padding: 0 10px;
  font: 400 26px/36px var(--nb-hand);
  color: #26323f;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  border-radius: 6px;
  outline: 1.5px solid transparent;
  outline-offset: 2px;
  transition: outline-color 140ms, background 140ms;
  cursor: text;
}
.sb-text-edit:focus { outline-color: rgba(63, 111, 159, 0.35); background: rgba(255, 255, 255, 0.45); }
.sb-lifted { z-index: 10; opacity: 0.92; pointer-events: none; filter: drop-shadow(0 14px 22px rgba(40, 34, 26, 0.25)); }
.sb-dragging, .sb-dragging * { cursor: grabbing !important; user-select: none; }
.sb-marker {
  position: absolute;
  width: 4px;
  border-radius: 2px;
  background: var(--sb-blue);
  box-shadow: 0 0 0 3px rgba(63, 111, 159, 0.18);
  pointer-events: none;
}
.sb-marker::before, .sb-marker::after {
  content: "";
  position: absolute;
  left: -4px;
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: var(--sb-blue);
}
.sb-marker::before { top: -6px; }
.sb-marker::after { bottom: -6px; }
.sb-card-failed { padding: 14px; border: 1px dashed #b4483f; border-radius: 10px; color: #b4483f; background: #fff; }

/* ---- The drawer ---- */
.sb-drawer {
  flex: 0 0 auto;
  margin: 10px 14px 0;
  border: 1px solid var(--sb-chrome-edge);
  border-bottom: none;
  border-radius: 12px 12px 0 0;
  background: #f8f3e8;
  box-shadow: 0 -4px 14px rgba(52, 44, 34, 0.07);
}
.sb-drawer-bar { display: flex; align-items: center; gap: 8px; height: 34px; padding: 0 14px; }
.sb-drawer[data-collapsed="true"] .sb-drawer-bar { height: 22px; }
.sb-drawer-handle { width: 40px; height: 20px; color: var(--sb-ink-soft); background: #e8e0cf; transition: transform 200ms var(--sb-ease); }
.sb-drawer[data-collapsed="false"] .sb-drawer-handle { transform: rotate(180deg); }
.sb-drawer-handle:hover, .sb-drawer-handle:focus-visible { background: #ddd3c0; color: var(--sb-ink); }
.sb-drawer-label { font: 400 19px/1 var(--nb-hand); color: var(--sb-ink-soft); cursor: pointer; user-select: none; }
.sb-drawer[data-collapsed="true"] .sb-drawer-label { font-size: 15px; }
.sb-drawer-tiles {
  display: flex;
  align-items: flex-start;
  gap: 16px;
  min-height: 76px;
  max-height: 168px;
  padding: 4px 18px 14px;
  overflow-x: auto;
  overflow-y: hidden;
}
.sb-drawer-empty { margin: auto 0; font: 400 20px/1.3 var(--nb-hand); color: #8f8678; }
.sb-tile {
  position: relative;
  flex: 0 0 auto;
  border-radius: 9px;
  cursor: grab;
  touch-action: none;
  user-select: none;
  outline: none;
  transition: transform 140ms var(--sb-ease);
}
.sb-tile:hover { transform: translateY(-2px); }
.sb-tile:focus-visible { box-shadow: 0 0 0 3px rgba(63, 111, 159, 0.5); }
.sb-tile-remove { top: -8px; right: -8px; width: 22px; height: 22px; }
.sb-tile-source { opacity: 0.5; }
.sb-ghost {
  position: fixed;
  top: 0;
  left: 0;
  z-index: 2147483100;
  pointer-events: none;
  opacity: 0.94;
  filter: drop-shadow(0 14px 22px rgba(40, 34, 26, 0.28));
}
.sb-ghost .sb-remove { display: none; }

/* ---- Placeholders until SB-B's cards merge (storyboard/placeholders.ts) ---- */
.sb-placeholder-card, .sb-placeholder-tile {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 6px;
  padding: 16px 18px;
  border-radius: 10px;
  background: #fff;
  border: 1px solid #e6dfd0;
  box-shadow: var(--sb-card-shadow);
}
.sb-placeholder-card { width: 260px; height: 180px; }
.sb-placeholder-card[data-kind="claim"] { width: 340px; background: #fff9d9; }
.sb-placeholder-tile { width: 150px; height: 72px; padding: 10px 12px; }
.sb-placeholder-tile[data-kind="claim"] { background: #fff9d9; }
.sb-placeholder-kind { font: 600 11px/1 system-ui, sans-serif; letter-spacing: 0.08em; text-transform: uppercase; color: var(--sb-blue); }
.sb-placeholder-ref { font: 400 20px/1.15 var(--nb-hand); overflow-wrap: anywhere; }
`}function $e(e,t,n,r){return r?{id:l(`art`),kind:`artifact`,item:e,views:[n,r],flipped:!1,annotations:[[],[]],drawings:{},moment:t}:{id:l(`art`),kind:`artifact`,item:e,views:[n],flipped:!1,annotations:[[]],drawings:{},moment:t}}function et(t){let r=a(t.search),i=null,o=e({record:t.record,sim:t.sim,page:t.page,search:t.search,shelf:t.shelf,word:r,...t.views?{views:t.views}:{},frameViews:t.frameViews??{lab:n},...t.goToPage?{goToPage:t.goToPage}:{},...t.pageNav?{pageNav:t.pageNav}:{},onBeforeReplay:()=>i?.close(),onCreateFromMoment:({item:e,moment:t,view:n})=>{if(!i)return;let r=$e(e,t,n,o.run(e)?.views.find(e=>e.id.startsWith(`graph:`))?.id??null),a=i.store.get(),s=x(a),c=[...s.blocks].reverse().find(t=>t.kind===`run`&&t.item===e);i.store.set(c?S(a,c.id,[r]):y(a,s.id,s.blocks.length,r)),i.open()}}),s=(e,t,n)=>ue(e,t,n,r),c=null,l=null,d=b({curriculum:t.curriculum,record:t.record,onRefused:()=>{if(!i)return;let e=i.root.ownerDocument;c||(c=e.createElement(`div`),c.className=`sb-notice`,c.setAttribute(`role`,`status`),c.dataset.testid=`storyboard-notice`,c.style.cssText=`position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:2147483001;max-width:min(560px,80vw);padding:10px 16px;border-radius:10px;background:#fff5e6;border:1px solid #e0b872;color:#4a3410;font:400 15px/1.35 system-ui,sans-serif;box-shadow:0 4px 14px rgba(52,44,34,.18);`,i.root.append(c)),c.textContent=r(`W-SB-too-large`)||T[`W-SB-too-large`],c.hidden=!1,l&&clearTimeout(l),l=setTimeout(()=>{c&&(c.hidden=!0)},6e3)}});i=Xe({search:t.search,curriculum:t.curriculum,sources:o,renderCard:Me,renderDrawerItem:Ne,annotate:s,drawShapes:J,word:r,store:d,...t.debug?{debug:t.debug}:{}});let f=()=>d.flush(),p=()=>{document.visibilityState===`hidden`&&f()};i.root.addEventListener(`focusout`,f),document.addEventListener(`visibilitychange`,p),window.addEventListener(`pagehide`,f),t.debug&&(t.debug.storyboardRecord={status:()=>d.status(),entries:()=>u(t.record.entries(),t.curriculum),fold:()=>_(t.record.entries(),t.curriculum),flush:f});let m=i;return{...m,destroy(){f(),document.removeEventListener(`visibilitychange`,p),window.removeEventListener(`pagehide`,f),l&&clearTimeout(l),m.destroy()}}}export{$e as momentCard,et as mountLiveStoryboard};