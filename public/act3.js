"use strict";
/* =====================================================================
   Ambassador Sprint — Act 3 « Ignore request » (Snyk workflow)

   Six Snyk issues. The participant IS the developer: they qualify the
   alert (Faux positif / Vrai positif) and write the one-line reason that
   goes into the ignore request — why it is a false positive, or why the
   risk is accepted (compensating control, owner, expiry). The verdict
   lives ONLY in answers.json: nothing on screen hints at it before the
   correction, where the request THAT HOLDS is revealed (the proof, or
   the acceptance contract).

   Flow: expand each issue → two buttons + the dev's reason → file the
   requests (silent submit) → debrief (YOUR requests only) → correction
   (the truth + the request that holds — once, then locked).
   Practice mode: playable; no truth is ever revealed (no key).
   Test hooks (smoke only): window.ACT3._test
   ===================================================================== */
(function () {
  const A = window.APP, $ = A.$, t = A.t, pick = A.pick;
  const C = window.SPRINT_CONTENT;
  const TK = C.IGNORES;

  let host = null, top = null, rail = null, stage = null;
  let opened = {};                  // {id:true} — read issues
  let verdicts = {};                // {id:"fp"|"tp"}
  let proofs = {};                  // {id:text} — the dev's reason in the request
  let openId = null;
  let result = null, submitted = false;
  let view = "debrief";             // "debrief" | "correction"
  let locked = false;               // opening the correction locks the requests
  let practice = false;             // no key on this instance

  /* ---------------- utils ---------------- */
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, c => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[c]));
  }
  const byId = (id) => TK.find(x => x.id === id);
  function sevLetter(s) { return String(s || "?").charAt(0).toUpperCase(); }
  function infoBtn(key) {
    const tip = esc(t(key));
    return "<button type='button' class='info-i' data-tip='" + tip + "' aria-label='" + tip + "'>i</button>";
  }
  function pctFmt(p) {
    if (p == null) return "—";
    return pick({ en: String(p), fr: String(p).replace(".", ",") });
  }
  function epssNum(str) {
    const n = Number(String(str || "").replace(/[^\d,.]/g, "").replace(",", "."));
    return isFinite(n) ? Math.max(0, Math.min(100, n)) : 0;
  }
  function plural(n, one, many) { return n + " " + t(n === 1 ? one : many); }
  function flowCount(a) {
    return plural(a.flowSteps, "a1.step1", "a1.steps") + " " + t("a1.inWord") + " "
         + plural(a.flowFiles, "a1.file1", "a1.files");
  }
  function flowHead(a) {
    return t(a.flowLabel === "through" ? "a1.flowHeadThrough" : "a1.flowHeadData") + " · " + flowCount(a);
  }
  function verdictLabel(v) { return v === "tp" ? t("a2.tpBtn") : t("a2.fpBtn"); }
  function reasonLabel(v) { return v === "tp" ? t("a3.whyTp") : v === "fp" ? t("a3.whyFp") : t("a3.whyGeneric"); }
  function filedCount() { return TK.filter(x => verdicts[x.id]).length; }

  /* light syntax colouring for the code excerpts (trusted content, escaped) */
  function hlLine(line) {
    let code = line, comment = "";
    const ci = line.indexOf("//");
    if (ci >= 0) { code = line.slice(0, ci); comment = line.slice(ci); }
    else {
      const hi = line.indexOf("/*");
      if (hi >= 0) {
        const end = line.indexOf("*/", hi);
        code = line.slice(0, hi);
        comment = line.slice(hi);
        if (end >= 0) { code += line.slice(end + 2); }
      }
    }
    let html = esc(code)
      .replace(/(&quot;[^&]*?&quot;|&#39;[^&]*?&#39;)/g, "<span class='tok-s'>$1</span>")
      .replace(/\b(uint32_t|uint64_t|uint8_t|size_t|unsigned|int|char|long|void|static|FILE|final|byte|var|FROM|SELECT)\b/g, "<span class='tok-t'>$1</span>")
      .replace(/\b(if|else|for|while|return|throw|new)\b/g, "<span class='tok-k'>$1</span>")
      .replace(/\b(malloc|memcpy|free|sizeof|fprintf|write_block|write_frame|safe_alloc|ledger\.save|reconcile|invoice\.add)\b/g, "<span class='tok-f'>$1</span>")
      .replace(/\b(SIZE_MAX|NULL|INT_MAX|UINT32_MAX|Integer\.MAX_VALUE)\b/g, "<span class='tok-c'>$1</span>")
      .replace(/\b(\d[\d_]*)\b/g, "<span class='tok-n'>$1</span>");
    if (comment) html += "<span class='tok-m'>" + esc(comment) + "</span>";
    return html;
  }
  function codeHTML(a) {
    return (a.code || []).map((line, i) => {
      const n = (a.codeFirst || 1) + i;
      return "<div class='cl" + (n === a.codeHot ? " hot" : "") + "'>"
        + "<span class='cln'>" + n + "</span><span class='cc'>" + hlLine(line) + "</span></div>";
    }).join("");
  }

  /* ---------------- boot ---------------- */
  function init() {
    host = $("a3-scene"); if (!host) return;
    host.innerHTML =
      "<div class='a1lab' id='a3-lab'>"
      + "<div class='lab-top' id='a3-top'></div>"
      + "<div class='lab-grid'>"
      +   "<aside class='lab-rail' id='a3-rail'></aside>"
      +   "<section class='lab-stage' id='a3-stage'></section>"
      + "</div></div>";
    top = $("a3-top"); rail = $("a3-rail"); stage = $("a3-stage");
    A.onLang(render);
    render();
  }

  function render() {
    if (!host) return;
    paintTop();
    paintRail();
    if (submitted) (view === "correction" && result ? paintCorrection() : paintRecap());
    else paintList();
  }

  /* ---------------- top bar ---------------- */
  function paintTop() {
    const revealed = result && typeof result.total === "number";
    const metric = revealed
      ? "<span class='lab-metric metric-ok'>" + esc(t("a3.score", { t: result.total, m: result.max })) + "</span>"
      : (submitted
        ? "<span class='lab-metric'>" + esc(t("a3.submittedChip")) + "</span>"
        : "<span class='lab-metric'>" + esc(t("a3.filed")) + " " + filedCount() + "/" + TK.length + "</span>");
    top.innerHTML =
      "<div class='lab-brand'>"
      +   "<span class='lab-kicker'>" + esc(t("a3.kicker")) + "</span>"
      +   "<div class='lab-title-wrap'><h2>" + esc(t("a3.title")) + "</h2>"
      +   "<span class='lab-sub'>" + esc(t("a3.sub")) + "</span></div>"
      + "</div>"
      + (A.state().graded ? "" : "<span class='lab-metric practice-chip'>" + esc(t("a1.modePractice")) + "</span>")
      + metric;
  }

  /* ---------------- rail: the ONE instruction ---------------- */
  function paintRail() {
    const dots = TK.map(x => "<i class='tdot" + (verdicts[x.id] ? " on" : "") + "'></i>").join("");
    let bottom;
    if (submitted) {
      const score = (result && typeof result.total === "number")
        ? "<div class='lab-done'>" + esc(t("a3.score", { t: result.total, m: result.max })) + "</div>" : "";
      if (view === "correction") {
        bottom = score
          + "<button class='lab-cta ghost-cta' data-debrief='1'>" + esc(t("a1.backDebrief")) + "</button>"
          + "<div class='lab-fb hint'>" + esc(t("a3.lockedNote")) + "</div>";
      } else {
        bottom = score
          + "<button class='lab-cta' data-correction='1'>" + esc(t("a1.corrBtn")) + "</button>"
          + (locked
            ? "<div class='lab-fb hint'>" + esc(t("a3.lockedNote")) + "</div>"
            : "<button class='lab-cta ghost-cta' data-retry='1'>" + esc(t("a3.retry")) + "</button>");
      }
    } else {
      bottom = "<button class='lab-cta' data-submit='1'>" + esc(t("a3.submit")) + "</button>";
    }
    rail.innerHTML =
      "<div class='lab-rail-in'>"
      + "<h3 class='lab-h3'>" + esc(t("a3.railH")) + "</h3>"
      + "<p class='lab-lead'>" + esc(t("a3.hint")) + "</p>"
      + "<div class='tread'>" + dots + "<span class='tnote'>" + esc(t("a3.filed")) + " " + filedCount() + "/" + TK.length + "</span></div>"
      + (A.state().graded ? "" : "<div class='lab-fb hint'>" + esc(t("a2.practice")) + "</div>")
      + "<div class='creason'></div>"
      + bottom
      + "</div>";
    bindRail();
  }

  function bindRail() {
    const sb = rail.querySelector("[data-submit]");
    if (sb) sb.addEventListener("click", () => submit());
    const rb = rail.querySelector("[data-retry]");
    if (rb) rb.addEventListener("click", () => reset());
    const cb = rail.querySelector("[data-correction]");
    if (cb) cb.addEventListener("click", () => openCorrection());
    const db = rail.querySelector("[data-debrief]");
    if (db) db.addEventListener("click", () => { view = "debrief"; render(); });
  }

  function showReason(key) {
    const el = rail.querySelector(".creason");
    if (el) { el.textContent = t(key); el.classList.add("show"); setTimeout(() => el.classList.remove("show"), 3200); }
    else A.toast(t(key), 3000);
  }

  /* ---------------- the issue list (accordion) ---------------- */
  function paintList() {
    stage.innerHTML = "<ol class='tlist' id='t3-list'>"
      + TK.map(x => rowHTML(x)).join("")
      + "</ol>";
    bindList();
  }

  function rowHTML(a) {
    const isOpen = openId === a.id;
    const v = verdicts[a.id];
    return "<li class='trow" + (isOpen ? " open" : "") + "' data-id='" + a.id + "'>"
      + "<div class='ttop' role='button' tabindex='0' aria-expanded='" + isOpen + "'"
      + " aria-label='" + esc(t("a3.open")) + " · " + esc(pick(a.title)) + "'>"
      +   "<div class='theader'>"
      +     "<span class='tpos tkid' title='" + esc(t("a3.ticket")) + "'>" + esc(a.id) + "</span>"
      +     "<span class='tsevbox " + a.sev.toLowerCase() + "'>" + sevLetter(a.sev) + "</span>"
      +     "<div class='ttitle-wrap'>"
      +       "<b class='ttitle'>" + esc(pick(a.title)) + "</b>"
      +       "<span class='tsub'>" + esc(a.source) + " · <b class='tcwe'>CWE-190</b>" + infoBtn("a1.cweInfo")
      +       " · " + esc(a.service) + " · <span class='mono'>" + esc(a.where) + "</span></span>"
      +     "</div>"
      +     (v ? "<span class='vchip mini " + v + "'>" + esc(verdictLabel(v)) + "</span>" : "")
      +     "<span class='tdetails'>" + esc(t("a1.details")) + "</span>"
      +   "</div>"
      +   "<div class='tsum'>" + pick(a.summary) + "<span class='tsum-flow'>" + esc(flowCount(a)) + "</span></div>"
      + "</div>"
      + (isOpen ? bodyHTML(a) : "")
      + "</li>";
  }

  function bodyHTML(a) {
    const nextUnread = nextUnreadId(a.id);
    const files = [];
    a.flow.forEach(s => { if (files.indexOf(s.file) < 0) files.push(s.file); });
    const flow = "<div class='aflow'><div class='aflow-head'>" + esc(flowHead(a)) + "</div>"
      + files.map(f => {
          const steps = a.flow.filter(s => s.file === f);
          return "<div class='aflow-file'>" + esc(f) + "<span>" + esc(plural(steps.length, "a1.step1", "a1.steps")) + "</span></div>"
            + steps.map(s => "<div class='astep'>"
              + "<span class='aline'>" + esc(s.line) + "</span>"
              + "<span class='atext'>" + esc(s.text) + "</span>"
              + (s.tag ? "<span class='atag " + s.tag.toLowerCase() + "'>" + s.tag + "</span>" : "")
              + "<span class='astepno'>" + esc(s.step) + "</span></div>").join("");
        }).join("")
      + "</div>";
    const stats = "<div class='tstats'>"
      + "<div class='tstat'><span>" + esc(t("a1.sev")) + "</span><b class='sv " + a.sev.toLowerCase() + "'>"
      +   a.sev + "</b></div>"
      + "<div class='tstat'><span>" + esc(t("a1.cvss")) + "</span><b>" + a.cvss + "</b></div>"
      + "<div class='tstat'><span>" + esc(t("a1.epss")) + infoBtn("a1.epssInfo") + "</span><b>" + a.epss + "</b>"
      +   "<div class='epssbar'><i style='width:" + epssNum(a.epss) + "%'></i></div>"
      +   "<small class='epss-pct'>" + esc(t("a1.epssPct")) + " " + pctFmt(a.epssPct) + "</small></div>"
      + "</div>";
    const v = verdicts[a.id];
    const form = "<div class='vjudge'>"
      + "<span class='tjustif-k'>📝 " + esc(t("a3.formK")) + "</span>"
      + "<div class='vbtns' role='group' aria-label='" + esc(t("a2.verdictQ")) + "'>"
      +   "<button type='button' class='vbtn fp" + (v === "fp" ? " sel" : "") + "' data-v='fp' data-vfor='" + a.id + "'"
      +     " aria-pressed='" + (v === "fp") + "'>✕ " + esc(t("a2.fpBtn")) + "</button>"
      +   "<button type='button' class='vbtn tp" + (v === "tp" ? " sel" : "") + "' data-v='tp' data-vfor='" + a.id + "'"
      +     " aria-pressed='" + (v === "tp") + "'>⚠ " + esc(t("a2.tpBtn")) + "</button>"
      + "</div>"
      + "<span class='tjustif-k proof-k'>" + esc(reasonLabel(v)) + "</span>"
      +   "<textarea class='tjustif' rows='2' maxlength='240' data-p='" + a.id + "' placeholder='"
      +   esc(t("a3.proofPh")) + "'>" + esc(proofs[a.id] || "") + "</textarea>"
      + "</div>";
    return "<div class='tbody'>"
      + "<div class='adetail'>"
      +   "<div class='adleft'>" + flow + stats
      +     "<div class='tmeta'>🎫 " + esc(a.id) + " · " + esc(t("a2.statusOpen")) + " · " + esc(t("a2.reported"))
      +     " " + esc(a.source) + " · " + esc(a.service) + " · <span class='mono'>" + esc(a.where) + "</span></div>"
      +     "<p class='tctx'>" + pick(a.context) + "</p>"
      +   "</div>"
      +   "<div class='adright'><div class='acode'><div class='acode-head'>" + esc(a.codeFile) + "</div>"
      +     "<pre class='tsnip'>" + codeHTML(a) + "</pre></div></div>"
      + "</div>"
      + form
      + (nextUnread ? "<button class='tlink2' data-next-open='1'>" + esc(t("a3.next")) + "</button>" : "")
      + "</div>";
  }

  function bindList() {
    Array.prototype.forEach.call(stage.querySelectorAll(".ttop"), h => {
      h.addEventListener("click", () => toggleOpen(h.parentElement.dataset.id));
      h.addEventListener("keydown", e => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggleOpen(h.parentElement.dataset.id); }
      });
    });
    Array.prototype.forEach.call(stage.querySelectorAll("[data-v]"), b => {
      b.addEventListener("click", e => {
        e.stopPropagation();
        verdicts[b.dataset.vfor] = b.dataset.v;
        render();                       // re-render: marks the button, relabels the reason
      });
    });
    const nx = stage.querySelector("[data-next-open]");
    if (nx) nx.addEventListener("click", () => { const id = nextUnreadId(openId); if (id) toggleOpen(id); });
    Array.prototype.forEach.call(stage.querySelectorAll(".tjustif"), ta => {
      ta.addEventListener("input", () => { proofs[ta.dataset.p] = ta.value; });   // silent: no re-render
      ta.addEventListener("keydown", e => e.stopPropagation());
    });
  }

  function toggleOpen(id) {
    if (openId === id) { openId = null; render(); return; }
    openId = id;
    opened[id] = true;
    render();
    const row = stage.querySelector(".trow.open");
    if (row && row.scrollIntoView) row.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }
  function nextUnreadId(fromId) {
    const ids = TK.map(x => x.id);
    const i = ids.indexOf(fromId || "");
    if (i >= 0) { for (let k = i + 1; k < ids.length; k++) if (!opened[ids[k]]) return ids[k]; }
    for (let k = 0; k < ids.length; k++) if (!opened[ids[k]]) return ids[k];
    return null;
  }

  /* ---------------- submit + debrief ---------------- */
  async function submit() {
    if (submitted) return;
    if (TK.some(x => !verdicts[x.id])) { showReason("a3.judgeAll"); return; }
    if (TK.some(x => !(proofs[x.id] || "").trim())) { showReason("a3.proofAll"); return; }
    const btn = rail.querySelector("[data-submit]");
    if (btn) { btn.disabled = true; btn.textContent = t("a3.submitting"); }
    const r = await A.api("/api/ignore/submit", {
      method: "POST",
      body: JSON.stringify({ verdicts: verdicts, proofs: proofs })
    });
    if (btn) { btn.disabled = false; btn.textContent = t("a3.submit"); }
    const d = r.data || {};
    if (!d.ok) {
      if (d.messageKey === "err.locked") locked = true;
      A.toast(t(d.messageKey || "err.server"), 4000);
      render();
      return;
    }
    practice = d.practice === true || d.graded === false;
    result = null;                      // no answer travels before the correction
    submitted = true; view = "debrief";
    A.refresh();
    render();
    if (host.scrollIntoView) host.scrollIntoView({ block: "start", behavior: "smooth" });
  }

  /* ---------------- the correction: fetch THE answer, once ---------------- */
  async function openCorrection() {
    if (!submitted) return;
    if (practice) { showReason("a1.corrPractice"); return; }
    if (result && result.per) { locked = true; view = "correction"; render(); return; }
    let d = {};
    try {
      const r = await A.api("/api/ignore/correction", { method: "POST", body: "{}" });
      d = (r && r.data) || {};
    } catch (e) { d = {}; }
    if (d.practice === true || d.graded === false) { practice = true; showReason("a1.corrPractice"); return; }
    if (!d.result) {
      /* 404 (vieille API), perte réseau, pas de soumission… : on l'annonce */
      A.toast(t(d.messageKey === "err.ignoreIncomplete" ? d.messageKey : "err.correction"), 5200);
      return;
    }
    result = d.result;
    locked = true;                      // the requests are final once the answer is read
    view = "correction";
    A.refresh();                        // only now may the header show the score
    render();
    if (host.scrollIntoView) host.scrollIntoView({ block: "start", behavior: "smooth" });
  }

  /* ---------------- the correction: the request that holds ---------------- */
  function vchip(v, truth) {
    return "<span class='vchip " + v + (truth ? " truth" : "") + "'>" + esc(verdictLabel(v)) + "</span>";
  }

  function paintCorrection() {
    const rows = result.per.map((p, i) => {
      const a = byId(p.id);
      return "<div class='corr'>"
        + "<span class='corr-num'>" + (i + 1) + "</span>"
        + "<div class='corr-main'>"
        +   "<div class='corr-head'>"
        +     "<span class='tsevbox sm " + a.sev.toLowerCase() + "'>" + sevLetter(a.sev) + "</span>"
        +     "<b class='corr-title'>" + esc(pick(a.title)) + "</b>"
        +     vchip(p.truth, true)
        +   "</div>"
        +   "<p class='corr-why'><b class='rwhyk'>" + esc(t("a3.modelK")) + "</b>" + pick(p.why || { en: "", fr: "" }) + "</p>"
        +   "<div class='corr-you'>" + esc(t("a2.youSaid")) + " " + (p.you ? vchip(p.you) : "—")
        +     " <span class='rchip " + (p.ok ? "d0" : "dfar") + "'>" + esc(p.ok ? t("a2.right") : t("a2.wrong")) + "</span></div>"
        + "</div></div>";
    }).join("");
    stage.innerHTML =
      "<div class='lab-stage-in'>"
      + "<div class='rhead'><h3>" + esc(t("a3.corrH")) + "</h3>"
      + "<p class='hint'>" + esc(t("a3.corrIntro")) + "</p></div>"
      + "<div class='corr-list'>" + rows + "</div>"
      + "<div class='ttakeaway'>" + pick(C.IGNORE.takeaway) + "</div>"
      + "</div>";
  }

  /* ---------------- the debrief: YOUR requests only ---------------- */
  function paintRecap() {
    const mine = TK.map(a => {
      const v = verdicts[a.id];
      const why = (proofs[a.id] || "").trim()
        ? "<div class='rwhyyou'><b class='rwhyk'>" + esc(t("a3.yourRequest")) + "</b>" + esc(proofs[a.id]) + "</div>"
        : "<div class='rwhyyou empty'><b class='rwhyk'>" + esc(t("a3.yourRequest")) + "</b>" + esc(t("a3.noProof")) + "</div>";
      return "<li class='rrow'>"
        + "<span class='rpos tkid'>" + esc(a.id) + "</span>"
        + "<span class='tsevbox sm " + a.sev.toLowerCase() + "'>" + sevLetter(a.sev) + "</span>"
        + "<b class='rt'>" + esc(pick(a.title)) + "</b>"
        + (v ? vchip(v) : "<span class='vchip'>—</span>")
        + why
        + "</li>";
    }).join("");
    stage.innerHTML =
      "<div class='lab-stage-in'>"
      + "<div class='rhead'><h3>" + esc(t("a3.debriefH")) + "</h3>"
      + "<p class='hint'>" + esc(t("a3.resIntro")) + "</p></div>"
      + "<div class='rgrid one'>"
      +   "<div class='rpanel'><h4>" + esc(t("a3.yourRequests")) + "</h4>"
      +     "<ol class='rrank'>" + mine + "</ol></div>"
      + "</div>"
      + "<div class='ttakeaway'>" + pick(C.IGNORE.takeaway) + "</div>"
      + "</div>";
  }

  function reset() {
    submitted = false; result = null; opened = {}; verdicts = {}; proofs = {}; openId = null;
    view = "debrief"; locked = false; practice = false;
    render();
  }

  /* ---------------- exports ---------------- */
  window.ACT3 = {
    init,
    _test: {
      state: () => ({ opened, verdicts, proofs, openId, submitted, result, view, locked, practice }),
      open: (id) => toggleOpen(id),
      judge: (id, v) => { verdicts[id] = v; render(); },
      proof: (id, text) => { proofs[id] = text; },
      submit: () => submit(),
      correction: () => openCorrection(),
      debrief: () => { view = "debrief"; render(); },
      reset: () => reset()
    }
  };
})();
