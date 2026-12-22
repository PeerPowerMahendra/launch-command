/* Floating version switcher. The pill offers V4 (static Netlify build) and
   V5 (Next.js SaaS on its own site). V2/V3 are hidden but still reachable at
   /index.html and /v3/. Self-styling, no deps. */
(function () {
  "use strict";

  // Local dev keeps the round-trip on localhost; deployed points at Vercel.
  var isLocal = location.hostname === "localhost" || location.hostname === "127.0.0.1";
  var V5_URL = isLocal ? "http://localhost:3005/" : "https://launch-command-v5.vercel.app/";
  var onV4 = location.pathname.indexOf("/v4") === 0;

  var style = document.createElement("style");
  style.textContent =
    ".lc-version-pill{position:fixed;top:14px;right:14px;z-index:99999;display:flex;align-items:center;" +
    "gap:2px;padding:3px;border-radius:999px;background:rgba(16,20,28,.92);border:1px solid rgba(255,255,255,.14);" +
    "box-shadow:0 4px 18px rgba(0,0,0,.35);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);" +
    "font-family:'IBM Plex Mono',monospace;font-size:10px;letter-spacing:.12em;text-transform:uppercase;}" +
    ".lc-version-pill a{display:block;padding:5px 12px;border-radius:999px;text-decoration:none;" +
    "color:rgba(237,241,250,.55);transition:color .15s ease,background .15s ease;}" +
    ".lc-version-pill a:hover{color:#EDF1FA;}" +
    ".lc-version-pill a.on{background:#5B7CFF;color:#fff;}" +
    "@media (max-width:900px){.lc-version-pill{top:auto;bottom:14px;right:14px;}}";

  var pill = document.createElement("nav");
  pill.className = "lc-version-pill";
  pill.setAttribute("aria-label", "Version switcher");
  pill.innerHTML =
    '<a href="/v4/" class="' + (onV4 ? "on" : "") + '" title="v4 · latest design">V4</a>' +
    '<a href="' + V5_URL + '" title="v5 · Next.js SaaS">V5</a>';

  function mount() {
    document.head.appendChild(style);
    document.body.appendChild(pill);
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mount);
  } else {
    mount();
  }
})();
