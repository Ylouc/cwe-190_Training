"use strict";
/* =====================================================================
   Ambassador Sprint — Act 3 « Ignore request » (Snyk workflow)

   The ticket IS the ignore request. At the top of every Snyk issue sits
   the developer's request card — the thing to write: a qualification
   (Faux positif / Vrai positif) and a FULL, explicit description (why it
   is a false positive — the code proof — or why the risk is accepted —
   compensating control, named owner, expiry). Not a one-liner: the dev's
   description is the artifact of this act.

   The verdict lives ONLY in answers.json: nothing on screen hints at it
   before the correction, where THE REQUEST THAT HOLDS is revealed (the
   model description), once — then the requests are locked (client AND
   server).
   Practice mode: playable; no truth is ever revealed (no key).
   Test hooks (smoke only): window.ACT2._test
   ===================================================================== */
(function () {
  const A = window.APP, $ = A.$, t = A.t, CL = window.SPRINT_CODE;
  const pick = (x) => CL.gloss(A.pick(x));
  const C = window.SPRINT_CONTENT;
  const TK = C.IGNORES;
  const DESC_MIN = 100;             // "very explicit": 2-3 sentences minimum
  const DESC_MAX = 600;

  let host = null, top = null, rail = null, stage = null;
  let opened = {};                  // {id:true} — read issues
  let verdicts = {};                // {id:"fp"|"tp"}
  let proofs = {};                  // {id:text} — THE dev description
  let openId = null;
  let result = null, submitted = false;
  let view = "debrief";             // "debrief" | "correction"
  let locked = false;               // opening the correction locks the requests
  let practice = false;             // no key on this instance

  /* ---------------- utils ---------------- */
  function esc(s) {
    return String(CL.gloss(s == null ? "" : s)).replace(/[&<>"']/g, c => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[c]));
  }
  const byId = (id) => TK.find(x => x.id === id);
  const descLen = (id) => ((proofs[id] || "").trim().length);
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
  function descPh(v) { return v === "tp" ? t("a2.descPhTp") : v === "fp" ? t("a2.descPhFp") : t("a2.descPh"); }
  function descHelp(v) { return v === "tp" ? t("a2.helpTp") : v === "fp" ? t("a2.helpFp") : t("a2.helpGeneric"); }
  function filedCount() { return TK.filter(x => verdicts[x.id]).length; }
  function writtenCount() { return TK.filter(x => descLen(x.id) >= DESC_MIN).length; }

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
    const v = CL.variant(a) || a;
    return (v.code || []).map((line, i) => {
      const n = (a.codeFirst || 1) + i;
      return "<div class='cl" + (n === a.codeHot ? " hot" : "") + "'>"
        + "<span class='cln'>" + n + "</span><span class='cc'>" + hlLine(line) + "</span></div>";
    }).join("");
  }

  /* ---------------- boot ---------------- */
  function init() {
    host = $("a2-scene"); if (!host) return;
    host.innerHTML =
      "<div class='a1lab' id='a2-lab'>"
      + "<div class='lab-top' id='a2-top'></div>"
      + "<div class='lab-grid'>"
      +   "<aside class='lab-rail' id='a2-rail'></aside>"
      +   "<section class='lab-stage' id='a2-stage'></section>"
      + "</div></div>";
    top = $("a2-top"); rail = $("a2-rail"); stage = $("a2-stage");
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
      ? "<span class='lab-metric metric-ok'>" + esc(t("a2.score", { t: result.total, m: result.max })) + "</span>"
      : (submitted
        ? "<span class='lab-metric'>" + esc(t("a2.submittedChip")) + "</span>"
        : "<span class='lab-metric'>" + esc(t("a2.written")) + " " + writtenCount() + "/" + TK.length + "</span>");
    top.innerHTML =
      "<div class='lab-brand'>"
      +   "<span class='lab-kicker'>" + esc(t("a2.kicker")) + "</span>"
      +   "<div class='lab-title-wrap'><h2>" + esc(t("a2.title")) + "</h2>"
      +   "<span class='lab-sub'>" + esc(t("a2.sub")) + "</span></div>"
      + "</div>"
      + (A.state().graded ? "" : "<span class='lab-metric practice-chip'>" + esc(t("a1.modePractice")) + "</span>")
      + metric;
  }

  /* ---------------- rail: the ONE instruction ---------------- */
  function paintRail() {
    const dots = TK.map(x => "<i class='tdot" + (descLen(x.id) >= DESC_MIN ? " on" : "") + "'></i>").join("");
    let bottom;
    if (submitted) {
      const score = (result && typeof result.total === "number")
        ? "<div class='lab-done'>" + esc(t("a2.score", { t: result.total, m: result.max })) + "</div>" : "";
      if (view === "correction") {
        bottom = score
          + "<button class='lab-cta ghost-cta' data-debrief='1'>" + esc(t("a1.backDebrief")) + "</button>"
          + "<div class='lab-fb hint'>" + esc(t("a2.lockedNote")) + "</div>";
      } else {
        bottom = score
          + "<button class='lab-cta' data-correction='1'>" + esc(t("a1.corrBtn")) + "</button>"
          + (locked
            ? "<div class='lab-fb hint'>" + esc(t("a2.lockedNote")) + "</div>"
            : "<button class='lab-cta ghost-cta' data-retry='1'>" + esc(t("a2.retry")) + "</button>");
      }
    } else {
      bottom = "<button class='lab-cta' data-submit='1'>" + esc(t("a2.submit")) + "</button>";
    }
    rail.innerHTML =
      "<div class='lab-rail-in'>"
      + "<h3 class='lab-h3'>" + esc(t("a2.railH")) + "</h3>"
      + "<p class='lab-lead'>" + esc(t("a2.hint")) + "</p>"
      + "<div class='tread'>" + dots + "<span class='tnote'>" + esc(t("a2.written")) + " " + writtenCount() + "/" + TK.length + "</span></div>"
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
    const done = descLen(a.id) >= DESC_MIN;
    return "<li class='trow" + (isOpen ? " open" : "") + "' data-id='" + a.id + "'>"
      + "<div class='ttop' role='button' tabindex='0' aria-expanded='" + isOpen + "'"
      + " aria-label='" + esc(t("a2.open")) + " · " + esc(pick(a.title)) + "'>"
      +   "<div class='theader'>"
      +     "<span class='tpos tkid' title='" + esc(t("a2.ticket")) + "'>" + esc(a.id) + "</span>"
      +     "<span class='tsevbox " + a.sev.toLowerCase() + "'>" + sevLetter(a.sev) + "</span>"
      +     "<div class='ttitle-wrap'>"
      +       "<b class='ttitle'>" + esc(pick(a.title)) + "</b>"
      +       "<span class='tsub'>" + esc(a.source) + " · <b class='tcwe'>CWE-190</b>" + infoBtn("a1.cweInfo")
      +       " · " + esc(a.service) + " · <span class='mono'>" + esc(a.where) + "</span></span>"
      +     "</div>"
      +     (v ? "<span class='vchip mini " + v + "'>" + esc(verdictLabel(v)) + "</span>" : "")
      +     (done ? "<span class='ign-flag'>📝</span>" : "")
      +     "<span class='tdetails'>" + esc(t("a1.details")) + "</span>"
      +   "</div>"
      +   "<div class='tsum'>" + pick(a.summary) + "<span class='tsum-flow'>" + esc(flowCount(a)) + "</span></div>"
      + "</div>"
      + (isOpen ? bodyHTML(a) : "")
      + "</li>";
  }

  /* THE artifact: the dev's ignore request card — at the top, big and loud */
  function requestHTML(a) {
    const v = verdicts[a.id];
    const len = descLen(a.id);
    return "<div class='ign-card'>"
      + "<div class='ign-head'>📝 " + esc(t("a2.formK")) + "</div>"
      + "<span class='tjustif-k'>" + esc(t("a2.qualifK")) + "</span>"
      + "<div class='vbtns' role='group' aria-label='" + esc(t("a2.verdictQ")) + "'>"
      +   "<button type='button' class='vbtn fp" + (v === "fp" ? " sel" : "") + "' data-v='fp' data-vfor='" + a.id + "'"
      +     " aria-pressed='" + (v === "fp") + "'>✕ " + esc(t("a2.fpBtn")) + "</button>"
      +   "<button type='button' class='vbtn tp" + (v === "tp" ? " sel" : "") + "' data-v='tp' data-vfor='" + a.id + "'"
      +     " aria-pressed='" + (v === "tp") + "'>⚠ " + esc(t("a2.tpBtn")) + "</button>"
      + "</div>"
      + "<span class='tjustif-k desc-k'>" + esc(t("a2.descK")) + "</span>"
      + "<textarea class='tjustif ign-desc' rows='6' maxlength='" + DESC_MAX + "' data-p='" + a.id + "' placeholder='"
      +   esc(descPh(v)) + "'>" + esc(proofs[a.id] || "") + "</textarea>"
      + "<div class='ign-foot'>"
      +   "<span class='ign-help'>" + esc(descHelp(v)) + "</span>"
      +   "<span class='ign-count" + (len >= DESC_MIN ? "" : " short") + "' data-for='" + a.id + "'>" + len + "/" + DESC_MAX + "</span>"
      + "</div>"
      + "</div>";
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
    return "<div class='tbody'>"
      + requestHTML(a)                       /* the request FIRST: it is the ticket */
      + "<div class='ign-ref'>" + esc(t("a2.refK")) + "</div>"
      + "<div class='adetail'>"
      +   "<div class='adleft'>" + flow + stats
      +     "<div class='tmeta'>🎫 " + esc(a.id) + " · " + esc(t("a2.statusOpen")) + " · " + esc(t("a2.reported"))
      +     " " + esc(a.source) + " · " + esc(a.service) + " · <span class='mono'>" + esc(a.where) + "</span></div>"
      +     "<div class='tprops'><span class='tprops-k'>" + esc(t("a1.projDetails")) + "</span><dl>"
      +       (a.meta || []).map(r => "<div><dt>" + esc(pick(r.k)) + "</dt><dd>" + esc(pick(r.v)) + "</dd></div>").join("")
      +     "</dl></div>"
      +   "</div>"
      +   "<div class='adright'><div class='acode'><div class='acode-head'>" + esc((CL.variant(a) || a).file || a.codeFile) + "</div>"
      +     "<pre class='tsnip'>" + codeHTML(a) + "</pre></div></div>"
      + "</div>"
      + (nextUnread ? "<button class='tlink2' data-next-open='1'>" + esc(t("a2.next")) + "</button>" : "")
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
        render();                       // marks the button AND relabels the description guide
      });
    });
    const nx = stage.querySelector("[data-next-open]");
    if (nx) nx.addEventListener("click", () => { const id = nextUnreadId(openId); if (id) toggleOpen(id); });
    Array.prototype.forEach.call(stage.querySelectorAll(".ign-desc"), ta => {
      ta.addEventListener("input", () => {
        proofs[ta.dataset.p] = ta.value;              // silent: only the counter moves
        const c = stage.querySelector(".ign-count[data-for='" + ta.dataset.p + "']");
        const len = ta.value.trim().length;
        if (c) { c.textContent = len + "/" + DESC_MAX; c.classList.toggle("short", len < DESC_MIN); }
      });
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
    if (TK.some(x => !verdicts[x.id])) { showReason("a2.judgeAll"); return; }
    if (TK.some(x => descLen(x.id) < DESC_MIN)) { showReason("a2.descShort"); return; }
    const btn = rail.querySelector("[data-submit]");
    if (btn) { btn.disabled = true; btn.textContent = t("a2.submitting"); }
    const r = await A.api("/api/ignore/submit", {
      method: "POST",
      body: JSON.stringify({ verdicts: verdicts, proofs: proofs })
    });
    if (btn) { btn.disabled = false; btn.textContent = t("a2.submit"); }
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
        +     "<b class='corr-title'>" + esc(a.id) + " · " + esc(pick(a.title)) + "</b>"
        +     vchip(p.truth, true)
        +   "</div>"
        +   "<div class='ign-doc model'><b class='ign-k'>✅ " + esc(t("a2.modelK")) + "</b>"
        +     "<p class='ign-text'>" + pick(p.why || { en: "", fr: "" }) + "</p></div>"
        +   "<div class='corr-you'>" + esc(t("a2.youSaid")) + " " + (p.you ? vchip(p.you) : "—")
        +     " <span class='rchip " + (p.ok ? "d0" : "dfar") + "'>" + esc(p.ok ? t("a2.right") : t("a2.wrong")) + "</span></div>"
        + "</div></div>";
    }).join("");
    stage.innerHTML =
      "<div class='lab-stage-in'>"
      + "<div class='rhead'><h3>" + esc(t("a2.corrH")) + "</h3>"
      + "<p class='hint'>" + esc(t("a2.corrIntro")) + "</p></div>"
      + "<div class='corr-list'>" + rows + "</div>"
      + "<div class='ttakeaway'>" + pick(C.IGNORE.takeaway) + "</div>"
      + "</div>";
  }

  /* ---------------- the debrief: YOUR requests, big ---------------- */
  function paintRecap() {
    const mine = TK.map(a => {
      const v = verdicts[a.id];
      const body = (proofs[a.id] || "").trim()
        ? "<p class='ign-text'>" + esc(proofs[a.id]) + "</p>"
        : "<p class='ign-text empty'>" + esc(t("a2.noProof")) + "</p>";
      return "<div class='corr ign-doc'>"
        + "<span class='corr-num'>📝</span>"
        + "<div class='corr-main'>"
        +   "<div class='corr-head'>"
        +     "<span class='tsevbox sm " + a.sev.toLowerCase() + "'>" + sevLetter(a.sev) + "</span>"
        +     "<b class='corr-title'>" + esc(a.id) + " · " + esc(pick(a.title)) + "</b>"
        +     (v ? vchip(v) : "<span class='vchip'>—</span>")
        +   "</div>"
        +   "<div class='ign-doc-body'><b class='ign-k'>" + esc(t("a2.yourRequest")) + "</b>" + body + "</div>"
        + "</div></div>";
    }).join("");
    stage.innerHTML =
      "<div class='lab-stage-in'>"
      + "<div class='rhead'><h3>" + esc(t("a2.debriefH")) + "</h3>"
      + "<p class='hint'>" + esc(t("a2.resIntro")) + "</p></div>"
      + "<div class='corr-list'>" + mine + "</div>"
      + "<div class='ttakeaway'>" + pick(C.IGNORE.takeaway) + "</div>"
      + "</div>";
  }

  function reset() {
    submitted = false; result = null; opened = {}; verdicts = {}; proofs = {}; openId = null;
    view = "debrief"; locked = false; practice = false;
    render();
  }

  /* ---------------- exports ---------------- */
  window.ACT2 = {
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
