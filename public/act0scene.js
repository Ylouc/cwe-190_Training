"use strict";
/* =====================================================================
   Étape 0 v5 — LAB 01 « La ligne de trop »

   One bug, one chain, one object. The memory band is drawn to scale:
   one row = 100,000 bytes. The allocated buffer is 32,704 bytes wide
   (32.704 % of the band); the neighbour is the remaining 67,296.

   Three guided beats, one action each:
     1 · THE COUNT  — what does malloc receive? (32,704)
     2 · THE WALL   — drag/write the 100,000-byte row; it spills
     3 · THE CHAIN  — which number stops the loop? (count, not total)

   Numbers verified by test/lab.test.js (42,949 fit; 42,950 is one too
   many; uint32 keeps 32,704; one row overflows by 67,296; the gap
   between wanted and allocated is exactly 2^32).
   Test hooks (smoke only): window.ACT0SCENE._test
   ===================================================================== */
(function () {
  const A = window.APP, $ = A.$, t = A.t, CL = window.SPRINT_CODE;
  const pick = (x) => CL.gloss(A.pick(x));
  const I = window.SPRINT_I18N;
  const C = window.SPRINT_CONTENT;
  const LAB = C.LAB;
  const S = LAB.scenario;
  const DUR = 1200;                       // write animation (ms)

  let host = null, top = null, rail = null, stage = null;
  let writeTimer = null;

  const st = {
    step: 0,                              // 0 count · 1 wall · 2 chain
    a1: null, a1ok: false, tries1: 0,
    writing: false, written: false,
    a3: null, a3ok: false, tries3: 0
  };

  /* ---------------- utils ---------------- */
  function esc(s) {
    const g = window.SPRINT_CODE ? window.SPRINT_CODE.gloss(s) : s;
    return String(g == null ? "" : g).replace(/[&<>"']/g, c => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[c]));
  }
  function nfmt(n) {
    const s = Number(n).toLocaleString(I.langIs("fr") ? "fr-FR" : "en-US");
    return s.replace(/[\u00a0\u202f]/g, " ").replace(/,/g, " ");
  }
  function reduced() {
    return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }
  function syncVW() {
    try {
      const de = document.documentElement;
      if (de && de.style && de.style.setProperty) de.style.setProperty("--vw", de.clientWidth + "px");
    } catch (e) { /* the DOM shim has no layout */ }
  }

  /* ---------------- boot ---------------- */
  function init() {
    host = $("a0-scene"); if (!host) return;
    host.innerHTML =
      "<div class='a0lab' id='a0-lab'>"
      + "<div class='lab-top' id='lab-top'></div>"
      + "<div class='lab-grid'>"
      +   "<aside class='lab-rail' id='lab-rail'></aside>"
      +   "<section class='lab-stage' id='lab-stage'></section>"
      + "</div></div>";
    top = $("lab-top"); rail = $("lab-rail"); stage = $("lab-stage");
    syncVW();
    if (window.addEventListener) window.addEventListener("resize", syncVW);
    A.onLang(render);
    render();
  }

  function render() {
    if (!host) return;
    if (st.a1ok && st.written && st.a3ok && !st.reported) {
      st.reported = true;                       // Act 0 done → the recap can unlock
      try { A.api("/api/lab", { method: "POST", body: "{}" }); } catch (e) {}
    }
    paintTop();
    paintRail();
    paintStage();
  }

  /* ---------------- top bar: title + 3 step dots ---------------- */
  function paintTop() {
    const dots = LAB.steps.map((s, k) => {
      const on = k === st.step;
      const done = k < st.step;
      return "<span class='lab-step" + (on ? " on" : "") + (done ? " done" : "") + "'"
        + (on ? " aria-current='step'" : "") + ">"
        + "<i>" + (done ? "✓" : s.n) + "</i><em>" + esc(pick(s.name)) + "</em></span>";
    }).join("");
    top.innerHTML =
      "<div class='lab-brand'>"
      +   "<span class='lab-kicker'>" + esc(pick(LAB.kicker)) + "</span>"
      +   "<div class='lab-title-wrap'><h2>" + esc(pick(LAB.title)) + "</h2>"
      +   "<span class='lab-sub'>" + esc(pick(LAB.lead)) + "</span></div>"
      + "</div>"
      + "<div class='lab-steps' aria-label='" + esc(pick(LAB.stepsAria)) + "'>" + dots + "</div>";
  }

  /* ---------------- rail ---------------- */
  function paintRail() {
    if (st.step === 0) rail.innerHTML = railCount();
    else if (st.step === 1) rail.innerHTML = railWall();
    else rail.innerHTML = railChain();
    bindRail();
  }

  function railCount() {
    return "<div class='lab-rail-in'>"
      + "<span class='lab-kicker2'>" + esc(pick(LAB.count.kicker)) + "</span>"
      + "<h3 class='lab-h3'>" + esc(pick(LAB.count.title)) + "</h3>"
      + "<p class='lab-lead'>" + pick(LAB.count.lead) + "</p>"
      + "<div class='lab-calc'>"
      +   "<div class='lab-calc-row'><span>" + nfmt(S.count) + " " + esc(pick(LAB.mem.rows)) + " × " + nfmt(S.rowSize) + " " + esc(pick(LAB.mem.bytes)) + "</span></div>"
      +   "<div class='lab-calc-row'><span>" + esc(pick(LAB.count.exact)) + "</span><b>" + nfmt(S.exact) + "</b></div>"
      +   "<div class='lab-calc-row'><span>" + esc(pick(LAB.count.capacity)) + "</span><b>" + nfmt(S.capacity) + "</b></div>"
      +   (st.a1ok
            ? "<div class='lab-calc-row over'><span>" + esc(pick(LAB.count.outside)) + "</span><b>+" + nfmt(S.wrapped) + "</b></div>"
            : "")
      + "</div>"
      + "<div class='lab-threshold'>" + esc(pick(LAB.count.threshold)) + "</div>"
      + "<div class='lab-opts' role='group' aria-label='" + esc(pick(LAB.count.title)) + "'>" + countOptions() + "</div>"
      + countFeedback()
      + countCTA()
      + "</div>";
  }

  function countOptions() {
    return LAB.count.options.map((o, i) => {
      const cls = st.a1ok
        ? (o.v === "wrapped" ? " good" : " dim")
        : (st.a1 === o.v ? " bad" : "");
      const aria = "Option " + String.fromCharCode(65 + i) + ": " + nfmt(o.value)
        + " — " + pick(o.label);
      return "<button class='lab-opt" + cls + "' data-opt1='" + o.v + "'"
        + (st.a1ok ? " disabled" : "") + " aria-label='" + esc(aria) + "'>"
        + "<span class='lab-letter'>" + String.fromCharCode(65 + i) + "</span>"
        + "<b>" + nfmt(o.value) + "</b></button>";
    }).join("");
  }

  function countFeedback() {
    if (st.a1ok) return "<div class='lab-fb good' role='status'>" + pick(LAB.count.right) + "</div>";
    if (st.a1) return "<div class='lab-fb bad' role='status'>" + pick(LAB.count.wrong) + "</div>";
    return "<div class='lab-fb hint'>" + pick(LAB.count.hint) + "</div>";
  }

  function countCTA() {
    return st.a1ok
      ? "<button class='lab-cta' data-next='1'>" + pick(LAB.count.cta) + "</button>"
      : "";
  }

  function railWall() {
    let bottom;
    if (st.writing) {
      bottom = "<div class='lab-writing' role='status'>"
        + "<div class='lab-writing-bar'><span></span></div>"
        + "<b>" + pick(LAB.wall.writing) + "</b>"
        + "<small>" + pick(LAB.wall.writingSub) + "</small></div>";
    } else if (st.written) {
      bottom = "<div class='lab-fb bad' role='status'>" + pick(LAB.wall.after) + "</div>"
        + "<div class='lab-why'>" + pick(LAB.wall.why) + "</div>"
        + "<button class='lab-cta' data-next='2'>" + pick(LAB.wall.cta) + "</button>";
    } else {
      bottom = "<button class='lab-cta' data-write='1'>" + pick(LAB.wall.writeBtn) + "</button>"
        + "<p class='lab-hint'>" + pick(LAB.wall.dragHint) + "</p>";
    }
    return "<div class='lab-rail-in'>"
      + "<span class='lab-kicker2'>" + esc(pick(LAB.wall.kicker)) + "</span>"
      + "<h3 class='lab-h3'>" + esc(pick(LAB.wall.title)) + "</h3>"
      + "<p class='lab-lead'>" + pick(LAB.wall.lead) + "</p>"
      + "<div class='lab-vars'>"
      +   "<span class='buf'><i>" + esc(pick(LAB.wall.varsBuffer)) + "</i><b>" + nfmt(S.wrapped) + " o</b></span>"
      +   "<span class='row'><i>" + esc(pick(LAB.wall.varsRow)) + "</i><b>" + nfmt(S.rowSize) + " o</b></span>"
      + "</div>"
      + bottom
      + "</div>";
  }

  function railChain() {
    const options = LAB.chain.options.map(o => {
      const cls = st.a3ok
        ? (o.v === "rows" ? " good" : " dim")
        : (st.a3 === o.v ? " bad" : "");
      return "<button class='lab-opt tall" + cls + "' data-opt3='" + o.v + "'"
        + (st.a3ok ? " disabled" : "") + ">"
        + "<b>" + pick(o.label) + "</b></button>";
    }).join("");

    let feedback = "";
    if (st.a3ok) {
      feedback = "<div class='lab-fb good' role='status'>" + pick(LAB.chain.right) + "</div>"
        + "<div class='lab-takeaway'><span>" + esc(pick(LAB.chain.takeawayTitle)) + "</span>"
        + "<p>" + pick(LAB.chain.takeaway) + "</p></div>"
        + "<div class='lab-done'>" + esc(pick(LAB.chain.done)) + "</div>"
        + "<p class='lab-nextlab'>" + pick(LAB.chain.nextLab) + "</p>"
        + "<button class='lab-cta ghost-cta' data-replay='1'>" + pick(LAB.chain.replay) + "</button>";
    } else if (st.a3) {
      feedback = "<div class='lab-fb bad' role='status'>" + pick(LAB.chain.wrong) + "</div>";
    }

    return "<div class='lab-rail-in'>"
      + "<span class='lab-kicker2'>" + esc(pick(LAB.chain.kicker)) + "</span>"
      + "<h3 class='lab-h3'>" + esc(pick(LAB.chain.title)) + "</h3>"
      + "<p class='lab-lead'>" + pick(LAB.chain.lead) + "</p>"
      + "<div class='lab-opts' role='group' aria-label='" + esc(pick(LAB.chain.title)) + "'>" + options + "</div>"
      + feedback
      + "</div>";
  }

  function bindRail() {
    Array.prototype.forEach.call(rail.querySelectorAll("[data-opt1]"), b => {
      b.addEventListener("click", () => answer1(b.dataset.opt1));
    });
    Array.prototype.forEach.call(rail.querySelectorAll("[data-opt3]"), b => {
      b.addEventListener("click", () => answer3(b.dataset.opt3));
    });
    Array.prototype.forEach.call(rail.querySelectorAll("[data-next]"), b => {
      b.addEventListener("click", () => next());
    });
    const w = rail.querySelector("[data-write]");
    if (w) w.addEventListener("click", () => writeRow());
    const r = rail.querySelector("[data-replay]");
    if (r) r.addEventListener("click", () => reset());
  }

  /* ---------------- stage ---------------- */
  function paintStage() {
    if (st.step === 0) stage.innerHTML = "<div class='lab-stage-in'>" + stageCount() + "</div>";
    else if (st.step === 1) stage.innerHTML = "<div class='lab-stage-in'>" + stageWall() + "</div>";
    else stage.innerHTML = "<div class='lab-stage-in'>" + stageChain() + "</div>";
    bindStage();
  }

  function stageHead() {
    return "<div class='lab-stage-head'>"
      + "<span>" + esc(pick(LAB.mem.title)) + "</span>"
      + "<span class='lab-scale'>" + esc(pick(LAB.mem.scale)) + "</span></div>";
  }

  function stageCount() {
    return stageHead()
      + memHTML({ reveal: st.a1ok, drop: false, written: false })
      + "<div class='lab-stage-foot'><span class='lab-foot-hint'>"
      + esc(pick(st.a1ok ? LAB.count.bufferReady : LAB.count.bufferHint))
      + "</span></div>";
  }

  function stageWall() {
    const row = (!st.written && !st.writing)
      ? "<div class='lab-row-wrap'>"
        + "<div class='lab-row-token' draggable='true' data-row='1' role='button' tabindex='0'"
        + " aria-label='" + esc(pick(LAB.wall.rowLabel)) + "'>"
        + "<span class='lab-grip' aria-hidden='true'>⠿</span>"
        + "<b>" + esc(pick(LAB.wall.rowLabel)) + "</b>"
        + "<span class='lab-row-size'>" + nfmt(S.rowSize) + " o</span>"
        + "</div>"
        + "<span class='lab-row-hint'>↓ " + esc(pick(LAB.wall.dragHint)) + "</span>"
        + "</div>"
      : "";
    return stageHead()
      + row
      + memHTML({ reveal: true, drop: !st.written && !st.writing, written: st.written })
      + stageFootWall();
  }

  function stageFootWall() {
    if (st.written) {
      return "<div class='lab-stage-foot lab-stats'>"
        + "<span class='ok'>" + esc(pick(LAB.wall.statsBuffer)) + "</span>"
        + "<span class='bad'>" + esc(pick(LAB.wall.statsNeigh)) + "</span>"
        + "<button class='lab-link' data-rewrite='1'>" + pick(LAB.wall.replayWrite) + "</button>"
        + "</div>";
    }
    return "<div class='lab-stage-foot'><span class='lab-foot-hint'>"
      + esc(pick(LAB.wall.stageHint)) + "</span></div>";
  }

  function stageChain() {
    return stageHead()
      + memHTML({ reveal: true, drop: false, written: true })
      + chainHTML()
      + codeHTML();
  }

  function chainHTML() {
    const third = st.a3ok
      ? "<b class='lab-chain-n'>" + nfmt(S.count) + " " + esc(pick(LAB.chain.rows)) + "</b>"
        + "<i class='lab-chain-u'>" + nfmt(S.exact) + " " + esc(pick(LAB.mem.bytes)) + "</i>"
      : "<b class='lab-chain-n'>?</b><i class='lab-chain-u'>…</i>";
    return "<div class='lab-chain'>"
      + "<div class='lab-chain-item'>"
      +   "<span class='lab-chain-k'>" + esc(pick(LAB.chain.wanted)) + "</span>"
      +   "<b class='lab-chain-n'>" + nfmt(S.count) + " × " + nfmt(S.rowSize) + "</b>"
      +   "<i class='lab-chain-u'>" + nfmt(S.exact) + " " + esc(pick(LAB.mem.bytes)) + "</i>"
      + "</div>"
      + "<span class='lab-chain-arrow' aria-hidden='true'>→</span>"
      + "<div class='lab-chain-item'>"
      +   "<span class='lab-chain-k'>" + esc(pick(LAB.chain.allocated)) + "</span>"
      +   "<b class='lab-chain-n'>" + nfmt(S.wrapped) + " " + esc(pick(LAB.mem.bytes)) + "</b>"
      +   "<i class='lab-chain-u'>" + esc("{{alloc}}") + "</i>"
      + "</div>"
      + "<span class='lab-chain-arrow' aria-hidden='true'>→</span>"
      + "<div class='lab-chain-item" + (st.a3ok ? " bad" : " pending") + "'>"
      +   "<span class='lab-chain-k'>" + esc(pick(LAB.chain.written)) + "</span>"
      +   third
      + "</div>"
      + "</div>"
      + (st.a3ok
        ? "<div class='lab-chain-gap'><span>" + esc(pick(LAB.chain.gap)) + "</span><b>"
          + esc(pick(LAB.chain.gapValue)) + "</b></div>"
        : "");
  }

  function codeHTML() {
    const CLX = window.SPRINT_CODE;
    const lines = (LAB.codeVariants && CLX && (LAB.codeVariants[CLX.getLang()] || LAB.codeVariants.c)) || LAB.code;
    return "<div class='lab-code'>"
      + "<div class='lab-code-head'>" + esc(pick(LAB.chain.codeTitle)) + "</div>"
      + "<pre><code>" + lines.map(l => "<span class='cl'>" + l + "</span>").join("") + "</code></pre>"
      + "</div>";
  }

  /* the memory band — the one object of the lab */
  function memHTML(o) {
    const reveal = !!o.reveal;
    const written = !!o.written;
    const drop = !!o.drop && !written;
    let cells = "";
    for (let i = 0; i < 16; i++) cells += "<span class='mem-cell" + (written ? " bad" : "") + "'></span>";
    return "<div class='mem" + (written ? " written" : "") + "'>"
      + "<div class='mem-labels'>"
      +   "<div class='mem-lab buf'><span>" + esc(pick(LAB.mem.buffer)) + "</span>"
      +   "<b data-size='buffer'>" + (reveal ? nfmt(S.wrapped) + " o" : esc(LAB.mem.unknown)) + "</b></div>"
      +   "<div class='mem-lab neigh'><span>" + esc(pick(LAB.mem.neighbour)) + "</span>"
      +   "<b data-status='neigh' class='" + (written ? "bad" : "ok") + "'>"
      +   esc(pick(written ? LAB.mem.corrupt : LAB.mem.intact)) + "</b></div>"
      + "</div>"
      + "<div class='mem-band'>"
      +   "<div class='mem-buffer" + (reveal ? "" : " unknown") + "'"
      +   (drop ? " data-drop='1' role='button' tabindex='0' aria-label='" + esc(pick(LAB.wall.dropAria)) + "'" : "")
      +   ">"
      +     "<div class='mem-fill'></div><div class='mem-hatch'></div>"
      +     (drop ? "<span class='mem-drop'>" + esc(pick(LAB.wall.drop)) + "</span>" : "")
      +   "</div>"
      +   "<div class='mem-neigh' aria-hidden='true'>" + cells + "</div>"
      + "</div>"
      + "<div class='mem-ruler'>"
      +   "<span class='r0'>0</span>"
      +   "<span class='r1'>" + (reveal ? nfmt(S.wrapped) + " o" : esc(LAB.mem.unknown)) + "</span>"
      +   "<span class='r2'>" + nfmt(S.rowSize) + " o</span>"
      + "</div>"
      + "</div>";
  }

  function bindStage() {
    const row = stage.querySelector(".lab-row-token");
    if (row) {
      row.addEventListener("dragstart", e => {
        if (e.dataTransfer) e.dataTransfer.setData("text/plain", "row");
        row.classList.add("dragging");
      });
      row.addEventListener("dragend", () => row.classList.remove("dragging"));
      row.addEventListener("click", () => writeRow());
      row.addEventListener("keydown", e => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); writeRow(); }
      });
    }
    const drop = stage.querySelector("[data-drop]");
    if (drop) {
      drop.addEventListener("dragover", e => {
        e.preventDefault();
        if (e.dataTransfer) e.dataTransfer.dropEffect = "move";
        drop.classList.add("over");
      });
      drop.addEventListener("dragleave", () => drop.classList.remove("over"));
      drop.addEventListener("drop", e => {
        e.preventDefault();
        drop.classList.remove("over");
        writeRow();
      });
      drop.addEventListener("click", () => writeRow());
      drop.addEventListener("keydown", e => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); writeRow(); }
      });
    }
    const rewrite = stage.querySelector("[data-rewrite]");
    if (rewrite) rewrite.addEventListener("click", () => replayWrite());
  }

  /* ---------------- actions ---------------- */
  function answer1(v) {
    if (st.a1ok || st.writing || st.written) return;
    st.a1 = v; st.tries1++;
    if (v === "wrapped") st.a1ok = true;
    render();
  }

  function answer3(v) {
    if (st.a3ok) return;
    st.a3 = v; st.tries3++;
    if (v === "rows") st.a3ok = true;
    render();
  }

  function next() {
    if (st.step === 0 && st.a1ok) { st.step = 1; render(); return; }
    if (st.step === 1 && st.written) { st.step = 2; render(); }
  }

  function writeRow(instant) {
    if (st.step !== 1 || st.writing || st.written) return;
    st.writing = true;
    paintRail();                          // immediate "writing…" in the rail
    const mem = stage.querySelector(".mem");
    if (!mem) { finishWrite(); return; }
    mem.classList.add("writing");
    const cells = stage.querySelectorAll(".mem-cell");
    for (let i = 0; i < cells.length; i++) {
      cells[i].style.transitionDelay = (i * 45) + "ms";
      cells[i].classList.add("bad");
    }
    const token = stage.querySelector(".lab-row-token");
    if (token) token.classList.add("dropped");
    const drop = stage.querySelector("[data-drop]");
    if (drop) { drop.classList.remove("over"); drop.removeAttribute("data-drop"); }
    const dropLabel = stage.querySelector(".mem-drop");
    if (dropLabel) dropLabel.remove();
    const status = stage.querySelector("[data-status='neigh']");
    if (status) status.textContent = pick(LAB.mem.overwriting);
    if (instant || reduced()) { finishWrite(); return; }
    if (writeTimer) clearTimeout(writeTimer);
    writeTimer = setTimeout(finishWrite, DUR);
  }

  function finishWrite() {
    if (writeTimer) { clearTimeout(writeTimer); writeTimer = null; }
    st.writing = false;
    st.written = true;
    render();
  }

  function replayWrite() {
    if (writeTimer) { clearTimeout(writeTimer); writeTimer = null; }
    st.writing = false;
    st.written = false;
    render();
  }

  function reset() {
    if (writeTimer) { clearTimeout(writeTimer); writeTimer = null; }
    st.step = 0;
    st.a1 = null; st.a1ok = false; st.tries1 = 0;
    st.writing = false; st.written = false;
    st.a3 = null; st.a3ok = false; st.tries3 = 0;
    render();
  }

  /* ---------------- exports ---------------- */
  window.ACT0SCENE = {
    init,
    _test: {
      state: () => st,
      answer1: (v) => answer1(v),
      answer3: (v) => answer3(v),
      write: () => writeRow(true),
      next: () => next(),
      reset: () => reset()
    }
  };
})();
