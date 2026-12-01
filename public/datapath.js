"use strict";
/* =====================================================================
   The data path — ONE horizontal schema of the machine:
   CSV → calculation → register → block → neighbour.
   The path bar IS the progress: stations zoom one at a time.
   Zero dependency. Shared by Étape 0 (and later steps, as the mental
   model: "where does the bound live?").
   ===================================================================== */
(function (root) {

  /* ---- tiny SVG sparkline (used for the wrap sawtooth) ---- */
  function sparkline(svgEl, ys, opts) {
    if (!svgEl || !ys || !ys.length) return;
    opts = opts || {};
    const W = 100, H = 34, PAD = 3;
    let min = opts.min, max = opts.max;
    if (min == null || max == null) {
      min = Math.min.apply(null, ys); max = Math.max.apply(null, ys);
      if (min === max) { min -= 1; max += 1; }
    }
    const x = (k) => (ys.length === 1 ? W / 2 : k * W / (ys.length - 1));
    const y = (v) => PAD + (H - 2 * PAD) * (1 - (v - min) / (max - min));
    const pts = ys.map((v, k) => x(k).toFixed(2) + "," + y(v).toFixed(2)).join(" ");
    let html =
      "<line x1='0' y1='" + y(0).toFixed(2) + "' x2='" + W + "' y2='" + y(0).toFixed(2) + "' class='sp-zero'/>" +
      "<polyline points='" + pts + "' class='sp-line'/>";
    if (opts.mark != null && opts.mark >= 0 && opts.mark < ys.length) {
      const mx = x(opts.mark), my = y(ys[opts.mark]);
      html += "<line x1='" + mx.toFixed(2) + "' y1='0' x2='" + mx.toFixed(2) + "' y2='" + H + "' class='sp-mark'/>";
      html += "<circle cx='" + mx.toFixed(2) + "' cy='" + my.toFixed(2) + "' r='1.6' class='sp-dot'/>";
    }
    if (opts.mark2 != null && opts.mark2 >= 0 && opts.mark2 < ys.length) {
      const bx = x(opts.mark2);
      html += "<line x1='" + bx.toFixed(2) + "' y1='0' x2='" + bx.toFixed(2) + "' y2='" + H + "' class='sp-bet'/>";
    }
    svgEl.setAttribute("viewBox", "0 0 " + W + " " + H);
    svgEl.setAttribute("preserveAspectRatio", "none");
    svgEl.innerHTML = html;
  }

  /* ---- the path component ---- */
  function create(opts) {
    const el = typeof opts.root === "string" ? document.querySelector(opts.root) : opts.root;
    if (!el) throw new Error("[datapath] root not found");
    const S = opts.stations || [];
    const seen = S.map((_, k) => k === 0);
    let i = 0, api;

    el.classList.add("dpath");
    el.innerHTML =
      "<div class='dpath-bar'></div>" +
      "<div class='dpath-zoom'>" +
      "  <button class='dside dprev' type='button'></button>" +
      "  <div class='dzoom'></div>" +
      "  <button class='dside dnext' type='button'></button>" +
      "</div>";
    const bar = el.querySelector(".dpath-bar");
    const zoom = el.querySelector(".dzoom");
    const prev = el.querySelector(".dprev");
    const next = el.querySelector(".dnext");

    const name = (s) => (typeof s.name === "function" ? s.name() : (s.name || "")) + "";
    const tag = (s) => (typeof s.tag === "function" ? s.tag() : (s.tag || "")) + "";

    S.forEach((s, k) => {
      const b = document.createElement("button");
      b.className = "dstation";
      b.type = "button";
      b.innerHTML = "<i>" + (s.num != null ? s.num : k + 1) + "</i><span class='dst-txt'><em></em><small></small></span>";
      b.addEventListener("click", () => go(k));
      bar.appendChild(b);
    });

    function paint() {
      /* the path bar = the progress bar */
      Array.prototype.forEach.call(bar.children, (b, k) => {
        const s = S[k];
        const em = b.querySelector("em"), sm = b.querySelector("small");
        if (em) em.textContent = name(s);
        if (sm) sm.textContent = tag(s);
        b.classList.toggle("on", k === i);
        b.classList.toggle("done", seen[k] && k !== i);
      });
      /* the zoom = one station enlarged, its neighbours stay clickable */
      zoom.innerHTML = "";
      const panel = document.createElement("div");
      panel.className = "dfig";
      try { S[i].build(panel, api); } catch (e) {
        console.error("[datapath] station build failed:", e);
        panel.innerHTML = "<p class='hint'>" + (e && e.message ? e.message : "…") + "</p>";
      }
      zoom.appendChild(panel);

      if (i > 0) {
        prev.disabled = false;
        prev.innerHTML = "← <em>" + name(S[i - 1]) + "</em>";
        prev.style.visibility = "visible";
      } else { prev.innerHTML = ""; prev.disabled = true; prev.style.visibility = "hidden"; }
      if (i < S.length - 1) {
        next.disabled = false;
        next.innerHTML = "<em>" + name(S[i + 1]) + "</em> →";
        next.style.visibility = "visible";
      } else { next.innerHTML = ""; next.disabled = true; next.style.visibility = "hidden"; }
    }
    function go(k) {
      if (k < 0 || k >= S.length || k === i) return;
      i = k; seen[k] = true;
      paint();
      if (opts.onStation) { try { opts.onStation(i, api); } catch (e) {} }
    }

    prev.addEventListener("click", () => go(i - 1));
    next.addEventListener("click", () => go(i + 1));
    document.addEventListener("keydown", (e) => {
      if (!api.active()) return;
      const tg = ((e.target && e.target.tagName) || "").toLowerCase();
      if (tg === "input" || tg === "textarea" || tg === "select") return;
      if (e.key === "ArrowRight") { e.preventDefault(); go(i + 1); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); go(i - 1); }
    });

    api = {
      root: el, bar, zoom,
      go, next: () => go(i + 1), prev: () => go(i - 1),
      current: () => i, count: () => S.length,
      rebuild: paint,
      sparkline,
      active: () => (opts.isActive ? !!opts.isActive() : true)
    };
    paint();
    return api;
  }

  const API = { create, sparkline };
  root.SPRINT_DATAPATH = API;
  if (typeof module !== "undefined" && module.exports) module.exports = API;
})(typeof self !== "undefined" ? self : this);
