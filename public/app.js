"use strict";
/* =====================================================================
   Ambassador Sprint — core (state, i18n application, tabs, result card,
). Acts live in act0.js / act1.js.
   No solution and no risk score here: grading lives server-side.
   ===================================================================== */

const $ = (id) => document.getElementById(id);
const I = window.SPRINT_I18N;
const t = I.t, pick = I.pick;
const L = () => (I.langIs("fr") ? "fr" : "en");

function toast(msg, ms) {
  const el = $("toast"); el.textContent = msg; el.classList.add("show");
  clearTimeout(toast.h); toast.h = setTimeout(() => el.classList.remove("show"), ms || 2800);
}
async function api(path, opts) {
  const r = await fetch(path, Object.assign({ headers: { "Content-Type": "application/json" }, credentials: "same-origin" }, opts || {}));
  const data = await r.json().catch(() => ({}));
  return { status: r.status, data };
}

/* =====================================================================
   i18n — static markup + dynamic re-render registry

   applyStatic() = LIGHT refresh (strings + state chips): safe at every
   state poll (every 20 s) — it must never rebuild user-filled DOM.
   rebuildAll()  = HEAVY re-render of the dynamic parts (story, guided
   steps, exercises…): only on a language change. Blurring the two used
   to wipe exercise inputs, feedback and solutions every 20 s.
   ===================================================================== */
const RENDERERS = [];          // fns called on language change ONLY
function onLang(fn) { RENDERERS.push(fn); }

