"use strict";
/* =====================================================================
   Ambassador Sprint — Act 1 « Priorisation » (v3)

   Five inbound SNA-style… Snyk-style alerts. The card shows the INPUTS
   a trier needs: severity square, CVSS, EPSS+percentile, data flow
   (source → sink), the numbered code with the flagged line, impact,
   business context and the suggested fix — but NOT the priority score:
   that lives only in answers.json and is revealed at the debrief.
   Ranking stays a judgment call, never a sort.

   Flow: expand each alert (accordion) → build a priority order with the
   ↑/↓ arrows → one-line reason per position → submit → debrief
   (your order scored 2/1/0 per position vs the platform order + why).
   Practice mode: playable; no platform order is revealed (no key).
   Test hooks (smoke only): window.ACT1._test
   ===================================================================== */
(function () {
  const A = window.APP, $ = A.$, t = A.t, CL = window.SPRINT_CODE;
  const pick = (x) => CL.gloss(A.pick(x));
  const C = window.SPRINT_CONTENT;
  const AL = C.ALERTS;

  let host = null, top = null, rail = null, stage = null;
  let order = null;                 // [id,…] in the participant's priority order
  let opened = {};                  // {id:true} — read alerts
  let justifs = {};                 // {id:text} — why this position (one line)
  let openId = null;                // currently expanded alert
  let result = null, submitted = false;
  let view = "debrief";             // "debrief" | "correction"
  let locked = false;               // opening the correction locks the ranking
  let practice = false;             // no key on this instance

  /* ---------------- utils ---------------- */
  function esc(s) {
    return String(CL.gloss(s == null ? "" : s)).replace(/[&<>"']/g, c => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[c]));
  }
  const byId = (id) => AL.find(a => a.id === id);
  /* Initial queue = the order in which the alerts "arrived" in the tool.
     Deliberately NOT the reference order (no alert starts at its own rank),
     and not a severity sort either. Unknown ids fall to the end. */
  const ARRIVAL = ["AL-1063", "AL-1055", "AL-1082", "AL-2101", "AL-1042"];
  function arrivalOrder() {
    const known = ARRIVAL.filter(id => byId(id));
    return known.concat(AL.map(a => a.id).filter(id => known.indexOf(id) < 0));
  }
  function epssNum(str) {
    const n = Number(String(str || "").replace(/[^\d,.]/g, "").replace(",", "."));
    return isFinite(n) ? Math.max(0, Math.min(100, n)) : 0;
  }
  function riskBand(r) { return r >= 900 ? "r9" : r >= 700 ? "r7" : r >= 400 ? "r4" : "rlow"; }
  function sevLetter(s) { return String(s || "?").charAt(0).toUpperCase(); }
  function infoBtn(key) {
    const tip = esc(t(key));
    return "<button type='button' class='info-i' data-tip='" + tip + "' aria-label='" + tip + "'>i</button>";
  }
  function pctFmt(p) {
    if (p == null) return "—";
    return pick({ en: String(p), fr: String(p).replace(".", ",") });
  }
  function plural(n, one, many) { return n + " " + t(n === 1 ? one : many); }
  function flowCount(a) {
    return plural(a.flowSteps, "a1.step1", "a1.steps") + " " + t("a1.inWord") + " "
         + plural(a.flowFiles, "a1.file1", "a1.files");
  }
  function flowHead(a) {
    return t(a.flowLabel === "through" ? "a1.flowHeadThrough" : "a1.flowHeadData") + " · " + flowCount(a);
  }

  /* light syntax colouring for the code excerpts (trusted content, escaped) */
  function hlLine(line) {
    let code = line, comment = "";
    const ci = line.indexOf("//");
    if (ci >= 0) { code = line.slice(0, ci); comment = line.slice(ci); }
    else {
      const hi = line.indexOf("#");
      if (hi >= 0) { code = line.slice(0, hi); comment = line.slice(hi); }
    }
    let html = esc(code)
      .replace(/(&quot;[^&]*?&quot;|&#39;[^&]*?&#39;)/g, "<span class='tok-s'>$1</span>")
      .replace(/\b(uint32_t|uint64_t|uint8_t|size_t|int|char|long|void|var|FROM)\b/g, "<span class='tok-t'>$1</span>")
      .replace(/\b(if|else|for|while|return)\b/g, "<span class='tok-k'>$1</span>")
      .replace(/\b(malloc|memcpy|free|sizeof|write_at|write_row|creditFor|ledger\.add)\b/g, "<span class='tok-f'>$1</span>")
      .replace(/\b(SIZE_MAX|NULL|INT_MAX|UINT32_MAX)\b/g, "<span class='tok-c'>$1</span>")
      .replace(/\b(\d[\d_]*)\b/g, "<span class='tok-n'>$1</span>");
    if (comment) html += "<span class='tok-m'>" + esc(comment) + "</span>";
    return html;
  }
  function codeHTML(a) {
    const v = CL.variant(a) || a;                 // C | Java | C# (fixed items stay)
    return (v.code || []).map((line, i) => {
      const n = (a.codeFirst || 1) + i;
      return "<div class='cl" + (n === a.codeHot ? " hot" : "") + "'>"
        + "<span class='cln'>" + n + "</span><span class='cc'>" + hlLine(line) + "</span></div>";
    }).join("");
  }

  /* ---------------- boot ---------------- */
  function init() {
    host = $("a1-scene"); if (!host) return;
    host.innerHTML =
      "<div class='a1lab' id='a1-lab'>"
      + "<div class='lab-top' id='a1-top'></div>"
      + "<div class='lab-grid'>"
      +   "<aside class='lab-rail' id='a1-rail'></aside>"
      +   "<section class='lab-stage' id='a1-stage'></section>"
      + "</div></div>";
    top = $("a1-top"); rail = $("a1-rail"); stage = $("a1-stage");
    A.onLang(render);
    render();
  }

  function render() {
    if (!host) return;
    if (!order) order = arrivalOrder();           // arrival order (never the answer)
    paintTop();
    paintRail();
    if (submitted) (view === "correction" && result ? paintCorrection() : paintRecap());
    else paintList();
  }

  /* ---------------- top bar ---------------- */
  function paintTop() {
    const revealed = result && typeof result.total === "number";
    const metric = revealed
      ? "<span class='lab-metric metric-ok'>" + esc(t("a1.score", { t: result.total, m: result.max })) + "</span>"
      : (submitted
        ? "<span class='lab-metric'>" + esc(t("a1.submittedChip")) + "</span>"
        : "<span class='lab-metric'>" + esc(t("a1.read")) + " " + readCount() + "/5</span>");
    top.innerHTML =
      "<div class='lab-brand'>"
      +   "<span class='lab-kicker'>" + esc(t("a1.kicker")) + "</span>"
      +   "<div class='lab-title-wrap'><h2>" + esc(t("a1.title")) + "</h2>"
      +   "<span class='lab-sub'>" + esc(t("a1.sub")) + "</span></div>"
      + "</div>"
      + (A.state().graded ? "" : "<span class='lab-metric practice-chip'>" + esc(t("a1.modePractice")) + "</span>")
      + metric;
  }

  /* ---------------- rail: the ONE instruction ---------------- */
  function paintRail() {
    const dots = AL.map(a => "<i class='tdot" + (opened[a.id] ? " on" : "") + "'></i>").join("");
    let bottom;
    if (submitted) {
      const score = (result && typeof result.total === "number")
        ? "<div class='lab-done'>" + esc(t("a1.score", { t: result.total, m: result.max })) + "</div>" : "";
      if (view === "correction") {
        bottom = score
          + "<button class='lab-cta ghost-cta' data-debrief='1'>" + esc(t("a1.backDebrief")) + "</button>"
          + "<div class='lab-fb hint'>" + esc(t("a1.lockedNote")) + "</div>";
      } else {
        bottom = score
          + "<button class='lab-cta' data-correction='1'>" + esc(t("a1.corrBtn")) + "</button>"
          + (locked
            ? "<div class='lab-fb hint'>" + esc(t("a1.lockedNote")) + "</div>"
            : "<button class='lab-cta ghost-cta' data-retry='1'>" + esc(t("a1.retry")) + "</button>");
      }
    } else {
      bottom = "<button class='lab-cta' data-submit='1'>" + esc(t("a1.submit")) + "</button>";
    }
    rail.innerHTML =
      "<div class='lab-rail-in'>"
      + "<h3 class='lab-h3'>" + esc(t("a1.railH")) + "</h3>"
      + "<p class='lab-lead'>" + esc(t("a1.hint")) + "</p>"
      + "<div class='tread'>" + dots + "<span class='tnote'>" + esc(t("a1.read")) + " " + readCount() + "/5</span></div>"
      + (A.state().graded ? "" : "<div class='lab-fb hint'>" + esc(t("a1.practice")) + "</div>")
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

  /* ---------------- the alert list (accordion) ---------------- */
  function paintList() {
    stage.innerHTML = "<ol class='tlist' id='t-list'>"
      + order.map((id, i) => rowHTML(id, i)).join("")
      + "</ol>";
    bindList();
  }

  function rowHTML(id, i) {
    const a = byId(id);
    const isOpen = openId === id;
    return "<li class='trow" + (isOpen ? " open" : "") + "' data-id='" + id + "'>"
      + "<div class='ttop' role='button' tabindex='0' aria-expanded='" + isOpen + "'"
      + " aria-label='" + esc(t("a1.open")) + " · " + esc(pick(a.title)) + "'>"
      +   "<div class='theader'>"
      +     "<span class='tgut'>"
      +       "<button class='tarr' data-up='" + id + "'" + (i === 0 ? " disabled" : "") + " aria-label='" + esc(t("a1.up")) + "'>↑</button>"
      +       "<button class='tarr' data-dn='" + id + "'" + (i === order.length - 1 ? " disabled" : "") + " aria-label='" + esc(t("a1.down")) + "'>↓</button>"
      +     "</span>"
      +     "<span class='tpos' title='" + esc(t("a1.pos")) + "'>" + (i + 1) + "</span>"
      +     "<span class='tsevbox " + a.sev.toLowerCase() + "'>" + sevLetter(a.sev) + "</span>"
      +     "<div class='ttitle-wrap'>"
      +       "<b class='ttitle'>" + esc(pick(a.title)) + "</b>"
      +       "<span class='tsub'>" + esc(a.source) + " · <b class='tcwe'>CWE-190</b>" + infoBtn("a1.cweInfo")
      +       " · " + esc(a.service) + " · <span class='mono'>" + esc(a.where) + "</span></span>"
      +     "</div>"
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
    /* Snyk "project details": routine fields; the context is in here, unlabelled */
    const props = "<div class='tprops'><span class='tprops-k'>" + esc(t("a1.projDetails")) + "</span>"
      + "<dl>" + (a.meta || []).map(r => "<div><dt>" + esc(pick(r.k)) + "</dt><dd>" + esc(pick(r.v)) + "</dd></div>").join("")
      + "</dl></div>";
    return "<div class='tbody'>"
      + "<div class='adetail'>"
      +   "<div class='adleft'>" + flow + stats
      +     "<div class='tmeta'>" + a.service + " · <span class='mono'>" + a.where + "</span></div>"
      +     props
      +   "</div>"
      +   "<div class='adright'><div class='acode'><div class='acode-head'>" + esc((CL.variant(a) || a).file || a.codeFile) + "</div>"
      +     "<pre class='tsnip'>" + codeHTML(a) + "</pre></div></div>"
      + "</div>"
      + "<p class='fixlink'>" + esc(t("a1.fixTeaser")) + " <span>" + esc(t("a1.fixAnalysis")) + " »</span></p>"
      + "<div class='tjustif-wrap'><span class='tjustif-k'>" + esc(t("a1.justifLabel")) + "</span>"
      +   "<textarea class='tjustif' rows='2' maxlength='240' data-j='" + a.id + "' placeholder='"
      +   esc(t("a1.justifPh")) + "'>" + esc(justifs[a.id] || "") + "</textarea></div>"
      + (nextUnread ? "<button class='tlink2' data-next-open='1'>" + esc(t("a1.next")) + "</button>" : "")
      + "</div>";
  }

  function bindList() {
    Array.prototype.forEach.call(stage.querySelectorAll(".ttop"), h => {
      h.addEventListener("click", () => toggleOpen(h.parentElement.dataset.id));
      h.addEventListener("keydown", e => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggleOpen(h.parentElement.dataset.id); }
      });
    });
    Array.prototype.forEach.call(stage.querySelectorAll("[data-up]"), b => {
      b.addEventListener("click", e => { e.stopPropagation(); move(b.dataset.up, -1); });
    });
    Array.prototype.forEach.call(stage.querySelectorAll("[data-dn]"), b => {
      b.addEventListener("click", e => { e.stopPropagation(); move(b.dataset.dn, +1); });
    });
    const nx = stage.querySelector("[data-next-open]");
    if (nx) nx.addEventListener("click", () => { const id = nextUnreadId(openId); if (id) toggleOpen(id); });
    Array.prototype.forEach.call(stage.querySelectorAll(".tjustif"), ta => {
      ta.addEventListener("input", () => { justifs[ta.dataset.j] = ta.value; });   // silent: no re-render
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
    const i = order.indexOf(fromId || "");
    if (i >= 0) { for (let k = i + 1; k < order.length; k++) if (!opened[order[k]]) return order[k]; }
    for (let k = 0; k < order.length; k++) if (!opened[order[k]]) return order[k];
    return null;
  }
  function readCount() { return Object.keys(opened).length; }

  function move(id, dir) {
    const i = order.indexOf(id), j = i + dir;
    if (i < 0 || j < 0 || j >= order.length) return;
    order[i] = order[j]; order[j] = id;
    render();
  }

  /* ---------------- submit + recap ---------------- */
  async function submit() {
    if (submitted) return;
    if (readCount() < AL.length) { showReason("a1.readAll"); return; }
    const btn = rail.querySelector("[data-submit]");
    if (btn) { btn.disabled = true; btn.textContent = t("a1.submitting"); }
    const r = await A.api("/api/triage/submit", {
      method: "POST",
      body: JSON.stringify({ order: order, justifs: justifs })
    });
    if (btn) { btn.disabled = false; btn.textContent = t("a1.submit"); }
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
      const r = await A.api("/api/triage/correction", { method: "POST", body: "{}" });
      d = (r && r.data) || {};
    } catch (e) { d = {}; }
    if (d.practice === true || d.graded === false) { practice = true; showReason("a1.corrPractice"); return; }
    if (!d.result) {
      /* 404 (vieille API), perte réseau, pas de soumission… : on l'annonce */
      A.toast(t(d.messageKey === "err.triageIncomplete" ? d.messageKey : "err.correction"), 5200);
      return;
    }
    result = d.result;
    locked = true;                      // the ranking is final once the answer is read
    view = "correction";
    A.refresh();                        // only now may the header show the score
    render();
    if (host.scrollIntoView) host.scrollIntoView({ block: "start", behavior: "smooth" });
  }

  /* ---------------- the debrief: YOUR order and YOUR reasons only ---------------- */
  function deltaChip(r) {
    if (r.pts == null) return "<span class='rchip dna'>—</span>";
    const cls = r.pts === 2 ? "d0" : r.pts === 1 ? "d1" : "dfar";
    const label = r.pts === 2 ? t("a1.pile") : r.pts === 1 ? t("a1.close1") : t("a1.far");
    return "<span class='rchip " + cls + "'>" + esc(label) + "</span>";
  }

  function paintCorrection() {
    const rows = result.platformOrder.map((id, i) => {
      const a = byId(id);
      const p = result.per.find(x => x.id === id) || {};
      return "<div class='corr'>"
        + "<span class='corr-num'>" + (i + 1) + "</span>"
        + "<div class='corr-main'>"
        +   "<div class='corr-head'>"
        +     "<span class='tsevbox sm " + a.sev.toLowerCase() + "'>" + sevLetter(a.sev) + "</span>"
        +     "<b class='corr-title'>" + esc(pick(a.title)) + "</b>"
        +     "<span class='trisk " + riskBand(p.risk) + "' title='" + esc(t("a1.risk")) + "'>" + p.risk + "</span>"
        +   "</div>"
        +   "<p class='corr-why'>" + pick(p.why || { en: "", fr: "" }) + "</p>"
        +   "<div class='corr-you'>" + esc(t("a1.youRanked", { n: p.you })) + " " + deltaChip(p) + "</div>"
        + "</div></div>";
    }).join("");
    stage.innerHTML =
      "<div class='lab-stage-in'>"
      + "<div class='rhead'><h3>" + esc(t("a1.corrH")) + "</h3>"
      + "<p class='hint'>" + esc(t("a1.corrIntro")) + "</p></div>"
      + "<div class='corr-list'>" + rows + "</div>"
      + "<div class='ttakeaway'>" + pick(C.TRIAGE.takeaway) + "</div>"
      + "</div>";
  }

  function paintRecap() {
    const mine = order.map((id, i) => {
      const a = byId(id);
      const why = justifs[id]
        ? "<div class='rwhyyou'><b class='rwhyk'>" + esc(t("a1.yourWhy")) + "</b>" + esc(justifs[id]) + "</div>"
        : "<div class='rwhyyou empty'><b class='rwhyk'>" + esc(t("a1.yourWhy")) + "</b>" + esc(t("a1.noWhy")) + "</div>";
      return "<li class='rrow'>"
        + "<span class='rpos'>" + (i + 1) + "</span>"
        + "<span class='tsevbox sm " + a.sev.toLowerCase() + "'>" + sevLetter(a.sev) + "</span>"
        + "<b class='rtid'>" + id + "</b>"
        + "<b class='rt'>" + esc(pick(a.title)) + "</b>"
        + why
        + "</li>";
    }).join("");
    stage.innerHTML =
      "<div class='lab-stage-in'>"
      + "<div class='rhead'><h3>" + esc(t("a1.debriefH")) + "</h3>"
      + "<p class='hint'>" + esc(t("a1.resIntro")) + "</p></div>"
      + "<div class='rgrid one'>"
      +   "<div class='rpanel'><h4>" + esc(t("a1.yourOrder")) + "</h4>"
      +     "<ol class='rrank'>" + mine + "</ol></div>"
      + "</div>"
      + "<div class='ttakeaway'>" + pick(C.TRIAGE.takeaway) + "</div>"
      + "</div>";
  }

  function reset() {
    submitted = false; result = null; opened = {}; justifs = {}; openId = null; order = null;
    view = "debrief"; locked = false; practice = false;
    render();
  }

  /* ---------------- exports ---------------- */
  window.ACT1 = {
    init,
    _test: {
      state: () => ({ order, opened, justifs, openId, submitted, result, view, locked, practice }),
      open: (id) => toggleOpen(id),
      move: (id, dir) => move(id, dir),
      submit: () => submit(),
      correction: () => openCorrection(),
      debrief: () => { view = "debrief"; render(); },
      reset: () => reset()
    }
  };
})();
