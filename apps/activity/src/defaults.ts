// Plan 018, unit DF1 (plan 018 "Amendment 2026-12-06 (unit DF1: defaults on)"; the owner's G1-1, "Turn them all on
// -- we'll check the wording by testing this -- nothing goes to students anyway; we're only testing internally now",
// with "all on means family by default, yes" for both simulations and triads on both).
//
// One defaults profile, merged into the page's URL parameters at boot (main.ts) BEFORE any feature reads them:
// a parameter the URL names wins (even with an empty value, so `family=` or `claims=0` turns one off); a parameter
// the URL omits takes the profile's value. Every feature reads the merged parameters through `pageSearch()` (or the
// `search` main.ts hands it); none reads `window.location.search` itself. The parse functions are unchanged.
//
// Whether the profile applies: `defaults=on` or `defaults=off` in the URL decides; otherwise the build-time value
// `VITE_HAZBOT_DEFAULTS` (main.ts reads it): "off" in the Playwright configuration (playwright.config.ts, and the
// warm e2e server), so the existing specs run against the page without the profile; anything else (the dev server,
// a build) means on. With the profile off the merged parameters are the URL's own, byte for byte.
//
// Not in the profile (unchanged behaviour): `model=`, `script=`, `tour=`, `affordance=`, `inspect=`,
// `nextbutton=`, `sim=`, `page=`; and (plan 019, unit G9) `dispute=`, a testing control (features/dispute-switch.ts);
// Plan 028, unit OG (plan 028 section 10; the owner, 2026-12-11, verbatim: "opening clip should show on all simulation
// families (wildfire, flood, evolution readiness, connectedbio) on first activity load by default."): the opening is
// ON by default, but NOT as a profile entry. With the profile on, a simulation whose curriculum has an `opening`
// member shows it in OPENING_DEFAULT_FORM (below) on its page, once per record (features/opening.ts `mountOpening`,
// `byDefault`; main.ts). `opening=` is still never added to the merged parameters, because flood's and evo's statement
// rules read that switch on every page (features/flood-statement.ts: a named `opening=modal|beside` lifts plan 007
// amendment 11), which the owner has not asked to change. The URL's own `opening=` wins in both directions:
// `opening=modal|beside` as before, `opening=0` turns the default off. Was: "`opening=`" in this list, i.e. no opening
// without the switch, for every simulation (docs/completion/028-AP2.md "Left out").
// (Plan 020, unit CX2: `context=` is now in flood's profile; the owner, 2026-12-09, "CX-on".)
// Plan 020, unit AP2 (the owner's decisions review, round 2, 2026-12-09, plan 020's last section: "Fading. Keep it as
// built, and put `fade=1` in flood's profile."): `fade=1` (plan 020 FD1, engine/external/flood-fade.ts) is in flood's
// profile, last. Was: "(plan 020, unit FD1) `fade=`, fading the pushed cards as the student makes matching claims
// (engine/external/flood-fade.ts), in no profile for now" in this list.
// Plan 021, unit OX5 (OX-D1 (a)): `notebook=1`, `prove=1` and `companion=lab:a2p5,lab:a3p2` are now in flood's profile
// (below). Was: "(plan 020, unit NB1) `notebook=` ... until the owner approves it as the default" and "(plan 020, unit
// PW1) `prove=` ... in no profile for now" in this list; `companion=` was "never in a defaults profile" (plan 016 6b.7,
// features/companion.ts).
//
// Plan 020, unit PA2 (fix 5; the owner, 2026-12-08, verbatim: "And do 5's suggestions."; docs/completion/020-PA2.md):
//  - `question=1` (plan 020 CQ1, the central question) is now in flood's profile. Was: "not in the profile ... until
//    the owner puts it in a profile".
//  - `facts=1` and `tiers=1` are no longer listed: `situations=1` implies them (features/situations-implies.ts), and a
//    URL that names either still decides it. Was: listed in flood's and the Lab's profiles, before `situations`.
//  - `drafts=1` comes out of every profile (the owner, 2026-12-08: "Can be off, actually"); the switch still works when
//    the URL names it. Was: in flood's, wildfire's and the Lab's profiles.
//  - `signs=` and `certainty=` are retired (inert no-ops; features/flood-statement.ts FLOOD_SIGNS_PARAM,
//    features/statement-family.ts SIGNS_PARAM, features/statement.ts CERTAINTY_PARAM). Was: "not in the profile".
//
// Plan 024, unit AP4 (the owner's decisions review, round 4, 2026-12-09; docs/completion/024-AP4.md): `tour=1` is now
// in flood's profile (FR-tour) and `cmm=1` replaces `prove=1` there (CM-Q2). Was: `tour=` in the "Not in the profile"
// list above, for every simulation; it stays out of wildfire's and the Lab's.
//
// Plan 025, unit SB-G (the owner's decisions review, round 5, 2026-12-10; docs/completion/025-SBG.md): `storyboard=1`
// is now in flood's profile (SB-profile, best guess "yes", the W-SB words approved). Was: in no profile.
// Plan 025, unit SB-I (the owner after round 6: "go with B for wildfire and approve 1&2."): `notebook=1` and
// `storyboard=1` are now in wildfire's profile too (below). The Lab's profile is unchanged.
//
// Plan 020, unit CX2 (the owner, 2026-12-09, decisions review: "CX-on: `context=1` goes into flood's profile" (plan 020, last section); every slide
// word but one alt text is approved): `context=1`, the activity context slides (features/context.ts), is in flood's
// profile. Was: "not in the profile ... until the owner approves their words and mechanics" (plan 020, unit CX1).