function applyStatic() {
  document.querySelectorAll("[data-i18n]").forEach(el => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll("[data-i18n-html]").forEach(el => { el.innerHTML = t(el.dataset.i18nHtml); });
  document.querySelectorAll("[data-i18n-ph]").forEach(el => { el.setAttribute("placeholder", t(el.dataset.i18nPh)); });
  document.querySelectorAll("[data-i18n-title]").forEach(el => { el.setAttribute("title", t(el.dataset.i18nTitle)); });
  const CLX = window.SPRINT_CODE;
  if (CLX) document.querySelectorAll("[data-cl]").forEach(b => {
    b.classList.toggle("on", b.dataset.cl === CLX.getLang());
  });
  const sub = $("brand-sub");
  if (sub) sub.textContent = t("brand.sub", { v: MY.version || "—" });
  const langBtn = $("btn-lang");
  if (langBtn) {
    langBtn.textContent = I.langIs("fr") ? "🇬🇧" : "🇫🇷";
    langBtn.setAttribute("title", t("btn.lang"));
  }
  paintState();
}

function rebuildAll() {
  applyStatic();
  RENDERERS.forEach(fn => { try { fn(); } catch (e) { console.error("[render]", e); } });
}

/* =====================================================================
   Participant state (score, challenges, name) — served by the backend
   ===================================================================== */
let MY = { name: "", conf: null, lab: [], acts: {}, graded: true, version: "" };
const STATE_HOOKS = [];        // fns called on state refresh
function onState(fn) { STATE_HOOKS.push(fn); }

function paintState() {
  const solved = (MY.lab || []).length;
  const acts = MY.acts || {};
  const cv = $("conf-val");
  const cf = $("conf-fill");
  /* the header score = the acts whose score has been REVEALED (correction opened) */
  const revealed = ["a1", "a2", "a3", "a4"].map(k => acts[k]).filter(a => a && typeof a.total === "number");
  if (revealed.length) {
    const tot = revealed.reduce((s, a) => s + a.total, 0);
    const max = revealed.reduce((s, a) => s + (a.max || 0), 0);
    if (cv) cv.textContent = tot + "/" + max;
    if (cf) cf.style.width = (max ? Math.round(100 * tot / max) : 0) + "%";
  } else {
    if (cv) cv.textContent = "—";
    if (cf) cf.style.width = "0%";
  }
  const nv = $("name-val");
  if (nv) nv.textContent = MY.name || "—";
  const ni = $("inp-name");
  if (ni) ni.value = MY.name || "";
  const p0 = $("path0-state");
  if (p0) p0.textContent = solved >= 5 ? t("path.doneA0") : t("path.hereN", { n: solved });
  const t5 = $("tab-a5");
  if (t5) {
    const done = allDone();
    t5.disabled = !done;
    t5.classList.toggle("locked", !done);
    const lk = t5.querySelector(".tablock");
    if (lk) lk.classList.toggle("hide-lock", done);
  }
  const p1 = $("path1-state");
  if (p1) p1.textContent = (MY.acts || {}).a1 ? t("path.a1done") : t("path.here");
  STATE_HOOKS.forEach(fn => { try { fn(); } catch (e) { console.error("[state]", e); } });
}

async function refreshState() {
  try {
    const r = await api("/api/state");
    if (r.status !== 200) throw new Error("state");
    MY = Object.assign(MY, r.data);
    $("api-dot").classList.remove("off");
    applyStatic();
  } catch (e) {
    $("api-dot").classList.add("off");
    toast(t("toast.offline"), 5000);
  }
}
async function saveName() {
  const name = $("inp-name").value.trim();
  if (name.length < 2) { toast(t("toast.nameShort")); return; }
  const r = await api("/api/name", { method: "POST", body: JSON.stringify({ name }) });
  if (r.data && r.data.ok) {
    MY.name = r.data.name; paintState();
    const m = $("name-modal"); if (m) m.hidden = true;
    toast(t("toast.saved", { name: MY.name }));
  }
  else toast((r.data && t(r.data.messageKey)) || t("toast.saveFail"));
}
async function resetScore() {
  if (!confirm(t("toast.confirmReset"))) return;
  const r = await api("/api/reset", { method: "POST" });
  if (r.data && r.data.ok) {
    const m = $("name-modal"); if (m) m.hidden = true;
    toast(t("toast.reset")); await refreshState(); STATE_HOOKS.forEach(fn => fn());
  }
}

/* =====================================================================
   Tabs — Act 0 / Act 1 playable, the rest is next iteration
   ===================================================================== */
function showAct(act) {
  ["a0", "a1", "a2", "a3", "a4", "a5"].forEach(a => {
    const pane = $("act-" + a);
    if (pane) pane.hidden = a !== act;
  });
  document.querySelectorAll(".tab[data-act]").forEach(b => b.classList.toggle("on", b.dataset.act === act));
  window.scrollTo({ top: 0, behavior: "auto" });
}

/* =====================================================================
   Session recap (step 5) — the score and YOUR answers, unlocked only when
   Acts 0 to 4 are done. The reveal rule still applies: an act whose
   correction is not open yet shows "to reveal in the correction".
   ===================================================================== */
const ACT_MAX = { a1: 10, a2: 12, a3: 12, a4: 10 };
const ACT_ORDER = ["a1", "a2", "a3", "a4"];
function escB(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[c]));
}
function allDone() {
  const acts = MY.acts || {};
  return !!MY.labDone && ACT_ORDER.every(k => acts[k] && acts[k].submitted);
}
function actName(k) {
  return k === "a1" ? t("tab.triage") : k === "a2" ? t("tab.ignore")
    : k === "a3" ? t("tab.review") : t("tab.fix");
}
function actAnswers(k, acts) {
  const reasons = (acts[k] && acts[k].reasons) || [];
  const rows = reasons.map((p, i) => {
    if (!p) return "";
    if (k === "a1") {
      return "<li><b>" + (i + 1) + ". " + escB(p.id) + "</b>"
        + (p.why ? " — " + escB(p.why) : " — " + escB(t("a5.noWhy"))) + "</li>";
    }
    if (k === "a2") {
      return "<li><b>" + escB(p.id) + " · " + (p.verdict === "tp" ? "TP" : "FP") + "</b>"
        + (p.why ? " — " + escB(p.why) : " — " + escB(t("a5.noWhy"))) + "</li>";
    }
    if (k === "a3") {
      return "<li><b>" + escB(p.id) + " · " + escB(p.verdict === "reject" ? t("a3.rejectShort") : t("a3.acceptShort")) + "</b></li>";
    }
    return "<li><b>" + escB(p.id) + " · " + escB(String(p.verdict || "").toUpperCase()) + "</b></li>";
  }).join("");
  return rows || "<li class='empty'>" + escB(t("a5.noAnswers")) + "</li>";
}

