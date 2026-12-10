// Plan 022 (K5), unit ER1: our shell is the page of every Evolution Readiness incarnation.
//
// Served as /sim/evolution-readiness/index.html?model=<id>[&seed=<n>]. A classic script, run by
// index.html while the head parses: it reads `?model=`, takes that incarnation's page from
// markup.js (window.ErMarkup) and writes, with document.write, the stylesheets, the library
// (js/vendor.js), our charts (charts.js) and the incarnation's scripts into the head; index.html's body then calls `ErShell.writeBody()`, which writes the page's markup.
// Because everything is written while the document is still parsing, each model's
// `window.onload = ->` is assigned before the load event and fires as it did on upstream's
// page (plan 022 section 12's question; the K5 fallback, calling the model's own onload after
// its scripts load, is not used).
//
// What else the shell does (upstream's pages did some of it in their includes):
//  - a `data-testid` and a word on every toolbar button the library builds (ui/toolbar in
//    vendor.js: div.toolbar > div.button > div.<kind> or an <img>), set when the library builds
//    its toolbar. ER1 tagged play, pause and reset; ER5 tags every button (`add-<name>`,
//    `remove-<n>`, `info`, `carry`) and appends `span.er-label` with the word markup.js's
//    TOOLBARS gives that button. Nothing else about the buttons changes: no role, no handler.
//  - ER5: fits the page to the window (fitFrame below). This REPLACES upstream's
//    `includes/resize.jade` (`sizeContentsToWindow`, which ER1 reproduced for the 11 pages that
//    included it). That script scaled the body by min(window width / (#environment + #meta
//    width), window height / #wrapper height): it enlarged small pages, and because it did not
//    count the absolutely placed charts it cut six pages off at 1280 x 800 (022-ER1.md). Now every
//    page is laid out by shell.css in one frame, and the frame is scaled DOWN, never up, by
//    min(1, window width / frame width, window height / frame height), and centred. The library
//    reads pointer positions through the field's bounding rectangle, so a scaled frame works.
//  - the browser's Fullscreen API for `dam-plants`'s full-screen button (upstream bundled a
//    helper for it).
//
// `?seed=` is read and kept in `ErShell.seed` only; the seeding itself is ER3's (K9).
// Plan 025, unit RP3: `?replayMode=true` makes the page a replay instance (`ErShell.replayMode`): replay.js installs
// `window.hazbotReplay` and stops the student's own presses, log.js posts nothing, record.js records nothing.
(function (window, document) {
  "use strict";

  var params = new URLSearchParams(window.location.search);
  var model = params.get("model");
  var seed = params.get("seed");
  var replayMode = params.get("replayMode") === "true";
  var page = window.ErMarkup.render(model);

  document.title = page.title;
  document.write(page.head);

  // The library's toolbar buttons (`ui/toolbar` in vendor.js). A button's kind is read from what
  // the library put in it: div.play | div.pause | div.reset | div.info-tool | div.carry-tool, or
  // an <img> (an add button; with the class `no-button`, the remove button of the add button
  // before it).
  var GLYPH_TESTIDS = { play: "play", pause: "pause", reset: "reset", "info-tool": "info", "carry-tool": "carry" };
  var FALLBACK_WORDS = { play: "Play", pause: "Pause", reset: "Reset", info: "Info", carry: "Carry", add: "Add", remove: "Remove" };
  var words = {};
  // The names of the page's add buttons, in order (markup.js TOOLBARS): `add-<name>`, `remove-<name>`.
  var addNames = [];
  (window.ErMarkup.toolbar ? window.ErMarkup.toolbar(page.id) : []).forEach(function (b) {
    words[b.testid] = b.label;
    if (b.testid.indexOf("add-") === 0) addNames.push(b.testid.slice(4));
  });

  function buttonTestid(button, counts) {
    if (button.classList.contains("no-button")) return "remove-" + (addNames[Math.max(1, counts.add) - 1] || Math.max(1, counts.add));
    for (var c = button.firstElementChild; c; c = c.nextElementSibling) {
      if (c.tagName === "IMG") {
        counts.add += 1;
        return "add-" + (addNames[counts.add - 1] || counts.add);
      }
      for (var kind in GLYPH_TESTIDS) {
        if (c.classList.contains(kind)) return GLYPH_TESTIDS[kind];
      }
    }
    return null;
  }

  function tagToolbar(root) {
    if (!root || !root.querySelectorAll) return;
    var bars = root.querySelectorAll(".toolbar");
    for (var i = 0; i < bars.length; i++) {
      var counts = { add: 0 };
      for (var button = bars[i].firstElementChild; button; button = button.nextElementSibling) {
        if (!button.classList.contains("button")) continue;
        var testid = buttonTestid(button, counts);
        if (!testid) continue;
        if (!button.hasAttribute("data-testid")) button.setAttribute("data-testid", testid);
        if (!button.querySelector(":scope > .er-label")) {
          var label = document.createElement("span");
          label.className = "er-label";
          label.textContent = words[testid] || FALLBACK_WORDS[testid.split("-")[0]] || testid;
          button.appendChild(label);
        }
      }
    }
  }

  // Scales the frame down to the window (never up) and centres it. The frame's own size is its
  // layout size (offsetWidth/offsetHeight), which a transform does not change.
  var lastTransform = null;
  function fitFrame() {
    var frame = document.querySelector(".er-frame");
    if (!frame) return;
    var w = frame.offsetWidth;
    var h = frame.offsetHeight;
    var winW = window.innerWidth;
    var winH = window.innerHeight;
    if (!(w > 0 && h > 0 && winW > 0 && winH > 0)) return;
    // Four decimals, rounded down: never a hair too large, and the same text in every engine.
    var scale = Math.floor(Math.min(1, winW / w, winH / h) * 10000) / 10000;
    var dx = Math.max(0, Math.round((winW - w * scale) / 2));
    var transform = "translateX(" + dx + "px) scale(" + scale + ")";
    if (transform === lastTransform) return;
    lastTransform = transform;
    frame.style.transform = transform;
    frame.setAttribute("data-er-scale", String(scale));
  }

  var fitQueued = false;
  function queueFit() {
    if (fitQueued) return;
    fitQueued = true;
    var run = function () { fitQueued = false; fitFrame(); };
    if (typeof window.requestAnimationFrame === "function") window.requestAnimationFrame(run);
    else window.setTimeout(run, 0);
  }

  function watchToolbar() {
    tagToolbar(document);
    if (typeof window.MutationObserver !== "function") return;
    new window.MutationObserver(function () { tagToolbar(document); queueFit(); })
      .observe(document.body, { childList: true, subtree: true });
  }

  function watchSize() {
    fitFrame();
    window.addEventListener("resize", fitFrame);
    window.addEventListener("load", fitFrame);
    var frame = document.querySelector(".er-frame");
    if (frame && typeof window.ResizeObserver === "function") new window.ResizeObserver(queueFit).observe(frame);
    if (document.fonts && document.fonts.ready && typeof document.fonts.ready.then === "function") document.fonts.ready.then(fitFrame);
  }

  function watchFullscreen() {
    var button = document.getElementById("fullscreen-button");
    if (!button) return;
    document.addEventListener("fullscreenchange", function () {
      button.classList.toggle("exit", Boolean(document.fullscreenElement));
    });
    button.addEventListener("click", function () {
      if (!document.fullscreenEnabled) return;
      if (document.fullscreenElement) document.exitFullscreen();
      else document.documentElement.requestFullscreen();
    });
  }

  function writeBody() {
    document.write(page.body);
    if (!page.ok) return;
    watchToolbar();
    watchFullscreen();
    watchSize();
  }

  window.ErShell = { model: page.id, ok: page.ok, seed: seed, replayMode: replayMode, writeBody: writeBody, fit: fitFrame };
})(window, document);