export const DEFAULTS_PARAM = "defaults";
// The build-time value's name (Vite exposes `VITE_*` to the page as `import.meta.env.VITE_*`).
export const DEFAULTS_BUILD_ENV = "VITE_HAZBOT_DEFAULTS";

// The profile, by simulation key (sims/index.ts). A simulation not named here gets nothing.
// Order is the order in which omitted parameters are appended.
export const DEFAULTS_PROFILE: Readonly<Record<string, readonly (readonly [string, string])[]>> = {
  "flooding-model": [
    ["claims", "1"],
    ["statements", "1"],
    // Plan 020, unit PA2: facts and tiers, listed here until PA2, are implied by situations=1.
    ["situations", "1"],
    ["ask", "1"],
    ["revisit", "1"],
    ["glosses", "1"],
    ["resources", "1"],
    ["flood-ladder", "1"],
    ["triads", "1"],
    // Plan 020, unit PA2 (the owner, 2026-12-08, verbatim: "Can be off, actually"): drafts=1 is in no profile; add &drafts=1
    // to the URL to see drafts. Was: ["drafts", "1"] here.
    ["open", "1"],
    ["family", "1"],
    // Plan 019, unit DF3: OD13's best guess ("Proceed on the guess: yes for internal testing"; the owner may say no)
    // adds starters=1 to flood's profile; OD13 amended (plan 019 section 6a) adds open-statements=1 and nextpage=1.
    // Appended after DF1's switches, so DF1's order is kept.
    ["starters", "1"],
    ["open-statements", "1"],
    ["nextpage", "1"],
    // Plan 019, unit G5 (the owner, 2026-12-08, verbatim: "Re: the farther-above question collapse until a student
    // opens it, then turn it on by default."; docs/completion/019-G5.md): the attach control on flood's words box
    // (features/attach-control.ts), now collapsed to its open button until the student presses it. Unit G3b had tried
    // it here uncollapsed and taken it back out: the group's height pushed e2e/flood-saved-runs.spec.ts's first shelf
    // card 11 px out of the shelf at 1440x900 (608.17 > 597; docs/completion/019-G3b.md). Appended after DF3's
    // switches, so their order is kept. Not in the Lab's or wildfire's profile (wildfire's thinking box has its own).
    ["attach", "1"],
    // Plan 020, unit PA2 (the owner, 2026-12-08: "And do 5's suggestions."; the path audit's fix 5: "Put `question=1`
    // in flood's profile"): the central question band (features/question-switch.ts, plan 020 CQ1; the five questions
    // are approved). Appended after G5's switch, so the earlier order is kept. Not in wildfire's or the Lab's profile.
    ["question", "1"],
    // Plan 020, unit CX2 (the owner, 2026-12-09: "CX-on: `context=1` goes into flood's profile"): the activity context
    // slides (features/context.ts). Appended after PA2's switch, so the earlier order is kept. Not in wildfire's or the
    // Lab's profile (neither curriculum has a context member).
    ["context", "1"],
    // Plan 021, unit OX5 (OX-D1 (a) and OX-D10 (a), the owner's best guesses, 2026-12-09: "All other OX decisions take
    // their best guess"; docs/completion/021-OX5.md): the notebook (features/notebook.ts, plan 020 NB1; its words
    // approved) and "Prove me wrong" (features/prove.ts, plan 020 PW1) on every flood page; and the Lab companion's two
    // setups (features/companion.ts), read ONLY on a page whose curriculum declares a companion for it (today flood's
    // open page) and silent on every other page (as PA2 made open-statements). Appended after CX2's context=1, so the
    // earlier order is kept. Was: notebook, prove and companion in no profile. Not in wildfire's or the Lab's profile.
    ["notebook", "1"],
    // Plan 024, round 4, CM-Q2 (unit AP4; the owner's best guess "swap now", the W-CM words approved; docs/completion/
    // 024-AP4.md): "Change my mind" (cmm=1, features/change-my-mind.ts) in place of "Prove me wrong" (prove=1), in the
    // same position. Was: ["prove", "1"]. prove=1 still works when the URL names it (CM-D2: the PW1 card stays as the
    // fallback); cmm=1 wins over it (features/cmm-switch.ts counterclaimFrame).
    ["cmm", "1"],
    ["companion", "lab:a2p5,lab:a3p2"],
    // Plan 020, unit AP2 (the owner's round 2, 2026-12-09: "put `fade=1` in flood's profile"): fading the pushed cards as
    // the student makes matching claims (engine/external/flood-fade.ts, plan 020 FD1). Appended after OX5's switches, so
    // the earlier order is kept. Not in wildfire's or the Lab's profile (the fade table is flood's).
    ["fade", "1"],
    // Plan 024, round 4, FR-tour (unit AP4; the owner, 2026-12-09, verbatim: "FR-tour: CHANGED to \"Add tour=1 to flood's
    // default settings\""; docs/completion/024-AP4.md): the wordless page tours (features/tour.ts, tour-mount.ts) with
    // their approved captions (plan 020 FR2) play on entering a flood page that has one (a1p7, a2p6, a4p5, a5p5, open),
    // after the context deck is dismissed (the tour waits on the opening, main.ts). Appended after AP2's fade=1, so the
    // earlier order is kept. Not in wildfire's or the Lab's profile.
    ["tour", "1"],
    // Plan 025, round 5, SB-profile (unit SB-G; the owner's best guess "yes", the W-SB words approved; docs/completion/
    // 025-SBG.md): the storyboard (storyboard/switch.ts; the notebook icon at the upper right) on every flood page.
    // Appended after AP4's tour=1, so the earlier order is kept. Not in wildfire's or the Lab's profile.
    ["storyboard", "1"],
    // Plan 019, unit AM1 (the plan's amendment "(the owner, 2026-12-11): the "About this model" modals"; the owner,
    // verbatim: "Also, the About this model modals can be smaller but they need images."; the module's pictures
    // cleared for product use, 2026-12-08; docs/completion/019-AM1.md): the resource cards' and the note's pictures
    // (features/resources.ts PICTURES_PARAM; committed under public/resource-media/). Appended after SB-G's storyboard=1,
    // so the earlier order is kept. `pictures=` or `pictures=0` in the URL still turns it off. Was: in no profile (R2,
    // "internal testing only"; OD13 left it to the owner).
    ["pictures", "1"],
    // Plan 030 EA (the owner's round-5 R5-merge = other, note verbatim: "Merge and leave intro=1 on for testing";
    // docs/pedagogy/review/answers-2026-12-11-intro-round-5/responses.json; the orchestrator's reading, recorded there:
    // intro ON by default in the profile of each family that has intro rows, flood and Evolution Readiness, `intro=0`
    // turning it off): the intro sequence and the arc (evidence/intro-sequence.ts introOn). Appended last, so the earlier
    // order is kept. Was: intro=1 in no profile ("never in a profile", plan 030). Plan 030 WA (named edit; was "Not in
    // wildfire's profile (no intro rows: features/engine.ts refuses intro there)"): wildfire's profile has it too (WP-default = on). Plan 030 LB2 (named edit; was "Not in wildfire's or the Lab's
    // profile"): the Lab's profile gains intro=1 for the arc's points only (the owner's LB-default; see the `lab` entry).
    ["intro", "1"],
    // Plan 031 iteration 2, I2-P1: Hazbot's next-page point (features/next-point.ts); next=0 turns it off.
    ["next", "1"],
  ],
  "wildfire-model": [
    ["engine", "causal"],
    // Unit DF2: the owner, 2026-12-06, "yes, turn wildfire claims on by default".
    ["claims", "1"],
    ["triads", "1"],
    ["family", "1"],
    // Plan 019, unit DF3: OD13's best guess, for internal testing. Not open-statements, nextpage or situations (OD13:
    // "stay off" on wildfire; plan 019 F4 "Built 2026-12-07": situations=1 is NOT in wildfire's defaults).
    ["ask", "1"],
    ["revisit", "1"],
    ["glosses", "1"],
    ["resources", "1"],
    ["starters", "1"],
    // Plan 020, unit PA2 (the owner, 2026-12-08, verbatim: "Can be off, actually"): drafts=1 is in no profile; add &drafts=1
    // to the URL to see drafts. Was: ["drafts", "1"] here.
    // Plan 025, "Owner's answers after round 6 (2026-12-10, verbatim)" (unit SB-I; docs/completion/025-SBI.md): the
    // owner, "go with B for wildfire and approve 1&2." Option B: the storyboard AND the notebook on wildfire. The owner
    // chose this knowing (docs/completion/025-SBH.md section 3) that on wildfire notebook=1 also mounts the claim dock
    // (plan 020 CC1, the posed statement card with sparkles beside the notebook) and (plan 020 WF3) replaces
    // wildfire's own thinking box with the claim cards. Appended after the existing entries, so their order is kept.
    // Was: neither in wildfire's profile. Still not in the Lab's.
    ["notebook", "1"],
    ["storyboard", "1"],
    // Plan 019, unit AM1 (as in flood's profile above; docs/completion/019-AM1.md): the resource pictures. Appended after
    // SB-I's entries, so their order is kept. Was: in no profile. Not in the Lab's or Evolution Readiness's profile
    // (neither table names a picture).
    ["pictures", "1"],
    // Plan 020, unit WF5 (docs/completion/020-WF5.md; plan 020, "The owner approves building WF4's recommended package
    // (2026-12-11, verbatim)": the owner, "Please do, yes."; the plan reads it as "the revised reading becomes wildfire's
    // default once WF5's checks pass"): `cards=1` (features/cards-switch.ts), the engine reads the claim cards card by
    // card (WE-1, WE-2, WE-3, WE-5, WE-6; engine/state/cards.ts). Appended after AM1's pictures=1, so the earlier order is
    // kept. Was: in no profile (the engine read a page's cards as one standing claim, 020-WF3). Not in flood's (flood's
    // engine has no rows that read "returning to the claim" and already reads card by card, FD1) or the Lab's.
    ["cards", "1"],
    // Plan 030 WA (the owner's round-10 answer WP-default = on, label "on: intro=1 in wildfire's defaults profile; intro=0
    // turns it off (as flood and Evolution Readiness)"; docs/pedagogy/review/answers-2026-12-14-intro-round-10/
    // responses.json, rows as seen in docs/pedagogy/review/intro-round-10-2026-12-12/extra-sections.json): wildfire's intro
    // sequence on a2p3 (plan 030 WP: the runs point, the save point, IW-6 chosen by the saved run) and the arc's points
    // (plan 030 WA: "Test this" on the card, the adapt point on a2p4, the write-your-own point on a2p5)
    // (evidence/intro-sequence.ts introOn). Appended last, so the earlier order is kept; its own commit, so it can be
    // reverted alone. Was: intro=1 not in wildfire's profile (reachable with intro=1 in the address only).
    ["intro", "1"],
    // Plan 031 iteration 2, I2-P1: Hazbot's next-page point (features/next-point.ts); next=0 turns it off.
    ["next", "1"],
    // Plan 031, unit W3 (the owner, 2026-12-14, verbatim: "Turn on wildfire tour by default."; docs/completion/031-W.md):
    // the wordless page tours of a2p3, a2p4 and a2p5 (features/tour.ts, tour-mount.ts; sims/wildfire-model/scripts.ts)
    // play on entering the page, after the opening. The owner thereby lifts, for wildfire, plan 024 AP4's FR-tour ruling
    // that tour=1 was flood's only ("it stays out of wildfire's and the Lab's", above). Appended last; tour=0 turns it off.
    ["tour", "1"],
    // Plan 031, unit W1 (the owner, 2026-12-14, verbatim: "Add questions and slides to wildfire and use for pills."): the
    // central question band (features/question.ts; CQ-W-a2, curricula/wildfire-830) with posted claims as pills under it,
    // and the Activity 2 context deck on a2p3 (features/context.ts). Both are PROPOSED wording: with these switches on
    // and no drafts=1 nothing of either shows (the question place is "none"; no slide may be shown), so by default the page
    // is as before until the owner approves the words. Appended last; question=0 / context=0 turn them off.
    ["question", "1"],
    ["context", "1"],
    // Plan 031 unit M (M1; the owner, 2026-12-15, verbatim: "1) Yes -- build for wildfire and evo, but not for Lab";
    // docs/completion/031-M.md): "Change my mind" (features/change-my-mind.ts) on wildfire, its counterclaims scheduled on
    // the engine's page (features/engine.ts mountEngineCounterclaims). Every word it shows is already approved (an
    // approved statement in its approved sign words; the W-CM rows; PROVE_REUSED_WORDS). Appended last; cmm=0 turns it off.
    ["cmm", "1"],
  ],
  // Plan 028, unit AP2 (the owner's D-defaults = yes, round 1 of plan 028, docs/completion/028-OWNER-ANSWERS-2026-12-10.md;
  // every content member out of drafts after round 2, docs/completion/028-AP2.md): Evolution Readiness's profile. Each
  // switch is one flood's profile has, in flood's order, for a member or feature of evo's whose every row is approved
  // and that an Evolution Readiness spec already exercises. Left out, each for a stated reason (028-AP2.md):
  // ask=1, revisit=1, open-statements=1 (no evo spec has run them); flood-ladder=1, fade=1, companion= (flood's tables
  // only; evo has no ladder, fade or companion); open=1 (flood's open page behind a switch; evo's open page a10p9 is a
  // curriculum page); cmm=1 (the owner's D-change-my-mind = no; REVERSED by plan 031 unit M, below); storyboard=1 (C-storyboard: after evo is out of draft,
  // a later unit); drafts=1 (in no profile); (intro=1 was listed here as "never in a profile" until plan 030 EA put it last
  // in this profile, below); opening= (no simulation's profile
  // names it; since plan 028 unit OG the opening shows by default anyway, from the curriculum's `opening` member: see
  // OPENING_DEFAULT_FORM; was "in no profile, as for flood and wildfire", i.e. no clip without the switch). tour=1 plays the page tours; all of them are approved now (a3p2 and a10p9 too; they no longer
  // need drafts=1; sims/evolution-readiness/scripts.ts; corrected in plan 028 unit R4). situations=1 implies facts (refused on evo, silently).
  "evolution-readiness": [
    ["claims", "1"],
    ["statements", "1"],
    ["situations", "1"],
    ["glosses", "1"],
    ["resources", "1"],
    ["triads", "1"],
    ["family", "1"],
    ["starters", "1"],
    ["nextpage", "1"],
    ["attach", "1"],
    ["question", "1"],
    ["context", "1"],
    ["notebook", "1"],
    // Plan 031 unit M (M1; the owner, 2026-12-15, verbatim: "1) Yes -- build for wildfire and evo, but not for Lab"; this
    // REVERSES the owner's D-change-my-mind = no of 2026-12-10, docs/completion/028-OWNER-ANSWERS-2026-12-10.md: "Keep
    // this on the table for later on"; docs/completion/031-M.md): "Change my mind" on Evolution Readiness, its
    // counterclaims raised on its situations' rows path. Placed right after notebook=1, as in flood's profile (this
    // profile keeps flood's order, defaults-profile.test.ts). cmm=0 turns it off.
    ["cmm", "1"],
    ["tour", "1"],
    // Plan 031, unit W5 (the owner, 2026-12-14, verbatim: "Put storyboards and replay on for evo by default."): the
    // storyboard (storyboard/switch.ts; evo's views provider features/er-story-views.ts, plan 028 unit SB) on every evo
    // page. Was left out above as "C-storyboard: after evo is out of draft, a later unit". Placed right after tour=1, not
    // appended, so the profile stays in flood's order (curricula/evolution-readiness/defaults-profile.test.ts asserts it);
    // the other entries keep their order. Replay was already on by default (no switch). storyboard=0 turns it off.
    ["storyboard", "1"],
    // Plan 030 EA (the owner's round-5 R5-merge = other, note verbatim: "Merge and leave intro=1 on for testing";
    // docs/pedagogy/review/answers-2026-12-11-intro-round-5/responses.json; the orchestrator's reading, recorded there:
    // intro ON by default in the profile of each family that has intro rows, flood and Evolution Readiness, `intro=0`
    // turning it off): the intro sequence and the arc (evidence/intro-sequence.ts introOn). Appended last, so the earlier
    // order is kept. Was: intro=1 in no profile ("never in a profile", plan 030). Plan 030 WA (named edit; was "Not in
    // wildfire's profile (no intro rows: features/engine.ts refuses intro there)"): wildfire's profile has it too (WP-default = on). Plan 030 LB2 (named edit; was "Not in wildfire's or the Lab's
    // profile"): the Lab's profile gains intro=1 for the arc's points only (the owner's LB-default; see the `lab` entry).
    ["intro", "1"],
    // Plan 031 iteration 2, I2-P1: Hazbot's next-page point (features/next-point.ts); next=0 turns it off.
    ["next", "1"],
  ],
  // Plan 019, unit DF3, by plan 016 OL10 ("A Lab defaults profile entry: family=1 and the switches the Lab is capable
  // of after L9, internal testing"; "yes after L9; the owner may say no"). Each switch is in flood's profile and its
  // capability row is on-capable for the Lab (curricula/capabilities.ts; docs/completion/019-DF3.md lists the rows).
  // Left out, as questions for the owner (019-DF3.md): situations=1 (refused on the Lab: its rows have no page mount),
  // triads=1, ask=1, revisit=1 (no row of their own; see the note), starters=1. Not open, open-statements, glosses,
  // resources, nextpage (their rows are "no" for the Lab). Unit G2d added ask, revisit, starters and situations (below).
  lab: [
    ["claims", "1"],
    ["statements", "1"],
    // Plan 020, unit PA2: facts and tiers, listed here until PA2, are implied by situations=1 (below), as on flood.
    ["flood-ladder", "1"],
    // Plan 020, unit PA2 (the owner, 2026-12-08, verbatim: "Can be off, actually"): drafts=1 is in no profile; add &drafts=1
    // to the URL to see drafts. Was: ["drafts", "1"] here.
    ["family", "1"],
    // Plan 019, unit G2d (the owner's best-guess instruction of 2026-12-07; docs/completion/019-G2d.md), appended after
    // DF3's switches: DF3's best guesses after a Lab browser check (e2e/lab-switches.spec.ts): ask=1 and revisit=1 (the
    // card's rules now read the Lab face's claims map, statements and seen-enough moments, not flood's), starters=1; and
    // situations=1, now that the Lab's rows (plan 016 L8, PROPOSED) have a page mount, shown only with drafts=1 (an
    // approved-only boot mounts nothing and refuses nothing). Still not triads=1 (the Lab's triads stay drafts, G2a).
    ["ask", "1"],
    ["revisit", "1"],
    ["starters", "1"],
    ["situations", "1"],
    // Plan 030 BR (the owner, 2026-12-11, verbatim: "Yes, add the notebook to the Lab's profile"; plan 030 section "The
    // Lab's profile gains the notebook"): appended after the existing entries, as wildfire's was (plan 025 SB-I). With it
    // the Lab's column becomes the notebook (Claims and Runs tabs: features/notebook.ts), its statement card goes into the
    // claim dock (plan 020 CC1), and an answered card shows "Test this" (plan 021 OX9), the control the arc's adapt point
    // (plan 030 Part C, R-adapt) pointed at until plan 031 M2 retired it. Was: notebook in no Lab profile.
    ["notebook", "1"],
    // Plan 030 LB2 (the owner's round-8 LB-default = after-bring-back, "add intro=1 to the Lab's profile together with the
    // answer to LB-bring-back"; LB-bring-back = run-end; docs/pedagogy/review/answers-2026-12-11-intro-round-8/
    // responses.json; docs/completion/030-LB2.md): the arc's points on the Lab's pages (the adapt point when a run that
    // shows an answered statement again ends; the write-your-own point after two unprompted adaptations). Plan 031 unit M
    // (M2; the owner, 2026-12-15: "Retire the nudge"; docs/completion/031-M.md): the adapt point is retired; intro=1 here
    // now carries the write-your-own point only (R-author, after two unprompted adaptations: the Lab's pages are stage 2). The Lab has
    // no intro triads (R2-Q4), and none are added: `__hazbot.introRefused` states that nothing of the intro sequence is
    // mounted. Appended last, so the earlier order is kept; `intro=0` turns it off. Was: intro in no Lab profile.
    ["intro", "1"],
    // Plan 031 iteration 2, I2-P1: Hazbot's next-page point (features/next-point.ts); next=0 turns it off.
    ["next", "1"],
    // Plan 031, unit W2 (the owner, 2026-12-14, verbatim: "Fine with pointing Lab at the approved questions."): the central
    // question band (features/question.ts) with flood's approved CQ-F-a2 / CQ-F-a3 (the Lab face's questions member, by
    // reference); posted claims show as pills under it. Appended; question=0 turns it off.
    ["question", "1"],
    // Plan 031, unit W6 (the owner: "From a Lab page, there should be a Back to the Activity page -- Next Page happens from
    // there."): the "Back to the Activity" control (features/lab-back.ts). Appended last; back=0 turns it off.
    ["back", "1"],
    // Plan 031, unit K (K1; the owner, 2026-12-15, verbatim in the plan's "Iteration 4": "1) Yes", answering "Turn the
    // Lab's tour on by default so its three glosses show?", and the ruling that glosses are first-use notes and tours show
    // captions only; docs/completion/031-K.md): the Lab's page tours (a2p5, a3p2; sims/lab/scripts.ts) play on entering
    // the page, and its three approved glosses (curricula/geo-flood-678/glosses.ts LAB_GLOSSES) show as first-use notes.
    // This lifts plan 024 AP4's "tour=1 stays out of the Lab's profile" for the Lab. Appended last; tour=0 / glosses=0 turn
    // them off. Was: neither in the Lab's profile.
    ["tour", "1"],
    ["glosses", "1"],
  ],
};

