"use strict";
/* =====================================================================
   Ambassador Sprint — Act 3 « Lead dev review » (Snyk ignore requests)

   The participant is the LEAD DEV. On each ignore request filed by a
   teammate, the screen shows what a lead looks at: the CODE (several
   files, tabs — big panel on the left) next to the DEV'S REQUEST (their
   explicit explanation, on the right) — and two buttons decide:
   [✓ Accept the request] / [✕ Reject it].

   Some requests hold: a real code proof, or a real acceptance contract
   (control, owner, expiry). Others must be refused: "we check malloc",
   "nobody complained", "never happens in practice".
   The decision lives ONLY in answers.json — `claim` on screen is what
   the dev says, never what the lead must answer. Silent submit →
   debrief (YOUR six decisions) → correction (the lead's analysis,
   revealed ONCE — then the decisions are locked, client AND server).
   Practice mode: playable; no analysis is ever revealed (no key).
   Test hooks (smoke only): window.ACT3._test
   ===================================================================== */
(function () {
  const A = window.APP, $ = A.$, t = A.t, CL = window.SPRINT_CODE;
  const pick = (x) => CL.gloss(A.pick(x));
  const C = window.SPRINT_CONTENT;
  const TK = C.REVIEWS;

  let host = null, top = null, rail = null, stage = null;
  let opened = {};                  // {id:true} — read requests
  let decisions = {};               // {id:"accept"|"reject"}
  let openFile = {};                // {id:fileIndex} — the active code tab
  let openId = null;
  let result = null, submitted = false;
  let view = "debrief";             // "debrief" | "correction"
  let locked = false;               // opening the correction locks the decisions
  let practice = false;             // no key on this instance

  /* ---------------- utils ---------------- */
  function esc(s) {
    return String(CL.gloss(s == null ? "" : s)).replace(/[&<>"']/g, c => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[c]));
  }
  const byId = (id) => TK.find(x => x.id === id);
  function sevLetter(s) { return String(s || "?").charAt(0).toUpperCase(); }
  function infoBtn(key) {
    const tip = esc(t(key));
    return "<button type='button' class='info-i' data-tip='" + tip + "' aria-label='" + tip + "'>i</button>";
  }
  function plural(n, one, many) { return n + " " + t(n === 1 ? one : many); }
  function epssNum(str) {
    const n = Number(String(str || "").replace(/[^\d,.]/g, "").replace(",", "."));
    return isFinite(n) ? Math.max(0, Math.min(100, n)) : 0;
  }
  function pctFmt(p) {
    if (p == null) return "—";
    return pick({ en: String(p), fr: String(p).replace(".", ",") });
  }
  function decLabel(d) { return d === "accept" ? t("a3.acceptShort") : d === "reject" ? t("a3.rejectShort") : "—"; }
  function decidedCount() { return TK.filter(x => decisions[x.id]).length; }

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
      .replace(/\b(uint32_t|uint64_t|uint8_t|size_t|unsigned|int|char|long|void|static|FILE|final|byte|public|private|class|var|return|List)\b/g, "<span class='tok-t'>$1</span>")
      .replace(/\b(if|else|for|while|throw|new|@PostMapping|@Min|@Max|@Valid|@RequestBody)\b/g, "<span class='tok-k'>$1</span>")
      .replace(/\b(malloc|calloc|memcpy|free|sizeof|fprintf|write_block|write_row|write_frame|safe_alloc|ledger\.save|ledger\.write|reconcile|page_oncall|checksum|checksum_of|log\.warn|refundFor|receiptFor|cart\.setTotal)\b/g, "<span class='tok-f'>$1</span>")
      .replace(/\b(SIZE_MAX|NULL|INT_MAX|UINT32_MAX|Integer\.MAX_VALUE|ERR_NOMEM)\b/g, "<span class='tok-c'>$1</span>")
      .replace(/\b(\d[\d_]*)\b/g, "<span class='tok-n'>$1</span>");
    if (comment) html += "<span class='tok-m'>" + esc(comment) + "</span>";
    return html;
  }
  function codeHTML(f) {
    return (f.code || []).map((line, i) => {
      const n = (f.first || 1) + i;
      return "<div class='cl" + (n === f.hot ? " hot" : "") + "'>"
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
        : "<span class='lab-metric'>" + esc(t("a3.decided")) + " " + decidedCount() + "/" + TK.length + "</span>");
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
    const dots = TK.map(x => "<i class='tdot" + (decisions[x.id] ? " on" : "") + "'></i>").join("");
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
      + "<div class='tread'>" + dots + "<span class='tnote'>" + esc(t("a3.decided")) + " " + decidedCount() + "/" + TK.length + "</span></div>"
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
    if (el) { el.textContent = t(key); el.classList.add("show"); setTimeout(() => el.classList.remove("show"), 3600); }
    else A.toast(t(key), 3000);
  }

  /* ---------------- the request list (accordion) ---------------- */
  function paintList() {
    stage.innerHTML = "<ol class='tlist' id='t4-list'>"
      + TK.map(x => rowHTML(x)).join("")
      + "</ol>";
    bindList();
  }

  function claimChip(claim) {
    return claim === "accept"
      ? "<span class='vchip tp claim'>" + esc(t("a3.claimAccept")) + "</span>"
      : "<span class='vchip fp claim'>" + esc(t("a3.claimFp")) + "</span>";
  }

  function rowHTML(a) {
    const isOpen = openId === a.id;
    const d = decisions[a.id];
    const iss = a.issue;
    return "<li class='trow" + (isOpen ? " open" : "") + "' data-id='" + a.id + "'>"
      + "<div class='ttop' role='button' tabindex='0' aria-expanded='" + isOpen + "'"
      + " aria-label='" + esc(t("a3.open")) + " · " + esc(pick(iss.title)) + "'>"
      +   "<div class='theader'>"
      +     "<span class='tpos tkid' title='" + esc(t("a3.ticket")) + "'>" + esc(a.id) + "</span>"
      +     "<span class='tsevbox " + iss.sev.toLowerCase() + "'>" + sevLetter(iss.sev) + "</span>"
      +     "<div class='ttitle-wrap'>"
      +       "<b class='ttitle'>" + esc(pick(iss.title)) + "</b>"
      +       "<span class='tsub'>" + esc(iss.source) + " · <b class='tcwe'>CWE-190</b>" + infoBtn("a1.cweInfo")
      +       " · " + esc(iss.service) + " · <span class='mono'>" + esc(iss.where) + "</span></span>"
      +     "</div>"
      +     claimChip(a.claim)
      +     (d ? "<span class='vchip mini dec " + d + "'>" + esc(decLabel(d)) + "</span>" : "")
      +     "<span class='tdetails'>" + esc(t("a1.details")) + "</span>"
      +   "</div>"
      +   "<div class='tsum'>" + esc(t("a3.reqFrom")) + " <b>" + esc(a.author.name) + "</b> · " + esc(a.author.team)
      +     "<span class='tsum-flow'>" + esc(plural(a.files.length, "a3.file1", "a3.files")) + "</span></div>"
      + "</div>"
      + (isOpen ? bodyHTML(a) : "")
      + "</li>";
  }

  function bodyHTML(a) {
    const nextUnread = nextUnreadId(a.id);
    const idx = openFile[a.id] || 0;
    const fAll = a.files.map(x => {
      const v = CL.variant(x) || x;                      // per-language file name + code
      return { first: x.first, hot: x.hot, file: v.file, code: v.code };
    });
    const f = fAll[idx] || fAll[0];
    const tabs = "<div class='ftabs' role='tablist'>"
      + fAll.map((x, i) => "<button type='button' class='ftab" + (i === idx ? " on" : "") + "' role='tab'"
      +   " aria-selected='" + (i === idx) + "' data-file='" + i + "' data-for='" + a.id + "' title='"
      +   esc(x.file) + "'>" + esc(x.file.split("/").pop()) + "</button>").join("")
      + "</div>";
    const codePanel = "<div class='rev-code'>" + tabs
      + "<div class='acode'><div class='acode-head'>" + esc(f.file) + "</div>"
      + "<pre class='tsnip big'>" + codeHTML(f) + "</pre></div></div>";

    const d = decisions[a.id];
    const requestCard = "<div class='rev-side'>"
      + "<div class='ign-card'>"
      +   "<div class='ign-head'>📨 " + esc(t("a3.reqFrom")) + " " + esc(a.author.name) + " — " + esc(a.author.team) + "</div>"
      +   "<div class='req-claim'>" + claimChip(a.claim) + "</div>"
      +   "<p class='ign-text req-text'>" + pick(a.request) + "</p>"
      + "</div>"
      + "<span class='tjustif-k'>" + esc(t("a3.decisionK")) + "</span>"
      + "<div class='vbtns' role='group' aria-label='" + esc(t("a3.decisionK")) + "'>"
      +   "<button type='button' class='vbtn acc" + (d === "accept" ? " sel" : "") + "' data-d='accept' data-dfor='" + a.id + "'"
      +     " aria-pressed='" + (d === "accept") + "'>✓ " + esc(t("a3.acceptBtn")) + "</button>"
      +   "<button type='button' class='vbtn rej" + (d === "reject" ? " sel" : "") + "' data-d='reject' data-dfor='" + a.id + "'"
      +     " aria-pressed='" + (d === "reject") + "'>✕ " + esc(t("a3.rejectBtn")) + "</button>"
      + "</div>"
      + "</div>";

    const iss = a.issue;
    const vuln = "<div class='ref-card vuln'>"
      + "<div class='ref-card-k'>" + esc(t("a3.vulnK")) + "</div>"
      + "<div class='vstats'>"
      +   "<div class='vstat'><span>" + esc(t("a1.sev")) + infoBtn("a1.cweInfo") + "</span>"
      +     "<b class='sv " + iss.sev.toLowerCase() + "'>" + esc(iss.sev) + "</b>"
      +     "<small>" + esc(t("a3.sevDesc", { cvss: iss.cvss })) + "</small></div>"
      +   "<div class='vstat'><span>" + esc(t("a1.epss")) + infoBtn("a1.epssInfo") + "</span>"
      +     "<b>" + esc(iss.epss) + "</b>"
      +     "<div class='epssbar'><i style='width:" + epssNum(iss.epss) + "%'></i></div>"
      +     "<small>" + esc(t("a1.epssPct")) + " " + pctFmt(iss.epssPct) + " · " + esc(t("a3.epssDesc")) + "</small></div>"
      +   "<div class='vstat risk'><span>" + esc(t("a3.riskK")) + "</span>"
      +     "<small class='risk-desc'>" + esc(t("a3.riskIf")) + " " + pick(iss.impact) + "</small></div>"
      + "</div></div>";
    const ref = "<div class='ign-ref'>" + esc(t("a2.refK")) + "</div>"
      + "<div class='adetail ref-detail'>"
      +   "<div class='adleft'>" + vuln
      +     "<div class='tmeta'>🎫 " + esc(a.id) + " · " + esc(t("a2.statusOpen")) + " · " + esc(t("a2.reported"))
      +     " " + esc(iss.source) + " · " + esc(iss.service) + " · <span class='mono'>" + esc(iss.where) + "</span></div>"
      +   "</div>"
      +   "<div class='adright ref-txt'>"
      +     "<div class='ref-card'><div class='ref-card-k'>" + esc(t("a3.claimK")) + "</div>"
      +       "<div class='tsum ref-sum'>" + pick(iss.summary) + "</div></div>"
      +     "<div class='ref-card'><div class='ref-card-k'>" + esc(t("a3.ctxK")) + "</div>"
      +       "<p class='tctx'>" + pick(iss.context) + "</p></div>"
      +   "</div>"
      + "</div>";

    return "<div class='tbody'>"
      + "<div class='rev-grid'>" + codePanel + requestCard + "</div>"
      + ref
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
    Array.prototype.forEach.call(stage.querySelectorAll("[data-d]"), b => {
      b.addEventListener("click", e => {
        e.stopPropagation();
        decisions[b.dataset.dfor] = b.dataset.d;
        render();                       // marks the chosen button
      });
    });
    Array.prototype.forEach.call(stage.querySelectorAll(".ftab"), b => {
      b.addEventListener("click", e => {
        e.stopPropagation();
        openFile[b.dataset.for] = Number(b.dataset.file) || 0;
        render();                       // switch the code file
      });
    });
    const nx = stage.querySelector("[data-next-open]");
    if (nx) nx.addEventListener("click", () => { const id = nextUnreadId(openId); if (id) toggleOpen(id); });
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
    if (TK.some(x => !decisions[x.id])) { showReason("a3.judgeAll"); return; }
    const btn = rail.querySelector("[data-submit]");
    if (btn) { btn.disabled = true; btn.textContent = t("a3.submitting"); }
    const r = await A.api("/api/review/submit", {
      method: "POST",
      body: JSON.stringify({ verdicts: decisions })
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

  /* ---------------- the correction: fetch THE analysis, once ---------------- */
  async function openCorrection() {
    if (!submitted) return;
    if (practice) { showReason("a1.corrPractice"); return; }
    if (result && result.per) { locked = true; view = "correction"; render(); return; }
    let d = {};
    try {
      const r = await A.api("/api/review/correction", { method: "POST", body: "{}" });
      d = (r && r.data) || {};
    } catch (e) { d = {}; }
    if (d.practice === true || d.graded === false) { practice = true; showReason("a1.corrPractice"); return; }
    if (!d.result) {
      /* 404 (vieille API), perte réseau, pas de soumission… : on l'annonce */
      A.toast(t(d.messageKey === "err.reviewIncomplete" ? d.messageKey : "err.correction"), 5200);
      return;
    }
    result = d.result;
    locked = true;                      // the decisions are final once the analysis is read
    view = "correction";
    A.refresh();                        // only now may the header show the score
    render();
    if (host.scrollIntoView) host.scrollIntoView({ block: "start", behavior: "smooth" });
  }

  /* ---------------- the correction: the lead's analysis ---------------- */
  function decChip(d, truth) {
    return "<span class='vchip dec " + d + (truth ? " truth" : "") + "'>" + esc(decLabel(d)) + "</span>";
  }

  function paintCorrection() {
    const rows = result.per.map((p, i) => {
      const a = byId(p.id);
      const iss = a ? a.issue : { title: { en: p.id, fr: p.id }, sev: "High" };
      return "<div class='corr'>"
        + "<span class='corr-num'>" + (i + 1) + "</span>"
        + "<div class='corr-main'>"
        +   "<div class='corr-head'>"
        +     "<span class='tsevbox sm " + iss.sev.toLowerCase() + "'>" + sevLetter(iss.sev) + "</span>"
        +     "<b class='corr-title'>" + esc(p.id) + " · " + esc(pick(iss.title)) + "</b>"
        +     decChip(p.truth, true)
        +   "</div>"
        +   "<div class='ign-doc model'><b class='ign-k'>⚖ " + esc(t("a3.modelK")) + "</b>"
        +     "<p class='ign-text'>" + pick(p.why || { en: "", fr: "" }) + "</p></div>"
        +   "<div class='corr-you'>" + esc(t("a3.youDecided")) + " " + (p.you ? decChip(p.you) : "—")
        +     " <span class='rchip " + (p.ok ? "d0" : "dfar") + "'>" + esc(p.ok ? t("a2.right") : t("a2.wrong")) + "</span></div>"
        + "</div></div>";
    }).join("");
    stage.innerHTML =
      "<div class='lab-stage-in'>"
      + "<div class='rhead'><h3>" + esc(t("a3.corrH")) + "</h3>"
      + "<p class='hint'>" + esc(t("a3.corrIntro")) + "</p></div>"
      + "<div class='corr-list'>" + rows + "</div>"
      + "<div class='ttakeaway'>" + pick(C.REVIEW.takeaway) + "</div>"
      + "</div>";
  }

  /* ---------------- the debrief: YOUR six decisions ---------------- */
  function paintRecap() {
    const mine = TK.map(a => {
      const d = decisions[a.id];
      return "<li class='rrow'>"
        + "<span class='rpos tkid'>" + esc(a.id) + "</span>"
        + "<span class='tsevbox sm " + a.issue.sev.toLowerCase() + "'>" + sevLetter(a.issue.sev) + "</span>"
        + "<b class='rt'>" + esc(pick(a.issue.title)) + "</b>"
        + claimChip(a.claim)
        + (d ? decChip(d) : "<span class='vchip'>—</span>")
        + "</li>";
    }).join("");
    stage.innerHTML =
      "<div class='lab-stage-in'>"
      + "<div class='rhead'><h3>" + esc(t("a3.debriefH")) + "</h3>"
      + "<p class='hint'>" + esc(t("a3.resIntro")) + "</p></div>"
      + "<div class='rgrid one'>"
      +   "<div class='rpanel'><h4>" + esc(t("a3.yourDecisions")) + "</h4>"
      +     "<ol class='rrank'>" + mine + "</ol></div>"
      + "</div>"
      + "<div class='ttakeaway'>" + pick(C.REVIEW.takeaway) + "</div>"
      + "</div>";
  }

  function reset() {
    submitted = false; result = null; opened = {}; decisions = {}; openFile = {}; openId = null;
    view = "debrief"; locked = false; practice = false;
    render();
  }

  /* ---------------- exports ---------------- */
  window.ACT3 = {
    init,
    _test: {
      state: () => ({ opened, decisions, openFile, openId, submitted, result, view, locked, practice }),
      open: (id) => toggleOpen(id),
      decide: (id, d) => { decisions[id] = d; render(); },
      file: (id, i) => { openFile[id] = i; render(); },
      submit: () => submit(),
      correction: () => openCorrection(),
      debrief: () => { view = "debrief"; render(); },
      reset: () => reset()
    }
  };
})();
