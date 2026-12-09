import json, sys
ROOT='/Users/chaddorsey/.hazbot-worktrees/cg2/docs/pedagogy/store/authored/'
ONLY=set(sys.argv[1:]) or None   # optional subset of ids, for decomposition runs
P=ROOT+'claims-flood.json'
d=json.load(open(P))
TAG=("Plan 020 unit CG2, 2026-12-09: moved from about (risk-and-consequence) to a claim record ({kind}) on CG1's best guess {item} "
     "(docs/pedagogy/review/flood-claim-gaps-2026-12-09.md), entered under the owner's standing instruction to proceed on best guesses "
     "(plan 020, 'Waves for 2026-12-09'); the owner has not answered {item}, and a later answer wins (docs/completion/020-CG2.md).")
SPACE_FLOOD=[
 {"dimension":"space","via":"flood-area","basis":"reading","reason":"Flooded acres are an extent, as wildfire's burned-area is space in FRAME_OUTCOME_DIMENSION."},
 {"dimension":"time","via":"flood-area","basis":"reading","reason":"The flood-area line is read over time; the flood extractor gives opening the Graph tab the dimension time (extractor.ts, \"opened-the-graph\")."}]
S1=[{"entry":"S1","basis":"reading","reason":"It touches a dimension (above)."}]
def mat(v): return {"dimension":"materials","via":v,"basis":"data","ref":"apps/activity/src/sims/flooding-model/reporting/dimensions.ts FLOOD_SETTING_DIMENSION"}
BASIS_K=lambda i,node,kind_lp: {
  "node":f"data: docs/pedagogy/store/statements.json statements[{i}].knowledge",
  "claimKind":f"data: docs/pedagogy/store/authored/claim-kinds.json classified[{i}].kind",
  "learningPoint":f"data: docs/pedagogy/store/knowledge.json nodes[{node}].learning_points",
  "relation":"reading: drafted from the approved wording, the node text and tested_by; the variable ids are the simulation's own",
  "trueInModel":"data: the evidence listed (truth.evidence)"}
BASIS_M=lambda i,cp: {
  "node":f"data: docs/pedagogy/store/statements.json statements[{i}].misconception",
  "claimKind":f"data: docs/pedagogy/store/authored/claim-kinds.json classified[{i}].kind",
  "learningPoint":f"reading: the learning point of its first counterpart statement's node ({cp})",
  "relation":"reading: drafted from the approved wording, the node text and tested_by; the variable ids are the simulation's own",
  "trueInModel":"data: the evidence listed (truth.evidence)",
  "counterpart.competesWith":"data: docs/pedagogy/store/misconceptions.json edges (competes-with) and statements.json",
  "counterpart.statements":"reading: which knowledge statement states the true claim this one denies"}
R={}
R['ST-F-033']={
 "id":"ST-F-033","node":"K-LP-F-C3","nodeKind":"knowledge","claimKind":"mechanism",
 "relation":{"causes":[],"outcome":None,"direction":None,"condition":None,
  "mechanism":"floodwater covers the roads, so places that stay dry are cut off from the places people need to reach",
  "plain":"A flood can cut off people whose buildings stay dry, by covering the roads they need.",
  "notes":[
   "A road is not a setting and no outcome id names a place other than the three gauges and placed levees (INV 196-204: the run's outcome records flood acres, gauge readings, cross-sections and levee water levels): causes empty, outcome null.",
   "Who is affected, and how, is not in the model (W6-no-damage, approved: \"It does not show damage to homes, roads or people.\"); the reading is the road under water while places it links stay dry."]},
 "trueInModel":True,
 "truth":{"from":["knowledge-statement","teacher-edition","tested_by"],"evidence":[
  {"source":"teacher-edition","entry":"tg:F:17935:1","quote":"Route 8 becomes completely blocked by water during the flood.","settles":"model","note":"Names a road on the simulation's Silver City map, on the page's own run."},
  {"source":"tested_by","node":"MC-F-only-flooded-places-affected","quote":"Run the storm on Silver City and watch Route 8 and the other roads go under water; note the places that stay dry but are cut off.","settles":"model"}]},
 "counterpart":None,"learningPoint":"LP-F-C3",
 "dimensions":[{"dimension":"space","via":"a road under water and the dry places it links","basis":"reading","reason":"Where the water reaches and what it cuts off."}],
 "systems":S1,
 "flags":["True here for the road under water; the people affected are outside the model (as ST-F-026's warmer climate).",
          TAG.format(kind="mechanism",item="CG-01")],
 "basis":BASIS_K('ST-F-033','K-LP-F-C3',None)}
R['ST-F-017']={
 "id":"ST-F-017","node":"MC-F-only-flooded-places-affected","nodeKind":"misconception","claimKind":"mechanism",
 "relation":{"causes":[],"outcome":None,"direction":None,"condition":None,
  "mechanism":"a flood reaches people only through water in their own building",
  "plain":"A flood only affects people whose buildings are under water (as the statement says).",
  "notes":["As ST-F-033: no setting or outcome id names a road or a building."]},
 "trueInModel":False,
 "truth":{"from":["misconception-statement","tested_by"],"evidence":[
  {"source":"tested_by","node":"MC-F-only-flooded-places-affected","quote":"note the places that stay dry but are cut off","settles":"model"}]},
 "counterpart":{"competesWith":[{"node":"K-LP-F-C3","statementsOnNode":["ST-F-022","ST-F-033"]}],
  "statements":[{"id":"ST-F-033","onCompetingNode":True,"why":"Roads under water cut off people whose buildings stay dry."}]},
 "learningPoint":"LP-F-C3",
 "dimensions":[{"dimension":"space","via":"which places a flood affects","basis":"reading","reason":"Where the water reaches and what it cuts off."}],
 "systems":S1,
 "flags":[TAG.format(kind="mechanism",item="CG-02")],
 "basis":BASIS_M('ST-F-017','K-LP-F-C3')}
