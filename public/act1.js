"use strict";
/* =====================================================================
   Ambassador Sprint — Act 1 « Alert triage »
   12 alert cards → verdict + justification + priority ranking, against a
   12 dev-hour budget. Graded server-side (answers.json): the debrief
   compares "your priority vs the platform score".
   ===================================================================== */
(function () {
  const A = window.APP, $ = A.$, t = A.t, pick = A.pick, L = A.L;
  const C = window.SPRINT_CONTENT;
  const VERDICTS = ["fix-p1", "fix-p2", "fix-p3", "fp", "accept", "dup", "close"];
  const BUDGET = 12;
  const JUSTIF_MIN = 20;

  /* board state — survives language switches and re-renders */
  let board = null, result = null, submitted = false;

  function freshBoard() {
    return C.ALERTS.map((a, i) => ({ id: a.id, verdict: "", dupOf: "", justif: "", rank: i + 1 }));
  }
  function sortedBoard() {
    return board.slice().sort((x, y) => x.rank - y.rank);
  }

  /* ---------------------------------------------------------------- */
  function render() {
    if (!board) board = freshBoard();
    const host = $("a1-board");
    host.innerHTML = sortedBoard().map((c, idx) => cardHTML(c, idx)).join("");
    bind();
    paintBudget();
    const note = $("a1-practice");
    if (note) note.hidden = !!A.state().graded;
    $("a1-results").hidden = !(submitted && result);
    if (submitted && result) renderResults();
  }

  function cardHTML(c, idx) {
    const al = C.ALERTS.find(x => x.id === c.id);
    const isTop = idx < 3;
    const needJustif = (c.verdict === "fp" || c.verdict === "accept");
    return "<article class='acard" + (isTop ? " top" : "") + "' data-id='" + c.id + "' draggable='true'>"
      + "<header class='ahead'>"
      + "<span class='arank' title='" + t("a1.rank") + "'><b>" + (idx + 1) + "</b>"
      + "<span class='arw'><button class='rup' data-up='" + c.id + "' " + (idx === 0 ? "disabled" : "") + ">" + t("a1.up") + "</button>"
      + "<button class='rdn' data-dn='" + c.id + "' " + (idx === board.length - 1 ? "disabled" : "") + ">" + t("a1.down") + "</button></span></span>"
      + "<b class='aid'>" + c.id + "</b>"
      + "<span class='akind " + (al.kind === "SCA" ? "sca" : "sast") + "'>" + (al.kind === "SCA" ? t("a1.sca") : t("a1.sast")) + "</span>"
      + "<span class='asev s-" + al.sev.toLowerCase() + "'>" + al.sev + "</span>"
      + (al.epss ? "<span class='aepss'>EPSS " + al.epss + "</span>" : "")
      + (isTop ? "<span class='atop'>" + t("a1.top3") + "</span>" : "")
      + "<span class='acost'>" + t("a1.cost", { h: al.cost }) + "</span>"
      + "</header>"
      + "<div class='ameta'>" + al.service + " · <span class='mono'>" + al.where + "</span></div>"
      + "<pre class='asnip'>" + esc(al.snippet) + "</pre>"
      + "<p class='actx'>" + pick(al.context) + "</p>"
      + "<div class='aform'>"
      + "<label class='alab'>" + t("a1.verdict") + "</label>"
      + "<select class='averd' data-v='" + c.id + "'>"
      + "<option value=''>—</option>"
      + VERDICTS.map(v => "<option value='" + v + "'" + (c.verdict === v ? " selected" : "") + ">" + t("a1.v." + v) + "</option>").join("")
      + "</select>"
      + "<select class='adup' data-d='" + c.id + "'" + (c.verdict === "dup" ? "" : " hidden") + ">"
      + "<option value=''>— " + t("a1.dupOf") + " —</option>"
      + C.ALERTS.filter(x => x.id !== c.id).map(x => "<option value='" + x.id + "'" + (c.dupOf === x.id ? " selected" : "") + ">" + x.id + "</option>").join("")
      + "</select>"
      + "<label class='alab full'>" + t("a1.justif") + "</label>"
      + "<textarea class='ajust' data-j='" + c.id + "' rows='2' maxlength='400' placeholder='" + t("a1.justifPh") + "'" + (needJustif ? " required" : "") + ">" + esc(c.justif) + "</textarea>"
      + "<span class='ajc" + (needJustif && c.justif.trim().length < JUSTIF_MIN ? " warn" : "") + "'>" + c.justif.trim().length + " / " + JUSTIF_MIN + "</span>"
      + "</div></article>";
  }
  function esc(s) { return String(s).replace(/[&<>]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c])); }

  function bind() {
    const host = $("a1-board");
    host.querySelectorAll(".averd").forEach(sel => sel.addEventListener("change", () => {
      const c = board.find(x => x.id === sel.dataset.v);
      c.verdict = sel.value;
      if (c.verdict !== "dup") c.dupOf = "";
      render();
    }));
    host.querySelectorAll(".adup").forEach(sel => sel.addEventListener("change", () => {
      board.find(x => x.id === sel.dataset.d).dupOf = sel.value;
    }));
    host.querySelectorAll(".ajust").forEach(ta => ta.addEventListener("input", () => {
      const c = board.find(x => x.id === ta.dataset.j);
      c.justif = ta.value;
      const cnt = ta.parentElement.querySelector(".ajc");
      cnt.textContent = c.justif.trim().length + " / " + JUSTIF_MIN;
      cnt.classList.toggle("warn", (c.verdict === "fp" || c.verdict === "accept") && c.justif.trim().length < JUSTIF_MIN);
      paintBudget();
    }));
    host.querySelectorAll("[data-up]").forEach(b => b.addEventListener("click", () => move(b.dataset.up, -1)));
    host.querySelectorAll("[data-dn]").forEach(b => b.addEventListener("click", () => move(b.dataset.dn, +1)));

    /* drag & drop reordering (up/down buttons remain the accessible path) */
    let dragId = null;
    host.querySelectorAll(".acard").forEach(card => {
      card.addEventListener("dragstart", () => { dragId = card.dataset.id; card.classList.add("dragging"); });
      card.addEventListener("dragend", () => { dragId = null; card.classList.remove("dragging"); });
      card.addEventListener("dragover", e => e.preventDefault());
      card.addEventListener("drop", e => {
        e.preventDefault();
        if (!dragId || dragId === card.dataset.id) return;
        const to = board.find(x => x.id === card.dataset.id);
        const order = sortedBoard().map(x => x.id);
        order.splice(order.indexOf(dragId), 1);
        order.splice(order.indexOf(to.id), 0, dragId);
        order.forEach((id, i) => { board.find(x => x.id === id).rank = i + 1; });
        render();
      });
    });
  }
  function move(id, dir) {
    const order = sortedBoard().map(x => x.id);
    const i = order.indexOf(id), j = i + dir;
    if (j < 0 || j >= order.length) return;
    order[i] = order[j]; order[j] = id;
    order.forEach((x, k) => { board.find(c => c.id === x).rank = k + 1; });
    render();
  }

  function paintBudget() {
    let used = 0;
    board.forEach(c => {
      if (c.verdict && c.verdict.indexOf("fix") === 0) {
        const al = C.ALERTS.find(x => x.id === c.id);
        used += al.cost;
      }
    });
    const el = $("a1-budget");
    el.textContent = t("a1.budget", { h: used });
    el.classList.toggle("over", used > BUDGET);
  }

  /* ---------------------------------------------------------------- */
  async function submit() {
    if (submitted && result) return;
    if (board.some(c => !c.verdict)) { A.toast(t("a1.incomplete"), 4000); return; }
    const bad = board.some(c => (c.verdict === "fp" || c.verdict === "accept") && c.justif.trim().length < JUSTIF_MIN);
    if (bad) { A.toast(t("a1.justifMissing"), 4500); return; }
    const dupBad = board.some(c => c.verdict === "dup" && !c.dupOf);
    if (dupBad) { A.toast(t("a1.incomplete"), 4000); return; }

    const btn = $("a1-submit");
    btn.disabled = true; btn.textContent = t("a1.submitting");
    const r = await A.api("/api/triage/submit", {
      method: "POST",
      body: JSON.stringify({ cards: board, keepBest: false })
    });
    btn.disabled = false; btn.textContent = t("a1.submit");
    const d = r.data || {};
    if (d.graded === false) { A.toast(t("practice.on"), 5000); return; }
    if (!d.result) { A.toast(t(d.messageKey) || t("err.server")); return; }
    result = d.result; submitted = true;
    A.refresh();
    renderResults();
    $("a1-results").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function renderResults() {
    const host = $("a1-results");
    const x = result.totals, rk = result.ranking;
    const rows = result.cards.map(c => {
      const al = C.ALERTS.find(a => a.id === c.id);
      return "<tr class='" + (c.verdictOk ? "rok" : "rko") + "'>"
        + "<td><b>" + c.id + "</b><br><span class='amini'>" + al.service + "</span></td>"
        + "<td>" + A.verdictLabel(c.yourVerdict, c.yourDupOf) + (c.justifRequired ? "<div class='amini'>" + (c.justifOk ? "✔ " : "✘ ") + t("a1.justif").split(" (")[0] + "</div>" : "") + "</td>"
        + "<td><b>" + A.verdictLabel(c.expected.verdict, c.expected.dupOf) + "</b></td>"
        + "<td class='mono risk'>" + c.expected.risk + "</td>"
        + "<td>" + pick(c.expected.why) + "</td>"
        + "<td class='amatch'>" + (c.verdictOk ? t("a1.match") : t("a1.miss")) + "</td>"
        + "</tr>";
    }).join("");
    host.innerHTML =
      "<h3>" + t("a1.resH") + "</h3>"
      + "<p class='hint'>" + t("a1.resIntro") + "</p>"
      + "<div class='atotals'>" + t("a1.totals", {
        v: x.verdictsOk, vt: x.verdictsTotal, t: x.top3Match,
        j: x.justifsOk, jt: x.justifsTotal, total: x.total, max: x.max, pct: x.percent
      }) + "</div>"
      + "<div class='arank2'>"
      + "<div><h4>" + t("a1.rankYou") + "</h4><ol class='aorder'>" + rk.yourOrder.map(id =>
        "<li class='" + (rk.top3.indexOf(id) >= 0 ? "hit" : "") + "'>" + id + "</li>").join("") + "</ol></div>"
      + "<div><h4>" + t("a1.rankPlat") + "</h4><ol class='aorder plat'>" + rk.platformOrder.map(id =>
        "<li class='" + (rk.top3.indexOf(id) >= 0 ? "hit" : "") + "'>" + id + "</li>").join("") + "</ol></div>"
      + "<div class='atop3'>" + t("a1.top3Match", { n: rk.top3Match }) + "</div>"
      + "</div>"
      + "<table class='atab'><tr><th>" + t("a1.th.alert") + "</th><th>" + t("a1.th.you") + "</th><th>" + t("a1.th.expected")
      + "</th><th>" + t("a1.th.risk") + "</th><th>" + t("a1.th.why") + "</th><th></th></tr>" + rows + "</table>"
      + "<div class='aend'><button id='a1-retry' class='ghost2'>" + t("a1.retry") + "</button> "
      + "<button id='a1-rescopy' class='solid'>" + t("res.copy") + "</button></div>";
    host.hidden = false;
    $("a1-retry").addEventListener("click", () => {
      board = freshBoard(); result = null; submitted = false;
      render();
      $("a1-board").scrollIntoView({ behavior: "smooth", block: "start" });
    });
    $("a1-rescopy").addEventListener("click", () => {
      const md = window.APP_RES_MD ? window.APP_RES_MD() : "";
      if (navigator.clipboard) navigator.clipboard.writeText(md).then(() => A.toast(t("res.copied")));
    });
    $("a1-submit").disabled = true;
  }

  /* ---------------------------------------------------------------- */
  function init() {
    render();
    $("a1-submit").addEventListener("click", submit);
    A.onLang(render);
  }

  window.ACT1 = { init };
})();
