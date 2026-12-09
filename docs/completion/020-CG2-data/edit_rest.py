import json, sys, re
ROOT='/Users/chaddorsey/.hazbot-worktrees/cg2/docs/pedagogy/store/authored/'
ONLY=set(sys.argv[1:]) or None
ALL=['ST-F-012','ST-F-013','ST-F-016','ST-F-017','ST-F-033']
ids=[i for i in ALL if ONLY is None or i in ONLY]
CG={'ST-F-033':'CG-01','ST-F-017':'CG-02','ST-F-016':'CG-04','ST-F-013':'CG-11','ST-F-012':'CG-12'}
SHEET="docs/pedagogy/review/flood-claim-gaps-2026-12-09.md"
WHO=lambda i: f"Moved from unclassified (risk-and-consequence) by plan 020 unit CG2, 2026-12-09, on CG1's best guess {CG[i]} ({SHEET}; the owner has not answered; docs/completion/020-CG2.md). (kind not reviewed)"
# ---- claim-kinds.json (text edits: the file's one-line-per-entry layout)
KIND={
 'ST-F-012':('interaction',"Equates the place that floods most with the place at most risk; it denies ST-F-013 (risk is likelihood and what there is to lose, together), so it takes ST-F-013's kind (convention 2)."),
 'ST-F-013':('interaction',"Risk as how likely a place is to flood and what there is to lose there, together (unclassified_about.risk-and-consequence: \\\"Could be read as interaction claims\\\"); read at the three gauge sites in one run."),
 'ST-F-016':('effect',"Gives a place's risk to its population alone; it denies that the map changes the flood (ST-F-014, an effect), so it takes ST-F-014's kind (convention 2)."),
 'ST-F-017':('mechanism',"Who a flood affects beyond the flooded buildings; it denies ST-F-033 (a mechanism), so it takes ST-F-033's kind (convention 2)."),
 'ST-F-033':('mechanism',"A because claim: a flood affects people whose buildings stay dry by covering the roads they need; a run read at a road and at the dry places it links bears on it."),
}
p=ROOT+'claim-kinds.json'; s=open(p).read()
for i in ids:
    s,n=re.subn(r'\n    "'+i+r'": \{ "about": [^\n]*', '', s); assert n==1,i
    k,r=KIND[i]
    line=f'    "{i}": {{ "kind": "{k}", "reason": "{r} {WHO(i)}" }},'
    # insert in id order inside classified
    cls_start=s.index('  "classified": {'); cls_end=s.index('\n  },', cls_start)
    block=s[cls_start:cls_end]
    lines=block.split('\n')
    pos=None
    for j,l in enumerate(lines):
        m=re.match(r'    "(ST-F-\d+)":',l)
        if m and m.group(1)>i: pos=j; break
    assert pos is not None
    lines.insert(pos,line)
    s=s[:cls_start]+'\n'.join(lines)+s[cls_end:]
