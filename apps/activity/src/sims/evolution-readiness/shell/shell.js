// Plan 022 (K5), unit ER1: our shell is the page of every Evolution Readiness incarnation.
//
// Served as /sim/evolution-readiness/index.html?model=<id>[&seed=<n>]. A classic script, run by
// index.html while the head parses: it reads `?model=`, takes that incarnation's page from
// markup.js (window.ErMarkup) and writes, with document.write, the stylesheets, the page's own
// style, the library (js/vendor.js), our charts (charts.js) and the incarnation's scripts into
// the head; index.html's body then calls `ErShell.writeBody()`, which writes the page's markup.
// Because everything is written while the document is still parsing, each model's
// `window.onload = ->` is assigned before the load event and fires as it did on upstream's
// page (plan 022 section 12's question; the K5 fallback, calling the model's own onload after
// its scripts load, is not used).
//
// What else the shell does in this unit (upstream's pages did it in their includes):
//  - `includes/resize.jade` (11 pages): scale the body to the window, on ready and on resize;
//    reproduced below without its console output. Its bundled full-screen helper is replaced by
//    the browser's Fullscreen API for `dam-plants`'s full-screen button.
//  - a `data-testid` on the library's play, pause and reset buttons (`.toolbar .button > .play`
//    and so on), set when the library builds its toolbar; nothing else about them changes.
//
// `?seed=` is read and kept in `ErShell.seed` only; the seeding itself is ER3's (K9).
(function (window, document) {
  "use strict";

  var params = new URLSearchParams(window.location.search);
  var model = params.get("model");
  var seed = params.get("seed");
  var page = window.ErMarkup.render(model);

  document.title = page.title;
  document.write(page.head);

  // The library's toolbar buttons (`ui/toolbar` in vendor.js: div.button > div.<type>).
  var TOOLBAR_TESTIDS = ["play", "pause", "reset"];

  function tagToolbar(root) {
    if (!root || !root.querySelectorAll) return;
    for (var i = 0; i < TOOLBAR_TESTIDS.length; i++) {
      var type = TOOLBAR_TESTIDS[i];
      var inner = root.querySelectorAll(".toolbar .button > ." + type);
      for (var j = 0; j < inner.length; j++) {
        var button = inner[j].parentNode;
        if (!button.hasAttribute("data-testid")) button.setAttribute("data-testid", type);
      }
    }
  }

  function watchToolbar() {
    tagToolbar(document);
    if (typeof window.MutationObserver !== "function") return;
    new window.MutationObserver(function () { tagToolbar(document); })
      .observe(document.body, { childList: true, subtree: true });
  }

  // includes/resize.jade's sizeContentsToWindow, as upstream wrote it (jQuery from vendor.js).
  function sizeContentsToWindow() {
    var $ = window.jQuery;
    var env = document.getElementById("environment");
    var modelWidth = $("#environment").width() + $("#meta").width();
    var modelHeight = $("#wrapper").height();
    if (modelWidth === 0 || modelHeight === 0 || !env || env.getBoundingClientRect().width === 0) {
      window.setTimeout(sizeContentsToWindow, 200);
      return;
    }
    var smallestRatio = Math.min(window.innerWidth / modelWidth, window.innerHeight / modelHeight);
    $("body").css({ transform: "scale(" + smallestRatio + ")", "transform-origin": "0 0" });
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
    if (page.resize) {
      window.jQuery(sizeContentsToWindow);
      window.jQuery(window).resize(sizeContentsToWindow);
    }
  }

  window.ErShell = { model: page.id, ok: page.ok, seed: seed, writeBody: writeBody };
})(window, document);
