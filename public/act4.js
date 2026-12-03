"use strict";
/* =====================================================================
   Ambassador Sprint — Act 4 « Sprint fix »

   Five real bugs. For each one: the VULNERABLE CODE on top, and FOUR
   candidate remediations in code below. The dev is on the fix sprint:
   click the fix you would merge. Three candidates are the classic
   repairs that run too late (check after the wrap), check the wrong
   thing (the allocation, not the size), or are dead on arrival (a check
   that can never fire). One refuses BEFORE the computation.

   The winning pick lives ONLY in answers.json (options are just a/b/c/
   d). Silent submit → debrief (YOUR five picks) → correction (the fix
   that holds + why each other fails — revealed ONCE, then locked,
   client AND server).
   Practice mode: playable; no answer is ever revealed (no key).
   Test hooks (smoke only): window.ACT4._test
   ===================================================================== */
(function () {
  const A = window.APP, $ = A.$, t = A.t, CL = window.SPRINT_CODE;
  const pick = (x) => CL.gloss(A.pick(x));
  const C = window.SPRINT_CONTENT;
  const TK = C.FIXES;

  let host = null, top = null, rail = null, stage = null;
  let opened = {};
  let picks = {};                   // {id: "a"|"b"|"c"|"d"}
  let openId = null;
  let result = null, submitted = false;
  let view = "debrief";
  let locked = false;
  let practice = false;

  /* ---------------- utils ---------------- */
  function esc(s) {
    return String(CL.gloss(s == null ? "" : s))
      .replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }
  const byId = (id) => TK.find(x => x.id === id);
  const LETTERS = ["a", "b", "c", "d"];
  function pickedCount() { return TK.filter(x => picks[x.id]).length; }

  /* light syntax colouring (trusted content, escaped) */
  function hlLine(line) {
    let code = line, comment = "";
    const ci = line.indexOf("//");
    if (ci >= 0) { code = line.slice(0, ci); comment = line.slice(ci); }
    let html = esc(code)
      .replace(/(&quot;[^&]*?&quot;|&#39;[^&]*?&#39;)/g, "<span class='tok-s'>$1</span>")
      .replace(/\b(uint32_t|uint64_t|uint8_t|size_t|int64_t|unsigned|uint|int|char|long|void|static|byte|final|public|private|class|var|foreach|using|Row|row_t)\b/g, "<span class='tok-t'>$1</span>")
      .replace(/\b(if|else|for|while|return|throw|new|try|catch|checked)\b/g, "<span class='tok-k'>$1</span>")
      .replace(/\b(malloc|calloc|realloc|free|sizeof|abs|write_at|writeAt|WriteAt|fill_row|fillRow|FillRow|log_warn|log\.warn|log\.Warn|ledger_write|ledger\.write|ledger\.Write|credit_for|creditFor|CreditFor|reject|System\.arraycopy|Buffer\.BlockCopy|Math\.abs|Math\.Abs)\b/g, "<span class='tok-f'>$1</span>")
      .replace(/\b(SIZE_MAX|NULL|INT_MAX|UINT32_MAX|Integer\.MAX_VALUE|int\.MaxValue|uint\.MaxValue|MAX_CREDIT|ERR_NOMEM|ERR_TOO_LARGE|ERR_FULL|ERR_LINE|ERR_BAD_TOTAL|ERR_TOO_MANY)\b/g, "<span class='tok-c'>$1</span>")
      .replace(/\b(\d[\d_]*)\b/g, "<span class='tok-n'>$1</span>");
    if (comment) html += "<span class='tok-m'>" + esc(comment) + "</span>";
    return html;
  }
  function vulnHTML(x) {
    const v = CL.variant(x) || x;
    return (v.code || []).map((line, i) => {
      const n = (x.first || 1) + i;
      return "<div class='cl" + (n === x.hot ? " hot" : "") + "'>"
        + "<span class='cln'>" + n + "</span><span class='cc'>" + hlLine(line) + "</span></div>";
    }).join("");
  }
  function optHTML(v) {
    return (v.code || []).map(line => "<div class='cl'><span class='cc'>" + hlLine(line) + "</span></div>").join("");
  }

  /* ---------------- boot ---------------- */
  function init() {
    host = $("a4-scene"); if (!host) return;
    host.innerHTML =
      "<div class='a1lab' id='a4-lab'>"
      + "<div class='lab-top' id='a4-top'></div>"
      + "<div class='lab-grid'>"
      +   "<aside class='lab-rail' id='a4-rail'></aside>"
      +   "<section class='lab-stage' id='a4-stage'></section>"
      + "</div></div>";
    top = $("a4-top"); rail = $("a4-rail"); stage = $("a4-stage");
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
      ? "<span class='lab-metric metric-ok'>" + esc(t("a4.score", { t: result.total, m: result.max })) + "</span>"
      : (submitted
        ? "<span class='lab-metric'>" + esc(t("a4.submittedChip")) + "</span>"
        : "<span class='lab-metric'>" + esc(t("a4.picked")) + " " + pickedCount() + "/" + TK.length + "</span>");
    top.innerHTML =
      "<div class='lab-brand'>"
      +   "<span class='lab-kicker'>" + esc(t("a4.kicker")) + "</span>"
      +   "<div class='lab-title-wrap'><h2>" + esc(t("a4.title")) + "</h2>"
      +   "<span class='lab-sub'>" + esc(t("a4.sub")) + "</span></div>"
      + "</div>"
      + (A.state().graded ? "" : "<span class='lab-metric practice-chip'>" + esc(t("a1.modePractice")) + "</span>")
      + metric;
  }

  /* ---------------- rail ---------------- */
  function paintRail() {
    const dots = TK.map(x => "<i class='tdot" + (picks[x.id] ? " on" : "") + "'></i>").join("");
    let bottom;
    if (submitted) {
      const score = (result && typeof result.total === "number")
        ? "<div class='lab-done'>" + esc(t("a4.score", { t: result.total, m: result.max })) + "</div>" : "";
      if (view === "correction") {
        bottom = score
          + "<button class='lab-cta ghost-cta' data-debrief='1'>" + esc(t("a1.backDebrief")) + "</button>"
          + "<div class='lab-fb hint'>" + esc(t("a4.lockedNote")) + "</div>";
      } else {
        bottom = score
          + "<button class='lab-cta' data-correction='1'>" + esc(t("a1.corrBtn")) + "</button>"
          + (locked
            ? "<div class='lab-fb hint'>" + esc(t("a4.lockedNote")) + "</div>"
            : "<button class='lab-cta ghost-cta' data-retry='1'>" + esc(t("a4.retry")) + "</button>");
      }
    } else {
      bottom = "<button class='lab-cta' data-submit='1'>" + esc(t("a4.submit")) + "</button>";
    }
    rail.innerHTML =
      "<div class='lab-rail-in'>"
      + "<h3 class='lab-h3'>" + esc(t("a4.railH")) + "</h3>"
      + "<p class='lab-lead'>" + esc(t("a4.hint")) + "</p>"
      + "<div class='tread'>" + dots + "<span class='tnote'>" + esc(t("a4.picked")) + " " + pickedCount() + "/" + TK.length + "</span></div>"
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

  /* ---------------- the sprint list ---------------- */
  function paintList() {
    stage.innerHTML = "<ol class='tlist' id='t5-list'>" + TK.map(x => rowHTML(x)).join("") + "</ol>";
    bindList();
  }

  function rowHTML(x) {
    const isOpen = openId === x.id;
    const p = picks[x.id];
    return "<li class='trow" + (isOpen ? " open" : "") + "' data-id='" + x.id + "'>"
      + "<div class='ttop' role='button' tabindex='0' aria-expanded='" + isOpen + "'"
      + " aria-label='" + esc(t("a4.open")) + " · " + esc(pick(x.title)) + "'>"
      +   "<div class='theader'>"
      +     "<span class='tpos tkid'>" + esc(x.id) + "</span>"
      +     "<span class='tsevbox " + x.sev.toLowerCase() + "'>" + esc(x.sev.charAt(0)) + "</span>"
      +     "<div class='ttitle-wrap'>"
      +       "<b class='ttitle'>" + esc(pick(x.title)) + "</b>"
      +       "<span class='tsub'>" + esc(t("a2.reported")) + " " + esc(x.source) + " · <b class='tcwe'>CWE-190</b>"
      +       " · <span class='mono'>" + esc(x.where) + "</span></span>"
      +     "</div>"
      +     (p ? "<span class='vchip mini dec'>" + esc(p.toUpperCase()) + "</span>" : "")
      +     "<span class='tdetails'>" + esc(t("a1.details")) + "</span>"
      +   "</div>"
      +   "<div class='tsum'>" + pick(x.summary) + "<span class='tsum-flow'>" + esc(flowCount(x)) + " · " + esc(t("a4.fixCount", { n: x.options.length })) + "</span></div>"
      + "</div>"
      + (isOpen ? bodyHTML(x) : "")
      + "</li>";
  }

  function epssNum(str) {
    const n = Number(String(str || "").replace(/[^\d,.]/g, "").replace(",", "."));
    return isFinite(n) ? Math.max(0, Math.min(100, n)) : 0;
  }
  function pctFmt(p) {
    if (p == null) return "—";
    return pick({ en: String(p), fr: String(p).replace(".", ",") });
  }
  function infoBtn(key) {
    const tip = esc(t(key));
    return "<button type='button' class='info-i' data-tip='" + tip + "' aria-label='" + tip + "'>i</button>";
  }
  function flowCount(x) {
    const n = x.flowSteps, f = x.flowFiles;
    return n + " " + t(n === 1 ? "a1.step1" : "a1.steps") + " " + t("a1.inWord") + " " + f + " " + t(f === 1 ? "a1.file1" : "a1.files");
  }

  function LETTER(itemOrId) {
    const x = typeof itemOrId === "string" ? byId(itemOrId) : itemOrId;
    const p = x ? picks[x.id] : null;
    return p ? p.toUpperCase() : "?";
  }

  function bodyHTML(x) {
    const nextUnread = nextUnreadId(x.id);
    const v = CL.variant(x) || x;
    const files = [];
    x.flow.forEach(s => { if (files.indexOf(s.file) < 0) files.push(s.file); });
    const flow = "<div class='aflow'><div class='aflow-head'>" + esc(t("a1.flowHeadData") + " · " + flowCount(x)) + "</div>"
      + files.map(f => "<div class='aflow-file'>" + esc(f) + "</div>"
        + x.flow.filter(s => s.file === f).map(s => "<div class='astep'>"
          + "<span class='aline'>" + esc(s.line) + "</span>"
          + "<span class='atext'>" + esc(s.text) + "</span>"
          + (s.tag ? "<span class='atag " + s.tag.toLowerCase() + "'>" + s.tag + "</span>" : "")
          + "<span class='astepno'>" + esc(s.step) + "</span></div>").join("")).join("")
      + "</div>";
    const stats = "<div class='tstats'>"
      + "<div class='tstat'><span>" + esc(t("a1.sev")) + "</span><b class='sv " + x.sev.toLowerCase() + "'>" + esc(x.sev) + "</b></div>"
      + "<div class='tstat'><span>" + esc(t("a1.cvss")) + "</span><b>" + esc(x.cvss) + "</b></div>"
      + "<div class='tstat'><span>" + esc(t("a1.epss")) + infoBtn("a1.epssInfo") + "</span><b>" + esc(x.epss) + "</b>"
      +   "<div class='epssbar'><i style='width:" + epssNum(x.epss) + "%'></i></div>"
      +   "<small class='epss-pct'>" + esc(t("a1.epssPct")) + " " + pctFmt(x.epssPct) + "</small></div>"
      + "</div>";
    const props = "<div class='tprops'><span class='tprops-k'>" + esc(t("a1.projDetails")) + "</span><dl>"
      + (x.meta || []).map(r => "<div><dt>" + esc(pick(r.k)) + "</dt><dd>" + esc(pick(r.v)) + "</dd></div>").join("")
      + "</dl></div>";
    const vuln = "<div class='fix-vuln'>"
      + "<div class='fix-vuln-head'>" + esc(t("a4.vulnK")) + " · " + esc(v.file) + "</div>"
      + "<pre class='tsnip big'>" + vulnHTML(x) + "</pre></div>";
    const opts = "<div class='fix-k'>" + esc(t("a4.pickK")) + "</div>"
      + "<div class='fixgrid' role='radiogroup' aria-label='" + esc(t("a4.pickK")) + "'>"
      + x.options.map((o, i) => {
          const ov = CL.variant(o) || o;
          const id = LETTERS[i];
          const sel = picks[x.id] === id;
          return "<button type='button' role='radio' aria-checked='" + sel + "' class='fixopt" + (sel ? " sel" : "") + "'"
            + " data-o='" + id + "' data-ofor='" + x.id + "'>"
            + "<span class='fixletter'>" + id.toUpperCase() + "</span>"
            + "<pre class='tsnip mini'>" + optHTML(ov) + "</pre>"
            + "</button>";
        }).join("")
      + "</div>";
    return "<div class='tbody'>"
      + "<div class='adleft'>" + flow + stats + props + "</div>"
      + vuln + opts
      + (nextUnread ? "<button class='tlink2' data-next-open='1'>" + esc(t("a4.next")) + "</button>" : "")
      + "</div>";
  }

  function bindList() {
    Array.prototype.forEach.call(stage.querySelectorAll(".ttop"), h => {
      h.addEventListener("click", () => toggleOpen(h.parentElement.dataset.id));
      h.addEventListener("keydown", e => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggleOpen(h.parentElement.dataset.id); }
      });
    });
    Array.prototype.forEach.call(stage.querySelectorAll("[data-o]"), b => {
      b.addEventListener("click", e => {
        e.stopPropagation();
        picks[b.dataset.ofor] = b.dataset.o;
        render();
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
    if (TK.some(x => !picks[x.id])) { showReason("a4.pickAll"); return; }
    const btn = rail.querySelector("[data-submit]");
    if (btn) { btn.disabled = true; btn.textContent = t("a4.submitting"); }
    const r = await A.api("/api/fix/submit", {
      method: "POST",
      body: JSON.stringify({ verdicts: picks })
    });
    if (btn) { btn.disabled = false; btn.textContent = t("a4.submit"); }
    const d = r.data || {};
    if (!d.ok) {
      if (d.messageKey === "err.locked") locked = true;
      A.toast(t(d.messageKey || "err.server"), 4000);
      render();
      return;
    }
    practice = d.practice === true || d.graded === false;
    result = null;
    submitted = true; view = "debrief";
    A.refresh();
    render();
    if (host.scrollIntoView) host.scrollIntoView({ block: "start", behavior: "smooth" });
  }

  /* ---------------- the correction: fetch THE fix, once ---------------- */
  async function openCorrection() {
    if (!submitted) return;
    if (practice) { showReason("a1.corrPractice"); return; }
    if (result && result.per) { locked = true; view = "correction"; render(); return; }
    let d = {};
    try {
      const r = await A.api("/api/fix/correction", { method: "POST", body: "{}" });
      d = (r && r.data) || {};
    } catch (e) { d = {}; }
    if (d.practice === true || d.graded === false) { practice = true; showReason("a1.corrPractice"); return; }
    if (!d.result) {
      A.toast(t(d.messageKey === "err.fixIncomplete" ? d.messageKey : "err.correction"), 5200);
      return;
    }
    result = d.result;
    locked = true;
    view = "correction";
    A.refresh();
    render();
    if (host.scrollIntoView) host.scrollIntoView({ block: "start", behavior: "smooth" });
  }

  /* ---------------- the correction: the fix that holds ---------------- */
  function paintCorrection() {
    const rows = result.per.map((p, i) => {
      const x = byId(p.id);
      const opts = x.options.map((o, k) => {
        const id = LETTERS[k];
        const ov = CL.variant(o) || o;
        const good = id === p.truth;
        const note = good ? pick(p.why || { en: "", fr: "" })
          : pick((p.whyNot && p.whyNot[id]) || { en: "", fr: "" });
        return "<div class='fixres " + (good ? "good" : "bad") + "'>"
          + "<div class='fixres-k'>" + (good ? "✓ " : "✗ ") + id.toUpperCase() + (good ? "<br>" + esc(t("a4.rightK")) : "") + "</div>"
          + "<div class='fixres-body'>"
          +   "<pre class='tsnip mini'>" + optHTML(ov) + "</pre>"
          +   "<p class='fixres-why'>" + note + "</p>"
          + "</div>"
          + "</div>";
      }).join("");
      return "<div class='corr'>"
        + "<span class='corr-num'>" + (i + 1) + "</span>"
        + "<div class='corr-main'>"
        +   "<div class='corr-head'><b class='corr-title'>" + esc(x.id) + " · " + esc(pick(x.title)) + "</b>"
        +     "<span class='rchip " + (p.ok ? "d0" : "dfar") + "'>" + esc(p.ok ? t("a2.right") : t("a2.wrong")) + "</span></div>"
        +   "<div class='corr-you'>" + esc(t("a4.youPicked")) + " " + (p.you ? p.you.toUpperCase() : "—") + "</div>"
        +   "<div class='fixgrid res'>" + opts + "</div>"
        + "</div></div>";
    }).join("");
    stage.innerHTML =
      "<div class='lab-stage-in'>"
      + "<div class='rhead'><h3>" + esc(t("a4.corrH")) + "</h3>"
      + "<p class='hint'>" + esc(t("a4.corrIntro")) + "</p></div>"
      + "<div class='corr-list'>" + rows + "</div>"
      + "<div class='ttakeaway'>" + pick(C.FIX.takeaway) + "</div>"
      + "</div>";
  }

  /* ---------------- the debrief: YOUR five picks ---------------- */
  function paintRecap() {
    const mine = TK.map(x => {
      const p = picks[x.id];
      const opt = p ? x.options[LETTERS.indexOf(p)] : null;
      const ov = opt ? (CL.variant(opt) || opt) : null;
      return "<div class='corr'>"
        + "<span class='corr-num'>" + esc(x.id.replace("FIX-", "")) + "</span>"
        + "<div class='corr-main'>"
        +   "<div class='corr-head'><b class='corr-title'>" + esc(pick(x.title)) + "</b>"
        +     (p ? "<span class='vchip mini dec'>" + esc(p.toUpperCase()) + "</span>" : "<span class='vchip'>—</span>") + "</div>"
        +   (ov ? "<pre class='tsnip mini'>" + optHTML(ov) + "</pre>"
              : "<p class='ign-text empty'>" + esc(t("a4.noPick")) + "</p>")
        + "</div></div>";
    }).join("");
    stage.innerHTML =
      "<div class='lab-stage-in'>"
      + "<div class='rhead'><h3>" + esc(t("a4.debriefH")) + "</h3>"
      + "<p class='hint'>" + esc(t("a4.resIntro")) + "</p></div>"
      + "<div class='corr-list'>" + mine + "</div>"
      + "<div class='ttakeaway'>" + pick(C.FIX.takeaway) + "</div>"
      + "</div>";
  }

  function reset() {
    submitted = false; result = null; opened = {}; picks = {}; openId = null;
    view = "debrief"; locked = false; practice = false;
    render();
  }

  /* ---------------- exports ---------------- */
  window.ACT4 = {
    init,
    _test: {
      state: () => ({ opened, picks, openId, submitted, result, view, locked, practice }),
      open: (id) => toggleOpen(id),
      pick: (id, o) => { picks[id] = o; render(); },
      submit: () => submit(),
      correction: () => openCorrection(),
      debrief: () => { view = "debrief"; render(); },
      reset: () => reset()
    }
  };
})();