export type DefaultsSource = "url" | "build";
export interface DefaultsChoice {
  readonly on: boolean;
  // Where the choice came from: the URL's `defaults=on|off`, or the build-time value.
  readonly source: DefaultsSource;
}

// The URL's `defaults=on|off` wins; any other value (or none) leaves the choice to the build-time value, which is
// on unless it is exactly "off".
export function defaultsChoice(search: string, build: string | undefined): DefaultsChoice {
  const v = new URLSearchParams(search).get(DEFAULTS_PARAM);
  if (v === "on") return { on: true, source: "url" };
  if (v === "off") return { on: false, source: "url" };
  return { on: build !== "off", source: "build" };
}

export interface MergedSearch {
  // The merged query string, with its leading "?" when it has any parameter ("" when none), as location.search.
  readonly search: string;
  readonly on: boolean;
  readonly source: DefaultsSource;
  // The profile's parameters the URL omitted, in the order appended (empty with the profile off).
  readonly added: readonly string[];
}

// Pure. With the profile off, `search` is returned unchanged (byte-identical). With it on, the URL's own text is
// kept as it is and each profile parameter it does not name is appended as `&key=value`.
export function mergeDefaults(search: string, simKey: string | null, choice: DefaultsChoice): MergedSearch {
  if (!choice.on || simKey === null) return { search, on: choice.on, source: choice.source, added: [] };
  const given = new URLSearchParams(search);
  const missing = (DEFAULTS_PROFILE[simKey] ?? []).filter(([k]) => !given.has(k));
  if (missing.length === 0) return { search, on: true, source: choice.source, added: [] };
  const tail = new URLSearchParams(missing.map(([k, v]) => [k, v])).toString();
  const base = search === "" || search === "?" ? "?" : `${search}&`;
  return { search: `${base}${tail}`, on: true, source: choice.source, added: missing.map(([k, v]) => `${k}=${v}`) };
}