json.loads(s)
open(p,'w').write(s)
# ---- reveal-flood.json (indent 1, raw utf-8)
p=ROOT+'reveal-flood.json'; d=json.load(open(p))
DERIVED={"kind":"derived","from":"apps/activity/src/sims/flooding-model/pages.json and the defaults in docs/sims/flooding-model/INVENTORY.md (FLOOD_SOURCES) by floodPagesFromPagesJson and deriveAvailability in scripts/pedagogy-reveal.mjs, until FLOOD_PAGE_TABLE (branch flood-facts) is on this branch"}
NOTE=lambda i: f"Plan 020 unit CG2, 2026-12-09: entered as CG1 drafted it ({CG[i]}, {SHEET}) on CG1's best guess; the owner has not answered, and a later answer wins (docs/completion/020-CG2.md)."
E={}
E['ST-F-033']={"id":"ST-F-033","seenEnough":"B","comparison":"within-run","vary":[],
 "hold":[{"setting":"rain-amount","values":["heavy"]},{"setting":"storm-length","values":["long"]},{"setting":"starting-water-level","values":["high"]},{"setting":"time-period","values":["present"]},{"setting":"levees","values":["none"]}],
 "read":[{"display":"map","at":["route-8","higher-ground"],"when":"peak","what":"whether water covers Route 8 while places beside it stay dry"},
         {"display":"maps","what":"the Places layer, which names the places the road links"}],
 "minimumRuns":1,"minimumRunsReason":"One run that floods, read at a road and at the dry places it links.",
 "availableOn":[],
 "partCannotShow":{"what":"who is affected and how","reason":"the simulation computes water, not damage or who is cut off",
   "basis":[{"kind":"data","file":"docs/sims/flooding-model/INVENTORY.md","key":"line 195","quote":"`SimulationStopped.data` = `{ outcome }`"},
            {"kind":"reading","reason":"The run's outcome (INVENTORY.md lines 196-204) records flood acres, gauge readings, cross-sections and levee water levels; nothing in it is damage or a person."}]},
 "basis":{
  "hold":[{"kind":"data","file":"docs/pedagogy/flooding-model/PAGES.md","key":"line 1217","quote":"Set the Amount of Rain to heavy, the Storm Duration to long, and the Starting Water Level to high."},
          {"kind":"data","file":"docs/pedagogy/flooding-model/PAGES.md","key":"line 1911","quote":"1. Set the Amount of Rain to heavy, the Storm Duration to long, and the Starting Water Level to high."},
          {"kind":"reading","reason":"Held on present: Route 8 is named on the Silver City map (PAGES.md line 1281), and the past map is not known to have it. Held on no levees: a levee could keep the road dry."}],
  "read":[{"kind":"data","file":"docs/pedagogy/flooding-model/PAGES.md","key":"line 1281","quote":"what happens along Route 8 shown in the bottom right corner of the map"},
          {"kind":"data","file":"docs/pedagogy/store/misconceptions.json","key":"nodes[MC-F-only-flooded-places-affected].tested_by[flooding-model]","quote":"watch Route 8 and the other roads go under water"}],
  "minimumRuns":[{"kind":"reading","reason":"A comparison between places in one run."}],
  "availableOn":[DERIVED]},
 "notes":["The storm is held by value: whether Route 8 goes under water in smaller storms is not measured.",
  "Not measured (CG1's 'Settles' for whoever enters it; still open): which map layer labels Route 8 (a3p4 opens on mapType=permeability, PAGES.md 1293; a5p2 on street), and whether Route 8 goes under water on the future map too.",
  NOTE('ST-F-033')]}
E['ST-F-017']={"id":"ST-F-017","seenEnough":"B","seeCounterpart":"ST-F-033",
 "why":"Its tested_by (MC-F-only-flooded-places-affected: \"watch Route 8 and the other roads go under water; note the places that stay dry but are cut off\") is ST-F-033's reading."}
E['ST-F-016']={"id":"ST-F-016","seenEnough":"A","seeCounterpart":"ST-F-014",
 "why":"Its tested_by (MC-R-risk-is-people-only: \"Run the same storm on Silverton and Silver City and read the acres and days flooded for each\") is ST-F-014's reading."}
