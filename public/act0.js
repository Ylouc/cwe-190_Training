"use strict";
/* =====================================================================
   Ambassador Sprint — Act 0 « Understand »
   M0 story · M1 register (4 guided micro-steps) · M2 allocation
   (6 guided micro-steps, victim block) · M3 CVEs · M4 exercises.
   Guided micro-steps are BLOCKING: the next step unlocks only after a
   correct comprehension question. Then: free play.
   ===================================================================== */
(function () {
  const A = window.APP, $ = A.$, t = A.t, pick = A.pick;
  const M = window.SPRINT_MATH;
  const C = window.SPRINT_CONTENT;
  const M32 = M.M32, M64 = M.M64, I32MAX = M.I32MAX, U32MAX = M.U32MAX, I64MAX = M.I64MAX;

  /* ---------- number formatting (exact for BigInt) ---------- */
  function nfmt(x) {
    let s = (typeof x === "bigint" ? x : BigInt(Math.max(0, Math.trunc(Number(x) || 0)))).toString();
    const neg = s.startsWith("-");
    if (neg) s = s.slice(1);
    return (neg ? "−" : "") + s.replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  }
  function cents(x) { // BigInt cents → "21 449 675.11"
    const neg = x < 0n; const a = neg ? -x : x;
    return (neg ? "−" : "") + nfmt(a / 100n) + "." + String(Number(a % 100n)).padStart(2, "0");
  }
  function pad2(x) { return String(Number(x)).padStart(2, "0"); }
  function toB(s) { return M.toBig(s); }

  /* =================================================================
     Guided micro-steps engine (blocking)
     ================================================================= */
  function guided(cfg) {
    const st = { i: 0, answered: cfg.steps.map(() => false), asked: false, free: false, touched: false };
    const el = {
      steps: $(cfg.key + "-steps"), stepn: $(cfg.key + "-stepn"),
      instr: $(cfg.key + "-instr"), ask: $(cfg.key + "-ask"),
      q: $(cfg.key + "-q"), qopts: $(cfg.key + "-qopts"), qfb: $(cfg.key + "-qfb"),
      demo: $(cfg.key + "-demo"), next: $(cfg.key + "-next"), note: $(cfg.key + "-note"),
      act: $(cfg.key + "-act")
    };
    const total = cfg.steps.length;

    function render() {
      const s = cfg.steps[st.i];
      el.stepn.textContent = t("g.step", { n: st.i + 1, total });
      el.steps.innerHTML = cfg.steps.map((_, i) =>
        "<span class='gd" + (st.answered[i] ? " ok" : (i === st.i ? " on" : "")) + "'>" + (st.answered[i] ? "✓" : (i + 1)) + "</span>"
      ).join("");
      let instr = pick(s.instr);
      if (s.action) {
        instr += " <button class='chip-scen' id='" + cfg.key + "-actbtn'>" + pick(s.action.label) + "</button>";
      }
      el.instr.innerHTML = instr;
      if (s.action && cfg.actions && cfg.actions[s.action.id]) {
        $(cfg.key + "-actbtn").addEventListener("click", cfg.actions[s.action.id]);
      }
      el.q.textContent = pick(s.question.q);
      el.qopts.innerHTML = s.question.options.map(o =>
        "<button class='gopt' data-opt='" + o.id + "'>" + pick(o.label) + "</button>"
      ).join("");
      el.qopts.querySelectorAll(".gopt").forEach(b => b.addEventListener("click", () => answer(b.dataset.opt)));
      el.qfb.textContent = ""; el.qfb.className = "gfb";
      el.ask.hidden = !st.asked || st.answered[st.i];
      el.next.disabled = !st.answered[st.i];
      el.next.textContent = st.i === total - 1 ? t("g.finish") : t("g.next");
      el.note.textContent = st.answered[st.i] ? "" : (st.asked ? t("g.done") : t("g.locked"));
      if (cfg.enter) cfg.enter(st.i, st.free);
    }
    function answer(optId) {
      const s = cfg.steps[st.i];
      if (optId === s.question.answer) {
        st.answered[st.i] = true;
        el.qfb.textContent = t("g.qOk"); el.qfb.className = "gfb ok";
        el.next.disabled = false;
        el.note.textContent = "";
        el.qopts.querySelectorAll(".gopt").forEach(b => b.disabled = true);
        A.refresh();
      } else {
        el.qfb.textContent = t("g.qKo"); el.qfb.className = "gfb ko";
      }
      render2marks();
    }
    function render2marks() {
      el.steps.innerHTML = cfg.steps.map((_, i) =>
        "<span class='gd" + (st.answered[i] ? " ok" : (i === st.i ? " on" : "")) + "'>" + (st.answered[i] ? "✓" : (i + 1)) + "</span>"
      ).join("");
    }
    el.next.addEventListener("click", () => {
      if (!st.answered[st.i]) return;
      if (st.i < total - 1) { st.i++; st.asked = false; render(); }
      else { st.free = true; el.next.disabled = true; el.note.textContent = "🔓 " + t("g.free"); el.ask.hidden = true; if (cfg.free) cfg.free(); }
    });
    el.demo.addEventListener("click", () => cfg.demo && cfg.demo(st.i));

    return {
      st,
      /* called by module logic after every state change */
      check() {
        if (st.free || st.answered[st.i] || st.asked) return;
        let done = false;
        try { done = !!cfg.gate(st.i); } catch (e) { done = false; }
        if (done) { st.asked = true; render(); }
      },
      isFree: () => st.free,
      step: () => st.i,
      render
    };
  }

  /* =================================================================
     M0 — the incident story
     ================================================================= */
  let storyIdx = 0;
  function renderStoryStep() {
    const s = C.STORY[storyIdx];
    const my = A.state();
    try {
      let html = pick(s.html);
      if (my.name) {
        html = html.replace("{{BACKLOG}}", L() === "fr"
          ? " — <b>le vôtre, " + esc(my.name) + "</b>"
          : " — <b>yours, " + esc(my.name) + "</b>")
          .replace("{{LIVED}}", ", <b>" + esc(my.name) + "</b>");
      } else {
        html = html.split("{{BACKLOG}}").join("").split("{{LIVED}}").join("");
      }
      $("story-frame").innerHTML = "<div class='story-step'><h3><span class='stamp'>" + pick(s.k) + "</span>" + pick(s.title) + "</h3>" + html + "</div>";
      const dots = $("story-dots"); dots.innerHTML = "";
      C.STORY.forEach((_, i) => {
        const d = document.createElement("span");
        d.className = "sdot" + (i === storyIdx ? " on" : "");
        dots.appendChild(d);
      });
      $("story-prev").disabled = storyIdx === 0;
      const next = $("story-next");
      next.disabled = storyIdx === C.STORY.length - 1;
      next.textContent = storyIdx === C.STORY.length - 1 ? t("m0.end") : t("m0.next");
      if (s.mini) storyBits();
    } catch (err) {
      console.error("[story]", err);
      $("story-frame").innerHTML = "<div class='story-step'><h3>" + t("m0.error") + "</h3><p>" + esc(err && err.message || "") + "</p><p class='hint'>" + t("m0.errorHint") + "</p></div>";
      A.toast(t("toast.storyErr"));
    }
  }
  function L() { return A.L(); }
  function esc(s) { return String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])); }

  function storyBits() {
    const exact = 215n * 9999999n;
    const stored = M.wrapI32(exact);
    const u = stored < 0n ? stored + M32 : stored;
    const host = $("story-bits"); if (!host) return;
    host.innerHTML = "";
    const g = document.createElement("div"); g.className = "bit ghost"; g.textContent = "?"; host.appendChild(g);
    host.insertAdjacentHTML("beforeend", "<span class='gap'>←</span>");
    for (let i = 31; i >= 0; i--) {
      const on = ((u >> BigInt(i)) & 1n) === 1n;
      const d = document.createElement("div");
      d.className = "bit" + (on ? (i === 31 ? " sign" : "") + " on" : "");
      d.textContent = on ? "1" : "0";
      host.appendChild(d);
    }
    const cap = $("story-bits-cap");
    if (cap) cap.innerHTML = t("story.bitsCap", { exact: nfmt(exact), stored: nfmt(stored) });
  }

  /* ---------- binary refresher ---------- */
  let BIN8 = [1, 0, 1, 0, 0, 0, 1, 0];
  function renderBinRefresher() {
    const POW = [1, 2, 4, 8, 16, 32, 64, 128];
    let unsigned = 0n; const parts = [];
    for (let i = 0; i < 8; i++) { if (BIN8[i]) { unsigned += BigInt(POW[i]); parts.push(String(POW[i])); } }
    const signed = unsigned >= 128n ? unsigned - 256n : unsigned;
    const sumTxt = parts.length ? unsigned.toString(10) + " = " + parts.join(" + ") : t("bin.sum0");
    const signTxt = unsigned >= 128n ? t("bin.signedNeg", { u: unsigned.toString(), s: signed.toString() }) : t("bin.signedPos");
    let bitsRow = "<div class='binbrow'>";
    for (let i = 7; i >= 0; i--) {
      bitsRow += "<div class='binbit'><div class='bit" + (BIN8[i] ? (i === 7 ? " sign" : "") + " on" : "") + "' data-i='" + i + "' title='2^" + i + " = " + POW[i] + "'>" + (BIN8[i] ? "1" : "0") + "</div><div class='pow'>" + POW[i] + "</div></div>";
    }
    bitsRow += "</div>";
    const pct = Math.max(0.5, Math.min(99.5, Number(unsigned) / 255 * 100));
    const marker = "<div class='bline'><div class='z1'></div><div class='z2'></div><div class='kmark' style='left:" + pct + "%'></div></div>"
      + "<div class='blvl'><span>" + t("bin.z0") + "</span><span>" + t("bin.z1") + "</span><span>" + t("bin.z2") + "</span></div>";
    document.querySelectorAll(".bin-fresh").forEach(host => {
      host.innerHTML =
        "<p class='bline-head'>" + t("bin.head1") + "</p>" + bitsRow
        + "<div class='bsum'>" + t("bin.sum", { sum: sumTxt }) + "</div>"
        + "<div class='binread'>" + signTxt + "</div>"
        + "<p class='bline-head' style='margin-top:12px'>" + t("bin.lineHead") + "</p>" + marker
        + "<p class='hint' style='margin:8px 0 0'>" + t("bin.hint") + "</p>";
      host.querySelectorAll(".bit[data-i]").forEach(bit => bit.addEventListener("click", () => {
        BIN8[Number(bit.dataset.i)] = 1 - BIN8[Number(bit.dataset.i)];
        renderBinRefresher();
      }));
    });
  }

  /* =================================================================
     M1 — the integer register (4 guided micro-steps)
     ================================================================= */
  let calcType = "i32", m1Touched = false, m1Replayed = false;

  function syncPair(sId, nId, onChange) {
    const s = $(sId), n = $(nId);
    s.addEventListener("input", () => { n.value = s.value; onChange(); });
    n.addEventListener("input", () => {
      if (/^\d+$/.test(n.value)) { const v = Number(n.value); if (v >= 1) s.value = String(v); }
      onChange();
    });
  }
  function setType(ty) {
    calcType = ty;
    document.querySelectorAll("#type-seg button").forEach(b => b.classList.toggle("on", b.dataset.t === ty));
    calcUpdate();
  }
  function calcUpdate() {
    const a = $("n-q").value, b = $("n-p").value;
    if (!/^\d+$/.test(a) || !/^\d+$/.test(b)) return;
    const Aa = toB(a), Bb = toB(b);
    if (Aa === null || Bb === null || Aa <= 0n || Bb <= 0n) return;
    const exact = Aa * Bb;
    let stored, label, width;
    if (calcType === "i32") { stored = M.wrapI32(exact); label = "int32"; width = "−2 147 483 648 … +2 147 483 647"; }
    else if (calcType === "u32") { stored = M.wrapU32(exact); label = "uint32 / size_t"; width = "0 … 4 294 967 295"; }
    else { stored = M.wrapI64(exact); label = "long 64"; width = "±9.22 × 10^18"; }
    const overflowed = calcType === "i32" ? (exact > I32MAX) : (calcType === "u32" ? exact > U32MAX : exact > I64MAX);
    const u = stored < 0n ? stored + M32 : (calcType === "i64" ? stored % M64 : stored % M32);
    renderBits(u, calcType, overflowed, exact);
    $("r-exact").textContent = nfmt(exact);
    const rb = $("rb-stored");
    rb.classList.remove("bad", "ok"); rb.classList.add(overflowed ? "bad" : "ok");
    $("r-stored").textContent = nfmt(stored);
    $("r-hex").textContent = (stored < 0n ? "-0x" : "0x") + (stored < 0n ? -stored : stored).toString(16).toUpperCase();
    const corrupted = overflowed || stored < 0n;
    $("rb-inv").classList.toggle("bad", corrupted);
    $("r-invoice").textContent = corrupted ? t("m1.invoiceBad") : t("m1.invoiceGood", { amount: cents(stored) });
    const v = $("calc-verdict");
    v.classList.remove("v-bad", "v-ok", "v-neutre");
    if (!overflowed) {
      v.classList.add("v-ok", "show");
      v.innerHTML = t("m1.verdictOk", { label, width });
    } else {
      const detail = calcType === "u32" ? t("m1.d.u32") : (calcType === "i32" ? t("m1.d.i32") : t("m1.d.i64"));
      v.classList.add("v-bad", "show");
      v.innerHTML = t("m1.verdictBad", { exact: nfmt(exact), label, detail });
    }
    if (g1) g1.check();
  }
  function renderBits(u, type, overflowed, exact) {
    const host = $("bits"); host.innerHTML = "";
    if (type === "i64") {
      $("bits-cap").innerHTML = t("m1.bitsCap64");
      host.innerHTML = "<div class='bitnote'>" + t("m1.bits32only") + "</div>";
      return;
    }
    $("bits-cap").innerHTML = t("m1.bitsCap", { exact: nfmt(exact) });
    let ghosts = 0;
    if (overflowed) ghosts = exact.toString(2).length > 33 ? 2 : 1;
    for (let g = 0; g < ghosts; g++) {
      const d = document.createElement("div"); d.className = "bit ghost"; d.textContent = "?"; host.appendChild(d);
    }
    if (ghosts) host.insertAdjacentHTML("beforeend", "<span class='gap'>←</span>");
    for (let i = 31; i >= 0; i--) {
      const on = ((u >> BigInt(i)) & 1n) === 1n;
      const d = document.createElement("div");
      d.className = "bit" + (on ? (i === 31 && type === "i32" ? " sign" : "") + " on" : "");
      d.textContent = on ? "1" : "0";
      if (31 - i === 16) host.insertAdjacentHTML("beforeend", "<span class='gap'>·</span>");
      host.appendChild(d);
    }
    const lab = document.createElement("div");
    lab.className = "blabel"; lab.textContent = t("m1.blab");
    host.appendChild(lab);
  }

  const g1 = guided({
    key: "g1",
    steps: C.GUIDED.m1,
    actions: { replay: () => replayIncident() },
    gate: (i) => {
      const exact = toB($("n-q").value) * toB($("n-p").value);
      if (i === 0) return m1Touched;
      if (i === 1) return M.wrapI32(exact) < 0n;
      if (i === 2) return exact >= M32;
      if (i === 3) return m1Replayed;
      return false;
    },
    enter: (i, free) => {
      const q = $("s-q"), pn = $("s-p"), nq = $("n-q"), np = $("n-p");
      const both = free || i >= 1;
      q.disabled = false; nq.disabled = false;
      pn.disabled = !both; np.disabled = !both;
      $("type-seg").style.visibility = (free) ? "visible" : "hidden";
      document.querySelectorAll(".chip-scen[data-scen]").forEach(b => { b.style.display = free ? "" : "none"; });
    },
    free: () => {
      ["s-q", "n-q", "s-p", "n-p"].forEach(id => { $(id).disabled = false; });
      $("type-seg").style.visibility = "visible";
      document.querySelectorAll(".chip-scen[data-scen]").forEach(b => { b.style.display = ""; });
      calcUpdate();
    },
    demo: (i) => {
      if (i === 0) setM1("240", "500");
      else if (i === 1) setM1("215", "9999999");
      else if (i === 2) setM1("2000", "9999999");
      else replayIncident();
    }
  });
  function setM1(q, p) {
    $("s-q").value = q; $("n-q").value = q;
    $("s-p").value = p; $("n-p").value = p;
    setType("i32");
  }
  function replayIncident() {
    m1Replayed = true;
    setM1("215", "9999999");
    g1.check();
  }

  /* =================================================================
     M2 — malloc(nmemb × itemsize) (6 guided micro-steps + victim block)
     ================================================================= */
  let mz = null, playTimer = null, m2Granted = false, m2Touched = false;

  function m2Sync(sId, nId) {
    const s = $(sId), n = $(nId);
    const on = () => { m2Touched = true; mStart(); };
    s.addEventListener("input", () => { n.value = s.value; on(); });
    n.addEventListener("input", () => { if (/^\d+$/.test(n.value)) s.value = n.value; on(); });
  }
  function usableLines() { return (mz && mz.wrap >= mz.s) ? mz.wrap / mz.s : 0n; }

  function mStart(silent) {
    const n = toB($("n-n").value), s = toB($("n-s").value);
    if (n === null || s === null || n <= 0n || s <= 0n || n > 500000n || s > 200000000n) {
      A.toast(t("toast.bounds")); return false;
    }
    stopPlay();
    mz = {
      n, s, prod: n * s, wrap: M.wrapU32(n * s),
      guard: $("guard-switch").checked,
      phase: "cpu", written: 0n, flagged: false,
      chunk: BigInt(Math.max(1, Math.ceil(Number(n) / 40))),
      victimCorrupted: 0n
    };
    $("btn-play").textContent = t("m2.play");
    if (!silent) narrate("⚙", t("narr.cpu"));
    mPaint(); stats(); renderCode(); g2.check();
    setTimeout(() => { if (mz && mz.phase === "cpu") mStep(); }, 450);
    return true;
  }
  function mStep() {
    if (!mz || mz.phase === "done") return true;
    if (mz.phase === "cpu") {
      if (mz.guard) {
        const limit = U32MAX / mz.s;
        const refused = mz.n > limit;
        mz.phase = "done";
        if (refused) {
          narrate("🛡", t("narr.guard", { limit: nfmt(limit), n: nfmt(mz.n) }));
          verdict("alloc-verdict", "v-ok", t("narr.guardVerdictOk"));
        } else {
          narrate("🏦", t("narr.alloc", { wrap: nfmt(mz.wrap), prod: nfmt(mz.prod), n: nfmt(mz.n), wrapMsg: "" }));
          verdict("alloc-verdict", "v-neutre", t("narr.allocVerdict", { wrap: nfmt(mz.wrap), prod: nfmt(mz.prod) }));
          mz.phase = "write"; mPaint(); stats(); renderCode();
          setTimeout(() => { if (mz && mz.phase === "write" && !playTimer) togglePlay(); }, 700);
          return false;
        }
        mPaint(); stats(); renderCode(); g2.check();
        return true;
      }
      mz.phase = "write";
      mPaint(); stats(); renderCode();
      const wrapMsg = mz.wrap !== mz.prod ? t("narr.wrapMsg") : "";
      narrate("🏦", t("narr.alloc", { wrap: nfmt(mz.wrap), prod: nfmt(mz.prod), n: nfmt(mz.n), wrapMsg }));
      verdict("alloc-verdict", "v-neutre", t("narr.allocVerdict", { wrap: nfmt(mz.wrap), prod: nfmt(mz.prod) }));
      setTimeout(() => { if (mz && mz.phase === "write" && !playTimer) togglePlay(); }, 800);
      return false;
    }
    if (mz.phase === "write") {
      mz.written = mz.written + mz.chunk > mz.n ? mz.n : mz.written + mz.chunk;
      const u = usableLines();
      if (!mz.flagged && mz.written > u) {
        mz.flagged = true;
        narrate("💥", t("narr.oob", { it: nfmt(u + 1n) }));
      }
      if (mz.written > u) mz.victimCorrupted = (mz.written - u) * mz.s;
      mPaint(); stats(); renderCode();
      if (mz.written >= mz.n) {
        mz.phase = "done"; stopPlay(); $("btn-play").textContent = t("m2.play");
        const u2 = usableLines();
        const oob = mz.written > u2 ? mz.written - u2 : 0n;
        narrate("☠", t("narr.end", { written: nfmt(mz.written), oob: nfmt(oob) }));
        verdict("alloc-verdict", oob > 0n ? "v-bad" : "v-ok",
          oob > 0n ? t("narr.endBad", { oob: nfmt(oob) }) : t("narr.endOk"));
        if (oob > 0n) narrateVictim();
        g2.check();
        return true;
      }
      g2.check();
      return false;
    }
    return false;
  }
  function narrateVictim() {
    const nEl = $("narration");
    if (nEl && mz.victimCorrupted > 0n) {
      nEl.innerHTML = "<span class='nico'>☠</span><span>" + t("narr.end", { written: nfmt(mz.written), oob: nfmt(mz.written - usableLines()) })
        + "<br><span class='vic-warn'>🧯 " + t("narr.victim") + "</span></span>";
    }
  }
  function verdict(id, cls, html) {
    const el = $(id); if (!el) return;
    el.classList.remove("v-bad", "v-ok", "v-neutre");
    el.classList.add("show", cls);
    el.innerHTML = html;
  }
  function narrate(icon, html) {
    const n = $("narration");
    if (n) n.innerHTML = "<span class='nico'>" + icon + "</span><span>" + html + "</span>";
  }

  function mPaint() {
    const host = $("heap2"); if (!host || !mz) return;
    const usable = Number(usableLines());
    const N = Number(mz.n), CHUNK = Number(mz.chunk);
    const cells = Math.max(1, Math.ceil(N / CHUNK));
    const writtenRows = Number(mz.written);
    let html = "";
    for (let i = 0; i < cells; i++) {
      const start = i * CHUNK, end = Math.min(N, start + CHUNK);
      const fracInside = Math.max(0, Math.min(1, (usable - start) / CHUNK));
      const hit = start < writtenRows;
      if (usable <= 0) {
        html += "<div class='hcell " + (hit ? "oob" : "beyond") + "'></div>";
      } else if (end <= usable) {
        html += "<div class='hcell " + (hit ? "in full" : "in free") + "'></div>";
      } else if (start >= usable) {
        html += "<div class='hcell " + (hit ? "oob" : "beyond") + "'></div>";
      } else {
        const p = Math.round(fracInside * 100);
        if (hit) html += "<div class='hcell' style='background:linear-gradient(90deg,var(--teal-solid) " + p + "%,var(--red-solid) " + p + "%)'></div>";
        else html += "<div class='hcell' style='background:linear-gradient(90deg,var(--good-soft) 0 " + p + "%,var(--paper-2) " + p + "% 100%)'></div>";
      }
    }
    if (mz.guard && mz.phase === "done") html += "<div class='hb-void'>" + t("m2.void") + "</div>";
    host.innerHTML = html;

    /* victim block — the neighbour's data */
    const vic = $("heap-victim");
    if (vic) {
      const VCELLS = 48;
      const victimBytes = mz.prod > 0n ? mz.prod : mz.wrap;      /* a neighbour as big as our need */
      const corrupted = mz.victimCorrupted > victimBytes ? victimBytes : mz.victimCorrupted;
      const filled = victimBytes > 0n ? Number(corrupted * BigInt(VCELLS) / victimBytes) : 0;
      let v = "";
      for (let i = 0; i < VCELLS; i++) v += "<div class='hcell " + (i < filled ? "oob" : "vclean") + "'></div>";
      vic.innerHTML = v;
      const lab = $("victim-lab");
      if (lab) {
        lab.textContent = corrupted > 0n
          ? t("m2.victimBad", { n: nfmt(corrupted) })
          : t("m2.victimOk");
        lab.className = "vlab " + (corrupted > 0n ? "bad" : "ok");
      }
    }

    const mid = $("h-mid-lab");
    if (mid) {
      if (mz.guard && mz.phase === "done" && usableLines() < mz.n) mid.innerHTML = t("m2.mid.none");
      else if (usable >= N) mid.innerHTML = t("m2.mid.fits");
      else mid.innerHTML = t("m2.mid.edge", { row: nfmt(usableLines()), b: nfmt(mz.wrap) });
    }
    const nl = $("h-need-lab");
    if (nl) nl.textContent = t("m2.need", { rows: nfmt(mz.n), bytes: nfmt(mz.prod) });
    status();
  }
  function status() {
    const el = $("alloc-status"); if (!el || !mz) return;
    const u = usableLines();
    const il = $("iter-lab");
    if (il) il.textContent = mz.guard && mz.phase === "done"
      ? t("m2.iterGuard")
      : t("m2.iterOf", { done: nfmt(mz.written), total: nfmt(mz.n) });
    const truncated = mz.wrap !== mz.prod;
    el.textContent =
      "CPU: " + nfmt(mz.n) + " × " + nfmt(mz.s) + " = " + nfmt(mz.prod) + (L() === "fr" ? " octets (exact)" : " bytes (exact)") + "\n" +
      (L() === "fr" ? "stocké (uint32) : " : "stored (uint32): ") + nfmt(mz.wrap)
      + (truncated ? (L() === "fr" ? "   ← TRONQUÉ modulo 2^32 (" : "   ← TRUNCATED modulo 2^32 (") + nfmt(mz.prod - mz.wrap) + (L() === "fr" ? " octets perdus)" : " bytes lost)") : "") + "\n" +
      (L() === "fr" ? "bloc accordé : " : "block granted: ") + nfmt(mz.wrap) + " B = " + nfmt(u) + (L() === "fr" ? " lignes · besoin : " : " rows · needed: ") + nfmt(mz.n) + (L() === "fr" ? " lignes" : " rows")
      + (mz.guard && mz.phase === "done" ? "" : (L() === "fr" ? " · écrit : " : " · written: ") + nfmt(mz.written) + " / " + nfmt(mz.n));
  }
  function stats() {
    if (!mz) return;
    const u = usableLines();
    $("c-exact").textContent = nfmt(mz.prod);
    $("c-block").textContent = nfmt(mz.wrap) + " B";
    $("c-written").textContent = (mz.guard && mz.phase === "done") ? "—" : nfmt(mz.written) + " / " + nfmt(mz.n);
    const oob = (mz.guard && mz.phase === "done") ? 0n : (mz.written > u ? mz.written - u : 0n);
    $("c-oob").textContent = nfmt(oob);
  }
  function renderCode() {
    const host = $("m2-code"); if (!host || !mz) return;
    const i = g2.step(), free = g2.isFree();
    const hot = (s) => "<span class='hot'>" + s + "</span>";
    if (!free && i <= 1) {
      host.innerHTML = "<div class='ctag'>" + t("code.alloc") + "</div><pre>"
        + "void *p = " + hot("malloc(nmemb * itemsize)") + ";\n"
        + "// nmemb = " + nfmt(mz.n) + " · itemsize = " + nfmt(mz.s) + "\n"
        + "// requested = " + nfmt(mz.prod) + (L() === "fr" ? " octets" : " bytes") + "</pre>";
      return;
    }
    if (!free && i === 2) {
      host.innerHTML = "<div class='ctag'>" + t("code.alloc") + "</div><pre>"
        + "void *p = malloc(nmemb * itemsize);\n"
        + "// " + (L() === "fr" ? "calcul : registre uint32" : "computation: uint32 register") + "\n"
        + "// " + (L() === "fr" ? "demandé" : "requested") + " = " + nfmt(mz.prod) + "\n"
        + "// malloc " + (L() === "fr" ? "reçoit" : "receives") + " = " + hot(nfmt(mz.wrap)) + "</pre>";
      return;
    }
    if (!free && i === 5) {
      host.innerHTML = "<div class='ctag'>" + t("code.garde") + "</div><pre>"
        + "if (<span class='gterm' data-g='itemsize'>itemsize</span> && nmemb &gt; <span class='gterm' data-g='sizemax'>SIZE_MAX</span> <span class='gterm' data-g='div'>/ itemsize</span>)\n"
        + "    <span class='gterm' data-g='null'>return NULL;</span>   // " + (L() === "fr" ? "échouer proprement" : "fail cleanly") + "\n"
        + "void *p = malloc(nmemb * itemsize);</pre>";
      host.querySelectorAll(".gterm").forEach(el => el.setAttribute("title", t("code.g." + el.dataset.g)));
      return;
    }
    const line = mz.written > 0n ? 1 : 0;
    host.innerHTML = "<div class='ctag'>" + t("code.loop") + "</div><pre class='"
      + "" + "'>"
      + "<span class='cl" + (line ? "" : " hot") + "'>void *p = malloc(nmemb * itemsize);   // " + nfmt(mz.wrap) + " B</span>\n"
      + "<span class='cl" + (line ? " hot" : "") + "'>for (size_t i = 0; i &lt; nmemb; i++)</span>\n"
      + "<span class='cl" + (line ? " hot" : "") + "'>    write_row(p, i);   // i = " + nfmt(mz.written) + "</span></pre>";
  }

  function stopPlay() { if (playTimer) { clearInterval(playTimer); playTimer = null; } }
  function togglePlay() {
    if (!mz) { mStart(); }
    if (!mz) return;
    if (playTimer) { stopPlay(); $("btn-play").textContent = t("m2.resume"); return; }
    if (mz.phase === "done") { mStart(true); }
    if (mz.phase === "cpu") mStep();
    const base = 340 / Number($("sel-speed").value);
    playTimer = setInterval(() => { if (mStep()) { stopPlay(); $("btn-play").textContent = t("m2.play"); } }, base);
    $("btn-play").textContent = t("m2.pause");
  }

  const g2 = guided({
    key: "g2",
    steps: C.GUIDED.m2,
    gate: (i) => {
      if (i === 0) return m2Granted;
      if (i === 1) return m2Touched;
      if (i === 2) return !!mz && mz.wrap !== mz.prod;
      if (i === 3) return !!mz && (mz.written > usableLines()) && mz.written > 0n;
      if (i === 4) return !!mz && mz.phase === "done";
      if (i === 5) return !!mz && mz.guard && mz.phase === "done" && usableLines() < mz.n;
      return false;
    },
    enter: (i, free) => {
      const showMalloc = !free && i === 0;
      const bMalloc = $("btn-malloc");
      if (bMalloc) bMalloc.style.display = showMalloc ? "" : "none";
      const slidersOn = free || i >= 1;
      ["s-n", "n-n", "s-s", "n-s"].forEach(id => { $(id).disabled = !slidersOn; });
      const transport = free || i >= 3;
      ["btn-play", "btn-step", "btn-mreset", "sel-speed"].forEach(id => { $(id).disabled = !transport; });
      $("guard-switch").disabled = !(free || i >= 5);
      document.querySelectorAll(".chip-scen[data-mscen]").forEach(b => { b.style.display = (free || i === 2) ? "" : "none"; });
      $("heap-victim").parentElement.hidden = !(free || i >= 4);
      renderCode();
    },
    free: () => {
      ["s-n", "n-n", "s-s", "n-s", "btn-play", "btn-step", "btn-mreset", "sel-speed", "guard-switch"].forEach(id => { $(id).disabled = false; });
      document.querySelectorAll(".chip-scen[data-mscen]").forEach(b => { b.style.display = ""; });
      $("btn-malloc").style.display = "none";
      $("heap-victim").parentElement.hidden = false;
      renderCode();
    },
    demo: (i) => {
      if (i === 0) grantBlock();
      else if (i === 1) { $("s-n").value = 120; $("n-n").value = "120"; $("s-s").value = 40; $("n-s").value = "40"; m2Touched = true; mStart(); }
      else if (i === 2) ghostScenario();
      else if (i === 3 || i === 4) { ghostScenario(); setTimeout(togglePlay, 500); }
      else if (i === 5) { $("guard-switch").checked = true; $("s-n").value = 65536; $("n-n").value = "65536"; $("s-s").value = 65536; $("n-s").value = "65536"; mStart(); }
    }
  });
  function grantBlock() {
    m2Granted = true;
    $("s-n").value = 40; $("n-n").value = "40";
    $("s-s").value = 100; $("n-s").value = "100";
    $("guard-switch").checked = false;
    mStart();
    /* stop right after the allocation: no writes in step 1 */
    setTimeout(() => { if (mz && mz.phase === "write") { stopPlay(); } }, 520);
    g2.check();
  }
  function ghostScenario() {
    m2Touched = true;
    $("s-n").value = 65536; $("n-n").value = "65536";
    $("s-s").value = 65536; $("n-s").value = "65536";
    $("guard-switch").checked = false;
    mStart();
    g2.check();
  }

  /* =================================================================
     M4 — exercises (server-side grading)
     ================================================================= */
  function renderExercises() {
    const host = $("ex-list"); host.innerHTML = "";
    C.EX_META.forEach(exMeta => {
      const card = document.createElement("div");
      card.className = "ex"; card.dataset.ex = exMeta.id;
      let ctrl = "";
      if (exMeta.ctrl === "pair") {
        ctrl = "<div class='exctrl'>"
          + "<label>" + pick(exMeta.a.label) + "</label><input type='range' class='exr' data-k='a' min='" + exMeta.a.min + "' max='" + exMeta.a.max + "' step='100' value='" + exMeta.a.def + "'>"
          + "<input type='text' class='mono exn' data-k='a' value='" + exMeta.a.def + "'>"
          + "<span style='font-weight:800'>×</span>"
          + "<label>" + pick(exMeta.b.label) + "</label><input type='range' class='exr' data-k='b' min='" + exMeta.b.min + "' max='" + exMeta.b.max + "' step='1' value='" + exMeta.b.def + "'>"
          + "<input type='text' class='mono exn' data-k='b' value='" + exMeta.b.def + "'>"
          + "<span class='prod' data-prod></span>"
          + "</div>";
      } else if (exMeta.ctrl === "num") {
        ctrl = "<div class='exctrl'><label>" + (L() === "fr" ? "Réponse" : "Answer") + "</label>"
          + "<input type='text' class='mono exx' style='width:150px' placeholder=\"" + t("ex.numPh") + "\">"
          + "<span class='hint' style='margin-left:6px'>" + t("ex.numHint") + "</span></div>";
      } else {
        ctrl = "<div class='opts'>" + shuffled(exMeta.options).map(o =>
          "<label data-choice=\"" + o.id + "\"><input type='radio' name='r-" + exMeta.id + "'> " + pick(o.label) + "</label>").join("") + "</div>";
      }
      card.innerHTML =
        "<div class='exhead'><h3>" + pick(exMeta.title) + "</h3>"
        + "<span class='pill pts'>" + t("ex.pts") + "</span><span class='pill state ko'>" + t("ex.todo") + "</span></div>"
        + "<p>" + pick(exMeta.text) + "</p>"
        + "<p class='hint'>💡 " + pick(exMeta.hint) + "</p>"
        + ctrl
        + "<div class='exend' style='margin-top:10px;text-align:right'><button class='exbtn'>" + t("ex.submit") + "</button></div>"
        + "<div class='feedback'></div><div class='why'></div><div class='solut'></div>";
      host.appendChild(card);
    });
    bindExercises();
    paintExercises();
  }
  function shuffled(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const x = a[i]; a[i] = a[j]; a[j] = x; }
    return a;
  }
  function paintExercises() {
    /* LIGHT state update: pills, buttons, solved state. Never rebuilds the
       cards (that would wipe typed answers and the revealed solution). */
    const my = A.state();
    document.querySelectorAll(".ex").forEach(card => {
      const id = card.dataset.ex;
      const solved = (my.lab || []).indexOf(id) >= 0;
      const wasSolved = card.classList.contains("solved");
      card.classList.toggle("solved", solved);
      const btn = card.querySelector(".exbtn");
      if (btn) {
        if (solved) { btn.disabled = true; btn.textContent = t("ex.solved"); }
        else if (wasSolved) { /* score reset → give the challenge back */
          btn.disabled = false; btn.textContent = t("ex.submit");
          const sol = card.querySelector(".solut"); if (sol) sol.textContent = "";
          const f = card.querySelector(".feedback"); if (f) { f.className = "feedback"; f.textContent = ""; }
          const w = card.querySelector(".why"); if (w) w.innerHTML = "";
        }
      }
      const pill = card.querySelector(".pill.state");
      if (pill) { pill.textContent = solved ? t("ex.okPill") : t("ex.todo"); pill.className = "pill state " + (solved ? "ok" : "ko"); }
    });
  }
  function bindExercises() {
    document.querySelectorAll(".ex").forEach(card => {
      const meta = C.EX_META.find(m => m.id === card.dataset.ex);
      const prodEl = card.querySelector("[data-prod]");
      const updateProd = () => {
        if (!prodEl) return;
        const a = card.querySelector(".exn[data-k='a']").value, b = card.querySelector(".exn[data-k='b']").value;
        if (!/^\d+$/.test(a) || !/^\d+$/.test(b)) return;
        const exact = toB(a) * toB(b);
        const wrap = meta.id === "D1" ? M.wrapI32(exact) : M.wrapU32(exact);
        prodEl.innerHTML = "= " + nfmt(exact) + " · " + (meta.id === "D1" ? "int32 " : "uint32 ") + nfmt(wrap);
        prodEl.classList.toggle("bad", wrap < 0n || wrap === 0n);
      };
      card.querySelectorAll(".exr, .exn").forEach(el => el.addEventListener("input", () => {
        const k = el.dataset.k;
        const r = card.querySelector(".exr[data-k='" + k + "']"), n = card.querySelector(".exn[data-k='" + k + "']");
        if (el === r) n.value = r.value; else if (/^\d+$/.test(n.value)) r.value = n.value;
        updateProd();
      }));
      if (meta.ctrl === "pair") updateProd();

      card.querySelector(".exbtn").addEventListener("click", async () => {
        const id = card.dataset.ex;
        const body = { exId: id };
        if (meta.ctrl === "pair") {
          body.a = card.querySelector(".exn[data-k='a']").value.trim();
          body.b = card.querySelector(".exn[data-k='b']").value.trim();
          if (!/^\d+$/.test(body.a) || !/^\d+$/.test(body.b)) { fb(card, false, t("ex.intOnly")); return; }
        } else if (meta.ctrl === "num") {
          body.x = card.querySelector(".exx").value.trim();
          if (!body.x) { fb(card, false, t("ex.numOnly")); return; }
        } else {
          const sel = card.querySelector("input[type='radio']:checked");
          if (!sel) { fb(card, false, t("ex.pick")); return; }
          body.choice = sel.closest("label").dataset.choice;
        }
        const btn = card.querySelector(".exbtn");
        btn.disabled = true; btn.textContent = t("ex.wait");
        const r = await A.api("/api/check", { method: "POST", body: JSON.stringify(body) });
        btn.disabled = false; btn.textContent = t("ex.submit");
        const d = r.data || {};
        if (d.graded === false) { fb(card, false, t("practice.on")); return; }
        if (d.solved) {
          card.classList.add("solved");
          card.querySelector(".solut").textContent = pick(d.explain) || "";
          card.querySelector(".why").innerHTML = "";
          fb(card, true, t("ex.correct"));
          A.refresh();
          if (d.first) A.toast(t("toast.solved", { p: d.points }));
        } else {
          let extra = "";
          if (meta.optionWhy && body.choice && meta.optionWhy[body.choice]) {
            extra = "<span class='whyopt'>" + pick(meta.optionWhy[body.choice]) + "</span>";
          }
          card.querySelector(".why").innerHTML = extra;
          fb(card, false, t("fb." + (d.code || "format")));
        }
      });
    });
  }
  function fb(card, ok, msg) {
    const f = card.querySelector(".feedback");
    f.className = "feedback " + (ok ? "ok" : "ko");
    f.textContent = msg;
  }

  /* =================================================================
     Init
     ================================================================= */
  function init() {
    /* M0 */
    $("m0").addEventListener("click", e => {
      if (e.target.closest("#story-next")) { if (storyIdx < C.STORY.length - 1) storyIdx++; renderStoryStep(); }
      else if (e.target.closest("#story-prev")) { if (storyIdx > 0) storyIdx--; renderStoryStep(); }
      else if (e.target.closest(".js-ref-open")) {
        e.preventDefault();
        const d = $("m0-refresher"); d.open = true; d.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    });
    renderStoryStep();

    /* M1 */
    syncPair("s-q", "n-q", () => { m1Touched = true; calcUpdate(); });
    syncPair("s-p", "n-p", () => { m1Touched = true; calcUpdate(); });
    document.querySelectorAll("#type-seg button").forEach(b => b.addEventListener("click", () => setType(b.dataset.t)));
    document.querySelectorAll(".chip-scen[data-scen]").forEach(b => b.addEventListener("click", () => {
      if (b.dataset.scen === "facture") { replayIncident(); A.toast(t("toast.scen1"), 4000); }
      else { setType("i64"); A.toast(t("toast.scen2"), 4000); }
    }));
    setM1("215", "9999999");
    calcUpdate();
    renderBinRefresher();
    g1.render();

    /* M2 */
    $("btn-malloc").addEventListener("click", grantBlock);
    m2Sync("s-n", "n-n");
    m2Sync("s-s", "n-s");
    $("guard-switch").addEventListener("change", () => mStart());
    $("btn-play").addEventListener("click", togglePlay);
    $("btn-step").addEventListener("click", () => { if (!mz && !mStart()) return; mStep(); });
    $("btn-mreset").addEventListener("click", () => mStart());
    document.querySelectorAll(".chip-scen[data-mscen]").forEach(b => b.addEventListener("click", () => {
      if (b.dataset.mscen === "fantome") { ghostScenario(); }
      else {
        m2Touched = true;
        $("s-n").value = 42950; $("n-n").value = "42950";
        $("s-s").value = 100000; $("n-s").value = "100000";
        $("guard-switch").checked = true;
        mStart();
      }
    }));
    $("guard-switch").checked = false;
    $("s-n").value = 42950; $("n-n").value = "42950";
    $("s-s").value = 100000; $("n-s").value = "100000";
    g2.render();
    mStart(true);

    /* M3 — CVEs */
    const cveHost = $("cve-list");
    cveHost.innerHTML = C.CVES.map(c =>
      "<details class='incident'><summary><span class='itag'>" + pick(c.tag) + "</span> " + pick(c.title) + "</summary>"
      + "<div class='ibody'>" + pick(c.body).map(p => "<p>" + p + "</p>").join("") + "</div></details>"
    ).join("");

    /* M4 */
    renderExercises();
    A.onState(paintExercises);
    A.onLang(() => { renderStoryStep(); renderBinRefresher(); g1.render(); g2.render(); renderExercises(); renderCode(); });

    /* practice-mode banner */
    const note = $("practice-note");
    if (note) A.onState(() => { note.hidden = !!A.state().graded; });
  }

  window.ACT0 = { init };
})();
