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
  const MTH = window.SPRINT_MATH || (typeof require === "function" ? require("./math.js") : null);
  const DUR = 1200;                       // write animation (ms)

  let host = null, top = null, rail = null, stage = null;
  let writeTimer = null;

  const st = {
    step: 0,                              // 0 wrap · 1 wall · 2 chain
    odo: 9997, odoRolled: false,          // scene 1: the 4-digit odometer
    rows: 42949, sawWrap: false,          // scene 2: the 32-bit register
    a1: null, a1ok: false, tries1: 0,     // the check (scene 3)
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
    if (st.step === 0) rail.innerHTML = railWrap();
    else if (st.step === 1) rail.innerHTML = railWall();
    else rail.innerHTML = railChain();
    bindRail();
  }

  function wrapInfo() {
    const rows = BigInt(st.rows);
    const rs = BigInt(S.rowSize);
    const cap = BigInt(S.capacity);              // 2^32
    const exact = rows * rs;
    const stored = exact % cap;                  // what the 32-bit register keeps
    const dropped = exact - stored;              // the gap: 0, or whole laps of 2^32
    return { rows: st.rows, exact, stored, dropped, wrapped: exact >= cap, cap };
  }

  function bitsOf(value, n) {
    const out = [];
    for (let i = 0; i < n; i++) out.push(Number((value >> BigInt(i)) & 1n));
    return out;                                  // index 0 = bit 0
  }

  function railWrap() {
    const w = wrapInfo();
    const q = LAB.wrap.checkQ;
    const opts = q.options.map((o, i) => {
      const cls = st.a1ok ? (o.id === "gap32" ? " good" : " dim") : (st.a1 === o.id ? " bad" : "");
      return "<button class='lab-opt tall" + cls + "' data-opt1='" + o.id + "'"
        + ((st.a1ok || !st.sawWrap) ? " disabled" : "") + ">"
        + "<span class='lab-letter'>" + String.fromCharCode(65 + i) + "</span><b>" + pick(o.label) + "</b></button>";
    }).join("");
    let fb;
    if (st.a1ok) fb = "<div class='lab-fb good' role='status'>" + pick(LAB.wrap.right) + "</div>";
    else if (st.a1) fb = "<div class='lab-fb bad' role='status'>" + pick(LAB.wrap.wrong) + "</div>";
    else fb = "<div class='lab-fb hint'>" + pick(st.sawWrap ? LAB.wrap.checkHint : LAB.wrap.checkLocked) + "</div>";
    return "<div class='lab-rail-in'>"
      + "<span class='lab-kicker2'>" + esc(pick(LAB.wrap.kicker)) + "</span>"
      + "<h3 class='lab-h3'>" + esc(pick(LAB.wrap.title)) + "</h3>"
      + "<p class='lab-lead'>" + pick(LAB.wrap.lead) + "</p>"
      + "<div class='lab-calc'>"
      +   "<div class='lab-calc-row'><span>" + nfmt(w.rows) + " " + esc(pick(LAB.mem.rows)) + " × " + nfmt(S.rowSize) + " " + esc(pick(LAB.mem.bytes)) + "</span></div>"
      +   "<div class='lab-calc-row'><span>" + esc(pick(LAB.wrap.exactK)) + "</span><b>" + nfmt(Number(w.exact)) + "</b></div>"
      +   "<div class='lab-calc-row'><span>" + esc(pick(LAB.wrap.keepK)) + "</span><b>" + nfmt(Number(w.stored)) + "</b></div>"
      +   "<div class='lab-calc-row over'><span>" + esc(pick(LAB.wrap.gapK)) + "</span><b>" + nfmt(Number(w.dropped)) + "</b></div>"
      + "</div>"
      + "<div class='lab-opts' role='group' aria-label='" + esc(pick(q.q)) + "'>"
      +   "<p class='lab-q'>" + pick(q.q) + "</p>" + opts + "</div>"
      + fb
      + (st.a1ok ? "<button class='lab-cta' data-next='1'>" + pick(LAB.wrap.cta) + "</button>" : "")
      + "</div>";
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
    if (st.step === 0) stage.innerHTML = "<div class='lab-stage-in'>" + stageWrap() + "</div>";
    else if (st.step === 1) stage.innerHTML = "<div class='lab-stage-in'>" + stageWall() + "</div>";
    else stage.innerHTML = "<div class='lab-stage-in'>" + stageChain() + "</div>";
    bindStage();
  }

  function stageHead() {
    return "<div class='lab-stage-head'>"
      + "<span>" + esc(pick(LAB.mem.title)) + "</span>"
      + "<span class='lab-scale'>" + esc(pick(LAB.mem.scale)) + "</span></div>";
  }

  /* scene 1 — the 4-digit odometer: the carry has nowhere to go */
  function odoHTML() {
    const digits = ("000" + st.odo).slice(-4).split("");
    return "<div class='wrap-odo'>"
      + "<span class='wrap-k'>" + esc(pick(LAB.wrap.odoK)) + "</span>"
      + "<div class='odo'>"
      +   (st.odoRolled ? "<span class='odo-ghost' aria-hidden='true'>1</span>" : "")
      +   digits.map(d => "<span class='odo-drum'>" + d + "</span>").join("")
      +   "<button class='lab-cta mini' data-odo='1'>" + esc(pick(LAB.wrap.odoBtn)) + "</button>"
      + "</div>"
      + "<p class='wrap-note'>" + esc(pick(st.odoRolled ? LAB.wrap.odoRolled : LAB.wrap.odoTodo)) + "</p>"
      + "</div>";
  }

  /* scene 2 — THE hero: the 32-bit register, at scale, the extra bit FALLS */
  function regHTML(w) {
    const bits = bitsOf(w.stored, 32);
    let cells = "";
    for (let i = 31; i >= 0; i--) {
      cells += "<span class='wbit" + (i === 31 ? " sign" : "") + (bits[i] ? " on" : "") + "'>" + bits[i] + "</span>";
      if (i === 16) cells += "<span class='wbit-gap'>·</span>";
    }
    const ghost = w.wrapped
      ? "<span class='wbit ghost falling' title='" + esc(pick(LAB.wrap.sealSub)) + "'>1</span><span class='wbit-gap'>←</span>"
      : "<span class='wbit ghost' aria-hidden='true'>?</span><span class='wbit-gap'>←</span>";
    const seal = w.wrapped
      ? "<span class='wrap-seal on'>" + esc(pick(LAB.wrap.seal)) + "<small>" + esc(pick(LAB.wrap.sealSub)) + "</small></span>"
      : "<span class='wrap-seal'>" + esc(pick(LAB.wrap.fits)) + "</span>";
    return "<div class='wrap-reg'>"
      + "<div class='wrap-k'>" + esc(pick(LAB.wrap.regK)) + " <i>" + esc(pick(LAB.wrap.regScale)) + "</i></div>"
      + "<div class='wbits' role='img' aria-label='" + esc(pick(LAB.wrap.regK)) + "'>" + ghost + cells + "</div>"
      + seal
      + "<div class='wrap-ctrl'>"
      +   "<span class='wrap-k'>" + esc(pick(LAB.wrap.regRows)) + " <b>" + nfmt(w.rows) + "</b></span>"
      +   "<input type='range' data-rows='1' min='42900' max='43000' step='1' value='" + st.rows + "'"
      +     " aria-label='" + esc(pick(LAB.wrap.regRows)) + "'>"
      +   "<button class='lab-cta mini' data-plus1='1'>" + esc(pick(LAB.wrap.plus1)) + "</button>"
      + "</div>"
      + "<p class='wrap-threshold'>" + esc(pick(LAB.wrap.threshold)) + "</p>"
      + "</div>";
  }

  /* scene 3 — the proof: two giant counters, the gap is 2^32 exactly */
  function sawHTML(w) {
    const x0 = 42900, x1 = 43000, W = 340, H = 64;
    let pts = "";
    for (let r = x0; r <= x1; r += 2) {
      const st0 = Number(MTH.wrapU32(BigInt(r) * 100000n));
      const x = ((r - x0) / (x1 - x0)) * W;
      const y = H - (st0 / 4294967296) * (H - 6) - 3;
      pts += x.toFixed(1) + "," + y.toFixed(1) + " ";
    }
    const cx = ((st.rows - x0) / (x1 - x0)) * W;
    const cy = H - (Number(w.stored) / 4294967296) * (H - 6) - 3;
    return "<div class='wrap-saw'>"
      + "<span class='wrap-k'>" + esc(pick(LAB.wrap.sawK)) + "</span>"
      + "<svg class='saw' viewBox='0 0 " + W + " " + H + "' role='img' aria-label='"
      + esc(pick(LAB.wrap.sawK)) + "' preserveAspectRatio='none'>"
      + "<polyline points='" + pts + "'/>"
      + "<circle cx='" + cx.toFixed(1) + "' cy='" + cy.toFixed(1) + "' r='4'/>"
      + "</svg></div>";
  }

  function proofHTML(w) {
    return "<div class='wrap-proof'>"
      + "<div class='proof-card exact'><span>" + esc(pick(LAB.wrap.exactK)) + "</span><b>" + nfmt(Number(w.exact)) + "</b></div>"
      + "<div class='proof-gap'><span>" + esc(pick(LAB.wrap.gapK)) + "</span>"
      +   "<b>" + nfmt(Number(w.dropped)) + "</b><i>" + esc(pick(w.wrapped ? LAB.wrap.gapValue : LAB.wrap.gapZero)) + "</i></div>"
      + "<div class='proof-card keep'><span>" + esc(pick(LAB.wrap.keepK)) + "</span><b>" + nfmt(Number(w.stored)) + "</b></div>"
      + sawHTML(w)
      + "</div>";
  }

  function stageWrap() {
    const w = wrapInfo();
    return odoHTML() + regHTML(w) + proofHTML(w);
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
    const odo = stage.querySelector("[data-odo]");
    if (odo) odo.addEventListener("click", () => bumpOdo());
    const plus = stage.querySelector("[data-plus1]");
    if (plus) plus.addEventListener("click", () => setRows(st.rows + 1));
    const slider = stage.querySelector("[data-rows]");
    if (slider) slider.addEventListener("input", () => setRows(slider.value));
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
    if (st.a1ok || !st.sawWrap) return;         // first witness the wrap with your own eyes
    st.a1 = v; st.tries1++;
    if (v === "gap32") st.a1ok = true;
    render();
  }

  function bumpOdo() {
    st.odo = st.odo >= 9999 ? 0 : st.odo + 1;
    if (st.odo === 0) st.odoRolled = true;      // the carry fell off
    render();
  }

  function setRows(n) {
    st.rows = Math.max(42900, Math.min(43000, Number(n) || 42900));
    if (wrapInfo().wrapped) st.sawWrap = true;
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
    st.odo = 9997; st.odoRolled = false;
    st.rows = 42949; st.sawWrap = false;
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
      odo: () => bumpOdo(),
      plus1: () => setRows(st.rows + 1),
      setRows: (n) => setRows(n),
      write: () => writeRow(true),
      next: () => next(),
      reset: () => reset()
    }
  };
})();