// Plan 028, unit OG (plan 028 section 10): the form the opening takes when it shows by default. The modal (form A):
// the owner's later words place the context slides "in the same modal as the initial video and captions" (plan 020,
// "Owner's request: context before each activity", 2026-12-08), every context deck is shown in the modal unless
// `opening=beside` asks otherwise (features/context.ts `deckForm`), and the modal sits over the page whatever its left
// column holds (the notebook, wildfire's thinking box), which form B's place (the thinking region's top) does not
// guarantee. The owner's first answer (docs/completion/C11.md, Q1: "B with A also and a switch to turn on or off") kept
// both forms behind the switch; `opening=beside` still asks for B.
export const OPENING_DEFAULT_FORM = "modal" as const;

// The opening's default form for this page load, or null for none: only with the profile on (`on`: the URL's
// `defaults=on|off`, else the build value; the Playwright build has it off, so a spec meets the opening only when it
// asks for it), and never in a users VIEW (plan 029 DU2b: someone else's record, where a page load must write nothing
// of its own; `viewing`). Which page and whether this record has already dismissed it is features/opening.ts's.
export function openingByDefault(on: boolean, viewing: boolean): typeof OPENING_DEFAULT_FORM | null {
  return on && !viewing ? OPENING_DEFAULT_FORM : null;
}

// The page's merged parameters, set once by main.ts at boot. Until set (unit tests, which pass their own search
// strings), it is the address bar's own, as before DF1. `null` unsets it (tests only).
let merged: string | null = null;
export function setPageSearch(search: string | null): void {
  merged = search;
}
export function pageSearch(): string {
  if (merged !== null) return merged;
  return typeof window === "undefined" ? "" : window.location.search;
}
