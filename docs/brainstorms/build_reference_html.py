#!/usr/bin/env python3
"""Build docs/brainstorms/2026-11-20-pedagogical-engine-requirements.html.

One self-contained page: the engine requirements document plus tabbed HTML
versions of the documents its "Read first" section names, and the rest of the
source catalog. Generated; edit the Markdown sources, then run from the repo
root:  python3 -I docs/brainstorms/build_reference_html.py
Needs pandoc on PATH.
"""
import html, pathlib, re, subprocess, sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / "docs/brainstorms/2026-11-20-pedagogical-engine-requirements.html"
P = "docs/research/pedagogy/"
# (tab id, label, path, group)
DOCS = [
    ("req", "Engine requirements", "docs/brainstorms/2026-11-20-pedagogical-engine-requirements.md", "This document"),
    ("index", "Catalog index", P + "README.md", "Read first"),
    ("frame", "8 · Geoscience frame", P + "8-geoscience-reasoning-frame.md", "Read first"),
    ("island", "2 · ISLAND derivations", P + "2-island-derivations.md", "Read first"),
    ("island2", "2b · Drive additions", P + "2b-island-drive-additions.md", "Read first"),
    ("skills", "6 · Durable skills", P + "6-durable-skills.md", "Read first"),
    ("plan", "Avatar plan", "docs/plans/2026-11-19-001-feat-hazbot-roaming-avatar-plan.md", "Read first"),
    ("actions", "actions.ts", "packages/contracts/src/actions.ts", "Read first"),
    ("evidence", "evidence.ts", "packages/contracts/src/evidence.ts", "Read first"),
    ("code", "1 · Upstream Hazbot code", P + "1-upstream-hazbot-code.md", "More of the catalog"),
    ("pubs", "3 · Publications", P + "3-publications.md", "More of the catalog"),
    ("seq", "4 · Activity sequence", P + "4-activity-sequence.md", "More of the catalog"),
    ("orig", "5 · Original module", P + "5-original-module-background.md", "More of the catalog"),
    ("prog", "7 · Simulation progression", P + "7-simulation-progression.md", "More of the catalog"),
    ("papers", "9 · Pyle, Lacchia", P + "9-geoscience-reasoning-papers.md", "More of the catalog"),
    ("ault", "10 · Ault, Frodeman", P + "10-ault-frodeman.md", "More of the catalog"),
    ("sep", "11 · Science practices", P + "11-science-practices.md", "More of the catalog"),
    ("presets", "12 · Presets", P + "12-presets.md", "More of the catalog"),
    ("probe", "Graph probe", "docs/completion/graph-probe.md", "More of the catalog"),
]
BY_PATH = {path: tid for tid, _, path, _ in DOCS}
BY_NAME = {pathlib.PurePosixPath(path).name: tid for tid, _, path, _ in DOCS}

CSS = """
:root{--ink:#1f2328;--muted:#5b6470;--line:#d8dde3;--bg:#fbfaf7;--card:#fff;--accent:#b4451f;--soft:#f3efe8}
@media (prefers-color-scheme:dark){:root{--ink:#e6e3dc;--muted:#a3a8b0;--line:#3a3f46;--bg:#17191c;--card:#1e2125;--accent:#f08a5d;--soft:#24282d}}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--ink);font:17px/1.6 -apple-system,BlinkMacSystemFont,"Segoe UI",Helvetica,Arial,sans-serif}
.tabs{position:sticky;top:0;z-index:5;background:var(--bg);border-bottom:1px solid var(--line);padding:10px 24px 8px;display:flex;flex-wrap:wrap;gap:6px 6px;align-items:center}
.tabs .grp{font-size:11px;letter-spacing:.06em;text-transform:uppercase;color:var(--muted);margin:0 4px 0 14px}
.tabs .grp:first-child{margin-left:0}
.tabs button{font:inherit;font-size:13.5px;color:var(--ink);background:var(--card);border:1px solid var(--line);border-radius:999px;padding:4px 12px;cursor:pointer}
.tabs button:hover{border-color:var(--accent)}
.tabs button[aria-selected=true]{background:var(--accent);border-color:var(--accent);color:#fff}
.panel{display:none}
.panel.on{display:block}
.wrap{display:grid;grid-template-columns:280px minmax(0,1fr);gap:48px;max-width:1320px;margin:0 auto;padding:28px 32px 120px}
nav.toc{position:sticky;top:var(--tabs-h,110px);align-self:start;max-height:calc(100vh - var(--tabs-h,110px) - 16px);overflow:auto;font-size:14px;line-height:1.4;border-right:1px solid var(--line);padding-right:20px}
nav.toc ul{list-style:none;margin:0;padding-left:0}
nav.toc ul ul{padding-left:14px;margin:4px 0 8px}
nav.toc li{margin:6px 0}
nav.toc a{color:var(--muted);text-decoration:none}
nav.toc a:hover{color:var(--accent)}
main{min-width:0;max-width:900px}
.meta{color:var(--muted);font-size:14px;margin-bottom:24px;border-bottom:1px solid var(--line);padding-bottom:12px}
h1{font-size:30px;line-height:1.25;margin:0 0 20px}
h2{font-size:23px;margin:52px 0 14px;padding-top:18px;border-top:2px solid var(--line)}
h3{font-size:18px;margin:30px 0 10px;color:var(--accent)}
h4{font-size:16px;margin:24px 0 8px}
h1,h2,h3,h4{scroll-margin-top:calc(var(--tabs-h,110px) + 12px)}
p,li{max-width:76ch}
a{color:var(--accent)}
a.tablink{border-bottom:1px dashed var(--accent);text-decoration:none}
code{font:13.5px/1.4 ui-monospace,SFMono-Regular,Menlo,monospace;background:var(--soft);padding:1px 5px;border-radius:4px;word-break:break-word}
pre{background:var(--soft);border:1px solid var(--line);border-radius:8px;padding:16px;overflow:auto;line-height:1.45}
pre code{background:none;padding:0;font-size:13px;line-height:inherit;word-break:normal;display:block}
blockquote{margin:14px 0;padding:2px 16px;border-left:3px solid var(--line);color:var(--muted)}
.tablewrap{overflow-x:auto;margin:18px 0}
table{border-collapse:collapse;width:100%;font-size:14.5px;background:var(--card)}
th,td{border:1px solid var(--line);padding:7px 10px;text-align:left;vertical-align:top}
th{background:var(--soft);font-weight:600}
li{margin:5px 0}
@media (max-width:900px){.wrap{grid-template-columns:1fr;gap:16px;padding:20px 16px 80px}nav.toc{position:static;max-height:240px;border-right:0;border-bottom:1px solid var(--line);padding:0 0 12px}}
@media print{.tabs,nav.toc{display:none}.wrap{display:block}.panel{display:block}body{background:#fff}}
"""

