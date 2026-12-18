# 033-L1 · The live synthetic trial: transcript

2026-12-18, local machine, the BUILT experimental site under `wrangler pages dev`, ForeverLearning **Learn**,
production origin, the owner's key (never printed, never in a file here). Four governed turns, US$0.20 in all (the fourth added later the same day), by
the server's ledger and by each reply's own `commercial.charge`. Every learner is synthetic; every answer below was
written by me for the trial. The replies are ForeverLearning's, verbatim, as the server returned them.

Server settings for the trial: `FL_LIVE_ENABLED=true`, `FL_BUDGET_MICRO_USD=1000000` (a hard stop at 20 turns),
`GUIDANCE_DELIVERY=true`, a throwaway local reviewer code. No `X-Assignment-Id` was sent.

## Turn 1 · Wildfire · `q-w-a2p3-difference` · direct to the endpoint

- Request: `POST /api/guidance/turns`, learner `synthetic-learner-001`.
- Result: HTTP **200** in 19.9 s. Request ID `req_d5c3c90fbde92bf9cb4fbfa27444eaac0cc5c70ce87b080831c57ade0393397d`. Safety `clear`. Charge 50000 micro-USD. Ledger after: 50000.

The question (the catalog's draft): *What difference between zones can you point to in your evidence?*

The synthetic answer:

> Zone 2 had medium drought and it burned a lot more area than zone 1. On the graph the zone 2 line went up faster and ended higher.

The reply:

> Each part holds: “Zone 2 had medium drought,” “it burned a lot more area than zone 1,” and “the zone 2 line went up faster and ended higher.” Together, these show that the medium-drought zone had more burned area, with the steeper rise and higher endpoint serving as evidence. To practice, connect each graph feature to its meaning: rise rate shows how quickly the area changed; endpoint shows the final amount.

## Turn 2 · Flood · `q-f-a2p1-together` · direct to the endpoint

- Request: `POST /api/guidance/turns`, learner `synthetic-learner-001`.
- Result: HTTP **200** in **53.1 s**. Request ID `req_881a996dd099fe03542edb32fe71601cf6f0fe485eb7f9007369be94b659a095`. Safety `clear`. Charge 50000 micro-USD. Ledger after: 100000.

The question: *What do your trials suggest about how rainfall and duration work together?*

The synthetic answer:

> Heavy rain with a long storm flooded the town, but heavy rain with a short storm did not. So I think it takes both a lot of rain and enough time.

The reply (it uses Markdown: a list and `**bold**`; the tutor window shows those characters as they are):

> - “Heavy rain with a long storm flooded the town” holds as a description of one trial.
> - “Heavy rain with a short storm did not” holds as the contrasting trial.
> - “It takes both a lot of rain and enough time” is a reasonable conclusion from those two trials, but it is broader than the evidence by itself. To support it more strongly, compare trials where you change one factor at a time: rainfall amount while duration stays the same, and duration while rainfall stays the same.
>
> What to practice: separate **what the trials showed** from **what the trials suggest**. Your evidence shows that the combination of heavy rain and long duration produced flooding in this investigation.

## Turn 3 · Wildfire · `q-w-a2p3-difference` · the whole path in a browser

`e2e/hosted-live.spec.ts`: the reviewer experiment on a2p3; a run that contrasts drought; the graph looked at; the
owl asks; the answer typed into the owl's card and sent; the server makes the turn; the reply appears in the tutor
window labelled `live`. Picture: `docs/completion/033-L1-shots/l1-live-reply.png`.

- Result: HTTP **200** (server log: `POST /api/guidance/turns 200 OK (18654ms)`); 18.9 s from Send to the reply on
  screen. Learner alias `lrn-19rjybn`. Ledger after: 150000. **Request ID: not captured** (the page's client keeps
  only the text and the safety level; the server returned it and nothing stored it).

The synthetic answer:

> Zone 2 had medium drought and burned more area. Its line on the graph rose faster than zone 1's.

The reply:

> Your comparison—“Zone 2 had medium drought and burned more area” and its line rose faster than Zone 1’s—holds as evidence of a difference. To strengthen it, add what this pattern suggests about drought and burned area: does greater drought appear linked to more area burned, or is another factor still possible?

## Turn 4 · Wildfire · `q-w-a2p3-difference` · the browser path again, with the request ID kept

Run after the fix that keeps each turn's request ID (see `033-L1.md`, "Turn 3's request ID"). The same spec, the same
synthetic answer as turn 3.

- Result: HTTP **200**; 17.4 s from Send to the reply on screen. Learner alias `lrn-hop76i`. Request ID
  `req_1dc2bc6254ec06f3e6653af74369dfec3fa535fd22de802b4bdf1af726b90ab4` (from the page and from the ledger's row).
  Ledger after: 200000.

The reply:

> Both statements identify the comparison you are making, but they are unchecked because the graph or data is not included. “Zone 2 had medium drought and burned more area” needs the graph or values to verify the burned-area comparison; “Its line on the graph rose faster than zone 1's” needs the two slopes or visible line angles to verify the rate comparison. What to practice: connect each claim to one specific piece of evidence from the graph, such as a plotted value, slope, or labeled trend.

The same answer to the same question got a noticeably different reply from turn 3's (which accepted the comparison
and asked whether another factor was possible). This one says the claims are "unchecked because the graph or data is
not included": ForeverLearning cannot see the graph the learner is looking at, and here it says so.

## What I make of the replies (my reading, not a review)

- All three stay on the learner's own evidence and give no answer away. Turn 2 names the missing control
  ("change one factor at a time") without saying what the result would be.
- Turn 1's reply ends in an instruction to practise, not a question; turns 2 and 3 push toward the next step.
- They read as written for an older or adult learner ("serving as evidence", "holds as a description of one trial").
  No grade band was sent (`setup.learner` was left out); that is the first thing to try next.
- Nothing in the request told ForeverLearning about the simulation, the run's settings or the graph. It worked from
  the question's words and the answer alone. The partner projection built in F1/F2 is not used by this route.
