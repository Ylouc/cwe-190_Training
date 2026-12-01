"use strict";
/* =====================================================================
   Screen carousel — ONE screen at a time: segmented progress bar,
   ← → arrows + keyboard, internal scrolling (no page scroll).
   Generic and reusable by every training step (Étape 0 is a full
   sequence of screens driven by this). Zero dependency.
   ===================================================================== */
(function (root) {
  function create(opts) {
    const el = typeof opts.root === "string" ? document.querySelector(opts.root) : opts.root;
    if (!el) throw new Error("[carousel] root not found");
    const screens = opts.screens || [];
    const st = { i: 0, visited: screens.map((_, k) => k === 0) };
    let api;

    el.classList.add("car");
    el.innerHTML =
      "<div class='car-bar'></div>" +
      "<div class='car-stage'></div>" +
      "<div class='car-nav'>" +
      "  <button class='car-btn car-prev' type='button'>←</button>" +
      "  <span class='car-pos'></span>" +
      "  <button class='car-btn car-next' type='button'>→</button>" +
      "</div>";
    const bar = el.querySelector(".car-bar");
    const stage = el.querySelector(".car-stage");
    const pos = el.querySelector(".car-pos");
    const prevBtn = el.querySelector(".car-prev");
    const nextBtn = el.querySelector(".car-next");

    screens.forEach((s, k) => {
      const b = document.createElement("button");
      b.className = "car-seg";
      b.type = "button";
      b.innerHTML = "<i>" + (s.short != null ? s.short : k + 1) + "</i><em></em>";
      b.addEventListener("click", () => go(k));
      bar.appendChild(b);
    });

    function labelText(s) {
      const l = s && s.label;
      return (typeof l === "function" ? l() : (l || "")) + "";
    }
    function canNext() {
      const s = screens[st.i];
      return !(s && s.canNext && !s.canNext(api));
    }
    function paint() {
      stage.innerHTML = "";
      const s = screens[st.i];
      const panel = document.createElement("div");
      panel.className = "car-screen";
      try { s.build(panel, api); } catch (e) {
        console.error("[carousel] screen build failed:", e);
        panel.innerHTML = "<p class='hint'>" + (e && e.message ? e.message : "…") + "</p>";
      }
      stage.appendChild(panel);

      Array.prototype.forEach.call(bar.children, (b, k) => {
        const em = b.querySelector("em");
        if (em) em.textContent = labelText(screens[k]);
        b.classList.toggle("on", k === st.i);
        b.classList.toggle("done", st.visited[k] && k !== st.i);
        b.disabled = k > st.i && !st.visited[k];
      });
      pos.textContent = (st.i + 1) + " / " + screens.length;
      prevBtn.disabled = st.i === 0;
      nextBtn.disabled = st.i >= screens.length - 1;
    }
    function blocked() {
      if (opts.onBlocked) { try { opts.onBlocked(api); return; } catch (e) {}
      }
      nextBtn.classList.add("shake");
      setTimeout(() => nextBtn.classList.remove("shake"), 420);
    }
    function go(k) {
      if (k < 0 || k >= screens.length || k === st.i) return;
      if (k > st.i) {
        if (!canNext()) { blocked(); return; }                 // comprehension gate
        if (k > st.i + 1 && !st.visited[k]) return;            // no skipping ahead
      }
      const prev = screens[st.i];
      if (prev && prev.onLeave) { try { prev.onLeave(api); } catch (e) {} }
      st.i = k; st.visited[k] = true;
      paint();
      const s = screens[st.i];
      if (s && s.onEnter) { try { s.onEnter(api); } catch (e) {} }
      if (opts.onChange) { try { opts.onChange(st.i, api); } catch (e) {} }
    }

    prevBtn.addEventListener("click", () => go(st.i - 1));
    nextBtn.addEventListener("click", () => go(st.i + 1));
    document.addEventListener("keydown", (e) => {
      if (!api.active()) return;
      const tag = ((e.target && e.target.tagName) || "").toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select") return;
      if (e.key === "ArrowRight" || e.key === "PageDown") { e.preventDefault(); go(st.i + 1); }
      else if (e.key === "ArrowLeft" || e.key === "PageUp") { e.preventDefault(); go(st.i - 1); }
    });

    api = {
      root: el, stage, bar, prevBtn, nextBtn,
      go, next: () => go(st.i + 1), prev: () => go(st.i - 1),
      current: () => st.i,
      count: () => screens.length,
      visited: (k) => !!st.visited[k],
      /* call after a canNext() state change (e.g. question answered) */
      refresh: paint,
      /* language change: rebuild the current screen + segment labels */
      rebuild: paint,
      setLabels: (p, n) => {
        if (p) prevBtn.setAttribute("title", p);
        if (n) nextBtn.setAttribute("title", n);
      },
      active: () => (opts.isActive ? !!opts.isActive() : true)
    };
    api.setLabels(opts.labelPrev, opts.labelNext);
    st.i = -1;
    go(0);
    return api;
  }

  const API = { create };
  root.SPRINT_CAROUSEL = API;
  if (typeof module !== "undefined" && module.exports) module.exports = API;
})(typeof self !== "undefined" ? self : this);
