// Plan 022 (K8), unit ER2: the shell logs every Evolution Readiness incarnation with one vocabulary.
//
// A classic script, loaded by index.html after the page's markup (so after js/vendor.js, charts.js
// and the incarnation's scripts). It defines `window.ErLog` and, on a page whose model is known,
// installs one logger. Events are posted as LARA `log {action, data}` through the iframe-phone
// endpoint the library already opens (`iframePhone.getIFrameEndpoint()` is a singleton; the
// library's `ui/interactive` initialises it; a post before the handshake is queued by iframe-phone
// and sent on it). This file never initialises the endpoint itself.
//
// The vocabulary is contracts' ER_EVENTS (packages/contracts/src/sims/evolution-readiness.ts, where
// each event's data is listed). Sources:
//  - the library's DOM events, dispatched on `document`: environment-start, -stop, -reset,
//    agent-added, user-removed-agents. environment-step, season-changed and agent-eaten are never
//    logged (nothing per step, per offspring or per pointer move; births, deaths and a model's
//    silent top-ups are state, read in ER3 through the state hook);
//  - the student's presses: a press is a trusted input event (click, mousedown, mouseup,
//    touchstart, touchend, keydown) that is not dispatched while another press's event is (its
//    `eventPhase` is not NONE). An event a script dispatches outside a press (the library's
//    `Interactive.play()` answering the host's `play`) is not a press; an event dispatched inside a
//    press (a model clicking a radio on reset) belongs to that press. A control's `change` is
//    logged only when the student's last press was on that control (see onChange).
//    Everything the library and the models do synchronously while a press is dispatched is that
//    press's: an environment-stop inside a press is `ModelStopped {by: "student"}`, outside one
//    `{by: "model"}`; agent-added inside the press of an add button (or a click on the field in an
//    add button's mode) is `OrganismsAdded`, and outside such a press nothing;
//  - the model's message boxes (helpers.showMessage writes `div.message-box`), seen by a
//    MutationObserver: `MessageShown`.
//
// `create(options)` makes a logger without installing it, for shell/log.test.ts (jsdom, synthetic
// events: `acceptSynthetic: true` lets an untrusted event that is not inside another stand for a
// trusted press).
(function (root) {
  "use strict";

  // `build` (plan 022 K10): "er/<pin sha, 7>+<patch count>+<shell version>". shell/log.test.ts holds
  // the pin to upstream.lock.json and the count to patches/evolution-readiness/; a unit that adds a
  // patch changes PATCH_COUNT here.
  var PIN = "867018e";
  var PATCH_COUNT = 4; // ER6 added 0002, ER7 0003 (was 1); 0004 (the rabbit models' arrow press, 2026-12-10, at the owner's word) made it 4 (was 3); the fixtures captured before it keep "+1": they are records, compared with nothing live
  var SHELL_VERSION = "022-ER2";
  var BUILD = "er/" + PIN + "+" + PATCH_COUNT + "+" + SHELL_VERSION;

  var PRESS_TYPES = ["click", "mousedown", "mouseup", "touchstart", "touchend", "keydown", "change"];
  var ENV = {
    start: "environment-start",
    stop: "environment-stop",
    reset: "environment-reset",
    added: "agent-added",
    removed: "user-removed-agents"
  };

  function speciesName(species) {
    return species && typeof species.speciesName === "string" ? species.speciesName : null;
  }

  function point(loc) {
    return loc ? { x: Math.round(loc.x), y: Math.round(loc.y) } : null;
  }

  // An agent's properties as plain data: strings, booleans, finite numbers, null.
  function plainProperties(props) {
    var out = {};
    if (!props) return out;
    Object.keys(props).forEach(function (k) {
      var v = props[k];
      if (v === null || typeof v === "string" || typeof v === "boolean") out[k] = v;
      else if (typeof v === "number") out[k] = isFinite(v) ? v : null;
    });
    return out;
  }

  // The words of a message box, without its Ok button; a <br> is a line break.
  function messageText(box) {
    var copy = box.cloneNode(true);
    var buttons = copy.querySelectorAll(".button");
    for (var i = 0; i < buttons.length; i++) buttons[i].parentNode.removeChild(buttons[i]);
    var brs = copy.querySelectorAll("br");
    for (var j = 0; j < brs.length; j++) brs[j].parentNode.replaceChild(copy.ownerDocument.createTextNode("\n"), brs[j]);
    return copy.textContent.trim();
  }

  function seedOf(raw) {
    if (raw == null || !/^\d{1,10}$/.test(String(raw))) return null;
    var n = Number(raw);
    return n <= 4294967295 ? n : null;
  }

  function closest(el, selector) {
    while (el && el.nodeType === 1) {
      if (el.matches(selector)) return el;
      el = el.parentElement;
    }
    return null;
  }

  // The library's add buttons (ui/add-organism-button: div.button with an <img>, not a remove button), in toolbar order.
  function addButtons(doc) {
    var all = doc.querySelectorAll(".toolbar > .button");
    var out = [];
    for (var i = 0; i < all.length; i++) {
      var b = all[i];
      if (b.classList.contains("no-button")) continue;
      for (var c = b.firstElementChild; c; c = c.nextElementSibling) {
        if (c.tagName === "IMG") {
          out.push(b);
          break;
        }
      }
    }
    return out;
  }

  function toolOf(state) {
    if (state === "info-tool") return "info";
    if (state === "carry-tool") return "carry";
    return "none";
  }

  // options: {window, post(action, data), getEnv() -> the model's Environment or null, model, seed,
  //           acceptSynthetic}
  function create(options) {
    var win = options.window;
    var doc = win.document;
    var post = options.post;
    var getEnv = options.getEnv || function () { return win.model && win.model.env ? win.model.env : null; };
    var acceptSynthetic = Boolean(options.acceptSynthetic);

    var running = false;
    var press = null;
    var carrying = null;
    var lastPressTarget = null;
    var speedKnown = null;
    var observer = null;
    var loadedSent = false;
    var listeners = [];

    function log(action, data) {
      post(action, data || {});
    }

    function listen(target, type, fn, capture) {
      target.addEventListener(type, fn, capture);
      listeners.push([target, type, fn, capture]);
    }

    function envState(env) {
      return env && typeof env.currentState === "string" ? env.currentState : null;
    }

    function speedSlider() {
      return doc.getElementById("speed-slider");
    }

    // ---- presses ---------------------------------------------------------------------------------

    function addButtonIndex(button) {
      var list = addButtons(doc);
      var i = list.indexOf(button);
      return i < 0 ? null : "add-" + (i + 1);
    }

    function openPress(e) {
      var env = getEnv();
      // The speed slider's value as the press finds it, the first time there is one (the library builds it in the
      // model's window.onload, which may come after ModelLoaded).
      var slider = speedSlider();
      if (slider && speedKnown === null) speedKnown = slider.value;
      var target = e.target && e.target.nodeType === 1 ? e.target : null;
      var toolbarButton = target ? closest(target, ".toolbar > .button") : null;
      press = {
        event: e,
        type: e.type,
        state: envState(env),
        addButton: e.type === "click" && toolbarButton ? addButtonIndex(toolbarButton) : null,
        modalButton: e.type === "click" && envState(env) === "Add Agents" ? addButtonIndex(doc.querySelector(".toolbar > .button.modal-active")) : null,
        added: []
      };
      if (!target) return;
      if (e.type === "click") {
        var message = closest(target, ".message-box .button");
        if (message) log("MessageClosed", {});
        var control = closest(target, 'button[data-testid], [role="button"][data-testid]');
        if (control && !closest(control, ".toolbar")) {
          var label = control.getAttribute("aria-label") || control.textContent.trim();
          log("ControlChanged", { id: control.getAttribute("data-testid"), value: label });
        }
      }
    }

    // A control's `change` is the browser's answer to a press, not a press: the browser fires it, trusted, even when
    // a script clicked the control (a model clicks a radio on reset). It is the student's only when the student's
    // last press was on that control (or, for a radio, on one of its group: the arrow keys move the choice).
    function onChange(e) {
      var input = e.target && e.target.nodeType === 1 ? closest(e.target, "input[data-testid], select[data-testid]") : null;
      var last = lastPressTarget;
      if (!input || !last || last.nodeType !== 1) return;
      var label = closest(last, "label");
      var same = input === last || input.contains(last) || (label !== null && label.control === input);
      var group = input.type === "radio" && input.name && last.name === input.name;
      if (!same && !group) return;
      var id = input.getAttribute("data-testid");
      if (input.type === "radio") {
        if (input.checked) log("ControlChanged", { id: id, value: true });
      } else if (input.type === "checkbox") {
        log("ControlChanged", { id: id, value: input.checked });
      } else {
        log("ControlChanged", { id: id, value: input.value });
      }
    }

    function closePress() {
      var p = press;
      press = null;
      if (!p) return;
      var env = getEnv();
      var e = p.event;
      // Agents the student added: a scatter button's press, or a click on the field in an add button's mode.
      var button = p.addButton || (typeof e.envX === "number" && p.state === "Add Agents" ? p.modalButton : null);
      if (button && p.added.length > 0) {
        var bySpecies = [];
        var counts = {};
        p.added.forEach(function (name) {
          if (!Object.prototype.hasOwnProperty.call(counts, name)) {
            counts[name] = 0;
            bySpecies.push(name);
          }
          counts[name] += 1;
        });
        bySpecies.forEach(function (name) {
          log("OrganismsAdded", { species: name, count: counts[name], button: button });
        });
      }
      if (env) {
        // The info tool on an organism: the library's own hit test, at the point it computed (envX, envY).
        if ((p.type === "click" || p.type === "touchstart") && p.state === "info-tool" && typeof e.envX === "number" && typeof env.getAgentAt === "function") {
          var agent = env.getAgentAt(e.envX, e.envY);
          if (agent) {
            log("AgentInspected", {
              species: speciesName(agent.species),
              properties: plainProperties(typeof agent.getAllProperties === "function" ? agent.getAllProperties() : null)
            });
          }
        }
        // The carry tool: picked up on a press, dropped on a later one.
        if ((p.type === "mousedown" || p.type === "touchstart") && p.state === "carry-tool" && env.carriedAgent && !carrying) {
          carrying = { agent: env.carriedAgent, from: point(env._agentOrigin || env.carriedAgent.getLocation()) };
        } else if ((p.type === "mouseup" || p.type === "touchend") && carrying && !env.carriedAgent) {
          log("AgentCarried", { species: speciesName(carrying.agent.species), from: carrying.from, to: point(carrying.agent.getLocation()) });
          carrying = null;
        }
        var before = toolOf(p.state);
        var after = toolOf(envState(env));
        if (before !== after) log("ToolSelected", { tool: after });
      }
      // The speed slider (ui/ppslider sets its hidden input on release, through jQuery, which fires no native event).
      var slider = speedSlider();
      if (slider && speedKnown !== null && slider.value !== speedKnown) {
        speedKnown = slider.value;
        var n = Number(slider.value);
        log("ControlChanged", { id: "speed-slider", value: isFinite(n) ? n : slider.value });
      }
    }

    function onCapture(e) {
      // The press's own event, or any event dispatched while the press's event is still being dispatched (a script's
      // click inside a handler, and the trusted `change` that click makes the browser fire): it belongs to the press.
      if (press && (e === press.event || press.event.eventPhase !== 0)) return;
      // Otherwise whatever press was open has ended (its dispatch is over; a handler may have stopped its propagation).
      if (press) closePress();
      // Dispatched by a script outside any press: no press (unless a test lets it stand for one).
      if (e.isTrusted !== true && !acceptSynthetic) return;
      if (e.type === "change") return onChange(e);
      lastPressTarget = e.target;
      openPress(e);
      var opened = press;
      win.setTimeout(function () {
        if (press === opened) closePress();
      }, 0);
    }

    function onBubble(e) {
      if (press && e === press.event) closePress();
    }

    // ---- the library's events ----------------------------------------------------------------------

    function onStart() {
      if (running) return;
      running = true;
      log("ModelStarted", {});
    }

    function onStop() {
      if (!running) return;
      running = false;
      log("ModelStopped", { by: press ? "student" : "model" });
    }

    function onReset() {
      running = false;
      carrying = null;
      log("ModelReset", {});
    }

    function onAdded(e) {
      if (!press) return;
      var agent = e.detail && e.detail.agent;
      press.added.push(speciesName(agent && agent.species));
    }

    function onRemoved(e) {
      log("OrganismsRemoved", { species: speciesName(e.detail && e.detail.species) });
    }

    function watchMessages() {
      if (typeof win.MutationObserver !== "function" || !doc.body) return;
      observer = new win.MutationObserver(function (records) {
        records.forEach(function (r) {
          for (var i = 0; i < r.addedNodes.length; i++) {
            var node = r.addedNodes[i];
            if (node.nodeType === 1 && node.classList.contains("message-box")) log("MessageShown", { text: messageText(node) });
          }
        });
      });
      observer.observe(doc.body, { childList: true, subtree: true });
    }

    function loaded() {
      if (loadedSent) return;
      loadedSent = true;
      var slider = speedSlider();
      speedKnown = slider ? slider.value : null;
      log("ModelLoaded", { model: options.model, seed: seedOf(options.seed), build: BUILD });
    }

    // Posts ModelLoaded once the model's environment exists (the models build it in their window.onload,
    // after their images preload), checking every 100 ms for at most 60 s.
    function whenLoaded() {
      var tries = 0;
      (function check() {
        if (loadedSent) return;
        if (getEnv()) return loaded();
        if (++tries <= 600) win.setTimeout(check, 100);
      })();
    }

    function attach() {
      PRESS_TYPES.forEach(function (type) {
        listen(win, type, onCapture, true);
        listen(win, type, onBubble, false);
      });
      listen(doc, ENV.start, onStart, false);
      listen(doc, ENV.stop, onStop, false);
      listen(doc, ENV.reset, onReset, false);
      listen(doc, ENV.added, onAdded, false);
      listen(doc, ENV.removed, onRemoved, false);
      watchMessages();
    }

    function detach() {
      listeners.forEach(function (l) { l[0].removeEventListener(l[1], l[2], l[3]); });
      listeners = [];
      if (observer) observer.disconnect();
      observer = null;
    }

    return { attach: attach, detach: detach, loaded: loaded, whenLoaded: whenLoaded };
  }

  // The page's logger: only on a page whose model is known (the shell wrote the library), through the
  // library's iframe-phone endpoint.
  function install(win) {
    var shell = win.ErShell;
    if (!shell || !shell.ok || !win.iframePhone || typeof win.iframePhone.getIFrameEndpoint !== "function") return null;
    var endpoint = win.iframePhone.getIFrameEndpoint();
    var logger = create({
      window: win,
      model: shell.model,
      seed: shell.seed,
      post: function (action, data) { endpoint.post("log", { action: action, data: data }); }
    });
    logger.attach();
    logger.whenLoaded();
    return logger;
  }

  root.ErLog = { BUILD: BUILD, PIN: PIN, PATCH_COUNT: PATCH_COUNT, SHELL_VERSION: SHELL_VERSION, create: create, install: install };
  if (root.document && root.ErShell) root.ErLog.logger = install(root);
})(window);