E['ST-F-013']={"id":"ST-F-013","seenEnough":"E","comparison":"within-run","vary":[],
 "hold":[{"setting":"rain-amount","values":["heavy"]},{"setting":"storm-length","values":["medium"]},{"setting":"starting-water-level","values":["medium"]},{"setting":"time-period","values":["past"]}],
 "read":[{"display":"gauge1","at":["gauge-1"],"what":"whether the river stage passes the flood-stage line beside undeveloped land"},
         {"display":"gauge2","at":["gauge-2"],"what":"the same beside Hidden Valley Farm"},
         {"display":"gauge3","at":["gauge-3"],"what":"the same near the edge of Silverton"}],
 "minimumRuns":1,"minimumRunsReason":"One run, read at the three gauge sites.",
 "availableOn":[],
 "partCannotShow":{"what":"what there is to lose at each site","reason":"the simulation computes water, not damage",
   "basis":[{"kind":"data","file":"docs/pedagogy/flooding-model/PAGES.md","key":"line 965","quote":"Consider both the likelihood of flooding and the damage flooding can cause in the area."},
            {"kind":"reading","reason":"What each site has to lose is in the page's text (PAGES.md lines 895-899), not in the run's outcome (INVENTORY.md lines 196-204)."}]},
 "basis":{
  "hold":[{"kind":"data","file":"docs/pedagogy/flooding-model/PAGES.md","key":"line 921","quote":"set the Amount of Rain to heavy and the Storm Duration to medium"},
          {"kind":"data","file":"docs/pedagogy/flooding-model/PAGES.md","key":"line 963","quote":"when the water level is medium"},
          {"kind":"reading","reason":"Held on past: the gauge sites are described for Silverton (PAGES.md lines 895-899)."}],
  "read":[{"kind":"data","file":"docs/pedagogy/flooding-model/PAGES.md","key":"line 963","quote":"Remember to check the water level at all three gauges!"},
          {"kind":"data","file":"docs/pedagogy/flooding-model/PAGES.md","key":"line 895","quote":"Gauge 1 is located on undeveloped land"},
          {"kind":"data","file":"docs/pedagogy/flooding-model/PAGES.md","key":"line 897","quote":"Gauge 2 is located near the Hidden Valley Farm"},
          {"kind":"data","file":"docs/pedagogy/flooding-model/PAGES.md","key":"line 899","quote":"Gauge 3 is located near the edge of the City of Silverton"}],
  "minimumRuns":[{"kind":"reading","reason":"A comparison between the three gauge sites in one run."}],
  "availableOn":[DERIVED]},
 "notes":["Not measured (CG1 drafted it as settles, which the check allows only on an unknown claim; trueInModel is true, from tg:F:17910:1): at heavy rain, a medium storm and a medium starting level on the past map, record for each gauge whether its River Stage line passes the flood-stage line, and when.",NOTE('ST-F-013')]}
E['ST-F-012']={"id":"ST-F-012","seenEnough":"E","seeCounterpart":"ST-F-013",
 "why":"Its tested_by (MC-R-risk-is-flood-size-only: \"At medium starting water level, run the storm and compare water height at gauges 1, 2 and 3 with what each gauge sits beside\") is ST-F-013's reading."}
AV=json.load(open('/private/tmp/claude-502/s/672915827898/scratchpad/cg2/availableOn.json')) if len(sys.argv)>0 else {}
for i in ids:
    if i in AV: E[i]['availableOn']=AV[i]
    d['entries'].append(E[i])
d['entries'].sort(key=lambda e:e['id'])
if ONLY is None or 'CG-F1' in ONLY:
    e26=[e for e in d['entries'] if e['id']=='ST-F-026'][0]
    for pg,pl in (('a5p4','line 141'),('a5p5','line 160')):
        e26['instructionCannotReveal'].append({"page":pg,
         "why":"The page offers every value the condition needs, but its rainStrength makes the condition's two arms run the other way: the page's URL sets rainStrength [0.0025,0.005,0.0125,0.01], indexed light, medium, heavy, extreme, so extreme (0.01) raises the river less than heavy (0.0125), as Concord authored it (docs/completion/020-PA4.md section 3, left under the owner's rule \"if they are truly such in the original, leave it\"). A heavy run against an extreme run here would show a smaller flood for the extreme storm, so the page is recorded as unable to reveal the claim; the condition is unchanged.",
         "basis":[{"kind":"data","file":"apps/activity/src/sims/flooding-model/pages.json","key":pg+" params.rainStrength","quote":"\"rainStrength\": \"[0.0025,0.005,0.0125,0.01]\""},
                  {"kind":"data","file":"docs/completion/020-PA4.md","key":"section 3","quote":"extreme is 0.01, which is weaker than heavy."},
                  {"kind":"reading","reason":"Plan 020 unit CG2, 2026-12-09: CG1's finding 4.1 (docs/pedagogy/review/flood-claim-gaps-2026-12-09.md, section 4, best guess: record a5p4 and a5p5 in instructionCannotReveal), entered on the owner's standing instruction to proceed on best guesses; the owner has not answered, and a later answer wins (docs/completion/020-CG2.md)."}]})
    e26['notes'].append("Amended 2026-12-09 (plan 020 unit CG2, CG1's finding 4.1, a best guess): a5p4 and a5p5 are recorded in instructionCannotReveal, where the page's rainStrength makes extreme weaker than heavy; the conditions are unchanged.")
