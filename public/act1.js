"use strict";
/* =====================================================================
   Ambassador Sprint — Act 1 « Priorisation » (v2)

   Five inbound SAST/SCA tickets, Snyk-style: severity · EPSS · risk are
   DISPLAYED on the card (input data). The participant:
     1 · expands each ticket (accordion — one at a time),
     2 · builds a priority order with the ↑/↓ arrows beside each row,
     3 · submits → the server grades the order against answers.json
         (the "why" for every position is revealed only after submit).
   Grading (grade.js · gradePriorityOrder): exact position 2 pts,
   ±1 position 1 pt, else 0 → max 10.
   Practice mode: playable; the platform order falls back to the
   displayed risk (nothing hidden is revealed).
   Test hooks (smoke only): window.ACT1._test
   ===================================================================== */
(function () {
  const A = window.APP, $ = A.$, t = A.t, pick = A.pick;
  const C = window.SPRINT_CONTENT;
  const AL = C.ALERTS;

  let host = null, top = null, rail = null, stage = null;
  let order = null;                 // [id,…] in the participant's priority order
  let opened = {};                  // {id:true} — read tickets
  let justifs = {};                 // {id:text} — why this position (one line)
  let openId = null;                // currently expanded ticket
  let result = null, submitted = false;

  /* ---------------- utils ---------------- */
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, c => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[c]));
  }
  const byId = (id) => AL.find(a => a.id === id);
  function epssNum(str) {
    const n = Number(String(str || "").replace(/[^\d,.]/g, "").replace(",", "."));
    return isFinite(n) ? Math.max(0, Math.min(100, n)) : 0;
  }
  function riskBand(r) { return r >= 900 ? "r9" : r >= 700 ? "r7" : r >= 400 ? "r4" : "rlow"; }

  function infoBtn(key) {
    const tip = esc(t(key));
    return "<button type='button' class='info-i' data-tip='" + tip + "' aria-label='" + tip + "'>i</button>";
  }
  function pctFmt(p) {
    if (p == null) return "—";
    return pick({ en: String(p), fr: String(p).replace(".", ",") });
  }

  /* light syntax colouring for the ticket excerpts (trusted content, escaped) */
  function codeHTML(src) {
    return String(src).split("\n").map(line => {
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
    }).join("\n");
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
    if (!order) order = AL.map(a => a.id);        // arrival order (never the answer)
    paintTop();
    paintRail();
    if (submitted && result) paintRecap(); else paintList();
  }

  /* ---------------- top bar ---------------- */
  function paintTop() {
    const metric = submitted && result
      ? (result.practice
        ? "<span class='lab-metric'>" + esc(t("a1.practice").split("—")[0].trim()) + "</span>"
        : "<span class='lab-metric metric-ok'>" + esc(t("a1.score", { t: result.total, m: result.max })) + "</span>")
      : "<span class='lab-metric'>" + esc(t("a1.read")) + " " + readCount() + "/5</span>";
    top.innerHTML =
      "<div class='lab-brand'>"
      +   "<span class='lab-kicker'>" + esc(t("a1.kicker")) + "</span>"
      +   "<div class='lab-title-wrap'><h2>" + esc(t("a1.title")) + "</h2>"
      +   "<span class='lab-sub'>" + esc(t("a1.sub")) + "</span></div>"
      + "</div>"
      + metric;
  }

  /* ---------------- rail: the ONE instruction ---------------- */
  function paintRail() {
    const dots = AL.map(a => "<i class='tdot" + (opened[a.id] ? " on" : "") + "'></i>").join("");
    let bottom;
    if (submitted && result) {
      bottom = (result.practice ? "" : "<div class='lab-done'>" + esc(t("a1.score", { t: result.total, m: result.max })) + "</div>")
        + "<button class='lab-cta ghost-cta' data-retry='1'>" + esc(t("a1.retry")) + "</button>";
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
  }

  function showReason(key) {
    const el = rail.querySelector(".creason");
    if (el) { el.textContent = t(key); el.classList.add("show"); setTimeout(() => el.classList.remove("show"), 3200); }
    else A.toast(t(key), 3000);
  }

  /* ---------------- the ticket list (accordion) ---------------- */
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
      + "<div class='theader' role='button' tabindex='0' aria-expanded='" + isOpen + "'"
      + " aria-label='" + esc(t("a1.open")) + " · " + esc(pick(a.title)) + "'>"
      +   "<span class='tgut'>"
      +     "<button class='tarr' data-up='" + id + "'" + (i === 0 ? " disabled" : "") + " aria-label='" + esc(t("a1.up")) + "'>↑</button>"
      +     "<button class='tarr' data-dn='" + id + "'" + (i === order.length - 1 ? " disabled" : "") + " aria-label='" + esc(t("a1.down")) + "'>↓</button>"
      +   "</span>"
      +   "<span class='tpos' title='" + esc(t("a1.pos")) + "'>" + (i + 1) + "</span>"
      +   "<span class='tsev " + a.sev.toLowerCase() + "'>" + a.sev + "</span>"
      +   "<span class='tkind " + a.kind.toLowerCase() + "'>" + a.kind + "</span>"
      +   "<b class='ttitle'>" + esc(pick(a.title)) + "</b>"
      +   "<span class='trisk " + riskBand(a.risk) + "'>" + a.risk + "</span>"
      + "</div>"
      + (isOpen ? bodyHTML(a) : "")
      + "</li>";
  }

  function bodyHTML(a) {
    const nextUnread = nextUnreadId(a.id);
    return "<div class='tbody'>"
      + "<div class='tstats'>"
      +   "<div class='tstat'><span>" + esc(t("a1.sev")) + "</span><b class='sv " + a.sev.toLowerCase() + "'>" + a.sev + "</b></div>"
      +   "<div class='tstat'><span>" + esc(t("a1.epss")) + infoBtn("a1.epssInfo") + "</span><b>" + a.epss + "</b>"
      +     "<div class='epssbar'><i style='width:" + epssNum(a.epss) + "%'></i></div>"
      +     "<small class='epss-pct'>" + esc(t("a1.epssPct")) + " " + pctFmt(a.epssPct) + "</small></div>"
      +   "<div class='tstat'><span>" + esc(t("a1.risk")) + "</span><b>" + a.risk + "</b></div>"
      + "</div>"
      + "<div class='timpact" + (a.impactNone ? " none" : "") + "'><span class='timpact-k'>" + esc(t("a1.impact")) + "</span>"
      +   "<p>" + pick(a.impact) + "</p></div>"
      + "<div class='tmeta'>" + a.service + " · <span class='mono'>" + a.where + "</span></div>"
      + "<pre class='tsnip'>" + codeHTML(a.snippet) + "</pre>"
      + "<p class='tctx'>" + pick(a.context) + "</p>"
      + "<div class='tjustif-wrap'><span class='tjustif-k'>" + esc(t("a1.justifLabel")) + "</span>"
      +   "<textarea class='tjustif' rows='2' maxlength='240' data-j='" + a.id + "' placeholder='"
      +   esc(t("a1.justifPh")) + "'>" + esc(justifs[a.id] || "") + "</textarea></div>"
      + (nextUnread ? "<button class='tlink2' data-next-open='1'>" + esc(t("a1.next")) + "</button>" : "")
      + "</div>";
  }

  function bindList() {
    Array.prototype.forEach.call(stage.querySelectorAll(".theader"), h => {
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
    if (submitted && result) return;
    if (readCount() < AL.length) { showReason("a1.readAll"); return; }
    const btn = rail.querySelector("[data-submit]");
    if (btn) { btn.disabled = true; btn.textContent = t("a1.submitting"); }
    const r = await A.api("/api/triage/submit", {
      method: "POST",
      body: JSON.stringify({ order: order, justifs: justifs })
    });
    if (btn) { btn.disabled = false; btn.textContent = t("a1.submit"); }
    const d = r.data || {};
    if (d.graded === false) {
      /* practice: the platform order falls back to the DISPLAYED risk */
      result = {
        practice: true,
        per: order.map((id, i) => {
          const platform = practicePlatformOrder().indexOf(id) + 1;
          const delta = Math.abs((i + 1) - platform);
          return { id, you: i + 1, platform, delta, pts: null, risk: byId(id).risk, why: null };
        }),
        yourOrder: order.slice(),
        platformOrder: practicePlatformOrder(),
        total: null, max: null, percent: null
      };
    } else if (!d.result) {
      A.toast(t(d.messageKey || "err.server"), 4000);
      return;
    } else {
      result = d.result;
    }
    submitted = true;
    A.refresh();
    render();
    if (host.scrollIntoView) host.scrollIntoView({ block: "start", behavior: "smooth" });
  }

  function practicePlatformOrder() {
    return AL.slice().sort((a, b) => b.risk - a.risk).map(a => a.id);
  }

  function paintRecap() {
    const deltaChip = (r) => {
      if (r.pts == null) return "<span class='rchip dna'>—</span>";
      const cls = r.pts === 2 ? "d0" : r.pts === 1 ? "d1" : "dfar";
      const label = r.pts === 2 ? t("a1.pile") : r.pts === 1 ? t("a1.close1") : t("a1.far");
      return "<span class='rchip " + cls + "'>" + esc(label) + "</span>";
    };
    const mine = result.per.map(r => {
      const a = byId(r.id);
      return "<li class='rrow'>"
        + "<span class='rpos'>" + r.you + "</span>"
        + "<span class='tsev " + a.sev.toLowerCase() + "'>" + a.sev + "</span>"
        + "<b class='rtid'>" + r.id + "</b>"
        + "<span class='rmove'>" + moveGlyph(r.you, r.platform) + " " + r.platform + "</span>"
        + deltaChip(r)
        + (justifs[r.id]
          ? "<div class='rwhyyou'><b class='rwhyk'>" + esc(t("a1.yourWhy")) + "</b>" + esc(justifs[r.id]) + "</div>"
          : "")
        + "</li>";
    }).join("");
    const plat = result.platformOrder.map((id, i) => {
      const a = byId(id);
      const w = result.practice ? "" : "<div class='twhy'>" + pick((result.per.find(p => p.id === id) || {}).why || { en: "", fr: "" }) + "</div>";
      return "<li class='rrow plat'>"
        + "<span class='rpos'>" + (i + 1) + "</span>"
        + "<b class='rtid'>" + id + "</b>"
        + "<span class='trisk " + riskBand(a.risk) + "'>" + a.risk + "</span>"
        + "<div class='rwhywrap'><b class='rt'>" + esc(pick(a.title)) + "</b>" + w + "</div>"
        + "</li>";
    }).join("");
    stage.innerHTML =
      "<div class='lab-stage-in'>"
      + "<div class='rhead'><h3>" + esc(t("a1.debriefH")) + "</h3>"
      + "<p class='hint'>" + esc(t("a1.resIntro")) + "</p></div>"
      + "<div class='rgrid'>"
      +   "<div class='rpanel'><h4>" + esc(t("a1.yourOrder")) + "</h4>"
      +     "<ol class='rrank'>" + mine + "</ol></div>"
      +   "<div class='rpanel'><h4>" + esc(t("a1.platOrder")) + "</h4>"
      +     "<ol class='rrank plat'>" + plat + "</ol></div>"
      + "</div>"
      + "<div class='ttakeaway'>" + pick(C.TRIAGE.takeaway) + "</div>"
      + "</div>";
  }

  function moveGlyph(you, platform) {
    const d = platform - you;
    return d === 0 ? "=" : (d > 0 ? "↓" + d : "↑" + (-d));
  }

  function reset() {
    submitted = false; result = null; opened = {}; justifs = {}; openId = null; order = null;
    render();
  }

  /* ---------------- exports ---------------- */
  window.ACT1 = {
    init,
    _test: {
      state: () => ({ order, opened, justifs, openId, submitted, result }),
      open: (id) => toggleOpen(id),
      move: (id, dir) => move(id, dir),
      submit: () => submit(),
      reset: () => reset()
    }
  };
})();