function paintBilan() {
  const out = $("a5-recap");
  if (!out) return;
  if (!allDone()) {
    out.innerHTML = "<div class='bilan-gate'>" + escB(t("a5.gate")) + "</div>";
    return;
  }
  const acts = MY.acts || {};
  let tot = 0, max = 0;
  const hidden = [];
  ACT_ORDER.forEach(k => {
    const a = acts[k] || {};
    if (typeof a.total === "number") { tot += a.total; max += a.max || ACT_MAX[k]; }
    else { max += ACT_MAX[k]; hidden.push(actName(k)); }
  });
  const cards = ACT_ORDER.map(k => {
    const a = acts[k] || {};
    const rev = typeof a.total === "number";
    const score = rev
      ? "<span class='bilan-score'>" + a.total + "/" + (a.max || ACT_MAX[k]) + "</span>"
      : "<span class='bilan-score hidden'>" + escB(t("a5.scoreHidden")) + "</span>";
    return "<div class='bilan-act'>"
      + "<div class='bilan-act-head'><b>" + escB(actName(k)) + "</b>" + score + "</div>"
      + "<ol class='bilan-ans'>" + actAnswers(k, acts) + "</ol>"
      + "</div>";
  }).join("");
  out.innerHTML =
    "<div class='bilan-head'>"
    + "<span class='lab-kicker'>" + escB(t("a5.kicker")) + "</span>"
    + "<h2>" + escB(t("a5.title")) + "</h2>"
    + "<p class='hint'>" + escB(t("a5.sub")) + "</p>"
    + "<div class='bilan-total'><span>" + escB(t("a5.totalK")) + "</span><b>" + tot + " / " + max + "</b></div>"
    + (hidden.length ? "<p class='bilan-hidden'>🔒 " + escB(t("a5.hiddenList")) + " " + hidden.join(" · ") + "</p>" : "")
    + "</div>"
    + "<div class='bilan-act'><div class='bilan-act-head'><b>" + escB(t("a5.act0")) + "</b></div></div>"
    + cards;
}

/* =====================================================================
   Init
   ===================================================================== */
function initCore() {
  I.initLang();
  /* SPA: the browser must NOT restore the scroll on load — it slid the act
     title back under the sticky header ("La ligne de trop" hidden at load) */
  if (typeof history !== "undefined" && history.scrollRestoration) history.scrollRestoration = "manual";

  /* language toggle — the ONLY place that triggers the heavy re-render */
  $("btn-lang").addEventListener("click", () => {
    I.setLang(I.langIs("fr") ? "en" : "fr");
    rebuildAll();
  });

  /* theme */
  const savedTheme = (function () { try { return localStorage.getItem("spr_theme"); } catch (e) { return null; } })();
  const pref = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  const applyTheme = (th) => {
    document.documentElement.dataset.theme = th;
    $("btn-theme").textContent = th === "dark" ? "🌙" : "☀";
    $("btn-theme").setAttribute("title", t("btn.theme"));
  };
  applyTheme(savedTheme || pref);
  $("btn-theme").addEventListener("click", () => {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    try { localStorage.setItem("spr_theme", next); } catch (e) {}
    applyTheme(next);
  });

  /* identity */
  $("btn-name").addEventListener("click", saveName);
  $("inp-name").addEventListener("change", saveName);
  $("inp-name").addEventListener("keydown", e => { if (e.key === "Enter") saveName(); });
  $("name-chip").addEventListener("click", () => {
    const m = $("name-modal"); if (!m) return;
    m.hidden = false;
    const i = $("inp-name");
    if (i) { i.value = MY.name || ""; i.focus(); }
  });
  const nameClose = $("name-close");
  if (nameClose) nameClose.addEventListener("click", () => { $("name-modal").hidden = true; });
  $("btn-reset").addEventListener("click", resetScore);

  /* code language (C | Java | C#) — one choice, the whole app follows */
  const CLX = window.SPRINT_CODE;
  if (CLX) document.querySelectorAll("[data-cl]").forEach(b => {
    b.addEventListener("click", () => {
      CLX.setLang(b.dataset.cl);
      rebuildAll();                       // same path as FR/EN: no state is lost
    });
  });

  /* tabs */
  document.querySelectorAll(".tab[data-act]").forEach(b => {
    b.addEventListener("click", () => { if (!b.disabled) showAct(b.dataset.act); });
  });

  /* session recap (step 5) */
  onLang(paintBilan);
  onState(paintBilan);

  showAct("a0");
}

document.addEventListener("DOMContentLoaded", () => {
  initCore();
  if (window.ACT0SCENE && window.ACT0SCENE.init) window.ACT0SCENE.init();
  if (window.ACT0 && window.ACT0.init) window.ACT0.init();
  if (window.ACT1 && window.ACT1.init) window.ACT1.init();
  if (window.ACT2 && window.ACT2.init) window.ACT2.init();
  if (window.ACT3 && window.ACT3.init) window.ACT3.init();
  if (window.ACT4 && window.ACT4.init) window.ACT4.init();
  refreshState();
  setInterval(refreshState, 20000);
  applyStatic();
});

/* small bridge for the act modules */
window.APP = {
  $, t, pick, L, toast, api, onLang, onState,
  state: () => MY,
  refresh: refreshState,
  applyStatic,
  rebuildAll,
};
window.APP_BILAN = paintBilan;
