(function () {
  "use strict";

  var STEPS = [4, 8, 12, 16, 24, 32, 40, 48, 56, 64];
  var LIVE = { radius: "live", space: 4, durIn: 800, durMicro: 200, delay: 50, nudge: 1800, ease: "live" };
  var STORE = "dbh-dashboard-tokens";
  var EASE = {
    smooth: "cubic-bezier(.2,.7,.2,1)",
    out: "cubic-bezier(.16,1,.3,1)",
    standard: "cubic-bezier(.4,0,.2,1)",
    linear: "linear"
  };
  var KEYS = ["--s", "--card-radius", "--r", "--dur-in", "--dur-micro", "--dur-ui", "--dur-link", "--dur-in-delay", "--dur-nudge", "--ease", "--ease-ui"];
  var state = load();

  var frame = document.getElementById("stage");
  var stageWrap = document.getElementById("stage-wrap");

  buildChoices("radius-choices", ["live"].concat(STEPS), function (value) {
    return value === "live" ? "Live" : String(value);
  }, function (value) {
    state.radius = value === "live" ? "live" : Number(value);
    commit({ replay: false });
  }, function () { return state.radius; });

  buildChoices("space-choices", STEPS, function (value) { return String(value); }, function (value) {
    state.space = Number(value);
    commit({ replay: false });
  }, function () { return state.space; });

  bindDuration("dur-in", "durIn");
  bindDuration("dur-micro", "durMicro");
  bindDuration("dur-delay", "delay");
  bindDuration("dur-nudge", "nudge");

  document.getElementById("ease").addEventListener("change", function (event) {
    state.ease = event.target.value;
    commit({ replay: true });
  });

  document.getElementById("reset-tokens").addEventListener("click", function () {
    state = Object.assign({}, LIVE);
    try { localStorage.removeItem(STORE); } catch (err) {}
    paint();
    push({ replay: true });
  });

  document.getElementById("page-choices").addEventListener("click", function (event) {
    var button = event.target.closest("button[data-page]");
    if (!button) return;
    document.querySelectorAll("#page-choices button").forEach(function (el) {
      el.setAttribute("aria-pressed", el === button ? "true" : "false");
    });
    frame.title = "Staging copy of " + (button.getAttribute("data-page") === "staging/index.html" ? "the homepage" : "the " + button.textContent.replace(" case study", "") + " case study");
    frame.src = button.getAttribute("data-page");
  });

  document.getElementById("width-choices").addEventListener("click", function (event) {
    var button = event.target.closest("button[data-width]");
    if (!button) return;
    document.querySelectorAll("#width-choices button").forEach(function (el) {
      el.setAttribute("aria-pressed", el === button ? "true" : "false");
    });
    fitStage(button.getAttribute("data-width"));
  });

  var DEVICE = { desktop: 1440, tablet: 768, mobile: 390 };
  var stageMode = "desktop";
  function fitStage(mode) {
    if (mode) stageMode = mode;
    var target = DEVICE[stageMode] || DEVICE.desktop;
    var host = stageWrap.parentElement;
    var cs = getComputedStyle(host);
    var box = host.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    var height = stageWrap.clientHeight;
    var scale = Math.min(1, box / target);
    stageWrap.style.width = Math.min(box, Math.round(target * scale)) + "px";
    frame.style.width = target + "px";
    frame.style.height = Math.round(height / scale) + "px";
    frame.style.transform = "translateX(-50%) scale(" + scale + ")";
  }
  window.addEventListener("resize", function () { fitStage(); });
  fitStage("desktop");

  frame.addEventListener("load", function () {
    push({ replay: motionChanged(state) });
  });
  if (frame.contentDocument && frame.contentDocument.readyState === "complete") {
    push({ replay: motionChanged(state) });
  }

  paint();
  loadTraffic();
  loadAgents();

  function buildChoices(id, values, label, onPick, current) {
    var root = document.getElementById(id);
    values.forEach(function (value) {
      var button = document.createElement("button");
      button.type = "button";
      button.textContent = label(value);
      button.setAttribute("data-value", String(value));
      button.addEventListener("click", function () { onPick(value); });
      root.appendChild(button);
    });
    root._current = current;
  }

  function bindDuration(id, key) {
    var input = document.getElementById(id);
    var timer = 0;
    function apply() {
      var next = snap8(input.value, key === "delay");
      if (next == null) return;
      input.value = String(next);
      state[key] = next;
      commit({ replay: true });
    }
    input.addEventListener("input", function () {
      window.clearTimeout(timer);
      timer = window.setTimeout(apply, 400);
    });
    input.addEventListener("change", function () {
      window.clearTimeout(timer);
      apply();
    });
  }

  function snap8(value, keepLiveDelay) {
    var n = Math.round(Number(value));
    if (!isFinite(n)) return null;
    if (keepLiveDelay && n === 50) return 50;
    n = Math.round(n / 8) * 8;
    if (n < 0) n = 0;
    if (n > 4000) n = 4000;
    return n;
  }

  function commit(opts) {
    try { localStorage.setItem(STORE, JSON.stringify(state)); } catch (err) {}
    paint();
    push(opts);
  }

  function paint() {
    press("radius-choices", state.radius);
    press("space-choices", state.space);
    document.getElementById("dur-in").value = state.durIn;
    document.getElementById("dur-micro").value = state.durMicro;
    document.getElementById("dur-delay").value = state.delay;
    document.getElementById("dur-nudge").value = state.nudge;
    document.getElementById("ease").value = state.ease;
    var live = same(state, LIVE);
    document.getElementById("token-state").textContent = live
      ? "Live values"
      : "Edited. Saved in this browser only.";
  }

  function press(id, value) {
    document.querySelectorAll("#" + id + " button").forEach(function (button) {
      button.setAttribute("aria-pressed", button.getAttribute("data-value") === String(value) ? "true" : "false");
    });
  }

  function push(opts) {
    var win = frame.contentWindow;
    if (!win) return;
    var vars = varsFor(state);
    var replay = !!(opts && opts.replay);
    try {
      if (typeof win.__dbhApplyTokens === "function") {
        win.__dbhApplyTokens(vars, replay);
        return;
      }
    } catch (err) {}
    try {
      var root = frame.contentDocument && frame.contentDocument.documentElement;
      if (root) {
        KEYS.forEach(function (key) {
          if (!vars[key]) root.style.removeProperty(key);
          else root.style.setProperty(key, vars[key]);
        });
      }
    } catch (err) {}
    win.postMessage({ type: "dbh-tokens", vars: vars, replay: replay }, location.origin);
  }

  function varsFor(current) {
    var set = {};
    if (current.space !== LIVE.space) set["--s"] = String(current.space);
    if (current.radius !== "live") {
      set["--card-radius"] = current.radius + "px";
      set["--r"] = current.radius + "px";
    }
    if (current.durIn !== LIVE.durIn) set["--dur-in"] = current.durIn + "ms";
    if (current.durMicro !== LIVE.durMicro) {
      var micro = current.durMicro + "ms";
      set["--dur-micro"] = micro;
      set["--dur-ui"] = micro;
      set["--dur-link"] = micro;
    }
    if (current.delay !== LIVE.delay) set["--dur-in-delay"] = current.delay + "ms";
    if (current.nudge !== LIVE.nudge) set["--dur-nudge"] = current.nudge + "ms";
    if (current.ease !== "live" && EASE[current.ease]) {
      set["--ease"] = EASE[current.ease];
      set["--ease-ui"] = EASE[current.ease];
    }
    var out = {};
    KEYS.forEach(function (key) { out[key] = set[key] || ""; });
    return out;
  }

  function motionChanged(current) {
    return current.durIn !== LIVE.durIn || current.durMicro !== LIVE.durMicro || current.delay !== LIVE.delay || current.nudge !== LIVE.nudge || current.ease !== "live";
  }

  function load() {
    var saved = null;
    try { saved = JSON.parse(localStorage.getItem(STORE) || "null"); } catch (err) { saved = null; }
    var next = Object.assign({}, LIVE);
    if (!saved || typeof saved !== "object") return next;
    if (saved.radius === "live" || STEPS.indexOf(Number(saved.radius)) !== -1) {
      next.radius = saved.radius === "live" ? "live" : Number(saved.radius);
    }
    if (STEPS.indexOf(Number(saved.space)) !== -1) next.space = Number(saved.space);
    ["durIn", "durMicro", "nudge"].forEach(function (key) {
      var n = snap8(saved[key], false);
      if (n != null) next[key] = n;
    });
    var delay = Number(saved.delay);
    if (delay === 50) next.delay = 50;
    else {
      var snapped = snap8(delay, false);
      if (snapped != null && snapped === delay) next.delay = delay;
    }
    if (saved.ease === "live" || EASE[saved.ease]) next.ease = saved.ease;
    return next;
  }

  function same(a, b) {
    return a.radius === b.radius && a.space === b.space && a.durIn === b.durIn && a.durMicro === b.durMicro && a.delay === b.delay && a.nudge === b.nudge && a.ease === b.ease;
  }

  function loadTraffic() {
    var panel = document.getElementById("traffic-panel");
    panel.innerHTML = "<p class=\"empty\">Loading page visits.</p>";
    fetch("data/traffic.json", { headers: { Accept: "application/json" } })
      .then(function (response) {
        if (!response.ok) throw new Error("missing");
        return response.json();
      })
      .then(function (data) { renderTraffic(panel, data, "data/traffic.json"); })
      .catch(function () { renderTraffic(panel, null, ""); });
  }

  function renderTraffic(panel, data, via) {
    if (!data || data.pageviews == null && !(data.top_pages && data.top_pages.length)) {
      panel.innerHTML = "<p class=\"empty\">No page visits in this file yet.</p>";
      return;
    }
    var sessions = sessionCount(data);
    var html = "";
    html += "<div class=\"week-head\"><p class=\"kicker\">Most recent full week</p><p>" + esc(rangeText(data.range)) + "</p></div>";
    html += "<p class=\"big\">" + esc(visitPhrase(data.pageviews)) + "</p>";
    if (sessions != null) html += "<p class=\"meta\">" + esc(sessionPhrase(sessions)) + "</p>";
    html += pagesBlock("Top pages", data.top_pages);
    if (data.previous && data.previous.pageviews != null) {
      var prevSessions = sessionCount(data.previous);
      html += "<div class=\"previous\">";
      html += "<div class=\"week-head\"><p class=\"kicker\">Previous week</p><p>" + esc(rangeText(data.previous.range)) + "</p></div>";
      html += "<p class=\"meta\">" + esc(visitPhrase(data.previous.pageviews)) + (prevSessions != null ? " · " + esc(sessionPhrase(prevSessions)) : "") + "</p>";
      html += pagesBlock("Previous top pages", data.previous.top_pages);
      html += "</div>";
    }
    html += "<p class=\"source\">Read from " + esc(via) + ".</p>";
    panel.innerHTML = html;
  }

  function pagesBlock(title, pages) {
    if (!pages || !pages.length) return "<p class=\"meta\">" + esc(title) + ": none listed.</p>";
    var max = pages.reduce(function (n, row) { return Math.max(n, Number(row.views) || 0); }, 1);
    var html = "<p class=\"kicker\" style=\"margin-top:24px\">" + esc(title) + "</p><ul class=\"paths\">";
    pages.forEach(function (row) {
      var views = Number(row.views) || 0;
      var width = Math.max(4, Math.round((views / max) * 100));
      html += "<li><div><p class=\"path\">" + esc(row.path) + "</p><div class=\"bar\"><i style=\"width:" + width + "%\"></i></div></div><p>" + esc(visitPhrase(views)) + "</p></li>";
    });
    html += "</ul>";
    return html;
  }

  function sessionCount(block) {
    if (!block) return null;
    if (block.sessions_approx != null && block.sessions_approx !== "") return Number(block.sessions_approx);
    if (block.visitors != null && block.visitors !== "") return Number(block.visitors);
    return null;
  }

  function visitPhrase(n) {
    n = Number(n) || 0;
    return n === 1 ? "1 page visit" : n + " page visits";
  }

  function sessionPhrase(n) {
    n = Number(n) || 0;
    return n === 1 ? "~ 1 session" : "~ " + n + " sessions";
  }

  function rangeText(range) {
    if (!range || !range.start) return "";
    return fmt(range.start) + " to " + fmt(range.end);
  }

  function fmt(iso) {
    var parts = String(iso).split("-");
    var months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    var month = months[Number(parts[1]) - 1] || "";
    return Number(parts[2]) + " " + month + " " + parts[0];
  }

  function loadAgents() {
    var panel = document.getElementById("agent-panel");
    fetch("data/agents.json")
      .then(function (response) { if (!response.ok) throw new Error("missing"); return response.json(); })
      .then(function (data) { renderAgents(panel, data); })
      .catch(function () {
        panel.innerHTML = "<p class=\"empty\">No agent file yet.</p>";
      });
  }

  function renderAgents(panel, data) {
    var list = data && data.agents ? data.agents : (Array.isArray(data) ? data : []);
    if (!list.length) {
      panel.innerHTML = "<p class=\"empty\">No agents listed yet.</p>";
      return;
    }
    var html = "";
    if (data.note) html += "<p class=\"agent-note\">" + esc(data.note) + "</p>";
    html += "<ul class=\"agents\">";
    list.forEach(function (agent) {
      html += "<li><div><h3>" + esc(agent.name) + "</h3><p class=\"role\">" + esc(agent.role) + "</p>";
      if (data.placeholder) html += "<p class=\"tag\">Placeholder</p>";
      html += "</div><p>" + esc(agent.lastTask) + "</p><div><p>" + esc(agent.status) + "</p><p class=\"when\">" + esc(when(agent.updated)) + "</p></div></li>";
    });
    html += "</ul>";
    panel.innerHTML = html;
  }

  function when(iso) {
    if (!iso) return "";
    var date = new Date(iso);
    if (isNaN(date.getTime())) return String(iso);
    var months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    var hh = String(date.getUTCHours()).padStart(2, "0");
    var mm = String(date.getUTCMinutes()).padStart(2, "0");
    return date.getUTCDate() + " " + months[date.getUTCMonth()] + " " + date.getUTCFullYear() + ", " + hh + ":" + mm + " UTC";
  }

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[ch];
    });
  }
})();