R['ST-F-016']={
 "id":"ST-F-016","node":"MC-R-risk-is-people-only","nodeKind":"misconception","claimKind":"effect",
 "relation":{"causes":["time-period"],"outcome":"flood-area","direction":"no effect","condition":None,"mechanism":None,
  "plain":"Silver City's greater risk comes only from its people, not from more flooding (as the statement says).",
  "notes":["Read as denying that the map changes the flood: people are not a setting."]},
 "trueInModel":False,
 "truth":{"from":["misconception-statement","tested_by","teacher-edition"],"evidence":[
  {"source":"tested_by","node":"MC-R-risk-is-people-only","quote":"the risk difference includes more flooding, not only more people","settles":"model"},
  {"source":"teacher-edition","entry":"tg:F:17933:1","quote":"The flood covers more acres in the present.","settles":"model"}]},
 "counterpart":{"competesWith":[{"node":"K-LP-F-R1","statementsOnNode":["ST-F-013"]},{"node":"K-LP-F-C6","statementsOnNode":[]}],
  "statements":[
   {"id":"ST-F-013","onCompetingNode":True,"why":"Risk is likelihood and what there is to lose together."},
   {"id":"ST-F-014","onCompetingNode":False,"why":"The same storm floods more acres on the more built-up map."}]},
 "learningPoint":"LP-F-R1",
 "dimensions":[mat("time-period")]+SPACE_FLOOD,
 "systems":S1,
 "flags":["The people half is outside the model (W6-no-damage).",TAG.format(kind="effect",item="CG-04")],
 "basis":BASIS_M('ST-F-016','K-LP-F-R1')}
R['ST-F-013']={
 "id":"ST-F-013","node":"K-LP-F-R1","nodeKind":"knowledge","claimKind":"interaction",
 "relation":{"causes":["starting-water-level"],"outcome":None,"direction":"depends","condition":None,"mechanism":None,
  "plain":"Risk at a place depends on how likely it is to flood and on what is there to lose, together.",
  "notes":["Likelihood is read at the three gauges (whether the river stage passes the flood-stage line); what is there to lose is read from the page's description of each gauge site, not from the model; risk has no outcome id: outcome null."]},
 "trueInModel":True,
 "truth":{"from":["knowledge-statement","teacher-edition","tested_by"],"evidence":[
  {"source":"teacher-edition","entry":"tg:F:17910:1","quote":"the area around gauge 3 is at the highest risk","settles":"model","note":"Names a gauge."},
  {"source":"tested_by","node":"MC-R-risk-is-flood-size-only","quote":"compare water height at gauges 1, 2 and 3 with what each gauge sits beside","settles":"model"}]},
 "counterpart":None,"learningPoint":"LP-F-R1",
 "dimensions":[mat("starting-water-level"),{"dimension":"space","via":"the three gauge sites","basis":"reading","reason":"Where each gauge sits and what is beside it."}],
 "systems":S1,
 "flags":["What there is to lose is outside the model (W6-no-damage); true here for where water reaches, set beside the page's description of each site.",TAG.format(kind="interaction",item="CG-11")],
 "basis":BASIS_K('ST-F-013','K-LP-F-R1',None)}
R['ST-F-012']={
 "id":"ST-F-012","node":"MC-R-risk-is-flood-size-only","nodeKind":"misconception","claimKind":"interaction",
 "relation":{"causes":[],"outcome":None,"direction":None,"condition":None,"mechanism":None,
  "plain":"The place that floods the most is the place at the highest risk (as the statement says).",
  "notes":["Risk has no outcome id and how much a place floods is read at the gauges: causes empty, outcome null."]},
 "trueInModel":False,
 "truth":{"from":["misconception-statement","tested_by"],"evidence":[
  {"source":"tested_by","node":"MC-R-risk-is-flood-size-only","quote":"compare water height at gauges 1, 2 and 3 with what each gauge sits beside","settles":"model"}]},
 "counterpart":{"competesWith":[{"node":"K-LP-F-R1","statementsOnNode":["ST-F-013"]},{"node":"K-LP-F-C6","statementsOnNode":[]}],
  "statements":[{"id":"ST-F-013","onCompetingNode":True,"why":"Risk is likelihood and what there is to lose together, not the size of the flood alone."}]},
 "learningPoint":"LP-F-R1",
 "dimensions":[{"dimension":"space","via":"the three gauge sites","basis":"reading","reason":"Where each gauge sits and what is beside it."}],
 "systems":S1,
 "flags":[TAG.format(kind="interaction",item="CG-12")],
 "basis":BASIS_M('ST-F-012','K-LP-F-R1')}
ids=[i for i in R if ONLY is None or i in ONLY]
d['about']=[a for a in d['about'] if a['id'] not in ids]
d['claims']+= [R[i] for i in ids]
d['claims'].sort(key=lambda c:c['id'])
open(P,'w').write(json.dumps(d,indent=2,ensure_ascii=False)+'\n')
print('entered',ids)
