/* Dashboard token bridge. Same-origin code may call __dbhApplyTokens.
   A postMessage of {type:"dbh-tokens", vars, replay} does the same.
   Nothing is written to storage or the network. */
(function () {
  "use strict";

  function apply(vars, replay) {
    if (!vars) return;
    var root = document.documentElement;
    Object.keys(vars).forEach(function (key) {
      var value = vars[key];
      if (value == null || value === "") root.style.removeProperty(key);
      else root.style.setProperty(key, value);
    });
    if (replay) replayMotion();
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        if (window.Squircle && typeof window.Squircle.refresh === "function") {
          try { window.Squircle.refresh(); } catch (err) {}
        }
      });
    });
  }

  function replayMotion() {
    var nodes = document.querySelectorAll(".strip, .hint .arr, .poster-title .arr");
    nodes.forEach(function (el) { el.style.animation = "none"; });
    var strip = document.querySelector(".strip");
    if (strip) strip.classList.remove("in");
    void document.body.offsetWidth;
    nodes.forEach(function (el) { el.style.animation = ""; });
  }

  window.__dbhApplyTokens = apply;

  window.addEventListener("message", function (event) {
    if (event.origin !== location.origin) return;
    var data = event.data;
    if (!data || data.type !== "dbh-tokens" || !data.vars) return;
    apply(data.vars, !!data.replay);
  });
})();