if 'ST-F-033' in ids:
    d['named'].append({"id":"route-8","kind":"place","plain":"Route 8, the road in the bottom right corner of the Silver City map",
      "basis":[{"kind":"data","file":"docs/pedagogy/flooding-model/PAGES.md","key":"line 1281","quote":"what happens along Route 8 shown in the bottom right corner of the map"},
               {"kind":"data","file":"docs/pedagogy/store/misconceptions.json","key":"nodes[MC-F-only-flooded-places-affected].tested_by[flooding-model]","quote":"watch Route 8 and the other roads go under water"}]})
open(p,'w').write(json.dumps(d,indent=1,ensure_ascii=False)+'\n')
# ---- triads-flood.json noTriad (text append)
p=ROOT+'triads-flood.json'; s=open(p).read()
NT={
 'ST-F-033':"A knowledge claim record (mechanism) entered by plan 020 unit CG2 (2026-12-09) on CG1's best guess CG-01; CG1 drafted no triad for it (its section 2, CG-01: \"No triad. It needs a noTriad entry, as 015-A2c gave ST-F-034.\"). Its rival ST-F-017 is its counterpart, so the card's Prove me wrong pair exists without a triad.",
 'ST-F-017':"A misconception claim record (mechanism) entered by plan 020 unit CG2 (2026-12-09) on CG1's best guess CG-02; it reads ST-F-033's reveal (seeCounterpart). CG1 drafted no triad for it.",
 'ST-F-016':"A misconception claim record (effect) entered by plan 020 unit CG2 (2026-12-09) on CG1's best guess CG-04; it reads ST-F-014's reveal (seeCounterpart). CG1 drafted no triad for it; the approved risk dispute (resources.ts risk-claims, W13) carries it as a position outside the triad bank.",
 'ST-F-013':"A knowledge claim record (interaction) entered by plan 020 unit CG2 (2026-12-09) on CG1's best guess CG-11. CG1 drafted no triad for it; the approved risk dispute (resources.ts risk-claims, W13) carries it as a position outside the triad bank.",
 'ST-F-012':"A misconception claim record (interaction) entered by plan 020 unit CG2 (2026-12-09) on CG1's best guess CG-12; it reads ST-F-013's reveal (seeCounterpart). CG1 drafted no triad for it; the approved risk dispute (resources.ts risk-claims, W13) carries it as a position outside the triad bank.",
}
NEEDS="a triad drafted for it and an owner decision."
add=''.join(',\n    {\n      "claim": '+json.dumps(i)+',\n      "reason": '+json.dumps(NT[i],ensure_ascii=False)+',\n      "needs": '+json.dumps(NEEDS)+'\n    }' for i in ids)
anchor='\n    }\n  ],\n  "labProposals"'
assert s.count(anchor)==1
s=s.replace(anchor,'\n    }'+add+'\n  ],\n  "labProposals"')
json.loads(s); open(p,'w').write(s)
# ---- gaps-flood.json GAP-F-13 about list
p=ROOT+'gaps-flood.json'; s=open(p).read()
old_list='"statements": ["ST-F-003", "ST-F-007", "ST-F-012", "ST-F-013", "ST-F-016", "ST-F-017", "ST-F-018", "ST-F-022", "ST-F-024", "ST-F-025", "ST-F-033", "ST-F-037", "ST-F-038", "ST-F-039", "ST-F-041"]'
assert old_list in s
lst=[x for x in ["ST-F-003","ST-F-007","ST-F-012","ST-F-013","ST-F-016","ST-F-017","ST-F-018","ST-F-022","ST-F-024","ST-F-025","ST-F-033","ST-F-037","ST-F-038","ST-F-039","ST-F-041"] if x not in ids]
s=s.replace(old_list,'"statements": '+json.dumps(lst))
old_m="Not a gap in itself: 15 approved statements"
assert old_m in s
s=s.replace(old_m,f"Not a gap in itself: {len(lst)} approved statements")
tail="P1 (a) and P2 (a) on 2026-12-08.)"
assert tail in s
if ids:
    s=s.replace(tail,"P1 (a) and P2 (a) on 2026-12-08; 15 until plan 020 CG2 made "+", ".join(ids)+" claim records on CG1's best guesses on 2026-12-09.)")
json.loads(s); open(p,'w').write(s)
print('rest entered',ids)