JS = """
const tabs=[...document.querySelectorAll('.tabs button')];
function show(id,anchor){
  if(!document.getElementById('panel-'+id)) id='req';
  tabs.forEach(b=>b.setAttribute('aria-selected',b.dataset.tab===id));
  document.querySelectorAll('.panel').forEach(p=>p.classList.toggle('on',p.id==='panel-'+id));
  const t=anchor&&document.getElementById(anchor);
  if(t) t.scrollIntoView(); else window.scrollTo(0,0);
}
function route(){
  const h=decodeURIComponent(location.hash.slice(1));
  if(!h) return show('req');
  if(document.getElementById('panel-'+h)) return show(h);
  const el=document.getElementById(h);
  if(el){const p=el.closest('.panel'); if(p) return show(p.id.slice(6),h);}
  show('req');
}
tabs.forEach(b=>b.addEventListener('click',()=>{history.pushState(null,'','#'+b.dataset.tab);show(b.dataset.tab)}));
window.addEventListener('hashchange',route);
function sizeTabs(){document.documentElement.style.setProperty('--tabs-h',document.querySelector('.tabs').offsetHeight+'px')}
window.addEventListener('resize',sizeTabs); sizeTabs();
document.querySelectorAll('main table').forEach(t=>{const w=document.createElement('div');w.className='tablewrap';t.parentNode.insertBefore(w,t);w.appendChild(t)});
route();
"""

def pandoc(md_text, prefix):
    tpl = "$toc$\n<!--SPLIT-->\n$body$"
    tfile = OUT.parent / ".tpl.tmp"
    tfile.write_text(tpl)
    try:
        r = subprocess.run(
            ["pandoc", "-f", "gfm", "-t", "html5", "--toc", "--toc-depth=3",
             "--id-prefix=" + prefix + "-", "--template", str(tfile), "--wrap=none"],
            input=md_text, capture_output=True, text=True, check=True)
    finally:
        tfile.unlink()
    toc, body = r.stdout.split("<!--SPLIT-->", 1)
    return toc, body

def link_paths(body):
    """Turn <code>path</code> naming a document that has a tab into a link to it."""
    def sub(m):
        text = m.group(1)
        tid = BY_PATH.get(text) or BY_NAME.get(pathlib.PurePosixPath(text).name)
        if not tid or "…" in text:
            return m.group(0)
        return f'<a class="tablink" href="#{tid}"><code>{text}</code></a>'
    return re.sub(r"<code>([^<>]+?)</code>", sub, body)

def strip_front_matter(text):
    if text.startswith("---\n"):
        end = text.find("\n---\n", 4)
        if end != -1:
            return text[end + 5:]
    return text

panels, buttons, last_group = [], [], None
for tid, label, path, group in DOCS:
    src = ROOT / path
    text = src.read_text()
    if path.endswith(".md"):
        toc, body = pandoc(strip_front_matter(text), tid)
        body = link_paths(body)
    else:
        toc = ""
        body = f"<h1>{html.escape(path)}</h1><pre><code>{html.escape(text)}</code></pre>"
    if group != last_group:
        buttons.append(f'<span class="grp">{html.escape(group)}</span>')
        last_group = group
    buttons.append(f'<button data-tab="{tid}" aria-selected="false">{html.escape(label)}</button>')
    lines = text.count("\n") + 1
    panels.append(
        f'<section class="panel" id="panel-{tid}"><div class="wrap">'
        f'<nav class="toc">{toc}</nav><main>'
        f'<div class="meta">Generated from <code>{html.escape(path)}</code> ({lines:,} lines). '
        f'Edit the source, not this page.</div>{body}</main></div></section>')

page = ("<!doctype html><html lang=\"en\"><head><meta charset=\"utf-8\">"
        "<meta name=\"viewport\" content=\"width=device-width,initial-scale=1\">"
        "<title>Pedagogical engine for Hazbot — requirements and reference</title>"
        f"<style>{CSS}</style></head><body>"
        f"<div class=\"tabs\" role=\"tablist\">{''.join(buttons)}</div>"
        f"{''.join(panels)}<script>{JS}</script></body></html>")
OUT.write_text(page)
print(f"wrote {OUT.relative_to(ROOT)}: {len(page):,} bytes, {len(DOCS)} tabs")
